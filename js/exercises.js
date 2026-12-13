/* Stammdaten: Muskelgruppen, Übungen, Splits, Lauf-/Boulder-Parameter */
(function (root) {
  var MUSCLES = [
    { k: 'brust',     n: 'Brust',                g: 'push', rest: 60, target: 10 },
    { k: 'schulter',  n: 'Schulter (vorn/seitl.)', g: 'push', rest: 48, target: 10 },
    { k: 'trizeps',   n: 'Trizeps',              g: 'push', rest: 48, target: 8 },
    { k: 'hschulter', n: 'Hintere Schulter',     g: 'pull', rest: 48, target: 6 },
    { k: 'ruecken',   n: 'Rückenmitte & Trapez', g: 'pull', rest: 60, target: 10 },
    { k: 'lat',       n: 'Latissimus',           g: 'pull', rest: 60, target: 8 },
    { k: 'bizeps',    n: 'Bizeps',               g: 'pull', rest: 48, target: 8 },
    { k: 'unterarm',  n: 'Unterarm',             g: 'pull', rest: 36, target: 4 },
    { k: 'uruecken',  n: 'Unterer Rücken',       g: 'legs', rest: 72, target: 3 },
    { k: 'quad',      n: 'Quadrizeps',           g: 'legs', rest: 72, target: 8 },
    { k: 'ham',       n: 'Beinbizeps',           g: 'legs', rest: 72, target: 6 },
    { k: 'glutes',    n: 'Gesäß',                g: 'legs', rest: 72, target: 6 },
    { k: 'adduktor',  n: 'Adduktoren',           g: 'legs', rest: 48, target: 3 },
    { k: 'waden',     n: 'Waden',                g: 'legs', rest: 36, target: 6 },
    { k: 'bauch',     n: 'Bauch',                g: 'core', rest: 36, target: 6 }
  ];
  var GROUPS = { push: 'Push', pull: 'Pull', legs: 'Beine & unterer Rücken', core: 'Core' };

  // mu = Beitrag pro Satz (1 = Hauptmuskel, <1 = Hilfsmuskel)
  function E(n, split, mu, o) { var x = { n: n, split: split, mu: mu }; for (var k in (o || {})) x[k] = o[k]; return x; }
  var EXERCISES = {
    chestpress: E('Brustpresse / Bankdrücken', 'push', { brust: 1, trizeps: .4, schulter: .4 }, { step: 2.5 }),
    incline:    E('Schrägbank', 'push', { brust: 1, schulter: .5, trizeps: .4 }, { step: 2.5 }),
    fly:        E('Fly (Butterfly / Kabel)', 'push', { brust: 1 }, { step: 2.5 }),
    ohp:        E('Schulterdrücken (Maschine)', 'push', { schulter: 1, trizeps: .5 }, { step: 2.5 }),
    ohp_db:     E('Schulterdrücken (Kurzhantel)', 'push', { schulter: 1, trizeps: .5 }, { step: 1 }),
    lr:         E('Seitheben (Maschine / Kabel)', 'push', { schulter: 1 }, { step: 2.5 }),
    lr_db:      E('Seitheben (Kurzhantel)', 'push', { schulter: 1 }, { step: 1 }),
    tri_cable:  E('Trizeps Pushdown (Kabel)', 'push', { trizeps: 1 }, { step: 1.25 }),
    tri_machine:E('Trizeps Maschine', 'push', { trizeps: 1 }, { step: 2.5 }),
    tri_oh:     E('Trizeps Overhead', 'push', { trizeps: 1 }, { step: 1.25 }),
    reardelt:   E('Reverse Fly / hintere Schulter', 'pull', { hschulter: 1, ruecken: .3 }, { step: 2.5 }),
    rows:       E('Rudern (Maschine)', 'pull', { ruecken: 1, lat: .5, bizeps: .4, hschulter: .3 }, { step: 2.5 }),
    dprow:      E('Dual Pulley Row', 'pull', { ruecken: 1, uruecken: .4, lat: .4, bizeps: .3 }, { step: 1.5 }),
    barbrow:    E('Langhantelrudern', 'pull', { ruecken: 1, lat: .5, uruecken: .4, bizeps: .4, unterarm: .2 }, { step: 2.5 }),
    latpull:    E('Latzug', 'pull', { lat: 1, bizeps: .4, ruecken: .3 }, { step: 2.5 }),
    latrow:     E('Lat-Row (Maschine)', 'pull', { lat: 1, ruecken: .6, bizeps: .3 }, { step: 2.5 }),
    pullup:     E('Klimmzüge', 'pull', { lat: 1, bizeps: .5, ruecken: .4 }, { bw: true, step: 1 }),
    assisted:   E('Assisted Pull-ups', 'pull', { lat: 1, bizeps: .5, ruecken: .4 }, { assist: true, step: 2.5 }),
    deadlift:   E('Kreuzheben', 'legs', { uruecken: 1, glutes: .5, ham: .5, ruecken: .5, unterarm: .3 }, { step: 5 }),
    bicurl:     E('Bizeps Curls', 'pull', { bizeps: 1, unterarm: .3 }, { step: 1 }),
    curlmachine:E('Curl-Maschine', 'pull', { bizeps: 1 }, { step: 2.5 }),
    hammer:     E('Hammer Curls', 'pull', { unterarm: .6, bizeps: .6 }, { step: 1 }),
    preacher:   E('Preacher Curls', 'pull', { bizeps: 1 }, { step: 1 }),
    spider:     E('Spider Curls', 'pull', { bizeps: 1 }, { step: 1 }),
    ezcurl:     E('EZ-Curls', 'pull', { bizeps: 1 }, { step: 2.5 }),
    wrist:      E('Handgelenk-Curls', 'pull', { unterarm: 1 }, { step: 1 }),
    legpress:   E('Beinpresse', 'legs', { quad: 1, glutes: .5, adduktor: .2 }, { step: 5 }),
    squat:      E('Kniebeugen', 'legs', { quad: 1, glutes: .6, uruecken: .3, adduktor: .3 }, { step: 2.5 }),
    legcurl:    E('Beincurls', 'legs', { ham: 1 }, { step: 2.5 }),
    legext:     E('Beinstrecker', 'legs', { quad: 1 }, { step: 2.5 }),
    calf:       E('Wadenheben', 'legs', { waden: 1 }, { step: 5 }),
    abductor:   E('Abduktoren', 'legs', { glutes: .7 }, { step: 5 }),
    adductor:   E('Adduktoren', 'legs', { adduktor: 1 }, { step: 2.5 }),
    abs:        E('Bauchmaschine', 'core', { bauch: 1 }, { step: 2.5 }),
    torso:      E('Rumpfrotation', 'core', { bauch: 1 }, { step: 2.5 }),
    legraise:   E('Beinheben', 'core', { bauch: 1 }, { bw: true, step: 1 })
  };

  var SPLITS = {
    push: { n: 'Push',  mu: { brust: 1, schulter: 1, trizeps: .8 } },
    pull: { n: 'Pull',  mu: { ruecken: 1, lat: 1, bizeps: .8, hschulter: .6, unterarm: .4 } },
    legs: { n: 'Beine', mu: { quad: 1, ham: 1, glutes: .8, waden: .5, adduktor: .4, uruecken: .4 } }
  };

  // Belastung von Ausdauer & Bouldern in "Satz-Äquivalenten"
  var RUN_MU = { quad: .6, ham: .5, glutes: .5, waden: 1, adduktor: .2, bauch: .1 };
  var RUN_KINDS = { locker: { n: 'Locker / Zone 2', f: .8 }, tempo: { n: 'Tempo', f: 1.3 }, intervall: { n: 'Intervall', f: 1.4 },
                    lang: { n: 'Langer Lauf', f: 1 }, k5: { n: '5 km', f: 1.1 } };
  var BOULDER_MU = { unterarm: 1, lat: .8, ruecken: .6, bizeps: .6, schulter: .3, bauch: .3, hschulter: .2 };
  var BOULDER_GRADES = ['4', '5', '6A', '6A+', '6B', '6B+', '6C', '6C+', '7A', '7A+', '7B+'];
  var STEP_MU = { quad: .5, glutes: .5, waden: .5 };

  var api = { MUSCLES: MUSCLES, GROUPS: GROUPS, EXERCISES: EXERCISES, SPLITS: SPLITS, RUN_MU: RUN_MU, RUN_KINDS: RUN_KINDS,
              BOULDER_MU: BOULDER_MU, BOULDER_GRADES: BOULDER_GRADES, STEP_MU: STEP_MU };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GymData = api;
})(typeof window !== 'undefined' ? window : globalThis);
