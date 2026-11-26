/**
 * polish D1 — SPA re-entry contract (loaded first, before any content module).
 *
 * Content-bound scripts keep their own DOMContentLoaded init for the first
 * full page load AND additionally register an idempotent `init` here. On every
 * in-shell navigation the spa-shell swaps `.main-wrap` / `.site-toc` and then
 * calls `window.goliteOnPageSwap(root)`, which re-runs every registered hook so
 * widgets (ToC highlight, reading time, i18n, toolbar, search list, ...) bind to
 * the freshly inserted DOM instead of the discarded one.
 *
 * The registry is intentionally dumb: it never fires on its own, so first-load
 * timing stays exactly as before and only real swaps trigger re-init.
 */
(function () {
  'use strict';

  var hooks = [];
  window.goliteSwapHooks = hooks;

  /**
   * Register an idempotent initializer to re-run after each SPA content swap.
   * Safe to call from a module that is loaded late (e.g. injected by the shell):
   * it is only ever invoked by goliteOnPageSwap, never eagerly here.
   * @param {function(ParentNode=): void} fn
   */
  window.goliteRegisterInit = function (fn) {
    if (typeof fn === 'function' && hooks.indexOf(fn) === -1) {
      hooks.push(fn);
    }
  };

  /**
   * Re-run every registered initializer against the (post-swap) document.
   * A single hook throwing must not prevent the rest from running.
   * @param {ParentNode} [root=document]
   */
  window.goliteOnPageSwap = function (root) {
    root = root || document;
    for (var i = 0; i < hooks.length; i++) {
      try {
        hooks[i](root);
      } catch (err) {
        console.error('[golite page-swap] init hook failed:', err);
      }
    }
    window.dispatchEvent(new CustomEvent('golite:pageswap', {
      detail: { url: window.location.href, root: root }
    }));
  };
})();
