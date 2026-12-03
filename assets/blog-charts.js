/*!
 * blog-charts.js — self-contained interactive figures for the blog.
 * Zero dependencies, no build step. Auto-initialises every [data-chart] node.
 *
 * Charts:
 *   data-chart="nyquist"  Randles + Warburg impedance, BOL vs aged, zoom/pan/sweep.
 *   data-chart="vcycle"   Euro 7 durability requirement chain, stepped playback.
 *
 * Colours are read from the live theme at runtime and re-applied on
 * data-theme / lang mutations, so the upcoming design pass can rename the
 * palette without touching this file.
 */
(function () {
  'use strict';

  var VERSION = '1.0.0';
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ================================ i18n ================================ */

  var I18N = {
    en: {
      nyq: {
        aria: 'Interactive Nyquist plot of a Randles-Warburg impedance model: beginning-of-life and aged spectra, with the optimised 0.6 to 18 Hz band highlighted. Arrow keys pan, plus and minus zoom, space runs the frequency sweep.',
        legendBol: 'BOL \u00b7 100% SOH',
        legendAged: 'Aged \u00b7 ~75% SOH',
        toggleBol: 'Show or hide the beginning-of-life curve',
        toggleAged: 'Show or hide the aged curve',
        band: 'OPTIMISED BAND \u00b7 0.6\u201318 Hz',
        xTitle: 'Re(Z) [m\u03a9]',
        yTitle: '\u2212Im(Z) [m\u03a9]',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        reset: 'Reset view',
        resetShort: 'Reset',
        play: '\u25b6 Sweep 100 kHz \u2192 1 mHz',
        pause: '\u275a\u275a Pause sweep',
        resume: '\u25b6 Resume sweep',
        hint: 'Scroll to zoom \u00b7 drag to pan \u00b7 double-click to reset \u00b7 space to sweep',
        rf: 'Frequency',
        rre: 'Re(Z)',
        rim: '\u2212Im(Z)',
        rband: 'Band',
        empty: '\u2014',
        idle: 'Hover the curve or run the sweep to read values.',
        bands: { ohmic: 'Ohmic', sei: 'SEI + charge transfer', warburg: 'Warburg', tail: 'Diffusion tail' }
      },
      vc: {
        aria: 'Requirement chain from regulation to verification: regulation, DOORS system specification, BMS estimator and verification, with the subsystem allocation and dispersion budget underneath.',
        nodes: [
          {
            title: 'REGULATION',
            sub: ['Euro 7 (80% / 72%)', 'GTR 22 \u00b7 SOCE'],
            detail: 'Euro 7 sets the legal durability floor: 80% at 5 years or 100,000 km and 72% at 8 years or 160,000 km. UN GTR No. 22 defines SOCE, the state of certified energy, as the parallel international metric.'
          },
          {
            title: 'DOORS SYSTEM SPEC',
            sub: ['Allocation and', 'error budget'],
            detail: 'The threshold becomes a system specification. Each subsystem \u2014 cell, BMS, thermal \u2014 receives a share of the allowed degradation and an error budget it must hold, so the vehicle carries the requirement, not only the cell.'
          },
          {
            title: 'BMS ESTIMATOR',
            sub: ['On-board SOH /', 'SOCE estimate'],
            detail: 'The on-board BMS estimates SOH (Euro 7) or SOCE (GTR 22) from voltage, current and temperature. Its model, validity domain and error budget must be documented so the estimate can be tied to the certified quantity.'
          },
          {
            title: 'VERIFICATION',
            sub: ['WLTP 23 \u00b0C', '+ ISC'],
            detail: 'Type approval declares durability, and in-service conformity verifies it on vehicles in use, with WLTP testing at 23 \u00b0C plus ISC. Every result must trace back to the requirement it demonstrates.'
          }
        ],
        budget: 'SUBSYSTEM ALLOCATION & DISPERSION BUDGET',
        items: 'Cell ageing \u00b7 BMS recalage \u00b7 Thermal strategy \u00b7 Production-to-homologation spread',
        prev: 'Previous step',
        next: 'Next step',
        reset: 'Reset',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        play: '\u25b6 Play',
        pause: '\u275a\u275a Pause',
        stepOf: 'Step {n} of {t}',
        hint: 'Click a node to jump \u00b7 scroll to zoom \u00b7 drag to pan'
      }
    },

    fr: {
      nyq: {
        aria: 'Graphique de Nyquist interactif d\u2019un mod\u00e8le de Randles-Warburg : spectres d\u00e9but de vie et vieilli, avec la bande optimis\u00e9e 0,6 \u00e0 18 Hz mise en \u00e9vidence. Fl\u00e8ches pour d\u00e9placer, plus et moins pour zoomer, espace pour le balayage.',
        legendBol: 'BOL \u00b7 100 % SOH',
        legendAged: 'Vieilli \u00b7 ~75 % SOH',
        toggleBol: 'Afficher ou masquer la courbe d\u00e9but de vie',
        toggleAged: 'Afficher ou masquer la courbe vieillie',
        band: 'BANDE OPTIMIS\u00c9E \u00b7 0,6\u201318 Hz',
        xTitle: 'Re(Z) [m\u03a9]',
        yTitle: '\u2212Im(Z) [m\u03a9]',
        zoomIn: 'Zoom avant',
        zoomOut: 'Zoom arri\u00e8re',
        reset: 'R\u00e9initialiser la vue',
        resetShort: 'R\u00e9init.',
        play: '\u25b6 Balayage 100 kHz \u2192 1 mHz',
        pause: '\u275a\u275a Mettre en pause',
        resume: '\u25b6 Reprendre',
        hint: 'Molette pour zoomer \u00b7 glisser pour d\u00e9placer \u00b7 double-clic pour r\u00e9initialiser \u00b7 espace pour balayer',
        rf: 'Fr\u00e9quence',
        rre: 'Re(Z)',
        rim: '\u2212Im(Z)',
        rband: 'Bande',
        empty: '\u2014',
        idle: 'Survolez la courbe ou lancez le balayage pour lire les valeurs.',
        bands: { ohmic: 'Ohmique', sei: 'SEI + transfert de charge', warburg: 'Warburg', tail: 'Queue de diffusion' }
      },
      vc: {
        aria: 'Cha\u00eene d\u2019exigence de la r\u00e9glementation \u00e0 la v\u00e9rification : r\u00e9glementation, sp\u00e9cification syst\u00e8me DOORS, estimateur BMS et v\u00e9rification, avec le budget d\u2019allocation et de dispersion en dessous.',
        nodes: [
          {
            title: 'REGULATION',
            sub: ['Euro 7 (80 % / 72 %)', 'GTR 22 \u00b7 SOCE'],
            detail: 'L\u2019Euro 7 fixe le seuil l\u00e9gal de durabilit\u00e9 : 80 % \u00e0 5 ans ou 100 000 km, et 72 % \u00e0 8 ans ou 160 000 km. Le GTR ONU n\u00b0 22 d\u00e9finit le SOCE, l\u2019\u00e9tat d\u2019\u00e9nergie certifi\u00e9e, comme m\u00e9trique internationale parall\u00e8le.'
          },
          {
            title: 'DOORS SYSTEM SPEC',
            sub: ['Allocation et', 'budget d\u2019erreur'],
            detail: 'Le seuil devient une sp\u00e9cification syst\u00e8me. Chaque sous-syst\u00e8me \u2014 cellule, BMS, thermique \u2014 re\u00e7oit une part de la d\u00e9gradation admissible et un budget d\u2019erreur \u00e0 tenir : c\u2019est le v\u00e9hicule qui porte l\u2019exigence, pas seulement la cellule.'
          },
          {
            title: 'BMS ESTIMATOR',
            sub: ['SOH / SOCE', 'embarqu\u00e9'],
            detail: 'Le BMS embarqu\u00e9 estime le SOH (Euro 7) ou le SOCE (GTR 22) \u00e0 partir de la tension, du courant et de la temp\u00e9rature. Son mod\u00e8le, son domaine de validit\u00e9 et son budget d\u2019erreur doivent \u00eatre document\u00e9s pour rattacher l\u2019estimation \u00e0 la grandeur certifi\u00e9e.'
          },
          {
            title: 'VERIFICATION',
            sub: ['WLTP 23 \u00b0C', '+ ISC'],
            detail: 'La r\u00e9ception par type d\u00e9clare la durabilit\u00e9, et la conformit\u00e9 en service la v\u00e9rifie sur des v\u00e9hicules en circulation, via le WLTP \u00e0 23 \u00b0C et l\u2019ISC. Chaque r\u00e9sultat doit remonter \u00e0 l\u2019exigence qu\u2019il d\u00e9montre.'
          }
        ],
        budget: 'ALLOCATION SOUS-SYST\u00c8MES ET BUDGET DE DISPERSION',
        items: 'Vieillissement cellules \u00b7 Recalage BMS \u00b7 Strat\u00e9gie thermique \u00b7 Dispersion production-homologation',
        prev: '\u00c9tape pr\u00e9c\u00e9dente',
        next: '\u00c9tape suivante',
        reset: 'R\u00e9initialiser',
        zoomIn: 'Zoom avant',
        zoomOut: 'Zoom arri\u00e8re',
        play: '\u25b6 Lire',
        pause: '\u275a\u275a Pause',
        stepOf: '\u00c9tape {n} sur {t}',
        hint: 'Cliquez un n\u0153ud pour y aller \u00b7 molette pour zoomer \u00b7 glissez pour d\u00e9placer'
      }
    },

    es: {
      nyq: {
        aria: 'Gr\u00e1fico de Nyquist interactivo de un modelo de Randles-Warburg: espectros de inicio de vida y envejecido, con la banda optimizada de 0,6 a 18 Hz resaltada. Flechas para desplazar, m\u00e1s y menos para ampliar, espacio para el barrido.',
        legendBol: 'BOL \u00b7 100 % SOH',
        legendAged: 'Envejecido \u00b7 ~75 % SOH',
        toggleBol: 'Mostrar u ocultar la curva de inicio de vida',
        toggleAged: 'Mostrar u ocultar la curva envejecida',
        band: 'BANDA OPTIMIZADA \u00b7 0,6\u201318 Hz',
        xTitle: 'Re(Z) [m\u03a9]',
        yTitle: '\u2212Im(Z) [m\u03a9]',
        zoomIn: 'Ampliar',
        zoomOut: 'Reducir',
        reset: 'Restablecer vista',
        resetShort: 'Reiniciar',
        play: '\u25b6 Barrido 100 kHz \u2192 1 mHz',
        pause: '\u275a\u275a Pausar barrido',
        resume: '\u25b6 Reanudar',
        hint: 'Rueda para ampliar \u00b7 arrastrar para desplazar \u00b7 doble clic para restablecer \u00b7 espacio para el barrido',
        rf: 'Frecuencia',
        rre: 'Re(Z)',
        rim: '\u2212Im(Z)',
        rband: 'Banda',
        empty: '\u2014',
        idle: 'Pase el cursor por la curva o lance el barrido para leer los valores.',
        bands: { ohmic: '\u00d3hmica', sei: 'SEI + transferencia de carga', warburg: 'Warburg', tail: 'Cola de difusi\u00f3n' }
      },
      vc: {
        aria: 'Cadena de requisitos desde la regulaci\u00f3n hasta la verificaci\u00f3n: regulaci\u00f3n, especificaci\u00f3n de sistema DOORS, estimador BMS y verificaci\u00f3n, con el presupuesto de asignaci\u00f3n y dispersi\u00f3n debajo.',
        nodes: [
          {
            title: 'REGULATION',
            sub: ['Euro 7 (80 % / 72 %)', 'GTR 22 \u00b7 SOCE'],
            detail: 'El Euro 7 fija el umbral legal de durabilidad: 80 % a los 5 a\u00f1os o 100 000 km, y 72 % a los 8 a\u00f1os o 160 000 km. El GTR de la ONU n.\u00ba 22 define el SOCE, el estado de energ\u00eda certificada, como m\u00e9trica internacional paralela.'
          },
          {
            title: 'DOORS SYSTEM SPEC',
            sub: ['Asignaci\u00f3n y', 'presupuesto de error'],
            detail: 'El umbral se convierte en una especificaci\u00f3n de sistema. Cada subsistema \u2014celda, BMS, t\u00e9rmica\u2014 recibe una parte de la degradaci\u00f3n admisible y un presupuesto de error que debe cumplir: el requisito lo porta el veh\u00edculo, no solo la celda.'
          },
          {
            title: 'BMS ESTIMATOR',
            sub: ['SOH / SOCE', 'a bordo'],
            detail: 'El BMS a bordo estima el SOH (Euro 7) o el SOCE (GTR 22) a partir de tensi\u00f3n, corriente y temperatura. Su modelo, dominio de validez y presupuesto de error deben documentarse para vincular la estimaci\u00f3n con la magnitud certificada.'
          },
          {
            title: 'VERIFICATION',
            sub: ['WLTP 23 \u00b0C', '+ ISC'],
            detail: 'La homologaci\u00f3n de tipo declara la durabilidad y la conformidad en servicio la verifica en veh\u00edculos en uso, con WLTP a 23 \u00b0C e ISC. Cada resultado debe trazarse hasta el requisito que demuestra.'
          }
        ],
        budget: 'ASIGNACI\u00d3N POR SUBSISTEMAS Y PRESUPUESTO DE DISPERSI\u00d3N',
        items: 'Envejecimiento de celdas \u00b7 Recalibrado del BMS \u00b7 Estrategia t\u00e9rmica \u00b7 Dispersi\u00f3n producci\u00f3n-homologaci\u00f3n',
        prev: 'Paso anterior',
        next: 'Paso siguiente',
        reset: 'Restablecer',
        zoomIn: 'Ampliar',
        zoomOut: 'Reducir',
        play: '\u25b6 Reproducir',
        pause: '\u275a\u275a Pausa',
        stepOf: 'Paso {n} de {t}',
        hint: 'Pulse un nodo para ir \u00b7 rueda para ampliar \u00b7 arrastre para desplazar'
      }
    }
  };

  function getLang() {
    var raw = '';
    try { raw = document.documentElement.getAttribute('lang') || ''; } catch (e) { raw = ''; }
    var l = raw.toLowerCase().slice(0, 2);
    return I18N[l] ? l : 'en';
  }
  function tdict() { return I18N[getLang()] || I18N.en; }

  /* ============================== utilities ============================= */

  var numCache = {};
  function fmtNum(v, d) {
    var lang = getLang();
    var key = lang + '|' + d;
    try {
      if (!numCache[key]) numCache[key] = new Intl.NumberFormat(lang, { maximumFractionDigits: d });
      return numCache[key].format(v);
    } catch (e) {
      var p = Math.pow(10, d);
      return String(Math.round(v * p) / p);
    }
  }

  function fmtFreq(f) {
    if (f >= 1e6) return fmtNum(f / 1e6, 2) + ' MHz';
    if (f >= 1e3) return fmtNum(f / 1e3, f / 1e3 >= 100 ? 0 : 1) + ' kHz';
    if (f >= 1) return fmtNum(f, f >= 100 ? 0 : 2) + ' Hz';
    if (f >= 1e-3) return fmtNum(f * 1e3, 2) + ' mHz';
    return fmtNum(f * 1e6, 1) + ' \u00b5Hz';
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function niceStep(raw) {
    if (!(raw > 0) || !isFinite(raw)) return 1;
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var n = raw / mag;
    var s = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return s * mag;
  }

  function mk(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
      }
    }
    if (parent) parent.appendChild(n);
    return n;
  }

  function svgText(parent, cls, x, y, str, anchor, size) {
    var t = svgEl('text', { x: x, y: y, 'class': cls, 'text-anchor': anchor || 'start' }, parent);
    if (size) {
      /* Geometry is computed in pixels, so the chart owns its type size rather
         than inheriting it from the surrounding prose. */
      t.setAttribute('font-size', String(size));
      try { t.style.fontSize = size + 'px'; } catch (e) { /* ignore */ }
    }
    t.textContent = str;
    return t;
  }

  function reduceMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  /* --------------------------- theme colours --------------------------- */

  /* Fallbacks mirror assets/site.css ("Calibrated Instrument"), light and dark,
     so a missing custom property never drops back to a cool grey or teal. */
  function themeFallback() {
    var dark = false;
    try { dark = document.documentElement.getAttribute('data-theme') === 'dark'; } catch (e) { dark = false; }
    return dark ? {
      accent: '#e08a45', accentStrong: '#c97432', text: '#f3f0e9', muted: '#a49c8e',
      faint: '#7a746a', border: '#2b2b30', borderLight: '#212126', surface: '#17171a', bg: '#141416'
    } : {
      accent: '#b4530f', accentStrong: '#8c3f09', text: '#17150f', muted: '#5c5548',
      faint: '#8d8577', border: '#ddd7cb', borderLight: '#eae5db', surface: '#fdfcf9', bg: '#f1eee7'
    };
  }

  function readToken(names, fallback) {
    try {
      var cs = window.getComputedStyle(document.documentElement);
      if (!cs) return fallback;
      for (var i = 0; i < names.length; i++) {
        var v = cs.getPropertyValue(names[i]);
        if (v && v.trim()) return v.trim();
      }
    } catch (e) { /* fall through */ }
    return fallback;
  }

  function applyColors(root) {
    var fb = themeFallback();
    var map = {
      '--bc-accent': readToken(['--chart-accent', '--accent', '--color-accent'], fb.accent),
      '--bc-accent-strong': readToken(['--chart-accent-strong', '--accent-dark', '--chart-accent', '--accent'], fb.accentStrong),
      '--bc-text': readToken(['--chart-text', '--text', '--color-text'], fb.text),
      '--bc-muted': readToken(['--chart-muted', '--text-muted', '--color-muted'], fb.muted),
      '--bc-faint': readToken(['--chart-faint', '--text-light', '--color-faint'], fb.faint),
      '--bc-border': readToken(['--chart-border', '--border', '--color-border'], fb.border),
      '--bc-border-light': readToken(['--chart-border-light', '--border-light', '--color-border-light'], fb.borderLight),
      '--bc-surface': readToken(['--chart-surface', '--surface', '--color-surface'], fb.surface),
      '--bc-bg': readToken(['--chart-bg', '--bg-alt', '--bg', '--color-bg-alt'], fb.bg)
    };
    for (var k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      try { root.style.setProperty(k, map[k]); } catch (e) { /* ignore */ }
    }
  }

  var charts = [];

  /* ============================ CHART 1: EIS =========================== */

  var PARAMS = {
    /* Both spectra share the same ohmic intercept so the aged semicircle sits
       strictly outside the BOL arc (tangent at Rs) instead of crossing it;
       the ageing signal is the larger charge-transfer semicircle. The BOL
       Warburg coefficient is small enough that its diffusion tail ends well
       inside the aged arc rather than cutting through it. */
    bol: { Rs: 0.0015, Rct: 0.0022, Cdl: 3.0, sigma: 0.00010 },
    aged: { Rs: 0.0015, Rct: 0.0046, Cdl: 2.8, sigma: 0.00055 }
  };

  function spectrum(p, count) {
    var out = [];
    var lfMax = Math.log(1e5) / Math.LN10;
    var lfMin = Math.log(1e-3) / Math.LN10;
    for (var i = 0; i < count; i++) {
      var lf = lfMax + (lfMin - lfMax) * (i / (count - 1));
      var f = Math.pow(10, lf);
      var w = 2 * Math.PI * f;
      var x = w * p.Rct * p.Cdl;
      var den = 1 + x * x;
      var warb = p.sigma / Math.sqrt(w);
      var re = p.Rs + p.Rct / den + warb;
      var im = p.Rct * x / den + warb;
      out.push({ f: f, re: re * 1000, nim: im * 1000 });
    }
    return out;
  }

  function bandKey(f) {
    if (f >= 1000) return 'ohmic';
    if (f >= 1) return 'sei';
    if (f >= 0.01) return 'warburg';
    return 'tail';
  }

  function initNyquist(mount) {
    var copy = tdict().nyq;
    var root = mk('div', 'bc bc-nyquist');
    mount.appendChild(root);
    applyColors(root);

    /* ---- model ---- */
    var series = [
      { id: 'bol', key: 'legendBol', p: PARAMS.bol, pts: spectrum(PARAMS.bol, 320) },
      { id: 'aged', key: 'legendAged', p: PARAMS.aged, pts: spectrum(PARAMS.aged, 320) }
    ];
    var vis = { bol: true, aged: true };
    var aged = series[1].pts;

    var maxX = 0, maxY = 0;
    for (var si = 0; si < series.length; si++) {
      for (var pi = 0; pi < series[si].pts.length; pi++) {
        if (series[si].pts[pi].re > maxX) maxX = series[si].pts[pi].re;
        if (series[si].pts[pi].nim > maxY) maxY = series[si].pts[pi].nim;
      }
    }
    var BX0 = 0, BY0 = 0;
    var BX1 = Math.max(10, Math.ceil(maxX + 0.4));
    var BY1 = Math.max(4, Math.ceil(maxY + 0.4));

    /* ---- layout ---- */
    var L = 54, R = 22, T = 26, B = 46;
    var uid = 'bc-nyq-' + Math.random().toString(36).slice(2, 8);
    var svgW = 0, svgH = 0, plotW = 0, plotH = 0, lastHost = -1, lastSvgW = -1;

    /* ---- shell ---- */
    var head = mk('div', 'bc-head');
    var legend = mk('div', 'bc-legend');
    legend.setAttribute('role', 'group');
    var tools = mk('div', 'bc-tools');
    head.appendChild(legend);
    head.appendChild(tools);
    root.appendChild(head);

    var chips = [];
    for (var c = 0; c < series.length; c++) {
      (function (s) {
        var chip = mk('button', 'bc-chip');
        chip.type = 'button';
        chip.setAttribute('aria-pressed', 'true');
        var sw = mk('span', 'bc-swatch bc-swatch-' + s.id);
        sw.setAttribute('aria-hidden', 'true');
        var label = mk('span', 'bc-chip-label');
        label.textContent = copy[s.key];
        s.labelEl = label;
        chip.appendChild(sw);
        chip.appendChild(label);
        chip.addEventListener('click', function () {
          vis[s.id] = !vis[s.id];
          chip.setAttribute('aria-pressed', vis[s.id] ? 'true' : 'false');
          if (vis[s.id]) chip.classList.remove('is-off'); else chip.classList.add('is-off');
          if (!vis.aged && (sweep.mode === 'running' || sweep.mode === 'paused')) stopSweep(true);
          hideHover();
          draw();
        });
        s.chip = chip;
        chips.push(chip);
        legend.appendChild(chip);
      })(series[c]);
    }

    function toolButton(label, aria, cls) {
      var b = mk('button', 'bc-btn' + (cls ? ' ' + cls : ''));
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-label', aria);
      b.setAttribute('title', aria);
      tools.appendChild(b);
      return b;
    }

    var btnIn = toolButton('+', copy.zoomIn, 'bc-icon');
    var btnOut = toolButton('\u2212', copy.zoomOut, 'bc-icon');
    var btnReset = toolButton('\u27f2 ' + copy.resetShort, copy.reset, 'bc-reset');
    var btnPlay = mk('button', 'bc-btn bc-play');
    btnPlay.type = 'button';
    btnPlay.textContent = copy.play;
    tools.appendChild(btnPlay);

    var plotWrap = mk('div', 'bc-plot');
    var svg = svgEl('svg', {
      'class': 'bc-svg bc-nyq-svg',
      role: 'img',
      tabindex: '0',
      focusable: 'true',
      xmlns: SVGNS
    });
    svg.setAttribute('aria-label', copy.aria);
    plotWrap.appendChild(svg);
    var tip = mk('div', 'bc-tooltip');
    tip.hidden = true;
    tip.setAttribute('aria-hidden', 'true');
    plotWrap.appendChild(tip);
    root.appendChild(plotWrap);

    var readout = mk('div', 'bc-readout');
    readout.setAttribute('role', 'status');
    readout.setAttribute('aria-live', 'polite');
    var roIdle = mk('p', 'bc-ro-idle');
    roIdle.textContent = copy.idle;
    readout.appendChild(roIdle);
    var roGrid = mk('div', 'bc-ro-grid');
    readout.appendChild(roGrid);
    var roItems = [];
    var roKeys = [['rf', 'f'], ['rre', 're'], ['rim', 'im'], ['rband', 'band']];
    var roVals = {};
    for (var r = 0; r < roKeys.length; r++) {
      var item = mk('div', 'bc-ro-item');
      var k = mk('span', 'bc-ro-k');
      k.textContent = copy[roKeys[r][0]];
      var v = mk('span', 'bc-ro-v');
      v.textContent = copy.empty;
      item.appendChild(k);
      item.appendChild(v);
      roGrid.appendChild(item);
      roItems.push(k);
      roVals[roKeys[r][1]] = v;
    }
    root.appendChild(readout);

    var hint = mk('div', 'bc-hint');
    hint.textContent = copy.hint;
    root.appendChild(hint);

    /* ---- tooltip structure ---- */
    var ttHead = mk('div', 'bc-tt-head');
    var ttDot = mk('span', 'bc-tt-dot');
    var ttName = mk('span', 'bc-tt-name');
    ttHead.appendChild(ttDot);
    ttHead.appendChild(ttName);
    tip.appendChild(ttHead);
    var ttVals = {};
    var ttDefs = [['rf', 'f'], ['rre', 're'], ['rim', 'im']];
    for (var td = 0; td < ttDefs.length; td++) {
      var row = mk('div', 'bc-tt-row');
      var rk = mk('span', 'bc-tt-k');
      rk.textContent = copy[ttDefs[td][0]];
      var rv = mk('span', 'bc-tt-v');
      rv.textContent = copy.empty;
      row.appendChild(rk);
      row.appendChild(rv);
      tip.appendChild(row);
      ttVals[ttDefs[td][1]] = rv;
    }

    /* ---- svg scaffolding ---- */
    var defs = svgEl('defs', {}, svg);
    var clip = svgEl('clipPath', { id: uid }, defs);
    var clipRect = svgEl('rect', { x: L, y: T, width: 0, height: 0 }, clip);

    var gGrid = svgEl('g', { 'class': 'bc-layer' }, svg);
    var gBand = svgEl('g', { 'class': 'bc-layer', 'clip-path': 'url(#' + uid + ')' }, svg);
    var gCurves = svgEl('g', { 'class': 'bc-layer', 'clip-path': 'url(#' + uid + ')' }, svg);
    var gMark = svgEl('g', { 'class': 'bc-layer', 'clip-path': 'url(#' + uid + ')' }, svg);
    var gHover = svgEl('g', { 'class': 'bc-layer', 'visibility': 'hidden' }, svg);

    var axisTitleX = svgText(svg, 'bc-axis-title', L, T + 30, copy.xTitle, 'start');
    var axisTitleY = svgText(svg, 'bc-axis-title', L, T + 10, copy.yTitle, 'start');

    var bandPath = svgEl('path', { 'class': 'bc-band-ribbon' }, gBand);
    var bandLabel = svgText(gBand, 'bc-band-label', L, T, copy.band, 'middle');

    var pathBol = svgEl('path', { 'class': 'bc-curve bc-curve-bol' }, gCurves);
    var pathAged = svgEl('path', { 'class': 'bc-curve bc-curve-aged' }, gCurves);

    var markerHalo = svgEl('circle', { r: 9, 'class': 'bc-marker-halo', visibility: 'hidden' }, gMark);
    var markerDot = svgEl('circle', { r: 4, 'class': 'bc-marker', visibility: 'hidden' }, gMark);

    var hoverV = svgEl('line', { 'class': 'bc-hover-line' }, gHover);
    var hoverH = svgEl('line', { 'class': 'bc-hover-line' }, gHover);
    var hoverDot = svgEl('circle', { r: 3.5, 'class': 'bc-hover-dot' }, gHover);

    /* ---- state ---- */
    var cam = { z: 1, cx: (BX0 + BX1) / 2, cy: (BY0 + BY1) / 2 };
    var view = { k: 1, k0: 1, cx: 0, cy: 0, visW: 0, visH: 0, sx: function () { return 0; }, sy: function () { return 0; } };
    var hoverPos = null;
    var drawQueued = false, hoverQueued = false;
    var sweep = { mode: 'idle', idx: -1, raf: 0, t0: 0, offset: 0, lastText: 0, DUR: 7000 };

    /* ---- layout ---- */
    function layout() {
      var hw = mount.clientWidth || 0;
      if (hw <= 0) hw = 640;
      var w = Math.max(hw, 300);
      if (hw === lastHost && w === lastSvgW) return false;
      lastHost = hw;
      lastSvgW = w;
      svgW = w;
      plotW = svgW - L - R;
      plotH = Math.min(400, Math.max(120, plotW * (BY1 - BY0) / (BX1 - BX0)));
      svgH = Math.round(plotH + T + B);
      svg.setAttribute('width', svgW);
      svg.setAttribute('height', svgH);
      svg.setAttribute('viewBox', '0 0 ' + svgW + ' ' + svgH);
      root.style.width = '';
      plotWrap.style.width = (w > hw ? w + 'px' : '100%');
      clipRect.setAttribute('width', plotW);
      clipRect.setAttribute('height', plotH);
      return true;
    }

    /* ---- ticks ---- */
    function niceTicks(lo, hi, target) {
      var step = niceStep((hi - lo) / target);
      var first = Math.ceil(lo / step) * step;
      var out = [];
      for (var v = first, guard = 0; v <= hi + step * 0.001 && guard < 200; v += step, guard++) {
        out.push({ v: v, step: step });
      }
      return out;
    }

    function tickText(v, step) {
      var d = step >= 1 ? ((step % 1) ? 1 : 0) : step >= 0.1 ? 1 : 2;
      return fmtNum(v, d);
    }

    /* ---- band segment ---- */
    function interpAt(pts, f) {
      for (var i = 0; i < pts.length - 1; i++) {
        if (pts[i].f >= f && pts[i + 1].f <= f) {
          var t = (Math.log(pts[i].f) - Math.log(f)) / (Math.log(pts[i].f) - Math.log(pts[i + 1].f));
          return {
            f: f,
            re: pts[i].re + (pts[i + 1].re - pts[i].re) * t,
            nim: pts[i].nim + (pts[i + 1].nim - pts[i].nim) * t
          };
        }
      }
      return null;
    }

    function bandPoints() {
      var out = [];
      var a = interpAt(aged, 18);
      if (a) out.push(a);
      for (var i = 0; i < aged.length; i++) {
        if (aged[i].f <= 18 && aged[i].f >= 0.6) out.push(aged[i]);
      }
      var b = interpAt(aged, 0.6);
      if (b) out.push(b);
      return out;
    }

    /* ---- drawing ---- */
    function draw() {
      if (!plotW) return;
      var spanX = BX1 - BX0, spanY = BY1 - BY0;
      var k0 = Math.min(plotW / spanX, plotH / spanY);
      var k = k0 * cam.z;
      var visW = plotW / k, visH = plotH / k;
      var cx = spanX <= visW ? (BX0 + BX1) / 2 : clamp(cam.cx, BX0 + visW / 2, BX1 - visW / 2);
      var cy = spanY <= visH ? (BY0 + BY1) / 2 : clamp(cam.cy, BY0 + visH / 2, BY1 - visH / 2);
      cam.cx = cx;
      cam.cy = cy;
      view.k0 = k0;
      view.k = k;
      view.cx = cx;
      view.cy = cy;
      view.visW = visW;
      view.visH = visH;
      view.sx = function (x) { return L + plotW / 2 + (x - cx) * k; };
      view.sy = function (y) { return T + plotH / 2 - (y - cy) * k; };

      var x0 = cx - visW / 2, x1 = cx + visW / 2;
      var y0 = cy - visH / 2, y1 = cy + visH / 2;

      /* grid + ticks */
      while (gGrid.firstChild) gGrid.removeChild(gGrid.firstChild);
      var xTicks = niceTicks(x0, x1, 7);
      var yTicks = niceTicks(y0, y1, 6);
      var i, gx, gy;

      for (i = 0; i < xTicks.length; i++) {
        gx = view.sx(xTicks[i].v);
        svgEl('line', { 'class': 'bc-grid', x1: gx, x2: gx, y1: T, y2: T + plotH }, gGrid);
        svgText(gGrid, 'bc-tick', gx, T + plotH + 15, tickText(xTicks[i].v, xTicks[i].step), 'middle');
      }
      for (i = 0; i < yTicks.length; i++) {
        gy = view.sy(yTicks[i].v);
        svgEl('line', { 'class': 'bc-grid', x1: L, x2: L + plotW, y1: gy, y2: gy }, gGrid);
        svgText(gGrid, 'bc-tick', L - 9, gy + 3.5, tickText(yTicks[i].v, yTicks[i].step), 'end');
      }

      /* axes */
      var axX = clamp(view.sx(0), L, L + plotW);
      var axY = clamp(view.sy(0), T, T + plotH);
      svgEl('line', { 'class': 'bc-axis', x1: axX, x2: axX, y1: T, y2: T + plotH }, gGrid);
      svgEl('line', { 'class': 'bc-axis', x1: L, x2: L + plotW, y1: axY, y2: axY }, gGrid);

      /* origin marker */
      var ox = view.sx(0), oy = view.sy(0);
      if (ox >= L && ox <= L + plotW && oy >= T && oy <= T + plotH) {
        svgEl('circle', { 'class': 'bc-origin', cx: ox, cy: oy, r: 2.4 }, gGrid);
      }

      axisTitleX.setAttribute('x', L + plotW);
      axisTitleX.setAttribute('y', T + plotH + 33);
      axisTitleX.setAttribute('text-anchor', 'end');
      axisTitleX.textContent = copy.xTitle;
      axisTitleY.setAttribute('x', L);
      axisTitleY.setAttribute('y', T - 9);
      axisTitleY.setAttribute('text-anchor', 'start');
      axisTitleY.textContent = copy.yTitle;

      /* band ribbon (behind curves) */
      var bp = bandPoints();
      if (bp.length > 1) {
        var d = 'M' + view.sx(bp[0].re).toFixed(2) + ' ' + view.sy(bp[0].nim).toFixed(2);
        for (i = 1; i < bp.length; i++) {
          d += 'L' + view.sx(bp[i].re).toFixed(2) + ' ' + view.sy(bp[i].nim).toFixed(2);
        }
        bandPath.setAttribute('d', d);
        bandPath.style.display = '';
        var anchor = bp[0];
        for (i = 1; i < bp.length; i++) {
          if (bp[i].nim > anchor.nim) anchor = bp[i];
        }
        bandLabel.setAttribute('x', view.sx(anchor.re));
        bandLabel.setAttribute('y', view.sy(anchor.nim) - 29);
        bandLabel.textContent = copy.band;
        bandLabel.style.display = '';
      } else {
        bandPath.style.display = 'none';
        bandLabel.style.display = 'none';
      }

      /* curves */
      function pathFor(pts) {
        var s = 'M' + view.sx(pts[0].re).toFixed(2) + ' ' + view.sy(pts[0].nim).toFixed(2);
        for (var j = 1; j < pts.length; j++) {
          s += 'L' + view.sx(pts[j].re).toFixed(2) + ' ' + view.sy(pts[j].nim).toFixed(2);
        }
        return s;
      }
      pathBol.setAttribute('d', pathFor(series[0].pts));
      pathAged.setAttribute('d', pathFor(aged));
      pathBol.style.display = vis.bol ? '' : 'none';
      pathAged.style.display = vis.aged ? '' : 'none';

      renderMarker();
      if (hoverPos) doHover();
    }

    function scheduleDraw() {
      if (drawQueued) return;
      drawQueued = true;
      requestAnimationFrame(function () {
        drawQueued = false;
        draw();
      });
    }

    /* ---- zoom / pan ---- */
    function zoomAt(z2, sx, sy) {
      var z = clamp(z2, 0.5, 40);
      if (Math.abs(z - cam.z) < 0.0005) return;
      var kOld = view.k0 * cam.z;
      var kNew = view.k0 * z;
      var dx = (sx - L - plotW / 2) / kOld;
      var dy = (sy - T - plotH / 2) / kOld;
      var dataX = cam.cx + dx;
      var dataY = cam.cy - dy;
      cam.z = z;
      cam.cx = dataX - (sx - L - plotW / 2) / kNew;
      cam.cy = dataY + (sy - T - plotH / 2) / kNew;
      scheduleDraw();
    }
    function zoomCenter(f) { zoomAt(cam.z * f, L + plotW / 2, T + plotH / 2); }
    function resetView() {
      cam.z = 1;
      cam.cx = (BX0 + BX1) / 2;
      cam.cy = (BY0 + BY1) / 2;
      scheduleDraw();
    }

    /* ---- hover ---- */
    function nearestPoint(px, py) {
      var best = null, bestD = Infinity;
      for (var s = 0; s < series.length; s++) {
        var ser = series[s];
        if (!vis[ser.id]) continue;
        for (var i = 0; i < ser.pts.length; i++) {
          var dx = view.sx(ser.pts[i].re) - px;
          var dy = view.sy(ser.pts[i].nim) - py;
          var dd = dx * dx + dy * dy;
          if (dd < bestD) { bestD = dd; best = { ser: ser, p: ser.pts[i] }; }
        }
      }
      return best;
    }

    function hideHover() {
      hoverPos = null;
      gHover.setAttribute('visibility', 'hidden');
      tip.hidden = true;
    }

    function doHover() {
      if (!hoverPos) return;
      var hit = nearestPoint(hoverPos.px, hoverPos.py);
      if (!hit) { gHover.setAttribute('visibility', 'hidden'); tip.hidden = true; return; }
      var px = view.sx(hit.p.re), py = view.sy(hit.p.nim);
      hoverV.setAttribute('x1', px);
      hoverV.setAttribute('x2', px);
      hoverV.setAttribute('y1', T);
      hoverV.setAttribute('y2', T + plotH);
      hoverH.setAttribute('x1', L);
      hoverH.setAttribute('x2', L + plotW);
      hoverH.setAttribute('y1', py);
      hoverH.setAttribute('y2', py);
      hoverDot.setAttribute('cx', px);
      hoverDot.setAttribute('cy', py);
      gHover.setAttribute('visibility', 'visible');

      ttName.textContent = copy[hit.ser.key];
      ttDot.className = 'bc-tt-dot bc-tt-dot-' + hit.ser.id;
      ttVals.f.textContent = fmtFreq(hit.p.f);
      ttVals.re.textContent = fmtNum(hit.p.re, hit.p.re < 10 ? 2 : 1) + ' m\u03a9';
      ttVals.im.textContent = fmtNum(hit.p.nim, hit.p.nim < 10 ? 2 : 1) + ' m\u03a9';

      tip.hidden = false;
      var w = tip.offsetWidth || 120;
      var h = tip.offsetHeight || 70;
      var left = hoverPos.px + 14;
      if (left + w > svgW - 6) left = hoverPos.px - w - 14;
      if (left < 6) left = 6;
      var top = hoverPos.py - h - 12;
      if (top < 6) top = hoverPos.py + 18;
      if (top + h > svgH - 6) top = svgH - h - 6;
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    }

    function scheduleHover() {
      if (hoverQueued) return;
      hoverQueued = true;
      requestAnimationFrame(function () {
        hoverQueued = false;
        doHover();
      });
    }

    /* ---- pointer ---- */
    var pointers = {};
    var pinch = { d: 0, mx: 0, my: 0 };
    var dragging = false;

    function pdist(k1, k2) {
      var dx = k1.x - k2.x, dy = k1.y - k2.y;
      return Math.sqrt(dx * dx + dy * dy);
    }
    function keysOf(obj) { var a = []; for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) a.push(k); return a; }

    function localPoint(e) {
      var r = svg.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    svg.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var keys = keysOf(pointers);
      if (keys.length === 2) {
        pinch.d = pdist(pointers[keys[0]], pointers[keys[1]]);
        pinch.mx = (pointers[keys[0]].x + pointers[keys[1]].x) / 2;
        pinch.my = (pointers[keys[0]].y + pointers[keys[1]].y) / 2;
      }
      dragging = true;
      hideHover();
      svg.classList.add('is-dragging');
    });

    svg.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) {
        var lp = localPoint(e);
        if (lp.x >= L && lp.x <= L + plotW && lp.y >= T && lp.y <= T + plotH) {
          hoverPos = { px: lp.x, py: lp.y };
          scheduleHover();
        } else if (!dragging) {
          hideHover();
        }
        return;
      }
      var prev = pointers[e.pointerId];
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var keys = keysOf(pointers);

      if (keys.length === 2) {
        var d = pdist(pointers[keys[0]], pointers[keys[1]]);
        var mx = (pointers[keys[0]].x + pointers[keys[1]].x) / 2;
        var my = (pointers[keys[0]].y + pointers[keys[1]].y) / 2;
        if (pinch.d > 0 && d > 0) {
          var r0 = svg.getBoundingClientRect();
          zoomAt(cam.z * (d / pinch.d), mx - r0.left, my - r0.top);
          cam.cx -= (mx - pinch.mx) / (view.k0 * cam.z);
          cam.cy += (my - pinch.my) / (view.k0 * cam.z);
          scheduleDraw();
        }
        pinch.d = d; pinch.mx = mx; pinch.my = my;
        return;
      }

      if (keys.length === 1 && dragging) {
        var dx = e.clientX - prev.x;
        var dy = e.clientY - prev.y;
        cam.cx -= dx / (view.k0 * cam.z);
        cam.cy += dy / (view.k0 * cam.z);
        scheduleDraw();
      }
    });

    function endPointer(e) {
      if (pointers[e.pointerId]) delete pointers[e.pointerId];
      var keys = keysOf(pointers);
      if (keys.length < 2) pinch.d = 0;
      if (keys.length === 0) {
        dragging = false;
        svg.classList.remove('is-dragging');
      }
    }
    svg.addEventListener('pointerup', endPointer);
    svg.addEventListener('pointercancel', endPointer);
    svg.addEventListener('pointerleave', function () {
      if (!dragging) hideHover();
    });

    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var lp = localPoint(e);
      var unit = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? plotH : 1);
      var factor = Math.exp(-e.deltaY * unit * 0.0015);
      zoomAt(cam.z * factor, lp.x, lp.y);
    }, { passive: false });

    svg.addEventListener('dblclick', function (e) {
      e.preventDefault();
      resetView();
    });

    /* ---- keyboard ---- */
    svg.addEventListener('keydown', function (e) {
      var stepX = view.visW * 0.12, stepY = view.visH * 0.12;
      var handled = true;
      switch (e.key) {
        case 'ArrowLeft': cam.cx -= stepX; break;
        case 'ArrowRight': cam.cx += stepX; break;
        case 'ArrowUp': cam.cy += stepY; break;
        case 'ArrowDown': cam.cy -= stepY; break;
        case '+': case '=': zoomCenter(1.4); break;
        case '-': case '_': zoomCenter(1 / 1.4); break;
        case '0': resetView(); break;
        case ' ': if (!e.repeat) toggleSweep(); break;
        default: handled = false;
      }
      if (handled) {
        e.preventDefault();
        if (e.key !== ' ' && e.key !== '0') scheduleDraw();
      }
    });

    /* ---- controls ---- */
    btnIn.addEventListener('click', function () { zoomCenter(1.5); });
    btnOut.addEventListener('click', function () { zoomCenter(1 / 1.5); });
    btnReset.addEventListener('click', function () {
      stopSweep(true);
      resetView();
      hideHover();
    });
    btnPlay.addEventListener('click', function () { toggleSweep(); });

    /* ---- sweep ---- */
    function readoutAt(idx) {
      var idle = idx < 0 || idx >= aged.length;
      roIdle.hidden = !idle;
      roGrid.hidden = idle;
      if (idle) return;
      var p = aged[idx];
      roVals.f.textContent = fmtFreq(p.f);
      roVals.re.textContent = fmtNum(p.re, p.re < 10 ? 2 : 1) + ' m\u03a9';
      roVals.im.textContent = fmtNum(p.nim, p.nim < 10 ? 2 : 1) + ' m\u03a9';
      roVals.band.textContent = copy.bands[bandKey(p.f)];
    }

    function renderMarker() {
      if (sweep.idx < 0 || sweep.idx >= aged.length || !vis.aged) {
        markerDot.setAttribute('visibility', 'hidden');
        markerHalo.setAttribute('visibility', 'hidden');
        return;
      }
      var p = aged[sweep.idx];
      var px = view.sx(p.re), py = view.sy(p.nim);
      markerDot.setAttribute('cx', px);
      markerDot.setAttribute('cy', py);
      markerHalo.setAttribute('cx', px);
      markerHalo.setAttribute('cy', py);
      markerDot.setAttribute('visibility', 'visible');
      markerHalo.setAttribute('visibility', 'visible');
    }

    function setMode(mode) {
      sweep.mode = mode;
      if (mode === 'running') btnPlay.textContent = copy.pause;
      else if (mode === 'paused') btnPlay.textContent = copy.resume;
      else btnPlay.textContent = copy.play;
      btnPlay.setAttribute('aria-pressed', mode === 'idle' ? 'false' : 'true');
    }

    function tick(now) {
      if (sweep.mode !== 'running') return;
      var elapsed = sweep.offset + (now - sweep.t0);
      var frac = Math.min(1, elapsed / sweep.DUR);
      var idx = Math.round(frac * (aged.length - 1));
      sweep.idx = idx;
      renderMarker();
      if (now - sweep.lastText > 90 || frac >= 1) {
        sweep.lastText = now;
        readoutAt(idx);
      }
      if (frac < 1) {
        sweep.raf = requestAnimationFrame(tick);
      } else {
        sweep.offset = 0;
        setMode('idle');
      }
    }

    function startSweep() {
      if (!vis.aged) return;
      if (reduceMotion()) {
        sweep.idx = aged.length - 1;
        renderMarker();
        readoutAt(sweep.idx);
        setMode('idle');
        return;
      }
      sweep.offset = 0;
      sweep.t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      sweep.idx = 0;
      sweep.lastText = 0;
      setMode('running');
      renderMarker();
      readoutAt(0);
      sweep.raf = requestAnimationFrame(tick);
    }

    function pauseSweep() {
      if (sweep.mode !== 'running') return;
      sweep.offset += ((window.performance && performance.now) ? performance.now() : Date.now()) - sweep.t0;
      cancelAnimationFrame(sweep.raf);
      setMode('paused');
    }

    function resumeSweep() {
      if (sweep.mode !== 'paused') return;
      sweep.t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      setMode('running');
      sweep.lastText = 0;
      sweep.raf = requestAnimationFrame(tick);
    }

    function stopSweep(clear) {
      cancelAnimationFrame(sweep.raf);
      sweep.offset = 0;
      setMode('idle');
      if (clear) {
        sweep.idx = -1;
        renderMarker();
        readoutAt(-1);
      }
    }

    function toggleSweep() {
      if (sweep.mode === 'running') pauseSweep();
      else if (sweep.mode === 'paused') resumeSweep();
      else startSweep();
    }

    /* ---- labels / theme ---- */
    function updateLabels() {
      copy = tdict().nyq;
      series[0].labelEl.textContent = copy.legendBol;
      series[1].labelEl.textContent = copy.legendAged;
      series[0].chip.setAttribute('aria-label', copy.toggleBol);
      series[1].chip.setAttribute('aria-label', copy.toggleAged);
      btnIn.setAttribute('aria-label', copy.zoomIn);
      btnIn.setAttribute('title', copy.zoomIn);
      btnOut.setAttribute('aria-label', copy.zoomOut);
      btnOut.setAttribute('title', copy.zoomOut);
      btnReset.textContent = '\u27f2 ' + copy.resetShort;
      btnReset.setAttribute('aria-label', copy.reset);
      btnReset.setAttribute('title', copy.reset);
      btnPlay.textContent = sweep.mode === 'running' ? copy.pause : sweep.mode === 'paused' ? copy.resume : copy.play;
      hint.textContent = copy.hint;
      roIdle.textContent = copy.idle;
      for (var i = 0; i < roItems.length; i++) roItems[i].textContent = copy[roKeys[i][0]];
      ttDefs.forEach(function (d, ix) {
        var rows = tip.querySelectorAll('.bc-tt-k');
        if (rows[ix]) rows[ix].textContent = copy[d[0]];
      });
      svg.setAttribute('aria-label', copy.aria);
      readoutAt(sweep.idx);
      draw();
    }

    layout();
    draw();
    readoutAt(-1);

    /* ---- resize ---- */
    function onResize() {
      if (layout()) {
        scheduleDraw();
      }
    }
    window.addEventListener('resize', onResize);
    if (window.ResizeObserver) {
      try {
        var ro = new ResizeObserver(function () { onResize(); });
        ro.observe(mount);
      } catch (e) { /* ignore */ }
    }

    var api = {
      root: root,
      applyColors: function () { applyColors(root); },
      updateLabels: updateLabels,
      resize: onResize
    };
    charts.push(api);
    return api;
  }

  /* =========================== CHART 2: VCYCLE ========================= */

  function initVcycle(mount) {
    var copy = tdict().vc;
    var root = mk('div', 'bc bc-vcycle');
    mount.appendChild(root);
    applyColors(root);

    var HEAD = 192;
    var svgW = 0, svgH = HEAD, lastHost = -1, lastSvgW = -1;
    var MX = 10, GAP = 24, nodeY = 12, nodeH = 88, nodeW = 0, midY = nodeY + nodeH / 2;
    var NODE_PAD = 8;

    var head = mk('div', 'bc-head');
    var tools = mk('div', 'bc-tools');
    head.appendChild(tools);
    root.appendChild(head);

    function toolButton(label, aria, cls) {
      var b = mk('button', 'bc-btn' + (cls ? ' ' + cls : ''));
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-label', aria);
      b.setAttribute('title', aria);
      tools.appendChild(b);
      return b;
    }

    var btnPrev = toolButton('\u25c0', copy.prev, 'bc-icon');
    var btnNext = toolButton('\u25b6', copy.next, 'bc-icon');
    var btnReset = toolButton('\u27f2', copy.reset, 'bc-icon');
    var progress = mk('span', 'bc-vc-progress');
    progress.textContent = '1 / 4';
    progress.setAttribute('aria-live', 'off');
    tools.appendChild(progress);
    var btnPlay = mk('button', 'bc-btn bc-play');
    btnPlay.type = 'button';
    btnPlay.textContent = copy.play;
    tools.appendChild(btnPlay);

    var btnOut = mk('button', 'bc-btn bc-icon');
    btnOut.type = 'button';
    btnOut.textContent = '\u2212';
    btnOut.setAttribute('aria-label', copy.zoomOut);
    btnOut.setAttribute('title', copy.zoomOut);
    var btnIn = mk('button', 'bc-btn bc-icon');
    btnIn.type = 'button';
    btnIn.textContent = '+';
    btnIn.setAttribute('aria-label', copy.zoomIn);
    btnIn.setAttribute('title', copy.zoomIn);
    tools.appendChild(btnOut);
    tools.appendChild(btnIn);

    var plotWrap = mk('div', 'bc-plot');
    var svg = svgEl('svg', {
      'class': 'bc-svg bc-vc-svg',
      role: 'img',
      xmlns: SVGNS
    });
    svg.setAttribute('aria-label', copy.aria);
    plotWrap.appendChild(svg);
    root.appendChild(plotWrap);

    var panel = mk('div', 'bc-vc-panel');
    panel.setAttribute('aria-live', 'polite');
    var panelTitle = mk('strong', 'bc-vc-ptitle');
    var panelBody = mk('p', 'bc-vc-pbody');
    panel.appendChild(panelTitle);
    panel.appendChild(panelBody);
    root.appendChild(panel);

    var hint = mk('div', 'bc-hint');
    hint.textContent = copy.hint;
    root.appendChild(hint);

    var canvas = svgEl('g', { 'class': 'bc-vc-canvas' }, svg);
    var linksG = svgEl('g', { 'class': 'bc-vc-links' }, canvas);
    var nodesG = svgEl('g', { 'class': 'bc-vc-nodes' }, canvas);
    var budgetG = svgEl('g', { 'class': 'bc-vc-budget' }, canvas);
    var pulseG = svgEl('g', { 'class': 'bc-vc-pulse', visibility: 'hidden' }, canvas);
    var pulseHalo = svgEl('circle', { r: 8, 'class': 'bc-vc-pulse-halo' }, pulseG);
    var pulseDot = svgEl('circle', { r: 3.4, 'class': 'bc-vc-pulse-dot' }, pulseG);

    var nodes = [];
    var links = [];
    var step = 0;
    var playing = false, playTimer = 0, pulseRaf = 0, pulseToken = 0;

    var budgetRect = svgEl('rect', { rx: 3, 'class': 'bc-vc-budget-box' }, budgetG);
    var budgetTitle = svgText(budgetG, 'bc-vc-budget-title', 0, 0, copy.budget, 'middle', 9.2);
    var itemLines = copy.items.split(' \u00b7 ');
    var budgetItems1 = svgText(budgetG, 'bc-vc-budget-items', 0, 0, itemLines.slice(0, 2).join(' \u00b7 '), 'middle', 8.6);
    var budgetItems2 = svgText(budgetG, 'bc-vc-budget-items', 0, 0, itemLines.slice(2).join(' \u00b7 '), 'middle', 8.6);

    for (var i = 0; i < 4; i++) {
      var g = svgEl('g', { 'class': 'bc-vc-node', 'data-step': String(i) }, nodesG);
      var rect = svgEl('rect', { rx: 3, 'class': 'bc-vc-node-box' }, g);
      var num = svgText(g, 'bc-vc-num', 0, 0, String(i + 1), 'start', 9);
      var title = svgText(g, 'bc-vc-title', 0, 0, copy.nodes[i].title, 'middle', 9.6);
      var sub1 = svgText(g, 'bc-vc-sub', 0, 0, copy.nodes[i].sub[0], 'middle', 8);
      var sub2 = svgText(g, 'bc-vc-sub', 0, 0, copy.nodes[i].sub[1], 'middle', 8);
      nodes.push({ g: g, rect: rect, num: num, title: title, subs: [sub1, sub2] });
      (function (idx) {
        g.addEventListener('click', function () {
          if (suppressClick) return;
          stopPlay();
          setStep(idx, { pulse: true });
        });
      })(i);
    }

    for (var j = 0; j < 3; j++) {
      var lg = svgEl('g', { 'class': 'bc-vc-link' }, linksG);
      var line = svgEl('line', { 'class': 'bc-vc-link-line' }, lg);
      var chev = svgEl('path', { 'class': 'bc-vc-link-chev' }, lg);
      links.push({ g: lg, line: line, chev: chev });
    }

    function layout() {
      var hw = mount.clientWidth || 0;
      if (hw <= 0) hw = 640;
      var w = Math.max(hw, 620);
      if (hw === lastHost && w === lastSvgW) return false;
      lastHost = hw;
      lastSvgW = w;
      svgW = w;
      svgH = HEAD;
      nodeW = (svgW - 2 * MX - 3 * GAP) / 4;
      midY = nodeY + nodeH / 2;
      svg.setAttribute('width', svgW);
      svg.setAttribute('height', svgH);
      svg.setAttribute('viewBox', '0 0 ' + svgW + ' ' + svgH);
      root.style.width = '';
      plotWrap.style.width = (w > hw ? w + 'px' : '100%');

      for (var i = 0; i < 4; i++) {
        var x = MX + i * (nodeW + GAP);
        nodes[i].x = x;
        nodes[i].g.setAttribute('transform', '');
        nodes[i].rect.setAttribute('x', x);
        nodes[i].rect.setAttribute('y', nodeY);
        nodes[i].rect.setAttribute('width', nodeW);
        nodes[i].rect.setAttribute('height', nodeH);
        nodes[i].num.setAttribute('x', x + NODE_PAD);
        nodes[i].num.setAttribute('y', nodeY + 16);
        var cx = x + nodeW / 2;
        nodes[i].title.setAttribute('x', cx);
        nodes[i].title.setAttribute('y', nodeY + 34);
        nodes[i].subs[0].setAttribute('x', cx);
        nodes[i].subs[0].setAttribute('y', nodeY + 52);
        nodes[i].subs[1].setAttribute('x', cx);
        nodes[i].subs[1].setAttribute('y', nodeY + 66);
      }

      for (var j = 0; j < 3; j++) {
        var x0 = MX + j * (nodeW + GAP) + nodeW + 4;
        var x1 = MX + (j + 1) * (nodeW + GAP) - 6;
        links[j].line.setAttribute('x1', x0);
        links[j].line.setAttribute('x2', x1);
        links[j].line.setAttribute('y1', midY);
        links[j].line.setAttribute('y2', midY);
        links[j].chev.setAttribute('d', 'M' + (x1 - 4) + ' ' + (midY - 3.5) + 'L' + x1 + ' ' + midY + 'L' + (x1 - 4) + ' ' + (midY + 3.5));
      }

      budgetRect.setAttribute('x', MX);
      budgetRect.setAttribute('y', 114);
      budgetRect.setAttribute('width', svgW - 2 * MX);
      budgetRect.setAttribute('height', 62);
      budgetTitle.setAttribute('x', svgW / 2);
      budgetTitle.setAttribute('y', 133);
      budgetItems1.setAttribute('x', svgW / 2);
      budgetItems1.setAttribute('y', 151);
      budgetItems2.setAttribute('x', svgW / 2);
      budgetItems2.setAttribute('y', 165);
      clampCam();
      applyCam();
      return true;
    }

    /* ---- camera ---- */
    var cam = { z: 1, tx: 0, ty: 0 };

    function clampCam() {
      var mx = (cam.z - 1) * svgW / 2;
      var my = (cam.z - 1) * svgH / 2;
      cam.tx = clamp(cam.tx, -mx, mx);
      cam.ty = clamp(cam.ty, -my, my);
    }
    function applyCam() {
      var cx = svgW / 2, cy = svgH / 2;
      canvas.setAttribute('transform',
        'translate(' + cam.tx + ',' + cam.ty + ') translate(' + cx + ',' + cy + ') scale(' + cam.z + ') translate(' + (-cx) + ',' + (-cy) + ')');
    }
    function zoomAbout(z2, sx, sy) {
      var z = clamp(z2, 1, 3);
      if (Math.abs(z - cam.z) < 0.001) return;
      var cx = svgW / 2, cy = svgH / 2;
      var X = cx + (sx - cx - cam.tx) / cam.z;
      var Y = cy + (sy - cy - cam.ty) / cam.z;
      cam.z = z;
      cam.tx = sx - cx - (X - cx) * z;
      cam.ty = sy - cy - (Y - cy) * z;
      clampCam();
      applyCam();
    }
    function resetCam() {
      cam.z = 1; cam.tx = 0; cam.ty = 0;
      applyCam();
    }

    /* ---- steps ---- */
    function stopPlay() {
      playing = false;
      clearTimeout(playTimer);
      btnPlay.textContent = copy.play;
      btnPlay.setAttribute('aria-pressed', 'false');
    }

    function setStep(i, opts) {
      step = clamp(i, 0, 3);
      for (var n = 0; n < 4; n++) {
        nodes[n].g.classList.toggle('is-active', n === step);
        if (n < step) nodes[n].g.classList.add('is-done'); else nodes[n].g.classList.remove('is-done');
      }
      for (var l = 0; l < 3; l++) {
        links[l].g.classList.toggle('is-active', l === step - 1);
        links[l].g.classList.toggle('is-done', l < step - 1);
      }
      progress.textContent = (step + 1) + ' / 4';
      bringDetail();
      if (opts && opts.pulse && step > 0) pulseAlong(step - 1, step);
    }

    function bringDetail() {
      panelTitle.textContent = copy.nodes[step].title;
      panelBody.textContent = copy.nodes[step].detail;
      var sr = tdict().vc.stepOf.replace('{n}', String(step + 1)).replace('{t}', '4');
      progress.setAttribute('aria-label', sr);
    }

    function pulseAlong(a, b) {
      if (reduceMotion()) return;
      pulseToken++;
      var token = pulseToken;
      cancelAnimationFrame(pulseRaf);
      var x0 = nodes[a].x + nodeW + 4;
      var x1 = nodes[b].x - 8;
      var y = midY;
      pulseG.setAttribute('visibility', 'visible');
      var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      function frame(now) {
        if (token !== pulseToken) return;
        var t = Math.min(1, (now - t0) / 620);
        var e = t * t * (3 - 2 * t);
        var x = x0 + (x1 - x0) * e;
        pulseDot.setAttribute('cx', x);
        pulseDot.setAttribute('cy', y);
        pulseHalo.setAttribute('cx', x);
        pulseHalo.setAttribute('cy', y);
        if (t < 1) pulseRaf = requestAnimationFrame(frame);
        else pulseG.setAttribute('visibility', 'hidden');
      }
      pulseRaf = requestAnimationFrame(frame);
    }

    function stepOnce() {
      if (!playing) return;
      if (step >= 3) { stopPlay(); return; }
      setStep(step + 1, { pulse: true });
      playTimer = setTimeout(stepOnce, 1700);
    }

    btnPrev.addEventListener('click', function () { stopPlay(); setStep(step - 1); });
    btnNext.addEventListener('click', function () { stopPlay(); setStep(step + 1); });
    btnReset.addEventListener('click', function () {
      stopPlay();
      setStep(0);
      resetCam();
    });
    btnPlay.addEventListener('click', function () {
      if (playing) { stopPlay(); return; }
      playing = true;
      btnPlay.textContent = copy.pause;
      btnPlay.setAttribute('aria-pressed', 'true');
      if (step >= 3) setStep(0);
      playTimer = setTimeout(stepOnce, 500);
    });
    btnIn.addEventListener('click', function () { zoomAbout(cam.z * 1.35, svgW / 2, svgH / 2); });
    btnOut.addEventListener('click', function () { zoomAbout(cam.z / 1.35, svgW / 2, svgH / 2); });

    /* ---- pan / zoom on canvas ---- */
    var down = null, moved = false, suppressClick = false;

    svg.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      down = { x: e.clientX, y: e.clientY };
      moved = false;
    });
    svg.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - down.x;
      var dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      if (!moved) return;
      if (cam.z > 1) {
        cam.tx += dx;
        cam.ty += dy;
        clampCam();
        applyCam();
      }
      down = { x: e.clientX, y: e.clientY };
      svg.classList.add('is-dragging');
    });
    function vcUp() {
      down = null;
      suppressClick = moved;
      if (moved) setTimeout(function () { suppressClick = false; }, 60);
      svg.classList.remove('is-dragging');
    }
    svg.addEventListener('pointerup', vcUp);
    svg.addEventListener('pointercancel', vcUp);
    svg.addEventListener('pointerleave', function () {
      if (down) {
        down = null;
        svg.classList.remove('is-dragging');
      }
    });

    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = svg.getBoundingClientRect();
      var unit = e.deltaMode === 1 ? 16 : 1;
      zoomAbout(cam.z * Math.exp(-e.deltaY * unit * 0.0015), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });

    /* ---- labels / theme ---- */
    function updateLabels() {
      copy = tdict().vc;
      btnPrev.setAttribute('aria-label', copy.prev);
      btnPrev.setAttribute('title', copy.prev);
      btnNext.setAttribute('aria-label', copy.next);
      btnNext.setAttribute('title', copy.next);
      btnReset.setAttribute('aria-label', copy.reset);
      btnReset.setAttribute('title', copy.reset);
      btnIn.setAttribute('aria-label', copy.zoomIn);
      btnIn.setAttribute('title', copy.zoomIn);
      btnOut.setAttribute('aria-label', copy.zoomOut);
      btnOut.setAttribute('title', copy.zoomOut);
      btnPlay.textContent = playing ? copy.pause : copy.play;
      hint.textContent = copy.hint;
      svg.setAttribute('aria-label', copy.aria);
      for (var i = 0; i < 4; i++) {
        nodes[i].title.textContent = copy.nodes[i].title;
        nodes[i].subs[0].textContent = copy.nodes[i].sub[0];
        nodes[i].subs[1].textContent = copy.nodes[i].sub[1];
      }
      budgetTitle.textContent = copy.budget;
      var lines = copy.items.split(' \u00b7 ');
      budgetItems1.textContent = lines.slice(0, 2).join(' \u00b7 ');
      budgetItems2.textContent = lines.slice(2).join(' \u00b7 ');
      bringDetail();
    }

    layout();
    setStep(0);

    function onResize() {
      if (layout()) applyCam();
    }
    window.addEventListener('resize', onResize);
    if (window.ResizeObserver) {
      try {
        var ro = new ResizeObserver(function () { onResize(); });
        ro.observe(mount);
      } catch (e) { /* ignore */ }
    }

    var api = {
      root: root,
      applyColors: function () { applyColors(root); },
      updateLabels: updateLabels,
      resize: onResize
    };
    charts.push(api);
    return api;
  }

  /* ============================== bootstrap ============================ */

  function init() {
    if (typeof document === 'undefined') return;
    var mounts = document.querySelectorAll('[data-chart]');
    for (var i = 0; i < mounts.length; i++) {
      var host = mounts[i];
      if (host.getAttribute('data-bc-ready') === '1') continue;
      var kind = host.getAttribute('data-chart');
      if (kind !== 'nyquist' && kind !== 'vcycle') continue;
      host.setAttribute('data-bc-ready', '1');
      try {
        if (kind === 'nyquist') initNyquist(host);
        else initVcycle(host);
      } catch (err) {
        host.removeAttribute('data-bc-ready');
        if (window.console && console.warn) console.warn('BlogCharts:', err);
      }
    }
    watch();
  }

  var watching = false;
  var lastLang = null;

  function watch() {
    if (watching || !window.MutationObserver) { lastLang = getLang(); return; }
    watching = true;
    lastLang = getLang();
    try {
      var mo = new MutationObserver(function () {
        var lang = getLang();
        var langChanged = lang !== lastLang;
        lastLang = lang;
        for (var i = 0; i < charts.length; i++) {
          try {
            charts[i].applyColors();
            if (langChanged) charts[i].updateLabels();
          } catch (e) { /* keep the other charts alive */ }
        }
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'lang'] });
    } catch (e) { /* ignore */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.BlogCharts = { version: VERSION, init: init, charts: charts };
})();
