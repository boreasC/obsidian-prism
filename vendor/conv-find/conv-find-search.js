// Obsidian Prism - Conversation Find DOM text collection, query matching & viewport helpers
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const FIND_BLOCK_TAGS = new Set(
    'ADDRESS,ARTICLE,ASIDE,BLOCKQUOTE,BUTTON,DD,DIV,DL,DT,FIELDSET,FIGCAPTION,FIGURE,FOOTER,FORM,H1,H2,H3,H4,H5,H6,HEADER,HR,LI,MAIN,NAV,OL,P,PRE,SECTION,TABLE,TBODY,TD,TFOOT,TH,THEAD,TR,UL'.split(
      ','
    )
  );
  const FIND_SKIP_TAGS = new Set('SCRIPT,STYLE,NOSCRIPT,TEMPLATE,SVG,CANVAS,INPUT,TEXTAREA,SELECT,OPTION'.split(','));
  const FIND_SKIP_CLASS_RE =
    /\b(?:ag-cs-conv-find|ag-cs-nav-outline-popover|ag-cs-nav-outline-trigger|ag-cs-code-fold-btn|ag-cs-diff-ctx-menu|ag-cs-home-panel-seat|ag-cs-crab|ag-cs-dual-stage|ag-cs-crystal-bar)\b/;
  const FIND_SKIP_TESTID_SET = new Set([
    'agent-input-box',
    'conversation-navigator',
    'user-message-actions',
    'agent-response-actions',
  ]);
  const FIND_WORD_CHAR_RE = /[\p{L}\p{N}_]/u;

  const isFn = (v) => typeof v === 'function';
  const ga = (e, k) => e?.getAttribute?.(k);
  const qs = (e, s) => e?.querySelector?.(s) || null;
  const qa = (e, s) => e?.querySelectorAll?.(s) || [];
  const cl = (e, s) => e?.closest?.(s) || null;
  const tagU = (e) => String(e?.tagName || '').toUpperCase();

  function getHighlightCtor(win) {
    const cssObj = win?.CSS || (typeof CSS !== 'undefined' ? CSS : null);
    const hlCtor = typeof Highlight === 'function' ? Highlight : win?.Highlight || G.Highlight;
    if (cssObj?.highlights && isFn(cssObj.highlights.set) && isFn(cssObj.highlights.delete) && isFn(hlCtor)) {
      return { highlights: cssObj.highlights, HighlightCtor: hlCtor };
    }
    return null;
  }

  function findConvView(doc) {
    if (!doc?.querySelectorAll) return null;
    const views = doc.querySelectorAll('[data-testid="conversation-view"]');
    for (let i = 0; i < views.length; i++) {
      const cv = views[i];
      if (!cv || cv.hidden) continue;
      if (cv.closest?.('[data-testid="subagent-tab-conversation"]')) continue;
      if (cv.closest?.('.agy-home') || cv.querySelector?.('.agy-home')) continue;
      return cv;
    }
    if (views.length > 0) {
      const fb = views[0];
      if (fb && !fb.closest?.('.agy-home') && !fb.querySelector?.('.agy-home')) return fb;
    }
    return null;
  }

  function readActiveCascadeId(doc, conv) {
    const cv = conv || findConvView(doc);
    if (!cv) return '';
    return String(
      ga(cv, 'data-cascade-id') ||
        ga(cl(cv, '[data-cascade-id]'), 'data-cascade-id') ||
        ga(qs(cv, '[data-cascade-id]'), 'data-cascade-id') ||
        ''
    ).trim();
  }

  function findConvViewport(doc, conv, nearEl = null) {
    if (nearEl?.closest) {
      const direct = nearEl.closest('[data-testid="autoscroll-viewport"]');
      if (direct) return direct;
    }
    const rootEl = conv || findConvView(doc);
    if (!rootEl) return null;
    const vps = qa(rootEl, '[data-testid="autoscroll-viewport"]');
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < vps.length; i++) {
      const v = vps[i];
      if (!v || v.hidden) continue;
      if (v.closest?.('[data-testid="subagent-tab-conversation"]') || v.closest?.('.ag-cs-inline-diff-box')) continue;
      const sh = Number(v.scrollHeight || 0);
      const st = Number(v.scrollTop || 0);
      const score = sh > 0 ? sh + (st > 0 ? 1000 : 0) : st > 0 ? 500 : 1;
      if (score > bestScore) {
        bestScore = score;
        best = v;
      }
    }
    if (best) return best;
    return qs(rootEl, '[data-testid="autoscroll-viewport"]') || rootEl;
  }

  function shouldSkipFindEl(el) {
    if (!el || el.nodeType !== 1) return true;
    if (FIND_SKIP_TAGS.has(tagU(el))) return true;
    if (el.hidden || ga(el, 'aria-hidden') === 'true') return true;
    if (el.classList?.contains?.('hidden')) return true;
    const tid = ga(el, 'data-testid');
    if (tid && FIND_SKIP_TESTID_SET.has(tid)) return true;
    const cls = String(el.className || '');
    if (cls && FIND_SKIP_CLASS_RE.test(cls)) return true;
    if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return true;
    return false;
  }

  function collectConversationBlocks(conv) {
    if (!conv) return [];
    const blocks = [];
    let curRuns = [];
    let curLen = 0;
    let curBlockEl = conv;
    let totalNodes = 0;
    let totalChars = 0;
    const MAX_NODES = 300000;
    const MAX_CHARS = 8000000;

    const flush = (nextBlockEl) => {
      if (curRuns.length > 0 && curLen > 0) {
        let text = '';
        for (let i = 0; i < curRuns.length; i++) text += curRuns[i].norm;
        blocks.push({ text, runs: curRuns, blockEl: curBlockEl });
      }
      curRuns = [];
      curLen = 0;
      if (nextBlockEl) curBlockEl = nextBlockEl;
    };

    const walk = (node) => {
      if (!node || totalNodes >= MAX_NODES || totalChars >= MAX_CHARS) return;
      totalNodes++;
      if (node.nodeType === 3) {
        const raw = node.nodeValue ?? node.textContent ?? '';
        if (!raw) return;
        const norm = raw.replace(/\u00a0/g, ' ');
        const start = curLen;
        curLen += norm.length;
        totalChars += norm.length;
        curRuns.push({ node, start, end: curLen, norm });
        return;
      }
      if (node.nodeType !== 1) return;
      if (node !== conv && shouldSkipFindEl(node)) return;
      const tag = tagU(node);
      if (tag === 'BR') {
        flush(curBlockEl);
        return;
      }
      const isBlock = node !== conv && FIND_BLOCK_TAGS.has(tag);
      if (isBlock) flush(node);
      const kids = node.childNodes && node.childNodes.length ? node.childNodes : node.children;
      if (kids && kids.length) {
        for (let i = 0; i < kids.length; i++) {
          walk(kids[i]);
          if (totalNodes >= MAX_NODES || totalChars >= MAX_CHARS) break;
        }
      }
      if (isBlock) flush(node.parentElement || conv);
    };

    walk(conv);
    flush(conv);
    return blocks;
  }

  function locateOffsetInRuns(runs, targetOffset) {
    let lo = 0;
    let hi = runs.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const r = runs[mid];
      if (targetOffset < r.start) hi = mid - 1;
      else if (targetOffset > r.end) lo = mid + 1;
      else return { node: r.node, offset: targetOffset - r.start };
    }
    const last = runs[runs.length - 1];
    return last ? { node: last.node, offset: last.norm.length } : null;
  }

  function locateEndOffsetInRuns(runs, endOffset) {
    for (let i = 0; i < runs.length; i++) {
      const r = runs[i];
      if (endOffset > r.start && endOffset <= r.end) {
        return { node: r.node, offset: endOffset - r.start };
      }
    }
    return locateOffsetInRuns(runs, endOffset);
  }

  function executeFindQuery(doc, blocks, queryText, opts) {
    const qNorm = String(queryText || '').replace(/\u00a0/g, ' ').replace(/[\r\n]+/g, ' ');
    if (!qNorm) return { matches: [], invalidRegex: false };

    const maxMatches = 1500;
    const runPass = (needleStr) => {
      const out = [];
      let rx = null;
      if (opts.regex) {
        try {
          rx = new RegExp(needleStr, opts.matchCase ? 'g' : 'gi');
        } catch {
          return { matches: [], invalidRegex: true };
        }
      }
      const needle = opts.matchCase ? needleStr : needleStr.toLowerCase();
      if (!opts.regex && !needle) return { matches: [], invalidRegex: false };

      for (let bi = 0; bi < blocks.length && out.length < maxMatches; bi++) {
        const blk = blocks[bi];
        const txt = blk.text;
        if (!txt) continue;

        if (rx) {
          rx.lastIndex = 0;
          let m;
          while ((m = rx.exec(txt)) !== null && out.length < maxMatches) {
            const len = m[0].length;
            if (len === 0) {
              rx.lastIndex++;
              continue;
            }
            const sIdx = m.index;
            const eIdx = sIdx + len;
            if (opts.wholeWord) {
              const prev = sIdx > 0 ? txt[sIdx - 1] : '';
              const next = eIdx < txt.length ? txt[eIdx] : '';
              if ((prev && FIND_WORD_CHAR_RE.test(prev)) || (next && FIND_WORD_CHAR_RE.test(next))) continue;
            }
            const sp = locateOffsetInRuns(blk.runs, sIdx);
            const ep = locateEndOffsetInRuns(blk.runs, eIdx);
            if (sp && ep) out.push({ sp, ep, blockEl: blk.blockEl });
          }
        } else {
          const hay = opts.matchCase ? txt : txt.toLowerCase();
          let pos = 0;
          while ((pos = hay.indexOf(needle, pos)) !== -1 && out.length < maxMatches) {
            const sIdx = pos;
            const eIdx = pos + needle.length;
            pos += Math.max(1, needle.length);
            if (opts.wholeWord) {
              const prev = sIdx > 0 ? txt[sIdx - 1] : '';
              const next = eIdx < txt.length ? txt[eIdx] : '';
              if ((prev && FIND_WORD_CHAR_RE.test(prev)) || (next && FIND_WORD_CHAR_RE.test(next))) continue;
            }
            const sp = locateOffsetInRuns(blk.runs, sIdx);
            const ep = locateEndOffsetInRuns(blk.runs, eIdx);
            if (sp && ep) out.push({ sp, ep, blockEl: blk.blockEl });
          }
        }
      }
      return { matches: out, invalidRegex: false };
    };

    let res = runPass(qNorm);
    // Guard pasted trailing/leading invisible spaces (common when copying prompts): retry trimmed if exact 0 hits
    if (!res.invalidRegex && res.matches.length === 0 && !opts.regex && !opts.wholeWord) {
      const trimmed = qNorm.trim();
      if (trimmed && trimmed !== qNorm) res = runPass(trimmed);
    }
    if (res.invalidRegex) return res;

    const finalized = [];
    for (let i = 0; i < res.matches.length; i++) {
      const hit = res.matches[i];
      let range = null;
      if (isFn(doc?.createRange)) {
        try {
          range = doc.createRange();
          range.setStart(hit.sp.node, hit.sp.offset);
          range.setEnd(hit.ep.node, hit.ep.offset);
        } catch {
          range = null;
        }
      }
      const anchorEl = hit.sp.node?.parentElement || hit.blockEl;
      const turnEl =
        cl(anchorEl, '[data-testid="user-message-bubble"], [data-testid="user-input-step"], [data-testid="agent-response"], [data-testid="planner-response-text"]') ||
        hit.blockEl ||
        anchorEl;
      finalized.push({ range, anchorEl, turnEl });
    }
    return { matches: finalized, invalidRegex: false };
  }

  function applyConvFindHighlights(win, matches, activeIdx, matchKey, activeKey) {
    const api = getHighlightCtor(win);
    if (!api) return;
    try {
      api.highlights.delete(matchKey);
      api.highlights.delete(activeKey);
    } catch {}
    const ranges = [];
    for (let i = 0; i < matches.length; i++) {
      if (matches[i].range) ranges.push(matches[i].range);
    }
    if (ranges.length) {
      try {
        api.highlights.set(matchKey, new api.HighlightCtor(...ranges));
      } catch {}
    }
    const act = activeIdx >= 0 && activeIdx < matches.length ? matches[activeIdx] : null;
    if (act?.range) {
      try {
        api.highlights.set(activeKey, new api.HighlightCtor(act.range));
      } catch {}
    }
  }

  function readMatchRect(match, target) {
    if (match?.range && isFn(match.range.getBoundingClientRect)) {
      try {
        const r = match.range.getBoundingClientRect();
        if (r && (r.height > 0 || r.width > 0)) return r;
      } catch {}
    }
    if (target && isFn(target.getBoundingClientRect)) {
      try {
        const r = target.getBoundingClientRect();
        if (r && (r.height > 0 || r.width > 0)) return r;
      } catch {}
    }
    return null;
  }

  function centerMatchInViewport(match, target, vp, smooth) {
    const rr = readMatchRect(match, target);
    const vr = vp?.getBoundingClientRect?.();
    if (vp && rr && vr && vr.height > 0) {
      const top = Math.max(0, Math.round((vp.scrollTop || 0) + (rr.top - vr.top) - vr.height * 0.36));
      if (isFn(vp.scrollTo)) vp.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
      else vp.scrollTop = top;
      return true;
    }
    if (isFn(target?.scrollIntoView)) {
      try {
        target.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
      } catch {}
      return true;
    }
    return false;
  }

  const searchApi = {
    getHighlightCtor,
    findConvView,
    readActiveCascadeId,
    findConvViewport,
    shouldSkipFindEl,
    collectConversationBlocks,
    locateOffsetInRuns,
    locateEndOffsetInRuns,
    executeFindQuery,
    applyConvFindHighlights,
    readMatchRect,
    centerMatchInViewport,
  };
  G.__agPrismConvFindSearch = searchApi;
  if (typeof window !== 'undefined') window.__agPrismConvFindSearch = searchApi;
  if (typeof module === 'object' && module.exports) module.exports = searchApi;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
