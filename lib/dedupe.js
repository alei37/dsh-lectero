/**
 * lib/dedupe.js — 「这篇在库里了吗」的判定（不写文件，纯函数 + 一次快照查询）。
 *
 * 判据不是这里发明的，是从库的维护侧规范移植过来的：
 *   _meta/AGENTS-LOOKUP.md §二（三支判据 + 否决规则）、
 *   _meta/autonomy/gen_queue.py:105-196（norm_doi / norm_title / norm_title_tight）。
 * 插件侧以前一条都没有（lib/kb.js 的 scanPapers 只做「同一个 id 出现两次」），
 * 于是每次「这篇重复了吗」都只能人工 grep。
 *
 * 三条硬纪律（照抄规范，别在这里"优化"）：
 * 1. DOI 归一**只做五步**，绝不折叠刊名缩写段 —— `10.1016/j.jvolgeores.…` 与
 *    `10.1016/jvolgeores.…` 是两本刊（规范里有实测：前者 200、后者 404）。
 * 2. **作者数绝不参与判定**：库内 authors 有「一项=一人」与「姓+名两项一人」两种
 *    不兼容写法，同一个 `[X, Y]` 形状既可能是 1 人也可能是 2 人（见 AGENTS-MAINT.md）。
 * 3. 题名整串键没命中才退化到 tight 键；tight 键更宽松，不能拿来当「同一篇」的
 *    唯一依据去自动合并。
 */

/** 上下标数字/符号折成 ASCII。题名里 `CO₂` 与 `CO2` 是同一篇。 */
const SUB_DIGITS = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '₊': '+', '₋': '-', '₌': '=', '₍': '(', '₎': ')',
};

/** 姊妹研究的共同前缀阈值（规范：前缀 >= 45 且年份差 < 2 且 DOI 不同）。 */
export const SIBLING_PREFIX = 45;
export const SIBLING_YEAR_GAP = 2;

function foldScripts(value) {
  if (!value) return '';
  let out = '';
  for (const ch of String(value)) out += SUB_DIGITS[ch] !== undefined ? SUB_DIGITS[ch] : ch;
  return out;
}

