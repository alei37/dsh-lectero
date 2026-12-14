# 文献搜索流水线：检索 → 待取件 → 取件/验真 → 判重 → 入库

> 这一条链路是插件「文献管理器」那一端的入口。此前它完全在插件外面：候选池靠库外
> 脚本生成、取件靠手工敲 `scansci-pdf`、验真靠人眼看。本文说明每一环做什么、
> 用谁的工具、以及**哪些事插件故意不做**。

## 0. 一条命令看到环境状态

```
GET /lectero/api/acquire/meta
```

返回四件事：

| 字段 | 含义 | 探不到时 |
|---|---|---|
| `pool` | 候选池目录（`poolDir`）是否存在、可写 | 只隐藏「读池」，队列仍可用 |
| `download` | 取件落盘目录（`downloadDir`） | 取件前会尝试创建，失败进任务日志 |
| `scansci` | `scansci-pdf` 是否在 PATH 上 | 界面提示安装与 `SCANSCI_PDF_DATA_DIR` 的跑法 |
| `sources` | 各检索源可用性 | 不可用的源在界面里灰掉 |

## 1. 检索（不改写别人的抓取客户端）

| 源 | 实现 | 说明 |
|---|---|---|
| `scansci`（默认） | 进程外调 `python3 -c` 调 `scansci_pdf.search.search_papers` | 聚合 OpenAlex + Crossref + Semantic Scholar，中文查询额外走 NCPSSD；**国内网络下最稳** |
| `crossref` | `api.crossref.org/works` | 直连；墙内可能不通，失败只丢这一个源 |
| `openalex` | `api.openalex.org/works` | 同上 |
| `cnki` | 需另装 `cnki-mcp`（GPL-3.0） | **进程外 spawn，不 link 不复制**，插件保持 MIT |

网络说明：检索走 `fetch`；本机直连不通时设 `LECTERO_SEARCH_PROXY`（或
`HTTPS_PROXY`）指向本地代理（与取件通道一致，典型值是 `socks5://127.0.0.1:7897`）。

**不做**：不自己写知网/IEEE/Springer 的抓取器。知网检索用 [cnki-mcp](https://github.com/SepineTam/cnki-mcp)，
IEEE 用 [ieee-mcp](https://github.com/danieltyukov/ieee-mcp)，Springer/WOS/Scopus 的整套系统综述流程用
[CoLRev](https://github.com/CoLRev-Environment/colrev) —— 重写只会重犯它们踩过的坑。

## 2. 待取件（只写自己的队列文件）

- 队列落在 `${downloadDir}/acquire-queue-YYYYMMDD.csv`，表头与库外 `all_candidates.csv` 同款
  （`doi,title,authors,year,journal,source,url`）。
- **绝不修改 `all_candidates.csv`**：那是库外产物，会随生成漂；插件只做只读统计
  （`/acquire/pool` 的 `externalTotal`）。

## 3. 取件 + 验真（唯一入口，验真才算数）

取件**只能走 `scansci-pdf`**，这是库维护侧定死的通道。插件做的是把它的输出
**变成可执行的判据**：

```
scansci-pdf batch <doi…> --output-dir <downloadDir>
   ↓ 无论 exit code 是什么
逐篇 locatePdf → verifyPdf
```

`lib/verify.js` 的三层判据：

1. **结构**：首 1KB 必须有 `%PDF-`；尾部应有 `%%EOF`；`pdfinfo`/`mutool` 能读出页数 ≥ 1。
2. **体积特征**：`262144` 字节且没有 `%%EOF` → 判 `fake`。这是 Cloudflare 拦截页被
   publisher-batch 写成 `.pdf` 的实测尺寸；`<= 32KB` 且无 `%%EOF` 同样判 `fake`。
3. **内容**：首页文本里能否命中期望 DOI / 题名。**命中不了不判死**（扫描件没有文本层、
   预印本封面页都可能对不上），只降级为 `suspect`，交给人看一眼。

结论：`ok` / `suspect` / `fake` / `missing`。界面里 `fake` 红标并挡住入库。

**为什么不信 exit code**：库维护文档记录过两次 —— 拦截页被计成 success；以及退出码报
`not_in_library` 但盘上其实是真 PDF。所以插件一律以验真结果为准。

## 4. 判重（三支判据，移植不是重造）

算法逐字移植自库维护侧 `_meta/autonomy/gen_queue.py`（规范见 `_meta/AGENTS-LOOKUP.md` §二）：

| 支 | 键 | 判什么 |
|---|---|---|
| 1 | DOI | 归一后相等 ⇒ `same`。归一**只做五步**，绝不折叠刊名缩写段（`j.jvolgeores` 与 `jvolgeores` 是两本刊） |
| 2 | 整串题名 | 折叠上下标、去冒号、压空白后相等 ⇒ `same`；跨语种 ⇒ `manual` |
| 3 | 去空白题名 | 去掉全部空白标点后相等 ⇒ `same`（对「从文件名截断丢空格」免疫） |
| 提示 | 共同前缀 ≥ 45 字、年份差 < 2、DOI 不同 | `sibling`：疑似同组姊妹研究，**只提示不合并** |

**作者数从不参与判定**：库内 `authors` 有「一项一人」与「姓+名两项一人」两种不兼容写法，
同一个数组形状既可能是 1 人也可能是 2 人。

## 5. 入库骨架（宁可空着，也不编）

`POST /acquire/draft` 只填能确定的东西：`id`（`YYYY-姓-关键词`）、题名、作者、年份、
期刊、DOI、`source`。`reliability` 默认 `derived`（没读过就是没读过），正文每个要核的位置
写 `_（待核）_`，末尾附「待填」清单。

**绝不自动写数值** —— 这是库的硬规则，也是 `reliability` 体系存在的意义。骨架要不要落盘、
落在哪，由人决定；插件不替用户 `git add/commit`（库维护文档记录过并发写者相互带走暂存改动的事故）。

## 6. Agent 侧

- `kb_dup_check`：入库前必调，回 `{verdict,basis,evidence,matches}`。
- `kb_fetch_verify`：把一批 PDF 拉去验真，回 `{results,summary}`。

这两个工具让 AI 在对话里就能回答「这篇重复了吗」「这批 PDF 是不是假的」，
不用再让人肉 `grep -rh "^doi:"`。
