// Channel 18 In-Conversation Find Client (vendor/conv-find/conv-find-client.js)
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const UI =
    G.__agPrismConvFindUi ||
    (typeof window !== 'undefined' && window.__agPrismConvFindUi) ||
    (typeof require === 'function' ? require('./conv-find-ui.js') : null);
  const SEARCH =
    G.__agPrismConvFindSearch ||
    (typeof window !== 'undefined' && window.__agPrismConvFindSearch) ||
    (typeof require === 'function' ? require('./conv-find-search.js') : null);
  if (!UI || !SEARCH) return;

  const {
    STYLE_ID,
    FIND_HL_MATCH,
    FIND_HL_ACTIVE,
    CONV_FIND_CSS,
    FIND_I18N,
    normalizeFindLang,
    buildConvFindBarDom,
    mountConvFindStyle,
    applyConvFindBarLocale,
  } = UI;
  const {
    getHighlightCtor,
    findConvView: findConvViewInDoc,
    readActiveCascadeId: readActiveCascadeIdInDoc,
    findConvViewport: findConvViewportInDoc,
    collectConversationBlocks,
    executeFindQuery: executeFindQueryInDoc,
    applyConvFindHighlights: applyHighlightsInWin,
    readMatchRect,
    centerMatchInViewport,
  } = SEARCH;

  const isFn = (v) => typeof v === 'function';
  const ga = (e, k) => e?.getAttribute?.(k);
  const sa = (e, k, v) => e?.setAttribute?.(k, String(v));
  const ra = (e, k) => e?.removeAttribute?.(k);
  const qa = (e, s) => e?.querySelectorAll?.(s) || [];

  function createConvFindClient(options = {}) {
    const doc = options.doc || options.document || (typeof document !== 'undefined' ? document : null);
    const win = options.win || options.window || (typeof window !== 'undefined' ? window : G);
    let currentConfig = options.config && typeof options.config === 'object' ? { ...options.config } : {};

    const baseGetLang = isFn(options.getLang) ? options.getLang : null;
    const baseTFn = isFn(options.t) ? options.t : null;
    const baseMut = isFn(options.runGuardedMut) ? options.runGuardedMut : null;
    const baseSetA = isFn(options.setAttrIfChanged) ? options.setAttrIfChanged : null;
    const extIsDestroyed = isFn(options.isDestroyed) ? options.isDestroyed : () => false;

    let hookGetLang = baseGetLang;
    let hookTFn = baseTFn;
    let hookMut = baseMut;
    let hookSetA = baseSetA;
    let localDestroyed = false;
    let styleEl = null;
    let selfApi = null;

    let convFindRoot = null;
    let convFindField = null;
    let convFindInput = null;
    let convFindCountEl = null;
    let convFindCaseBtn = null;
    let convFindWordBtn = null;
    let convFindRegexBtn = null;
    let convFindEarlierBtn = null;
    let convFindPrevBtn = null;
    let convFindNextBtn = null;
    let convFindCloseBtn = null;
    let convFindOpen = false;
    let convFindComposing = false;
    let convFindScanning = false;
    let convFindScanSeq = 0;
    let convFindScanTimer = 0;
    let convFindScrollFixTimer = 0;
    let convFindMatches = [];
    let convFindIdx = -1;
    let convFindDebounceTimer = 0;
    let convFindSonarTimer = 0;
    let convFindSonarEl = null;
    let convFindPrevFocus = null;
    let convFindLastCid = '';
    const convFindOpts = { matchCase: false, wholeWord: false, regex: false };

    const isDead = () => localDestroyed || extIsDestroyed();
    const mut = (fn) => (isFn(hookMut) ? hookMut(fn) : fn());
    const setA = (el, name, val) => {
      if (isFn(hookSetA)) return hookSetA(el, name, val);
      if (el && ga(el, name) !== val) sa(el, name, val);
    };

    const findConvView = () => findConvViewInDoc(doc);
    const readActiveCascadeId = (conv) => readActiveCascadeIdInDoc(doc, conv);
    const findConvViewport = (conv, nearEl = null) => findConvViewportInDoc(doc, conv, nearEl);

    const getLang = () => {
      if (isFn(hookGetLang)) {
        try {
          const v = String(hookGetLang() || '').trim();
          if (v && v !== 'auto') return normalizeFindLang(v, win);
        } catch {}
      }
      const cfgLang = String(currentConfig.language || currentConfig.lang || '').trim();
      if (cfgLang && cfgLang !== 'auto') return normalizeFindLang(cfgLang, win);
      try {
        const liveLang = String((win?.__agPrism || G.__agPrism)?.getState?.()?.cfg?.language || '').trim();
        if (liveLang && liveLang !== 'auto') return normalizeFindLang(liveLang, win);
      } catch {}
      const attrLang = String(doc?.documentElement?.getAttribute?.('data-ag-cs-lang') || '').trim();
      return normalizeFindLang(attrLang, win);
    };

    function getUiText(key, fallback) {
      if (isFn(hookTFn)) {
        try {
          const v = hookTFn(key);
          if (typeof v === 'string' && v && v !== key) return v;
        } catch {}
      }
      const lang = getLang();
      try {
        const ui = (win?.__agCsLocales || G.__agCsLocales)?.getUiStrings?.(lang);
        if (ui && typeof ui[key] === 'string' && ui[key]) return ui[key];
      } catch {}
      const row = FIND_I18N[key];
      return (row && (row[lang] || row.en)) || fallback || key;
    }

    function ensureStyleMounted() {
      if (isDead()) return null;
      styleEl = mountConvFindStyle(doc, styleEl, mut);
      return styleEl;
    }

    function clearConvFindHighlights() {
      const api = getHighlightCtor(win);
      if (api) {
        try {
          api.highlights.delete(FIND_HL_MATCH);
          api.highlights.delete(FIND_HL_ACTIVE);
        } catch {}
      }
    }

    function clearConvFindSonar() {
      if (convFindSonarTimer) {
        clearTimeout(convFindSonarTimer);
        convFindSonarTimer = 0;
      }
      if (convFindSonarEl) {
        const el = convFindSonarEl;
        convFindSonarEl = null;
        if (el.isConnected !== false) mut(() => ra(el, 'data-ag-find-sonar'));
      }
    }

    function pulseFindSonar(target) {
      if (!target || isDead()) return;
      clearConvFindSonar();
      convFindSonarEl = target;
      mut(() => sa(target, 'data-ag-find-sonar', '1'));
      convFindSonarTimer = setTimeout(() => {
        convFindSonarTimer = 0;
        if (convFindSonarEl === target) {
          convFindSonarEl = null;
          if (!isDead() && target.isConnected !== false) mut(() => ra(target, 'data-ag-find-sonar'));
        }
      }, 720);
    }

    function applyConvFindHighlights() {
      applyHighlightsInWin(win, convFindMatches, convFindIdx, FIND_HL_MATCH, FIND_HL_ACTIVE);
    }

    function scrollMatchIntoView(match) {
      if (!match) return;
      if (convFindScrollFixTimer) {
        clearTimeout(convFindScrollFixTimer);
        convFindScrollFixTimer = 0;
      }
      const target = match.anchorEl || match.turnEl;
      const conv = findConvView();
      const vp = findConvViewport(conv, target);

      centerMatchInViewport(match, target, vp, false);
      if (typeof setTimeout === 'function' && vp && isFn(target?.getBoundingClientRect)) {
        convFindScrollFixTimer = setTimeout(() => {
          convFindScrollFixTimer = 0;
          if (isDead() || !convFindOpen || target.isConnected === false) return;
          const rr = readMatchRect(match, target);
          const vr = vp.getBoundingClientRect?.();
          if (rr && vr && vr.height > 0 && (rr.bottom < vr.top + 12 || rr.top > vr.bottom - 12)) {
            centerMatchInViewport(match, target, vp, true);
          }
        }, 55);
      }
      pulseFindSonar(match.turnEl || target);
    }

    function updateConvFindStatusUi(invalidRegex = false) {
      if (!convFindCountEl) return;
      const q = String(convFindInput?.value || '');
      const total = convFindMatches.length;
      if (convFindField) setA(convFindField, 'data-invalid', invalidRegex ? '1' : '0');
      if (convFindScanning) {
        convFindCountEl.textContent = getUiText('convFindScanning', 'Loading...');
        ra(convFindCountEl, 'data-empty');
      } else if (invalidRegex) {
        convFindCountEl.textContent = getUiText('convFindInvalid', 'Invalid regex');
        setA(convFindCountEl, 'data-empty', '1');
      } else if (!q) {
        convFindCountEl.textContent = '';
        ra(convFindCountEl, 'data-empty');
      } else if (total === 0) {
        convFindCountEl.textContent = getUiText('convFindEmpty', 'No results');
        setA(convFindCountEl, 'data-empty', '1');
      } else {
        convFindCountEl.textContent = `${convFindIdx + 1}/${total}`;
        ra(convFindCountEl, 'data-empty');
      }
      if (convFindEarlierBtn) {
        const vp = findConvViewport(findConvView());
        const canScan = Boolean(q) && !invalidRegex && (total === 0 || (vp && Number(vp.scrollTop || 0) > 16) || convFindScanning);
        convFindEarlierBtn.hidden = !canScan;
        setA(convFindEarlierBtn, 'data-scanning', convFindScanning ? '1' : '0');
        setA(convFindEarlierBtn, 'aria-pressed', convFindScanning ? 'true' : 'false');
      }
      const dis = total === 0 || convFindScanning;
      if (convFindPrevBtn) convFindPrevBtn.disabled = dis;
      if (convFindNextBtn) convFindNextBtn.disabled = dis;
    }

    function refreshConvFindLocale() {
      if (!convFindRoot) return;
      applyConvFindBarLocale(
        {
          input: convFindInput,
          caseBtn: convFindCaseBtn,
          wordBtn: convFindWordBtn,
          regexBtn: convFindRegexBtn,
          earlierBtn: convFindEarlierBtn,
          prevBtn: convFindPrevBtn,
          nextBtn: convFindNextBtn,
          closeBtn: convFindCloseBtn,
        },
        getUiText
      );
      updateConvFindStatusUi(ga(convFindField, 'data-invalid') === '1');
    }

    function ensureConvFindUi(conv) {
      if (!doc || !isFn(doc.createElement)) return null;
      const mountParent = conv || doc.body;
      if (!mountParent) return null;
      if (!convFindRoot) {
        const ui = buildConvFindBarDom(doc, {
          onToggleOpt(key, btn, ev) {
            ev?.preventDefault?.();
            ev?.stopPropagation?.();
            convFindOpts[key] = !convFindOpts[key];
            sa(btn, 'aria-pressed', convFindOpts[key] ? 'true' : 'false');
            runConvFind(true);
            convFindInput?.focus?.();
          },
          onEarlier(ev) {
            ev?.preventDefault?.();
            ev?.stopPropagation?.();
            if (convFindScanning) cancelEarlierScan(true);
            else scanConvFindEarlier();
          },
          onPrev(ev) {
            ev?.preventDefault?.();
            ev?.stopPropagation?.();
            stepConvFind(-1);
          },
          onNext(ev) {
            ev?.preventDefault?.();
            ev?.stopPropagation?.();
            stepConvFind(1);
          },
          onClose(ev) {
            ev?.preventDefault?.();
            ev?.stopPropagation?.();
            closeConvFind(true);
          },
          onCompStart() {
            convFindComposing = true;
          },
          onCompEnd() {
            convFindComposing = false;
            cancelEarlierScan(false);
            runConvFind(true);
          },
          onInput() {
            if (convFindComposing) return;
            cancelEarlierScan(false);
            if (convFindDebounceTimer) clearTimeout(convFindDebounceTimer);
            convFindDebounceTimer = setTimeout(() => {
              convFindDebounceTimer = 0;
              if (!isDead() && convFindOpen) runConvFind(true);
            }, 24);
          },
          onBarKeyDown(ev) {
            if (!ev) return;
            if (ev.key === 'Escape') {
              ev.preventDefault?.();
              ev.stopPropagation?.();
              if (convFindScanning) cancelEarlierScan(true);
              else closeConvFind(true);
            } else if (ev.key === 'Enter' || ev.key === 'F3') {
              ev.preventDefault?.();
              ev.stopPropagation?.();
              if (convFindDebounceTimer) {
                clearTimeout(convFindDebounceTimer);
                convFindDebounceTimer = 0;
                runConvFind(true);
              } else if (convFindMatches.length === 0 && convFindInput?.value && !ev.shiftKey) {
                scanConvFindEarlier();
              } else {
                stepConvFind(ev.shiftKey ? -1 : 1);
              }
            }
          },
        });
        convFindRoot = ui.rootBar;
        convFindField = ui.field;
        convFindInput = ui.input;
        convFindCountEl = ui.countEl;
        convFindCaseBtn = ui.caseBtn;
        convFindWordBtn = ui.wordBtn;
        convFindRegexBtn = ui.regexBtn;
        convFindEarlierBtn = ui.earlierBtn;
        convFindPrevBtn = ui.prevBtn;
        convFindNextBtn = ui.nextBtn;
        convFindCloseBtn = ui.closeBtn;
      }

      if (convFindRoot.parentElement !== mountParent) {
        mut(() => {
          if (mountParent === doc.body) sa(convFindRoot, 'data-ag-find-fixed', '1');
          else ra(convFindRoot, 'data-ag-find-fixed');
          mountParent.appendChild(convFindRoot);
        });
      }
      refreshConvFindLocale();
      return convFindRoot;
    }

    function cancelEarlierScan(refreshUi = true) {
      convFindScanSeq++;
      if (convFindScanTimer) {
        clearTimeout(convFindScanTimer);
        convFindScanTimer = 0;
      }
      const was = convFindScanning;
      convFindScanning = false;
      if (was && refreshUi) updateConvFindStatusUi(false);
      return was;
    }

    function emitScrollEvent(vp) {
      if (!vp || !isFn(vp.dispatchEvent)) return;
      try {
        if (isFn(win?.Event)) vp.dispatchEvent(new win.Event('scroll'));
        else vp.dispatchEvent({ type: 'scroll' });
      } catch {}
    }

    function getTopContentSig(conv) {
      const vp = findConvViewport(conv);
      const first = vp?.firstElementChild || conv?.firstElementChild;
      return `${Number(vp?.scrollHeight || 0)}:${String(first?.textContent || '').slice(0, 64)}`;
    }

    function scanConvFindEarlier() {
      if (isDead() || !convFindOpen) return false;
      const q = String(convFindInput?.value || '');
      if (!q || ga(convFindField, 'data-invalid') === '1') return false;
      const conv = findConvView();
      const vp = findConvViewport(conv);
      if (!conv || !vp) return false;

      cancelEarlierScan(false);
      const mySeq = ++convFindScanSeq;
      convFindScanning = true;
      updateConvFindStatusUi(false);

      const initialCount = convFindMatches.length;
      const initialKeys = new Set(
        convFindMatches.map((m) => String(m.turnEl?.textContent || m.anchorEl?.textContent || '').slice(0, 120))
      );
      const savedTop = Number(vp.scrollTop || 0);
      let hops = 0;
      let idleAtTop = 0;
      let lastSig = getTopContentSig(conv);

      const finishMiss = () => {
        if (convFindScanSeq !== mySeq) return;
        convFindScanning = false;
        if (vp.isConnected !== false && initialCount === 0) {
          vp.scrollTop = savedTop;
          emitScrollEvent(vp);
        }
        runConvFind(false);
      };

      const stepScan = () => {
        convFindScanTimer = 0;
        if (isDead() || !convFindOpen || convFindScanSeq !== mySeq) return;

        const curRes = runConvFind(false);
        const foundMore =
          initialCount === 0
            ? curRes.count > 0
            : curRes.count > initialCount ||
              convFindMatches.some((m) => !initialKeys.has(String(m.turnEl?.textContent || m.anchorEl?.textContent || '').slice(0, 120)));
        if (foundMore) {
          convFindScanning = false;
          convFindIdx = 0;
          applyConvFindHighlights();
          updateConvFindStatusUi(false);
          if (convFindMatches[0]) scrollMatchIntoView(convFindMatches[0]);
          return;
        }

        if (++hops > 45) {
          finishMiss();
          return;
        }

        const curTop = Number(vp.scrollTop || 0);
        if (curTop > 2) {
          const chunk = Math.max(480, Math.round(Number(vp.clientHeight || 600) * 0.85));
          vp.scrollTop = Math.max(0, curTop - chunk);
          emitScrollEvent(vp);
          idleAtTop = 0;
          lastSig = getTopContentSig(conv);
          convFindScanTimer = setTimeout(stepScan, 160);
          return;
        }

        const nextSig = getTopContentSig(conv);
        if (nextSig !== lastSig) {
          lastSig = nextSig;
          idleAtTop = 0;
          convFindScanTimer = setTimeout(stepScan, 180);
          return;
        }
        if (++idleAtTop >= 3) {
          finishMiss();
          return;
        }
        emitScrollEvent(vp);
        convFindScanTimer = setTimeout(stepScan, 260);
      };

      convFindScanTimer = setTimeout(stepScan, 16);
      return true;
    }

    function runConvFind(scrollToActive = true) {
      if (isDead()) return { count: 0, idx: -1 };
      const conv = findConvView();
      if (!conv) {
        convFindMatches = [];
        convFindIdx = -1;
        clearConvFindHighlights();
        updateConvFindStatusUi(false);
        return { count: 0, idx: -1 };
      }
      convFindLastCid = readActiveCascadeId(conv);
      const q = String(convFindInput?.value || '');
      if (!q) {
        convFindMatches = [];
        convFindIdx = -1;
        clearConvFindHighlights();
        updateConvFindStatusUi(false);
        return { count: 0, idx: -1 };
      }
      const blocks = collectConversationBlocks(conv);
      const { matches, invalidRegex } = executeFindQueryInDoc(doc, blocks, q, convFindOpts);
      convFindMatches = matches;
      convFindIdx = matches.length ? 0 : -1;
      applyConvFindHighlights();
      updateConvFindStatusUi(invalidRegex);
      if (scrollToActive && convFindIdx >= 0) {
        scrollMatchIntoView(convFindMatches[convFindIdx]);
      }
      return { count: convFindMatches.length, idx: convFindIdx };
    }

    function stepConvFind(delta = 1) {
      if (isDead() || !convFindOpen) return false;
      if (!convFindMatches.length) {
        if (convFindInput?.value) {
          const r = runConvFind(true);
          if (r.count === 0 && delta >= 0) return scanConvFindEarlier();
          return r.count > 0;
        }
        return false;
      }
      const n = convFindMatches.length;
      convFindIdx = ((convFindIdx < 0 ? 0 : convFindIdx) + delta + n * 4) % n;
      applyConvFindHighlights();
      updateConvFindStatusUi(false);
      scrollMatchIntoView(convFindMatches[convFindIdx]);
      return true;
    }

    function openConvFind() {
      if (isDead()) return false;
      const conv = findConvView();
      if (!conv) return false;
      ensureStyleMounted();
      try {
        (win?.__agPrismInlineDiff || G.__agPrismInlineDiff)?.closeMenuIfOpen?.();
      } catch {}
      const activeEl = doc?.activeElement;
      if (activeEl && (!convFindRoot || !convFindRoot.contains?.(activeEl))) {
        convFindPrevFocus = activeEl;
      }
      const bar = ensureConvFindUi(conv);
      if (!bar) return false;
      convFindOpen = true;
      mut(() => {
        bar.hidden = false;
      });
      try {
        const sel = String(win?.getSelection?.() || '').trim();
        if (sel && sel.length <= 120 && !/[\r\n]/.test(sel)) {
          if (!convFindRoot.contains?.(activeEl)) {
            convFindInput.value = sel;
          }
        }
      } catch {}
      try {
        convFindInput?.focus?.({ preventScroll: true });
        convFindInput?.select?.();
      } catch {}
      if (convFindInput?.value) runConvFind(true);
      else updateConvFindStatusUi(false);
      return true;
    }

    function closeConvFind(restoreFocus = false) {
      cancelEarlierScan(false);
      if (convFindDebounceTimer) {
        clearTimeout(convFindDebounceTimer);
        convFindDebounceTimer = 0;
      }
      if (convFindScrollFixTimer) {
        clearTimeout(convFindScrollFixTimer);
        convFindScrollFixTimer = 0;
      }
      convFindOpen = false;
      convFindComposing = false;
      convFindMatches = [];
      convFindIdx = -1;
      clearConvFindHighlights();
      clearConvFindSonar();
      if (convFindRoot) {
        mut(() => {
          convFindRoot.hidden = true;
        });
      }
      if (restoreFocus && convFindPrevFocus && convFindPrevFocus.isConnected !== false) {
        try {
          convFindPrevFocus.focus?.({ preventScroll: true });
        } catch {}
      }
      if (!restoreFocus) convFindPrevFocus = null;
      return true;
    }

    function syncConvFindState() {
      if (!convFindOpen) return;
      const conv = findConvView();
      if (!conv) {
        closeConvFind(false);
        return;
      }
      ensureConvFindUi(conv);
      const cid = readActiveCascadeId(conv);
      if (cid !== convFindLastCid) {
        convFindLastCid = cid;
        if (convFindInput?.value) runConvFind(false);
        else {
          convFindMatches = [];
          convFindIdx = -1;
          clearConvFindHighlights();
          updateConvFindStatusUi(false);
        }
      }
    }

    function onWinKeyDownCapture(ev) {
      try {
        if (isDead() || !ev) return;
        const isFindHotkey =
          (ev.ctrlKey || ev.metaKey) &&
          ev.shiftKey &&
          !ev.altKey &&
          (ev.key === 'f' || ev.key === 'F' || ev.code === 'KeyF');
        if (isFindHotkey) {
          const conv = findConvView();
          if (conv) {
            const tgtDlg = ev.target?.closest?.('[role="dialog"]');
            if (!tgtDlg || (convFindRoot && convFindRoot.contains?.(ev.target))) {
              if (openConvFind()) {
                ev.preventDefault?.();
                ev.stopPropagation?.();
              }
            }
          }
          return;
        }
        if (ev.key === 'F3' && convFindOpen) {
          ev.preventDefault?.();
          ev.stopPropagation?.();
          stepConvFind(ev.shiftKey ? -1 : 1);
          return;
        }
        if (ev.key === 'Escape' && convFindOpen) {
          if (convFindScanning) cancelEarlierScan(true);
          else closeConvFind(true);
          ev.preventDefault?.();
          ev.stopPropagation?.();
        }
      } catch {}
    }

    if (win && isFn(win.addEventListener)) {
      win.addEventListener('keydown', onWinKeyDownCapture, true);
    }

    ensureStyleMounted();

    function bindHooks(hooks) {
      if (!hooks || typeof hooks !== 'object') return;
      if (isFn(hooks.t)) hookTFn = hooks.t;
      if (isFn(hooks.getLang)) hookGetLang = hooks.getLang;
      if (isFn(hooks.runGuardedMut)) hookMut = hooks.runGuardedMut;
      if (isFn(hooks.setAttrIfChanged)) hookSetA = hooks.setAttrIfChanged;
    }

    function unbindHooks() {
      hookTFn = baseTFn;
      hookGetLang = baseGetLang;
      hookMut = baseMut;
      hookSetA = baseSetA;
    }

    function sync(cfg, hooks) {
      if (isDead()) return;
      if (cfg && typeof cfg === 'object') {
        currentConfig = { ...currentConfig, ...cfg };
      }
      if (hooks && typeof hooks === 'object') {
        bindHooks(hooks);
      }
      ensureStyleMounted();
      syncConvFindState();
      refreshConvFindLocale();
    }

    function getDebugState() {
      return {
        styleMounted: Boolean(doc?.getElementById?.(STYLE_ID)),
        findOpen: Boolean(convFindOpen),
        findMatchCount: convFindMatches.length,
        findIndex: convFindIdx,
        destroyed: Boolean(localDestroyed),
      };
    }

    function destroy() {
      if (localDestroyed) return;
      localDestroyed = true;
      closeConvFind(false);
      convFindRoot = null;
      convFindField = null;
      convFindInput = null;
      convFindCountEl = null;
      convFindCaseBtn = null;
      convFindWordBtn = null;
      convFindRegexBtn = null;
      convFindEarlierBtn = null;
      convFindPrevBtn = null;
      convFindNextBtn = null;
      convFindCloseBtn = null;
      if (win && isFn(win.removeEventListener)) {
        try {
          win.removeEventListener('keydown', onWinKeyDownCapture, true);
        } catch {}
      }
      if (doc && isFn(doc.querySelectorAll)) {
        mut(() => {
          qa(doc, '.ag-cs-conv-find').forEach((n) => n.remove());
          for (const a of ['data-ag-find-sonar', 'data-ag-find-fixed']) {
            qa(doc, `[${a}]`).forEach((el) => ra(el, a));
          }
        });
      }
      mut(() => {
        try {
          const st = (isFn(doc?.getElementById) ? doc.getElementById(STYLE_ID) : null) || styleEl;
          st?.remove?.();
        } catch {}
      });
      styleEl = null;
      unbindHooks();
      if (win && win.__agPrismConvFind === selfApi) {
        try {
          delete win.__agPrismConvFind;
        } catch {}
      }
      if (G && G.__agPrismConvFind === selfApi) {
        try {
          delete G.__agPrismConvFind;
        } catch {}
      }
    }

    selfApi = {
      sync,
      unbindHooks,
      openConvFind,
      closeConvFind,
      runConvFind,
      stepConvFind,
      scanConvFindEarlier,
      getDebugState,
      destroy,
    };
    return selfApi;
  }

  const W = typeof window !== 'undefined' ? window : G;
  const D = typeof document !== 'undefined' ? document : W?.document || null;

  if (W) {
    try {
      W.__agPrismConvFindFactory = createConvFindClient;
    } catch {}
  }
  if (G && G !== W) {
    try {
      G.__agPrismConvFindFactory = createConvFindClient;
    } catch {}
  }
  if (W && D && isFn(D.createElement)) {
    try {
      W.__agPrismConvFind?.destroy?.();
    } catch {}
    try {
      const inst = createConvFindClient({ win: W, doc: D });
      W.__agPrismConvFind = inst;
      if (G && G !== W) G.__agPrismConvFind = inst;
      inst.sync();
    } catch {}
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {
      STYLE_ID,
      CONV_FIND_CSS,
      FIND_I18N,
      createConvFindClient,
    };
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
