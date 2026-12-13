/**
 * lib/acquire.js — 「检索 → 待取件 → 取件 → 验真 → 判重 → 入库骨架」的服务端。
 *
 * 定位（用户 2026-12-13 定调）：这是个**文献管理器**，不是证据库工作台。采集这一端
 * 以前完全没有 —— 候选池是库外脚本 `build_all_picks.py` 生成的，取件靠手工敲
 * scansci-pdf。这里补的是那条缝，并且坚持三条纪律：
 *
 * 1. **不重写抓取客户端**。检索复用 scansci-pdf（OpenAlex/Crossref/S2/NCPSSD）与
 *    可选的外部 MCP（cnki-mcp 等，GPL —— 只做进程外 spawn，不 link 不复制）；
 *    取件一律走 scansci-pdf（_meta/AGENTS-MAINT.md 定死的唯一通道）。
 * 2. **不信任何「成功」**。取件结束必然逐篇验真（lib/verify.js），exit code 与
 *    summary 计数都不算证据。
 * 3. **不写库里的东西**。候选只追加自己的 `acquire-queue-*.csv`，绝不改
 *    `all_candidates.csv`（那是库外产物，会随生成漂）；入库卡只生成骨架，数值一律
 *    留 `_（待核）_`，落盘与否由人决定。
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';

import { classifyBatch, classifyDuplicate, normDoi, normTitleTight } from './dedupe.js';
import { verifyMany } from './verify.js';

const execFileAsync = promisify(execFile);

const MAX_SEARCH_RESULTS = 200;
const FETCH_JOB_LIMIT = 6;
const SCANSCI_TIMEOUT = 180000;

/** 候选池 CSV 表头 —— 必须与库外 `gen_queue.py` 读的 `all_candidates.csv` 同款。 */
export const POOL_COLUMNS = ['doi', 'title', 'authors', 'year', 'journal', 'source', 'url'];

// ------------------------------------------------------------------ CSV

