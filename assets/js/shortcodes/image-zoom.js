(function() {
  'use strict';

  const rotateLandscapeImages = {{ site.Params.images.rotateLandscapeImages | default true }};

  /**
   * Set image's orientation by comparing width and height.
   * @param {HTMLImageElement} img
   */
  function setImageOrientation(img) {
    if (img.naturalWidth >= img.naturalHeight) {
      img.classList.add('landscape');
      img.classList.remove('portrait');
    } else {
      img.classList.add('portrait');
      img.classList.remove('landscape');
    }
  }

  /**
   * Set up the zoom-out overlay for a clicked content image.
   */
  function openZoomOverlay(img, rounded) {
    const overlay = document.querySelector('.image-overlay-wrap .image-overlay');
    if (!overlay) return;
    const selected = img.cloneNode(true);
    selected.id = 'image-selected';
    if (rounded) selected.classList.add('rounded');
    overlay.appendChild(selected);
  }

  /**
   * polish D1: content-scoped bindings, re-run after every SPA swap.
   * Image nodes and their zoom toggles live inside `.main-wrap`, which the shell
   * replaces, so these listeners must be (re)attached to the fresh nodes.
   */
  function bindContent() {
    if (rotateLandscapeImages) {
      document.querySelectorAll('.md-image img, .sc-image img').forEach(img => {
        if (img.complete && img.naturalWidth && img.naturalHeight) {
          setImageOrientation(img);
        } else {
          img.addEventListener('load', () => setImageOrientation(img), {once: true});
        }
      });
    }

    document.querySelectorAll('.sc-image input.toggle, .md-image input.toggle').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        const img = document.querySelector('#' + checkbox.id.replace('toggle-', ''));
        if (e.target.checked && img) {
          openZoomOverlay(img, !!img.closest('.sc-image.rounded, .md-image.rounded'));
          e.target.checked = false;
        }
      });
    });
  }

  /**
   * polish D1: body-level / document bindings — set up once, never per swap.
   * The `.image-overlay-wrap` container is persistent (outside main-wrap).
   */
  function bindOnce() {
    if (window.__goliteImageZoomGlobal) return;
    const container = document.querySelector('.image-overlay-wrap');
    if (!container) return;
    window.__goliteImageZoomGlobal = true;

    const overlay = container.querySelector('.image-overlay');
    const checkbox = container.querySelector('input.toggle');

    if (checkbox) {
      checkbox.addEventListener('change', (e) => {
        if (e.target.checked) {
          overlay.replaceChildren();
          e.target.checked = false;
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        overlay.replaceChildren();
      }
    });
  }

  function init() {
    bindOnce();
    bindContent();
  }

  if (window.goliteRegisterInit) window.goliteRegisterInit(bindContent);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
