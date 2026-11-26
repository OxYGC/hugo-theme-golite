(function () {
  'use strict';

  const SCROLL_THRESHOLD = 24;

  const topbar = document.querySelector('.site-topbar');
  if (!topbar) {
    return;
  }

  let ticking = false;

  /**
   * Sync the top bar glass state with scroll.
   */
  function updateState() {
    topbar.classList.toggle('topbar-scrolled', window.scrollY > SCROLL_THRESHOLD);
    ticking = false;
  }

  // Initial state: the page may load already scrolled (e.g. hash navigation
  // or the browser restoring scroll position). Hold the background transition
  // off for the first frame so this does not read as a visible fade-in (D16).
  topbar.classList.add('topbar-loading');
  updateState();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      topbar.classList.remove('topbar-loading');
    });
  });

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateState);
    }
  }, { passive: true });

  // polish D4: the back-to-top behaviour moved into the toolbar component
  // (assets/js/partials/toolbar.js).
})();
