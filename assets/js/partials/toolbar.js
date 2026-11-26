(function () {
  'use strict';

  // polish D4: toolbar scroll behaviour. Reuses the retired back-to-top
  // threshold convention (half a viewport). Top reveals past the threshold;
  // bottom hides once already near the page end so it is never a no-op.
  var TOP_RATIO = 0.5;
  var BOTTOM_EPS = 4; // px slack to treat "at the end" as reached

  var toolbar = document.querySelector('.toolbar');
  if (!toolbar) {
    return;
  }

  var topBtn = toolbar.querySelector('[data-action="top"]');
  var bottomBtn = toolbar.querySelector('[data-action="bottom"]');

  function prefersReduced() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function isNearBottom() {
    return window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - BOTTOM_EPS;
  }

  function updateState() {
    if (topBtn) {
      var threshold = window.innerHeight * TOP_RATIO;
      topBtn.classList.toggle('is-hidden', window.scrollY <= threshold);
    }
    if (bottomBtn) {
      bottomBtn.classList.toggle('is-hidden', isNearBottom());
    }
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' });
  }

  function scrollToBottom() {
    var target = document.documentElement.scrollHeight;
    window.scrollTo({ top: target, behavior: prefersReduced() ? 'auto' : 'smooth' });
  }

  if (topBtn) {
    topBtn.addEventListener('click', function (event) {
      event.preventDefault();
      scrollToTop();
    });
  }
  if (bottomBtn) {
    bottomBtn.addEventListener('click', function (event) {
      event.preventDefault();
      scrollToBottom();
    });
  }

  var ticking = false;
  function scheduleUpdate() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(function () {
        updateState();
        ticking = false;
      });
    }
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });

  // Recompute immediately after an SPA page swap (D1 contract). The toolbar
  // lives at body level and is never replaced, but its scroll-derived state
  // must resync to the new page's position on the same frame.
  window.addEventListener('golite:pageswap', updateState);
  window.goliteToolbarRefresh = updateState;

  // Initial paint: the page may load already scrolled (hash / restore).
  updateState();
})();
