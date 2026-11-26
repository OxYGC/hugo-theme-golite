/**
 * polish D1 — SPA navigation shell.
 *
 * Intercepts same-origin, same-document, ordinary navigations and swaps ONLY
 * `.main-wrap` + `.site-toc` in place, so the persistent layers (top bar,
 * bottom marquee, always-on music player, settings, <head> styles/scripts)
 * never reload — which is what keeps the netease audio continuous across pages.
 *
 * Contract:
 *  - kill-switch `params.spa.enabled` (window.siteSpa.enabled) — off => no-op,
 *    site stays a fully working multi-page static site (also true with JS off).
 *  - any fetch / parse / missing-container error => `location.assign(href)`
 *    native full navigation; never left half-swapped or blank.
 *  - after every swap it re-runs `window.goliteOnPageSwap(document)` so content
 *    widgets re-bind to the new DOM (see core/page-swap.js).
 *  - forwards/back via `popstate` restore content + the scrollY recorded per entry.
 */
(function () {
  'use strict';

  var cfg = window.siteSpa;
  if (!cfg || cfg.enabled === false) return;
  if (window.__goliteSpaBooted) return;
  window.__goliteSpaBooted = true;

  // We manage scroll restoration ourselves (restore recorded scrollY per entry).
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  var MAIN_SELECTOR = '.main-wrap';
  var TOC_SELECTOR = '.site-toc';
  var searchListInjected = false;

  /**
   * Decide whether a clicked anchor should be handled inside the shell.
   * Everything excluded keeps native full-page behaviour.
   * @param {Element|null} a
   * @returns {boolean}
   */
  function shouldIntercept(a) {
    if (!a || a.tagName !== 'A') return false;
    if (a.getAttribute('href') == null) return false;
    // new tab / window / framed targets
    if (a.target && a.target !== '' && a.target.toLowerCase() !== '_self') return false;
    // explicit opt-outs
    if (a.hasAttribute('download')) return false;
    if (a.hasAttribute('data-no-spa') || a.closest('[data-no-spa]')) return false;
    var rel = (a.getAttribute('rel') || '').toLowerCase().split(/\s+/);
    if (rel.indexOf('external') !== -1) return false;

    var url;
    try { url = new URL(a.href, window.location.href); } catch (e) { return false; }

    // only http(s): lets mailto:/tel:/data:/javascript:/custom protocols pass through
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    // same origin only
    if (url.origin !== window.location.origin) return false;
    // same document (in-page anchor, incl. hash-only) -> native scroll
    if (url.pathname === window.location.pathname && url.search === window.location.search) return false;

    return true;
  }

  /**
   * Copy attributes + text of inline scripts in the swapped region into fresh
   * <script> nodes so they execute (innerHTML-inserted scripts never run).
   * This is how giscus comments (and any content-embedded script) (re)mount.
   * @param {ParentNode} root
   */
  function reexecScripts(root) {
    var scripts = Array.prototype.slice.call(root.querySelectorAll('script'));
    scripts.forEach(function (old) {
      var s = document.createElement('script');
      Array.prototype.forEach.call(old.attributes, function (attr) {
        s.setAttribute(attr.name, attr.value);
      });
      s.text = old.text;
      old.parentNode.replaceChild(s, old);
    });
  }

  /**
   * Replace the persistent body's three `site-*` layout classes with the new doc's.
   * @param {Document} doc
   */
  function syncBodyClass(doc) {
    var classList = document.body.classList;
    Array.prototype.slice.call(classList)
      .filter(function (c) { return c.indexOf('site-') === 0; })
      .forEach(function (c) { classList.remove(c); });
    (doc.body.className || '').split(/\s+/).forEach(function (c) {
      if (c && c.indexOf('site-') === 0) classList.add(c);
    });
  }

  /**
   * Swap `.main-wrap` and reconcile `.site-toc` (add / update / remove) so the
   * shell follows the target page's TOC visibility.
   * @param {Document} doc
   * @returns {boolean} true on success, false if the doc is unusable
   */
  function swapContent(doc) {
    var newMain = doc.querySelector(MAIN_SELECTOR);
    if (!newMain) return false;

    var main = document.querySelector(MAIN_SELECTOR);
    main.innerHTML = newMain.innerHTML;

    var newToc = doc.querySelector(TOC_SELECTOR);
    var curToc = document.querySelector(TOC_SELECTOR);
    if (newToc && curToc) {
      curToc.innerHTML = newToc.innerHTML;
    } else if (newToc && !curToc) {
      var frag = document.createRange().createContextualFragment(newToc.outerHTML);
      main.parentNode.insertBefore(frag, main.nextSibling);
    } else if (!newToc && curToc) {
      curToc.parentNode.removeChild(curToc);
    }

    document.title = doc.title;
    syncBodyClass(doc);
    return true;
  }

  /**
   * If the target is the search page and its list module was never loaded on this
   * document (non-search first landing), inject it now; it self-inits once loaded.
   * @param {Document} doc
   */
  function reconcileScripts(doc) {
    var isSearch = /(^|\s)site-type-search(\s|$)/.test(doc.body.className || '');
    if (isSearch && !window.__goliteSearchListLoaded && !searchListInjected && window.siteSearch && window.siteSearch.listUrl) {
      searchListInjected = true;
      var s = document.createElement('script');
      s.src = window.siteSearch.listUrl;
      s.defer = true;
      document.head.appendChild(s);
    }
  }

  /**
   * Position scroll for the freshly rendered page within the same frame.
   * @param {string} hash
   * @param {number} [restoreY] recorded scrollY (back/forward), else top.
   */
  function applyScroll(hash, restoreY) {
    if (hash && hash.length > 1) {
      var id;
      try { id = decodeURIComponent(hash.slice(1)); } catch (e) { id = hash.slice(1); }
      var el = document.getElementById(id);
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo(0, typeof restoreY === 'number' ? restoreY : 0);
  }

  /**
   * Record the current scroll offset onto the current history entry so a later
   * back/forward can restore it.
   */
  function saveCurrentScroll() {
    history.replaceState(Object.assign({}, history.state, { scrollY: window.scrollY }), '');
  }

  var busy = false;

  /**
   * Perform an in-shell navigation to `url`.
   * @param {URL} url
   * @param {Object} [opts] push=true for a fresh link nav; restoreScroll for back/forward
   */
  function navigate(url, opts) {
    opts = opts || {};
    var full = url.href;

    fetch(full, { credentials: 'same-origin' })
      .then(function (res) {
        var type = res.headers.get('content-type') || '';
        if (!res.ok || type.indexOf('text/html') === -1) {
          throw new Error('unusable response');
        }
        return res.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        if (!swapContent(doc)) throw new Error('no main-wrap in response');

        reconcileScripts(doc);

        if (typeof window.goliteHighlightCode === 'function') {
          window.goliteHighlightCode(document.querySelector(MAIN_SELECTOR));
        }
        reexecScripts(document.querySelector(MAIN_SELECTOR));
        var toc = document.querySelector(TOC_SELECTOR);
        if (toc) reexecScripts(toc);

        if (window.goliteOnPageSwap) window.goliteOnPageSwap(document);

        if (opts.push) {
          history.pushState({ scrollY: 0 }, '', full);
        }
        applyScroll(url.hash, opts.restoreScroll);
        busy = false;
      })
      .catch(function () {
        // Any failure => bail out of the shell and let the browser navigate fully.
        busy = false;
        window.location.assign(full);
      });
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    if (e.button !== undefined && e.button !== 0) return; // left click only
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // modifiers => new tab etc.

    var a = e.target.closest ? e.target.closest('a') : null;
    if (!shouldIntercept(a)) return;

    e.preventDefault();
    if (busy) { window.location.assign(a.href); return; }
    busy = true;
    saveCurrentScroll();
    navigate(new URL(a.href, window.location.href), { push: true });
  });

  window.addEventListener('popstate', function (e) {
    // Hash-only change on the same document: native handles the scroll.
    var url = new URL(window.location.href);
    busy = true;
    saveCurrentScroll();
    navigate(url, { push: false, restoreScroll: e.state ? e.state.scrollY : undefined });
  });

  // Seed the initial entry so the first back can restore our scroll to it.
  history.replaceState({ scrollY: window.scrollY }, '');

  // Expose the interception predicate for tests / external introspection.
  window.goliteSpaShouldIntercept = shouldIntercept;
})();
