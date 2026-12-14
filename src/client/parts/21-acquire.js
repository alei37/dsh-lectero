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
