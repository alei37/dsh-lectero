/**
 * 采集链路里「不需要外网、不需要真库」的两个模块的回归测试：
 *   lib/verify.js   —— 验真（假 PDF 必须判死，真 PDF 不能被误杀）
 *   lib/acquire.js  —— 候选池 CSV、入库骨架、配置解析、取件任务的失败路径
 *
 * 合在 `npm test` 里跑，所以**绝不能**碰真实 KB 或真实 _inbox。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import {
  POOL_COLUMNS, appendToPool, createFetchRunner, csvHeader, draftCard, parseCsv, readPool,
  resolveAcquireConfig, toCsvRow,
} from '../lib/acquire.js';
import { verifyMany, verifyPdf } from '../lib/verify.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lectero-acquire-'));

// ---------------------------------------------------------------- CSV
assert.equal(csvHeader(), POOL_COLUMNS.join(','));
assert.equal(toCsvRow({ doi: '10.1/x', title: 'A, B "quoted"' }), '10.1/x,"A, B ""quoted""",,,,,');
const parsed = parseCsv('doi,title,year\r\n10.1/x,"Ti, tle",2020\r\n');
assert.deepEqual(parsed[0], ['doi', 'title', 'year']);
assert.deepEqual(parsed[1], ['10.1/x', 'Ti, tle', '2020']);
// BOM 与空行不能变成幽灵记录。
assert.deepEqual(parseCsv('\uFEFFa,b\n\n1,2\n').length, 2);

// ---------------------------------------------------------------- 配置解析
const cfg = resolveAcquireConfig({
  acquire: { poolDir: '/pool', downloadDir: '/dl', scansciBin: '/bin/scansci-pdf', scansciEnv: { A: 1 } },
});
assert.equal(cfg.poolDir, '/pool');
assert.equal(cfg.downloadDir, '/dl');
assert.equal(cfg.scansciBin, '/bin/scansci-pdf');
assert.deepEqual(cfg.scansciEnv, { A: '1' });
// 缺配置必须能降级成默认值，不能抛。
const fallback = resolveAcquireConfig({});
assert.ok(fallback.poolDir.length > 0);
assert.equal(fallback.scansciBin, 'scansci-pdf');

// ---------------------------------------------------------------- 候选池：只追加自己的队列
const poolDir = path.join(tmp, 'pool');
fs.mkdirSync(poolDir, { recursive: true });
fs.writeFileSync(path.join(poolDir, 'all_candidates.csv'), 'doi,title\n10.999/x,External Row\n');
const poolConfig = { acquire: { poolDir, downloadDir: poolDir } };
const write = appendToPool(poolConfig, [
  { doi: '10.1000/a', title: 'First', authors: 'Li Wei; Wang Fang', year: 2020, journal: 'J', source: 'crossref' },
  { doi: '10.1000/b', title: 'Second', year: 2021 },
]);
assert.equal(write.written, 2);
const pool = readPool(poolConfig);
assert.equal(pool.queue.length, 2);
assert.equal(pool.queue[0].title, 'First');
assert.equal(pool.externalTotal, 1, 'readPool must still see the external pool (read-only)');
const externalBefore = fs.readFileSync(path.join(poolDir, 'all_candidates.csv'), 'utf8');
appendToPool(poolConfig, [{ doi: '10.1000/c', title: 'Third', year: 2022 }]);
assert.equal(fs.readFileSync(path.join(poolDir, 'all_candidates.csv'), 'utf8'), externalBefore,
  'all_candidates.csv is a library-side artifact — never write it');

// ---------------------------------------------------------------- 入库骨架
const draft = draftCard({
  title: 'Upper crustal anisotropy from shear wave splitting',
  doi: 'https://doi.org/10.1000/ABC',
  authors: ['Müller, Hans', 'Wang Li'],
  year: 2015,
  journal: 'Tectonophysics',
});
assert.match(draft.id, /^2015-muller-upper-crustal-anisotropy-shear/, 'id must be year-firstauthor-ascii');
assert.ok(draft.markdown.includes('doi: 10.1000/abc'), 'DOI must be normalized');
assert.ok(draft.markdown.includes('reliability: derived'), 'unread paper defaults to derived');
assert.ok(draft.markdown.includes('_（待核）_'), 'numbers must be left blank, never invented');
assert.deepEqual(draft.unknown, []);
const bare = draftCard({ title: 'Only A Title' });
assert.deepEqual(bare.unknown.sort(), ['authors', 'doi', 'journal', 'year']);
assert.ok(bare.markdown.includes('year: _（待核）_'), 'unknown year must not be guessed');

// ---------------------------------------------------------------- 验真
const htmlAsPdf = path.join(tmp, 'blocked.pdf');
fs.writeFileSync(htmlAsPdf, '<!DOCTYPE html><html><body>Access denied</body></html>');
const htmlVerdict = await verifyPdf(htmlAsPdf);
assert.equal(htmlVerdict.verdict, 'fake');
assert.equal(htmlVerdict.magic, false);

const missing = await verifyPdf(path.join(tmp, 'nope.pdf'));
assert.equal(missing.verdict, 'missing');

const truncated = path.join(tmp, 'truncated.pdf');
fs.writeFileSync(truncated, '%PDF-1.4\n' + 'x'.repeat(2000));
const truncatedVerdict = await verifyPdf(truncated);
assert.notEqual(truncatedVerdict.verdict, 'ok', 'a body without %%EOF must never be ok');

// 造一篇真 PDF（最下的 minimalPdfWithText 写离线 xref）；pdfinfo 缺失就跳过这一段，
// 但要把这件事说出来，不能静默少测。
let madeReal = false;
const hasPdfinfo = await import('node:child_process').then(({ execFileSync }) => {
  try { execFileSync('pdfinfo', ['-v'], { stdio: 'ignore' }); return true; } catch { return false; }
});
if (hasPdfinfo) {
  const realPath = path.join(tmp, 'real.pdf');
  fs.writeFileSync(realPath, minimalPdfWithText('Expected Title'));
  const real = await verifyPdf(realPath, { title: 'Expected Title' });
  assert.equal(real.pages, 1, 'minimal PDF must have exactly one page');
  assert.equal(real.magic, true);
  assert.equal(real.eof, true);
  assert.equal(real.verdict, 'ok', `minimal PDF should verify ok, got ${real.verdict} (${real.reasons.join('; ')})`);
  // 期望对不上时只降级为 suspect，绝不判死 —— 扫描件本来就没有文本层。
  const mismatched = await verifyPdf(realPath, { doi: '10.9999/not-there', title: 'Some Other Paper Entirely' });
  assert.equal(mismatched.verdict, 'suspect');
  madeReal = true;
}

const batch = await verifyMany([htmlAsPdf, path.join(tmp, 'nope.pdf')], [{}, {}]);
assert.deepEqual(batch.map((item) => item.verdict), ['fake', 'missing']);

// ---------------------------------------------------------------- 取件任务失败路径
const runner = createFetchRunner({ config: { acquire: { poolDir, downloadDir: path.join(tmp, 'dl'), scansciBin: '/nonexistent/scansci-pdf' } } });
assert.equal((await runner.start([])).error !== undefined, true, 'empty fetch must be rejected');
const started = await runner.start([{ doi: '10.1000/never', title: 'Never Downloaded' }]);
assert.ok(started.jobId);
let job = null;
for (let attempt = 0; attempt < 100; attempt += 1) {
  job = runner.status(started.jobId);
  if (job && job.status !== 'running') break;
  await new Promise((resolve) => setTimeout(resolve, 20));
}
assert.equal(job.status, 'done');
assert.equal(job.results[0].verdict, 'missing', 'no PDF found must never be reported as ok');
assert.ok(job.log.some((line) => line.includes('scansci-pdf')), 'job log should show the attempted command');
assert.equal(runner.status('nope'), null);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`acquire tests passed${madeReal ? '' : '（缺少真实 PDF 夹具，已跳过 ok 分支）'}`);

/** 一个足够让 pdfinfo 读出页数、pdftotext 读出文字的极小 PDF。 */
function minimalPdfWithText(text) {
  const stream = `BT /F1 24 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(out.length);
    out += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) out += `${String(offset).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return out;
}
