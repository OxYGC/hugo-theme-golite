/**
 * refine D1 — sidebar Tab tree navigation.
 *
 * The sidebar lives in `aside` (outside the SPA swap region), so the two trees
 * are server-rendered once and stay resident. This script only:
 *   1. binds the Tab clicks once (toggle which pre-rendered tree is visible);
 *   2. recomputes the active leaf + owning Tab from the current URL, and re-runs
 *      that after every in-shell page swap via the goliteRegisterInit contract.
 */
(function () {
  'use strict';

  var tree = document.querySelector('.menu-tree');
  if (!tree) {
    return;
  }

  var tabs = Array.prototype.slice.call(tree.querySelectorAll('.menu-tab'));
  var panels = Array.prototype.slice.call(tree.querySelectorAll('.menu-tree-panel'));

  function selectTab(name) {
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-tree') === name;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach(function (panel) {
      panel.classList.toggle('active', panel.getAttribute('data-tree-panel') === name);
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      selectTab(tab.getAttribute('data-tree'));
    });
  });

  /**
   * Highlight the leaf matching the current path and switch to its owning Tab.
   */
  function syncActive() {
    var path = window.location.pathname;
    var matchedPanel = null;
    panels.forEach(function (panel) {
      var links = panel.querySelectorAll('.menu-tree-leaf a');
      Array.prototype.forEach.call(links, function (a) {
        var on = a.getAttribute('href') === path;
        a.classList.toggle('active', on);
        if (on) {
          matchedPanel = panel;
        }
      });
    });
    if (matchedPanel) {
      selectTab(matchedPanel.getAttribute('data-tree-panel'));
    }
  }

  syncActive();

  // spa-shell re-runs hooks *before* it calls history.pushState, so location is
  // still the previous URL at hook time. Defer to the next task so the swap's
  // pushState has committed and syncActive reads the real destination path.
  function resyncAfterSwap() {
    setTimeout(syncActive, 0);
  }

  if (window.goliteRegisterInit) {
    window.goliteRegisterInit(resyncAfterSwap);
  }
})();
