{{ $searchConfig := i18n "search.index.config" | default "{}" }}

window.siteSearch.getIndexConfig = function() {
  return Object.assign({{ $searchConfig }}, {
    includeScore: true,
    includeMatches: true,
    useExtendedSearch: true,
    fieldNormWeight: 1.5,
    threshold: 0.2,
    ignoreLocation: true,
    keys: [
      {
        name: 'title',
        weight: 0.7
      },
      {
        name: 'heading',
        weight: 0.5
      },
      {
        name: 'content',
        weight: 0.3
      }
    ]
  });
};

/**
 * Escape HTML-significant characters (defence against injection when building
 * innerHTML from indexed text).
 * @param {string} s
 * @returns {string}
 */
window.siteSearch.escapeHtml = function(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};

/**
 * Wrap matched character ranges of `text` in <em> tags (port of FixIt's
 * applyHighlightToText). Operates on Unicode code points so CJK text is safe,
 * and escapes every segment so the result can be assigned via innerHTML without
 * injection risk.
 * @param {string} text - plain field value
 * @param {Array<Array<number>>} indices - Fuse match indices, pairs of [start,end] inclusive
 * @param {string} [tag='em']
 * @returns {string} HTML string
 */
window.siteSearch.highlight = function(text, indices, tag = 'em') {
  if (text == null || text === '') return '';
  const chars = Array.from(String(text));
  const n = chars.length;
  if (!indices || indices.length === 0) return window.siteSearch.escapeHtml(text);
  const marks = new Array(n).fill(false);
  indices.forEach(pair => {
    const start = pair[0];
    const end = Math.min(pair[1], n - 1);
    for (let i = start; i <= end; i++) {
      if (i >= 0) marks[i] = true;
    }
  });
  const esc = window.siteSearch.escapeHtml;
  let html = '';
  let i = 0;
  while (i < n) {
    let j = i;
    while (j < n && marks[j] === marks[i]) j++;
    const seg = esc(chars.slice(i, j).join(''));
    html += marks[i] ? `<${tag}>${seg}</${tag}>` : seg;
    i = j;
  }
  return html;
};

/**
 * Build a key -> indices map from a Fuse result's matches array.
 * @param {Array} matches
 * @returns {Object}
 */
window.siteSearch.matchMap = function(matches) {
  const map = {};
  (matches || []).forEach(m => { map[m.key] = m.indices; });
  return map;
};

/**
 * Thin engine adapter (polish D5, 4.6). The Fuse index below is the `local`
 * engine and is the only fully bundled one. Any configured remote engine
 * (pagefind | algolia | cse) that has no local implementation resolves to
 * `local` with a one-time note, so a missing/misconfigured remote never blocks
 * search — search just keeps working offline.
 * @returns {string} the engine actually in use
 */
window.siteSearch.getEngine = function() {
  const configured = (window.siteSearch.engine || 'local').toLowerCase();
  if (configured === 'local') return 'local';
  if (!window.siteSearch._engineWarned) {
    window.siteSearch._engineWarned = true;
    console.warn(`[search] engine "${configured}" is not built-in; falling back to the local offline index.`);
  }
  return 'local';
};

/**
 * Initialize Fuse search index
 * @returns {Promise<Fuse>}
 */
window.siteSearch.initIndex = async function() {
  if (window.siteSearch.index) {
    return Promise.resolve(window.siteSearch.index);
  }

  const indexConfig = window.siteSearch.getIndexConfig();

  return fetch(window.siteSearch.contentUrl)
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then(pages => {
      window.siteSearch.index = new Fuse(pages, indexConfig);
      window.siteSearch.total = pages.length;
      return window.siteSearch.index;
    });
};

/**
 * Initialize categories data
 * @returns {Map}
 */
window.siteSearch.initCategories = async function() {
  if (window.siteSearch.categories) {
    return Promise.resolve(window.siteSearch.categories);
  }

  return fetch(window.siteSearch.categoriesUrl)
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then(categories => {
      window.siteSearch.categories = categories;
      return window.siteSearch.categories;
    });
};

/**
 * Initialize tags data
 * @returns {Map}
 */
window.siteSearch.initTags = async function() {
  if (window.siteSearch.tags) {
    return Promise.resolve(window.siteSearch.tags);
  }

  return fetch(window.siteSearch.tagsUrl)
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then(tags => {
      window.siteSearch.tags = tags;
      return window.siteSearch.tags;
    });
};