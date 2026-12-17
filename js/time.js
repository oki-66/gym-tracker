/* Pausen-Stoppuhr, Signalton, Dauer-Berechnung, Zeit-Kategorien */
(function (root) {
  'use strict';
  var UI = root.UI, E = root.Engine;
  var ctx = null, T = null, iv = null, bar = null, lock = null, LSK = 'gymtracker.timer';

  /* ---------- Formatierung ---------- */
  UI.fmtMin = function (m) { m = Math.round(m || 0); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60 < 10 ? '0' : '') + (m % 60) + ' min' : m + ' min'; };
  UI.mmss = function (sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60); };

  /* ---------- Ton ---------- */
  function unlock() {
    try {
      var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      var b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0);
    } catch (e) { }
  }
  document.addEventListener('touchend', unlock, { passive: true });
  document.addEventListener('click', unlock, { passive: true });
  UI.beep = function (force) {
    if (!force && UI.settings().sound === 0) return;
    try {
      if (ctx) {
        if (ctx.state === 'suspended') ctx.resume();
        [0, .3, .6].forEach(function (d, i) {
          var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d;
          o.type = 'sine'; o.frequency.value = i === 2 ? 1175 : 880;
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
          o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + .25);
        });
      }
    } catch (e) { }
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e2) { }
  };

  /* ---------- Display wach halten, solange die Stoppuhr läuft ---------- */
  function wake() { try { if (navigator.wakeLock && !lock) navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }).catch(function () { }); } catch (e) { } }
  function unwake() { try { if (lock) { lock.release(); lock = null; } } catch (e) { } }

  /* ---------- Stoppuhr ---------- */
  function ensureBar() {
    if (bar) return bar;
    bar = document.createElement('div'); bar.id = 'timerbar'; bar.className = 'timerbar'; bar.hidden = true;
    bar.innerHTML = '<div class="tb-l"><span class="tb-lbl" id="tb-lbl">Pause</span><b id="tb-t">0:00</b><span class="tb-of" id="tb-of"></span></div><div class="tb-bar"><i id="tb-p"></i></div><button class="tb-x" data-act="timerStop" aria-label="Stoppuhr schließen">✕</button>';
    document.body.appendChild(bar); return bar;
  }
  function limit() { return (UI.settings().restSec || 150); }
  function tick() {
    if (!T) return;
    var el = (Date.now() - T.start) / 1000, lim = limit(), b = ensureBar();
    if (el >= lim && !T.fired) { T.fired = true; UI.beep(); }
    var over = el >= lim;
    b.classList.toggle('go', over);
    document.getElementById('tb-lbl').textContent = over ? 'Weiter!' : 'Pause';
    document.getElementById('tb-t').textContent = over ? '+' + UI.mmss(el - lim) : UI.mmss(el);
    document.getElementById('tb-of').textContent = over ? 'Ziel ' + UI.mmss(lim) + ' erreicht' : '/ ' + UI.mmss(lim);
    document.getElementById('tb-p').style.width = Math.min(100, el / lim * 100).toFixed(1) + '%';
    if (el > 20 * 60) UI.timerStop();
  }
  UI.timerStart = function () {
    T = { start: Date.now(), fired: false };
    try { localStorage.setItem(LSK, String(T.start)); } catch (e) { }
    ensureBar().hidden = false; document.body.classList.add('timer-on'); wake();
    if (!iv) iv = setInterval(tick, 250);
    tick();
  };
  UI.timerStop = function () {
    T = null; if (iv) { clearInterval(iv); iv = null; }
    if (bar) bar.hidden = true; document.body.classList.remove('timer-on'); unwake();
    try { localStorage.removeItem(LSK); } catch (e) { }
  };
  UI.acts.timerStop = function () { UI.timerStop(); };
  UI.acts.soundTog = function () { var st = UI.state().settings; st.sound = UI.settings().sound === 0 ? 1 : 0; UI.save(); if (st.sound) UI.beep(true); UI.acts.settings(); };
  UI.timerResume = function () {
    try {
      var t = +localStorage.getItem(LSK);
      if (t && Date.now() - t < 20 * 60 * 1000 && UI.state().draft) { T = { start: t, fired: Date.now() - t >= limit() * 1000 }; ensureBar().hidden = false; document.body.classList.add('timer-on'); wake(); if (!iv) iv = setInterval(tick, 250); tick(); }
      else localStorage.removeItem(LSK);
    } catch (e) { }
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden && T) { wake(); tick(); } });

  /* ---------- Dauer aus Satz-Zeitstempeln ---------- */
  // Jede Lücke zwischen zwei geloggten Sätzen (max. 8 Min.) zählt zur Übung des späteren Satzes.
  UI.calcTimes = function (L) {
    var CAP = 8 * 60 * 1000, items = [], per = {}, total = 0;
    L.exercises.forEach(function (e) { e.sets.forEach(function (s) { if (s.ts) items.push({ t: s.ts, ex: e.ex }); }); });
    if (!items.length) return { total: 0, per: per };
    items.sort(function (a, b) { return a.t - b.t; });
    var prev = L.startTs || items[0].t - 3 * 60 * 1000;
    items.forEach(function (it) {
      var gap = Math.max(0, Math.min(CAP, it.t - prev)); prev = it.t;
      per[it.ex] = (per[it.ex] || 0) + gap / 1000; total += gap / 1000;
    });
    return { total: total, per: per };
  };

  /* ---------- Zeit je Kategorie (Minuten) ---------- */
  UI.TIMECATS = [['push', 'Push', '#FF7A45'], ['pull', 'Pull', '#5B9DFF'], ['legs', 'Beine', '#F2554F'], ['kraft', 'Kraft frei', '#A4A9B1'], ['run', 'Lauf', '#F5CC3D'], ['boulder', 'Bouldern', '#4CCB7A'], ['step', 'Stepmaster', '#6B7078']];
  UI.timeOf = function (s) {
    var o = {};
    if (s.type === 'kraft') {
      if (s.dur > 0) o[(s.split === 'push' || s.split === 'pull' || s.split === 'legs') ? s.split : 'kraft'] = s.dur;
      (s.cardio || []).forEach(function (c) { if (c.kind === 'stepmaster' && c.min > 0) o.step = (o.step || 0) + c.min; });
    } else if (s.type === 'run') { if (s.sec > 0) o.run = s.sec / 60; }
    else if (s.type === 'boulder') { if (s.min > 0) o.boulder = s.min; }
    return o;
  };
  UI.timeSum = function (s) { var o = UI.timeOf(s), t = 0; for (var k in o) t += o[k]; return t; };
})(window);
