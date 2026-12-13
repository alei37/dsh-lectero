/**
 * lib/dedupe.js 的回归测试 —— 判据是从库维护侧规范移植来的，改错会直接
 * 造成「重复入库」或「误合并两篇」。这里把规范里的每个分支都钉成断言。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  SIBLING_PREFIX, classifyBatch, classifyDuplicate, normDoi, normTitle, normTitleTight, titleLanguage,
} from '../lib/dedupe.js';

// ---------------------------------------------------------------- 归一化
// DOI：只做五步，绝不折叠刊名缩写段（规范实测：双 j = 200，单 j = 404，是两本刊）。
assert.equal(normDoi('https://doi.org/10.1029/2020JB020000'), '10.1029/2020jb020000');
assert.equal(normDoi('doi:10.1029/2020jb020000'), '10.1029/2020jb020000');
assert.equal(normDoi('  "10.1029/2020jb020000#批注"  '), '10.1029/2020jb020000'.toLowerCase());
assert.equal(normDoi('10.1029/2020jb020000 # 尾注'), '10.1029/2020jb020000');
assert.equal(normDoi(''), '');
// 刊名缩写不得折叠：j.jvolgeores 与 jvolgeores 必须仍然是两个不同的键。
assert.notEqual(normDoi('10.1016/j.jvolgeores.2008.04.017'), normDoi('10.1016/jvolgeores.2008.04.017'));

// 题名整串键：上下标折叠 + 去冒号 + 压空白 + 小写。
assert.equal(normTitle('CO₂ and CH₄ exchange'), 'co2 and ch4 exchange');
assert.equal(normTitle('Deep structure：a review'), normTitle('Deep structure a review'));
// tight 键：去所有空白与标点，对「从文件名截断丢空格」免疫。
assert.equal(normTitleTight('A study of noisy environments'), normTitleTight('astudyofnoisyenvironments'));
assert.equal(normTitleTight('剪切波分裂：腾冲'), normTitleTight('剪切波分裂 腾冲'));
assert.equal(titleLanguage('Crustal anisotropy in Europe'), 'en');
assert.equal(titleLanguage('腾冲火山区剪切波分裂'), 'zh');

// ---------------------------------------------------------------- 夹具
const LIBRARY = [
  {
    id: '2020-yang-paleoearthquake-qingfengling',
    title: 'Paleoearthquake on the Qingfengling seismic fault',
    year: 2020,
    doi: '10.1016/j.jseaes.2020.104200',
  },
  {
    id: '2019-marra-ambient-noise-anisotropy-europe',
    title: 'Crustal anisotropy in Europe from ambient noise',
    year: 2019,
    doi: '',
  },
  {
    id: '2015-wang-shuaijun-menghai-gengma-luxi',
    title: 'Upper crustal anisotropy in the Menghai-Gengma-Luxi region from shear wave splitting',
    year: 2015,
    doi: '10.1016/j.tecto.2015.01.001',
  },
  {
    id: '2016-wang-shuaijun-menghai-gengma-luxi-noisy',
    title: 'Upper crustal anisotropy in the Menghai-Gengma-Luxi region from ambient noise tomography',
    year: 2016,
    doi: '10.1016/j.tecto.2016.02.002',
  },
  {
    id: '2021-zhang-crustal-sks-splitting-yunnan',
    title: '地壳各向异性与云南地区的 SKS 分裂',
    year: 2021,
    doi: '',
  },
  // authors 写法不兼容：这一条的 authors 形状不能影响任何判定。
  {
    id: '2022-li-short',
    title: 'Short title test',
    year: 2022,
    doi: '10.1000/short',
    authors: ['Li', 'Wei'],
  },
];

// ---------------------------------------------------------------- 分支 1：DOI
const byDoi = classifyDuplicate({ doi: 'https://doi.org/10.1016/J.JSEAES.2020.104200#x', title: '完全不同的题名' }, LIBRARY);
assert.equal(byDoi.verdict, 'same');
assert.equal(byDoi.basis, 'doi');
assert.equal(byDoi.matches[0].id, '2020-yang-paleoearthquake-qingfengling');

// ---------------------------------------------------------------- 分支 2：整串题名
const byTitle = classifyDuplicate({ title: 'Crustal anisotropy in Europe from ambient noise' }, LIBRARY);
assert.equal(byTitle.verdict, 'same');
assert.equal(byTitle.basis, 'title');
assert.equal(byTitle.matches[0].id, '2019-marra-ambient-noise-anisotropy-europe');

// ---------------------------------------------------------------- 分支 3：tight 题名（丢空格）
const byTight = classifyDuplicate({ title: 'Crustal anisotropy in Europe fromambientnoise' }, LIBRARY);
assert.equal(byTight.verdict, 'same');
assert.equal(byTight.basis, 'title-tight');

// ---------------------------------------------------------------- 分支 4：姊妹研究只提示不合并
// 题名主干相同、后半段不同、同年前后、DOI 不同 —— 规范里说的「同组姊妹篇」。
const SIBLING_LIBRARY = [
  {
    id: '2015-wang-menghai-splitting',
    title: 'Upper crustal anisotropy in the Menghai-Gengma-Luxi region of Yunnan',
    year: 2015,
    doi: '10.1016/j.tecto.2015.01.001',
  },
];
const sibling = classifyDuplicate({
  title: 'Upper crustal anisotropy in the Menghai-Gengma-Luxi region of Yunnan and its tectonic implication',
  year: 2016,
  doi: '10.1002/2016jb012345',
}, SIBLING_LIBRARY);
assert.equal(sibling.verdict, 'sibling');
assert.equal(sibling.basis, 'title-prefix');
assert.ok(sibling.matches[0].prefix >= SIBLING_PREFIX);
// 年份差 >= 2 时不允许再判姊妹（规范：|候选年 − 库内年| >= 2 ⇒ 人工核）。
const notSibling = classifyDuplicate({
  title: 'Upper crustal anisotropy in the Menghai-Gengma-Luxi region of Yunnan and its tectonic implication',
  year: 2019,
  doi: '10.1002/2019jb012345',
}, SIBLING_LIBRARY);
assert.equal(notSibling.verdict, 'different', '年份差 >= 2 不应判姊妹研究');
// DOI 相同则仍是同一篇，不能因为题名不同就跳过第一支。
const sameDoiDespiteTitle = classifyDuplicate({
  title: 'Upper crustal anisotropy in the Menghai-Gengma-Luxi region of Yunnan and more',
  year: 2016,
  doi: '10.1016/j.tecto.2015.01.001',
}, SIBLING_LIBRARY);
assert.equal(sameDoiDespiteTitle.verdict, 'same');
assert.equal(sameDoiDespiteTitle.basis, 'doi');

// ---------------------------------------------------------------- 分支 5：整串题名相等 ⇒ 同一篇
const exact = classifyDuplicate({ title: '地壳各向异性与云南地区的 SKS 分裂' }, LIBRARY);
assert.equal(exact.verdict, 'same', '同语种整串相等应判同一篇');
assert.equal(exact.basis, 'title');

// ---------------------------------------------------------------- 不变量：作者数不参与
// 只把题名/DOI 完全相同、authors 形状不同的两条放在库里，判定必须一致。
const withShapesA = classifyDuplicate({ title: 'Deep structure a review' }, [
  { id: 'a', title: 'Deep structure a review', year: 2020, doi: '' },
]);
const withShapesB = classifyDuplicate({ title: 'Deep structure a review' }, [
  { id: 'a', title: 'Deep structure a review', year: 2020, doi: '', authors: ['Gao', 'Yuan'] },
]);
assert.deepEqual(withShapesA.matches, withShapesB.matches);
assert.equal(withShapesA.verdict, withShapesB.verdict);

// 空候选不炸。
assert.equal(classifyDuplicate({}, LIBRARY).verdict, 'different');
assert.equal(classifyDuplicate(null, LIBRARY).verdict, 'different');

// ---------------------------------------------------------------- 批量：批内去重
const batch = classifyBatch([
  { doi: '10.1029/x', title: 'one' },
  { doi: 'https://doi.org/10.1029/X', title: 'one again' },
  { title: 'totally unrelated title' },
], LIBRARY);
assert.equal(batch.length, 3);
assert.equal(batch[1].basis, 'self');
assert.equal(batch[2].verdict, 'different');

// ---------------------------------------------------------------- 真库抽样（存在才跑）
const KB = process.env.LECTERO_TEST_KB || path.join(os.homedir(), 'dsh', 'knowledge_base');
if (fs.existsSync(KB)) {
  const { scanPapers } = await import('../lib/kb.js');
  const { papers } = scanPapers(KB);
  if (papers.length > 0) {
    // 库里每一条都必须能和自己判成「同一篇」——否则判重把已有文献漏掉，
    // 下一次入库就会建出重复笔记。
    const sample = papers.filter((paper) => paper.type !== 'synthesis').slice(0, 25);
    for (const paper of sample) {
      const result = classifyDuplicate({ doi: paper.doi, title: paper.title, year: paper.year }, papers);
      assert.equal(result.verdict, 'same', `库里已有的一篇应判同一篇: ${paper.id}`);
      assert.ok(result.matches.some((item) => item.id === paper.id), `应命中自身: ${paper.id}`);
    }
    console.log(`dedupe: 真库 ${sample.length} 条自判同一篇通过（库内共 ${papers.length} 篇）`);
  }
}

console.log('dedupe tests passed');
