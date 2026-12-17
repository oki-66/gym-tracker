/* UI-Kern: Helfer, Diagramme, Körperkarte, Home, Verlauf, Einstellungen, Sheets */
(function (root) {
  'use strict';
  var D = root.GymData, E = root.Engine;
  var UI = root.UI = { acts: {}, ins: {}, V: { tab: 'home', win: 7, histFilter: 'all', histMax: 40 } };
  var MU = UI.MU = {}; D.MUSCLES.forEach(function (m) { MU[m.k] = m; });
  var WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  var MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- Helfer ---------- */
  var esc = UI.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  UI.fmt = function (n, d) { if (n == null || isNaN(n)) return '–'; d = d == null ? 1 : d; return String(+(+n).toFixed(d)).replace('.', ','); };
  UI.num = function (s) { var x = parseFloat(String(s == null ? '' : s).replace(',', '.')); return isNaN(x) ? 0 : x; };
  UI.today = function () { return E.ymd(new Date()); };
  UI.fdate = function (s) { var d = new Date(s + 'T12:00:00'); return WD[d.getDay()] + ', ' + pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.'; };
  UI.fdateY = function (s) { return UI.fdate(s) + s.slice(0, 4); };
  UI.dmy = function (t) { var d = new Date(t); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + String(d.getFullYear()).slice(2); };
  UI.uid = function () { return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); };
  UI.state = function () { return root.Store.state; };
  UI.exMap = function () { return E.mapEx(UI.state().customEx); };
  var EXTRA = { restSec: 150, sound: 1 };
  UI.settings = function () { var o = {}, s = UI.state().settings, k; for (k in E.DEFAULTS) o[k] = s[k] !== undefined ? s[k] : E.DEFAULTS[k]; for (k in EXTRA) o[k] = s[k] !== undefined ? s[k] : EXTRA[k]; return o; };
  UI.save = function () { root.Store.save(); };
  UI.TYPE = {
    push: { n: 'Push', t: 'Push', c: 'var(--push)' }, pull: { n: 'Pull', t: 'Pull', c: 'var(--pull)' }, legs: { n: 'Beine', t: 'Beine', c: 'var(--legs)' },
    run: { n: 'Lauf', t: 'Lauf', c: 'var(--run)' }, boulder: { n: 'Bouldern', t: 'Bould.', c: 'var(--boulder)' },
    rest: { n: 'Ruhetag', t: '–', c: 'var(--s2)' }, done: { n: 'Erledigt', t: '✓', c: 'var(--run)' }, kraft: { n: 'Kraft', t: 'Kraft', c: 'var(--push)' }
  };
  var ICON = {
    gear: '<path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    home: '<circle cx="12" cy="5" r="2.5"/><path d="M5 10l7-1 7 1M9 10v11M15 10v11"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    chart: '<path d="M4 18l5-6 4 3 7-9"/>', list: '<path d="M5 7h14M5 12h14M5 17h9"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  UI.icon = function (n, sz, sw) { return '<svg width="' + (sz || 24) + '" height="' + (sz || 24) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; };

  /* ---------- Sheets, Toast ---------- */
  UI.openSheet = function (html) {
    var L = document.getElementById('layer');
    L.innerHTML = '<div class="backdrop" data-act="closeSheet" data-bd="1"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div></div>';
  };
  UI.closeSheet = function () { document.getElementById('layer').innerHTML = ''; };
  UI.toast = function (msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  };

  /* ---------- Diagramme ---------- */
  UI.lineChart = function (pts, o) {
    o = o || {};
    if (!pts.length) return '<div class="mut small" style="padding:36px 0;text-align:center">Noch keine Daten im Zeitraum</div>';
    var W = 350, H = o.h || 210, l = 42, r = 10, t = 14, b = 26;
    var ys = pts.map(function (p) { return p.y; }), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    if (lo === hi) { lo -= 1; hi += 1; } var pd = (hi - lo) * .15; lo -= pd; hi += pd;
    var t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    function X(v) { return t1 === t0 ? (l + W - r) / 2 : l + (v - t0) / (t1 - t0) * (W - l - r); }
    function Y(v) { return t + (1 - (v - lo) / (hi - lo)) * (H - t - b); }
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Diagramm') + '">';
    for (var i = 0; i < 4; i++) {
      var v = lo + (hi - lo) * i / 3, y = Y(v);
      s += '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#2A2E34"/><text x="' + (l - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" fill="#A4A9B1" font-size="11">' + UI.fmt(v, o.dec == null ? 1 : o.dec) + '</text>';
    }
    s += '<path d="' + pts.map(function (p, k) { return (k ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.y).toFixed(1); }).join(' ') + '" fill="none" stroke="' + (o.color || '#FF7A45') + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
    var mi = ys.indexOf(Math.max.apply(null, ys));
    pts.forEach(function (p, k) {
      var last = k === pts.length - 1;
      s += '<circle cx="' + X(p.t).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (last ? 5.5 : pts.length > 60 ? 2 : 3.2) + '" fill="' + (last ? '#FFC09E' : (o.color || '#FF7A45')) + '" stroke="#15171A" stroke-width="2"/>';
    });
    if (o.markMax !== false && pts.length > 2) s += '<circle cx="' + X(pts[mi].t).toFixed(1) + '" cy="' + Y(pts[mi].y).toFixed(1) + '" r="8" fill="none" stroke="#FFC09E" stroke-width="1.5"/>';
    s += '<text x="' + l + '" y="' + (H - 6) + '" fill="#A4A9B1" font-size="11">' + UI.dmy(t0) + '</text><text x="' + (W - r) + '" y="' + (H - 6) + '" text-anchor="end" fill="#A4A9B1" font-size="11">' + UI.dmy(t1) + '</text></svg>';
    return s;
  };
  UI.bars = function (vals, o) {
    o = o || {};
    var W = 350, H = o.h || 130, bt = 16, bb = 18, n = vals.length, gap = 4, bw = (W - (n - 1) * gap) / n, mx = Math.max.apply(null, vals.concat([o.min || 1]));
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Balkendiagramm') + '">';
    vals.forEach(function (v, i) {
      var h = v / mx * (H - bt - bb), x = i * (bw + gap), y = H - bb - h;
      s += '<rect x="' + x.toFixed(1) + '" y="' + (v > 0 ? y.toFixed(1) : H - bb - 2) + '" width="' + bw.toFixed(1) + '" height="' + (v > 0 ? h.toFixed(1) : 2) + '" rx="3" fill="' + (v > 0 ? (o.color || '#FF7A45') : '#2A2E34') + '"/>';
      if (v > 0 && n <= 16) s += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" fill="#A4A9B1" font-size="10">' + UI.fmt(v, o.dec == null ? 0 : o.dec) + '</text>';
      if (o.labels && o.labels[i] != null) s += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle" fill="#A4A9B1" font-size="9">' + o.labels[i] + '</text>';
    });
    return s + '</svg>';
  };
  UI.stacked = function (series, colors, o) {   // series: [[...pro Woche], ...]
    o = o || {};
    var W = 350, H = o.h || 150, bt = 6, bb = 18, n = series[0].length, gap = 3, bw = (W - (n - 1) * gap) / n;
    var tot = series[0].map(function (_, i) { return series.reduce(function (a, s) { return a + s[i]; }, 0); }), mx = Math.max.apply(null, tot.concat([1]));
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Gestapeltes Balkendiagramm') + '">';
    for (var i = 0; i < n; i++) {
      var y = H - bb, x = i * (bw + gap);
      series.forEach(function (ser, k) { var h = ser[i] / mx * (H - bt - bb); y -= h; if (h > 0.3) s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + colors[k] + '"/>'; });
      if (o.labels && o.labels[i] != null) s += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle" fill="#A4A9B1" font-size="9">' + o.labels[i] + '</text>';
    }
    return s + '</svg>';
  };
  UI.spark = function (vals, w, h) {
    w = w || 84; h = h || 26; var n = vals.length, mx = Math.max.apply(null, vals.concat([1])), gap = 2, bw = (w - (n - 1) * gap) / n;
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + vals.map(function (v, i) {
      var bh = Math.max(1.5, v / mx * (h - 2)); return '<rect x="' + (i * (bw + gap)).toFixed(1) + '" y="' + (h - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="1.5" fill="' + (v > 0 ? '#FF7A45' : '#2A2E34') + '"/>';
    }).join('') + '</svg>';
  };

  /* ---------- Körperkarte ---------- */
  var LV = UI.LV = ['#2A2E34', '#7B4630', '#B9582F', '#FF7A45', '#FFC09E'];
  var SIL = '<g fill="#1B1E22"><ellipse cx="100" cy="26" rx="14" ry="17"/><path d="M93 40H107V62H93Z"/><path d="M64 72Q100 60 136 72C140 100 132 130 128 158L126 178Q100 186 74 178L72 158C68 130 60 100 64 72Z"/><circle cx="42" cy="198" r="7"/><circle cx="158" cy="198" r="7"/><ellipse cx="84" cy="358" rx="12" ry="6"/><ellipse cx="116" cy="358" rx="12" ry="6"/></g>' +
    '<g fill="none" stroke="#1B1E22" stroke-linecap="round"><line x1="56" y1="84" x2="48" y2="132" stroke-width="20"/><line x1="144" y1="84" x2="152" y2="132" stroke-width="20"/><line x1="48" y1="138" x2="43" y2="190" stroke-width="16"/><line x1="152" y1="138" x2="157" y2="190" stroke-width="16"/><line x1="85" y1="172" x2="85" y2="258" stroke-width="28"/><line x1="115" y1="172" x2="115" y2="258" stroke-width="28"/><line x1="84" y1="270" x2="84" y2="346" stroke-width="20"/><line x1="116" y1="270" x2="116" y2="346" stroke-width="20"/></g>';
  var FRONT = [
    ['schulter', 'ellipse', 'cx="58" cy="80" rx="11" ry="12"'], ['schulter', 'ellipse', 'cx="142" cy="80" rx="11" ry="12"'],
    ['brust', 'ellipse', 'cx="83" cy="92" rx="16" ry="13" transform="rotate(-10 83 92)"'], ['brust', 'ellipse', 'cx="117" cy="92" rx="16" ry="13" transform="rotate(10 117 92)"'],
    ['bizeps', 'ellipse', 'cx="52" cy="108" rx="8" ry="18" transform="rotate(9 52 108)"'], ['bizeps', 'ellipse', 'cx="148" cy="108" rx="8" ry="18" transform="rotate(-9 148 108)"'],
    ['unterarm', 'ellipse', 'cx="45" cy="164" rx="7" ry="22" transform="rotate(6 45 164)"'], ['unterarm', 'ellipse', 'cx="155" cy="164" rx="7" ry="22" transform="rotate(-6 155 164)"'],
    ['bauch', 'rect', 'x="87" y="108" width="26" height="48" rx="9"'], ['bauch', 'ellipse', 'cx="74" cy="132" rx="6" ry="20"'], ['bauch', 'ellipse', 'cx="126" cy="132" rx="6" ry="20"'],
    ['quad', 'ellipse', 'cx="84" cy="214" rx="12" ry="40"'], ['quad', 'ellipse', 'cx="116" cy="214" rx="12" ry="40"'],
    ['adduktor', 'ellipse', 'cx="97.5" cy="208" rx="3.5" ry="26"'], ['adduktor', 'ellipse', 'cx="102.5" cy="208" rx="3.5" ry="26"'],
    ['waden', 'ellipse', 'cx="84" cy="306" rx="8.5" ry="30"'], ['waden', 'ellipse', 'cx="116" cy="306" rx="8.5" ry="30"']
  ];
  var BACK = [
    ['lat', 'path', 'd="M92 100L76 92C66 106 68 132 82 152L92 148Z"'], ['lat', 'path', 'd="M108 100L124 92C134 106 132 132 118 152L108 148Z"'],
    ['ruecken', 'polygon', 'points="100,58 80,68 84,88 100,98 116,88 120,68"'], ['ruecken', 'ellipse', 'cx="100" cy="111" rx="10" ry="11"'],
    ['uruecken', 'rect', 'x="92" y="126" width="16" height="30" rx="6"'],
    ['hschulter', 'ellipse', 'cx="58" cy="80" rx="11" ry="12"'], ['hschulter', 'ellipse', 'cx="142" cy="80" rx="11" ry="12"'],
    ['trizeps', 'ellipse', 'cx="52" cy="108" rx="8" ry="18" transform="rotate(9 52 108)"'], ['trizeps', 'ellipse', 'cx="148" cy="108" rx="8" ry="18" transform="rotate(-9 148 108)"'],
    ['unterarm', 'ellipse', 'cx="45" cy="164" rx="7" ry="22" transform="rotate(6 45 164)"'], ['unterarm', 'ellipse', 'cx="155" cy="164" rx="7" ry="22" transform="rotate(-6 155 164)"'],
    ['glutes', 'ellipse', 'cx="87" cy="174" rx="14" ry="13"'], ['glutes', 'ellipse', 'cx="113" cy="174" rx="14" ry="13"'],
    ['ham', 'ellipse', 'cx="85" cy="224" rx="12" ry="34"'], ['ham', 'ellipse', 'cx="115" cy="224" rx="12" ry="34"'],
    ['waden', 'ellipse', 'cx="84" cy="304" rx="9.5" ry="28"'], ['waden', 'ellipse', 'cx="116" cy="304" rx="9.5" ry="28"']
  ];
  UI.bodyMap = function (styleFn) {      // styleFn(k) -> {f, s}
    function fig(list, cap) {
      var s = '<figure><svg viewBox="0 0 200 372" role="img" aria-label="Körper von ' + (cap === 'VORNE' ? 'vorn' : 'hinten') + ', Muskelgruppen nach Trainingsstand eingefärbt">' + SIL + '<g stroke-width="1.6" stroke-linejoin="round">';
      list.forEach(function (m) { var c = styleFn(m[0]); s += '<' + m[1] + ' class="mu" data-act="muscle" data-m="' + m[0] + '" ' + m[2] + ' fill="' + c.f + '" stroke="' + c.s + '"/>'; });
      return s + '</g></svg><figcaption>' + cap + '</figcaption></figure>';
    }
    return '<div class="bodies">' + fig(FRONT, 'VORNE') + fig(BACK, 'HINTEN') + '</div>';
  };
  UI.lvSets = function (sets) { return sets <= 0 ? 0 : sets <= 3 ? 1 : sets <= 8 ? 2 : sets <= 14 ? 3 : 4; };
  UI.style = function (lv) { return { f: LV[lv], s: lv === 0 ? '#6FA3FF' : '#0C0D0F' }; };
  UI.legend = function (left, a, b) {
    return '<div class="legend"><span><span class="sw" style="background:#2A2E34;border:1.6px solid #6FA3FF"></span> ' + left + '</span><span>' + a + ' ' +
      LV.slice(1).map(function (c) { return '<span class="sw" style="background:' + c + '"></span>'; }).join(' ') + ' ' + b + '</span></div>';
  };

  /* ---------- HOME ---------- */
  function typeTag(t, label) { return '<span class="t' + (t === 'rest' ? ' rest' : t === 'done' ? ' done' : '') + '" style="' + (t === 'rest' || t === 'done' ? '' : 'background:' + UI.TYPE[t].c) + '">' + (label || UI.TYPE[t].t) + '</span>'; }
  UI.views = UI.views || {};
  UI.views.home = function () {
    var S = UI.state(), now = Date.now(), ex = UI.exMap(), st = UI.settings(), V = UI.V;
    var rec = E.recommend(S.sessions, now, st, ex), t = rec.today, plan = rec.plan, h = '';
    h += '<div class="top"><div><h1>Heute</h1><div class="sub">' + UI.fdateY(UI.today()) + ' · ' + S.sessions.length + ' Einheiten erfasst</div></div><button class="icon-btn" data-act="settings" aria-label="Einstellungen">' + UI.icon('gear') + '</button></div><div class="stack">';
    // Empfehlungskarte
    var p0 = plan[0];
    if (p0.type === 'done') {
      var nxt = plan[1];
      h += '<section class="card rec"><div class="lbl">Heute</div><div class="big" style="margin-top:6px">Erledigt</div><div class="sub">' +
        p0.done.map(function (d) { return UI.TYPE[d] ? UI.TYPE[d].n : d; }).join(' + ') + ' · gut gemacht.</div>' +
        (nxt ? '<div class="hr" style="margin:12px 0"></div><div class="lbl">Morgen</div><div style="margin-top:4px;font-size:17px;font-weight:700">' + UI.TYPE[nxt.type].n + '</div><div class="sub">' + esc(nxt.why || '') + '</div>' : '') + '</section>';
    } else if (t.type === 'rest') {
      h += '<section class="card rec"><div class="lbl">Heute empfohlen</div><div class="big" style="margin-top:6px">Ruhetag</div><div class="sub">Wochenziele erreicht oder Muskeln noch nicht erholt. Du kannst trotzdem trainieren.</div><div style="margin-top:14px"><button class="btn block" data-act="goLog">Trotzdem eintragen</button></div></section>';
    } else {
      var alts = t.alts.filter(function (a) { return a.type !== t.type; }).slice(0, 3);
      h += '<section class="card rec"><div class="lbl">Heute empfohlen</div><div class="row between" style="margin-top:6px"><div class="big" style="color:' + UI.TYPE[t.type].c + '">' + UI.TYPE[t.type].n + '</div></div>' +
        '<ul class="reasons">' + t.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
        (t.tips && t.tips.length ? '<div class="tipbox" style="margin-top:12px"><b>Tipp:</b> ' + esc(t.tips[0]) + '</div>' : '') +
        '<div style="margin-top:14px"><button class="btn primary block" data-act="start" data-type="' + t.type + '">' + UI.TYPE[t.type].n + ' starten</button></div>' +
        (alts.length ? '<div class="small mut" style="margin:12px 0 6px">Alternativ</div><div class="chips">' + alts.map(function (a) { return '<button class="chip" data-act="start" data-type="' + a.type + '"><span class="dot" style="background:' + UI.TYPE[a.type].c + '"></span>' + UI.TYPE[a.type].n + '</button>'; }).join('') + '</div>' : '') + '</section>';
    }
    // Wochenleiste
    h += '<section><div class="row between" style="margin-bottom:8px"><h2>Nächste 7 Tage</h2><span class="small mut">Tippen für Begründung</span></div><div class="week">';
    plan.forEach(function (p, i) {
      var d = new Date(p.date + 'T12:00:00');
      h += '<button class="day' + (i === 0 ? ' today' : '') + '" data-act="dayWhy" data-i="' + i + '" aria-label="' + WD[d.getDay()] + ' ' + d.getDate() + '.: ' + UI.TYPE[p.type].n + '"><span class="w">' + WD[d.getDay()] + '</span>' + typeTag(p.type) + '<span class="d">' + d.getDate() + '.</span></button>';
    });
    h += '</div></section>';
    // Wochenziele
    var w = rec.week;
    h += '<div class="chips"><span class="pill"><span class="dot" style="background:var(--push)"></span>Kraft ' + w.k7 + '/' + w.G + '</span><span class="pill"><span class="dot" style="background:var(--run)"></span>Lauf ' + w.r7 + (w.R ? '/' + w.R : '') + '</span><span class="pill"><span class="dot" style="background:var(--boulder)"></span>Bouldern ' + w.b7 + '</span>' + (function () { var m = 0, lim = now - 7 * 864e5; S.sessions.forEach(function (x) { if (E.tsOf(x) >= lim && E.tsOf(x) <= now) m += UI.timeSum(x); }); return m > 0 ? '<span class="pill"><span class="dot" style="background:var(--mut)"></span>Zeit ' + UI.fmtMin(m) + '</span>' : ''; })() + '<span class="small mut" style="align-self:center">letzte 7 Tage</span></div>';
    // Körperkarte
    var ms = E.muscleStats(S.sessions, now, ex, V.win), miss = [], done = [];
    D.MUSCLES.forEach(function (m) {
      var x = ms[m.k]; if (x.sets <= 0.01) miss.push({ m: m, x: x }); else done.push({ m: m, x: x });
    });
    miss.sort(function (a, b) { return b.x.hours - a.x.hours; }); done.sort(function (a, b) { return b.x.sets - a.x.sets; });
    h += '<section class="card"><div class="seg" role="group" aria-label="Zeitraum">' + [7, 14, 30].map(function (n) { return '<button class="' + (V.win === n ? 'on' : '') + '" data-act="win" data-n="' + n + '" aria-pressed="' + (V.win === n) + '">' + n + ' Tage</button>'; }).join('') + '</div>' +
      '<div style="margin:12px 0 6px">' + UI.bodyMap(function (k) { return UI.style(UI.lvSets(ms[k].sets)); }) + '</div>' + UI.legend('nicht trainiert', 'wenig', 'viel') + '</section>';
    if (miss.length) {
      h += '<section><h2 style="margin-bottom:10px">Fehlt im Zeitraum</h2><div class="mgrid">' + miss.map(function (o) {
        var days = o.x.hours === Infinity ? null : Math.floor(o.x.hours / 24);
        return '<button class="mtile" data-act="muscle" data-m="' + o.m.k + '"><b>' + o.m.n + '</b><span>' + (days === null ? 'noch nie geloggt' : 'seit ' + days + ' Tagen') + '</span></button>';
      }).join('') + '</div></section>';
    }
    if (done.length) {
      h += '<section><h2 style="margin-bottom:10px">Trainiert</h2><div class="chips">' + done.map(function (o) {
        return '<button class="pill" data-act="muscle" data-m="' + o.m.k + '" style="min-height:40px"><span class="dot" style="background:' + LV[UI.lvSets(o.x.sets)] + '"></span>' + o.m.n + ' · ' + UI.fmt(o.x.sets, 0) + ' Sätze</button>';
      }).join('') + '</div></section>';
    }
    // Backup-Hinweis
    var own = S.sessions.filter(function (s) { return s.src !== 'import'; }).length, lb = S.lastBackup;
    if (own >= 3 && (!lb || Date.now() - lb > 14 * 864e5)) {
      h += '<div class="tipbox"><b>Backup:</b> ' + (lb ? 'Letzte Sicherung vor ' + Math.floor((Date.now() - lb) / 864e5) + ' Tagen.' : 'Noch keine Sicherung.') + ' Deine Daten liegen nur auf diesem Gerät.<div style="margin-top:10px"><button class="btn sm" data-act="exportData">Jetzt sichern</button></div></div>';
    }
    return h + '</div>';
  };
  UI.acts.win = function (el) { UI.V.win = +el.dataset.n; UI.render(); };
  UI.acts.goLog = function () { UI.go('log'); };
  UI.acts.dayWhy = function (el) {
    var rec = E.recommend(UI.state().sessions, Date.now(), UI.settings(), UI.exMap()), p = rec.plan[+el.dataset.i], d = new Date(p.date + 'T12:00:00');
    var body = p.type === 'rest' ? '<p class="mut">' + esc(p.why || 'Ruhe') + '</p>' : p.type === 'done' ? '<p class="mut">Heute bereits trainiert.</p>' :
      '<ul class="reasons">' + (p.reasons || []).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>';
    UI.openSheet('<div><div class="lbl">' + UI.fdate(p.date) + '</div><h2 style="margin-top:6px;font-size:26px;color:' + UI.TYPE[p.type].c + '">' + UI.TYPE[p.type].n + '</h2></div>' + body +
      '<p class="small mut" style="margin:0">Der Plan wird neu berechnet, sobald du trainierst. Er geht davon aus, dass du an den Tagen davor wie empfohlen trainierst.</p>' +
      (p.type !== 'rest' && p.type !== 'done' && i0(el) ? '<button class="btn primary block" data-act="start" data-type="' + p.type + '">' + UI.TYPE[p.type].n + ' starten</button>' : '') + '<button class="btn block" data-act="closeSheet">Schließen</button>');
  };
  function i0(el) { return +el.dataset.i === 0; }

  /* ---------- Muskel-Detail ---------- */
  UI.acts.muscle = function (el) {
    var k = el.dataset.m, M = MU[k], S = UI.state(), ex = UI.exMap(), now = Date.now();
    var s7 = E.muscleStats(S.sessions, now, ex, 7)[k], s30 = E.muscleStats(S.sessions, now, ex, 30)[k], s90 = E.muscleStats(S.sessions, now, ex, 90)[k];
    var wk = E.weeklySeries(S.sessions, ex, 12, now).per[k];
    // Übungen für diese Muskelgruppe: gemacht (Statistik) und noch nicht gemacht
    var st = {};
    S.sessions.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (s) {
      if (s.type !== 'kraft') return;
      (s.exercises || []).forEach(function (e) {
        var d = ex[e.ex]; if (!d || !(d.mu[k] >= .3)) return;
        var work = (e.sets || []).filter(function (x) { return !x.w && x.reps > 0; }); if (!work.length) return;
        var o = st[e.ex] = st[e.ex] || { n: 0, sess: 0, last: '', lastKg: 0, lastReps: 0, recent: 0 };
        o.sess++; o.n += work.length; o.last = s.date;
        var best = work.reduce(function (a, b) { return b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a; });
        o.lastKg = best.kg; o.lastReps = best.l != null ? Math.min(best.l, best.r) : best.reps;
        if (E.tsOf(s) > now - 90 * 864e5) o.recent += work.length;
      });
    });
    var all = Object.keys(ex).filter(function (id) { return ex[id].mu[k] >= .3; }).sort(function (a, b) { return ex[b].mu[k] - ex[a].mu[k]; });
    var did = all.filter(function (id) { return st[id]; }).sort(function (a, b) { return st[b].recent - st[a].recent || (st[b].last > st[a].last ? 1 : -1); });
    var todo = all.filter(function (id) { return !st[id]; });
    function role(id) { return ex[id].mu[k] >= .9 ? 'Haupt' : 'Neben'; }
    var hrs = s7.hours, rec = hrs === Infinity ? 'nie' : hrs >= M.rest ? 'erholt' : 'zu ' + Math.round(hrs / M.rest * 100) + ' % erholt';
    var h = '<div class="row between"><div><div class="lbl">Muskelgruppe</div><h2 style="font-size:26px;margin-top:4px">' + M.n + '</h2><div class="sub">' + (hrs === Infinity ? 'Noch nie geloggt' : 'Zuletzt ' + UI.fdate(s7.lastDate) + ' · ' + rec) + '</div></div><button class="icon-btn" data-act="closeSheet" aria-label="Schließen">' + UI.icon('x') + '</button></div>' +
      '<div class="stats"><div class="stat"><span>7 Tage</span><b>' + UI.fmt(s7.sets, 0) + '</b></div><div class="stat"><span>30 Tage</span><b>' + UI.fmt(s30.sets, 0) + '</b></div><div class="stat"><span>90 Tage</span><b>' + UI.fmt(s90.sets, 0) + '</b></div></div>' +
      '<div><div class="lbl" style="margin-bottom:6px">Sätze pro Woche (12 Wochen, Ziel ' + M.target + ')</div>' + UI.bars(wk, { h: 110 }) + '</div>';
    h += '<div><div class="lbl" style="margin-bottom:4px">Das hast du gemacht (' + did.length + ')</div>' + (did.length ? did.map(function (id) {
      var o = st[id];
      return '<div class="row between" style="padding:9px 0;border-top:1px solid var(--s3);gap:10px"><div style="min-width:0"><div style="font-weight:600">' + esc(ex[id].n) + ' <span class="small mut" style="font-weight:400">· ' + role(id) + '</span></div><div class="small mut">' + o.sess + '× · zuletzt ' + UI.dmy(new Date(o.last + 'T12:00:00').getTime()) + ' · ' + UI.fmt(o.lastKg, 1) + ' kg × ' + o.lastReps + '</div></div><div class="small mut" style="text-align:right;flex:none">' + o.recent + ' Sätze<br>90 Tage</div></div>';
    }).join('') : '<div class="mut small" style="padding:8px 0">Noch keine Übung dafür geloggt.</div>') + '</div>';
    if (todo.length) h += '<div><div class="lbl" style="margin-bottom:4px">Weitere Übungen dafür (noch nicht gemacht)</div>' + todo.map(function (id) {
      return '<div class="row between" style="padding:9px 0;border-top:1px solid var(--s3)"><span>' + esc(ex[id].n) + '</span><span class="small mut">' + role(id) + '</span></div>';
    }).join('') + '</div>';
    UI.openSheet(h + '<button class="btn block" data-act="closeSheet">Schließen</button>');
  };

  /* ---------- VERLAUF ---------- */
  function sessionSummary(s, ex) {
    if (s.type === 'run') return UI.fmt(s.km, 2) + ' km · ' + UI.pace(s) + ' /km';
    if (s.type === 'boulder') return (s.min || 0) + ' min · ' + Object.keys(s.routes || {}).reduce(function (a, g) { return a + s.routes[g]; }, 0) + ' Routen';
    var L = E.loadOf(s, ex), ks = Object.keys(L).sort(function (a, b) { return L[b] - L[a]; }).slice(0, 4);
    return ks.map(function (k) { return MU[k].n; }).join(' · ');
  }
  UI.pace = function (s) {
    if (!s.km || !s.sec) return '–'; var p = s.sec / s.km, m = Math.floor(p / 60), r = Math.round(p % 60); if (r === 60) { m++; r = 0; } return m + ':' + pad(r);
  };
  function sessionTitle(s) {
    if (s.type === 'kraft') return (UI.TYPE[s.split] ? UI.TYPE[s.split].n : 'Kraft') + (s.title && /[IVX]+$/.test(s.title) ? ' ' + s.title.split(' ').pop() : '');
    return UI.TYPE[s.type].n;
  }
  function sessionRight(s) {
    if (s.type === 'run') return '<b>' + UI.fmt(s.km, 1) + '</b><span>km</span>';
    if (s.type === 'boulder') return '<b>' + (s.min || 0) + '</b><span>min</span>';
    var n = 0; (s.exercises || []).forEach(function (e) { n += (e.sets || []).filter(function (x) { return !x.w && x.reps > 0; }).length; });
    return '<b>' + n + '</b><span>Sätze</span>';
  }
  UI.views.history = function () {
    var S = UI.state(), V = UI.V, ex = UI.exMap(), f = V.histFilter;
    var list = S.sessions.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.id > a.id ? 1 : -1); }).filter(function (s) { return f === 'all' || s.type === f; });
    var h = '<div class="top"><div><h1>Verlauf</h1><div class="sub">' + S.sessions.length + ' Einheiten seit ' + (S.sessions.length ? UI.fdateY(S.sessions.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0].date).slice(4) : '–') + '</div></div><button class="icon-btn" data-act="settings" aria-label="Einstellungen">' + UI.icon('gear') + '</button></div>';
    h += '<div class="chips" style="margin-bottom:12px">' + [['all', 'Alle'], ['kraft', 'Kraft'], ['run', 'Lauf'], ['boulder', 'Bouldern']].map(function (c) { return '<button class="chip' + (f === c[0] ? ' on' : '') + '" data-act="hfilter" data-f="' + c[0] + '" aria-pressed="' + (f === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div><div class="stack" style="gap:8px">';
    var prev = '';
    list.slice(0, V.histMax).forEach(function (s) {
      var d = new Date(s.date + 'T12:00:00'), mk = MON[d.getMonth()] + ' ' + d.getFullYear();
      if (mk !== prev) { h += '<div class="month">' + mk + '</div>'; prev = mk; }
      var col = UI.TYPE[s.type === 'kraft' ? (UI.TYPE[s.split] ? s.split : 'kraft') : s.type].c;
      h += '<button class="list-item" data-act="session" data-id="' + esc(s.id) + '"><div class="dd"><b>' + d.getDate() + '</b><span>' + WD[d.getDay()] + '</span></div><div class="grow"><div class="row" style="font-weight:700"><span class="dot" style="background:' + col + '"></span>' + esc(sessionTitle(s)) + '</div><div class="small mut nowrap" style="margin-top:3px">' + esc(sessionSummary(s, ex)) + '</div></div><div style="text-align:right;line-height:1.15">' + sessionRight(s).replace('<b>', '<b style="font-family:var(--disp);font-size:18px;display:block">').replace('<span>', '<span class="small mut">') + '</div></button>';
    });
    if (list.length > V.histMax) h += '<button class="btn block" data-act="histMore">Ältere anzeigen (' + (list.length - V.histMax) + ')</button>';
    if (!list.length) h += '<div class="card mut" style="text-align:center">Noch keine Einträge.</div>';
    return h + '</div>';
  };
  UI.acts.hfilter = function (el) { UI.V.histFilter = el.dataset.f; UI.V.histMax = 40; UI.render(); };
  UI.acts.histMore = function () { UI.V.histMax += 60; UI.render(); };
  function setTxt(x) { return UI.fmt(x.kg, 2) + '×' + (x.l != null ? x.l + '/' + x.r : x.reps) + (x.w ? ' (w)' : ''); }
  UI.acts.session = function (el) {
    var S = UI.state(), s = S.sessions.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!s) return;
    var ex = UI.exMap(), body = '';
    if (s.type === 'kraft') {
      (s.exercises || []).forEach(function (e) {
        var d = ex[e.ex]; body += '<div style="padding:10px 0;border-top:1px solid var(--s3)"><div style="font-weight:600">' + esc(d ? d.n : e.ex) + (e.sec ? ' <span class="small mut" style="font-weight:400">· ' + UI.fmtMin(e.sec / 60) + '</span>' : '') + '</div><div class="small mut" style="margin-top:3px;line-height:1.5">' + (e.sets || []).map(setTxt).join(' · ') + '</div>' + (e.note ? '<div class="hint" style="margin-top:4px">' + esc(e.note) + '</div>' : '') + '</div>';
      });
      (s.cardio || []).forEach(function (c) { body += '<div style="padding:10px 0;border-top:1px solid var(--s3)"><div style="font-weight:600">' + (c.kind === 'stepmaster' ? 'Stepmaster' : 'Cardio') + '</div><div class="small mut">' + (c.min || '?') + ' min' + (c.kcal ? ' · ' + c.kcal + ' kcal' : '') + (c.maxHr ? ' · max. Puls ' + c.maxHr : '') + '</div></div>'; });
    } else if (s.type === 'run') {
      body = '<div class="stats"><div class="stat"><span>Distanz</span><b>' + UI.fmt(s.km, 2) + ' km</b></div><div class="stat"><span>Zeit</span><b>' + UI.dur(s.sec) + '</b></div><div class="stat"><span>Pace</span><b>' + UI.pace(s) + '</b></div></div><p class="mut" style="margin:0">' + esc((D.RUN_KINDS[s.kind] || {}).n || '') + (s.hr ? ' · Ø Puls ' + s.hr : '') + '</p>';
    } else {
      var r = s.routes || {}; body = '<div class="stats"><div class="stat"><span>Dauer</span><b>' + (s.min || 0) + ' min</b></div><div class="stat"><span>Belastung</span><b>' + (s.rpe || '–') + '/10</b></div><div class="stat"><span>Halle</span><b style="font-size:15px">' + esc(s.hall || '–') + '</b></div></div><p class="mut" style="margin:0">' + (Object.keys(r).length ? Object.keys(r).map(function (g) { return g + ': ' + r[g] + '×'; }).join(' · ') : 'Keine Routen erfasst') + '</p>';
    }
    UI.openSheet('<div><div class="lbl">' + UI.fdateY(s.date) + (s.approx ? ' (Datum geschätzt)' : '') + '</div><h2 style="font-size:24px;margin-top:4px">' + esc(sessionTitle(s)) + '</h2>' + (s.type === 'kraft' && s.dur ? '<div class="sub">Dauer ' + UI.fmtMin(s.dur) + '</div>' : '') + '</div>' + body + (s.note ? '<div class="hint">' + esc(s.note) + '</div>' : '') +
      '<div class="grid2"><button class="btn" data-act="editSession" data-id="' + esc(s.id) + '">Bearbeiten</button><button class="btn danger" data-act="delSession" data-id="' + esc(s.id) + '">Löschen</button></div><button class="btn block" data-act="closeSheet">Schließen</button>');
  };
  UI.dur = function (sec) { sec = Math.round(sec || 0); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(s); };
  UI.acts.delSession = function (el) {
    if (!confirm('Diese Einheit wirklich löschen?')) return;
    var S = UI.state(); S.sessions = S.sessions.filter(function (x) { return x.id !== el.dataset.id; }); UI.save(); UI.closeSheet(); UI.render(); UI.toast('Gelöscht');
  };

  /* ---------- EINSTELLUNGEN & BACKUP ---------- */
  UI.acts.settings = function () { renderSettings(); };
  function stepper(key, val, min, max, step, fmt) {
    return '<div class="stepper"><button data-act="step" data-k="' + key + '" data-d="-' + (step || 1) + '" data-min="' + min + '" data-max="' + max + '" aria-label="weniger">−</button><output' + (fmt ? ' style="min-width:52px"' : '') + '>' + (fmt ? fmt(val) : val) + '</output><button data-act="step" data-k="' + key + '" data-d="' + (step || 1) + '" data-min="' + min + '" data-max="' + max + '" aria-label="mehr">+</button></div>';
  }
  function renderSettings(info) {
    var st = UI.settings(), S = UI.state(), lb = S.lastBackup;
    var h = '<div class="row between"><h2 style="font-size:24px">Einstellungen</h2><button class="icon-btn" data-act="closeSheet" aria-label="Schließen">' + UI.icon('x') + '</button></div>';
    h += '<div><div class="lbl" style="margin-bottom:8px">Trainingstage (für den Wochenplan)</div><div class="toggle">' + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(function (n, i) { var on = st.days.indexOf(i + 1) >= 0; return '<button class="' + (on ? 'on' : '') + '" data-act="dayTog" data-d="' + (i + 1) + '" aria-pressed="' + on + '" style="flex:1">' + n + '</button>'; }).join('') + '</div></div>';
    h += '<div class="row between"><div><b>Krafttraining pro Woche</b><div class="small mut">Ziel für die Empfehlung</div></div>' + stepper('gymPerWeek', st.gymPerWeek, 1, 6) + '</div>';
    h += '<div class="row between"><div><b>Läufe pro Woche</b><div class="small mut">0 = keine Lauf-Empfehlung</div></div>' + stepper('runPerWeek', st.runPerWeek, 0, 6) + '</div>';
    h += '<div class="row between"><div><b>Bouldern pro Woche</b><div class="small mut">nur Zähler, keine Empfehlung</div></div>' + stepper('boulderPerWeek', st.boulderPerWeek, 0, 4) + '</div>';
    h += '<div class="row between"><div><b>Beintraining alle … Tage</b><div class="small mut">bestimmt, wie früh Beine fällig werden</div></div>' + stepper('legDays', st.legDays, 4, 21) + '</div>';
    h += '<div class="row between"><div><b>Pause zwischen Sätzen</b><div class="small mut">Signal, wenn die Zeit um ist</div></div>' + stepper('restSec', st.restSec, 30, 600, 15, UI.mmss) + '</div>';
    h += '<div class="row between"><div><b>Signalton</b><div class="small mut">Ton und Vibration (iPhone: nur Ton)</div></div><button class="chip' + (st.sound === 0 ? '' : ' on') + '" data-act="soundTog" aria-pressed="' + (st.sound !== 0) + '">' + (st.sound === 0 ? 'Aus' : 'An') + '</button></div>';
    h += '<div class="hr"></div><div class="lbl">Backup</div><p class="small mut" style="margin:0">Alle Daten liegen nur auf diesem Gerät. ' + (lb ? 'Letzte Sicherung: ' + UI.fdateY(E.ymd(new Date(lb))) + '.' : 'Noch keine Sicherung erstellt.') + '</p>';
    h += '<div class="grid2"><button class="btn" data-act="exportData">Exportieren</button><label class="btn" style="cursor:pointer">Importieren<input type="file" accept="application/json,.json" data-in="importFile" style="display:none"></label></div>';
    h += '<button class="btn block" data-act="persist">Speicher vor dem Löschen schützen</button><div class="small mut" id="storinfo">' + (info || '') + '</div>';
    h += '<div class="hr"></div><button class="btn danger block" data-act="reseed">Notiz-Import neu laden</button><div class="small mut">Ersetzt nur die importierten Einträge (aus deinen Textlogs). Eigene Einträge bleiben.</div>';
    h += '<div class="small mut" style="text-align:center;margin-top:4px">Gym Tracker · Version 1 · ' + root.Store.backendName() + '</div>';
    UI.openSheet(h);
    root.Store.estimate().then(function (e) {
      var el = document.getElementById('storinfo'); if (!el || !e) return;
      navigator.storage.persisted && navigator.storage.persisted().then(function (p) { el.textContent = 'Geschützt: ' + (p ? 'ja' : 'noch nicht') + ' · belegt ' + Math.round((e.usage || 0) / 1024) + ' KB'; });
    });
  }
  UI.acts.step = function (el) {
    var st = UI.state().settings, k = el.dataset.k, cur = UI.settings()[k], v = Math.max(+el.dataset.min, Math.min(+el.dataset.max, cur + +el.dataset.d));
    st[k] = v; UI.save(); renderSettings(); UI.render();
  };
  UI.acts.dayTog = function (el) {
    var st = UI.state().settings, days = UI.settings().days.slice(), d = +el.dataset.d, i = days.indexOf(d);
    if (i >= 0) { if (days.length > 1) days.splice(i, 1); } else days.push(d);
    st.days = days.sort(); UI.save(); renderSettings(); UI.render();
  };
  UI.acts.persist = function () {
    root.Store.persist().then(function (ok) { UI.toast(ok ? 'Speicher geschützt' : 'iOS hat das nicht bestätigt, bitte regelmäßig exportieren'); renderSettings(); });
  };
  UI.acts.exportData = function () {
    var S = UI.state(), data = { format: 'gymtracker', v: 2, exportedAt: new Date().toISOString(), sessions: S.sessions, settings: S.settings, customEx: S.customEx };
    var name = 'gym-backup-' + UI.today() + '.json', blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    function done() { S.lastBackup = Date.now(); UI.save(); UI.toast('Backup erstellt'); }
    try {
      var file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).then(done).catch(function () { }); return; }
    } catch (e) { }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); done();
  };
  UI.ins.importFile = function (el) {
    var f = el.files && el.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result); if (d.format !== 'gymtracker' || !Array.isArray(d.sessions)) throw new Error('format');
        if (!confirm(d.sessions.length + ' Einheiten einspielen? Das ersetzt alle aktuellen Daten.')) return;
        root.Store.replaceAll({ v: 2, sessions: d.sessions, settings: d.settings || {}, customEx: d.customEx || {}, draft: null, lastBackup: Date.now() }).then(function () { UI.closeSheet(); UI.render(); UI.toast('Backup eingespielt'); });
      } catch (e) { UI.toast('Datei konnte nicht gelesen werden'); }
    };
    r.readAsText(f);
  };
  UI.acts.reseed = function () {
    if (!confirm('Importierte Einträge aus den Notizen neu laden? Eigene Einträge bleiben erhalten.')) return;
    var S = UI.state(); S.sessions = S.sessions.filter(function (s) { return s.src !== 'import'; }).concat((root.SEED.sessions || []).map(function (s) { var c = JSON.parse(JSON.stringify(s)); c.src = 'import'; return c; }));
    UI.save(); UI.closeSheet(); UI.render(); UI.toast('Import neu geladen');
  };
})(window);
