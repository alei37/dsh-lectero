/* dsh-lectero — generated Client half. Do not edit by hand.
 *
 * Sources concatenated by scripts/build-client.mjs:
 *   parts/10-shared.js
 *   parts/20-library.js
 *   parts/21-acquire.js
 *   parts/30-guide.js
 *   parts/35-review.js
 *   parts/36-notes.js
 *   parts/37-outline.js
 *   parts/37-find.js
 *   parts/38-annot.js
 *   parts/39-scroll.js
 *   parts/39-tools.js
 *   parts/40-reader.js
 *   parts/41-pdf-engine.js
 *   parts/42-pdf-page.js
 *   parts/43-reader-v2.js
 *   parts/44-reader-bookmarks.js
 *   parts/45-settings.js
 *   parts/90-app.js
 */

window.__ModuleLoader__.load({
  id: 'dsh-lectero',
  factory(require) {
    'use strict';
    const React = require('react');
    const h = React.createElement;

    // ===== parts/10-shared.js ================================================
// ===========================================================================
// 10-shared — constants, i18n, design tokens/CSS, icons, tiny building blocks.
// Every other client part may use these names but must not redefine them.
// ===========================================================================

const NS = 'dsh-lectero';
const LIBRARY_TAB_ID = 'lectero.library';
const READER_TAB_ID = 'lectero.paper';
const LIBRARY_TAB_KIND = 'lectero.library';
const READER_TAB_KIND = 'lectero.paper';
const ADDRESS_PREFIX = 'dsh-resource://lectero-paper/';
const API_BASE = '/lectero/api';
const SCALE = 150 / 72; // 150 dpi 页图 与 72 dpi pdftotext 词框 的坐标换算
const ZOOM_STEPS = [100, 125, 150, 200, 250, 300, 400];
const PAGE_ROWS = 120;

// 清单与阅读器是两个 tab，但共享同一份 Host 状态（已读/星标/进度）。
// 阅读器里翻页或标记已读后，清单可能还挂在后台；这个总线把变更推过去，
// 切回来不用手动刷新；反过来清单里改的星标/已读也会推给阅读器。
function createKbrBus() {
  const listeners = new Set();
  return {
    on(listener) {
      if (typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    emit(kind, payload) {
      for (const listener of Array.from(listeners)) {
        try { listener(kind, payload); } catch { /* 一个面板出错不能影响另一个 */ }
      }
    },
  };
}
const kbrBus = createKbrBus();

// 矩阵列的中文名在前端定一份：服务端只给 key，标题本地化留给 i18n。
// 顺序与 lib/review.js 的 MATRIX_COLUMNS 一致，找不到的 key 原样显示。
const COLUMN_LABELS = [
  { key: 'year', labelKey: 'colYear', fallback: '年份' },
  { key: 'firstAuthor', labelKey: 'colFirstAuthor', fallback: '第一作者' },
  { key: 'title', labelKey: 'colTitle', fallback: '标题' },
  { key: 'journal', labelKey: 'colJournal', fallback: '期刊' },
  { key: 'type', labelKey: 'colType', fallback: '类型' },
  { key: 'topic', labelKey: 'colTopic', fallback: '主题' },
  { key: 'region', labelKey: 'colRegion', fallback: '地区' },
  { key: 'method', labelKey: 'colMethod', fallback: '方法' },
  { key: 'dataType', labelKey: 'colDataType', fallback: '数据' },
  { key: 'reliability', labelKey: 'colReliability', fallback: '可靠性' },
  { key: 'interpretation', labelKey: 'colInterpretation', fallback: '口径' },
  { key: 'depthRange', labelKey: 'colDepth', fallback: '深度' },
  { key: 'summary', labelKey: 'colSummary', fallback: '结论' },
  { key: 'related', labelKey: 'colRelated', fallback: '关联' },
  { key: 'read', labelKey: 'colRead', fallback: '已读' },
]; // 清单每次渲染的条数；点「显示更多」继续加，避免一次铺 600+ 行

const MESSAGES = {
  zh: {
    library: '文献库', workspace: '文献库', reader: '论文阅读', today: '今日一篇', shuffle: '换一篇',
    wsList: '清单', wsListHint: '论文清单与分类导航',
    wsAcquireHint: '从外部文献源检索、加入待取件并取回 PDF',
    wsSearchHint: '在库内所有论文正文里找句子',
    wsMatrixHint: '把多篇论文摆成一张可对比、可导出的表',
    wsNotesHint: '摘录、标注与笔记',
    wsSettingsHint: '阅读/列表默认值、AI 诊断与迁移',
    search: '搜索标题 / 作者 / 标签…', noPapers: '没找到论文', read: '已读', unread: '未读',
    markRead: '标记已读', unmarkRead: '取消已读', guide: '带读卡片', guideRegenerate: '重新生成',
    guideRelated: '库内关联', guideWhat: '讲什么', guideMethod: '方法', guideFindings: '结论',
    guideLimits: '局限', guideEmpty: '点「生成带读」让 AI 读前几页总结这四点。',
    guideGenerate: '生成带读', generating: '正在生成…', translate: '翻译', explain: '解释',
    askAi: '问 AI', copy: '复制', writeback: '写回笔记', pin: '钉住译文', translations: '译文',
    noTranslations: '暂无钉住的译文', pureImage: '纯图模式', textLayer: '文本层',
    prevPage: '上一页', nextPage: '下一页',
    noTextLayer: '本篇没有词级文本层（source 缺失），可用纯图模式看图或问 AI。',
    writebackTitle: '写回笔记', writebackNote: '你的笔记（会自动带页码出处）',
    writebackSubmit: '追加到笔记', writebackConflict: '笔记已在别处修改，请刷新后再写，避免覆盖。',
    writebackVerify: '含数字：请回 150dpi 渲染页核对后登记到核对表。',
    noteAction: '记笔记',
    hlToggle: '标注', hlDrawer: '标注与笔记', hlColor: '高亮颜色',
    hlYellow: '黄', hlRed: '红', hlGreen: '绿', hlBlue: '蓝', hlPurple: '紫',
    hlAdded: '已高亮', hlRemoved: '标注已删除', hlUpdated: '已更新',
    hlComment: '加一句评论', hlCommentPlaceholder: '这条高亮为什么重要（可留空）',
    hlEmptyTitle: '这一篇还没有标注', hlEmptyHint: '划一句话→选个颜色，就留下了。',
    hlCount: '条标注', hlCopyCitation: '复制引用', hlCitation: '引用已复制',
    hlExportAll: '复制全部标注', hlExported: '这篇的标注已复制',
    star: '标为核心参考', unstar: '取消核心参考', filterStarred: '核心', starToast: '已标为核心参考', unstarToast: '已取消核心参考',
    thumbsTitle: '页面缩略图', focusMode: '专注模式', focusExit: '退出专注', relatedTitle: '相关论文',
    relatedRefs: '这篇引用的', relatedCited: '引用了这篇的', relatedSynth: '影响到的综述', relatedEmpty: '库里暂时没有跟它连上的论文',
    exportMd: '导出 Markdown', exportMdDone: '已导出 Markdown 文件', hlExportMd: '导出 Markdown 文件',
    rvFilterAll: '全部', rvFilterAnnots: '标注', rvFilterNotes: '笔记',
    hlDelete: '删除这条标注', hlSaveComment: '保存',
    noteTitle: '记笔记',
    notePlaceholder: '你自己的话：这段说明了什么、和你关心的问题什么关系',
    noteTags: '标签（逗号分隔，可空）',
    noteHint: '存进本机的笔记库，之后在「综述工作面 → 笔记」里按主题找回来。',
    noteWriteback: '追加到库笔记', noteSave: '保存笔记', noteToast: '已记下',
    noteDeleted: '已删除', notesForPaper: '这篇的笔记',
    aiUnavailable: 'AI 不可用：请在 DSH 设置中配置默认模型。', loadError: '加载失败',
    sourceMissing: '无 PDF', page: '页', of: '/', open: '打开', close: '关闭',
    retry: '重试', loading: '加载中…', guideTitle: 'AI 带读', todayPick: '今日推荐',
    guideEntryHint: 'Lectero · 搜文献、读原文、找那句话在哪一页、随手记笔记',
    copied: '已复制', askSent: '已发送到会话', addTranslation: '钉到译文',

    // ——— redesign additions ———
    totalPrefix: '共 ', totalSuffix: ' 篇', filterAll: '全部', filterUnread: '未读',
    filterPdf: '有 PDF', clearSearch: '清除搜索', openReader: '打开阅读',
    zoomIn: '放大', zoomOut: '缩小', zoomFit: '适应宽度', zoomFitPage: '适应页面', pageJump: '跳转到页',
    pdfDark: '夜间阅读', pdfLight: '日间阅读', rotatePage: '旋转',
    markHighlight: '高亮', markUnderline: '下划线', markStrikeout: '删除线', filterThisPage: '本页',
    pdfFallback: 'PDF 引擎不可用，已切换到页面图模式', pdfOpening: '正在打开 PDF…', pdfDarkName: '夜间 PDF',
    scrollOn: '连续滚动', scrollOff: '单页模式',
    toc: '目录', tocEmptyTitle: '没抽出目录', tocEmptyHint: '这篇的版式不适合抽小节标题，用页码读吧', tocFilter: '筛选目录…', tocFilterEmpty: '没有匹配的标题',
    moreActions: '更多操作', bookmarks: '书签', bookmarkAdd: '记住当前页', bookmarkPlaceholder: '书签名（可空）', bookmarkEmpty: '还没有书签。输入名字，或直接点 + 记住当前页。', bookmarkSaved: '已保存', bookmarkRecent: '最近位置', bookmarkRecentAt: '刚才读到', bookmarkDelete: '删除书签', bookmarkAdded: '已加书签', bookmarkDeleted: '已删书签',
    findInPage: '页内查找', findPlaceholder: '在本文中查找…', findNone: '本页没有匹配', findCount: '处匹配',
    findScopePage: '本页', findScopePaper: '全文', findInPaper: '整篇查找', findWholePlaceholder: '在整篇里查找…',
    findPages: '命中 ', findPagesUnit: ' 页', findScanning: '扫描 ', findScanningUnit: ' 页', findPaperNone: '全文没有匹配', findNoText: '这篇没有可检索的文本', findGoPage: '跳到第 ',
    resumed: '已回到上次读到的第 ', resumedEnd: ' 页',
    selectedN: '已选中 ', selectedUnit: ' 字', moreHint: '还有更多，用搜索缩小范围',
    showMore: '显示更多', shownOf: '已显示 ',
    emptyTitle: '这里还没有内容', emptyHint: '在中间会话里让我帮你挑一篇，或直接搜索标题。',
    drawerEmpty: '划词翻译后点「钉住」会留在这里。', closeDrawer: '收起',
    guideNoAi: '默认模型不可用（未配置或凭据缺失），暂时无法生成带读。请在 DSH「设置 → 模型」里确认默认模型与 API Key。', guideCached: '已缓存',
    guideFailed: '带读生成失败', guideRetry: '重试',
    pageOfTotal: '共 ', pages: ' 页', openPdf: '原 PDF', copiedToast: '已复制到剪贴板',
    pinToast: '已钉到译文', writebackToast: '已追加到笔记', readToast: '已标记已读',
    unreadToast: '已标记未读', loadingPapers: '正在扫描文献库…', chars: ' 字',
    figureUnit: ' 图', pageUnit: ' 页', authorMore: ' 等',
    filterReading: '在读', readingAt: '读到 ', readingOf: ' / ', resumedHint: '继续上次进度',
    // ——— 分类导航 / 集合 / 排序分组 ———
    navCategory: '分类', navExpand: '展开分类', navCollapse: '收起分类', navTree: '文献库目录',
    navAll: '全部文献', navReading: '正在阅读', navUnread: '未读', navStarred: '核心星标', navUncategorized: '未分类',
    navFolders: '文献库文件夹', navCollections: '我的集合', navTags: '常用标签', navNoTags: '还没有标签',
    navCollectionsEmpty: '还没有集合', navNoFolderMatch: '这个目录下没有笔记', navNoCollectionMatch: '这个集合还是空的',
    crumbTags: '标签', papersUnit: ' 篇',
    collectionNew: '新建集合', collectionNamePlaceholder: '集合名称', collectionRename: '重命名集合', collectionDelete: '删除集合',
    collectionCreated: '已新建集合', collectionRenamed: '已重命名', collectionDeleted: '已删除集合',
    collectionDeleteConfirm: '确认删除？', collectionHint: '把文献按课题/章节归档，一篇可进多个集合。',
    assignTitle: '归类到集合', assignHint: '勾选要加入的集合（可多选）', assignedToast: '已更新归类',
    rowCollect: '归类到集合', rowPreview: '展开摘要', rowCollapse: '收起摘要', noSummary: '这篇没有摘要',
    rowCollections: '所在集合', noCollection: '未归类',
    sortLabel: '排序', sortYearDesc: '年份新→旧', sortYearAsc: '年份旧→新', sortRecent: '最近阅读', sortTitle: '标题 A–Z', sortAuthor: '第一作者',
    groupLabel: '分组', groupYear: '按年份', groupDir: '按目录', groupNone: '不分组', groupNoneDir: '无目录',
    tagFilterClear: '清除标签筛选', tagFilterActive: '标签筛选',
    uncategorizedHint: '还没归入任何集合的文献', folderRootHint: '按笔记所在目录自动生成',
    absTitle: '摘要与题录', noPdfHint: '本篇只有题录与摘要，没有 PDF 原文页；可以问 AI，或直接读左侧笔记。',
    noMatchHint: '换个关键词，或点「清除搜索」回到全部。',
    answersLayer: '答案层', answersShow: '显示答案层',
    answersShowHint: '显示 AI 答案层（synthesis 综述卡）', answersHideHint: '隐藏 AI 答案层（synthesis 综述卡）',
    answersHiddenTitle: '答案层已隐藏', answersHiddenHint: '清单默认收起 AI 整理的 synthesis 综述卡；点「答案层」可重新显示。',

    // ——— 综述工作面 ———
    rvSearch: '全文检索', rvMatrix: '证据矩阵', rvNotes: '笔记',
    acqTab: '文献搜索', acqTabSearch: '检索', acqTabQueue: '待取件', acqTabImport: '入库',
    acqQueryPlaceholder: '检索式，如 shear wave splitting Yunnan', acqSearchGo: '检索', acqSearching: '检索中（约 10 秒）…',
    acqQueryEmpty: '先写个检索式', acqSearchEmptyTitle: '还没检索', acqSearchEmptyHint: '检索式 + 源，回车出结果；结果行右侧可加进待取件。',
    acqQueue: '加入待取件', acqQueueCount: '队列', acqQueueEmpty: '队列是空的', acqQueueEmptyTitle: '待取件为空',
    acqQueueEmptyHint: '先在「检索」里挑几篇，或者用取件前的候选池。',
    acqFetchStart: '开始取件', acqFetching: '取件中…', acqFetchRunning: '取件进行中', acqFetchDone: '取件结束',
    acqFetchLog: '取件日志', acqExternalPool: '库外候选池（只读）',
    acqVerifierOk: '验真通过', acqVerifierSuspect: '待核', acqVerifierFake: '假件', acqVerifierMissing: '未取到', acqVerifierPending: '待验',
    acqDoiPlaceholder: 'DOI，如 10.1029/2020JB020000', acqTitlePlaceholder: '题名', acqYearPlaceholder: '年份',
    acqNeedDoiOrTitle: 'DOI 和题名至少填一个', acqDupCheck: '判重', acqDraft: '生成入库骨架',
    acqDupResult: '判重', acqDupSame: '库内已有，别重复入库', acqDupSibling: '疑似姊妹研究，需人工核',
    acqDupManual: '需人工确认', acqDupDifferent: '库内没有',
    acqCopy: '复制', acqCopied: '已复制', acqDraftUnknown: '这些字段没自动填，需要你补',
    rvSearchPlaceholder: '搜全库正文，如 cycle skipping / 莫霍校正',
    rvSearchGo: '检索', rvIndexing: '首次检索要建全库索引（约 2 秒）…',
    rvSearchHintTitle: '找到那句话在哪一页', rvSearchHint: '按回车从全库逐页正文里找，回车后点结果直接跳到那一页。',
    rvHitTotal: '命中 ', rvHitShown: ' 页，显示前 ',
    rvPick: '加入选区', rvPicked: '已在选区', rvPickedN: '选区 ',
    rvExportAll: '导出全部论文', rvExportPicked: '只导出选区里的论文',
    rvColumns: '显示列', rvPresetCore: '核心', rvPresetMethod: '按方法', rvPresetClaim: '按结论', rvPresetAll: '全字段',
    rvCopied: '已复制到剪贴板：', rvCopyFail: '复制失败，请手动选中',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    rvMore: '显示更多', rvLoading: '加载中…',
    ntSearchPlaceholder: '搜标注、引文、笔记或标签',
    ntTotal: '共 ', ntTotalSuffix: ' 条', ntEmptyTitle: '还没有标注或笔记',
    ntEmptyHint: '在阅读页里选中一段话：点颜色就留下高亮，点「记笔记」再补一句自己的话。页码和原文都会自动带上。',
    ntJumpHint: '点页码回到原文那一页',
    save: '保存', edit: '编辑', delete: '删除',
    // --- 从 Zotero 迁移 ---
    zoteroImport: '从 Zotero 导入',
    zoteroTitle: '从本地 Zotero 迁移',
    zoteroStep1: '扫描与预览',
    zoteroStep2: '迁移选项',
    zoteroStep3: '开始迁移',
    zoteroPath: 'Zotero 数据目录',
    zoteroPathHint: '默认自动探测 ~/Zotero，也可手动填写后重新扫描',
    zoteroScan: '重新扫描',
    zoteroScanning: '正在扫描…',
    zoteroNotFound: '没找到 zotero.sqlite；请填写正确的 Zotero 数据目录',
    zoteroStatsPapers: '文献',
    zoteroStatsPdf: '含 PDF',
    zoteroStatsCollections: '集合',
    zoteroStatsAnnotations: '高亮',
    zoteroStatsNotes: '笔记',
    zoteroCollectionsTitle: '选择要迁移的集合（不选则全库）',
    zoteroSelectAll: '全选',
    zoteroClearAll: '清空',
    zoteroPdfMode: 'PDF 处理方式',
    zoteroPdfCopy: '复制到文献库',
    zoteroPdfSymlink: '创建软链接（省空间）',
    zoteroImportCollections: '导入集合树',
    zoteroImportAnnotations: '导入高亮批注',
    zoteroExtractText: '同时生成全文文本（需要 pdftotext）',
    zoteroStart: '开始迁移',
    zoteroBack: '上一步',
    zoteroNext: '下一步',
    zoteroCancel: '取消',
    zoteroProgress: '正在迁移…',
    zoteroDone: '迁移完成',
    zoteroImported: '已导入',
    zoteroSkipped: '已跳过',
    zoteroFailed: '失败',
    zoteroFinishedHint: '文献清单、集合树与标签已刷新',
    zoteroClose: '完成',
    zoteroRunning: '已有迁移任务正在运行，请等它结束',
    zoteroError: '迁移失败',
    zoteroNotSupported: '当前 Host 不支持 Zotero 迁移，请重启 DSH 后再试',
    zoteroTotalSuffix: ' 篇',
    zoteroNoCollections: '这个库没有集合，将按全库迁移',
    colYear: '年份', colFirstAuthor: '第一作者', colTitle: '标题', colJournal: '期刊', colType: '类型',
    colTopic: '主题', colRegion: '地区', colMethod: '方法', colDataType: '数据',
    colReliability: '可靠性', colInterpretation: '口径', colDepth: '深度', colSummary: '结论', colRelated: '关联', colRead: '已读',
    // ——— 设置页 ———
    settings: '设置', settingsTitle: '文献库设置',
    settingsHint: '阅读、列表与 AI 的默认行为；偏好保存在本机浏览器，改动立即生效。',
    settingsReading: '阅读', settingsReadingHint: '打开 PDF 时采用的全局视图。',
    settingsZoom: '默认缩放', settingsZoomFitWidth: '适合宽度', settingsZoomFitPage: '适合整页',
    settingsZoomCustom: '固定百分比', settingsZoomPct: '缩放百分比',
    settingsScroll: '默认连续滚动', settingsScrollHint: '关闭后按单页翻页。',
    settingsDark: '默认夜间模式', settingsDarkHint: '只影响 PDF 纸张，不切换应用主题。',
    settingsTranslateTo: '划词翻译目标', settingsTranslateZh: '简体中文', settingsTranslateEn: 'English',
    settingsLibrary: '文献列表', settingsLibraryHint: '清单打开时的默认视图。',
    settingsHideAnswers: '隐藏 AI 答案层', settingsHideAnswersHint: 'AI 综述卡（synthesis）不混进原始文献。',
    settingsSort: '默认排序', settingsGroup: '默认分组', settingsPageRows: '每次加载',
    settingsPageRowsUnit: ' 篇',
    settingsAi: 'AI 与诊断', settingsAiHint: '带读与划词翻译共用的默认模型。',
    settingsAiStatus: '模型状态', settingsAiReady: '可用', settingsAiUnavailable: '不可用',
    settingsAiModel: '模型', settingsAiRetry: '重新检测', settingsAiCopy: '复制诊断',
    settingsAiCopied: '诊断已复制', settingsAiClearGuides: '清理带读缓存',
    settingsAiClearGuidesHint: '删除已生成的带读卡片，下次打开时重新生成。',
    settingsAiCleared: '已清理 ', settingsAiClearedUnit: ' 条带读缓存',
    settingsData: '数据与迁移', settingsDataHint: '知识库位置、Zotero 导入与清单刷新。',
    settingsKbPath: '知识库路径', settingsPaperCount: '论文', settingsNoteCount: '笔记',
    settingsCopyPath: '复制路径', settingsRefresh: '刷新文献列表', settingsRefreshAction: '刷新', settingsRefreshed: '文献列表已刷新',
    settingsZotero: '从 Zotero 迁移', settingsZoteroHint: '扫描本地 Zotero 库，把条目、PDF、集合与批注导入 Lectero。',
    settingsZoteroOpen: '开始迁移', settingsZoteroDone: 'Zotero 迁移完成，文献列表已刷新',
    settingsReset: '恢复默认设置', settingsResetHint: '阅读、列表与翻译偏好回到初始值；不会删除论文、笔记或标注。',
    settingsResetConfirm: '再点一次确认', settingsResetDone: '已恢复默认设置',
    settingsOn: '开', settingsOff: '关', settingsSaved: '已保存',
    settingsOpen: '打开设置',
  },
  en: {
    library: 'Library', workspace: 'Library', reader: 'Reader', today: 'Today’s paper', shuffle: 'Shuffle',
    wsList: 'List', wsListHint: 'Paper list and collections',
    wsAcquireHint: 'Search external sources, queue papers, and fetch PDFs',
    wsSearchHint: 'Search the full text of every paper in the library',
    wsMatrixHint: 'Compare papers side by side and export the table',
    wsNotesHint: 'Highlights, excerpts, and notes',
    wsSettingsHint: 'Defaults, AI diagnostics, and migration',
    search: 'Search title / author / tag…', noPapers: 'No papers found', read: 'Read', unread: 'Unread',
    markRead: 'Mark read', unmarkRead: 'Mark unread', guide: 'Guide card', guideRegenerate: 'Regenerate',
    guideRelated: 'Related in KB', guideWhat: 'What', guideMethod: 'Method', guideFindings: 'Findings',
    guideLimits: 'Limits', guideEmpty: 'Generate a guide for an AI read of the first pages.',
    guideGenerate: 'Generate guide', generating: 'Generating…', translate: 'Translate', explain: 'Explain',
    askAi: 'Ask AI', copy: 'Copy', writeback: 'Write back', pin: 'Pin translation', translations: 'Translations',
    noTranslations: 'No pinned translations', pureImage: 'Image only', textLayer: 'Text layer',
    prevPage: 'Prev', nextPage: 'Next',
    noTextLayer: 'No word-level text layer (source missing); use image-only mode or ask AI.',
    writebackTitle: 'Write back', writebackNote: 'Your note (page citation added automatically)',
    writebackSubmit: 'Append to note', writebackConflict: 'Note changed elsewhere; refresh before writing.',
    writebackVerify: 'Contains digits: verify against the 150 dpi page before adding to the checklist.',
    noteAction: 'Note',
    hlToggle: 'Annotations', hlDrawer: 'Highlight & notes', hlColor: 'Highlight colour',
    hlYellow: 'Yellow', hlRed: 'Red', hlGreen: 'Green', hlBlue: 'Blue', hlPurple: 'Purple',
    hlAdded: 'Highlighted', hlRemoved: 'Annotation removed', hlUpdated: 'Updated',
    hlComment: 'Add a comment', hlCommentPlaceholder: 'Why this matters (optional)',
    hlEmptyTitle: 'No annotations yet', hlEmptyHint: 'Select a phrase → pick a colour.',
    hlCount: 'annotations', hlCopyCitation: 'Copy citation', hlCitation: 'Citation copied',
    hlExportAll: 'Copy all annotations', hlExported: 'Annotations copied',
    star: 'Mark as core reference', unstar: 'Unmark core reference', filterStarred: 'Core', starToast: 'Marked as core reference', unstarToast: 'Removed from core references',
    thumbsTitle: 'Page thumbnails', focusMode: 'Focus mode', focusExit: 'Exit focus mode', relatedTitle: 'Related papers',
    relatedRefs: 'Referenced by this', relatedCited: 'Citing this', relatedSynth: 'Synthesis affected', relatedEmpty: 'No linked papers in the library yet',
    exportMd: 'Export Markdown', exportMdDone: 'Markdown file exported', hlExportMd: 'Export as Markdown file',
    rvFilterAll: 'All', rvFilterAnnots: 'Highlights', rvFilterNotes: 'Notes',
    hlDelete: 'Delete annotation', hlSaveComment: 'Save',
 noteTitle: 'New note',
    notePlaceholder: 'In your own words: what this passage says, and why it matters to you',
    noteTags: 'Tags (comma separated, optional)',
    noteHint: 'Saved to your local note list — find it later under Review → Notes.',
    noteWriteback: 'Append to library note', noteSave: 'Save note', noteToast: 'Noted',
    noteDeleted: 'Deleted', notesForPaper: 'Notes on this paper',
    aiUnavailable: 'AI unavailable: configure a default model in DSH settings.', loadError: 'Load failed',
    sourceMissing: 'No PDF', page: 'p.', of: '/', open: 'Open', close: 'Close',
    retry: 'Retry', loading: 'Loading…', guideTitle: 'AI guide', todayPick: 'Today’s pick',
    guideEntryHint: 'Lectero · find papers, read, locate that page, keep notes',
    copied: 'Copied', askSent: 'Sent to chat', addTranslation: 'Pin to translations',

    totalPrefix: '', totalSuffix: ' papers', filterAll: 'All', filterUnread: 'Unread',
    filterPdf: 'With PDF', clearSearch: 'Clear search', openReader: 'Open',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomFit: 'Fit width', zoomFitPage: 'Fit page', pageJump: 'Go to page',
    pdfDark: 'Night reading', pdfLight: 'Day reading', rotatePage: 'Rotate',
    markHighlight: 'Highlight', markUnderline: 'Underline', markStrikeout: 'Strikeout', filterThisPage: 'This page',
    pdfFallback: 'PDF engine unavailable; switched to page images', pdfOpening: 'Opening PDF…', pdfDarkName: 'Dark PDF',
    scrollOn: 'Continuous scroll', scrollOff: 'Single page',
    toc: 'Contents', tocEmptyTitle: 'No outline found', tocEmptyHint: 'This layout has no usable headings — read by page number', tocFilter: 'Filter outline…', tocFilterEmpty: 'No matching headings',
    moreActions: 'More actions', bookmarks: 'Bookmarks', bookmarkAdd: 'Bookmark this page', bookmarkPlaceholder: 'Bookmark label (optional)', bookmarkEmpty: 'No bookmarks yet. Name one, or press + to remember this page.', bookmarkSaved: 'Saved', bookmarkRecent: 'Recent locations', bookmarkRecentAt: 'Came from', bookmarkDelete: 'Delete bookmark', bookmarkAdded: 'Bookmark added', bookmarkDeleted: 'Bookmark removed',
    findInPage: 'Find in page', findPlaceholder: 'Find in this paper…', findNone: 'No match on this page', findCount: ' matches',
    findScopePage: 'Page', findScopePaper: 'Whole paper', findInPaper: 'Find in whole paper', findWholePlaceholder: 'Find in the whole paper…',
    findPages: 'Found on ', findPagesUnit: ' pages', findScanning: 'Scanning ', findScanningUnit: ' pages', findPaperNone: 'No match in this paper', findNoText: 'This paper has no searchable text', findGoPage: 'Go to page ',
    resumed: 'Resumed at page ', resumedEnd: '',
    selectedN: '', selectedUnit: ' chars selected', moreHint: 'More results — narrow with search.',
    showMore: 'Show more', shownOf: 'Showing ',
    emptyTitle: 'Nothing here yet', emptyHint: 'Ask me in the chat to pick a paper, or search a title.',
    drawerEmpty: 'Translate a selection and hit Pin to keep it here.', closeDrawer: 'Collapse',
    guideNoAi: 'The default model is unavailable (not configured or missing credentials). Check DSH Settings → Models.', guideCached: 'cached',
    guideFailed: 'Guide generation failed', guideRetry: 'Retry',
    pageOfTotal: '', pages: ' pages', openPdf: 'PDF', copiedToast: 'Copied to clipboard',
    pinToast: 'Pinned to translations', writebackToast: 'Appended to note', readToast: 'Marked as read',
    unreadToast: 'Marked as unread', loadingPapers: 'Scanning the knowledge base…', chars: ' chars',
    figureUnit: ' figs', pageUnit: ' pages', authorMore: ' et al.',
    filterReading: 'Reading', readingAt: 'p', readingOf: ' / ', resumedHint: 'Continue where you left off',
    navCategory: 'Categories', navExpand: 'Show categories', navCollapse: 'Hide categories', navTree: 'Library folders',
    navAll: 'All papers', navReading: 'Reading', navUnread: 'Unread', navStarred: 'Core references', navUncategorized: 'Unfiled',
    navFolders: 'Library folders', navCollections: 'My collections', navTags: 'Top tags', navNoTags: 'No tags yet',
    navCollectionsEmpty: 'No collections yet', navNoFolderMatch: 'No notes in this folder', navNoCollectionMatch: 'This collection is empty',
    crumbTags: 'Tags', papersUnit: ' papers',
    collectionNew: 'New collection', collectionNamePlaceholder: 'Collection name', collectionRename: 'Rename collection', collectionDelete: 'Delete collection',
    collectionCreated: 'Collection created', collectionRenamed: 'Collection renamed', collectionDeleted: 'Collection deleted',
    collectionDeleteConfirm: 'Delete?', collectionHint: 'Group papers by project or section; one paper can be in many collections.',
    assignTitle: 'Collections', assignHint: 'Check the collections to add this paper to', assignedToast: 'Collections updated',
    rowCollect: 'Add to collection', rowPreview: 'Show abstract', rowCollapse: 'Hide abstract', noSummary: 'No abstract for this paper',
    rowCollections: 'In collections', noCollection: 'Unfiled',
    sortLabel: 'Sort', sortYearDesc: 'Year new→old', sortYearAsc: 'Year old→new', sortRecent: 'Recently read', sortTitle: 'Title A–Z', sortAuthor: 'First author',
    groupLabel: 'Group', groupYear: 'By year', groupDir: 'By folder', groupNone: 'No grouping', groupNoneDir: 'No folder',
    tagFilterClear: 'Clear tag filter', tagFilterActive: 'Tags',
    uncategorizedHint: 'Papers not filed into any collection', folderRootHint: 'Built automatically from each note path',
    absTitle: 'Abstract & metadata', noPdfHint: 'Only metadata and abstract are available for this paper — no PDF pages. Ask AI or read the note instead.',
    noMatchHint: 'Try another keyword, or clear the search to see everything.',
    answersLayer: 'Answers', answersShow: 'Show answers',
    answersShowHint: 'Show AI answer layer (synthesis cards)', answersHideHint: 'Hide AI answer layer (synthesis cards)',
    answersHiddenTitle: 'Answer layer hidden', answersHiddenHint: 'AI synthesis cards are hidden from the library. Click "Answers" to show them.',

    rvSearch: 'Full-text', rvMatrix: 'Evidence matrix', rvNotes: 'Notes',
    acqTab: 'Find papers', acqTabSearch: 'Search', acqTabQueue: 'Queue', acqTabImport: 'File',
    acqQueryPlaceholder: 'Query, e.g. shear wave splitting Yunnan', acqSearchGo: 'Search', acqSearching: 'Searching…',
    acqQueryEmpty: 'Enter a query first', acqSearchEmptyTitle: 'Nothing searched yet', acqSearchEmptyHint: 'Type a query, pick sources, press Enter; add rows to the queue.',
    acqQueue: 'Queue', acqQueueCount: 'Queue', acqQueueEmpty: 'The queue is empty', acqQueueEmptyTitle: 'No queued items',
    acqQueueEmptyHint: 'Pick papers under Search, or use the library-side candidate pool.',
    acqFetchStart: 'Fetch PDFs', acqFetching: 'Fetching…', acqFetchRunning: 'Fetch running', acqFetchDone: 'Fetch finished',
    acqFetchLog: 'Fetch log', acqExternalPool: 'Library-side pool (read-only)',
    acqVerifierOk: 'verified', acqVerifierSuspect: 'check', acqVerifierFake: 'fake', acqVerifierMissing: 'missing', acqVerifierPending: 'pending',
    acqDoiPlaceholder: 'DOI, e.g. 10.1029/2020JB020000', acqTitlePlaceholder: 'Title', acqYearPlaceholder: 'Year',
    acqNeedDoiOrTitle: 'Give a DOI or a title', acqDupCheck: 'Check duplicate', acqDraft: 'Draft note',
    acqDupResult: 'Duplicate', acqDupSame: 'already in the library — do not re-file', acqDupSibling: 'likely a sibling paper — verify',
    acqDupManual: 'needs a human check', acqDupDifferent: 'not in the library',
    acqCopy: 'Copy', acqCopied: 'Copied', acqDraftUnknown: 'Left blank on purpose',
    rvSearchPlaceholder: 'Full-text search, e.g. cycle skipping',
    rvSearchGo: 'Search', rvIndexing: 'Building the full-text index (about 2 s)…',
    rvSearchHintTitle: 'Find which page says it', rvSearchHint: 'Press Enter to search every page of every paper; click a hit to jump there.',
    rvHitTotal: '', rvHitShown: ' pages, showing ',
    rvPick: 'Add', rvPicked: 'Added', rvPickedN: 'Selected ',
    rvExportAll: 'Export every paper', rvExportPicked: 'Export only the selected papers',
    rvColumns: 'Columns', rvPresetCore: 'Core', rvPresetMethod: 'By method', rvPresetClaim: 'By claim', rvPresetAll: 'All fields',
    rvCopied: 'Copied:', rvCopyFail: 'Copy failed — select manually',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    rvMore: 'Show more', rvLoading: 'Loading…',
    ntSearchPlaceholder: 'Search highlights, quotes, notes or tags',
    ntTotal: '', ntTotalSuffix: ' items', ntEmptyTitle: 'No highlights or notes yet',
    ntEmptyHint: 'Select a passage in the reader: pick a colour to highlight it, or hit “Note” to add your own words. Page and quote are captured for you.',
    ntJumpHint: 'Click the page number to jump back',
    save: 'Save', edit: 'Edit', delete: 'Delete',
    // --- Zotero migration ---
    zoteroImport: 'Import from Zotero',
    zoteroTitle: 'Migrate from local Zotero',
    zoteroStep1: 'Scan & preview',
    zoteroStep2: 'Options',
    zoteroStep3: 'Importing',
    zoteroPath: 'Zotero data directory',
    zoteroPathHint: 'Auto-detects ~/Zotero by default; edit the path and rescan if needed',
    zoteroScan: 'Rescan',
    zoteroScanning: 'Scanning…',
    zoteroNotFound: 'zotero.sqlite not found; enter the correct Zotero data directory',
    zoteroStatsPapers: 'Papers',
    zoteroStatsPdf: 'With PDF',
    zoteroStatsCollections: 'Collections',
    zoteroStatsAnnotations: 'Highlights',
    zoteroStatsNotes: 'Notes',
    zoteroCollectionsTitle: 'Pick collections to migrate (none = whole library)',
    zoteroSelectAll: 'All',
    zoteroClearAll: 'None',
    zoteroPdfMode: 'PDF handling',
    zoteroPdfCopy: 'Copy into the library',
    zoteroPdfSymlink: 'Create symlinks (saves space)',
    zoteroImportCollections: 'Import collections',
    zoteroImportAnnotations: 'Import highlights',
    zoteroExtractText: 'Also extract full text (needs pdftotext)',
    zoteroStart: 'Start import',
    zoteroBack: 'Back',
    zoteroNext: 'Next',
    zoteroCancel: 'Cancel',
    zoteroProgress: 'Importing…',
    zoteroDone: 'Import complete',
    zoteroImported: 'Imported',
    zoteroSkipped: 'Skipped',
    zoteroFailed: 'Failed',
    zoteroFinishedHint: 'The paper list, collection tree and tags have been refreshed',
    zoteroClose: 'Done',
    zoteroRunning: 'Another import is already running; wait for it to finish',
    zoteroError: 'Import failed',
    zoteroNotSupported: 'This Host does not support Zotero migration; restart DSH and retry',
    zoteroTotalSuffix: ' papers',
    zoteroNoCollections: 'This library has no collections; the whole library will be migrated',
    colYear: 'Year', colFirstAuthor: 'First author', colTitle: 'Title', colJournal: 'Journal', colType: 'Type',
    colTopic: 'Topic', colRegion: 'Region', colMethod: 'Method', colDataType: 'Data',
    colReliability: 'Reliability', colInterpretation: 'Stance', colDepth: 'Depth', colSummary: 'Claim', colRelated: 'Links', colRead: 'Read',
    // ——— settings page ———
    settings: 'Settings', settingsTitle: 'Library settings',
    settingsHint: 'Reading, list and AI defaults; saved in this browser and applied immediately.',
    settingsReading: 'Reading', settingsReadingHint: 'The global view used when a PDF opens.',
    settingsZoom: 'Default zoom', settingsZoomFitWidth: 'Fit width', settingsZoomFitPage: 'Fit page',
    settingsZoomCustom: 'Fixed percentage', settingsZoomPct: 'Zoom percentage',
    settingsScroll: 'Continuous scroll by default', settingsScrollHint: 'Turn off to page one spread at a time.',
    settingsDark: 'Dark paper by default', settingsDarkHint: 'Only affects the PDF paper, not the app theme.',
    settingsTranslateTo: 'Translation target', settingsTranslateZh: '简体中文', settingsTranslateEn: 'English',
    settingsLibrary: 'Paper list', settingsLibraryHint: 'Defaults when the library opens.',
    settingsHideAnswers: 'Hide AI answer layer', settingsHideAnswersHint: 'Keep synthesis cards out of the primary literature.',
    settingsSort: 'Default sort', settingsGroup: 'Default grouping', settingsPageRows: 'Rows per page',
    settingsPageRowsUnit: ' rows',
    settingsAi: 'AI & diagnostics', settingsAiHint: 'The default model behind guides and translation.',
    settingsAiStatus: 'Model status', settingsAiReady: 'Available', settingsAiUnavailable: 'Unavailable',
    settingsAiModel: 'Model', settingsAiRetry: 'Check again', settingsAiCopy: 'Copy diagnostics',
    settingsAiCopied: 'Diagnostics copied', settingsAiClearGuides: 'Clear guide cache',
    settingsAiClearGuidesHint: 'Delete generated guide cards so the next open regenerates them.',
    settingsAiCleared: 'Cleared ', settingsAiClearedUnit: ' cached guides',
    settingsData: 'Data & migration', settingsDataHint: 'Knowledge-base location, Zotero import and list refresh.',
    settingsKbPath: 'Knowledge-base path', settingsPaperCount: 'papers', settingsNoteCount: 'notes',
    settingsCopyPath: 'Copy path', settingsRefresh: 'Refresh paper list', settingsRefreshAction: 'Refresh', settingsRefreshed: 'Paper list refreshed',
    settingsZotero: 'Migrate from Zotero', settingsZoteroHint: 'Scan a local Zotero library and import items, PDFs, collections and annotations.',
    settingsZoteroOpen: 'Start migration', settingsZoteroDone: 'Zotero migration finished; the paper list was refreshed',
    settingsReset: 'Restore defaults', settingsResetHint: 'Reading, list and translation preferences return to their initial values. Papers, notes and annotations are untouched.',
    settingsResetConfirm: 'Click again to confirm', settingsResetDone: 'Defaults restored',
    settingsOn: 'On', settingsOff: 'Off', settingsSaved: 'Saved',
    settingsOpen: 'Open settings',
  },
};

const CSS_CHUNKS = [`
[data-plugin="${NS}"] { all: unset; }

.kbr-root {
  --kbr-fg: var(--dsw-alias-label-primary, #1b1b1c);
  --kbr-fg2: var(--dsw-alias-label-secondary, #61666b);
  --kbr-fg3: var(--dsw-alias-label-tertiary, #8b9096);
  --kbr-line: var(--dsw-alias-border-l3, rgba(0,0,0,.12));
  --kbr-line-soft: var(--dsw-alias-border-l2, rgba(0,0,0,.08));
  --kbr-hover: var(--dsw-alias-interactive-bg-hover, rgba(38,49,72,.06));
  --kbr-active: var(--dsw-alias-interactive-bg-active, rgba(38,49,72,.1));
  --kbr-accent: var(--dsw-alias-button-info-fill, #4176e6);
  --kbr-accent-weak: var(--dsw-alias-interactive-bg-hover-accent, rgba(65,118,230,.12));
  --kbr-surface: var(--dsw-alias-bg-layer-1, #fff);
  --kbr-raised: var(--dsw-alias-bg-layer-2, #fff);
  --kbr-sunken: var(--dsw-alias-bg-document-preview, #eff1f4);
  --kbr-warn: var(--dsw-alias-state-warn-primary, #b26a00);
  --kbr-danger: var(--dsw-alias-state-error-primary, #c33);
  --kbr-ok: var(--dsw-alias-state-success-primary, #1a7f4b);
  --kbr-star: var(--dsw-alias-state-warn-primary, #d97706);
  --kbr-accent-fg: #fff;
  --kbr-selected-bg: color-mix(in srgb, var(--kbr-accent) 11%, transparent);
  --kbr-primary-weak: color-mix(in srgb, var(--kbr-accent) 12%, transparent);
  --kbr-primary-fg: color-mix(in srgb, var(--kbr-accent) 55%, var(--kbr-fg));
  --kbr-selected-line: color-mix(in srgb, var(--kbr-accent) 46%, transparent);
  --kbr-divider: color-mix(in srgb, var(--kbr-line) 58%, transparent);
  --kbr-r: var(--dsw-radius-md, 8px);
  --kbr-r-sm: var(--dsw-radius-sm, 6px);
  --kbr-r-lg: var(--dsw-radius-lg, 12px);
  --kbr-shadow: var(--dsw-elevation-panel, 0 8px 28px rgba(0,0,0,.14));
  /* 统一字号层级：11 / 12 / 13 / 14 / 16，全界面硬下限 11px。
     xs=徽标计数角标，sm=元信息/标签/表格，base=导航/控件/输入，md=正文，lg=主标题。 */
  --kbr-fs-xs: 11px;
  --kbr-fs-sm: 12px;
  --kbr-fs-base: 13px;
  --kbr-fs-md: 14px;
  --kbr-fs-lg: 16px;

  display: flex; flex-direction: column; height: 100%; min-height: 0;
  background: var(--kbr-surface); color: var(--kbr-fg);
  font-family: var(--dsw-font-family, system-ui, -apple-system, "Segoe UI", sans-serif);
  font-size: var(--kbr-fs-base); line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.kbr-root *, .kbr-root *::before, .kbr-root *::after { box-sizing: border-box; }
.kbr-root ::selection { background: var(--dsw-alias-bg-document-selection, rgba(65,118,230,.28)); }

/* ---------- primitives ---------- */
.kbr-ico { flex: 0 0 auto; display: block; }
.kbr-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  height: 30px; padding: 0 10px; border: 1px solid var(--kbr-line);
  border-radius: var(--kbr-r-sm); background: var(--kbr-surface); color: var(--kbr-fg);
  font: inherit; font-size: var(--kbr-fs-base); cursor: pointer; white-space: nowrap;
  transition: background .12s ease, border-color .12s ease, color .12s ease;
}
.kbr-btn:hover:not(:disabled) { background: var(--kbr-hover); }
.kbr-btn:active:not(:disabled) { background: var(--kbr-active); }
.kbr-btn:disabled { opacity: .45; cursor: default; }
.kbr-btn:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-btn.primary {
  background: var(--kbr-accent); border-color: transparent; color: #fff; font-weight: 600;
}
.kbr-btn.primary:hover:not(:disabled) { filter: brightness(1.06); background: var(--kbr-accent); }
.kbr-btn.ghost { border-color: transparent; background: transparent; }
.kbr-btn.ghost:hover:not(:disabled) { background: var(--kbr-hover); }
.kbr-btn.sm { height: 26px; padding: 0 8px; font-size: var(--kbr-fs-sm); }

.kbr-iconbtn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--kbr-r-sm);
  background: transparent; color: var(--kbr-fg2); cursor: pointer;
  transition: background .12s ease, color .12s ease;
}
.kbr-iconbtn:hover:not(:disabled) { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-iconbtn:disabled { opacity: .38; cursor: default; }
.kbr-iconbtn:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-iconbtn.on { color: var(--kbr-accent); background: var(--kbr-accent-weak); }

.kbr-input {
  flex: 1; min-width: 0; height: 32px; padding: 0 10px;
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: transparent; color: inherit; font: inherit; font-size: var(--kbr-fs-base);
  transition: border-color .12s ease, background .12s ease;
}
.kbr-input::placeholder { color: var(--kbr-fg3); }
.kbr-input:focus { outline: none; border-color: var(--kbr-accent); background: var(--kbr-surface); }

/* ---------- library ---------- */
.kbr-lib-head {
  flex: 0 0 auto; padding: 9px 10px 8px; display: flex; flex-direction: column; gap: 7px;
  border-bottom: 1px solid var(--kbr-line-soft);
}
.kbr-search { position: relative; display: flex; align-items: center; }
.kbr-search .kbr-ico { position: absolute; left: 8px; color: var(--kbr-fg3); pointer-events: none; }
.kbr-search .kbr-input { padding-left: 27px; padding-right: 26px; }
.kbr-search .kbr-iconbtn { position: absolute; right: 2px; width: 24px; height: 24px; }

// 五个筛选片（全部/在读/未读/PDF/核心）在 340px 侧栏里要放得下：允许换行，别把最后一个挤出视野。
.kbr-filters { display: flex; gap: 2px; flex-wrap: wrap; }
.kbr-filter {
  display: inline-flex; align-items: center; gap: 4px;
  height: 24px; padding: 0 8px; border: 0; border-radius: 999px;
  background: transparent; color: var(--kbr-fg2); font: inherit; font-size: var(--kbr-fs-sm);
  cursor: pointer; transition: background .12s ease, color .12s ease;
}
.kbr-filter:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-filter.on { background: var(--kbr-accent-weak); color: var(--kbr-accent); font-weight: 650; }
.kbr-filter:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-filter-n { font-size: var(--kbr-fs-xs); font-variant-numeric: tabular-nums; opacity: .72; }

/* 今日推荐：整块可点，不用按钮行，省 30px；只在首页出现一次。 */
.kbr-today {
  flex: 0 0 auto; position: relative; margin: 9px 10px 3px; padding: 9px 10px 10px;
  border-radius: var(--kbr-r); border: 1px solid color-mix(in srgb, var(--kbr-accent) 26%, var(--kbr-line));
  background: linear-gradient(170deg, var(--kbr-accent-weak), transparent 70%), var(--kbr-raised);
  display: flex; flex-direction: column; gap: 4px; cursor: pointer;
  transition: border-color .12s ease, background .12s ease;
}
.kbr-today:hover { border-color: color-mix(in srgb, var(--kbr-accent) 46%, var(--kbr-line)); }
.kbr-today:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-today-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.kbr-today-kicker {
  display: inline-flex; align-items: center; gap: 4px; min-width: 0;
  color: var(--kbr-accent); font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .04em;
  white-space: nowrap;
}
.kbr-today-title {
  font-size: var(--kbr-fs-md); font-weight: 650; line-height: 1.45; color: var(--kbr-fg);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  word-break: break-word;
}
.kbr-today-meta {
  display: block; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  padding-right: 18px;
}
/* 整卡可点，但没有可视入口：悬停时右下角浮出一个箭头，给「点得进去」的信号。 */
.kbr-today-go {
  position: absolute; right: 10px; bottom: 10px; display: inline-flex;
  color: var(--kbr-accent); opacity: 0; transform: translateX(-3px);
  transition: opacity .14s ease, transform .14s ease;
}
.kbr-today:hover .kbr-today-go, .kbr-today:focus-visible .kbr-today-go {
  opacity: 1; transform: none;
}

.kbr-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; }
.kbr-scroll::-webkit-scrollbar { width: 8px; }
.kbr-scroll::-webkit-scrollbar-thumb {
  background: var(--dsw-alias-scrollbar-bg-l1, rgba(0,0,0,.16)); border-radius: 999px;
  border: 2px solid transparent; background-clip: content-box;
}
.kbr-scroll::-webkit-scrollbar-thumb:hover { background: var(--dsw-alias-scrollbar-hover-l1, rgba(0,0,0,.28)); background-clip: content-box; }
.kbr-scroll::-webkit-scrollbar-track { background: transparent; }

.kbr-group {
  position: sticky; top: 0; z-index: 2; display: flex; align-items: center; gap: 6px;
  padding: 7px 10px 5px; background: var(--kbr-surface);
  font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .06em; color: var(--kbr-fg3);
  font-variant-numeric: tabular-nums;
}
.kbr-group::after {
  content: ""; flex: 1; height: 1px; background: var(--kbr-line-soft);
}
.kbr-group-n { font-size: var(--kbr-fs-xs); font-weight: 500; opacity: .6; order: 3; }
.kbr-group-wrap:first-child .kbr-group { padding-top: 4px; }

.kbr-row {
  display: flex; gap: 6px; align-items: flex-start;
  padding: 8px 6px 8px 10px; border-bottom: 1px solid var(--kbr-line-soft);
  cursor: pointer; position: relative; transition: background .1s ease;
}
.kbr-row:hover { background: var(--kbr-hover); }
.kbr-row:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: -2px; }
.kbr-row-gutter {
  flex: 0 0 auto; width: 3px; align-self: stretch; border-radius: 999px;
  background: transparent; margin-top: 1px; margin-bottom: 1px;
}
.kbr-row.unread .kbr-row-gutter { background: var(--kbr-accent); }
.kbr-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.kbr-row-title {
  font-size: var(--kbr-fs-md); font-weight: 550; line-height: 1.45; color: var(--kbr-fg);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  word-break: break-word;
}
.kbr-row.done .kbr-row-title { color: var(--kbr-fg2); font-weight: 450; }
.kbr-row-meta {
  display: flex; align-items: baseline; gap: 5px; min-width: 0;
  font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); line-height: 1.5; white-space: nowrap;
}
.kbr-row-meta-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.kbr-meta-dim { opacity: .75; flex: 0 0 auto; }
.kbr-row-tags { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 2px; }
.kbr-tag {
  font-size: var(--kbr-fs-xs); padding: 0 5px; line-height: 1.6; border-radius: 4px;
  background: var(--kbr-hover); color: var(--kbr-fg2); white-space: nowrap;
}
/* 已读开关：圆形小图标按钮，平时淡出，行悬停才显形，避免每行一块灰色方块。 */
/* 星标按钮：与「已读」勾并排，但形状要一眼分得开（星 vs 勾）。 */
.kbr-starbtn {
  flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; padding: 0; border: 0; border-radius: 5px;
  background: transparent; color: var(--kbr-fg3); cursor: pointer;
}
.kbr-starbtn:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-starbtn.on { color: var(--kbr-star); }
.kbr-starbtn.on .kbr-ico { fill: currentColor; stroke: currentColor; }
.kbr-starbtn:not(.on) .kbr-ico { fill: none; }
/* 没星标时也淡出（和已读勾一致），但一旦标上就常驻——标了核心参考就该一眼看见。 */
.kbr-starbtn { opacity: 0; transition: opacity .12s ease, background .12s ease, color .12s ease; }
.kbr-row:hover .kbr-starbtn, .kbr-row:focus-within .kbr-starbtn { opacity: 1; }
.kbr-starbtn.on { opacity: 1; }
/* 标了核心的行：左边条换成琥珀色，扫清单时一眼挑出那几篇。 */
.kbr-row.starred .kbr-row-gutter { background: var(--kbr-star); }

.kbr-readbtn {
  flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; margin-top: 1px; padding: 0;
  border: 0; border-radius: 999px; background: transparent; color: var(--kbr-fg3);
  cursor: pointer; opacity: 0; transition: opacity .12s ease, background .12s ease, color .12s ease;
}
.kbr-row:hover .kbr-readbtn, .kbr-row:focus-within .kbr-readbtn { opacity: 1; }
.kbr-readbtn:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-readbtn.done { opacity: .5; color: var(--kbr-ok); }
.kbr-row:hover .kbr-readbtn.done { opacity: 1; }
.kbr-readbtn:focus-visible { opacity: 1; outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-badge-pdf {
  flex: 0 0 auto; font-size: var(--kbr-fs-xs); line-height: 1.6; color: var(--kbr-ok); font-weight: 700;
  letter-spacing: .02em; opacity: .95;
}
/* 阅读进度：正在读的那几篇给个轻量标签，一眼能看出还剩多少。 */
.kbr-badge-read {
  flex: 0 0 auto; font-size: var(--kbr-fs-xs); line-height: 1.6; font-weight: 600;
  font-variant-numeric: tabular-nums; color: var(--kbr-accent);
  padding: 0 5px; border-radius: 4px;
  background: color-mix(in srgb, var(--kbr-accent) 12%, transparent);
}
.kbr-row.reading .kbr-row-gutter { background: var(--kbr-accent); opacity: .55; }

/* 分页条贴在滚动区底部：不用先滚过 100 多行才够得着「显示更多」。 */
.kbr-more {
  position: sticky; bottom: 0; z-index: 2;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  padding: 8px 10px calc(8px + env(safe-area-inset-bottom, 0px));
  font-size: var(--kbr-fs-sm); color: var(--kbr-fg3);
  background: color-mix(in srgb, var(--kbr-surface) 92%, transparent);
  backdrop-filter: blur(6px); border-top: 1px solid var(--kbr-line-soft);
}
.kbr-more .kbr-btn { justify-content: center; }

/* ---------- empty / skeleton ---------- */
.kbr-empty {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 44px 24px; text-align: center; color: var(--kbr-fg3);
}
.kbr-empty .kbr-ico { opacity: .5; }
.kbr-empty-t { font-size: var(--kbr-fs-base); font-weight: 600; color: var(--kbr-fg2); }
.kbr-empty-h { font-size: var(--kbr-fs-sm); max-width: 260px; line-height: 1.6; }
.kbr-skel { display: flex; flex-direction: column; gap: 2px; padding: 4px 0; }
.kbr-skel-row { display: flex; gap: 9px; padding: 10px 12px; }
.kbr-skel-bar { border-radius: 4px; background: var(--dsw-alias-bg-skeleton, rgba(0,0,0,.05)); animation: kbr-pulse 1.4s ease-in-out infinite; }
.kbr-skel-inner { flex: 1; display: flex; flex-direction: column; gap: 6px; }
@keyframes kbr-pulse { 0%,100% { opacity: 1; } 50% { opacity: .45; } }

/* ---------- reader ---------- */
.kbr-reader { background: var(--kbr-sunken); position: relative; }
.kbr-toolbar {
  display: flex; align-items: center; gap: 6px; padding: 6px 10px; flex: 0 0 auto;
  background: var(--kbr-surface); border-bottom: 1px solid var(--kbr-line);
  /* 工具条上的键随功能增加只增不减，340px 侧栏放不下时换行而不是把右边的键推出视野。
     用 flex-wrap 而不是媒体查询：侧栏宽度不等于视口宽度，媒体查询量不到。 */
  flex-wrap: wrap; row-gap: 4px;
}
.kbr-tool { display: flex; align-items: center; gap: 2px; }
.kbr-tool.grow { flex: 1; justify-content: center; }
/* 页码组：输入框与总数合成一个整体，比「[1] / 2」两个孤立元素更像控件。 */
.kbr-pagegroup {
  display: inline-flex; align-items: center; gap: 1px;
  height: 26px; padding: 0 8px 0 2px; border-radius: 6px;
  background: var(--kbr-hover); transition: background .12s ease;
}
.kbr-pagegroup:hover { background: var(--kbr-active); }
.kbr-pageinput {
  width: 24px; height: 22px; text-align: center; padding: 0; border: 0; border-radius: 4px;
  background: transparent; color: var(--kbr-fg); font: inherit; font-size: var(--kbr-fs-base);
  font-variant-numeric: tabular-nums; font-weight: 600;
}
.kbr-pageinput:focus {
  outline: none; background: var(--kbr-surface); box-shadow: 0 0 0 1px var(--kbr-accent);
}
.kbr-pageinput::-webkit-outer-spin-button, .kbr-pageinput::-webkit-inner-spin-button {
  -webkit-appearance: none; margin: 0;
}
.kbr-pagetotal {
  font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); font-variant-numeric: tabular-nums;
  white-space: nowrap; letter-spacing: .01em;
}
.kbr-zoomlabel { min-width: 38px; text-align: center; font-size: var(--kbr-fs-sm); color: var(--kbr-fg2); font-variant-numeric: tabular-nums; }

.kbr-stage {
  flex: 1; min-height: 0; overflow: auto; padding: 14px 10px 22px;
  display: block; position: relative;
}
.kbr-stage::-webkit-scrollbar { width: 9px; height: 9px; }
.kbr-stage::-webkit-scrollbar-thumb {
  background: var(--dsw-alias-scrollbar-bg-l2, rgba(0,0,0,.2)); border-radius: 999px;
  border: 2px solid transparent; background-clip: content-box;
}
/* 抽屉头右侧的「复制全部」：小图标，不抢标题。 */
/* 摘录栏的过滤条：三个 chip + 五个颜色点，一行放得下 400px。 */
.kbr-rv-filters { display: flex; align-items: center; gap: 4px; padding: 0 2px 4px; flex-wrap: wrap; }
.kbr-rv-chip {
  border: 1px solid var(--kbr-line); background: transparent; color: var(--kbr-fg2);
  font: inherit; font-size: var(--kbr-fs-xs); line-height: 1; padding: 4px 8px;
  border-radius: 999px; cursor: pointer; white-space: nowrap;
}
.kbr-rv-chip:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-rv-chip.on { background: var(--kbr-accent-weak, rgba(59,130,246,.16)); border-color: transparent; color: var(--kbr-fg); font-weight: 600; }
.kbr-rv-colors { margin-left: 4px; }
.kbr-rv-colors .kbr-swatch { width: 15px; height: 15px; }
.kbr-rv-annotrow { border-left: 3px solid var(--kbr-line); }
.kbr-rv-annotrow[data-color="yellow"] { border-left-color: rgba(250, 204, 21, .95); }
.kbr-rv-annotrow[data-color="red"] { border-left-color: rgba(248, 113, 113, .95); }
.kbr-rv-annotrow[data-color="green"] { border-left-color: rgba(74, 222, 128, .95); }
.kbr-rv-annotrow[data-color="blue"] { border-left-color: rgba(96, 165, 250, .95); }
.kbr-rv-annotrow[data-color="purple"] { border-left-color: rgba(192, 132, 252, .95); }

.kbr-annot-export {
  display: inline-flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; margin-right: 2px; border-radius: var(--kbr-r-sm);
  color: var(--kbr-fg3); cursor: pointer;
}
.kbr-annot-export:hover { background: var(--kbr-hover); color: var(--kbr-fg); }

/* 目录浮层：压在页面上而不是挤走页面——400px 的侧栏里没有多余的一列。 */
.kbr-toc {
  position: absolute; z-index: 50; left: 8px; right: 8px; top: 8px;
  max-height: 72%; display: flex; flex-direction: column;
  background: var(--kbr-raised); border: 1px solid var(--kbr-line);
  border-radius: var(--kbr-r-md); box-shadow: var(--kbr-shadow);
  overflow: hidden;
}
.kbr-toc-head {
  display: flex; align-items: center; gap: 6px; padding: 7px 8px 6px 10px;
  border-bottom: 1px solid var(--kbr-line);
}
.kbr-toc-title { font-size: var(--kbr-fs-base); font-weight: 600; }
.kbr-toc-count {
  font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); font-variant-numeric: tabular-nums;
  margin-left: auto; margin-right: 2px;
}
.kbr-toc-body { overflow: auto; padding: 4px 4px 8px; }
.kbr-toc-filterwrap {
  display: flex; align-items: center; gap: 5px; margin: 6px 8px 2px; padding: 0 7px;
  height: 30px; border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: var(--kbr-bg); color: var(--kbr-fg3);
}
.kbr-toc-filter { flex: 1; min-width: 0; height: 28px; border: 0; outline: 0; background: transparent; color: var(--kbr-fg); font: inherit; font-size: var(--kbr-fs-base); }
.kbr-toc-row {
  display: flex; align-items: baseline; gap: 8px; width: 100%;
  padding: 5px 8px; border: 0; border-radius: var(--kbr-r-sm);
  background: transparent; color: var(--kbr-fg2); font: inherit;
  font-size: var(--kbr-fs-base); line-height: 1.5; text-align: left; cursor: pointer;
}
.kbr-toc-row:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-toc-row.on { background: var(--kbr-accent-weak, rgba(59,130,246,.14)); color: var(--kbr-fg); font-weight: 600; }
.kbr-toc-row[data-level="2"] { padding-left: 18px; font-size: var(--kbr-fs-base); }
.kbr-toc-row[data-level="3"] { padding-left: 30px; font-size: var(--kbr-fs-base); color: var(--kbr-fg3); }
.kbr-toc-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kbr-toc-page { font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); font-variant-numeric: tabular-nums; flex: 0 0 auto; }

/* 连续滚动：页与页之间留一点缝，让人看得出这是「翻过去了」而不是排版错误。 */
/* 目录要压在页面上，就得和 stage 共用一个定位父级。 */
.kbr-readwrap { flex: 1; min-height: 0; display: flex; flex-direction: column; position: relative; }

.kbr-stage.scroll { padding: 14px 10px 40px; }
.kbr-spage {
  position: relative; margin: 0 auto 12px; background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,.14), 0 6px 22px rgba(0,0,0,.10);
  outline: 1px solid rgba(0,0,0,.06); overflow: hidden;
}
.kbr-spage img { display: block; width: 100%; height: 100%; object-fit: contain; }
.kbr-spage-no {
  position: absolute; right: 6px; bottom: 5px; font-size: var(--kbr-fs-xs);
  color: rgba(0,0,0,.42); background: rgba(255,255,255,.82);
  padding: 0 4px; border-radius: 3px; pointer-events: none;
}

.kbr-page-box { margin: 0 auto; position: relative; }
.kbr-page-inner {
  position: relative; transform-origin: top left; background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,.14), 0 6px 22px rgba(0,0,0,.10);
  outline: 1px solid rgba(0,0,0,.06);
}
.kbr-page-inner img { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-drag: none; }
.kbr-words { position: absolute; inset: 0; }
.kbr-w {
  position: absolute; color: transparent; cursor: text; user-select: text; white-space: pre;
  font-family: "Times New Roman", "Songti SC", serif; overflow: visible;
}
/* 页内查找命中：所有命中淡黄，当前命中橙底，便于在一页里扫。 */
.kbr-w.hit { background: rgba(250, 204, 21, .28); }
.kbr-w.cur { background: rgba(249, 115, 22, .38); box-shadow: 0 0 0 1.5px rgba(249, 115, 22, .55); }

.kbr-w:hover { background: rgba(65,118,230,.18); border-radius: 1px; }
.kbr-mark { position: absolute; background: rgba(255,196,0,.34); border-radius: 2px; pointer-events: none; mix-blend-mode: multiply; }
/* ——— 标注（高亮）：页面上画、浮条上选色、底部列清单 ——— */
.kbr-hls { position: absolute; inset: 0; pointer-events: none; }
.kbr-hl {
  position: absolute; border-radius: 2px; mix-blend-mode: multiply;
  opacity: .55; pointer-events: none;
}
.kbr-hl[data-color="yellow"] { background: rgba(250, 204, 21, .62); }
.kbr-hl[data-color="red"] { background: rgba(248, 113, 113, .58); }
.kbr-hl[data-color="green"] { background: rgba(74, 222, 128, .58); }
.kbr-hl[data-color="blue"] { background: rgba(96, 165, 250, .58); }
.kbr-hl[data-color="purple"] { background: rgba(192, 132, 252, .58); }
.kbr-hl.clickable { pointer-events: auto; cursor: pointer; }
.kbr-hl.clickable:hover { opacity: .78; outline: 1px solid rgba(0,0,0,.18); }
.kbr-hl.on { opacity: .82; outline: 1.5px solid var(--kbr-accent, #3b82f6); }

/* 选区浮条上方那排颜色：选颜色本身就是「高亮」，不用再点一次确认。 */
.kbr-bubble-colors {
  position: fixed; z-index: 60; display: flex; align-items: center; gap: 4px;
  padding: 5px 7px; border-radius: 999px;
  background: var(--kbr-raised); border: 1px solid var(--kbr-line);
  box-shadow: var(--kbr-shadow);
}
.kbr-swatch {
  width: 18px; height: 18px; padding: 0; border: 1px solid var(--kbr-line);
  border-radius: 999px; background: var(--sw-fill, #eee); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  transition: transform .1s ease, box-shadow .1s ease;
}
.kbr-swatch:hover { transform: scale(1.16); box-shadow: 0 0 0 2px var(--sw-ink, #999); }
.kbr-swatch.on { box-shadow: 0 0 0 2px var(--sw-ink, #999); }
.kbr-swatch:disabled { opacity: .5; cursor: default; }
.kbr-swatch-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--sw-ink, #999); opacity: .5; }
.kbr-swatches { display: flex; gap: 5px; }

/* 底部「标注与笔记」：一条一行，页码可点回原文。 */
.kbr-annot-drawer .kbr-drawer-body { gap: 6px; }
.kbr-annot {
  border-radius: var(--kbr-r-sm); background: var(--kbr-sunken);
  padding: 7px 9px; display: flex; flex-direction: column; gap: 5px;
  border-left: 3px solid var(--kbr-line);
}
.kbr-annot[data-color="yellow"] { border-left-color: rgba(250, 204, 21, .95); }
.kbr-annot[data-color="red"] { border-left-color: rgba(248, 113, 113, .95); }
.kbr-annot[data-color="green"] { border-left-color: rgba(74, 222, 128, .95); }
.kbr-annot[data-color="blue"] { border-left-color: rgba(96, 165, 250, .95); }
.kbr-annot[data-color="purple"] { border-left-color: rgba(192, 132, 252, .95); }
.kbr-annot-head { display: flex; align-items: center; gap: 6px; min-width: 0; }
.kbr-annot-swatch {
  width: 12px; height: 12px; border-radius: 3px; border: 1px solid currentColor;
  flex: 0 0 auto;
}
.kbr-annot-quote {
  font-size: var(--kbr-fs-sm); color: var(--kbr-fg2); overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap; min-width: 0;
}
.kbr-annot-note { font-size: var(--kbr-fs-md); line-height: 1.6; white-space: pre-wrap; word-break: break-word; }
.kbr-annot-edit { display: flex; flex-direction: column; gap: 6px; }
.kbr-annot-edit textarea {
  width: 100%; min-height: 56px; resize: vertical; padding: 6px 8px;
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: var(--kbr-surface); color: var(--kbr-fg); font: inherit; font-size: var(--kbr-fs-md);
}
.kbr-annot-foot { display: flex; align-items: center; gap: 6px; }
.kbr-annot-isnote { border-left-color: var(--kbr-accent); }

/* ——— 无 PDF：摘要/题录阅读视图 ——— */
.kbr-abs { flex: 1; min-height: 0; overflow: auto; padding: 16px 14px 28px; }
.kbr-abs-kicker {
  display: inline-flex; align-items: center; gap: 4px; margin-bottom: 9px;
  font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .06em; text-transform: uppercase;
  color: var(--kbr-accent);
}
.kbr-abs-title { font-size: var(--kbr-fs-lg); font-weight: 650; line-height: 1.45; color: var(--kbr-fg); margin: 0 0 9px; }
.kbr-abs-meta { display: flex; flex-wrap: wrap; gap: 5px 12px; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); margin-bottom: 14px; }
.kbr-abs-meta b { font-weight: 550; color: var(--kbr-fg2); }
.kbr-abs-doi { word-break: break-all; }
.kbr-abs-body { font-size: var(--kbr-fs-md); line-height: 1.78; color: var(--kbr-fg2); }
.kbr-abs-p { margin: 0 0 9px; }
.kbr-abs-note {
  display: flex; align-items: flex-start; gap: 6px; margin-top: 16px;
  padding: 9px 10px; border-radius: var(--kbr-r-sm);
  background: var(--kbr-hover); color: var(--kbr-fg3); font-size: var(--kbr-fs-sm); line-height: 1.62;
}
.kbr-note {
  display: flex; gap: 7px; align-items: flex-start; margin: 10px auto 0; max-width: 420px;
  padding: 8px 10px; border-radius: var(--kbr-r-sm); font-size: var(--kbr-fs-sm); line-height: 1.6;
  color: var(--kbr-warn); background: color-mix(in srgb, var(--kbr-warn) 9%, transparent);
  border: 1px solid color-mix(in srgb, var(--kbr-warn) 22%, transparent);
}

/* ---------- guide card ---------- */
/* ---------- 页内查找 ---------- */
.kbr-findbar {
  /* 竖排：上面是「输入 + 范围切换 + 计数」，下面是全文命中的列表。 */
  display: flex; flex-direction: column; align-items: stretch; gap: 0; flex: 0 0 auto;
  padding: 6px 10px; background: var(--kbr-surface);
  border-bottom: 1px solid var(--kbr-line-soft);
}
.kbr-findbar .kbr-search { flex: 1; min-width: 0; }
.kbr-findbar .kbr-input { height: 28px; padding-left: 25px; padding-right: 24px; }
.kbr-findbar .kbr-search .kbr-ico { left: 7px; }
.kbr-findcount { flex: 0 0 auto; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); font-variant-numeric: tabular-nums; }

/* ---------- 阅读页工具：缩略图条 / 专注模式 / 相关论文 ---------- */
.kbr-thumbs {
  flex: 0 0 auto; background: var(--kbr-surface);
  border-bottom: 1px solid var(--kbr-line); padding: 5px 8px 6px;
}
.kbr-thumbs-head { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; }
.kbr-thumbs-title { font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); }
.kbr-thumbs-scroll {
  display: flex; gap: 6px; overflow-x: auto; padding-bottom: 3px;
  scrollbar-width: thin;
}
.kbr-thumb {
  flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 2px;
  padding: 2px; border: 1px solid var(--kbr-line-soft); border-radius: 5px;
  background: var(--kbr-bg); cursor: pointer;
}
.kbr-thumb:hover { border-color: var(--kbr-fg3); }
.kbr-thumb.on { border-color: var(--kbr-accent); box-shadow: 0 0 0 1px var(--kbr-accent); }
.kbr-thumb img {
  display: block; width: 46px; height: 62px; object-fit: contain;
  background: #fff; border-radius: 2px;
}
.kbr-thumb-no { font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); font-variant-numeric: tabular-nums; }
.kbr-thumb.on .kbr-thumb-no { color: var(--kbr-accent); font-weight: 600; }

/* 相关论文面板：浮在页面上，像目录那样不挤正文。 */
.kbr-related-panel {
  position: absolute; top: 8px; left: 8px; right: 8px; z-index: 20;
  max-height: 62%; display: flex; flex-direction: column;
  background: var(--kbr-surface); border: 1px solid var(--kbr-line);
  border-radius: 8px; box-shadow: 0 8px 22px rgba(0,0,0,.18); overflow: hidden;
}
.kbr-related-head {
  display: flex; align-items: center; gap: 6px; padding: 6px 8px;
  border-bottom: 1px solid var(--kbr-line-soft);
}
.kbr-related-groups { overflow-y: auto; padding: 5px 8px 8px; }
.kbr-related-group + .kbr-related-group { margin-top: 8px; }
.kbr-related-label { font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); margin-bottom: 3px; }
.kbr-related-item {
  display: flex; align-items: baseline; gap: 6px; width: 100%;
  padding: 4px 6px; border: 0; border-radius: 5px; background: transparent;
  color: var(--kbr-fg); font-size: var(--kbr-fs-base); text-align: left; cursor: pointer;
}
.kbr-related-item:hover { background: var(--kbr-hover); }
.kbr-related-year { flex: 0 0 auto; font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); font-variant-numeric: tabular-nums; }
.kbr-related-title-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kbr-related-rel { flex: 0 0 auto; font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); }
.kbr-related-empty { padding: 12px 10px; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); text-align: center; }

/* 专注模式：只留正文。带读卡片、抽屉、工具条全都收起来。 */
.kbr-reader.focus .kbr-guide,
.kbr-reader.focus .kbr-drawer,
.kbr-reader.focus .kbr-toolbar { display: none; }
.kbr-reader.focus .kbr-stage { padding-top: 4px; }
.kbr-focus-exit {
  position: absolute; top: 8px; right: 8px; z-index: 30;
  display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; padding: 0;
  border: 1px solid var(--kbr-line); border-radius: 8px;
  background: var(--kbr-surface); color: var(--kbr-fg2); cursor: pointer;
  box-shadow: 0 2px 8px rgba(0,0,0,.12);
}
.kbr-focus-exit:hover { color: var(--kbr-fg); border-color: var(--kbr-fg3); }
/* 查找条升级成「本页 / 全文」后需要多一行：范围切换 + 命中列表。 */
.kbr-findrow { display: flex; align-items: center; gap: 6px; }
.kbr-findrow .kbr-search.grow { flex: 1; min-width: 0; }
.kbr-findscope { display: flex; gap: 3px; flex: 0 0 auto; }
.kbr-findscope .kbr-rv-chip { font-size: var(--kbr-fs-xs); padding: 0 7px; height: 24px; }
.kbr-findhits {
  max-height: 210px; overflow-y: auto; margin-top: 6px;
  border-top: 1px solid var(--kbr-line-soft); padding-top: 5px;
  display: flex; flex-direction: column; gap: 3px;
}
.kbr-findhit {
  display: flex; align-items: flex-start; gap: 6px; width: 100%;
  padding: 5px 6px; border: 1px solid transparent; border-radius: 6px;
  background: transparent; color: var(--kbr-fg2); font-size: var(--kbr-fs-base);
  line-height: 1.5; text-align: left; cursor: pointer;
}
.kbr-findhit:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-findhit.on { background: var(--kbr-accent-weak); color: var(--kbr-fg); border-color: color-mix(in srgb, var(--kbr-accent) 30%, transparent); }
.kbr-findhit-text { flex: 1; min-width: 0; word-break: break-word; }
.kbr-findhit-n { flex: 0 0 auto; font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); font-variant-numeric: tabular-nums; }


.kbr-guide-error {
  display: flex; flex-direction: column; gap: 4px; padding: 6px 8px;
  border: 1px solid var(--dsh-danger, #d0453b); border-radius: 6px;
  background: color-mix(in srgb, var(--dsh-danger, #d0453b) 8%, transparent);
}
.kbr-guide-error-t { font-size: 12px; font-weight: 600; color: var(--dsh-danger, #d0453b); }
.kbr-guide-error-msg { font-size: 11px; line-height: 1.45; opacity: .85; word-break: break-word; }
.kbr-guide-error-code { font-size: 10px; opacity: .5; font-family: monospace; }
.kbr-guide-error .kbr-btn { align-self: flex-start; margin-top: 2px; }
.kbr-guide {
  flex: 0 0 auto; background: var(--kbr-surface);
  border-bottom: 1px solid var(--kbr-line-soft);
}
.kbr-guide-head {
  display: flex; align-items: center; gap: 6px; width: 100%; padding: 6px 10px;
  border: 0; background: transparent; color: var(--kbr-fg); font: inherit;
  cursor: pointer; text-align: left; transition: background .12s ease;
}
.kbr-guide-head:hover { background: var(--kbr-hover); }
.kbr-guide-head:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: -2px; }
.kbr-guide-head .kbr-ico { color: var(--kbr-accent); flex: 0 0 auto; }
.kbr-guide-head.open { border-bottom: 1px solid var(--kbr-line-soft); }
.kbr-guide-name { font-size: var(--kbr-fs-base); font-weight: 650; white-space: nowrap; }
.kbr-guide-teaser {
  flex: 1; min-width: 0; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.kbr-caret { color: var(--kbr-fg3); flex: 0 0 auto; transition: transform .16s ease; }
.kbr-caret.up { transform: rotate(180deg); }
.kbr-guide-body {
  padding: 9px 11px 11px; display: flex; flex-direction: column; gap: 10px;
  max-height: 44vh; overflow-y: auto;
}
.kbr-facts { display: flex; flex-direction: column; gap: 8px; }
.kbr-fact { display: flex; flex-direction: column; gap: 1px; }
.kbr-fact-k {
  font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .06em; color: var(--kbr-fg3);
}
.kbr-fact-v { font-size: var(--kbr-fs-md); line-height: 1.65; color: var(--kbr-fg); white-space: pre-wrap; word-break: break-word; }
.kbr-fact-empty { color: var(--kbr-fg3); }
.kbr-related { display: flex; flex-direction: column; gap: 5px; }
.kbr-related-label { font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .06em; color: var(--kbr-fg3); }
.kbr-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.kbr-chip {
  max-width: 100%; font-size: var(--kbr-fs-sm); line-height: 1.9; padding: 0 7px;
  border: 1px solid var(--kbr-line-soft); border-radius: 999px;
  background: transparent; color: var(--kbr-fg2); font-family: inherit;
  cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  transition: background .12s ease, color .12s ease, border-color .12s ease;
}
.kbr-chip:hover { background: var(--kbr-accent-weak); color: var(--kbr-accent); border-color: transparent; }
.kbr-guide-foot { display: flex; align-items: center; gap: 6px; }

/* ---------- selection bubble ---------- */
.kbr-bubble {
  position: fixed; z-index: 9999; display: flex; align-items: center; gap: 2px;
  padding: 4px; border-radius: 10px; border: 1px solid var(--kbr-line);
  background: var(--kbr-raised); box-shadow: var(--kbr-shadow);
  animation: kbr-pop .12s ease-out;
}
@keyframes kbr-pop { from { opacity: 0; transform: translateY(3px) scale(.98); } to { opacity: 1; transform: none; } }
.kbr-bubble .kbr-act {
  display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px;
  border: 0; border-radius: 7px; background: transparent; color: var(--kbr-fg2);
  font: inherit; font-size: var(--kbr-fs-base); cursor: pointer; white-space: nowrap;
}
.kbr-bubble .kbr-act:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-bubble .kbr-act.primary { color: var(--kbr-accent); font-weight: 600; }
.kbr-bubble .kbr-act.primary:hover { background: var(--kbr-accent-weak); }
.kbr-bubble .kbr-act:disabled { opacity: .45; cursor: default; }
.kbr-bubble.compact { justify-content: space-between; gap: 0; }
.kbr-bubble.compact .kbr-act { flex: 1 1 auto; justify-content: center; padding: 0 4px; font-size: var(--kbr-fs-sm); gap: 3px; }
.kbr-bubble .kbr-act.primary { background: var(--kbr-accent-weak); }
.kbr-bubble .kbr-act.primary:hover { background: var(--kbr-accent); color: var(--kbr-accent-fg); }
.kbr-bubble-count {
  font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); padding: 0 5px 0 2px;
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.kbr-bubble-sep { width: 1px; height: 16px; background: var(--kbr-line); margin: 0 2px; }
/* Zotero 风格划词浮条：一个浮层两行，上排标记类型 + 颜色，下排读的动作。 */
.kbr-selbubble {
  position: fixed; z-index: 9999; display: flex; flex-direction: column; gap: 3px;
  padding: 5px 6px; border-radius: 11px; border: 1px solid var(--kbr-line);
  background: var(--kbr-raised); box-shadow: var(--kbr-shadow);
  animation: kbr-pop .12s ease-out;
}
.kbr-selbubble-row { display: flex; align-items: center; gap: 3px; }
.kbr-selbubble-colors { gap: 4px; }
.kbr-selbubble-sep { flex: 0 0 auto; width: 1px; height: 16px; background: var(--kbr-line); margin: 0 2px; }
.kbr-selbubble-act {
  flex: 1 1 0; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  height: 30px; padding: 0 5px; border: 0; border-radius: 7px;
  background: transparent; color: var(--kbr-fg2); font: inherit; font-size: var(--kbr-fs-base);
  cursor: pointer; white-space: nowrap; min-width: 0;
}
.kbr-selbubble-act span { overflow: hidden; text-overflow: ellipsis; }
.kbr-selbubble-act:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-selbubble-act.primary { background: var(--kbr-accent-weak); color: var(--kbr-accent); font-weight: 600; }
.kbr-selbubble-act.primary:hover { background: var(--kbr-accent); color: var(--kbr-accent-fg); }
.kbr-selbubble-act:disabled { opacity: .45; cursor: default; }
.kbr-selbubble .kbr-markmodes { display: flex; gap: 1px; }
.kbr-selbubble .kbr-markmode { width: 22px; height: 22px; }

/* ---------- translation drawer ---------- */
.kbr-drawer { flex: 0 0 auto; background: var(--kbr-surface); border-top: 1px solid var(--kbr-line); display: flex; flex-direction: column; max-height: 46%; }
.kbr-drawer-head {
  display: flex; align-items: center; gap: 7px; width: 100%; padding: 7px 10px;
  border: 0; background: transparent; color: var(--kbr-fg); font: inherit; cursor: pointer; text-align: left;
}
.kbr-drawer-head:hover { background: var(--kbr-hover); }
.kbr-drawer-name { font-size: var(--kbr-fs-base); font-weight: 650; }
.kbr-drawer-count { font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); }
.kbr-drawer-body { overflow-y: auto; padding: 0 10px 10px; display: flex; flex-direction: column; gap: 7px; }
.kbr-trans {
  padding: 8px 10px; border-radius: var(--kbr-r-sm); background: var(--kbr-sunken);
  font-size: var(--kbr-fs-md); line-height: 1.62; white-space: pre-wrap; word-break: break-word;
}
.kbr-trans-src { font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); margin-bottom: 4px; display: flex; gap: 6px; align-items: center; }
.kbr-pill {
  display: inline-block; padding: 0 5px; border-radius: 4px; font-size: var(--kbr-fs-xs); font-weight: 700;
  background: var(--kbr-accent-weak); color: var(--kbr-accent);
}
.kbr-trans-out { color: var(--kbr-fg); }
.kbr-result-card {
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r); padding: 9px 10px;
  background: var(--kbr-raised); display: flex; flex-direction: column; gap: 7px;
}
.kbr-result-head { display: flex; align-items: center; gap: 6px; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); }
.kbr-result-head .kbr-grow { flex: 1; }
.kbr-result-text { font-size: var(--kbr-fs-md); line-height: 1.66; white-space: pre-wrap; word-break: break-word; color: var(--kbr-fg); }
.kbr-result-actions { display: flex; gap: 6px; justify-content: flex-end; }

/* ---------- toast / error ---------- */
/* ---------- review workbench ---------- */
/* 「文献库」工作台：一个 tab 内横切六个视图（清单 / 文献搜索 / 全文检索 / 证据矩阵 / 笔记 / 设置）。 */
.kbr-ws { background: var(--kbr-surface); }
.kbr-ws-head {
  flex: 0 0 auto; display: flex; align-items: center; gap: 2px;
  padding: 6px 8px; border-bottom: 1px solid var(--kbr-line-soft);
}
.kbr-ws-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.kbr-ws-view { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.kbr-ws-view[hidden] { display: none; }
.kbr-ws-view > .kbr-root { flex: 1; min-height: 0; }

.kbr-rv { background: var(--kbr-surface); }
.kbr-rv-head {
  flex: 0 0 auto; display: flex; align-items: center; gap: 2px;
  padding: 6px 8px; border-bottom: 1px solid var(--kbr-line-soft);
}
.kbr-rv-tabs { display: flex; gap: 2px; flex: 1; min-width: 0; }
.kbr-rv-tab, .kbr-ws-tab {
  display: inline-flex; align-items: center; gap: 4px;
  height: 26px; padding: 0 10px; border: 0; border-radius: 999px;
  background: transparent; color: var(--kbr-fg2); font: inherit; font-size: var(--kbr-fs-base);
  cursor: pointer; white-space: nowrap; transition: background .12s ease, color .12s ease;
}
.kbr-rv-tab:hover, .kbr-ws-tab:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-rv-tab.on, .kbr-ws-tab.on { background: var(--kbr-accent-weak); color: var(--kbr-accent); font-weight: 650; }
.kbr-rv-tab:focus-visible, .kbr-ws-tab:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-rv-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.kbr-rv-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; }
.kbr-rv-scroll.matrix { overflow-x: auto; }
.kbr-rv-scroll::-webkit-scrollbar { width: 8px; }
.kbr-rv-scroll::-webkit-scrollbar-thumb {
  background: var(--dsw-alias-scrollbar-bg-l1, rgba(0,0,0,.16)); border-radius: 999px;
  border: 2px solid transparent; background-clip: content-box;
}
.kbr-rv-hint { padding: 5px 10px 3px; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); line-height: 1.5; }
.kbr-rv-count { font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); font-variant-numeric: tabular-nums; }
.kbr-rv-picked-n { font-size: var(--kbr-fs-xs); color: var(--kbr-accent); font-weight: 600; font-variant-numeric: tabular-nums; }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
/* 笔记：一行一条，头和正文分开，正文可原地编辑 */
.kbr-rv-note {
  padding: 9px 11px 10px; border-bottom: 1px solid var(--kbr-line-soft);
  display: flex; flex-direction: column; gap: 5px;
}
.kbr-rv-note:hover { background: var(--kbr-hover); }
.kbr-rv-notehead { display: flex; align-items: center; gap: 5px; min-height: 20px; }
.kbr-rv-notepage {
  font: inherit; font-size: var(--kbr-fs-xs); font-variant-numeric: tabular-nums; cursor: pointer;
  padding: 1px 6px; border-radius: 999px; border: 0;
  background: var(--kbr-accent-weak); color: var(--kbr-accent); font-weight: 650;
}
.kbr-rv-notepage:hover { background: var(--kbr-accent); color: #fff; }
.kbr-rv-notepaper {
  font: inherit; font-size: var(--kbr-fs-xs); cursor: pointer; padding: 0; border: 0;
  background: transparent; color: var(--kbr-fg3); max-width: 150px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left;
}
.kbr-rv-notepaper:hover { color: var(--kbr-accent); text-decoration: underline; }
.kbr-rv-notequote {
  font-size: var(--kbr-fs-sm); line-height: 1.62; color: var(--kbr-fg3);
  border-left: 2px solid var(--kbr-line-soft); padding-left: 7px;
}
.kbr-rv-notetext { font-size: var(--kbr-fs-md); line-height: 1.7; color: var(--kbr-fg); white-space: pre-wrap; word-break: break-word; }
.kbr-rv-noteinput {
  width: 100%; min-height: 62px; resize: vertical; box-sizing: border-box;
  font: inherit; font-size: var(--kbr-fs-md); line-height: 1.7; padding: 6px 8px;
  border-radius: var(--kbr-r-sm); color: var(--kbr-fg);
  background: var(--kbr-sunken); border: 1px solid var(--kbr-accent);
}
.kbr-rv-notetags { display: flex; flex-wrap: wrap; gap: 4px; }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-more { padding: 8px 10px 14px; display: flex; justify-content: center; border-top: 1px solid var(--kbr-line-soft); }
.kbr-rv-toastline { padding: 4px 10px; font-size: var(--kbr-fs-sm); color: var(--kbr-ok); }

/* 检索 */
.kbr-rv-searchrow { flex: 0 0 auto; display: flex; align-items: center; gap: 6px; padding: 9px 10px 4px; }
.kbr-rv-searchrow .kbr-search { flex: 1; min-width: 0; }
.kbr-rv-hit {
  padding: 8px 10px; border-bottom: 1px solid var(--kbr-line-soft);
  cursor: pointer; display: flex; flex-direction: column; gap: 3px;
  transition: background .1s ease;
}
.kbr-rv-hit:hover { background: var(--kbr-hover); }
.kbr-rv-hit:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: -2px; }
.kbr-rv-hit-top { display: flex; align-items: baseline; gap: 5px; min-width: 0; }
.kbr-rv-hit-page {
  flex: 0 0 auto; font-size: var(--kbr-fs-xs); font-weight: 700; line-height: 1.6;
  padding: 0 4px; border-radius: 4px; color: var(--kbr-accent);
  background: var(--kbr-accent-weak);
}
.kbr-rv-hit-title {
  flex: 1; min-width: 0; font-size: var(--kbr-fs-base); font-weight: 550; color: var(--kbr-fg);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.kbr-rv-rel.ok { flex: 0 0 auto; font-size: var(--kbr-fs-xs); font-weight: 700; color: var(--kbr-ok); }
.kbr-rv-hit-snippet {
  font-size: var(--kbr-fs-base); line-height: 1.6; color: var(--kbr-fg2); word-break: break-word;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.kbr-rv-hit-foot { display: flex; align-items: center; gap: 6px; margin-top: 1px; }
.kbr-rv-hit-year { flex: 1; font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); font-variant-numeric: tabular-nums; }
.kbr-rv-mini {
  flex: 0 0 auto; height: 22px; padding: 0 7px; border: 1px solid var(--kbr-line);
  border-radius: 999px; background: transparent; color: var(--kbr-fg2);
  font: inherit; font-size: var(--kbr-fs-sm); cursor: pointer;
}
.kbr-rv-mini:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-rv-mini.on { background: var(--kbr-accent); border-color: transparent; color: #fff; font-weight: 600; }

/* 矩阵 */
.kbr-rv-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.kbr-rv-chip {
  height: 23px; padding: 0 8px; border: 1px solid var(--kbr-line); border-radius: 999px;
  background: transparent; color: var(--kbr-fg2); font: inherit; font-size: var(--kbr-fs-xs); cursor: pointer;
}
.kbr-rv-chip:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-rv-colbox {
  flex: 0 0 auto; padding: 6px 10px 2px; display: flex; flex-direction: column; gap: 4px;
  max-height: 132px; overflow-y: auto;
}
.kbr-rv-collabel { font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .05em; color: var(--kbr-fg3); }
.kbr-rv-col {
  height: 21px; padding: 0 6px; border: 1px solid var(--kbr-line-soft); border-radius: 4px;
  background: transparent; color: var(--kbr-fg3); font: inherit; font-size: var(--kbr-fs-xs); cursor: pointer;
}
.kbr-rv-col.on { background: var(--kbr-accent-weak); border-color: transparent; color: var(--kbr-accent); font-weight: 600; }
.kbr-rv-matrixbar {
  flex: 0 0 auto; display: flex; align-items: center; gap: 4px;
  padding: 5px 10px; border-bottom: 1px solid var(--kbr-line-soft);
}
.kbr-rv-table { width: max-content; min-width: 100%; border-collapse: collapse; font-size: var(--kbr-fs-sm); }
.kbr-rv-table td:first-child, .kbr-rv-table th:first-child { position: sticky; left: 0; background: var(--kbr-surface); }
.kbr-rv-table tr:hover td:first-child { background: var(--kbr-hover); }
.kbr-rv-table th {
  position: sticky; top: 0; z-index: 2; text-align: left; white-space: nowrap;
  padding: 5px 6px; background: var(--kbr-surface); color: var(--kbr-fg3);
  font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .03em;
  border-bottom: 1px solid var(--kbr-line);
}
.kbr-rv-table td {
  padding: 5px 6px; border-bottom: 1px solid var(--kbr-line-soft);
  color: var(--kbr-fg2); vertical-align: top; cursor: pointer;
  max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.kbr-rv-table td.wide { max-width: 260px; }
.kbr-rv-table tr:hover td { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-rv-th-pick { width: 22px; padding-left: 8px !important; }
.kbr-rv-th-pick input { margin: 0; cursor: pointer; }

/* 笔记 */
.kbr-rv-pill {
  font-size: var(--kbr-fs-xs); line-height: 1.8; padding: 0 6px; border-radius: 999px;
  background: var(--kbr-hover); color: var(--kbr-fg2); max-width: 130px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

.kbr-toast {
  position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 60;
  display: flex; align-items: center; gap: 6px; max-width: 84%;
  padding: 7px 12px; border-radius: 999px; font-size: var(--kbr-fs-base);
  background: var(--dsw-alias-toast-bg, rgba(28,28,30,.92)); color: var(--dsw-alias-toast-label, #fff);
  box-shadow: var(--kbr-shadow); animation: kbr-rise .16s ease-out;
}
@keyframes kbr-rise { from { opacity: 0; transform: translate(-50%, 6px); } to { opacity: 1; transform: translate(-50%, 0); } }
/* 错误条：文案 + 一个就地重试，避免用户只能去别处刷新。 */
.kbr-errorbar {
  display: flex; align-items: center; gap: 6px; margin: 8px 10px; padding-right: 4px;
}
.kbr-errorbar .kbr-error { flex: 1; min-width: 0; margin: 0; }
.kbr-error {
  display: flex; gap: 7px; align-items: flex-start; margin: 8px 10px; padding: 8px 10px;
  border-radius: var(--kbr-r-sm); font-size: var(--kbr-fs-base); line-height: 1.55; color: var(--kbr-danger);
  background: color-mix(in srgb, var(--kbr-danger) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--kbr-danger) 20%, transparent);
}

/* ---------- modal ---------- */
.kbr-modal {
  position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center;
  padding: 20px; background: var(--dsw-alias-bg-mask-1, rgba(0,0,0,.4));
  animation: kbr-fade .12s ease-out;
}
@keyframes kbr-fade { from { opacity: 0; } to { opacity: 1; } }
.kbr-modcard {
  width: min(440px, 100%); padding: 16px; border-radius: var(--kbr-r-lg);
  background: var(--kbr-raised); color: var(--kbr-fg); box-shadow: var(--kbr-shadow);
  display: flex; flex-direction: column; gap: 10px;
}
.kbr-modtitle { margin: 0; font-size: var(--kbr-fs-lg); font-weight: 650; }
.kbr-modhint { font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); line-height: 1.55; }
.kbr-modcard textarea {
  width: 100%; min-height: 96px; padding: 9px 10px; resize: vertical;
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: var(--kbr-sunken); color: inherit; font: inherit; font-size: var(--kbr-fs-md); line-height: 1.6;
}
.kbr-modcard textarea:focus { outline: none; border-color: var(--kbr-accent); }
.kbr-modfoot { display: flex; justify-content: flex-end; gap: 7px; }


/* ---------- 文献分类导航（集合 / 文件夹 / 标签） ---------- */
.kbr-lib { position: relative; }
.kbr-lib-top { display: flex; align-items: center; gap: 5px; min-height: 26px; }
.kbr-lib-navbtn {
  flex: 0 0 auto; display: inline-flex; align-items: center; gap: 4px;
  height: 24px; padding: 0 7px; border: 1px solid var(--kbr-line);
  border-radius: 6px; background: var(--kbr-surface); color: var(--kbr-fg2);
  font: inherit; font-size: var(--kbr-fs-base); cursor: pointer; white-space: nowrap;
}
.kbr-lib-navbtn:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-lib-navbtn.on { background: var(--kbr-accent-weak); color: var(--kbr-accent); border-color: transparent; }
.kbr-lib-navbtn:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-lib-navbtn .kbr-ico { transition: transform .12s ease; }
.kbr-lib-navbtn.on .kbr-chev { transform: rotate(180deg); }
.kbr-crumb {
  flex: 1; min-width: 0; display: flex; align-items: center; gap: 2px;
  font-size: var(--kbr-fs-base); color: var(--kbr-fg2); overflow: hidden; white-space: nowrap;
}
.kbr-crumb-item {
  min-width: 0; max-width: 130px; overflow: hidden; text-overflow: ellipsis;
  padding: 1px 3px; border-radius: 4px; cursor: pointer;
}
.kbr-crumb-item:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-crumb-cur { color: var(--kbr-fg); font-weight: 600; cursor: default; }
.kbr-crumb-cur:hover { background: transparent; }
.kbr-crumb-sep { flex: 0 0 auto; opacity: .45; }
.kbr-crumb-n {
  flex: 0 0 auto; margin-left: auto; padding-left: 6px;
  font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); font-variant-numeric: tabular-nums;
}
.kbr-nav {
  flex: 0 0 auto; margin: 0 8px 7px; padding: 4px;
  border: 1px solid var(--kbr-line-soft); border-radius: 8px;
  background: var(--kbr-sunken);
  max-height: min(44vh, 340px); overflow-y: auto; overscroll-behavior: contain;
  display: flex; flex-direction: column; gap: 1px;
}
.kbr-lib:not(.narrow) .kbr-nav {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: 1px 8px; align-items: start;
}
.kbr-lib:not(.narrow) .kbr-nav-sec-tags { grid-column: 1 / -1; }
.kbr-nav-sec { padding: 2px 0 3px; min-width: 0; }
.kbr-nav-sechead {
  display: flex; align-items: center; gap: 4px; min-height: 24px;
  padding: 2px 6px; font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .05em;
  color: var(--kbr-fg3); text-transform: uppercase;
}
.kbr-nav-sechead .kbr-nav-secact { margin-left: auto; }
.kbr-nav-secact {
  width: 18px; height: 18px; display: inline-flex; align-items: center; justify-content: center;
  border: 0; border-radius: 4px; background: transparent; color: var(--kbr-fg3);
  cursor: pointer; padding: 0;
}
.kbr-nav-secact:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-nav-row {
  display: flex; align-items: center; gap: 5px; width: 100%; min-height: 25px;
  padding: 1px 6px; border: 0; border-radius: 5px; background: transparent;
  color: var(--kbr-fg2); font: inherit; font-size: var(--kbr-fs-base); text-align: left;
  cursor: pointer; transition: background .1s ease, color .1s ease;
}
.kbr-nav-row:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-nav-row.on { background: var(--kbr-accent-weak); color: var(--kbr-accent); font-weight: 620; }
.kbr-nav-row:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: -2px; }
.kbr-nav-row .kbr-ico { flex: 0 0 auto; opacity: .8; }
.kbr-nav-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kbr-nav-count {
  flex: 0 0 auto; font-size: var(--kbr-fs-xs); color: var(--kbr-fg3);
  font-variant-numeric: tabular-nums; opacity: .8;
}
.kbr-nav-twist {
  flex: 0 0 auto; width: 13px; height: 13px; padding: 0; border: 0;
  background: transparent; color: var(--kbr-fg3); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
}
.kbr-nav-twist .kbr-ico { transition: transform .12s ease; }
.kbr-nav-twist.open .kbr-ico { transform: rotate(90deg); }
.kbr-nav-spacer { flex: 0 0 auto; width: 13px; }
.kbr-nav-actions { display: none; align-items: center; gap: 1px; margin-left: 1px; flex: 0 0 auto; }
.kbr-nav-row:hover .kbr-nav-actions,
.kbr-nav-row.on .kbr-nav-actions,
.kbr-nav-row:focus-within .kbr-nav-actions { display: inline-flex; }
.kbr-nav-act {
  width: 17px; height: 17px; display: inline-flex; align-items: center; justify-content: center;
  padding: 0; border: 0; border-radius: 4px; background: transparent;
  color: var(--kbr-fg3); cursor: pointer;
}
.kbr-nav-act:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-nav-act.danger:hover { color: var(--kbr-danger); }
.kbr-nav-inputrow { display: flex; gap: 3px; align-items: center; padding: 2px 4px; }
.kbr-nav-input {
  flex: 1; min-width: 0; height: 24px; padding: 0 5px;
  border: 1px solid var(--kbr-accent); border-radius: 5px;
  background: var(--kbr-surface); color: var(--kbr-fg); font: inherit; font-size: var(--kbr-fs-base);
  outline: none;
}
.kbr-nav-confirm { display: flex; align-items: center; gap: 3px; margin-left: auto; }
.kbr-nav-tags { display: flex; flex-wrap: wrap; gap: 3px; padding: 2px 4px 4px; }
.kbr-tagbtn {
  display: inline-flex; align-items: center; gap: 3px; height: 22px;
  padding: 0 6px; border: 1px solid var(--kbr-line-soft); border-radius: 999px;
  background: var(--kbr-surface); color: var(--kbr-fg2);
  font: inherit; font-size: var(--kbr-fs-sm); cursor: pointer; white-space: nowrap;
}
.kbr-tagbtn:hover { border-color: var(--kbr-line); color: var(--kbr-fg); }
.kbr-tagbtn.on {
  background: var(--kbr-accent-weak); color: var(--kbr-accent);
  border-color: color-mix(in srgb, var(--kbr-accent) 36%, transparent);
}
.kbr-tagbtn .kbr-tag-n { opacity: .55; font-size: var(--kbr-fs-xs); font-variant-numeric: tabular-nums; }
.kbr-nav-empty { padding: 2px 8px 5px; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); line-height: 1.5; }

/* 列表头：排序 + 分组 + 标签清除 */
.kbr-listbar { flex: 0 0 auto; display: flex; align-items: center; gap: 5px; padding: 0 10px 6px; }
.kbr-sortsel {
  flex: 1; min-width: 0; height: 25px; padding: 0 2px;
  border: 1px solid var(--kbr-line); border-radius: 6px;
  background: var(--kbr-surface); color: var(--kbr-fg2); font: inherit; font-size: var(--kbr-fs-base);
  cursor: pointer;
}
.kbr-sortsel:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: -1px; }
.kbr-groupbtn {
  flex: 0 0 auto; display: inline-flex; align-items: center; gap: 3px;
  height: 25px; padding: 0 6px; border: 1px solid var(--kbr-line);
  border-radius: 6px; background: var(--kbr-surface); color: var(--kbr-fg2);
  font: inherit; font-size: var(--kbr-fs-base); cursor: pointer; white-space: nowrap;
}
.kbr-groupbtn:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-groupbtn.on { color: var(--kbr-accent); background: var(--kbr-accent-weak); border-color: transparent; }
.kbr-tagclear {
  flex: 0 0 auto; height: 25px; max-width: 96px; padding: 0 6px;
  border: 1px dashed color-mix(in srgb, var(--kbr-accent) 42%, var(--kbr-line));
  border-radius: 6px; background: transparent; color: var(--kbr-accent);
  font: inherit; font-size: var(--kbr-fs-base); cursor: pointer;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.kbr-tagclear:hover { background: var(--kbr-accent-weak); }

/* 行内动作与展开区 */
.kbr-row-wrap { display: flex; flex-direction: column; }
.kbr-row-actbtn {
  flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; margin-top: 1px; padding: 0;
  border: 0; border-radius: 5px; background: transparent;
  color: var(--kbr-fg3); cursor: pointer; opacity: 0;
  transition: opacity .12s ease, background .12s ease, color .12s ease;
}
.kbr-row:hover .kbr-row-actbtn,
.kbr-row:focus-within .kbr-row-actbtn,
.kbr-row-actbtn.on { opacity: 1; }
.kbr-row-actbtn:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-row-actbtn.on { color: var(--kbr-accent); }
.kbr-row-actions { display: flex; align-items: center; gap: 1px; flex: 0 0 auto; }
.kbr-row-detail {
  margin: 0 8px 7px 16px; padding: 8px 10px;
  border: 1px solid var(--kbr-line-soft); border-radius: 8px;
  background: var(--kbr-sunken); display: flex; flex-direction: column; gap: 6px;
}
.kbr-detail-title { font-size: var(--kbr-fs-xs); font-weight: 700; letter-spacing: .04em; color: var(--kbr-fg3); }
.kbr-detail-text { font-size: var(--kbr-fs-md); line-height: 1.65; color: var(--kbr-fg2); white-space: pre-wrap; word-break: break-word; }
.kbr-detail-meta { display: flex; flex-wrap: wrap; gap: 1px 8px; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); }
.kbr-detail-chips { display: flex; flex-wrap: wrap; gap: 3px; }
.kbr-detail-chip {
  font-size: var(--kbr-fs-xs); line-height: 1.7; padding: 0 6px; border-radius: 999px;
  background: var(--kbr-hover); color: var(--kbr-fg2); max-width: 150px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.kbr-detail-chip.accent { background: var(--kbr-accent-weak); color: var(--kbr-accent); }
.kbr-assignlist { display: flex; flex-direction: column; gap: 1px; max-height: 168px; overflow-y: auto; }
.kbr-assignrow {
  display: flex; align-items: center; gap: 6px; padding: 2px 4px;
  border-radius: 5px; font-size: var(--kbr-fs-base); color: var(--kbr-fg2); cursor: pointer;
}
.kbr-assignrow:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-assignrow input { margin: 0; accent-color: var(--kbr-accent); }
.kbr-assignrow .kbr-assign-count { margin-left: auto; font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); }
.kbr-assignnew { display: flex; gap: 4px; align-items: center; padding-top: 2px; }
.kbr-assignnew .kbr-input { height: 24px; font-size: var(--kbr-fs-base); }
.kbr-row-tagbtn {
  border: 0; padding: 0; margin: 0; background: transparent; color: inherit;
  font: inherit; cursor: pointer; border-radius: 4px;
}
.kbr-row-tagbtn:hover { background: var(--kbr-accent-weak); color: var(--kbr-accent); }

/* 窄侧栏导航顺序：先智能视图/集合/标签，文件夹树放最后（它最长）。 */
.kbr-lib.narrow .kbr-nav { display: flex; flex-direction: column; }
.kbr-lib.narrow .kbr-nav-sec-smart { order: 1; }
.kbr-lib.narrow .kbr-nav-sec-collections { order: 2; }
.kbr-lib.narrow .kbr-nav-sec-tags { order: 3; }
.kbr-lib.narrow .kbr-nav-sec-folders { order: 4; }
.kbr-lib.narrow .kbr-crumb-item { max-width: 92px; }
.kbr-lib.narrow .kbr-listbar { padding-left: 8px; padding-right: 8px; }
.kbr-lib.narrow .kbr-sortsel { font-size: var(--kbr-fs-base); }


/* ==========================================================================
 * 侧栏密度与视觉层级打磨（380–600px）
 * 目标：Zotero 7 那种「一块面板、两层层次、分隔线代替卡片边框」的观感。
 * 规则集中放在这里覆盖上面的基础样式，改密度不用满文件找。
 * ======================================================================== */
.kbr-lib-head {
  padding: 8px 10px 6px; gap: 6px;
  border-bottom: 1px solid var(--kbr-divider);
}
.kbr-search .kbr-input {
  height: 30px; border-color: transparent; font-size: var(--kbr-fs-base);
  background: color-mix(in srgb, var(--kbr-fg) 6%, transparent);
}
.kbr-search .kbr-input:hover { background: color-mix(in srgb, var(--kbr-fg) 8%, transparent); }
.kbr-search .kbr-input:focus { background: var(--kbr-surface); border-color: var(--kbr-accent); }
.kbr-search .kbr-ico { left: 9px; }
.kbr-lib-top { min-height: 24px; gap: 4px; }
.kbr-lib-navbtn {
  height: 24px; padding: 0 6px; border-color: transparent; background: transparent;
}
.kbr-lib-navbtn:hover { background: var(--kbr-hover); }
.kbr-lib-navbtn.on { background: var(--kbr-selected-bg); border-color: transparent; }
.kbr-crumb { font-size: var(--kbr-fs-base); gap: 1px; }
.kbr-crumb-n { font-size: var(--kbr-fs-xs); }

/* 分类树：外框卡片去掉，用低对比底色承托；选中态用强调条 + 弱底 */
.kbr-nav {
  margin: 0 6px 6px; padding: 3px 2px; border: 0; border-radius: 7px;
  background: color-mix(in srgb, var(--kbr-fg) 3.5%, transparent);
  max-height: min(42vh, 320px);
}
.kbr-nav-sechead { padding: 3px 6px; font-size: var(--kbr-fs-xs); letter-spacing: .05em; }
.kbr-nav-row { min-height: 24px; padding: 1px 6px; border-radius: 5px; }
.kbr-nav-row:hover { background: var(--kbr-hover); }
.kbr-nav-row.on {
  background: var(--kbr-selected-bg); color: var(--kbr-primary-fg);
  box-shadow: inset 2px 0 0 var(--kbr-accent); font-weight: 650;
}
.kbr-nav-row.on .kbr-nav-count { color: inherit; opacity: .72; }
.kbr-tagbtn { height: 22px; background: transparent; border-color: var(--kbr-line-soft); }
.kbr-tagbtn:hover { background: var(--kbr-hover); border-color: transparent; }
.kbr-tagbtn.on { background: var(--kbr-selected-bg); border-color: var(--kbr-selected-line); color: var(--kbr-primary-fg); }

/* 今日推荐：从卡片降为一块轻提示 */
.kbr-today {
  margin: 7px 10px 4px; padding: 8px 9px 9px; border: 0; border-radius: 8px;
  background: color-mix(in srgb, var(--kbr-accent) 6%, transparent);
}
.kbr-today:hover { background: color-mix(in srgb, var(--kbr-accent) 10%, transparent); border-color: transparent; }
.kbr-today-title { font-size: var(--kbr-fs-md); -webkit-line-clamp: 2; }
.kbr-today-go { right: 8px; bottom: 8px; }

/* 排序/分组：默认无边框，悬停给反馈，像列表的「工具条」而不是表单 */
.kbr-listbar { padding: 0 8px 5px; gap: 4px; }
.kbr-sortsel, .kbr-groupbtn {
  height: 24px; border-color: transparent; background: transparent; color: var(--kbr-fg2);
}
.kbr-sortsel:hover, .kbr-groupbtn:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-sortsel { padding-left: 5px; }
.kbr-tagclear { height: 24px; }

/* 列表行：压紧行高、收敛分隔线；选中行与悬停层区分开 */
.kbr-row { padding: 7px 6px 7px 9px; gap: 5px; border-bottom: 1px solid var(--kbr-divider); }
.kbr-row:hover { background: var(--kbr-hover); }
.kbr-row.on { background: var(--kbr-selected-bg); }
.kbr-row.on .kbr-row-title { color: var(--kbr-primary-fg); }
.kbr-row.on:hover { background: color-mix(in srgb, var(--kbr-accent) 15%, transparent); }
.kbr-row.on .kbr-row-gutter { background: var(--kbr-accent); }
.kbr-row-title { font-size: var(--kbr-fs-md); line-height: 1.45; }
.kbr-row-meta { font-size: var(--kbr-fs-sm); gap: 4px; }
.kbr-row-tags { margin-top: 1px; }
.kbr-row-tags .kbr-tag { line-height: 1.55; }
.kbr-starbtn, .kbr-readbtn, .kbr-row-actbtn { width: 23px; height: 23px; }
.kbr-row.on .kbr-starbtn, .kbr-row.on .kbr-readbtn, .kbr-row.on .kbr-row-actbtn { opacity: 1; }
.kbr-row-actions { gap: 0; }

/* 行内展开区：不再是一张小卡片，而是带左引导线的从属块 */
.kbr-row-detail {
  margin: 0 6px 8px 15px; padding: 2px 4px 6px 9px;
  border: 0; border-left: 2px solid var(--kbr-divider); border-radius: 0;
  background: transparent;
}
.kbr-detail-title { font-size: var(--kbr-fs-xs); }
.kbr-detail-text { font-size: var(--kbr-fs-md); line-height: 1.65; }
.kbr-detail-chip { background: color-mix(in srgb, var(--kbr-fg) 6%, transparent); }
.kbr-detail-chip.accent { background: var(--kbr-selected-bg); color: var(--kbr-accent); }
.kbr-assignlist { max-height: 150px; }
.kbr-assignrow { min-height: 24px; }
.kbr-assignrow input { accent-color: var(--kbr-accent); }

/* 工作台 tab：药丸 → 下划线式，少一层填充色 */
.kbr-ws-head { padding: 0 8px; gap: 2px; }
.kbr-rv-tab, .kbr-ws-tab {
  height: 30px; padding: 0 8px; border-radius: 0; background: transparent; position: relative;
}
.kbr-rv-tab:hover, .kbr-ws-tab:hover { background: transparent; color: var(--kbr-fg); }
.kbr-rv-tab:hover::after, .kbr-ws-tab:hover::after {
  content: ""; position: absolute; left: 8px; right: 8px; bottom: 0; height: 2px;
  background: var(--kbr-line); border-radius: 2px;
}
.kbr-rv-tab.on, .kbr-ws-tab.on {
  background: transparent; color: var(--kbr-accent); font-weight: 650;
  box-shadow: inset 0 -2px 0 var(--kbr-accent);
}
.kbr-rv-tab.on::after, .kbr-ws-tab.on::after { content: none; }

/* AI 带读：默认只占一条 26px 的单行工具条，点标题才展开四段式 */
.kbr-guide { border-bottom: 1px solid var(--kbr-divider); background: transparent; }
.kbr-guide-head { min-height: 26px; padding: 3px 9px; gap: 5px; }
.kbr-guide-head .kbr-ico { color: var(--kbr-accent); }
.kbr-guide-name { font-size: var(--kbr-fs-base); font-weight: 600; }
.kbr-guide-teaser { font-size: var(--kbr-fs-sm); }
.kbr-guide-head.open { border-bottom: 1px solid var(--kbr-divider); }
.kbr-guide-body { padding: 8px 10px 9px; gap: 8px; max-height: 40vh; }
.kbr-facts { gap: 7px; }
.kbr-fact-v { font-size: var(--kbr-fs-md); }

/* 划词浮条：消费 token；深色阅读器里用 dark-pdf 的 raised/fg 覆盖 */
.kbr-selbubble { background: var(--kbr-raised); border: 1px solid var(--kbr-divider); }
.kbr-selbubble-act.primary { background: var(--kbr-primary-weak); color: var(--kbr-primary-fg); }
.kbr-selbubble-act.primary:hover {
  background: color-mix(in srgb, var(--kbr-accent) 20%, transparent);
  color: var(--kbr-primary-fg);
}
.kbr-selbubble-sep { background: var(--kbr-divider); }
.kbr-selbubble .kbr-markmode.on { background: var(--kbr-selected-bg); color: var(--kbr-accent); }

/* 集合勾选弹层：行悬停用弱底，选中勾用 accent，深色下也是一套 token */
.kbr-assignrow:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-nav-input { border-color: var(--kbr-selected-line); }

/* 深色主题（DSH 全局 token 变化时）下强调文字需要更亮一档，避免小字号对比不足 */
@media (prefers-color-scheme: dark) {
  .kbr-root { --kbr-selected-bg: color-mix(in srgb, var(--kbr-accent) 16%, transparent); }
}

@media (prefers-reduced-motion: reduce) {
  .kbr-root * { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}

`, `

/* ==========================================================================
 * v2 PDF 阅读器
 * ======================================================================== */
.kbr-reader2 { position: relative; }
.kbr-reader2.dark-pdf {
  --kbr-fg: #dfe5ec;
  --kbr-fg2: #b4bdc8;
  --kbr-fg3: #87929e;
  --kbr-line: rgba(255,255,255,.14);
  --kbr-line-soft: rgba(255,255,255,.09);
  --kbr-hover: rgba(255,255,255,.07);
  --kbr-active: rgba(255,255,255,.12);
  --kbr-accent: #7fa7ff;
  --kbr-accent-weak: rgba(127,167,255,.18);
  --kbr-surface: #1d2025;
  --kbr-raised: #252930;
  --kbr-sunken: #141619;
  --kbr-warn: #e0a14a;
  --kbr-danger: #ff8585;
  --kbr-ok: #62c795;
  --kbr-star: #f0b24a;
  --kbr-accent-fg: #0b1220;
  --kbr-selected-bg: color-mix(in srgb, var(--kbr-accent) 20%, transparent);
  --kbr-primary-weak: color-mix(in srgb, var(--kbr-accent) 12%, transparent);
  --kbr-primary-fg: color-mix(in srgb, var(--kbr-accent) 85%, var(--kbr-fg));
  --kbr-selected-line: color-mix(in srgb, var(--kbr-accent) 60%, transparent);
  --kbr-divider: color-mix(in srgb, var(--kbr-line) 80%, transparent);
  background: var(--kbr-sunken);
  color: var(--kbr-fg);
}
.kbr-reader2.dark-pdf .kbr-pdf-stage { background: #101215; }
.kbr-reader2.dark-pdf .kbr-pdf-toolbar { background: var(--kbr-surface); }
.kbr-reader2.dark-pdf .kbr-pdf-page { box-shadow: 0 2px 14px rgba(0,0,0,.55); }

.kbr-reader-boot { padding: 14px; gap: 10px; }
.kbr-boot-head { display: flex; align-items: center; gap: 7px; font-size: var(--kbr-fs-base); color: var(--kbr-fg2); }
.kbr-boot-page {
  flex: 1; min-height: 220px; border-radius: var(--kbr-r-md);
  background: var(--kbr-sunken); padding: 14px; overflow: hidden;
}

.kbr-pdf-toolbar {
  position: relative; flex: 0 0 auto; background: var(--kbr-surface);
  border-bottom: 1px solid var(--kbr-line);
  container-type: inline-size;
}
.kbr-pdf-fitwrap { display: inline-flex; flex: 0 0 auto; }
/* 340px 侧栏下工具栏放不下全部按钮：按容器宽度逐级收起低频控件，
   而不是把右侧的查找/标注裁掉。两个都只是入口，··· 菜单里仍有。 */
@container (max-width: 430px) {
  .kbr-pdf-fitwrap { display: none; }
}
@container (max-width: 380px) {
  .kbr-pdf-toolbar .kbr-zoomlabel { display: none; }
}
.kbr-pdf-tb-row { display: flex; align-items: center; gap: 3px; padding: 4px 6px; min-width: 0; }
.kbr-pdf-tb-single { flex-wrap: nowrap; overflow: visible; }
.kbr-pdf-tb-single .kbr-pageinput { width: 34px; }
.kbr-tool-sep { flex: 0 0 auto; width: 1px; height: 16px; background: var(--kbr-line); margin: 0 1px; }
.kbr-pdf-morewrap { position: relative; display: inline-flex; flex: 0 0 auto; }
.kbr-pdf-more {
  position: absolute; right: 0; top: calc(100% + 6px); z-index: 80;
  min-width: 188px; max-width: calc(100vw - 24px); padding: 5px;
  display: flex; flex-direction: column; gap: 1px;
  background: var(--kbr-raised); border: 1px solid var(--kbr-line);
  border-radius: var(--kbr-r-md); box-shadow: var(--kbr-shadow);
  animation: kbr-pop .12s ease-out;
}
.kbr-pdf-more-item {
  display: flex; align-items: center; gap: 8px; width: 100%;
  padding: 6px 8px; border: 0; border-radius: var(--kbr-r-sm);
  background: transparent; color: var(--kbr-fg2); font: inherit;
  font-size: var(--kbr-fs-base); text-align: left; cursor: pointer; white-space: nowrap;
}
.kbr-pdf-more-item:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-pdf-more-item.on { color: var(--kbr-accent); }
.kbr-pdf-more-item span:nth-child(2) { flex: 1; min-width: 0; }
.kbr-pdf-scrub {
  display: block; width: 100%; height: 15px; margin: 0; padding: 0;
  appearance: none; -webkit-appearance: none; background: transparent;
  cursor: pointer; touch-action: none;
}
.kbr-pdf-scrub::-webkit-slider-runnable-track {
  height: 3px;
  background: linear-gradient(to right, var(--kbr-accent) var(--kbr-pdf-progress, 0%), var(--kbr-line) var(--kbr-pdf-progress, 0%));
}
.kbr-pdf-scrub::-webkit-slider-thumb {
  appearance: none; -webkit-appearance: none;
  width: 11px; height: 11px; margin-top: -4px; border: 0; border-radius: 50%;
  background: var(--kbr-accent); box-shadow: 0 1px 3px rgba(0,0,0,.28);
  opacity: 0; transition: opacity .12s ease;
}
.kbr-pdf-scrub:hover::-webkit-slider-thumb,
.kbr-pdf-scrub:focus-visible::-webkit-slider-thumb { opacity: 1; }
.kbr-pdf-scrub::-moz-range-track { height: 3px; background: var(--kbr-line); }
.kbr-pdf-scrub::-moz-range-progress { height: 3px; background: var(--kbr-accent); }
.kbr-pdf-scrub::-moz-range-thumb {
  width: 11px; height: 11px; border: 0; border-radius: 50%; background: var(--kbr-accent);
}
.kbr-pdf-scrub:focus-visible { outline: 1px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-pdf-scrub:disabled { cursor: default; opacity: .5; }

.kbr-pdf-stage {
  flex: 1; min-height: 0; overflow: auto; padding: 12px 10px 28px;
  background: var(--kbr-sunken); position: relative; overscroll-behavior: contain;
  scrollbar-gutter: stable;
}
.kbr-pdf-stage.scroll { padding-bottom: 40px; }
.kbr-pdf-stage.loading {
  display: flex; flex-direction: column; align-items: stretch; gap: 10px;
}
.kbr-pdf-loadhint {
  display: flex; align-items: center; justify-content: center; gap: 7px;
  font-size: var(--kbr-fs-base); color: var(--kbr-fg3);
}
.kbr-pdf-stage.pan-ready { cursor: grab; }
.kbr-pdf-stage.panning, .kbr-pdf-stage.panning * { cursor: grabbing; user-select: none; }
.kbr-pdf-stage::-webkit-scrollbar { width: 9px; height: 9px; }
.kbr-pdf-stage::-webkit-scrollbar-thumb {
  background: var(--dsw-alias-scrollbar-bg-l2, rgba(0,0,0,.2)); border-radius: 999px;
  border: 2px solid transparent; background-clip: content-box;
}

.kbr-pdf-page {
  position: relative; margin: 0 auto 14px; background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,.16), 0 8px 28px rgba(0,0,0,.13);
  outline: 1px solid rgba(0,0,0,.07); overflow: hidden;
  contain: layout paint;
}
.kbr-pdf-stage:not(.scroll) .kbr-pdf-page { margin-bottom: 0; }
.kbr-pdf-canvas-wrap { position: absolute; inset: 0; }
.kbr-pdf-placeholder {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: var(--kbr-fg3); font-variant-numeric: tabular-nums; font-size: var(--kbr-fs-xs);
  background: color-mix(in srgb, var(--kbr-surface) 88%, var(--kbr-sunken));
}
.kbr-pdf-page.dark .kbr-pdf-placeholder { background: #15171a; color: rgba(255,255,255,.35); }
.kbr-pdf-canvas { display: block; width: 100%; height: 100%; }
.kbr-pdf-page.dark { background: #15171a; outline-color: rgba(255,255,255,.08); }
.kbr-pdf-page.dark .kbr-pdf-canvas {
  filter: invert(.9) hue-rotate(180deg) brightness(.92) contrast(.9);
}
.kbr-pdf-page.dark .kbr-pdf-pageno { color: rgba(255,255,255,.6); background: rgba(0,0,0,.45); }

.kbr-pdf-pageno {
  position: absolute; right: 6px; bottom: 5px; z-index: 6;
  font-size: var(--kbr-fs-xs); line-height: 1.2; color: rgba(0,0,0,.42);
  background: rgba(255,255,255,.82); padding: 0 4px; border-radius: 3px;
  pointer-events: none; font-variant-numeric: tabular-nums;
}
.kbr-pdf-loading {
  position: absolute; inset: 0; z-index: 5; display: flex;
  align-items: center; justify-content: center; color: var(--kbr-fg3);
  background: rgba(255,255,255,.55);
}
.kbr-pdf-page.dark .kbr-pdf-loading { background: rgba(0,0,0,.35); }
.kbr-pdf-loading .kbr-ico { animation: kbr-spin 1s linear infinite; }
@keyframes kbr-spin { to { transform: rotate(360deg); } }
.kbr-pdf-failure {
  position: absolute; inset: auto 8px 8px 8px; z-index: 7;
  display: flex; align-items: center; gap: 6px;
  padding: 6px 8px; border-radius: var(--kbr-r-sm);
  background: var(--kbr-danger-weak, rgba(220,38,38,.12)); color: var(--kbr-danger, #b91c1c);
  font-size: var(--kbr-fs-sm);
}

/* PDF.js TextLayer：透明文字，浏览器原生选区。 */
.kbr-pdf-text-host { position: absolute; inset: 0; z-index: 2; overflow: clip; }
.kbr-pdf-text:focus { outline: none; }
.kbr-pdf-text {
  position: absolute; inset: 0; overflow: clip; z-index: 2;
  text-align: initial; letter-spacing: normal; word-spacing: normal;
  text-size-adjust: none; forced-color-adjust: none;
  transform-origin: 0 0; caret-color: canvastext; line-height: 1;
  --text-scale-factor: calc(var(--total-scale-factor) * var(--min-font-size));
  --min-font-size-inv: calc(1 / var(--min-font-size));
}
.kbr-pdf-text[data-main-rotation="90"] { transform: rotate(90deg) translateY(-100%); }
.kbr-pdf-text[data-main-rotation="180"] { transform: rotate(180deg) translate(-100%, -100%); }
.kbr-pdf-text[data-main-rotation="270"] { transform: rotate(270deg) translateX(-100%); }
.kbr-pdf-text :is(span, br) {
  color: transparent; white-space: pre; cursor: text;
  transform-origin: 0 0; user-select: text; position: absolute;
}
.kbr-pdf-text > :not(.markedContent),
.kbr-pdf-text .markedContent span:not(.markedContent) {
  z-index: 1; --font-height: 0; --scale-x: 1; --rotate: 0deg;
  font-size: calc(var(--text-scale-factor) * var(--font-height));
  transform: rotate(var(--rotate)) scaleX(var(--scale-x)) scale(var(--min-font-size-inv));
}
.kbr-pdf-text .markedContent { display: contents; }
.kbr-pdf-text .endOfContent {
  display: block; position: absolute; inset: 100% 0 0; z-index: 0;
  cursor: default; user-select: none;
}
.kbr-pdf-text ::selection { background: rgba(65, 118, 230, .28); }
.kbr-pdf-text br::selection { background: transparent; }
.kbr-pdf-text.selecting .endOfContent { top: 0; }

/* 标注层在文本层下面：划词优先，点标注靠坐标命中。 */
.kbr-pdf-annot-layer { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.kbr-pdf-annot { position: absolute; inset: 0; }
.kbr-pdf-annot-rect { position: absolute; border-radius: 2px; }
.kbr-pdf-annot.highlight .kbr-pdf-annot-rect { mix-blend-mode: multiply; opacity: .58; }
.kbr-pdf-annot.highlight[data-color="yellow"] .kbr-pdf-annot-rect { background: rgba(250, 204, 21, .78); }
.kbr-pdf-annot.highlight[data-color="red"] .kbr-pdf-annot-rect { background: rgba(248, 113, 113, .62); }
.kbr-pdf-annot.highlight[data-color="green"] .kbr-pdf-annot-rect { background: rgba(74, 222, 128, .62); }
.kbr-pdf-annot.highlight[data-color="blue"] .kbr-pdf-annot-rect { background: rgba(96, 165, 250, .62); }
.kbr-pdf-annot.highlight[data-color="purple"] .kbr-pdf-annot-rect { background: rgba(192, 132, 252, .62); }
.kbr-pdf-annot.underline { mix-blend-mode: normal; }
.kbr-pdf-annot.underline .kbr-pdf-annot-rect { background: transparent; border-bottom: 2px solid; }
.kbr-pdf-annot.underline[data-color="yellow"] .kbr-pdf-annot-rect { border-bottom-color: rgba(202, 138, 4, .95); }
.kbr-pdf-annot.underline[data-color="red"] .kbr-pdf-annot-rect { border-bottom-color: rgba(220, 38, 38, .95); }
.kbr-pdf-annot.underline[data-color="green"] .kbr-pdf-annot-rect { border-bottom-color: rgba(22, 163, 74, .95); }
.kbr-pdf-annot.underline[data-color="blue"] .kbr-pdf-annot-rect { border-bottom-color: rgba(37, 99, 235, .95); }
.kbr-pdf-annot.underline[data-color="purple"] .kbr-pdf-annot-rect { border-bottom-color: rgba(147, 51, 234, .95); }
.kbr-pdf-annot.strikeout { mix-blend-mode: multiply; }
.kbr-pdf-annot.strikeout .kbr-pdf-annot-rect {
  background: linear-gradient(to bottom, transparent calc(50% - 1px), currentColor calc(50% - 1px), currentColor calc(50% + 1px), transparent calc(50% + 1px));
}
.kbr-pdf-annot.strikeout[data-color="yellow"] .kbr-pdf-annot-rect { color: rgba(202, 138, 4, .95); }
.kbr-pdf-annot.strikeout[data-color="red"] .kbr-pdf-annot-rect { color: rgba(220, 38, 38, .95); }
.kbr-pdf-annot.strikeout[data-color="green"] .kbr-pdf-annot-rect { color: rgba(22, 163, 74, .95); }
.kbr-pdf-annot.strikeout[data-color="blue"] .kbr-pdf-annot-rect { color: rgba(37, 99, 235, .95); }
.kbr-pdf-annot.strikeout[data-color="purple"] .kbr-pdf-annot-rect { color: rgba(147, 51, 234, .95); }
.kbr-pdf-annot.on .kbr-pdf-annot-rect { outline: 1.5px solid var(--kbr-accent); outline-offset: 1px; }

.kbr-pdf-mark-layer { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.kbr-pdf-mark {
  position: absolute; background: rgba(65, 118, 230, .24);
  outline: 1px solid rgba(65, 118, 230, .45); border-radius: 2px;
}
.kbr-pdf-find-layer { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.kbr-pdf-find {
  position: absolute; background: rgba(250, 204, 21, .32); border-radius: 2px;
}
.kbr-pdf-find.cur {
  background: rgba(249, 115, 22, .42);
  box-shadow: 0 0 0 1.5px rgba(249, 115, 22, .65);
}
.kbr-pdf-link-layer { position: absolute; inset: 0; z-index: 3; pointer-events: none; }
.kbr-pdf-link { position: absolute; pointer-events: auto; border-radius: 2px; }
.kbr-pdf-link:hover { background: rgba(65, 118, 230, .12); outline: 1px solid rgba(65, 118, 230, .35); }

/* 标注 popover：点纸上的高亮直接改色/写评论。 */
.kbr-pdf-pop {
  position: fixed; z-index: 90; background: var(--kbr-raised);
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-md);
  box-shadow: var(--kbr-shadow); padding: 8px; display: flex; flex-direction: column; gap: 7px;
}
.kbr-pdf-pop-head { display: flex; align-items: center; gap: 6px; }
.kbr-pdf-pop-kind { font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); }
.kbr-pdf-pop-quote {
  font-size: var(--kbr-fs-base); line-height: 1.55; color: var(--kbr-fg2);
  background: var(--kbr-sunken); border-radius: var(--kbr-r-sm);
  padding: 6px 7px; max-height: 76px; overflow: auto;
  border-left: 2px solid rgba(250, 204, 21, .9);
}
.kbr-pdf-pop-colors { display: flex; align-items: center; gap: 6px; }
.kbr-pdf-pop-note {
  width: 100%; min-height: 54px; resize: vertical; box-sizing: border-box;
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: var(--kbr-surface); color: var(--kbr-fg); font: inherit;
  font-size: var(--kbr-fs-base); line-height: 1.5; padding: 6px 7px; outline: none;
}
.kbr-pdf-pop-note:focus { border-color: var(--kbr-accent); }
.kbr-pdf-pop-foot { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }

/* 划词浮条上的标注类型切换。 */
.kbr-markmodes {
  display: inline-flex; align-items: center; gap: 1px; margin-right: 3px;
  padding-right: 4px; border-right: 1px solid var(--kbr-line);
}
.kbr-markmode {
  display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; border: 0; border-radius: var(--kbr-r-sm);
  background: transparent; color: var(--kbr-fg3); cursor: pointer;
}
.kbr-markmode:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-markmode.on { background: var(--kbr-accent-weak, rgba(59,130,246,.16)); color: var(--kbr-accent); }

.kbr-pdf-iconwrap { position: relative; display: inline-flex; }
.kbr-pdf-iconbadge {
  position: absolute; top: 0; right: 0; min-width: 14px; height: 14px;
  padding: 0 3px; border-radius: 999px; background: var(--kbr-accent);
  color: #fff; font-size: var(--kbr-fs-xs); line-height: 14px; text-align: center;
  pointer-events: none; font-variant-numeric: tabular-nums;
}
.kbr-pdf-annot-filters { padding: 0 2px 6px; }
.kbr-thumb-canvasbox { display: block; width: 100%; line-height: 0; }
.kbr-thumb-canvas { display: block; width: 100% !important; height: auto !important; }
.kbr-thumb-failed { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; color: var(--kbr-fg3); }
.kbr-thumb-mark {
  position: absolute; top: 4px; right: 4px; width: 6px; height: 6px;
  border-radius: 50%; background: #f59e0b; box-shadow: 0 0 0 1px rgba(255,255,255,.85);
}
.kbr-thumb { position: relative; }
.kbr-fallback-banner {
  display: flex; align-items: center; gap: 6px; padding: 5px 9px;
  background: rgba(245, 158, 11, .12); color: #a16207;
  border-bottom: 1px solid rgba(245, 158, 11, .28);
  font-size: var(--kbr-fs-sm); line-height: 1.4;
}
.kbr-reader2.focus .kbr-guide,
.kbr-reader2.focus .kbr-pdf-toolbar,
.kbr-reader2.focus .kbr-findbar,
.kbr-reader2.focus .kbr-thumbs,
.kbr-reader2.focus .kbr-drawer { display: none; }
.kbr-reader2.focus .kbr-pdf-stage { padding-top: 4px; }

@media (max-width: 380px) {
  .kbr-pdf-tb-row { gap: 1px; padding: 3px 4px; }
  .kbr-pdf-tb-actions { gap: 0; }
  .kbr-pdf-pop { max-width: calc(100vw - 16px); }
  .kbr-pdf-pop-foot .kbr-btn { padding-inline: 7px; }
}

.kbr-bookmarks { max-height: 82%; }
.kbr-bm-add {
  display: flex; align-items: center; gap: 6px;
  padding: 8px 8px 7px; border-bottom: 1px solid var(--kbr-line);
}
.kbr-bm-input {
  flex: 1; min-width: 0; height: 28px; padding: 0 8px;
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: var(--kbr-bg); color: var(--kbr-fg); font: inherit; font-size: var(--kbr-fs-base);
  outline: none;
}
.kbr-bm-input:focus { border-color: var(--kbr-accent); }
.kbr-bm-addbtn {
  flex: 0 0 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: var(--kbr-raised); color: var(--kbr-fg2); cursor: pointer;
}
.kbr-bm-addbtn:hover { color: var(--kbr-accent); border-color: var(--kbr-accent); }
.kbr-bm-addbtn:disabled { opacity: .45; cursor: default; }
.kbr-bm-group { padding: 4px 4px 2px; }
.kbr-bm-group-title {
  padding: 4px 8px 2px; font-size: var(--kbr-fs-xs); font-weight: 600;
  color: var(--kbr-fg3); letter-spacing: .03em;
}
.kbr-bm-row { display: flex; align-items: center; gap: 2px; }
.kbr-bm-main {
  flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 8px;
  padding: 5px 8px; border: 0; border-radius: var(--kbr-r-sm);
  background: transparent; color: var(--kbr-fg2); font: inherit; font-size: var(--kbr-fs-base);
  line-height: 1.45; text-align: left; cursor: pointer;
}
.kbr-bm-main:hover { background: var(--kbr-hover); color: var(--kbr-fg); }
.kbr-bm-page {
  flex: 0 0 auto; font-size: var(--kbr-fs-xs); color: var(--kbr-accent);
  font-variant-numeric: tabular-nums;
}
.kbr-bm-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kbr-bm-empty { padding: 20px 12px; color: var(--kbr-fg3); font-size: var(--kbr-fs-sm); text-align: center; line-height: 1.6; }
.kbr-bm-recent { font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); }

/* ==========================================================================
 * 从本地 Zotero 迁移：3 步向导
 * ======================================================================== */
.kbr-wiz-card {
  width: min(760px, calc(100vw - 32px));
  max-height: min(86vh, 780px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--kbr-line);
  border-radius: 14px;
  background: var(--kbr-surface);
  box-shadow: 0 20px 60px rgba(15, 23, 42, .24);
}
.kbr-wiz-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px 10px;
  border-bottom: 1px solid var(--kbr-line-soft);
}
.kbr-wiz-title { font-size: var(--kbr-fs-lg); font-weight: 600; color: var(--kbr-fg); }
.kbr-wiz-sub { margin-top: 2px; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); }
.kbr-wiz-steps { display: flex; gap: 18px; padding: 11px 18px 0; }
.kbr-wiz-step { display: flex; align-items: center; gap: 6px; font-size: var(--kbr-fs-base); color: var(--kbr-fg3); }
.kbr-wiz-step span {
  width: 20px; height: 20px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid var(--kbr-line); background: var(--kbr-sunken);
  font-size: var(--kbr-fs-xs);
}
.kbr-wiz-step em { font-style: normal; }
.kbr-wiz-step.on { color: var(--kbr-fg); }
.kbr-wiz-step.on span { border-color: var(--kbr-accent); background: var(--kbr-accent); color: #fff; }
.kbr-wiz-step.done { color: var(--kbr-fg2); }
.kbr-wiz-body { min-height: 190px; padding: 14px 18px; overflow: auto; }
.kbr-wiz-sec { display: flex; flex-direction: column; gap: 8px; }
.kbr-wiz-label { font-size: var(--kbr-fs-base); font-weight: 600; color: var(--kbr-fg2); }
.kbr-wiz-hint { font-size: var(--kbr-fs-sm); line-height: 1.55; color: var(--kbr-fg3); }
.kbr-wiz-pathrow { display: flex; gap: 8px; }
.kbr-wiz-path { flex: 1; height: 32px; font-size: var(--kbr-fs-base); }
.kbr-wiz-stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
.kbr-wiz-stat {
  display: flex; flex-direction: column; gap: 2px;
  padding: 8px 10px; border: 1px solid var(--kbr-line-soft);
  border-radius: 8px; background: var(--kbr-raised);
}
.kbr-wiz-stat b { font-size: var(--kbr-fs-lg); color: var(--kbr-fg); }
.kbr-wiz-stat span { font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); }
.kbr-wiz-collhead { display: flex; gap: 14px; }
.kbr-wiz-link {
  border: 0; padding: 0; background: none; cursor: pointer;
  color: var(--kbr-accent); font-size: var(--kbr-fs-sm);
}
.kbr-wiz-colls {
  max-height: 190px; overflow: auto;
  padding: 6px 8px; border: 1px solid var(--kbr-line-soft); border-radius: 8px;
}
.kbr-wiz-coll {
  display: flex; align-items: center; gap: 7px;
  padding: 4px 6px; border-radius: 6px; cursor: pointer;
  font-size: var(--kbr-fs-base); color: var(--kbr-fg2);
}
.kbr-wiz-coll:hover { background: var(--kbr-hover); }
.kbr-wiz-coll input { margin: 0; accent-color: var(--kbr-accent); }
.kbr-wiz-coll-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kbr-wiz-coll-n { font-size: var(--kbr-fs-xs); color: var(--kbr-fg3); }
.kbr-wiz-option {
  display: flex; align-items: center; gap: 8px;
  padding: 5px 0; cursor: pointer; font-size: var(--kbr-fs-base); color: var(--kbr-fg2);
}
.kbr-wiz-option input { accent-color: var(--kbr-accent); }
.kbr-wiz-option em { font-style: normal; font-size: var(--kbr-fs-sm); color: var(--kbr-fg3); }
.kbr-wiz-progress { display: flex; flex-direction: column; gap: 6px; }
.kbr-wiz-bar { height: 8px; overflow: hidden; border-radius: 99px; background: var(--kbr-sunken); }
.kbr-wiz-bar span { display: block; height: 100%; background: var(--kbr-accent); transition: width .25s ease; }
.kbr-wiz-progressline { display: flex; justify-content: space-between; font-size: var(--kbr-fs-sm); color: var(--kbr-fg2); }
.kbr-wiz-counts { display: flex; flex-wrap: wrap; gap: 14px; font-size: var(--kbr-fs-sm); color: var(--kbr-fg2); }
.kbr-wiz-done { display: flex; align-items: center; gap: 6px; font-size: var(--kbr-fs-base); font-weight: 600; color: var(--kbr-fg); }
.kbr-wiz-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 18px 16px; border-top: 1px solid var(--kbr-line-soft); }
.kbr-emptywrap { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 18px 12px; }
.kbr-lib-top > .kbr-btn { margin-left: auto; flex-shrink: 0; }
.kbr-lib-actions { margin-left: auto; flex-shrink: 0; display: flex; align-items: center; gap: 4px; }

/* —— 文献搜索视图（检索 / 待取件 / 入库）——
   与综述工作面共用 .kbr-rv-tabs，只补采集自己的三块。窄侧栏下所有行都是单行 + 省略号。 */
.kbr-acq { display: flex; flex-direction: column; min-height: 0; height: 100%; }
.kbr-acq-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 8px 10px 16px; }
.kbr-acq-pane { display: flex; flex-direction: column; gap: 8px; }
.kbr-acq-searchrow { display: flex; gap: 6px; align-items: center; }
.kbr-acq-searchrow .kbr-input { flex: 1 1 auto; min-width: 0; }
.kbr-acq-sources { display: flex; flex-wrap: wrap; gap: 6px; }
.kbr-acq-chip {
  border: 1px solid var(--dsh-border, rgba(127, 127, 127, .32)); background: transparent;
  color: inherit; border-radius: 999px; padding: 2px 9px; font-size: 11px; cursor: pointer;
}
.kbr-acq-chip.on { background: var(--dsh-accent-soft, rgba(80, 130, 255, .16)); border-color: var(--dsh-accent, #5082ff); }
.kbr-acq-chip.off { opacity: .45; cursor: not-allowed; }
.kbr-acq-list { display: flex; flex-direction: column; gap: 2px; }
.kbr-acq-row {
  display: flex; align-items: center; gap: 8px; padding: 6px 4px; border-radius: 6px;
  border-bottom: 1px solid var(--dsh-border-weak, rgba(127, 127, 127, .16));
}
.kbr-acq-row:hover { background: var(--dsh-hover, rgba(127, 127, 127, .1)); }
.kbr-acq-main { flex: 1 1 auto; min-width: 0; }
.kbr-acq-title {
  font-size: 12px; line-height: 1.4; overflow: hidden; text-overflow: ellipsis;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.kbr-acq-meta { font-size: 11px; opacity: .62; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kbr-acq-headrow { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.kbr-acq-count { font-size: 11px; opacity: .7; }
.kbr-acq-note { font-size: 11px; line-height: 1.5; opacity: .85; }
.kbr-acq-note.ok { color: var(--dsh-success, #2e9e5b); opacity: 1; }
.kbr-acq-note.warn { color: var(--dsh-warning, #b98200); opacity: 1; }
.kbr-acq-note.bad { color: var(--dsh-danger, #d0453b); opacity: 1; }
.kbr-acq-evidence { opacity: .6; }
.kbr-acq-badge {
  flex-shrink: 0; font-size: 10px; line-height: 1; padding: 3px 6px; border-radius: 4px;
  border: 1px solid currentColor;
}
.kbr-acq-badge.ok { color: var(--dsh-success, #2e9e5b); }
.kbr-acq-badge.warn { color: var(--dsh-warning, #b98200); }
.kbr-acq-badge.bad { color: var(--dsh-danger, #d0453b); }
.kbr-acq-badge.idle { opacity: .55; }
.kbr-acq-log summary { font-size: 11px; cursor: pointer; opacity: .7; }
.kbr-acq-log pre {
  margin: 4px 0 0; font-size: 10px; line-height: 1.45; max-height: 140px; overflow: auto;
  white-space: pre-wrap; word-break: break-all; opacity: .75;
}
.kbr-acq-actions { display: flex; gap: 6px; }
.kbr-acq-draft { display: flex; flex-direction: column; gap: 6px; }
.kbr-acq-draft-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.kbr-acq-draft-head code { font-size: 11px; word-break: break-all; }
.kbr-acq-draft-body {
  margin: 0; font-size: 11px; line-height: 1.5; max-height: 320px; overflow: auto;
  white-space: pre-wrap; word-break: break-word; padding: 8px;
  background: var(--dsh-surface-2, rgba(127, 127, 127, .08)); border-radius: 6px;
}
@media (max-width: 520px) {
  .kbr-wiz-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .kbr-wiz-card { width: calc(100vw - 16px); }
  .kbr-wiz-step em { display: none; }
}

/* ---------- 设置页 ---------- */
.kbr-settings {
  height: 100%; min-height: 0; overflow-y: auto; overflow-x: hidden;
  padding: 2px 0 26px; background: var(--kbr-surface);
}
.kbr-set-wrap { width: 100%; max-width: 660px; margin: 0 auto; padding: 0 16px; box-sizing: border-box; }
.kbr-set-head { display: flex; align-items: flex-start; gap: 10px; padding: 10px 0 14px; }
.kbr-set-head-ico {
  flex: 0 0 auto; width: 32px; height: 32px; border-radius: 9px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--kbr-accent-weak); color: var(--kbr-accent);
}
.kbr-set-title { font-size: var(--kbr-fs-md); font-weight: 650; line-height: 1.35; }
.kbr-set-hint { margin-top: 2px; font-size: var(--kbr-fs-sm); line-height: 1.5; color: var(--kbr-fg2); }
.kbr-set-card {
  margin-bottom: 12px; border: 1px solid var(--kbr-line); border-radius: var(--kbr-r);
  background: var(--kbr-raised); overflow: hidden;
}
.kbr-set-card-head { padding: 10px 12px; border-bottom: 1px solid var(--kbr-line-soft); }
.kbr-set-card-title { display: flex; align-items: center; gap: 6px; font-size: var(--kbr-fs-base); font-weight: 650; }
.kbr-set-card-title .kbr-ico { color: var(--kbr-accent); }
.kbr-set-card-hint { margin-top: 2px; font-size: var(--kbr-fs-xs); line-height: 1.5; color: var(--kbr-fg3); }
.kbr-set-body { padding: 2px 12px; }
.kbr-set-row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 9px 0; border-top: 1px solid var(--kbr-line-soft);
}
.kbr-set-row:first-child { border-top: 0; }
.kbr-set-label { min-width: 0; }
.kbr-set-label-t { font-size: var(--kbr-fs-sm); line-height: 1.45; }
.kbr-set-label-h { margin-top: 2px; font-size: var(--kbr-fs-xs); line-height: 1.45; color: var(--kbr-fg3); }
.kbr-set-ctl { flex: 0 0 auto; display: flex; align-items: center; gap: 6px; }
.kbr-set-select {
  height: 28px; max-width: 180px; padding: 0 6px;
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: var(--kbr-surface); color: var(--kbr-fg); font: inherit; font-size: var(--kbr-fs-sm);
}
.kbr-set-select:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-set-num {
  width: 64px; height: 28px; padding: 0 6px; box-sizing: border-box;
  border: 1px solid var(--kbr-line); border-radius: var(--kbr-r-sm);
  background: var(--kbr-surface); color: var(--kbr-fg); font: inherit; font-size: var(--kbr-fs-sm);
}
.kbr-set-num:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-set-toggle {
  display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 9px 0 7px;
  border: 1px solid var(--kbr-line); border-radius: 999px;
  background: var(--kbr-surface); color: var(--kbr-fg2);
  font: inherit; font-size: var(--kbr-fs-xs); cursor: pointer;
}
.kbr-set-toggle:focus-visible { outline: 2px solid var(--kbr-accent); outline-offset: 1px; }
.kbr-set-toggle.on { border-color: var(--kbr-selected-line); background: var(--kbr-accent-weak); color: var(--kbr-accent); }
.kbr-set-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--kbr-fg3); }
.kbr-set-toggle.on .kbr-set-dot { background: var(--kbr-accent); }
.kbr-set-actions { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 0 10px; }
.kbr-set-status {
  display: flex; align-items: center; gap: 7px; padding: 8px 10px;
  border-radius: var(--kbr-r-sm); background: var(--kbr-sunken);
  font-size: var(--kbr-fs-sm); line-height: 1.45;
}
.kbr-set-status.ok { color: var(--kbr-ok); }
.kbr-set-status.bad { color: var(--kbr-danger); }
.kbr-set-status.ok strong { color: var(--kbr-ok); }
.kbr-set-status.bad strong { color: var(--kbr-danger); }
.kbr-set-status-dot { flex: 0 0 auto; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.kbr-set-status-body { min-width: 0; color: var(--kbr-fg2); }
.kbr-set-status-body strong { color: var(--kbr-fg); font-weight: 600; }
.kbr-set-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--kbr-fs-xs); line-height: 1.55; color: var(--kbr-fg2);
  word-break: break-word;
}
.kbr-set-path {
  flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--kbr-fs-xs); color: var(--kbr-fg2);
}
.kbr-set-pathrow { display: flex; align-items: center; gap: 8px; padding: 9px 0; border-top: 1px solid var(--kbr-line-soft); }
.kbr-set-pathrow:first-child { border-top: 0; }
.kbr-set-counts { display: flex; flex-wrap: wrap; gap: 14px; padding: 7px 0 9px; font-size: var(--kbr-fs-xs); color: var(--kbr-fg2); }
.kbr-set-counts b { color: var(--kbr-fg); font-weight: 650; }
.kbr-set-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 4px 2px 10px;
}
.kbr-set-foot-hint { min-width: 0; font-size: var(--kbr-fs-xs); line-height: 1.5; color: var(--kbr-fg3); }
.kbr-set-foot .kbr-btn { flex-shrink: 0; }
.kbr-set-toast {
  position: sticky; bottom: 8px; align-self: center; margin-top: 8px;
  padding: 5px 12px; border-radius: 999px;
  background: var(--kbr-fg); color: var(--kbr-surface);
  font-size: var(--kbr-fs-xs); box-shadow: var(--kbr-shadow);
}

`];

const kbrUseState = React.useState;
const kbrUseEffect = React.useEffect;
const kbrUseCallback = React.useCallback;
const kbrUseMemo = React.useMemo;
const kbrUseRef = React.useRef;

// ---------------------------------------------------------------------------
// icons — 单文件内联 SVG，跟随文字色；paths 用 "|" 分隔多条子路径。
// ---------------------------------------------------------------------------
const ICON_PATHS = {
  search: 'M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z|M20.5 20.5l-4.2-4.2',
  close: 'M6 6l12 12|M18 6L6 18',
  book: 'M4 4.5h6.2a2.8 2.8 0 0 1 2.8 2.8V20a2.4 2.4 0 0 0-2.4-2H4z|M20 4.5h-6.2A2.8 2.8 0 0 0 11 7.3V20a2.4 2.4 0 0 1 2.4-2H20z',
  sparkles: 'M12 3.2l1.7 4.6 4.6 1.7-4.6 1.7L12 15.8l-1.7-4.6L5.7 9.5l4.6-1.7z|M18.6 15.2l.75 2.05 2.05.75-2.05.75-.75 2.05-.75-2.05-2.05-.75 2.05-.75z',
  chevronLeft: 'M15 5l-7 7 7 7',
  chevronRight: 'M9 5l7 7-7 7',
  chevronDown: 'M6 9.5l6 6 6-6',
  plus: 'M12 5.5v13|M5.5 12h13',
  minus: 'M5.5 12h13',
  image: 'M4.5 5h15v14h-15z|M4.5 15.2l4.4-4.4 3.4 3.4 3-3 4.2 4.2|M9.2 9.6a1.05 1.05 0 1 1-2.1 0 1.05 1.05 0 0 1 2.1 0',
  layers: 'M12 3.6l8.2 4.1-8.2 4.1L3.8 7.7z|M3.8 12l8.2 4.1 8.2-4.1|M3.8 16.3l8.2 4.1 8.2-4.1',
  translate: 'M4 6.2h9|M8.5 4.1v2.1|M11.2 6.2c0 4.1-3.1 7.2-7.2 8.3|M6.2 9.4c1 2 2.6 3.4 5.1 4.4|M13.2 20.2l3.9-10 3.9 10|M14.7 16.6h4.9',
  bulb: 'M9.4 18.2h5.2|M10.2 21h3.6|M12 3a6 6 0 0 0-3.4 10.9v2.1h6.8v-2.1A6 6 0 0 0 12 3z',
  chat: 'M20.2 12.3c0 3.9-3.6 7-8 7-.9 0-1.8-.1-2.6-.4L5 20.4l1.3-3.3A6.5 6.5 0 0 1 4.2 12.3c0-3.9 3.6-7 8-7s8 3.1 8 7z',
  copy: 'M9.2 8.8h10v10h-10z|M5 15.2V5h10',
  pencil: 'M4 20h4L18.5 9.5l-4-4L4 16z|M14 6l4 4',
  check: 'M5 12.6l4.6 4.6L19 7.4',
  refresh: 'M20.2 12a8.2 8.2 0 1 1-2.4-5.8|M20.4 4.2v4.2h-4.2',
  arrowRight: 'M4.5 12h14.4|M12.6 5.4l6.3 6.6-6.3 6.6',
  file: 'M7 3.4h6.6L18.6 8v12.6H7z|M13.4 3.4V8h5.2',
  tag: 'M4 4h6.6l9.4 9.4-6.6 6.6L4 10.6z|M8.1 8.1v.06',
  loader: 'M12 3.8a8.2 8.2 0 1 0 8.2 8.2',
  alert: 'M12 4.2l8.4 15.2H3.6z|M12 9.6v4.4|M12 16.8v.06',
  fit: 'M4 9V4.6h4.4|M20 9V4.6h-4.4|M4 15v4.4h4.4|M20 15v4.4h-4.4',
  external: 'M14 4.2h5.8V10|M19.8 4.2L11 13|M18 14.2v5.2H4.6V6h5.2',
  note: 'M6.2 4.2h11.6v15.6H6.2z|M9.2 8.4h5.6|M9.2 12h5.6|M9.2 15.6h3.4',
  highlight: 'M5.2 14.4l7.8-7.8 4.4 4.4-7.8 7.8H5.2z|M14.6 5l2.2-2.2 4.4 4.4L19 9.4|M4 20.4h16',
  quote: 'M8.6 5.2C6 5.2 4.4 7.2 4.4 9.8c0 2.4 1.5 4.2 3.8 4.2.4 0 .8 0 1.1-.2-.4 2.3-2 3.9-4 4.6M17.6 5.2c-2.6 0-4.2 2-4.2 4.6 0 2.4 1.5 4.2 3.8 4.2.4 0 .8 0 1.1-.2-.4 2.3-2 3.9-4 4.6',
  trash: 'M4.8 6.6h14.4|M9.4 6.6V4.4h5.2v2.2|M6.8 6.6l1 13.2h8.4l1-13.2',
  scroll: 'M9.2 4.4h9.4v12.2H9.2z|M4.6 8.2v11.4h9.4|M11.8 7.6h4.2|M11.8 10.2h4.2|M11.8 12.8h2.8',
  star: 'M12 3.6l2.7 5.6 6.1 .9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  toc: 'M4.4 6.2h3v2.2h-3z|M4.4 11h3v2.2h-3z|M4.4 15.8h3v2.2h-3z|M10 7.2h9.4|M10 12h9.4|M10 16.8h9.4',
  grid: 'M4.5 4.5h5.4v5.4H4.5z|M14.1 4.5h5.4v5.4h-5.4z|M4.5 14.1h5.4v5.4H4.5z|M14.1 14.1h5.4v5.4h-5.4z',
  eye: 'M2.8 12S6.4 5.6 12 5.6 21.2 12 21.2 12 17.6 18.4 12 18.4 2.8 12 2.8 12z|M12 9.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z',
  eyeOff: 'M2.8 12S6.4 5.6 12 5.6c1.5 0 2.9.4 4.1 1.1|M21.2 12S17.6 18.4 12 18.4c-1.5 0-2.9-.4-4.1-1.1|M4 4l16 16|M9.3 9.3a2.7 2.7 0 0 0 5.4 5.4',
  link: 'M10.2 13.8a3.8 3.8 0 0 0 5.4 0l2.6-2.6a3.8 3.8 0 0 0-5.4-5.4l-1.2 1.2|M13.8 10.2a3.8 3.8 0 0 0-5.4 0l-2.6 2.6a3.8 3.8 0 0 0 5.4 5.4l1.2-1.2',
  download: 'M12 3.8v10.4|M7.6 10.4l4.4 4.4 4.4-4.4|M4.6 19.4h14.8',
  fitPage: 'M5 4.5h14v15H5z|M5 9h14|M9 4.5v4.5|M15 4.5v4.5',
  rotate: 'M20 12a8 8 0 1 1-2.35-5.65|M20.4 3.6v5h-5',
  bookmark: 'M6 4.5h12v15l-6-4-6 4z',
  more: 'M6 12h.01|M12 12h.01|M18 12h.01',
  folder: 'M3.4 6.6h6.2l1.8 2.2h9.2v9.4H3.4z',
  folderPlus: 'M3.4 6.6h6.2l1.8 2.2h9.2v9.4H3.4z|M12 12.1v4.6|M9.7 14.4h4.6',
  funnel: 'M4.2 5.4h15.6l-6.1 7v5.4l-3.4 1.8v-7.2z',
  sliders: 'M4 7h16|M4 12h16|M4 17h16|M9 4.6v4.8|M15 9.6v4.8|M7 14.6v4.8',
  collection: 'M3.6 6.4h6l1.7 2.1h9.1v9.9H3.6z|M7.4 12.3h6.2|M7.4 15.2h4.2',
  moon: 'M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8 8.6 8.6 0 1 0 20.2 14.6z',
  sun: 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z|M12 2.6v2|M12 19.4v2|M4.6 12h-2|M21.4 12h-2|M6.3 6.3l1.4 1.4|M16.3 16.3l1.4 1.4|M17.7 6.3l-1.4 1.4|M7.7 16.3l-1.4 1.4',
  underline: 'M7 4.5v6a5 5 0 0 0 10 0v-6|M5.5 20h13',
  strike: 'M5 12h14|M7.5 8.2C7.9 6.2 9.8 5 12 5c2.6 0 4.5 1.4 4.5 3.6|M16.5 15.8C16.1 17.8 14.2 19 12 19c-2.6 0-4.5-1.4-4.5-3.6'
};

function Icon({ name, size = 14, className, style }) {
  const d = ICON_PATHS[name];
  if (!d) return null;
  return h('svg', {
    className: className ? `kbr-ico ${className}` : 'kbr-ico',
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
    'aria-hidden': 'true', focusable: 'false', style,
  }, d.split('|').map((path, index) => h('path', { key: index, d: path })));
}

function tFactory(localeId) {
  const dict = MESSAGES[localeId] || MESSAGES.zh;
  return (key) => dict[key] ?? MESSAGES.zh[key] ?? key;
}

function currentLocaleId(locale) {
  try { return locale?.current?.() ?? 'zh'; } catch { return 'zh'; }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function envelopeData(body) {
  if (!isRecord(body)) return undefined;
  if (body.ok === false) {
    const error = body.error;
    const message = typeof error === 'string' ? error : error?.message;
    const err = new Error(message || '请求失败');
    // 保留 Host 的错误码（not_found / import_running / ai_unavailable…），
    // 调用方靠它分支；以前只有 postJson 带 code，GET 错误全成了裸 Error。
    if (error && typeof error === 'object') err.code = error.code;
    throw err;
  }
  return body.data;
}

async function getJson(url) {
  const response = await fetch(url, { cache: 'no-store' });
  const body = await response.json().catch(() => undefined);
  // 先判状态码再解信封：非 2xx 的 {ok:false,error} 不能走 envelopeData 的
  // 通用异常路径，否则错误码会丢，UI 也没法按 not_found 等分支。
  if (!response.ok) {
    const error = body?.error;
    const err = new Error((typeof error === 'string' ? error : error?.message) || `HTTP ${response.status}`);
    if (error && typeof error === 'object') err.code = error.code;
    throw err;
  }
  return envelopeData(body);
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload || {}),
    cache: 'no-store',
  });
  const body = await response.json().catch(() => undefined);
  const error = body?.error;
  const err = new Error(error?.message || `HTTP ${response.status}`);
  err.code = error?.code;
  if (!response.ok) throw err;
  return envelopeData(body);
}

// PATCH / DELETE 也要走同一个信封解析，所以从 postJson 里把请求体抽出来。
// 写方法一律带 JSON content-type：Host 侧的 CSRF 闸门要求写接口必须是
// application/json，DELETE 虽然没 body 也一样要带，否则直接 415。
/** 复制文本：统一返回 Promise，调用方必须 await/catch（writeText 是异步的）。 */
async function copyToClipboard(text) {
  const value = String(text == null ? '' : text);
  if (typeof navigator === 'undefined' || !navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
    throw new Error('clipboard unavailable');
  }
  await navigator.clipboard.writeText(value);
  return true;
}

async function requestJson(url, options) {
  const opts = options || {};
  const method = opts.method || 'GET';
  const init = { method, cache: 'no-store' };
  if (method !== 'GET' && method !== 'HEAD') {
    init.headers = { 'content-type': 'application/json' };
  }
  if (opts.body !== undefined) {
    init.body = JSON.stringify(opts.body);
  }
  const response = await fetch(url, init);
  const body = await response.json().catch(() => undefined);
  const error = body?.error;
  const err = new Error(error?.message || 'HTTP ' + response.status);
  err.code = error?.code;
  if (!response.ok) throw err;
  return envelopeData(body);
}
function paperAddress(id) {
  return ADDRESS_PREFIX + String(id).split('/').map(encodeURIComponent).join('/');
}

function parsePaperAddress(address) {
  if (typeof address !== 'string' || !address.startsWith(ADDRESS_PREFIX)) return null;
  const end = address.search(/[?#]/);
  const rest = address.slice(ADDRESS_PREFIX.length, end === -1 ? undefined : end);
  if (!rest) return null;
  try { return rest.split('/').map(decodeURIComponent).join('/'); } catch { return null; }
}

// localStorage 统一入口：新前缀 dsh-lectero:*；读不到时回退旧前缀
// dsh-kb-reader:*，并在第一次读到的时候把旧值复制到新 key（不删旧值）。
// 老用户的书签、阅读偏好、续读进度因此无损迁移。
const STORAGE_PREFIX = 'dsh-lectero:';
const LEGACY_STORAGE_PREFIX = 'dsh-kb-reader:';

function readStorage(suffix) {
  try {
    const store = window.localStorage;
    if (!store) return null;
    const current = store.getItem(STORAGE_PREFIX + suffix);
    if (current != null) return current;
    const legacy = store.getItem(LEGACY_STORAGE_PREFIX + suffix);
    if (legacy == null) return null;
    try { store.setItem(STORAGE_PREFIX + suffix, legacy); } catch { /* 配额满也先用旧值 */ }
    return legacy;
  } catch { return null; }
}

function writeStorage(suffix, value) {
  try { window.localStorage?.setItem(STORAGE_PREFIX + suffix, String(value)); } catch { /* 隐私模式/配额满：静默降级 */ }
}

// 阅读进度先落 localStorage：老版 Host 还不认识 setPage 时也不至于丢进度，
// 新版 Host 一上线就自然接管（服务器值优先，本地值只补空缺）。
const PROGRESS_SUFFIX = 'progress';

function readProgressMap(raw) {
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    return isRecord(parsed) ? parsed : {};
  } catch { return {}; }
}

function readLocalProgress() {
  try {
    const store = window.localStorage;
    if (!store) return {};
    const current = readProgressMap(store.getItem(STORAGE_PREFIX + PROGRESS_SUFFIX));
    // 新旧两份都读，按 at 取更新的：只复制不合并会丢掉旧版本里另一批论文的进度。
    const legacy = readProgressMap(store.getItem(LEGACY_STORAGE_PREFIX + PROGRESS_SUFFIX));
    const merged = { ...legacy, ...current };
    for (const [id, value] of Object.entries(legacy)) {
      const newer = current[id];
      if (newer && Number(newer.at) >= Number(value?.at)) merged[id] = newer;
    }
    if (Object.keys(merged).length > 0) {
      try { store.setItem(STORAGE_PREFIX + PROGRESS_SUFFIX, JSON.stringify(merged)); } catch { /* ignore */ }
    }
    return merged;
  } catch { return {}; }
}

function writeLocalProgress(id, page) {
  if (!id) return;
  const value = Number(page);
  if (!Number.isFinite(value) || value < 1) return;
  try {
    const all = readLocalProgress();
    all[id] = { page: Math.floor(value), at: Date.now() };
    writeStorage(PROGRESS_SUFFIX, JSON.stringify(all));
  } catch { /* 隐私模式/配额满：静默降级到服务器侧 */ }
}

function dayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * 题录级件：手上只有题名与摘要，没有 PDF 正文。
 *
 * 判据用 `_raw/text` 有没有页 —— 这是机器可核的（库维护侧的 C34 就是靠它盯着
 * `abstract-only` 标签），不依赖 tags 里有没有写对。这类件读不了正文，不该出现在
 * 「今日推荐」里。
 */
function isTitleOnly(paper) {
  if (!paper) return true;
  if (paper.type === 'synthesis' || paper.type === 'convention' || paper.type === 'index') return true;
  return !(Number(paper.textPages) > 0);
}

/** 每天稳定的“今日一篇”；salt 用于“换一篇”。题录级件不参与。 */
function todayPick(papers, salt) {
  if (!papers || papers.length === 0) return null;
  // 优先在「未读且有正文」里挑；一篇都没有就退回「有正文」（全读完也不推题录级件）。
  const readable = papers.filter((paper) => !isTitleOnly(paper));
  if (readable.length === 0) return null;
  const seed = Array.from(dayKey()).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) + (Number(salt) || 0);
  const unread = readable.filter((paper) => !paper.read);
  const pool = unread.length > 0 ? unread : readable;
  return pool[Math.abs(seed) % pool.length];
}

/**
 * 笔记里的作者是 "Crampin, S." 这种「姓, 名缩写」的形态。直接 join(', ')
 * 会得到 "Crampin, S., Hess, H. H."，逗号层级完全糊掉，读起来像六个人。
 * 这里把单位翻转成 "S. Crampin" 再用「；」分隔，人名边界就清楚了。
 */
function formatAuthor(name) {
  const text = String(name == null ? '' : name).trim().replace(/^["']|["']$/g, '').trim();
  if (!text) return '';
  const comma = text.indexOf(',');
  if (comma <= 0) return text;
  const surname = text.slice(0, comma).trim();
  const given = text.slice(comma + 1).trim();
  if (!given || !surname) return text;
  // 已有明确连字符复合名 / 机构名（含空格过多）时保持原样。
  if (surname.split(/\s+/).length > 2) return text;
  return `${given} ${surname}`;
}

/**
 * 旧版 Host 用 `split(',')` 解析 `authors: ["Crampin, S."]`，把引号内的逗号
 * 也切了，于是数组变成 `['"Crampin', 'S."']`（大量条目命中）。
 * 这里做一次防御性修复：若某项引号不成对，说明整串被切碎过 —— 先拼回去，
 * 再按「引号外的逗号」重新切分。这样新旧 Host 都能显示正确的人名。
 */
function repairAuthors(list) {
  const raw = list.map((item) => String(item == null ? '' : item));
  const isBroken = raw.some((item) => {
    const quotes = (item.match(/"/g) || []).length;
    return quotes % 2 === 1;
  });
  if (!isBroken) return raw;
  const text = raw.join(', ');
  const parts = [];
  let buffer = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"') { quoted = !quoted; buffer += ch; continue; }
    if (ch === ',' && !quoted) { parts.push(buffer); buffer = ''; continue; }
    buffer += ch;
  }
  parts.push(buffer);
  return parts.map((item) => item.trim()).filter(Boolean);
}

function authorsText(authors, max) {
  const limit = Number(max) || 3;
  const list = Array.isArray(authors) ? authors : (typeof authors === 'string' ? [authors] : []);
  const names = repairAuthors(list).map(formatAuthor).filter(Boolean);
  if (!names.length) return '';
  const shown = names.slice(0, limit);
  return shown.join('；');
}

function truncate(value, max) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text;
}

/** 观测元素宽度（null 表示尚未测量）。 */
function useElementWidth(ref, token) {
  // `token` 让调用方在"被量元素刚挂载"时触发一次重新测量：
  // 首帧 ref.current 可能是 null（元素还没渲染），若依赖只有 ref，
  // 这个 effect 就再也不会跑，宽度会永远停在 null。
  const [width, setWidth] = kbrUseState(null);
  kbrUseEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const measure = () => {
      const next = node.clientWidth;
      if (next > 0) setWidth(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      if (typeof window !== 'undefined') window.addEventListener('resize', measure);
      return () => { if (typeof window !== 'undefined') window.removeEventListener('resize', measure); };
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, token]);
  return width;
}

function KbrButton({ children, icon, variant, size, ...rest }) {
  const classes = ['kbr-btn'];
  if (variant) classes.push(variant);
  if (size) classes.push(size);
  return h('button', { type: 'button', className: classes.join(' '), ...rest },
    icon ? h(Icon, { name: icon, size: 13 }) : null,
    children);
}

function KbrIconButton({ icon, label, active, size, ...rest }) {
  // 只接受数字尺寸：误传 variant（如 'sm'）会让 svg 的 width 变成非法值，
  // 浏览器退回 100% 宽，图标就会撑满整块。
  const px = typeof size === 'number' && size > 0 ? size : 15;
  return h('button', {
    type: 'button', className: `kbr-iconbtn${active ? ' on' : ''}`,
    title: label, 'aria-label': label, ...rest,
  }, h(Icon, { name: icon, size: px }));
}

function KbrEmpty({ icon, title, hint }) {
  return h('div', { className: 'kbr-empty' },
    h(Icon, { name: icon || 'book', size: 26 }),
    h('div', { className: 'kbr-empty-t' }, title),
    hint ? h('div', { className: 'kbr-empty-h' }, hint) : null);
}

function KbrSkeleton({ rows }) {
  const count = Number(rows) || 6;
  const items = [];
  for (let index = 0; index < count; index += 1) {
    items.push(h('div', { className: 'kbr-skel-row', key: index },
      h('div', { className: 'kbr-skel-inner' },
        h('div', { className: 'kbr-skel-bar', style: { height: 11, width: `${72 - (index % 3) * 9}%` } }),
        h('div', { className: 'kbr-skel-bar', style: { height: 9, width: `${44 + (index % 2) * 12}%` } })),
    ));
  }
  return h('div', { className: 'kbr-skel' }, items);
}

function KbrError({ children }) {
  if (!children) return null;
  return h('div', { className: 'kbr-error', role: 'alert' },
    h(Icon, { name: 'alert', size: 13 }),
    h('span', null, children));
}

    // ===== parts/20-library.js ===============================================
// ===========================================================================
// 20-library — 「文献库」右侧栏 tab 的清单视图。
//
// 结构（自上而下）：
//   搜索 → 分类导航（智能视图 / 文献库文件夹树 / 我的集合 / 标签云，可折叠）
//   → 今日一篇 → 排序/分组 → 按年份或目录分组的清单。
//
// 分类导航区的存在理由：笔记目录是文献库自己的结构（只读，不能改），
// 集合是用户私有的多对多归类（写 state.json），标签来自题录。三者叠在一起，
// 才是 Zotero 那种「按课题找文献」的体感；窄侧栏一列放不下，所以可折叠。
// ===========================================================================

// —— 纯函数：目录树 / 集合树 / 排序 / 分组 --------------------------------

/** 论文笔记所在目录（相对文献库），'' 表示没有笔记路径。 */
function paperNoteDir(paper) {
  const notePath = String(paper?.notePath || '').replace(/\\/g, '/');
  if (!notePath) return '';
  const index = notePath.lastIndexOf('/');
  return index <= 0 ? '' : notePath.slice(0, index);
}

/** 从 notePath 自动构建目录树：每个节点带「子树论文数」。 */
function buildFolderTree(papers) {
  const root = { name: '', path: '', count: 0, children: new Map() };
  for (const paper of papers || []) {
    const dir = paperNoteDir(paper);
    if (!dir) continue;
    const parts = dir.split('/').filter(Boolean);
    let node = root;
    let walked = '';
    root.count += 1;
    for (const part of parts) {
      walked = walked ? `${walked}/${part}` : part;
      if (!node.children.has(part)) {
        node.children.set(part, { name: part, path: walked, count: 0, children: new Map() });
      }
      node = node.children.get(part);
      node.count += 1;
    }
  }
  return root;
}

/** 扁平化目录树（按名字排序），供渲染时递归下标；返回 [{node,depth}]。 */
function flattenFolderTree(root) {
  const rows = [];
  const walk = (node, depth) => {
    const children = Array.from(node.children.values()).sort((a, b) => a.name.localeCompare(b.name, 'zh'));
    for (const child of children) {
      rows.push({ node: child, depth });
      walk(child, depth + 1);
    }
  };
  walk(root, 0);
  return rows;
}

/** 集合树：parentId -> children，同级按名字排。 */
function buildCollectionTree(collections) {
  const byParent = new Map();
  for (const item of collections || []) {
    const key = item.parentId || '';
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(item);
  }
  for (const rows of byParent.values()) rows.sort((a, b) => a.name.localeCompare(b.name, 'zh'));
  return byParent;
}

/** 篇目 -> 所属集合 id 列表（多对多映射反过来查）。 */
function mapPaperCollections(items) {
  const map = new Map();
  if (!items || typeof items !== 'object') return map;
  for (const [collectionId, paperIds] of Object.entries(items)) {
    if (!Array.isArray(paperIds)) continue;
    for (const paperId of paperIds) {
      if (!map.has(paperId)) map.set(paperId, []);
      map.get(paperId).push(collectionId);
    }
  }
  return map;
}

function paperFirstAuthor(paper) {
  const first = Array.isArray(paper?.authors) ? paper.authors[0] : '';
  return String(first || '').toLowerCase();
}

function comparePapers(sortBy) {
  return (a, b) => {
    if (sortBy === 'yearAsc') {
      return (Number(a.year) || 0) - (Number(b.year) || 0) || String(a.title || '').localeCompare(String(b.title || ''), 'zh');
    }
    if (sortBy === 'recent') {
      const aa = Number(a.progressAt) || 0;
      const bb = Number(b.progressAt) || 0;
      if (aa !== bb) return bb - aa;
      // 没有阅读时间的（从没打开过）按年份新→旧排在后面。
      return (Number(b.year) || 0) - (Number(a.year) || 0);
    }
    if (sortBy === 'title') {
      return String(a.title || '').localeCompare(String(b.title || ''), 'zh');
    }
    if (sortBy === 'author') {
      return paperFirstAuthor(a).localeCompare(paperFirstAuthor(b), 'zh') || (Number(b.year) || 0) - (Number(a.year) || 0);
    }
    return (Number(b.year) || 0) - (Number(a.year) || 0) || String(a.title || '').localeCompare(String(b.title || ''), 'zh');
  };
}

/** 分组：按年份（跟随排序方向）/ 按目录 / 不分组。 */
function groupRows(rows, mode, sortBy) {
  if (mode === 'none') return [{ key: 'all', label: '', rows }];
  if (mode === 'dir') {
    const map = new Map();
    for (const paper of rows) {
      const dir = paperNoteDir(paper) || '—';
      if (!map.has(dir)) map.set(dir, []);
      map.get(dir).push(paper);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0], 'zh'))
      .map(([dir, list]) => ({ key: dir, label: dir === '—' ? '' : dir, rows: list }));
  }
  const map = new Map();
  for (const paper of rows) {
    const key = paper.year ? String(paper.year) : '—';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(paper);
  }
  const asc = sortBy === 'yearAsc';
  return Array.from(map.entries())
    .sort((a, b) => {
      const na = Number(a[0]);
      const nb = Number(b[0]);
      if (Number.isFinite(na) && Number.isFinite(nb)) return asc ? na - nb : nb - na;
      if (Number.isFinite(na)) return -1;
      if (Number.isFinite(nb)) return 1;
      return asc ? a[0].localeCompare(b[0], 'zh') : b[0].localeCompare(a[0], 'zh');
    })
    .map(([year, list]) => ({ key: year, label: year === '—' ? '' : year, rows: list }));
}

function groupModeLabelKey(mode) {
  if (mode === 'dir') return 'groupDir';
  if (mode === 'none') return 'groupNone';
  return 'groupYear';
}

function nextGroupMode(mode) {
  if (mode === 'year') return 'dir';
  if (mode === 'dir') return 'none';
  return 'year';
}

// —— 小组件 ----------------------------------------------------------------

function WorkspaceTitle({ t }) {
  // title slot 的注入依赖 DSH 版本；拿不到 t 时回退到默认文案而不是抛错。
  return h('span', null, typeof t === 'function' ? t('workspace') : '文献库');
}

function LibraryToolbar({ t, value, onChange }) {
  return h('div', { className: 'kbr-search' },
    h(Icon, { name: 'search', size: 13 }),
    h('input', {
      className: 'kbr-input',
      type: 'text',
      value: value,
      placeholder: t('search'),
      spellCheck: false,
      'aria-label': t('search'),
      onChange: (event) => onChange(event.target.value),
      onKeyDown: (event) => { if (event.key === 'Escape') onChange(''); },
    }),
    value
      ? h(KbrIconButton, { icon: 'close', label: t('clearSearch'), onClick: () => onChange('') })
      : null);
}

/** 今日推荐：整块可点，右上角一个小按钮换一篇。不占按钮行，省出 30px。 */
function TodayCard({ t, paper, onOpen, onShuffle }) {
  if (!paper) return null;
  const meta = [paper.year || '', authorsText(paper.authors, 2), paper.journal || paper.type || '']
    .filter(Boolean);
  // 今日推荐也可能已经读到一半：点开就续读，和第 1 页重头翻的体感差别很大。
  const resume = !paper.read && Number(paper.progressPage) >= 2 ? Number(paper.progressPage) : 1;
  const open = () => onOpen(paper.id, resume, paper.title);
  return h('div', {
    className: 'kbr-today',
    role: 'button',
    tabIndex: 0,
    title: paper.title,
    onClick: open,
    onKeyDown: (event) => {
      // 行里还有「换一篇」按钮；焦点在按钮上时 Enter/Space 归按钮，
      // 不能冒泡到行上把整篇打开。
      if (event.target !== event.currentTarget) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    },
  },
    h('div', { className: 'kbr-today-top' },
      h('span', { className: 'kbr-today-kicker' },
        h(Icon, { name: 'sparkles', size: 12 }),
        h('span', null, t('todayPick'))),
      h(KbrIconButton, {
        icon: 'refresh',
        label: t('shuffle'),
        onClick: (event) => { event.stopPropagation(); onShuffle(); },
      })),
    h('div', { className: 'kbr-today-title' }, paper.title),
    meta.length ? h('div', { className: 'kbr-today-meta' },
      meta.map((item, index) => h('span', { key: index }, index ? ` · ${item}` : item))) : null,
    h('span', { className: 'kbr-today-go', 'aria-hidden': 'true' }, h(Icon, { name: 'arrowRight', size: 13 })));
}

/** 清单里只有 textPages / figureCount，够算出「读到第几页 / 共几页」。 */
function paperPageCount(paper) {
  return Math.max(Number(paper?.textPages) || 0, Number(paper?.figureCount) || 0);
}

/** 导航里的一行（智能视图 / 集合 / 目录共用）。 */
function NavRow(props) {
  const {
    active, icon, twistOpen, onTwist, label, count, depth, onClick, children,
  } = props;
  return h('div', {
    className: `kbr-nav-row${active ? ' on' : ''}`,
    role: 'button',
    tabIndex: 0,
    title: typeof label === 'string' ? label : undefined,
    style: depth ? { paddingLeft: `${6 + depth * 11}px` } : undefined,
    onClick,
    onKeyDown: (event) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onClick(event);
      }
    },
  },
    children || null,
    twistOpen === undefined
      ? h('span', { className: 'kbr-nav-spacer' })
      : h('button', {
        type: 'button',
        className: `kbr-nav-twist${twistOpen ? ' open' : ''}`,
        'aria-label': 'toggle',
        onClick: (event) => { event.stopPropagation(); onTwist && onTwist(event); },
      }, h(Icon, { name: 'chevronRight', size: 11 })),
    icon ? h(Icon, { name: icon, size: 12 }) : null,
    h('span', { className: 'kbr-nav-label' }, label),
    count === undefined || count === null ? null : h('span', { className: 'kbr-nav-count' }, String(count)),
    props.actions || null);
}

function NavSection({ title, action, children, className }) {
  return h('div', { className: `kbr-nav-sec${className ? ` ${className}` : ''}` },
    h('div', { className: 'kbr-nav-sechead' },
      h('span', { className: 'kbr-nav-label' }, title),
      action || null),
    children);
}

/** 文献库文件夹树：纯自动生成，点一下按笔记目录过滤。 */
function FolderTree({ t, papers, selectedPath, closedFolders, onToggleFolder, onPickFolder }) {
  const tree = kbrUseMemo(() => buildFolderTree(papers), [papers]);
  const rows = kbrUseMemo(() => flattenFolderTree(tree), [tree]);
  if (rows.length === 0) {
    return h('div', { className: 'kbr-nav-empty' }, t('navNoFolderMatch'));
  }
  return h('div', null, rows.map(({ node, depth }) => {
    const hasChildren = node.children.size > 0;
    const open = !closedFolders.has(node.path);
    const visible = (() => {
      // 父级收起的节点不渲染：flatten 出来的是全量，用路径前缀判断祖先是否展开。
      let parent = node.path;
      while (parent.includes('/')) {
        parent = parent.slice(0, parent.lastIndexOf('/'));
        if (closedFolders.has(parent)) return false;
      }
      return true;
    })();
    if (!visible) return null;
    return h(NavRow, {
      key: node.path,
      depth,
      icon: 'folder',
      twistOpen: hasChildren ? open : undefined,
      onTwist: hasChildren ? () => onToggleFolder(node.path) : undefined,
      label: node.name,
      count: node.count,
      active: selectedPath === node.path,
      onClick: () => onPickFolder(node.path),
    });
  }));
}

/** 集合树：新建/重命名/删除都在这里就地完成，不弹另一个对话框。 */
function CollectionTree(props) {
  const {
    t, collections, items, selectedId, closedCollections, onToggleCollection, onPick,
    renaming, creating, confirmDelete, onStartRename, onRenameChange, onRenameCommit, onRenameCancel,
    onStartDelete, onDeleteConfirm, onDeleteCancel, onStartCreate, onCreateChange, onCreateCommit, onCreateCancel,
    onCreateChild, onToggleAssignNew,
  } = props;
  const byParent = kbrUseMemo(() => buildCollectionTree(collections), [collections]);
  const countFor = (id) => (Array.isArray(items?.[id]) ? items[id].length : 0);
  const renderNode = (node, depth) => {
    const kids = byParent.get(node.id) || [];
    const open = !closedCollections.has(node.id);
    const isRenaming = renaming && renaming.id === node.id;
    const isConfirming = confirmDelete === node.id;
    return h('div', { key: node.id },
      isRenaming
        ? h('div', { className: 'kbr-nav-inputrow', style: { paddingLeft: `${4 + depth * 11}px` } },
          h('input', {
            className: 'kbr-nav-input', type: 'text', value: renaming.value, autoFocus: true,
            'aria-label': t('collectionRename'),
            onChange: (event) => onRenameChange(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') { event.preventDefault(); onRenameCommit(); }
              if (event.key === 'Escape') { event.preventDefault(); onRenameCancel(); }
            },
          }),
          h(KbrIconButton, { icon: 'check', label: t('save'), onClick: onRenameCommit }),
          h(KbrIconButton, { icon: 'close', label: t('close'), onClick: onRenameCancel }))
        : h(NavRow, {
          depth,
          icon: 'collection',
          twistOpen: kids.length > 0 ? open : undefined,
          onTwist: kids.length > 0 ? () => onToggleCollection(node.id) : undefined,
          label: node.name,
          count: countFor(node.id),
          active: selectedId === node.id,
          onClick: () => onPick(node.id),
          actions: h('span', { className: 'kbr-nav-actions' },
            isConfirming
              ? h('span', { className: 'kbr-nav-confirm' },
                h('button', {
                  type: 'button', className: 'kbr-nav-act danger', title: t('collectionDelete'), 'aria-label': t('collectionDelete'),
                  onClick: (event) => { event.stopPropagation(); onDeleteConfirm(node.id); },
                }, h(Icon, { name: 'check', size: 11 })),
                h('button', {
                  type: 'button', className: 'kbr-nav-act', title: t('close'), 'aria-label': t('close'),
                  onClick: (event) => { event.stopPropagation(); onDeleteCancel(); },
                }, h(Icon, { name: 'close', size: 11 })))
              : [
                h('button', {
                  key: 'add', type: 'button', className: 'kbr-nav-act', title: t('collectionNew'), 'aria-label': t('collectionNew'),
                  onClick: (event) => { event.stopPropagation(); onCreateChild(node.id); },
                }, h(Icon, { name: 'plus', size: 11 })),
                h('button', {
                  key: 'rename', type: 'button', className: 'kbr-nav-act', title: t('collectionRename'), 'aria-label': t('collectionRename'),
                  onClick: (event) => { event.stopPropagation(); onStartRename(node); },
                }, h(Icon, { name: 'pencil', size: 11 })),
                h('button', {
                  key: 'delete', type: 'button', className: 'kbr-nav-act danger', title: t('collectionDelete'), 'aria-label': t('collectionDelete'),
                  onClick: (event) => { event.stopPropagation(); onStartDelete(node.id); },
                }, h(Icon, { name: 'trash', size: 11 })),
              ]),
        }),
      !isRenaming && kids.length > 0 && open
        ? h('div', null, kids.map((kid) => renderNode(kid, depth + 1)))
        : null);
  };
  const roots = byParent.get('') || [];
  return h('div', null,
    roots.length === 0 && !creating
      ? h('div', { className: 'kbr-nav-empty' }, t('navCollectionsEmpty'))
      : null,
    roots.map((node) => renderNode(node, 0)),
    creating
      ? h('div', { className: 'kbr-nav-inputrow', style: { paddingLeft: '4px' } },
        h('input', {
          className: 'kbr-nav-input', type: 'text', value: creating.value, autoFocus: true,
          placeholder: t('collectionNamePlaceholder'), 'aria-label': t('collectionNamePlaceholder'),
          onChange: (event) => onCreateChange(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') { event.preventDefault(); onCreateCommit(); }
            if (event.key === 'Escape') { event.preventDefault(); onCreateCancel(); }
          },
        }),
        h(KbrIconButton, { icon: 'check', label: t('save'), onClick: onCreateCommit }),
        h(KbrIconButton, { icon: 'close', label: t('close'), onClick: onCreateCancel }))
      : null);
}

/** 标签云：常用标签 + 计数，多选是 AND（同时含这些标签才留下）。 */
function TagCloud({ t, tags, selected, onToggle, onClear }) {
  if (!tags.length) return h('div', { className: 'kbr-nav-empty' }, t('navNoTags'));
  return h('div', { className: 'kbr-nav-tags' },
    tags.map(({ tag, count }) => h('button', {
      key: tag,
      type: 'button',
      className: `kbr-tagbtn${selected.includes(tag) ? ' on' : ''}`,
      'aria-pressed': selected.includes(tag),
      title: tag,
      onClick: () => onToggle(tag),
    },
      h('span', null, tag),
      h('span', { className: 'kbr-tag-n' }, String(count)))),
    selected.length
      ? h('button', {
        type: 'button', className: 'kbr-tagbtn', title: t('tagFilterClear'),
        onClick: onClear,
      }, h(Icon, { name: 'close', size: 9 }), h('span', null, t('tagFilterClear')))
      : null);
}

/** 面包屑：窄侧栏收起导航后，靠它知道「现在看的是哪一类」。 */
function LibBreadcrumb(props) {
  const {
    t, nav, collections, tagFilter, count, onHome, onPickFolder, onPickCollection, onPickSmart,
  } = props;
  // 导航按钮本身已经说明这是「分类」区，面包屑只放当前路径，避免出现「分类 / 全部文献」的重复。
  const crumbs = [];
  if (nav.kind === 'smart') {
    const smart = LIB_SMART_VIEWS.find((item) => item.key === nav.key);
    crumbs.push({ key: nav.key, label: t(smart ? smart.labelKey : 'navAll'), current: true });
  } else if (nav.kind === 'folder') {
    const parts = String(nav.path || '').split('/').filter(Boolean);
    parts.forEach((part, index) => {
      const path = parts.slice(0, index + 1).join('/');
      crumbs.push({
        key: 'f' + index, label: part, current: index === parts.length - 1,
        onClick: () => onPickFolder(path),
      });
    });
  } else if (nav.kind === 'collection') {
    const byId = new Map(collections.map((item) => [item.id, item]));
    const chain = [];
    let cursor = byId.get(nav.id);
    const seen = new Set();
    while (cursor && !seen.has(cursor.id)) {
      seen.add(cursor.id);
      chain.unshift(cursor);
      cursor = cursor.parentId ? byId.get(cursor.parentId) : null;
    }
    chain.forEach((item, index) => {
      crumbs.push({
        key: item.id, label: item.name, current: index === chain.length - 1,
        onClick: () => onPickCollection(item.id),
      });
    });
  }
  if (tagFilter.length) {
    crumbs.push({ key: 'tags', label: `${t('crumbTags')}: ${tagFilter.join(' + ')}`, current: true });
  }
  return h('div', { className: 'kbr-crumb' },
    crumbs.map((crumb, index) => [
      index ? h('span', { key: `s${index}`, className: 'kbr-crumb-sep' }, '/') : null,
      h('span', {
        key: crumb.key,
        className: `kbr-crumb-item${crumb.current ? ' kbr-crumb-cur' : ''}`,
        title: crumb.label,
        onClick: crumb.onClick,
      }, crumb.label),
    ]),
    h('span', { className: 'kbr-crumb-n' }, `${count}${t('papersUnit')}`));
}

// —— 列表行 ---------------------------------------------------------------

/** 展开后的摘要预览：不打开 PDF 就能看摘要、作者、期刊与已关联集合。 */
function RowPreview({ t, paper, collectionNames, tagFilter, onToggleTag }) {
  const meta = [];
  if (paper.year) meta.push(String(paper.year));
  const names = authorsText(paper.authors, 8);
  if (names) meta.push(names);
  const kind = paper.journal || paper.type || '';
  if (kind) meta.push(kind);
  const summary = String(paper.summary || '').trim();
  const tags = Array.isArray(paper.tags) ? paper.tags : [];
  return h('div', { className: 'kbr-row-detail' },
    h('div', { className: 'kbr-detail-title' }, t('absTitle')),
    h('div', { className: 'kbr-detail-text' }, summary || t('noSummary')),
    meta.length ? h('div', { className: 'kbr-detail-meta' },
      meta.map((item, index) => h('span', { key: index }, item))) : null,
    collectionNames.length
      ? h('div', { className: 'kbr-detail-chips' },
        h('span', { className: 'kbr-detail-title' }, t('rowCollections')),
        collectionNames.map((name) => h('span', { key: name, className: 'kbr-detail-chip accent' }, name)))
      : h('div', { className: 'kbr-detail-meta' }, t('noCollection')),
    tags.length
      ? h('div', { className: 'kbr-detail-chips' },
        tags.map((tag) => h('button', {
          key: tag,
          type: 'button',
          className: `kbr-tag kbr-row-tagbtn${tagFilter.includes(tag) ? ' on' : ''}`,
          onClick: (event) => { event.stopPropagation(); onToggleTag(tag); },
        }, tag)))
      : null);
}

/** 行内「归类到集合」：勾选框直接增删，不必回主列表再操作。 */
function RowAssign(props) {
  const {
    t, paper, collections, items, collectionIds, onToggle, onCreate,
  } = props;
  const [newName, setNewName] = kbrUseState('');
  const checked = new Set(collectionIds || []);
  const countFor = (id) => (Array.isArray(items?.[id]) ? items[id].length : 0);
  const sorted = collections.slice().sort((a, b) => a.name.localeCompare(b.name, 'zh'));
  return h('div', { className: 'kbr-row-detail' },
    h('div', { className: 'kbr-detail-title' }, t('assignTitle')),
    sorted.length
      ? h('div', { className: 'kbr-assignlist' },
        sorted.map((collection) => h('label', {
          key: collection.id,
          className: 'kbr-assignrow',
          onClick: (event) => event.stopPropagation(),
        },
          h('input', {
            type: 'checkbox',
            checked: checked.has(collection.id),
            onChange: () => onToggle(paper, collection.id),
          }),
          h('span', { className: 'kbr-nav-label' }, collection.name),
          h('span', { className: 'kbr-assign-count' }, String(countFor(collection.id))))))
      : h('div', { className: 'kbr-nav-empty' }, t('navCollectionsEmpty')),
    h('div', { className: 'kbr-assignnew', onClick: (event) => event.stopPropagation() },
      h('input', {
        className: 'kbr-input', type: 'text', value: newName,
        placeholder: t('collectionNamePlaceholder'),
        'aria-label': t('collectionNew'),
        onChange: (event) => setNewName(event.target.value),
        onKeyDown: (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            const name = newName.trim();
            if (name) { onCreate(name); setNewName(''); }
          }
        },
      }),
      h(KbrIconButton, {
        icon: 'plus', label: t('collectionNew'),
        onClick: () => {
          const name = newName.trim();
          if (name) { onCreate(name); setNewName(''); }
        },
      })));
}

function LibraryRow(props) {
  const {
    t, paper, onOpen, onToggleRead, onToggleStar, starred, expanded, collecting, selected,
    onTogglePreview, onToggleCollect, onToggleTag, collections, collectionIds,
    onAssignToggle, onCreateCollection, tagFilter,
  } = props;
  const meta = [];
  if (paper.year) meta.push(String(paper.year));
  const names = authorsText(paper.authors, 2);
  if (names) meta.push(names);
  const kind = paper.journal || paper.type || '';
  if (kind) meta.push(kind);
  const tags = Array.isArray(paper.tags) ? paper.tags.slice(0, 3) : [];
  // 读到第 2 页以上才算「读过一点」，第 1 页不值得标；
  // 已经标了已读的篇目不再显示进度——否则「已读 + 读到 5/12」自相矛盾。
  const readTo = !paper.read && Number(paper.progressPage) >= 2 ? Number(paper.progressPage) : 0;
  const total = paperPageCount(paper);
  const progressText = readTo
    ? `${t('readingAt')}${readTo}${total ? `${t('readingOf')}${total}` : ''}`
    : '';
  // 点行就回到上次那一页，不用再进阅读器翻一遍。
  const open = () => onOpen(paper.id, readTo || 1, paper.title);
  const collectionNames = collections
    .filter((collection) => (collectionIds || []).includes(collection.id))
    .map((collection) => collection.name);

  return h('div', { className: `kbr-row-wrap${expanded || collecting ? ' open' : ''}` },
    h('div', {
      className: `kbr-row${paper.read ? ' done' : ' unread'}${readTo ? ' reading' : ''}${starred ? ' starred' : ''}${selected ? ' on' : ''}`,
      role: 'button',
      tabIndex: 0,
      title: readTo ? `${paper.title}\n${t('resumedHint')}` : paper.title,
      onClick: open,
      onKeyDown: (event) => {
        // 行内星标/已读/收集/预览都是 <button>：键盘激活它们时事件会冒泡，
        // 若这里再 preventDefault+open，按 Enter 会打开论文而不是按星标。
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      },
    },
      h('span', { className: 'kbr-row-gutter' }),
      h('div', { className: 'kbr-row-main' },
        h('div', { className: 'kbr-row-title' }, paper.title),
        // 作者/期刊这段是唯一可伸缩的部分：窄侧栏时它先被省略，
        // PDF 与图数始终留着——它们最能帮人快速判断要不要点开。
        h('div', { className: 'kbr-row-meta' },
          h('span', { className: 'kbr-row-meta-text' },
            meta.map((item, index) => h('span', { key: `m${index}` }, index ? ` · ${item}` : item))),
          paper.hasPdf ? h('span', { className: 'kbr-badge-pdf' }, 'PDF') : null,
          readTo ? h('span', { className: 'kbr-badge-read' }, progressText) : null,
          paper.figureCount
            ? h('span', { className: 'kbr-meta-dim' }, `${paper.figureCount}${t('figureUnit')}`)
            : null),
        tags.length ? h('div', { className: 'kbr-row-tags' },
          tags.map((tag) => h('button', {
            key: tag,
            type: 'button',
            className: `kbr-tag kbr-row-tagbtn${tagFilter.includes(tag) ? ' on' : ''}`,
            onClick: (event) => { event.stopPropagation(); onToggleTag(tag); },
          }, tag))) : null),
      h('div', { className: 'kbr-row-actions' },
        h('button', {
          type: 'button',
          className: `kbr-starbtn${starred ? ' on' : ''}`,
          title: starred ? t('unstar') : t('star'),
          'aria-label': starred ? t('unstar') : t('star'),
          'aria-pressed': Boolean(starred),
          onClick: (event) => { event.stopPropagation(); onToggleStar(paper); },
        }, h(Icon, { name: 'star', size: 13, className: starred ? 'filled' : '' })),
        h('button', {
          type: 'button',
          className: `kbr-readbtn${paper.read ? ' done' : ''}`,
          title: paper.read ? t('unmarkRead') : t('markRead'),
          'aria-label': paper.read ? t('unmarkRead') : t('markRead'),
          onClick: (event) => { event.stopPropagation(); onToggleRead(paper); },
        }, h(Icon, { name: paper.read ? 'check' : 'book', size: 13 })),
        h('button', {
          type: 'button',
          className: `kbr-row-actbtn kbr-collectbtn${collecting ? ' on' : ''}`,
          title: t('rowCollect'),
          'aria-label': t('rowCollect'),
          'aria-expanded': Boolean(collecting),
          onClick: (event) => { event.stopPropagation(); onToggleCollect(paper.id); },
        }, h(Icon, { name: 'folderPlus', size: 13 })),
        h('button', {
          type: 'button',
          className: `kbr-row-actbtn kbr-previewbtn${expanded ? ' on' : ''}`,
          title: expanded ? t('rowCollapse') : t('rowPreview'),
          'aria-label': expanded ? t('rowCollapse') : t('rowPreview'),
          'aria-expanded': Boolean(expanded),
          onClick: (event) => { event.stopPropagation(); onTogglePreview(paper.id); },
        }, h(Icon, { name: expanded ? 'chevronDown' : 'eye', size: 13 })))),
    expanded
      ? h(RowPreview, { t, paper, collectionNames, tagFilter, onToggleTag })
      : null,
    collecting
      ? h(RowAssign, {
        t, paper, collections, items: props.items || {}, collectionIds,
        onToggle: onAssignToggle, onCreate: onCreateCollection,
      })
      : null);
}

// —— 面板 ------------------------------------------------------------------

// 阅读 tab 可能把清单卸载重挂；记住刚点开的论文，回来仍能高亮那一行。
let kbrLastOpenedPaper = '';

// 「答案层」= type: synthesis 的 AI 综述卡。它们是 review.js 里登记的
// synthesis 答案卡，不是原始文献；清单默认收起，避免混在论文里抢注意力。
const LIB_HIDE_ANSWERS_KEY = 'dsh-lectero:library:hideAnswers';

function isAnswerPaper(paper) {
  return String(paper?.type || '') === 'synthesis';
}

function readHideAnswers() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    const raw = window.localStorage.getItem(LIB_HIDE_ANSWERS_KEY);
    return raw === null ? true : raw === '1';
  } catch { return true; }
}

function writeHideAnswers(value) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LIB_HIDE_ANSWERS_KEY, value ? '1' : '0');
    }
  } catch { /* ignore */ }
}

const LIB_SMART_VIEWS = [
  { key: 'all', labelKey: 'navAll', icon: 'layers' },
  { key: 'reading', labelKey: 'navReading', icon: 'scroll' },
  { key: 'unread', labelKey: 'navUnread', icon: 'book' },
  { key: 'starred', labelKey: 'navStarred', icon: 'star' },
  { key: 'uncategorized', labelKey: 'navUncategorized', icon: 'tag' },
];


/**
 * 从 Zotero 迁移的 3 步向导。
 * 只做 UI 编排：扫描/启动/轮询都走后端 /import/zotero/*，迁移本身在 Host 侧执行，
 * 关掉弹窗也不会中断已经开始的任务（向导只负责展示）。
 */
function ZoteroImportWizard(props) {
  const {
    t, scanZotero, startZoteroImport, zoteroStatus, onClose, onImported,
  } = props;
  const supported = typeof scanZotero === 'function'
    && typeof startZoteroImport === 'function'
    && typeof zoteroStatus === 'function';
  const [step, setStep] = kbrUseState(1);
  const [pathValue, setPathValue] = kbrUseState('');
  const [scan, setScan] = kbrUseState(null);
  const [scanning, setScanning] = kbrUseState(false);
  const [scanError, setScanError] = kbrUseState('');
  const [selected, setSelected] = kbrUseState(() => new Set());
  const [options, setOptions] = kbrUseState({
    pdfMode: 'copy', importCollections: true, importAnnotations: true, extractText: false,
  });
  const [job, setJob] = kbrUseState(null);
  const [starting, setStarting] = kbrUseState(false);
  const [jobError, setJobError] = kbrUseState('');
  const timer = kbrUseRef(null);
  const alive = kbrUseRef(true);
  const notified = kbrUseRef(false);
  // 扫描请求可能连续发两次（改路径 + Enter）；用序号丢弃过期响应，
  // 否则旧路径的扫描结果可能覆盖新路径、甚至让 Next 误以为已找到库。
  const scanSeq = kbrUseRef(0);
  const dialogRef = kbrUseRef(null);

  kbrUseEffect(() => () => {
    alive.current = false;
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const doScan = kbrUseCallback(async (input) => {
    if (!supported) return;
    const seq = scanSeq.current + 1;
    scanSeq.current = seq;
    setScanning(true);
    setScanError('');
    try {
      const data = await scanZotero({ zoteroDir: input || undefined });
      if (!alive.current || seq !== scanSeq.current) return;
      setScan(data);
      if (data?.zoteroDir) setPathValue((prev) => prev || data.zoteroDir);
      setSelected(new Set());
    } catch (error) {
      if (!alive.current || seq !== scanSeq.current) return;
      setScan(null);
      setScanError(error?.message || t('loadError'));
    } finally {
      if (alive.current && seq === scanSeq.current) setScanning(false);
    }
  }, [scanZotero, supported, t]);

  kbrUseEffect(() => {
    if (!supported) {
      setScanError(t('zoteroNotSupported'));
      return undefined;
    }
    void doScan('');
    return undefined;
  }, [doScan, supported, t]);

  const poll = kbrUseCallback(async (jobId) => {
    if (!alive.current) return;
    try {
      const data = await zoteroStatus(jobId);
      if (!alive.current) return;
      setJob(data);
      if (data?.status === 'running') {
        timer.current = setTimeout(() => { void poll(jobId); }, 600);
        return;
      }
      if (data?.status === 'done') {
        if (!notified.current) {
          notified.current = true;
          if (typeof onImported === 'function') onImported(data.summary || {});
        }
      } else if (data?.status === 'error') {
        setJobError(data.error || t('zoteroError'));
      }
    } catch (error) {
      if (!alive.current) return;
      setJobError(error?.message || t('zoteroError'));
    }
  }, [zoteroStatus, onImported, t]);

  const start = async () => {
    if (starting || !supported) return;
    setStarting(true);
    setJobError('');
    try {
      const data = await startZoteroImport({
        // 以用户当前看到的路径为准；自动扫描拿到的路径只是默认值。
        zoteroDir: String(pathValue || '').trim() || scan?.zoteroDir || undefined,
        options: {
          ...options,
          collectionKeys: Array.from(selected),
        },
      });
      if (!alive.current) return;
      setJob({
        jobId: data?.jobId,
        status: 'running',
        total: Number(scan?.stats?.papers) || 0,
        processed: 0,
        imported: 0,
        skipped: 0,
        failed: 0,
        errors: [],
      });
      setStep(3);
      void poll(data?.jobId);
    } catch (error) {
      setJobError(error?.code === 'import_running' ? t('zoteroRunning') : (error?.message || t('zoteroError')));
    } finally {
      if (alive.current) setStarting(false);
    }
  };

  const close = () => {
    // 正常迁移中不让关（避免误以为任务被取消）；轮询报错时允许退出。
    if (job?.status === 'running' && !jobError) return;
    if (typeof onClose === 'function') onClose();
  };

  // 无障碍：打开时把焦点移进对话框，关闭时还回去；Tab 在卡片内循环，
  // Escape 走和关闭按钮相同的 close()（迁移中会被 close 自己拒绝）。
  kbrUseEffect(() => {
    const opener = typeof document === 'undefined' ? null : document.activeElement;
    const node = dialogRef.current;
    if (node && typeof node.querySelector === 'function') {
      // 优先把焦点放到正文第一个控件（路径输入框），而不是右上角关闭按钮。
      const first = node.querySelector('.kbr-wiz-body')
        ?.querySelector('input:not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled])')
        || node.querySelector('input:not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled])');
      try { (first || node).focus(); } catch { /* ignore */ }
    }
    return () => {
      try { if (opener && typeof opener.focus === 'function') opener.focus(); } catch { /* ignore */ }
    };
  }, []);

  const onWizardKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const node = dialogRef.current;
    if (!node || typeof node.querySelectorAll !== 'function') return;
    const focusable = Array.from(node.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    )).filter((el) => el.offsetParent !== null);
    if (focusable.length === 0) {
      event.preventDefault();
      try { node.focus(); } catch { /* ignore */ }
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const toggleCollection = (key) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const collectionDepth = (entry) => {
    const all = scan?.collections || [];
    const byKey = new Map(all.map((item) => [item.key, item]));
    let depth = 0;
    let cursor = entry;
    const seen = new Set();
    while (cursor?.parentKey && !seen.has(cursor.parentKey)) {
      seen.add(cursor.parentKey);
      cursor = byKey.get(cursor.parentKey);
      if (!cursor) break;
      depth += 1;
    }
    return depth;
  };

  const stats = scan?.stats || {};
  const collections = Array.isArray(scan?.collections) ? scan.collections : [];
  const statRows = [
    ['papers', 'zoteroStatsPapers'], ['withPdf', 'zoteroStatsPdf'],
    ['collections', 'zoteroStatsCollections'], ['annotations', 'zoteroStatsAnnotations'],
    ['notes', 'zoteroStatsNotes'],
  ];
  const summary = job?.summary || null;
  const pct = job && job.total > 0 ? Math.min(100, Math.round((job.processed / job.total) * 100)) : 0;

  const pathRow = h('div', { className: 'kbr-wiz-pathrow' },
    h('input', {
      className: 'kbr-input kbr-wiz-path',
      type: 'text',
      value: pathValue,
      placeholder: '~/Zotero',
      'aria-label': t('zoteroPath'),
      onChange: (event) => setPathValue(event.target.value),
      onKeyDown: (event) => { if (event.key === 'Enter') void doScan(pathValue); },
    }),
    h(KbrButton, {
      size: 'sm', icon: 'refresh', disabled: scanning,
      onClick: () => { void doScan(pathValue); },
    }, scanning ? t('zoteroScanning') : t('zoteroScan')));

  const step1Body = h('div', { className: 'kbr-wiz-sec' },
    h('div', { className: 'kbr-wiz-label' }, t('zoteroPath')),
    pathRow,
    h('div', { className: 'kbr-wiz-hint' }, t('zoteroPathHint')),
    scanError ? h(KbrError, null, scanError) : null,
    scan?.found === false
      ? h('div', { className: 'kbr-wiz-hint' }, scan.message || t('zoteroNotFound'))
      : null,
    scan?.found
      ? h('div', { className: 'kbr-wiz-stats' },
        statRows.map(([key, label]) => h('div', { key, className: 'kbr-wiz-stat' },
          h('b', null, String(stats[key] ?? 0)),
          h('span', null, t(label)))))
      : null,
    scan?.found
      ? h('div', { className: 'kbr-wiz-sec' },
        h('div', { className: 'kbr-wiz-label' }, t('zoteroCollectionsTitle')),
        collections.length === 0
          ? h('div', { className: 'kbr-wiz-hint' }, t('zoteroNoCollections'))
          : h('div', { className: 'kbr-wiz-collhead' },
            h('button', {
              type: 'button', className: 'kbr-wiz-link',
              onClick: () => setSelected(new Set(collections.map((entry) => entry.key))),
            }, t('zoteroSelectAll')),
            h('button', {
              type: 'button', className: 'kbr-wiz-link',
              onClick: () => setSelected(new Set()),
            }, t('zoteroClearAll'))),
        collections.length === 0
          ? null
          : h('div', { className: 'kbr-wiz-colls' },
            collections.map((entry) => h('label', {
              key: entry.key,
              className: 'kbr-wiz-coll',
              style: { paddingLeft: `${8 + collectionDepth(entry) * 16}px` },
            },
              h('input', {
                type: 'checkbox',
                checked: selected.has(entry.key),
                onChange: () => toggleCollection(entry.key),
              }),
              h('span', { className: 'kbr-wiz-coll-name' }, entry.name),
              h('span', { className: 'kbr-wiz-coll-n' }, String(entry.itemCount || 0))))))
      : null);

  const optionRow = (key, label, hint) => h('label', { key, className: 'kbr-wiz-option' },
    h('input', {
      type: 'checkbox',
      checked: Boolean(options[key]),
      onChange: (event) => setOptions((prev) => ({ ...prev, [key]: event.target.checked })),
    }),
    h('span', null, label),
    hint ? h('em', null, hint) : null);

  const step2Body = h('div', { className: 'kbr-wiz-sec' },
    h('div', { className: 'kbr-wiz-label' }, t('zoteroPdfMode')),
    h('label', { className: 'kbr-wiz-option' },
      h('input', {
        type: 'radio', name: 'zotero-pdf-mode', checked: options.pdfMode === 'copy',
        onChange: () => setOptions((prev) => ({ ...prev, pdfMode: 'copy' })),
      }),
      h('span', null, t('zoteroPdfCopy'))),
    h('label', { className: 'kbr-wiz-option' },
      h('input', {
        type: 'radio', name: 'zotero-pdf-mode', checked: options.pdfMode === 'symlink',
        onChange: () => setOptions((prev) => ({ ...prev, pdfMode: 'symlink' })),
      }),
      h('span', null, t('zoteroPdfSymlink'))),
    h('div', { className: 'kbr-wiz-sec' },
      optionRow('importCollections', t('zoteroImportCollections')),
      optionRow('importAnnotations', t('zoteroImportAnnotations')),
      optionRow('extractText', t('zoteroExtractText'))),
    jobError ? h(KbrError, null, jobError) : null);

  const step3Body = h('div', { className: 'kbr-wiz-sec' },
    h('div', { className: 'kbr-wiz-progress' },
      h('div', { className: 'kbr-wiz-bar' }, h('span', { style: { width: `${pct}%` } })),
      h('div', { className: 'kbr-wiz-progressline' },
        h('span', null, job?.status === 'running' ? t('zoteroProgress') : t('zoteroDone')),
        h('span', null, `${Number(job?.processed) || 0} / ${Number(job?.total) || 0}`))),
    h('div', { className: 'kbr-wiz-counts' },
      h('span', null, `${t('zoteroImported')} ${Number(job?.imported) || 0}`),
      h('span', null, `${t('zoteroSkipped')} ${Number(job?.skipped) || 0}`),
      h('span', null, `${t('zoteroFailed')} ${Number(job?.failed) || 0}`)),
    jobError ? h(KbrError, null, jobError) : null,
    job?.status === 'done'
      ? h('div', { className: 'kbr-wiz-summary' },
        h('div', { className: 'kbr-wiz-done' },
          h(Icon, { name: 'check', size: 14 }),
          h('span', null, t('zoteroDone'))),
        h('div', { className: 'kbr-wiz-hint' }, t('zoteroFinishedHint')),
        summary
          ? h('div', { className: 'kbr-wiz-counts' },
            h('span', null, `${t('zoteroStatsPdf')} ${Number(summary.pdfs) || 0}`),
            h('span', null, `${t('zoteroStatsAnnotations')} ${Number(summary.annotations) || 0}`),
            h('span', null, `${t('zoteroStatsCollections')} ${Number(summary.collections) || 0}`))
          : null)
      : null,
    job?.status === 'running'
      ? h('div', { className: 'kbr-wiz-hint' }, t('zoteroProgress'))
      : null);

  const footer = h('div', { className: 'kbr-wiz-foot' },
    step !== 3
      ? h(KbrButton, {
        size: 'sm', variant: 'ghost', disabled: starting,
        onClick: close,
      }, t('zoteroCancel'))
      : null,
    step === 2
      ? h(KbrButton, {
        size: 'sm', variant: 'ghost', disabled: starting,
        onClick: () => setStep(1),
      }, t('zoteroBack'))
      : null,
    step === 1
      ? h(KbrButton, {
        size: 'sm', variant: 'primary', icon: 'arrowRight', disabled: scanning || scan?.found !== true,
        onClick: () => setStep(2),
      }, t('zoteroNext'))
      : null,
    step === 2
      ? h(KbrButton, {
        size: 'sm', variant: 'primary', icon: 'download', disabled: starting,
        onClick: () => { void start(); },
      }, starting ? t('zoteroProgress') : t('zoteroStart'))
      : null,
    step === 3
      ? h(KbrButton, {
        size: 'sm', variant: 'primary',
        onClick: close,
        disabled: job?.status === 'running' && !jobError,
      }, t('zoteroClose'))
      : null);

  // 步骤切换时把焦点移进当前步骤，避免焦点留在上一步已移除的按钮上。
  kbrUseEffect(() => {
    const node = dialogRef.current;
    if (!node || typeof node.querySelector !== 'function') return;
    const body = node.querySelector('.kbr-wiz-body');
    const target = body?.querySelector('input:not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled])');
    if (target) {
      try { target.focus(); } catch { /* ignore */ }
    }
  }, [step]);

  const stepLabels = ['zoteroStep1', 'zoteroStep2', 'zoteroStep3'];
  return h('div', {
    className: 'kbr-modal',
    role: 'dialog',
    'aria-modal': 'true',
    ref: dialogRef,
    tabIndex: -1,
    onMouseDown: (event) => { if (event.target === event.currentTarget) close(); },
    onKeyDown: onWizardKeyDown,
  },
    h('div', { className: 'kbr-wiz-card' },
      h('div', { className: 'kbr-wiz-head' },
        h('div', null,
          h('div', { className: 'kbr-wiz-title' }, t('zoteroTitle')),
          h('div', { className: 'kbr-wiz-sub' }, t(stepLabels[step - 1]))),
        h(KbrIconButton, {
          icon: 'close', label: t('close'),
          disabled: job?.status === 'running' && !jobError,
          onClick: close,
        })),
      h('div', { className: 'kbr-wiz-steps' },
        stepLabels.map((label, index) => h('div', {
          key: label,
          className: `kbr-wiz-step${step === index + 1 ? ' on' : ''}${step > index + 1 ? ' done' : ''}`,
        }, h('span', null, String(index + 1)), h('em', null, t(label))))),
      h('div', { className: 'kbr-wiz-body' }, step === 1 ? step1Body : step === 2 ? step2Body : step3Body),
      footer));
}

const LIB_SORT_OPTIONS = [
  ['yearDesc', 'sortYearDesc'],
  ['yearAsc', 'sortYearAsc'],
  ['recent', 'sortRecent'],
  ['title', 'sortTitle'],
  ['author', 'sortAuthor'],
];

function LibraryPanel(props) {
  const {
    t, loadPapers, openPaper, setRead, getProgress, listShelf, toggleShelf,
    listCollections, createCollection, updateCollection, deleteCollection, assignCollections,
    scanZotero, startZoteroImport, zoteroStatus, onOpenSettings,
  } = props;
  const [papers, setPapers] = kbrUseState(null);
  // 排序/分组/每页条数是设置页的默认值；打开清单时直接用，改设置后由
  // settings-changed 事件同步，不需要重新挂载。
  const [libraryDefaults, setLibraryDefaults] = kbrUseState(readLibrarySettings);
  // 默认隐藏 AI 答案层；开关持久化，点一下就能在清单里放出来。
  const [hideAnswers, setHideAnswers] = kbrUseState(readHideAnswers);
  const [query, setQuery] = kbrUseState('');
  const [salt, setSalt] = kbrUseState(0);
  const [limit, setLimit] = kbrUseState(libraryDefaults.pageRows);
  const [loading, setLoading] = kbrUseState(true);
  const [error, setError] = kbrUseState('');
  const [toast, setToast] = kbrUseState('');
  // 核心参考架：写综述时先圈出「必须引的那几篇」。
  const [shelf, setShelf] = kbrUseState([]);
  // 集合：collections 是树，items 是 collectionId -> paperId[] 的多对多映射。
  const [collections, setCollections] = kbrUseState([]);
  const [items, setItems] = kbrUseState({});
  // 分类导航：nav 是当前视图；tagFilter 是叠在视图上的标签筛选（AND）。
  const [nav, setNav] = kbrUseState({ kind: 'smart', key: 'all' });
  const [tagFilter, setTagFilter] = kbrUseState([]);
  const [navOpen, setNavOpen] = kbrUseState(true);
  const [narrow, setNarrow] = kbrUseState(false);
  const [sortBy, setSortBy] = kbrUseState(libraryDefaults.sortBy);
  const [groupBy, setGroupBy] = kbrUseState(libraryDefaults.groupBy);
  const [expandedRows, setExpandedRows] = kbrUseState(() => new Set());
  // 刚点开的那一行在清单里保持选中高亮，切回来知道刚才读的是哪篇。
  const [openedId, setOpenedId] = kbrUseState(kbrLastOpenedPaper);
  const [collectRows, setCollectRows] = kbrUseState(() => new Set());
  const [closedFolders, setClosedFolders] = kbrUseState(() => new Set());
  const [closedCollections, setClosedCollections] = kbrUseState(() => new Set());
  const [creating, setCreating] = kbrUseState(null);
  const [renaming, setRenaming] = kbrUseState(null);
  const [confirmDelete, setConfirmDelete] = kbrUseState('');
  // Zotero 迁移向导：入口在顶栏与空态页，弹窗自己管 3 步状态。
  const [zoteroOpen, setZoteroOpen] = kbrUseState(false);
  const toastTimer = kbrUseRef(null);
  const rootRef = kbrUseRef(null);
  const userToggledNav = kbrUseRef(false);

  const notify = kbrUseCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1800);
  }, []);

  kbrUseEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  // 窄侧栏（<520px）默认收起分类导航，只留面包屑；宽侧栏默认展开。
  // 用户手动点过开关之后，不再跟窗口宽度抢。
  kbrUseEffect(() => {
    const node = rootRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver((entries) => {
      const width = Number(entries?.[0]?.contentRect?.width) || 0;
      if (width <= 0) return;
      const isNarrow = width < 520;
      setNarrow(isNarrow);
      if (!userToggledNav.current) setNavOpen(!isNarrow);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 阅读进度可能来自两处：/papers 里的 progressPage（新版 Host），
  // 或 /state 的 progress 映射（老版 Host）。后者兜底，免得换后端时清单突然没进度。
  const withProgress = (rows, map) => {
    if (!isRecord(map)) return rows;
    return rows.map((paper) => {
      const page = Number(map?.[paper.id]?.page) || 0;
      const at = Number(map?.[paper.id]?.at) || 0;
      if (Number(paper.progressPage) >= 2) return { ...paper, progressAt: paper.progressAt || at };
      return { ...paper, progressPage: page, progressAt: at };
    });
  };

  const refresh = kbrUseCallback(() => {
    setLoading(true);
    setError('');
    return Promise.resolve()
      .then(() => Promise.all([
        loadPapers(),
        typeof getProgress === 'function'
          ? Promise.resolve().then(() => getProgress()).catch(() => null)
          : Promise.resolve(null),
        typeof listShelf === 'function'
          ? Promise.resolve().then(() => listShelf()).catch(() => null)
          : Promise.resolve(null),
        typeof listCollections === 'function'
          ? Promise.resolve().then(() => listCollections()).catch(() => null)
          : Promise.resolve(null),
      ]))
      .then(([data, map, shelfData, collectionsData]) => {
        setPapers(withProgress(Array.isArray(data) ? data : [], map));
        setShelf(Array.isArray(shelfData?.shelf) ? shelfData.shelf : []);
        setCollections(Array.isArray(collectionsData?.collections) ? collectionsData.collections : []);
        setItems(isRecord(collectionsData?.items) ? collectionsData.items : {});
        assignIntentRef.current.clear();
      })
      .catch((err) => { setError(err.message || t('loadError')); setPapers((prev) => prev || []); })
      .finally(() => setLoading(false));
  }, [loadPapers, getProgress, listShelf, listCollections, t]);

  kbrUseEffect(() => { refresh(); }, [refresh]);

  // 阅读器里翻页 / 标记已读 / 星标后，清单还挂在后台时直接就地更新，
  // 切回来不用重新拉一遍 /papers。
  kbrUseEffect(() => kbrBus.on((kind, payload) => {
    if (!payload) return;
    if (kind === 'read') {
      setPapers((prev) => (prev || []).map((paper) => (
        String(paper.id) === String(payload.id) ? { ...paper, read: Boolean(payload.read) } : paper
      )));
    } else if (kind === 'progress') {
      setPapers((prev) => (prev || []).map((paper) => {
        if (String(paper.id) !== String(payload.id)) return paper;
        const at = Number(payload.at) || 0;
        const mine = Number(paper.progressAt) || 0;
        // 事件可能乱序到达：只接受更新的时间戳，避免「读到 9」被旧事件盖回 3。
        if (at && mine > at) return paper;
        return { ...paper, progressPage: Number(payload.page) || 0, progressAt: at || mine };
      }));
    } else if (kind === 'star') {
      setShelf((prev) => (payload.starred
        ? (prev.some((item) => item.paperId === payload.paperId)
          ? prev
          : [{ paperId: payload.paperId, label: '', addedAt: Date.now() }, ...prev])
        : prev.filter((item) => item.paperId !== payload.paperId)));
    }
  }), []);

  // 设置页是同一个插件里的另一个视图：它改的是默认值，清单还挂在后台，
  // 这里把新默认值接过来；「刷新文献列表」也走同一条总线。
  kbrUseEffect(() => kbrBus.on((kind) => {
    if (kind === 'settings-changed') {
      const next = readLibrarySettings();
      setLibraryDefaults(next);
      setHideAnswers(readHideAnswers());
      setSortBy(next.sortBy);
      setGroupBy(next.groupBy);
      setLimit(next.pageRows);
    } else if (kind === 'answer-layer-changed') {
      setHideAnswers(readHideAnswers());
    } else if (kind === 'library-refresh') {
      refresh();
    }
  }), [refresh]);


  const all = papers || [];
  const base = kbrUseMemo(
    () => (hideAnswers ? all.filter((paper) => !isAnswerPaper(paper)) : all),
    [all, hideAnswers],
  );

  // 文件夹树默认全部收起：19 个目录全摊开会把标签云挤出视野。
  // 点节点可以按目录过滤（含子目录），点左侧小箭头才逐层展开；
  // 每个节点右侧始终显示它子树里的论文数。
  const folderDefaultsApplied = kbrUseRef(false);
  kbrUseEffect(() => {
    if (folderDefaultsApplied.current || all.length === 0) return;
    folderDefaultsApplied.current = true;
    const tree = buildFolderTree(base);
    const closed = new Set();
    const walk = (node, depth) => {
      for (const child of node.children.values()) {
        closed.add(child.path);
        walk(child, depth + 1);
      }
    };
    walk(tree, 0);
    setClosedFolders(closed);
  }, [base.length]);

  const starredIds = kbrUseMemo(() => new Set(shelf.map((item) => item.paperId)), [shelf]);
  const paperIds = kbrUseMemo(() => new Set(base.map((paper) => paper.id)), [base]);
  const collectionsByPaper = kbrUseMemo(() => mapPaperCollections(items), [items]);
  const collectionById = kbrUseMemo(() => new Map(collections.map((item) => [item.id, item])), [collections]);

  const collectionCount = (id) => {
    const ids = Array.isArray(items[id]) ? items[id] : [];
    return ids.filter((paperId) => paperIds.has(paperId)).length;
  };

  // 智能视图计数：全部 / 在读 / 未读 / 核心 / 未分类。
  const smartCounts = kbrUseMemo(() => ({
    all: base.length,
    reading: base.filter((paper) => Number(paper.progressPage) >= 2 && !paper.read).length,
    unread: base.filter((paper) => !paper.read).length,
    starred: base.filter((paper) => starredIds.has(paper.id)).length,
    uncategorized: base.filter((paper) => (collectionsByPaper.get(paper.id) || []).length === 0).length,
  }), [base, starredIds, collectionsByPaper]);

  const tagCloud = kbrUseMemo(() => {
    const counts = new Map();
    for (const paper of base) {
      const tags = Array.isArray(paper.tags) ? paper.tags : [];
      for (const tag of tags) {
        const key = String(tag || '').trim();
        if (!key) continue;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh'))
      .slice(0, 16);
  }, [base]);

  const needle = query.trim().toLowerCase();
  const filtered = kbrUseMemo(() => {
    let rows = base;
    if (nav.kind === 'folder') {
      rows = rows.filter((paper) => {
        const dir = paperNoteDir(paper);
        return dir === nav.path || dir.startsWith(nav.path + '/');
      });
    } else if (nav.kind === 'collection') {
      rows = rows.filter((paper) => (collectionsByPaper.get(paper.id) || []).includes(nav.id));
    } else if (nav.key === 'reading') {
      rows = rows.filter((paper) => Number(paper.progressPage) >= 2 && !paper.read);
    } else if (nav.key === 'unread') {
      rows = rows.filter((paper) => !paper.read);
    } else if (nav.key === 'starred') {
      rows = rows.filter((paper) => starredIds.has(paper.id));
    } else if (nav.key === 'uncategorized') {
      rows = rows.filter((paper) => (collectionsByPaper.get(paper.id) || []).length === 0);
    }
    if (tagFilter.length) {
      rows = rows.filter((paper) => {
        const tags = Array.isArray(paper.tags) ? paper.tags : [];
        return tagFilter.every((tag) => tags.includes(tag));
      });
    }
    if (needle) {
      rows = rows.filter((paper) => {
        const haystack = [
          paper.title, paper.id, authorsText(paper.authors, 6),
          (paper.tags || []).join(' '), (paper.topic || []).join?.(' ') || paper.topic,
          paper.journal, paper.year, paper.notePath,
        ].filter(Boolean).join(' ').toLowerCase();
        return haystack.includes(needle);
      });
    }
    return rows;
  }, [base, nav, tagFilter, needle, starredIds, collectionsByPaper]);

  const sorted = kbrUseMemo(() => filtered.slice().sort(comparePapers(sortBy)), [filtered, sortBy]);
  const groups = kbrUseMemo(() => groupRows(sorted, groupBy, sortBy), [sorted, groupBy, sortBy]);

  // 600+ 篇的库里一次铺满会卡；分批渲染，「显示更多」继续往下加。
  const navKey = nav.kind + ':' + (nav.key || nav.id || nav.path || '') + '|' + tagFilter.join(',');
  kbrUseEffect(() => { setLimit(PAGE_ROWS); }, [needle, navKey]);
  const visible = sorted.slice(0, limit);
  const visibleGroups = groupBy === 'none' ? [{ key: 'all', label: '', rows: visible }] : (() => {
    // 只对可见部分重新分组：limit 截的是排序后的扁平序，分组要跟着截断后的集合走。
    const visibleSet = new Set(visible.map((paper) => paper.id));
    return groups.map((group) => ({ ...group, rows: group.rows.filter((paper) => visibleSet.has(paper.id)) }))
      .filter((group) => group.rows.length > 0);
  })();
  const pick = kbrUseMemo(() => todayPick(base, salt), [base, salt]);

  const toggleRead = (paper) => {
    const next = !paper.read;
    setRead(paper.id, next)
      .then(() => {
        setPapers((prev) => (prev || []).map((item) => (item.id === paper.id ? { ...item, read: next } : item)));
        notify(next ? t('readToast') : t('unreadToast'));
      })
      .catch((err) => setError(err.message || t('loadError')));
  };

  const toggleStar = (paper) => {
    if (typeof toggleShelf !== 'function') return;
    const next = !starredIds.has(paper.id);
    toggleShelf(paper.id, next)
      .then(() => {
        setShelf((prev) => (next
          ? [{ paperId: paper.id, label: '', addedAt: Date.now() }, ...prev.filter((item) => item.paperId !== paper.id)]
          : prev.filter((item) => item.paperId !== paper.id)));
        notify(next ? t('starToast') : t('unstarToast'));
      })
      .catch((err) => setError(err.message || t('loadError')));
  };

  const toggleTag = (tag) => {
    setTagFilter((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : prev.concat([tag])));
  };

  const toggleSetValue = (setter, key) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleAnswers = () => {
    setHideAnswers((value) => {
      const next = !value;
      writeHideAnswers(next);
      return next;
    });
  };

  const pickNav = (next) => {
    setNav(next);
    setLimit(libraryDefaults.pageRows);
    if (narrow) setNavOpen(false);
  };

  const pickSmart = (key) => pickNav({ kind: 'smart', key });
  const pickFolder = (path) => pickNav({ kind: 'folder', path });
  const pickCollection = (id) => pickNav({ kind: 'collection', id });

  const resetFilters = () => {
    setNav({ kind: 'smart', key: 'all' });
    setTagFilter([]);
    setQuery('');
  };

  const toggleNav = () => {
    userToggledNav.current = true;
    setNavOpen((value) => !value);
  };

  // —— 集合 CRUD：先乐观更新本地树，失败由 notify 提示并重拉一次。
  const startCreate = (parentId) => {
    setCreating({ parentId: parentId || null, value: '' });
    setRenaming(null);
    setConfirmDelete('');
  };
  const startCreateRoot = () => startCreate(nav.kind === 'collection' ? nav.id : null);

  const createBusyRef = kbrUseRef(false);
  const commitCreate = () => {
    if (createBusyRef.current || !creating || typeof createCollection !== 'function') return;
    const name = String(creating.value || '').trim();
    if (!name) { setCreating(null); return; }
    createBusyRef.current = true;
    createCollection({ name, parentId: creating.parentId || undefined })
      .then((saved) => {
        if (!saved || !saved.id) { setCreating(null); return; }
        setCollections((prev) => prev.concat([saved]));
        if (saved.parentId) setClosedCollections((prev) => { const next = new Set(prev); next.delete(saved.parentId); return next; });
        if (creating.parentId) pickCollection(saved.parentId);
        setCreating(null);
        notify(t('collectionCreated'));
      })
      .catch((err) => notify(err.message || t('loadError')))
      .finally(() => { createBusyRef.current = false; });
  };

  const commitRename = () => {
    if (!renaming || typeof updateCollection !== 'function') return;
    const name = String(renaming.value || '').trim();
    if (!name) { setRenaming(null); return; }
    updateCollection(renaming.id, { name })
      .then((saved) => {
        setCollections((prev) => prev.map((item) => (item.id === renaming.id ? { ...item, name: (saved && saved.name) || name } : item)));
        setRenaming(null);
        notify(t('collectionRenamed'));
      })
      .catch((err) => notify(err.message || t('loadError')));
  };

  const removeCollection = (id) => {
    if (typeof deleteCollection !== 'function') return;
    deleteCollection(id)
      .then((result) => {
        const deleted = new Set(Array.isArray(result?.deletedIds) ? result.deletedIds : [id]);
        setCollections((prev) => prev.filter((item) => !deleted.has(item.id)));
        setItems((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(next)) if (deleted.has(key)) delete next[key];
          return next;
        });
        setConfirmDelete('');
        if (nav.kind === 'collection' && deleted.has(nav.id)) setNav({ kind: 'smart', key: 'all' });
        notify(t('collectionDeleted'));
      })
      .catch((err) => notify(err.message || t('loadError')));
  };

  // —— 归类：Host 接口是全量替换；本地先把「意图」记下来，再按论文串行提交。
  // 快速连点两个勾选框时，两次请求若并发，后完成的响应可能用旧数组覆盖另一个；
  // 串行链保证服务端最终状态 = 用户最后一次看到的状态。
  const assignIntentRef = kbrUseRef(new Map());
  const assignChainRef = kbrUseRef(new Map());

  const applyPaperCollections = (prev, paperId, collectionIds) => {
    const next = { ...prev };
    for (const key of Object.keys(next)) {
      if (!Array.isArray(next[key])) continue;
      next[key] = next[key].filter((id) => id !== paperId);
      if (next[key].length === 0) delete next[key];
    }
    for (const id of collectionIds) next[id] = (next[id] || []).concat([paperId]);
    return next;
  };

  const queueAssign = (paper, collectionIds) => {
    if (typeof assignCollections !== 'function') return;
    const paperId = paper.id;
    const ids = Array.from(new Set(collectionIds));
    assignIntentRef.current.set(paperId, ids);
    setItems((prev) => applyPaperCollections(prev, paperId, ids));
    const previous = assignChainRef.current.get(paperId) || Promise.resolve();
    const job = previous.catch(() => {}).then(() => assignCollections(paperId, ids)).then((result) => {
      const savedIds = Array.isArray(result?.collectionIds) ? result.collectionIds : ids;
      assignIntentRef.current.set(paperId, savedIds);
      setItems((prev) => applyPaperCollections(prev, paperId, savedIds));
      notify(t('assignedToast'));
    }).catch((err) => {
      notify(err.message || t('loadError'));
      // 失败后以服务端为准，避免乐观更新留下与实际不一致的勾选。
      if (assignChainRef.current.get(paperId) === job) refresh();
    });
    assignChainRef.current.set(paperId, job);
    job.finally(() => {
      if (assignChainRef.current.get(paperId) === job) {
        assignChainRef.current.delete(paperId);
        assignIntentRef.current.delete(paperId);
      }
    });
  };

  const toggleAssign = (paper, collectionId) => {
    const current = assignIntentRef.current.get(paper.id) || collectionsByPaper.get(paper.id) || [];
    const next = current.includes(collectionId)
      ? current.filter((id) => id !== collectionId)
      : current.concat([collectionId]);
    queueAssign(paper, next);
  };

  const assignCreateRef = kbrUseRef(new Set());
  const createInAssign = (paper, name) => {
    if (typeof createCollection !== 'function') return;
    const value = String(name || '').trim();
    if (!value || assignCreateRef.current.has(paper.id)) return;
    assignCreateRef.current.add(paper.id);
    createCollection({ name: value })
      .then((saved) => {
        if (!saved || !saved.id) return;
        setCollections((prev) => prev.concat([saved]));
        const latest = assignIntentRef.current.get(paper.id) || collectionsByPaper.get(paper.id) || [];
        queueAssign(paper, latest.includes(saved.id) ? latest : latest.concat([saved.id]));
      })
      .catch((err) => notify(err.message || t('loadError')))
      .finally(() => { assignCreateRef.current.delete(paper.id); });
  };

  const collectionTreeProps = {
    t,
    collections,
    items,
    selectedId: nav.kind === 'collection' ? nav.id : '',
    closedCollections,
    onToggleCollection: (id) => toggleSetValue(setClosedCollections, id),
    onPick: pickCollection,
    renaming,
    creating,
    confirmDelete,
    onStartRename: (node) => { setRenaming({ id: node.id, value: node.name }); setCreating(null); setConfirmDelete(''); },
    onRenameChange: (value) => setRenaming((prev) => (prev ? { ...prev, value } : prev)),
    onRenameCommit: commitRename,
    onRenameCancel: () => setRenaming(null),
    onStartDelete: (id) => { setConfirmDelete(id); setRenaming(null); },
    onDeleteConfirm: removeCollection,
    onDeleteCancel: () => setConfirmDelete(''),
    onStartCreate: startCreate,
    onCreateChange: (value) => setCreating((prev) => (prev ? { ...prev, value } : prev)),
    onCreateCommit: commitCreate,
    onCreateCancel: () => setCreating(null),
    onCreateChild: (parentId) => startCreate(parentId),
  };

  const openPaperFromList = (paperId, page, paperTitle) => {
    kbrLastOpenedPaper = String(paperId);
    setOpenedId(kbrLastOpenedPaper);
    openPaper(paperId, page, paperTitle);
  };
  // 今日推荐只推有正文的件：题录级（只有题名+摘要）读不了，不占这个位置。
  const showToday = nav.kind === 'smart' && nav.key === 'all' && !needle && tagFilter.length === 0 && pick && !loading;
  const searching = Boolean(needle);

  const emptyNode = (() => {
    if (searching) return h(KbrEmpty, { icon: 'search', title: t('noPapers'), hint: t('noMatchHint') });
    if (nav.kind === 'collection') return h(KbrEmpty, { icon: 'collection', title: t('navNoCollectionMatch'), hint: t('collectionHint') });
    if (nav.kind === 'folder') return h(KbrEmpty, { icon: 'folder', title: t('navNoFolderMatch'), hint: t('groupNoneDir') });
    if (tagFilter.length) return h(KbrEmpty, { icon: 'tag', title: t('noPapers'), hint: t('noMatchHint') });
    if (nav.key === 'uncategorized') return h(KbrEmpty, { icon: 'folder', title: t('navUncategorized'), hint: t('uncategorizedHint') });
    if (hideAnswers && base.length === 0 && all.some((paper) => isAnswerPaper(paper))) {
      return h(KbrEmpty, { icon: 'layers', title: t('answersHiddenTitle'), hint: t('answersHiddenHint') });
    }
    return h(KbrEmpty, { icon: 'book', title: t('emptyTitle'), hint: t('emptyHint') });
  })();

  return h('div', {
    className: `kbr-root kbr-lib${narrow ? ' narrow' : ' wide'}`,
    ref: rootRef,
  },
    h('div', { className: 'kbr-lib-head' },
      h(LibraryToolbar, { t, value: query, onChange: setQuery }),
      h('div', { className: 'kbr-lib-top' },
        h('button', {
          type: 'button',
          className: `kbr-lib-navbtn${navOpen ? ' on' : ''}`,
          title: navOpen ? t('navCollapse') : t('navExpand'),
          'aria-expanded': navOpen,
          onClick: toggleNav,
        },
          h(Icon, { name: 'layers', size: 12 }),
          h('span', null, t('navCategory')),
          h(Icon, { name: 'chevronDown', size: 11, className: 'kbr-chev' })),
        h(LibBreadcrumb, {
          t, nav, collections, tagFilter, count: filtered.length,
          onHome: resetFilters, onPickFolder: pickFolder, onPickCollection: pickCollection, onPickSmart: pickSmart,
        }),
        onOpenSettings
          ? h('div', { className: 'kbr-lib-actions' },
            h(KbrIconButton, {
              icon: 'sliders',
              label: t('settingsOpen'),
              onClick: onOpenSettings,
            }))
          : null)),
    navOpen
      ? h('div', { className: 'kbr-nav' },
        h(NavSection, { title: t('navCategory'), className: 'kbr-nav-sec-smart' },
          LIB_SMART_VIEWS.map((view) => h(NavRow, {
            key: view.key,
            icon: view.icon,
            label: t(view.labelKey),
            count: smartCounts[view.key] || 0,
            active: nav.kind === 'smart' && nav.key === view.key,
            onClick: () => pickSmart(view.key),
          }))),
        h(NavSection, {
          title: t('navCollections'),
          className: 'kbr-nav-sec-collections',
          action: h('button', {
            type: 'button', className: 'kbr-nav-secact', title: t('collectionNew'), 'aria-label': t('collectionNew'),
            onClick: startCreateRoot,
          }, h(Icon, { name: 'plus', size: 12 })),
        }, h(CollectionTree, collectionTreeProps)),
        h(NavSection, { title: t('navFolders'), className: 'kbr-nav-sec-folders' },
          h(FolderTree, {
            t, papers: base,
            selectedPath: nav.kind === 'folder' ? nav.path : '',
            closedFolders,
            onToggleFolder: (path) => toggleSetValue(setClosedFolders, path),
            onPickFolder: pickFolder,
          })),
        h(NavSection, { title: t('navTags'), className: 'kbr-nav-sec-tags' },
          h(TagCloud, { t, tags: tagCloud, selected: tagFilter, onToggle: toggleTag, onClear: () => setTagFilter([]) })))
      : null,
    showToday ? h(TodayCard, {
      t, paper: pick, onOpen: openPaperFromList, onShuffle: () => setSalt((value) => value + 1),
    }) : null,
    error
      ? h('div', { className: 'kbr-errorbar' },
        h(KbrError, null, error),
        h(KbrButton, { size: 'sm', icon: 'refresh', onClick: refresh }, t('retry')))
      : null,
    h('div', { className: 'kbr-listbar' },
      h('select', {
        className: 'kbr-sortsel',
        value: sortBy,
        title: t('sortLabel'),
        'aria-label': t('sortLabel'),
        onChange: (event) => setSortBy(event.target.value),
      }, LIB_SORT_OPTIONS.map(([key, labelKey]) => h('option', { key, value: key }, t(labelKey)))),
      h('button', {
        type: 'button',
        className: 'kbr-groupbtn',
        title: `${t('groupLabel')}: ${t(groupModeLabelKey(groupBy))}`,
        onClick: () => setGroupBy(nextGroupMode(groupBy)),
      },
        h(Icon, { name: 'grid', size: 11 }),
        h('span', null, t(groupModeLabelKey(groupBy)))),
      tagFilter.length
        ? h('button', {
          type: 'button',
          className: 'kbr-tagclear',
          title: t('tagFilterClear'),
          onClick: () => setTagFilter([]),
        }, `${t('tagFilterActive')} ${tagFilter.length} ×`)
        : null),
    loading && all.length === 0
      ? h('div', { className: 'kbr-scroll' }, h(KbrSkeleton, { rows: 7 }))
      : h('div', { className: 'kbr-scroll' },
        visible.length === 0
          ? h('div', { className: 'kbr-emptywrap' },
            emptyNode,
            all.length === 0 && !loading
              ? h(KbrButton, {
                size: 'sm', icon: 'download', onClick: () => setZoteroOpen(true),
              }, t('zoteroImport'))
              : (hideAnswers && base.length === 0
                ? h(KbrButton, { size: 'sm', icon: 'eye', onClick: toggleAnswers }, t('answersShow'))
                : null))
          : visibleGroups.map((group) => h('div', { key: group.key, className: 'kbr-group-wrap' },
            group.label
              ? h('div', { className: 'kbr-group' },
                h('span', null, group.label),
                h('span', { className: 'kbr-group-n' }, String(group.rows.length)))
              : null,
            group.rows.map((paper) => h(LibraryRow, {
              key: paper.id,
              t,
              paper,
              items,
              collections,
              collectionIds: collectionsByPaper.get(paper.id) || [],
              starred: starredIds.has(paper.id),
              expanded: expandedRows.has(paper.id),
              collecting: collectRows.has(paper.id),
              selected: openedId === paper.id,
              tagFilter,
              onOpen: openPaperFromList,
              onToggleRead: toggleRead,
              onToggleStar: toggleStar,
              onToggleTag: toggleTag,
              onTogglePreview: (id) => toggleSetValue(setExpandedRows, id),
              onToggleCollect: (id) => toggleSetValue(setCollectRows, id),
              onAssignToggle: toggleAssign,
              onCreateCollection: (name) => createInAssign(paper, name),
            })))),
        sorted.length > visible.length
          ? h('div', { className: 'kbr-more' },
            h('span', null, `${t('shownOf')}${visible.length} / ${sorted.length}`),
            h(KbrButton, { size: 'sm', icon: 'chevronDown', onClick: () => setLimit((value) => value + PAGE_ROWS) },
              t('showMore')))
          : null),
    zoteroOpen
      ? h(ZoteroImportWizard, {
        t,
        scanZotero,
        startZoteroImport,
        zoteroStatus,
        onClose: () => setZoteroOpen(false),
        onImported: () => {
          refresh();
          notify(t('zoteroDone'));
        },
      })
      : null,
    toast ? h('div', { className: 'kbr-toast' }, h(Icon, { name: 'check', size: 12 }), h('span', null, toast)) : null);
}

    // ===== parts/21-acquire.js ===============================================
// ===========================================================================
// 21-acquire — 「文献搜索」视图：检索 → 待取件 → 取件/验真 → 入库。
//
// 这个插件定位是**文献管理器**，而管理器最要紧的入口是「把文献弄进来」。以前这条
// 链路完全在插件外面：候选池是库外脚本生成，取件靠手工敲 scansci-pdf，验真靠人
// 眼看。这一栏补的就是这条缝。
//
// 三条界面纪律：
// 1. 取件结果**只信验真**：scansci 的 exit code / summary 计数都不算证据，假 PDF
//    （拦截页写成的 .pdf）必须红标并且挡住入库。
// 2. 判重命中就挡：库内已有（same）时不给生成骨架，姊妹研究（sibling）只提示。
// 3. 骨架不写数值：正文里每个要核的地方都是 `_（待核）_`，落不落盘由人。
// ===========================================================================

const ACQ_TAB = { key: 'acquire', labelKey: 'acqTab' };

// 验真结论 → 徽标文案与色调。ok 绿、suspect 黄、fake/missing 红。
const ACQ_VERDICT = {
  ok: { labelKey: 'acqVerifierOk', tone: 'ok' },
  suspect: { labelKey: 'acqVerifierSuspect', tone: 'warn' },
  fake: { labelKey: 'acqVerifierFake', tone: 'bad' },
  missing: { labelKey: 'acqVerifierMissing', tone: 'bad' },
  pending: { labelKey: 'acqVerifierPending', tone: 'idle' },
};

function AcqBadge({ t, verdict }) {
  const meta = ACQ_VERDICT[verdict] || ACQ_VERDICT.pending;
  return h('span', { className: `kbr-acq-badge ${meta.tone}` }, t(meta.labelKey));
}

function acqItemKey(item) {
  return String(item?.doi || item?.title || '');
}

/** 检索视图：检索式 + 源多选 + 结果表。 */
function AcqSearchPane({ t, face, onQueued }) {
  const [query, setQuery] = kbrUseState('');
  // 默认只开 scansci（多源聚合，国内网络下也能通）；Crossref/OpenAlex 在墙内常连不上，
  // 由用户按需勾上，失败也只丢那一个源。
  const [sources, setSources] = kbrUseState(['scansci']);
  const [meta, setMeta] = kbrUseState(null);
  const [busy, setBusy] = kbrUseState(false);
  const [error, setError] = kbrUseState('');
  const [results, setResults] = kbrUseState([]);
  const [errors, setErrors] = kbrUseState([]);

  kbrUseEffect(() => {
    let alive = true;
    face.acquireMeta()
      .then((next) => { if (alive) setMeta(next); })
      .catch(() => { if (alive) setMeta(null); });
    return () => { alive = false; };
  }, []);

  const toggleSource = (id) => {
    setSources((prev) => (prev.indexOf(id) === -1 ? prev.concat([id]) : prev.filter((item) => item !== id)));
  };

  const run = () => {
    if (busy) return;
    const needle = query.trim();
    if (!needle) { setError(t('acqQueryEmpty')); return; }
    setBusy(true);
    setError('');
    face.acquireSearch({ query: needle, sources, limit: 30 })
      .then((data) => {
        setResults(Array.isArray(data?.results) ? data.results : []);
        setErrors(Array.isArray(data?.errors) ? data.errors : []);
      })
      .catch((err) => { setError(String(err?.message || err)); setResults([]); })
      .finally(() => setBusy(false));
  };

  const queue = (item) => {
    face.acquireQueue([{
      doi: item.doi, title: item.title, authors: (item.authors || []).join('; '),
      year: item.year || '', journal: item.journal || '', source: item.source || '', url: item.url || '',
    }])
      .then(() => { if (onQueued) onQueued(); })
      .catch((err) => setError(String(err?.message || err)));
  };

  const sourceOptions = (meta?.sources || []).length
    ? meta.sources
    : [{ id: 'crossref', label: 'Crossref', available: true }, { id: 'openalex', label: 'OpenAlex', available: true }];

  return h('div', { className: 'kbr-acq-pane' },
    h('div', { className: 'kbr-acq-searchrow' },
      h('input', {
        className: 'kbr-input',
        type: 'text',
        value: query,
        placeholder: t('acqQueryPlaceholder'),
        spellCheck: false,
        'aria-label': t('acqQueryPlaceholder'),
        onChange: (event) => setQuery(event.target.value),
        onKeyDown: (event) => { if (event.key === 'Enter') run(); },
      }),
      h(KbrButton, { icon: 'search', onClick: run, disabled: busy }, busy ? t('acqSearching') : t('acqSearchGo'))),
    h('div', { className: 'kbr-acq-sources' },
      sourceOptions.map((source) => {
        const disabled = source.available === false;
        return h('button', {
          key: source.id,
          type: 'button',
          className: 'kbr-acq-chip' + (sources.indexOf(source.id) !== -1 ? ' on' : '') + (disabled ? ' off' : ''),
          title: source.note || source.label,
          disabled,
          onClick: () => toggleSource(source.id),
        }, source.label);
      })),
    error ? h('div', { className: 'kbr-acq-note bad' }, error) : null,
    errors.length ? h('div', { className: 'kbr-acq-note' }, errors.map((item) => `${item.source}: ${item.error}`).join('；')) : null,
    results.length
      ? h('div', { className: 'kbr-acq-list' }, results.map((item) => h('div', { className: 'kbr-acq-row', key: acqItemKey(item) },
        h('div', { className: 'kbr-acq-main' },
          h('div', { className: 'kbr-acq-title', title: item.title }, item.title),
          h('div', { className: 'kbr-acq-meta' },
            [item.year || '', authorsText(item.authors, 2), item.journal || '', item.source || '']
              .filter(Boolean).join(' · '))),
        h(KbrButton, { size: 'sm', icon: 'plus', onClick: () => queue(item) }, t('acqQueue')))))
      : (busy ? null : h(KbrEmpty, { icon: 'search', title: t('acqSearchEmptyTitle'), hint: t('acqSearchEmptyHint') })),
    meta && meta.scansci && !meta.scansci.available
      ? h('div', { className: 'kbr-acq-note' }, meta.scansci.hint)
      : null);
}

/** 待取件 / 已取件：队列 + 开始取件 + 验真徽标。 */
function AcqQueuePane({ t, face, refreshKey, onChanged }) {
  const [queue, setQueue] = kbrUseState([]);
  const [poolInfo, setPoolInfo] = kbrUseState(null);
  const [job, setJob] = kbrUseState(null);
  const [error, setError] = kbrUseState('');
  const [tick, setTick] = kbrUseState(0);

  kbrUseEffect(() => {
    let alive = true;
    face.acquirePool()
      .then((data) => { if (alive) { setQueue(Array.isArray(data?.queue) ? data.queue : []); setPoolInfo(data || null); } })
      .catch((err) => { if (alive) setError(String(err?.message || err)); });
    return () => { alive = false; };
  }, [refreshKey]);

  // 任务轮询：取件是几十秒到几分钟的事，用 800ms 轮询更稳（SSE 在 Host 侧没有先例）。
  kbrUseEffect(() => {
    if (!job || job.status !== 'running') return undefined;
    const timer = setTimeout(() => {
      face.acquireFetchStatus(job.jobId).then((next) => setJob(next)).catch(() => {});
    }, 800);
    return () => clearTimeout(timer);
  }, [job, tick]);

  const startFetch = () => {
    const items = queue.map((item) => ({ doi: item.doi, title: item.title })).filter((item) => item.doi || item.title);
    if (!items.length) { setError(t('acqQueueEmpty')); return; }
    setError('');
    face.acquireFetch(items)
      .then((data) => {
        if (data?.jobId) setJob({ jobId: data.jobId, status: 'running', results: [] });
        if (data?.error) setError(data.error);
      })
      .catch((err) => setError(String(err?.message || err)));
  };

  kbrUseEffect(() => {
    if (job && job.status !== 'running') {
      const timer = setTimeout(() => setTick((value) => value + 1), 50);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [job?.status]);

  const verdictByKey = new Map();
  for (const item of (job?.results || [])) verdictByKey.set(acqItemKey(item), item);

  return h('div', { className: 'kbr-acq-pane' },
    h('div', { className: 'kbr-acq-headrow' },
      h('span', { className: 'kbr-acq-count' }, `${t('acqQueueCount')} ${queue.length}`),
      queue.length ? h(KbrButton, { size: 'sm', icon: 'download', onClick: startFetch, disabled: job?.status === 'running' },
        job?.status === 'running' ? t('acqFetching') : t('acqFetchStart')) : null),
    error ? h('div', { className: 'kbr-acq-note bad' }, error) : null,
    job ? h('div', { className: 'kbr-acq-note' },
      `${job.status === 'running' ? t('acqFetchRunning') : t('acqFetchDone')} · ok ${job.ok || 0} / ${t('acqVerifierSuspect')} ${job.suspect || 0} / ${t('acqVerifierFake')} ${job.fake || 0}`)
      : null,
    job && job.log && job.log.length
      ? h('details', { className: 'kbr-acq-log' },
        h('summary', null, t('acqFetchLog')),
        h('pre', null, job.log.join('\n')))
      : null,
    queue.length
      ? h('div', { className: 'kbr-acq-list' }, queue.map((item) => {
        const verified = verdictByKey.get(acqItemKey(item));
        return h('div', { className: 'kbr-acq-row', key: acqItemKey(item) },
          h('div', { className: 'kbr-acq-main' },
            h('div', { className: 'kbr-acq-title', title: item.title }, item.title || item.doi),
            h('div', { className: 'kbr-acq-meta' },
              [item.year || '', item.journal || '', item.source || '', item.doi || ''].filter(Boolean).join(' · '))),
          verified ? h(AcqBadge, { t, verdict: verified.verdict }) : null);
      }))
      : h(KbrEmpty, { icon: 'layers', title: t('acqQueueEmptyTitle'), hint: t('acqQueueEmptyHint') }),
    poolInfo && poolInfo.externalTotal
      ? h('div', { className: 'kbr-acq-note' }, `${t('acqExternalPool')} ${poolInfo.externalTotal}`)
      : null);
}

/** 入库：判重 → 生成骨架 → 复制。 */
function AcqImportPane({ t, face }) {
  const [doi, setDoi] = kbrUseState('');
  const [title, setTitle] = kbrUseState('');
  const [year, setYear] = kbrUseState('');
  const [busy, setBusy] = kbrUseState(false);
  const [error, setError] = kbrUseState('');
  const [dup, setDup] = kbrUseState(null);
  const [draft, setDraft] = kbrUseState(null);
  const [copied, setCopied] = kbrUseState(false);

  const check = () => {
    if (!doi.trim() && !title.trim()) { setError(t('acqNeedDoiOrTitle')); return; }
    setBusy(true);
    setError('');
    setCopied(false);
    setDraft(null);
    face.acquireDupCheck({ doi: doi.trim(), title: title.trim(), year: Number(year) || undefined })
      .then((data) => setDup((data?.results || [])[0] || null))
      .catch((err) => setError(String(err?.message || err)))
      .finally(() => setBusy(false));
  };

  const generate = () => {
    setBusy(true);
    setError('');
    face.acquireDraft({
      candidate: {
        doi: doi.trim(), title: title.trim(), year: Number(year) || undefined,
      },
    })
      .then((data) => { setDraft(data || null); if (data?.duplicate) setDup(data.duplicate); })
      .catch((err) => setError(String(err?.message || err)))
      .finally(() => setBusy(false));
  };

  const copy = () => {
    if (!draft?.markdown) return;
    const done = () => setCopied(true);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(draft.markdown).then(done).catch(() => setCopied(false));
    }
  };

  const blocked = dup && dup.verdict === 'same';

  return h('div', { className: 'kbr-acq-pane' },
    h('input', {
      className: 'kbr-input', type: 'text', value: doi, spellCheck: false,
      placeholder: t('acqDoiPlaceholder'), 'aria-label': t('acqDoiPlaceholder'),
      onChange: (event) => setDoi(event.target.value),
    }),
    h('input', {
      className: 'kbr-input', type: 'text', value: title, spellCheck: false,
      placeholder: t('acqTitlePlaceholder'), 'aria-label': t('acqTitlePlaceholder'),
      onChange: (event) => setTitle(event.target.value),
    }),
    h('input', {
      className: 'kbr-input', type: 'text', value: year, spellCheck: false, inputMode: 'numeric',
      placeholder: t('acqYearPlaceholder'), 'aria-label': t('acqYearPlaceholder'),
      onChange: (event) => setYear(event.target.value.replace(/[^\d]/g, '').slice(0, 4)),
    }),
    h('div', { className: 'kbr-acq-actions' },
      h(KbrButton, { icon: 'layers', onClick: check, disabled: busy }, t('acqDupCheck')),
      h(KbrButton, { icon: 'copy', onClick: generate, disabled: busy || Boolean(blocked) }, t('acqDraft'))),
    error ? h('div', { className: 'kbr-acq-note bad' }, error) : null,
    dup
      ? h('div', { className: 'kbr-acq-note ' + (dup.verdict === 'same' ? 'bad' : dup.verdict === 'sibling' ? 'warn' : 'ok') },
        `${t('acqDupResult')}：${dup.verdict === 'same' ? t('acqDupSame') : dup.verdict === 'sibling' ? t('acqDupSibling') : dup.verdict === 'manual' ? t('acqDupManual') : t('acqDupDifferent')}`
        + (dup.matches && dup.matches.length ? `（${dup.matches.map((item) => item.id).join(', ')}）` : ''),
        dup.evidence ? h('div', { className: 'kbr-acq-evidence' }, dup.evidence) : null)
      : null,
    draft
      ? h('div', { className: 'kbr-acq-draft' },
        h('div', { className: 'kbr-acq-draft-head' },
          h('code', null, draft.id),
          h(KbrButton, { size: 'sm', icon: 'copy', onClick: copy }, copied ? t('acqCopied') : t('acqCopy'))),
        draft.unknown && draft.unknown.length
          ? h('div', { className: 'kbr-acq-note warn' }, `${t('acqDraftUnknown')}：${draft.unknown.join(' / ')}`)
          : null,
        h('pre', { className: 'kbr-acq-draft-body' }, draft.markdown))
      : null);
}

function AcquirePanel(props) {
  const { t } = props;
  const face = props.face || props;
  const [tab, setTab] = kbrUseState('search');
  const [refreshKey, setRefreshKey] = kbrUseState(0);
  return h('div', { className: 'kbr-acq' },
    h('div', { className: 'kbr-rv-head' },
      h('div', { className: 'kbr-rv-tabs', role: 'tablist' },
        [['search', 'acqTabSearch'], ['queue', 'acqTabQueue'], ['import', 'acqTabImport']].map(([key, labelKey]) => h('button', {
          key,
          type: 'button',
          role: 'tab',
          'aria-selected': tab === key,
          className: 'kbr-rv-tab' + (tab === key ? ' on' : ''),
          onClick: () => setTab(key),
        }, t(labelKey))))),
    h('div', { className: 'kbr-acq-body' },
      tab === 'search' ? h(AcqSearchPane, { t, face, onQueued: () => setRefreshKey((value) => value + 1) }) : null,
      tab === 'queue' ? h(AcqQueuePane, { t, face, refreshKey }) : null,
      tab === 'import' ? h(AcqImportPane, { t, face }) : null));
}

    // ===== parts/30-guide.js =================================================
// ===========================================================================
// 30-guide — 折叠式 AI 带读卡片：四段式（讲什么/方法/结论/局限）+ 库内关联。
// 默认收起成一行（图标 + 标题 + 摘要），点开才铺四段式正文。
// 收起是有意的：阅读时正文才是主角，带读是「按需查阅」。
// ===========================================================================

const GUIDE_ROWS = [
  ['guideWhat', 'what'],
  ['guideMethod', 'method'],
  ['guideFindings', 'findings'],
  ['guideLimits', 'limits'],
];

function GuideCard({ t, id, guide, guideLoading, generateGuide, openPaper }) {
  const card = guide?.card;
  const hasCard = Boolean(card && (card.what || card.method || card.findings || card.limits));
  const loading = Boolean(guideLoading);
  const related = Array.isArray(guide?.related) ? guide.related : [];
  const [open, setOpen] = kbrUseState(false);

  const teaser = loading
    ? t('generating')
    : (hasCard ? truncate(card.what || card.findings || '', 64) : t('guideEmpty'));

  const header = h('button', {
    key: 'head',
    type: 'button',
    className: `kbr-guide-head${open ? ' open' : ''}`,
    onClick: () => setOpen((value) => !value),
    'aria-expanded': open,
  },
    h(Icon, { name: 'sparkles', size: 13 }),
    h('span', { className: 'kbr-guide-name' }, t('guideTitle')),
    guide?.fromCache ? h('span', { className: 'kbr-pill' }, t('guideCached')) : null,
    h('span', { className: 'kbr-guide-teaser' }, teaser),
    h(Icon, { name: 'chevronDown', size: 13, className: `kbr-caret${open ? ' up' : ''}` }));

  if (!open) return h('div', { className: 'kbr-guide' }, header);

  const facts = loading
    ? h(KbrSkeleton, { rows: 3 })
    : (hasCard
      ? h('div', { className: 'kbr-facts' },
        GUIDE_ROWS.map(([labelKey, field]) => {
          const value = card[field];
          if (!value) return null;
          return h('div', { className: 'kbr-fact', key: field },
            h('div', { className: 'kbr-fact-k' }, t(labelKey)),
            h('div', { className: 'kbr-fact-v' }, String(value)));
        }).filter(Boolean))
      : (guide?.failed
        ? h('div', { className: 'kbr-guide-error' },
          h('div', { className: 'kbr-guide-error-t' }, t('guideFailed')),
          guide?.error?.message
            ? h('div', { className: 'kbr-guide-error-msg' }, String(guide.error.message))
            : null,
          guide?.error?.code
            ? h('div', { className: 'kbr-guide-error-code' }, String(guide.error.code))
            : null,
          h(KbrButton, {
            size: 'sm', icon: 'refresh', variant: 'ghost',
            onClick: () => generateGuide(id, hasCard),
          }, t('guideRetry')))
        : h('div', { className: 'kbr-fact-v kbr-fact-empty' },
          !guide?.aiAvailable && guide
            ? [
              h('div', { key: 'noai' }, t('guideNoAi')),
              guide?.reason?.lastError?.message
                ? h('div', { key: 'why', className: 'kbr-guide-error-msg' }, String(guide.reason.lastError.message))
                : null,
              guide?.reason?.provider
                ? h('div', { key: 'route', className: 'kbr-guide-error-code' },
                  `${guide.reason.provider}/${guide.reason.model || '?'}`)
                : null,
            ]
            : t('guideEmpty'))));

  const relatedBlock = related.length === 0 ? null : h('div', { className: 'kbr-related' },
    h('div', { className: 'kbr-related-label' }, t('guideRelated')),
    h('div', { className: 'kbr-chips' },
      related.slice(0, 8).map((entry, index) => {
        const rid = typeof entry === 'string' ? entry : entry?.id;
        const label = typeof entry === 'string' ? entry : (entry?.title || entry?.id || '');
        if (!rid) return null;
        return h('button', {
          key: `${rid}-${index}`,
          type: 'button',
          className: 'kbr-chip',
          title: label,
          onClick: () => openPaper(rid, 1, label),
        }, truncate(label, 26));
      }).filter(Boolean)));

  return h('div', { className: 'kbr-guide' },
    header,
    h('div', { className: 'kbr-guide-body' },
      facts,
      relatedBlock,
      h('div', { className: 'kbr-guide-foot' },
        h(KbrButton, {
          size: 'sm',
          icon: hasCard ? 'refresh' : 'sparkles',
          disabled: loading,
          onClick: () => generateGuide(id, hasCard),
        }, loading ? t('generating') : (hasCard ? t('guideRegenerate') : t('guideGenerate'))),
        h(KbrButton, { size: 'sm', variant: 'ghost', icon: 'chevronDown', onClick: () => setOpen(false) },
          t('closeDrawer')))));
}

    // ===== parts/35-review.js ================================================
// ===========================================================================
// 35-review — 「综述工作面」右侧栏 tab。
//
// 读综述真正卡住的不是「没生成」，是：那句话到底在哪一页、几十篇论文怎么摆成
// 一张可比的表、读的时候想到的东西记在哪。所以这一栏只做两件事：
//   检索 —— 全库逐页找那句话；矩阵 —— 把一堆论文摆成可比的一张表；
//   笔记 —— 读的时候顺手记一句，以后按主题找回。
//
// 三个子面板共用一条状态：当前选中的论文 ids（检索点开一篇 / 矩阵勾一行都会
// 进选区）。笔记面板另有一条刷新键，从阅读器记完一句回来能立刻看到。
// ===========================================================================

const RV_PANELS = [
  { key: 'search', labelKey: 'rvSearch' },
  { key: 'matrix', labelKey: 'rvMatrix' },
  { key: 'notes', labelKey: 'rvNotes' },
];

const RV_DEFAULT_COLUMNS = ['year', 'firstAuthor', 'title', 'journal', 'reliability', 'summary'];
// 矩阵一页取多少行：400px 侧栏一屏看得见 6 行左右，取 60 行足够翻好几屏，
// 又不至于一次拉回全库数百行（数百 KB）。
const RV_PAGE = 60;

const RV_PRESETS = [
  { key: 'core', labelKey: 'rvPresetCore', columns: ['year', 'firstAuthor', 'title', 'journal', 'reliability', 'summary'] },
  { key: 'method', labelKey: 'rvPresetMethod', columns: ['year', 'firstAuthor', 'method', 'dataType', 'region', 'depthRange', 'reliability'] },
  { key: 'claim', labelKey: 'rvPresetClaim', columns: ['year', 'firstAuthor', 'title', 'interpretation', 'reliability', 'summary'] },
  { key: 'all', labelKey: 'rvPresetAll', columns: null },
];

function RvTabs({ t, panel, onPanel }) {
  return h('div', { className: 'kbr-rv-tabs', role: 'tablist' },
    RV_PANELS.map((item) => h('button', {
      key: item.key,
      type: 'button',
      role: 'tab',
      'aria-selected': panel === item.key,
      className: 'kbr-rv-tab' + (panel === item.key ? ' on' : ''),
      onClick: () => onPanel(item.key),
    }, t(item.labelKey))));
}

// ---------------------------------------------------------------- 检索
function RvSearch({ t, face, onOpen, onPick, picked }) {
  const [query, setQuery] = kbrUseState('');
  const [busy, setBusy] = kbrUseState(false);
  const [result, setResult] = kbrUseState(null);
  const [error, setError] = kbrUseState('');

  const run = (text) => {
    const needle = String(text == null ? query : text).trim();
    if (needle === '' || busy) return;
    setBusy(true);
    setError('');
    Promise.resolve()
      .then(() => face.searchFulltext(needle))
      .then((data) => setResult(data || { hits: [], total: 0 }))
      .catch((err) => { setError(err.message || t('loadError')); setResult({ hits: [], total: 0 }); })
      .finally(() => setBusy(false));
  };

  const hits = Array.isArray(result && result.hits) ? result.hits : [];

  return h('div', { className: 'kbr-rv-body' },
    h('div', { className: 'kbr-rv-searchrow' },
      h('div', { className: 'kbr-search' },
        h(Icon, { name: 'search', size: 13 }),
        h('input', {
          className: 'kbr-input',
          value: query,
          placeholder: t('rvSearchPlaceholder'),
          spellCheck: false,
          onChange: (event) => setQuery(event.target.value),
          onKeyDown: (event) => { if (event.key === 'Enter') run(); },
        }),
        query ? h(KbrIconButton, { icon: 'close', label: t('clearSearch'), onClick: () => { setQuery(''); setResult(null); } }) : null),
      h(KbrButton, { size: 'sm', variant: 'primary', disabled: busy || !query.trim(), onClick: () => run() },
        busy ? t('generating') : t('rvSearchGo'))),
    busy ? h('div', { className: 'kbr-rv-hint' }, t('rvIndexing')) : null,
    !busy && result
      ? h('div', { className: 'kbr-rv-hint' },
        result.total > hits.length
          ? t('rvHitTotal') + result.total + t('rvHitShown') + hits.length
          : t('rvHitTotal') + result.total)
      : null,
    error ? h(KbrError, null, error) : null,
    h('div', { className: 'kbr-rv-scroll' },
      hits.length === 0
        ? (busy ? h(KbrSkeleton, { rows: 5 }) : h(KbrEmpty, {
          icon: 'search',
          title: result ? t('noPapers') : t('rvSearchHintTitle'),
          hint: result ? t('noMatchHint') : t('rvSearchHint'),
        }))
        : hits.map((hit, index) => h('div', {
          key: hit.id + '-' + hit.page + '-' + index,
          className: 'kbr-rv-hit',
          role: 'button',
          tabIndex: 0,
          title: hit.title,
          onClick: () => onOpen(hit.id, hit.page),
          onKeyDown: (event) => {
            if (event.target !== event.currentTarget) return; // 行内「选入」按钮优先
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(hit.id, hit.page); }
          },
        },
          h('div', { className: 'kbr-rv-hit-top' },
            h('span', { className: 'kbr-rv-hit-page' }, 'p' + hit.page),
            h('span', { className: 'kbr-rv-hit-title' }, truncate(hit.title || hit.id, 54)),
            hit.reliability === 'verified' ? h('span', { className: 'kbr-rv-rel ok' }, 'V') : null),
          h('div', { className: 'kbr-rv-hit-snippet' }, hit.snippet || ''),
          h('div', { className: 'kbr-rv-hit-foot' },
            h('span', { className: 'kbr-rv-hit-year' }, hit.year ? String(hit.year) : ''),
            h('button', {
              type: 'button',
              className: 'kbr-rv-mini' + (picked.has(hit.id) ? ' on' : ''),
              onClick: (event) => { event.stopPropagation(); onPick(hit.id); },
            }, picked.has(hit.id) ? t('rvPicked') : t('rvPick')))))
    )
  );
}

// ---------------------------------------------------------------- 矩阵
function RvMatrix({ t, face, columns, onColumns, picked, onPick, onOpen }) {
  const [matrix, setMatrix] = kbrUseState(null);
  const [busy, setBusy] = kbrUseState(false);
  const [error, setError] = kbrUseState('');
  const [format, setFormat] = kbrUseState('markdown');
  const [exported, setExported] = kbrUseState('');
  // columns 切换/续页可能并发；旧响应不能覆盖新表（否则列和行对不上）。
  const matrixSeqRef = kbrUseRef(0);

  const load = kbrUseCallback(() => {
    const seq = matrixSeqRef.current + 1;
    matrixSeqRef.current = seq;
    setBusy(true);
    setError('');
    return Promise.resolve()
      .then(() => face.reviewMatrix({ columns, limit: RV_PAGE }))
      .then((data) => {
        if (seq !== matrixSeqRef.current) return;
        setMatrix(data || { rows: [], columns: columns, total: 0 });
      })
      .catch((err) => { if (seq === matrixSeqRef.current) setError(err.message || t('loadError')); })
      .finally(() => { if (seq === matrixSeqRef.current) setBusy(false); });
  }, [face, columns, t]);

  kbrUseEffect(() => { load(); }, [load]);

  // 续页：把已有行接在后面，而不是整表重拉。
  const more = () => {
    const seq = matrixSeqRef.current + 1;
    matrixSeqRef.current = seq;
    const rows = (matrix && matrix.rows) || [];
    setBusy(true);
    setError('');
    Promise.resolve()
      .then(() => face.reviewMatrix({ columns, limit: RV_PAGE, offset: rows.length }))
      .then((data) => {
        if (seq !== matrixSeqRef.current) return;
        setMatrix({
          columns: (data && data.columns) || columns,
          total: (data && data.total) || rows.length,
          rows: rows.concat((data && data.rows) || []),
        });
      })
      .catch((err) => { if (seq === matrixSeqRef.current) setError(err.message || t('loadError')); })
      .finally(() => { if (seq === matrixSeqRef.current) setBusy(false); });
  };

  const doExport = (nextFormat) => {
    setFormat(nextFormat);
    setBusy(true);
    const ids = Array.from(picked);
    Promise.resolve()
      // 导出要全量：不传 limit 就是不截断，否则只会导出当前这一页。
      .then(() => face.reviewMatrix({ columns, format: nextFormat, ids }))
      .then(async (data) => {
        const text = String((data && data.text) || '');
        try {
          await copyToClipboard(text);
          setExported(nextFormat);
        } catch {
          setError(t('rvCopyFail'));
        }
      })
      .catch((err) => setError(err.message || t('loadError')))
      .finally(() => setBusy(false));
  };

  const rows = (matrix && Array.isArray(matrix.rows)) ? matrix.rows : [];
  const activeColumns = (matrix && Array.isArray(matrix.columns)) ? matrix.columns : columns;
  const labels = {};
  COLUMN_LABELS.forEach((item) => { labels[item.key] = t(item.labelKey) || item.fallback; });

  return h('div', { className: 'kbr-rv-body' },
    h('div', { className: 'kbr-rv-chips' },
      RV_PRESETS.map((preset) => h('button', {
        key: preset.key,
        type: 'button',
        className: 'kbr-rv-chip',
        onClick: () => onColumns(preset.columns || []),
      }, t(preset.labelKey)))),
    h('div', { className: 'kbr-rv-colbox' },
      h('div', { className: 'kbr-rv-collabel' }, t('rvColumns')),
      h('div', { className: 'kbr-rv-chips' },
        COLUMN_LABELS.map((item) => {
          const on = columns.indexOf(item.key) !== -1;
          return h('button', {
            key: item.key,
            type: 'button',
            className: 'kbr-rv-col' + (on ? ' on' : ''),
            onClick: () => onColumns(on ? columns.filter((key) => key !== item.key) : columns.concat([item.key])),
          }, t(item.labelKey) || item.fallback);
        }))),
    h('div', { className: 'kbr-rv-matrixbar' },
      h('span', { className: 'kbr-rv-count' }, t('totalPrefix') + ((matrix && matrix.total) || rows.length) + t('totalSuffix')),
      picked.size > 0
        ? h('span', { className: 'kbr-rv-picked-n' }, t('rvPickedN') + picked.size)
        : null,
      h('span', { style: { flex: 1 } }),
      h(KbrButton, {
        size: 'sm', icon: 'copy', disabled: busy,
        title: picked.size > 0 ? t('rvExportPicked') : t('rvExportAll'),
        onClick: () => doExport('markdown'),
      }, 'MD'),
      h(KbrButton, { size: 'sm', icon: 'copy', disabled: busy, onClick: () => doExport('csv') }, 'CSV'),
      h(KbrButton, { size: 'sm', icon: 'copy', disabled: busy, onClick: () => doExport('bibtex') }, 'BibTeX')),
    exported
      ? h('div', { className: 'kbr-rv-toastline' }, t('rvCopied') + exported)
      : null,
    error ? h(KbrError, null, error) : null,
    h('div', { className: 'kbr-rv-scroll matrix' },
      busy && rows.length === 0
        ? h(KbrSkeleton, { rows: 6 })
        : h('table', { className: 'kbr-rv-table' },
          h('thead', null, h('tr', null,
            h('th', { className: 'kbr-rv-th-pick' }, ''),
            activeColumns.map((key) => h('th', { key }, labels[key] || key)))),
          h('tbody', null,
            rows.map((row) => h('tr', { key: row.id },
              h('td', { className: 'kbr-rv-th-pick' },
                h('input', {
                  type: 'checkbox',
                  checked: picked.has(row.id),
                  'aria-label': t('rvPick'),
                  onChange: () => onPick(row.id),
                })),
              activeColumns.map((key) => h('td', {
                key,
                className: 'kbr-rv-td' + (key === 'summary' ? ' wide' : ''),
                title: row[key],
                onClick: () => onOpen(row.id, 1),
              }, row[key])))))),
      // 匹配总数可能几百行：一次只取一页，翻到底再续，
      // 否则打开矩阵就得等整份数据传完。
      rows.length < ((matrix && matrix.total) || 0)
        ? h('div', { className: 'kbr-rv-more' },
          h(KbrButton, { size: 'sm', disabled: busy, onClick: more },
            busy ? t('rvLoading') : (t('rvMore') + ' (' + rows.length + '/' + matrix.total + ')')))
        : null
    )
  );
}

// ---------------------------------------------------------------- 容器
// 拖动面板与「文献库」共用同一个组件：外部传 panel / picked 时按受控处理，
// 不传则自己管（测试与单独渲染走这条）。
function ReviewPanel(props) {
  // slot inject 把 face 的方法摊平到顶层 props（与 ReaderBody 一致）；
  // 测试里可能直接传 face，两种形态都要认。
  const { t } = props;
  const face = props.face || props;
  const openPaper = props.openPaper;
  const [innerPanel, setInnerPanel] = kbrUseState('search');
  const [innerPicked, setInnerPicked] = kbrUseState([]);
  const [columns, setColumns] = kbrUseState(RV_DEFAULT_COLUMNS);

  const panel = props.panel || innerPanel;
  const onPanel = props.onPanel || setInnerPanel;
  const picked = Array.isArray(props.picked) ? props.picked : innerPicked;
  const pickedSet = kbrUseMemo(() => new Set(picked), [picked]);

  const toggle = kbrUseCallback((id) => {
    if (!id) return;
    if (typeof props.onToggle === 'function') { props.onToggle(id); return; }
    setInnerPicked((prev) => (prev.indexOf(id) === -1 ? prev.concat([id]) : prev.filter((item) => item !== id)));
  }, [props.onToggle]);

  const open = kbrUseCallback((id, page) => {
    if (id && !pickedSet.has(id)) toggle(id);
    if (openPaper) openPaper(id, page || 1);
  }, [openPaper, pickedSet, toggle]);

  return h('div', { className: 'kbr-root kbr-rv' },
    props.hideHead ? null : h('div', { className: 'kbr-rv-head' },
      h(RvTabs, { t, panel, onPanel })),
    panel === 'search'
      ? h(RvSearch, { t, face, onOpen: open, onPick: toggle, picked: pickedSet })
      : panel === 'matrix'
        ? h(RvMatrix, { t, face, columns, onColumns: setColumns, picked: pickedSet, onPick: toggle, onOpen: open })
        : h(RvNotes, { t, face, onOpen: open }));
}


// ---------------------------------------------------------------- 工作台容器
// 侧栏只留一张「文献库」入口卡：清单 / 搜索 / 全文检索 / 证据矩阵 / 笔记 / 设置
// 是同一件事的六个视图，
// 拆成两个 tab 只会让人先花时间想「该点哪个」。
const WS_VIEWS = [
  { key: 'library', labelKey: 'wsList', hintKey: 'wsListHint' },
  { key: 'acquire', labelKey: 'acqTab', hintKey: 'wsAcquireHint' },
  { key: 'search', labelKey: 'rvSearch', hintKey: 'wsSearchHint' },
  { key: 'matrix', labelKey: 'rvMatrix', hintKey: 'wsMatrixHint' },
  { key: 'notes', labelKey: 'rvNotes', hintKey: 'wsNotesHint' },
  { key: 'settings', labelKey: 'settings', hintKey: 'wsSettingsHint' },
];

function WorkspacePanel(props) {
  const { t } = props;
  const [view, setView] = kbrUseState('library');
  // 选区提到这一层：从检索切到清单再切回来，勾过的论文还在。
  const [picked, setPicked] = kbrUseState([]);
  // 切走再切回来不重挂：清单要保住滚动位置（否则每次都重拉全库数百篇），
  // 检索也要保住上一次的命中（否则「刚才那条在哪」就得重搜）。
  const [mounted, setMounted] = kbrUseState({});
  const toggle = kbrUseCallback((id) => {
    if (!id) return;
    setPicked((prev) => (prev.indexOf(id) === -1 ? prev.concat([id]) : prev.filter((item) => item !== id)));
  }, []);

  const pick = kbrUseCallback((next) => {
    setView(next);
    if (next !== 'library') setMounted((prev) => (prev[next] ? prev : { ...prev, [next]: true }));
  }, []);

  const pane = (key, node) => h('div', {
    key,
    className: 'kbr-ws-view',
    hidden: view !== key,
  }, node);

  return h('div', { className: 'kbr-root kbr-ws' },
    h('div', { className: 'kbr-ws-head', role: 'tablist' },
      WS_VIEWS.map((item) => h('button', {
        key: item.key,
        type: 'button',
        role: 'tab',
        'aria-selected': view === item.key,
        className: 'kbr-ws-tab' + (view === item.key ? ' on' : ''),
        onClick: () => pick(item.key),
        title: t(item.hintKey),
        'aria-label': t(item.labelKey) + '：' + t(item.hintKey),
      }, t(item.labelKey)))),
    h('div', { className: 'kbr-ws-body' },
      pane('library', h(LibraryPanel, { ...props, onOpenSettings: () => pick('settings') })),
      pane('acquire', mounted.acquire || view === 'acquire'
        ? h(AcquirePanel, { ...props, face: props.face || props })
        : null),
      ['search', 'matrix', 'notes'].map((key) => (
        mounted[key] || view === key
          ? pane(key, h(ReviewPanel, {
            ...props,
            panel: key,
            onPanel: pick,
            hideHead: true,
            picked,
            onToggle: toggle,
          }))
          : null)),
      pane('settings', h(SettingsPage, props))));
}

    // ===== parts/36-notes.js =================================================
// ---------------------------------------------------------------- 摘录与笔记
// Zotero 里真正回头在用的东西是「我划过的那些句子」——写综述时按颜色挑一遍，
// 比再读一遍原文快得多。所以这一栏同时列标注与笔记：它们都是「我在哪一段上说过什么」。
// 读的时候顺手记一句，以后按主题重新找回来。这一栏不写文章 ——
// 它只做三件事：把记过的列出来、就地改、点回原文那一页。
function RvNotes({ t, face, onOpen }) {
  const [notes, setNotes] = kbrUseState([]);
  const [annotations, setAnnotations] = kbrUseState([]);
  // 全部 / 只看标注 / 只看笔记：标注多起来以后，先按类型缩小一遍。
  const [mode, setMode] = kbrUseState('all');
  const [color, setColor] = kbrUseState('');
  const [busy, setBusy] = kbrUseState(false);
  const [error, setError] = kbrUseState('');
  const [query, setQuery] = kbrUseState('');
  const [editing, setEditing] = kbrUseState('');
  const [draft, setDraft] = kbrUseState('');

  const loadSeqRef = kbrUseRef(0);
  const load = kbrUseCallback(() => {
    const seq = loadSeqRef.current + 1;
    loadSeqRef.current = seq;
    setBusy(true);
    setError('');
    return Promise.resolve()
      .then(() => Promise.all([
        face.listNotes({}),
        typeof face.listAnnotations === 'function' ? face.listAnnotations() : Promise.resolve({ annotations: [] }),
      ]))
      .then(([noteData, annotData]) => {
        if (seq !== loadSeqRef.current) return;
        setNotes(Array.isArray(noteData?.notes) ? noteData.notes : []);
        setAnnotations(Array.isArray(annotData?.annotations) ? annotData.annotations : []);
      })
      .catch((err) => { if (seq === loadSeqRef.current) setError(err.message || t('loadError')); })
      .finally(() => { if (seq === loadSeqRef.current) setBusy(false); });
  }, [face, t]);

  kbrUseEffect(() => { load(); }, [load]);

  // 阅读器/清单里的写操作会广播；面板常驻（WorkspacePanel 不卸载），
  // 没有这条订阅就要等切走再切回来才能看到新标注/笔记。
  kbrUseEffect(() => kbrBus.on((kind) => {
    if (kind === 'notes-changed' || kind === 'annotations-changed') load();
  }), [load]);

  const remove = (id) => {
    Promise.resolve()
      .then(() => face.deleteNote(id))
      .then(() => setNotes((prev) => prev.filter((note) => note.id !== id)))
      .catch((err) => setError(err.message || t('loadError')));
  };

  const save = (id) => {
    Promise.resolve()
      .then(() => face.updateNote(id, { text: draft }))
      .then((saved) => {
        setNotes((prev) => prev.map((note) => (note.id === id ? { ...note, ...saved } : note)));
        setEditing('');
      })
      .catch((err) => setError(err.message || t('loadError')));
  };

  const needle = query.trim().toLowerCase();
  const matchNeedle = (haystack) => needle === '' || haystack.toLowerCase().includes(needle);
  const shown = notes.filter((note) => matchNeedle(
    String(note.text || '') + ' ' + String(note.quote || '') + ' ' + (note.tags || []).join(' '),
  ));
  const shownAnnots = annotations.filter((item) => (
    (color === '' || (item.color || 'yellow') === color)
    && matchNeedle(String(item.quote || '') + ' ' + String(item.note || '') + ' ' + String(item.paperId || '') + ' ' + String(item.page || ''))
  ));
  // 一条时间线：标注和笔记混在一起按「最近」排，才看得出自己这几天在读什么。
  const timeline = [
    ...(mode === 'notes' ? [] : shownAnnots.map((item) => ({ kind: 'annot', item }))),
    ...(mode === 'annots' ? [] : shown.map((item) => ({ kind: 'note', item }))),
  ].sort((a, b) => ((b.item.at || 0) - (a.item.at || 0)));
  // 数字必须跟着当前筛选后的时间线走：选「笔记」时不能再把隐藏的标注算进去。
  const total = timeline.length;

  const renderNote = (note) => {
    const onEdit = editing === note.id;
    return h('div', { key: note.id, className: 'kbr-rv-note' },
      h('div', { className: 'kbr-rv-notehead' },
        h('button', {
          type: 'button',
          className: 'kbr-rv-notepage',
          title: t('ntJumpHint'),
          onClick: () => onOpen(note.paperId, note.page),
        }, 'p' + note.page),
        h('button', {
          type: 'button',
          className: 'kbr-rv-notepaper',
          title: note.paperId,
          onClick: () => onOpen(note.paperId, note.page),
        }, truncate(note.paperId, 30)),
        h('span', { style: { flex: 1 } }),
        onEdit
          ? h(KbrButton, { size: 'sm', variant: 'primary', onClick: () => save(note.id) }, t('save'))
          : h(KbrButton, { size: 'sm', variant: 'ghost', onClick: () => { setEditing(note.id); setDraft(note.text || ''); } }, t('edit')),
        h(KbrIconButton, { icon: 'trash', label: t('delete'), onClick: () => remove(note.id) })),
      note.quote
        ? h('div', { className: 'kbr-rv-notequote' }, '「' + truncate(note.quote, 90) + '」')
        : null,
      onEdit
        ? h('textarea', {
          className: 'kbr-rv-noteinput',
          value: draft,
          autoFocus: true,
          onChange: (event) => setDraft(event.target.value),
          onKeyDown: (event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') save(note.id);
            if (event.key === 'Escape') setEditing('');
          },
        })
        : h('div', { className: 'kbr-rv-notetext' }, note.text || ''),
      (note.tags || []).length
        ? h('div', { className: 'kbr-rv-notetags' },
          note.tags.map((tag) => h('span', { key: tag, className: 'kbr-rv-pill' }, tag)))
        : null);
  };

  const renderAnnot = (item) => {
    const swatch = HL_COLORS.find((option) => option.key === (item.color || 'yellow')) || HL_COLORS[0];
    return h('div', { key: item.id, className: 'kbr-rv-note kbr-rv-annotrow', 'data-color': item.color || 'yellow' },
      h('div', { className: 'kbr-rv-notehead' },
        h('button', {
          type: 'button',
          className: 'kbr-rv-notepage',
          title: t('ntJumpHint'),
          onClick: () => onOpen(item.paperId, item.page),
        }, 'p' + item.page),
        h('span', {
          className: 'kbr-annot-swatch',
          style: { background: swatch.fill, borderColor: swatch.ink },
          title: t(swatch.labelKey),
        }),
        h('button', {
          type: 'button',
          className: 'kbr-rv-notepaper',
          title: item.paperId,
          onClick: () => onOpen(item.paperId, item.page),
        }, truncate(item.paperId, 26)),
        h('span', { style: { flex: 1 } }),
        h(KbrIconButton, { icon: 'trash', label: t('hlDelete'), onClick: () => removeAnnot(item.id) })),
      item.quote ? h('div', { className: 'kbr-rv-notequote' }, '「' + truncate(item.quote, 90) + '」') : null,
      item.note ? h('div', { className: 'kbr-rv-notetext' }, item.note) : null);
  };

  const removeAnnot = (id) => {
    Promise.resolve()
      .then(() => face.deleteAnnotation(id))
      .then(() => setAnnotations((prev) => prev.filter((item) => item.id !== id)))
      .catch((err) => setError(err.message || t('loadError')));
  };

  const emptyHint = (notes.length + annotations.length) === 0
    ? h(KbrEmpty, { icon: 'note', title: t('ntEmptyTitle'), hint: t('ntEmptyHint') })
    : h(KbrEmpty, { icon: 'search', title: t('noMatchHint'), hint: null });

  return h('div', { className: 'kbr-rv-body' },
    h('div', { className: 'kbr-rv-searchrow' },
      h('div', { className: 'kbr-search' },
        h(Icon, { name: 'search', size: 13 }),
        h('input', {
          className: 'kbr-input',
          value: query,
          placeholder: t('ntSearchPlaceholder'),
          spellCheck: false,
          onChange: (event) => setQuery(event.target.value),
        }),
        query ? h(KbrIconButton, { icon: 'close', label: t('clearSearch'), onClick: () => setQuery('') }) : null)),
    h('div', { className: 'kbr-rv-filters' },
      [['all', t('rvFilterAll')], ['annots', t('rvFilterAnnots')], ['notes', t('rvFilterNotes')]].map(([key, label]) => (
        h('button', {
          key,
          type: 'button',
          className: 'kbr-rv-chip' + (mode === key ? ' on' : ''),
          'aria-pressed': mode === key,
          onClick: () => setMode(key),
        }, label))),
      h('span', { style: { flex: 1 } }),
      h('div', { className: 'kbr-swatches kbr-rv-colors' },
        HL_COLORS.map((option) => h('button', {
          key: option.key,
          type: 'button',
          className: 'kbr-swatch' + (color === option.key ? ' on' : ''),
          title: t(option.labelKey),
          'aria-label': t(option.labelKey),
          'data-color': option.key,
          style: { '--sw-fill': option.fill, '--sw-ink': option.ink },
          onClick: () => setColor(color === option.key ? '' : option.key),
        }, h('span', { className: 'kbr-swatch-dot' }))))),
    h('div', { className: 'kbr-rv-hint' },
      t('ntTotal') + total
        + (needle === '' && color === '' && mode === 'all'
          ? t('ntTotalSuffix')
          : t('ntTotalSuffix') + ' / ' + (notes.length + annotations.length))),
    error ? h(KbrError, null, error) : null,
    h('div', { className: 'kbr-rv-scroll' },
      busy && (notes.length + annotations.length) === 0
        ? h(KbrSkeleton, { rows: 5 })
        : (timeline.length === 0
          ? emptyHint
          : timeline.map((row) => (row.kind === 'annot' ? renderAnnot(row.item) : renderNote(row.item))))));
}

    // ===== parts/37-outline.js ===============================================
// ===========================================================================
// 37-outline — 目录（TOC）。
//
// Zotero 读长文靠的是左边一直挂着一份目录：知道自己在第几节，也知道还剩多少。
// 侧栏只有 400px，塞不下常驻的目录列，所以做成压在页面上的浮层——
// 想看的时候点一下，跳完就收起。
// ===========================================================================

/** 浮在页面上的目录。点标题跳到那一页，然后自己收起（跳完还想看目录是少数）。 */
function OutlinePanel({ t, open, items, page, busy, onPick, onClose }) {
  const [query, setQuery] = kbrUseState('');
  if (!open) return null;
  const rows = Array.isArray(items) ? items : [];
  // 当前页最靠下的那条标题 = 你正在读的那一节。
  let current = -1;
  for (let index = 0; index < rows.length; index += 1) {
    if (Number(rows[index].page) <= Number(page)) current = index;
    else break;
  }
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? rows.map((item, index) => ({ item, index })).filter(({ item }) => String(item?.title || '').toLowerCase().includes(needle))
    : rows.map((item, index) => ({ item, index }));
  return h('div', { className: 'kbr-toc', role: 'dialog', 'aria-label': t('toc') },
    h('div', { className: 'kbr-toc-head' },
      h(Icon, { name: 'toc', size: 13 }),
      h('span', { className: 'kbr-toc-title' }, t('toc')),
      h('span', { className: 'kbr-toc-count' }, needle ? visible.length + '/' + rows.length : String(rows.length)),
      h(KbrIconButton, { icon: 'close', label: t('close'), onClick: onClose })),
    h('div', { className: 'kbr-toc-filterwrap' },
      h(Icon, { name: 'search', size: 12 }),
      h('input', {
        className: 'kbr-toc-filter',
        value: query,
        placeholder: t('tocFilter'),
        'aria-label': t('tocFilter'),
        onChange: (event) => setQuery(event.target.value),
        onKeyDown: (event) => {
          if (event.key === 'Escape') { event.preventDefault(); if (query) setQuery(''); else onClose(); }
        },
      })),
    h('div', { className: 'kbr-toc-body' },
      busy
        ? h(KbrSkeleton, { rows: 6 })
        : (rows.length === 0
          ? h('div', { className: 'kbr-empty' },
            h('div', { className: 'kbr-empty-title' }, t('tocEmptyTitle')),
            h('div', { className: 'kbr-empty-hint' }, t('tocEmptyHint')))
          : (visible.length === 0
            ? h('div', { className: 'kbr-empty' },
              h('div', { className: 'kbr-empty-title' }, t('tocFilterEmpty')))
            : visible.map(({ item, index }) => h('button', {
              key: index,
              type: 'button',
              className: 'kbr-toc-row' + (index === current ? ' on' : ''),
              'data-level': String(Math.min(3, Math.max(1, Number(item.level) || 1))),
              onClick: () => onPick(item),
              title: item.title,
            },
              h('span', { className: 'kbr-toc-text' }, item.title),
              h('span', { className: 'kbr-toc-page' }, String(item.page))))))));
}

    // ===== parts/37-find.js ==================================================
// ===========================================================================
// 37-find — 查找条：本页 / 全文两种范围。
//
// 原来只能搜当前这一页（词框就在手边，不用去扫全文）。但 Zotero、Preview、
// 任何正经 PDF 阅读器都是搜整篇的：搜一句话，列出它出现在第几页，点一下跳过去。
// 所以这里做成两个范围：本页（快，词框精确到字）↔ 全文（慢一点，但找得到别处）。
// ===========================================================================

function FindBar(props) {
  const { t, value, scope, hits, active, busy, page, paperHits, paperBusy, paperProgress, noText, onChange, onStep, onScope, onPickPage, onClose } = props;
  const inputRef = kbrUseRef(null);
  kbrUseEffect(() => { inputRef.current?.focus?.(); }, []);
  const whole = scope === 'paper';
  const paperList = Array.isArray(paperHits) ? paperHits : [];

  let label;
  if (whole) {
    if (paperBusy) {
      const done = Number(paperProgress?.done) || 0;
      const total = Number(paperProgress?.total) || 0;
      label = `${t('findScanning')}${total ? `${done}/${total}${t('findScanningUnit')}` : '…'}`;
    } else if (!value.trim()) label = null;
    else if (noText) label = t('findNoText');
    else if (!paperList.length) label = t('findPaperNone');
    else label = t('findPages') + paperList.length + t('findPagesUnit');
  } else if (busy) label = null;
  else if (!value.trim()) label = null;
  else if (hits === 0) label = t('findNone');
  else label = (active + 1) + '/' + hits + t('findCount');

  return h('div', { className: 'kbr-findbar' },
    h('div', { className: 'kbr-findrow' },
      h('div', { className: 'kbr-search grow' },
        h(Icon, { name: 'search', size: 13 }),
        h('input', {
          ref: inputRef,
          className: 'kbr-input',
          value,
          placeholder: whole ? t('findWholePlaceholder') : t('findPlaceholder'),
          'aria-label': whole ? t('findInPaper') : t('findInPage'),
          onChange: (event) => onChange(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') { event.preventDefault(); onStep(event.shiftKey ? -1 : 1); }
            if (event.key === 'Escape') { event.preventDefault(); onClose(); }
          },
        }),
        h(KbrIconButton, { icon: 'close', label: t('closeDrawer'), onClick: onClose })),
      h('div', { className: 'kbr-findscope' },
        [['page', t('findScopePage')], ['paper', t('findScopePaper')]].map(([key, text]) => h('button', {
          key,
          type: 'button',
          className: 'kbr-rv-chip' + (scope === key ? ' on' : ''),
          'aria-pressed': scope === key,
          onClick: () => onScope(key),
        }, text))),
      label ? h('span', { className: 'kbr-findcount' }, label) : null,
      !whole ? h('div', { className: 'kbr-tool' },
        h(KbrIconButton, { icon: 'chevronLeft', label: t('prevPage'), disabled: !hits, onClick: () => onStep(-1) }),
        h(KbrIconButton, { icon: 'chevronRight', label: t('nextPage'), disabled: !hits, onClick: () => onStep(1) })) : null),

    whole && paperList.length > 0
      ? h('div', { className: 'kbr-findhits' },
        paperList.map((hit) => h('button', {
          key: hit.page,
          type: 'button',
          className: 'kbr-findhit' + (Number(hit.page) === Number(page) ? ' on' : ''),
          onClick: () => onPickPage(hit.page),
          title: t('findGoPage') + hit.page,
        },
          h('span', { className: 'kbr-rv-notepage' }, 'p' + hit.page),
          h('span', { className: 'kbr-findhit-text' }, hit.snippet || ''),
          hit.count > 1 ? h('span', { className: 'kbr-findhit-n' }, 'x' + hit.count) : null)))
      : null);
}

    // ===== parts/38-annot.js =================================================
// ===========================================================================
// 38-annot — 标注（高亮）与「标注 + 笔记」列表。
//
// Zotero 读论文最站得住的一点不是它画得好看，而是：划一句 → 选个颜色 →
// 那句话永远留在页上，底部还有一份按页排好的清单。半年后打开这篇，看到的是
// 「我标过哪几句」，而不是一张白纸。
//
// 所以这里只做三件事：页面上把标注画出来、浮条上给颜色、底部列出来可跳可改可删。
// 全部存插件自己的 state.json，不碰库文件。
// ===========================================================================

// 五个颜色就够了：再多用户要在选颜色上花时间，而颜色本身不携带语义。
const HL_COLORS = [
  { key: 'yellow', labelKey: 'hlYellow', fill: 'rgba(250, 204, 21, .40)', ink: '#a16207' },
  { key: 'red', labelKey: 'hlRed', fill: 'rgba(248, 113, 113, .38)', ink: '#b91c1c' },
  { key: 'green', labelKey: 'hlGreen', fill: 'rgba(74, 222, 128, .38)', ink: '#15803d' },
  { key: 'blue', labelKey: 'hlBlue', fill: 'rgba(96, 165, 250, .38)', ink: '#1d4ed8' },
  { key: 'purple', labelKey: 'hlPurple', fill: 'rgba(192, 132, 252, .38)', ink: '#7e22ce' },
];

function hlColor(key) {
  return HL_COLORS.find((item) => item.key === key) || HL_COLORS[0];
}


/**
 * 页面上的标注层。bbox 是 72dpi 坐标，和词框用同一套换算。
 * 高亮块本身可点：Zotero 里改色/删标注都是点那块高亮，而不是去列表里翻。
 */
function HighlightLayer({ items, k, onPick, activeId }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return h('div', { className: 'kbr-hls' },
    items.map((item) => (item.bbox
      && Number.isFinite(Number(item.bbox.xMin))
      && Number.isFinite(Number(item.bbox.xMax))
      && Number.isFinite(Number(item.bbox.yMin))
      && Number.isFinite(Number(item.bbox.yMax))
      ? h('span', {
        key: item.id,
        className: 'kbr-hl' + (onPick ? ' clickable' : '') + (activeId === item.id ? ' on' : ''),
        'data-color': item.color || 'yellow',
        onClick: onPick ? (event) => { event.stopPropagation(); onPick(item, event); } : undefined,
        title: item.note || item.quote || '',
        style: {
          left: item.bbox.xMin * k + 'px',
          top: item.bbox.yMin * k + 'px',
          width: Math.max(2, (item.bbox.xMax - item.bbox.xMin) * k) + 'px',
          height: Math.max(2, (item.bbox.yMax - item.bbox.yMin) * k) + 'px',
        },
      })
      : null)));
}

/**
 * 浮条上方的颜色行：点一下就直接把选区标成那个颜色，不再先问「要不要标注」。
 * 位置跟着划词浮条走（同一套侧栏内夹边逻辑），否则窄侧栏里会飘出去。
 */
function BubbleColors({ t, anchor, busy, onPick, mode, onMode }) {
  if (!anchor) return null;
  const width = 5 * 22 + 14 + (onMode ? 78 : 0);
  const paneLeft = Number.isFinite(anchor.paneLeft) ? anchor.paneLeft : 0;
  const paneWidth = Number.isFinite(anchor.paneWidth) && anchor.paneWidth > 0
    ? anchor.paneWidth
    : (typeof window === 'undefined' ? 400 : window.innerWidth);
  const left = Math.max(paneLeft + 6, Math.min(anchor.left, paneLeft + paneWidth - width - 6));
  const below = anchor.top < 116;
  const top = below ? anchor.bottom + 8 : Math.max(8, anchor.top - 78);
  return h('div', {
    className: 'kbr-bubble-colors',
    style: { left, top },
    role: 'group',
    'aria-label': t('hlColor'),
    onMouseDown: (event) => event.preventDefault(),
  },
    onMode
      ? h('span', { className: 'kbr-markmodes' },
        [['highlight', 'markHighlight', 'highlight'], ['underline', 'markUnderline', 'underline'], ['strikeout', 'markStrikeout', 'strike']].map(([key, labelKey, icon]) => h('button', {
          key,
          type: 'button',
          className: 'kbr-markmode' + ((mode || 'highlight') === key ? ' on' : ''),
          title: t(labelKey),
          'aria-label': t(labelKey),
          'aria-pressed': (mode || 'highlight') === key,
          disabled: busy,
          onClick: () => onMode(key),
        }, h(Icon, { name: icon, size: 12 }))))
      : null,
    HL_COLORS.map((color) => h('button', {
      key: color.key,
      type: 'button',
      className: 'kbr-swatch',
      title: t(color.labelKey),
      'aria-label': t(color.labelKey),
      'data-color': color.key,
      style: { '--sw-fill': color.fill, '--sw-ink': color.ink },
      disabled: busy,
      onClick: () => onPick(color.key),
    }, h('span', { className: 'kbr-swatch-dot' }))));
}

/**
 * 底部的「标注与笔记」列表。两样东西放一起是因为读论文时它们在同一个动作流里：
 * 先划一句留下高亮，值得说的再补一句自己的话。分两个抽屉反而要来回切。
 */
function AnnotationsDrawer({ t, open, onToggle, annotations, notes, onJump, onRemove, onRecolor, onComment, onRemoveNote, onCopyCitation, onExportAll, onExportMd, focusId, onFocusHandled, busy, filters, totalCount }) {
  const total = Number.isFinite(Number(totalCount)) ? Number(totalCount) : annotations.length + notes.length;
  const rows = [
    ...annotations.map((item) => ({ kind: 'hl', page: item.page, at: item.at || 0, item })),
    ...notes.map((item) => ({ kind: 'note', page: item.page, at: item.at || 0, item })),
  ].sort((a, b) => (a.page - b.page) || (a.at - b.at));
  if (!open && rows.length === 0) return null;

  return h('div', { className: 'kbr-drawer kbr-annot-drawer' },
    h('button', { type: 'button', className: 'kbr-drawer-head', onClick: onToggle, 'aria-expanded': open },
      h(Icon, { name: 'highlight', size: 13 }),
      h('span', { className: 'kbr-drawer-name' }, t('hlDrawer')),
      total > 0 ? h('span', { className: 'kbr-drawer-count' }, '(' + total + ')') : null,
      // 写综述时真正要拿走的是一整篇的标注清单，一条条复制太慢。
      rows.length > 0 && onExportAll
        ? h('span', {
          className: 'kbr-annot-export',
          role: 'button',
          tabIndex: 0,
          title: t('hlExportAll'),
          'aria-label': t('hlExportAll'),
          onClick: (event) => { if (event && event.stopPropagation) event.stopPropagation(); onExportAll(); },
          onKeyDown: (event) => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onExportAll(); }
          },
        }, h(Icon, { name: 'copy', size: 12 }))
        : null,
      // 导出 Markdown：复制只能粘一段，存成文件才能整篇贴进综述草稿。
      rows.length > 0 && onExportMd
        ? h('span', {
          className: 'kbr-annot-export',
          role: 'button',
          tabIndex: 0,
          title: t('hlExportMd'),
          'aria-label': t('hlExportMd'),
          onClick: (event) => { if (event && event.stopPropagation) event.stopPropagation(); onExportMd(); },
          onKeyDown: (event) => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onExportMd(); }
          },
        }, h(Icon, { name: 'download', size: 12 }))
        : null,
      h('span', { style: { flex: 1 } }),
      h(Icon, { name: 'chevronDown', size: 13, className: 'kbr-caret' + (open ? ' up' : '') })),
    open
      ? h('div', { className: 'kbr-drawer-body' },
        filters || null,
        rows.length === 0
          ? h(KbrEmpty, { icon: 'highlight', title: t('hlEmptyTitle'), hint: t('hlEmptyHint') })
          : rows.map((row) => (row.kind === 'hl'
            ? h(AnnotationRow, {
              key: row.item.id, t, item: row.item, busy,
              onJump, onRemove, onRecolor, onComment, onCopyCitation,
              autoEdit: focusId === row.item.id,
              onEditHandled: onFocusHandled,
            })
            : h(NoteRow, { key: row.item.id, t, item: row.item, onJump, onRemove: onRemoveNote }))))
      : null);
}

function AnnotationRow({ t, item, busy, onJump, onRemove, onRecolor, onComment, onCopyCitation, autoEdit, onEditHandled }) {
  const [editing, setEditing] = kbrUseState(false);
  const [draft, setDraft] = kbrUseState(item.note || '');
  const color = hlColor(item.color);
  kbrUseEffect(() => { setDraft(item.note || ''); }, [item.note]);
  // 从页面上点进来的：这一行直接进编辑态，不用再点一次铅笔。
  kbrUseEffect(() => {
    if (!autoEdit) return;
    setEditing(true);
    if (typeof onEditHandled === 'function') onEditHandled();
  }, [autoEdit, onEditHandled]);
  const save = () => { onComment(item.id, draft); setEditing(false); };
  return h('div', { className: 'kbr-annot', 'data-color': item.color || 'yellow' },
    h('div', { className: 'kbr-annot-head' },
      h('button', {
        type: 'button', className: 'kbr-rv-notepage', title: t('pageJump'),
        onClick: () => onJump(item.page),
      }, 'p' + item.page),
      h('span', { className: 'kbr-annot-swatch', style: { background: color.fill, borderColor: color.ink } }),
      h('span', { className: 'kbr-annot-quote' }, truncate(item.quote, 60)),
      h('span', { style: { flex: 1 } }),
      h(KbrIconButton, { icon: 'quote', label: t('hlCopyCitation'), onClick: () => onCopyCitation(item) }),
      h(KbrIconButton, { icon: 'pencil', label: t('hlComment'), onClick: () => setEditing((v) => !v) }),
      h(KbrIconButton, { icon: 'trash', label: t('hlDelete'), disabled: busy, onClick: () => onRemove(item.id) })),
    editing
      ? h('div', { className: 'kbr-annot-edit' },
        h('textarea', {
          className: 'kbr-rv-noteinput',
          value: draft,
          placeholder: t('hlCommentPlaceholder'),
          onChange: (event) => setDraft(event.target.value),
          onKeyDown: (event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') save();
            if (event.key === 'Escape') setEditing(false);
          },
        }),
        h('div', { className: 'kbr-annot-foot' },
          h('div', { className: 'kbr-swatches' },
            HL_COLORS.map((option) => h('button', {
              key: option.key,
              type: 'button',
              className: 'kbr-swatch' + (option.key === (item.color || 'yellow') ? ' on' : ''),
              title: t(option.labelKey),
              'aria-label': t(option.labelKey),
              'data-color': option.key,
              style: { '--sw-fill': option.fill, '--sw-ink': option.ink },
              onClick: () => onRecolor(item.id, option.key),
            }, h('span', { className: 'kbr-swatch-dot' })))),
          h('span', { style: { flex: 1 } }),
          h(KbrButton, { size: 'sm', icon: 'check', disabled: busy, onClick: save }, t('hlSaveComment'))))
      : (item.note
        ? h('div', { className: 'kbr-annot-note' }, item.note)
        : null));
}

/** 笔记那一行复用标注的排版，只是没有颜色只有「自己的话」。 */
function NoteRow({ t, item, onJump, onRemove }) {
  return h('div', { className: 'kbr-annot kbr-annot-isnote' },
    h('div', { className: 'kbr-annot-head' },
      h('button', {
        type: 'button', className: 'kbr-rv-notepage', title: t('pageJump'),
        onClick: () => onJump(item.page),
      }, 'p' + item.page),
      h(Icon, { name: 'note', size: 12 }),
      h('span', { className: 'kbr-annot-quote' }, truncate(item.quote || item.text, 60)),
      h('span', { style: { flex: 1 } }),
      h(KbrIconButton, { icon: 'trash', label: t('delete'), onClick: () => onRemove(item.id) })),
    item.text ? h('div', { className: 'kbr-annot-note' }, item.text) : null);
}

    // ===== parts/39-scroll.js ================================================
// ===========================================================================
// 39-scroll — 连续滚动阅读（Zotero 的默认手感）。
//
// 单页模式一眼只能看到一页，读长段落时上下文断了；Zotero 之所以读得下去，
// 一半原因是它能一直往下滚。这里做同一件事：所有页按顺序摞起来，图片用
// loading="lazy" 交给浏览器惰性加载，词层只给当前页 ±1 装（装全篇会卡死）。
// ===========================================================================

/** 一页。高度按「当前已知的页面尺寸」估，保证滚动条长度稳定。 */
function ScrollPage({
  t, pageNo, width, height, imgUrl, words, k, hitSet, findRange,
  annotations, pureImage, onImgLoad, onPickAnnot, activeId, mark, tint,
}) {
  const showWords = !pureImage && words && !words.fallback && Array.isArray(words.words) && words.words.length > 0;
  return h('div', {
    className: 'kbr-spage',
    'data-page': pageNo,
    style: { width, height },
  },
    h('img', {
      src: imgUrl,
      alt: 'page ' + pageNo,
      draggable: false,
      loading: 'lazy',
      onLoad: (event) => onImgLoad && onImgLoad(pageNo, event),
      style: tint ? { filter: tint } : undefined,
    }),
    showWords
      ? h('div', { className: 'kbr-words' },
        words.words.map((word, index) => h('span', {
          key: index,
          className: 'kbr-w'
            + (hitSet && hitSet.has(index) ? ' hit' : '')
            + (findRange && index >= findRange[0] && index <= findRange[1] ? ' cur' : ''),
          style: {
            left: word.xMin * k + 'px',
            top: word.yMin * k + 'px',
            width: Math.max(1, (word.xMax - word.xMin) * k) + 'px',
            height: Math.max(1, (word.yMax - word.yMin) * k) + 'px',
            fontSize: Math.max(5, (word.yMax - word.yMin) * k * 0.86) + 'px',
            lineHeight: Math.max(1, (word.yMax - word.yMin) * k) + 'px',
          },
        }, word.text)))
      : null,
    h(HighlightLayer, { items: annotations, k, onPick: onPickAnnot, activeId }),
    // 连续滚动里也要看得见自己刚划的那一句，否则划完不知道划到哪了。
    mark
      ? h('span', {
        className: 'kbr-mark',
        style: {
          left: mark.xMin * k + 'px',
          top: mark.yMin * k + 'px',
          width: (mark.xMax - mark.xMin) * k + 'px',
          height: (mark.yMax - mark.yMin) * k + 'px',
        },
      })
      : null,
    h('span', { className: 'kbr-spage-no' }, String(pageNo)));
}

    // ===== parts/39-tools.js =================================================
// ===========================================================================
// 39-tools — 阅读页的三件工具：页面缩略图条、专注模式、标注导出 Markdown。
//
// 为什么要有这三样：
// - 缩略图条：Zotero 左边一直挂一列页面缩略图，一眼看出全文结构。侧栏只有 400px 宽，
//   立不下一列，就横着放一条（点一下跳到那页）。
// - 专注模式：读正文时带读卡片、抽屉、译文都是干扰。专注模式把它们收掉，
//   页面占满整个面板——跟 Zotero 的 focus mode 是一个心思。
// - 导出 Markdown：写综述真正要拿走的是「原文 + 我的批注」这份清单，
//   复制一段不够，得能存成文件再贴进综述草稿。
// ===========================================================================

/**
 * 页面缩略图条。
 *
 * 缩略图是二进制，Host 那边渲好落盘了，直接塞 <img src>；
 * loading=lazy 让浏览器只拉视野内那几张——一篇 200 页的论文不能一次拉 200 个请求。
 */
function ThumbStrip(props) {
  const { t, id, page, pageCount, thumbUrl, onPick, onClose, annotatedPages, doc, lib } = props;
  const marks = annotatedPages instanceof Set ? annotatedPages : null;
  const scrollRef = kbrUseRef(null);
  kbrUseEffect(() => {
    const node = scrollRef.current?.querySelector?.('.kbr-thumb.on');
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  }, [page, pageCount]);
  if (!pageCount || pageCount < 1) return null;
  const pages = [];
  for (let n = 1; n <= pageCount; n += 1) pages.push(n);
  return h('div', { className: 'kbr-thumbs' },
    h('div', { className: 'kbr-thumbs-head' },
      h('span', { className: 'kbr-thumbs-title' }, t('thumbsTitle')),
      h('span', { style: { flex: 1 } }),
      h(KbrIconButton, { icon: 'close', label: t('closeDrawer'), onClick: onClose })),
    h('div', { className: 'kbr-thumbs-scroll', ref: scrollRef },
      pages.map((n) => h('button', {
        key: n,
        type: 'button',
        className: 'kbr-thumb' + (n === page ? ' on' : ''),
        title: t('pageJump') + ' ' + n,
        onClick: () => onPick(n),
      },
        doc && lib && typeof PdfThumb === 'function'
          ? h(PdfThumb, { doc, pageNo: n, width: 88, alt: 'p' + n })
          : h('img', {
            src: thumbUrl(n),
            loading: 'lazy',
            alt: 'p' + n,
            draggable: false,
          }),
        marks && marks.has(n) ? h('span', { className: 'kbr-thumb-mark' }) : null,
        h('span', { className: 'kbr-thumb-no' }, String(n))))));
}

/**
 * 相关论文：库内引文雪球。
 *
 * 三组关系来自库里已有的 related 边（不是外部 API，所以秒回）：
 * 参考 = 这篇引用的库内论文；被引 = 引用了这篇的库内论文；
 * 综述 = 明确说「我要用这篇」的综述卡。
 */
function RelatedPanel(props) {
  const { t, data, onOpen, onClose } = props;
  const groups = [
    { key: 'backward', label: t('relatedRefs') },
    { key: 'forward', label: t('relatedCited') },
    { key: 'syntheses', label: t('relatedSynth') },
  ];
  const rowsOf = (group) => ((data && data[group.key]) || []);
  const total = groups.reduce((sum, group) => sum + rowsOf(group).length, 0);
  const body = total === 0
    ? h('div', { className: 'kbr-related-empty' }, t('relatedEmpty'))
    : h('div', { className: 'kbr-related-groups' }, groups.map((group) => {
      const rows = rowsOf(group);
      if (!rows.length) return null;
      const items = rows.map((row) => h('button', {
        key: row.id,
        type: 'button',
        className: 'kbr-related-item',
        title: row.title || row.id,
        onClick: () => onOpen(row.id),
      },
        h('span', { className: 'kbr-related-year' }, row.year ? String(row.year) : ''),
        h('span', { className: 'kbr-related-title-text' }, truncate(row.title || row.id, 44)),
        row.reliability ? h('span', { className: 'kbr-related-rel' }, row.reliability) : null));
      return h('div', { className: 'kbr-related-group', key: group.key },
        h('div', { className: 'kbr-related-label' }, group.label + ' (' + rows.length + ')'),
        items);
    }));
  return h('div', { className: 'kbr-related-panel' },
    h('div', { className: 'kbr-related-head' },
      h(Icon, { name: 'link', size: 13 }),
      h('span', { className: 'kbr-thumbs-title' }, t('relatedTitle')),
      h('span', { style: { flex: 1 } }),
      h(KbrIconButton, { icon: 'close', label: t('closeDrawer'), onClick: onClose })),
    body);
}
/**
 * 把一篇论文的标注与笔记拼成 Markdown。
 *
 * 格式照着「写综述时想看到的样子」定：标题 → 标注（按页）→ 笔记（按页）。
 * 每条标注带颜色名，因为颜色在界面上是有含义的（黄=引用、红=反驳……），
 * 纯文本里丢掉颜色等于丢了一半信息。
 */
function annotationsToMarkdown(paper, annotations, notes) {
  const title = (paper && paper.title) || (paper && paper.id) || 'paper';
  const meta = [];
  if (paper && paper.year) meta.push(String(paper.year));
  if (paper && Array.isArray(paper.authors) && paper.authors.length) meta.push(paper.authors.slice(0, 3).join(', '));
  if (paper && paper.journal) meta.push(paper.journal);
  const lines = [];
  lines.push('# ' + title);
  if (meta.length) lines.push('', '> ' + meta.join(' · '));
  const hl = (annotations || []).slice().sort((a, b) => (a.page - b.page) || ((a.at || 0) - (b.at || 0)));
  const nt = (notes || []).slice().sort((a, b) => (a.page - b.page) || ((a.at || 0) - (b.at || 0)));
  if (hl.length) {
    lines.push('', '## 标注 (' + hl.length + ')');
    hl.forEach((item) => {
      lines.push('');
      const mark = item.bbox && (item.bbox.mark === 'underline' || item.bbox.mark === 'strikeout')
        ? (item.bbox.mark === 'underline' ? '/下划线' : '/删除线')
        : '';
      lines.push('- [p' + item.page + '] (' + (item.color || 'yellow') + mark + ') ' + (item.quote || ''));
      if (item.note) lines.push('  - 我的批注：' + item.note);
    });
  }
  if (nt.length) {
    lines.push('', '## 笔记 (' + nt.length + ')');
    nt.forEach((item) => {
      lines.push('');
      lines.push('- [p' + item.page + '] ' + (item.text || ''));
      if (item.quote) lines.push('  > ' + item.quote);
      if (item.tags && item.tags.length) lines.push('  - 标签：' + item.tags.join(', '));
    });
  }
  if (!hl.length && !nt.length) lines.push('', '（这篇还没有标注或笔记）');
  return lines.join('\n') + '\n';
}

/**
 * 触发浏览器下载。插件跑在 Web GUI 里，纯前端就能存文件，不用 Host 端再开一个写文件的接口。
 */
function downloadTextFile(filename, text) {
  try {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}

    // ===== parts/40-reader.js ================================================
// ===========================================================================
// 40-reader — 「论文阅读」主体。
// 层叠顺序（自上而下）：带读卡片 → 工具条 → 页面舞台 → 译文抽屉 → 浮层。
// 页面：150dpi 页图 + 72dpi 词框透明层（划词即真文本）；缩放以「适应宽度」为基准。
// ===========================================================================

/** 把划选的文字映射回词框数组（用于高亮与写回时的 bbox）。 */
function findWordsForText(selectedText, words) {
  if (!selectedText || !Array.isArray(words)) return [];
  const needle = selectedText.replace(/\s+/g, '').slice(0, 30);
  if (!needle) return [];
  const texts = words.map((word) => String(word.text || '').replace(/\s+/g, ''));
  let from = -1;
  let to = -1;
  for (let i = 0; i < texts.length; i += 1) {
    let probe = '';
    for (let j = i; j < Math.min(texts.length, i + 60); j += 1) {
      probe += texts[j];
      if (probe.includes(needle)) { from = i; to = j; break; }
    }
    if (from !== -1) break;
  }
  if (from === -1) return [];
  return words.slice(from, to + 1);
}

const BUBBLE_ACTIONS = [
  { key: 'translate', icon: 'translate', labelKey: 'translate' },
  { key: 'explain', icon: 'bulb', labelKey: 'explain' },
  { key: 'ask', icon: 'chat', labelKey: 'askAi', primary: true },
  { key: 'copy', icon: 'copy', labelKey: 'copy' },
  { key: 'note', icon: 'pencil', labelKey: 'noteAction' },
];

/**
 * 划词浮条。侧栏可能只有 340–400px 宽，所以宽度要跟着容器算：
 * 够宽时「图标 + 文字」，不够宽就退化成纯图标（tooltip 仍有 label），
 * 并且左右边界夹在侧栏内，不能按 window.innerWidth 定位。
 */
function BubbleMenu({ t, anchor, count, busy, onAction }) {
  if (!anchor) return null;
  const full = 384;
  const paneLeft = Number.isFinite(anchor.paneLeft) ? anchor.paneLeft : 0;
  const paneWidth = Number.isFinite(anchor.paneWidth) && anchor.paneWidth > 0
    ? anchor.paneWidth
    : (typeof window === 'undefined' ? 400 : window.innerWidth);
  const available = Math.max(180, paneWidth - 12);
  // 侧栏窄时铺满侧栏宽度，并省掉分隔线与字数（五个动作的文字标签始终保留）。
  const compact = available < full;
  const width = compact ? available : full;
  const minLeft = paneLeft + 6;
  const maxLeft = paneLeft + paneWidth - width - 6;
  const left = Math.max(minLeft, Math.min(anchor.left, maxLeft));
  const below = anchor.top < 74;
  const top = below ? anchor.bottom + 8 : Math.max(8, anchor.top - 44);
  return h('div', {
    className: `kbr-bubble${compact ? ' compact' : ''}`,
    style: { left, top, width },
    onMouseDown: (event) => event.preventDefault(),
    role: 'toolbar',
    'aria-label': t('reader'),
  },
    BUBBLE_ACTIONS.map((action, index) => [
      index === 3 && !compact ? h('span', { className: 'kbr-bubble-sep', key: 'sep' }) : null,
      h('button', {
        key: action.key,
        type: 'button',
        className: `kbr-act${action.primary ? ' primary' : ''}`,
        title: t(action.labelKey),
        disabled: busy && action.key !== 'copy',
        onClick: () => onAction(action.key),
      },
        h(Icon, { name: action.icon, size: 13 }),
        h('span', null, t(action.labelKey))),
    ]),
    !compact && count > 1 ? h('span', { className: 'kbr-bubble-sep' }) : null,
    !compact && count > 1
      ? h('span', { className: 'kbr-bubble-count' }, `${count}${t('chars')}`)
      : null);
}

// 记笔记：把「划线的那句话」和「你想说的那句话」一起存下来。
// 存插件自己的 state（可改可删），另给一条「追加到库笔记」的路径给想留档的人。
function NoteModal({ t, text, page, busy, onCancel, onSubmit, onWriteback }) {
  const [note, setNote] = kbrUseState('');
  const [tags, setTags] = kbrUseState('');
  const submit = () => {
    if (busy) return;
    const body = note.trim();
    const tagList = tags.split(/[,，\s]+/).map((tag) => tag.trim()).filter(Boolean);
    if (!body && tagList.length === 0) return;
    onSubmit(body, tagList);
  };
  const writeback = () => {
    if (busy || !note.trim()) return;
    onWriteback(note.trim());
  };
  return h('div', {
    className: 'kbr-modal',
    onMouseDown: (event) => { if (event.target === event.currentTarget) onCancel(); },
  },
    h('div', { className: 'kbr-modcard', role: 'dialog', 'aria-modal': 'true' },
      h('h4', { className: 'kbr-modtitle' }, t('noteTitle') + ' · p' + page),
      h('div', {
        className: 'kbr-trans-src',
        style: { padding: '6px 8px', background: 'var(--kbr-sunken)', borderRadius: 6 },
      }, truncate(text, 120)),
      h('textarea', {
        value: note,
        autoFocus: true,
        placeholder: t('notePlaceholder'),
        onChange: (event) => setNote(event.target.value),
        onKeyDown: (event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') submit();
          if (event.key === 'Escape') onCancel();
        },
      }),
      h('input', {
        className: 'kbr-input',
        value: tags,
        placeholder: t('noteTags'),
        onChange: (event) => setTags(event.target.value),
      }),
      h('div', { className: 'kbr-modhint' }, t('noteHint')),
      h('div', { className: 'kbr-modfoot' },
        h(KbrButton, { variant: 'ghost', onClick: onCancel }, t('close')),
        h(KbrButton, { variant: 'ghost', disabled: busy || !note.trim(), onClick: writeback }, t('noteWriteback')),
        h(KbrButton, { variant: 'primary', icon: 'check', disabled: busy || (!note.trim() && !tags.trim()), onClick: submit },
          t('noteSave')))));
}
function ReaderToolbar({ t, page, pageCount, zoomLabel, pureImage, scrollMode, tocOpen, hasPdf, findOpen, thumbsOpen, focusMode, relatedOpen, onGoto, onZoom, onFit, onToggleLayer, onToggleScroll, onToggleToc, onOpenPdf, onToggleFind, onToggleThumbs, onToggleFocus, onToggleRelated }) {
  const [draft, setDraft] = kbrUseState(String(page));
  kbrUseEffect(() => { setDraft(String(page)); }, [page]);
  const commit = () => {
    const next = Number(draft);
    if (Number.isFinite(next) && next >= 1) onGoto(next);
    else setDraft(String(page));
  };
  return h('div', { className: 'kbr-toolbar' },
    h('div', { className: 'kbr-tool' },
      h(KbrIconButton, { icon: 'chevronLeft', label: t('prevPage'), disabled: page <= 1, onClick: () => onGoto(page - 1) }),
      h('div', { className: 'kbr-pagegroup' },
        h('input', {
          className: 'kbr-pageinput',
          value: draft,
          inputMode: 'numeric',
          'aria-label': t('pageJump'),
          onChange: (event) => setDraft(event.target.value.replace(/[^\d]/g, '')),
          onBlur: commit,
          onKeyDown: (event) => { if (event.key === 'Enter') { event.preventDefault(); commit(); } },
        }),
        h('span', { className: 'kbr-pagetotal' }, `/ ${pageCount || '?'}`)),
      h(KbrIconButton, { icon: 'chevronRight', label: t('nextPage'), disabled: pageCount ? page >= pageCount : true, onClick: () => onGoto(page + 1) })),
    h('div', { className: 'kbr-tool grow' },
      h(KbrIconButton, { icon: 'minus', label: t('zoomOut'), onClick: () => onZoom(-1) }),
      h('span', { className: 'kbr-zoomlabel' }, `${zoomLabel}%`),
      h(KbrIconButton, { icon: 'plus', label: t('zoomIn'), onClick: () => onZoom(1) }),
      h(KbrIconButton, { icon: 'fit', label: t('zoomFit'), onClick: onFit })),
    h('div', { className: 'kbr-tool' },
      h(KbrIconButton, { icon: 'toc', label: t('toc'), active: tocOpen, onClick: onToggleToc }),
      h(KbrIconButton, { icon: 'search', label: t('findInPage'), active: findOpen, onClick: onToggleFind }),
      h(KbrIconButton, { icon: 'grid', label: t('thumbsTitle'), active: thumbsOpen, onClick: onToggleThumbs }),
      h(KbrIconButton, { icon: 'link', label: t('relatedTitle'), active: relatedOpen, onClick: onToggleRelated }),
      h(KbrIconButton, { icon: 'eye', label: focusMode ? t('focusExit') : t('focusMode'), active: focusMode, onClick: onToggleFocus }),
      h(KbrIconButton, {
        icon: pureImage ? 'image' : 'layers',
        label: pureImage ? t('textLayer') : t('pureImage'),
        active: !pureImage,
        onClick: onToggleLayer,
      }),
      h(KbrIconButton, {
        icon: 'scroll',
        label: scrollMode ? t('scrollOff') : t('scrollOn'),
        active: scrollMode,
        onClick: onToggleScroll,
      }),
      hasPdf
        ? h(KbrIconButton, { icon: 'external', label: t('openPdf'), onClick: onOpenPdf })
        : null));
}

/**
 * 页内查找。侧栏窄，所以做成独立一行贴在工具条下面，而不是浮层。
 * 只搜当前页（词框就在手边，不用去扫全文 PDF），命中词直接高亮。
 */

function TranslationDrawer({ t, open, onToggle, items, current, onPin, onClearCurrent }) {
  const count = items.length + (current ? 1 : 0);
  if (!open && count === 0) return null;
  return h('div', { className: 'kbr-drawer' },
    h('button', { type: 'button', className: 'kbr-drawer-head', onClick: onToggle, 'aria-expanded': open },
      h(Icon, { name: 'translate', size: 13 }),
      h('span', { className: 'kbr-drawer-name' }, t('translations')),
      count > 0 ? h('span', { className: 'kbr-drawer-count' }, `(${count})`) : null,
      h('span', { style: { flex: 1 } }),
      h(Icon, { name: 'chevronDown', size: 13, className: `kbr-caret${open ? ' up' : ''}` })),
    open
      ? h('div', { className: 'kbr-drawer-body' },
        current
          ? h('div', { className: 'kbr-result-card' },
            h('div', { className: 'kbr-result-head' },
              h(Icon, { name: 'sparkles', size: 12 }),
              h('span', { className: 'kbr-grow' }, current.label || t('translate')),
              h(KbrIconButton, { icon: 'close', label: t('closeDrawer'), onClick: onClearCurrent })),
            h('div', { className: 'kbr-result-text' }, current.text),
            h('div', { className: 'kbr-result-actions' },
              h(KbrButton, {
                size: 'sm',
                icon: 'copy',
                onClick: () => { copyToClipboard(current.text).catch(() => { /* 无权限时静默失败 */ }); },
              }, t('copy')),
              current.pin
                ? h(KbrButton, { size: 'sm', variant: 'primary', icon: 'plus', onClick: () => onPin(current) }, t('addTranslation'))
                : null))
          : null,
        items.length === 0 && !current
          ? h(KbrEmpty, { icon: 'translate', title: t('drawerEmpty'), hint: null })
          : items.map((item, index) => h('div', { key: `${item.page}-${index}`, className: 'kbr-trans' },
            h('div', { className: 'kbr-trans-src' },
              h('span', { className: 'kbr-pill' }, `p${item.page}`),
              h('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                truncate(item.text || '', 56))),
            h('div', { className: 'kbr-trans-out' }, String(item.result ?? item.translation ?? '')))))
      : null);
}

// 这篇论文的笔记，折叠在阅读页底部。记完一句不用切 tab 就能看见，
// 也回答「这篇我上次读到哪、当时想了什么」。
function NotesDrawer({ t, open, onToggle, notes, onRemove }) {
  if (!open && notes.length === 0) return null;
  // 独立类名：阅读页底部有两个抽屉（笔记 / 译文），样式共用但选择器要分得开。
  return h('div', { className: 'kbr-drawer kbr-notes-drawer' },
    h('button', { type: 'button', className: 'kbr-drawer-head', onClick: onToggle, 'aria-expanded': open },
      h(Icon, { name: 'note', size: 13 }),
      h('span', { className: 'kbr-drawer-name' }, t('notesForPaper')),
      notes.length > 0 ? h('span', { className: 'kbr-drawer-count' }, '(' + notes.length + ')') : null,
      h('span', { style: { flex: 1 } }),
      h(Icon, { name: 'chevronDown', size: 13, className: 'kbr-caret' + (open ? ' up' : '') })),
    open
      ? h('div', { className: 'kbr-drawer-body' },
        notes.length === 0
          ? h(KbrEmpty, { icon: 'note', title: t('ntEmptyTitle'), hint: t('ntEmptyHint') })
          : notes.map((note) => h('div', { key: note.id, className: 'kbr-trans' },
            h('div', { className: 'kbr-trans-src' },
              h('span', { className: 'kbr-pill' }, 'p' + note.page),
              h('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                truncate(note.quote || note.text || '', 54)),
              h(KbrIconButton, { icon: 'trash', label: t('delete'), onClick: () => onRemove(note.id) })),
            h('div', { className: 'kbr-trans-out' }, String(note.text || '')))))
      : null);
}
function AbstractView({ t, paper }) {
  if (!paper) {
    return h('div', { className: 'kbr-abs' }, h(KbrSkeleton, { rows: 4 }));
  }
  const summary = String(paper.summary || '').trim();
  const paras = summary
    ? summary.split(/\n+/).map((line) => line.trim()).filter(Boolean)
    : [];
  const authors = Array.isArray(paper.authors) ? paper.authors.filter(Boolean) : [];
  const topics = Array.isArray(paper.topic) ? paper.topic.filter(Boolean) : [];
  const meta = [];
  if (paper.journal) meta.push(h('span', { key: 'j' }, String(paper.journal)));
  if (paper.year) meta.push(h('span', { key: 'y' }, String(paper.year)));
  if (paper.type) meta.push(h('span', { key: 't' }, String(paper.type)));
  return h('div', { className: 'kbr-abs' },
    h('div', { className: 'kbr-abs-kicker' },
      h(Icon, { name: 'file', size: 12 }),
      h('span', null, t('absTitle'))),
    h('h2', { className: 'kbr-abs-title' }, String(paper.title || paper.id || '')),
    authors.length
      ? h('div', { className: 'kbr-abs-meta' }, h('span', null, authorsText(authors, 4)))
      : null,
    meta.length ? h('div', { className: 'kbr-abs-meta' }, meta) : null,
    paper.doi
      ? h('div', { className: 'kbr-abs-meta kbr-abs-doi' },
        h('b', null, 'DOI'),
        h('span', null, String(paper.doi)))
      : null,
    topics.length
      ? h('div', { className: 'kbr-chips' },
        topics.slice(0, 8).map((topic, index) => h('span', {
          key: index, className: 'kbr-chip', style: { cursor: 'default' },
        }, String(topic))))
      : null,
    h('div', { className: 'kbr-abs-body' },
      paras.length
        ? paras.map((para, index) => h('p', { key: index, className: 'kbr-abs-p' }, para))
        : h('p', { className: 'kbr-abs-p' }, t('emptyHint'))),
    h('div', { className: 'kbr-abs-note' },
      h(Icon, { name: 'alert', size: 12 }),
      h('span', null, t('noPdfHint'))));
}

function LegacyReaderPanel({ t, id, initialPage, face, fallbackNote }) {
  const [page, setPage] = kbrUseState(Math.max(1, Number(initialPage) || 1));
  const [pageCount, setPageCount] = kbrUseState(0);
  const [detail, setDetail] = kbrUseState(null);
  const [words, setWords] = kbrUseState(null);
  // 连续滚动模式要一次装好几页的词层。按页缓存，翻回来不重拉。
  const [wordsMap, setWordsMap] = kbrUseState({});
  const [guide, setGuide] = kbrUseState(null);
  const [translations, setTranslations] = kbrUseState([]);
  const [notes, setNotes] = kbrUseState([]);
  const [annotations, setAnnotations] = kbrUseState([]);
  const [notesOpen, setNotesOpen] = kbrUseState(false);
  const [current, setCurrent] = kbrUseState(null);
  const [drawerOpen, setDrawerOpen] = kbrUseState(false);
  const [selection, setSelection] = kbrUseState(null);
  const [anchor, setAnchor] = kbrUseState(null);
  const [modal, setModal] = kbrUseState(false);
  const [busy, setBusy] = kbrUseState(false);
  const [toast, setToast] = kbrUseState('');
  const [error, setError] = kbrUseState('');
  const [pureImage, setPureImage] = kbrUseState(false);
  // 连续滚动：一次铺全篇、往下滚。默认关——单页模式在窄侧栏里定位更准，
  // 但读正文时连续滚动省掉每页一次翻页点击。
  const [scrollMode, setScrollMode] = kbrUseState(false);
  // 目录：默认收起，看一眼就够；抽不出来时也不能挡住阅读。
  const [tocOpen, setTocOpen] = kbrUseState(false);
  const [toc, setToc] = kbrUseState(null);
  const [tocBusy, setTocBusy] = kbrUseState(false);
  // 页面上点开的那条标注：抽屉里对应行直接进编辑态。
  const [editingAnnot, setEditingAnnot] = kbrUseState('');
  const [zoom, setZoom] = kbrUseState(null); // null = 适应宽度
  const [findOpen, setFindOpen] = kbrUseState(false);
  const [findText, setFindText] = kbrUseState('');
  const [findStep, setFindStep] = kbrUseState(0);
  // 查找范围：'page' 只搜当前页（词框精确到字），'paper' 搜整篇。
  const [findScope, setFindScope] = kbrUseState('page');
  const [paperHits, setPaperHits] = kbrUseState([]);
  const [paperBusy, setPaperBusy] = kbrUseState(false);
  const [paperNoText, setPaperNoText] = kbrUseState(false);
  // 缩略图条：横着放一条，一眼扫全文结构（侧栏太窄，立不下一列）。
  const [thumbsOpen, setThumbsOpen] = kbrUseState(false);
  // 专注模式：只留正文，带读卡片与抽屉全收起来。
  const [focusMode, setFocusMode] = kbrUseState(false);
  // 相关论文（库内引文雪球）。
  const [relatedOpen, setRelatedOpen] = kbrUseState(false);
  const [related, setRelated] = kbrUseState(null);
  const [imgSize, setImgSize] = kbrUseState(null);
  const stageRef = kbrUseRef(null);
  const toastTimer = kbrUseRef(null);
  const annotInflightRef = kbrUseRef(new Set());
  // detail 到位后 stage 才挂载，用它的出现作为重新测量的信号。
  const stageWidth = useElementWidth(stageRef, detail ? 1 : 0);

  const notify = kbrUseCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1900);
  }, []);

  kbrUseEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const loadNotes = kbrUseCallback(() => {
    if (typeof face.listNotes !== 'function') return;
    Promise.resolve()
      .then(() => face.listNotes({ paperId: id }))
      .then((data) => setNotes(Array.isArray(data?.notes) ? data.notes : []))
      .catch(() => {});
  }, [face, id]);

  // 标注按论文一次拉全：一篇论文几十条，比按页拉更省往返，
  // 也让底部清单能按页排好（Zotero 的 annotation pane 就是全篇一张表）。
  const loadAnnotations = kbrUseCallback(() => {
    if (typeof face.listAnnotations !== 'function') return;
    Promise.resolve()
      .then(() => face.listAnnotations(id))
      .then((data) => setAnnotations(Array.isArray(data?.annotations) ? data.annotations : []))
      .catch(() => {});
  }, [face, id]);

  const loadTranslations = kbrUseCallback(() => {
    Promise.resolve()
      .then(() => face.getTranslations(id))
      .then((items) => setTranslations(Array.isArray(items) ? items : []))
      .catch(() => {});
  }, [face, id]);

  // 换论文：重置一切页级状态。
  kbrUseEffect(() => {
    setPage(Math.max(1, Number(initialPage) || 1));
    setPageCount(0);
    setDetail(null);
    setWords(null);
    setWordsMap({});
    setImgSize(null);
    setZoom(null);
    setSelection(null);
    setAnchor(null);
    setCurrent(null);
    setError('');
  }, [id, initialPage]);

  kbrUseEffect(() => {
    let alive = true;
    Promise.resolve()
      .then(() => face.loadDetail(id))
      .then((data) => {
        if (!alive) return;
        setDetail(data);
        const count = Math.max(Number(data?.pageCount) || 0, Array.isArray(data?.pages) ? data.pages.length : 0);
        setPageCount(count);
      })
      .catch((err) => { if (alive) setError(err.message || t('loadError')); });
    loadTranslations();
    loadNotes();
    loadAnnotations();
    setGuide({ loading: true });
    Promise.resolve()
      .then(() => face.loadGuide(id))
      .then((data) => { if (alive) setGuide({ ...(data || {}), loading: false }); })
      .catch((err) => {
      if (!alive) return;
      // 失败原因要原样带出去：以前这里把所有失败都说成「未配置默认模型」，
      // 结果凭据缺失、超时、限流全被同一句话盖住，排障时只能猜。
      setGuide({
        card: null,
        related: [],
        loading: false,
        failed: true,
        error: { code: err?.code || '', message: err?.message || String(err || '') },
      });
    });
    return () => { alive = false; };
  }, [id, face, loadTranslations, loadNotes, loadAnnotations, t]);

  kbrUseEffect(() => {
    let alive = true;
    setWords(null);
    setSelection(null);
    setAnchor(null);
    Promise.resolve()
      .then(() => face.loadWords(id, page))
      .then((data) => {
        if (!alive) return;
        const next = data || { words: [], fallback: true };
        setWords(next);
        setWordsMap((prev) => ({ ...prev, [page]: next }));
      })
      .catch(() => {
        if (!alive) return;
        setWords({ words: [], fallback: true, width: 1000, height: 1400 });
      });
    return () => { alive = false; };
  }, [id, page, face]);

  // 连续模式：当前页前后各留一页的词层，滚过去之前就装好。
  kbrUseEffect(() => {
    if (!scrollMode || pageCount === 0) return undefined;
    let alive = true;
    const targets = [page - 1, page + 1].filter((n) => n >= 1 && n <= pageCount && !wordsMap[n]);
    for (const target of targets) {
      Promise.resolve()
        .then(() => face.loadWords(id, target))
        .then((data) => {
          if (!alive || !data) return;
          setWordsMap((prev) => (prev[target] ? prev : { ...prev, [target]: data }));
        })
        .catch(() => {});
    }
    return () => { alive = false; };
  }, [scrollMode, page, pageCount, id, face, wordsMap]);

  // 页内查找：只在当前页的词框里滑窗匹配，命中区间用于高亮和跳转。
  const findMatches = kbrUseMemo(() => {
    const needle = String(findText || '').replace(/\s+/g, '').toLowerCase();
    const words_ = words?.words;
    if (!needle || !Array.isArray(words_) || words_.length === 0) return [];
    const texts = words_.map((word) => String(word.text || '').replace(/\s+/g, '').toLowerCase());
    const out = [];
    let index = 0;
    while (index < texts.length) {
      let probe = '';
      let matched = -1;
      for (let cursor = index; cursor < Math.min(texts.length, index + 80); cursor += 1) {
        probe += texts[cursor];
        if (probe.includes(needle)) { matched = cursor; break; }
      }
      if (matched >= 0) { out.push([index, matched]); index = matched + 1; } else index += 1;
    }
    return out;
  }, [findText, words]);

  // 全文检索：输入停 250ms 再发请求（一个字一个字打就请求一次太吵）。
  //
  // face 放进 ref 而不是进依赖数组：face 就是 props，父组件一重渲染它就是新对象，
  // 放进依赖里会让这个 effect 每次渲染都重跑——而重跑会重置防抖定时器，
  // 请求永远发不出去。用 ref 取函数，依赖只留真正影响查询的三样。
  const findTimer = kbrUseRef(null);
  const findFaceRef = kbrUseRef(face);
  findFaceRef.current = face;
  kbrUseEffect(() => {
    const findFn = findFaceRef.current ? findFaceRef.current.findInPaper : null;
    if (findScope !== 'paper' || !findFn) {
      // 用函数式更新：值没变就返回同一个引用，避免「设成空数组」本身又触发一次渲染。
      setPaperHits((prev) => (prev.length ? [] : prev));
      setPaperNoText((prev) => (prev ? false : prev));
      return undefined;
    }
    const query = String(findText || '').trim();
    if (!query) {
      setPaperHits((prev) => (prev.length ? [] : prev));
      setPaperNoText((prev) => (prev ? false : prev));
      return undefined;
    }
    setPaperBusy(true);
    if (findTimer.current) clearTimeout(findTimer.current);
    findTimer.current = setTimeout(() => {
      Promise.resolve()
        .then(() => findFn(id, query))
        .then((data) => {
          setPaperHits(Array.isArray(data?.hits) ? data.hits : []);
          setPaperNoText(Boolean(data?.noText));
        })
        .catch(() => { setPaperHits([]); setPaperNoText(false); })
        .then(() => setPaperBusy(false));
    }, 250);
    return () => { if (findTimer.current) clearTimeout(findTimer.current); };
  }, [findScope, findText, id]);

  const findIndex = findMatches.length ? ((findStep % findMatches.length) + findMatches.length) % findMatches.length : 0;
  const findRange = findMatches[findIndex] || null;
  const hitWords = kbrUseMemo(() => {
    const set = new Set();
    for (const [from, to] of findMatches) {
      for (let cursor = from; cursor <= to; cursor += 1) set.add(cursor);
    }
    return set;
  }, [findMatches]);

  // 连续滚动时靠滚动位置反推当前页：词层、页码、进度上报都还认「当前页」，
  // 这样切换模式不用改下游任何逻辑。
  const onStageScroll = () => {
    if (anchor) setAnchor(null);
    if (!scrollMode) return;
    const node = stageRef.current;
    if (!node || typeof node.querySelectorAll !== 'function') return;
    const nodes = node.querySelectorAll('[data-page]');
    if (!nodes || nodes.length === 0) return;
    const top = node.getBoundingClientRect().top + 8;
    let next = Number(nodes[0].getAttribute('data-page')) || 1;
    for (const item of nodes) {
      const rect = item.getBoundingClientRect();
      if (rect.top <= top) next = Number(item.getAttribute('data-page')) || next;
      else break;
    }
    if (next !== page) setPage(next);
  };

  const naturalWidth = imgSize?.width
    || (words && !words.fallback ? words.width * SCALE : 0)
    || 900;
  const naturalHeight = imgSize?.height
    || (words && !words.fallback ? words.height * SCALE : 0)
    || Math.round(naturalWidth * 1.414);
  const fitScale = stageWidth ? Math.max(0.2, Math.min(2.4, (stageWidth - 26) / naturalWidth)) : 1;
  const scale = zoom === null ? fitScale : zoom / 100;
  const zoomLabel = Math.round(scale * 100);
  const k = SCALE * scale; // 72dpi 坐标 → 屏幕 px
  const boxWidth = naturalWidth * scale;
  const boxHeight = naturalHeight * scale;

  kbrUseEffect(() => {
    if (!findOpen || !findRange) return;
    const stage = stageRef.current;
    if (!stage || typeof stage.querySelector !== 'function') return;
    const node = stage.querySelector('.kbr-w.cur');
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [findOpen, findRange, k]);

  const stepZoom = (direction) => {
    const currentPct = Math.round(scale * 100);
    if (direction > 0) {
      const next = ZOOM_STEPS.find((value) => value > currentPct + 2);
      setZoom(next ?? ZOOM_STEPS[ZOOM_STEPS.length - 1]);
    } else {
      const lower = ZOOM_STEPS.filter((value) => value < currentPct - 2);
      setZoom(lower.length ? lower[lower.length - 1] : ZOOM_STEPS[0]);
    }
  };

  const goto = kbrUseCallback((next) => {
    const total = pageCount || 1;
    const target = Math.min(Math.max(1, Number(next) || 1), total);
    setPage(target);
    const node = stageRef.current;
    if (!node) return;
    if (!scrollMode) { node.scrollTop = 0; return; }
    // 连续模式：把目标页送到视口顶部；找不到就退回顶部（比如页面还没铺开）。
    const el = typeof node.querySelector === 'function' ? node.querySelector('[data-page="' + target + '"]') : null;
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start' });
    else node.scrollTop = 0;
  }, [pageCount, scrollMode]);

  // 续读：进入论文后拉一次进度；只有用户没显式指定页码时才自动跳回。
  kbrUseEffect(() => {
    if (detail == null) return;
    if (Number(initialPage) > 1) return;
    let alive = true;
    Promise.resolve()
      .then(() => face.getProgress?.())
      .then((map) => {
        const saved = Number(map?.[id]?.page);
        if (!alive || !Number.isFinite(saved) || saved < 2) return;
        const total = pageCount || 0;
        if (total && saved > total) return;
        setPage(saved);
        notify(`${t('resumed')}${saved}${t('resumedEnd')}`);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [detail, id, initialPage, pageCount, face, notify, t]);

  // 翻页就记一笔：本地立刻写（关页面也不丢），上报 Host 节流到 800ms。
  const progressTimer = kbrUseRef(null);
  kbrUseEffect(() => {
    if (detail == null) return undefined;
    writeLocalProgress(id, page);
    if (typeof face.setProgress !== 'function') return undefined;
    if (progressTimer.current) clearTimeout(progressTimer.current);
    progressTimer.current = setTimeout(() => {
      Promise.resolve().then(() => face.setProgress(id, page)).catch(() => {});
    }, 800);
    return () => { if (progressTimer.current) clearTimeout(progressTimer.current); };
  }, [detail, face, id, page]);

  const clearSelection = kbrUseCallback(() => {
    setSelection(null);
    setAnchor(null);
    try { window.getSelection()?.removeAllRanges(); } catch { /* ignore */ }
  }, []);

  const handleSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const text = sel.toString().trim();
    if (!text) return;
    const container = stageRef.current;
    if (!container || !container.contains(sel.anchorNode)) return;
    let range;
    try { range = sel.getRangeAt(0); } catch { return; }
    const rect = range.getBoundingClientRect();
    const stageRect = container.getBoundingClientRect();
    const hits = findWordsForText(text, words?.words);
    setSelection({ text, page, bbox: hits.length ? { xMin: hits[0].xMin, yMin: hits[0].yMin, xMax: hits[hits.length - 1].xMax, yMax: hits[hits.length - 1].yMax } : null });
    setAnchor({
      left: rect.left,
      top: rect.top,
      bottom: rect.bottom,
      paneLeft: stageRect.left,
      paneWidth: stageRect.width || container.clientWidth,
    });
  };

  const runAction = async (action) => {
    if (action === 'copy') {
      const text = selection?.text || '';
      try { await navigator.clipboard?.writeText(text); notify(t('copiedToast')); } catch { notify(t('loadError')); }
      clearSelection();
      return;
    }
    if (!selection) return;
    if (action === 'ask') {
      const question = `${id} p${selection.page}：「${truncate(selection.text, 400)}」`;
      try {
        await face.ask(question);
        notify(t('askSent'));
        clearSelection();
      } catch (err) { setError(err.message || t('loadError')); }
      return;
    }
    if (action === 'note') { setModal(true); return; }
    // translate / explain
    const payload = selection;
    setBusy(true);
    setError('');
    try {
      const result = await face.translate(payload.text, action === 'explain' ? 'explain' : 'zh-CN');
      setCurrent({
        label: action === 'explain' ? t('explain') : t('translate'),
        text: String(result || ''),
        page: payload.page,
        source: payload.text,
        pin: true,
      });
      setDrawerOpen(true);
      clearSelection();
    } catch (err) {
      setError(err.message || t('loadError'));
    } finally {
      setBusy(false);
    }
  };

  // 划一句 → 选个颜色：这是读论文最高频的动作，必须一步到位。
  const addHighlight = async (color) => {
    if (!selection || busy) return;
    setBusy(true);
    try {
      const saved = await face.addAnnotation({
        paperId: id,
        page: selection.page,
        quote: selection.text,
        color,
        bbox: selection.bbox,
      });
      if (saved && saved.id) {
        setAnnotations((prev) => {
          const rest = prev.filter((item) => item.id !== saved.id);
          return rest.concat([saved]).sort((a, b) => (a.page - b.page) || (a.at - b.at));
        });
      } else {
        loadAnnotations();
      }
      clearSelection();
      setNotesOpen(true);
      notify(t('hlAdded'));
    } catch (err) {
      setError(err.message || t('loadError'));
    } finally {
      setBusy(false);
    }
  };

  const runAnnotMutation = (annotId, runner) => {
    if (!annotId || annotInflightRef.current.has(annotId)) return;
    annotInflightRef.current.add(annotId);
    Promise.resolve()
      .then(runner)
      .catch((err) => setError(err.message || t('loadError')))
      .finally(() => { annotInflightRef.current.delete(annotId); });
  };

  const recolorAnnotation = (annotId, color) => runAnnotMutation(annotId, () =>
    face.updateAnnotation(annotId, { color }).then((saved) => {
      setAnnotations((prev) => prev.map((item) => (item.id === annotId ? { ...item, ...saved } : item)));
    }));

  const commentAnnotation = (annotId, note) => runAnnotMutation(annotId, () =>
    face.updateAnnotation(annotId, { note }).then((saved) => {
      setAnnotations((prev) => prev.map((item) => (item.id === annotId ? { ...item, ...saved } : item)));
      notify(t('hlUpdated'));
    }));

  // 复制引用：读到一句要引的话，直接得到「作者, 年, pN」。
  // 写综述时真正需要的是这个，而不是把原文再抄一遍。
  const copyCitation = async (item) => {
    if (!item) return;
    const paper = detail?.paper || {};
    // authors 是 'Surname, Given' 的数组：引用里只留姓，全文写进去太啰嗦。
    const first = Array.isArray(paper.authors) && paper.authors.length
      ? String(paper.authors[0]).split(',')[0].trim()
      : '';
    const year = paper.year ? String(paper.year) : '';
    const who = first ? (paper.authors.length > 1 ? first + ' 等' : first) : (paper.title || id);
    const text = [who, year, 'p' + item.page].filter(Boolean).join(', ') + (item.quote ? '：' + item.quote : '');
    try {
      await navigator.clipboard?.writeText(text);
      notify(t('hlCitation'));
    } catch {
      notify(t('loadError'));
    }
  };

  // 整篇导出：写综述时要的是「这篇我标了哪几句」，一条条复制太慢。
  // 按页排好、带上引文，直接能贴进笔记或草稿。
  const exportAllAnnotations = async () => {
    const rows = (annotations || []).slice().sort((a, b) => (a.page - b.page) || ((a.at || 0) - (b.at || 0)));
    if (rows.length === 0) return;
    const paper = detail?.paper || {};
    const head = [paper.title || id, Array.isArray(paper.authors) ? paper.authors.join('; ') : '', paper.year || '', paper.journal || '']
      .filter(Boolean).join('. ');
    const body = rows.map((item) => 'p' + item.page + ' — ' + (item.quote || '') + (item.note ? String.fromCharCode(10) + '   > ' + item.note : ''));
    const text = [head, '', ...body].join(String.fromCharCode(10));
    try {
      await navigator.clipboard?.writeText(text);
      notify(t('hlExported'));
    } catch {
      notify(t('loadError'));
    }
  };

  // 点页面上已有的高亮：直接进编辑态。Zotero 的手感是「标记就在纸上」，
  // 改色、加一句话都从那一块出发，而不是回列表里找。
  const openAnnotation = (item) => {
    setNotesOpen(true);
    setEditingAnnot(item.id);
  };

  const removeAnnotation = (annotId) => {
    if (!annotId || annotInflightRef.current.has(annotId)) return;
    annotInflightRef.current.add(annotId);
    Promise.resolve()
      .then(() => face.deleteAnnotation(annotId))
      .then(() => {
        setAnnotations((prev) => prev.filter((item) => item.id !== annotId));
        notify(t('hlRemoved'));
      })
      .catch((err) => setError(err.message || t('loadError')))
      .finally(() => { annotInflightRef.current.delete(annotId); });
  };

  const pinCurrent = async (item) => {
    try {
      await face.addTranslation(id, item.page, { text: item.source, result: item.text });
      setCurrent(null);
      loadTranslations();
      notify(t('pinToast'));
    } catch (err) { setError(err.message || t('loadError')); }
  };

  // 记笔记：存插件 state，带页码与原文，随时可改可删。
  const saveNote = async (text, tags) => {
    if (!selection) return;
    setBusy(true);
    try {
      await face.addNote({
        paperId: id,
        page: selection.page,
        quote: selection.text,
        bbox: selection.bbox,
        text,
        tags,
      });
      setModal(false);
      clearSelection();
      notify(t('noteToast'));
      loadNotes();
      Promise.resolve().then(() => face.setRead(id, true)).catch(() => {});
    } catch (err) {
      setError(err.message || t('loadError'));
    } finally {
      setBusy(false);
    }
  };

  const submitWriteback = async (note) => {
    if (!selection) return;
    setBusy(true);
    try {
      await face.writeback(id, selection.page, note, selection.text);
      setModal(false);
      clearSelection();
      notify(t('writebackToast'));
      Promise.resolve().then(() => face.setRead(id, true)).catch(() => {});
    } catch (err) {
      setError(err.code === 'note_changed' ? t('writebackConflict') : (err.message || t('loadError')));
    } finally {
      setBusy(false);
    }
  };

  const removeNote = (noteId) => {
    Promise.resolve()
      .then(() => face.deleteNote(noteId))
      .then(() => {
        setNotes((prev) => prev.filter((note) => note.id !== noteId));
        notify(t('noteDeleted'));
      })
      .catch((err) => setError(err.message || t('loadError')));
  };

  const generateGuide = async (targetId, force) => {
    setGuide((prev) => ({ ...(prev || {}), loading: true }));
    try {
      const data = await face.generateGuide(targetId, force);
      setGuide({ ...(data || {}), loading: false });
    } catch (err) {
      setGuide((prev) => ({ ...(prev || {}), loading: false }));
      setError(err.message || t('loadError'));
    }
  };

  // 目录只抽一次：同一篇的标题不会变，重复请求纯浪费。
  const openToc = () => {
    const next = !tocOpen;
    setTocOpen(next);
    if (!next || toc !== null || tocBusy) return;
    if (typeof face.paperOutline !== 'function') { setToc([]); return; }
    setTocBusy(true);
    Promise.resolve()
      .then(() => face.paperOutline(id))
      .then((data) => setToc(Array.isArray(data) ? data : (data?.outline || [])))
      .catch(() => setToc([]))
      .then(() => setTocBusy(false));
  };

  // 相关论文：库内引文雪球。开着才拉，别在每篇论文打开时就发一次请求。
  const openRelated = () => {
    const next = !relatedOpen;
    setRelatedOpen(next);
    if (!next || related !== null) return;
    if (typeof face.paperRelated !== 'function') { setRelated({}); return; }
    Promise.resolve()
      .then(() => face.paperRelated(id))
      .then((data) => setRelated(data || {}))
      .catch(() => setRelated({}));
  };

  // 导出 Markdown：写综述要拿走的是「原文 + 我的批注」这份清单。
  const exportMarkdown = () => {
    const paper = detail && detail.paper ? detail.paper : { id };
    const markdown = annotationsToMarkdown(paper, annotations, notes);
    const name = String(paper.id || id).replace(/[^A-Za-z0-9._-]/g, '-') + '-annotations.md';
    if (downloadTextFile(name, markdown)) notify(t('exportMdDone'));
    else notify(t('loadError'));
  };
  const figureUrl = `${API_BASE}/papers/${encodeURIComponent(id)}/figure?page=${page}`;
  // 当前页的标注：画在页面上，也决定底部清单里的高亮条目。
  const pageAnnotations = kbrUseMemo(
    () => (annotations || []).filter((item) => Number(item.page) === Number(page)),
    [annotations, page],
  );
  const showWords = !pureImage && words && !words.fallback && Array.isArray(words.words) && words.words.length > 0;
  // 三种视图：加载中 / 有页面（stage）/ 只有题录（摘要视图）。
  // 注意不能用 "pageCount>0" 单独判定首帧：detail 还没到时 pageCount 是 0，
  // 若此时不挂载 stage，stageRef 就是 null，useElementWidth 量不到宽度，
  // fitScale 会一直停在 1（100%），页面按原始 1275px 溢出。
  const view = detail == null ? 'loading' : (pageCount > 0 ? 'pages' : 'abstract');

  return h('div', { className: 'kbr-root kbr-reader' + (focusMode ? ' focus' : '') + ' kbr-reader-legacy' },
    fallbackNote
      ? h('div', { className: 'kbr-fallback-banner' },
        h(Icon, { name: 'alert', size: 12 }),
        h('span', null, t('pdfFallback') + ' · ' + String(fallbackNote).slice(0, 80)))
      : null,
    h(GuideCard, {
      t, id, guide, guideLoading: guide?.loading,
      generateGuide, openPaper: face.openPaper,
    }),
    view === 'pages' ? h(ReaderToolbar, {
      t, page, pageCount, zoomLabel, pureImage, scrollMode,
      hasPdf: Boolean(detail?.paper?.hasPdf),
      findOpen,
      onToggleFind: () => setFindOpen((value) => !value),
      onGoto: goto,
      onZoom: stepZoom,
      onFit: () => setZoom(null),
      onToggleLayer: () => setPureImage((value) => !value),
      onToggleScroll: () => setScrollMode((value) => !value),
      scrollMode,
      onToggleToc: openToc,
      tocOpen,
      thumbsOpen,
      onToggleThumbs: () => setThumbsOpen((value) => !value),
      focusMode,
      onToggleFocus: () => setFocusMode((value) => !value),
      relatedOpen,
      onToggleRelated: openRelated,
      onOpenPdf: () => {
        const url = `${API_BASE}/papers/${encodeURIComponent(id)}/pdf`;
        try { window.open(url, '_blank', 'noopener'); } catch { setError(t('loadError')); }
      },
    }) : null,
      view === 'pages' && findOpen
        ? h(FindBar, {
          t,
          value: findText,
          scope: findScope,
          page,
          hits: findMatches.length,
          active: findIndex,
          busy: false,
          paperHits,
          paperBusy,
          noText: paperNoText,
          onChange: (next) => { setFindText(next); setFindStep(0); },
          onStep: (direction) => setFindStep((value) => value + direction),
          onScope: (next) => { setFindScope(next); setFindStep(0); },
          // 全文命中点某一页：跳过去，词层会定位到那一页的首个命中。
          onPickPage: (target) => { goto(target); setFindStep(0); },
          onClose: () => { setFindOpen(false); setFindText(''); },
        })
        : null,
      view === 'pages' && thumbsOpen
        ? h(ThumbStrip, {
          t, id, page, pageCount,
          thumbUrl: (target) => (typeof face.paperThumbUrl === 'function'
            ? face.paperThumbUrl(id, target, 96)
            : API_BASE + '/papers/' + encodeURIComponent(id) + '/thumb?page=' + target + '&width=96'),
          onPick: (target) => { goto(target); setThumbsOpen(false); },
          onClose: () => setThumbsOpen(false),
        })
        : null,
    error ? h(KbrError, null, error) : null,
    h('div', { className: 'kbr-readwrap' },
      view === 'pages' ? (scrollMode ? h('div', {
        className: 'kbr-stage scroll',
        ref: stageRef,
        onMouseUp: handleSelection,
        onTouchEnd: handleSelection,
        onScroll: onStageScroll,
        onKeyDown: (event) => {
          if (event.key === '=' || event.key === '+') { event.preventDefault(); stepZoom(1); }
          else if (event.key === '-') { event.preventDefault(); stepZoom(-1); }
        },
        tabIndex: -1,
      },
        Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNo) => h(ScrollPage, {
          key: pageNo,
          t,
          pageNo,
          width: boxWidth,
          height: boxHeight,
          imgUrl: API_BASE + '/papers/' + encodeURIComponent(id) + '/figure?page=' + pageNo,
          words: wordsMap[pageNo],
          k,
          hitSet: pageNo === page ? hitWords : null,
          findRange: pageNo === page ? findRange : null,
          annotations: (annotations || []).filter((item) => Number(item.page) === pageNo),
          pureImage,
          onPickAnnot: openAnnotation,
          mark: pageNo === page && selection?.bbox ? selection.bbox : null,
          activeId: editingAnnot,
        }))) : h('div', {
        className: 'kbr-stage',
        ref: stageRef,
        onMouseUp: handleSelection,
        onTouchEnd: handleSelection,
        onScroll: () => { if (anchor) setAnchor(null); },
        onKeyDown: (event) => {
          if (event.key === 'ArrowLeft') { event.preventDefault(); goto(page - 1); }
          else if (event.key === 'ArrowRight') { event.preventDefault(); goto(page + 1); }
          else if (event.key === '=' || event.key === '+') { event.preventDefault(); stepZoom(1); }
          else if (event.key === '-') { event.preventDefault(); stepZoom(-1); }
        },
        tabIndex: -1,
      },
        h('div', {
          className: 'kbr-page-box',
          style: { width: boxWidth, height: boxHeight, position: 'relative' },
        },
          h('div', {
            className: 'kbr-page-inner',
            style: { width: boxWidth, height: boxHeight },
          },
            h('img', {
              src: figureUrl,
              alt: `page ${page}`,
              draggable: false,
              onLoad: (event) => {
                const img = event.currentTarget;
                if (img.naturalWidth > 0) setImgSize({ width: img.naturalWidth, height: img.naturalHeight });
              },
              onError: () => setError(t('loadError')),
            }),
            showWords
              ? h('div', { className: 'kbr-words' },
                words.words.map((word, index) => h('span', {
                  key: index,
                  className: `kbr-w${hitWords.has(index) ? ' hit' : ''}${findRange && index >= findRange[0] && index <= findRange[1] ? ' cur' : ''}`,
                  style: {
                    left: `${word.xMin * k}px`,
                    top: `${word.yMin * k}px`,
                    width: `${Math.max(1, (word.xMax - word.xMin) * k)}px`,
                    height: `${Math.max(1, (word.yMax - word.yMin) * k)}px`,
                    fontSize: `${Math.max(5, (word.yMax - word.yMin) * k * 0.86)}px`,
                    lineHeight: `${Math.max(1, (word.yMax - word.yMin) * k)}px`,
                  },
                }, word.text)))
              : null,
            h(HighlightLayer, { items: pageAnnotations, k, onPick: openAnnotation, activeId: editingAnnot }),
            selection?.bbox && showWords
              ? h('span', {
                className: 'kbr-mark',
                style: {
                  left: `${selection.bbox.xMin * k}px`,
                  top: `${selection.bbox.yMin * k}px`,
                  width: `${(selection.bbox.xMax - selection.bbox.xMin) * k}px`,
                  height: `${(selection.bbox.yMax - selection.bbox.yMin) * k}px`,
                },
              })
              : null)),
        words && words.fallback && !pureImage
          ? h('div', { className: 'kbr-note' }, h(Icon, { name: 'alert', size: 13 }), h('span', null, t('noTextLayer')))
          : null))
        : (view === 'abstract'
          ? h(AbstractView, { t, paper: detail.paper })
          : h('div', { className: 'kbr-abs' }, h(KbrSkeleton, { rows: 5 }))),

      view === 'pages' && relatedOpen
        ? h(RelatedPanel, {
          t, data: related,
          onOpen: (target) => { setRelatedOpen(false); if (face.openPaper) face.openPaper(target, 1); },
          onClose: () => setRelatedOpen(false),
        })
        : null,
      focusMode
        ? h('button', {
          type: 'button',
          className: 'kbr-focus-exit',
          title: t('focusExit'),
          'aria-label': t('focusExit'),
          onClick: () => setFocusMode(false),
        }, h(Icon, { name: 'eye', size: 14 }))
        : null,      view === 'pages' && tocOpen
        ? h(OutlinePanel, {
          t,
          open: tocOpen,
          items: toc,
          page,
          busy: tocBusy,
          onPick: (item) => { goto(item.page); setTocOpen(false); },
          onClose: () => setTocOpen(false),
        })
        : null,

    ),
    h(AnnotationsDrawer, {
      t,
      open: notesOpen,
      onToggle: () => setNotesOpen((value) => !value),
      annotations,
      notes,
      busy,
      onJump: goto,
      onRemove: removeAnnotation,
      onRecolor: recolorAnnotation,
      onComment: commentAnnotation,
      onRemoveNote: removeNote,
      onCopyCitation: copyCitation,
      onExportAll: exportAllAnnotations,
      onExportMd: exportMarkdown,
      focusId: editingAnnot,
      onFocusHandled: () => setEditingAnnot(''),
    }),
    h(TranslationDrawer, {
      t,
      open: drawerOpen,
      onToggle: () => setDrawerOpen((value) => !value),
      items: translations,
      current,
      onPin: pinCurrent,
      onClearCurrent: () => setCurrent(null),
    }),
    h(BubbleColors, { t, anchor, busy, onPick: addHighlight }),
    h(BubbleMenu, { t, anchor, count: selection ? Array.from(selection.text).length : 0, busy, onAction: runAction }),
    modal && selection
      ? h(NoteModal, {
        t, text: selection.text, page: selection.page, busy,
        onCancel: () => setModal(false),
        onSubmit: saveNote,
        onWriteback: submitWriteback,
      })
      : null,
    toast ? h('div', { className: 'kbr-toast' }, h(Icon, { name: 'check', size: 12 }), h('span', null, toast)) : null,
  );
}

    // ===== parts/41-pdf-engine.js ============================================
// ===========================================================================
// 41-pdf-engine — PDF.js chunk 加载、文档缓存、坐标换算、目录/查找/链接。
//
// v2 的核心变化：不再把 PDF 当 150dpi 页图看，而是用 PDF.js 在浏览器里
// 重新排一遍。文字是文字，缩放是重渲染，目录/链接/查找都来自 PDF 本身。
//
// Host 侧完全不动：PDF 从 /papers/:id/pdf 拿，标注/笔记仍走旧接口。
// ===========================================================================

const PDF_CHUNK = './client.pdf.js';
const PDF_DOC_LIMIT = 2;
const PDF_RELEASE_DELAY = 60 * 1000;
const PDF_MAX_MATCHES = 300;

let pdfEnginePromise = null;

/**
 * PDF.js 的 CMap 与 14 个标准字体数据不随 engine chunk 内嵌：缺了它们，
 * 未嵌入字体的老 PDF 会回退/警告，CJK 旧编码还可能直接抽错字。
 * Host 的 /assets/pdfjs 路由提供随包分发的数据，这里只把绝对 URL 交给 chunk。
 */
function pdfAssetBase(kind) {
  const rel = `${API_BASE}/assets/pdfjs/${kind}/`;
  try {
    if (typeof location !== 'undefined' && location && location.href) {
      return new URL(rel, location.href).href;
    }
  } catch { /* fall through */ }
  return rel;
}

function installPdfResources() {
  if (typeof globalThis === 'undefined') return;
  try {
    globalThis.__lecteroPdfResources = {
      cMapUrl: pdfAssetBase('cmaps'),
      standardFontDataUrl: pdfAssetBase('standard_fonts'),
    };
  } catch { /* ignore: chunk falls back to warnings, reader still works */ }
}

/** 懒加载 PDF.js chunk；第一次打开有 PDF 的论文才付这 6.8MB 的代价。 */
function loadPdfEngine() {
  if (pdfEnginePromise) return pdfEnginePromise;
  installPdfResources();
  if (typeof require === 'undefined' || !require || typeof require.async !== 'function') {
    return Promise.reject(new Error('PDF engine is unavailable in this environment'));
  }
  pdfEnginePromise = require.async(PDF_CHUNK).then((mod) => {
    if (!mod || typeof mod.openPdf !== 'function') throw new Error('PDF engine export missing');
    const lib = typeof globalThis !== 'undefined' ? globalThis.pdfjsLib : null;
    if (!lib) throw new Error('pdfjsLib global missing');
    // pdfjsViewer.TextLayerBuilder 才是完整实现：endOfContent、selecting 状态、
    // 全局选区监听和复制规范化都在里面；直接用 TextLayer 会漏掉这些。
    const viewer = typeof globalThis !== 'undefined' ? globalThis.pdfjsViewer : null;
    return { openPdf: mod.openPdf, lib, viewer };
  }).catch((error) => {
    pdfEnginePromise = null;
    throw error;
  });
  return pdfEnginePromise;
}

function pdfEngineAvailable() {
  return typeof require !== 'undefined' && require && typeof require.async === 'function';
}

// ---------------------------------------------------------------------------
// 文档缓存：两个 tab 同时开同一篇时共用一个 PDFDocument；关闭后延迟释放。
// PDF 文档体积大，缓存 2 篇足够在 tab 之间来回切，又不至于把内存吃满。
// ---------------------------------------------------------------------------
const pdfDocCache = new Map();

function acquirePdfDocument(id, onState) {
  let record = pdfDocCache.get(id);
  if (!record) {
    const controller = new AbortController();
    const entry = {
      id,
      refs: 0,
      controller,
      timer: null,
      disposed: false,
      pageSizes: null,
      textCache: new Map(),
      promise: null,
      doc: null,
      session: null,
    };
    entry.promise = (async () => {
      const url = `${API_BASE}/papers/${encodeURIComponent(id)}/pdf`;
      const response = await fetch(url, {
        signal: controller.signal,
        credentials: 'same-origin',
        headers: { accept: 'application/pdf' },
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(detail || `PDF HTTP ${response.status}`);
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (onState) onState({ phase: 'engine' });
      const engine = await loadPdfEngine();
      if (controller.signal.aborted) throw new DOMException('aborted', 'AbortError');
      if (onState) onState({ phase: 'open', bytes: bytes.byteLength });
      const session = engine.openPdf(bytes, controller.signal, (error) => {
        if (onState) onState({ phase: 'worker-error', error });
      });
      const doc = await session.document;
      entry.doc = doc;
      entry.session = session;
      entry.lib = engine.lib;
      entry.viewer = engine.viewer;
      if (entry.disposed) {
        try { session.dispose(); } catch { /* ignore */ }
      }
      return entry;
    })();
    entry.promise.catch(() => {
      if (pdfDocCache.get(id) === entry) pdfDocCache.delete(id);
    });
    pdfDocCache.set(id, entry);
    // 新条目先记一次引用再 prune：否则 prune 看到 refs=0/lastUsed 未设，
    // 会把这个刚注册的条目当最旧项 dispose 掉，下一行 get(id) 就是 undefined。
    entry.refs = 1;
    entry.lastUsed = Date.now();
    prunePdfCache();
    record = entry;
  } else {
    record.refs += 1;
    record.lastUsed = Date.now();
    if (record.timer) { clearTimeout(record.timer); record.timer = null; }
  }
  return record.promise.then((entry) => {
    let released = false;
    return {
      id,
      doc: entry.doc,
      lib: entry.lib,
      viewer: entry.viewer,
      pageSizes: entry.pageSizes,
      textCache: entry.textCache,
      entry,
      release() {
        if (released) return;
        released = true;
        entry.refs = Math.max(0, entry.refs - 1);
        if (entry.refs === 0 && !entry.timer) {
          entry.timer = setTimeout(() => disposePdfEntry(entry), PDF_RELEASE_DELAY);
        }
      },
    };
  }, (error) => {
    // 加载失败也要把 acquire 时加的 ref 还回去，否则条目会永远 refs>0。
    record.refs = Math.max(0, record.refs - 1);
    throw error;
  });
}

function disposePdfEntry(entry) {
  entry.timer = null;
  if (entry.refs > 0) return;
  entry.disposed = true;
  if (pdfDocCache.get(entry.id) === entry) pdfDocCache.delete(entry.id);
  try { entry.session?.dispose(); } catch { /* ignore */ }
  entry.doc = null;
  entry.textCache?.clear();
}

function prunePdfCache() {
  if (pdfDocCache.size <= PDF_DOC_LIMIT) return;
  const idle = [...pdfDocCache.values()]
    .filter((entry) => entry.refs === 0)
    .sort((a, b) => (a.lastUsed || 0) - (b.lastUsed || 0));
  while (pdfDocCache.size > PDF_DOC_LIMIT && idle.length) {
    const victim = idle.shift();
    if (victim.timer) { clearTimeout(victim.timer); victim.timer = null; }
    disposePdfEntry(victim);
  }
}

/** 预扫描所有页的 72dpi 尺寸：连续滚动需要先有 shell 高度，滚动条才不跳。 */
async function readPdfPageSizes(doc) {
  const count = Number(doc?.numPages) || 0;
  const sizes = new Array(count + 1);
  if (count === 0) return sizes;
  let next = 1;
  const workers = Array.from({ length: Math.min(8, count) }, async () => {
    while (next <= count) {
      const pageNo = next;
      next += 1;
      try {
        const page = await doc.getPage(pageNo);
        const viewport = page.getViewport({ scale: 1, rotation: totalPageRotation(page, 0) });
        sizes[pageNo] = { width: viewport.width, height: viewport.height };
      } catch {
        sizes[pageNo] = { width: 612, height: 792 };
      }
    }
  });
  await Promise.all(workers);
  return sizes;
}

/** 页面尺寸只扫一次；连续滚动和 fit-page 都靠它。 */
async function ensurePdfPageSizes(entry) {
  const internal = entry?.entry || entry;
  if (!internal || !internal.doc) return null;
  if (!internal.pageSizesPromise) {
    internal.pageSizesPromise = readPdfPageSizes(internal.doc).catch((error) => {
      internal.pageSizesPromise = null;
      throw error;
    });
  }
  internal.pageSizes = await internal.pageSizesPromise;
  if (entry && entry !== internal) entry.pageSizes = internal.pageSizes;
  return internal.pageSizes;
}

// ---------------------------------------------------------------------------
// 坐标：对外 bbox 一律是「72dpi、左上角原点」。PDF.js 的 viewport 是
// 「CSS px、按 rotation 转好的左上角原点」，convertToViewportPoint 收的却是
// PDF 原生左下角坐标，所以进出都要翻一次 y。
// ---------------------------------------------------------------------------

/** CropBox 的 yMin 不一定是 0；翻 y 时要用 viewBox 的 yMax，而不是页高。 */
function viewportBaseY(viewport, pageHeight) {
  const box = viewport && viewport.viewBox;
  if (box && typeof box.length === 'number' && box.length === 4 && Number.isFinite(Number(box[3]))) return Number(box[3]);
  return pageHeight;
}

function pdfRectToCss(viewport, pageHeight, rect) {
  if (!rect || !viewport) return null;
  const x1 = Number(rect.xMin);
  const x2 = Number(rect.xMax);
  const y1 = Number(rect.yMin);
  const y2 = Number(rect.yMax);
  if (![x1, x2, y1, y2].every(Number.isFinite)) return null;
  const baseY = viewportBaseY(viewport, pageHeight);
  // 旧数据存的是「左上角原点」，先翻成 PDF 原生左下角；Zotero 导入的 rects
  // 本来就是 PDF 原生坐标（bbox.origin === 'pdf-bottom-left'），直接用。
  const native = rect.origin === 'pdf-bottom-left'
    ? [[x1, y1], [x2, y1], [x1, y2], [x2, y2]]
    : [[x1, baseY - y1], [x2, baseY - y1], [x1, baseY - y2], [x2, baseY - y2]];
  const points = native.map(([x, y]) => viewport.convertToViewportPoint(x, y));
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return {
    left,
    top,
    width: Math.max(1, Math.max(...xs) - left),
    height: Math.max(1, Math.max(...ys) - top),
  };
}

function cssRectToPdf(viewport, pageHeight, rect) {
  if (!rect || !viewport) return null;
  const x1 = Number(rect.left);
  const y1 = Number(rect.top);
  const x2 = x1 + Number(rect.width);
  const y2 = y1 + Number(rect.height);
  if (![x1, x2, y1, y2].every(Number.isFinite)) return null;
  const baseY = viewportBaseY(viewport, pageHeight);
  const points = [
    [x1, y1],
    [x2, y1],
    [x1, y2],
    [x2, y2],
  ].map(([x, y]) => {
    const point = viewport.convertToPdfPoint(x, y);
    return [point[0], baseY - point[1]];
  });
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  return {
    xMin: Math.min(...xs),
    yMin: Math.min(...ys),
    xMax: Math.max(...xs),
    yMax: Math.max(...ys),
  };
}

/** PDF 页自身的 /Rotate 必须叠加用户旋转；否则 90° 横页会显示反。 */
function totalPageRotation(page, userRotation = 0) {
  const pageRotate = Number(page?.rotate) || 0;
  const user = Number(userRotation) || 0;
  return ((pageRotate + user) % 360 + 360) % 360;
}

function pageHeightOf(page) {
  try {
    const view = page.view;
    if (Array.isArray(view) && view.length === 4) return Math.abs(view[3] - view[1]);
  } catch { /* ignore */ }
  return 792;
}

/** 把一次 DOM Range 选区拆成每行一个 PDF 矩形。 */
function selectionToPdfRects(range, pageEl, viewport, pageHeight) {
  if (!range || !pageEl || !viewport) return [];
  const pageRect = pageEl.getBoundingClientRect();
  let rects;
  try { rects = range.getClientRects(); } catch { return []; }
  const out = [];
  for (const raw of rects) {
    if (!raw || raw.width < 0.5 || raw.height < 0.5) continue;
    const rect = {
      left: raw.left - pageRect.left,
      top: raw.top - pageRect.top,
      width: raw.width,
      height: raw.height,
    };
    // 只保留真正落在本页内的部分，避免跨页选区把别的页坐标带进来。
    if (rect.top + rect.height < 0 || rect.top > pageRect.height) continue;
    const box = cssRectToPdf(viewport, pageHeight, rect);
    if (box) out.push(box);
  }
  return mergePdfRects(out);
}

/** 同一行的多个小矩形并成一个，减少标注层节点。 */
function mergePdfRects(rects) {
  if (!Array.isArray(rects) || rects.length < 2) return rects || [];
  const sorted = rects.slice().sort((a, b) => (a.yMin - b.yMin) || (a.xMin - b.xMin));
  const out = [];
  for (const rect of sorted) {
    const last = out[out.length - 1];
    const sameLine = last
      && Math.abs(last.yMin - rect.yMin) < Math.max(2, (last.yMax - last.yMin) * 0.45)
      && Math.abs(last.yMax - rect.yMax) < Math.max(2, (last.yMax - last.yMin) * 0.45);
    const closeX = last && rect.xMin - last.xMax < Math.max(6, (last.yMax - last.yMin) * 0.8);
    if (sameLine && closeX) {
      last.xMax = Math.max(last.xMax, rect.xMax);
      last.yMin = Math.min(last.yMin, rect.yMin);
      last.yMax = Math.max(last.yMax, rect.yMax);
    } else {
      out.push({ ...rect });
    }
  }
  return out;
}

function bboxOrigin(bbox) {
  const raw = String(bbox?.rectsOrigin || bbox?.origin || '').toLowerCase();
  return raw === 'pdf-bottom-left' || raw === 'bottom-left' || raw === 'zotero' ? 'pdf-bottom-left' : 'top-left';
}

function bboxRects(bbox) {
  if (!bbox || typeof bbox !== 'object') return [];
  if (Array.isArray(bbox.rects) && bbox.rects.length) {
    const origin = bboxOrigin(bbox);
    const out = [];
    for (const rect of bbox.rects) {
      // Zotero 的 position.rects 是数字数组 [x1,y1,x2,y2]（PDF 左下角原点）。
      if (Array.isArray(rect) && rect.length >= 4) {
        const [xMin, yMin, xMax, yMax] = rect.map((value) => Number(value));
        if ([xMin, yMin, xMax, yMax].every(Number.isFinite)) out.push({ xMin, yMin, xMax, yMax, origin });
        continue;
      }
      if (rect && Number.isFinite(Number(rect.xMin)) && Number.isFinite(Number(rect.xMax))
        && Number.isFinite(Number(rect.yMin)) && Number.isFinite(Number(rect.yMax))) {
        out.push({ ...rect, xMin: Number(rect.xMin), yMin: Number(rect.yMin), xMax: Number(rect.xMax), yMax: Number(rect.yMax), origin });
      }
    }
    return out;
  }
  if (Number.isFinite(Number(bbox.xMin)) && Number.isFinite(Number(bbox.xMax))
    && Number.isFinite(Number(bbox.yMin)) && Number.isFinite(Number(bbox.yMax))) {
    return [{ ...bbox, xMin: Number(bbox.xMin), yMin: Number(bbox.yMin), xMax: Number(bbox.xMax), yMax: Number(bbox.yMax), origin: bboxOrigin(bbox) }];
  }
  // 极老的 bbox 用 x/y/w/h；顺手兼容一下。
  if (Number.isFinite(Number(bbox.x)) && Number.isFinite(Number(bbox.y))
    && Number.isFinite(Number(bbox.w)) && Number.isFinite(Number(bbox.h))) {
    return [{
      xMin: Number(bbox.x),
      yMin: Number(bbox.y),
      xMax: Number(bbox.x) + Number(bbox.w),
      yMax: Number(bbox.y) + Number(bbox.h),
      origin: 'top-left',
    }];
  }
  return [];
}

function bboxMark(bbox) {
  const mark = String(bbox?.mark || bbox?.kind || 'highlight').toLowerCase();
  return mark === 'underline' || mark === 'strikeout' ? mark : 'highlight';
}

// ---------------------------------------------------------------------------
// 文本与查找
// ---------------------------------------------------------------------------

async function getPageTextItems(doc, pageNo, cache) {
  if (cache && cache.has(pageNo)) return cache.get(pageNo);
  const page = await doc.getPage(pageNo);
  const content = await page.getTextContent({ includeMarkedContent: false });
  const items = Array.isArray(content?.items) ? content.items.filter((item) => item && typeof item.str === 'string') : [];
  if (cache) cache.set(pageNo, items);
  return items;
}

/**
 * PDF 的 text item 经常不带空格：标题可能被拆成单个字母，正文又可能按词切。
 * 有几何信息时看字距；没有时用「两个多字符词」做保守判断，避免 F A S T。
 */
function normalizeSnippetText(value) {
  const raw = String(value || '');
  // PDF.js 遇到字距很大的标题会输出 "FA S T" / "T R A C K"；这是排版空格，
  // 不是词间空格。全部 1–2 字母的 3 段以上 token 直接拼回去。
  const tokens = raw.trim().split(/\s+/);
  if (tokens.length >= 3 && tokens.every((token) => /^[A-Za-z]{1,2}$/.test(token))) {
    return tokens.join('');
  }
  return raw;
}

function joinTextItems(items) {
  let out = '';
  let prevItem = null;
  for (const item of items || []) {
    const text = normalizeSnippetText(item?.str || '');
    if (!text) continue;
    if (!out) { out = text; prevItem = item; continue; }
    const prevChar = out[out.length - 1];
    const nextChar = text[0];
    const cjk = /[\u3400-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;
    let needSpace = /\s$/.test(out) || /^\s/.test(text);
    if (!needSpace && !cjk.test(prevChar) && !cjk.test(nextChar)) {
      const prevText = normalizeSnippetText(prevItem?.str || '');
      const prevLen = prevText.trim().length;
      const nextLen = text.trim().length;
      const alnum = /[A-Za-z0-9]$/.test(prevChar) && /^[A-Za-z0-9]/.test(nextChar);
      if (alnum && (prevLen > 1 || nextLen > 1)) needSpace = true;
      try {
        const p = prevItem?.transform;
        const n = item?.transform;
        if (p && n) {
          const size = Math.hypot(p[2], p[3]) || 10;
          const prevEnd = Number(p[4]) + (Number(prevItem.width) || 0);
          const gap = Number(n[4]) - prevEnd;
          const lineY = Math.abs(Number(n[5]) - Number(p[5]));
          if (gap > size * 0.18 || lineY > size * 0.5) needSpace = true;
        }
      } catch { /* ignore */ }
    }
    out += (needSpace ? ' ' : '') + text;
    prevItem = item;
  }
  return out.replace(/\s+/g, ' ').trim();
}

function normalizeQuery(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

/**
 * 在页文本里找所有命中。PDF 的 text item 经常把一行拆成很多段（尤其中文），
 * 所以先拼成无空格串再匹配，query 里的空格也去掉；返回 item 区间，供画框。
 *
 * 英文额外做整词判断：`shear` 不命中 `shearwave`，但 `shear wave` 仍能命中
 * `Shear-wave` 和跨行拆开的 `shear` / `wave`。
 */
const PDF_SEARCH_INDEX = new WeakMap();

/** 一页的 compact 文本只拼一次：全文反复搜同一篇时不必每次重建字符表。 */
function pdfSearchIndexFor(items) {
  if (PDF_SEARCH_INDEX.has(items)) return PDF_SEARCH_INDEX.get(items);
  const chars = [];
  for (let index = 0; index < items.length; index += 1) {
    const text = String(items[index]?.str || '');
    for (let cursor = 0; cursor < text.length; cursor += 1) {
      chars.push({ ch: text[cursor], item: index });
    }
  }
  const isWordChar = (ch) => /[A-Za-z0-9_]/.test(ch || '');
  let compact = '';
  const map = [];
  const startBoundary = [];
  const endBoundary = [];
  for (let index = 0; index < chars.length; index += 1) {
    const ch = chars[index].ch;
    if (/[\s-]/.test(ch)) continue;
    compact += ch.toLowerCase();
    map.push(chars[index].item);
    startBoundary.push(index === 0 || !isWordChar(chars[index - 1].ch));
    endBoundary.push(index === chars.length - 1 || !isWordChar(chars[index + 1].ch));
  }
  const index = { compact, map, startBoundary, endBoundary };
  PDF_SEARCH_INDEX.set(items, index);
  return index;
}

function searchPdfItems(items, query, limit = PDF_MAX_MATCHES) {
  const needle = normalizeQuery(query).replace(/[\s-]+/g, '').toLowerCase();
  if (!needle || !Array.isArray(items) || items.length === 0) return [];
  const haystack = pdfSearchIndexFor(items);
  if (!haystack.compact) return [];
  const isWordQuery = /^[\x00-\x7F]+$/.test(needle) && /[A-Za-z0-9]/.test(needle);
  const out = [];
  let from = 0;
  while (out.length < limit) {
    const at = haystack.compact.indexOf(needle, from);
    if (at < 0) break;
    const end = at + needle.length - 1;
    if (isWordQuery && (!haystack.startBoundary[at] || !haystack.endBoundary[end])) {
      from = at + 1;
      continue;
    }
    const fromItem = haystack.map[at] ?? 0;
    const toItem = haystack.map[Math.min(haystack.map.length - 1, end)] ?? fromItem;
    out.push({ fromItem, toItem, at, length: needle.length });
    from = at + Math.max(1, needle.length);
  }
  return out;
}

function itemCssRect(item, viewport, lib) {
  if (!item || !viewport) return null;
  try {
    const transform = lib.Util.transform(viewport.transform, item.transform);
    const fontHeight = Math.hypot(transform[2], transform[3]) || 10;
    const left = transform[4];
    const top = transform[5] - fontHeight;
    const width = Math.max(1, (Number(item.width) || 0) * viewport.scale);
    return { left, top, width, height: fontHeight };
  } catch {
    return null;
  }
}

/** 把 item 命中区间变成页面 CSS 矩形（每行一个，合并相邻段）。 */
function matchToCssRects(match, items, viewport, lib) {
  const rects = [];
  for (let index = match.fromItem; index <= match.toItem; index += 1) {
    const rect = itemCssRect(items[index], viewport, lib);
    if (rect && String(items[index]?.str || '').trim()) rects.push(rect);
  }
  if (rects.length === 0) return [];
  // 同一行合并，避免一句话被画成十几个小方块。
  const sorted = rects.sort((a, b) => (a.top - b.top) || (a.left - b.left));
  const out = [];
  for (const rect of sorted) {
    const last = out[out.length - 1];
    const sameLine = last
      && Math.abs(last.top - rect.top) < Math.max(3, last.height * 0.5)
      && rect.left - (last.left + last.width) < Math.max(8, last.height * 0.9);
    if (sameLine) {
      const right = Math.max(last.left + last.width, rect.left + rect.width);
      last.width = right - last.left;
      last.height = Math.max(last.height, rect.height);
    } else {
      out.push({ ...rect });
    }
  }
  return out;
}

function matchSnippet(items, match, radius = 44) {
  const startItem = items[match.fromItem];
  const endItem = items[match.toItem];
  if (!startItem || !endItem) return '';
  const hit = joinTextItems(items.slice(match.fromItem, match.toItem + 1));
  const before = joinTextItems(items.slice(Math.max(0, match.fromItem - 6), match.fromItem));
  const after = joinTextItems(items.slice(match.toItem + 1, match.toItem + 7));
  const left = before.slice(-radius);
  const right = after.slice(0, radius);
  return [left, hit, right].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * 客户端整篇检索兜底：Host 没有该文可切分文本时（扫描件/新版 PDF），
 * 用 PDF.js 逐页取文本。并发 4，避免一次把 200 页全塞进 worker。
 */
async function searchPdfPaper(doc, cache, query, limit = 100, onProgress, signal) {
  const count = Number(doc?.numPages) || 0;
  const needle = normalizeQuery(query).replace(/[\s-]+/g, '');
  const hits = [];
  if (!needle) return { total: 0, hits, hasText: false };
  let hasText = false;
  let next = 1;
  let scanned = 0;
  const workers = Array.from({ length: Math.min(4, count) }, async () => {
    while (next <= count && hits.length < limit && !signal?.aborted) {
      const pageNo = next;
      next += 1;
      try {
        const items = await getPageTextItems(doc, pageNo, cache);
        if (signal?.aborted) return;
        if (items.some((item) => String(item.str || '').trim())) hasText = true;
        const matches = searchPdfItems(items, query, 50);
        if (matches.length) {
          hits.push({
            page: pageNo,
            count: matches.length,
            snippet: matchSnippet(items, matches[0]),
          });
        }
      } catch { /* 跳过坏页 */ }
      scanned += 1;
      try { onProgress?.(scanned, count); } catch { /* ignore */ }
    }
  });
  await Promise.all(workers);
  hits.sort((a, b) => a.page - b.page);
  return { total: hits.length, hits: hits.slice(0, limit), hasText };
}

// ---------------------------------------------------------------------------
// 目录 / 链接
// ---------------------------------------------------------------------------

async function resolveDestPage(doc, dest) {
  let value = dest;
  try {
    if (typeof value === 'string') value = await doc.getDestination(value);
    if (!Array.isArray(value) || value.length === 0) return 0;
    const ref = value[0];
    if (typeof ref === 'number') return Math.max(1, Math.floor(ref) + 1);
    if (ref && typeof ref === 'object') {
      const index = await doc.getPageIndex(ref);
      return Math.max(1, Number(index) + 1);
    }
  } catch { /* ignore */ }
  return 0;
}

async function readPdfOutline(doc, limit = 200) {
  let raw = null;
  try { raw = await doc.getOutline(); } catch { raw = null; }
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const out = [];
  const walk = async (items, level) => {
    for (const item of items) {
      if (!item || out.length >= limit) continue;
      const page = await resolveDestPage(doc, item.dest);
      const title = String(item.title || '').replace(/\s+/g, ' ').trim();
      if (page > 0 && title) out.push({ level, title, page });
      if (Array.isArray(item.items) && item.items.length && out.length < limit) {
        await walk(item.items, Math.min(6, level + 1));
      }
    }
  };
  await walk(raw, 1);
  return out;
}

async function readPdfLinks(doc, pageNo, viewport) {
  let annotations = [];
  try {
    const page = await doc.getPage(pageNo);
    annotations = await page.getAnnotations({ intent: 'display' });
  } catch { return []; }
  if (!Array.isArray(annotations) || annotations.length === 0) return [];
  const links = [];
  for (const annotation of annotations) {
    if (!annotation || annotation.subtype !== 'Link') continue;
    let rect;
    try {
      const raw = viewport.convertToViewportRectangle(annotation.rect);
      const left = Math.min(raw[0], raw[2]);
      const top = Math.min(raw[1], raw[3]);
      rect = {
        left,
        top,
        width: Math.max(1, Math.abs(raw[2] - raw[0])),
        height: Math.max(1, Math.abs(raw[3] - raw[1])),
      };
    } catch { continue; }
    const url = typeof annotation.url === 'string' && /^https?:/i.test(annotation.url) ? annotation.url : '';
    let page = 0;
    if (!url && annotation.dest) page = await resolveDestPage(doc, annotation.dest);
    if (!url && !page) continue;
    links.push({ rect, url, page, title: annotation.title || annotation.contents || '' });
  }
  return links;
}

// ---------------------------------------------------------------------------
// 给测试/preview 用的纯函数：不依赖 PDFDocument，只测坐标与文本语义。
// ---------------------------------------------------------------------------

function _pdfRectToCssForTest(viewport, pageHeight, rect) {
  return pdfRectToCss(viewport, pageHeight, rect);
}

function _bboxRectsForTest(bbox) {
  return bboxRects(bbox);
}

function _searchPdfItemsForTest(items, query) {
  return searchPdfItems(items, query);
}

function _mergePdfRectsForTest(rects) {
  return mergePdfRects(rects);
}

function _totalPageRotationForTest(page, userRotation) {
  return totalPageRotation(page, userRotation);
}

function _searchPdfPaperForTest(doc, cache, query, limit, onProgress, signal) {
  return searchPdfPaper(doc, cache, query, limit, onProgress, signal);
}

function _joinTextItemsForTest(items) {
  return joinTextItems(items);
}

    // ===== parts/42-pdf-page.js ==============================================
// ===========================================================================
// 42-pdf-page — 一页 PDF：canvas + PDF.js TextLayer + 链接/标注/查找覆盖层。
//
// 关键取舍：
// - 文本层在 canvas 之上、标注层之下（标注层 pointer-events:none）。
//   这样划词永远先落在真文本上，标注块靠 mouseup 坐标命中，不会挡选区。
// - 缩放改变时只重渲染 canvas/textLayer，不重排 PDF；DPR 上限 2，总像素上限 32M。
// - 连续滚动时只有 IntersectionObserver 认为接近视口的页才装载。
// ===========================================================================

const PDF_TEXT_CSS_CLASS = 'textLayer kbr-pdf-text';

function PdfAnnotationLayer({ lib, items, viewport, pageHeight, activeId }) {
  if (!lib || !viewport || !Array.isArray(items) || items.length === 0) return null;
  return h('div', { className: 'kbr-pdf-annot-layer' },
    items.map((item) => {
      const rects = bboxRects(item.bbox);
      if (!rects.length) return null;
      const mark = bboxMark(item.bbox);
      return h('div', {
        key: item.id,
        className: 'kbr-pdf-annot ' + mark + (activeId === item.id ? ' on' : ''),
        'data-color': item.color || 'yellow',
        'data-id': item.id,
        title: item.note || item.quote || '',
      }, rects.map((rect, index) => {
        const box = pdfRectToCss(viewport, pageHeight, rect);
        if (!box) return null;
        return h('span', {
          key: index,
          className: 'kbr-pdf-annot-rect',
          style: { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' },
        });
      }));
    }));
}

function PdfFindLayer({ rects, activeMatch }) {
  if (!Array.isArray(rects) || rects.length === 0) return null;
  return h('div', { className: 'kbr-pdf-find-layer' },
    rects.map((rect, index) => h('span', {
      key: index,
      className: 'kbr-pdf-find' + (rect.matchIndex === activeMatch ? ' cur' : ''),
      style: { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' },
    })));
}

/**
 * PDF 里的 Link 注释不可信：只允许明确的 http(s)/mailto/tel/ftp。
 * 拦掉 javascript:、data:、vbscript: 以及相对路径（会解析到 DSH 当前页，
 * 既不安全也不符合 PDF 链接语义）。
 */
function safePdfExternalUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^(https?:|mailto:|tel:|ftp:)/i.test(raw)) return raw;
  if (/^\/\//.test(raw)) return 'https:' + raw;
  return '';
}

function PdfLinkLayer({ links, onOpen }) {
  if (!Array.isArray(links) || links.length === 0) return null;
  return h('div', { className: 'kbr-pdf-link-layer' },
    links.map((link, index) => {
      const external = safePdfExternalUrl(link.url);
      const internal = !external && Number(link.page) > 0;
      if (!external && !internal) return null;
      return h('a', {
        key: index,
        className: 'kbr-pdf-link',
        href: external || '#',
        target: external ? '_blank' : undefined,
        rel: external ? 'noreferrer noopener' : undefined,
        title: link.title || (link.page ? 'p' + link.page : ''),
        style: {
          left: link.rect.left + 'px',
          top: link.rect.top + 'px',
          width: link.rect.width + 'px',
          height: link.rect.height + 'px',
        },
        onClick: (event) => {
          if (external) return;
          event.preventDefault();
          event.stopPropagation();
          if (internal) onOpen(link.page);
        },
      });
    }));
}

function PdfPageViewInner(props) {
  const {
    doc, lib, viewer, pageNo, scale, rotation, width, height, pageHeight,
    dark, annotations, findRects, activeFind, markBbox, markMode,
    eager, onSelect, onAnnotClick, onLink, onPageReady, onVisible, onBlank,
  } = props;
  const pageRef = kbrUseRef(null);
  const canvasRef = kbrUseRef(null);
  const textRef = kbrUseRef(null);
  const [pageObj, setPageObj] = kbrUseState(null);
  const [visible, setVisible] = kbrUseState(Boolean(eager));
  const [status, setStatus] = kbrUseState('idle');
  const [failure, setFailure] = kbrUseState('');
  const [links, setLinks] = kbrUseState([]);
  const [pageViewport, setPageViewport] = kbrUseState(null);

  // 连续滚动：接近视口才装载；单页模式 eager=true 直接装。
  kbrUseEffect(() => {
    if (eager) { setVisible(true); return undefined; }
    if (typeof IntersectionObserver === 'undefined' || !pageRef.current) {
      setVisible(true);
      return undefined;
    }
    let disposed = false;
    // root 必须是 stage：默认 viewport + 外层 overflow:auto，会被 stage 裁掉，
    // 连续滚动时就只剩当前一页会加载，翻页每页都闪 spinner。
    const root = pageRef.current.closest?.('.kbr-pdf-stage') || null;
    const observer = new IntersectionObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting && typeof onVisible === 'function') onVisible(pageNo);
      }
    }, { root, rootMargin: '150% 0px', threshold: 0.01 });
    observer.observe(pageRef.current);
    return () => { disposed = true; observer.disconnect(); };
  }, [eager, pageNo, onVisible]);

  // 单页模式换页时，先清掉上一页的 page/viewport，避免新页 shell 短暂
  // 显示旧页内容（连续模式每页 key=pageNo，不会走到这里）。
  kbrUseEffect(() => {
    setPageObj(null);
    setPageViewport(null);
    setLinks([]);
    setFailure('');
    setStatus('idle');
  }, [doc, pageNo]);

  kbrUseEffect(() => {
    if (!doc || !visible) return undefined;
    let alive = true;
    setFailure('');
    Promise.resolve()
      .then(() => doc.getPage(pageNo))
      .then((page) => {
        if (!alive) return;
        setPageObj(page);
        const viewport = page.getViewport({ scale, rotation: totalPageRotation(page, rotation) });
        setPageViewport(viewport);
        if (typeof onPageReady === 'function') onPageReady(pageNo, page, viewport);
      })
      .catch((error) => {
        if (alive) setFailure(error?.message || 'page load failed');
      });
    return () => { alive = false; };
  }, [doc, pageNo, visible, onPageReady]);

  kbrUseEffect(() => {
    if (!visible) setStatus('idle');
  }, [visible]);

  // 页面对象加载后 scale/rotation 变化只更新 viewport，不再 getPage。
  // 若尺寸完全没变就复用旧对象：否则每次加载页都会多一个相同值的 viewport，
  // 使 canvas/text/link 三个 effect 各清理重跑一次（整页渲染两遍）。
  kbrUseEffect(() => {
    if (!pageObj) return;
    try {
      const next = pageObj.getViewport({ scale, rotation: totalPageRotation(pageObj, rotation) });
      setPageViewport((prev) => {
        if (!prev) return next;
        const sameBox = Array.isArray(prev.viewBox) && Array.isArray(next.viewBox)
          && prev.viewBox.length === next.viewBox.length
          && prev.viewBox.every((value, index) => value === next.viewBox[index]);
        return prev.width === next.width
          && prev.height === next.height
          && prev.scale === next.scale
          && prev.rotation === next.rotation
          && prev.offsetX === next.offsetX
          && prev.offsetY === next.offsetY
          && prev.userUnit === next.userUnit
          && sameBox
          ? prev
          : next;
      });
    } catch { /* ignore */ }
  }, [pageObj, scale, rotation]);

  const viewport = pageViewport;
  const actualHeight = pageObj ? pageHeightOf(pageObj) : (pageHeight || 792);
  const markRects = (() => {
    if (!markBbox || !viewport) return null;
    const rects = bboxRects(markBbox).map((rect) => pdfRectToCss(viewport, actualHeight, rect)).filter(Boolean);
    return rects.length ? rects : null;
  })();

  // canvas 渲染：取消上一帧，DPR 上限 2，总像素上限 32M。
  kbrUseEffect(() => {
    if (!visible || !pageObj || !viewport) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let cancelled = false;
    let task = null;
    try {
      const ratioBase = Math.min(2, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
      const pixels = viewport.width * viewport.height * ratioBase * ratioBase;
      const maxPixels = 32 * 1000 * 1000;
      const ratio = pixels > maxPixels ? Math.max(0.5, ratioBase * Math.sqrt(maxPixels / pixels)) : ratioBase;
      canvas.width = Math.max(1, Math.floor(viewport.width * ratio));
      canvas.height = Math.max(1, Math.floor(viewport.height * ratio));
      canvas.style.width = viewport.width + 'px';
      canvas.style.height = viewport.height + 'px';
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('no 2d context');
      // 透明背景的 PDF 在 alpha:false 画布上会变成黑底；先铺白，再让 PDF 画。
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      setStatus('rendering');
      task = pageObj.render({
        canvasContext: context,
        viewport,
        transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
      });
      task.promise.then(() => {
        if (!cancelled) setStatus('ready');
      }).catch((error) => {
        if (cancelled || error?.name === 'RenderingCancelledException') return;
        setFailure(error?.message || 'render failed');
      });
    } catch (error) {
      setFailure(error?.message || 'render failed');
    }
    return () => {
      cancelled = true;
      try { task?.cancel(); } catch { /* ignore */ }
    };
  }, [pageObj, viewport, visible]);

  // 文本层：优先用 PDF.js 官方 TextLayerBuilder。它除了排字，还负责
  // endOfContent / .selecting 状态 / 全局 selectionchange 监听与 copy 规范化；
  // 直接用 TextLayer 会漏掉这些，选区在页边缘和跨行时容易闪、漂、被截断。
  kbrUseEffect(() => {
    if (!visible || !pageObj || !viewport || !lib || !textRef.current) return undefined;
    const host = textRef.current;
    host.replaceChildren();
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const totalScale = String(viewport.scale * (viewport.userUnit || 1));
    const paintBox = (div) => {
      div.classList.add('kbr-pdf-text');
      div.style.setProperty('--total-scale-factor', totalScale);
      div.style.setProperty('--scale-round-x', '1px');
      div.style.setProperty('--scale-round-y', '1px');
    };
    let cancelled = false;
    let builder = null;
    let layer = null;
    const fail = (error) => {
      if (!cancelled) setFailure((prev) => prev || error?.message || 'text layer failed');
    };
    try {
      const Builder = viewer && viewer.TextLayerBuilder;
      if (typeof Builder === 'function') {
        builder = new Builder({
          pdfPage: pageObj,
          abortSignal: controller ? controller.signal : null,
          onAppend: (div) => {
            if (cancelled) return;
            paintBox(div);
            host.replaceChildren(div);
          },
        });
        builder.render({ viewport }).catch(fail);
      } else {
        // 极旧 chunk 没有 TextLayerBuilder 时退回 raw TextLayer，至少能选字。
        const div = document.createElement('div');
        paintBox(div);
        host.replaceChildren(div);
        layer = new lib.TextLayer({
          textContentSource: pageObj.streamTextContent({ includeMarkedContent: true }),
          container: div,
          viewport,
        });
        layer.render().catch(fail);
      }
    } catch (error) {
      fail(error);
    }
    return () => {
      cancelled = true;
      try { controller?.abort(); } catch { /* ignore */ }
      try { builder?.cancel(); } catch { /* ignore */ }
      try { layer?.cancel(); } catch { /* ignore */ }
      try { host.replaceChildren(); } catch { /* ignore */ }
    };
  }, [pageObj, viewport, visible, lib, viewer]);

  // 链接层：PDF 内部 dest 与外链。
  kbrUseEffect(() => {
    if (!visible || !pageObj || !viewport || !lib) return undefined;
    let alive = true;
    readPdfLinks(doc, pageNo, viewport).then((next) => {
      if (alive) setLinks(next);
    }).catch(() => {});
    return () => { alive = false; };
  }, [doc, pageNo, pageObj, viewport, lib, visible]);

  // 页离开可视窗口后释放该页的 operator list/objs。PDFPageProxy 会一直缓存
  // render 产生的操作符列表；长文档连续滚动时如果不 cleanup，内存会随翻过的
  // 页数单调增长。放在所有渲染 effect 之后，确保先 cancel 再 cleanup。
  kbrUseEffect(() => {
    if (!pageObj || !visible) return undefined;
    return () => { try { pageObj.cleanup(); } catch { /* ignore */ } };
  }, [pageObj, visible]);

  const normalizeQuote = (value) => String(value || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const buildSelection = (event) => {
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    const pageEl = pageRef.current;
    if (!sel || !pageEl || sel.rangeCount === 0) return null;
    if (sel.isCollapsed) return null;
    const text = normalizeQuote(sel.toString());
    if (!text) return null;
    let range;
    try { range = sel.getRangeAt(0); } catch { return null; }
    // 连续模式下选区可能跨页；commonAncestor 会变成 stage，必须整段都落在本页。
    if (!pageEl.contains(range.commonAncestorContainer) || !pageEl.contains(sel.focusNode)) return null;
    const rects = selectionToPdfRects(range, pageEl, viewport, actualHeight);
    if (!rects.length) return null;
    const bbox = {
      xMin: Math.min(...rects.map((rect) => rect.xMin)),
      yMin: Math.min(...rects.map((rect) => rect.yMin)),
      xMax: Math.max(...rects.map((rect) => rect.xMax)),
      yMax: Math.max(...rects.map((rect) => rect.yMax)),
      rects,
      mark: markMode || 'highlight',
    };
    const first = rects[0];
    const pageRect = pageEl.getBoundingClientRect();
    const stage = pageEl.closest?.('.kbr-pdf-stage');
    const paneRect = stage ? stage.getBoundingClientRect() : pageRect;
    const firstCss = pdfRectToCss(viewport, actualHeight, first) || { left: 0, top: 0, width: 10, height: 10 };
    return {
      text,
      page: pageNo,
      bbox,
      anchor: {
        left: pageRect.left + firstCss.left,
        top: pageRect.top + firstCss.top,
        bottom: pageRect.top + firstCss.top + firstCss.height,
        paneLeft: paneRect.left,
        paneWidth: paneRect.width,
      },
    };
  };

  const hitAnnotation = (event) => {
    const pageEl = pageRef.current;
    if (!pageEl || !viewport || !Array.isArray(annotations) || annotations.length === 0) return null;
    const pageRect = pageEl.getBoundingClientRect();
    const stage = pageEl.closest?.('.kbr-pdf-stage');
    const paneRect = stage ? stage.getBoundingClientRect() : pageRect;
    const x = event.clientX - pageRect.left;
    const y = event.clientY - pageRect.top;
    for (const item of annotations) {
      for (const rect of bboxRects(item.bbox)) {
        const box = pdfRectToCss(viewport, actualHeight, rect);
        if (box && x >= box.left && x <= box.left + box.width && y >= box.top && y <= box.top + box.height) {
          return {
            item,
            anchor: {
              left: event.clientX,
              top: event.clientY,
              bottom: event.clientY + 18,
              paneLeft: paneRect.left,
              paneWidth: paneRect.width,
            },
          };
        }
      }
    }
    return null;
  };

  const handleMouseUp = (event) => {
    const selection = buildSelection(event);
    if (selection) {
      if (typeof onSelect === 'function') onSelect(selection);
      return;
    }
    const point = (event.changedTouches && event.changedTouches[0]) || event;
    const hit = hitAnnotation(point);
    if (hit && typeof onAnnotClick === 'function') {
      onAnnotClick(hit.item, hit.anchor);
      return;
    }
    if (typeof onBlank === 'function') onBlank();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && typeof onSelect === 'function') {
      try { window.getSelection()?.removeAllRanges(); } catch { /* ignore */ }
    }
  };

  return h('div', {
    ref: pageRef,
    className: 'kbr-pdf-page' + (visible ? ' live' : '') + (dark ? ' dark' : ''),
    'data-page': pageNo,
    style: { width: width + 'px', height: height + 'px' },
    onMouseUp: handleMouseUp,
    onTouchEnd: handleMouseUp,
    onKeyDown: handleKeyDown,
    tabIndex: -1,
    'aria-label': 'PDF page ' + pageNo,
  },
    visible
      ? h('div', { className: 'kbr-pdf-canvas-wrap' },
        h('canvas', { ref: canvasRef, className: 'kbr-pdf-canvas', role: 'img', 'aria-label': 'Page ' + pageNo }),
        h(PdfAnnotationLayer, {
          lib, items: annotations || [], viewport, pageHeight: actualHeight, activeId: props.activeAnnotId,
        }),
        markRects && markRects.length
          ? h('div', { className: 'kbr-pdf-mark-layer' }, markRects.map((rect, index) => h('span', {
            key: index,
            className: 'kbr-pdf-mark',
            style: { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' },
          })))
          : null,
        h(PdfFindLayer, { rects: findRects, activeMatch: activeFind }),
        h('div', { ref: textRef, className: 'kbr-pdf-text-host' }),
        h(PdfLinkLayer, { links, onOpen: (target) => onLink && onLink(target) }))
      : h('div', { className: 'kbr-pdf-placeholder' }, String(pageNo)),
    visible && status === 'idle'
      ? h('div', { className: 'kbr-pdf-loading' }, h(Icon, { name: 'loader', size: 16 }))
      : null,
    visible && failure
      ? h('div', { className: 'kbr-pdf-failure' }, h(Icon, { name: 'alert', size: 13 }), h('span', null, failure))
      : null,
    h('span', { className: 'kbr-pdf-pageno' }, String(pageNo)));

}

/**
 * 连续滚动时父级状态（页码、查找、当前标注）一变就会重渲染整条页列表。
 * 页本身只在 doc/scale/rotation/自身标注变化时才需要动，所以用 React.memo
 * 挡住无关重渲染；测试用的极简 React 实现没有 memo，就退回原组件。
 */
const PdfPageView = (typeof React !== 'undefined' && React && typeof React.memo === 'function')
  ? React.memo(PdfPageViewInner)
  : PdfPageViewInner;

/**
 * 缩略图直接用 PDF.js 渲染：不依赖 Host 的 /thumb 路由（Host 可能没装
 * mutool，或运行中的 Host 还是旧代码）。宽 96px 左右，画布很小。
 */
function PdfThumb({ doc, pageNo, width, alt }) {
  const boxRef = kbrUseRef(null);
  const canvasRef = kbrUseRef(null);
  const [visible, setVisible] = kbrUseState(false);
  const [failed, setFailed] = kbrUseState(false);

  kbrUseEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !boxRef.current) {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setVisible(true);
      }
    }, { rootMargin: '300px' });
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  kbrUseEffect(() => {
    if (!visible || !doc || !canvasRef.current) return undefined;
    let cancelled = false;
    let task = null;
    Promise.resolve().then(() => doc.getPage(pageNo)).then((page) => {
      if (cancelled || !canvasRef.current) return;
      const base = page.getViewport({ scale: 1, rotation: totalPageRotation(page, 0) });
      const scale = Math.max(0.05, width / Math.max(1, base.width));
      const viewport = page.getViewport({ scale, rotation: totalPageRotation(page, 0) });
      const canvas = canvasRef.current;
      const ratio = Math.min(2, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
      canvas.width = Math.max(1, Math.floor(viewport.width * ratio));
      canvas.height = Math.max(1, Math.floor(viewport.height * ratio));
      canvas.style.width = viewport.width + 'px';
      canvas.style.height = viewport.height + 'px';
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) return;
      task = page.render({
        canvasContext: context,
        viewport,
        transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
      });
      return task.promise;
    }).catch((error) => {
      if (!cancelled && error?.name !== 'RenderingCancelledException') setFailed(true);
    });
    return () => {
      cancelled = true;
      try { task?.cancel(); } catch { /* ignore */ }
    };
  }, [visible, doc, pageNo, width]);

  return h('span', { ref: boxRef, className: 'kbr-thumb-canvasbox' },
    failed
      ? h('span', { className: 'kbr-thumb-failed' }, h(Icon, { name: 'file', size: 14 }))
      : h('canvas', { ref: canvasRef, className: 'kbr-thumb-canvas', role: 'img', 'aria-label': alt || ('p' + pageNo) }));
}


// 给纯函数单测用（不依赖 React）。
function _safePdfExternalUrlForTest(value) {
  return safePdfExternalUrl(value);
}

    // ===== parts/43-reader-v2.js =============================================
// ===========================================================================
// 43-reader-v2 — PDF 原生阅读器。
//
// 这一版把「页图 + 词框」换成 PDF.js canvas + TextLayer，并保留 v1 作为
// 兜底：测试环境没有 require.async、PDF 坏了、老 Host 没有 PDF 时，退回
// LegacyReaderPanel，而不是白屏。
//
// 交互目标是对标 Zotero 阅读器：任意缩放清晰、划词是真文本、目录/链接/
// 查找来自 PDF、标注直接落在页面上、键盘能读完一篇。
// ===========================================================================

const READER_PREFS_PREFIX = 'dsh-lectero:reader:';
const LEGACY_READER_PREFS_PREFIX = 'dsh-kb-reader:reader:';
const READER_GLOBAL_PREFS_KEY = READER_PREFS_PREFIX + 'global';
const LEGACY_READER_GLOBAL_PREFS_KEY = LEGACY_READER_PREFS_PREFIX + 'global';

// 独立于 10-shared 的 localStorage 小工具：本文件在 test-reader-v2 里单独跑，
// 不能依赖共享闭包里的 readStorage。读新 key，读不到回退旧 dsh-kb-reader:*
// 并顺手迁移，保证阅读偏好不丢。
function readStorageValue(key, legacyKey) {
  try {
    const store = window.localStorage;
    if (!store) return null;
    const current = store.getItem(key);
    if (current != null) return current;
    const legacy = store.getItem(legacyKey);
    if (legacy == null) return null;
    try { store.setItem(key, legacy); } catch { /* 配额满也先用旧值 */ }
    return legacy;
  } catch { return null; }
}

function writeStorageValue(key, value) {
  try { window.localStorage?.setItem(key, value); } catch { /* 隐私模式/配额满：不阻断阅读 */ }
}
const PDF_ZOOM_STEPS = [50, 75, 100, 125, 150, 200, 300, 400];
const PDF_GUTTER = 16;
const PDF_FIND_DEBOUNCE = 150;
const PDF_DEFAULT_SCROLL_MODE = true;
const PDF_EMPTY_LIST = [];

/** 单篇偏好：旋转/专注，以及旧版本写在这里的缩放字段（迁移用）。 */
function readReaderPrefs(id) {
  try {
    const raw = readStorageValue(READER_PREFS_PREFIX + id, LEGACY_READER_PREFS_PREFIX + id);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}

function writeReaderPrefs(id, prefs) {
  if (!id) return;
  writeStorageValue(READER_PREFS_PREFIX + id, JSON.stringify(prefs));
}

/** 全局偏好：连续滚动/缩放/夜间，所有论文共用一份，像 Zotero 的 View 菜单。 */
function readGlobalReaderPrefs() {
  try {
    const raw = readStorageValue(READER_GLOBAL_PREFS_KEY, LEGACY_READER_GLOBAL_PREFS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}

function writeGlobalReaderPrefs(prefs) {
  writeStorageValue(READER_GLOBAL_PREFS_KEY, JSON.stringify(prefs || {}));
}

// 精确续读位置：页内滚动比例也记下来，重新打开时不会永远回到页首。
const READER_POSITION_PREFIX = READER_PREFS_PREFIX + 'pos:';

function readReaderPosition(id) {
  try {
    const raw = readStorageValue(READER_POSITION_PREFIX + id, READER_POSITION_PREFIX + id);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return null;
    const rawPage = Number(parsed.page);
    if (!Number.isFinite(rawPage) || rawPage < 1) return null;
    const page = Math.floor(rawPage);
    const ratioY = Number(parsed.ratioY);
    const ratioX = Number(parsed.ratioX);
    return {
      page,
      ratioY: Number.isFinite(ratioY) ? Math.max(0, Math.min(1, ratioY)) : 0,
      ratioX: Number.isFinite(ratioX) ? Math.max(0, Math.min(1, ratioX)) : 0,
      single: Boolean(parsed.single), // 单页模式的 ratio 是 stage 滚动比，不是页内比
      at: Number(parsed.at) || 0,
    };
  } catch { return null; }
}

function writeReaderPosition(id, position) {
  if (!id || !position) return;
  writeStorageValue(READER_POSITION_PREFIX + id, JSON.stringify(position));
}

function mergeReaderPrefs(globalPrefs, localPrefs) {
  const global = globalPrefs && typeof globalPrefs === 'object' ? globalPrefs : {};
  const local = localPrefs && typeof localPrefs === 'object' ? localPrefs : {};
  // 旧版本把缩放/滚动写在单篇 key 下：本地字段只是迁移来源，全局字段优先。
  return {
    zoomMode: global.zoomMode || local.zoomMode || 'fit-width',
    zoomPct: Number(global.zoomPct) || Number(local.zoomPct) || 100,
    scrollMode: global.scrollMode === undefined
      ? (local.scrollMode === undefined ? PDF_DEFAULT_SCROLL_MODE : Boolean(local.scrollMode))
      : Boolean(global.scrollMode),
    dark: global.dark === undefined ? Boolean(local.dark) : Boolean(global.dark),
    translateTo: global.translateTo === 'en' || local.translateTo === 'en' ? 'en' : 'zh-CN',
    rotation: Number(local.rotation) || 0,
    focus: Boolean(local.focus),
  };
}

function nextZoomStep(currentPct, direction) {
  if (direction > 0) {
    return PDF_ZOOM_STEPS.find((value) => value > currentPct + 2) ?? PDF_ZOOM_STEPS[PDF_ZOOM_STEPS.length - 1];
  }
  const lower = PDF_ZOOM_STEPS.filter((value) => value < currentPct - 2);
  return lower.length ? lower[lower.length - 1] : PDF_ZOOM_STEPS[0];
}

/**
 * 连续滚动时页的位置缓存。offsetTop 相对 stage，页尺寸由 shell 固定，
 * 缩放/旋转/页数变化后才需要重新量一次；滚动时只做二分，不再逐页
 * getBoundingClientRect()。
 */
function pageAtOffset(positions, y) {
  if (!Array.isArray(positions) || positions.length === 0) return 0;
  let lo = 0;
  let hi = positions.length - 1;
  let found = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (Number(positions[mid].top) <= y) { found = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  return Number(positions[found].page) || 0;
}

/** 记录「视口参考点在当前页里的相对位置」，缩放/旋转后用同一比例还原。 */
function captureScrollAnchor(positions, scrollTop, viewY, scrollLeft, viewX) {
  if (!Array.isArray(positions) || positions.length === 0) return null;
  const page = pageAtOffset(positions, scrollTop + viewY) || Number(positions[0].page) || 1;
  const entry = positions.find((item) => Number(item.page) === page) || positions[0];
  const width = Math.max(1, Number(entry.width) || 1);
  const height = Math.max(1, Number(entry.height) || 1);
  return {
    page: Number(entry.page) || 1,
    ratioY: (scrollTop + viewY - Number(entry.top || 0)) / height,
    ratioX: (scrollLeft + viewX - Number(entry.left || 0)) / width,
    viewY,
    viewX,
  };
}

function scrollTargetForAnchor(positions, anchor) {
  if (!anchor || !Array.isArray(positions) || positions.length === 0) return null;
  const entry = positions.find((item) => Number(item.page) === Number(anchor.page));
  if (!entry) return null;
  const width = Math.max(1, Number(entry.width) || 1);
  const height = Math.max(1, Number(entry.height) || 1);
  return {
    top: Math.max(0, Number(entry.top || 0) + anchor.ratioY * height - anchor.viewY),
    left: Math.max(0, Number(entry.left || 0) + anchor.ratioX * width - anchor.viewX),
  };
}

function pdfPctToScale(pct) {
  const value = Number(pct);
  const safe = Number.isFinite(value) ? Math.min(800, Math.max(10, value)) : 100;
  return (safe / 100) * (96 / 72);
}

function pdfScaleToPct(scale) {
  const value = Number(scale);
  if (!Number.isFinite(value) || value <= 0) return 100;
  return Math.max(10, Math.min(800, Math.round(value * (72 / 96) * 100)));
}

function useElementBox(ref, token) {
  const [box, setBox] = kbrUseState({ width: 0, height: 0 });
  kbrUseEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    let frame = 0;
    const measure = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        const width = node.clientWidth;
        const height = node.clientHeight;
        if (width <= 0 && height <= 0) return;
        setBox((prev) => (
          Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
            ? prev
            : { width, height }
        ));
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      if (typeof window !== 'undefined') window.addEventListener('resize', measure);
      return () => {
        if (frame) cancelAnimationFrame(frame);
        if (typeof window !== 'undefined') window.removeEventListener('resize', measure);
      };
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ref, token]);
  return box;
}

function ReaderBoot({ t }) {
  return h('div', { className: 'kbr-root kbr-reader kbr-reader-boot' },
    h('div', { className: 'kbr-boot-head' },
      h(Icon, { name: 'loader', size: 15 }),
      h('span', null, t('loading'))),
    h('div', { className: 'kbr-boot-page' },
      h(KbrSkeleton, { rows: 10 })));
}

function pageLabelAt(pageLabels, page) {
  const label = Array.isArray(pageLabels) ? pageLabels[Number(page) - 1] : null;
  return label == null || String(label).trim() === '' ? String(page) : String(label);
}

function resolvePageLabel(raw, pageCount, pageLabels) {
  const text = String(raw || '').trim();
  if (!text) return 0;
  const numeric = Number(text);
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= (pageCount || numeric)) return numeric;
  const needle = text.toLowerCase();
  const labels = Array.isArray(pageLabels) ? pageLabels : [];
  for (let index = 0; index < labels.length; index += 1) {
    if (String(labels[index] || '').trim().toLowerCase() === needle) return index + 1;
  }
  return 0;
}

/**
 * ReaderBody 的 key 固定为论文 id 后，tab 参数里的页码变化走这里判断：
 * 只有「真的变了」且「不是当前页」才跳，避免首次挂载/重复参数触发多余 goto。
 */
function initialPageJump(previousPage, nextPage, currentPage) {
  const next = Number(nextPage) || 0;
  const previous = Number(previousPage) || 0;
  const current = Number(currentPage) || 0;
  if (!next || next === previous || next === current) return 0;
  return next;
}

function PdfPageInput({ t, page, pageCount, pageLabels, onGoto }) {
  const display = pageLabelAt(pageLabels, page);
  const [draft, setDraft] = kbrUseState(display);
  kbrUseEffect(() => { setDraft(display); }, [display]);
  const commit = () => {
    const next = resolvePageLabel(draft, pageCount, pageLabels);
    if (next >= 1) onGoto(next);
    else setDraft(display);
  };
  const printed = Array.isArray(pageLabels) && pageLabels.length > 0
    ? pageLabelAt(pageLabels, page) + ' · ' + page + '/' + (pageCount || '?')
    : t('pageJump');
  return h('div', { className: 'kbr-pagegroup', title: printed },
    h('input', {
      className: 'kbr-pageinput',
      value: draft,
      inputMode: 'text',
      maxLength: 12,
      'aria-label': t('pageJump'),
      onChange: (event) => setDraft(event.target.value.slice(0, 12)),
      onBlur: commit,
      onKeyDown: (event) => {
        if (event.key === 'Enter') { event.preventDefault(); commit(); }
      },
    }),
    h('span', { className: 'kbr-pagetotal' }, '/ ' + (pageCount || '?')));
}

/**
 * 工具栏：只留高频动作，一行放得下就不要再占第二行。
 * 目录 / 页码 / 缩放 / 查找 / 标注 / 「···」；单页连续、旋转、夜间、专注、
 * 缩略图、书签、相关论文、外部打开都收进「···」，把高度还给正文。
 */
function PdfToolbar(props) {
  const {
    t, page, pageCount, pageLabels, zoomLabel, zoomMode, scrollMode, dark, rotation, focusMode,
    tocOpen, findOpen, thumbsOpen, bookmarksOpen, bookmarkCount, relatedOpen,
    drawerOpen, annotCount, hasPdf, read, starred,
    onGoto, onZoomIn, onZoomOut, onToggleToc, onToggleFind, onToggleDrawer,
    onFitWidth, onFitPage, onToggleScroll, onToggleDark, onRotate, onToggleFocus,
    onToggleThumbs, onToggleBookmarks, onToggleRelated, onOpenPdf,
    onToggleRead, onToggleStar,
  } = props;
  const [moreOpen, setMoreOpen] = kbrUseState(false);
  const moreRef = kbrUseRef(null);
  kbrUseEffect(() => {
    if (!moreOpen) return undefined;
    const onDown = (event) => {
      if (moreRef.current && !moreRef.current.contains(event.target)) setMoreOpen(false);
    };
    const onKey = (event) => { if (event.key === 'Escape') setMoreOpen(false); };
    document.addEventListener('mousedown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);
  const progress = pageCount ? Math.max(1, Math.min(100, Math.round((page / pageCount) * 100))) : 0;
  const menuItem = (key, icon, label, onClick, active) => h('button', {
    key,
    type: 'button',
    className: 'kbr-pdf-more-item' + (active ? ' on' : ''),
    onClick: () => { setMoreOpen(false); onClick(); },
  }, h(Icon, { name: icon, size: 13 }), h('span', null, label), active ? h(Icon, { name: 'check', size: 12 }) : null);
  return h('div', { className: 'kbr-pdf-toolbar' },
    h('div', { className: 'kbr-pdf-tb-row kbr-pdf-tb-single' },
      h(KbrIconButton, { icon: 'toc', label: t('toc'), active: tocOpen, onClick: onToggleToc }),
      h('span', { className: 'kbr-tool-sep' }),
      h(KbrIconButton, { icon: 'chevronLeft', label: t('prevPage'), disabled: page <= 1, onClick: () => onGoto(page - 1) }),
      h(PdfPageInput, { t, page, pageCount, pageLabels, onGoto }),
      h(KbrIconButton, { icon: 'chevronRight', label: t('nextPage'), disabled: pageCount ? page >= pageCount : true, onClick: () => onGoto(page + 1) }),
      h('span', { className: 'kbr-grow' }),
      h(KbrIconButton, { icon: 'minus', label: t('zoomOut'), onClick: onZoomOut }),
      h('span', { className: 'kbr-zoomlabel' }, zoomLabel + '%'),
      h(KbrIconButton, { icon: 'plus', label: t('zoomIn'), onClick: onZoomIn }),
      // 「适合宽度」是连续滚动下最常用的阅读宽度，放工具栏别只藏进 ···。
      h('span', { className: 'kbr-pdf-fitwrap' },
        h(KbrIconButton, { icon: 'fit', label: t('zoomFit'), active: zoomMode === 'fit-width', onClick: onFitWidth })),
      h('span', { className: 'kbr-tool-sep' }),
      h(KbrIconButton, { icon: 'search', label: t('findInPage'), active: findOpen, onClick: onToggleFind }),
      h('span', { className: 'kbr-pdf-iconwrap' },
        h(KbrIconButton, { icon: 'highlight', label: t('hlDrawer'), active: drawerOpen, onClick: onToggleDrawer }),
        annotCount > 0 ? h('span', { className: 'kbr-pdf-iconbadge' }, String(annotCount > 99 ? '99+' : annotCount)) : null),
      h('span', { className: 'kbr-pdf-morewrap', ref: moreRef },
        h(KbrIconButton, {
          icon: 'more',
          label: t('moreActions'),
          active: moreOpen,
          'aria-expanded': moreOpen,
          onClick: () => setMoreOpen((value) => !value),
        }),
        moreOpen
          ? h('div', { className: 'kbr-pdf-more', role: 'menu' },
            menuItem('scroll', 'scroll', t('scrollOn'), onToggleScroll, scrollMode),
            // 已读/星标放进 ···：阅读器里顺手就能标记，清单那边通过事件同步。
            menuItem('read', read ? 'check' : 'book', read ? t('unmarkRead') : t('markRead'), onToggleRead, Boolean(read)),
            menuItem('star', 'star', starred ? t('unstar') : t('star'), onToggleStar, Boolean(starred)),
            menuItem('fitWidth', 'fit', t('zoomFit'), onFitWidth),
            menuItem('fitPage', 'fitPage', t('zoomFitPage'), onFitPage),
            menuItem('rotate', 'rotate', t('rotatePage') + ' ' + rotation + '°', onRotate),
            menuItem('dark', dark ? 'sun' : 'moon', t('pdfDarkName'), onToggleDark, dark),
            menuItem('focus', 'eye', focusMode ? t('focusExit') : t('focusMode'), onToggleFocus, focusMode),
            menuItem('thumbs', 'grid', t('thumbsTitle'), onToggleThumbs, thumbsOpen),
            menuItem('bookmarks', 'bookmark', t('bookmarks'), onToggleBookmarks, bookmarksOpen),
            menuItem('related', 'link', t('relatedTitle'), onToggleRelated, relatedOpen),
            hasPdf ? menuItem('external', 'external', t('openPdf'), onOpenPdf) : null)
          : null)),
    // 页进度条同时是拖动条：长 PDF 不用一页页点箭头，直接拖到任意位置。
    h('input', {
      className: 'kbr-pdf-scrub',
      type: 'range',
      min: 1,
      max: Math.max(1, pageCount || 1),
      step: 1,
      value: Math.min(Math.max(1, page), Math.max(1, pageCount || 1)),
      disabled: !pageCount,
      'aria-label': t('pageJump'),
      title: t('pageJump') + ' ' + page + (pageCount ? '/' + pageCount : ''),
      style: { '--kbr-pdf-progress': progress + '%' },
      onChange: (event) => onGoto(Number(event.target.value)),
    }));
}

/**
 * 划词浮条：一个浮层，上排标记类型 + 颜色（点色即落标注），下排读的动作。
 * v2 早期是「颜色条 + 动作条」两个 fixed 浮层，位置各算各的，窄侧栏里
 * 经常互相压住；Zotero 的做法是一条紧凑工具条，这里照做。
 */
function PdfSelectionBubble({ t, anchor, busy, mode, onMode, onPick, onAction }) {
  if (!anchor) return null;
  const full = 340;
  const paneLeft = Number.isFinite(anchor.paneLeft) ? anchor.paneLeft : 0;
  const paneWidth = Number.isFinite(anchor.paneWidth) && anchor.paneWidth > 0
    ? anchor.paneWidth
    : (typeof window === 'undefined' ? 400 : window.innerWidth);
  const width = Math.min(full, Math.max(236, paneWidth - 12));
  const left = Math.max(paneLeft + 6, Math.min(anchor.left - 8, paneLeft + paneWidth - width - 6));
  const below = anchor.top < 132;
  const top = below ? anchor.bottom + 8 : Math.max(8, anchor.top - 116);
  const modes = [
    ['highlight', 'markHighlight', 'highlight'],
    ['underline', 'markUnderline', 'underline'],
    ['strikeout', 'markStrikeout', 'strike'],
  ];
  const actions = [
    ['translate', 'translate', 'translate'],
    ['ask', 'chat', 'askAi'],
    ['note', 'pencil', 'noteAction'],
    ['copy', 'copy', 'copy'],
  ];
  return h('div', {
    className: 'kbr-selbubble' + (below ? ' below' : ''),
    style: { left, top, width },
    role: 'dialog',
    'aria-label': t('hlColor'),
    onMouseDown: (event) => event.preventDefault(),
  },
    h('div', { className: 'kbr-selbubble-row kbr-selbubble-colors' },
      h('span', { className: 'kbr-markmodes' },
        modes.map(([key, labelKey, icon]) => h('button', {
          key,
          type: 'button',
          className: 'kbr-markmode' + ((mode || 'highlight') === key ? ' on' : ''),
          title: t(labelKey),
          'aria-label': t(labelKey),
          'aria-pressed': (mode || 'highlight') === key,
          disabled: busy,
          onClick: () => onMode(key),
        }, h(Icon, { name: icon, size: 12 })))),
      h('span', { className: 'kbr-selbubble-sep' }),
      HL_COLORS.map((color) => h('button', {
        key: color.key,
        type: 'button',
        className: 'kbr-swatch',
        title: t(color.labelKey),
        'aria-label': t(color.labelKey),
        'data-color': color.key,
        style: { '--sw-fill': color.fill, '--sw-ink': color.ink },
        disabled: busy,
        onClick: () => onPick(color.key),
      }, h('span', { className: 'kbr-swatch-dot' })))),
    h('div', { className: 'kbr-selbubble-row kbr-selbubble-actions' },
      actions.map(([key, icon, labelKey]) => h('button', {
        key,
        type: 'button',
        className: 'kbr-selbubble-act' + (key === 'ask' ? ' primary' : ''),
        title: t(labelKey),
        disabled: busy && key !== 'copy',
        onClick: () => onAction(key),
      }, h(Icon, { name: icon, size: 13 }), h('span', null, t(labelKey))))));
}

function PdfAnnotationPopover(props) {
  const { t, item, anchor, busy, onClose, onRecolor, onComment, onDelete, onCopyCitation } = props;
  const [draft, setDraft] = kbrUseState(item?.note || '');
  kbrUseEffect(() => { setDraft(item?.note || ''); }, [item?.id, item?.note]);
  if (!item || !anchor) return null;
  const full = 302;
  const paneLeft = Number.isFinite(anchor.paneLeft) ? anchor.paneLeft : 0;
  const paneWidth = Number.isFinite(anchor.paneWidth) && anchor.paneWidth > 0
    ? anchor.paneWidth
    : (typeof window === 'undefined' ? 400 : window.innerWidth);
  const width = Math.min(full, Math.max(220, paneWidth - 16));
  const left = Math.max(paneLeft + 6, Math.min(anchor.left - 12, paneLeft + paneWidth - width - 6));
  const top = Math.max(8, Math.min((anchor.bottom || anchor.top || 0) + 8, (typeof window === 'undefined' ? 800 : window.innerHeight) - 260));
  const markLabel = item.bbox && bboxMark(item.bbox) === 'underline'
    ? t('markUnderline')
    : (item.bbox && bboxMark(item.bbox) === 'strikeout' ? t('markStrikeout') : t('markHighlight'));
  return h('div', {
    className: 'kbr-pdf-pop',
    style: { left, top, width },
    role: 'dialog',
    'aria-label': t('hlDrawer'),
    onMouseDown: (event) => event.stopPropagation(),
  },
    h('div', { className: 'kbr-pdf-pop-head' },
      h('span', { className: 'kbr-pill' }, 'p' + item.page),
      h('span', { className: 'kbr-pdf-pop-kind' }, markLabel),
      h('span', { className: 'kbr-grow' }),
      h(KbrIconButton, { icon: 'close', label: t('close'), onClick: onClose })),
    h('div', { className: 'kbr-pdf-pop-quote' }, truncate(item.quote || '', 180)),
    h('div', { className: 'kbr-pdf-pop-colors' },
      HL_COLORS.map((color) => h('button', {
        key: color.key,
        type: 'button',
        className: 'kbr-swatch' + (item.color === color.key ? ' on' : ''),
        title: t(color.labelKey),
        'aria-label': t(color.labelKey),
        'data-color': color.key,
        style: { '--sw-fill': color.fill, '--sw-ink': color.ink },
        disabled: busy,
        onClick: () => onRecolor(item.id, color.key),
      }, h('span', { className: 'kbr-swatch-dot' })))),
    h('textarea', {
      className: 'kbr-pdf-pop-note',
      value: draft,
      placeholder: t('hlCommentPlaceholder'),
      onChange: (event) => setDraft(event.target.value),
      onKeyDown: (event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') onComment(item.id, draft.trim());
        if (event.key === 'Escape') onClose();
      },
    }),
    h('div', { className: 'kbr-pdf-pop-foot' },
      h(KbrButton, { size: 'sm', variant: 'primary', icon: 'check', disabled: busy, onClick: () => onComment(item.id, draft.trim()) }, t('save')),
      h(KbrButton, { size: 'sm', icon: 'copy', onClick: () => onCopyCitation(item) }, t('hlCopyCitation')),
      h(KbrButton, { size: 'sm', variant: 'ghost', icon: 'trash', disabled: busy, onClick: () => onDelete(item.id) }, t('delete'))));
}

/** 标注抽屉的筛选条：全部 / 标注 / 笔记 / 本页 + 五色。 */
function PdfAnnotationFilters({ t, filter, color, pageOnly, onFilter, onColor, onPageOnly }) {
  return h('div', { className: 'kbr-rv-filters kbr-pdf-annot-filters' },
    [['all', t('rvFilterAll')], ['hl', t('rvFilterAnnots')], ['note', t('rvFilterNotes')]].map(([key, label]) => h('button', {
      key,
      type: 'button',
      className: 'kbr-rv-chip' + (filter === key ? ' on' : ''),
      'aria-pressed': filter === key,
      onClick: () => onFilter(key),
    }, label)),
    h('button', {
      type: 'button',
      className: 'kbr-rv-chip' + (pageOnly ? ' on' : ''),
      'aria-pressed': pageOnly,
      onClick: () => onPageOnly(!pageOnly),
    }, t('filterThisPage')),
    h('span', { className: 'kbr-rv-colors' },
      HL_COLORS.map((entry) => h('button', {
        key: entry.key,
        type: 'button',
        className: 'kbr-swatch' + (color === entry.key ? ' on' : ''),
        title: t(entry.labelKey),
        'aria-label': t(entry.labelKey),
        'data-color': entry.key,
        style: { '--sw-fill': entry.fill, '--sw-ink': entry.ink },
        onClick: () => onColor(color === entry.key ? null : entry.key),
      }, h('span', { className: 'kbr-swatch-dot' })))));
}

function PdfReaderPanel({ t, id, initialPage, face, title }) {
  // 全局偏好（连续/缩放/夜间）所有论文共用；旋转/专注按篇记录。
  const [prefs] = kbrUseState(() => mergeReaderPrefs(readGlobalReaderPrefs(), readReaderPrefs(id)));
  const faceRef = kbrUseRef(face);
  faceRef.current = face;
  const currentIdRef = kbrUseRef(id);
  currentIdRef.current = id;

  const [page, setPage] = kbrUseState(() => Math.max(1, Number(initialPage) || 1));
  const [pageCount, setPageCount] = kbrUseState(0);
  const [detail, setDetail] = kbrUseState(null);
  const [reloadTick, setReloadTick] = kbrUseState(0);
  const [docState, setDocState] = kbrUseState({ status: 'idle', error: '' });
  const [docEntry, setDocEntry] = kbrUseState(null);
  const [pageSizes, setPageSizes] = kbrUseState(null);
  const [doc, setDoc] = kbrUseState(null);
  const [lib, setLib] = kbrUseState(null);
  const [error, setError] = kbrUseState('');

  const [guide, setGuide] = kbrUseState(null);
  const [translations, setTranslations] = kbrUseState([]);
  const [notes, setNotes] = kbrUseState([]);
  const [annotations, setAnnotations] = kbrUseState([]);
  const [notesOpen, setNotesOpen] = kbrUseState(false);
  const [currentTranslation, setCurrentTranslation] = kbrUseState(null);
  const [translationsOpen, setTranslationsOpen] = kbrUseState(false);
  const [selection, setSelection] = kbrUseState(null);
  const [anchor, setAnchor] = kbrUseState(null);
  const [markMode, setMarkMode] = kbrUseState('highlight');
  const [modal, setModal] = kbrUseState(false);
  const [busy, setBusy] = kbrUseState(false);
  const [toast, setToast] = kbrUseState('');
  const [activeAnnotId, setActiveAnnotId] = kbrUseState('');
  const [annotAnchor, setAnnotAnchor] = kbrUseState(null);
  const [annotFilter, setAnnotFilter] = kbrUseState('all');
  const [annotColor, setAnnotColor] = kbrUseState(null);
  const [pageOnly, setPageOnly] = kbrUseState(false);

  const [zoomMode, setZoomMode] = kbrUseState(prefs.zoomMode || 'fit-width');
  const [zoomPct, setZoomPct] = kbrUseState(Number(prefs.zoomPct) || 100);
  const [scrollMode, setScrollMode] = kbrUseState(Boolean(prefs.scrollMode));
  const [translateTo, setTranslateTo] = kbrUseState(prefs.translateTo === 'en' ? 'en' : 'zh-CN');
  const [rotation, setRotation] = kbrUseState(Number(prefs.rotation) || 0);
  const [dark, setDark] = kbrUseState(Boolean(prefs.dark));
  const [focusMode, setFocusMode] = kbrUseState(Boolean(prefs.focus));
  const [spaceHeld, setSpaceHeld] = kbrUseState(false);
  const [panning, setPanning] = kbrUseState(false);

  const [tocOpen, setTocOpen] = kbrUseState(false);
  const [pageLabels, setPageLabels] = kbrUseState([]);
  const [bookmarks, setBookmarks] = kbrUseState(() => readBookmarks(id));
  const [bookmarksOpen, setBookmarksOpen] = kbrUseState(false);
  const [recent, setRecent] = kbrUseState([]);
  const [toc, setToc] = kbrUseState(null);
  const [tocBusy, setTocBusy] = kbrUseState(false);
  const [thumbsOpen, setThumbsOpen] = kbrUseState(false);
  const [relatedOpen, setRelatedOpen] = kbrUseState(false);
  const [related, setRelated] = kbrUseState(null);

  const [findOpen, setFindOpen] = kbrUseState(false);
  const [findText, setFindText] = kbrUseState('');
  const [findScope, setFindScope] = kbrUseState('page');
  const [findStep, setFindStep] = kbrUseState(0);
  const [findBusy, setFindBusy] = kbrUseState(false);
  const [pageMatches, setPageMatches] = kbrUseState([]);
  const [paperHits, setPaperHits] = kbrUseState([]);
  const [paperBusy, setPaperBusy] = kbrUseState(false);
  const [paperProgress, setPaperProgress] = kbrUseState({ done: 0, total: 0 });
  const [paperNoText, setPaperNoText] = kbrUseState(false);
  // 阅读器里也能改已读/星标；和清单双向同步靠 kbrBus。
  const [starred, setStarred] = kbrUseState(false);

  const rootRef = kbrUseRef(null);
  const stageRef = kbrUseRef(null);
  const toastTimer = kbrUseRef(null);
  // 同一标注的改色/评论/删除请求去重：连点两次 Save 或连点两个颜色时，
  // 后一个请求可能先返回，旧响应把界面颜色改回去。
  const annotInflightRef = kbrUseRef(new Set());
  const pageRef = kbrUseRef(page);
  pageRef.current = page;
  const resumedRef = kbrUseRef('');
  const stageHoverRef = kbrUseRef(false);
  const pageTopsRef = kbrUseRef(PDF_EMPTY_LIST);
  const pendingAnchorRef = kbrUseRef(null);
  const scrollRafRef = kbrUseRef(0);
  const spaceRef = kbrUseRef(false);
  const panRef = kbrUseRef(null);
  const keyRef = kbrUseRef(null);
  const scaleRef = kbrUseRef(1);
  const firstGeometry = kbrUseRef(true);
  const lastPointerRef = kbrUseRef(null);
  const pendingScrollPageRef = kbrUseRef(0);
  // 打开/换篇时待恢复的页内锚点；读进度只存页码，页内比例存在 localStorage。
  const pendingResumeAnchorRef = kbrUseRef(null);
  const pendingSingleRatioRef = kbrUseRef(null);
  const positionSaveTimerRef = kbrUseRef(0);
  const savePositionRef = kbrUseRef(null);
  const stageBox = useElementBox(stageRef, detail && docState.status === 'ready' ? 1 : 0);

  const notify = kbrUseCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1900);
  }, []);
  kbrUseEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);
  kbrUseEffect(() => {
    setBookmarks(readBookmarks(id));
    setRecent([]);
    setBookmarksOpen(false);
  }, [id]);

  // 星标状态：清单里标过核心的，阅读器打开时就该是选中态。
  kbrUseEffect(() => {
    let alive = true;
    const fn = faceRef.current?.listShelf;
    if (typeof fn !== 'function') return () => { alive = false; };
    Promise.resolve()
      .then(() => fn.call(faceRef.current))
      .then((data) => {
        if (!alive || !Array.isArray(data?.shelf)) return;
        setStarred(data.shelf.some((item) => String(item.paperId) === String(id)));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [id, face]);

  // 清单那边改了同一篇的已读/星标，阅读器开着的这一份也要跟上。
  kbrUseEffect(() => kbrBus.on((kind, payload) => {
    if (!payload) return;
    const target = String(payload.id || payload.paperId || '');
    if (target !== String(id)) return;
    if (kind === 'read') {
      setDetail((prev) => (prev ? { ...prev, paper: { ...prev.paper, read: Boolean(payload.read) } } : prev));
    } else if (kind === 'star') {
      setStarred(Boolean(payload.starred));
    }
  }), [id]);

  // 阅读器内标记：先等 Host 成功再改本地，失败给出错误而不是假装成功。
  const toggleReadState = () => {
    const next = !detail?.paper?.read;
    Promise.resolve()
      .then(() => faceRef.current?.setRead?.(id, next))
      .then(() => {
        setDetail((prev) => (prev ? { ...prev, paper: { ...prev.paper, read: next } } : prev));
        notify(next ? t('readToast') : t('unreadToast'));
      })
      .catch((err) => setError(err?.message || t('loadError')));
  };

  const toggleStarState = () => {
    const fn = faceRef.current?.toggleShelf;
    if (typeof fn !== 'function') return;
    const next = !starred;
    Promise.resolve()
      .then(() => fn.call(faceRef.current, id, next))
      .then((res) => {
        setStarred(Boolean(res?.starred ?? next));
        notify(next ? t('starToast') : t('unstarToast'));
      })
      .catch((err) => setError(err?.message || t('loadError')));
  };

  kbrUseEffect(() => {
    let alive = true;
    if (!doc || docState.status !== 'ready') {
      setPageLabels([]);
      return () => { alive = false; };
    }
    Promise.resolve()
      .then(() => (typeof doc.getPageLabels === 'function' ? doc.getPageLabels() : []))
      .then((labels) => { if (alive) setPageLabels(Array.isArray(labels) ? labels : []); })
      .catch(() => { if (alive) setPageLabels([]); });
    return () => { alive = false; };
  }, [doc, docState.status, id]);

  const persistBookmarks = (next) => {
    setBookmarks(next);
    writeBookmarks(id, next);
  };

  const addBookmark = (rawLabel) => {
    const total = pageCount || Number(page) || 1;
    const target = Math.min(Math.max(1, Number(page) || 1), total);
    const label = String(rawLabel || '').trim().slice(0, 80);
    const existing = bookmarks.find((item) => Number(item.page) === target);
    const next = existing
      ? bookmarks.map((item) => (Number(item.page) === target ? { ...item, label } : item))
      : [...bookmarks, { page: target, label, createdAt: Date.now() }];
    next.sort((a, b) => (a.page - b.page) || (a.createdAt - b.createdAt));
    persistBookmarks(next.slice(0, 40));
    notify(t('bookmarkAdded'));
  };

  const removeBookmark = (target) => {
    persistBookmarks(bookmarks.filter((item) => Number(item.page) !== Number(target)));
    notify(t('bookmarkDeleted'));
  };

  const toggleBookmarks = () => {
    const next = !bookmarksOpen;
    setBookmarksOpen(next);
    if (next) { setTocOpen(false); setThumbsOpen(false); setRelatedOpen(false); }
  };

  // ---------------------------------------------------------------- load detail
  const loadNotes = kbrUseCallback(() => {
    const fn = faceRef.current?.listNotes;
    if (typeof fn !== 'function') return Promise.resolve();
    return Promise.resolve()
      .then(() => fn.call(faceRef.current, { paperId: id }))
      .then((data) => {
        if (currentIdRef.current !== id) return;
        setNotes(Array.isArray(data?.notes) ? data.notes : []);
      })
      .catch(() => {});
  }, [id]);

  const loadAnnotations = kbrUseCallback(() => {
    const fn = faceRef.current?.listAnnotations;
    if (typeof fn !== 'function') return Promise.resolve();
    return Promise.resolve()
      .then(() => fn.call(faceRef.current, id))
      .then((data) => {
        if (currentIdRef.current !== id) return;
        setAnnotations(Array.isArray(data?.annotations) ? data.annotations : []);
      })
      .catch(() => {});
  }, [id]);

  const loadTranslations = kbrUseCallback(() => {
    const fn = faceRef.current?.getTranslations;
    if (typeof fn !== 'function') return Promise.resolve();
    return Promise.resolve()
      .then(() => fn.call(faceRef.current, id))
      .then((items) => {
        if (currentIdRef.current !== id) return;
        setTranslations(Array.isArray(items) ? items : []);
      })
      .catch(() => {});
  }, [id]);

  kbrUseEffect(() => {
    let alive = true;
    setDetail(null);
    setPageCount(0);
    setDocState({ status: 'idle', error: '' });
    setDoc(null);
    setLib(null);
    setDocEntry(null);
    setPageSizes(null);
    setPageLabels([]);
    setError('');
    setAnnotations([]);
    setNotes([]);
    setTranslations([]);
    setSelection(null);
    setAnchor(null);
    setActiveAnnotId('');
    setAnnotAnchor(null);
    setPageMatches([]);
    setPaperHits([]);
    setToc(null);
    setRelated(null);
    setGuide({ loading: true });
    Promise.resolve()
      .then(() => faceRef.current?.loadDetail?.(id))
      .then((data) => {
        if (!alive || !data) return;
        setDetail(data);
        const fallbackCount = Math.max(
          Number(data?.pageCount) || 0,
          Array.isArray(data?.pages) ? data.pages.length : 0,
          Array.isArray(data?.figures) ? data.figures.length : 0,
        );
        setPageCount(fallbackCount);
      })
      .catch((err) => { if (alive) setError(err?.message || t('loadError')); });
    Promise.resolve()
      .then(() => faceRef.current?.loadGuide?.(id))
      .then((data) => { if (alive) setGuide({ ...(data || {}), loading: false }); })
      .catch((err) => {
      if (!alive) return;
      // 失败原因要原样带出去：以前这里把所有失败都说成「未配置默认模型」，
      // 结果凭据缺失、超时、限流全被同一句话盖住，排障时只能猜。
      setGuide({
        card: null,
        related: [],
        loading: false,
        failed: true,
        error: { code: err?.code || '', message: err?.message || String(err || '') },
      });
    });
    loadTranslations();
    loadNotes();
    loadAnnotations();
    return () => { alive = false; };
  }, [id, reloadTick, loadTranslations, loadNotes, loadAnnotations, t]);

  // ---------------------------------------------------------------- PDF doc
  kbrUseEffect(() => {
    if (!detail) return undefined;
    if (!detail?.paper?.hasPdf) {
      setDocState({ status: 'abstract', error: '' });
      return undefined;
    }
    let alive = true;
    let release = null;
    setDocState({ status: 'loading', phase: 'fetch', error: '' });
    setDoc(null);
    setLib(null);
    setDocEntry(null);
    acquirePdfDocument(id, (state) => {
      if (!alive) return;
      if (state.phase === 'open') setDocState({ status: 'loading', phase: 'open', error: '' });
    }).then((entry) => {
      if (!alive) { entry.release(); return; }
      release = entry.release;
      setDocEntry(entry);
      setDoc(entry.doc);
      setLib(entry.lib);
      setPageCount(Number(entry.doc?.numPages) || 0);
      setDocState({ status: 'ready', error: '' });
      ensurePdfPageSizes(entry).then((sizes) => {
        if (alive && sizes) setPageSizes(sizes);
      }).catch(() => {});
    }).catch((err) => {
      if (!alive) return;
      if (err?.name === 'AbortError') return;
      setDocState({ status: 'legacy', error: err?.message || 'PDF unavailable' });
    });
    return () => {
      alive = false;
      if (typeof release === 'function') release();
    };
  // 只依赖 id 和 hasPdf：detail 的 read 字段会随「标记已读」被换成新对象，
  // 如果这里盯 detail 本身，每次已读切换都会释放并重开 PDF，滚动位置被重置。
  }, [id, detail?.paper?.hasPdf]);

  // 续读：首次进入没有显式页码时回到上次位置。
  kbrUseEffect(() => {
    if (!detail) return undefined;
    if (resumedRef.current === id) return undefined;
    resumedRef.current = id;
    if (Number(initialPage) > 1) {
      const target = Math.max(1, Number(initialPage));
      // 单页模式直接渲染目标页，不需要 scrollToPage；留下 pending 会在
      // 后来切到连续滚动时把读者拽回这个旧页码。
      const local = readReaderPosition(id);
      const localMatch = local && Number(local.page) === target ? local : null;
      if (scrollMode) {
        pendingScrollPageRef.current = target;
        // 清单里点「读到第 N 页」时，如果本地还有这一页的页内位置，一并恢复。
        pendingResumeAnchorRef.current = localMatch && !localMatch.single ? localMatch : null;
      } else if (localMatch && localMatch.single) {
        pendingSingleRatioRef.current = localMatch.ratioY || 0;
      }
      setPage(target);
      return undefined;
    }
    let alive = true;
    Promise.resolve()
      .then(() => faceRef.current?.getProgress?.())
      .catch(() => null)
      .then((map) => {
        if (!alive) return;
        // Host 进度只到页；本地位置还有页内比例。两者页码不一致时以 Host 为准。
        const saved = Number(map?.[id]?.page);
        const local = readReaderPosition(id);
        const target = Number.isFinite(saved) && saved >= 2
          ? saved
          : (local && Number(local.page) >= 2 ? Number(local.page) : 0);
        const total = pageCount || 0;
        if (target) {
          if (total && target > total) return;
          const localMatch = local && Number(local.page) === target ? local : null;
          if (scrollMode) {
            pendingScrollPageRef.current = target;
            pendingResumeAnchorRef.current = localMatch && !localMatch.single ? localMatch : null;
          } else if (localMatch && localMatch.single) {
            pendingSingleRatioRef.current = localMatch.ratioY || 0;
          }
          setPage(target);
          notify(t('resumed') + target + t('resumedEnd'));
          return;
        }
        // 只读到第 1 页时 Host 没有进度，但本地可能存了页内位置：照样滚回去。
        if (local && Number(local.page) === 1 && scrollMode && !local.single) {
          pendingScrollPageRef.current = 1;
          pendingResumeAnchorRef.current = local;
        }
      });
    return () => { alive = false; };
  }, [detail, id, initialPage, face, notify, t]);

  kbrUseEffect(() => {
    if (pageCount > 0 && page > pageCount) setPage(pageCount);
  }, [pageCount, page]);

  // 翻页/滚页都记进度：本地立即写，Host 节流 700ms。
  kbrUseEffect(() => {
    if (!detail) return undefined;
    writeLocalProgress(id, page);
    scheduleSavePosition();
    const timer = setTimeout(() => {
      Promise.resolve().then(() => faceRef.current?.setProgress?.(id, page)).catch(() => {});
    }, 700);
    return () => clearTimeout(timer);
  }, [detail, id, page]);

  kbrUseEffect(() => {
    writeGlobalReaderPrefs({ scrollMode, zoomMode, zoomPct, dark, translateTo });
    writeReaderPrefs(id, { rotation, focus: focusMode });
  }, [id, zoomMode, zoomPct, scrollMode, dark, translateTo, rotation, focusMode]);

  // 设置页改了默认视图：阅读器若正挂着，收起设置后立刻按新值显示，
  // 不用关掉再重开这篇。
  kbrUseEffect(() => kbrBus.on((kind, payload) => {
    if (kind !== 'reader-settings-changed' || !payload || typeof payload !== 'object') return;
    if (payload.zoomMode === 'fit-width' || payload.zoomMode === 'fit-page' || payload.zoomMode === 'custom') {
      setZoomMode(payload.zoomMode);
    }
    const pct = Number(payload.zoomPct);
    if (Number.isFinite(pct)) setZoomPct(Math.max(50, Math.min(400, Math.round(pct))));
    if (typeof payload.scrollMode === 'boolean') setScrollMode(payload.scrollMode);
    if (typeof payload.dark === 'boolean') setDark(payload.dark);
    if (payload.translateTo === 'en' || payload.translateTo === 'zh-CN') setTranslateTo(payload.translateTo);
  }), []);

  // ---------------------------------------------------------------- outline
  kbrUseEffect(() => {
    if (!doc) return undefined;
    let alive = true;
    setTocBusy(true);
    readPdfOutline(doc).then((items) => {
      if (!alive) return;
      if (items.length) {
        setToc(items);
        setTocBusy(false);
        return;
      }
      return Promise.resolve()
        .then(() => faceRef.current?.paperOutline?.(id))
        .then((fallback) => {
          if (!alive) return;
          setToc(Array.isArray(fallback) ? fallback : (fallback?.outline || []));
          setTocBusy(false);
        })
        .catch(() => { if (alive) { setToc([]); setTocBusy(false); } });
    }).catch(() => {
      if (!alive) return;
      setToc([]);
      setTocBusy(false);
    });
    return () => { alive = false; };
  }, [doc, id]);

  // ---------------------------------------------------------------- geometry
  const sizeFor = (pageNo) => pageSizes?.[pageNo] || pageSizes?.[1] || { width: 612, height: 792 };
  const currentSize = sizeFor(page);
  const rotated = rotation % 180 !== 0;
  const currentW = rotated ? currentSize.height : currentSize.width;
  const currentH = rotated ? currentSize.width : currentSize.height;
  const availW = Math.max(100, (stageBox.width || 360) - PDF_GUTTER * 2);
  const availH = Math.max(100, (stageBox.height || 600) - PDF_GUTTER * 2);
  const fitWidthScale = Math.max(0.12, availW / Math.max(1, currentW));
  const fitPageScale = Math.max(0.12, Math.min(fitWidthScale, availH / Math.max(1, currentH)));
  const scale = zoomMode === 'custom'
    ? pdfPctToScale(zoomPct)
    : ((zoomMode === 'fit-page' && !scrollMode) ? fitPageScale : fitWidthScale);
  const zoomLabel = pdfScaleToPct(scale);
  const dimsFor = (pageNo) => {
    const size = sizeFor(pageNo);
    const width = rotated ? size.height : size.width;
    const height = rotated ? size.width : size.height;
    return {
      width: Math.max(1, width * scale),
      height: Math.max(1, height * scale),
      pageHeight: size.height,
    };
  };

  const pageDims = dimsFor(page);
  const totalWidth = Math.max(1, pageDims.width);
  const totalHeight = Math.max(1, pageDims.height);

  // 页位置缓存：缩放/旋转/页数变化后才重新量；滚动只做二分。
  scaleRef.current = scale;

  const measurePageTops = kbrUseCallback(() => {
    const node = stageRef.current;
    if (!node) return PDF_EMPTY_LIST;
    const out = [];
    const nodes = node.querySelectorAll?.('[data-page]') || [];
    for (const el of nodes) {
      const pageNo = Number(el.getAttribute('data-page')) || out.length + 1;
      out.push({
        page: pageNo,
        top: el.offsetTop,
        left: el.offsetLeft,
        width: el.offsetWidth,
        height: el.offsetHeight,
      });
    }
    pageTopsRef.current = out;
    return out;
  }, []);

  kbrUseEffect(() => {
    if (docState.status !== 'ready' || !scrollMode) return undefined;
    const raf = requestAnimationFrame(() => { measurePageTops(); });
    return () => cancelAnimationFrame(raf);
  }, [docState.status, scrollMode, scale, rotation, pageCount, pageSizes, measurePageTops]);

  const dropOverlays = kbrUseCallback(() => {
    setSelection(null);
    setAnchor(null);
    setActiveAnnotId('');
    setAnnotAnchor(null);
    try { window.getSelection()?.removeAllRanges(); } catch { /* ignore */ }
  }, []);

  /** 记录视口参考点（鼠标或视口中心）落在当前页里的相对比例。 */
  const captureAnchorAt = kbrUseCallback((viewY, viewX) => {
    const node = stageRef.current;
    if (!node) return null;
    const positions = pageTopsRef.current.length ? pageTopsRef.current : measurePageTops();
    return captureScrollAnchor(
      positions,
      node.scrollTop,
      viewY === undefined ? node.clientHeight / 2 : viewY,
      node.scrollLeft,
      viewX === undefined ? node.clientWidth / 2 : viewX,
    );
  }, [measurePageTops]);

  const saveReadingPosition = kbrUseCallback(() => {
    if (!detail || docState.status !== 'ready') return;
    const node = stageRef.current;
    if (!node) return;
    if (scrollMode) {
      const anchor = captureAnchorAt();
      if (anchor && anchor.page) {
        writeReaderPosition(id, {
          page: anchor.page,
          ratioY: Math.max(0, Math.min(1, anchor.ratioY)),
          ratioX: Math.max(0, Math.min(1, anchor.ratioX)),
          at: Date.now(),
        });
      }
      return;
    }
    // 单页模式没有连续页坐标，按 stage 滚动比例记个大概位置即可。
    const maxScroll = Math.max(0, node.scrollHeight - node.clientHeight);
    writeReaderPosition(id, {
      page: Number(pageRef.current) || 1,
      ratioY: maxScroll > 0 ? Math.max(0, Math.min(1, node.scrollTop / maxScroll)) : 0,
      ratioX: 0,
      at: Date.now(),
      single: true,
    });
  }, [captureAnchorAt, detail, docState.status, id, scrollMode]);
  savePositionRef.current = saveReadingPosition;

  const scheduleSavePosition = () => {
    if (positionSaveTimerRef.current) return;
    positionSaveTimerRef.current = setTimeout(() => {
      positionSaveTimerRef.current = 0;
      savePositionRef.current?.();
    }, 450);
  };

  kbrUseEffect(() => () => {
    if (positionSaveTimerRef.current) clearTimeout(positionSaveTimerRef.current);
    savePositionRef.current?.();
  }, []);

  kbrUseEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return undefined;
    const onHide = () => savePositionRef.current?.();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);

  const scrollToPage = kbrUseCallback((target, anchor) => {
    const node = stageRef.current;
    if (!node) return;
    if (!scrollMode) { node.scrollTop = 0; node.scrollLeft = 0; return; }
    const positions = pageTopsRef.current.length ? pageTopsRef.current : measurePageTops();
    const entry = positions.find((item) => Number(item.page) === Number(target));
    if (!entry) { node.scrollTop = 0; return; }
    // 普通跳页对齐页顶；恢复阅读位置时把视口中心放回同一页内比例。
    const ratioY = Number(anchor?.ratioY);
    const ratioX = Number(anchor?.ratioX);
    const top = Number.isFinite(ratioY)
      ? entry.top + ratioY * entry.height - node.clientHeight / 2
      : entry.top - 8;
    const left = Number.isFinite(ratioX)
      ? entry.left + ratioX * entry.width - node.clientWidth / 2
      : 0;
    node.scrollTop = Math.max(0, Math.min(node.scrollHeight - node.clientHeight, top));
    node.scrollLeft = Math.max(0, Math.min(node.scrollWidth - node.clientWidth, left));
  }, [scrollMode, measurePageTops]);

  /** 连续模式下的键盘滚动：不依赖 stage 有没有焦点。 */
  const scrollStageBy = kbrUseCallback((ratio) => {
    const node = stageRef.current;
    if (!node) return;
    const step = Math.max(120, node.clientHeight * Math.abs(ratio));
    const delta = ratio < 0 ? -step : step;
    node.scrollTop = Math.max(0, Math.min(node.scrollHeight - node.clientHeight, node.scrollTop + delta));
  }, []);

  const applyZoomPct = kbrUseCallback((nextPct, point) => {
    const pct = Math.max(10, Math.min(800, Math.round(Number(nextPct) || 100)));
    dropOverlays();
    pendingAnchorRef.current = captureAnchorAt(point?.y, point?.x);
    setZoomMode('custom');
    setZoomPct(pct);
  }, [captureAnchorAt, dropOverlays]);

  // 缩放到下一个/上一个档位：先记锚点再改状态，等重排后按比例还原。
  const stepZoom = kbrUseCallback((direction) => {
    const currentPct = pdfScaleToPct(scaleRef.current);
    const next = nextZoomStep(currentPct, direction);
    if (next === currentPct) return;
    applyZoomPct(next);
  }, [applyZoomPct]);

  const setZoomPreset = kbrUseCallback((mode) => {
    pendingAnchorRef.current = captureAnchorAt();
    dropOverlays();
    setZoomMode(mode);
  }, [captureAnchorAt, dropOverlays]);

  kbrUseEffect(() => {
    if (!scrollMode) { pendingAnchorRef.current = null; return undefined; }
    if (!stageRef.current) return undefined;
    if (firstGeometry.current) { firstGeometry.current = false; return undefined; }
    const raf = requestAnimationFrame(() => {
      const node = stageRef.current;
      if (!node) return;
      const positions = measurePageTops();
      const anchor = pendingAnchorRef.current;
      pendingAnchorRef.current = null;
      const target = anchor ? scrollTargetForAnchor(positions, anchor) : null;
      if (!target) return;
      node.scrollTop = target.top;
      node.scrollLeft = target.left;
    });
    return () => cancelAnimationFrame(raf);
  }, [scale, rotation, scrollMode, measurePageTops]);

  const goto = kbrUseCallback((next) => {
    const total = pageCount || 1;
    const target = Math.min(Math.max(1, Number(next) || 1), total);
    const from = Number(pageRef.current) || 1;
    if (from !== target) {
      setRecent((prev) => [{ page: from }, ...prev.filter((item) => item.page !== from)].slice(0, 6));
    }
    setPage(target);
    setFindStep(0);
    setActiveAnnotId('');
    setAnnotAnchor(null);
    setSelection(null);
    setAnchor(null);
    try { window.getSelection()?.removeAllRanges(); } catch { /* ignore */ }
    scrollToPage(target);
  }, [pageCount, scrollToPage]);

  // 切到连续滚动时，先回到当前页；否则会从第 1 页开始。
  kbrUseEffect(() => {
    if (!scrollMode) return undefined;
    const raf = requestAnimationFrame(() => scrollToPage(pageRef.current));
    return () => cancelAnimationFrame(raf);
  }, [scrollMode, pageCount, scrollToPage]);

  // 续读/首次带页码打开时，等页 shell 和页码都就绪后再滚到目标页。
  kbrUseEffect(() => {
    if (!scrollMode || docState.status !== 'ready') return undefined;
    const pending = pendingScrollPageRef.current;
    if (!pending) return undefined;
    pendingScrollPageRef.current = 0;
    const anchor = pendingResumeAnchorRef.current;
    pendingResumeAnchorRef.current = null;
    const raf = requestAnimationFrame(() => scrollToPage(pending, anchor));
    return () => cancelAnimationFrame(raf);
  }, [scrollMode, docState.status, pageCount, page, scrollToPage]);

  // 单页模式恢复页内滚动比例（连续模式走上面的 page anchor）。
  kbrUseEffect(() => {
    if (scrollMode || docState.status !== 'ready') return undefined;
    const ratio = pendingSingleRatioRef.current;
    if (ratio === null || !Number.isFinite(ratio)) return undefined;
    pendingSingleRatioRef.current = null;
    const raf = requestAnimationFrame(() => {
      const node = stageRef.current;
      if (!node) return;
      const maxScroll = Math.max(0, node.scrollHeight - node.clientHeight);
      node.scrollTop = Math.max(0, Math.min(maxScroll, ratio * maxScroll));
    });
    return () => cancelAnimationFrame(raf);
  }, [scrollMode, docState.status, page]);

  // tab 参数里的页码变了（同一篇被再次打开/点引用跳页）：在组件内跳，
  // 不再靠 ReaderBody 的 key 变化把整棵树卸载重建。
  const initialPageRef = kbrUseRef(Number(initialPage) || 0);
  kbrUseEffect(() => {
    const next = Number(initialPage) || 0;
    const previous = initialPageRef.current;
    initialPageRef.current = next;
    const jump = initialPageJump(previous, next, pageRef.current);
    if (jump) goto(jump);
  }, [initialPage, goto]);

  const onStageScroll = () => {
    // 滚动时防抖记录页内位置；卸载时再用 savePositionRef 兜底一次。
    scheduleSavePosition();
    // 只收起浮层，不动选区：拖选到边缘时浏览器会自动滚动，清掉选区会让
    // 「选到一半突然没了」。
    if (anchor) setAnchor(null);
    if (activeAnnotId) { setActiveAnnotId(''); setAnnotAnchor(null); }
    if (!scrollMode) return;
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      const node = stageRef.current;
      if (!node) return;
      const positions = pageTopsRef.current.length ? pageTopsRef.current : measurePageTops();
      const next = pageAtOffset(positions, node.scrollTop + 24);
      if (next && next !== pageRef.current) setPage(next);
    });
  };

  kbrUseEffect(() => () => {
    if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    scrollRafRef.current = 0;
  }, []);

  // Ctrl/Cmd + 滚轮缩放：必须用非 passive 的原生监听，否则 preventDefault 无效，
  // 浏览器会把整个页面一起缩放。
  kbrUseEffect(() => {
    if (docState.status !== 'ready' || typeof window === 'undefined') return undefined;
    const node = stageRef.current;
    if (!node) return undefined;
    const onWheel = (event) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      const rect = node.getBoundingClientRect();
      const currentPct = pdfScaleToPct(scaleRef.current);
      const next = nextZoomStep(currentPct, event.deltaY < 0 ? 1 : -1);
      if (next === currentPct) return;
      applyZoomPct(next, { y: event.clientY - rect.top, x: event.clientX - rect.left });
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [docState.status, applyZoomPct]);

  // 按住 Space 进入平移模式（Zotero / Acrobat 的习惯）：放大后横向滚动条难看懂时，
  // 直接按住左键拖画布。
  kbrUseEffect(() => {
    if (docState.status !== 'ready' || typeof window === 'undefined') return undefined;
    const onMove = (event) => { lastPointerRef.current = { x: event.clientX, y: event.clientY }; };
    document.addEventListener('pointermove', onMove, { passive: true });
    const isTyping = (el) => {
      const tag = String(el?.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(el?.isContentEditable);
    };
    const down = (event) => {
      if (event.key !== ' ' && event.code !== 'Space') return;
      const root = rootRef.current;
      if (!root) return;
      const active = document.activeElement;
      if (isTyping(active)) return;
      // 焦点在阅读器里的按钮/链接上时，Space 是「按下这个键」，别抢。
      const activeInRoot = root.contains(active);
      if (activeInRoot && /^(button|a|summary)$/.test(String(active?.tagName || '').toLowerCase())) return;
      const activeIsBody = active === document.body || active === document.documentElement;
      const pointer = lastPointerRef.current;
      const pointerInRoot = Boolean(pointer && root.contains(document.elementFromPoint(pointer.x, pointer.y)));
      // 刚打开阅读器时焦点常常还停在清单行上；只要鼠标在 PDF 上，Space 就应该进平移。
      if (!activeIsBody && !activeInRoot && !pointerInRoot && !stageHoverRef.current) return;
      event.preventDefault();
      spaceRef.current = true;
      setSpaceHeld(true);
    };
    const up = (event) => {
      if (event.key !== ' ' && event.code !== 'Space') return;
      spaceRef.current = false;
      setSpaceHeld(false);
    };
    const blur = () => {
      spaceRef.current = false;
      setSpaceHeld(false);
      panRef.current = null;
      setPanning(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [docState.status]);

  const onStageMouseDown = (event) => {
    if (!spaceRef.current || event.button !== 0) return;
    const node = stageRef.current;
    if (!node) return;
    if (node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1) return;
    event.preventDefault();
    panRef.current = {
      x: event.clientX,
      y: event.clientY,
      left: node.scrollLeft,
      top: node.scrollTop,
    };
    setPanning(true);
  };

  kbrUseEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const move = (event) => {
      const pan = panRef.current;
      if (!pan) return;
      const node = stageRef.current;
      if (!node) return;
      event.preventDefault();
      node.scrollLeft = pan.left - (event.clientX - pan.x);
      node.scrollTop = pan.top - (event.clientY - pan.y);
    };
    const up = () => {
      if (!panRef.current) return;
      panRef.current = null;
      setPanning(false);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  // ---------------------------------------------------------------- find
  const textCache = docEntry?.entry?.textCache || null;
  kbrUseEffect(() => {
    if (!findOpen || !doc || !findText.trim()) {
      setPageMatches((prev) => (prev.length ? [] : prev));
      setFindBusy(false);
      return undefined;
    }
    let alive = true;
    setFindBusy(true);
    const timer = setTimeout(async () => {
      try {
        const items = await getPageTextItems(doc, page, textCache);
        const matches = searchPdfItems(items, findText);
        const pageObj = await doc.getPage(page);
        const viewport = pageObj.getViewport({ scale, rotation: totalPageRotation(pageObj, rotation) });
        const next = matches.map((match) => ({
          rects: matchToCssRects(match, items, viewport, lib),
          snippet: matchSnippet(items, match),
        })).filter((item) => item.rects.length > 0);
        if (!alive) return;
        setPageMatches(next);
        setFindBusy(false);
      } catch {
        if (alive) { setPageMatches([]); setFindBusy(false); }
      }
    }, PDF_FIND_DEBOUNCE);
    return () => { alive = false; clearTimeout(timer); };
  }, [findOpen, findText, page, doc, lib, scale, rotation, textCache]);

  const findCount = pageMatches.length;
  const activeMatch = findCount ? ((findStep % findCount) + findCount) % findCount : 0;
  const findRects = kbrUseMemo(() => {
    const out = [];
    pageMatches.forEach((match, matchIndex) => {
      for (const rect of match.rects) out.push({ ...rect, matchIndex });
    });
    return out;
  }, [pageMatches]);

  kbrUseEffect(() => {
    if (!findOpen || !findRects.length) return;
    const stage = stageRef.current;
    const node = stage?.querySelector?.('.kbr-pdf-find.cur');
    if (!stage || !node) return;
    const host = stage.getBoundingClientRect();
    const mark = node.getBoundingClientRect();
    const next = {
      top: Math.max(0, stage.scrollTop + (mark.top - host.top) - (stage.clientHeight - mark.height) / 2),
      behavior: 'smooth',
    };
    // 只在标记横向超出可视区时才动 scrollLeft。否则 100% 缩放搜一个右侧
    // 命中会把整页往左推，标题被裁掉。
    if (mark.left < host.left + 2 || mark.right > host.right - 2) {
      next.left = Math.max(0, stage.scrollLeft + (mark.left - host.left) - (stage.clientWidth - mark.width) / 2);
    }
    stage.scrollTo(next);
  }, [findOpen, findStep, findRects, scale, page]);

  kbrUseEffect(() => {
    if (!findOpen || findScope !== 'paper' || !findText.trim()) {
      setPaperHits((prev) => (prev.length ? [] : prev));
      setPaperNoText(false);
      setPaperBusy(false);
      setPaperProgress({ done: 0, total: 0 });
      return undefined;
    }
    let alive = true;
    let shownProgress = 0;
    const controller = new AbortController();
    setPaperBusy(true);
    setPaperProgress({ done: 0, total: Number(doc?.numPages) || 0 });
    const timer = setTimeout(async () => {
      try {
        let data = null;
        if (doc) {
          // v2 有 PDF.js 文档时直接扫文本：Host 的 pdftotext 可能没装，
          // 而且客户端结果和页内高亮用的是同一套坐标。
          const fallback = await searchPdfPaper(
            doc,
            textCache,
            findText,
            100,
            (done, total) => {
              if (!alive) return;
              // 1000 页文档不要每页都 setState；每 4 页或最后一页刷新一次。
              if (done === total || done - shownProgress >= 4) {
                shownProgress = done;
                setPaperProgress({ done, total });
              }
            },
            controller.signal,
          );
          data = {
            hits: fallback.hits,
            total: fallback.total,
            noText: !fallback.hasText,
          };
        } else {
          const fn = faceRef.current?.findInPaper;
          if (typeof fn === 'function') {
            data = await fn.call(faceRef.current, id, findText);
          }
        }
        if (!alive) return;
        setPaperHits(Array.isArray(data?.hits) ? data.hits : []);
        setPaperNoText(Boolean(data?.noText));
        setPaperBusy(false);
      } catch {
        if (alive) { setPaperHits([]); setPaperNoText(false); setPaperBusy(false); }
      }
    }, 250);
    return () => {
      alive = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [findOpen, findScope, findText, id, doc, textCache]);

  // ---------------------------------------------------------------- selection
  const clearSelection = kbrUseCallback(() => {
    setSelection(null);
    setAnchor(null);
    try { window.getSelection()?.removeAllRanges(); } catch { /* ignore */ }
  }, []);

  const handleSelect = kbrUseCallback((payload) => {
    setActiveAnnotId('');
    setAnnotAnchor(null);
    setSelection(payload);
    setAnchor(payload.anchor);
  }, []);

  // 连续模式下每页都会拿到这几个回调；必须是稳定引用，否则 memo 失效。
  const handleBlank = kbrUseCallback(() => {
    setSelection(null);
    setAnchor(null);
    setActiveAnnotId('');
    setAnnotAnchor(null);
  }, []);

  const runAction = async (action) => {
    if (action === 'copy') {
      const text = selection?.text || '';
      try { await navigator.clipboard?.writeText(text); notify(t('copiedToast')); } catch { notify(t('loadError')); }
      clearSelection();
      return;
    }
    if (!selection) return;
    if (action === 'ask') {
      const question = `${id} p${selection.page}：「${truncate(selection.text, 400)}」`;
      try {
        await faceRef.current?.ask?.(question);
        notify(t('askSent'));
        clearSelection();
      } catch (err) { setError(err?.message || t('loadError')); }
      return;
    }
    if (action === 'note') { setModal(true); return; }
    setBusy(true);
    setError('');
    try {
      const result = await faceRef.current?.translate?.(selection.text, action === 'explain' ? 'explain' : translateTo);
      setCurrentTranslation({
        label: action === 'explain' ? t('explain') : t('translate'),
        text: String(result || ''),
        page: selection.page,
        source: selection.text,
        pin: true,
      });
      setTranslationsOpen(true);
      clearSelection();
    } catch (err) {
      setError(err?.message || t('loadError'));
    } finally {
      setBusy(false);
    }
  };

  const addHighlight = async (color) => {
    if (!selection || busy) return;
    setBusy(true);
    try {
      const saved = await faceRef.current?.addAnnotation?.({
        paperId: id,
        page: selection.page,
        quote: selection.text,
        color,
        bbox: { ...selection.bbox, mark: markMode },
      });
      if (saved && saved.id) {
        setAnnotations((prev) => prev.filter((item) => item.id !== saved.id).concat([saved]).sort((a, b) => (a.page - b.page) || (a.at - b.at)));
      } else {
        await loadAnnotations();
      }
      clearSelection();
      notify(t('hlAdded'));
    } catch (err) {
      setError(err?.message || t('loadError'));
    } finally {
      setBusy(false);
    }
  };

  const recolorAnnotation = (annotId, color) => runAnnotMutation(annotId, () =>
    faceRef.current?.updateAnnotation?.(annotId, { color }).then((saved) => {
      setAnnotations((prev) => prev.map((item) => (item.id === annotId ? { ...item, ...saved } : item)));
    }));

  const commentAnnotation = (annotId, note) => runAnnotMutation(annotId, () =>
    faceRef.current?.updateAnnotation?.(annotId, { note }).then((saved) => {
      setAnnotations((prev) => prev.map((item) => (item.id === annotId ? { ...item, ...saved } : item)));
      notify(t('hlUpdated'));
    }));

  const copyCitation = async (item) => {
    if (!item) return;
    const paper = detail?.paper || {};
    const first = Array.isArray(paper.authors) && paper.authors.length
      ? String(paper.authors[0]).split(',')[0].trim()
      : '';
    const year = paper.year ? String(paper.year) : '';
    const who = first ? (paper.authors.length > 1 ? first + ' 等' : first) : (paper.title || id);
    const text = [who, year, 'p' + item.page].filter(Boolean).join(', ') + (item.quote ? '：' + item.quote : '');
    try {
      await navigator.clipboard?.writeText(text);
      notify(t('hlCitation'));
    } catch { notify(t('loadError')); }
  };

  const exportAllAnnotations = async () => {
    const rows = (annotations || []).slice().sort((a, b) => (a.page - b.page) || ((a.at || 0) - (b.at || 0)));
    if (rows.length === 0) return;
    const paper = detail?.paper || {};
    const head = [paper.title || id, Array.isArray(paper.authors) ? paper.authors.join('; ') : '', paper.year || '', paper.journal || '']
      .filter(Boolean).join('. ');
    const body = rows.map((item) => 'p' + item.page + ' — ' + (item.quote || '') + (item.note ? String.fromCharCode(10) + '   > ' + item.note : ''));
    try {
      await navigator.clipboard?.writeText([head, '', ...body].join(String.fromCharCode(10)));
      notify(t('hlExported'));
    } catch { notify(t('loadError')); }
  };

  const exportMarkdown = () => {
    const paper = detail?.paper || { id };
    const markdown = annotationsToMarkdown(paper, annotations, notes);
    const name = String(paper.id || id).replace(/[^A-Za-z0-9._-]/g, '-') + '-annotations.md';
    if (downloadTextFile(name, markdown)) notify(t('exportMdDone'));
    else notify(t('loadError'));
  };

  const openAnnotation = kbrUseCallback((item, at) => {
    if (!item) return;
    setActiveAnnotId(item.id);
    setAnnotAnchor(at || null);
  }, []);

  const runAnnotMutation = (annotId, runner) => {
    if (!annotId || annotInflightRef.current.has(annotId)) return;
    annotInflightRef.current.add(annotId);
    Promise.resolve()
      .then(runner)
      .catch((err) => setError(err?.message || t('loadError')))
      .finally(() => { annotInflightRef.current.delete(annotId); });
  };

  const removeAnnotation = (annotId) => {
    if (!annotId || annotInflightRef.current.has(annotId)) return;
    annotInflightRef.current.add(annotId);
    Promise.resolve()
      .then(() => faceRef.current?.deleteAnnotation?.(annotId))
      .then(() => {
        setAnnotations((prev) => prev.filter((item) => item.id !== annotId));
        setActiveAnnotId('');
        setAnnotAnchor(null);
        notify(t('hlRemoved'));
      })
      .catch((err) => setError(err?.message || t('loadError')))
      .finally(() => { annotInflightRef.current.delete(annotId); });
  };

  const pinCurrent = async (item) => {
    try {
      await faceRef.current?.addTranslation?.(id, item.page, { text: item.source, result: item.text });
      setCurrentTranslation(null);
      loadTranslations();
      notify(t('pinToast'));
    } catch (err) { setError(err?.message || t('loadError')); }
  };

  const saveNote = async (text, tags) => {
    if (!selection) return;
    setBusy(true);
    try {
      await faceRef.current?.addNote?.({
        paperId: id,
        page: selection.page,
        quote: selection.text,
        bbox: selection.bbox,
        text,
        tags,
      });
      // 笔记已经落盘，先关弹窗再补「标已读」：补丁失败不能把弹窗留着，
      // 否则用户再点一次保存会生成重复笔记。
      setModal(false);
      clearSelection();
      notify(t('noteToast'));
      loadNotes();
      Promise.resolve().then(() => faceRef.current?.setRead?.(id, true)).catch(() => {});
    } catch (err) {
      setError(err?.message || t('loadError'));
    } finally {
      setBusy(false);
    }
  };

  const submitWriteback = async (note) => {
    if (!selection) return;
    setBusy(true);
    try {
      await faceRef.current?.writeback?.(id, selection.page, note, selection.text);
      setModal(false);
      clearSelection();
      notify(t('writebackToast'));
      Promise.resolve().then(() => faceRef.current?.setRead?.(id, true)).catch(() => {});
    } catch (err) {
      setError(err?.code === 'note_changed' ? t('writebackConflict') : (err?.message || t('loadError')));
    } finally {
      setBusy(false);
    }
  };

  const removeNote = (noteId) => {
    Promise.resolve()
      .then(() => faceRef.current?.deleteNote?.(noteId))
      .then(() => {
        setNotes((prev) => prev.filter((note) => note.id !== noteId));
        notify(t('noteDeleted'));
      })
      .catch((err) => setError(err?.message || t('loadError')));
  };

  const generateGuide = async (targetId, force) => {
    setGuide((prev) => ({ ...(prev || {}), loading: true }));
    try {
      const data = await faceRef.current?.generateGuide?.(targetId, force);
      setGuide({ ...(data || {}), loading: false });
    } catch (err) {
      setGuide((prev) => ({ ...(prev || {}), loading: false }));
      setError(err?.message || t('loadError'));
    }
  };

  const openToc = () => {
    const next = !tocOpen;
    setTocOpen(next);
    if (next && toc === null && !tocBusy) setToc([]);
  };

  const openRelated = () => {
    const next = !relatedOpen;
    setRelatedOpen(next);
    if (!next || related !== null) return;
    Promise.resolve()
      .then(() => faceRef.current?.paperRelated?.(id))
      .then((data) => { if (currentIdRef.current === id) setRelated(data || {}); })
      .catch(() => { if (currentIdRef.current === id) setRelated({}); });
  };

  // ---------------------------------------------------------------- keyboard
  const handleKeyDown = (event) => {
    const target = event.target;
    const tag = String(target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
    const mod = event.ctrlKey || event.metaKey;
    if (mod && String(event.key).toLowerCase() === 'f') {
      event.preventDefault();
      setFindOpen(true);
      return;
    }
    // 其余快捷键不带 Ctrl/Cmd；否则 Ctrl+D 收藏、Ctrl+Home 等会被抢。
    if (mod) return;
    if (event.key === 'Escape') {
      if (activeAnnotId) { setActiveAnnotId(''); setAnnotAnchor(null); return; }
      if (tocOpen) { setTocOpen(false); return; }
      if (bookmarksOpen) { setBookmarksOpen(false); return; }
      if (thumbsOpen) { setThumbsOpen(false); return; }
      if (relatedOpen) { setRelatedOpen(false); return; }
      if (findOpen) { setFindOpen(false); setFindText(''); return; }
      if (modal) { setModal(false); return; }
      clearSelection();
      return;
    }
    if (scrollMode) {
      // 连续滚动：方向键/翻页键滚 stage，而不是要求先点进画布抢焦点。
      if (event.key === 'ArrowDown') { event.preventDefault(); scrollStageBy(0.16); return; }
      if (event.key === 'ArrowUp') { event.preventDefault(); scrollStageBy(-0.16); return; }
      if (event.key === 'PageDown') { event.preventDefault(); scrollStageBy(0.9); return; }
      if (event.key === 'PageUp') { event.preventDefault(); scrollStageBy(-0.9); return; }
    }
    if (event.key === 'ArrowLeft' && !scrollMode) { event.preventDefault(); goto(page - 1); return; }
    if (event.key === 'ArrowRight' && !scrollMode) { event.preventDefault(); goto(page + 1); return; }
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      goto(page + (event.key === 'PageDown' ? 1 : -1));
      return;
    }
    if (event.key === 'Home') { event.preventDefault(); goto(1); return; }
    if (event.key === 'End') { event.preventDefault(); goto(pageCount || 1); return; }
    if (event.key === '+' || event.key === '=') { event.preventDefault(); stepZoom(1); return; }
    if (event.key === '-') { event.preventDefault(); stepZoom(-1); return; }
    if (event.key === '0') { event.preventDefault(); setZoomPreset('fit-width'); return; }
    if (event.key === 'f') { event.preventDefault(); dropOverlays(); setFocusMode((value) => !value); return; }
    if (event.key === 'd') { event.preventDefault(); setDark((value) => !value); }
    if (event.key === 'b') { event.preventDefault(); toggleBookmarks(); }
  };

  // 阅读器不再在 mousedown 时抢焦点（会打断拖选）。鼠标点进 PDF 后
  // activeElement 通常是 body，所以键盘兜底放到 document 上：只有焦点在
  // 阅读器内、或停在 body 时才接管，聊天输入框/正文编辑器不受影响。
  keyRef.current = handleKeyDown;
  kbrUseEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onKey = (event) => {
      const target = event.target;
      const tag = String(target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
      const root = rootRef.current;
      if (!root || !root.isConnected) return;
      if (root.contains(target)) return; // root 自己的 onKeyDown 已处理
      // 阅读器不可见（别的 tab 在前台）时不抢键盘。
      const rect = root.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      // 全局兜底只在「鼠标正停在阅读器上」时生效。否则用户在会话区点一下
      // 后（activeElement 变成 body），方向键/翻页键会被 PDF 抢走并 preventDefault。
      const pointer = lastPointerRef.current;
      const pointerInRoot = Boolean(pointer) && typeof document.elementFromPoint === 'function'
        && root.contains(document.elementFromPoint(pointer.x, pointer.y));
      if (!pointerInRoot && !stageHoverRef.current) return;
      const handler = keyRef.current;
      if (typeof handler === 'function') handler(event);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // ---------------------------------------------------------------- drawer filter
  const filteredAnnotations = kbrUseMemo(() => {
    let rows = annotations;
    if (pageOnly) rows = rows.filter((item) => Number(item.page) === Number(page));
    if (annotColor) rows = rows.filter((item) => (item.color || 'yellow') === annotColor);
    return rows;
  }, [annotations, pageOnly, page, annotColor]);
  const filteredNotes = kbrUseMemo(() => {
    let rows = notes;
    if (pageOnly) rows = rows.filter((item) => Number(item.page) === Number(page));
    return rows;
  }, [notes, pageOnly, page]);
  const drawerAnnotations = annotFilter === 'note' ? [] : filteredAnnotations;
  const drawerNotes = annotFilter === 'hl' ? [] : filteredNotes;

  const activeAnnot = annotations.find((item) => item.id === activeAnnotId) || null;
  const annotationsByPage = kbrUseMemo(() => {
    const map = new Map();
    for (const item of annotations) {
      const key = Number(item.page) || 0;
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [annotations]);
  const pageAnnotations = annotationsByPage.get(Number(page)) || PDF_EMPTY_LIST;

  const view = !detail
    ? 'loading'
    : (!detail.paper?.hasPdf ? 'abstract' : (docState.status === 'legacy' ? 'legacy' : 'pages'));

  if (view === 'legacy') {
    // LegacyReaderPanel 自己会渲染 fallback banner；不要再套一层 root。
    return h(LegacyReaderPanel, { ...props, fallbackNote: docState.error });
  }

  if (view === 'loading') {
    if (!error) return h(ReaderBoot, { t });
    return h('div', { className: 'kbr-root kbr-reader' },
      h('div', { className: 'kbr-empty' },
        h('div', { className: 'kbr-empty-title' }, t('loadError')),
        h('div', { className: 'kbr-empty-hint' }, error),
        h(KbrButton, { icon: 'refresh', onClick: () => { setError(''); setReloadTick((value) => value + 1); } }, t('retry'))));
  }

  const guideNode = h(GuideCard, {
    t, id, guide, guideLoading: guide?.loading, generateGuide, openPaper: face?.openPaper,
  });

  if (view === 'abstract') {
    return h('div', { className: 'kbr-root kbr-reader' },
      guideNode,
      h('div', { className: 'kbr-readwrap' },
        h('div', { className: 'kbr-stage' }, h(AbstractView, { t, paper: detail.paper }))),
      h(AnnotationsDrawer, {
        t,
        open: notesOpen,
        onToggle: () => setNotesOpen((value) => !value),
        annotations,
        notes,
        busy,
        totalCount: annotations.length + notes.length,
        onJump: goto,
        onRemove: removeAnnotation,
        onRecolor: recolorAnnotation,
        onComment: commentAnnotation,
        onRemoveNote: removeNote,
        onCopyCitation: copyCitation,
        onExportAll: exportAllAnnotations,
        onExportMd: exportMarkdown,
        focusId: activeAnnotId,
        onFocusHandled: () => setActiveAnnotId(''),
      }),
      h(TranslationDrawer, {
        t,
        open: translationsOpen,
        onToggle: () => setTranslationsOpen((value) => !value),
        items: translations,
        current: currentTranslation,
        onPin: pinCurrent,
        onClearCurrent: () => setCurrentTranslation(null),
      }),
      toast ? h('div', { className: 'kbr-toast' }, h(Icon, { name: 'check', size: 12 }), h('span', null, toast)) : null);
  }

  const pages = [];
  for (let n = 1; n <= pageCount; n += 1) pages.push(n);

  const stageContent = scrollMode
    ? pages.map((pageNo) => {
      const dims = dimsFor(pageNo);
      return h(PdfPageView, {
        key: pageNo,
        doc,
        lib,
        viewer: docEntry?.viewer || null,
        pageNo,
        scale,
        rotation,
        width: dims.width,
        height: dims.height,
        pageHeight: dims.pageHeight,
        dark,
        annotations: annotationsByPage.get(pageNo) || PDF_EMPTY_LIST,
        findRects: pageNo === page ? findRects : null,
        activeFind: pageNo === page ? activeMatch : 0,
        markBbox: pageNo === page && selection?.page === page ? selection.bbox : null,
        markMode,
        eager: pageNo === page,
        activeAnnotId,
        onSelect: handleSelect,
        onAnnotClick: openAnnotation,
        onLink: goto,
        onBlank: handleBlank,
      });
    })
    : h(PdfPageView, {
      doc,
      lib,
      viewer: docEntry?.viewer || null,
      pageNo: page,
      scale,
      rotation,
      width: totalWidth,
      height: totalHeight,
      pageHeight: pageDims.pageHeight,
      dark,
      annotations: pageAnnotations,
      findRects,
      activeFind: activeMatch,
      markBbox: selection?.page === page ? selection.bbox : null,
      markMode,
      eager: true,
      activeAnnotId,
      onSelect: handleSelect,
      onAnnotClick: openAnnotation,
      onLink: goto,
      onBlank: handleBlank,
    });

  return h('div', {
    ref: rootRef,
    className: 'kbr-root kbr-reader kbr-reader2' + (focusMode ? ' focus' : '') + (dark ? ' dark-pdf' : ''),
    tabIndex: -1,
    onKeyDown: handleKeyDown,
  },
    guideNode,
    h(PdfToolbar, {
      t,
      page,
      pageCount,
      pageLabels,
      zoomLabel,
      zoomMode,
      dark,
      rotation,
      scrollMode,
      focusMode,
      tocOpen,
      findOpen,
      thumbsOpen,
      bookmarksOpen,
      bookmarkCount: bookmarks.length,
      relatedOpen,
      drawerOpen: notesOpen,
      annotCount: annotations.length,
      hasPdf: Boolean(detail?.paper?.hasPdf),
      read: Boolean(detail?.paper?.read),
      starred,
      onToggleRead: toggleReadState,
      onToggleStar: toggleStarState,
      onGoto: goto,
      onZoomIn: () => stepZoom(1),
      onZoomOut: () => stepZoom(-1),
      onFitWidth: () => setZoomPreset('fit-width'),
      onFitPage: () => { setZoomPreset('fit-page'); setScrollMode(false); },
      onToggleDark: () => setDark((value) => !value),
      onRotate: () => {
        pendingAnchorRef.current = captureAnchorAt();
        dropOverlays();
        setRotation((value) => (value + 90) % 360);
      },
      onToggleScroll: () => {
        dropOverlays();
        const next = !scrollMode;
        setScrollMode(next);
        if (next && zoomMode === 'fit-page') setZoomPreset('fit-width');
        if (!next && stageRef.current) { stageRef.current.scrollTop = 0; stageRef.current.scrollLeft = 0; }
      },
      onToggleFocus: () => { dropOverlays(); setFocusMode((value) => !value); },
      onToggleToc: openToc,
      onToggleFind: () => setFindOpen((value) => !value),
      onToggleThumbs: () => setThumbsOpen((value) => !value),
      onToggleBookmarks: toggleBookmarks,
      onToggleRelated: openRelated,
      onToggleDrawer: () => setNotesOpen((value) => !value),
      onOpenPdf: () => {
        try { window.open(`${API_BASE}/papers/${encodeURIComponent(id)}/pdf`, '_blank', 'noopener'); } catch { setError(t('loadError')); }
      },
    }),
    findOpen ? h(FindBar, {
      t,
      value: findText,
      scope: findScope,
      page,
      hits: findCount,
      active: activeMatch,
      busy: findBusy,
      paperHits,
      paperBusy,
      paperProgress,
      noText: paperNoText,
      onChange: (next) => { setFindText(next); setFindStep(0); },
      onStep: (direction) => setFindStep((value) => value + direction),
      onScope: (next) => { setFindScope(next); setFindStep(0); },
      onPickPage: (target) => { goto(target); setFindStep(0); },
      onClose: () => { setFindOpen(false); setFindText(''); },
    }) : null,
    thumbsOpen ? h(ThumbStrip, {
      t, id, page, pageCount, doc, lib,
      annotatedPages: new Set(annotations.map((item) => Number(item.page))),
      thumbUrl: (target) => (typeof face?.paperThumbUrl === 'function'
        ? face.paperThumbUrl(id, target, 96)
        : API_BASE + '/papers/' + encodeURIComponent(id) + '/thumb?page=' + target + '&width=96'),
      onPick: (target) => { goto(target); setThumbsOpen(false); },
      onClose: () => setThumbsOpen(false),
    }) : null,
    error ? h(KbrError, null, error) : null,
    h('div', { className: 'kbr-readwrap' },
      docState.status === 'ready'
        ? h('div', {
          className: 'kbr-pdf-stage' + (scrollMode ? ' scroll' : '')
            + (focusMode ? ' focus' : '')
            + (spaceHeld ? ' pan-ready' : '')
            + (panning ? ' panning' : ''),
          ref: stageRef,
          onScroll: onStageScroll,
          onMouseDown: onStageMouseDown,
          onPointerEnter: () => { stageHoverRef.current = true; },
          onPointerLeave: () => { stageHoverRef.current = false; },
          tabIndex: 0,
        }, stageContent)
        : h('div', { className: 'kbr-pdf-stage loading' },
          h('div', { className: 'kbr-boot-page' }, h(KbrSkeleton, { rows: 12 })),
          h('div', { className: 'kbr-pdf-loadhint' },
            h(Icon, { name: 'loader', size: 13 }),
            h('span', null, t('pdfOpening')))),
      bookmarksOpen ? h(BookmarkPanel, {
        t, page, pageCount, pageLabels, bookmarks, recent,
        onAdd: addBookmark,
        onJump: (target) => { goto(target); setBookmarksOpen(false); },
        onRemove: removeBookmark,
        onClose: () => setBookmarksOpen(false),
      }) : null,
      relatedOpen ? h(RelatedPanel, {
        t, data: related,
        onOpen: (target) => { setRelatedOpen(false); if (face?.openPaper) face.openPaper(target, 1); },
        onClose: () => setRelatedOpen(false),
      }) : null,
      tocOpen ? h(OutlinePanel, {
        t,
        open: tocOpen,
        items: toc,
        page,
        busy: tocBusy,
        onPick: (item) => { goto(item.page); setTocOpen(false); },
        onClose: () => setTocOpen(false),
      }) : null,
      focusMode ? h('button', {
        type: 'button',
        className: 'kbr-focus-exit',
        title: t('focusExit'),
        'aria-label': t('focusExit'),
        onClick: () => setFocusMode(false),
      }, h(Icon, { name: 'eye', size: 14 })) : null),
    h(AnnotationsDrawer, {
      t,
      open: notesOpen,
      onToggle: () => setNotesOpen((value) => !value),
      annotations: drawerAnnotations,
      notes: drawerNotes,
      busy,
      totalCount: annotations.length + notes.length,
      filters: h(PdfAnnotationFilters, {
        t, filter: annotFilter, color: annotColor, pageOnly,
        onFilter: setAnnotFilter, onColor: setAnnotColor, onPageOnly: setPageOnly,
      }),
      onJump: goto,
      onRemove: removeAnnotation,
      onRecolor: recolorAnnotation,
      onComment: commentAnnotation,
      onRemoveNote: removeNote,
      onCopyCitation: copyCitation,
      onExportAll: exportAllAnnotations,
      onExportMd: exportMarkdown,
      focusId: activeAnnotId,
      onFocusHandled: () => setActiveAnnotId(''),
    }),
    h(TranslationDrawer, {
      t,
      open: translationsOpen,
      onToggle: () => setTranslationsOpen((value) => !value),
      items: translations,
      current: currentTranslation,
      onPin: pinCurrent,
      onClearCurrent: () => setCurrentTranslation(null),
    }),
    h(PdfSelectionBubble, {
      t,
      anchor,
      busy,
      mode: markMode,
      onMode: setMarkMode,
      onPick: addHighlight,
      onAction: runAction,
    }),
    activeAnnot && annotAnchor
      ? h(PdfAnnotationPopover, {
        t,
        item: activeAnnot,
        anchor: annotAnchor,
        busy,
        onClose: () => { setActiveAnnotId(''); setAnnotAnchor(null); },
        onRecolor: recolorAnnotation,
        onComment: commentAnnotation,
        onDelete: removeAnnotation,
        onCopyCitation: copyCitation,
      })
      : null,
    modal && selection
      ? h(NoteModal, {
        t, text: selection.text, page: selection.page, busy,
        onCancel: () => setModal(false),
        onSubmit: saveNote,
        onWriteback: submitWriteback,
      })
      : null,
    toast ? h('div', { className: 'kbr-toast' }, h(Icon, { name: 'check', size: 12 }), h('span', null, toast)) : null);
}

/**
 * 阅读 tab 的入口：有 PDF.js 就进 v2，没有（测试/preview/加载失败）就退回
 * v1 页图阅读器。这个判断在 render 第一帧完成，测试脚本不用等异步。
 */
function ReaderPanel(props) {
  const [mode, setMode] = kbrUseState(() => (pdfEngineAvailable() ? 'loading' : 'legacy'));
  const [bootError, setBootError] = kbrUseState('');
  kbrUseEffect(() => {
    if (mode !== 'loading') return undefined;
    let alive = true;
    loadPdfEngine().then(() => {
      if (alive) setMode('pdf');
    }).catch((err) => {
      if (alive) {
        setBootError(err?.message || 'PDF engine load failed');
        setMode('legacy');
      }
    });
    return () => { alive = false; };
  }, [mode]);
  if (mode === 'loading') return h(ReaderBoot, { t: props.t });
  if (mode === 'legacy') return h(LegacyReaderPanel, { ...props, fallbackNote: bootError || undefined });
  return h(PdfReaderPanel, props);
}

// 给纯函数单测用。
function _pageLabelAtForTest(pageLabels, page) {
  return pageLabelAt(pageLabels, page);
}

function _resolvePageLabelForTest(raw, pageCount, pageLabels) {
  return resolvePageLabel(raw, pageCount, pageLabels);
}

function _initialPageJumpForTest(previousPage, nextPage, currentPage) {
  return initialPageJump(previousPage, nextPage, currentPage);
}

function _nextZoomStepForTest(currentPct, direction) {
  return nextZoomStep(currentPct, direction);
}

function _pageAtOffsetForTest(positions, y) {
  return pageAtOffset(positions, y);
}

function _captureScrollAnchorForTest(positions, scrollTop, viewY, scrollLeft, viewX) {
  return captureScrollAnchor(positions, scrollTop, viewY, scrollLeft, viewX);
}

function _scrollTargetForAnchorForTest(positions, anchor) {
  return scrollTargetForAnchor(positions, anchor);
}

function _mergeReaderPrefsForTest(globalPrefs, localPrefs) {
  return mergeReaderPrefs(globalPrefs, localPrefs);
}

function _readGlobalReaderPrefsForTest() {
  return readGlobalReaderPrefs();
}

function _readReaderPositionForTest(id) {
  return readReaderPosition(id);
}

function _writeReaderPositionForTest(id, position) {
  return writeReaderPosition(id, position);
}

function _writeGlobalReaderPrefsForTest(prefs) {
  return writeGlobalReaderPrefs(prefs);
}

    // ===== parts/44-reader-bookmarks.js ======================================
// ===========================================================================
// 44-reader-bookmarks — 命名书签 + 最近位置。
//
// 开源阅读器的共同点不是“功能多”，而是“读长文不迷路”：Sioyek/Okular/
// SumatraPDF 都有书签或最近位置；PDF.js 有 history。v2 只有页码和目录，
// 跳到图/参考文献/第二节之后没有低成本回退点。这里把“位置”做成可命名的
// 书签（localStorage，按 paper 隔离）与本次会话的最近跳转，放在一个浮层里，
// 不额外占常驻侧栏。
// ===========================================================================

const BOOKMARKS_PREFIX = 'dsh-lectero:bookmarks:';
const LEGACY_BOOKMARKS_PREFIX = 'dsh-kb-reader:bookmarks:';
const BOOKMARK_MAX = 40;
const BOOKMARK_LABEL_MAX = 80;
const RECENT_MAX = 6;

function readBookmarks(id) {
  if (!id) return [];
  try {
    // 新 key 优先；升级用户的旧书签从 dsh-kb-reader:bookmarks:* 回退并迁移。
    let raw = window.localStorage?.getItem(BOOKMARKS_PREFIX + id);
    if (raw == null) {
      raw = window.localStorage?.getItem(LEGACY_BOOKMARKS_PREFIX + id);
      if (raw != null) {
        try { window.localStorage?.setItem(BOOKMARKS_PREFIX + id, raw); } catch { /* ignore */ }
      }
    }
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    return parsed
      .map((item) => ({
        page: Math.max(1, Number(item?.page) || 1),
        label: String(item?.label || '').trim().slice(0, BOOKMARK_LABEL_MAX),
        createdAt: Number(item?.createdAt) || Date.now(),
      }))
      .filter((item) => {
        if (!item.page || seen.has(item.page)) return false;
        seen.add(item.page);
        return true;
      })
      .sort((a, b) => (a.page - b.page) || (a.createdAt - b.createdAt))
      .slice(0, BOOKMARK_MAX);
  } catch { return []; }
}

function writeBookmarks(id, rows) {
  if (!id) return;
  try {
    window.localStorage?.setItem(BOOKMARKS_PREFIX + id, JSON.stringify(rows || []));
  } catch { /* 隐私模式/配额满：书签只在本次会话有效 */ }
}

function BookmarkPanel({ t, page, pageCount, pageLabels, bookmarks, recent, onAdd, onJump, onRemove, onClose }) {
  const [label, setLabel] = kbrUseState('');
  const total = Array.isArray(bookmarks) ? bookmarks.length : 0;
  const recentRows = Array.isArray(recent) ? recent : [];
  const labelFor = (target) => pageLabelAt(pageLabels, target);
  const submit = (event) => {
    event.preventDefault();
    onAdd(label);
    setLabel('');
  };
  return h('div', { className: 'kbr-toc kbr-bookmarks', role: 'dialog', 'aria-label': t('bookmarks') },
    h('div', { className: 'kbr-toc-head' },
      h(Icon, { name: 'bookmark', size: 13 }),
      h('span', { className: 'kbr-toc-title' }, t('bookmarks')),
      h('span', { className: 'kbr-toc-count' }, String(total)),
      h(KbrIconButton, { icon: 'close', label: t('close'), onClick: onClose })),
    h('form', { className: 'kbr-bm-add', onSubmit: submit },
      h('input', {
        className: 'kbr-bm-input',
        value: label,
        maxLength: BOOKMARK_LABEL_MAX,
        placeholder: t('bookmarkPlaceholder') + ' p' + page,
        'aria-label': t('bookmarkPlaceholder'),
        onChange: (event) => setLabel(event.target.value),
        onKeyDown: (event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          if (label) setLabel('');
          else onClose();
        },
      }),
      h('button', {
        type: 'submit',
        className: 'kbr-bm-addbtn',
        title: t('bookmarkAdd'),
        'aria-label': t('bookmarkAdd'),
        disabled: !pageCount,
      }, h(Icon, { name: 'plus', size: 13 }))),
    h('div', { className: 'kbr-toc-body' },
      total === 0
        ? h('div', { className: 'kbr-bm-empty' }, t('bookmarkEmpty'))
        : h('div', { className: 'kbr-bm-group' },
          h('div', { className: 'kbr-bm-group-title' }, t('bookmarkSaved')),
          bookmarks.map((item) => h('div', { className: 'kbr-bm-row', key: 'b' + item.page },
            h('button', {
              type: 'button',
              className: 'kbr-bm-main',
              title: t('pageJump'),
              onClick: () => onJump(item.page),
            },
              h('span', { className: 'kbr-bm-page', title: 'p' + item.page }, labelFor(item.page)),
              h('span', { className: 'kbr-bm-label' }, item.label || ('p' + item.page))),
            h(KbrIconButton, {
              icon: 'trash',
              label: t('bookmarkDelete'),
              onClick: () => onRemove(item.page),
            })))),
      recentRows.length > 0
        ? h('div', { className: 'kbr-bm-group' },
          h('div', { className: 'kbr-bm-group-title' }, t('bookmarkRecent')),
          recentRows.map((item) => h('button', {
            type: 'button',
            className: 'kbr-bm-main kbr-bm-recent',
            key: 'r' + item.page,
            title: t('pageJump'),
            onClick: () => onJump(item.page),
          },
            h('span', { className: 'kbr-bm-page', title: 'p' + item.page }, labelFor(item.page)),
            h('span', { className: 'kbr-bm-label' }, t('bookmarkRecentAt') + ' ' + item.page))))
        : null));
}

    // ===== parts/45-settings.js ==============================================
// ===========================================================================
// 45-settings — 文献库设置页。
//
// 设置分两类来源，都是本机浏览器偏好：
//   • 阅读默认值写在 43-reader-v2 的 global prefs 里，阅读器本来就读这一份；
//   • 列表默认值写在本文件的 dsh-lectero:settings key 里，清单挂载时读取。
// 这样不需要动 Host，也不引入新的配置 schema；「恢复默认」只清偏好，
// 不碰论文、笔记与标注。
// ===========================================================================

const SETTINGS_STORAGE_SUFFIX = 'settings';
const SETTINGS_DEFAULTS = Object.freeze({
  sortBy: 'yearDesc',
  groupBy: 'year',
  pageRows: PAGE_ROWS,
});
const SETTINGS_SORT_VALUES = ['yearDesc', 'yearAsc', 'recent', 'title', 'author'];
const SETTINGS_GROUP_VALUES = ['year', 'dir', 'none'];
const SETTINGS_PAGE_VALUES = [60, 120, 240, 480];
const READER_SETTINGS_DEFAULTS = Object.freeze({
  zoomMode: 'fit-width',
  zoomPct: 100,
  scrollMode: true,
  dark: false,
  translateTo: 'zh-CN',
});

function normalizePageRows(value) {
  const number = Number(value);
  return SETTINGS_PAGE_VALUES.includes(number) ? number : PAGE_ROWS;
}

/** 列表默认值：坏 JSON / 旧值一律回落到默认，不让设置页把清单带崩。 */
function readLibrarySettings() {
  let parsed = null;
  try { parsed = JSON.parse(readStorage(SETTINGS_STORAGE_SUFFIX) || 'null'); } catch { /* ignore */ }
  const source = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  return {
    sortBy: SETTINGS_SORT_VALUES.includes(source.sortBy) ? source.sortBy : SETTINGS_DEFAULTS.sortBy,
    groupBy: SETTINGS_GROUP_VALUES.includes(source.groupBy) ? source.groupBy : SETTINGS_DEFAULTS.groupBy,
    pageRows: normalizePageRows(source.pageRows),
  };
}

function writeLibrarySettings(patch) {
  const next = { ...readLibrarySettings(), ...(patch && typeof patch === 'object' ? patch : {}) };
  const clean = {
    sortBy: SETTINGS_SORT_VALUES.includes(next.sortBy) ? next.sortBy : SETTINGS_DEFAULTS.sortBy,
    groupBy: SETTINGS_GROUP_VALUES.includes(next.groupBy) ? next.groupBy : SETTINGS_DEFAULTS.groupBy,
    pageRows: normalizePageRows(next.pageRows),
  };
  writeStorage(SETTINGS_STORAGE_SUFFIX, JSON.stringify(clean));
  kbrBus.emit('settings-changed', clean);
  return clean;
}

/** 阅读默认值：global prefs 是唯一真源，设置页只读写它，不另存一份。 */
function readReaderSettings() {
  const prefs = readGlobalReaderPrefs();
  const zoomMode = prefs.zoomMode === 'custom' || prefs.zoomMode === 'fit-page'
    ? prefs.zoomMode
    : 'fit-width';
  const zoomPct = Number(prefs.zoomPct);
  return {
    zoomMode,
    zoomPct: Number.isFinite(zoomPct) && zoomPct >= 50 && zoomPct <= 400 ? Math.round(zoomPct) : 100,
    scrollMode: prefs.scrollMode === undefined ? true : Boolean(prefs.scrollMode),
    dark: Boolean(prefs.dark),
    translateTo: prefs.translateTo === 'en' ? 'en' : 'zh-CN',
  };
}

function writeReaderSettings(patch) {
  const current = readGlobalReaderPrefs();
  const next = { ...current, ...(patch && typeof patch === 'object' ? patch : {}) };
  writeGlobalReaderPrefs(next);
  return next;
}

function SettingsIcon({ size = 16 }) {
  return h(Icon, { name: 'sliders', size });
}

function SettingsToggle({ t, on, onClick, name }) {
  return h('button', {
    type: 'button',
    className: 'kbr-set-toggle' + (on ? ' on' : ''),
    role: 'switch',
    'aria-checked': on,
    'data-setting': name,
    onClick,
  }, h('span', { className: 'kbr-set-dot' }), h('span', null, on ? t('settingsOn') : t('settingsOff')));
}

function SettingsRow({ label, hint, children }) {
  return h('div', { className: 'kbr-set-row' },
    h('div', { className: 'kbr-set-label' },
      h('div', { className: 'kbr-set-label-t' }, label),
      hint ? h('div', { className: 'kbr-set-label-h' }, hint) : null),
    h('div', { className: 'kbr-set-ctl' }, children));
}

function SettingsCard({ icon, title, hint, children }) {
  return h('section', { className: 'kbr-set-card' },
    h('div', { className: 'kbr-set-card-head' },
      h('div', { className: 'kbr-set-card-title' },
        h(Icon, { name: icon || 'sliders', size: 13 }),
        h('span', null, title)),
      hint ? h('div', { className: 'kbr-set-card-hint' }, hint) : null),
    h('div', { className: 'kbr-set-body' }, children));
}

function SettingsPage(props) {
  const { t } = props;
  const face = props.face || props;
  const [reader, setReader] = kbrUseState(readReaderSettings);
  const [library, setLibrary] = kbrUseState(readLibrarySettings);
  const [hideAnswers, setHideAnswersState] = kbrUseState(readHideAnswers);
  const [health, setHealth] = kbrUseState(null);
  const [healthError, setHealthError] = kbrUseState('');
  const [healthBusy, setHealthBusy] = kbrUseState(false);
  const [zoteroOpen, setZoteroOpen] = kbrUseState(false);
  const [resetArmed, setResetArmed] = kbrUseState(false);
  const [toast, setToast] = kbrUseState('');
  const toastTimer = kbrUseRef(0);
  const resetTimer = kbrUseRef(0);

  const notify = kbrUseCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);
  kbrUseEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const refreshHealth = kbrUseCallback(() => {
    setHealthBusy(true);
    setHealthError('');
    return Promise.resolve()
      .then(() => (typeof face.health === 'function' ? face.health() : null))
      .then((data) => {
        if (!data) throw new Error(t('settingsAiUnavailable'));
        setHealth(data);
      })
      .catch((error) => {
        setHealth(null);
        setHealthError(error?.message || String(error || ''));
      })
      .finally(() => setHealthBusy(false));
  }, [face, t]);

  kbrUseEffect(() => { refreshHealth(); }, [refreshHealth]);

  const applyReader = (patch) => {
    const next = writeReaderSettings(patch);
    const clean = readReaderSettings();
    setReader(clean);
    // 阅读器可能正开着（例如从设置窗口回来）；把默认值推给它即时生效。
    kbrBus.emit('reader-settings-changed', clean);
    return next;
  };
  const applyLibrary = (patch) => {
    const next = writeLibrarySettings(patch);
    setLibrary(next);
  };
  const applyHideAnswers = (next) => {
    setHideAnswersState(next);
    writeHideAnswers(next);
    // 只广播「答案层」这一项：清单还开着时不能因为这一下就把用户手动选的
    // 排序/分组也拨回默认值。
    kbrBus.emit('answer-layer-changed', { hideAnswers: next });
  };

  const copyDiagnostics = () => {
    const payload = {
      checkedAt: new Date().toISOString(),
      health,
      healthError,
      reader: readReaderSettings(),
      library: readLibrarySettings(),
      hideAnswers,
    };
    Promise.resolve()
      .then(() => copyToClipboard(JSON.stringify(payload, null, 2)))
      .then(() => notify(t('settingsAiCopied')))
      .catch(() => notify(t('loadError')));
  };

  const clearGuides = () => {
    if (typeof face.clearGuides !== 'function') return;
    Promise.resolve()
      .then(() => face.clearGuides())
      .then((result) => {
        const count = Number(result?.cleared) || 0;
        notify(t('settingsAiCleared') + count + t('settingsAiClearedUnit'));
        refreshHealth();
      })
      .catch((error) => notify(error?.message || t('settingsAiUnavailable')));
  };

  const openZotero = () => {
    if (typeof face.scanZotero !== 'function' || typeof face.startZoteroImport !== 'function') {
      notify(t('zoteroNotSupported'));
      return;
    }
    setZoteroOpen(true);
  };

  const resetAll = () => {
    if (!resetArmed) {
      setResetArmed(true);
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setResetArmed(false), 3200);
      return;
    }
    if (resetTimer.current) clearTimeout(resetTimer.current);
    setResetArmed(false);
    setReader({ ...READER_SETTINGS_DEFAULTS });
    writeGlobalReaderPrefs({ ...READER_SETTINGS_DEFAULTS });
    kbrBus.emit('reader-settings-changed', { ...READER_SETTINGS_DEFAULTS });
    setLibrary({ ...SETTINGS_DEFAULTS });
    writeLibrarySettings({ ...SETTINGS_DEFAULTS });
    applyHideAnswers(true);
    notify(t('settingsResetDone'));
  };

  const ai = health?.ai && typeof health.ai === 'object' ? health.ai : {};
  const aiOk = typeof health?.aiAvailable === 'boolean' ? health.aiAvailable : Boolean(ai.available);
  const aiModel = health?.modelLabel
    || (ai.provider && ai.model ? ai.provider + '/' + ai.model : '')
    || '';
  const aiLastError = ai.lastError && typeof ai.lastError === 'object' ? ai.lastError : null;
  const kbPath = String(health?.kbPath || '');

  const zoomOptions = [
    ['fit-width', t('settingsZoomFitWidth')],
    ['fit-page', t('settingsZoomFitPage')],
    ['custom', t('settingsZoomCustom')],
  ];
  const translateOptions = [
    ['zh-CN', t('settingsTranslateZh')],
    ['en', t('settingsTranslateEn')],
  ];
  const sortOptions = LIB_SORT_OPTIONS.map(([key, labelKey]) => [key, t(labelKey)]);
  const groupOptions = [
    ['year', t('groupYear')],
    ['dir', t('groupDir')],
    ['none', t('groupNone')],
  ];
  const pageOptions = SETTINGS_PAGE_VALUES.map((value) => [String(value), String(value) + t('settingsPageRowsUnit')]);

  return h('div', { className: 'kbr-root kbr-settings' },
    h('div', { className: 'kbr-set-wrap' },
      h('div', { className: 'kbr-set-head' },
        h('div', { className: 'kbr-set-head-ico' }, h(SettingsIcon, { size: 17 })),
        h('div', null,
          h('div', { className: 'kbr-set-title' }, t('settingsTitle')),
          h('div', { className: 'kbr-set-hint' }, t('settingsHint')))),

      h(SettingsCard, {
        icon: 'book',
        title: t('settingsReading'),
        hint: t('settingsReadingHint'),
      },
      h(SettingsRow, { label: t('settingsZoom') },
        h('select', {
          className: 'kbr-set-select',
          value: reader.zoomMode,
          'aria-label': t('settingsZoom'),
          onChange: (event) => applyReader({ zoomMode: event.target.value }),
        }, zoomOptions.map(([value, label]) => h('option', { key: value, value }, label)))),
      reader.zoomMode === 'custom'
        ? h(SettingsRow, { label: t('settingsZoomPct') },
          h('input', {
            className: 'kbr-set-num',
            type: 'number',
            min: 50,
            max: 400,
            step: 10,
            value: reader.zoomPct,
            'aria-label': t('settingsZoomPct'),
            onChange: (event) => {
              const value = Number(event.target.value);
              if (!Number.isFinite(value)) return;
              applyReader({ zoomPct: Math.max(50, Math.min(400, Math.round(value))) });
            },
          }))
        : null,
      h(SettingsRow, { label: t('settingsScroll'), hint: t('settingsScrollHint') },
        h(SettingsToggle, {
          t,
          name: 'scroll',
          on: reader.scrollMode,
          onClick: () => applyReader({ scrollMode: !reader.scrollMode }),
        })),
      h(SettingsRow, { label: t('settingsDark'), hint: t('settingsDarkHint') },
        h(SettingsToggle, {
          t,
          name: 'dark',
          on: reader.dark,
          onClick: () => applyReader({ dark: !reader.dark }),
        })),
      h(SettingsRow, { label: t('settingsTranslateTo') },
        h('select', {
          className: 'kbr-set-select',
          value: reader.translateTo,
          'aria-label': t('settingsTranslateTo'),
          onChange: (event) => applyReader({ translateTo: event.target.value === 'en' ? 'en' : 'zh-CN' }),
        }, translateOptions.map(([value, label]) => h('option', { key: value, value }, label))))),

      h(SettingsCard, {
        icon: 'layers',
        title: t('settingsLibrary'),
        hint: t('settingsLibraryHint'),
      },
      h(SettingsRow, { label: t('settingsHideAnswers'), hint: t('settingsHideAnswersHint') },
        h(SettingsToggle, {
          t,
          name: 'hideAnswers',
          on: hideAnswers,
          onClick: () => applyHideAnswers(!hideAnswers),
        })),
      h(SettingsRow, { label: t('settingsSort') },
        h('select', {
          className: 'kbr-set-select',
          value: library.sortBy,
          'aria-label': t('settingsSort'),
          onChange: (event) => applyLibrary({ sortBy: event.target.value }),
        }, sortOptions.map(([value, label]) => h('option', { key: value, value }, label)))),
      h(SettingsRow, { label: t('settingsGroup') },
        h('select', {
          className: 'kbr-set-select',
          value: library.groupBy,
          'aria-label': t('settingsGroup'),
          onChange: (event) => applyLibrary({ groupBy: event.target.value }),
        }, groupOptions.map(([value, label]) => h('option', { key: value, value }, label)))),
      h(SettingsRow, { label: t('settingsPageRows') },
        h('select', {
          className: 'kbr-set-select',
          value: String(library.pageRows),
          'aria-label': t('settingsPageRows'),
          onChange: (event) => applyLibrary({ pageRows: Number(event.target.value) }),
        }, pageOptions.map(([value, label]) => h('option', { key: value, value }, label))))),

      h(SettingsCard, {
        icon: 'sparkles',
        title: t('settingsAi'),
        hint: t('settingsAiHint'),
      },
      h('div', { className: 'kbr-set-status' + (healthBusy ? '' : aiOk ? ' ok' : ' bad') },
        h('span', { className: 'kbr-set-status-dot' }),
        h('div', { className: 'kbr-set-status-body' },
          h('strong', null, healthBusy
            ? t('generating')
            : healthError
              ? t('settingsAiUnavailable')
              : aiOk ? t('settingsAiReady') : t('settingsAiUnavailable')),
          aiModel ? h('div', { className: 'kbr-set-code' }, aiModel) : null,
          healthError ? h('div', { className: 'kbr-set-code' }, healthError) : null,
          !healthError && !aiOk && aiLastError?.message
            ? h('div', { className: 'kbr-set-code' }, String(aiLastError.message))
            : null,
          !healthError && !aiOk && aiLastError?.code
            ? h('div', { className: 'kbr-set-code' }, String(aiLastError.code))
            : null)),
      h('div', { className: 'kbr-set-actions' },
        h(KbrButton, { size: 'sm', variant: 'ghost', icon: 'refresh', onClick: refreshHealth, disabled: healthBusy }, t('settingsAiRetry')),
        h(KbrButton, { size: 'sm', variant: 'ghost', icon: 'copy', onClick: copyDiagnostics }, t('settingsAiCopy')),
        h(KbrButton, { size: 'sm', variant: 'ghost', icon: 'trash', onClick: clearGuides }, t('settingsAiClearGuides'))),
      h('div', { className: 'kbr-set-card-hint' }, t('settingsAiClearGuidesHint'))),

      h(SettingsCard, {
        icon: 'download',
        title: t('settingsData'),
        hint: t('settingsDataHint'),
      },
      h('div', { className: 'kbr-set-pathrow' },
        h('span', { className: 'kbr-set-label-t' }, t('settingsKbPath')),
        h('span', { className: 'kbr-set-path', title: kbPath || undefined }, kbPath || '—'),
        kbPath
          ? h(KbrIconButton, {
            icon: 'copy',
            label: t('settingsCopyPath'),
            onClick: () => Promise.resolve()
              .then(() => copyToClipboard(kbPath))
              .then(() => notify(t('copiedToast')))
              .catch(() => {}),
          })
          : null),
      h('div', { className: 'kbr-set-counts' },
        h('span', null, t('settingsPaperCount') + ' ', h('b', null, String(health?.paperCount ?? '—'))),
        h('span', null, t('settingsNoteCount') + ' ', h('b', null, String(health?.noteCount ?? '—')))),
      h(SettingsRow, { label: t('settingsZotero'), hint: t('settingsZoteroHint') },
        h(KbrButton, { size: 'sm', variant: 'ghost', icon: 'download', onClick: openZotero }, t('settingsZoteroOpen'))),
      h(SettingsRow, { label: t('settingsRefresh') },
        h(KbrButton, {
          size: 'sm',
          variant: 'ghost',
          icon: 'refresh',
          onClick: () => {
            kbrBus.emit('library-refresh');
            notify(t('settingsRefreshed'));
          },
        }, t('settingsRefreshAction')))),

      h('div', { className: 'kbr-set-foot' },
        h('div', { className: 'kbr-set-foot-hint' }, t('settingsResetHint')),
        h(KbrButton, {
          size: 'sm',
          variant: resetArmed ? 'primary' : 'ghost',
          icon: 'refresh',
          onClick: resetAll,
          title: t('settingsResetHint'),
        }, resetArmed ? t('settingsResetConfirm') : t('settingsReset'))),

      toast ? h('div', { className: 'kbr-set-toast', role: 'status' }, toast) : null,

      zoteroOpen
        ? h(ZoteroImportWizard, {
          t,
          scanZotero: face.scanZotero,
          startZoteroImport: face.startZoteroImport,
          zoteroStatus: face.zoteroStatus,
          onClose: () => setZoteroOpen(false),
          onImported: () => {
            setZoteroOpen(false);
            kbrBus.emit('library-refresh');
            notify(t('settingsZoteroDone'));
          },
        })
        : null));
}

    // ===== parts/90-app.js ===================================================
// ===========================================================================
// 90-app — browser 插件入口：注册「论文清单」与「论文阅读」两个原生右栏 tab。
// 不新开页面、不接管中间会话；问 AI 走 ctx.sessions.scope(...).get('conversation')。
// ===========================================================================

function kbrChatActions(ctx, sessionId) {
  return {
    async ask(text) {
      const scope = ctx.sessions?.scope?.(sessionId);
      const conversation = scope?.get?.('conversation');
      if (!conversation || typeof conversation.send !== 'function') {
        throw new Error('conversation unavailable');
      }
      await conversation.send(text);
    },
  };
}

function createKbrFace(ctx, t) {
  const listeners = new Set();
  const emitOpen = (id, page, title) => {
    for (const listener of Array.from(listeners)) {
      try { listener(id, page, title); } catch { /* ignore */ }
    }
  };
  const post = (url, payload) => postJson(url, payload);
  const paperUrls = (id) => `${API_BASE}/papers/${encodeURIComponent(id)}`;

  return {
    t,
    loadPapers: () => getJson(`${API_BASE}/papers`),
    loadDetail: (id) => getJson(paperUrls(id)),
    loadWords: (id, page) => getJson(`${paperUrls(id)}/words?page=${page}`),
    paperOutline: (id) => getJson(`${paperUrls(id)}/outline`).then((data) => (Array.isArray(data) ? data : (data?.outline || []))),
    loadGuide: (id) => post(`${API_BASE}/guide`, { id }),
    generateGuide: (id, force) => post(`${API_BASE}/guide`, { id, force: Boolean(force) }),
    getTranslations: (id) => getJson(`${API_BASE}/state?scope=translations&paperId=${encodeURIComponent(id)}`).then((state) => {
      if (!isRecord(state?.translations)) return [];
      const all = [];
      const byPage = state.translations[id];
      if (isRecord(byPage)) {
        for (const [page, items] of Object.entries(byPage)) {
          if (!Array.isArray(items)) continue;
          for (const item of items) all.push({ ...item, page: Number(page) || 1 });
        }
      }
      return all.reverse().slice(0, 60);
    }),
    translate: (text, to) => post(`${API_BASE}/translate`, { text, to }),
    addTranslation: (id, page, item) => post(`${API_BASE}/state`, { op: 'addTranslation', id, page, item }),
    setRead: (id, read) => post(`${API_BASE}/state`, { op: read ? 'markRead' : 'unmarkRead', id })
      .then((res) => {
        kbrBus.emit('read', { id, read: Boolean(read) });
        return res;
      }),
    // 续读：记「最后停在那一页」，下次打开自动跳回去。
    // 本地先写一份（老 Host 不支持 setPage 时也不丢），再顺手同步给 Host。
    setProgress: (id, page) => {
      writeLocalProgress(id, page);
      const emit = (at) => kbrBus.emit('progress', { id, page: Number(page) || 1, at });
      return post(`${API_BASE}/state`, { op: 'setPage', id, page })
        .then((res) => { emit(Number(res?.at) || Date.now()); return res; })
        // 老 Host 没 setPage 时本地进度也要能同步给清单。
        .catch(() => { emit(Date.now()); return {}; });
    },
    getProgress: () => getJson(`${API_BASE}/state?scope=progress`)
      .then((state) => (isRecord(state?.progress) ? state.progress : {}))
      .catch(() => ({}))
      .then((remote) => {
        const local = readLocalProgress();
        if (!isRecord(remote) || Object.keys(remote).length === 0) return local;
        const merged = { ...local };
        for (const [id, item] of Object.entries(remote)) {
          const a = Number(item?.page) || 0;
          const b = Number(local?.[id]?.page) || 0;
          if (a >= b) merged[id] = item;
        }
        return merged;
      }),
    // --- review workbench ---
    health: () => getJson(`${API_BASE}/health`),
    clearGuides: () => post(`${API_BASE}/maintenance/clear-guides`, {}),
    searchFulltext: (q, limit) => getJson(`${API_BASE}/papers-search?q=${encodeURIComponent(q)}${limit ? `&limit=${limit}` : ''}`),
    reviewMatrix: (payload) => post(`${API_BASE}/review/matrix`, payload || {}),
    reviewHealth: () => getJson(`${API_BASE}/review/health`),
    reviewSnowball: (id) => getJson(`${API_BASE}/review/snowball/${encodeURIComponent(id)}`),
    // 整篇检索：Zotero / PDF 阅读器都是搜整篇，不只是当前页。
    findInPaper: (id, q, limit) => getJson(`${paperUrls(id)}/find?q=${encodeURIComponent(q)}${limit ? `&limit=${limit}` : ''}`),
    // 页面缩略图：Host 用 mutool 渲小图落盘缓存。这里只给 URL——
    // 缩略图是二进制，直接塞进 <img src>，走 fetch 再转 blob 是白费力气。
    paperThumbUrl: (id, page, width) => paperUrls(id) + '/thumb?page=' + page + (width ? '&width=' + width : ''),
    // 库内引文雪球：这篇的前引/后引/被哪篇综述用上了。
    paperRelated: (id) => getJson(`${API_BASE}/review/snowball/${encodeURIComponent(id)}`).catch(() => null),
    // --- 核心参考架（星标） ---
    listShelf: () => getJson(API_BASE + '/shelf'),
    toggleShelf: (paperId, starred) => post(API_BASE + '/shelf', { paperId, starred: starred === undefined ? undefined : Boolean(starred) })
      .then((res) => {
        kbrBus.emit('star', { paperId, starred: Boolean(res?.starred ?? starred) });
        return res;
      }),
    // --- 自定义集合（Zotero Collections） ---
    // 集合归属只写 state.json：文献库本身仍然只读。
    listCollections: () => getJson(API_BASE + '/collections'),
    createCollection: (payload) => post(API_BASE + '/collections', payload || {}),
    updateCollection: (id, patch) => requestJson(API_BASE + '/collections', {
      method: 'PATCH', body: Object.assign({ id }, patch || {}),
    }),
    deleteCollection: (id) => requestJson(API_BASE + '/collections?id=' + encodeURIComponent(id), { method: 'DELETE' }),
    assignCollections: (paperId, collectionIds) => post(API_BASE + '/collections/assign', { paperId, collectionIds }),
    // --- 采集：检索 / 候选池 / 取件 / 验真 / 判重 / 入库骨架 ---
    acquireMeta: () => getJson(API_BASE + '/acquire/meta'),
    acquireSearch: (payload) => post(API_BASE + '/acquire/search', payload || {}),
    acquirePool: () => getJson(API_BASE + '/acquire/pool'),
    acquireQueue: (items) => post(API_BASE + '/acquire/pool', { items }),
    acquireFetch: (items) => post(API_BASE + '/acquire/fetch', { items }),
    acquireFetchStatus: (jobId) => getJson(API_BASE + '/acquire/fetch/status?jobId=' + encodeURIComponent(jobId)),
    acquireVerify: (items) => post(API_BASE + '/acquire/verify', { items }),
    acquireDupCheck: (payload) => post(API_BASE + '/acquire/dup-check', payload || {}),
    acquireDraft: (payload) => post(API_BASE + '/acquire/draft', payload || {}),
    // --- 从本地 Zotero 迁移（只读扫描 Zotero，写的是 Lectero 自己的笔记/state） ---
    scanZotero: (payload) => post(API_BASE + '/import/zotero/scan', payload || {}),
    startZoteroImport: (payload) => post(API_BASE + '/import/zotero/start', payload || {}),
    zoteroStatus: (jobId) => getJson(API_BASE + '/import/zotero/status?jobId=' + encodeURIComponent(jobId)),
    listNotes: (params) => {
      const query = new URLSearchParams();
      if (params && params.paperId) query.set('paperId', params.paperId);
      if (params && params.q) query.set('q', params.q);
      const suffix = query.toString() ? '?' + query.toString() : '';
      return getJson(API_BASE + '/notes' + suffix);
    },
    // 笔记/标注一变就广播：综述工作面的「摘录与笔记」是常驻面板，
    // 不重挂也要能看到阅读器里刚写的东西。
    addNote: (payload) => post(API_BASE + '/notes', payload || {}).then((res) => {
      kbrBus.emit('notes-changed', { id: res?.id || payload?.id });
      return res;
    }),
    updateNote: (id, patch) => requestJson(API_BASE + '/notes', { method: 'PATCH', body: Object.assign({ id }, patch || {}) })
      .then((res) => { kbrBus.emit('notes-changed', { id }); return res; }),
    deleteNote: (id) => requestJson(API_BASE + '/notes?id=' + encodeURIComponent(id), { method: 'DELETE' })
      .then((res) => { kbrBus.emit('notes-changed', { id }); return res; }),
    // --- 标注（高亮） ---
    listAnnotations: (paperId) => getJson(API_BASE + '/annotations' + (paperId ? '?paperId=' + encodeURIComponent(paperId) : '')),
    addAnnotation: (payload) => post(API_BASE + '/annotations', payload || {}).then((res) => {
      kbrBus.emit('annotations-changed', { id: res?.id });
      return res;
    }),
    updateAnnotation: (id, patch) => requestJson(API_BASE + '/annotations', { method: 'PATCH', body: Object.assign({ id }, patch || {}) })
      .then((res) => { kbrBus.emit('annotations-changed', { id }); return res; }),
    deleteAnnotation: (id) => requestJson(API_BASE + '/annotations?id=' + encodeURIComponent(id), { method: 'DELETE' })
      .then((res) => { kbrBus.emit('annotations-changed', { id }); return res; }),
    writeback: (id, page, note, text) => getJson(`${API_BASE}/state?scope=paperMtimes`).then((state) =>
      post(`${API_BASE}/writeback`, {
        id, page, note, text,
        expectedMtime: state?.paperMtimes?.[id] ?? 0,
      })),
    // 只剩一个「文献库」tab 了，检索/矩阵/笔记都是它里面的视图，
    // 所以这里不再开新 tab，只是把那个 tab 摆到前台。
    openReview: () => {
      if (ctx.sidebarRightTabs?.openTab) {
        ctx.sidebarRightTabs.openTab(LIBRARY_TAB_KIND, {});
      }
    },
    subscribeOpen: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    openPaper: (id, page, title) => {
      if (!id) return;
      const target = Math.max(1, Number(page) || 1);
      // 已经开着同一篇时走订阅；不同篇在 multiple 下会开新 tab。
      emitOpen(id, target, title);
      // 首次打开时订阅还不存在，所以页码/标题必须同时经由 navigation.params 带进去。
      const params = { id, page: target };
      if (title) params.title = String(title);
      if (ctx.sidebarRight?.openResource) {
        try {
          ctx.sidebarRight.openResource(paperAddress(id), { params, revealIfOpened: true });
          return;
        } catch { /* 落回 openTab */ }
      }
      if (ctx.sidebarRightTabs?.openTab) {
        ctx.sidebarRightTabs.openTab(READER_TAB_KIND, { params });
      }
    },
  };
}

function ReaderBody(props) {
  const { t, useTabInfo } = props;
  // slot inject 把 face 方法摊平到顶层 props（与 Agentero 一致）；保留 face 兜底。
  const face = props.face || props;
  const info = useTabInfo ? useTabInfo() : {};
  const tab = info?.tab;
  const params = tab?.navigation?.params || {};
  const addressId = parsePaperAddress(tab?.navigation?.address);
  const initialId = String(params.id || addressId || '');
  const [active, setActive] = kbrUseState({
    id: initialId,
    page: Math.max(1, Number(params.page) || 1),
    title: String(params.title || ''),
  });

  kbrUseEffect(() => {
    const apply = (id, page, title) => {
      if (!id) return;
      setActive((prev) => {
        // multiple: true 下，异篇由 openResource 开新 tab；这个订阅只负责
        // 「同一篇被再次打开」（续读页/标题更新），不能把当前 tab 换成别的论文。
        if (String(prev.id) !== String(id)) return prev;
        return {
          id: String(id),
          page: Math.max(1, Number(page) || 1),
          title: title ? String(title) : prev.title,
        };
      });
    };
    apply(initialId, params.page, params.title);
    if (typeof face.subscribeOpen !== 'function') return undefined;
    return face.subscribeOpen(apply);
  }, [initialId, params.page, face]);

  if (!active.id) {
    return h('div', { className: 'kbr-root' },
      h(KbrEmpty, { icon: 'book', title: t('emptyTitle'), hint: t('emptyHint') }));
  }
  // key 只用论文 id：同一篇里跳页/更新标题不能让整棵阅读器卸载重建，
  // 否则连续滚动的滚动位置、缩放和已渲染画布都会闪一下回到初始态。
  // 页码变化由 PdfReaderPanel 内部的 effect 调 goto(initialPage) 完成。
  return h(ReaderPanel, {
    key: active.id,
    t, id: active.id, initialPage: active.page, face, title: active.title,
  });
}

function ReaderTitle({ t, useTabInfo }) {
  const info = useTabInfo ? useTabInfo() : {};
  const tab = info?.tab;
  const id = tab?.navigation?.params?.id || parsePaperAddress(tab?.navigation?.address);
  const fallback = typeof t === 'function' ? t('reader') : '论文阅读';
  const label = tab?.navigation?.params?.title || id || fallback;
  return h('span', { title: String(label) }, truncate(String(label), 48));
}

function buildRegistration() {
  return {
    inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'sessions'],
    apply(ctx) {
      const disposers = [];
      const t = tFactory(currentLocaleId(ctx.locale));

      for (const [id, dict] of Object.entries(MESSAGES)) {
        try { disposers.push(ctx.locale.register(NS, id, dict)); } catch { /* ignore */ }
      }

      const face = createKbrFace(ctx, t);
      const bodyInject = (sessionId) => ({ ...face, ...kbrChatActions(ctx, sessionId) });

      // —— 清单 tab ——
      try {
        disposers.push(ctx.sidebarRightTabs.register({
          id: LIBRARY_TAB_ID,
          kind: LIBRARY_TAB_KIND,
          title: () => t('library'),
          // 侧栏入口只留一个「文献库」：以前是「论文清单 + 综述工作面」两张卡片，
          // 第一眼分不清该点哪个。现在一张卡片进来，三个面板在 tab 内横切。
          guide: [{
            id: 'lectero-library',
            order: 42,
            title: () => t('workspace'),
            description: () => t('guideEntryHint'),
          }],
        }));
      } catch (error) { console.warn(`[${NS}] library tab register failed`, error); }
      try {
        disposers.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: LIBRARY_TAB_ID,
          locale: NS,
          inject: bodyInject,
        }, WorkspacePanel)));
      } catch (error) { console.warn(`[${NS}] library body register failed`, error); }
      try {
        disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab.title',
          key: LIBRARY_TAB_ID,
          locale: NS,
        }, WorkspaceTitle)));
      } catch (error) { console.warn(`[${NS}] library title register failed`, error); }

      // —— 阅读 tab ——
      try {
        disposers.push(ctx.sidebarRightTabs.register({
          id: READER_TAB_ID,
          kind: READER_TAB_KIND,
          multiple: true,
          patterns: [`${ADDRESS_PREFIX}**`],
          canOpen: (address) => typeof address === 'string' && address.startsWith(ADDRESS_PREFIX),
          title: (address) => parsePaperAddress(address) || t('reader'),
        }));
      } catch (error) { console.warn(`[${NS}] reader tab register failed`, error); }
      try {
        disposers.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: READER_TAB_ID,
          locale: NS,
          inject: bodyInject,
        }, ReaderBody)));
      } catch (error) { console.warn(`[${NS}] reader body register failed`, error); }
      try {
        disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab.title',
          key: READER_TAB_ID,
          locale: NS,
        }, ReaderTitle)));
      } catch (error) { console.warn(`[${NS}] reader title register failed`, error); }

      // —— 设置页 ——
      // 同一份 SettingsPage 既挂在插件「文献库 → 设置」tab，也注册进 DSH
      // 原生设置导航；从任一入口改的都是同一组本机偏好。
      try {
        disposers.push(ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'lectero.settings',
          order: 42,
          locale: NS,
          label: () => t('settingsTitle'),
          // DSH 的 slot `inject` 必须是工厂函数：渲染时由 slots 调用，
          // 传普通对象会在 `inject(...args)` 处抛错，原生设置页因此空白。
          inject: () => ({ ...face }),
        }, SettingsPage)));
      } catch (error) { console.warn(`[${NS}] settings section register failed`, error); }
      try {
        disposers.push(ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'lectero.settings',
          order: 42,
        }, SettingsIcon)));
      } catch (error) { console.warn(`[${NS}] settings icon register failed`, error); }

      return () => {
        for (const dispose of disposers.splice(0).reverse()) {
          try { dispose(); } catch { /* ignore */ }
        }
      };
    },
  };
}

    function injectPackageStyles() {
      if (typeof document === 'undefined' || !document.head) return () => {};
      const style = document.createElement('style');
      try { style.setAttribute('data-plugin', NS); } catch { /* ignore */ }
      style.textContent = CSS_CHUNKS.join('\n');
      document.head.appendChild(style);
      return () => { try { style.remove(); } catch { /* ignore */ } };
    }
    injectPackageStyles();

    if (typeof window !== 'undefined') {
      window.__dshLecteroInternals = {
        messages: MESSAGES,
        parsePaperAddress,
        paperAddress,
        todayPick,
        findWordsForText,
        scale: SCALE,
        // 侧栏只注册一个 body 了，测试与预览脚本需要直接取到各个面板。
        panels: { LibraryPanel, WorkspacePanel, ReviewPanel, ReaderBody },
        // 带读卡单独导出：失败态要能在渲染冒烟里直接挂载（依赖阅读器整体太重）。
        guideCard: GuideCard,
        bus: kbrBus,
        // PDF 阅读器的纯 UI 组件：渲染冒烟测试直接挂载，不必造 PDF 引擎。
        pdf: { PdfToolbar, PdfSelectionBubble },
        // 设置页：渲染冒烟直接挂载，不必先点进「文献库 → 设置」。
        settingsPage: SettingsPage,
      };
      // 旧名字保留一个版本：外部书签/脚本还引用 __dshKbReaderInternals 时不至于炸。
      try { window.__dshKbReaderInternals = window.__dshLecteroInternals; } catch { /* ignore */ }
    }

    return buildRegistration();
  },
});
