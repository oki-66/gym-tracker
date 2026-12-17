/* Training eintragen: Typwahl, Kraft-Editor, Lauf, Bouldern */
(function (root) {
  'use strict';
  var D = root.GymData, E = root.Engine, UI = root.UI, esc = UI.esc;
  var L = null;   // aktueller Entwurf

  function persistDraft() { UI.state().draft = L; UI.save(); }
  function recType() { return E.recommend(UI.state().sessions, Date.now(), UI.settings(), UI.exMap()).today; }

  /* ---------- Vorbefüllung aus letzter Einheit ---------- */
  function prefillStrength(split) {
    var S = UI.state(), ex = UI.exMap();
    var last = S.sessions.filter(function (s) { return s.type === 'kraft' && s.split === split; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
    var out = [];
    if (last) (last.exercises || []).forEach(function (e) {
      if (!ex[e.ex]) return;
      var work = (e.sets || []).filter(function (x) { return !x.w && x.reps > 0; }); if (!work.length) return;
      var lr = work.some(function (x) { return x.l != null; });
      var sug = E.suggestNext(E.exerciseSeries(S.sessions, e.ex), ex[e.ex].step);
      out.push({
        ex: e.ex, lr: lr, note: '',
        sets: work.map(function (x, i) {
          var reps = x.l != null ? Math.min(x.l, x.r) : x.reps;
          return { kg: sug ? String(sug.kg).replace('.', ',') : String(x.kg).replace('.', ','), reps: '', l: '', r: '', w: false, ph: sug && sug.goal[i] != null ? sug.goal[i] : reps };
        })
      });
    });
    return out;
  }
  function newEx(id) {
    var ex = UI.exMap(), S = UI.state(), sug = E.suggestNext(E.exerciseSeries(S.sessions, id), ex[id].step);
    var n = sug ? sug.last.reps.length : 3;
    var sets = []; for (var i = 0; i < Math.max(2, Math.min(n, 5)); i++) sets.push({ kg: sug ? String(sug.kg).replace('.', ',') : '', reps: '', l: '', r: '', w: false, ph: sug && sug.goal[i] != null ? sug.goal[i] : 10 });
    var wasLr = S.sessions.some(function (s) { return (s.exercises || []).some(function (e) { return e.ex === id && (e.sets || []).some(function (x) { return x.l != null; }); }); });
    return { ex: id, lr: wasLr, note: '', sets: sets };
  }

  function startDraft(type, date) {
    UI.timerStop();
    var split = type === 'push' || type === 'pull' || type === 'legs' ? type : null;
    L = { editId: null, type: type === 'push' || type === 'pull' || type === 'legs' || type === 'free' ? 'kraft' : type, split: split || (type === 'free' ? 'free' : null), date: date || UI.today(), exercises: [], cardio: [], note: '', km: '', h: '', m: '', s: '', kind: 'locker', hr: '', min: '', hall: '', rpe: 6, routes: {}, t0: Date.now(), startTs: Date.now(), durMin: '' };
    if (L.type === 'kraft' && split) L.exercises = prefillStrength(split);
    persistDraft();
  }

  /* ---------- Einstieg ---------- */
  UI.acts.start = function (el) { startDraft(el.dataset.type); UI.closeSheet(); UI.V.tab = 'log'; UI.go('log'); };
  UI.views.log = function () {
    var S = UI.state();
    if (!L && S.draft && S.draft.t0 && Date.now() - S.draft.t0 < 2 * 864e5) L = S.draft;
    if (!L) return chooser();
    return editor();
  };

  function chooser() {
    var rec = recType(), r = rec.type;
    var h = '<div class="top"><div><h1>Eintragen</h1><div class="sub">Was hast du gemacht?</div></div><button class="icon-btn" data-act="settings" aria-label="Einstellungen">' + UI.icon('gear') + '</button></div><div class="stack">';
    var items = [['push', 'Push', 'Brust, Schulter, Trizeps'], ['pull', 'Pull', 'Rücken, Lat, Bizeps'], ['legs', 'Beine', 'Quad, Beinbeuger, Gesäß, Waden'], ['run', 'Lauf', 'Distanz, Zeit, Pace'], ['boulder', 'Bouldern', 'Dauer, Grade, Belastung'], ['free', 'Kraft frei', 'Übungen selbst wählen']];
    h += '<div class="grid2" style="gap:10px">' + items.map(function (it) {
      var col = it[0] === 'free' ? 'var(--mut)' : UI.TYPE[it[0]].c;
      return '<button class="typebtn' + (it[0] === r ? ' rec' : '') + '" data-act="start" data-type="' + it[0] + '" style="border-left:5px solid ' + col + '"><b>' + it[1] + '</b><span>' + it[2] + '</span>' + (it[0] === r ? '<em>empfohlen</em>' : '') + '</button>';
    }).join('') + '</div></div>';
    return h;
  }

  /* ---------- Editor ---------- */
  function editor() {
    var ex = UI.exMap(), name = L.type === 'run' ? 'Lauf' : L.type === 'boulder' ? 'Bouldern' : (UI.TYPE[L.split] ? UI.TYPE[L.split].n : 'Kraft frei');
    var col = L.type === 'run' ? 'var(--run)' : L.type === 'boulder' ? 'var(--boulder)' : UI.TYPE[L.split] ? UI.TYPE[L.split].c : 'var(--mut)';
    var h = '<div class="top"><div class="row"><button class="icon-btn" data-act="logCancel" aria-label="Verwerfen" style="margin-left:-10px">' + UI.icon('back') + '</button><div><h1 style="color:' + col + '">' + name + '</h1><div class="sub">' + (L.editId ? 'Eintrag bearbeiten' : 'Neuer Eintrag') + '</div></div></div></div><div class="stack">';
    h += '<label class="field">Datum<input class="inp left" type="date" value="' + L.date + '" data-in="ldate" max="' + UI.today() + '"></label>';
    if (L.type === 'kraft') h += strengthEditor(ex);
    else if (L.type === 'run') h += runEditor();
    else h += boulderEditor();
    if (L.type === 'kraft') { var auto = L.editId ? '' : UI.calcTimes(L).total; h += '<label class="field">Dauer des Trainings (Min)<input class="inp" id="durinp" inputmode="numeric" data-in="ldur" value="' + esc(L.durMin) + '" placeholder="' + (auto > 0 ? Math.max(1, Math.round(auto / 60)) : '–') + '"></label><div class="small mut" style="margin-top:-8px">' + (L.editId ? 'Leer lassen, um die gespeicherte Dauer zu behalten.' : 'Wird aus den eingetragenen Sätzen gemessen. Du kannst den Wert überschreiben.') + '</div>'; }
    h += '<label class="field">Notiz<textarea class="inp" data-in="lnote" rows="2" placeholder="optional">' + esc(L.note) + '</textarea></label>';
    h += '<button class="btn primary block" data-act="logSave">Speichern</button>';
    return h + '</div>';
  }

  function strengthEditor(ex) {
    var S = UI.state(), h = '';
    L.exercises.forEach(function (e, ei) {
      var d = ex[e.ex]; if (!d) return;
      var ser = E.exerciseSeries(S.sessions.filter(function (s) { return s.id !== L.editId; }), e.ex), sug = E.suggestNext(ser, d.step), last = ser[ser.length - 1];
      var hint = last ? 'Zuletzt ' + UI.fdate(last.date) + ': ' + UI.fmt(last.workKg, 2) + ' kg × ' + last.reps.join('/') + (sug && sug.up ? ' → heute ' + UI.fmt(sug.kg, 2) + ' kg probieren' : '') : 'Noch keine Daten';
      h += '<section class="exc"><div class="exh"><div><h3>' + esc(d.n) + '</h3><div class="hint">' + esc(hint) + '</div></div><div class="row" style="gap:0;margin:-6px -6px 0 0;flex:none"><button class="icon-btn" style="width:40px;height:40px;opacity:' + (ei === 0 ? '.3' : '1') + '"' + (ei === 0 ? ' disabled' : '') + ' data-act="moveEx" data-e="' + ei + '" data-d="-1" aria-label="Übung nach oben">' + UI.icon('up', 20) + '</button><button class="icon-btn" style="width:40px;height:40px;opacity:' + (ei === L.exercises.length - 1 ? '.3' : '1') + '"' + (ei === L.exercises.length - 1 ? ' disabled' : '') + ' data-act="moveEx" data-e="' + ei + '" data-d="1" aria-label="Übung nach unten">' + UI.icon('down', 20) + '</button><button class="icon-btn" style="width:40px;height:40px" data-act="exMenu" data-e="' + ei + '" aria-label="Übung entfernen">' + UI.icon('x', 20) + '</button></div></div>';
      h += '<div class="heads' + (e.lr ? ' lr' : '') + '"><span>#</span><span>KG</span>' + (e.lr ? '<span>L</span><span>R</span>' : '<span>WDH</span>') + '<span></span></div>';
      e.sets.forEach(function (s, si) {
        function inp(f, ph, mode) { return '<input class="inp" inputmode="' + (mode || 'decimal') + '" data-in="set" data-e="' + ei + '" data-s="' + si + '" data-f="' + f + '" value="' + esc(s[f]) + '" placeholder="' + esc(ph) + '">'; }
        h += '<div class="setrow' + (e.lr ? ' lr' : '') + (s.w ? ' w' : '') + '"><button class="n" data-act="warm" data-e="' + ei + '" data-s="' + si + '" aria-label="Aufwärmsatz umschalten" aria-pressed="' + !!s.w + '" style="min-height:46px">' + (si + 1) + '</button>' + inp('kg', '–') + (e.lr ? inp('l', s.ph, 'numeric') + inp('r', s.ph, 'numeric') : inp('reps', s.ph, 'numeric')) +
          '<button class="chk" data-act="delSet" data-e="' + ei + '" data-s="' + si + '" aria-label="Satz löschen">' + UI.icon('x', 18) + '</button></div>';
      });
      h += '<div class="row wrap"><button class="btn sm" data-act="addSet" data-e="' + ei + '">+ Satz</button><button class="btn sm" data-act="addDrop" data-e="' + ei + '">+ Dropset</button><button class="btn sm' + (e.lr ? '' : ' ghost') + '" data-act="toggleLR" data-e="' + ei + '" aria-pressed="' + !!e.lr + '">Links/Rechts</button></div>';
      h += '<input class="inp left" data-in="exnote" data-e="' + ei + '" value="' + esc(e.note) + '" placeholder="Notiz zur Übung (z. B. Griffweite)"></section>';
    });
    h += '<button class="btn ghost block" data-act="addEx">+ Übung hinzufügen</button>';
    // Cardio nach dem Training (Stepmaster)
    var sm = L.cardio.filter(function (c) { return c.kind === 'stepmaster'; })[0];
    h += '<section class="card"><div class="row between"><b>Stepmaster danach</b><button class="chip' + (sm ? ' on' : '') + '" data-act="toggleStep" aria-pressed="' + !!sm + '">' + (sm ? 'Ja' : 'Nein') + '</button></div>' +
      (sm ? '<div class="grid2" style="margin-top:10px"><label class="field">Minuten<input class="inp" inputmode="numeric" data-in="stepmin" value="' + esc(sm.min) + '"></label><label class="field">Kalorien<input class="inp" inputmode="numeric" data-in="stepkcal" value="' + esc(sm.kcal || '') + '" placeholder="–"></label></div>' : '') + '</section>';
    return h;
  }

  function runEditor() {
    var km = UI.num(L.km), sec = UI.num(L.h) * 3600 + UI.num(L.m) * 60 + UI.num(L.s), pace = km > 0 && sec > 0 ? UI.pace({ km: km, sec: sec }) : '–';
    var h = '<section class="card stack"><div class="grid2"><label class="field">Distanz (km)<input class="inp" inputmode="decimal" data-in="lf" data-f="km" value="' + esc(L.km) + '" placeholder="5,0"></label><label class="field">Ø Puls<input class="inp" inputmode="numeric" data-in="lf" data-f="hr" value="' + esc(L.hr) + '" placeholder="–"></label></div>' +
      '<div class="grid3"><label class="field">Std<input class="inp" inputmode="numeric" data-in="lf" data-f="h" value="' + esc(L.h) + '" placeholder="0"></label><label class="field">Min<input class="inp" inputmode="numeric" data-in="lf" data-f="m" value="' + esc(L.m) + '" placeholder="30"></label><label class="field">Sek<input class="inp" inputmode="numeric" data-in="lf" data-f="s" value="' + esc(L.s) + '" placeholder="0"></label></div>' +
      '<div class="row between"><span class="mut">Pace</span><b id="pacev" style="font-family:var(--disp);font-size:22px">' + pace + ' /km</b></div></section>';
    h += '<div><div class="lbl" style="margin-bottom:8px">Art</div><div class="chips">' + Object.keys(D.RUN_KINDS).map(function (k) { return '<button class="chip' + (L.kind === k ? ' on' : '') + '" data-act="runKind" data-k="' + k + '" aria-pressed="' + (L.kind === k) + '">' + D.RUN_KINDS[k].n + '</button>'; }).join('') + '</div></div>';
    return h;
  }

  function boulderEditor() {
    var h = '<section class="card stack"><div class="grid2"><label class="field">Dauer (min)<input class="inp" inputmode="numeric" data-in="lf" data-f="min" value="' + esc(L.min) + '" placeholder="90"></label><label class="field">Halle<input class="inp left" data-in="lf" data-f="hall" value="' + esc(L.hall) + '" placeholder="optional"></label></div>' +
      '<div><div class="lbl" style="margin-bottom:8px">Belastung (RPE 1–10)</div><div class="row"><div class="stepper"><button data-act="rpe" data-d="-1" aria-label="weniger">−</button><output id="rpev">' + L.rpe + '</output><button data-act="rpe" data-d="1" aria-label="mehr">+</button></div></div></div></section>';
    h += '<section class="card"><div class="lbl" style="margin-bottom:6px">Geschaffte Routen je Grad</div>' + D.BOULDER_GRADES.map(function (g) {
      var n = L.routes[g] || 0;
      return '<div class="row between" style="padding:6px 0;border-top:1px solid var(--s3)"><b style="font-family:var(--disp);font-size:18px">' + g + '</b><div class="stepper"><button data-act="route" data-g="' + g + '" data-d="-1" aria-label="weniger ' + g + '">−</button><output>' + n + '</output><button data-act="route" data-g="' + g + '" data-d="1" aria-label="mehr ' + g + '">+</button></div></div>';
    }).join('') + '</section>';
    return h;
  }

  /* ---------- Handler ---------- */
  function ev(el) { return L.exercises[+el.dataset.e]; }
  UI.ins.ldate = function (el) { L.date = el.value || UI.today(); persistDraft(); };
  UI.ins.lnote = function (el) { L.note = el.value; persistDraft(); };
  UI.ins.exnote = function (el) { ev(el).note = el.value; persistDraft(); };
  UI.ins.set = function (el) {
    var st = ev(el).sets[+el.dataset.s], f = el.dataset.f;
    function has() { return !!(UI.num(st.reps) || UI.num(st.l) || UI.num(st.r)); }
    var had = has(); st[f] = el.value;
    if (f !== 'kg') {
      if (!had && has()) { st.ts = Date.now(); UI.timerStart(); durHint(); }
      else if (had && !has()) { delete st.ts; durHint(); }
    }
    persistDraft();
  };
  function durHint() { var el = document.getElementById('durinp'); if (el && !L.editId) { var t = UI.calcTimes(L).total; el.placeholder = t > 0 ? String(Math.max(1, Math.round(t / 60))) : '–'; } }
  UI.ins.ldur = function (el) { L.durMin = el.value; persistDraft(); };
  UI.acts.moveEx = function (el) {
    var i = +el.dataset.e, j = i + +el.dataset.d; if (j < 0 || j >= L.exercises.length) return;
    var t = L.exercises[i]; L.exercises[i] = L.exercises[j]; L.exercises[j] = t; persistDraft(); UI.render();
  };
  UI.ins.lf = function (el) {
    L[el.dataset.f] = el.value; persistDraft();
    var p = document.getElementById('pacev'); if (p) { var km = UI.num(L.km), sec = UI.num(L.h) * 3600 + UI.num(L.m) * 60 + UI.num(L.s); p.textContent = (km > 0 && sec > 0 ? UI.pace({ km: km, sec: sec }) : '–') + ' /km'; }
  };
  UI.ins.stepmin = function (el) { L.cardio.filter(function (c) { return c.kind === 'stepmaster'; })[0].min = el.value; persistDraft(); };
  UI.ins.stepkcal = function (el) { L.cardio.filter(function (c) { return c.kind === 'stepmaster'; })[0].kcal = el.value; persistDraft(); };
  UI.acts.toggleStep = function () { var i = -1; L.cardio.forEach(function (c, k) { if (c.kind === 'stepmaster') i = k; }); if (i >= 0) L.cardio.splice(i, 1); else L.cardio.push({ kind: 'stepmaster', min: '', kcal: '' }); persistDraft(); UI.render(); };
  UI.acts.runKind = function (el) { L.kind = el.dataset.k; persistDraft(); UI.render(); };
  UI.acts.rpe = function (el) { L.rpe = Math.max(1, Math.min(10, L.rpe + +el.dataset.d)); persistDraft(); document.getElementById('rpev').textContent = L.rpe; };
  UI.acts.route = function (el) { var g = el.dataset.g, n = Math.max(0, (L.routes[g] || 0) + +el.dataset.d); if (n) L.routes[g] = n; else delete L.routes[g]; persistDraft(); UI.render(); };
  UI.acts.warm = function (el) { var s = ev(el).sets[+el.dataset.s]; s.w = !s.w; persistDraft(); UI.render(); };
  UI.acts.delSet = function (el) { ev(el).sets.splice(+el.dataset.s, 1); persistDraft(); UI.render(); };
  UI.acts.addSet = function (el) { var e = ev(el), l = e.sets[e.sets.length - 1] || { kg: '', ph: 10 }; e.sets.push({ kg: l.kg, reps: '', l: '', r: '', w: false, ph: l.ph }); persistDraft(); UI.render(); };
  UI.acts.addDrop = function (el) {
    var e = ev(el), l = e.sets[e.sets.length - 1] || { kg: '', ph: 8 }, kg = UI.num(l.kg);
    e.sets.push({ kg: kg ? String(Math.round(kg * 0.8 * 2) / 2).replace('.', ',') : '', reps: '', l: '', r: '', w: false, ph: 8 }); persistDraft(); UI.render();
  };
  UI.acts.toggleLR = function (el) { var e = ev(el); e.lr = !e.lr; persistDraft(); UI.render(); };
  UI.acts.exMenu = function (el) { var i = +el.dataset.e; if (!confirm('Übung aus dieser Einheit entfernen?')) return; L.exercises.splice(i, 1); persistDraft(); UI.render(); };
  UI.acts.logCancel = function () {
    var dirty = L && (L.exercises.length || L.km || L.min || L.m);
    if (dirty && !confirm('Entwurf verwerfen?')) return;
    UI.timerStop(); L = null; UI.state().draft = null; UI.save(); UI.render();
  };

  /* ---------- Übungsauswahl ---------- */
  UI.acts.addEx = function () { pickSheet(''); };
  function pickSheet(q) {
    var ex = UI.exMap(), ids = Object.keys(ex), have = L.exercises.map(function (e) { return e.ex; });
    var split = L.split && L.split !== 'free' ? L.split : null;
    ids = ids.filter(function (id) { return !q || ex[id].n.toLowerCase().indexOf(q.toLowerCase()) >= 0; });
    ids.sort(function (a, b) { var pa = split && ex[a].split === split ? 0 : 1, pb = split && ex[b].split === split ? 0 : 1; return pa - pb || ex[a].n.localeCompare(ex[b].n, 'de'); });
    var h = '<div class="row between"><h2>Übung wählen</h2><button class="icon-btn" data-act="closeSheet" aria-label="Schließen">' + UI.icon('x') + '</button></div>' +
      '<input class="inp left" id="pickq" data-in="pickq" placeholder="Suchen" value="' + esc(q) + '" autocomplete="off"><div class="pick" id="picklist">' +
      ids.map(function (id) { var m = Object.keys(ex[id].mu).sort(function (a, b) { return ex[id].mu[b] - ex[id].mu[a]; })[0]; return '<button data-act="pickEx" data-id="' + id + '"' + (have.indexOf(id) >= 0 ? ' disabled style="opacity:.4"' : '') + '><span>' + esc(ex[id].n) + '</span><span class="small mut">' + (UI.MU[m] ? UI.MU[m].n : '') + '</span></button>'; }).join('') + '</div>' +
      '<button class="btn block" data-act="customEx">Eigene Übung anlegen</button>';
    UI.openSheet(h);
    var inp = document.getElementById('pickq'); if (inp && q) { inp.focus(); inp.setSelectionRange(q.length, q.length); }
  }
  UI.ins.pickq = function (el) {
    // nur Liste neu aufbauen, damit der Fokus im Suchfeld bleibt
    var ex = UI.exMap(), q = el.value.toLowerCase(), have = L.exercises.map(function (e) { return e.ex; });
    var ids = Object.keys(ex).filter(function (id) { return !q || ex[id].n.toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return ex[a].n.localeCompare(ex[b].n, 'de'); });
    document.getElementById('picklist').innerHTML = ids.map(function (id) { var m = Object.keys(ex[id].mu).sort(function (a, b) { return ex[id].mu[b] - ex[id].mu[a]; })[0]; return '<button data-act="pickEx" data-id="' + id + '"' + (have.indexOf(id) >= 0 ? ' disabled style="opacity:.4"' : '') + '><span>' + esc(ex[id].n) + '</span><span class="small mut">' + (UI.MU[m] ? UI.MU[m].n : '') + '</span></button>'; }).join('');
  };
  UI.acts.pickEx = function (el) { L.exercises.push(newEx(el.dataset.id)); persistDraft(); UI.closeSheet(); UI.render(); };
  UI.acts.customEx = function () {
    var h = '<div class="row between"><h2>Eigene Übung</h2><button class="icon-btn" data-act="closeSheet" aria-label="Schließen">' + UI.icon('x') + '</button></div>' +
      '<label class="field">Name<input class="inp left" id="cxn" placeholder="z. B. Face Pulls"></label>' +
      '<label class="field">Hauptmuskel<select class="inp left" id="cxm">' + D.MUSCLES.map(function (m) { return '<option value="' + m.k + '">' + m.n + '</option>'; }).join('') + '</select></label>' +
      '<label class="field">Nebenmuskel (optional)<select class="inp left" id="cxs"><option value="">–</option>' + D.MUSCLES.map(function (m) { return '<option value="' + m.k + '">' + m.n + '</option>'; }).join('') + '</select></label>' +
      '<button class="btn primary block" data-act="customExSave">Anlegen und hinzufügen</button>';
    UI.openSheet(h);
  };
  UI.acts.customExSave = function () {
    var n = document.getElementById('cxn').value.trim(), m = document.getElementById('cxm').value, s = document.getElementById('cxs').value;
    if (!n) { UI.toast('Bitte einen Namen eingeben'); return; }
    var id = 'c_' + UI.uid(), mu = {}; mu[m] = 1; if (s && s !== m) mu[s] = .5;
    UI.state().customEx[id] = { n: n, split: UI.MU[m].g === 'core' ? 'core' : UI.MU[m].g, mu: mu, step: 2.5, custom: true };
    L.exercises.push(newEx(id)); persistDraft(); UI.closeSheet(); UI.render();
  };

  /* ---------- Speichern ---------- */
  function numOrNull(v) { var x = UI.num(v); return x > 0 ? x : null; }
  UI.acts.logSave = function () {
    var S = UI.state(), s = { id: L.editId || 'u' + Date.now().toString(36), date: L.date, type: L.type, src: 'user' };
    if (L.note.trim()) s.note = L.note.trim();
    if (L.date === UI.today()) { var nw = new Date(); s.time = (nw.getHours() < 10 ? '0' : '') + nw.getHours() + ':' + (nw.getMinutes() < 10 ? '0' : '') + nw.getMinutes(); }
    if (L.type === 'kraft') {
      var tm = UI.calcTimes(L);
      s.split = L.split || 'free'; s.title = UI.TYPE[s.split] ? UI.TYPE[s.split].n : 'Kraft'; s.exercises = [];
      L.exercises.forEach(function (e) {
        var sets = [];
        e.sets.forEach(function (x) {
          var kg = UI.num(x.kg);
          if (e.lr) { var l = Math.round(UI.num(x.l)), r = Math.round(UI.num(x.r)); if (l > 0 || r > 0) { var o = { kg: kg, reps: Math.max(l, r), l: l, r: r }; if (x.w) o.w = 1; sets.push(o); } }
          else { var reps = Math.round(UI.num(x.reps)); if (reps > 0) { var o2 = { kg: kg, reps: reps }; if (x.w) o2.w = 1; sets.push(o2); } }
        });
        if (sets.length) { var eo = { ex: e.ex, sets: sets }; if (e.note && e.note.trim()) eo.note = e.note.trim(); var sec = !L.editId && tm.per[e.ex] ? Math.round(tm.per[e.ex]) : (e.sec || 0); if (sec > 0) eo.sec = sec; s.exercises.push(eo); }
      });
      var dm = Math.round(UI.num(L.durMin)); if (dm > 0) s.dur = dm; else if (!L.editId && tm.total > 0) s.dur = Math.max(1, Math.round(tm.total / 60)); else if (L.oldDur) s.dur = L.oldDur;
      var sm = L.cardio.filter(function (c) { return c.kind === 'stepmaster' && UI.num(c.min) > 0; })[0];
      if (sm) s.cardio = [{ kind: 'stepmaster', min: UI.num(sm.min), kcal: numOrNull(sm.kcal) || undefined }];
      if (!s.exercises.length && !s.cardio) { UI.toast('Trage mindestens einen Satz mit Wiederholungen ein'); return; }
    } else if (L.type === 'run') {
      s.km = UI.num(L.km); s.sec = Math.round(UI.num(L.h) * 3600 + UI.num(L.m) * 60 + UI.num(L.s)); s.kind = L.kind; if (numOrNull(L.hr)) s.hr = numOrNull(L.hr);
      if (!(s.km > 0) || !(s.sec > 0)) { UI.toast('Distanz und Zeit eintragen'); return; }
    } else {
      s.min = Math.round(UI.num(L.min)); s.rpe = L.rpe; s.routes = L.routes; if (L.hall.trim()) s.hall = L.hall.trim();
      if (!(s.min > 0)) { UI.toast('Dauer eintragen'); return; }
    }
    var i = -1; S.sessions.forEach(function (x, k) { if (x.id === s.id) i = k; });
    if (i >= 0) S.sessions[i] = s; else S.sessions.push(s);
    UI.timerStop(); L = null; S.draft = null; UI.save(); UI.toast('Gespeichert'); UI.V.tab = 'home'; UI.go('home');
  };

  /* ---------- Bearbeiten ---------- */
  UI.acts.editSession = function (el) {
    var S = UI.state(), s = S.sessions.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!s) return;
    var ex = UI.exMap();
    L = { editId: s.id, type: s.type, split: s.split || null, date: s.date, exercises: [], cardio: [], note: s.note || '', km: '', h: '', m: '', s: '', kind: s.kind || 'locker', hr: s.hr || '', min: s.min || '', hall: s.hall || '', rpe: s.rpe || 6, routes: JSON.parse(JSON.stringify(s.routes || {})), t0: Date.now(), durMin: '', oldDur: s.dur || 0 };
    if (s.type === 'run') { L.km = String(s.km).replace('.', ','); var sec = s.sec || 0; L.h = sec >= 3600 ? Math.floor(sec / 3600) : ''; L.m = Math.floor(sec % 3600 / 60); L.s = sec % 60; }
    if (s.type === 'kraft') {
      (s.exercises || []).forEach(function (e) {
        if (!ex[e.ex]) return;
        var lr = (e.sets || []).some(function (x) { return x.l != null; });
        L.exercises.push({ ex: e.ex, lr: lr, note: e.note || '', sec: e.sec || 0, sets: (e.sets || []).map(function (x) { return { kg: String(x.kg).replace('.', ','), reps: lr ? '' : String(x.reps), l: x.l != null ? String(x.l) : '', r: x.r != null ? String(x.r) : '', w: !!x.w, ph: x.reps }; }) });
      });
      (s.cardio || []).forEach(function (c) { L.cardio.push({ kind: c.kind, min: c.min || '', kcal: c.kcal || '' }); });
    }
    persistDraft(); UI.closeSheet(); UI.V.tab = 'log'; UI.go('log');
  };
})(window);
