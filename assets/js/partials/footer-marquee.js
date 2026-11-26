(function () {
  'use strict';

  const marquee = document.querySelector('.site-marquee');
  if (!marquee) {
    return;
  }

  const daysItems = Array.from(marquee.querySelectorAll('[data-role="marquee-days"]')).map(
    (value) => ({ value, item: value.closest('.marquee-item') })
  );
  const siteStarted = daysItems.length && daysItems[0].item
    ? daysItems[0].item.getAttribute('data-site-started')
    : '';
  const musicButton = marquee.querySelector('.marquee-music');
  // Popups render at body level (the bar clips fixed descendants)
  const playlistPanel = document.querySelector('.marquee-playlist');
  const listElement = playlistPanel ? playlistPanel.querySelector('.marquee-playlist-list') : null;

  const PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';

  let audio = null;
  let tracks = [];
  let currentTrack = -1;

  /**
   * polish D3: mirror the (intent) playing state to <html data-music-playing>
   * and localStorage so the music logo's gradient-highlight rendering survives
   * page swaps and full reloads. The NetEase outchain iframe is cross-origin
   * and exposes no playback events, so for external mode this tracks the
   * user's play intent (panel expanded) rather than the real audio clock.
   * @param {boolean} on
   */
  function setMusicPlaying(on) {
    if (on) {
      document.documentElement.setAttribute('data-music-playing', 'true');
    } else {
      document.documentElement.removeAttribute('data-music-playing');
    }
    try {
      localStorage.setItem('music-playing', on ? '1' : '0');
    } catch (error) {
      // Storage unavailable (private mode): visual state still works in-session.
    }
  }

  /**
   * Fill in the site running days from the configured start date (local time).
   */
  function initDays() {
    if (!daysItems.length || !siteStarted) {
      return;
    }

    const start = new Date(siteStarted + 'T00:00:00');
    if (isNaN(start.getTime())) {
      return;
    }

    const now = new Date();
    const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const nowDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.max(0, Math.round((nowDay - startDay) / 86400000));

    daysItems.forEach(({ value }) => {
      value.textContent = String(days);
    });
  }

  /**
   * Lazily create the single audio instance.
   * @returns {Audio}
   */
  function ensureAudio() {
    if (!audio) {
      audio = new Audio();
      audio.preload = 'none';
      audio.addEventListener('play', syncPlaybackState);
      audio.addEventListener('pause', syncPlaybackState);
      // Sequential playback: advance to the next track on natural end (D13)
      audio.addEventListener('ended', handleEnded);
    }
    return audio;
  }

  /**
   * Load and play the track at the given index (no toggle semantics).
   * @param {number} index
   */
  function playIndex(index) {
    const a = ensureAudio();
    currentTrack = index;
    a.src = tracks[index].url;
    a.play().catch(() => {
      // Blocked by autoplay policy or unreachable source: fail silently
      syncPlaybackState();
    });
    syncPlaybackState();
  }

  /**
   * On natural end, advance to the next track (wrap to the first).
   */
  function handleEnded() {
    if (tracks.length) {
      playIndex((currentTrack + 1) % tracks.length);
    }
  }

  /**
   * Rebuild the playlist list with per-track play/pause indication.
   */
  function renderPlaylist() {
    if (!listElement) {
      return;
    }

    listElement.replaceChildren();

    const isPlaying = audio && !audio.paused && currentTrack >= 0;

    tracks.forEach((track, index) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'marquee-track-item' + (index === currentTrack ? ' active' : '');

      const name = document.createElement('span');
      name.className = 'marquee-track-name';
      name.textContent = track.name;
      item.appendChild(name);

      const icon = document.createElement('span');
      icon.className = 'marquee-track-icon';
      icon.setAttribute('aria-hidden', 'true');
      if (index === currentTrack) {
        icon.innerHTML = isPlaying ? PAUSE_ICON : PLAY_ICON;
      }
      item.appendChild(icon);

      item.addEventListener('click', (event) => {
        // Keep the panel open: the document click-outside handler would
        // otherwise treat the replaced list node as an outside click
        event.stopPropagation();
        toggleTrack(index);
      });
      listElement.appendChild(item);
    });
  }

  /**
   * Play or pause the track at the given index.
   * @param {number} index
   */
  function toggleTrack(index) {
    const a = ensureAudio();

    if (currentTrack === index && !a.paused) {
      a.pause();
    } else {
      if (currentTrack !== index) {
        currentTrack = index;
        a.src = tracks[index].url;
      }
      a.play().catch(() => {
        // External link blocked or unsupported format: fail silently
        syncPlaybackState();
      });
    }

    syncPlaybackState();
  }

  /**
   * Sync the playing state on the marquee music icon and the playlist items.
   */
  function syncPlaybackState() {
    const isPlaying = audio && !audio.paused && currentTrack >= 0;
    marquee.classList.toggle('marquee-playing', isPlaying);
    setMusicPlaying(isPlaying);
    renderPlaylist();
  }

  function openPlaylist() {
    if (!playlistPanel) {
      return;
    }
    playlistPanel.classList.add('active');
    musicButton.setAttribute('aria-expanded', 'true');
    renderPlaylist();
  }

  function closePlaylist() {
    if (!playlistPanel) {
      return;
    }
    playlistPanel.classList.remove('active');
    musicButton.setAttribute('aria-expanded', 'false');
  }

  function initMusic() {
    if (!musicButton) {
      return;
    }

    // 追加六 D31: external NetEase outchain mode (songId configured)
    const songId = musicButton.getAttribute('data-song-id');
    if (songId) {
      initExternalPlayer(songId);
      return;
    }

    if (!playlistPanel) {
      return;
    }

    try {
      tracks = JSON.parse(musicButton.getAttribute('data-music') || '[]') || [];
    } catch (error) {
      tracks = [];
    }

    if (!tracks.length) {
      return;
    }

    musicButton.addEventListener('click', (event) => {
      event.stopPropagation();
      if (playlistPanel.classList.contains('active')) {
        closePlaylist();
      } else {
        openPlaylist();
      }
    });

    // Click outside the panel closes it; playback is not interrupted
    document.addEventListener('click', (event) => {
      if (playlistPanel.classList.contains('active') && !playlistPanel.contains(event.target)) {
        closePlaylist();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && playlistPanel.classList.contains('active')) {
        closePlaylist();
      }
    });

    maybeAutoplay();
  }

  /**
   * polish D2: persistent outchain player. The iframe is mounted once and is
   * NEVER removed by collapsing — hiding the panel keeps audio playing and
   * preserves track progress, which is exactly what enables continuous
   * playback across SPA page swaps (the container lives at body level). The
   * cross-origin NetEase iframe has its own internal pause control, so we do
   * not attempt to drive its audio. The iframe is only torn down when the
   * whole marquee bar is switched off (no invisible lingering audio).
   * @param {string} songId
   */
  function initExternalPlayer(songId) {
    const playerPanel = document.querySelector('.marquee-player');
    if (!playerPanel) {
      return;
    }

    const auto = String(musicButton.getAttribute('data-autoplay')) === 'true' ? 1 : 0;
    let expanded = false;
    let loaded = false;

    const createFrame = () => {
      if (loaded) {
        return;
      }
      const frame = document.createElement('iframe');
      frame.frameBorder = '0';
      frame.marginWidth = '0';
      frame.marginHeight = '0';
      frame.scrolling = 'no';
      frame.loading = 'lazy';
      frame.width = 280;
      frame.height = 52;
      frame.src = '//music.163.com/outchain/player?type=2&id=' + encodeURIComponent(songId) + '&auto=' + auto + '&height=32';
      playerPanel.appendChild(frame);
      loaded = true;
    };

    const expand = () => {
      createFrame();
      expanded = true;
      playerPanel.classList.add('active');
      musicButton.setAttribute('aria-expanded', 'true');
      setMusicPlaying(true);
    };

    // Hide only: keep the iframe mounted so audio & progress persist.
    const collapse = () => {
      expanded = false;
      playerPanel.classList.remove('active');
      musicButton.setAttribute('aria-expanded', 'false');
      setMusicPlaying(false);
    };

    // Full teardown (bar switched off): drop the iframe to stop lingering audio.
    const destroy = () => {
      playerPanel.replaceChildren();
      loaded = false;
      collapse();
    };

    musicButton.addEventListener('click', (event) => {
      event.stopPropagation();
      if (expanded) {
        collapse();
      } else {
        expand();
      }
    });

    // Click outside hides the panel; playback continues (persistent layer).
    document.addEventListener('click', (event) => {
      if (expanded && !playerPanel.contains(event.target) && !musicButton.contains(event.target)) {
        collapse();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && expanded) {
        collapse();
      }
    });

    // Marquee switched off entirely: tear down so no audio lingers invisibly.
    document.addEventListener('golite:marquee-toggle', (event) => {
      if (event.detail && event.detail.enabled === false) {
        destroy();
      }
    });

    // Best-effort autoplay: mount the iframe with auto=1 and show the player
    // with playing intent (still subject to the browser autoplay policy).
    if (auto === 1 && !document.documentElement.classList.contains('marquee-off')) {
      expand();
    } else {
      // Not auto-playing: correct any restored intent so the logo stays static.
      setMusicPlaying(false);
    }
  }

  /**
   * Best-effort autoplay when configured: try now, else retry once on the
   * first user gesture (browser autoplay policy), then give up.
   */
  function maybeAutoplay() {
    if (String(musicButton.getAttribute('data-autoplay')) !== 'true') {
      return;
    }
    if (document.documentElement.classList.contains('marquee-off')) {
      return;
    }

    const a = ensureAudio();
    currentTrack = 0;
    a.src = tracks[0].url;
    const result = a.play();
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        const retry = () => playIndex(0);
        document.addEventListener('click', retry, { once: true });
        document.addEventListener('keydown', retry, { once: true });
      });
    }
    syncPlaybackState();
  }

  initDays();
  initMusic();

  // Stop playback and reset the playing UI when the marquee is switched off
  document.addEventListener('golite:marquee-toggle', (event) => {
    if (audio && event.detail && event.detail.enabled === false) {
      audio.pause();
      syncPlaybackState();
    }
    // External player mode has its own golite:marquee-toggle listener
  });

  // Start the scroll animation only after initialization to avoid
  // a static-looking layout when JavaScript is unavailable
  marquee.classList.add('marquee-ready');
})();
