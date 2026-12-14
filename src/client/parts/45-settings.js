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
