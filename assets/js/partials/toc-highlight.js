/**
 * polish D1: re-entrant. The IntersectionObserver lives at module scope so it
 * can be disconnected and rebuilt against the new headings after an SPA swap.
 *
 * polish D8: the visible ToC, its link list and the id -> link map are resolved
 * once per page instead of inside the observer callback. The callback used to
 * call getComputedStyle + querySelectorAll + a full classList sweep for every
 * intersecting heading, which ran on most scroll frames.
 */
(function() {
  'use strict';

  let observer = null;

  function init() {
    // Tear down the previous page's observers before rebinding.
    if (observer) {
      observer.disconnect();
      observer = null;
    }

    const config = document.querySelector('#toc-config');
    if (!config) return;

    const start = parseInt(config.dataset.start) || 2;
    const end = parseInt(config.dataset.end) || 3;
    const selectors = Array.from({ length: end - start + 1 }, (_, i) => `h${start + i}[id]`);
    const headings = document.querySelectorAll(selectors.join(', '));
    if (!headings.length) return;

    const tocRoot = getVisibleToc();
    if (!tocRoot) return;

    // Cache per page: link lookup by anchor id, so the scroll callback is O(1).
    const linkById = new Map();
    tocRoot.querySelectorAll('a').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (href.charAt(0) === '#') linkById.set(href.slice(1), link);
    });
    if (!linkById.size) return;

    let activeLink = null;

    observer = new IntersectionObserver(entries => {
      let nextActive = null;

      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const link = linkById.get(entry.target.getAttribute('id'));
        if (link) nextActive = link;
      });

      // Only touch the DOM when the active heading actually changed.
      if (!nextActive || nextActive === activeLink) return;
      if (activeLink) activeLink.classList.remove('active');
      nextActive.classList.add('active');
      activeLink = nextActive;
    }, {
      rootMargin: '0px 0px -70% 0px'
    });

    headings.forEach(heading => observer.observe(heading));
  }

  /**
   * Resolve the ToC container that is actually visible on this page.
   * @returns {HTMLElement|null}
   */
  function getVisibleToc() {
    const toc = document.querySelector('.site-toc');

    if (toc) {
      const style = window.getComputedStyle(toc);
      if (style.visibility === 'visible') {
        return toc.querySelector('#TableOfContents');
      }
    }

    return document.querySelector('#TableOfContents');
  }

  if (window.goliteRegisterInit) window.goliteRegisterInit(init);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
