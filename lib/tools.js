/**
 * lib/tools.js — 最小 Agent 工具集（与 HTTP 共用同一个 service）。
 *
 * 关键约束：这里不能再自己 scanPapers / 逐篇读 _raw/text。冷扫描是秒级，
 * Agent 每问一次就全盘扫一遍会直接把 Host 拖卡；论文快照与全文索引都由
 * service 提供，工具只做过滤/取页/命中映射。
 */

import { isValidId, readPaperDetail } from './kb.js';
import { classifyBatch, classifyDuplicate } from './dedupe.js';
import { verifyMany } from './verify.js';

export function registerTools({ tools, service, logger }) {
  if (!tools || typeof tools.register !== 'function') {
    if (logger?.warn) logger.warn('[lectero] tools.register 不可用，跳过工具注册');
    return () => {};
  }
  const { kbPath } = service;

  function papersSnapshot() {
    if (typeof service.getPapers !== 'function') throw new Error('service.getPapers 未挂载');
    return service.getPapers();
  }

  // ── kb_paper_list ──────────────────────────────────────────────────────────
  const listDisposer = tools.register({
    name: 'kb_paper_list',
    description: '列出文献库里的论文（id / 标题 / 年份 / 作者）。',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '按标题/id 过滤' },
        limit: { type: 'number', description: '最多返回条数，默认 20' },
      },
    },
    async run({ query = '', limit = 20 } = {}) {
      const { papers } = papersSnapshot();
      const needle = String(query).toLowerCase().trim();
      const matched = needle
        ? papers.filter((p) => `${p.title} ${p.id} ${p.authors.join(' ')}`.toLowerCase().includes(needle))
        : papers;
      const max = Math.max(1, Math.min(Number(limit) || 20, 100));
      return {
        total: matched.length,
        papers: matched.slice(0, max).map((p) => ({
          id: p.id, title: p.title, year: p.year, authors: p.authors,
        })),
      };
    },
  });

  // ── kb_paper_text ──────────────────────────────────────────────────────────
  const textDisposer = tools.register({
    name: 'kb_paper_text',
    description: '读取某篇论文指定页的全文文本；每行带 [pN] 页码前缀，方便在回答中引用原页。',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '论文 id' },
        pages: { type: 'string', description: '页码范围，如 "1-3" 或 "2,5,7"；不填则全部' },
      },
      required: ['id'],
    },
    async run({ id, pages } = {}) {
      if (!isValidId(id)) return { error: 'id 无效' };
      const paper = papersSnapshot().papers.find((p) => p.id === id);
      if (!paper) return { error: '论文不存在' };
      const detail = readPaperDetail(kbPath, id, paper);
      const wanted = new Set();
      const spec = String(pages || '').trim();
      if (spec) {
        for (const part of spec.split(',')) {
          const range = /^(\d+)(?:-(\d+))?$/.exec(part.trim());
          if (!range) continue;
          const start = Number(range[1]);
          const end = Number(range[2] || range[1]);
          for (let n = start; n <= end && n <= start + 50; n += 1) wanted.add(n);
        }
      }
      if (spec !== '' && wanted.size === 0) {
        return { error: 'pages 格式无效，示例："1-3" 或 "2,5,7"' };
      }
      const selected = detail.pages.filter((page) => wanted.size === 0 || wanted.has(page.page));
      // Agent 工具返回的内容会直接进模型上下文：整篇 600 页文本可能几 MB，
      // 既拖慢一次对话，也可能超过上下文。限制页数与总字符数，明确告知截断。
      const maxPages = 120;
      const maxChars = 120_000;
      const out = [];
      let chars = 0;
      let truncated = selected.length > maxPages;
      for (const page of selected.slice(0, maxPages)) {
        const text = `[p${page.page}] ${page.text}`;
        if (chars + text.length > maxChars) {
          truncated = true;
          break;
        }
        chars += text.length;
        out.push({ page: page.page, text });
      }
      return {
        id,
        title: paper.title,
        truncated,
        pages: out,
      };
    },
  });

  // ── kb_paper_search ────────────────────────────────────────────────────────
  const searchDisposer = tools.register({
    name: 'kb_paper_search',
    description: '在文献库全文文本中检索关键词，返回命中页与片段（可作引用线索）。',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '关键词' },
        limit: { type: 'number', description: '最多返回条数，默认 10' },
      },
      required: ['query'],
    },
    async run({ query = '', limit = 10 } = {}) {
      const needle = String(query).toLowerCase().trim();
      if (needle === '') return { error: 'query 不能为空' };
      const searchIndex = service.searchIndex;
      if (!searchIndex || typeof searchIndex.search !== 'function') {
        return { error: '全文索引不可用' };
      }
      const max = Math.max(1, Math.min(Number(limit) || 10, 50));
      const result = searchIndex.search(needle, { limit: max });
      const byId = new Map(papersSnapshot().papers.map((paper) => [paper.id, paper]));
      return {
        query,
        hits: result.hits.map((hit) => ({
          id: hit.id,
          title: byId.get(hit.id)?.title || hit.id,
          page: hit.page,
          snippet: hit.snippet,
        })),
      };
    },
  });

  // ── kb_dup_check ───────────────────────────────────────────────────────────
  // 以前「这篇在库里了吗」只能人肉 `grep -rh "^doi:"`；判据都在库维护侧的规范里，
  // 这里把规范那三支（DOI / 整串题名 / 去空白题名）+ 姊妹研究提示暴露给 Agent。
  const dupDisposer = tools.register({
    name: 'kb_dup_check',
    description: '判重：给定 DOI 和/或题名，判断这篇是否已在文献库中（三支判据 + 姊妹研究提示）。入库前必调。',
    parameters: {
      type: 'object',
      properties: {
        doi: { type: 'string', description: 'DOI（可带 https://doi.org/ 前缀）' },
        title: { type: 'string', description: '题名' },
        year: { type: 'number', description: '年份，用于姊妹研究判定' },
        candidates: {
          type: 'array',
          description: '批量判重；给了就忽略上面的单条参数',
          items: {
            type: 'object',
            properties: {
              doi: { type: 'string' },
              title: { type: 'string' },
              year: { type: 'number' },
            },
          },
        },
      },
    },
    async run({ doi = '', title = '', year, candidates } = {}) {
      const { papers } = papersSnapshot();
      const list = Array.isArray(candidates) && candidates.length
        ? candidates
        : [{ doi, title, year }];
      if (!list.some((item) => String(item?.doi || '').trim() || String(item?.title || '').trim())) {
        return { error: 'doi 与 title 至少给一个' };
      }
      if (list.length === 1) {
        const single = classifyDuplicate(list[0], papers);
        return { verdict: single.verdict, basis: single.basis, evidence: single.evidence, matches: single.matches };
      }
      const results = classifyBatch(list, papers);
      return {
        results: list.map((item, index) => ({
          doi: String(item?.doi || ''),
          title: String(item?.title || ''),
          verdict: results[index].verdict,
          basis: results[index].basis,
          matches: results[index].matches,
        })),
      };
    },
  });

  // ── kb_fetch_verify ────────────────────────────────────────────────────────
  // 取件之后「这篇到底是不是它」的裁决。scansci 的 exit code 与 summary 都不算证据：
  // 它会把 Cloudflare 拦截页写成 262144 B 的 .pdf 并计 success。
  const verifyDisposer = tools.register({
    name: 'kb_fetch_verify',
    description: '验真一批已下载的 PDF（%PDF- 魔术字节、%%EOF、页数、首页 DOI/题名）；入库前必调。',
    parameters: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          description: '待验真的文件；每项 {path, doi?, title?}',
          items: {
            type: 'object',
            properties: {
              path: { type: 'string' },
              doi: { type: 'string' },
              title: { type: 'string' },
            },
            required: ['path'],
          },
        },
      },
      required: ['items'],
    },
    async run({ items } = {}) {
      const list = Array.isArray(items) ? items.filter((item) => item && typeof item.path === 'string' && item.path) : [];
      if (!list.length) return { error: 'items 不能为空，每项需要 path' };
      if (list.length > 50) return { error: '一次最多验 50 篇' };
      const results = await verifyMany(list.map((item) => item.path), list.map((item) => ({ doi: item.doi, title: item.title })));
      return {
        results,
        summary: {
          ok: results.filter((item) => item.verdict === 'ok').length,
          suspect: results.filter((item) => item.verdict === 'suspect').length,
          fake: results.filter((item) => item.verdict === 'fake').length,
          missing: results.filter((item) => item.verdict === 'missing').length,
        },
      };
    },
  });

  return () => {
    for (const dispose of [listDisposer, textDisposer, searchDisposer, dupDisposer, verifyDisposer]) {
      if (typeof dispose === 'function') {
        try { dispose(); } catch { /* ignore */ }
      }
    }
  };
}
