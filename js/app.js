/* Start, Router, Tabs, Event-Delegation, Service Worker */
(function (root) {
  'use strict';
  var UI = root.UI, TABS = [['home', 'Heute', 'home'], ['log', 'Eintragen', 'plus'], ['progress', 'Fortschritt', 'chart'], ['history', 'Verlauf', 'list']];

  UI.go = function (tab) { UI.V.tab = tab; if (location.hash !== '#/' + tab) location.hash = '#/' + tab; else UI.render(); };
  UI.render = function () {
    var tab = UI.V.tab, app = document.getElementById('app'), y = window.scrollY;
    var v = UI.views[tab] || UI.views.home;
    app.innerHTML = v();
    document.getElementById('tabbar').innerHTML = '<div class="in">' + TABS.map(function (t) {
      return '<a href="#/' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + UI.icon(t[2], 24) + '<span>' + t[1] + '</span></a>';
    }).join('') + '</div>';
    if (UI._keepScroll) window.scrollTo(0, y); UI._keepScroll = false;
  };
  function route() {
    var t = (location.hash.replace('#/', '') || 'home'); if (!UI.views[t]) t = 'home';
    var changed = t !== UI.V.tab; UI.V.tab = t; UI.render(); if (changed) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    if (el.dataset.bd && e.target !== el) return;       // Klick im Sheet schließt nicht
    var fn = UI.acts[el.dataset.act] || (el.dataset.act === 'closeSheet' ? UI.closeSheet : null);
    if (fn) { UI._keepScroll = true; fn(el, e); }
  });
  document.addEventListener('input', function (e) { var el = e.target.closest('[data-in]'); if (el && UI.ins[el.dataset.in]) UI.ins[el.dataset.in](el, e); });
  document.addEventListener('change', function (e) { var el = e.target.closest('[data-in]'); if (el && el.type === 'file' && UI.ins[el.dataset.in]) UI.ins[el.dataset.in](el, e); });
  window.addEventListener('pagehide', function () { root.Store.flush(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) root.Store.flush(); });

  root.Store.load().then(function () {
    UI.V.tab = (location.hash.replace('#/', '') || 'home'); if (!UI.views[UI.V.tab]) UI.V.tab = 'home';
    UI.render();
    if (UI.timerResume) UI.timerResume();
    root.Store.persist && root.Store.persist();
  }).catch(function (err) {
    document.getElementById('app').innerHTML = '<div class="card"><h2>Fehler beim Laden</h2><p class="mut">' + UI.esc(err && err.message) + '</p></div>';
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () { });
  }
})(window);
