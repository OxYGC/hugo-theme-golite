(function () {
  'use strict';

  const sheet = document.getElementById('settings-sheet');
  const toggleButton = document.getElementById('settings-toggle-button');
  if (!sheet || !toggleButton) {
    return;
  }

  const appearanceToggle = document.getElementById('settings-appearance-toggle');
  const marqueeToggle = document.getElementById('settings-marquee-toggle');
  const languageRow = sheet.querySelector('[data-setting="language"]');
  const languageSelect = document.getElementById('settings-lang');

  const MARQUEE_STORAGE_KEY = 'marquee-enabled';

  /**
   * Sync the appearance IO switch with the current theme (checked = dark).
   */
  function syncAppearanceSwitch() {
    if (!appearanceToggle) {
      return;
    }
    appearanceToggle.checked = document.documentElement.getAttribute('data-theme') === 'dark';
  }

  /**
   * Language row, self-contained: options are rendered by the panel itself,
   * switching goes through `window.siteI18n.setLanguage`. The row stays hidden
   * when the site translates into a single language.
   */
  function initLanguageRow() {
    if (!languageRow || !languageSelect || !window.siteI18n) {
      return;
    }

    languageSelect.addEventListener('change', () => {
      if (typeof window.siteI18n.setLanguage === 'function') {
        window.siteI18n.setLanguage(languageSelect.value);
      }
    });

    window.siteI18n.initData()
      .then(() => {
        const data = window.siteI18n.data || {};
        Array.from(languageSelect.options).forEach((option) => {
          if (!data[option.value]) {
            option.remove();
          }
        });
        if (languageSelect.options.length < 2) {
          return;
        }
        languageSelect.value = window.siteI18n.getLanguage(data);
        languageRow.hidden = false;
      })
      .catch(() => {});
  }

  /**
   * Persist the marquee preference and toggle the html-level class.
   * @param {boolean} enabled
   */
  function setMarqueeEnabled(enabled) {
    localStorage.setItem(MARQUEE_STORAGE_KEY, enabled ? '1' : '0');
    document.documentElement.classList.toggle('marquee-off', !enabled);
    document.dispatchEvent(new CustomEvent('golite:marquee-toggle', {
      detail: { enabled: enabled }
    }));
  }

  function initMarqueeRow() {
    if (!marqueeToggle) {
      return;
    }
    marqueeToggle.checked = !document.documentElement.classList.contains('marquee-off');
    marqueeToggle.addEventListener('change', () => {
      setMarqueeEnabled(marqueeToggle.checked);
    });
  }

  function openPanel() {
    syncAppearanceSwitch();
    if (marqueeToggle) {
      marqueeToggle.checked = !document.documentElement.classList.contains('marquee-off');
    }
    sheet.classList.add('active');
    toggleButton.setAttribute('aria-expanded', 'true');
  }

  function closePanel() {
    sheet.classList.remove('active');
    toggleButton.setAttribute('aria-expanded', 'false');
  }

  toggleButton.addEventListener('click', (event) => {
    event.stopPropagation();
    if (sheet.classList.contains('active')) {
      closePanel();
    } else {
      openPanel();
    }
  });

  sheet.addEventListener('click', (event) => {
    if (event.target.closest('[data-settings-close]')) {
      closePanel();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sheet.classList.contains('active')) {
      closePanel();
    }
  });

  if (appearanceToggle) {
    appearanceToggle.addEventListener('change', () => {
      const wantDark = appearanceToggle.checked;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      // Reuse the existing toggle path (theme + giscus + persistence); only
      // act when the switch and the current theme disagree.
      if (wantDark !== isDark && typeof window.goliteToggleTheme === 'function') {
        window.goliteToggleTheme();
      }
    });
  }

  document.addEventListener('golite:themechange', syncAppearanceSwitch);

  initLanguageRow();
  initMarqueeRow();
})();
