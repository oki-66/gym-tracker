/* Fortschritt: Übungen | Muskeln (Gesamtübersicht) | Ausdauer */
(function (root) {
  'use strict';
  var D = root.GymData, E = root.Engine, UI = root.UI, esc = UI.esc, DAY = 864e5;
  var P = UI.P = { seg: 'mu', ex: null, metric: 'workKg', range: 180, mmetric: 'sets', mweeks: 12, ewin: 90, zweeks: 12 };
  var GCOL = { push: '#FF7A45', pull: '#5B9DFF', legs: '#F2554F', core: '#A4A9B1' };

  UI.views.progress = function () {
    var h = '<div class="top"><div><h1>Fortschritt</h1></div><button class="icon-btn" data-act="settings" aria-label="Einstellungen">' + UI.icon('gear') + '</button></div><div class="stack">';
    h += '<div class="seg" role="group" aria-label="Bereich">' + [['ex', 'Übungen'], ['mu', 'Muskeln'], ['en', 'Ausdauer'], ['ti', 'Zeit']].map(function (x) { return '<button class="' + (P.seg === x[0] ? 'on' : '') + '" data-act="pseg" data-v="' + x[0] + '" aria-pressed="' + (P.seg === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    h += P.seg === 'ex' ? exView() : P.seg === 'mu' ? muView() : P.seg === 'ti' ? tiView() : enView();
    return h + '</div>';
  };
  UI.acts.pseg = function (el) { P.seg = el.dataset.v; UI.render(); };
  UI.acts.pset = function (el) { P[el.dataset.k] = isNaN(+el.dataset.v) ? el.dataset.v : +el.dataset.v; UI.render(); };
  function chips(key, opts) {
    return '<div class="chips">' + opts.map(function (o) { return '<button class="chip' + (P[key] === o[0] ? ' on' : '') + '" data-act="pset" data-k="' + key + '" data-v="' + o[0] + '" aria-pressed="' + (P[key] === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }

  /* ---------- Übungen ---------- */
  function exList() {
    var S = UI.state(), ex = UI.exMap(), now = Date.now(), cnt = {};
    S.sessions.forEach(function (s) { if (s.type === 'kraft') (s.exercises || []).forEach(function (e) { if (ex[e.ex] && (e.sets || []).some(function (x) { return !x.w && x.reps > 0; })) { var o = cnt[e.ex] = cnt[e.ex] || { n: 0, r: 0 }; o.n++; if (E.tsOf(s) > now - 120 * DAY) o.r++; } }); });
    return Object.keys(cnt).sort(function (a, b) { return cnt[b].r - cnt[a].r || cnt[b].n - cnt[a].n; }).map(function (id) { return { id: id, n: cnt[id].n }; });
  }
  function exView() {
    var S = UI.state(), ex = UI.exMap(), list = exList();
    if (!list.length) return '<div class="card mut">Noch keine Kraftdaten.</div>';
    if (!P.ex || !ex[P.ex] || !list.some(function (x) { return x.id === P.ex; })) P.ex = list[0].id;
    var d = ex[P.ex], now = Date.now(), ser = E.exerciseSeries(S.sessions, P.ex);
    var all = ser.length, from = P.range ? now - P.range * DAY : 0;
    ser = ser.filter(function (p) { return E.tsOf({ date: p.date }) >= from; });
    var m = P.metric, pts = ser.map(function (p) { return { t: E.tsOf({ date: p.date }), y: m === 'workKg' ? p.workKg : m === 'e1rm' ? p.e1rm : p.vol }; });
    var h = '<button class="card row between" data-act="exPick" style="width:100%;text-align:left"><div><div class="lbl">Übung</div><div style="font-size:18px;font-weight:700;margin-top:3px">' + esc(d.n) + '</div></div><span class="mut">Wechseln ›</span></button>';
    h += chips('metric', [['workKg', 'Arbeitsgewicht'], ['e1rm', 'e1RM'], ['vol', 'Volumen']]);
    h += chips('range', [[90, '3 Mon.'], [180, '6 Mon.'], [365, '1 Jahr'], [0, 'Alles']]);
    h += '<section class="card">' + UI.lineChart(pts, { label: d.n + ' Verlauf', dec: m === 'vol' ? 0 : 1, color: '#FF7A45' }) + '</section>';
    if (pts.length) {
      var first = pts[0].y, last = pts[pts.length - 1].y, best = Math.max.apply(null, pts.map(function (p) { return p.y; })), pct = first ? last / first - 1 : 0, u = m === 'vol' ? '' : ' kg';
      h += '<div class="stats"><div class="stat"><span>Aktuell</span><b>' + UI.fmt(last, m === 'vol' ? 0 : 1) + u + '</b></div><div class="stat"><span>Bestwert</span><b>' + UI.fmt(best, m === 'vol' ? 0 : 1) + u + '</b></div><div class="stat"><span>Verlauf</span><b class="' + (pct > .005 ? 'up' : pct < -.005 ? 'down' : '') + '">' + (pct > 0 ? '+' : '') + UI.fmt(pct * 100, 0) + ' %</b></div></div>';
      h += '<div class="small mut">' + ser.length + ' Einheiten im Zeitraum, ' + all + ' insgesamt. e1RM = geschätztes Maximum aus Gewicht und Wiederholungen.</div>';
      var l4 = ser.slice(-4);
      if (l4.length === 4 && l4.every(function (p) { return p.workKg === l4[0].workKg; }) && l4.every(function (p) { return p.reps.reduce(function (a, b) { return a + b; }, 0) <= l4[0].reps.reduce(function (a, b) { return a + b; }, 0) + 1; }))
        h += '<div class="tipbox"><b>Plateau:</b> Seit 4 Einheiten gleiches Gewicht (' + UI.fmt(l4[0].workKg, 2) + ' kg) ohne mehr Wiederholungen. Versuch eine Dropsatz-Variante oder einen kleineren Gewichtssprung.</div>';
    }
    return h;
  }
  UI.acts.exPick = function () {
    var ex = UI.exMap(), list = exList();
    UI.openSheet('<div class="row between"><h2>Übung wählen</h2><button class="icon-btn" data-act="closeSheet" aria-label="Schließen">' + UI.icon('x') + '</button></div><div class="pick">' + list.map(function (o) { return '<button data-act="exSet" data-id="' + o.id + '"><span>' + esc(ex[o.id].n) + '</span><span class="small mut">' + o.n + '×</span></button>'; }).join('') + '</div>');
  };
  UI.acts.exSet = function (el) { P.ex = el.dataset.id; UI.closeSheet(); UI.render(); };

  /* ---------- Muskeln: Gesamtübersicht ---------- */
  function trendStyle(p) {
    if (p == null) return UI.style(0);
    if (p <= -.03) return { f: '#7A3A3A', s: '#0C0D0F' };
    if (p < .02) return UI.style(1);
    if (p < .08) return UI.style(2);
    if (p < .18) return UI.style(3);
    return UI.style(4);
  }
  function muView() {
    var S = UI.state(), ex = UI.exMap(), now = Date.now(), W = P.mweeks, win = W * 7;
    var ms = E.muscleStats(S.sessions, now, ex, win), ws = E.weeklySeries(S.sessions, ex, W, now), since = now - win * DAY, rows = [], tr = {};
    D.MUSCLES.forEach(function (m) { tr[m.k] = E.strengthTrend(S.sessions, ex, m.k, since).pct; });
    D.MUSCLES.forEach(function (m) { rows.push({ m: m, avg: ms[m.k].sets / W, trend: tr[m.k], last: ms[m.k].lastDate, wk: ws.per[m.k] }); });
    var h = chips('mmetric', [['sets', 'Sätze pro Woche'], ['trend', 'Kraft-Trend']]) + chips('mweeks', [[4, '4 Wo.'], [12, '12 Wo.'], [26, '26 Wo.']]);
    var byk = {}; rows.forEach(function (r) { byk[r.m.k] = r; });
    h += '<section class="card"><div style="margin:4px 0 8px">' + UI.bodyMap(function (k) {
      return P.mmetric === 'sets' ? UI.style(byk[k].avg <= .05 ? 0 : byk[k].avg / byk[k].m.target < .4 ? 1 : byk[k].avg / byk[k].m.target < .8 ? 2 : byk[k].avg / byk[k].m.target < 1.2 ? 3 : 4) : trendStyle(byk[k].trend);
    }) + '</div>' + (P.mmetric === 'sets' ? UI.legend('nicht trainiert', 'unter Ziel', 'über Ziel') : '<div class="legend"><span>grau: zu wenig Daten</span><span><span class="sw" style="background:#7A3A3A"></span> schwächer</span><span><span class="sw" style="background:#7B4630"></span> gleich <span class="sw" style="background:#FF7A45"></span> <span class="sw" style="background:#FFC09E"></span> stärker</span></div>') + '</section>';
    // Wochenvolumen je Gruppe
    var gs = ['push', 'pull', 'legs', 'core'], labels = ws.starts.map(function (t, i) { return (i % Math.ceil(W / 6) === 0) ? UI.dmy(t).slice(0, 5) : ''; });
    h += '<section class="card"><div class="row between" style="margin-bottom:8px"><h3>Sätze pro Woche nach Gruppe</h3></div>' + UI.stacked(gs.map(function (g) { return ws.tot[g]; }), gs.map(function (g) { return GCOL[g]; }), { labels: labels, label: 'Wochenvolumen nach Gruppe' }) +
      '<div class="legend" style="margin-top:8px">' + gs.map(function (g) { return '<span><span class="sw" style="background:' + GCOL[g] + '"></span> ' + (g === 'core' ? 'Core' : UI.TYPE[g].n) + '</span>'; }).join('') + '</div></section>';
    // Zeilen je Muskel
    var sorted = rows.slice().sort(function (a, b) { return D.MUSCLES.indexOf(a.m) - D.MUSCLES.indexOf(b.m); });
    h += '<section class="card" style="padding:6px 16px"><div class="lbl" style="padding:10px 0 2px">Ø Sätze pro Woche · Ziel · Verlauf · Kraft</div>' + sorted.map(function (r) {
      var pc = Math.min(100, r.avg / r.m.target * 100), t = r.trend;
      return '<button class="mrow" data-act="muscle" data-m="' + r.m.k + '"><div><div class="nm">' + r.m.n + '</div><div class="sm">' + (r.last ? 'zuletzt ' + UI.fdate(r.last) : 'nie geloggt') + '</div></div><div><div class="small"><b>' + UI.fmt(r.avg, 1) + '</b> <span class="mut">/ ' + r.m.target + '</span></div><div class="bar"><i style="width:' + pc.toFixed(0) + '%;background:' + (pc < 50 ? 'var(--cool)' : 'var(--ac)') + '"></i></div></div><div style="text-align:right"><div class="trend ' + (t == null ? '' : t > .01 ? 'up' : t < -.01 ? 'down' : '') + '">' + (t == null ? '–' : (t > 0 ? '+' : '') + UI.fmt(t * 100, 0) + ' %') + '</div></div></button>' +
        '<div style="margin:-6px 0 8px">' + UI.spark(r.wk.slice(-12), 140, 22) + '</div>';
    }).join('') + '</section>';
    h += '<div class="small mut">Kraft-Trend: Veränderung des geschätzten Maximums (e1RM) der Übungen für diese Muskelgruppe im Zeitraum. Gerätewechsel können ihn verfälschen. Tippe eine Zeile an für Details und Übungen.</div>';
    return h;
  }


  /* ---------- Zeit ---------- */
  function tiView() {
    var S = UI.state(), ex = UI.exMap(), now = Date.now(), W = P.zweeks, C = UI.TIMECATS, DAYMS = 864e5;
    var w0 = E.weekStart(now), starts = [], i;
    for (i = W - 1; i >= 0; i--) { var d = new Date(w0); d.setDate(d.getDate() - 7 * i); starts.push(d.getTime()); }
    var ser = {}; C.forEach(function (c) { ser[c[0]] = starts.map(function () { return 0; }); });
    var tot = 0, sessions = 0, from = starts[0], perEx = {};
    S.sessions.forEach(function (s) {
      var t = E.tsOf(s); if (t > now || t < from) return;
      var o = UI.timeOf(s), any = false, idx = Math.floor((E.weekStart(t) - starts[0]) / (7 * DAYMS) + .01);
      for (var k in o) { if (idx >= 0 && idx < W) ser[k][idx] += o[k]; tot += o[k]; any = true; }
      if (any) sessions++;
      if (s.type === 'kraft') (s.exercises || []).forEach(function (e) { if (e.sec > 0) { var q = perEx[e.ex] = perEx[e.ex] || { sec: 0, n: 0 }; q.sec += e.sec; q.n++; } });
    });
    var h = chips('zweeks', [[4, '4 Wo.'], [12, '12 Wo.'], [26, '26 Wo.']]);
    if (tot <= 0) return h + '<div class="card mut">Noch keine Zeiten erfasst. Beim Krafttraining wird die Dauer ab jetzt automatisch aus den eingetragenen Sätzen gemessen. Läufe und Bouldern zählen mit ihrer eingetragenen Dauer.</div>';
    var labels = starts.map(function (t, k) { return (k % Math.ceil(W / 6) === 0) ? UI.dmy(t).slice(0, 5) : ''; });
    var wk = starts.map(function (_, k) { return C.reduce(function (a, c) { return a + ser[c[0]][k]; }, 0); }), peak = Math.max.apply(null, wk);
    h += '<div class="stats"><div class="stat"><span>Gesamt</span><b>' + UI.fmtMin(tot) + '</b></div><div class="stat"><span>Ø pro Woche</span><b>' + UI.fmtMin(tot / W) + '</b></div><div class="stat"><span>Einheiten</span><b>' + sessions + '</b></div></div>';
    var used = C.filter(function (c) { return ser[c[0]].some(function (v) { return v > 0; }); });
    h += '<section class="card"><div class="row between" style="margin-bottom:8px"><h3>Sportzeit pro Woche</h3><span class="small mut">Spitze ' + UI.fmtMin(peak) + '</span></div>' + UI.stacked(used.map(function (c) { return ser[c[0]]; }), used.map(function (c) { return c[2]; }), { labels: labels, label: 'Sportzeit pro Woche nach Art' }) +
      '<div class="legend" style="margin-top:8px">' + used.map(function (c) { return '<span><span class="sw" style="background:' + c[2] + '"></span> ' + c[1] + '</span>'; }).join('') + '</div></section>';
    h += '<section class="card" style="padding:6px 16px"><div class="lbl" style="padding:10px 0 2px">Nach Art</div>' + used.map(function (c) {
      var m = ser[c[0]].reduce(function (a, b) { return a + b; }, 0);
      return '<div class="row between" style="padding:10px 0;border-top:1px solid var(--s3)"><span class="row"><span class="dot" style="background:' + c[2] + '"></span>' + c[1] + '</span><span><b>' + UI.fmtMin(m) + '</b> <span class="small mut">· ' + Math.round(m / tot * 100) + ' %</span></span></div>';
    }).join('') + '</section>';
    var ids = Object.keys(perEx).sort(function (a, b) { return perEx[b].sec - perEx[a].sec; }).slice(0, 15);
    if (ids.length) h += '<section class="card" style="padding:6px 16px"><div class="lbl" style="padding:10px 0 2px">Zeit pro Übung (gemessen)</div>' + ids.map(function (id) {
      var q = perEx[id], d = ex[id];
      return '<div class="row between" style="padding:10px 0;border-top:1px solid var(--s3);gap:10px"><div style="min-width:0"><div style="font-weight:600">' + esc(d ? d.n : id) + '</div><div class="small mut">Ø ' + UI.fmtMin(q.sec / q.n / 60) + ' pro Einheit · ' + q.n + '×</div></div><b style="flex:none">' + UI.fmtMin(q.sec / 60) + '</b></div>';
    }).join('') + '</section>';
    h += '<div class="small mut">Die Zeit pro Übung ist die Zeit zwischen deinen eingetragenen Sätzen, inklusive Pausen und Gerätewechsel. Pausen über 8 Minuten werden gekürzt. Ältere, importierte Einheiten haben keine Zeitdaten.</div>';
    return h;
  }

  /* ---------- Ausdauer ---------- */
  function enView() {
    var S = UI.state(), now = Date.now(), ex = UI.exMap(), ws = E.weeklySeries(S.sessions, ex, 12, now), runs = S.sessions.filter(function (s) { return s.type === 'run' && s.km > 0 && s.sec > 0; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var bo = S.sessions.filter(function (s) { return s.type === 'boulder'; });
    var labels = ws.starts.map(function (t, i) { return i % 2 === 0 ? UI.dmy(t).slice(0, 5) : ''; });
    var h = '<section class="card"><div class="row between" style="margin-bottom:8px"><h3 style="color:var(--run)">Laufen</h3><span class="small mut">km pro Woche</span></div>' + UI.bars(ws.cnt.km, { color: '#F5CC3D', dec: 0, labels: labels, label: 'Kilometer pro Woche' }) + '</section>';
    if (runs.length) {
      var r90 = runs.filter(function (r) { return E.tsOf(r) > now - 90 * DAY; }), km = r90.reduce(function (a, r) { return a + r.km; }, 0), sec = r90.reduce(function (a, r) { return a + r.sec; }, 0);
      var pts = runs.filter(function (r) { return r.km >= 2; }).map(function (r) { return { t: E.tsOf(r), y: r.sec / r.km / 60 }; });
      h += '<div class="stats"><div class="stat"><span>90 Tage</span><b>' + UI.fmt(km, 0) + ' km</b></div><div class="stat"><span>Läufe</span><b>' + r90.length + '</b></div><div class="stat"><span>Ø Pace</span><b>' + (km ? UI.pace({ km: km, sec: sec }) : '–') + '</b></div></div>';
      if (pts.length > 1) h += '<section class="card"><div class="row between" style="margin-bottom:8px"><h3>Pace (min/km)</h3><span class="small mut">niedriger ist schneller</span></div>' + UI.lineChart(pts, { color: '#F5CC3D', dec: 1, markMax: false, label: 'Pace-Verlauf' }) + '</section>';
    } else h += '<div class="card mut small">Noch keine Läufe eingetragen. Unter „Eintragen“ → Lauf.</div>';
    h += '<section class="card"><div class="row between" style="margin-bottom:8px"><h3 style="color:var(--boulder)">Bouldern</h3><span class="small mut">Einheiten pro Woche</span></div>' + UI.bars(ws.cnt.boulder, { color: '#4CCB7A', labels: labels, label: 'Boulder-Einheiten pro Woche' }) + '</section>';
    if (bo.length) {
      var tot = {}, mins = 0; bo.forEach(function (b) { mins += b.min || 0; for (var g in (b.routes || {})) tot[g] = (tot[g] || 0) + b.routes[g]; });
      h += '<div class="stats"><div class="stat"><span>Einheiten</span><b>' + bo.length + '</b></div><div class="stat"><span>Gesamt</span><b>' + UI.fmt(mins / 60, 0) + ' h</b></div><div class="stat"><span>Routen</span><b>' + Object.keys(tot).reduce(function (a, g) { return a + tot[g]; }, 0) + '</b></div></div>';
      var gs = D.BOULDER_GRADES.filter(function (g) { return tot[g]; });
      if (gs.length) h += '<section class="card"><h3 style="margin-bottom:8px">Routen nach Grad</h3>' + UI.bars(gs.map(function (g) { return tot[g]; }), { color: '#4CCB7A', labels: gs, label: 'Routen nach Schwierigkeitsgrad' }) + '</section>';
    } else h += '<div class="card mut small">Noch keine Boulder-Einheiten eingetragen.</div>';
    return h;
  }
})(window);
