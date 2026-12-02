// Obsidian Prism - Conversation Find UI primitives, 9-locale i18n, icons & flat ASCII CSS
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const STYLE_ID = 'ag-prism-conv-find-css';
  const FIND_HL_MATCH = 'ag-find-match';
  const FIND_HL_ACTIVE = 'ag-find-active';

  const NO_TR_ATTRS = [
    ['translate', 'no'],
    ['data-no-translate', 'true'],
    ['data-ag-localization-skip', 'true'],
    ['data-agy-no-translate', 'true'],
    ['data-antigravity-zh-skip', '1'],
    ['data-ag-no-i18n', ''],
  ];

  function markNoTrOwned(el) {
    if (el && typeof el.setAttribute === 'function') {
      for (let i = 0; i < NO_TR_ATTRS.length; i++) {
        el.setAttribute(NO_TR_ATTRS[i][0], NO_TR_ATTRS[i][1]);
      }
      el.setAttribute('data-ag-owned', '1');
    }
    return el;
  }

  // Strictly pure ASCII, 0 :has(), 0 :is(), 0 universal *, balanced braces
  const CONV_FIND_CSS = [
    '@keyframes ag-cs-find-in{from{opacity:0;transform:translate3d(0,-3px,0);}to{opacity:1;transform:translate3d(0,0,0);}}',
    '@keyframes ag-cs-find-pulse{0%,100%{opacity:.45;}50%{opacity:.95;}}',
    '@keyframes ag-cs-find-sonar{0%{box-shadow:0 0 0 0 rgba(92,198,252,0);}24%{box-shadow:0 0 0 1.5px rgba(92,198,252,.58),0 0 20px -2px rgba(92,198,252,.28);}100%{box-shadow:0 0 0 1.5px transparent,0 0 24px 0 transparent;}}',
    '@keyframes ag-cs-find-sonar-light{0%{box-shadow:0 0 0 0 rgba(37,99,235,0);}24%{box-shadow:0 0 0 1.5px rgba(37,99,235,.55),0 4px 18px rgba(37,99,235,.22);}100%{box-shadow:0 0 0 1.5px transparent,0 4px 22px rgba(37,99,235,0);}}',
    ':root::highlight(ag-find-match){background-color:rgba(250,204,21,.28);color:inherit;}',
    ':root::highlight(ag-find-active){background-color:rgba(251,146,60,.68);color:#111827;}',
    'html[data-ag-cs-style] [data-ag-find-sonar="1"]{border-radius:var(--ag-cs-r-md,8px) !important;animation:ag-cs-find-sonar 700ms ease-out forwards;}',
    'html[data-ag-cs-style] .ag-cs-conv-find{position:absolute;top:10px;right:16px;z-index:55;width:min(496px,calc(100% - 32px));box-sizing:border-box;display:flex;align-items:center;gap:4px;padding:5px 7px;border-radius:var(--ag-cs-r-lg,12px);background-color:var(--ag-cs-popover-bg,rgba(14,16,22,.95));background-image:linear-gradient(rgba(164,196,255,.05) 0%,transparent 48%);backdrop-filter:blur(16px) saturate(140%);border:1px solid var(--ag-cs-border-2,rgba(214,226,255,.14));box-shadow:inset 0 1px 0 var(--ag-cs-specular,rgba(255,255,255,.1)),var(--ag-cs-surface-sh,0 16px 36px -10px rgba(0,0,0,.62));font-family:var(--font-sans,system-ui,sans-serif);color:var(--foreground,#F2F2F5);user-select:none;animation:ag-cs-find-in 120ms var(--ag-ease-out,ease-out);}',
    'html[data-ag-cs-style] .ag-cs-conv-find[data-ag-find-fixed="1"]{position:fixed;top:52px;right:20px;}',
    'html[data-ag-cs-style] .ag-cs-conv-find[hidden]{display:none !important;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-field{flex:1 1 auto;min-width:100px;display:flex;align-items:center;gap:2px;height:28px;padding:0 4px 0 8px;border-radius:var(--ag-cs-r-sm,8px);border:1px solid var(--ag-cs-border-1,rgba(255,255,255,.1));background:color-mix(in srgb,var(--background,#0B0B0E) 65%,var(--card,#141418));transition:border-color 120ms ease;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-field:focus-within{border-color:color-mix(in srgb,var(--primary,#669DF6) 62%,transparent);}',
    'html[data-ag-cs-style] .ag-cs-conv-find-field[data-invalid="1"]{border-color:rgba(239,68,68,.65);}',
    'html[data-ag-cs-style] .ag-cs-conv-find-input{flex:1 1 auto;min-width:0;width:100%;height:100%;padding:0 4px 0 0;border:0 !important;background:transparent !important;color:var(--foreground,#F2F2F5);font:400 12.5px/1.3 var(--font-sans,system-ui,sans-serif);outline:none !important;box-shadow:none !important;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-input::placeholder{color:var(--placeholder,rgba(160,164,178,.72));}',
    'html[data-ag-cs-style] .ag-cs-conv-find-opt,html[data-ag-cs-style] .ag-cs-conv-find-nav,html[data-ag-cs-style] .ag-cs-conv-find-earlier{appearance:none;flex:none;height:22px;padding:0 5px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--muted-foreground,#9CA3AF);font:500 11px/1 var(--ag-cs-mono-stack,monospace);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color 110ms ease,color 110ms ease,border-color 110ms ease;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-opt:hover,html[data-ag-cs-style] .ag-cs-conv-find-nav:hover,html[data-ag-cs-style] .ag-cs-conv-find-earlier:hover{background:var(--ag-cs-hover-wash,rgba(255,255,255,.08));color:var(--foreground,#F2F2F5);}',
    'html[data-ag-cs-style] .ag-cs-conv-find-opt[aria-pressed="true"],html[data-ag-cs-style] .ag-cs-conv-find-nav[aria-pressed="true"],html[data-ag-cs-style] .ag-cs-conv-find-earlier[aria-pressed="true"]{background:color-mix(in srgb,var(--primary,#669DF6) 18%,transparent);border-color:color-mix(in srgb,var(--primary,#669DF6) 44%,transparent);color:var(--primary,#669DF6);}',
    'html[data-ag-cs-style] .ag-cs-conv-find-opt:disabled,html[data-ag-cs-style] .ag-cs-conv-find-nav:disabled,html[data-ag-cs-style] .ag-cs-conv-find-earlier:disabled{opacity:.36;cursor:default;pointer-events:none;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-earlier{height:24px;padding:0 6px;gap:3px;font-family:var(--font-sans,system-ui,sans-serif);font-size:11px;white-space:nowrap;border-color:var(--ag-cs-border-1,rgba(255,255,255,.1));}',
    'html[data-ag-cs-style] .ag-cs-conv-find-earlier[data-scanning="1"]{background:color-mix(in srgb,var(--primary,#669DF6) 18%,transparent);border-color:color-mix(in srgb,var(--primary,#669DF6) 46%,transparent);color:var(--primary,#669DF6);animation:ag-cs-find-pulse 1.1s ease-in-out infinite;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-earlier[hidden]{display:none !important;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-nav{width:24px;height:24px;padding:0;font-family:var(--font-sans,system-ui,sans-serif);}',
    'html[data-ag-cs-style] .ag-cs-conv-find-nav svg{width:13px;height:13px;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-count{flex:none;min-width:42px;padding:0 4px;text-align:center;font:500 11px/1 var(--ag-cs-mono-stack,monospace);font-variant-numeric:tabular-nums;color:var(--secondary-foreground,#C4C4CE);white-space:nowrap;}',
    'html[data-ag-cs-style] .ag-cs-conv-find-count[data-empty="1"]{color:#F87171;}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] [data-ag-find-sonar="1"],html[data-ag-cs-style]>body.theme-light [data-ag-find-sonar="1"],html[data-ag-cs-style]>body.light-theme [data-ag-find-sonar="1"],html[data-ag-cs-style]>body.light [data-ag-find-sonar="1"]{animation-name:ag-cs-find-sonar-light;}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find,html[data-ag-cs-style]>body.light .ag-cs-conv-find{background:rgba(252,253,255,.96);border-color:rgba(15,23,42,.14);box-shadow:0 12px 30px -8px rgba(15,23,42,.18),0 0 0 1px rgba(15,23,42,.06);color:#0F172A;}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-field,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-field,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-field,html[data-ag-cs-style]>body.light .ag-cs-conv-find-field{background:#F4F6FA;border-color:rgba(15,23,42,.12);}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-input,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-input,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-input,html[data-ag-cs-style]>body.light .ag-cs-conv-find-input{color:#0F172A;}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-count,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-count,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-count,html[data-ag-cs-style]>body.light .ag-cs-conv-find-count{color:#475569;}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-count[data-empty="1"],html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-count[data-empty="1"],html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-count[data-empty="1"],html[data-ag-cs-style]>body.light .ag-cs-conv-find-count[data-empty="1"]{color:#DC2626;}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-opt,html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-nav,html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-earlier,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-opt,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-nav,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-earlier,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-opt,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-nav,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-earlier,html[data-ag-cs-style]>body.light .ag-cs-conv-find-opt,html[data-ag-cs-style]>body.light .ag-cs-conv-find-nav,html[data-ag-cs-style]>body.light .ag-cs-conv-find-earlier{color:#64748B;}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-opt:hover,html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-nav:hover,html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-earlier:hover,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-opt:hover,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-nav:hover,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-earlier:hover,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-opt:hover,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-nav:hover,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-earlier:hover,html[data-ag-cs-style]>body.light .ag-cs-conv-find-opt:hover,html[data-ag-cs-style]>body.light .ag-cs-conv-find-nav:hover,html[data-ag-cs-style]>body.light .ag-cs-conv-find-earlier:hover{background:rgba(15,23,42,.06);color:#0F172A;}',
    'html[data-ag-cs-style][data-ag-cs-theme="light"] .ag-cs-conv-find-earlier,html[data-ag-cs-style]>body.theme-light .ag-cs-conv-find-earlier,html[data-ag-cs-style]>body.light-theme .ag-cs-conv-find-earlier,html[data-ag-cs-style]>body.light .ag-cs-conv-find-earlier{border-color:rgba(15,23,42,.12);}',
    '@media (prefers-reduced-motion:reduce){.ag-cs-conv-find,.ag-cs-conv-find-earlier[data-scanning="1"],[data-ag-find-sonar="1"]{animation:none !important;}.ag-cs-conv-find{backdrop-filter:none !important;}}',
    'html[data-ag-cs-style][data-ag-cs-blur-p="1"] .ag-cs-conv-find-earlier[data-scanning="1"]{animation-play-state:paused !important;}',
    'html[data-ag-cs-style][data-ag-cs-motion="off"] .ag-cs-conv-find,html[data-ag-cs-style][data-ag-cs-motion="off"] .ag-cs-conv-find-earlier[data-scanning="1"],html[data-ag-cs-style][data-ag-cs-motion="off"] [data-ag-find-sonar="1"]{animation:none !important;transition:none !important;}',
    'html[data-ag-cs-style][data-ag-cs-blur-p="1"] .ag-cs-conv-find,html[data-ag-cs-style][data-ag-cs-motion="off"] .ag-cs-conv-find{backdrop-filter:none !important;}',
  ].join('\n');

  const FIND_I18N = {
    convFindPh: {
      'zh-CN': '查找会话 (含提问气泡)...',
      'zh-TW': '搜尋會話 (含提問氣泡)...',
      en: 'Find in conversation (incl. prompts)...',
      ja: '会話を検索 (質問を含む)...',
      ko: '대화 내 검색 (질문 포함)...',
      es: 'Buscar en conversación...',
      fr: 'Rechercher (requêtes incluses)...',
      de: 'Im Chat suchen (inkl. Prompts)...',
      tr: 'Sohbette ara (istemler dahil)...',
    },
    convFindEmpty: {
      'zh-CN': '无结果',
      'zh-TW': '無結果',
      en: 'No results',
      ja: '結果なし',
      ko: '결과 없음',
      es: 'Sin resultados',
      fr: 'Aucun résultat',
      de: 'Keine Treffer',
      tr: 'Sonuç yok',
    },
    convFindInvalid: {
      'zh-CN': '正则无效',
      'zh-TW': '正則無效',
      en: 'Invalid regex',
      ja: '無効な正規表現',
      ko: '잘못된 정규식',
      es: 'Regex inválida',
      fr: 'Regex invalide',
      de: 'Ungültige Regex',
      tr: 'Geçersiz regex',
    },
    convFindCase: {
      'zh-CN': '区分大小写 (Aa)',
      'zh-TW': '區分大小寫 (Aa)',
      en: 'Match Case (Aa)',
      ja: '大文字・小文字を区別 (Aa)',
      ko: '대소문자 구분 (Aa)',
      es: 'Coincidir mayús./minús. (Aa)',
      fr: 'Respecter la casse (Aa)',
      de: 'Groß-/Kleinschreibung (Aa)',
      tr: 'Büyük/küçük harf (Aa)',
    },
    convFindWord: {
      'zh-CN': '全字匹配 (ab)',
      'zh-TW': '全字匹配 (ab)',
      en: 'Match Whole Word (ab)',
      ja: '単語単位で一致 (ab)',
      ko: '단어 단위로 일치 (ab)',
      es: 'Solo palabras completas (ab)',
      fr: 'Mot entier (ab)',
      de: 'Nur ganzes Wort (ab)',
      tr: 'Tam sözcük eşleştir (ab)',
    },
    convFindRegex: {
      'zh-CN': '使用正则表达式 (.*)',
      'zh-TW': '使用正則表達式 (.*)',
      en: 'Use Regular Expression (.*)',
      ja: '正規表現を使用 (.*)',
      ko: '정규식 사용 (.*)',
      es: 'Usar expresión regular (.*)',
      fr: 'Expression régulière (.*)',
      de: 'Regulärer Ausdruck (.*)',
      tr: 'Düzenli ifade kullan (.*)',
    },
    convFindPrev: {
      'zh-CN': '上一个 (Shift+Enter)',
      'zh-TW': '上一個 (Shift+Enter)',
      en: 'Previous Match (Shift+Enter)',
      ja: '前の一致 (Shift+Enter)',
      ko: '이전 일치 (Shift+Enter)',
      es: 'Anterior (Shift+Enter)',
      fr: 'Précédent (Shift+Enter)',
      de: 'Vorheriger Treffer (Shift+Enter)',
      tr: 'Önceki eşleşme (Shift+Enter)',
    },
    convFindNext: {
      'zh-CN': '下一个 (Enter)',
      'zh-TW': '下一個 (Enter)',
      en: 'Next Match (Enter)',
      ja: '次の一致 (Enter)',
      ko: '다음 일치 (Enter)',
      es: 'Siguiente (Enter)',
      fr: 'Suivant (Enter)',
      de: 'Nächster Treffer (Enter)',
      tr: 'Sonraki eşleşme (Enter)',
    },
    convFindClose: {
      'zh-CN': '关闭 (Esc)',
      'zh-TW': '關閉 (Esc)',
      en: 'Close (Esc)',
      ja: '閉じる (Esc)',
      ko: '닫기 (Esc)',
      es: 'Cerrar (Esc)',
      fr: 'Fermer (Esc)',
      de: 'Schließen (Esc)',
      tr: 'Kapat (Esc)',
    },
    convFindEarlier: {
      'zh-CN': '↑更早',
      'zh-TW': '↑更早',
      en: '↑Earlier',
      ja: '↑過去',
      ko: '↑이전',
      es: '↑Antes',
      fr: '↑Plus tôt',
      de: '↑Früher',
      tr: '↑Daha eski',
    },
    convFindEarlierTip: {
      'zh-CN': '向上滚动加载未渲染的较早历史消息并查找',
      'zh-TW': '向上捲動載入未渲染的較早歷史訊息並搜尋',
      en: 'Scroll up to load earlier unloaded history & find',
      ja: '上にスクロールして未読込の履歴を検索',
      ko: '위로 스크롤하여 이전 대화 기록 불러와 검색',
      es: 'Desplazar arriba para cargar historial anterior',
      fr: 'Défiler en haut pour charger l’historique',
      de: 'Nach oben scrollen & früheren Verlauf laden',
      tr: 'Daha eski geçmişi yüklemek için yukarı kaydır ve ara',
    },
    convFindScanning: {
      'zh-CN': '加载历史...',
      'zh-TW': '載入歷史...',
      en: 'Loading...',
      ja: '読込中...',
      ko: '로딩 중...',
      es: 'Cargando...',
      fr: 'Chargement...',
      de: 'Laden...',
      tr: 'Yükleniyor...',
    },
  };

  function normalizeFindLang(raw, win) {
    let v = String(raw || '').trim();
    if (!v || v.toLowerCase() === 'auto') {
      const navObj = win && 'navigator' in win ? win.navigator : (typeof navigator !== 'undefined' ? navigator : null);
      v = String(navObj?.language || '').trim();
    }
    const s = v.toLowerCase().replace(/_/g, '-');
    if (!s || s === 'auto') return 'en';
    if (s === 'yue' || s.startsWith('yue-') || s === 'zh-yue' || s.includes('cantonese')) return 'zh-CN';
    if (/^zh-(tw|hant|hk|mo)/.test(s) || s === 'tw' || s === 'hant') return 'zh-TW';
    if (/^zh/.test(s)) return 'zh-CN';
    if (/^(ja|jp)/.test(s) || s === 'japanese') return 'ja';
    if (/^(ko|kr)/.test(s) || s === 'korean') return 'ko';
    if (/^es/.test(s) || s === 'spanish') return 'es';
    if (/^fr/.test(s) || s === 'french') return 'fr';
    if (/^de/.test(s) || s === 'german') return 'de';
    if (s === 'tr' || s.startsWith('tr-') || s === 'turkish' || s === 'türkçe' || s === 'turkce') return 'tr';
    return 'en';
  }

  function mkSvgIcon(doc, kind, size = 13) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    if (!doc || typeof doc.createElementNS !== 'function') {
      const sp = doc.createElement('span');
      sp.setAttribute('aria-hidden', 'true');
      return sp;
    }
    const svg = doc.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.6');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const addNode = (tag, attrs) => {
      const n = doc.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      svg.appendChild(n);
    };
    if (kind === 'close') {
      addNode('path', { d: 'M18 6L6 18' });
      addNode('path', { d: 'M6 6l12 12' });
    } else if (kind === 'chevUp') {
      addNode('polyline', { points: '18 15 12 9 6 15' });
    } else if (kind === 'chevDown') {
      addNode('polyline', { points: '6 9 12 15 18 9' });
    }
    return svg;
  }

  function buildConvFindBarDom(doc, handlers) {
    const mk = (t, c, x, ...ks) => {
      const e = doc.createElement(t);
      if (c) e.className = c;
      if (x != null) e.textContent = x;
      for (const k of ks) if (k) e.appendChild(k);
      return e;
    };
    const sa = (e, k, v) => e?.setAttribute?.(k, String(v));
    const input = mk('input', 'ag-cs-conv-find-input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;

    const mkOpt = (txt, key) => {
      const b = mk('button', 'ag-cs-conv-find-opt', txt);
      b.type = 'button';
      sa(b, 'aria-pressed', 'false');
      sa(b, 'data-no-press-spring', '1');
      b.addEventListener('click', (ev) => handlers.onToggleOpt(key, b, ev));
      return b;
    };

    const caseBtn = mkOpt('Aa', 'matchCase');
    const wordBtn = mkOpt('ab', 'wholeWord');
    const regexBtn = mkOpt('.*', 'regex');
    const field = mk('div', 'ag-cs-conv-find-field', null, input, caseBtn, wordBtn, regexBtn);
    const countEl = mk('span', 'ag-cs-conv-find-count');

    const earlierBtn = mk('button', 'ag-cs-conv-find-earlier');
    earlierBtn.type = 'button';
    earlierBtn.hidden = true;
    sa(earlierBtn, 'data-no-press-spring', '1');
    earlierBtn.addEventListener('click', (ev) => handlers.onEarlier(ev));

    const mkNav = (icon, handler) => {
      const b = mk('button', 'ag-cs-conv-find-nav', null, mkSvgIcon(doc, icon, 13));
      b.type = 'button';
      sa(b, 'data-no-press-spring', '1');
      b.addEventListener('click', handler);
      return b;
    };
    const prevBtn = mkNav('chevUp', (ev) => handlers.onPrev(ev));
    const nextBtn = mkNav('chevDown', (ev) => handlers.onNext(ev));
    const closeBtn = mkNav('close', (ev) => handlers.onClose(ev));

    const rootBar = markNoTrOwned(
      mk('div', 'ag-cs-conv-find', null, field, countEl, earlierBtn, prevBtn, nextBtn, closeBtn)
    );
    sa(rootBar, 'role', 'search');
    rootBar.hidden = true;

    input.addEventListener('compositionstart', () => handlers.onCompStart());
    input.addEventListener('compositionend', () => handlers.onCompEnd());
    input.addEventListener('input', () => handlers.onInput());
    rootBar.addEventListener('keydown', (ev) => handlers.onBarKeyDown(ev));

    return {
      rootBar,
      field,
      input,
      countEl,
      caseBtn,
      wordBtn,
      regexBtn,
      earlierBtn,
      prevBtn,
      nextBtn,
      closeBtn,
    };
  }

  function mountConvFindStyle(doc, currentStyleEl, mutFn) {
    if (!doc || typeof doc.createElement !== 'function') return null;
    if (currentStyleEl && currentStyleEl.isConnected !== false) {
      if (typeof doc.getElementById !== 'function' || doc.getElementById(STYLE_ID) === currentStyleEl) {
        return currentStyleEl;
      }
    }
    const existing = typeof doc.getElementById === 'function' ? doc.getElementById(STYLE_ID) : null;
    if (existing) {
      if (existing.textContent !== CONV_FIND_CSS) {
        mutFn(() => {
          existing.textContent = CONV_FIND_CSS;
        });
      }
      markNoTrOwned(existing);
      return existing;
    }
    const target = doc.head || doc.documentElement || doc.body;
    if (!target || typeof target.appendChild !== 'function') return null;
    let created = null;
    mutFn(() => {
      created = doc.createElement('style');
      created.id = STYLE_ID;
      markNoTrOwned(created);
      created.textContent = CONV_FIND_CSS;
      target.appendChild(created);
    });
    return created;
  }

  function applyConvFindBarLocale(refs, getUiText) {
    if (!refs) return;
    if (refs.input) refs.input.placeholder = getUiText('convFindPh', 'Find in conversation...');
    if (refs.caseBtn) refs.caseBtn.title = getUiText('convFindCase', 'Match Case (Aa)');
    if (refs.wordBtn) refs.wordBtn.title = getUiText('convFindWord', 'Match Whole Word (ab)');
    if (refs.regexBtn) refs.regexBtn.title = getUiText('convFindRegex', 'Use Regular Expression (.*)');
    if (refs.earlierBtn) {
      refs.earlierBtn.textContent = getUiText('convFindEarlier', '↑Earlier');
      const tip = getUiText('convFindEarlierTip', 'Scroll up to load earlier history & find');
      refs.earlierBtn.title = tip;
      refs.earlierBtn.setAttribute?.('aria-label', tip);
    }
    if (refs.prevBtn) {
      const lbl = getUiText('convFindPrev', 'Previous Match');
      refs.prevBtn.title = lbl;
      refs.prevBtn.setAttribute?.('aria-label', lbl);
    }
    if (refs.nextBtn) {
      const lbl = getUiText('convFindNext', 'Next Match');
      refs.nextBtn.title = lbl;
      refs.nextBtn.setAttribute?.('aria-label', lbl);
    }
    if (refs.closeBtn) {
      const lbl = getUiText('convFindClose', 'Close (Esc)');
      refs.closeBtn.title = lbl;
      refs.closeBtn.setAttribute?.('aria-label', lbl);
    }
  }

  const uiApi = {
    STYLE_ID,
    FIND_HL_MATCH,
    FIND_HL_ACTIVE,
    NO_TR_ATTRS,
    CONV_FIND_CSS,
    FIND_I18N,
    markNoTrOwned,
    normalizeFindLang,
    mkSvgIcon,
    buildConvFindBarDom,
    mountConvFindStyle,
    applyConvFindBarLocale,
  };
  G.__agPrismConvFindUi = uiApi;
  if (typeof window !== 'undefined') window.__agPrismConvFindUi = uiApi;
  if (typeof module === 'object' && module.exports) module.exports = uiApi;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
