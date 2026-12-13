/* Rechen-Logik: Muskelbelastung, Erholung, Empfehlung, Wochenplan, Fortschritt. Reine Funktionen, ohne DOM. */
(function (root) {
  var D = (typeof module !== 'undefined' && module.exports) ? require('./exercises.js') : root.GymData;
  var MUSCLE = {}; D.MUSCLES.forEach(function (m) { MUSCLE[m.k] = m; });
  var DAY = 864e5, HOUR = 36e5;
  var DEFAULTS = { gymPerWeek: 3, runPerWeek: 2, boulderPerWeek: 0, legDays: 7, days: [1, 2, 3, 4, 5, 6, 7] };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dateAt(date, hhmm) { return new Date(date + 'T' + (hhmm || '12:00') + ':00'); }
  function tsOf(s) { return dateAt(s.date, s.time || (s.type === 'run' ? '17:00' : '12:00')).getTime(); }
  function dow(d) { var x = d.getDay(); return x === 0 ? 7 : x; }           // Mo=1 … So=7
  function weekStart(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (dow(d) - 1)); return d.getTime(); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function mapEx(custom) { var m = {}; for (var k in D.EXERCISES) m[k] = D.EXERCISES[k]; for (var c in (custom || {})) m[c] = custom[c]; return m; }
  function add(o, k, v) { o[k] = (o[k] || 0) + v; }

  /* ---- Belastung einer Einheit in "Satz-Äquivalenten" je Muskel ---- */
  function loadOf(s, exMap) {
    if (s.loadOverride) return s.loadOverride;
    var L = {}, m;
    if (s.type === 'run') {
      var f = (D.RUN_KINDS[s.kind] || { f: 1 }).f, eq = (s.km || 0) * 1.5 * f;
      for (m in D.RUN_MU) add(L, m, eq * D.RUN_MU[m]);
    } else if (s.type === 'boulder') {
      var eqb = ((s.min || 0) / 6) * (s.rpe ? s.rpe / 6 : 1);
      for (m in D.BOULDER_MU) add(L, m, eqb * D.BOULDER_MU[m]);
    } else {
      (s.exercises || []).forEach(function (e) {
        var def = exMap[e.ex]; if (!def) return;
        var n = (e.sets || []).filter(function (x) { return !x.w && x.reps > 0; }).length;
        for (m in def.mu) add(L, m, n * def.mu[m]);
      });
      (s.cardio || []).forEach(function (c) {
        if (c.kind === 'stepmaster' && c.min) for (var m2 in D.STEP_MU) add(L, m2, (c.min / 10) * D.STEP_MU[m2]);
      });
    }
    return L;
  }

  /* ---- Status je Muskel: Sätze im Fenster, letzte Belastung ---- */
  function muscleStats(sessions, now, exMap, win) {
    var st = {}; D.MUSCLES.forEach(function (m) { st[m.k] = { k: m.k, sets: 0, sets7: 0, last: null, hours: Infinity, lastDate: null }; });
    sessions.forEach(function (s) {
      var t = tsOf(s); if (t > now) return;
      var L = loadOf(s, exMap), ageD = (now - t) / DAY;
      for (var k in L) {
        var x = st[k]; if (!x) continue;
        if (ageD <= win) x.sets += L[k];
        if (ageD <= 7) x.sets7 += L[k];
        if (L[k] >= 1.5 && (x.last === null || t > x.last)) { x.last = t; x.lastDate = s.date; }
      }
    });
    for (var k2 in st) if (st[k2].last !== null) st[k2].hours = (now - st[k2].last) / HOUR;
    return st;
  }

  /* ---- Wochenreihen (Mo–So) ab "weeks" Wochen zurück ---- */
  function weeklySeries(sessions, exMap, weeks, now) {
    var w0 = weekStart(now), starts = [], i;
    for (i = weeks - 1; i >= 0; i--) { var d = new Date(w0); d.setDate(d.getDate() - 7 * i); starts.push(d.getTime()); }
    var per = {}, tot = { push: [], pull: [], legs: [], core: [] }, cnt = { kraft: [], run: [], boulder: [], km: [] };
    D.MUSCLES.forEach(function (m) { per[m.k] = starts.map(function () { return 0; }); });
    for (var g in tot) tot[g] = starts.map(function () { return 0; });
    for (var c in cnt) cnt[c] = starts.map(function () { return 0; });
    sessions.forEach(function (s) {
      var t = tsOf(s); if (t > now) return;
      var idx = Math.floor((weekStart(t) - starts[0]) / (7 * DAY) + 0.01);
      if (idx < 0 || idx >= weeks) return;
      var L = loadOf(s, exMap);
      for (var k in L) { if (!per[k]) continue; per[k][idx] += L[k]; tot[MUSCLE[k].g][idx] += L[k]; }
      cnt[s.type][idx] += 1; if (s.type === 'run') cnt.km[idx] += s.km || 0;
    });
    return { starts: starts, per: per, tot: tot, cnt: cnt };
  }

  /* ---- Übungs-Verlauf ---- */
  function e1rm(kg, reps) { return kg > 0 && reps > 0 ? kg * (1 + reps / 30) : 0; }
  function exerciseSeries(sessions, exId) {
    var out = [];
    sessions.forEach(function (s) {
      if (s.type !== 'kraft') return;
      var sets = [];
      (s.exercises || []).forEach(function (e) { if (e.ex === exId) sets = sets.concat(e.sets || []); });
      var work = sets.filter(function (x) { return !x.w && x.reps > 0; });
      if (!work.length) return;
      var byKg = {}; work.forEach(function (x) { byKg[x.kg] = (byKg[x.kg] || 0) + 1; });
      var workKg = +Object.keys(byKg).sort(function (a, b) { return byKg[b] - byKg[a] || b - a; })[0];
      var best = 0, top = 0, vol = 0;
      work.forEach(function (x) { best = Math.max(best, e1rm(x.kg, x.reps)); top = Math.max(top, x.kg); vol += x.kg * x.reps; });
      out.push({ date: s.date, id: s.id, workKg: workKg, topKg: top, e1rm: best, vol: vol, n: work.length,
                 reps: work.filter(function (x) { return x.kg === workKg; }).map(function (x) { return x.reps; }) });
    });
    out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return out;
  }
  function suggestNext(series, step) {
    if (!series.length) return null;
    var last = series[series.length - 1], reps = last.reps, avg = reps.reduce(function (a, b) { return a + b; }, 0) / reps.length;
    var same = 0; for (var i = series.length - 1; i >= 0 && series[i].workKg === last.workKg; i--) same++;
    var inc = avg >= 10 || (same >= 3 && avg >= 8.5);
    return { kg: inc ? last.workKg + (step || 2.5) : last.workKg, up: inc, last: last, same: same,
             goal: reps.map(function (r) { return inc ? Math.max(6, r - 2) : r + 1; }) };
  }
  // Kraft-Trend je Muskel: Veränderung des geschätzten 1RM (Ø erste 3 vs. letzte 3 Einheiten) im Zeitraum
  function strengthTrend(sessions, exMap, muscleKey, sinceTs) {
    var parts = [], num = 0, den = 0;
    for (var id in exMap) {
      var def = exMap[id]; if (!def.mu[muscleKey] || def.mu[muscleKey] < .6 || def.bw || def.assist) continue;
      var ser = exerciseSeries(sessions, id).filter(function (p) { return tsOf({ date: p.date }) >= sinceTs; });
      if (ser.length < 4) continue;
      var k = Math.min(3, Math.floor(ser.length / 2));
      var mean = function (a) { return a.reduce(function (x, y) { return x + y.e1rm; }, 0) / a.length; };
      var a = mean(ser.slice(0, k)), b = mean(ser.slice(-k)); if (!a) continue;
      var pct = b / a - 1; parts.push({ ex: id, pct: pct, n: ser.length, from: a, to: b });
      num += pct * ser.length; den += ser.length;
    }
    return { pct: den ? num / den : null, parts: parts };
  }

  /* ---- Empfehlung ---- */
  function typicalLoad(sessions, split, exMap) {
    var rel = sessions.filter(function (s) { return s.type === 'kraft' && s.split === split && !s.virtual; }).slice(-6), L = {};
    if (!rel.length) { var sp = D.SPLITS[split].mu; for (var m in sp) L[m] = 8 * sp[m]; return L; }
    rel.forEach(function (s) { var l = loadOf(s, exMap); for (var k in l) add(L, k, l[k] / rel.length); });
    return L;
  }
  function daysTxt(h) { var d = Math.floor(h / 24); return d <= 0 ? 'heute' : d === 1 ? 'gestern' : 'vor ' + d + ' Tagen'; }
  function countIn(sessions, now, type, days) {
    var n = 0; sessions.forEach(function (s) { var t = tsOf(s); if (s.type === type && t <= now && now - t < days * DAY) n++; }); return n;
  }

  function decide(sessions, now, S, exMap) {
    var st = muscleStats(sessions, now, exMap, 28);
    var k7 = countIn(sessions, now, 'kraft', 7), r7 = countIn(sessions, now, 'run', 7), b7 = countIn(sessions, now, 'boulder', 7);
    var G = S.gymPerWeek, R = S.runPerWeek;
    var kDef = G > 0 ? clamp((G - k7) / G, 0, 1) : 0, rDef = R > 0 ? clamp((R - r7) / R, 0, 1) : 0;
    var nowD = new Date(now), todayKey = ymd(nowD), weekend = dow(nowD) >= 6;
    var doneKraft = sessions.some(function (s) { return s.date === todayKey && s.type === 'kraft' && tsOf(s) <= now; });
    var doneRun = sessions.some(function (s) { return s.date === todayKey && s.type === 'run' && tsOf(s) <= now; });
    var cands = [];
    ['push', 'pull', 'legs'].forEach(function (key) {
      if (doneKraft || (doneRun && !weekend)) return;
      var num = 0, den = 0, parts = [], mu = D.SPLITS[key].mu;
      for (var m in mu) {
        var M = MUSCLE[m], x = st[m], hours = x.hours, w = mu[m];
        var ready = hours === Infinity ? 1 : Math.min(1, hours / M.rest);
        var interval = (key === 'legs' ? S.legDays : 3.5) * 24;
        var due = hours === Infinity ? 1.5 : Math.min(1.5, hours / interval);
        var deficit = Math.max(0, 1 - x.sets7 / M.target);
        var sc = ready * ready * (0.6 * due + 0.4 * deficit);
        num += w * sc; den += w; parts.push({ m: m, hours: hours, ready: ready, due: due, w: w, sc: sc });
      }
      var score = (num / den) * (0.6 + 0.4 * kDef);
      cands.push({ type: key, score: score, parts: parts });
    });
    if (R > 0 && !doneRun && (!doneKraft || weekend)) {
      var rm = ['quad', 'ham', 'glutes', 'waden'], rr = 0;
      rm.forEach(function (m) { var h = st[m].hours; rr += h === Infinity ? 1 : Math.min(1, h / 36); }); rr /= rm.length;
      cands.push({ type: 'run', score: rr * (0.2 + 0.6 * rDef), ready: rr });
    }
    cands.sort(function (a, b) { return b.score - a.score; });
    var best = cands[0];
    var week = { k7: k7, r7: r7, b7: b7, G: G, R: R };
    if (!best || best.score < 0.25 || (kDef === 0 && rDef === 0 && best.score < 0.6)) {
      return { type: doneKraft || doneRun ? 'done' : 'rest', score: best ? best.score : 0, alts: cands, week: week, reasons: [], stats: st };
    }
    var reasons = [];
    if (best.type === 'run') {
      reasons.push('Diese Woche erst ' + r7 + ' von ' + R + ' Läufen');
      reasons.push(best.ready >= 1 ? 'Beine sind erholt' : 'Beine zu ' + Math.round(best.ready * 100) + ' % erholt, locker laufen');
    } else {
      best.parts.slice().sort(function (a, b) { return b.w * b.sc - a.w * a.sc; }).slice(0, 3).forEach(function (p) {
        var n = MUSCLE[p.m].n;
        if (p.hours === Infinity) reasons.push(n + ': noch nie geloggt');
        else if (p.hours > 14 * 24) reasons.push(n + ': seit ' + Math.floor(p.hours / 24) + ' Tagen nicht trainiert');
        else reasons.push(n + ': ' + daysTxt(p.hours) + (p.ready >= 1 ? ', erholt' : ', erst zu ' + Math.round(p.ready * 100) + ' % erholt'));
      });
      reasons.push('Diese Woche: Kraft ' + k7 + '/' + G + (R ? ' · Lauf ' + r7 + '/' + R : ''));
    }
    var tips = [];
    if (best.type !== 'legs') { var b = st.bauch; if (b.hours > 10 * 24) tips.push('Bauch: ' + (b.hours === Infinity ? 'noch nie geloggt' : 'seit ' + Math.floor(b.hours / 24) + ' Tagen nicht trainiert') + ', 2–3 Sätze zum Schluss'); }
    return { type: best.type, score: best.score, alts: cands, reasons: reasons, tips: tips, week: week, stats: st };
  }

  function recommend(sessions, now, settings, exMap) {
    var S = {}; for (var k in DEFAULTS) S[k] = settings && settings[k] !== undefined ? settings[k] : DEFAULTS[k];
    var sim = sessions.slice(), plan = [], today = null;
    var nowD = new Date(now);
    for (var i = 0; i < 7; i++) {
      var day = new Date(nowD); day.setDate(day.getDate() + i);
      var key = ymd(day), t = i === 0 ? now : dateAt(key, '12:00').getTime();
      var entry = { date: key, dow: dow(day) };
      if (S.days.indexOf(dow(day)) < 0 && i > 0) { entry.type = 'rest'; entry.why = 'Ruhetag (laut Einstellungen)'; plan.push(entry); continue; }
      var d = decide(sim, t, S, exMap);
      if (i === 0) today = d;
      var doneToday = sessions.filter(function (s) { return s.date === key && tsOf(s) <= now; });
      if (i === 0 && doneToday.length) {
        entry.type = 'done'; entry.done = doneToday.map(function (s) { return s.type === 'kraft' ? s.split : s.type; });
        entry.why = 'Heute schon trainiert'; plan.push(entry);
        if (d.type !== 'done') { /* weiterer Vorschlag bleibt in today verfügbar */ }
        continue;
      }
      entry.type = d.type; entry.reasons = d.reasons; entry.tips = d.tips;
      entry.why = d.type === 'rest' ? 'Ruhe / Erholung' : d.reasons[0];
      plan.push(entry);
      if (d.type === 'push' || d.type === 'pull' || d.type === 'legs') {
        sim.push({ id: 'v' + i, date: key, type: 'kraft', split: d.type, virtual: true, loadOverride: typicalLoad(sessions, d.type, exMap) });
      } else if (d.type === 'run') {
        sim.push({ id: 'v' + i, date: key, type: 'run', km: 5, kind: 'locker', virtual: true });
      }
    }
    return { today: today, plan: plan, week: today.week, settings: S };
  }

  var api = { DEFAULTS: DEFAULTS, tsOf: tsOf, ymd: ymd, dow: dow, weekStart: weekStart, mapEx: mapEx, loadOf: loadOf, muscleStats: muscleStats,
              weeklySeries: weeklySeries, e1rm: e1rm, exerciseSeries: exerciseSeries, suggestNext: suggestNext, strengthTrend: strengthTrend,
              recommend: recommend, decide: decide, MUSCLE: MUSCLE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
