/**
 * lib/verify.js — 取件之后的「这篇 PDF 到底是不是它」的验真。
 *
 * 为什么必须自己做：scansci-pdf 的 `_verify_batch_results`（main.py:578）只检查
 * 文件在不在盘上，不看内容。库维护侧（_meta/AGENTS-MAINT.md:37-49）因此写了两条
 * 血泪纪律 —— publisher-batch 会把 Cloudflare 拦截页写成 262144 B 的 `.pdf` 并照样
 * 计 success；另有一种情况是退出码报 not_in_library 但盘上其实是真 PDF。纪律一直
 * 是人工执行的，这里把它变成代码。
 *
 * 判定分三层，按可靠性从高到低：
 *   1. 结构：首 1KB 有 `%PDF-`，尾部有 `%%EOF`，pdfinfo 能读出页数 ≥ 1。
 *   2. 体积：整篇 <= 32KB 且没有 `%%EOF`、或恰好等于 CF 残片的 262144 B 特征时加权可疑。
 *   3. 内容：首页文本里能否命中期望 DOI / 题名（命中也只能算通过，命中不了不判死）。
 *
 * **不信任何调用方给的「成功」。** exit code、summary 计数、文件名，全都不算证据。
 */

import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { normDoi, normTitleTight } from './dedupe.js';

const execFileAsync = promisify(execFile);

/** Cloudflare / WAF 拦截页落在盘上的常见形态。 */
const CF_STUB_BYTES = 262144;
/** 小于这个体积的正常论文几乎不存在（一页纯文字也有 20KB+）。 */
const TINY_BYTES = 32 * 1024;

function readHeadAndTail(filePath, headSize = 1024, tailSize = 2048) {
  const stat = fs.statSync(filePath);
  const size = stat.size;
  // 用 open + read 两次只读首尾，避免把几 MB 整个读进内存。
  const fd = fs.openSync(filePath, 'r');
  try {
    const head = Buffer.alloc(Math.min(headSize, size));
    fs.readSync(fd, head, 0, head.length, 0);
    const tail = Buffer.alloc(Math.min(tailSize, size));
    fs.readSync(fd, tail, 0, tail.length, Math.max(0, size - tail.length));
    return { size, head: head.toString('latin1'), tail: tail.toString('latin1') };
  } finally {
    fs.closeSync(fd);
  }
}

async function runCommand(command, args, { timeout = 20000 } = {}) {
  try {
    const { stdout } = await execFileAsync(command, args, {
      timeout,
      maxBuffer: 4 * 1024 * 1024,
      encoding: 'utf8',
    });
    return { ok: true, stdout };
  } catch (error) {
    return { ok: false, error: error?.message || String(error), stdout: error?.stdout || '' };
  }
}

/** 页数：pdfinfo 优先，mutool 兜底；两个都没有就返回 null（不判死）。 */
async function countPages(filePath) {
  const info = await runCommand('pdfinfo', [filePath]);
  if (info.ok) {
    const match = /^Pages:\s+(\d+)/m.exec(info.stdout);
    if (match) return Number(match[1]);
  }
  const mutool = await runCommand('mutool', ['info', filePath]);
  if (mutool.ok) {
    const match = /Pages:\s+(\d+)/.exec(mutool.stdout);
    if (match) return Number(match[1]);
  }
  return null;
}

async function firstPageText(filePath) {
  const text = await runCommand('pdftotext', ['-f', '1', '-l', '1', '-layout', filePath, '-']);
  if (text.ok) return text.stdout;
  const raw = await runCommand('pdftotext', ['-f', '1', '-l', '1', filePath, '-']);
  return raw.ok ? raw.stdout : '';
}

/**
 * 验一篇 PDF。
 *
 * @param {string} filePath
 * @param {{doi?:string, title?:string}} [expected] 期望的 DOI / 题名（来自候选池或取件任务）
 * @returns {Promise<{path:string, exists:boolean, verdict:'ok'|'suspect'|'fake'|'missing',
 *   bytes:number|null, pages:number|null, magic:boolean, eof:boolean,
 *   doiOnFirstPage:boolean, titleHit:boolean, reasons:string[]}>}
 */
