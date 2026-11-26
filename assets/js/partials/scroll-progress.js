document.addEventListener('DOMContentLoaded', function() {
  const progressBar = document.querySelector('.scroll-progress-bar');

  if (!progressBar) return;

  /**
   * Update the scroll progress bar based on current scroll position.
   * polish D8: write a transform instead of `width`. Width is a layout property
   * and forced a reflow on every scroll frame; scaleX stays on the compositor.
   */
  function updateScrollProgress() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollProgress = scrollHeight > 0 ? scrollTop / scrollHeight : 0;
    progressBar.style.transform = 'scaleX(' + scrollProgress + ')';
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });

  // polish D1: the bar element is body-level (never swapped), but the new page's
  // scrollHeight differs, so recompute once after each SPA content swap.
  window.goliteUpdateScrollProgress = updateScrollProgress;
  if (window.goliteRegisterInit) window.goliteRegisterInit(updateScrollProgress);

  updateScrollProgress();
});