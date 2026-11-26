(async function () {
  'use strict';

  const SEARCH_PATH = '{{ "search/" | relLangURL }}';

  const I18N = {
    'search.action.label': '{{ i18n "search.action.label" | default "Search" }}',
    'search.close.tooltip': '{{ i18n "search.close.tooltip" | default "Close" }}',
    'search.input.placeholder': '{{ i18n "search.input.placeholder" | default "Type here to search" }}',
    'search.more.label': '{{ i18n "search.more.label" | default "See all %d results" }}',
    'search.clear.label': '{{ i18n "search.clear.label" | default "Clear" }}',
    'search.hint.navigate': '{{ i18n "search.hint.navigate" | default "Select" }}',
    'search.hint.open': '{{ i18n "search.hint.open" | default "Open" }}',
    'search.hint.close': '{{ i18n "search.hint.close" | default "Close" }}'
  };

  /**
   * Safely get translation for the given i18n id using the initial language.
   * @param {string} id
   * @returns {string}
   */
  function translate(id) {
    return (window.siteI18n && typeof window.siteI18n.translate === 'function')
      ? window.siteI18n.translate(id, I18N[id])
      : I18N[id];
  }

  /**
   * Create a DOM element with specified properties.
   * @param {string} tag - HTML tag name
   * @param {Object} [options={}] - Element properties
   * @param {string} [options.text] - Text content
   * @param {string} [options.html] - HTML content
   * @param {string} [options.className] - CSS class names
   * @param {string} [options.id] - Element ID
   * @param {Object} [options.attrs] - HTML attributes as key-value pairs
   * @param {Object} [options.dataset] - Data attributes as key-value pairs
   * @param {Object} [options.styles] - Inline styles as key-value pairs
   * @returns {HTMLElement} Created element
   */
  function createElement(tag, options = {}) {
    const element = document.createElement(tag);

    if (options.text) element.textContent = options.text;
    if (options.html) element.innerHTML = options.html;
    if (options.className) element.className = options.className;
    if (options.id) element.id = options.id;

    if (options.attrs) {
      Object.entries(options.attrs).forEach(([key, value]) => {
        element.setAttribute(key, value);
      });
    }

    if (options.dataset) {
      Object.entries(options.dataset).forEach(([key, value]) => {
        element.dataset[key] = value;
      });
    }

    if (options.styles) {
      Object.entries(options.styles).forEach(([key, value]) => {
        element.style[key] = value;
      });
    }

    return element;
  }

  const searchInput = document.querySelector('#search-input');
  const menuSearch = document.querySelector('.menu-search, .topbar-search');
  const mobileSearch = document.querySelector('.mobile-search');
  let modalSearchInput;
  let modalSearchResults;
  let searchOverlay;
  let searchModal;
  let lastFocused = null;

  if (!searchInput && !mobileSearch) {
    return
  }

  // Open overlay modal on menu search click
  if (menuSearch) {
    menuSearch.addEventListener('click', openSearchModal);
    menuSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openSearchModal();
      }
    });
  }

  // Open overlay modal on mobile search click
  if (mobileSearch) {
    mobileSearch.addEventListener('click', openSearchModal);
    mobileSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openSearchModal();
      }
    });
  }

  // Global hotkey listener to open search modal
  document.addEventListener('keypress', focusSearchFieldOnKeyPress);

  /**
   * Create and open the search modal overlay
   */
  function openSearchModal() {
    // Remember the trigger so focus can be returned on close (4.7).
    lastFocused = document.activeElement;

    // Create modal structure if it doesn't exist
    if (!searchModal) {
      createSearchModal();
    }

    // Initialize search index on first open
    if (!window.siteSearch || !window.siteSearch.index) {
      modalSearchInput.required = true;
      window.siteSearch.getEngine();
      window.siteSearch.initIndex()
        .then(() => modalSearchInput.required = false)
        .catch(() => {
          modalSearchInput.required = false;
          const li = createElement('li', {className: 'search-result-error', text: translate('search.results.empty')});
          modalSearchResults.replaceChildren(li);
        });
    }

    // Show modal
    searchOverlay.classList.add('active');
    searchModal.classList.add('active');
    modalSearchInput.focus();
  }

  /**
   * Close the search modal overlay
   */
  function closeSearchModal() {
    if (!searchModal) return;

    searchOverlay.classList.remove('active');
    searchModal.classList.remove('active');
    modalSearchInput.value = '';
    clearModalResults();
    syncClearButton();

    // Return focus to the element that opened the modal (4.7).
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
    lastFocused = null;
  }

  /**
   * Create the search modal structure
   */
  function createSearchModal() {
    // Create overlay
    searchOverlay = createElement('div', {className: 'search-overlay'});
    searchOverlay.addEventListener('click', closeSearchModal);

    // Create modal
    searchModal = createElement('div', {className: 'search-modal'});

    // polish D8: single-line header (FixIt-style). The old layout stacked a
    // "Search" title row above a separate input band, which read as two heavy
    // bars inside the modal; one row keeps the panel light.
    const modalHeader = createElement('div', {className: 'search-modal-header'});

    modalHeader.appendChild(createElement('i', {className: 'icon-search search-modal-icon'}));

    const placeholder = translate('search.input.placeholder');
    modalSearchInput = createElement('input', {
      className: 'search-modal-input',
      id: 'search-modal-input',
      attrs: {
        type: 'text',
        maxLength: 64,
        placeholder: placeholder,
        autocomplete: 'off',
        spellcheck: 'false'
      },
      dataset: {i18nId: 'search.input.placeholder', i18nAttrs: 'placeholder'}
    });
    modalSearchInput.addEventListener('keyup', displayPreview);
    modalSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSearchModal();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveModalHighlight(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveModalHighlight(-1);
      } else if (e.key === 'Enter') {
        const active = modalSearchResults.querySelector('.search-result-active');
        const href = active && active.getAttribute('href');
        window.location.href = href
          ? href
          : SEARCH_PATH + '?query=' + encodeURIComponent(modalSearchInput.value.trim());
      }
    });

    modalHeader.appendChild(modalSearchInput);

    // Clear is text (like FixIt) so it stays distinguishable from the ✕ close.
    const clearButton = createElement('button', {
      className: 'search-modal-clear',
      text: translate('search.clear.label'),
      attrs: {'aria-label': translate('search.clear.label')},
      dataset: {i18nId: 'search.clear.label', i18nText: '', i18nAttrs: 'aria-label'}
    });
    clearButton.hidden = true;
    clearButton.addEventListener('click', () => {
      modalSearchInput.value = '';
      clearModalResults();
      syncClearButton();
      modalSearchInput.focus();
    });
    modalHeader.appendChild(clearButton);

    const closeButton = createElement('button', {
      className: 'search-modal-close',
      html: '<i class="icon-xmark"></i>',
      attrs: {'aria-label': translate('search.close.tooltip')},
      dataset: {i18nId: 'search.close.tooltip', i18nAttrs: 'aria-label'}
    });
    closeButton.addEventListener('click', closeSearchModal);
    modalHeader.appendChild(closeButton);

    searchModal.appendChild(modalHeader);

    // Create modal results container
    modalSearchResults = createElement('ul', {className: 'search-modal-results'});
    searchModal.appendChild(modalSearchResults);

    // Footer is always visible: shortcut hints on the left, "more" slot on the right.
    const modalFooter = createElement('div', {className: 'search-modal-footer'});
    const shortcuts = createElement('div', {className: 'search-shortcuts'});
    shortcuts.innerHTML =
      '<span class="search-shortcut"><kbd>↑</kbd><kbd>↓</kbd>' + translate('search.hint.navigate') + '</span>' +
      '<span class="search-shortcut"><kbd>↵</kbd>' + translate('search.hint.open') + '</span>' +
      '<span class="search-shortcut"><kbd>esc</kbd>' + translate('search.hint.close') + '</span>';
    modalFooter.appendChild(shortcuts);
    modalFooter.appendChild(createElement('div', {className: 'search-more'}));
    searchModal.appendChild(modalFooter);

    document.body.appendChild(searchOverlay);
    document.body.appendChild(searchModal);

    // Close on ESC key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchModal.classList.contains('active')) {
        closeSearchModal();
      }
    });
  }

  /**
   * Focus search input when hotkey is pressed anywhere on the page.
   * @param {Event} event - Keypress event
   */
  function focusSearchFieldOnKeyPress(event) {
    if (event.target.value !== undefined) {
      return;
    }

    if (searchModal && searchModal.classList.contains('active')) {
      return;
    }

    const characterPressed = String.fromCharCode(event.charCode);
    if (!isHotkey(characterPressed)) {
      return;
    }

    openSearchModal();
    event.preventDefault();
  }

  /**
   * Check if the pressed character matches the configured hotkey.
   * @param {string} character
   * @returns {boolean}
   */
  function isHotkey(character) {
    if (searchInput) {
      const dataHotkeys = searchInput.getAttribute('data-hotkeys') || '';
      return dataHotkeys.indexOf(character) >= 0;
    }
    return false;
  }

  /**
   * Move the keyboard highlight across the modal result links.
   * @param {number} delta - +1 down, -1 up (wraps)
   */
  function moveModalHighlight(delta) {
    if (!modalSearchResults) return;
    const links = Array.from(modalSearchResults.querySelectorAll('.search-result-item a'));
    if (links.length === 0) return;
    const current = links.findIndex(a => a.classList.contains('search-result-active'));
    links.forEach(a => a.classList.remove('search-result-active'));
    let next;
    if (current < 0) {
      next = delta > 0 ? 0 : links.length - 1;
    } else {
      next = (current + delta + links.length) % links.length;
    }
    links[next].classList.add('search-result-active');
    links[next].scrollIntoView({block: 'nearest'});
  }

  /**
   * Clear all search results from the modal results container.
   */
  function clearModalResults() {
    if (modalSearchResults) {
      modalSearchResults.replaceChildren();
    }
    const moreSlot = searchModal && searchModal.querySelector('.search-more');
    if (moreSlot) {
      moreSlot.replaceChildren();
    }
  }

  /**
   * Show the clear button only while the input has content.
   */
  function syncClearButton() {
    if (!searchModal || !modalSearchInput) return;
    const clearButton = searchModal.querySelector('.search-modal-clear');
    if (clearButton) {
      clearButton.hidden = !modalSearchInput.value;
    }
  }

  /**
   * Perform search and display results in modal (up to 10 items).
   */
  function displayPreview() {
    clearModalResults();
    syncClearButton();

    if (!modalSearchInput || !modalSearchInput.value) {
      return;
    }

    if (!window.siteSearch || !window.siteSearch.index) {
      return;
    }

    const searchHits = window.siteSearch.index.search(modalSearchInput.value);
    const fragment = document.createDocumentFragment();

    // Aggregate: cap how many section hits one article may occupy in the preview
    // so a single post's many headings can't flood the modal (FixIt-style).
    const perArticle = new Map();
    const shown = [];
    searchHits.forEach(page => {
      const key = page.item.href;
      const count = perArticle.get(key) || 0;
      if (count >= 2) return;
      perArticle.set(key, count + 1);
      shown.push(page);
    });
    const searchPreview = shown.slice(0, 10);

    // Per-heading results with <em> highlights, deep-linked via href#anchor.
    searchPreview.forEach(page => {
      const item = page.item;
      const map = window.siteSearch.matchMap(page.matches);
      const li = createElement('li', {className: 'search-result-item'});
      const a = createElement('a', {attrs: {href: item.uri}});

      const titleDiv = createElement('div', {className: 'search-result-title'});
      titleDiv.innerHTML = window.siteSearch.highlight(item.title, map.title);
      a.appendChild(titleDiv);

      if (item.heading) {
        const headingDiv = createElement('div', {className: 'search-result-heading'});
        headingDiv.innerHTML = window.siteSearch.highlight(item.heading, map.heading);
        a.appendChild(headingDiv);
      }

      if (item.content) {
        const contentDiv = createElement('div', {className: 'search-result-content'});
        contentDiv.innerHTML = window.siteSearch.highlight(item.content, map.content);
        a.appendChild(contentDiv);
      }

      li.appendChild(a);
      fragment.appendChild(li);
    });

    modalSearchResults.appendChild(fragment);

    // Fill (or clear) the "more results" slot on the right of the footer.
    const moreSlot = searchModal.querySelector('.search-more');
    if (moreSlot) {
      moreSlot.replaceChildren();
      if (searchHits.length >= 5) {
        const moreLabel = translate('search.more.label');
        moreSlot.appendChild(createElement('a', {
          text: moreLabel.replace('%d', searchHits.length),
          attrs: {href: `${SEARCH_PATH}?query=${encodeURIComponent(modalSearchInput.value)}`},
          dataset: {i18nId: 'search.more.label', i18nText: `{"%d": ${searchHits.length}}`}
        }));
      }
    }
  }

})();