export async function verifyPdf(filePath, expected = {}) {
  const reasons = [];
  const base = {
    path: String(filePath || ''),
    exists: false,
    verdict: 'missing',
    bytes: null,
    pages: null,
    magic: false,
    eof: false,
    doiOnFirstPage: false,
    titleHit: false,
    reasons,
  };
  let stat;
  try {
    stat = fs.statSync(base.path);
  } catch {
    reasons.push('文件不存在');
    return base;
  }
  if (!stat.isFile()) {
    reasons.push('不是文件');
    return base;
  }
  base.exists = true;
  base.bytes = stat.size;

  let head;
  let tail;
  try {
    ({ head, tail } = readHeadAndTail(base.path));
  } catch (error) {
    reasons.push(`读不了文件：${error.message}`);
    base.verdict = 'suspect';
    return base;
  }

  base.magic = /^%PDF-\d\.\d/.test(head);
  base.eof = /%%EOF/.test(tail);
  if (!base.magic) {
    // 拦截页/HTML 残片：内容层面已经判死，不必再往下跑外部命令。
    reasons.push('首部没有 %PDF- 魔术字节（很可能是 HTML 拦截页写成了 .pdf）');
    base.verdict = 'fake';
    return base;
  }
  if (!base.eof) reasons.push('尾部缺 %%EOF，文件可能被截断');

  const pages = await countPages(base.path);
  base.pages = pages;
  if (pages === null) {
    reasons.push('pdfinfo/mutool 都没能读出版页数');
  } else if (pages < 1) {
    reasons.push(`页数异常（${pages}）`);
  }

  // 内容层：只有拿到首页文本才有意义。
  let text = '';
  if (pages === null || pages >= 1) {
    text = await firstPageText(base.path);
  }
  if (text) {
    const needleDoi = normDoi(expected?.doi);
    if (needleDoi && normDoi(text).includes(needleDoi)) base.doiOnFirstPage = true;
    const needleTitle = normTitleTight(expected?.title);
    if (needleTitle) {
      const haystackTight = normTitleTight(text);
      // 题名较长时允许截断匹配：首页文本常被 OCR 打散，取前 40 字的 tight 键更稳。
      base.titleHit = haystackTight.includes(needleTitle)
        || (needleTitle.length > 40 && haystackTight.includes(needleTitle.slice(0, 40)));
    }
  }

  const hasExpectation = Boolean(normDoi(expected?.doi)) || Boolean(normTitleTight(expected?.title));
  const tiny = base.bytes < TINY_BYTES;
  const cfStub = base.bytes === CF_STUB_BYTES && !base.eof;

  if (!base.magic) {
    base.verdict = 'fake';
  } else if (cfStub || (tiny && !base.eof)) {
    reasons.push(`体积特征可疑（${base.bytes} 字节${cfStub ? '，正是拦截残片的尺寸' : ''}）`);
    base.verdict = 'fake';
  } else if (!base.eof || pages === null || pages < 1 || (tiny && !text.trim())) {
    base.verdict = 'suspect';
  } else if (hasExpectation && !base.doiOnFirstPage && !base.titleHit) {
    // 结构完全正常但首页对不上：可能是预印本题名差异、扫描件无文本层、或取错了篇。
    // 不判死 —— 扫描件本来就没有文本层，判死会误杀一批正常文献。
    reasons.push('首页没能命中期望 DOI/题名（可能是扫描件、封面页或取错篇，需人工看一眼）');
    base.verdict = 'suspect';
  } else {
    base.verdict = 'ok';
  }

  return base;
}

/** 批量验真，串行跑（pdftotext 是重进程，并发太猛会把机器拖卡）。 */
export async function verifyMany(paths, expectedList) {
  const list = Array.isArray(paths) ? paths : [];
  const out = [];
  for (let index = 0; index < list.length; index += 1) {
    const expected = Array.isArray(expectedList) ? (expectedList[index] || {}) : (expectedList || {});
    // 单篇失败不能把整批打断。
    try {
      out.push(await verifyPdf(list[index], expected));
    } catch (error) {
      out.push({
        path: String(list[index] || ''),
        exists: false,
        verdict: 'suspect',
        bytes: null,
        pages: null,
        magic: false,
        eof: false,
        doiOnFirstPage: false,
        titleHit: false,
        reasons: [`验真过程异常：${error.message}`],
      });
    }
  }
  return out;
}