function unquote(value) {
  return String(value == null ? '' : value).trim().replace(/^["']|["']$/g, '');
}

/**
 * DOI 归一：尾部 `#` 注释 → 去包裹引号 → `doi.org/` 与 `doi:` 前缀 → 压空白 → 小写。
 * 不做任何刊名折叠 —— 见文件头纪律 1。
 */
export function normDoi(value) {
  let s = unquote(value);
  if (!s) return '';
  const hash = s.indexOf('#');
  if (hash >= 0) s = s.slice(0, hash);
  s = s.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
  s = s.replace(/^doi:\s*/i, '');
  return s.replace(/\s+/g, '').toLowerCase();
}

/** 题名整串键：上下标折叠 → 去冒号（刊名写法两边可能相反）→ 压空白 → 小写。 */
export function normTitle(value) {
  let s = foldScripts(unquote(value));
  if (!s) return '';
  s = s.replace(/[:：]\s*/g, ' ');
  s = s.replace(/\s+/g, ' ');
  return s.trim().toLowerCase();
}

/**
 * 第二键：去掉所有空白与标点。候选池里有的题名是从 PDF 文件名截断的，会丢空格
 * （`noisy environments` → `noisyenvironments`），整串键补不回来，只能靠这一支。
 */
export function normTitleTight(value) {
  let s = foldScripts(unquote(value));
  if (!s) return '';
  s = s.replace(/[:：]\s*/g, ' ');
  // 保留字母数字（含 CJK）与下划线；其余一律去掉。
  s = s.replace(/[^\p{L}\p{N}_]+/gu, '');
  return s.toLowerCase();
}

/** 语言粗判：题名里出现 CJK 就当中文，否则英文。用于跨语种时强制人工核。 */
export function titleLanguage(value) {
  return /[\u3400-\u4dbf\u4e00-\u9fff]/.test(String(value || '')) ? 'zh' : 'en';
}

function absYearGap(a, b) {
  const left = Number(a);
  const right = Number(b);
  if (!Number.isFinite(left) || !Number.isFinite(right) || left <= 0 || right <= 0) return Infinity;
  return Math.abs(left - right);
}

/** 公共前缀长度（按 tight 键比较，避免空白差异影响）。 */
function commonPrefixLength(a, b) {
  const max = Math.min(a.length, b.length);
  let index = 0;
  while (index < max && a[index] === b[index]) index += 1;
  return index;
}

/**
 * 单条候选 vs 整个库。
 *
 * @param {{doi?:string,title?:string,year?:number|string}} candidate 候选（检索结果或待入库件）
 * @param {Array<{id:string,doi?:string,title?:string,year?:number,type?:string}>} library
 * @returns {{verdict:'same'|'sibling'|'different'|'manual', basis:string,
 *            matches:Array<{id:string,title:string,year:number|null,doi:string,sibling?:boolean}>,
 *            evidence:string}}
 */
export function classifyDuplicate(candidate, library) {
  const rows = Array.isArray(library) ? library : [];
  const doi = normDoi(candidate?.doi);
  const title = normTitle(candidate?.title);
  const tight = normTitleTight(candidate?.title);
  const lang = titleLanguage(candidate?.title);
  const empty = { verdict: 'different', basis: '', matches: [], evidence: '候选没有 DOI 也没有题名，无法判定' };
  if (!doi && !title) return empty;

  // 第一支：DOI 相等（不折叠缩写段，只做五步归一）。
  if (doi) {
    const hits = rows.filter((row) => normDoi(row?.doi) === doi);
    if (hits.length) {
      return {
        verdict: 'same',
        basis: 'doi',
        matches: hits.map(brief),
        evidence: `DOI 相等：${doi}`,
      };
    }
  }

  // 第二支：整串题名相等。跨语种要人工核（同一篇的中英题名不是字符串相等关系）。
  if (title) {
    const hits = rows.filter((row) => normTitle(row?.title) === title);
    if (hits.length) {
      const crossLang = hits.some((row) => titleLanguage(row?.title) !== lang);
      if (crossLang) {
        return {
          verdict: 'manual',
          basis: 'title',
          matches: hits.map(brief),
          evidence: '整串题名相等但语种不同，需人工确认是否同一篇',
        };
      }
      return {
        verdict: 'same',
        basis: 'title',
        matches: hits.map(brief),
        evidence: '整串题名相等',
      };
    }
  }

  // 第三支：去空白/标点后相等（对「题名从文件名截断丢空格」免疫）。
  if (tight) {
    const hits = rows.filter((row) => normTitleTight(row?.title) === tight);
    if (hits.length) {
      return {
        verdict: 'same',
        basis: 'title-tight',
        matches: hits.map(brief),
        evidence: '去空白与标点后题名相等',
      };
    }
  }

  // 姊妹研究：题名主干相同但确实不同篇。**只提示不合并**。
  if (tight) {
    const siblings = [];
    for (const row of rows) {
      const other = normTitleTight(row?.title);
      if (!other) continue;
      const prefix = commonPrefixLength(tight, other);
      if (prefix < SIBLING_PREFIX) continue;
      if (absYearGap(candidate?.year, row?.year) >= SIBLING_YEAR_GAP) continue;
      // DOI 两边都有且不同，才是「不同篇」的正向证据；有一边为空时给人工核。
      const otherDoi = normDoi(row?.doi);
      if (doi && otherDoi && doi === otherDoi) continue;
      siblings.push({ ...brief(row), sibling: true, prefix });
    }
    if (siblings.length) {
      return {
        verdict: 'sibling',
        basis: 'title-prefix',
        matches: siblings.slice(0, 6),
        evidence: `题名共同前缀 >= ${SIBLING_PREFIX} 字、年份差 < ${SIBLING_YEAR_GAP}；疑似姊妹研究，需人工核，不自动合并`,
      };
    }
  }

  return { verdict: 'different', basis: '', matches: [], evidence: '三支判据均未命中' };
}

function brief(row) {
  return {
    id: String(row?.id || ''),
    title: String(row?.title || ''),
    year: Number.isFinite(Number(row?.year)) ? Number(row?.year) : null,
    doi: String(row?.doi || ''),
  };
}

/** 批量判重；候选自己之间也顺手去重（同一检索批次里跨源重复很常见）。 */
export function classifyBatch(candidates, library) {
  const list = Array.isArray(candidates) ? candidates : [];
  const seen = new Set();
  const out = [];
  for (const candidate of list) {
    const result = classifyDuplicate(candidate, library);
    const doi = normDoi(candidate?.doi);
    const tight = normTitleTight(candidate?.title);
    const selfKey = doi || tight || '';
    if (selfKey && seen.has(selfKey)) {
      out.push({ ...result, verdict: 'same', basis: result.basis || 'self', evidence: '本批重复（同一 DOI/题名出现多次）' });
      continue;
    }
    if (selfKey) seen.add(selfKey);
    out.push(result);
  }
  return out;
}
