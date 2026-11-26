/**
 * polish D8: while the page scrolls, downgrade the three fixed frosted layers
 * (top bar, left sidebar, marquee) to opaque backgrounds.
 *
 * Their `backdrop-filter: blur()` re-samples everything underneath on every
 * frame, which is the main source of scroll jank on long articles. A single
 * class on <html> lets CSS switch all of them off in one place, and the glass
 * comes back 140ms after the last scroll event (short enough to feel instant,
 * long enough that a continuous scroll never flickers).
 */
(function () {
  'use strict';

  if (window.__goliteScrollPerf) return;
  window.__goliteScrollPerf = true;

  const root = document.documentElement;
  const IDLE_DELAY = 140;

  let ticking = false;
  let idleTimer = null;

  function stopScrolling() {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    root.classList.remove('is-scrolling');
  }

  function markScrolling() {
    if (!root.classList.contains('is-scrolling')) {
      root.classList.add('is-scrolling');
    }

    if (idleTimer !== null) clearTimeout(idleTimer);
    idleTimer = setTimeout(stopScrolling, IDLE_DELAY);
  }

  // Coalesce every scroll event burst into one class write per frame.
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      markScrolling();
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  // Leaving the page mid-scroll must not leave the layers stuck in solid mode.
  window.addEventListener('pagehide', stopScrolling);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopScrolling();
  });
})();
