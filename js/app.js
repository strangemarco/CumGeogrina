/* ==========================================================================
   GEORGINA BIRTHDAY CARD — INTERACTIVE ENGINE
   ========================================================================== */

(() => {
  'use strict';

  // Primary video from user + Official HYBE MV + BANGTANTV Official Performance Video
  const YT_VIDEO_QUEUE = ['ILopXctFgZU', 'QU9c0053UAU', '1QYBiNRu1ok'];

  /* ------------------------------------------------------------------------
     STATE
     ------------------------------------------------------------------------ */
  const state = {
    introOpened: false,
    ytPlayer: null,
    ytReady: false,
    ytError: false,
    ytErrorCode: null,
    ytQueueIndex: 0,
    audioMode: 'youtube', // 'youtube' | 'local' | 'preview'
    localAudioReady: false,
    previewUrl: null,
    previewTitle: 'Seven (feat. Latto) - Explicit Ver.',
    previewArtist: 'Jung Kook',
    isPlaying: false,
    pendingPlay: false,
    chimePlaying: false,
    chimeTimer: null,
    audioCtx: null,
    themeIndex: 0,
    themes: [
      { id: 'starlight', label: 'Starlight', msg: '✨ Modo Lightstick: Starlight Periwinkle' },
      { id: 'darkmoon', label: 'Dark Moon', msg: '🌙 Modo Lightstick: ENHYPEN Dark Moon' },
      { id: 'periwinkle', label: 'Sky Dream', msg: '💙 Modo Lightstick: Periwinkle Dream' },
    ],
    discoveredWishes: new Set(),
    bonusShown: false,
    vibeIndex: 0,
    heartCount: 7,
    micActive: false,
    micStream: null,
    micRafId: null,
  };

  /* ------------------------------------------------------------------------
     DOM HELPERS & BOOTSTRAP INSTANCES
     ------------------------------------------------------------------------ */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  let toastInstance = null;

  function showToast(message) {
    const toastEl = $('#birthdayToast');
    const bodyEl = $('#birthdayToastBody');
    if (!toastEl || !bodyEl || typeof bootstrap === 'undefined') return;
    bodyEl.textContent = message;
    if (!toastInstance) {
      toastInstance = new bootstrap.Toast(toastEl, { delay: 3200 });
    }
    toastInstance.show();
  }

  /* ------------------------------------------------------------------------
     1. STARFIELD & SHOOTING STARS CANVAS
     ------------------------------------------------------------------------ */
  function initStarfield() {
    const canvas = $('#starfieldCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let w = 0;
    let h = 0;
    let stars = [];
    let shooters = [];

    function resize(force = false) {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      // Ignore small height jitters from mobile address bar show/hide while scrolling
      if (!force && Math.abs(nextW - w) < 2 && Math.abs(nextH - h) < 140) return;
      w = canvas.width = nextW;
      h = canvas.height = nextH;
      const count = Math.min(140, Math.floor((w * h) / 10000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.6 + 0.35,
        alpha: Math.random() * 0.7 + 0.2,
        speed: Math.random() * 0.018 + 0.005,
        phase: Math.random() * Math.PI * 2,
        tint: Math.random() > 0.75 ? '#8ab4ff' : Math.random() > 0.85 ? '#ffd479' : '#ffffff',
      }));
    }

    function spawnShooter() {
      shooters.push({
        x: Math.random() * w * 0.8 + w * 0.1,
        y: Math.random() * h * 0.35,
        vx: (Math.random() * 5 + 6) * (Math.random() > 0.5 ? 1 : -1),
        vy: Math.random() * 2.5 + 2,
        life: 1,
        len: Math.random() * 75 + 55,
      });
    }

    let frame = 0;
    function render() {
      ctx.clearRect(0, 0, w, h);
      frame += 1;

      for (const s of stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(frame * s.speed + s.phase);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (Math.random() < 0.006 && shooters.length < 2) {
        spawnShooter();
      }

      for (let i = shooters.length - 1; i >= 0; i--) {
        const sh = shooters[i];
        sh.x += sh.vx;
        sh.y += sh.vy;
        sh.life -= 0.018;

        const grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 8, sh.y - sh.vy * 8);
        grad.addColorStop(0, `rgba(255, 255, 255, ${sh.life})`);
        grad.addColorStop(0.5, `rgba(138, 180, 255, ${sh.life * 0.6})`);
        grad.addColorStop(1, 'rgba(138, 180, 255, 0)');

        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.vx * 8, sh.y - sh.vy * 8);
        ctx.stroke();

        if (sh.life <= 0) shooters.splice(i, 1);
      }

      ctx.globalAlpha = 1;
      requestAnimationFrame(render);
    }

    resize(true);
    window.addEventListener('resize', () => resize(false));
    render();
  }

  /* ------------------------------------------------------------------------
     2. CONFETTI & FIREWORKS FX ENGINE
     ------------------------------------------------------------------------ */
  const fxParticles = [];
  let fxCanvas = null;
  let fxCtx = null;
  let fxRunning = false;

  const FX_COLORS = ['#8ab4ff', '#ff6b9d', '#ffd479', '#c77dff', '#72efdd', '#ffffff'];

  function initFxCanvas() {
    fxCanvas = $('#fxCanvas');
    if (!fxCanvas) return;
    fxCtx = fxCanvas.getContext('2d');
    const resize = () => {
      fxCanvas.width = window.innerWidth;
      fxCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
  }

  function startFxLoop() {
    if (fxRunning || !fxCtx) return;
    fxRunning = true;

    function tick() {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

      for (let i = fxParticles.length - 1; i >= 0; i--) {
        const p = fxParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.rot += p.rotSpeed;
        p.life -= p.decay;

        if (p.life <= 0) {
          fxParticles.splice(i, 1);
          continue;
        }

        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, p.life);
        fxCtx.translate(p.x, p.y);
        fxCtx.rotate(p.rot);
        fxCtx.fillStyle = p.color;

        if (p.shape === 'rect') {
          fxCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        } else if (p.shape === 'star') {
          drawStar(fxCtx, 0, 0, 5, p.size * 0.7, p.size * 0.35);
          fxCtx.fill();
        } else {
          fxCtx.beginPath();
          fxCtx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          fxCtx.fill();
        }

        fxCtx.restore();
      }

      if (fxParticles.length > 0) {
        requestAnimationFrame(tick);
      } else {
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        fxRunning = false;
      }
    }

    requestAnimationFrame(tick);
  }

  function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  function launchConfettiBurst(originX = window.innerWidth / 2, originY = window.innerHeight * 0.35, count = 80) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 9 + 3;
      fxParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        gravity: 0.16,
        drag: 0.985,
        size: Math.random() * 8 + 5,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.25,
        life: 1,
        decay: Math.random() * 0.012 + 0.008,
        color: FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
        shape: Math.random() > 0.35 ? 'rect' : 'star',
      });
    }
    startFxLoop();
  }

  function launchFireworksShow(bursts = 6) {
    for (let b = 0; b < bursts; b++) {
      setTimeout(() => {
        const x = window.innerWidth * (0.18 + Math.random() * 0.64);
        const y = window.innerHeight * (0.16 + Math.random() * 0.38);
        const colorA = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
        const colorB = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];

        for (let i = 0; i < 65; i++) {
          const angle = (Math.PI * 2 * i) / 65 + (Math.random() - 0.5) * 0.12;
          const speed = Math.random() * 6.5 + 2.2;
          fxParticles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            gravity: 0.075,
            drag: 0.97,
            size: Math.random() * 5 + 3,
            rot: 0,
            rotSpeed: 0.08,
            life: 1,
            decay: Math.random() * 0.014 + 0.011,
            color: i % 2 === 0 ? colorA : colorB,
            shape: i % 4 === 0 ? 'star' : 'circle',
          });
        }
        startFxLoop();
      }, b * 360);
    }
  }

  /* ------------------------------------------------------------------------
     3. WEB AUDIO API — GENTLE BIRTHDAY MUSIC-BOX CHIME (FALLBACK & CELEBRATION)
     ------------------------------------------------------------------------ */
  function getAudioCtx() {
    if (!state.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) state.audioCtx = new Ctx();
    }
    if (state.audioCtx && state.audioCtx.state === 'suspended') {
      state.audioCtx.resume();
    }
    return state.audioCtx;
  }

  function playSparkleChime() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + idx * 0.09;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.11, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  function toggleBirthdayChimeMelody() {
    const btn = $('#chimePlayBtn');
    if (state.chimePlaying) {
      clearTimeout(state.chimeTimer);
      state.chimePlaying = false;
      if (btn) btn.innerHTML = '<i class="bi bi-music-note me-1"></i>Melodía Chime';
      if (!state.isPlaying) setVisualPlayingState(false);
      return;
    }

    const ctx = getAudioCtx();
    if (!ctx) return;

    // Pause YouTube or HTML5 audio if playing so they don't overlap
    if (state.isPlaying && state.ytPlayer && state.ytReady && typeof state.ytPlayer.pauseVideo === 'function') {
      state.ytPlayer.pauseVideo();
    }
    const localAudio = getLocalAudio();
    if (localAudio && !localAudio.paused) {
      localAudio.pause();
    }

    state.chimePlaying = true;
    if (btn) btn.innerHTML = '<i class="bi bi-stop-fill me-1"></i>Detener Chime';
    setVisualPlayingState(true, 'Sonando melodía de cumpleaños ✨');

    // Happy Birthday notes (Hz, duration in ms)
    const melody = [
      [392.0, 320], [392.0, 220], [440.0, 520], [392.0, 520], [523.25, 520], [493.88, 900],
      [392.0, 320], [392.0, 220], [440.0, 520], [392.0, 520], [587.33, 520], [523.25, 900],
      [392.0, 320], [392.0, 220], [783.99, 520], [659.25, 520], [523.25, 520], [493.88, 520], [440.0, 820],
      [698.46, 320], [698.46, 220], [659.25, 520], [523.25, 520], [587.33, 520], [523.25, 1000],
    ];

    let step = 0;
    function playStep() {
      if (!state.chimePlaying) return;
      if (step >= melody.length) {
        state.chimePlaying = false;
        if (btn) btn.innerHTML = '<i class="bi bi-music-note me-1"></i>Melodía Chime';
        setVisualPlayingState(false, 'Melodía finalizada ✨');
        return;
      }

      const [freq, dur] = melody[step];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur / 1000 + 0.05);

      step += 1;
      state.chimeTimer = setTimeout(playStep, dur);
    }

    playStep();
  }

  /* ------------------------------------------------------------------------
     4. MUSIC ENGINE (LOCAL MP3 + YOUTUBE IFRAME API WITH OFFICIAL FALLBACK)
     ------------------------------------------------------------------------ */
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function updateSongMetadata(title, author) {
    if (title) {
      const t1 = $('#songTitleDisplay');
      const t2 = $('#miniSongTitle');
      if (t1) t1.textContent = title;
      if (t2) t2.textContent = title;
    }
    if (author) {
      const a1 = $('#songArtistDisplay');
      if (a1) a1.textContent = `${author} • Tu canción favorita ✨`;
    }
  }

  function fetchYouTubeOEmbed(videoId = YT_VIDEO_QUEUE[0]) {
    const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.title) {
          updateSongMetadata(data.title, data.author_name || 'YouTube');
        }
      })
      .catch(() => {
        // Keep friendly default title if offline
      });
  }

  function setVisualPlayingState(playing, customSubtext) {
    const vinyl = $('#vinylDisc');
    const arm = $('#vinylTonearm');
    const eq = $('#eqBars');
    const miniDisc = $('#miniDisc');
    const playIcon = $('#playPauseIcon');
    const playLabel = $('#playPauseLabel');
    const miniIcon = $('#miniPlayIcon');
    const heroPlayText = $('#heroPlayText');
    const statusText = $('#playerStatusText');
    const miniSub = $('#miniTrackSub');

    [vinyl, arm, eq, miniDisc].forEach((el) => {
      if (el) el.classList.toggle('is-playing', playing);
    });

    if (playIcon) playIcon.className = playing ? 'bi bi-pause-fill me-1' : 'bi bi-play-fill me-1';
    if (playLabel) playLabel.textContent = playing ? 'Pausar' : 'Reproducir';
    if (miniIcon) miniIcon.className = playing ? 'bi bi-pause-fill' : 'bi bi-play-fill';
    if (heroPlayText) heroPlayText.textContent = playing ? 'Pausar tu Canción' : 'Escuchar tu Canción';

    if (statusText) statusText.textContent = customSubtext || (playing ? 'Reproduciendo ahora ♫' : 'En pausa');
    if (miniSub) miniSub.textContent = customSubtext || (playing ? 'Reproduciendo ♫' : 'Toca play para escuchar');
  }

  function getLocalAudio() {
    return $('#localAudioPlayer');
  }

  function isHtmlAudioMode() {
    return state.audioMode === 'local' || state.audioMode === 'preview';
  }

  // Prefetch official Apple/iTunes audio stream via JSONP (CORS-free, works everywhere!)
  function prefetchOfficialAudioFallback() {
    const cbName = '__georginaItunesCallback';
    window[cbName] = (data) => {
      try {
        if (data && Array.isArray(data.results)) {
          const match =
            data.results.find(
              (r) =>
                r.previewUrl &&
                /seven/i.test(r.trackName || '') &&
                /jung\s*kook/i.test(r.artistName || '') &&
                /explicit/i.test(r.trackName || '')
            ) ||
            data.results.find(
              (r) =>
                r.previewUrl &&
                /seven/i.test(r.trackName || '') &&
                /jung\s*kook|latto/i.test(r.artistName || '')
            );

          if (match && match.previewUrl) {
            state.previewUrl = match.previewUrl;
            state.previewTitle = match.trackName || state.previewTitle;
            state.previewArtist = match.artistName || state.previewArtist;
            // If YouTube already failed while we were fetching, activate immediately!
            if (state.ytError && !state.localAudioReady) {
              activateOfficialAudioFallback(state.pendingPlay);
            }
          }
        }
      } finally {
        delete window[cbName];
      }
    };

    const script = document.createElement('script');
    script.src = `https://itunes.apple.com/search?term=${encodeURIComponent(
      'Jung Kook Seven Latto'
    )}&entity=song&limit=8&callback=${cbName}`;
    script.async = true;
    document.head.appendChild(script);
  }

  function showSpotifyInsteadOfBrokenYouTube() {
    $('#ytFrameBox')?.classList.add('d-none');
    $('#spotifyFallbackBox')?.classList.remove('d-none');
  }

  function activateOfficialAudioFallback(autoPlay = false) {
    showSpotifyInsteadOfBrokenYouTube();

    // If user already provided a local MP3, keep it!
    if (state.localAudioReady && state.audioMode === 'local') {
      if (autoPlay) getLocalAudio()?.play().catch(() => {});
      return;
    }

    const audio = getLocalAudio();
    if (audio && state.previewUrl) {
      if (audio.src !== state.previewUrl) {
        audio.src = state.previewUrl;
        audio.loop = true;
        audio.load();
      }
      state.audioMode = 'preview';
      updateSongMetadata(state.previewTitle, `${state.previewArtist} (Audio Oficial)`);
      const msg = $('#ytFallbackMsg');
      if (msg) {
        msg.textContent =
          '🎵 YouTube bloqueó el embed por derechos, así que activamos el audio oficial (cortesía de Apple Music) + Spotify abajo. Para versión completa offline usa “Cargar MP3”.';
      }
      if (autoPlay) {
        state.pendingPlay = false;
        audio.play().catch(() => {
          setVisualPlayingState(false, 'Toca Reproducir para escuchar ♫');
        });
      }
    } else {
      const msg = $('#ytFallbackMsg');
      if (msg) {
        msg.textContent =
          'YouTube bloqueó el embed por derechos. Puedes reproducirla en el reproductor de Spotify de arriba, abrirla en YouTube o usar “Cargar MP3”.';
      }
    }
  }

  function initLocalAudioSupport() {
    const audio = getLocalAudio();
    const mp3Input = $('#localMp3Input');
    const loadBtn = $('#loadMp3Btn');
    if (!audio) return;

    audio.volume = 0.8;

    // Auto-detect if assets/cancion.mp3 exists and loads cleanly
    audio.addEventListener('canplaythrough', () => {
      if (state.audioMode === 'preview') {
        const durLbl = $('#durationTimeLabel');
        if (durLbl && Number.isFinite(audio.duration)) {
          durLbl.textContent = formatTime(audio.duration);
        }
        return;
      }
      if (!state.localAudioReady) {
        state.localAudioReady = true;
        state.audioMode = 'local';
        const msg = $('#ytFallbackMsg');
        if (msg) msg.textContent = '🎵 Audio MP3 listo (reproducción local completa garantizada).';
        const durLbl = $('#durationTimeLabel');
        if (durLbl && Number.isFinite(audio.duration)) {
          durLbl.textContent = formatTime(audio.duration);
        }
        if (state.pendingPlay) {
          state.pendingPlay = false;
          audio.play().catch(() => {});
        }
      }
    });

    audio.addEventListener('play', () => {
      if (state.chimePlaying) toggleBirthdayChimeMelody();
      if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
        state.ytPlayer.pauseVideo();
      }
      state.isPlaying = true;
      setVisualPlayingState(
        true,
        state.audioMode === 'preview' ? 'Sonando Seven (Audio Oficial) ♫' : 'Reproduciendo tu canción ♫'
      );
    });

    audio.addEventListener('pause', () => {
      if (isHtmlAudioMode()) {
        state.isPlaying = false;
        setVisualPlayingState(false, 'En pausa');
      }
    });

    audio.addEventListener('ended', () => {
      if (isHtmlAudioMode()) {
        state.isPlaying = false;
        setVisualPlayingState(false, 'Canción finalizada ✨');
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (!isHtmlAudioMode() || !audio.duration) return;
      const pct = Math.min(100, (audio.currentTime / audio.duration) * 100);
      const bar = $('#musicProgressBar');
      if (bar) bar.style.width = `${pct}%`;
      const curLbl = $('#currentTimeLabel');
      const durLbl = $('#durationTimeLabel');
      if (curLbl) curLbl.textContent = formatTime(audio.currentTime);
      if (durLbl) durLbl.textContent = formatTime(audio.duration);
    });

    loadBtn?.addEventListener('click', () => mp3Input?.click());

    mp3Input?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      audio.src = url;
      audio.loop = false;
      audio.load();
      state.localAudioReady = true;
      state.audioMode = 'local';
      state.ytError = false;
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      updateSongMetadata(cleanName, 'Archivo MP3');
      const msg = $('#ytFallbackMsg');
      if (msg) msg.textContent = `🎵 Reproduciendo archivo local: ${cleanName}`;
      audio.play().catch(() => {});
      showToast(`🎵 ¡Cargado: ${cleanName}!`);
    });
  }

  function createYouTubePlayer() {
    if (state.ytPlayer) return;
    const mount = $('#ytPlayerMount');
    if (!mount || typeof YT === 'undefined' || !YT.Player) return;

    const playerVars = {
      autoplay: 0,
      controls: 1,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
    };

    if (window.location.protocol.startsWith('http')) {
      playerVars.origin = window.location.origin;
    }

    state.ytPlayer = new YT.Player('ytPlayerMount', {
      videoId: YT_VIDEO_QUEUE[state.ytQueueIndex],
      playerVars,
      events: {
        onReady: (e) => {
          state.ytReady = true;
          const iframe = e.target.getIframe ? e.target.getIframe() : null;
          if (iframe) {
            iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
            iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
          }
          e.target.setVolume(80);
          const data = e.target.getVideoData ? e.target.getVideoData() : null;
          if (data && data.title) {
            updateSongMetadata(data.title, data.author);
          }
          if (state.pendingPlay && state.audioMode === 'youtube') {
            state.pendingPlay = false;
            tryPlayYouTube();
          }
        },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING) {
            state.audioMode = 'youtube';
            state.ytError = false;
            if (state.chimePlaying) toggleBirthdayChimeMelody();
            const audio = getLocalAudio();
            if (audio && !audio.paused) audio.pause();
            state.isPlaying = true;
            setVisualPlayingState(true);
            const data = e.target.getVideoData ? e.target.getVideoData() : null;
            if (data && data.title) updateSongMetadata(data.title, data.author);
          } else if (e.data === YT.PlayerState.PAUSED) {
            if (state.audioMode === 'youtube') {
              state.isPlaying = false;
              setVisualPlayingState(false, 'En pausa');
            }
          } else if (e.data === YT.PlayerState.ENDED) {
            if (state.audioMode === 'youtube') {
              state.isPlaying = false;
              setVisualPlayingState(false, 'Canción finalizada ✨');
            }
          }
        },
        onError: (e) => {
          const code = e ? e.data : null;
          state.ytErrorCode = code;

          // Error 101 / 150 = video owner disabled embedding on this specific upload -> try next official video!
          if ((code === 101 || code === 150 || code === 100) && state.ytQueueIndex + 1 < YT_VIDEO_QUEUE.length) {
            state.ytQueueIndex += 1;
            const nextId = YT_VIDEO_QUEUE[state.ytQueueIndex];
            state.ytError = false;
            fetchYouTubeOEmbed(nextId);
            const msg = $('#ytFallbackMsg');
            if (msg) {
              msg.textContent = 'Probando versión oficial embebible de la canción... 🎵';
            }
            if (state.ytPlayer && typeof state.ytPlayer.loadVideoById === 'function') {
              state.ytPlayer.loadVideoById(nextId);
            }
            return;
          }

          // All YouTube videos blocked -> seamlessly switch to Official Audio Preview + Spotify Embed!
          state.ytError = true;
          state.isPlaying = false;
          activateOfficialAudioFallback(state.introOpened || state.pendingPlay);
        },
      },
    });
  }

  // Expose global YouTube callback
  window.onYouTubeIframeAPIReady = function () {
    createYouTubePlayer();
  };

  function tryPlayYouTube() {
    if (isHtmlAudioMode()) {
      const audio = getLocalAudio();
      audio?.play().catch(() => {});
      return;
    }

    if (state.ytError) {
      if (state.previewUrl) {
        activateOfficialAudioFallback(true);
        return;
      }
      showSpotifyInsteadOfBrokenYouTube();
      showToast('🎵 Usa el reproductor de Spotify en “Tu Canción” o carga tu MP3.');
      $('#soundtrack')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.playVideo === 'function') {
      state.ytPlayer.unMute();
      state.ytPlayer.playVideo();
    } else if (state.previewUrl) {
      // If YouTube hasn't responded yet, play official audio immediately so user isn't kept waiting!
      state.pendingPlay = true;
      activateOfficialAudioFallback(true);
    } else {
      state.pendingPlay = true;
      setVisualPlayingState(false, 'Cargando tu canción...');
    }
  }

  function togglePlayPause() {
    // Control HTML5 <audio> when using local MP3 or official audio preview
    if (isHtmlAudioMode()) {
      const audio = getLocalAudio();
      if (!audio) return;
      if (audio.paused) {
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
      return;
    }

    if (state.ytError) {
      tryPlayYouTube();
      return;
    }

    if (!state.ytReady || !state.ytPlayer) {
      if (state.previewUrl) {
        activateOfficialAudioFallback(true);
        return;
      }
      state.pendingPlay = true;
      showToast('🎶 Preparando tu canción favorita...');
      return;
    }

    if (state.isPlaying) {
      state.ytPlayer.pauseVideo();
    } else {
      state.ytPlayer.unMute();
      state.ytPlayer.playVideo();
    }
  }

  function initPlayerControls() {
    initLocalAudioSupport();
    prefetchOfficialAudioFallback();
    fetchYouTubeOEmbed(YT_VIDEO_QUEUE[0]);

    // In case YouTube API script already loaded before DOMContentLoaded
    if (typeof YT !== 'undefined' && YT.Player && !state.ytPlayer) {
      createYouTubePlayer();
    }

    // If opened directly from file://, activate official audio + Spotify smoothly
    if (window.location.protocol === 'file:') {
      const msg = $('#ytFallbackMsg');
      if (msg) {
        msg.textContent =
          'Cargando audio oficial de tu canción favorita (compatible con archivo local) 🎵';
      }
    }

    $('#playPauseBtn')?.addEventListener('click', togglePlayPause);
    $('#miniPlayBtn')?.addEventListener('click', togglePlayPause);
    $('#heroPlaySongBtn')?.addEventListener('click', () => {
      togglePlayPause();
    });

    $('#restartSongBtn')?.addEventListener('click', () => {
      if (isHtmlAudioMode()) {
        const audio = getLocalAudio();
        if (audio) {
          audio.currentTime = 0;
          audio.play().catch(() => {});
          showToast('🔄 Reiniciando tu canción favorita');
        }
        return;
      }
      if (state.ytReady && state.ytPlayer) {
        state.ytPlayer.seekTo(0, true);
        state.ytPlayer.playVideo();
        showToast('🔄 Reiniciando tu canción favorita');
      }
    });

    $('#muteToggleBtn')?.addEventListener('click', () => {
      const icon = $('#muteIcon');
      if (isHtmlAudioMode()) {
        const audio = getLocalAudio();
        if (!audio) return;
        audio.muted = !audio.muted;
        if (icon) icon.className = audio.muted ? 'bi bi-volume-mute-fill' : 'bi bi-volume-up-fill';
        return;
      }
      if (!state.ytReady || !state.ytPlayer) return;
      if (state.ytPlayer.isMuted()) {
        state.ytPlayer.unMute();
        if (icon) icon.className = 'bi bi-volume-up-fill';
      } else {
        state.ytPlayer.mute();
        if (icon) icon.className = 'bi bi-volume-mute-fill';
      }
    });

    $('#volumeSlider')?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      const audio = getLocalAudio();
      if (audio) {
        audio.volume = val / 100;
        if (val > 0 && audio.muted) audio.muted = false;
      }
      if (state.ytReady && state.ytPlayer) {
        state.ytPlayer.setVolume(val);
        if (val > 0 && state.ytPlayer.isMuted()) state.ytPlayer.unMute();
      }
    });

    $('#musicProgressWrapper')?.addEventListener('click', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      if (isHtmlAudioMode()) {
        const audio = getLocalAudio();
        if (audio && audio.duration) audio.currentTime = audio.duration * ratio;
        return;
      }
      if (!state.ytReady || !state.ytPlayer) return;
      const dur = state.ytPlayer.getDuration ? state.ytPlayer.getDuration() : 0;
      if (!dur) return;
      state.ytPlayer.seekTo(dur * ratio, true);
    });

    $('#chimePlayBtn')?.addEventListener('click', toggleBirthdayChimeMelody);

    // Progress bar polling loop for YouTube
    setInterval(() => {
      if (state.audioMode !== 'youtube' || !state.ytReady || !state.ytPlayer || !state.ytPlayer.getDuration) return;
      const dur = state.ytPlayer.getDuration();
      const cur = state.ytPlayer.getCurrentTime();
      if (dur > 0) {
        const pct = Math.min(100, (cur / dur) * 100);
        const bar = $('#musicProgressBar');
        if (bar) bar.style.width = `${pct}%`;
        const curLbl = $('#currentTimeLabel');
        const durLbl = $('#durationTimeLabel');
        if (curLbl) curLbl.textContent = formatTime(cur);
        if (durLbl) durLbl.textContent = formatTime(dur);
      }
    }, 500);
  }

  /* ------------------------------------------------------------------------
     5. INTRO ENVELOPE EXPERIENCE
     ------------------------------------------------------------------------ */
  function openBirthdayEnvelope(withMusic = true) {
    if (state.introOpened) return;
    state.introOpened = true;

    const env = $('#envelopeWrapper');
    const overlay = $('#introOverlay');

    env?.classList.add('is-opening');
    playSparkleChime();
    launchConfettiBurst(window.innerWidth / 2, window.innerHeight / 2, 110);

    if (withMusic) {
      tryPlayYouTube();
    }

    setTimeout(() => {
      document.documentElement.classList.remove('intro-locked');
      document.body.classList.remove('intro-locked');
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      overlay?.classList.add('is-hidden');
      initScrollReveal();
      initTypewriter();
      showToast('🎉 ¡Feliz cumpleaños, Georgina! Bienvenida a tu carta especial.');

      setTimeout(() => {
        overlay?.classList.add('is-removed');
      }, 900);
    }, 1050);
  }

  function initIntro() {
    const env = $('#envelopeWrapper');
    const openBtn = $('#openEnvelopeBtn');
    const silentBtn = $('#openSilentBtn');

    env?.addEventListener('click', () => openBirthdayEnvelope(true));
    env?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openBirthdayEnvelope(true);
      }
    });
    openBtn?.addEventListener('click', () => openBirthdayEnvelope(true));
    silentBtn?.addEventListener('click', () => openBirthdayEnvelope(false));
  }

  /* ------------------------------------------------------------------------
     6. HERO TYPEWRITER, 3D PHOTO TILT & HEART REACTION
     ------------------------------------------------------------------------ */
  function initTypewriter() {
    const el = $('#typewriterText');
    if (!el) return;

    const phrases = [
      'Que este nuevo año brille tan bonito como tú ✨',
      'Conectando risas, música y recuerdos inolvidables 🌙',
      'Un cumpleaños digno de Polaroid Love & Good Vibes 🎶',
      '¡Gracias por ser una amiga tan increíble, Georgina! 💙',
    ];

    let pIdx = 0;
    let cIdx = 0;
    let deleting = false;

    function tick() {
      const current = phrases[pIdx];
      if (!deleting) {
        cIdx += 1;
        el.textContent = current.slice(0, cIdx);
        if (cIdx === current.length) {
          deleting = true;
          setTimeout(tick, 2200);
          return;
        }
        setTimeout(tick, 48);
      } else {
        cIdx -= 1;
        el.textContent = current.slice(0, cIdx);
        if (cIdx === 0) {
          deleting = false;
          pIdx = (pIdx + 1) % phrases.length;
          setTimeout(tick, 400);
          return;
        }
        setTimeout(tick, 24);
      }
    }

    tick();
  }

  function initHeroTiltAndHeart() {
    const stage = $('#heroTiltCard');
    const card = stage?.querySelector('.hero-photo-card');
    const sheen = $('#heroHoloSheen');

    if (stage && card) {
      stage.addEventListener('mousemove', (e) => {
        const rect = stage.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 16}deg)`;
        if (sheen) {
          sheen.style.backgroundPosition = `${50 + x * 60}% ${50 + y * 60}%`;
          sheen.style.opacity = '0.85';
        }
      });

      stage.addEventListener('mouseleave', () => {
        card.style.transform = 'rotateY(0deg) rotateX(0deg)';
        if (sheen) sheen.style.opacity = '0.55';
      });
    }

    $('#likePhotoBtn')?.addEventListener('click', (e) => {
      state.heartCount += 1;
      const countEl = $('#heartCount');
      if (countEl) countEl.textContent = String(state.heartCount);
      const rect = e.currentTarget.getBoundingClientRect();
      launchConfettiBurst(rect.left + rect.width / 2, rect.top, 26);
    });
  }

  /* ------------------------------------------------------------------------
     7. LIGHTSTICK THEME SWITCHER & NAVBAR HELPERS
     ------------------------------------------------------------------------ */
  function initThemeAndNav() {
    $('#themeToggleBtn')?.addEventListener('click', () => {
      state.themeIndex = (state.themeIndex + 1) % state.themes.length;
      const next = state.themes[state.themeIndex];
      document.documentElement.setAttribute('data-theme', next.id);
      const lbl = $('#themeLabel');
      if (lbl) lbl.textContent = next.label;
      showToast(next.msg);
    });

    $('#navConfettiBtn')?.addEventListener('click', () => {
      launchConfettiBurst(window.innerWidth * 0.5, 110, 95);
    });

    $('#footerFireworksBtn')?.addEventListener('click', () => {
      launchFireworksShow(7);
      playSparkleChime();
      showToast('🎆 ¡Fuegos artificiales para celebrar a Georgina!');
    });

    // Auto-close mobile navbar when clicking a nav link
    $$('#navbarNav .nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        const navCollapse = $('#navbarNav');
        if (navCollapse && navCollapse.classList.contains('show') && typeof bootstrap !== 'undefined') {
          bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
        }
      });
    });

    // Bootstrap tooltips
    if (typeof bootstrap !== 'undefined') {
      $$('[data-bs-toggle="tooltip"]').forEach((el) => new bootstrap.Tooltip(el));
    }
  }

  /* ------------------------------------------------------------------------
     8. LETTER CHAPTERS & FULL LETTER TOGGLE
     ------------------------------------------------------------------------ */
  function initLetterSection() {
    $$('[data-next-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-next-tab');
        const tabTrigger = document.getElementById(targetId);
        if (tabTrigger && typeof bootstrap !== 'undefined') {
          bootstrap.Tab.getOrCreateInstance(tabTrigger).show();
        }
      });
    });

    const toggleFullBtn = $('#toggleFullLetterBtn');
    const paper = $('.letter-paper');
    toggleFullBtn?.addEventListener('click', () => {
      if (!paper) return;
      const isFull = paper.classList.toggle('show-all-chapters');
      toggleFullBtn.innerHTML = isFull
        ? '<i class="bi bi-layers me-1"></i>Ver por capítulos'
        : '<i class="bi bi-book me-1"></i>Ver carta completa';
    });

    $('#sealWishBtn')?.addEventListener('click', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      launchConfettiBurst(rect.left + rect.width / 2, rect.top, 85);
      playSparkleChime();
      showToast('💙 Abrazo guardado en el corazón. ¡Feliz cumple, Georgina!');
    });
  }

  /* ------------------------------------------------------------------------
     9. SEVEN STARS FLIP CARDS (ENHYPEN WISHES)
     ------------------------------------------------------------------------ */
  function initSevenStars() {
    const cards = $$('.wish-card');
    const counterEl = $('#wishesCounter');
    const barEl = $('#wishesProgressBar');

    function handleFlip(card) {
      card.classList.toggle('is-flipped');
      const id = card.getAttribute('data-wish-id');

      if (card.classList.contains('is-flipped') && id && !state.discoveredWishes.has(id)) {
        state.discoveredWishes.add(id);
        const count = state.discoveredWishes.size;
        if (counterEl) counterEl.textContent = `${count} / 7 descubiertos`;
        if (barEl) barEl.style.width = `${(count / 7) * 100}%`;

        const rect = card.getBoundingClientRect();
        launchConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 24);

        if (count === 7 && !state.bonusShown) {
          state.bonusShown = true;
          setTimeout(() => {
            launchFireworksShow(6);
            playSparkleChime();
            const modalEl = $('#secretBonusModal');
            if (modalEl && typeof bootstrap !== 'undefined') {
              bootstrap.Modal.getOrCreateInstance(modalEl).show();
            }
          }, 550);
        }
      }
    }

    cards.forEach((card) => {
      card.addEventListener('click', () => handleFlip(card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleFlip(card);
        }
      });
    });

    $('#secretCelebrateBtn')?.addEventListener('click', () => {
      launchConfettiBurst(window.innerWidth / 2, window.innerHeight / 2, 120);
    });
  }

  /* ------------------------------------------------------------------------
     10. COLLECTIBLE PHOTOCARD MODAL & GOOD VIBES JAR
     ------------------------------------------------------------------------ */
  function initPhotocardAndVibes() {
    const card = $('#collectibleCard');
    const flipBtn = $('#flipPcBtn');

    const toggleFlip = () => card?.classList.toggle('is-flipped');
    card?.addEventListener('click', toggleFlip);
    flipBtn?.addEventListener('click', toggleFlip);

    $$('.pc-style-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const styleClass = btn.getAttribute('data-pc-style');
        if (!card || !styleClass) return;
        card.classList.remove('pc-style-darkmoon', 'pc-style-periwinkle', 'pc-style-gold');
        card.classList.add(styleClass);
        $$('.pc-style-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    // Good Vibes Jar Notes
    const vibeNotes = [
      '“Tienes una vibra tan bonita que haces que cualquier lugar se sienta más cálido y alegre.”',
      '“Tu sonrisa tiene superpoderes: mejora el día de cualquiera que te vea.”',
      '“Como en un concierto con todos los lightsticks encendidos: así de brillante es tu futuro.”',
      '“Nunca pierdas tu autenticidad; ser exactamente como eres es tu mejor cualidad.”',
      '“Ojalá este año te regale viajes espontáneos, playlists perfectas y cero preocupaciones.”',
      '“Tenerte como amiga es un privilegio enorme. ¡Gracias por existir, Georgina!”',
      '“Todo lo bonito que das a los demás va a volver a ti multiplicado por mil.”',
      '“Hoy se vale pedir doble pastel, escuchar tu canción en repeat y soñar en grande ✨”',
    ];

    const box = $('#vibeNoteBox');
    const textEl = $('#vibeNoteText');
    const countEl = $('#vibeNoteCounter');

    $('#nextVibeBtn')?.addEventListener('click', () => {
      if (!box || !textEl || !countEl) return;
      box.classList.add('is-switching');
      setTimeout(() => {
        state.vibeIndex = (state.vibeIndex + 1) % vibeNotes.length;
        textEl.textContent = vibeNotes[state.vibeIndex];
        countEl.textContent = `Nota ${state.vibeIndex + 1} de ${vibeNotes.length}`;
        box.classList.remove('is-switching');
      }, 220);
    });
  }

  /* ------------------------------------------------------------------------
     11. INTERACTIVE BIRTHDAY CAKE (CLICK, BLOW ALL, MICROPHONE BLOW!)
     ------------------------------------------------------------------------ */
  function initBirthdayCake() {
    const candles = $$('.candle');
    const statusText = $('#candlesRemainingText');
    const wishBox = $('#wishGrantedBox');
    const blowAllBtn = $('#blowAllBtn');
    const relightBtn = $('#relightBtn');
    const micBtn = $('#micBlowBtn');
    const micHint = $('#micHint');

    function updateCandleStatus() {
      const remaining = candles.filter((c) => !c.classList.contains('is-blown')).length;
      if (remaining > 0) {
        if (statusText) {
          statusText.textContent =
            remaining === 1
              ? '¡Solo queda 1 velita encendida!'
              : `Quedan ${remaining} velitas encendidas`;
        }
        wishBox?.classList.add('d-none');
        relightBtn?.classList.add('d-none');
        blowAllBtn?.classList.remove('d-none');
      } else {
        if (statusText) statusText.textContent = '¡Todas las velas apagadas! Deseo enviado ✨';
        wishBox?.classList.remove('d-none');
        relightBtn?.classList.remove('d-none');
        blowAllBtn?.classList.add('d-none');
        stopMicBlow();
        launchFireworksShow(7);
        if (!state.isPlaying) playSparkleChime();
        showToast('🎂 ¡Feliz cumpleaños, Georgina! Que se cumpla tu deseo ✨');
      }
    }

    function blowCandle(candleEl) {
      if (candleEl.classList.contains('is-blown')) return;
      candleEl.classList.add('is-blown');
      updateCandleStatus();
    }

    candles.forEach((candle) => {
      candle.addEventListener('click', () => blowCandle(candle));
    });

    blowAllBtn?.addEventListener('click', () => {
      const lit = candles.filter((c) => !c.classList.contains('is-blown'));
      lit.forEach((candle, idx) => {
        setTimeout(() => blowCandle(candle), idx * 120);
      });
    });

    relightBtn?.addEventListener('click', () => {
      candles.forEach((c) => c.classList.remove('is-blown'));
      updateCandleStatus();
      showToast('🕯️ ¡Velitas encendidas otra vez! Pide otro deseo.');
    });

    function stopMicBlow() {
      state.micActive = false;
      if (state.micRafId) cancelAnimationFrame(state.micRafId);
      if (state.micStream) {
        state.micStream.getTracks().forEach((t) => t.stop());
        state.micStream = null;
      }
      if (micBtn) micBtn.innerHTML = '<i class="bi bi-mic-fill me-2"></i>Soplar con micrófono';
      micHint?.classList.add('d-none');
    }

    micBtn?.addEventListener('click', async () => {
      if (state.micActive) {
        stopMicBlow();
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast('🎙️ Tu navegador no permite acceso al micrófono aquí. ¡Usa el botón de soplar!');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        state.micStream = stream;
        state.micActive = true;
        micBtn.innerHTML = '<i class="bi bi-mic-mute-fill me-2"></i>Desactivar micrófono';
        micHint?.classList.remove('d-none');

        const ctx = getAudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        let cooldown = 0;
        function monitorBreath() {
          if (!state.micActive) return;
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);

          if (cooldown > 0) cooldown -= 1;
          if (rms > 0.16 && cooldown === 0) {
            const nextLit = candles.find((c) => !c.classList.contains('is-blown'));
            if (nextLit) {
              blowCandle(nextLit);
              cooldown = 14;
            }
          }
          state.micRafId = requestAnimationFrame(monitorBreath);
        }

        monitorBreath();
      } catch {
        showToast('🎙️ No se pudo activar el micrófono. ¡Toca las velitas o usa “Soplar todas”!');
      }
    });
  }

  /* ------------------------------------------------------------------------
     12. SCROLL REVEAL (INTERSECTION OBSERVER)
     ------------------------------------------------------------------------ */
  let scrollRevealInitialized = false;

  function initScrollReveal() {
    if (scrollRevealInitialized) return;
    scrollRevealInitialized = true;

    const items = $$('.reveal-on-scroll');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const revealIfInView = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      items.forEach((el) => {
        if (el.classList.contains('is-visible')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 1.05) {
          el.classList.add('is-visible');
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05 }
    );

    items.forEach((el) => observer.observe(el));
    // Immediately reveal elements already visible on screen (Hero)
    requestAnimationFrame(revealIfInView);
    window.addEventListener('scroll', revealIfInView, { passive: true });
  }

  /* ------------------------------------------------------------------------
     INIT ALL
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    window.scrollTo(0, 0);
    initStarfield();
    initFxCanvas();
    initIntro();
    initHeroTiltAndHeart();
    initThemeAndNav();
    initPlayerControls();
    initLetterSection();
    initSevenStars();
    initPhotocardAndVibes();
    initBirthdayCake();
  });
})();