function csvEscape(value) {
  const s = value == null ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsvRow(record) {
  return POOL_COLUMNS.map((column) => csvEscape(record?.[column])).join(',');
}

export function csvHeader() {
  return POOL_COLUMNS.join(',');
}

/** 极简 CSV 解析：够处理我们自己的队列文件与 `all_candidates.csv`，支持引号转义。 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const source = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') { field += '"'; i += 1; } else { quoted = false; }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') { quoted = true; continue; }
    if (ch === ',') { row.push(field); field = ''; continue; }
    if (ch === '\r') continue;
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue; }
    field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((entry) => entry.some((cell) => cell !== ''));
}

function rowsToRecords(rows) {
  if (!rows.length) return [];
  const header = rows[0].map((cell) => cell.trim().toLowerCase());
  return rows.slice(1).map((cells) => {
    const record = {};
    for (let i = 0; i < header.length; i += 1) record[header[i]] = cells[i] == null ? '' : cells[i];
    return record;
  });
}

// ------------------------------------------------------------------ 配置

function envOr(value, envKey) {
  const fromEnv = process.env[envKey];
  if (fromEnv && String(fromEnv).trim()) return String(fromEnv).trim();
  return value;
}

/**
 * 采集相关的路径与外部程序配置。
 *
 * 全部可选：探不到就降级（`available:false`），绝不让 Host 启动失败。
 * config.acquire 示例：
 *   { poolDir: "G:\\lit\\inbox", downloadDir: "/…/_inbox",
 *     scansciBin: "scansci-pdf", scansciEnv: { SCANSCI_PDF_DATA_DIR: "…" },
 *     sources: { cnki: { command: "cnki-mcp", enabled: true } } }
 */
export function resolveAcquireConfig(config = {}) {
  const raw = config?.acquire && typeof config.acquire === 'object' ? config.acquire : {};
  const home = os.homedir();
  const poolDir = envOr(raw.poolDir || path.join(home, 'dsh', 'knowledge_base', '_inbox'), 'LECTERO_POOL_DIR');
  const downloadDir = envOr(raw.downloadDir || path.join(home, 'dsh', 'knowledge_base', '_inbox'), 'LECTERO_DOWNLOAD_DIR');
  const scansciBin = envOr(raw.scansciBin || 'scansci-pdf', 'LECTERO_SCANSCI_BIN');
  const scansciEnv = raw.scansciEnv && typeof raw.scansciEnv === 'object'
    ? Object.fromEntries(Object.entries(raw.scansciEnv).map(([key, value]) => [key, String(value)]))
    : {};
  const sources = raw.sources && typeof raw.sources === 'object' ? raw.sources : {};
  return { poolDir, downloadDir, scansciBin, scansciEnv, sources };
}

function dirInfo(dirPath) {
  try {
    const stat = fs.statSync(dirPath);
    return { path: dirPath, exists: stat.isDirectory(), writable: stat.isDirectory() && fs.accessSync(dirPath, fs.constants.W_OK) === undefined };
  } catch {
    return { path: dirPath, exists: false, writable: false };
  }
}

async function commandAvailable(command) {
  if (!command) return false;
  try {
    const probe = command.includes('/') ? command : (process.platform === 'win32' ? 'where' : 'which');
    const args = command.includes('/') ? [command, '--version'] : [command];
    await execFileAsync(probe, args, { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

/** `/acquire/meta`：各源与外部程序是否可用。UI 用它灰掉不可用的按钮。 */
export async function acquireMeta(config) {
  const cfg = resolveAcquireConfig(config);
  const pool = dirInfo(cfg.poolDir);
  const download = dirInfo(cfg.downloadDir);
  const scansci = await commandAvailable(cfg.scansciBin);
  const cnkiCfg = cfg.sources?.cnki || {};
  const cnkiCommand = cnkiCfg.command || 'cnki-mcp';
  const cnki = cnkiCfg.enabled === false ? false : await commandAvailable(cnkiCommand);
  return {
    pool: { ...pool, candidates: pool.exists ? readPool(cfg).total : 0 },
    download,
    scansci: {
      bin: cfg.scansciBin,
      available: scansci,
      hint: scansci ? '' : '未找到 scansci-pdf：取件通道走它。安装后跑 `scansci-pdf check` 自检；沙箱里要设 SCANSCI_PDF_DATA_DIR。',
    },
    sources: [
      { id: 'crossref', label: 'Crossref', available: true, note: '无需配置；全学科题录' },
      { id: 'openalex', label: 'OpenAlex', available: true, note: '无需配置；引用数/全学科' },
      { id: 'cnki', label: '知网 CNKI', available: cnki, note: cnki ? `走 ${cnkiCommand}` : `需安装并配置 ${cnkiCommand}（GPL-3.0，进程外调用）` },
      { id: 'scansci', label: 'scansci-pdf', available: scansci, note: scansci ? '多源聚合（OpenAlex/Crossref/S2/NCPSSD）' : '未安装' },
    ],
  };
}

// ------------------------------------------------------------------ 检索

function cleanAuthors(list) {
  const out = [];
  for (const entry of Array.isArray(list) ? list : []) {
    let name = '';
    if (typeof entry === 'string') name = entry;
    else if (entry && typeof entry === 'object') {
      name = [entry.given, entry.family].filter(Boolean).join(' ')
        || entry.name
        || [entry.firstName, entry.lastName].filter(Boolean).join(' ')
        || '';
    }
    name = String(name).replace(/\s+/g, ' ').trim();
    if (name) out.push(name);
  }
  return out.slice(0, 12);
}

function normalizeCandidate(record, source) {
  const doi = normDoi(record?.doi || record?.DOI || '');
  const year = Number(record?.year || record?.issued_year || 0) || null;
  return {
    doi,
    title: String(record?.title || '').replace(/\s+/g, ' ').trim(),
    authors: cleanAuthors(record?.authors || record?.author),
    year,
    journal: String(record?.journal || record?.venue || record?.container_title || '').trim(),
    url: String(record?.url || (doi ? `https://doi.org/${doi}` : '')).trim(),
    source,
  };
}

async function httpJson(url, { headers = {}, timeout = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const init = {
    headers: { 'user-agent': 'dsh-lectero (literature manager; local use)', accept: 'application/json', ...headers },
    signal: controller.signal,
  };
  // 检索 API 走网络出口：与取件通道保持一致（scansci 用 socks5://127.0.0.1:7897）。
  // Node 只有 24+ 原生支持 env proxy，老版本会把代理塞进 dispatcher。这里两者都试，
  // 目的只有一个：不因为「忘了配 NODE_USE_ENV_PROXY」就把检索判死。
  const proxy = process.env.LECTERO_SEARCH_PROXY || process.env.HTTPS_PROXY || process.env.https_proxy || '';
  let dispatcher = null;
  if (proxy) {
    try {
      const { ProxyAgent } = await import('undici');
      dispatcher = new ProxyAgent(proxy);
    } catch {
      dispatcher = null;
    }
  }
  try {
    const response = await fetch(url, dispatcher ? { ...init, dispatcher } : init);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    const reason = error?.cause?.code || error?.message || String(error);
    const hint = /ENOTFOUND|ECONNREFUSED|fetch failed|ETIMEDOUT/.test(String(reason))
      ? `（网络不通：${reason}；本机 google 不通可设 LECTERO_SEARCH_PROXY=socks5://127.0.0.1:7897）`
      : `（${reason}）`;
    throw new Error(`检索请求失败 ${hint}`);
  } finally {
    clearTimeout(timer);
  }
}

async function searchCrossref(query, { limit, yearFrom, yearTo }) {
  const params = new URLSearchParams({ query: String(query), rows: String(limit), select: 'DOI,title,author,issued,container-title,URL' });
  const filters = [];
  if (yearFrom) filters.push(`from-pub-date:${yearFrom}-01-01`);
  if (yearTo) filters.push(`until-pub-date:${yearTo}-12-31`);
  if (filters.length) params.set('filter', filters.join(','));
  const json = await httpJson(`https://api.crossref.org/works?${params.toString()}`);
  const items = json?.message?.items || [];
  return items.map((item) => normalizeCandidate({
    doi: item.DOI,
    title: Array.isArray(item.title) ? item.title[0] : item.title,
    authors: (item.author || []).map((author) => ({ given: author.given, family: author.family })),
    year: item.issued?.['date-parts']?.[0]?.[0],
    journal: Array.isArray(item['container-title']) ? item['container-title'][0] : item['container-title'],
    url: item.URL,
  }, 'crossref'));
}

async function searchOpenAlex(query, { limit, yearFrom, yearTo }) {
  const params = new URLSearchParams({ search: String(query), per_page: String(Math.min(limit, 50)) });
  const filters = [];
  if (yearFrom) filters.push(`from_publication_date:${yearFrom}-01-01`);
  if (yearTo) filters.push(`to_publication_date:${yearTo}-12-31`);
  if (filters.length) params.set('filter', filters.join(','));
  const json = await httpJson(`https://api.openalex.org/works?${params.toString()}`);
  const items = json?.results || [];
  return items.map((item) => normalizeCandidate({
    doi: item.doi,
    title: item.title || item.display_name,
    authors: (item.authorships || []).map((entry) => ({ name: entry.author?.display_name })),
    year: item.publication_year,
    journal: item.primary_location?.source?.display_name,
    url: item.url || item.doi,
  }, 'openalex'));
}

/**
 * scansci-pdf 的检索：走它的 Python 包（已装的本地 CLI），进程外调用一个短脚本。
 * 多源聚合（OpenAlex/Crossref/S2/NCPSSD）比我们自己的两个 adapter 宽，所以它排第一；
 * 探不到就当这个源失败，不影响 crossref/openalex。
 */
async function searchScansci(query, { limit = 20, yearFrom, yearTo } = {}) {
  const py = process.env.LECTERO_SCANSCI_PY || 'python3';
  // sys.stderr 与 stdout 分开：scansci 的告警绝不能把 JSON 顶部污染掉。
  const code = [
    'import json, sys',
    'from scansci_pdf.search import search_papers as sp',
    `_r = sp(${JSON.stringify(String(query))}, limit=${Number(limit) || 20})`,
    'sys.stdout.write(json.dumps(list(_r), ensure_ascii=False, default=str))',
  ].join('\n');
  const { stdout } = await execFileAsync(py, ['-c', code], {
    timeout: 45000,
    maxBuffer: 8 * 1024 * 1024,
    encoding: 'utf8',
  });
  const text = String(stdout || '').trim();
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  const parsed = start >= 0 && end > start ? JSON.parse(text.slice(start, end + 1)) : [];
  const items = Array.isArray(parsed) ? parsed : (parsed?.results || parsed?.papers || []);
  const list = yearFrom || yearTo
    ? items.filter((item) => {
      const year = Number(item.year || item.pub_year || item.published || 0) || 0;
      if (yearFrom && year && year < Number(yearFrom)) return false;
      if (yearTo && year && year > Number(yearTo)) return false;
      return true;
    })
    : items;
  return list.map((item) => normalizeCandidate({
    doi: item.doi || item.DOI,
    title: item.title,
    authors: item.authors || item.author,
    year: item.year || item.published || item.pub_year,
    journal: item.journal || item.venue || item.container,
    url: item.url,
  }, 'scansci'));
}

/**
 * 检索。每个源独立失败、互不影响；返回统一形状并顺手做跨源 DOI 去重。
 *
 * 注：知网（cnki-mcp）与 scansci 的检索都走外部进程，属可选源 —— 未配置就跳过，
 * 不在这里内嵌任何抓取逻辑（那是它们各自的活）。
 */
export async function searchPapers({ query, sources, limit, yearFrom, yearTo } = {}) {
  const needle = String(query || '').trim();
  if (!needle) return { query: '', results: [], errors: [{ source: '*', error: '检索式不能为空' }] };
  const wanted = Array.isArray(sources) && sources.length ? sources : ['crossref', 'openalex'];
  const max = Math.max(1, Math.min(Number(limit) || 30, MAX_SEARCH_RESULTS));
  const errors = [];
  const buckets = await Promise.all(wanted.map(async (source) => {
    try {
      if (source === 'crossref') return await searchCrossref(needle, { limit: max, yearFrom, yearTo });
      if (source === 'openalex') return await searchOpenAlex(needle, { limit: max, yearFrom, yearTo });
      if (source === 'scansci') return await searchScansci(needle, { limit: max, yearFrom, yearTo });
      if (source === 'cnki') {
        errors.push({ source, error: `${source} 检索需要外部 cnki-mcp（GPL-3.0，进程外调用）；插件内先支持 crossref/openalex/scansci` });
        return [];
      }
      errors.push({ source, error: '未知检索源' });
      return [];
    } catch (error) {
      errors.push({ source, error: error?.message || String(error) });
      return [];
    }
  }));
  const byDoi = new Map();
  const results = [];
  for (const bucket of buckets) {
    for (const entry of bucket) {
      if (!entry.title) continue;
      const key = entry.doi || normTitleTight(entry.title);
      if (byDoi.has(key)) continue;
      byDoi.set(key, true);
      results.push(entry);
    }
  }
  return { query: needle, results, errors };
}

// ------------------------------------------------------------------ 候选池

function queueFilePath(cfg, date = new Date()) {
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return path.join(cfg.downloadDir, `acquire-queue-${stamp}.csv`);
}

/** 读候选池：优先读当天的队列文件；同时把库外的 `all_candidates.csv` 统计出来（只读）。 */
export function readPool(config) {
  const cfg = resolveAcquireConfig(config);
  const file = queueFilePath(cfg);
  let queue = [];
  try {
    queue = rowsToRecords(parseCsv(fs.readFileSync(file, 'utf8')));
  } catch {
    queue = [];
  }
  let externalTotal = 0;
  try {
    const external = path.join(cfg.poolDir, 'all_candidates.csv');
    if (fs.existsSync(external)) {
      externalTotal = Math.max(0, rowsToRecords(parseCsv(fs.readFileSync(external, 'utf8'))).length);
    }
  } catch {
    externalTotal = 0;
  }
  return { file, queue, total: queue.length, externalTotal, columns: POOL_COLUMNS };
}

/** 追加候选到**自己**的队列文件；绝不改 `all_candidates.csv`。 */
export function appendToPool(config, records) {
  const cfg = resolveAcquireConfig(config);
  const list = Array.isArray(records) ? records : [];
  if (!list.length) return { written: 0, file: queueFilePath(cfg) };
  fs.mkdirSync(cfg.downloadDir, { recursive: true });
  const file = queueFilePath(cfg);
  const exists = fs.existsSync(file);
  const lines = list.map((record) => toCsvRow(record));
  const payload = `${exists ? '' : csvHeader() + '\n'}${lines.join('\n')}\n`;
  fs.appendFileSync(file, payload, 'utf8');
  return { written: list.length, file };
}

// ------------------------------------------------------------------ 取件

/** 内存任务表：与 Zotero 迁移任务同构，UI 轮询 /acquire/fetch/status。 */
export function createFetchRunner({ config, logger } = {}) {
  const jobs = new Map();
  let activeJob = null;

  function prune() {
    while (jobs.size > FETCH_JOB_LIMIT) {
      let victim = null;
      for (const job of jobs.values()) {
        if (job === activeJob || job.status === 'running') continue;
        victim = job;
        break;
      }
      if (!victim) return;
      jobs.delete(victim.jobId);
    }
  }

  function publicJob(job) {
    return {
      jobId: job.jobId,
      status: job.status,
      total: job.total,
      processed: job.processed,
      ok: job.results.filter((item) => item.verdict === 'ok').length,
      suspect: job.results.filter((item) => item.verdict === 'suspect').length,
      fake: job.results.filter((item) => item.verdict === 'fake' || item.verdict === 'missing').length,
      results: job.results,
      log: job.log.slice(-40),
      startedAt: job.startedAt,
      endedAt: job.endedAt || null,
      error: job.error || null,
    };
  }

  async function runScansci(cfg, dois, log) {
    const args = ['batch', ...dois, '--output-dir', cfg.downloadDir];
    log(`$ ${cfg.scansciBin} ${args.join(' ')}`);
    return new Promise((resolve) => {
      const child = spawn(cfg.scansciBin, args, {
        env: { ...process.env, ...cfg.scansciEnv },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => {
        try { child.kill('SIGKILL'); } catch { /* ignore */ }
        resolve({ ok: false, error: '取件超时', stdout, stderr });
      }, SCANSCI_TIMEOUT);
      child.stdout?.on('data', (chunk) => {
        const text = String(chunk);
        stdout += text;
        for (const line of text.split(/\r?\n/)) if (line.trim()) log(line.trim());
      });
      child.stderr?.on('data', (chunk) => {
        const text = String(chunk);
        stderr += text;
        for (const line of text.split(/\r?\n/)) if (line.trim()) log(line.trim());
      });
      child.on('error', (error) => {
        clearTimeout(timer);
        resolve({ ok: false, error: error?.message || String(error), stdout, stderr });
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        resolve({ ok: code === 0, code, stdout, stderr });
      });
    });
  }

  /** 在下载目录里找这篇的 PDF：先按 `10.xxxx_yyy.pdf` 命名约定，再按 DOI 片段模糊找。 */
  function locatePdf(dir, doi) {
    let entries;
    try {
      entries = fs.readdirSync(dir);
    } catch {
      return null;
    }
    const pdfs = entries.filter((name) => /\.pdf$/i.test(name));
    const flat = String(doi || '').replace(/[^\w.-]+/g, '_');
    const exact = pdfs.find((name) => name.replace(/\.pdf$/i, '') === flat);
    if (exact) return path.join(dir, exact);
    const tail = String(doi || '').split('/').pop()?.toLowerCase();
    if (!tail) return null;
    const fuzzy = pdfs.find((name) => name.toLowerCase().includes(tail));
    return fuzzy ? path.join(dir, fuzzy) : null;
  }

  async function start(items) {
    const cfg = resolveAcquireConfig(config);
    const list = (Array.isArray(items) ? items : [])
      .map((item) => ({ doi: normDoi(item?.doi), title: String(item?.title || '').trim() }))
      .filter((item) => item.doi || item.title);
    if (!list.length) return { error: '没有可取的条目（需要 DOI 或题名）' };
    if (activeJob && activeJob.status === 'running') {
      return { error: '已有取件任务在跑', jobId: activeJob.jobId };
    }
    const job = {
      jobId: randomUUID(),
      status: 'running',
      total: list.length,
      processed: 0,
      results: [],
      log: [],
      startedAt: Date.now(),
      endedAt: null,
      error: null,
    };
    jobs.set(job.jobId, job);
    activeJob = job;
    prune();
    const log = (line) => job.log.push(`[${new Date().toISOString().slice(11, 19)}] ${line}`);

    (async () => {
      try {
        fs.mkdirSync(cfg.downloadDir, { recursive: true });
        const dois = list.map((item) => item.doi).filter(Boolean);
        let run = { ok: true };
        if (dois.length) run = await runScansci(cfg, dois, log);
        if (!run.ok && run.error) log(`取件进程异常：${run.error}`);
        // 无论 scansci 怎么说，都以验真结果为准。
        for (const item of list) {
          const pdfPath = item.doi ? locatePdf(cfg.downloadDir, item.doi) : null;
          job.results.push({ doi: item.doi, title: item.title, path: pdfPath, verdict: pdfPath ? 'pending' : 'missing', reasons: pdfPath ? [] : ['下载目录里没找到对应 PDF'] });
          job.processed += 1;
        }
        const pending = job.results.filter((item) => item.path);
        if (pending.length) {
          log(`验真 ${pending.length} 篇…`);
          const verified = await verifyMany(
            pending.map((item) => item.path),
            pending.map((item) => ({ doi: item.doi, title: item.title })),
          );
          for (let i = 0; i < pending.length; i += 1) {
            pending[i].verdict = verified[i].verdict;
            pending[i].reasons = verified[i].reasons;
            pending[i].bytes = verified[i].bytes;
            pending[i].pages = verified[i].pages;
          }
        }
        job.status = 'done';
        log(`完成：ok ${job.results.filter((r) => r.verdict === 'ok').length} / 可疑 ${job.results.filter((r) => r.verdict === 'suspect').length} / 假件 ${job.results.filter((r) => r.verdict === 'fake' || r.verdict === 'missing').length}`);
      } catch (error) {
        job.status = 'failed';
        job.error = error?.message || String(error);
        log(`失败：${job.error}`);
      } finally {
        job.endedAt = Date.now();
        if (activeJob === job) activeJob = null;
      }
    })();

    return { jobId: job.jobId };
  }

  function status(jobId) {
    const requested = String(jobId || '').trim();
    const job = requested ? jobs.get(requested) : (activeJob || Array.from(jobs.values()).pop());
    if (!job) return null;
    return publicJob(job);
  }

  return { start, status };
}

// ------------------------------------------------------------------ 入库骨架

function slugAscii(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x00-\x7F]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const STOPWORDS = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'on', 'for', 'to', 'with', 'from', 'at', 'by', 'study', 'analysis']);

/**
 * 生成笔记骨架。
 *
 * 硬规则（`_meta/AGENTS.md`）：**绝不编造 DOI/年份/页码/数值**。所以这里只填能确定
 * 的东西，正文每个待核对的地方都是 `_（待核）_`；`reliability` 默认 `derived`
 * （没读过就是没读过）。
 */
export function draftCard(candidate, { today = new Date() } = {}) {
  const title = String(candidate?.title || '').replace(/\s+/g, ' ').trim();
  const doi = normDoi(candidate?.doi);
  const year = Number(candidate?.year || 0) || null;
  const authors = cleanAuthors(candidate?.authors);
  const journal = String(candidate?.journal || '').trim();
  const firstName = authors[0] || '';
  // 作者项的两种写法要分开处理：「Müller, Hans」姓在前；「Hans Müller」姓在后。
  // 中文名（「王强」）没有 ASCII 姓，slug 为空 → id 退回 `anon`，由人补。
  const firstSurname = firstName.includes(',')
    ? firstName.split(',')[0]
    : (firstName.split(/\s+/).pop() || firstName);
  const firstAscii = slugAscii(firstSurname);
  const words = (title.toLowerCase().match(/[a-z][a-z0-9-]+/g) || [])
    .filter((word) => !STOPWORDS.has(word))
    .slice(0, 5)
    .join('-');
  const idPrefix = `${year || 'YYYY'}-${firstAscii || 'anon'}`;
  const id = `${idPrefix}-${words || 'untitled'}`;
  const lines = [
    '---',
    `id: ${id}`,
    `title: ${title}`,
    `authors: [${authors.map((name) => (/\s|,/.test(name) ? `"${name}"` : name)).join(', ')}]`,
    `year: ${year || '_（待核）_'}`,
    'type: article',
    `journal: ${journal}`,
    `doi: ${doi}`,
    `source: _raw/pdf/${id}.pdf`,
    'reliability: derived',
    'extracted: false',
    '---',
    '',
    `# ${title || '（题名待填）'}`,
    '',
    '## 摘要',
    '',
    '_（待核）_',
    '',
    '## 方法',
    '',
    '_（待核）_',
    '',
    '## 结论',
    '',
    '_（待核）_',
    '',
    '## 待填',
    '',
    '- [ ] 读全文并核对上面每个 `_（待核）_`',
    '- [ ] 填写 region / method / topic 受控词表字段',
    '- [ ] 数值必须带页码出处；查不到就写「未给出」',
    '',
  ];
  const unknown = [];
  if (!authors.length) unknown.push('authors');
  if (!year) unknown.push('year');
  if (!doi) unknown.push('doi');
  if (!journal) unknown.push('journal');
  return { id, markdown: lines.join('\n'), unknown, generatedAt: today.toISOString() };
}

/**
 * 判重（供 /acquire/dup-check 与 /acquire/draft 用）。library 是 service 的论文快照。
 */
export function checkDuplicates(candidates, library) {
  return classifyBatch(candidates, library);
}

export { classifyDuplicate };
