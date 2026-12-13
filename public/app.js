(() => {
  'use strict';

  // iPhones silence Web Audio unless the session is 'playback' (the ring/silent
  // switch would mute it otherwise). Set the moment the page loads.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}

  const canvas = document.getElementById('drawingCanvas');
  // No desynchronized: on many Android phones that option draws the whole canvas black (2026-12-12 report).
  const ctx = canvas.getContext('2d', { alpha: true, willReadFrequently: true });
  const backgroundCanvas = document.getElementById('backgroundCanvas');
  // alpha: true so a canvas the phone wiped (app in the background, low memory) shows the frame's white,
  // not black, until it is painted again.
  const backgroundCtx = backgroundCanvas.getContext('2d', { alpha: true });
  const frame = document.getElementById('canvasFrame');
  const emptyHint = document.getElementById('emptyHint');
  const swatchesEl = document.getElementById('swatches');
  const paletteGrid = document.getElementById('paletteGrid');
  const colorGrid = document.getElementById('colorGrid');
  const stampGrid = document.getElementById('stampGrid');
  const backgroundGrid = document.getElementById('backgroundGrid');
  const symmetryGrid = document.getElementById('symmetryGrid');
  const sheetBackdrop = document.getElementById('sheetBackdrop');
  const undoButton = document.getElementById('undoButton');
  const redoButton = document.getElementById('redoButton');
  const symmetryButton = document.getElementById('symmetryButton');
  const symmetryButtonIcon = document.getElementById('symmetryButtonIcon');
  const replayBadge = document.getElementById('replayBadge');
  const toast = document.getElementById('toast');
  const brushBubble = document.getElementById('brushBubble');
  const celebrationLayer = document.getElementById('celebrationLayer');
  const galleryGrid = document.getElementById('galleryGrid');
  const parentArtworkGrid = document.getElementById('parentArtworkGrid');
  const artworkCount = document.getElementById('artworkCount');
  const soundToggle = document.getElementById('soundToggle');
  const hapticsToggle = document.getElementById('hapticsToggle');
  const parentHoldButton = document.getElementById('parentHoldButton');

  const palettes = [
    { icon: '🌈', colors: ['#ff3b6b','#ff8a32','#ffd43b','#45d483','#30b7ff','#6e62ff','#bb58e8','#ff70b7'] },
    { icon: '🍭', colors: ['#ff5dac','#ff9dcf','#ffbc5b','#ffe56d','#8ce9d6','#74d6ff','#9e8cff','#d781ff'] },
    { icon: '🌊', colors: ['#082b59','#0f5fa6','#168aad','#34a0a4','#52b69a','#76c893','#99d98c','#d9ed92'] },
    { icon: '🌸', colors: ['#6d214f','#b33771','#d980a5','#f8a5c2','#f6e58d','#e77f67','#cf6a87','#786fa6'] },
    { icon: '🌿', colors: ['#355834','#4f772d','#90a955','#b5c99a','#e9f5db','#ffca3a','#ff924c','#8ac926'] },
    { icon: '🌙', colors: ['#14152f','#27264f','#4c3f91','#7b68ee','#a886ff','#e2c2ff','#7ad7f0','#f6f2ff'] },
    { icon: '🍂', colors: ['#5f0f40','#9a031e','#fb8b24','#e36414','#a44a3f','#f2cc8f','#81b29a','#3d405b'] },
    { icon: '🧁', colors: ['#9d4edd','#c77dff','#e0aaff','#ffafcc','#ffc8dd','#bde0fe','#a2d2ff','#caf0f8'] }
  ];

  const allColors = [
    '#000000','#3b3448','#6b7280','#ffffff','#8b5e3c','#c89b76',
    '#ff1744','#ff477e','#ff70a6','#ff9eb5','#ff6d00','#ff9f1c',
    '#ffd600','#ffe66d','#c7f464','#79d70f','#00c853','#45d483',
    '#00b8a9','#00d4c7','#00b0ff','#56c8ff','#0066ff','#3949ff',
    '#5e35b1','#8e5bff','#bb58e8','#e040fb','#ff00a8','#ff70b7'
  ];

  // Stamps in themed sets, each picked to read clearly at small sizes.
  const STAMP_SETS = [
    ['⭐','Favorites',['⭐','💖','🌈','🦄','🦋','🌸','☀️','🌙','🎈','👑','✨','🎀','🍓','🧁','🐶','🐱','🚀','💎','🌟','🫶']],
    ['🐶','Animals',['🐶','🐱','🐰','🐻','🐼','🐨','🦊','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐥','🦉','🐧','🦒','🐘','🦓','🦔','🐿️','🐢','🦄']],
    ['🐄','Farm',['🐄','🐖','🐑','🐐','🐓','🐣','🦆','🐴','🐇','🐕','🐈','🚜','🌾','🥚','🌻','🏡']],
    ['🦁','Jungle',['🦁','🐯','🐒','🦍','🦜','🐍','🐊','🦛','🦒','🐘','🦓','🦩','🐆','🦥','🌴','🍌']],
    ['😊','Faces',['😀','😄','😆','😊','😇','🥰','😎','🤗','🤪','😜','🥳','😴','😺','😸','🙈','🌞']],
    ['🧸','Play',['🧸','🪀','🪁','🎨','🖍️','🧩','🎲','⚽','🏀','🎾','🎯','🎵','🎸','🎹','🥁','🎺']],
    ['🐠','Ocean',['🐠','🐟','🐡','🐬','🐳','🦈','🐙','🦀','🦞','🦐','🦭','🐚','🪸','🌊','⚓']],
    ['🦋','Bugs',['🦋','🐝','🐞','🐛','🐌','🦗','🪲','🐜']],
    ['🦕','Dinos',['🦕','🦖','🐊','🐉','🥚','🌋','🌴','🦴']],
    ['🌸','Nature',['🌸','🌼','🌻','🌷','🌹','💐','🍀','🍁','🍄','🌵','🌲','🌳','🍃','☀️','🌤️','☁️','🌧️','❄️','⛄','🌈']],
    ['🍦','Food',['🍓','🍒','🍎','🍌','🍉','🍇','🍑','🍍','🥕','🌽','🍦','🍩','🍪','🧁','🍰','🍭','🍬','🍫','🍕','🥞']],
    ['🚀','Space',['🚀','🛸','🪐','🌍','🌙','⭐','🌟','💫','☄️','👽','🛰️','🔭']],
    ['🚗','Go!',['🚗','🚕','🚌','🚒','🚓','🚑','🚜','🏎️','🚂','✈️','🚁','⛵','🚲','🛴','🎈','🪁']],
    ['🎉','Party',['🎉','🎊','🎁','🎂','🎈','🎀','🪅','🎵','🎶','🥳','😊','😍','🤩','😺','👑','🏆']],
    ['💖','Shapes',['💖','💜','💙','💚','💛','🧡','❤️','⭐','✨','💎','🔷','🔶','🟣','🟢','🔵','🟡']]
  ];
  const stamps = [...new Set(STAMP_SETS.flatMap(set => set[2]))];

  const backgrounds = [
    { id: 'paper', icon: '⬜', preview: 'linear-gradient(#fff,#fff)' },
    { id: 'night', icon: '🌙', preview: 'radial-gradient(circle at 70% 20%,#fff7ae 0 8%,transparent 9%),linear-gradient(145deg,#101229,#252557)' },
    { id: 'sky', icon: '☁️', preview: 'linear-gradient(#83d9ff 0 58%,#b8ee9e 59%)' },
    { id: 'space', icon: '🪐', preview: 'radial-gradient(circle at 65% 35%,#8c6cff 0 7%,transparent 8%),linear-gradient(145deg,#07091b,#25134a)' },
    { id: 'ocean', icon: '🐠', preview: 'linear-gradient(#69d9ff,#047ca8)' },
    { id: 'rainbow', icon: '🌈', preview: 'linear-gradient(135deg,#ffd9e8,#fff2a9,#d8ffe9,#d7edff,#eee0ff)' },
    { id: 'chalk', icon: '🟩', preview: 'linear-gradient(145deg,#234d45,#163a35)' },
    { id: 'notebook', icon: '📓', preview: 'repeating-linear-gradient(#fff 0 18px,#bfe0ff 19px 20px)' },
    { id: 'sunset', icon: '🌅', preview: 'linear-gradient(#ff9fd0,#ffbf7c 58%,#7256b8)' },
    { id: 'snow', icon: '❄️', preview: 'linear-gradient(#daf4ff 0 62%,#fff 63%)' },
    { id: 'jungle', icon: '🌿', preview: 'linear-gradient(145deg,#dff5bb,#74c979)' },
    { id: 'candy', icon: '🍭', preview: 'linear-gradient(135deg,#ffd8ed 25%,#d8f6ff 25% 50%,#fff2b8 50% 75%,#e9dcff 75%)' }
  ];

  const symmetryModes = [
    { id: 'none', icon: '✏️', count: 1 },
    { id: 'mirror', icon: '🦋', count: 2 },
    { id: 'quad', icon: '✣', count: 4 },
    { id: 'radial6', icon: '❄️', count: 6 },
    { id: 'radial8', icon: '🌟', count: 8 },
    { id: 'radial12', icon: '🌸', count: 12 }
  ];

  const toolSettings = {
    pencil: { alpha: .92, width: .62 }, pen: { alpha: 1, width: .78 }, marker: { alpha: .24, width: 2.45 },
    brush: { alpha: .88, width: 1.45 }, watercolor: { alpha: .18, width: 2.2 }, rainbow: { alpha: 1, width: 1.2 },
    galaxy: { alpha: 1, width: 1.5 }, neon: { alpha: 1, width: 1.05 }, flower: { alpha: 1, width: 1.2 },
    heart: { alpha: 1, width: 1.2 }, snow: { alpha: 1, width: 1.1 }, bubble: { alpha: .8, width: 1.2 },
    confetti: { alpha: 1, width: 1.2 }, firework: { alpha: 1, width: 1.2 }, chalk: { alpha: .72, width: 1.35 },
    crayon: { alpha: .72, width: 1.35 }, sparkle: { alpha: 1, width: 1 }, spray: { alpha: .38, width: 2 },
    eraser: { alpha: 1, width: 2.3 }, glitter: { alpha: 1, width: 1.4 }, ribbon: { alpha: 1, width: 1.3 }, dots: { alpha: 1, width: 1.1 },
    stars: { alpha: 1, width: 1.2 }, vine: { alpha: 1, width: 1.2 }, paws: { alpha: 1, width: 1.2 }, puffy: { alpha: 1, width: 1.3 }
  };

  const toolIcons = {
    pencil:'✏️',pen:'🖊️',marker:'🖍️',brush:'🖌️',watercolor:'💧',rainbow:'🌈',galaxy:'🌌',neon:'⚡',flower:'🌸',
    heart:'💖',snow:'❄️',bubble:'🫧',confetti:'🎉',firework:'🎆',chalk:'🧊',crayon:'🍭',sparkle:'✨',spray:'💨',glitter:'🪩',ribbon:'🎀',dots:'🟣',stars:'🌟',vine:'🌿',paws:'🐾',puffy:'☁️',fill:'🪣',stamp:'⭐',eraser:'🧼'
  };

  const state = {
    tool: 'pencil', color: palettes[0].colors[0], size: 10, paletteIndex: 0, stamp: '⭐',
    backgroundId: 'paper', symmetry: 'none', drawing: false, pointerId: null, lastPoint: null,
    rainbowHue: 0, history: [], historyIndex: -1, actions: [], visibleActionCount: 0,
    currentAction: null, activeRandom: null, isRestoring: false, replaying: false, stopReplay: false,
    canvasHasDrawing: false, resizeTimer: null, sheetHideTimer: null, saveTimer: null,
    currentArtworkId: null, db: null, audioContext: null,
    settings: { sound: true, haptics: true, talk: true }, parentHoldFrame: 0, parentHoldStarted: 0,
    deleteAllArmedUntil: 0, pendingDelete: new Map()
  };

  const KEYS = { current: 'iro-current-id', prefs: 'iro-prefs', migrated: 'iro-storage-migrated-v1', stickers: 'iro-stickers' };
  const lineCanvas = document.getElementById('lineCanvas');
  const lineCtx = lineCanvas.getContext('2d', { willReadFrequently: true });
  const strokeCanvas = document.getElementById('strokeCanvas');
  const strokeCtx = strokeCanvas.getContext('2d');
  const LEGACY_KEYS = { current: 'scribble-spark-current-id', prefs: 'scribble-spark-prefs' };

  async function initialize() {
    migrateStorage();
    resetOnce();
    loadPreferences();
    renderPalettes();
    renderColors();
    renderStamps();
    renderSwatches();
    renderBackgrounds();
    renderSymmetryModes();
    bindUI();
    resizeCanvases(false);
    updateCurrentColorUI();
    updateSymmetryUI();
    updateSettingsUI();
    updateHistoryButtons();

    try { state.db = await openDatabase(); } catch (_) { state.db = null; }
    const restored = await restoreStartupArtwork();
    if (!restored) pushHistory(0);

    registerServiceWorker();
    bindBackup();
    bindPages();
    bindLearn();
    bindBuddy();
    bindMyPages();
    document.getElementById('fillStyles')?.addEventListener('click', e => { const b = e.target.closest('[data-fill]'); if (!b) return; state.fillStyle = b.dataset.fill; renderFillStyles(); playSound('tap'); haptic(8); showToast('🪣'); });
    syncFillUI();
    hideSplash();
    maybeWelcome();
  }

  // One-time reset (Iro 5.8): phones kept reopening a picture on a dark or black canvas and some had the voice off.
  // Start fresh on white with sound and voice on. Saved pictures stay in the gallery.
  function resetOnce() {
    try {
      if (localStorage.getItem('iro-reset-58') === '1') return;
      let prefs = {}; try { prefs = JSON.parse(localStorage.getItem(KEYS.prefs) || '{}') || {}; } catch (_) {}
      delete prefs.backgroundId; prefs.sound = true; prefs.talk = true;
      localStorage.setItem(KEYS.prefs, JSON.stringify(prefs));
      localStorage.removeItem(KEYS.current);
      localStorage.setItem('iro-reset-58', '1');
    } catch (_) {}
  }

  // ---- Iro additions -------------------------------------------------
  function hideSplash() {
    const splash = document.getElementById('splash'); if (!splash) return;
    const wait = Math.max(0, 650 - performance.now());
    setTimeout(() => { splash.classList.add('is-done'); setTimeout(() => splash.remove(), 450); }, wait);
  }

  // Scribble Spark stored small values under scribble-spark-* keys. Copy them to
  // Iro's keys once and leave the originals in place so an older build still works.
  // Artwork stays in the 'scribble-spark-v4' IndexedDB database on purpose:
  // renaming it would mean copying every picture, with no benefit to anyone.
  function migrateStorage() {
    try {
      if (localStorage.getItem(KEYS.migrated) === '1') return;
      [[LEGACY_KEYS.current, KEYS.current], [LEGACY_KEYS.prefs, KEYS.prefs]].forEach(([from, to]) => {
        const value = localStorage.getItem(from);
        if (value !== null && localStorage.getItem(to) === null) localStorage.setItem(to, value);
      });
      localStorage.setItem(KEYS.migrated, '1');
    } catch (_) {}
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // A new version took over: reload once so old Scribble Spark screens never linger.
      if (!hadController || reloaded) return;
      reloaded = true; saveCurrentArtwork(false).finally(() => location.reload());
    });
    const register = () => navigator.serviceWorker.register('./sw.js').then(reg => reg.update()).catch(() => {});
    if (document.readyState === 'complete') register(); else window.addEventListener('load', register, { once: true });
  }

  function bindBackup() {
    document.getElementById('exportBackupButton')?.addEventListener('click', exportBackup);
    document.getElementById('importBackupInput')?.addEventListener('change', importBackup);
  }

  async function exportBackup() {
    await saveCurrentArtwork(false);
    const artworks = await getArtworks();
    let prefs = {}; try { prefs = JSON.parse(localStorage.getItem(KEYS.prefs) || '{}'); } catch (_) {}
    const backup = { app: 'iro', format: 1, exportedAt: new Date().toISOString(), prefs, artworks, stickers: getStickers() };
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const name = `iro-backup-${new Date().toISOString().slice(0,10)}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'Iro backup' });
      else { const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1500); }
      showToast('💾✨'); playSound('save');
    } catch (_) {}
  }

  async function importBackup(event) {
    const input = event.currentTarget, file = input.files?.[0]; input.value = '';
    if (!file || !state.db) return;
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data?.artworks) ? data.artworks : [];
      let added = 0;
      for (const item of list) {
        if (!item || typeof item.id !== 'string' || typeof item.drawingData !== 'string' || !item.drawingData.startsWith('data:image/')) continue;
        if (typeof item.previewData !== 'string' || !item.previewData.startsWith('data:image/')) item.previewData = item.drawingData;
        const existing = await dbGet(item.id).catch(() => null);
        if (existing && (existing.updatedAt || 0) >= (item.updatedAt || 0)) continue;
        await dbPut({ id: item.id, createdAt: item.createdAt || Date.now(), updatedAt: item.updatedAt || Date.now(), backgroundId: typeof item.backgroundId === 'string' ? item.backgroundId : 'paper', drawingData: item.drawingData, previewData: item.previewData, actions: Array.isArray(item.actions) ? item.actions : [] });
        added++;
      }
      if (data?.prefs && typeof data.prefs === 'object' && localStorage.getItem(KEYS.prefs) === null) localStorage.setItem(KEYS.prefs, JSON.stringify(data.prefs));
      if (Array.isArray(data?.stickers)) {
        const merged = getStickers();
        const have = new Set(merged.map(s => s.id));
        for (const s of data.stickers) {
          if (s && typeof s.id === 'string' && s.id && !have.has(s.id)) { merged.push({ id: s.id, earnedAt: Number(s.earnedAt) || Date.now() }); have.add(s.id); }
        }
        saveStickers(merged);
      }
      await renderParentPanel(); await renderGallery();
      if (document.getElementById('stickerPanel')?.classList.contains('is-open')) renderStickerBook();
      showToast(added ? `📥 ${added} 🖼️` : '📥 ✓'); playSound('magic'); haptic(18);
    } catch (_) { showToast('📥 ✕'); }
  }

  function bindUI() {
    document.getElementById('paletteButton').addEventListener('click', () => openSheet('paletteSheet'));
    document.getElementById('moreColorsButton').addEventListener('click', () => openSheet('colorSheet'));
    document.getElementById('backgroundButton').addEventListener('click', () => openSheet('backgroundSheet'));
    symmetryButton.addEventListener('click', () => openSheet('symmetrySheet'));
    document.getElementById('clearButton').addEventListener('click', () => openSheet('clearSheet'));
    document.getElementById('cancelClearButton').addEventListener('click', closeSheets);
    document.getElementById('confirmClearButton').addEventListener('click', clearCanvas);
    document.getElementById('saveButton').addEventListener('click', savePicture);
    document.getElementById('galleryButton').addEventListener('click', openGallery);
    document.getElementById('stickerBookButton')?.addEventListener('click', openStickerBook);
    document.getElementById('replayButton').addEventListener('click', replayDrawing);
    document.getElementById('stopReplayButton').addEventListener('click', stopReplay);
    undoButton.addEventListener('click', undo);
    redoButton.addEventListener('click', redo);
    sheetBackdrop.addEventListener('click', closeSheets);

    document.querySelectorAll('.sheet-back').forEach(button => button.addEventListener('click', closeSheets));
    document.querySelectorAll('[data-close-panel]').forEach(button => button.addEventListener('click', () => closePanel(button.dataset.closePanel)));
    document.getElementById('parentButton').addEventListener('click', () => openSheet('parentGateSheet'));
    document.querySelectorAll('.open-grownups').forEach(b => b.addEventListener('click', () => openSheet('parentGateSheet')));
    soundToggle.addEventListener('click', () => toggleSetting('sound'));
    hapticsToggle.addEventListener('click', () => toggleSetting('haptics'));
    document.getElementById('deleteAllButton').addEventListener('click', deleteAllArtworks);

    parentHoldButton.addEventListener('pointerdown', startParentHold);
    parentHoldButton.addEventListener('pointerup', cancelParentHold);
    parentHoldButton.addEventListener('pointercancel', cancelParentHold);
    parentHoldButton.addEventListener('pointerleave', cancelParentHold);

    document.querySelectorAll('.tool-button').forEach(button => button.addEventListener('click', () => selectTool(button.dataset.tool)));
    document.querySelectorAll('.size-button').forEach(button => button.addEventListener('click', () => {
      state.size = Number(button.dataset.size);
      document.querySelectorAll('.size-button').forEach(item => item.classList.toggle('is-selected', item === button));
      showToast(sizeEmoji(state.size));
      playSound('tap');
      haptic(12);
    }));

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', hideBrushBubble);
    canvas.addEventListener('contextmenu', event => event.preventDefault());
    // App, not web page: long-press on any picture, icon or sticker never opens "Save image / Open in new tab".
    ['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault()));
    document.addEventListener('contextmenu', e => { if (!e.target.closest('input, textarea, [contenteditable]')) e.preventDefault(); });
    document.addEventListener('dragstart', e => { if (e.target.closest('img, a, svg')) e.preventDefault(); });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeSheets();
        document.querySelectorAll('.screen-panel.is-open').forEach(panel => closePanel(panel.id));
      }
    });
    // Size the canvases from the frame itself, not only the window. On phones the frame
    // can change size without a window resize (toolbars settling, sheets, standalone
    // launch), which left the canvases at their old height: half-drawn backgrounds and
    // a bottom strip that could not be drawn on.
    const scheduleResize = () => { clearTimeout(state.resizeTimer); state.resizeTimer = setTimeout(() => resizeCanvases(true), 80); };
    if ('ResizeObserver' in window) { state.frameObserver = new ResizeObserver(scheduleResize); state.frameObserver.observe(frame); }
    window.addEventListener('resize', scheduleResize);
    window.visualViewport?.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', scheduleResize);
    window.addEventListener('pageshow', scheduleResize);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveCurrentArtwork(false);
      else { getAudio(); renderBackground(); } // iOS suspends audio and can wipe canvases while away: wake and repaint
    });
  }

  function renderPalettes() {
    paletteGrid.innerHTML = '';
    palettes.forEach((palette, index) => {
      const button = document.createElement('button');
      button.className = 'palette-card';
      button.type = 'button';
      button.setAttribute('aria-label', `Palette ${index + 1}`);
      button.innerHTML = `<span class="palette-emoji">${palette.icon}</span><span class="palette-preview">${palette.colors.slice(0,6).map(color => `<span style="background:${color}"></span>`).join('')}</span>`;
      button.classList.toggle('is-selected', index === state.paletteIndex);
      button.addEventListener('click', () => {
        state.paletteIndex = index;
        state.color = palette.colors[0];
        renderSwatches(); renderPalettes(); renderColors(); updateCurrentColorUI(); closeSheets();
        showToast(palette.icon); playSound('magic'); haptic(14);
      });
      paletteGrid.appendChild(button);
    });
  }

  function renderColors() {
    colorGrid.innerHTML = '';
    allColors.forEach(color => {
      const button = document.createElement('button');
      button.className = 'color-choice'; button.type = 'button'; button.style.background = color;
      button.setAttribute('aria-label', `Choose ${color}`);
      button.classList.toggle('is-selected', color.toLowerCase() === state.color.toLowerCase());
      button.addEventListener('click', () => {
        state.color = color; renderColors(); renderSwatches(); updateCurrentColorUI(); closeSheets(); playSound('tap'); haptic(10); sayColor(color);
      });
      colorGrid.appendChild(button);
    });
  }

  function renderStamps() {
    let tabs = document.getElementById('stampTabs');
    if (!tabs) { tabs = document.createElement('div'); tabs.id = 'stampTabs'; tabs.className = 'stamp-tabs'; tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Stamp sets'); stampGrid.before(tabs);
      tabs.addEventListener('click', e => { const t = e.target.closest('[data-set]'); if (!t) return; state.stampSet = Number(t.dataset.set); renderStamps(); playSound('tap'); haptic(8); }); }
    const current = state.stampSet || 0;
    tabs.innerHTML = STAMP_SETS.map(([icon, name], i) => `<button type="button" class="stamp-tab" data-set="${i}" aria-pressed="${i === current}" aria-label="${name}"><span aria-hidden="true">${icon}</span></button>`).join('');
    stampGrid.innerHTML = '';
    STAMP_SETS[current][2].forEach(stamp => {
      const button = document.createElement('button');
      button.className = 'stamp-choice'; button.type = 'button'; button.textContent = stamp;
      button.setAttribute('aria-label', `Choose ${stamp} stamp`);
      button.classList.toggle('is-selected', stamp === state.stamp);
      button.addEventListener('click', () => {
        state.stamp = stamp; selectTool('stamp', false); renderStamps(); closeSheets(); showToast(stamp); playSound('magic'); haptic(15); const sw = STAMP_WORDS[stamp]; if (sw) { const a = ANIMALS[sw]; showWord(sw, a ? `A ${sw} says ${a[0]}!` : '', stamp); say(a ? [`${cap(sw)}!`, `A ${sw} says ${a[0]}.`] : `${cap(sw)}!`); }
      });
      stampGrid.appendChild(button);
    });
  }

  function renderSwatches() {
    swatchesEl.innerHTML = '';
    palettes[state.paletteIndex].colors.forEach(color => {
      const button = document.createElement('button');
      button.className = 'swatch'; button.type = 'button'; button.style.background = color;
      button.setAttribute('aria-label', `Choose ${color}`);
      button.classList.toggle('is-selected', color.toLowerCase() === state.color.toLowerCase());
      button.addEventListener('click', () => {
        state.color = color; renderSwatches(); renderColors(); updateCurrentColorUI(); playSound('tap'); haptic(8); sayColor(color);
      });
      swatchesEl.appendChild(button);
    });
  }

  function renderBackgrounds() {
    backgroundGrid.innerHTML = '';
    backgrounds.forEach(background => {
      const button = document.createElement('button');
      button.className = 'background-choice'; button.type = 'button';
      button.innerHTML = `<span style="background:${background.preview}">${background.icon}</span>`;
      button.setAttribute('aria-label', 'Choose background');
      button.classList.toggle('is-selected', background.id === state.backgroundId);
      button.addEventListener('click', () => selectBackground(background.id));
      backgroundGrid.appendChild(button);
    });
  }

  function renderSymmetryModes() {
    symmetryGrid.innerHTML = '';
    symmetryModes.forEach(mode => {
      const button = document.createElement('button');
      button.className = 'symmetry-choice'; button.type = 'button';
      button.innerHTML = `<span class="symmetry-art">${mode.icon}</span><span class="symmetry-dots">${Array.from({length: Math.min(mode.count, 8)}, () => '<i></i>').join('')}</span>`;
      button.setAttribute('aria-label', 'Choose drawing symmetry');
      button.classList.toggle('is-selected', mode.id === state.symmetry);
      button.addEventListener('click', () => {
        state.symmetry = mode.id; renderSymmetryModes(); updateSymmetryUI(); closeSheets();
        showToast(mode.icon); playSound('magic'); haptic(18); savePreferences();
      });
      symmetryGrid.appendChild(button);
    });
  }

  function updateCurrentColorUI() {
    if (state.tool === 'fill') setTimeout(renderFillStyles);
    document.documentElement.style.setProperty('--current-color', state.color);
    document.querySelectorAll('.size-button span').forEach(dot => {
      if (state.tool === 'rainbow') dot.style.background = 'conic-gradient(#ff3b6b,#ffd43b,#45d483,#30b7ff,#6e62ff,#ff3b6b)';
      else if (state.tool === 'galaxy') dot.style.background = 'radial-gradient(circle,#fff 0 12%,#7b68ee 18%,#151534 70%)';
      else dot.style.background = state.tool === 'eraser' ? '#fff' : state.color;
    });
  }

  function updateSymmetryUI() {
    const mode = symmetryModes.find(item => item.id === state.symmetry) || symmetryModes[0];
    // Keep the selected mode visible without platform-dependent emoji.
    const label = mode.id === 'none' ? 'Off' : mode.id === 'mirror' ? 'Mirror' : `${mode.count}-way`;
    const wings = mode.id === 'none'
      ? '<path d="m10 23 1-5 10-10 4 4-10 10z" fill="#ffc83d"/><path d="m18 11 4 4M10 23l5-1"/>'
      : mode.id === 'mirror'
        ? '<path d="M16 16C3 1 2 21 12 18 3 28 15 30 16 20M16 16C29 1 30 21 20 18 29 28 17 30 16 20" fill="#c9b9ff"/><path d="M16 9v15"/>'
        : Array.from({ length: mode.count }, (_, i) => `<path d="M16 13Q10 3 16 3Q22 3 16 13" transform="rotate(${i * 360 / mode.count} 16 16)" fill="#c9b9ff"/>`).join('') + '<circle cx="16" cy="16" r="3" fill="#ffc83d"/>';
    symmetryButtonIcon.innerHTML = `<svg class="action-art" viewBox="0 0 32 32" aria-hidden="true">${wings}</svg>`;
    symmetryButton.setAttribute('aria-label', `Drawing symmetry: ${label}`);
    symmetryButton.title = `Drawing symmetry: ${label}`;
    symmetryButton.classList.toggle('is-active', state.symmetry !== 'none');
  }

  function openSheet(id) {
    clearTimeout(state.sheetHideTimer);
    document.querySelectorAll('.bottom-sheet').forEach(sheet => { sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden','true'); });
    const sheet = document.getElementById(id);
    sheetBackdrop.hidden = false;
    requestAnimationFrame(() => sheet.classList.add('is-open'));
    sheet.setAttribute('aria-hidden','false');
  }

  function closeSheets() {
    document.querySelectorAll('.bottom-sheet').forEach(sheet => { sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden','true'); });
    clearTimeout(state.sheetHideTimer);
    state.sheetHideTimer = setTimeout(() => { sheetBackdrop.hidden = true; }, 220);
    cancelParentHold();
  }

  function openPanel(id) {
    const panel = document.getElementById(id);
    panel.classList.add('is-open'); panel.setAttribute('aria-hidden','false');
  }

  function closePanel(id) {
    const panel = document.getElementById(id);
    panel.classList.remove('is-open'); panel.setAttribute('aria-hidden','true');
    if (id === 'galleryPanel') saveCurrentArtwork(false);
  }

  function selectTool(tool, openPicker = true) {
    if (state.replaying) return;
    state.tool = tool;
    document.querySelectorAll('.tool-button').forEach(button => button.classList.toggle('is-selected', button.dataset.tool === tool));
    document.querySelector(`[data-tool="${tool}"]`)?.scrollIntoView({ behavior:'smooth', block:'nearest', inline:'center' });
    updateCurrentColorUI(); syncFillUI();
    if (tool === 'stamp' && openPicker) openSheet('stampSheet');
    else { showToast(toolIcons[tool] || '✨'); playSound(['rainbow','galaxy','flower','firework'].includes(tool) ? 'magic' : 'tap'); haptic(10); }
  }

  function selectBackground(id) {
    state.backgroundId = id;
    renderBackground(); renderBackgrounds(); closeSheets();
    const background = backgrounds.find(item => item.id === id);
    showToast(background?.icon || '🌄'); playSound('magic'); haptic(16); savePreferences(); queueArtworkSave();
  }

  function resizeCanvases(preserve) {
    const rect = frame.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dprNow = Math.min(window.devicePixelRatio || 1, 3);
    if (preserve && state.cssW === rect.width && state.cssH === rect.height && state.dpr === dprNow) return;
    const oldW = state.cssW || rect.width, oldH = state.cssH || rect.height;
    let snapshot = null;
    if (preserve && canvas.width && canvas.height) {
      snapshot = document.createElement('canvas'); snapshot.width = canvas.width; snapshot.height = canvas.height;
      snapshot.getContext('2d').drawImage(canvas,0,0);
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    [canvas, backgroundCanvas].forEach(item => {
      item.width = Math.round(rect.width * dpr); item.height = Math.round(rect.height * dpr);
      item.style.width = ''; item.style.height = ''; // CSS keeps both canvases covering the whole frame
    });
    state.cssW = rect.width; state.cssH = rect.height; state.dpr = dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0); backgroundCtx.setTransform(dpr,0,0,dpr,0,0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    renderBackground();
    clearDrawingSurface(rect.width, rect.height);
    [lineCanvas, strokeCanvas].forEach(item => { item.width = canvas.width; item.height = canvas.height; });
    strokeCtx.setTransform(dpr,0,0,dpr,0,0);
    const oldBox = state.pageBox; if (state.pageId) { state.pageBox = pageBoxFor(rect.width, rect.height); renderLines(); }
    if (snapshot) { if (state.pageId && oldBox) drawMapped(snapshot, oldW, oldH, oldBox); else ctx.drawImage(snapshot,0,0,snapshot.width,snapshot.height,0,0,oldW,oldH); } // keep the drawing at its own size, never stretched
  }

  function renderBackground() {
    const rect = frame.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    backgroundCtx.save();
    backgroundCtx.clearRect(0,0,w,h);
    const id = state.backgroundId;
    if (id === 'paper') {
      backgroundCtx.fillStyle = '#fff'; backgroundCtx.fillRect(0,0,w,h);
    } else if (id === 'night') {
      const gradient = backgroundCtx.createLinearGradient(0,0,w,h); gradient.addColorStop(0,'#0f1024'); gradient.addColorStop(1,'#29265c');
      backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h); drawStars(backgroundCtx,w,h,34,17);
      backgroundCtx.fillStyle = '#fff4b8'; backgroundCtx.beginPath(); backgroundCtx.arc(w*.78,h*.18,Math.min(w,h)*.08,0,Math.PI*2); backgroundCtx.fill();
    } else if (id === 'sky') {
      const gradient = backgroundCtx.createLinearGradient(0,0,0,h); gradient.addColorStop(0,'#7ed7ff'); gradient.addColorStop(.68,'#e7fbff'); gradient.addColorStop(.69,'#b9ee9d'); gradient.addColorStop(1,'#74ce7c');
      backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h); drawCloud(backgroundCtx,w*.22,h*.18,w*.12); drawCloud(backgroundCtx,w*.7,h*.28,w*.1);
    } else if (id === 'space') {
      const gradient = backgroundCtx.createRadialGradient(w*.55,h*.4,10,w*.55,h*.4,Math.max(w,h)); gradient.addColorStop(0,'#3e236b'); gradient.addColorStop(.45,'#17143b'); gradient.addColorStop(1,'#050713');
      backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h); drawStars(backgroundCtx,w,h,70,31); drawPlanet(backgroundCtx,w*.72,h*.26,Math.min(w,h)*.09);
    } else if (id === 'ocean') {
      const gradient = backgroundCtx.createLinearGradient(0,0,0,h); gradient.addColorStop(0,'#69d9ff'); gradient.addColorStop(1,'#047ca8'); backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h);
      drawBubbles(backgroundCtx,w,h); backgroundCtx.fillStyle = 'rgba(18,103,72,.55)';
      for (let x=20;x<w;x+=70) { backgroundCtx.beginPath(); backgroundCtx.moveTo(x,h); backgroundCtx.quadraticCurveTo(x-22,h-80,x+8,h-145); backgroundCtx.quadraticCurveTo(x+34,h-86,x+28,h); backgroundCtx.fill(); }
    } else if (id === 'rainbow') {
      const gradient = backgroundCtx.createLinearGradient(0,0,w,h); ['#ffd9e8','#fff2a9','#d8ffe9','#d7edff','#eee0ff'].forEach((c,i,a) => gradient.addColorStop(i/(a.length-1),c)); backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h);
    } else if (id === 'chalk') {
      backgroundCtx.fillStyle = '#1c443d'; backgroundCtx.fillRect(0,0,w,h); backgroundCtx.globalAlpha = .05; backgroundCtx.fillStyle = '#fff';
      for (let i=0;i<500;i++) backgroundCtx.fillRect((i*47)%w,(i*83)%h,1,1); backgroundCtx.globalAlpha = 1;
    } else if (id === 'notebook') {
      backgroundCtx.fillStyle = '#fffefb'; backgroundCtx.fillRect(0,0,w,h); backgroundCtx.strokeStyle = '#b9ddff'; backgroundCtx.lineWidth = 1;
      for (let y=28;y<h;y+=28) { backgroundCtx.beginPath(); backgroundCtx.moveTo(0,y); backgroundCtx.lineTo(w,y); backgroundCtx.stroke(); }
      backgroundCtx.strokeStyle = '#ff9db8'; backgroundCtx.lineWidth = 2; backgroundCtx.beginPath(); backgroundCtx.moveTo(42,0); backgroundCtx.lineTo(42,h); backgroundCtx.stroke();
    } else if (id === 'sunset') {
      const gradient = backgroundCtx.createLinearGradient(0,0,0,h); gradient.addColorStop(0,'#ff9fd0'); gradient.addColorStop(.55,'#ffbd77'); gradient.addColorStop(1,'#6551a9'); backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h);
      backgroundCtx.fillStyle = '#ffe79a'; backgroundCtx.beginPath(); backgroundCtx.arc(w*.72,h*.32,Math.min(w,h)*.1,0,Math.PI*2); backgroundCtx.fill();
      backgroundCtx.fillStyle = 'rgba(58,50,108,.55)'; backgroundCtx.beginPath(); backgroundCtx.moveTo(0,h); backgroundCtx.lineTo(w*.28,h*.58); backgroundCtx.lineTo(w*.5,h); backgroundCtx.lineTo(w*.72,h*.62); backgroundCtx.lineTo(w,h); backgroundCtx.fill();
    } else if (id === 'snow') {
      const gradient = backgroundCtx.createLinearGradient(0,0,0,h); gradient.addColorStop(0,'#d9f4ff'); gradient.addColorStop(.67,'#f5fdff'); gradient.addColorStop(.68,'#fff'); backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h);
      backgroundCtx.fillStyle = 'rgba(255,255,255,.9)'; for (let i=0;i<40;i++) { const x=(i*71)%w, y=(i*113)%(h*.68); backgroundCtx.beginPath(); backgroundCtx.arc(x,y,2+(i%4),0,Math.PI*2); backgroundCtx.fill(); }
    } else if (id === 'jungle') {
      const gradient = backgroundCtx.createLinearGradient(0,0,0,h); gradient.addColorStop(0,'#dff6c2'); gradient.addColorStop(1,'#69bd72'); backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h);
      backgroundCtx.fillStyle = 'rgba(29,111,61,.28)'; for (let i=0;i<16;i++) drawLeaf(backgroundCtx,(i*79)%w,20+(i%4)*70,20+(i%3)*6,i%2?-.7:.7);
    } else if (id === 'candy') {
      const gradient = backgroundCtx.createLinearGradient(0,0,w,h); gradient.addColorStop(0,'#ffd8ed'); gradient.addColorStop(.33,'#d8f6ff'); gradient.addColorStop(.66,'#fff2b8'); gradient.addColorStop(1,'#e9dcff'); backgroundCtx.fillStyle = gradient; backgroundCtx.fillRect(0,0,w,h);
      backgroundCtx.globalAlpha = .2; ['#ff5dac','#56c8ff','#ffd43b','#9b72ff'].forEach((color,index) => { backgroundCtx.fillStyle = color; for (let i=0;i<7;i++) { backgroundCtx.beginPath(); backgroundCtx.arc((i*127+index*43)%w,(i*83+index*79)%h,12+(i%3)*6,0,Math.PI*2); backgroundCtx.fill(); } }); backgroundCtx.globalAlpha = 1;
    }
    backgroundCtx.restore();
  }

  function drawStars(target,w,h,count,seed) {
    const rng = mulberry32(seed);
    target.save(); target.fillStyle = '#fff';
    for (let i=0;i<count;i++) { const x=rng()*w,y=rng()*h,r=.7+rng()*2.3; target.globalAlpha=.35+rng()*.65; target.beginPath(); target.arc(x,y,r,0,Math.PI*2); target.fill(); }
    target.restore();
  }
  function drawCloud(target,x,y,s) { target.save(); target.fillStyle='rgba(255,255,255,.78)'; [[0,0,.48],[.44,-.18,.6],[.9,0,.42],[.45,.15,.62]].forEach(([dx,dy,r])=>{target.beginPath();target.arc(x+dx*s,y+dy*s,r*s,0,Math.PI*2);target.fill();}); target.restore(); }
  function drawPlanet(target,x,y,r) { target.save(); const g=target.createRadialGradient(x-r*.3,y-r*.3,2,x,y,r); g.addColorStop(0,'#ffe9a6');g.addColorStop(.55,'#ff8dc0');g.addColorStop(1,'#8f62de');target.fillStyle=g;target.beginPath();target.arc(x,y,r,0,Math.PI*2);target.fill();target.strokeStyle='rgba(255,255,255,.75)';target.lineWidth=Math.max(2,r*.12);target.beginPath();target.ellipse(x,y,r*1.55,r*.42,-.25,0,Math.PI*2);target.stroke();target.restore(); }
  function drawBubbles(target,w,h) { target.save();target.strokeStyle='rgba(255,255,255,.45)';target.lineWidth=2;for(let i=0;i<25;i++){const x=(i*97)%w,y=(i*137)%h,r=5+(i%5)*3;target.beginPath();target.arc(x,y,r,0,Math.PI*2);target.stroke();}target.restore(); }
  function drawLeaf(target,x,y,s,rotation) { target.save();target.translate(x,y);target.rotate(rotation);target.beginPath();target.ellipse(0,0,s*.45,s,0,0,Math.PI*2);target.fill();target.restore(); }

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const rawPressure = typeof event.pressure === 'number' ? event.pressure : 0;
    return { x: clamp(event.clientX-rect.left,0,rect.width), y: clamp(event.clientY-rect.top,0,rect.height), pressure: rawPressure>0&&rawPressure<1?rawPressure:.55, time: performance.now() };
  }
  function normalizePoint(point) { const rect=canvas.getBoundingClientRect(); return { x: point.x/rect.width, y: point.y/rect.height, pressure: point.pressure }; }
  function denormalizePoint(point,index=0) { const rect=canvas.getBoundingClientRect(); return { x: point.x*rect.width, y: point.y*rect.height, pressure: point.pressure ?? .55, time:index*16 }; }

  function onPointerDown(event) {
    if (state.replaying) return;
    event.preventDefault(); ensureAudio(); canvas.setPointerCapture?.(event.pointerId); buddyNoticeDraw(event);
    branchActionsIfNeeded();
    state.pointerId=event.pointerId; state.drawing=true;
    const point=pointFromEvent(event); state.lastPoint=point; emptyHint.classList.add('is-hidden'); showBrushBubble(event.clientX,event.clientY,point.pressure);
    const seed=(Date.now()^(Math.random()*0xffffffff))>>>0;
    state.currentAction={ type: state.tool==='fill'?'fill':state.tool==='stamp'?'stamp':'stroke', tool:state.tool,color:state.color,size:state.size,symmetry:state.symmetry,stamp:state.stamp,seed,hueStart:state.rainbowHue,points:[normalizePoint(point)] };
    state.activeRandom=mulberry32(seed);

    if (state.tool==='fill') { drawFill(point); finishAction(); return; }
    if (state.tool==='stamp') { drawStamp(point); finishAction(); return; }
    beginRegionClip(point); beginStrokeLayer(); drawDot(point); beginSmooth(point); trackClip(point); scheduleRegionClip();
  }

  function onPointerMove(event) {
    if (!state.drawing||event.pointerId!==state.pointerId||state.replaying) return;
    event.preventDefault();
    const events=typeof event.getCoalescedEvents==='function'?event.getCoalescedEvents():[event];
    for (const subEvent of events) {
      const raw=pointFromEvent(subEvent); if (distance(state.rawLast||state.lastPoint,raw)<.35) continue; state.rawLast=raw;
      strokeTo(smoothPoint(raw)); trackClip(raw); state.currentAction?.points.push(normalizePoint(raw));
    }
    scheduleRegionClip();
    showBrushBubble(event.clientX,event.clientY,state.lastPoint.pressure);
  }

  function onPointerUp(event) {
    if (!state.drawing||event.pointerId!==state.pointerId) return;
    event.preventDefault(); state.drawing=false; state.pointerId=null; hideBrushBubble(); endSmooth(); commitStrokeLayer(); endRegionClip(); finishAction(); buddyDrawEnd();
  }

  function transformPoint(point, transform) {
    const rect=canvas.getBoundingClientRect(),cx=rect.width/2,cy=rect.height/2;
    if (transform.type==='identity') return {...point};
    if (transform.type==='mirrorX') return {...point,x:rect.width-point.x};
    if (transform.type==='mirrorY') return {...point,y:rect.height-point.y};
    if (transform.type==='mirrorXY') return {...point,x:rect.width-point.x,y:rect.height-point.y};
    const angle=transform.angle||0,dx=point.x-cx,dy=point.y-cy,cos=Math.cos(angle),sin=Math.sin(angle);
    return {...point,x:cx+dx*cos-dy*sin,y:cy+dx*sin+dy*cos};
  }

  function getTransforms(mode=state.symmetry) {
    if (mode==='mirror') return [{type:'identity'},{type:'mirrorX'}];
    if (mode==='quad') return [{type:'identity'},{type:'mirrorX'},{type:'mirrorY'},{type:'mirrorXY'}];
    const match=/radial(\d+)/.exec(mode);
    if (match) { const count=Number(match[1]); return Array.from({length:count},(_,i)=>({type:'rotate',angle:i*Math.PI*2/count})); }
    return [{type:'identity'}];
  }

  function drawDot(point) {
    const hue=state.rainbowHue;
    for (const transform of getTransforms()) drawDotAt(transformPoint(point,transform),hue);
    if (state.tool==='rainbow'||state.tool==='galaxy') state.rainbowHue=(state.rainbowHue+12)%360;
  }

  function drawSegment(from,to) {
    const hue=state.rainbowHue,transforms=getTransforms();
    for (const transform of transforms) drawSegmentAt(transformPoint(from,transform),transformPoint(to,transform),hue);
    if (state.tool==='rainbow'||state.tool==='galaxy') state.rainbowHue=(state.rainbowHue+Math.max(4,distance(from,to)*.9))%360;
  }

  function drawFill(point) { if (state.pageId && state.regions) { fillRegion(point, state.color); return; } for (const transform of getTransforms()) { const p=transformPoint(point,transform); floodFill(p.x,p.y,state.color); } }
  function drawStamp(point) { for (const transform of getTransforms()) { const p=transformPoint(point,transform); drawStampAt(p.x,p.y); } }

  function drawDotAt(point,hue) {
    const size=effectiveWidth(point.pressure);
    switch(state.tool) {
      case 'watercolor': watercolorAt(point,size); return;
      case 'rainbow': rainbowDotAt(point,size,hue); return;
      case 'galaxy': galaxyAt(point,size,hue); return;
      case 'neon': neonDotAt(point,size); return;
      case 'flower': flowerAt(point,size); return;
      case 'heart': heartAt(point,size); return;
      case 'snow': snowAt(point,size); return;
      case 'bubble': bubbleAt(point,size); return;
      case 'confetti': confettiAt(point,size); return;
      case 'firework': fireworkAt(point,size); return;
      case 'chalk': chalkAt(point,size); return;
      case 'crayon': crayonAt(point,size); return;
      case 'sparkle': sparkleAt(point,size); return;
      case 'spray': sprayAt(point,size); return;
      case 'glitter': glitterAt(point,size); return;
      case 'ribbon': ribbonDot(point,size); return;
      case 'dots': dotAt(point,size); return;
      case 'stars': starAt(point,size); return;
      case 'vine': vineSegment(point,point,size); return;
      case 'paws': pawAt(point,size,0); return;
      case 'puffy': puffySegment(point,point,size); return;
      default: drawBasicDot(point,size);
    }
  }

  function drawSegmentAt(from,to,hue) {
    const speed=distance(from,to)/Math.max(1,to.time-from.time),pressure=pressureWithVelocity(to.pressure,speed),size=effectiveWidth(pressure);
    switch(state.tool) {
      case 'watercolor': watercolorSegment(from,to,size); return;
      case 'rainbow': rainbowSegment(from,to,size,hue); return;
      case 'galaxy': galaxySegment(from,to,size,hue); return;
      case 'neon': neonSegment(from,to,size); return;
      case 'flower': interpolate(from,to,Math.max(12,size*1.25),p=>flowerAt({...p,pressure},size)); return;
      case 'heart': interpolate(from,to,Math.max(11,size*1.1),p=>heartAt({...p,pressure},size)); return;
      case 'snow': interpolate(from,to,Math.max(13,size*1.3),p=>snowAt({...p,pressure},size)); return;
      case 'bubble': interpolate(from,to,Math.max(8,size*.9),p=>bubbleAt({...p,pressure},size)); return;
      case 'confetti': interpolate(from,to,Math.max(6,size*.72),p=>confettiAt({...p,pressure},size)); return;
      case 'firework': interpolate(from,to,Math.max(20,size*2),p=>fireworkAt({...p,pressure},size)); return;
      case 'chalk': chalkSegment(from,to,size); return;
      case 'crayon': interpolate(from,to,Math.max(1.5,size/8),p=>crayonAt({...p,pressure},size)); return;
      case 'sparkle': interpolate(from,to,Math.max(6,size*.7),p=>sparkleAt({...p,pressure},size)); return;
      case 'spray': interpolate(from,to,Math.max(2,size/4),p=>sprayAt({...p,pressure},size)); return;
      case 'glitter': interpolate(from,to,Math.max(2.5,size*.28),p=>glitterAt(p,size)); return;
      case 'ribbon': ribbonSegment(from,to,size); return;
      case 'dots': interpolate(from,to,Math.max(8,size*1.7),p=>dotAt(p,size)); return;
      case 'stars': interpolate(from,to,Math.max(10,size*2),p=>starAt(p,size)); return;
      case 'vine': vineSegment(from,to,size); return;
      case 'paws': { const a=Math.atan2(to.y-from.y,to.x-from.x); interpolate(from,to,Math.max(14,size*2.4),p=>pawAt(p,size,a)); return; }
      case 'puffy': puffySegment(from,to,size); return;
      default: drawBasicSegment(from,to,pressure);
    }
  }

  function drawBasicDot(point,size) {
    const layer=layerTool(), c=layer?strokeCtx:ctx;
    c.save(); c.globalAlpha=layer?1:alphaForTool(point.pressure);
    if (state.tool==='eraser') { c.globalCompositeOperation='destination-out'; c.fillStyle='#000'; }
    else c.fillStyle=state.color;
    state.lastWidth=size;
    c.beginPath(); c.arc(point.x,point.y,Math.max(1,size/2),0,Math.PI*2); c.fill(); c.restore();
  }
  function drawBasicSegment(from,to,pressure) {
    const layer=layerTool(), c=layer?strokeCtx:ctx;
    // ease width changes so lines don't wobble
    const target=effectiveWidth(pressure), width=state.lastWidth?state.lastWidth+(target-state.lastWidth)*.25:target; state.lastWidth=width;
    c.save(); c.globalAlpha=layer?1:alphaForTool(pressure);
    if (state.tool==='eraser') { c.globalCompositeOperation='destination-out'; c.strokeStyle='#000'; }
    else c.strokeStyle=state.color;
    c.lineWidth=width; c.lineCap='round'; c.lineJoin='round';
    c.beginPath(); c.moveTo(from.x,from.y); c.lineTo(to.x,to.y); c.stroke(); c.restore();
  }
  function alphaForTool(pressure) { if(state.tool==='pencil')return .72+pressure*.22;if(state.tool==='marker')return .16+pressure*.16;if(state.tool==='brush')return .72+pressure*.25;return toolSettings[state.tool]?.alpha??1; }
  function drawSmoothLine(from,to) { const mx=(from.x+to.x)/2,my=(from.y+to.y)/2;ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.quadraticCurveTo(from.x,from.y,mx,my);ctx.lineTo(to.x,to.y);ctx.stroke(); }

  function watercolorAt(point,size) { ctx.save();ctx.fillStyle=state.color;for(let i=0;i<7;i++){ctx.globalAlpha=.025+random()*.035;const r=size*(.6+random()*.85);ctx.beginPath();ctx.arc(point.x+(random()-.5)*size*.5,point.y+(random()-.5)*size*.5,r,0,Math.PI*2);ctx.fill();}ctx.restore(); }
  function watercolorSegment(from,to,size) { ctx.save();ctx.strokeStyle=state.color;ctx.lineCap='round';for(let i=0;i<5;i++){ctx.globalAlpha=.035+random()*.025;ctx.lineWidth=size*(1.1+random()*1.2);ctx.beginPath();ctx.moveTo(from.x+(random()-.5)*3,from.y+(random()-.5)*3);ctx.lineTo(to.x+(random()-.5)*3,to.y+(random()-.5)*3);ctx.stroke();}ctx.restore(); }
  function rainbowDotAt(point,size,hue) { ctx.save();ctx.fillStyle=`hsl(${hue} 92% 56%)`;ctx.shadowColor=`hsl(${hue} 96% 62%)`;ctx.shadowBlur=Math.max(2,size*.3);ctx.beginPath();ctx.arc(point.x,point.y,Math.max(1,size/2),0,Math.PI*2);ctx.fill();ctx.restore(); }
  function rainbowSegment(from,to,size,hueStart) { const d=distance(from,to),count=Math.max(1,Math.ceil(d/3));let prev=from;for(let i=1;i<=count;i++){const t=i/count,next={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};const hue=(hueStart+t*Math.max(10,d*.9))%360;ctx.save();ctx.strokeStyle=`hsl(${hue} 94% 55%)`;ctx.lineWidth=size;ctx.lineCap='round';ctx.shadowColor=`hsl(${hue} 96% 65%)`;ctx.shadowBlur=Math.max(1,size*.22);ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(next.x,next.y);ctx.stroke();ctx.restore();prev=next;} }
  function galaxyAt(point,size,hue) { ctx.save();ctx.fillStyle=`hsl(${230+(hue%80)} 78% 42%)`;ctx.shadowColor='#8f7cff';ctx.shadowBlur=size;ctx.beginPath();ctx.arc(point.x,point.y,size*.65,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';for(let i=0;i<4;i++){ctx.globalAlpha=.55+random()*.45;ctx.beginPath();ctx.arc(point.x+(random()-.5)*size*1.4,point.y+(random()-.5)*size*1.4,.6+random()*1.4,0,Math.PI*2);ctx.fill();}ctx.restore(); }
  function galaxySegment(from,to,size,hue) { ctx.save();ctx.strokeStyle=`hsl(${230+(hue%80)} 74% 40%)`;ctx.lineWidth=size*1.45;ctx.lineCap='round';ctx.shadowColor='#866cff';ctx.shadowBlur=size*.9;drawSmoothLine(from,to);ctx.restore();interpolate(from,to,Math.max(5,size*.55),p=>{if(random()>.38)galaxyAt({...p,pressure:.6},size*.55,hue+random()*40);}); }
  function neonDotAt(point,size) { ctx.save();ctx.globalAlpha=.32;ctx.fillStyle=state.color;ctx.shadowColor=state.color;ctx.shadowBlur=Math.max(10,size*1.5);ctx.beginPath();ctx.arc(point.x,point.y,Math.max(3,size*.85),0,Math.PI*2);ctx.fill();ctx.restore();ctx.save();ctx.fillStyle=state.color;ctx.shadowColor=state.color;ctx.shadowBlur=Math.max(5,size*.75);ctx.beginPath();ctx.arc(point.x,point.y,Math.max(1,size*.38),0,Math.PI*2);ctx.fill();ctx.restore(); }
  function neonSegment(from,to,size) { ctx.save();ctx.globalAlpha=.24;ctx.strokeStyle=state.color;ctx.lineWidth=size*2.3;ctx.shadowColor=state.color;ctx.shadowBlur=Math.max(10,size*1.4);drawSmoothLine(from,to);ctx.restore();ctx.save();ctx.strokeStyle=state.color;ctx.lineWidth=Math.max(1.5,size*.72);ctx.shadowColor=state.color;ctx.shadowBlur=Math.max(5,size*.75);drawSmoothLine(from,to);ctx.restore(); }
  function flowerAt(point,size) { const colors=palettes[state.paletteIndex].colors,color=colors[Math.floor(random()*colors.length)],r=Math.max(3,size*.42);ctx.save();ctx.translate(point.x,point.y);ctx.rotate(random()*Math.PI);ctx.fillStyle=color;for(let i=0;i<5;i++){ctx.rotate(Math.PI*2/5);ctx.beginPath();ctx.ellipse(0,-r,r*.48,r,0,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#ffd95c';ctx.beginPath();ctx.arc(0,0,r*.42,0,Math.PI*2);ctx.fill();ctx.restore(); }
  function heartAt(point,size) { const s=Math.max(5,size*.75);ctx.save();ctx.translate(point.x,point.y);ctx.rotate((random()-.5)*.35);ctx.fillStyle=state.color;ctx.shadowColor=state.color;ctx.shadowBlur=s*.2;ctx.beginPath();ctx.moveTo(0,s*.8);ctx.bezierCurveTo(-s*1.2,s*.05,-s*.85,-s*.75,0,-s*.25);ctx.bezierCurveTo(s*.85,-s*.75,s*1.2,s*.05,0,s*.8);ctx.fill();ctx.restore(); }
  function snowAt(point,size) { const r=Math.max(5,size*.75);ctx.save();ctx.translate(point.x,point.y);ctx.rotate(random()*Math.PI);ctx.strokeStyle=state.color==='#ffffff'?'#d7f4ff':state.color;ctx.lineWidth=Math.max(1,r*.14);ctx.globalAlpha=.9;for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,r);ctx.moveTo(0,r*.65);ctx.lineTo(-r*.25,r*.45);ctx.moveTo(0,r*.65);ctx.lineTo(r*.25,r*.45);ctx.stroke();}ctx.restore(); }
  function bubbleAt(point,size) { const r=Math.max(4,size*(.35+random()*.45));ctx.save();ctx.globalAlpha=.65;ctx.strokeStyle=state.color;ctx.lineWidth=Math.max(1,r*.12);ctx.beginPath();ctx.arc(point.x+(random()-.5)*size*.55,point.y+(random()-.5)*size*.55,r,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.72;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(point.x-r*.25,point.y-r*.28,Math.max(1,r*.14),0,Math.PI*2);ctx.fill();ctx.restore(); }
  function confettiAt(point,size) { const colors=palettes[state.paletteIndex].colors,count=Math.max(2,Math.floor(size/5));ctx.save();for(let i=0;i<count;i++){ctx.translate(point.x+(random()-.5)*size*1.4,point.y+(random()-.5)*size*1.4);ctx.rotate(random()*Math.PI);ctx.fillStyle=colors[Math.floor(random()*colors.length)];const w=Math.max(2,size*.24),h=Math.max(4,size*.55);ctx.fillRect(-w/2,-h/2,w,h);ctx.setTransform(Math.min(devicePixelRatio||1,3),0,0,Math.min(devicePixelRatio||1,3),0,0);}ctx.restore(); }
  function fireworkAt(point,size) { const colors=palettes[state.paletteIndex].colors,r=Math.max(9,size*1.25),rays=8+Math.floor(random()*5);ctx.save();ctx.translate(point.x,point.y);ctx.lineCap='round';for(let i=0;i<rays;i++){const a=i*Math.PI*2/rays+random()*.12,len=r*(.55+random()*.55);ctx.strokeStyle=colors[i%colors.length];ctx.lineWidth=Math.max(1,size*.14);ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.2,Math.sin(a)*r*.2);ctx.lineTo(Math.cos(a)*len,Math.sin(a)*len);ctx.stroke();}ctx.restore(); }
  function chalkAt(point,size) { ctx.save();ctx.fillStyle=state.color;ctx.globalAlpha=.28;for(let i=0;i<Math.max(8,size);i++){const a=random()*Math.PI*2,r=random()*size*.55;ctx.fillRect(point.x+Math.cos(a)*r,point.y+Math.sin(a)*r,.7+random()*2,.7+random()*2);}ctx.restore(); }
  function chalkSegment(from,to,size) { ctx.save();ctx.strokeStyle=state.color;ctx.globalAlpha=.45;ctx.lineWidth=size;ctx.lineCap='round';drawSmoothLine(from,to);ctx.restore();interpolate(from,to,Math.max(1.8,size/7),p=>chalkAt({...p,pressure:.55},size)); }
  function crayonAt(point,size) { ctx.save();ctx.globalAlpha=.38;ctx.fillStyle=state.color;const count=Math.max(5,Math.floor(size*.9));for(let i=0;i<count;i++){const a=random()*Math.PI*2,r=random()*size*.48,g=Math.max(.5,random()*1.8);ctx.beginPath();ctx.arc(point.x+Math.cos(a)*r,point.y+Math.sin(a)*r,g,0,Math.PI*2);ctx.fill();}ctx.restore(); }
  function sprayAt(point,size) { ctx.save();ctx.fillStyle=state.color;ctx.globalAlpha=.35;const radius=size*1.15,count=Math.max(8,Math.floor(size*1.1));for(let i=0;i<count;i++){const a=random()*Math.PI*2,spread=radius*Math.sqrt(random());ctx.beginPath();ctx.arc(point.x+Math.cos(a)*spread,point.y+Math.sin(a)*spread,random()*1.5+.35,0,Math.PI*2);ctx.fill();}ctx.restore(); }
  function sparkleAt(point,size) { const colors=palettes[state.paletteIndex].colors,color=colors[Math.floor(random()*colors.length)],r=Math.max(3.5,size*.55);ctx.save();ctx.translate(point.x,point.y);ctx.rotate(random()*Math.PI);ctx.fillStyle=color;ctx.globalAlpha=.92;ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,len=i%2===0?r:r*.32,x=Math.cos(a)*len,y=Math.sin(a)*len;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.closePath();ctx.fill();ctx.restore(); }
  function drawStampAt(x,y) { ctx.save();const stampSize=clamp(state.size*4.2,34,138);ctx.font=`${stampSize}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(55,38,90,.16)';ctx.shadowBlur=7;ctx.shadowOffsetY=3;ctx.fillText(state.stamp,x,y);ctx.restore(); }

  function effectiveWidth(pressure) { const settings=toolSettings[state.tool]||toolSettings.pen,p=clamp(pressure,.18,1),sensitivity=state.tool==='pen'?.38:.72;return Math.max(1,state.size*settings.width*((1-sensitivity)+p*sensitivity)); }
  function pressureWithVelocity(pressure,speed) { if(pressure!==.55)return pressure;return clamp(.85-speed*.48,.28,.86); }

  // Smart paint bucket for free drawing. One tap fills the shape under your finger:
  // - stops at lines and at colors that differ from the spot you tapped,
  // - closes small gaps in hand-drawn lines so paint doesn't leak out,
  // - fills right up under soft line edges (no white rim) and keeps lines crisp,
  // - tapping an area you already filled recolors it.
  function floodFill(x,y,hexColor) {
    const dpr=state.dpr||Math.min(devicePixelRatio||1,3),W=canvas.width,H=canvas.height,n=W*H;
    let sx=Math.floor(x*dpr),sy=Math.floor(y*dpr); if(sx<0||sy<0||sx>=W||sy>=H)return;
    const image=ctx.getImageData(0,0,W,H),d=image.data,fill=hexToRgba(hexColor);
    const s0=(sy*W+sx)*4,seed=[d[s0],d[s0+1],d[s0+2],d[s0+3]];
    const seedEmpty=seed[3]<40;
    if(!seedEmpty&&(state.fillStyle||'solid')==='solid'&&colorDistance(seed,[fill[0],fill[1],fill[2],255])<12)return;
    // 1. what counts as "the same area" as the tapped spot
    const same=new Uint8Array(n);
    for(let i=0,k=0;i<n;i++,k+=4){
      if(seedEmpty) same[i]=d[k+3]<40?1:0;
      else same[i]=(Math.abs(d[k]-seed[0])+Math.abs(d[k+1]-seed[1])+Math.abs(d[k+2]-seed[2])+Math.abs(d[k+3]-seed[3])<=60)?1:0;
    }
    // 2. thicken the walls a little to close small gaps (square dilation, linear time)
    const gap=Math.max(1,Math.round(2.5*dpr));
    const open=closeGaps(same,W,H,gap);
    let start=sy*W+sx;
    if(!open[start]){ start=nearestOpen(open,W,H,sx,sy,gap*3); if(start<0){ start=sy*W+sx; open.set(same); } }
    // 3. flood the area inside the thickened walls
    const region=new Uint8Array(n),stack=[start];region[start]=1;const box={x0:W,y0:H,x1:0,y1:0};
    while(stack.length){
      const i=stack.pop(),px=i%W,py=(i-px)/W;if(px<box.x0)box.x0=px;if(px>box.x1)box.x1=px;if(py<box.y0)box.y0=py;if(py>box.y1)box.y1=py;
      if(px>0&&open[i-1]&&!region[i-1]){region[i-1]=1;stack.push(i-1);}
      if(px<W-1&&open[i+1]&&!region[i+1]){region[i+1]=1;stack.push(i+1);}
      if(i>=W&&open[i-W]&&!region[i-W]){region[i-W]=1;stack.push(i-W);}
      if(i<n-W&&open[i+W]&&!region[i+W]){region[i+W]=1;stack.push(i+W);}
    }
    // 4. grow back out to the real walls and paint, blending under soft line edges
    const grown=dilate(region,W,H,gap+1),paint=fillPainter([fill[0],fill[1],fill[2]],box);
    for(let i=0,k=0;i<n;i++,k+=4){
      if(!grown[i])continue;
      const x=i%W,col=paint(x,(i-x)/W);
      if(same[i]){d[k]=col[0];d[k+1]=col[1];d[k+2]=col[2];d[k+3]=255;continue;}
      const a=d[k+3]/255; if(a>=.98)continue; // solid line: leave it alone
      d[k]=Math.round(d[k]*a+col[0]*(1-a));d[k+1]=Math.round(d[k+1]*a+col[1]*(1-a));d[k+2]=Math.round(d[k+2]*a+col[2]*(1-a));d[k+3]=255;
    }
    ctx.putImageData(image,0,0);
  }
  // 1 where open (part of the area), after walls are thickened by r pixels.
  function closeGaps(same,W,H,r){ const wall=new Uint8Array(same.length); for(let i=0;i<wall.length;i++)wall[i]=same[i]?0:1; const thick=dilate(wall,W,H,r); for(let i=0;i<thick.length;i++)thick[i]=thick[i]?0:1; return thick; }
  // Square dilation by r using row and column distance sweeps.
  function dilate(mask,W,H,r){
    const n=W*H,row=new Uint8Array(n),out=new Uint8Array(n),INF=255;
    for(let y=0;y<H;y++){const o=y*W;let dist=INF;for(let x=0;x<W;x++){dist=mask[o+x]?0:Math.min(INF,dist+1);row[o+x]=dist<=r?1:0;}dist=INF;for(let x=W-1;x>=0;x--){dist=mask[o+x]?0:Math.min(INF,dist+1);if(dist<=r)row[o+x]=1;}}
    for(let x=0;x<W;x++){let dist=INF;for(let y=0;y<H;y++){const i=y*W+x;dist=row[i]?0:Math.min(INF,dist+1);out[i]=dist<=r?1:0;}dist=INF;for(let y=H-1;y>=0;y--){const i=y*W+x;dist=row[i]?0:Math.min(INF,dist+1);if(dist<=r)out[i]=1;}}
    return out;
  }
  function nearestOpen(open,W,H,sx,sy,maxR){
    for(let r=1;r<=maxR;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=sx+dx,y=sy+dy;
      if(x>=0&&y>=0&&x<W&&y<H&&open[y*W+x])return y*W+x;}
    return -1;
  }
  function branchActionsIfNeeded() { if(state.visibleActionCount<state.actions.length)state.actions=state.actions.slice(0,state.visibleActionCount); }
  function finishAction() {
    state.drawing=false;state.pointerId=null;
    if(state.currentAction){state.actions.push(state.currentAction);state.visibleActionCount=state.actions.length;state.currentAction=null;}
    state.activeRandom=null;state.canvasHasDrawing=canvasHasContent();emptyHint.classList.toggle('is-hidden',state.canvasHasDrawing);
    pushHistory(state.visibleActionCount);queueArtworkSave();
    if(['bubble','firework','sparkle'].includes(state.tool))playSound('pop');
  }

  function pushHistory(actionCount=state.visibleActionCount) {
    if(state.isRestoring)return;
    const snapshot=canvas.toDataURL('image/png');
    if(state.history[state.historyIndex]?.snapshot===snapshot)return;
    state.history=state.history.slice(0,state.historyIndex+1);state.history.push({snapshot,actionCount});
    if(state.history.length>14)state.history.shift();state.historyIndex=state.history.length-1;updateHistoryButtons();
  }
  function undo() { if(state.replaying||state.historyIndex<=0)return;buddyReact('undo');state.historyIndex--;restoreHistory();playSound('tap');haptic(8); }
  function redo() { if(state.replaying||state.historyIndex>=state.history.length-1)return;state.historyIndex++;restoreHistory();playSound('tap');haptic(8); }
  function restoreHistory() {
    const entry=state.history[state.historyIndex];if(!entry)return;state.isRestoring=true;const image=new Image();
    image.onload=()=>{const rect=canvas.getBoundingClientRect();clearDrawingSurface(rect.width,rect.height);ctx.drawImage(image,0,0,image.width,image.height,0,0,rect.width,rect.height);state.visibleActionCount=entry.actionCount;state.canvasHasDrawing=canvasHasContent();emptyHint.classList.toggle('is-hidden',state.canvasHasDrawing);state.isRestoring=false;updateHistoryButtons();queueArtworkSave();};
    image.src=entry.snapshot;
  }
  function updateHistoryButtons() { undoButton.disabled=state.historyIndex<=0||state.replaying;redoButton.disabled=state.historyIndex<0||state.historyIndex>=state.history.length-1||state.replaying; }
  function clearDrawingSurface(width=canvas.getBoundingClientRect().width,height=canvas.getBoundingClientRect().height) { ctx.save();ctx.setTransform(Math.min(devicePixelRatio||1,3),0,0,Math.min(devicePixelRatio||1,3),0,0);ctx.clearRect(0,0,width,height);ctx.restore(); }
  function clearCanvas() {
    if(state.replaying)return;buddyReact('clear');closeSheets();branchActionsIfNeeded();const rect=canvas.getBoundingClientRect();clearDrawingSurface(rect.width,rect.height);state.actions.push({type:'clear'});state.visibleActionCount=state.actions.length;state.canvasHasDrawing=false;emptyHint.classList.remove('is-hidden');pushHistory(state.visibleActionCount);queueArtworkSave();showToast('✨');playSound('clear');haptic(22);
  }

  async function replayDrawing() {
    if(state.replaying){stopReplay();return;}
    if(state.visibleActionCount===0){showToast('✏️✨');return;}
    const finalSnapshot=canvas.toDataURL('image/png'),actions=JSON.parse(JSON.stringify(state.actions.slice(0,state.visibleActionCount)));
    const savedStyle={tool:state.tool,color:state.color,size:state.size,symmetry:state.symmetry,stamp:state.stamp,rainbowHue:state.rainbowHue};
    state.replaying=true;state.stopReplay=false;document.body.classList.add('is-replaying');replayBadge.hidden=false;updateHistoryButtons();hideBrushBubble();clearDrawingSurface();emptyHint.classList.add('is-hidden');
    try {
      for(const action of actions){if(state.stopReplay)break;await replayAction(action);}
      if(!state.stopReplay){playSound('magic');celebrate(14);await delay(500);}
    } finally {
      await restoreSnapshot(finalSnapshot);Object.assign(state,savedStyle);state.activeRandom=null;state.replaying=false;state.stopReplay=false;document.body.classList.remove('is-replaying');replayBadge.hidden=true;updateCurrentColorUI();updateSymmetryUI();updateHistoryButtons();
    }
  }
  function stopReplay(){state.stopReplay=true;}
  async function replayAction(action) {
    if(action.type==='clear'){clearDrawingSurface();await delay(140);return;}
    state.tool=action.tool;state.color=action.color;state.size=action.size;state.symmetry=action.symmetry;state.stamp=action.stamp;state.rainbowHue=action.hueStart||0;state.activeRandom=mulberry32(action.seed||1);
    const points=(action.points||[]).map(denormalizePoint);if(!points.length)return;
    if(action.type==='fill'){drawFill(points[0]);await delay(150);return;}
    if(action.type==='stamp'){drawStamp(points[0]);await delay(180);return;}
    beginStrokeLayer();drawDot(points[0]);beginSmooth(points[0]);
    const batch=Math.max(1,Math.ceil(points.length/50));
    for(let i=1;i<points.length;i++){if(state.stopReplay)break;strokeTo(smoothPoint(points[i]));if(i%batch===0)await nextFrame();}
    endSmooth();commitStrokeLayer();if(state.stopReplay)return;
    await delay(35);
  }
  function restoreSnapshot(dataUrl){return new Promise(resolve=>{const image=new Image();image.onload=()=>{const rect=canvas.getBoundingClientRect();clearDrawingSurface(rect.width,rect.height);ctx.drawImage(image,0,0,image.width,image.height,0,0,rect.width,rect.height);resolve();};image.onerror=resolve;image.src=dataUrl;});}

  // One tap: the picture is in Iro's gallery at once (with a cheer), and the phone's share sheet opens in the same
  // tap so a grown-up can put it in Photos. The image is made synchronously: phones refuse a share sheet that
  // opens after a wait. Closing the sheet loses nothing; the picture is already saved.
  async function savePicture() {
    if (state.replaying) return;
    const exportCanvas = createCompositeCanvas();
    let file = null;
    try {
      const url = exportCanvas.toDataURL('image/png'), bin = atob(url.slice(url.indexOf(',') + 1)), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      file = new File([bytes], `iro-${new Date().toISOString().slice(0, 10)}-${Date.now() % 100000}.png`, { type: 'image/png' });
    } catch (_) {}
    document.getElementById('saveButton')?.classList.remove('is-ready');
    const saved = saveCurrentArtwork(true);
    flyToGallery(exportCanvas);
    showToast('🖼️💖'); playSound('save'); haptic([20, 40, 20]); celebrate(24); buddyMood?.('hop');
    if (file) {
      try {
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'My picture' });
        else { const url = URL.createObjectURL(file), link = document.createElement('a'); link.href = url; link.download = file.name; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); }
      } catch (_) { /* closed the sheet: it is still in the gallery */ }
    }
    await saved;
  }
  // A little copy of the picture flies into the gallery button, so kids see where it went.
  function flyToGallery(source) {
    try {
      const target = document.getElementById('galleryButton'); if (!target) return;
      const from = frame.getBoundingClientRect(), to = target.getBoundingClientRect();
      const img = new Image(); img.src = createCompositeCanvas(240).toDataURL('image/jpeg', .8);
      img.className = 'fly-to-gallery'; img.style.cssText = `left:${from.left + from.width * .25}px;top:${from.top + from.height * .25}px;width:${from.width * .5}px;`;
      document.body.appendChild(img);
      requestAnimationFrame(() => requestAnimationFrame(() => { img.style.transform = `translate(${to.left + to.width / 2 - (from.left + from.width * .5)}px,${to.top + to.height / 2 - (from.top + from.height * .5)}px) scale(.12) rotate(12deg)`; img.style.opacity = '.4'; }));
      setTimeout(() => { img.remove(); target.classList.add('got-picture'); setTimeout(() => target.classList.remove('got-picture'), 700); }, 800);
    } catch (_) {}
  }
  function createCompositeCanvas(maxWidth=0) { const sourceW=canvas.width,sourceH=canvas.height,scale=maxWidth&&sourceW>maxWidth?maxWidth/sourceW:1,out=document.createElement('canvas');out.width=Math.max(1,Math.round(sourceW*scale));out.height=Math.max(1,Math.round(sourceH*scale));const outCtx=out.getContext('2d');outCtx.drawImage(backgroundCanvas,0,0,out.width,out.height);outCtx.drawImage(canvas,0,0,out.width,out.height);if(state.pageId)outCtx.drawImage(lineCanvas,0,0,out.width,out.height);return out; }

  function queueArtworkSave(){clearTimeout(state.saveTimer);state.saveTimer=setTimeout(()=>saveCurrentArtwork(false),420);}
  async function saveCurrentArtwork(force=false) {
    if(!state.db)return null;
    const hasContent=canvasHasContent();if(!hasContent&&!state.currentArtworkId&&!force)return null;
    if(!state.currentArtworkId){state.currentArtworkId=`art-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;localStorage.setItem(KEYS.current,state.currentArtworkId);}
    const existing=await dbGet(state.currentArtworkId).catch(()=>null),now=Date.now();
    const item={id:state.currentArtworkId,createdAt:existing?.createdAt||now,updatedAt:now,backgroundId:state.backgroundId,pageId:state.pageId||null,pageBox:state.pageId?{...state.pageBox,w:state.cssW,h:state.cssH}:null,drawingData:canvas.toDataURL('image/png'),previewData:createCompositeCanvas(360).toDataURL('image/jpeg',.84),actions:state.actions.slice(0,state.visibleActionCount)};
    await dbPut(item).catch(()=>{});return item;
  }

  async function openGallery(){await saveCurrentArtwork(false);await renderGallery();openPanel('galleryPanel');playSound('tap');haptic(10);}
  async function renderGallery() {
    const items=await getArtworks();galleryGrid.innerHTML='';
    const newCard=document.createElement('button');newCard.className='gallery-new-card';newCard.type='button';newCard.textContent='+';newCard.setAttribute('aria-label','New picture');newCard.addEventListener('click',newArtwork);galleryGrid.appendChild(newCard);
    items.forEach(item=>{const button=document.createElement('button');button.className='gallery-card';button.type='button';button.setAttribute('aria-label','Open picture');button.innerHTML=`<img src="${item.previewData}" alt=""><span class="gallery-card-badge">${item.id===state.currentArtworkId?'✨':'✏️'}</span>`;button.addEventListener('click',()=>loadArtwork(item));galleryGrid.appendChild(button);});
  }
  async function newArtwork(){await saveCurrentArtwork(false);resetDrawingState();closePanel('galleryPanel');showToast('✨🖼️');playSound('magic');haptic(18);}
  function resetDrawingState(){setPage(null);state.currentArtworkId=null;localStorage.removeItem(KEYS.current);state.backgroundId='paper';state.actions=[];state.visibleActionCount=0;state.history=[];state.historyIndex=-1;clearDrawingSurface();renderBackground();state.canvasHasDrawing=false;emptyHint.classList.remove('is-hidden');pushHistory(0);renderBackgrounds();savePreferences();}
  async function loadArtwork(item){await saveCurrentArtwork(false);state.currentArtworkId=item.id;localStorage.setItem(KEYS.current,item.id);state.backgroundId=item.backgroundId||'paper';state.actions=Array.isArray(item.actions)?item.actions:[];state.visibleActionCount=state.actions.length;renderBackground();renderBackgrounds();await setPage(item.pageId||null);await restoreArtworkImage(item);state.canvasHasDrawing=canvasHasContent();emptyHint.classList.toggle('is-hidden',state.canvasHasDrawing||!!state.pageId);state.history=[];state.historyIndex=-1;pushHistory(state.visibleActionCount);closePanel('galleryPanel');showToast('🖼️✨');playSound('magic');haptic(15);}

  async function renderParentPanel(){const items=await getArtworks();artworkCount.textContent=String(items.length);parentArtworkGrid.innerHTML='';items.forEach(item=>{const card=document.createElement('div');card.className='parent-art-card';card.innerHTML=`<img src="${item.previewData}" alt=""><button class="parent-delete-button" type="button" aria-label="Delete picture">🗑️</button>`;const button=card.querySelector('button');button.addEventListener('click',()=>deleteArtworkWithConfirm(item.id,button));parentArtworkGrid.appendChild(card);});}
  async function deleteArtworkWithConfirm(id,button){const expiry=state.pendingDelete.get(id)||0;if(Date.now()<expiry){await dbDelete(id);state.pendingDelete.delete(id);if(state.currentArtworkId===id)resetDrawingState();await renderParentPanel();await renderGallery();playSound('clear');haptic(20);return;}state.pendingDelete.set(id,Date.now()+2500);button.textContent='✅';setTimeout(()=>{if(state.pendingDelete.get(id)&&Date.now()>=state.pendingDelete.get(id)){state.pendingDelete.delete(id);button.textContent='🗑️';}},2600);}
  async function deleteAllArtworks(event){const button=event.currentTarget;if(Date.now()<state.deleteAllArmedUntil){await dbClear();resetDrawingState();state.deleteAllArmedUntil=0;button.innerHTML='<span>🗑️</span><strong>Delete all pictures</strong>';await renderParentPanel();await renderGallery();showToast('🗑️✨');playSound('clear');haptic([30,50,30]);return;}state.deleteAllArmedUntil=Date.now()+3000;button.innerHTML='<span>⚠️</span><strong>Tap again to delete</strong>';setTimeout(()=>{if(Date.now()>=state.deleteAllArmedUntil){state.deleteAllArmedUntil=0;button.innerHTML='<span>🗑️</span><strong>Delete all pictures</strong>'; }},3100);}

  function startParentHold(event){event.preventDefault();state.parentHoldStarted=performance.now();cancelAnimationFrame(state.parentHoldFrame);const tick=now=>{const progress=clamp((now-state.parentHoldStarted)/1800,0,1);parentHoldButton.style.setProperty('--hold-progress',`${progress*100}%`);if(progress>=1){cancelParentHold();closeSheets();renderParentPanel();openPanel('parentPanel');playSound('magic');haptic([20,35,20]);return;}state.parentHoldFrame=requestAnimationFrame(tick);};state.parentHoldFrame=requestAnimationFrame(tick);}
  function cancelParentHold(){cancelAnimationFrame(state.parentHoldFrame);state.parentHoldFrame=0;state.parentHoldStarted=0;parentHoldButton.style.setProperty('--hold-progress','0%');}

  function toggleSetting(name){state.settings[name]=!state.settings[name];updateSettingsUI();savePreferences();if(name==='sound'&&state.settings.sound)playSound('magic');if(name==='haptics'&&state.settings.haptics)haptic(20);}
  function updateSettingsUI(){document.getElementById('buddyToggle')?.setAttribute('aria-pressed',String(state.settings.buddy!==false));document.getElementById('buddy')?.toggleAttribute('hidden',state.settings.buddy===false);document.getElementById('talkToggle')?.setAttribute('aria-pressed',String(state.settings.talk));soundToggle.setAttribute('aria-pressed',String(state.settings.sound));hapticsToggle.setAttribute('aria-pressed',String(state.settings.haptics));}
  function loadPreferences(){try{const saved=JSON.parse(localStorage.getItem(KEYS.prefs)||'{}');if(typeof saved.talk==='boolean')state.settings.talk=saved.talk;if(typeof saved.buddy==='boolean')state.settings.buddy=saved.buddy;if(saved.symmetry)state.symmetry=saved.symmetry;if(typeof saved.sound==='boolean')state.settings.sound=saved.sound;if(typeof saved.haptics==='boolean')state.settings.haptics=saved.haptics;}catch(_){}}
  function savePreferences(){try{localStorage.setItem(KEYS.prefs,JSON.stringify({backgroundId:state.backgroundId,symmetry:state.symmetry,sound:state.settings.sound,haptics:state.settings.haptics,talk:state.settings.talk,buddy:state.settings.buddy!==false}));}catch(_){}}

  function openDatabase(){return new Promise((resolve,reject)=>{const request=indexedDB.open('scribble-spark-v4',1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('artworks')){const store=db.createObjectStore('artworks',{keyPath:'id'});store.createIndex('updatedAt','updatedAt');}};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
  function dbTransaction(mode='readonly'){return state.db.transaction('artworks',mode).objectStore('artworks');}
  function dbGet(id){return new Promise((resolve,reject)=>{const request=dbTransaction().get(id);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});}
  function dbPut(item){return new Promise((resolve,reject)=>{const request=dbTransaction('readwrite').put(item);request.onsuccess=()=>resolve(item);request.onerror=()=>reject(request.error);});}
  function dbGetAll(){return new Promise((resolve,reject)=>{const request=dbTransaction().getAll();request.onsuccess=()=>resolve(request.result||[]);request.onerror=()=>reject(request.error);});}
  function dbDelete(id){return new Promise((resolve,reject)=>{const request=dbTransaction('readwrite').delete(id);request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);});}
  function dbClear(){return new Promise((resolve,reject)=>{const request=dbTransaction('readwrite').clear();request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);});}
  async function getArtworks(){if(!state.db)return[];const items=await dbGetAll().catch(()=>[]);return items.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));}

  async function restoreStartupArtwork(){
    if(state.db){const id=localStorage.getItem(KEYS.current);if(id){const item=await dbGet(id).catch(()=>null);if(item){await loadArtworkAtStartup(item);return true;}}}
    let legacy='';try{legacy=localStorage.getItem('scribble-spark-autosave')||'';}catch(_){}
    if(legacy){if(legacy.trim().startsWith('{')){try{legacy=JSON.parse(legacy).drawing||'';}catch(_){legacy='';}}if(legacy.startsWith('data:image/')){await restoreSnapshot(legacy);state.canvasHasDrawing=canvasHasContent();emptyHint.classList.toggle('is-hidden',state.canvasHasDrawing);pushHistory(0);queueArtworkSave();return true;}}
    return false;
  }
  async function loadArtworkAtStartup(item){state.currentArtworkId=item.id;state.backgroundId=item.backgroundId||state.backgroundId;state.actions=Array.isArray(item.actions)?item.actions:[];state.visibleActionCount=state.actions.length;renderBackground();renderBackgrounds();await setPage(item.pageId||null);await restoreArtworkImage(item);state.canvasHasDrawing=canvasHasContent();emptyHint.classList.toggle('is-hidden',state.canvasHasDrawing||!!state.pageId);state.history=[];state.historyIndex=-1;pushHistory(state.visibleActionCount);}

  function canvasHasContent(){const sample=document.createElement('canvas');sample.width=28;sample.height=28;const sctx=sample.getContext('2d',{willReadFrequently:true});sctx.clearRect(0,0,28,28);sctx.drawImage(canvas,0,0,28,28);const pixels=sctx.getImageData(0,0,28,28).data;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>6)return true;return false;}

  function showBrushBubble(x,y,pressure){const diameter=clamp(effectiveWidth(pressure),7,52);brushBubble.style.left=`${x}px`;brushBubble.style.top=`${y}px`;brushBubble.style.width=`${diameter}px`;brushBubble.style.height=`${diameter}px`;if(state.tool==='rainbow')brushBubble.style.background='conic-gradient(#ff3b6b,#ffd43b,#45d483,#30b7ff,#6e62ff,#ff3b6b)';else if(state.tool==='galaxy')brushBubble.style.background='radial-gradient(circle,#fff,#7b68ee 30%,#151534 70%)';else if(state.tool==='eraser')brushBubble.style.background='#fff';else brushBubble.style.background=state.color;brushBubble.classList.add('is-visible');}
  function hideBrushBubble(){brushBubble.classList.remove('is-visible');}
  let toastTimer;
  function showToast(content){toast.textContent=content;toast.classList.add('is-visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('is-visible'),900);}
  function celebrate(count=18){celebrationLayer.innerHTML='';const pieces=['✨','⭐','💖','🌈','🎉'];for(let i=0;i<count;i++){const piece=document.createElement('span');piece.className='celebration-piece';piece.textContent=pieces[i%pieces.length];piece.style.left=`${5+Math.random()*90}%`;piece.style.setProperty('--drift',`${-70+Math.random()*140}px`);piece.style.setProperty('--spin',`${-180+Math.random()*720}deg`);piece.style.animationDelay=`${Math.random()*.28}s`;celebrationLayer.appendChild(piece);}setTimeout(()=>celebrationLayer.innerHTML='',1800);}

  // The one audio context for everything (sounds, voice clips, the unlock). iOS
  // uses 'suspended' after launch and 'interrupted' after a call or app switch;
  // resume whenever it is not running so sound always returns.
  function getAudio(){try{if(!state.audioContext)state.audioContext=new(window.AudioContext||window.webkitAudioContext)();const s=state.audioContext.state;if(s!=='running'&&s!=='closed')state.audioContext.resume();return state.audioContext;}catch(_){return null;}}
  function ensureAudio(){if(!state.settings.sound)return null;return getAudio();}
  function playSound(kind='tap'){if(!state.settings.sound)return;const audio=ensureAudio();if(!audio)return;const now=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();const map={tap:[420,.035],magic:[660,.12],pop:[520,.06],save:[780,.16],clear:[220,.09]};const [frequency,duration]=map[kind]||map.tap;osc.type=kind==='magic'?'sine':'triangle';osc.frequency.setValueAtTime(frequency,now);if(kind==='magic')osc.frequency.exponentialRampToValueAtTime(frequency*1.6,now+duration);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.08,now+.01);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+duration+.02);}
  function haptic(pattern=10){if(!state.settings.haptics)return;try{navigator.vibrate?.(pattern);}catch(_){}}

  // Places shapes every `step` pixels along the stroke, carrying leftover distance between
  // segments so spacing stays even no matter how finely the stroke is split.
  function interpolate(from,to,step,callback){const d=distance(from,to);if(d<=0)return;let pos=step-(state.spaceCarry||0);while(pos<=d){const t=pos/d;callback({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t});pos+=step;}state.spaceCarry=d-(pos-step);}
  function random(){return state.activeRandom?state.activeRandom():Math.random();}
  function mulberry32(a){return function(){let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  function nextFrame(){return new Promise(resolve=>requestAnimationFrame(resolve));}
  function delay(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
  function distance(a,b){return Math.hypot(b.x-a.x,b.y-a.y);}
  function clamp(value,min,max){return Math.min(max,Math.max(min,value));}
  function sizeEmoji(size){return size<6?'•':size<15?'●':size<28?'⬤':'🔵';}
  function colorDistance(a,b){return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])+Math.abs(a[3]-b[3]);}
  function hexToRgba(hex){const normalized=hex.replace('#',''),value=parseInt(normalized.length===3?normalized.split('').map(c=>c+c).join(''):normalized,16);return[(value>>16)&255,(value>>8)&255,value&255,255];}

  // ---- Coloring pages ---------------------------------------------------
  // Line art sits on its own canvas above the paint. A region map (one label per
  // closed area) makes tap-to-fill exact, and keeps brush strokes inside the area
  // they started in.
  const LIBRARY = (Array.isArray(window.IRO_LIBRARY) ? window.IRO_LIBRARY : []).map(([oc, title, cat, level, ar, svg]) => ({ id: 'oc' + oc, oc, title, cat, level, ar, svg: !!svg, remote: true }));
  const LIB2 = window.IRO_LIBRARY2 && Array.isArray(window.IRO_LIBRARY2.rows) ? window.IRO_LIBRARY2 : { base: '', rows: [] };
  LIB2.rows.forEach(([oc, title, cat, level, ar]) => LIBRARY.push({ id: 'oc' + oc, oc, title, cat, level, ar, svg: false, remote: true, hosted: true, fresh: true }));
  // Iro's first hand-drawn pages are kept only so saved pictures still open; the picker shows the library.
  const CAT_ORDER = ['animals','ocean','dinosaurs','space','vehicles','food','nature','fantasy','seasonal','letters','patterns','everyday'];
  LIBRARY.sort((a, b) => a.level - b.level || CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || (b.fresh ? 1 : 0) - (a.fresh ? 1 : 0));
  const PAGES_MINE = []; // pages a grown-up opened from their own pictures (kept on this device)
  const LEARN = Array.isArray(window.IRO_LEARN) ? window.IRO_LEARN : [];
  const PAGES = [...LEARN, ...(Array.isArray(window.IRO_PAGES) ? window.IRO_PAGES : []).map(p => ({ ...p, hidden: true })), ...LIBRARY];
  const OC = 'https://openclipart.org';
  const remoteArt = p => p.hosted ? `${LIB2.base}oc${p.oc}.png` : `./oc/art/${p.oc}`;   // streamed through Iro's own Worker or jsDelivr
  const remoteThumb = p => p.hosted ? `${LIB2.base}t/oc${p.oc}.png` : `./oc/thumb/${p.oc}`;
  let pageQuery = '';
  // Picture buttons so kids who can't read yet can still find things.
  const PAGE_CATS = [['all','🌈','All'],['mine','💾','Saved'],['new','✨','New'],['learn','🎓','Learn'],['little','🧸','Little ones'],['animals','🐶','Animals'],['ocean','🐠','Ocean'],['dinosaurs','🦕','Dinos'],['space','🚀','Space'],['vehicles','🚗','Things that go'],['nature','🌸','Nature'],['fantasy','👑','Magic'],['food','🍦','Food'],['seasonal','🎁','Holidays'],['letters','🔤','ABC 123'],['patterns','🔷','Patterns'],['everyday','🏠','Everyday']];
  const LINE_COLOR = '#1f1a33', LINE_WIDTH = { 1: 7, 2: 5.5, 3: 4 };
  let pageCat = 'all', lineJob = 0, clip = null, clipFrame = 0;
  const maskCanvas = document.createElement('canvas'), maskCtx = maskCanvas.getContext('2d');
  const beforeCanvas = document.createElement('canvas'), beforeCtx = beforeCanvas.getContext('2d');
  const scratchCanvas = document.createElement('canvas'), scratchCtx = scratchCanvas.getContext('2d');

  function pageSvg(page, forThumb) {
    const w = LINE_WIDTH[page.level] || 6;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="${forThumb ? 200 : 1200}" height="${forThumb ? 200 : 1200}"><g fill="none" stroke="${LINE_COLOR}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${page.body}</g></svg>`;
  }
  const pageUrl = (page, thumb) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pageSvg(page, thumb));
  // The page square sits in the part of the frame the button column doesn't cover, so no part of a picture hides under it.
  const cropCache = new Map(); // page id -> where the drawing really is in its image (blank margins trimmed)
  function pageBoxFor(w, h) {
    let right = 0;
    try { const rail = document.querySelector('.side-actions'), fr = frame.getBoundingClientRect(), r = rail?.getBoundingClientRect();
      if (r && r.width && r.left > fr.left + fr.width / 2 && r.left < fr.right) right = Math.max(0, fr.right - r.left + 4); } catch (_) {}
    const aw = Math.max(w * .6, w - right), fw = aw * .84, fh = h * .84; // a comfortable border: big, never zoomed in edge to edge
    const crop = cropCache.get(state.pageId), ar = crop ? crop.ar : (findPage(state.pageId)?.mine || findPage(state.pageId)?.remote ? (findPage(state.pageId).ar || 1) : 1);
    // The box is the square the page is fitted into; sized so the page itself is as big as the free space allows.
    const s = ar >= 1 ? Math.min(fw, fh * ar) : Math.min(fh, fw / ar);
    return { x: (aw - s) / 2, y: (h - s) / 2, s };
  }

  async function setPage(id) {
    let page = id ? findPage(id) : null;
    if (!page && id && String(id).startsWith('my-')) { await loadMyPages(); page = findPage(id); }
    state.pageId = page ? page.id : null; state.completedShown = false; state.regions = null; stopGame(true);
    document.body.classList.toggle('is-coloring-page', !!page);
    frame.classList.toggle('is-coloring', !!page);
    if (!page) { lineCtx.setTransform(1,0,0,1,0,0); lineCtx.clearRect(0,0,lineCanvas.width,lineCanvas.height); return; }
    state.pageBox = pageBoxFor(state.cssW, state.cssH);
    emptyHint.classList.add('is-hidden');
    await renderLines();
  }

  function renderLines() {
    const page = findPage(state.pageId); if (!page) return Promise.resolve();
    const job = ++lineJob;
    return new Promise(resolve => {
      const img = new Image();
      if (page.hosted) img.crossOrigin = 'anonymous'; // read its pixels to find the areas to fill
      img.onload = () => {
        if (job !== lineJob) return resolve();
        const dpr = state.dpr || 1; let b = state.pageBox;
        lineCtx.setTransform(1,0,0,1,0,0); lineCtx.clearRect(0,0,lineCanvas.width,lineCanvas.height);
        if (!page.remote && !page.mine) lineCtx.drawImage(img, Math.round(b.x * dpr), Math.round(b.y * dpr), Math.round(b.s * dpr), Math.round(b.s * dpr));
        else {
          // Fit the streamed picture inside the square, then turn white into see-through so
          // only the dark lines sit on top of the paint.
          // Draw the page into a picture of known size first. iPhones report SVG pages without a set size as 0×0
          // (or odd sizes), and trimming/cropping the raw image then cut a tiny corner and blew it up.
          const src = rasterPage(img, page);
          let crop = cropCache.get(page.id);
          if (!crop || crop.w !== src.width || crop.h !== src.height) { crop = trimBox(src); crop.w = src.width; crop.h = src.height; cropCache.set(page.id, crop);
            const box = pageBoxFor(state.cssW, state.cssH); if (box.s !== b.s && !canvasHasContent()) { state.pageBox = box; b = box; } }
          const ar = crop.ar;
          const w = ar >= 1 ? b.s : b.s * ar, h = ar >= 1 ? b.s / ar : b.s;
          const x = Math.round((b.x + (b.s - w) / 2) * dpr), y = Math.round((b.y + (b.s - h) / 2) * dpr), W = Math.round(w * dpr), H = Math.round(h * dpr);
          lineCtx.imageSmoothingQuality = 'high'; lineCtx.drawImage(src, crop.sx, crop.sy, crop.sw, crop.sh, x, y, W, H);
          try {
            const data = lineCtx.getImageData(x, y, W, H), d = data.data;
            for (let i = 0; i < d.length; i += 4) { const dark = 255 - (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); d[i] = 31; d[i + 1] = 26; d[i + 2] = 51; d[i + 3] = Math.round(d[i + 3] * Math.min(1, dark / 200)); }
            lineCtx.putImageData(data, x, y);
          } catch (_) {}
        }
        buildRegions(); resolve();
      };
      img.onerror = () => { if (job === lineJob) { setPage(null); cheer('That page needs the internet the first time.'); } resolve(); };
      img.src = page.mine ? page.src : page.remote ? remoteArt(page) : pageUrl(page, false);
    });
  }

  // Find the drawing inside an image (skip blank margins), so every page fills the canvas.
  function rasterPage(img, page) {
    let nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh || nw < 16 || nh < 16) { const ar = page.ar || 1; nw = ar >= 1 ? 2000 : 2000 * ar; nh = ar >= 1 ? 2000 / ar : 2000; }
    const k = 2400 / Math.max(nw, nh), c = document.createElement('canvas'); // always 2400 px on the long side: sharp on any screen
    c.width = Math.max(1, Math.round(nw * k)); c.height = Math.max(1, Math.round(nh * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  function trimBox(img) {
    const nw = img.naturalWidth || img.width || 1000, nh = img.naturalHeight || img.height || 1000, k = Math.min(1, 500 / Math.max(nw, nh));
    const w = Math.max(1, Math.round(nw * k)), h = Math.max(1, Math.round(nh * k));
    try {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const i = (y * w + xx) * 4; if (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11 < 200) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      if (x1 < x0) throw 0;
      const m = Math.round(Math.max(x1 - x0, y1 - y0) * .06) + 1;
      x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
      const sx = x0 / k, sy = y0 / k, sw = (x1 - x0 + 1) / k, sh = (y1 - y0 + 1) / k;
      return { sx, sy, sw: Math.min(sw, nw - sx), sh: Math.min(sh, nh - sy), ar: sw / sh };
    } catch (_) { return { sx: 0, sy: 0, sw: nw, sh: nh, ar: nw / nh }; }
  }
  // Areas for the paint bucket and for keeping brushes inside the lines.
  // - lines are thickened a little first, so a small gap in a drawing doesn't let paint leak;
  // - each area then grows back to the real line, so nothing is left white;
  // - tiny shapes the thickening swallowed (eyes, buttons, small petals) come back as their own areas;
  // - every line pixel remembers the nearest area ("under"), so paint also goes under the soft edge of the line
  //   and no white rim shows, even on the smallest shapes.
  // Gap closing, the way GIMP's line-art fill does it (Fourey, Tschumperlé & Revoy 2018): thin the lines to a
  // 1-pixel skeleton, find where a line just stops (an end point), and if another line lies a short way ahead in
  // the direction it was going, close the gap with an invisible segment. Fills then stop at the gap the way a child
  // expects, even on drawings whose lines don't quite meet.
  function closeGaps(wall, W, H, dpr, maxGapCss) {
    const f = Math.max(1, Math.round(dpr)), w = Math.ceil(W / f), h = Math.ceil(H / f), n = w * h, sk = new Uint8Array(n);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wall[y * W + x]) sk[((y / f) | 0) * w + ((x / f) | 0)] = 1;
    // Zhang-Suen thinning
    const nb = i => { const x = i % w; return [i - w, x < w - 1 ? i - w + 1 : -1, x < w - 1 ? i + 1 : -1, x < w - 1 ? i + w + 1 : -1, i + w, x > 0 ? i + w - 1 : -1, x > 0 ? i - 1 : -1, x > 0 ? i - w - 1 : -1].map(j => j >= 0 && j < n ? sk[j] : 0); };
    for (let iter = 0, changed = true; changed && iter < 40; iter++) { changed = false;
      for (const pass of [0, 1]) { const del = [];
        for (let i = w; i < n - w; i++) { if (!sk[i]) continue; const p = nb(i), B = p.reduce((a, v) => a + v, 0); if (B < 2 || B > 6) continue;
          let A = 0; for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) A++; if (A !== 1) continue;
          if (pass === 0 ? (p[0] * p[2] * p[4] || p[2] * p[4] * p[6]) : (p[0] * p[2] * p[6] || p[0] * p[4] * p[6])) continue; del.push(i); }
        for (const i of del) sk[i] = 0; if (del.length) changed = true; } }
    const N8 = i => { const x = i % w, out = []; for (const [dx, dy] of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]) { const xx = x + dx, j = i + dy * w + dx; if (xx >= 0 && xx < w && j >= 0 && j < n && sk[j]) out.push(j); } return out; };
    const R = Math.max(4, Math.round(maxGapCss * f / f)), seen = new Int32Array(n), segs = [];
    let stamp = 0;
    for (let e = w; e < n - w; e++) {
      if (!sk[e] || N8(e).length !== 1) continue;
      // walk back along the line to learn its direction, and mark nearby line as "same stroke"
      stamp++; const q = [e]; seen[e] = stamp; let back = e, walked = 0;
      for (let qi = 0; qi < q.length && qi < R * 6; qi++) { for (const j of N8(q[qi])) if (seen[j] !== stamp) { seen[j] = stamp; q.push(j); } }
      // Walk back along the line: the direction comes from the first steps, and the walk tells a real line end
      // (a long, unbranched line that just stops) from a shading/fur stroke (a short spur off a junction).
      let branch = 0, branched = false;
      { const cross = i => { const p = nb(i); let A = 0; for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) A++; return A; }; // line pieces leaving a pixel
        const walk = new Set([e]); let cur = e;
        for (let k = 0; k < R * 2; k++) { const next = N8(cur).filter(j => !walk.has(j)); if (!next.length) break;
          if (k > 1 && cross(cur) >= 3) { branched = true; break; } // a junction
          let pick = next[0]; for (const j of next) if (Math.abs(j - cur) === 1 || Math.abs(j - cur) === w) { pick = j; break; } // follow the line, not a corner
          for (const j of next) walk.add(j); cur = pick; branch++; if (k === 7) back = cur; }
        if (branch < 8) back = cur; }
      walked = branch;
      if (walked < 3) continue; // a dot or tiny tick, not a line end
      if (branched && branch < R * 1.5) continue; // a short spur off another line (shading, fur, scales): not a gap
      if (q.length < R * 2.5 && q.length < R * 6) continue; // a short separate stroke (hatching, fur, texture): never closed, so it can't box off white cells
      const ex = e % w, ey = (e - ex) / w, dx0 = ex - back % w, dy0 = ey - ((back - back % w) / w), dl = Math.hypot(dx0, dy0) || 1, ux = dx0 / dl, uy = dy0 / dl;
      let best = -1, bestScore = 1e9;
      for (let yy = Math.max(0, ey - R); yy <= Math.min(h - 1, ey + R); yy++) for (let xx = Math.max(0, ex - R); xx <= Math.min(w - 1, ex + R); xx++) {
        const j = yy * w + xx; if (!sk[j] || seen[j] === stamp) continue;
        const vx = xx - ex, vy = yy - ey, d = Math.hypot(vx, vy); if (d > R || d < 1) continue;
        const cos = (vx * ux + vy * uy) / d; if (cos < .55) continue; // only ahead of the line, not behind or sideways
        const isEnd = N8(j).length === 1;
        if (!isEnd && d > R * .45) continue; // a line end may join the side of another line only across a very short gap
        const score = d * (2 - cos) * (isEnd ? .8 : 1); // a facing line end is the best match
        if (score < bestScore) { bestScore = score; best = j; }
      }
      if (best >= 0) segs.push([ex, ey, best % w, (best - best % w) / w]);
    }
    if (!segs.length) return null;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.strokeStyle = '#000'; x.lineCap = 'round'; x.lineWidth = Math.max(2, 1.6 * dpr);
    x.beginPath(); for (const [x0, y0, x1, y1] of segs) { x.moveTo((x0 + .5) * f, (y0 + .5) * f); x.lineTo((x1 + .5) * f, (y1 + .5) * f); } x.stroke();
    const d = x.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) out[i] = d[i * 4 + 3] > 60 ? 1 : 0;
    return out;
  }

  // Areas for the paint bucket and for keeping brushes inside the lines.
  // - lines (plus closed gaps) are thickened a little, so hairline gaps don't leak;
  // - each area then grows back over every free pixel it can reach, so thin parts (tails, legs, star points)
  //   stay part of their shape instead of becoming white leftovers;
  // - shapes the thickening swallowed come back as their own areas;
  // - specks (hatching, texture dots) that sit inside one shape join it, so a fill covers the whole spot;
  // - every line pixel remembers the nearest area ("under"), so paint goes under soft line edges: no white rim.
  function computeRegions(wall0, W, H, grow, dpr, closed) {
    const n = W * H, labels = new Int32Array(n);
    const wall = wall0, thick = dilate(wall, W, H, grow);
    for (let i = 0; i < n; i++) if (thick[i]) labels[i] = -1;
    const info = [null], stack = [];
    const flood = (start, L, ok) => {
      let count = 0; stack.push(start); labels[start] = L;
      while (stack.length) {
        const i = stack.pop(), x = i % W; count++;
        if (x > 0 && ok(i - 1)) { labels[i - 1] = L; stack.push(i - 1); }
        if (x < W - 1 && ok(i + 1)) { labels[i + 1] = L; stack.push(i + 1); }
        if (i >= W && ok(i - W)) { labels[i - W] = L; stack.push(i - W); }
        if (i < n - W && ok(i + W)) { labels[i + W] = L; stack.push(i + W); }
      }
      info.push({ count, seed: start });
    };
    for (let s = 0; s < n; s++) if (labels[s] === 0) flood(s, info.length, j => labels[j] === 0);
    const growInto = (ok) => { // multi-source growth, ring by ring, through pixels ok() allows
      let front = [];
      for (let i = 0; i < n; i++) if (labels[i] > 0) { const x = i % W; if ((x > 0 && ok(i - 1)) || (x < W - 1 && ok(i + 1)) || (i >= W && ok(i - W)) || (i < n - W && ok(i + W))) front.push(i); }
      while (front.length) { const nx = [];
        for (const i of front) { const L = labels[i], x = i % W;
          for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < n - W ? i + W : -1]) if (j >= 0 && ok(j)) { labels[j] = L; nx.push(j); } }
        front = nx; }
    };
    growInto(j => labels[j] < 0 && !wall[j]);
    const speck = Math.max(4, Math.round((1.2 * dpr) ** 2));
    for (let s = 0; s < n; s++) if (labels[s] < 0 && !wall[s]) flood(s, info.length, j => labels[j] < 0 && !wall[j]);
    for (let i = 0; i < n; i++) if (labels[i] < 0) labels[i] = 0;
    // under-line ownership and which areas meet across a line
    const under = new Int32Array(n), reach = Math.max(3, Math.round(grow * 2.5)), meets = new Map();
    let front = []; for (let i = 0; i < n; i++) if (labels[i] > 0) { under[i] = labels[i]; const x = i % W; if ((x > 0 && !labels[i - 1]) || (x < W - 1 && !labels[i + 1]) || (i >= W && !labels[i - W]) || (i < n - W && !labels[i + W])) front.push(i); }
    const viaGap = new Map(); // areas that touch only because a gap was closed between them
    const meet = (a, b, j) => { if (a === b) return; if (closed && closed[j]) for (const [p, q] of [[a, b], [b, a]]) { const m = viaGap.get(p) || viaGap.set(p, new Map()).get(p); m.set(q, (m.get(q) || 0) + 1); } for (const [p, q] of [[a, b], [b, a]]) { const m = meets.get(p) || meets.set(p, new Map()).get(p); m.set(q, (m.get(q) || 0) + 1); } };
    for (let step = 0; step < reach * 2 && front.length; step++) { const nx = [];
      for (const i of front) { const L = under[i], x = i % W;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < n - W ? i + W : -1]) { if (j < 0 || !wall[j]) continue;
          if (!under[j]) { if (step < reach) { under[j] = L; nx.push(j); } else under[j] = -L; } else if (Math.abs(under[j]) !== L) meet(L, Math.abs(under[j]), j); } }
      front = nx; }
    for (let i = 0; i < n; i++) if (under[i] < 0) under[i] = 0;
    // sizes and bounding boxes
    const box = () => { for (const r of info) if (r) { r.count = 0; r.x0 = W; r.y0 = H; r.x1 = 0; r.y1 = 0; }
      for (let i = 0; i < n; i++) { const L = labels[i] || under[i]; if (!L) continue; const r = info[L], x = i % W, y = (i - x) / W; if (labels[i]) r.count++; if (x < r.x0) r.x0 = x; if (x > r.x1) r.x1 = x; if (y < r.y0) r.y0 = y; if (y > r.y1) r.y1 = y; }
      for (const r of info) if (r) r.edge = r.x0 === 0 || r.y0 === 0 || r.x1 === W - 1 || r.y1 === H - 1; };
    box();
    // specks inside a single shape join that shape
    const alias = new Int32Array(info.length); for (let L = 0; L < info.length; L++) alias[L] = L;
    for (let L = 1; L < info.length; L++) { const r = info[L], m = meets.get(L);
      if (r.count && r.count < Math.max(speck * 4, (3.5 * dpr) ** 2) && !r.edge && m && m.size === 1) { const [to] = m.keys(); if (!info[to].edge || r.count < speck) alias[L] = to; }
      else if (r.count && m && m.size >= 2 && !r.edge && r.count < (5 * dpr) ** 2) { // a pocket pinched off where lines meet (thin points):
        let best = 0; // join the smallest neighbouring area that surrounds it
        for (const o of m.keys()) { const q = info[o]; if (q.x0 <= r.x0 && q.y0 <= r.y0 && q.x1 >= r.x1 && q.y1 >= r.y1 && q.count > r.count * 4 && (!best || q.count < info[best].count)) best = o; }
        if (best) alias[L] = best; } }
    // a sliver a closed gap cut off from a much bigger area (like the tip of a thin star point) goes back to it
    const sliver = (8 * dpr) ** 2;
    for (let L = 1; L < info.length; L++) { if (alias[L] !== L) continue; const r = info[L], g = viaGap.get(L); if (!g || !r.count || r.count > sliver) continue;
      let best = 0, most = 0; for (const [o, c] of g) if (c > most && info[o].count > r.count * 30) { most = c; best = o; } if (best) alias[L] = best; }
    for (let L = 1; L < info.length; L++) { let t = alias[L], guard = 0; while (alias[t] !== t && guard++ < 50) t = alias[t]; alias[L] = t; }
    let merged = false; for (let L = 1; L < info.length; L++) if (alias[L] !== L) { merged = true; info[L].dead = true; }
    if (merged) { for (let i = 0; i < n; i++) { if (labels[i]) labels[i] = alias[labels[i]]; if (under[i]) under[i] = alias[under[i]]; } box(); }
    return { W, H, labels, under, info, grow, wall };
  }
  // Outline lines vs. texture lines. Sketch-style pages (fur, scales, shading strokes) cut a shape into many little
  // pieces; a child tapping the dinosaur expects the whole dinosaur. Lines are measured (how far each line pixel is
  // from paper); the page's thick lines are its outlines, and strokes much thinner than them are texture.
  function outlineWalls(wall, W, H) {
    const n = W * H, d = new Uint16Array(n);
    for (let i = 0; i < n; i++) d[i] = wall[i] ? 9999 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + 3); if (y > 0) { v = Math.min(v, d[i - W] + 3); if (x > 0) v = Math.min(v, d[i - W - 1] + 4); if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4); } d[i] = v; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; let v = d[i];
      if (x < W - 1) v = Math.min(v, d[i + 1] + 3); if (y < H - 1) { v = Math.min(v, d[i + W] + 3); if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4); if (x > 0) v = Math.min(v, d[i + W - 1] + 4); } d[i] = v; }
    const hist = new Uint32Array(64); let total = 0;
    for (let i = 0; i < n; i++) if (d[i]) { hist[Math.min(63, (d[i] / 3) | 0)]++; total++; }
    if (!total) return null;
    let acc = 0, p90 = 1; for (let k = 0; k < 64; k++) { acc += hist[k]; if (acc >= total * .9) { p90 = k; break; } }
    const t = Math.max(2, Math.round(p90 * .62)); // core radius an outline has and a texture stroke doesn't
    const core = new Uint8Array(n); let cores = 0; for (let i = 0; i < n; i++) if (d[i] >= t * 3) { core[i] = 1; cores++; }
    const grown = dilate(core, W, H, t + 1), major = new Uint8Array(n); let kept = 0;
    for (let i = 0; i < n; i++) if (wall[i] && grown[i]) { major[i] = 1; kept++; }
    return kept < total * .97 ? major : null; // all lines alike: nothing to do
  }
  function buildRegions() {
    const W = lineCanvas.width, H = lineCanvas.height; if (!W || !H) return;
    const alpha = lineCtx.getImageData(0,0,W,H).data, dpr = state.dpr || 1, n = W * H, box = state.pageBox;
    const wall = new Uint8Array(n); for (let i = 0; i < n; i++) wall[i] = alpha[i * 4 + 3] >= 70 ? 1 : 0; // faint line edges count, so sharp points have no pin-holes
    let closed = null; try { closed = closeGaps(wall, W, H, dpr, Math.max(6, Math.min(26, box.s * .045))); } catch (_) {}
    if (closed) for (let i = 0; i < n; i++) if (closed[i]) wall[i] = 1;
    const R = computeRegions(wall, W, H, Math.max(1, Math.round(1.2 * dpr)), dpr, closed);
    const minArea = (box.s * dpr) ** 2 * 0.0008;
    R.colorable = R.info.map((r, L) => L && r && !r.dead && !r.edge && r.count >= minArea ? L : 0).filter(Boolean);
    R.strong = null; R.outline = undefined; // made only if a tap needs them
    state.regions = R;
    setTimeout(() => { if (state.regions === R) outlineRegions(); }, 350); // ready before the first tap
  }
  // When a tap's area leaks out to the paper around the picture (a bigger break in a line), look again with the
  // lines closed harder and use the area that is really there.
  function outlineRegions() {
    const R = state.regions; if (!R) return null;
    if (R.outline === undefined) { R.outline = null;
      try { const major = outlineWalls(R.wall, R.W, R.H); if (major) R.outline = computeRegions(major, R.W, R.H, R.grow, state.dpr || 1); } catch (_) {} }
    return R.outline;
  }
  function strongRegions() {
    const R = state.regions; if (!R) return null;
    if (!R.strong) R.strong = computeRegions(R.wall, R.W, R.H, Math.max(3, Math.round(4.5 * (state.dpr || 1))), state.dpr || 1);
    return R.strong;
  }

  if (location.hostname === 'localhost') window.__iroRegions = () => state.regions && state.regions.colorable.map(L => { const r = state.regions.info[L], d = state.dpr || 1; return [r.count, Math.round(r.x0 / d), Math.round(r.y0 / d)]; });
  // Which area a tap means. On a line (common with small shapes and fingers), look around and take the nearest
  // area, preferring the smallest one at that distance (a tiny eye beats the big face around it) and never the
  // paper around the picture when a real shape is just as close.
  function pickRegion(R, point) {
    if (!R) return 0;
    const dpr = state.dpr || 1, px = Math.floor(point.x * dpr), py = Math.floor(point.y * dpr);
    const at = (x, y) => { if (x < 0 || y < 0 || x >= R.W || y >= R.H) return 0; const L = R.labels[y * R.W + x]; return L && !R.info[L].dead ? L : 0; };
    let L = at(px, py);
    // Fat fingers: a small shape that isn't painted yet, right next to the tap, is almost always what a child meant.
    if (L && R === state.regions) {
      const page = R.info.reduce((n, r) => n + (r && !r.dead && !r.edge ? r.count : 0), 0) || 1, near = Math.ceil(4 * dpr);
      let tiny = 0, tinyD = 1e9;
      for (let dy = -near; dy <= near; dy++) for (let dx = -near; dx <= near; dx++) {
        const c = at(px + dx, py + dy), d2 = dx * dx + dy * dy; if (!c || c === L || d2 > near * near) continue;
        const r = R.info[c]; if (r.edge || r.count < (1.6 * dpr) ** 2 || r.count > page * .004 || r.count >= R.info[L].count * .25 || d2 >= tinyD) continue;
        const sx = r.seed % R.W, sy = (r.seed - sx) / R.W; if (ctx.getImageData(sx, sy, 1, 1).data[3] > 20) continue; // already colored
        tiny = c; tinyD = d2;
      }
      if (tiny) return tiny;
    }
    if (L) return L;
    for (let r = 1; r <= Math.ceil(12 * dpr); r++) {
      let best = 0;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const c = at(px + dx, py + dy); if (!c) continue;
        if (!best) best = c;
        else { const a1 = R.info[best], a2 = R.info[c]; if ((a1.edge && !a2.edge) || (a1.edge === a2.edge && a2.count < a1.count)) best = c; }
      }
      if (best) return best;
    }
    return 0;
  }
  function labelAt(point) { return pickRegion(state.regions, point); }


  function fillRegion(point, hex) {
    let R = state.regions, L = labelAt(point); if (!L) return;
    if (R.info[L].edge) { // leaked to the paper around the picture: a line has a break. Close lines harder and retry.
      const S = strongRegions(), L2 = S ? pickRegion(S, point) : 0;
      if (L2 && !S.info[L2].edge) { R = S; L = L2; } else { if (!state.replaying) showToast('👆 🐱'); return; } // the paper around the picture stays clear
    }
    // The whole shape the outline encloses: also paint its still-white pieces (between texture strokes).
    const O = R === state.regions ? outlineRegions() : null, M = O ? pickRegion(O, point) : 0, useM = M && !O.info[M].edge && O.info[M].count < R.info[L].count * 400;
    const r0 = R.info[L], rm = useM ? O.info[M] : r0;
    const r = { x0: Math.min(r0.x0, rm.x0), y0: Math.min(r0.y0, rm.y0), x1: Math.max(r0.x1, rm.x1), y1: Math.max(r0.y1, rm.y1) }, w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
    const img = ctx.getImageData(r.x0, r.y0, w, h), d = img.data, c = hexToRgba(hex), paint = fillPainter([c[0], c[1], c[2]], r);
    for (let y = 0; y < h; y++) { const row = (r.y0 + y) * R.W + r.x0; for (let x = 0; x < w; x++) if (R.labels[row + x] === L || R.under[row + x] === L || (useM && (O.labels[row + x] === M || O.under[row + x] === M) && d[(y * w + x) * 4 + 3] === 0)) { const k = (y * w + x) * 4, col = paint(r.x0 + x, r.y0 + y); d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255; } }
    ctx.putImageData(img, r.x0, r.y0);
    if (!state.replaying) { setTimeout(checkCompletion, 30); gameFilled(L, hex); if (!game) buddyMood('nod'); }
  }

  // Brush strokes in coloring mode: keep what was there outside the start area,
  // and the new stroke only inside it.
  function beginRegionClip(point) {
    clip = null; const R = state.regions; if (!state.pageId || !R) return;
    const L = labelAt(point); if (!L) return;
    const W = R.W, H = R.H;
    [maskCanvas, beforeCanvas, scratchCanvas].forEach(c => { if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } });
    maskCtx.clearRect(0,0,W,H);
    // brushes stay inside the whole outlined shape, not just one piece between texture strokes
    const O = outlineRegions(), M = O ? pickRegion(O, point) : 0, useM = M && !O.info[M].edge && O.info[M].count < R.info[L].count * 400;
    const r = useM ? { x0: Math.min(R.info[L].x0, O.info[M].x0), y0: Math.min(R.info[L].y0, O.info[M].y0), x1: Math.max(R.info[L].x1, O.info[M].x1), y1: Math.max(R.info[L].y1, O.info[M].y1) } : R.info[L];
    const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1, m = maskCtx.createImageData(w, h);
    for (let y = 0; y < h; y++) { const row = (r.y0 + y) * W + r.x0; for (let x = 0; x < w; x++) if (R.labels[row + x] === L || R.under[row + x] === L || (useM && (O.labels[row + x] === M || O.under[row + x] === M))) m.data[(y * w + x) * 4 + 3] = 255; }
    maskCtx.putImageData(m, r.x0, r.y0);
    beforeCtx.clearRect(0,0,W,H); beforeCtx.drawImage(canvas, 0, 0);
    clip = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, all: state.symmetry && state.symmetry !== 'none', set: new Set([L]), big: R.info[L].count, O: useM ? O : null, M: useM ? M : 0, pend: 0, dist: 0, last: null };
  }
  // Paint follows the brush tip: each piece of the picture the tip really moves into (not a slip over a line)
  // joins the stroke, so strokes across scales, fur or wrinkles color evenly. A much bigger area (the background
  // around the shape) never joins, so coloring along an edge doesn't spill out.
  function joinPieceAt(point) {
    const R = state.regions; if (!R || !clip.set) return;
    const dpr = state.dpr || 1, px = Math.floor(point.x * dpr), py = Math.floor(point.y * dpr);
    if (px < 0 || py < 0 || px >= R.W || py >= R.H) return;
    const L = R.labels[py * R.W + px], last = clip.last; clip.last = point;
    if (!L || clip.set.has(L)) { clip.pend = 0; clip.dist = 0; return; }
    const r = R.info[L]; if (!r || r.dead || r.edge) return;
    const inShape = clip.O && (clip.O.labels[py * R.W + px] === clip.M);
    if (!inShape && r.count > clip.big * 4) return; // the background or another big area: stay out
    if (clip.pend !== L) { clip.pend = L; clip.dist = 0; return; }
    if (last) clip.dist += Math.hypot(point.x - last.x, point.y - last.y);
    if (clip.dist < 5) return; // a slip over the line, not a move into the next piece
    clip.set.add(L); clip.big = Math.max(clip.big, r.count); clip.pend = 0;
    const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1, m = maskCtx.getImageData(r.x0, r.y0, w, h);
    for (let y = 0; y < h; y++) { const row = (r.y0 + y) * R.W + r.x0; for (let x = 0; x < w; x++) if (R.labels[row + x] === L || R.under[row + x] === L) m.data[(y * w + x) * 4 + 3] = 255; }
    maskCtx.putImageData(m, r.x0, r.y0);
  }
  function trackClip(point) {
    if (!clip) return; const dpr = state.dpr || 1, pad = (state.size * 4 + 40) * dpr;
    joinPieceAt(point);
    clip.x0 = Math.min(clip.x0, point.x * dpr - pad); clip.y0 = Math.min(clip.y0, point.y * dpr - pad);
    clip.x1 = Math.max(clip.x1, point.x * dpr + pad); clip.y1 = Math.max(clip.y1, point.y * dpr + pad);
  }
  function applyRegionClip() {
    if (!clip) return; const W = canvas.width, H = canvas.height;
    const x = clip.all ? 0 : Math.max(0, Math.floor(clip.x0)), y = clip.all ? 0 : Math.max(0, Math.floor(clip.y0));
    const w = (clip.all ? W : Math.min(W, Math.ceil(clip.x1))) - x, h = (clip.all ? H : Math.min(H, Math.ceil(clip.y1))) - y;
    if (w <= 0 || h <= 0) return;
    if (strokeCanvas.classList.contains('is-active')) maskStrokeLayer(x, y, w, h);
    scratchCtx.globalCompositeOperation = 'copy'; scratchCtx.drawImage(canvas, x, y, w, h, x, y, w, h);
    scratchCtx.globalCompositeOperation = 'destination-in'; scratchCtx.drawImage(maskCanvas, x, y, w, h, x, y, w, h);
    scratchCtx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(x, y, w, h); ctx.drawImage(beforeCanvas, x, y, w, h, x, y, w, h);
    ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(maskCanvas, x, y, w, h, x, y, w, h);
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(scratchCanvas, x, y, w, h, x, y, w, h);
    ctx.restore();
  }
  function scheduleRegionClip() { if (!clip || clipFrame) return; clipFrame = requestAnimationFrame(() => { clipFrame = 0; applyRegionClip(); }); }
  function endRegionClip() { if (!clip) return; cancelAnimationFrame(clipFrame); clipFrame = 0; applyRegionClip(); clip = null; }

  function drawMapped(image, srcW, srcH, from) {
    const to = state.pageBox, k = to.s / from.s;
    ctx.drawImage(image, 0, 0, image.width, image.height, to.x - from.x * k, to.y - from.y * k, srcW * k, srcH * k);
  }
  function restoreArtworkImage(item) {
    if (!item.pageId || !item.pageBox || !state.pageBox) return restoreSnapshot(item.drawingData);
    return new Promise(resolve => { const img = new Image(); img.onload = () => { clearDrawingSurface(); drawMapped(img, item.pageBox.w, item.pageBox.h, item.pageBox); resolve(); }; img.onerror = resolve; img.src = item.drawingData; });
  }

  function checkCompletion() {
    const R = state.regions; if (!R || state.completedShown || !R.colorable.length) return;
    // Finished when most of the picture's area has color, so a missed whisker gap doesn't count against anyone.
    let done = 0, total = 0, big = 0, bigDone = 0;
    const all = R.colorable.reduce((n, L) => n + R.info[L].count, 0);
    for (const L of R.colorable) {
      const r = R.info[L], s = r.seed, x = s % R.W, y = (s - x) / R.W, painted = ctx.getImageData(x, y, 1, 1).data[3] > 20;
      total += r.count; if (painted) done += r.count;
      if (r.count >= all * 0.02) { big++; if (painted) bigDone++; }
    }
    if (total && done / total >= 0.88 && bigDone >= Math.min(3, big) && bigDone / big >= 0.8) { state.completedShown = true; earnSticker(); document.getElementById('saveButton')?.classList.add('is-ready'); celebrate(22); playSound('magic'); haptic([20, 40, 20]); }
  }

  // ---- Sticker book ------------------
  // One star-badged sticker per finished coloring page, kept on this device.
  function loadStickers() {
    try { const list = JSON.parse(localStorage.getItem(KEYS.stickers) || '[]'); return Array.isArray(list) ? list : []; } catch (_) { return []; }
  }
  function getStickers() {
    return loadStickers().filter(s => s && typeof s.id === 'string' && s.id);
  }
  function saveStickers(list) {
    try { localStorage.setItem(KEYS.stickers, JSON.stringify(list)); } catch (_) {}
  }
  function earnSticker() {
    const id = state.pageId;
    if (!id) return;
    const stickers = getStickers();
    if (stickers.some(s => s.id === id)) return;
    stickers.push({ id, earnedAt: Date.now() });
    saveStickers(stickers);
    showToast('⭐');
  }
  async function openStickerBook() {
    await saveCurrentArtwork(false);
    renderStickerBook();
    openPanel('stickerPanel');
    playSound('tap'); haptic(10);
  }
  function renderStickerBook() {
    const stickers = getStickers().sort((a, b) => (b.earnedAt || 0) - (a.earnedAt || 0));
    const all = [...PAGES_MINE, ...PAGES].filter(p => !p.hidden);
    const byId = new Map(all.map(p => [p.id, p]));
    const earnedIds = new Set(stickers.map(s => s.id).filter(id => byId.has(id)));
    document.getElementById('stickerCount').textContent = all.length ? `${earnedIds.size} of ${all.length} pages` : `${stickers.length} stickers`;
    const tiles = stickers.map(s => {
      const page = byId.get(s.id);
      if (!page) return `<div class="sticker-card is-missing" title="Sticker"><span aria-hidden="true">⭐</span></div>`;
      const img = page.mine ? page.src : page.remote ? remoteThumb(page) : pageUrl(page, true);
      return `<div class="sticker-card" title="${escapeText(page.title)}"><img src="${img}" alt="" loading="lazy" decoding="async" width="200" height="200"><span class="sticker-star" aria-hidden="true">⭐</span></div>`;
    });
    const empty = stickers.length ? '' : '<p class="sticker-empty">Finish a coloring page to earn your first sticker! ⭐</p>';
    document.getElementById('stickerGrid').innerHTML = tiles.join('') + empty;
  }

  function cheer(text) {
    if (buddyOn()) { buddySay(text, /did it|champion|great|yes|super|wonderful/i.test(text) ? 'party' : 'happy'); return; }
    const card = document.getElementById('mascotCard'); if (!card) return;
    document.getElementById('mascotText').textContent = text;
    card.hidden = false; requestAnimationFrame(() => card.classList.add('is-visible'));
    clearTimeout(state.cheerTimer);
    state.cheerTimer = setTimeout(() => { card.classList.remove('is-visible'); setTimeout(() => { card.hidden = true; }, 300); }, 2600);
  }

  const escapeText = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function renderPages() {
    document.getElementById('pageCats').innerHTML = PAGE_CATS.filter(([id]) => id === 'all' || id === 'little' || id === 'learn' || (id === 'new' && PAGES.some(p => p.fresh)) || (id === 'mine' ? true : PAGES.some(p => !p.hidden && p.cat === id)))
      .map(([id, icon, name]) => `<button type="button" class="page-cat" data-cat="${id}" aria-pressed="${id === pageCat}" aria-label="${name}"><span aria-hidden="true">${icon}</span><small>${name}</small></button>`).join('');
    const q = pageQuery.trim().toLowerCase();
    const ALL = [...PAGES_MINE, ...PAGES];
    const inCat = p => pageCat === 'all' || (pageCat === 'new' ? !!p.fresh : pageCat === 'little' ? p.level === 1 : pageCat === 'learn' ? !!p.learn || !!animalFor(p) : p.cat === pageCat);
    const list = ALL.filter(p => !p.hidden && inCat(p) && (!q || p.title.toLowerCase().includes(q) || p.cat.includes(q)));
    const blank = pageCat === 'all' && !q ? `<button type="button" class="page-card page-blank" data-page=""><span class="page-thumb"><span>+</span></span><b>Blank page</b><small>Draw anything</small></button><label class="page-card page-make" for="makePageInput"><span class="page-thumb"><span>📷</span></span><b>Make my own</b><small>From a photo</small></label>` : '';
    const makeOnly = pageCat === 'mine' && !q ? `<label class="page-card page-make" for="makePageInput"><span class="page-thumb"><span>📷</span></span><b>Make my own</b><small>From a photo</small></label>` : '';
    document.getElementById('pageCount').textContent = pageCat === 'mine' ? (list.length ? `${list.length} saved pages` : 'Pages you add are kept here') : list.length ? `${list.length} pages` : 'No pages match';
    document.getElementById('pageGrid').innerHTML = blank + makeOnly + list.map(p => `<button type="button" class="page-card" data-page="${p.id}"><span class="page-thumb"><img src="${p.mine ? p.src : p.remote ? remoteThumb(p) : pageUrl(p, true)}" alt="" loading="lazy" decoding="async" width="200" height="200"></span><b>${escapeText(p.title)}</b><small class="level-${p.level}" aria-label="${['Easy','Medium','Detailed'][p.level - 1]}">${'●'.repeat(p.level)}${'○'.repeat(3 - p.level)}</small></button>`).join('');
  }
  function openPages(greeting) {
    document.getElementById('pagesHello').textContent = greeting || 'What shall we color?';
    renderPages(); openPanel('pagesPanel'); playSound('tap'); haptic(10);
  }
  async function openPage(id) {
    await saveCurrentArtwork(false);
    resetDrawingState();
    if (id) { state.backgroundId = 'paper'; renderBackground(); renderBackgrounds(); await setPage(id); if (state.tool !== 'fill') selectTool('fill', false); }
    closePanel('pagesPanel');
    const page = findPage(id);
    if (page && !learnAbout(page)) cheer(page.level === 1 ? 'Tap a shape to color it!' : 'Tap to fill, or color with a brush!');
  }
  function bindPages() {
    document.getElementById('pagesButton')?.addEventListener('click', () => openPages());
    document.getElementById('surpriseButton').addEventListener('click', () => {
      const pool = PAGES.filter(p => !p.hidden).filter(p => pageCat === 'all' || (pageCat === 'new' ? !!p.fresh : pageCat === 'little' ? p.level === 1 : p.cat === pageCat));
      const pick = pool[Math.floor(Math.random() * pool.length)]; if (pick) openPage(pick.id);
    });
    document.getElementById('pageSearch').addEventListener('input', e => { pageQuery = e.target.value; renderPages(); });
    document.getElementById('pageCats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; pageCat = b.dataset.cat; renderPages(); playSound('tap'); haptic(8); document.querySelector('.pages-body').scrollTo({ top: 0, behavior: 'smooth' }); });
    document.getElementById('pageGrid').addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (b) openPage(b.dataset.page || null); });
  }
  async function maybeWelcome() {
    try { if (localStorage.getItem('iro-welcomed')) return; localStorage.setItem('iro-welcomed', '1'); } catch (_) { return; }
    const items = await getArtworks();
    if (!items.length && !state.canvasHasDrawing) setTimeout(() => openPages('Hi! I’m Iro. Let’s color together!'), 700);
  }

  // ---- Smooth strokes ----------------------------------------------------
  // Points are eased to remove finger jitter, then joined with curves through the
  // midpoints, so lines flow instead of looking like joined-up straight pieces.
  const LAYER_TOOLS = new Set(['pencil','marker','brush']);
  let sm = null;
  function layerTool() { return LAYER_TOOLS.has(state.tool); }
  function beginSmooth(p) { sm = { p0: p, p1: p, drawn: p, s: p }; state.lastPoint = p; state.spaceCarry = 0; state.leafSide = 1; }
  function smoothPoint(raw) {
    if (!sm) return raw;
    const k = state.tool === 'pen' || state.tool === 'eraser' ? .75 : .65, s = sm.s;
    const out = { x: s.x + (raw.x - s.x) * k, y: s.y + (raw.y - s.y) * k, pressure: raw.pressure, time: raw.time };
    sm.s = out; return out;
  }
  function strokeTo(p) {
    if (!sm) return;
    const p0 = sm.p0, p1 = sm.p1, a = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }, b = { x: (p1.x + p.x) / 2, y: (p1.y + p.y) / 2 };
    const steps = Math.max(1, Math.ceil((distance(a, p1) + distance(p1, b)) / 2.5));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const q = { x: u * u * a.x + 2 * u * t * p1.x + t * t * b.x, y: u * u * a.y + 2 * u * t * p1.y + t * t * b.y,
        pressure: p1.pressure + ((p.pressure ?? .55) - (p1.pressure ?? .55)) * t, time: (p1.time ?? 0) + ((p.time ?? 0) - (p1.time ?? 0)) * t };
      drawSegment(sm.drawn, q); sm.drawn = q;
    }
    sm.p0 = p1; sm.p1 = p; state.lastPoint = p;
    if (strokeCanvas.classList.contains('is-active')) scheduleRegionClip();
  }
  function endSmooth() {
    if (!sm) return;
    if (distance(sm.drawn, sm.p1) > .5) drawSegment(sm.drawn, sm.p1);
    sm = null; state.lastWidth = 0;
  }
  // See-through tools paint the whole stroke on their own layer at full strength,
  // shown at the tool's opacity, then settle onto the picture when the finger lifts.
  function beginStrokeLayer() {
    state.lastWidth = 0;
    strokeCtx.save(); strokeCtx.setTransform(1,0,0,1,0,0); strokeCtx.clearRect(0,0,strokeCanvas.width,strokeCanvas.height); strokeCtx.restore();
    if (!layerTool() && state.tool !== 'puffy') { strokeCanvas.classList.remove('is-active'); return; }
    strokeCanvas.style.opacity = state.tool === 'puffy' ? '1' : String(alphaForTool(.55)); strokeCanvas.classList.add('is-active');
  }
  function commitStrokeLayer() {
    if (!strokeCanvas.classList.contains('is-active')) return;
    if (clip) maskStrokeLayer(0, 0, strokeCanvas.width, strokeCanvas.height);
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha = Number(strokeCanvas.style.opacity) || 1; ctx.drawImage(strokeCanvas, 0, 0); ctx.restore();
    strokeCtx.save(); strokeCtx.setTransform(1,0,0,1,0,0); strokeCtx.clearRect(0,0,strokeCanvas.width,strokeCanvas.height); strokeCtx.restore();
    strokeCanvas.classList.remove('is-active');
  }
  function maskStrokeLayer(x, y, w, h) {
    strokeCtx.save(); strokeCtx.setTransform(1,0,0,1,0,0); strokeCtx.globalCompositeOperation = 'destination-in';
    strokeCtx.drawImage(maskCanvas, x, y, w, h, x, y, w, h); strokeCtx.restore();
  }

  // ---- More brushes -------------------------------------------------------
  function tint(hex, amt) { const c = hexToRgba(hex), f = v => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)); return `rgb(${f(c[0])},${f(c[1])},${f(c[2])})`; }
  function glitterAt(p, size) {
    const r = Math.max(4, size * .65);
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = random() * Math.PI * 2, d = Math.sqrt(random()) * r, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      ctx.fillStyle = tint(state.color, (random() - .3) * .7); ctx.globalAlpha = .9;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1, size * (.05 + random() * .07)), 0, Math.PI * 2); ctx.fill();
    }
    if (random() < .35) { // a twinkle
      const a = random() * Math.PI * 2, d = random() * r, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, t = Math.max(3, size * .28);
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.shadowColor = state.color; ctx.shadowBlur = t;
      ctx.beginPath(); ctx.moveTo(x, y - t); ctx.quadraticCurveTo(x, y, x + t, y); ctx.quadraticCurveTo(x, y, x, y + t); ctx.quadraticCurveTo(x, y, x - t, y); ctx.quadraticCurveTo(x, y, x, y - t); ctx.fill();
    }
    ctx.restore();
  }
  const NIB = Math.PI / 4;
  function ribbonSegment(from, to, size) {
    const w = Math.max(3, size * .9), nx = Math.cos(NIB) * w / 2, ny = Math.sin(NIB) * w / 2;
    ctx.save(); ctx.fillStyle = state.color; ctx.beginPath();
    ctx.moveTo(from.x - nx, from.y - ny); ctx.lineTo(from.x + nx, from.y + ny); ctx.lineTo(to.x + nx, to.y + ny); ctx.lineTo(to.x - nx, to.y - ny);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = state.color; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); // the outline hides seams between pieces
  }
  function ribbonDot(p, size) { ribbonSegment({ x: p.x - .5, y: p.y - .5 }, { x: p.x + .5, y: p.y + .5 }, size); }
  function dotAt(p, size) { ctx.save(); ctx.fillStyle = state.color; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2.5, size * .5), 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  function starAt(p, size) {
    const r = Math.max(5, size * .75), rot = (random() - .5) * .6;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(rot); ctx.fillStyle = state.color; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-r * .18, -r * .2, r * .14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function vineSegment(from, to, size) {
    ctx.save(); ctx.strokeStyle = tint(state.color, -.25); ctx.lineWidth = Math.max(1.5, size * .22); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke(); ctx.restore();
    const a = Math.atan2(to.y - from.y, to.x - from.x);
    interpolate(from, to, Math.max(10, size * 1.8), p => {
      const side = state.leafSide = -(state.leafSide || 1), L = Math.max(5, size * .8);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a + side * .9); ctx.fillStyle = state.color;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * .5, -L * .45, L, 0); ctx.quadraticCurveTo(L * .5, L * .45, 0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(1, L * .06); ctx.beginPath(); ctx.moveTo(L * .1, 0); ctx.lineTo(L * .8, 0); ctx.stroke(); ctx.restore();
    });
  }
  function pawAt(p, size, a) {
    const s = Math.max(5, size * .7), side = state.leafSide = -(state.leafSide || 1);
    ctx.save(); ctx.translate(p.x - Math.sin(a) * s * .7 * side, p.y + Math.cos(a) * s * .7 * side); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = state.color;
    ctx.beginPath(); ctx.ellipse(0, s * .25, s * .55, s * .45, 0, 0, Math.PI * 2); ctx.fill();
    [[-.55, -.35], [-.2, -.7], [.2, -.7], [.55, -.35]].forEach(([x, y]) => { ctx.beginPath(); ctx.ellipse(x * s, y * s, s * .2, s * .26, 0, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }
  function puffySegment(from, to, size) {
    // glossy tube: body on the picture, shine on the stroke layer above it so the
    // next piece of body can never cover the shine
    const w = Math.max(4, size * 1.1), line = (c, color, width, dx, dy) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(from.x + dx, from.y + dy); c.lineTo(to.x + dx, to.y + dy); c.stroke(); };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; line(ctx, state.color, w, 0, 0); ctx.restore();
    strokeCtx.save(); strokeCtx.lineCap = 'round'; line(strokeCtx, tint(state.color, .5), w * .3, -w * .13, -w * .17); line(strokeCtx, tint(state.color, .85), w * .1, -w * .16, -w * .22); strokeCtx.restore();
  }

  // ---- Fill effects -------------------------------------------------------
  // The paint bucket can fill with a pattern. Each returns the color for a pixel.
  const FILL_STYLES = [['solid','Plain'],['stripes','Stripes'],['dots','Dots'],['checks','Checks'],['rainbow','Rainbow'],['glitter','Glitter'],['fade','Fade']];
  function fillPainter(rgb, box) {
    const style = state.fillStyle || 'solid', dpr = state.dpr || 1, light = rgb.map(v => Math.round(v + (255 - v) * .55)), dark = rgb.map(v => Math.round(v * .78));
    const span = Math.max(1, (box.x1 - box.x0) + (box.y1 - box.y0)), u = 7 * dpr;
    switch (style) {
      case 'stripes': return (x, y) => (Math.floor((x + y) / (u * 1.4)) % 2 ? light : rgb);
      case 'dots': return (x, y) => { const gx = (x % (u * 2.4)) - u * 1.2, gy = (y % (u * 2.4)) - u * 1.2; return gx * gx + gy * gy < (u * .55) ** 2 ? rgb : light; };
      case 'checks': return (x, y) => ((Math.floor(x / (u * 1.6)) + Math.floor(y / (u * 1.6))) % 2 ? light : rgb);
      case 'rainbow': return (x, y) => hsl(((x - box.x0) + (y - box.y0)) / span * 300, .82, .62);
      case 'glitter': return (x, y) => { const h = ((x * 73856093) ^ (y * 19349663)) >>> 0, n = h % 97; return n === 0 ? [255, 255, 255] : n < 6 ? light : n < 12 ? dark : rgb; };
      case 'fade': return (x, y) => { const t = Math.min(1, Math.max(0, (y - box.y0) / Math.max(1, box.y1 - box.y0))); return rgb.map((v, i) => Math.round(v + (light[i] - v) * t)); };
      default: return () => rgb;
    }
  }
  function hsl(h, s, l) { const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)]; }
  function renderFillStyles() {
    const row = document.getElementById('fillStyles'); if (!row) return;
    const c = state.color || '#ff5c9a';
    row.innerHTML = FILL_STYLES.map(([id, name]) => `<button type="button" class="fill-style" data-fill="${id}" aria-pressed="${(state.fillStyle || 'solid') === id}" aria-label="${name}" title="${name}"><span class="fs-${id}" style="--c:${c}"></span></button>`).join('');
  }
  function syncFillUI() {
    const strip = document.querySelector('.size-strip'); if (!strip) return;
    strip.classList.toggle('is-fill', state.tool === 'fill'); if (state.tool === 'fill') renderFillStyles();
  }

  // ---- Open a picture -------------------------------------------------------
  // A grown-up opens a coloring page they already have (a download, or a photo of a
  // printed page). Iro turns it into clean line art on this device only.
  function findPage(id) { return PAGES_MINE.find(p => p.id === id) || PAGES.find(p => p.id === id); }
  function myPagesDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('iro-my-pages', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('pages', { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
  }
  async function myPagesTx(mode, fn) { const db = await myPagesDb(); return new Promise((resolve, reject) => { const tx = db.transaction('pages', mode), out = fn(tx.objectStore('pages')); tx.oncomplete = () => resolve(out && out.result); tx.onerror = () => reject(tx.error); }); }
  async function loadMyPages() {
    try {
      const list = await myPagesTx('readonly', st => st.getAll());
      PAGES_MINE.length = 0;
      (list || []).sort((a, b) => b.createdAt - a.createdAt).forEach(p => PAGES_MINE.push({ id: p.id, title: p.title, cat: 'mine', level: 2, mine: true, src: p.src, ar: p.ar }));
      const n = document.getElementById('myPagesCount'); if (n) n.textContent = PAGES_MINE.length ? `${PAGES_MINE.length} saved` : '';
    } catch (_) {}
  }
  function readImage(file) {
    return new Promise((resolve, reject) => { const url = URL.createObjectURL(file), img = new Image(); img.onload = () => { URL.revokeObjectURL(url); resolve(img); }; img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('not an image')); }; img.src = url; });
  }
  // Photo or download -> dark lines on a clear background. Compares each pixel with its
  // neighbourhood, so shadows and uneven light from a phone photo don't turn into ink.
  // A downloaded coloring page (Pinterest, a website, a screenshot) is already clean line art: keep every line
  // exactly, smooth edges included, in HD. Only photos of paper go through the shadow-removing path below.
  function cleanLineArt(img) {
    const max = 2400, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const W = Math.max(1, Math.round(img.naturalWidth * k)), H = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), p = d.data, n = W * H;
    let white = 0, mid = 0, colored = 0;
    for (let i = 0; i < n; i += 3) { const r = p[i * 4], g = p[i * 4 + 1], b = p[i * 4 + 2], l = r * .3 + g * .59 + b * .11;
      if (l > 225) white++; else if (l > 70) mid++; if (Math.max(r, g, b) - Math.min(r, g, b) > 60) colored++; }
    const t = Math.ceil(n / 3);
    if (white / t < .55 || mid / t > .22 || colored / t > .08) return null; // a photo, not line art
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    for (let i = 0; i < n; i++) { const k4 = i * 4, l = p[k4] * .3 + p[k4 + 1] * .59 + p[k4 + 2] * .11, a = Math.max(0, Math.min(255, (235 - l) * 1.6));
      p[k4] = 31; p[k4 + 1] = 26; p[k4 + 2] = 51; p[k4 + 3] = a;
      if (a > 90) { const xx = i % W, y = (i - xx) / W; if (xx < bx0) bx0 = xx; if (xx > bx1) bx1 = xx; if (y < by0) by0 = y; if (y > by1) by1 = y; } }
    if (bx1 < bx0) return null;
    x.clearRect(0, 0, W, H); x.putImageData(d, 0, 0);
    const m = Math.round(Math.max(bx1 - bx0, by1 - by0) * .02) + 2;
    bx0 = Math.max(0, bx0 - m); by0 = Math.max(0, by0 - m); bx1 = Math.min(W - 1, bx1 + m); by1 = Math.min(H - 1, by1 + m);
    const cw = bx1 - bx0 + 1, ch = by1 - by0 + 1, out = document.createElement('canvas'); out.width = cw; out.height = ch;
    out.getContext('2d').drawImage(c, bx0, by0, cw, ch, 0, 0, cw, ch);
    return { src: out.toDataURL('image/png'), ar: cw / ch };
  }
  function toLineArt(img) {
    const clean = cleanLineArt(img); if (clean) return clean;
    const max = 2000, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const W = Math.max(1, Math.round(img.naturalWidth * k)), H = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), p = d.data, n = W * H, g = new Float32Array(n), sum = new Float64Array((W + 1) * (H + 1));
    for (let i = 0; i < n; i++) g[i] = p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11;
    for (let y = 0; y < H; y++) { let row = 0; for (let xx = 0; xx < W; xx++) { row += g[y * W + xx]; sum[(y + 1) * (W + 1) + xx + 1] = sum[y * (W + 1) + xx + 1] + row; } }
    const r = Math.max(6, Math.round(Math.max(W, H) / 45)), ink = new Uint8Array(n);
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const x0 = Math.max(0, xx - r), x1 = Math.min(W, xx + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
      const mean = (sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      const v = g[y * W + xx]; ink[y * W + xx] = (v < mean * .8 && v < mean - 22 && v < 200) || v < 60 ? 1 : 0;
    }
    // Drop ink that touches the photo's edge (table, page edge, dark corners) and tiny specks of noise.
    { const seen = new Uint8Array(n), stack = [], comp = [];
      for (let i = 0; i < n; i++) { if (!ink[i] || seen[i]) continue;
        let edge = false; comp.length = 0; stack.push(i); seen[i] = 1;
        while (stack.length) { const j = stack.pop(), xx = j % W, y = (j - xx) / W; comp.push(j); if (xx === 0 || y === 0 || xx === W - 1 || y === H - 1) edge = true;
          if (xx > 0 && ink[j - 1] && !seen[j - 1]) { seen[j - 1] = 1; stack.push(j - 1); } if (xx < W - 1 && ink[j + 1] && !seen[j + 1]) { seen[j + 1] = 1; stack.push(j + 1); }
          if (y > 0 && ink[j - W] && !seen[j - W]) { seen[j - W] = 1; stack.push(j - W); } if (y < H - 1 && ink[j + W] && !seen[j + W]) { seen[j + W] = 1; stack.push(j + W); } }
        if (edge || comp.length < Math.max(14, n * .00005)) for (const j of comp) ink[j] = 0; } }
    const thick = dilate(ink, W, H, 1); // close hairline gaps so tap-to-fill stays inside
    let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
    for (let i = 0; i < n; i++) { const k4 = i * 4; if (thick[i]) { p[k4] = 31; p[k4 + 1] = 26; p[k4 + 2] = 51; p[k4 + 3] = 255; const xx = i % W, y = (i - xx) / W; if (xx < bx0) bx0 = xx; if (xx > bx1) bx1 = xx; if (y < by0) by0 = y; if (y > by1) by1 = y; } else p[k4 + 3] = 0; }
    if (bx1 <= bx0) return null;
    x.clearRect(0, 0, W, H); x.putImageData(d, 0, 0);
    const m = 12, cw = bx1 - bx0 + 1 + m * 2, ch = by1 - by0 + 1 + m * 2, out = document.createElement('canvas'); out.width = cw; out.height = ch;
    out.getContext('2d').drawImage(c, bx0 - m, by0 - m, cw, ch, 0, 0, cw, ch);
    return { src: out.toDataURL('image/png'), ar: cw / ch };
  }
  async function importPage(event) {
    const input = event.currentTarget, file = input.files?.[0]; input.value = '';
    if (!file) return;
    try {
      showToast('📷 ✨');
      const art = toLineArt(await readImage(file));
      if (!art) { showToast('📷 ✕'); return; }
      const page = { id: 'my-' + Date.now(), title: `My page ${PAGES_MINE.length + 1}`, createdAt: Date.now(), src: art.src, ar: art.ar };
      await myPagesTx('readwrite', st => st.put(page));
      await loadMyPages();
      closePanel('parentPanel'); closePanel('pagesPanel');
      await openPage(page.id);
    } catch (_) { showToast('📷 ✕'); }
  }
  async function clearMyPages() {
    try { await myPagesTx('readwrite', st => st.clear()); await loadMyPages(); showToast('📷 🗑️'); } catch (_) {}
  }
  function bindMyPages() {
    document.getElementById('importPageInput')?.addEventListener('change', importPage);
    document.getElementById('makePageInput')?.addEventListener('change', importPage); // the big card in the page picker
    document.getElementById('clearMyPagesButton')?.addEventListener('click', clearMyPages);
    loadMyPages();
  }

  // ---- Learning --------------------------------------------------------------
  // Talking words (the device's own voice, works offline), word cards that spell
  // things out, a color game, letters and numbers pages, and simple animal facts.
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
  let voice = null;
  // Pick the most natural voice on the device: iPhones and Macs ship Enhanced/Premium
  // voices that sound far more human than the default ones.
  function pickVoice() { try { const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); const score = v => (/premium/i.test(v.name) ? 40 : 0) + (/enhanced|natural|neural/i.test(v.name) ? 30 : 0) + (/en[-_]US/i.test(v.lang) ? 8 : 0) + (/Samantha|Ava|Allison|Susan|Zoe|Nicky|Google US English|Aria|Jenny/i.test(v.name) ? 10 : 0) - (/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Grandpa|Grandma|Rocko|Shelley|Eddy|Flo|Reed|Sandy/i.test(v.name) ? 100 : 0); voice = vs.sort((a, b) => score(b) - score(a))[0] || null; } catch (_) {} }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
  // Iro's own recorded voice: clips in voice/ of the repo, served free by jsDelivr and kept
  // for offline by the service worker. Anything without a clip uses the device voice instead.
  const VOICE = window.IRO_VOICE || null, clipCache = new Map();
  let sayToken = 0, sayNodes = [], talkTimer = 0;
  const clipKey = t => String(t).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim().replace(/\s+/g, ' ');
  function voiceCtx() { return getAudio(); }
  function loadClip(id) {
    if (!clipCache.has(id)) clipCache.set(id, fetch(VOICE.base + id + '.mp3').then(r => { if (!r.ok) throw new Error('clip'); return r.arrayBuffer(); })
      .then(b => new Promise((ok, no) => voiceCtx().decodeAudioData(b, ok, no))).catch(e => { clipCache.delete(id); throw e; }));
    return clipCache.get(id);
  }
  let pendingSay = null;
  const voiceEl = VOICE && typeof Audio === 'function' ? new Audio() : null;
  if (voiceEl) { voiceEl.preload = 'auto'; voiceEl.setAttribute('playsinline', ''); }
  function playClipChain(ids, list, token) {
    let i = 0;
    const next = () => {
      if (token !== sayToken) return;
      if (i >= ids.length) { buddyTalking(false); return; }
      const gap = i ? (clipKey(list[i - 1]).length <= 2 ? 100 : 220) : 0;
      const id = ids[i++];
      const run = () => {
        if (token !== sayToken) return;
        voiceEl.onended = next;
        voiceEl.onerror = () => { if (token === sayToken) { voiceEl.onended = null; speakDevice(list.slice(i - 1)); } };
        voiceEl.muted = false; voiceEl.src = VOICE.base + id + '.mp3';
        const p = voiceEl.play();
        if (p && p.catch) p.catch(e => {
          if (token !== sayToken) return;
          voiceEl.onended = null;
          // Before the first tap the phone allows no sound at all: say it on that tap instead of the device voice.
          if (e && e.name === 'NotAllowedError') { pendingSay = { list: list.slice(i - 1), at: Date.now() }; buddyTalking(false); }
          else speakDevice(list.slice(i - 1));
        });
      };
      // The first clip starts inside the tap itself: iPhones block sound that starts even a moment later.
      if (gap) setTimeout(run, gap); else run();
    };
    buddyTalking(true); next();
  }
  function stopSpeech() { sayToken++; if (voiceEl) { voiceEl.onended = null; voiceEl.onerror = null; try { voiceEl.pause(); } catch (_) {} } sayNodes.forEach(n => { try { n.stop(); } catch (_) {} }); sayNodes = []; try { speechSynthesis.cancel(); } catch (_) {} }
  function say(parts) {
    if (!state.settings.talk) return;
    const list = (Array.isArray(parts) ? parts : [parts]).filter(Boolean);
    stopSpeech(); const token = sayToken;
    const ids = VOICE ? list.map(t => VOICE.clips[clipKey(t)]) : [];
    if (!ids.length || !ids.every(Boolean)) { speakDevice(list); return; }
    // iPhones mute Web Audio when the ring/silent switch is on (most parents' phones), but not an <audio> element:
    // play Iro's clips one after another through one element that the first tap unlocked.
    if (voiceEl) { playClipChain(ids, list, token); return; }
    const ctx = voiceCtx();
    if (!ctx) { speakDevice(list); return; }
    Promise.all(ids.map(loadClip)).then(bufs => {
      if (token !== sayToken) return;
      let at = ctx.currentTime + .04;
      bufs.forEach((b, i) => { const src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(at); sayNodes.push(src); at += b.duration + (clipKey(list[i]).length <= 2 ? .1 : .22); });
      buddyTalking(true); clearTimeout(talkTimer); talkTimer = setTimeout(() => { if (token === sayToken) buddyTalking(false); }, (at - ctx.currentTime) * 1000);
    }).catch(() => { if (token === sayToken) speakDevice(list); });
  }
  function speakDevice(list) {
    if (!('speechSynthesis' in window)) return;
    try {
      list.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); if (voice) u.voice = voice; u.lang = voice?.lang || 'en-US';
        u.rate = .9; u.pitch = 1.12; // natural voice, a little brighter and slower for kids
        if (i === 0) u.onstart = () => buddyTalking(true);
        if (i === list.length - 1) { u.onend = () => buddyTalking(false); u.onerror = () => buddyTalking(false); }
        speechSynthesis.speak(u); });
    } catch (_) {}
  }
  // iPhones only unlock audio inside touchend or click, never pointerdown, and
  // they mute speechSynthesis until it gets a real utterance. On the first real
  // input, wake the context with one silent sample, speak an empty utterance to
  // unlock device speech too, and take the listeners off once it is running.
  let audioUnlocked = false;
  function disarmAudioUnlock() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    window.removeEventListener('touchend', unlockAudio, true);
    window.removeEventListener('click', unlockAudio, true);
    window.removeEventListener('keydown', unlockAudio, true);
  }
  function unlockAudio() {
    if (audioUnlocked) return;
    const ctx = getAudio();
    if (!ctx) return;
    try { const sample = ctx.createBuffer(1, 1, 22050); const src = ctx.createBufferSource(); src.buffer = sample; src.connect(ctx.destination); src.start(0); } catch (_) {}
    try { if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch (_) {}
    if (pendingSay && Date.now() - pendingSay.at < 15000) { const later = pendingSay.list; pendingSay = null; say(later); return; }
    pendingSay = null;
    try { // unlock Iro's voice element in this tap (a muted play is allowed and counts), unless Iro is already talking
      if (voiceEl && voiceEl.paused && !voiceEl.src && VOICE.clips.a) { voiceEl.muted = true; voiceEl.src = VOICE.base + VOICE.clips.a + '.mp3'; const p = voiceEl.play(); if (p && p.then) p.then(() => { if (voiceEl.muted) { voiceEl.pause(); voiceEl.muted = false; } }).catch(() => { voiceEl.muted = false; }); }
    } catch (_) {}
    if (ctx.state === 'running') disarmAudioUnlock();
    else ctx.resume().then(() => { if (state.audioContext?.state === 'running') disarmAudioUnlock(); }).catch(() => {});
  }
  window.addEventListener('touchend', unlockAudio, { capture: true, passive: true });
  window.addEventListener('click', unlockAudio, { capture: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { capture: true, passive: true });
  function spellParts(word) { const w = word.replace(/[^a-z]/gi, ''); return w.length && w.length <= 8 ? [...w.toUpperCase()].map(l => l + '.') : []; }

  // Word card: big letter tiles that light up one by one, with a replay button.
  let wordTimer = 0, lastSay = null;
  function showWord(word, line, emoji, speak) {
    const card = document.getElementById('wordCard'); if (!card) return;
    const letters = [...word.toUpperCase()];
    card.querySelector('.wc-emoji').textContent = emoji || '';
    card.querySelector('.wc-word').innerHTML = letters.map((l, i) => l === ' ' ? '<i class="wc-gap"></i>' : `<b style="--i:${i}">${l === '-' ? '‑' : l}</b>`).join('');
    card.querySelector('.wc-line').textContent = line || '';
    lastSay = speak || null;
    card.hidden = false; card.classList.remove('is-visible'); void card.offsetWidth; card.classList.add('is-visible');
    clearTimeout(wordTimer); wordTimer = setTimeout(() => { card.classList.remove('is-visible'); setTimeout(() => { card.hidden = true; }, 300); }, 3500);
  }

  // Color names for any color in the palettes.
  function colorName(hex) {
    const [r, g, b] = hexToRgba(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (s < .18) return l < .2 ? 'black' : l > .88 ? 'white' : 'gray';
    let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    if ((h < 40 && l < .3) || (h >= 15 && h < 45 && s < .45 && l < .45)) return 'brown';
    if (h < 12 || h >= 345) return l > .72 ? 'pink' : 'red';
    if (h < 42) return 'orange';
    if (h < 68) return 'yellow';
    if (h < 165) return 'green';
    if (h < 255) return 'blue';
    if (h < 290) return 'purple';
    return 'pink';
  }
  function sayColor(hex) { buddyMood('hop'); } // Iro stays quiet while kids color: talking is for teaching only

  // Animals: sound and one simple true fact.
  const ANIMALS = {
    cat: ['meow', 'Cats love to nap. They sleep for much of the day.'], dog: ['woof', 'Dogs can smell much better than people can.'],
    cow: ['moo', 'Cows give us milk.'], pig: ['oink', 'Pigs roll in mud to stay cool.'], sheep: ['baa', 'Sheep grow wool, and we make warm sweaters from it.'],
    horse: ['neigh', 'Horses can sleep standing up.'], duck: ['quack', 'Ducks have feathers that keep them dry in the water.'],
    chicken: ['cluck cluck', 'Hens lay eggs.'], rooster: ['cock-a-doodle-doo', 'Roosters crow early in the morning.'], chick: ['cheep cheep', 'Chicks hatch out of eggs.'],
    owl: ['hoo hoo', 'Owls can turn their heads very far around.'], lion: ['roar', 'Lions live together in family groups called prides.'],
    tiger: ['roar', 'Every tiger has its own stripe pattern.'], elephant: ['toot', 'Elephants use their long trunks to smell, drink and pick things up.'],
    monkey: ['ooh ooh ah ah', 'Monkeys love to climb trees.'], bear: ['grr', 'Some bears sleep through the whole winter.'],
    frog: ['ribbit', 'Frogs start life as tadpoles in the water.'], bee: ['buzz', 'Bees make honey.'], bird: ['tweet tweet', 'Birds are the only animals with feathers.'],
    fish: ['blub blub', 'Fish breathe underwater with gills.'], whale: ['whoosh', 'The blue whale is the biggest animal that ever lived.'],
    dolphin: ['click click', 'Dolphins breathe air, so they swim up to the top to breathe.'], shark: ['chomp', 'Sharks grow new teeth all their lives.'],
    turtle: ['snap', 'Turtles carry their home, a hard shell, on their back.'], snake: ['hiss', 'Snakes have no legs.'],
    rabbit: ['sniff sniff', 'Rabbits have long ears to hear very well.'], mouse: ['squeak', 'Mice have long tails.'],
    butterfly: ['flutter', 'Butterflies start life as caterpillars.'], giraffe: ['hum', 'Giraffes are the tallest animals.'],
    zebra: ['neigh', 'Every zebra has its own stripes.'], penguin: ['squawk', 'Penguins cannot fly, but they swim very fast.'],
    goat: ['maa', 'Goats love to climb.'], donkey: ['hee-haw', 'Donkeys have very big ears.'], goose: ['honk', 'Geese fly together in a V shape.'],
    crab: ['click click', 'Crabs walk sideways.'], octopus: ['blub', 'An octopus has eight arms.'], snail: ['slurp', 'Snails carry their shell on their back.'],
    ant: ['tap tap', 'Ants work together as a team.'], dinosaur: ['roar', 'Dinosaurs lived a very, very long time ago.'], fox: ['yip', 'Foxes have big bushy tails.'],
    deer: ['bleat', 'Deer can run fast and jump high.'], camel: ['grunt', 'Camels can go a long time without drinking water.'],
    kangaroo: ['boing', 'Kangaroos carry their babies in a pouch.'], squirrel: ['chitter', 'Squirrels hide nuts to eat later.'],
    hedgehog: ['sniff', 'Hedgehogs are covered in prickly spines.'], parrot: ['squawk', 'Some parrots can copy words.'], eagle: ['screech', 'Eagles can see very far away.'],
    crocodile: ['snap', 'Crocodiles have very strong jaws.'], seal: ['arf arf', 'Seals swim in cold oceans.'], swan: ['honk', 'Swans have long necks.'],
    ladybug: ['tap tap', 'Ladybugs are a kind of beetle.'], panda: ['munch', 'Pandas eat bamboo almost all day.'], koala: ['munch', 'Koalas sleep most of the day in trees.'],
    wolf: ['awoo', 'Wolves live in groups called packs.'], llama: ['hum', 'Llamas hum to talk to each other.'], flamingo: ['honk', 'Flamingos are pink because of the food they eat.'],
    hippo: ['grunt', 'Hippos spend most of the day in water.'], unicorn: ['neigh', 'Unicorns are make-believe. Let’s imagine one!']
  };
  const SYN = { kitty: 'cat', kitten: 'cat', kittens: 'cat', puppy: 'dog', puppies: 'dog', hen: 'chicken', bunny: 'rabbit', hare: 'rabbit', dino: 'dinosaur', rex: 'dinosaur', 'trex': 'dinosaur', stegosaurus: 'dinosaur', triceratops: 'dinosaur', brontosaurus: 'dinosaur', terrier: 'dog', spaniel: 'dog', beagle: 'dog', poodle: 'dog', bulldog: 'dog', pony: 'horse', foal: 'horse', calf: 'cow', lamb: 'sheep', piglet: 'pig', duckling: 'duck', gander: 'goose', geese: 'goose', alligator: 'crocodile', gator: 'crocodile', bumblebee: 'bee', honeybee: 'bee', ladybird: 'ladybug', mice: 'mouse', fishes: 'fish', goldfish: 'fish', catfish: 'fish', trout: 'fish', salmon: 'fish', orca: 'whale', reindeer: 'deer', moose: 'deer', ape: 'monkey', gorilla: 'monkey', chimp: 'monkey' };
  const STAMP_WORDS = { '🐶':'dog','🐱':'cat','🐰':'rabbit','🐻':'bear','🐼':'panda','🐨':'koala','🦊':'fox','🐯':'tiger','🦁':'lion','🐮':'cow','🐷':'pig','🐸':'frog','🐵':'monkey','🐔':'chicken','🐥':'chick','🐣':'chick','🦉':'owl','🐧':'penguin','🦒':'giraffe','🐘':'elephant','🦓':'zebra','🦔':'hedgehog','🐿️':'squirrel','🐢':'turtle','🦄':'unicorn','🐠':'fish','🐟':'fish','🐡':'fish','🐬':'dolphin','🐳':'whale','🦈':'shark','🐙':'octopus','🦀':'crab','🦭':'seal','🦋':'butterfly','🐝':'bee','🐞':'ladybug','🐌':'snail','🐜':'ant','🦕':'dinosaur','🦖':'dinosaur','🐊':'crocodile','🐄':'cow','🐖':'pig','🐑':'sheep','🐐':'goat','🐓':'rooster','🦆':'duck','🐴':'horse','🐇':'rabbit','🐕':'dog','🐈':'cat','🐒':'monkey','🦜':'parrot','🐍':'snake','🦛':'hippo','🦩':'flamingo','🍓':'strawberry','🍒':'cherry','🍎':'apple','🍌':'banana','🍉':'watermelon','🍇':'grapes','🍑':'peach','🍍':'pineapple','🥕':'carrot','🌽':'corn','🍦':'ice cream','🍩':'donut','🍪':'cookie','🧁':'cupcake','🍰':'cake','🍕':'pizza','🌸':'flower','🌻':'sunflower','🌷':'tulip','🌹':'rose','🍄':'mushroom','🌳':'tree','☀️':'sun','🌙':'moon','⭐':'star','🌈':'rainbow','❄️':'snowflake','⛄':'snowman','☁️':'cloud','🚀':'rocket','🚗':'car','🚌':'bus','🚒':'fire truck','🚂':'train','✈️':'airplane','🚁':'helicopter','⛵':'boat','🚲':'bike','🎈':'balloon','🎁':'present','🎂':'birthday cake','👑':'crown','💖':'heart','🧸':'teddy bear','🪁':'kite','⚽':'ball','🎸':'guitar','🥁':'drum','🎹':'piano' };
  function animalFor(page) {
    if (!page || !page.title) return null;
    const words = page.title.toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/[\s-]+/).filter(Boolean);
    for (let i = words.length - 1; i >= 0; i--) { let w = words[i]; if (SYN[w]) w = SYN[w]; if (!ANIMALS[w] && w.endsWith('s') && ANIMALS[w.slice(0, -1)]) w = w.slice(0, -1); if (ANIMALS[w]) return w; }
    return null;
  }

  // What Iro says and shows when a page opens. Returns true if it said something.
  function learnAbout(page) {
    if (page.learn === 'letter') {
      const w = page.word.toLowerCase();
      showWord(page.word, `${page.letter} is for ${w}`, page.emoji, null);
      say([`${page.letter}.`, `${page.letter} is for ${w}.`, ...spellParts(w), `${cap(w)}!`]);
      lastSay = [`${page.letter} is for ${w}.`, ...spellParts(w), `${cap(w)}!`];
      return true;
    }
    if (page.learn === 'number') {
      const count = Array.from({ length: page.number }, (_, i) => String(i + 1));
      showWord(String(page.number), `Count the ${page.shape}: ${count.join(', ')}`, '', null);
      say([`${cap(page.word)}!`, `Let's count the ${page.shape}.`, ...count.map(c => c + '.'), `${cap(page.word)}!`]);
      lastSay = [`${cap(page.word)}!`, ...count.map(c => c + '.')];
      return true;
    }
    const a = animalFor(page);
    if (a) {
      const [sound, fact] = ANIMALS[a];
      showWord(a, `${cap(a)}s say “${sound}”. ${fact}`, '', null);
      lastSay = [`${cap(a)}!`, `A ${a} says ${sound}.`, fact, ...(a.length <= 6 ? [`Let's spell it!`, ...spellParts(a)] : [])];
      say(lastSay);
      return true;
    }
    return false;
  }

  // Color game: Iro lights up a part and asks for a color. Five rounds.
  let game = null;
  function startGame() {
    if (!state.regions || !state.pageId) { cheer('Pick a coloring page first!'); return; }
    game = { round: 0, rounds: 5 }; selectTool('fill', false); state.fillStyle = 'solid';
    document.body.classList.add('is-playing'); nextRound();
  }
  function stopGame(silent) {
    if (!game) return; game = null; document.body.classList.remove('is-playing');
    const h = document.getElementById('hintCanvas'); if (h) h.getContext('2d').clearRect(0, 0, h.width, h.height);
  }
  function nextRound() {
    const R = state.regions; if (!game || !R) return;
    const total = R.colorable.reduce((n, L) => n + R.info[L].count, 0);
    let pool = R.colorable.filter(L => R.info[L].count >= total * .02 && L !== game.L);
    const blank = pool.filter(L => { const s = R.info[L].seed, x = s % R.W, y = (s - x) / R.W; return ctx.getImageData(x, y, 1, 1).data[3] < 20; });
    if (blank.length) pool = blank;
    if (!pool.length) { finishGame(); return; }
    const names = [...new Set(palettes[state.paletteIndex].colors.map(colorName))].filter(n => !['white', 'gray', 'black'].includes(n));
    game.L = pool[Math.floor(Math.random() * pool.length)];
    const fresh = names.filter(n => n !== game.want);
    game.want = (fresh.length ? fresh : names)[Math.floor(Math.random() * (fresh.length || names.length))] || 'red';
    drawHint(game.L, palettes[state.paletteIndex].colors.find(c => colorName(c) === game.want));
    showWord(game.want, `Color the glowing part ${game.want}!`, '🎯', null);
    lastSay = [`Can you color the glowing part ${game.want}?`];
    say(lastSay);
  }
  function drawHint(L, hex) {
    const R = state.regions, h = document.getElementById('hintCanvas'); if (!R || !h) return;
    h.width = R.W; h.height = R.H; const c = h.getContext('2d'), r = R.info[L], w = r.x1 - r.x0 + 1, hh = r.y1 - r.y0 + 1, img = c.createImageData(w, hh), rgb = hexToRgba(hex || '#7b5cf0');
    for (let y = 0; y < hh; y++) { const row = (r.y0 + y) * R.W + r.x0; for (let x = 0; x < w; x++) if (R.labels[row + x] === L) { const k = (y * w + x) * 4; img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 150; } }
    c.clearRect(0, 0, h.width, h.height); c.putImageData(img, r.x0, r.y0);
  }
  function gameFilled(L, hex) {
    if (!game || L !== game.L) return;
    const got = colorName(hex);
    if (got === game.want) { buddyMood('party');
      game.round++; const h = document.getElementById('hintCanvas'); h.getContext('2d').clearRect(0, 0, h.width, h.height);
      celebrate(12); playSound('magic'); haptic([15, 30, 15]);
            say('Yes! That is ' + game.want + '.');
      if (game.round >= game.rounds) setTimeout(finishGame, 1500); else setTimeout(nextRound, 1800);
    } else {
      const msg = `That's ${got}. Can you find ${game.want}?`; buddyMood('think');
      showWord(game.want, msg, '🎯', null); lastSay = [`That's ${got}.`, `Can you find ${game.want}?`]; say(lastSay);
    }
  }
  function finishGame() { if (!game) return; stopGame(true); celebrate(30); }

  function bindLearn() {
    document.getElementById('talkToggle')?.addEventListener('click', () => { toggleSetting('talk'); if (state.settings.talk) say('Hi! I can talk!'); else stopSpeech(); });
    document.getElementById('wordSay')?.addEventListener('click', e => { e.stopPropagation(); if (lastSay) say(lastSay); else { const w = document.querySelector('.wc-word')?.textContent || ''; say([...spellParts(w), cap(w.toLowerCase()) + '!']); } });
    document.getElementById('gameButton')?.addEventListener('click', () => { if (game) stopGame(); else startGame(); });
    updateSettingsUI();
  }

  // ---- Iro, the art buddy ------------------------------------------------------
  // The supplied mascot art, never redrawn: it comes alive through movement only
  // (breathing, hops, wiggles, leaning toward the finger, sleeping) plus a small
  // speech bubble and little sparkles. Small, gentle, and out of the way.
  const buddy = () => document.getElementById('buddy');
  const buddyOn = () => state.settings.buddy !== false && !!buddy();
  let buddyBubbleTimer = 0, buddyMoodTimer = 0, buddyIdleTimer = 0, lastRemark = 0, tipIndex = 0, holdTimer = 0, asleep = false;
  function buddyMood(mood, ms) {
    const b = buddy(); if (!b || !buddyOn()) return;
    if (b.classList.contains('is-away') && !['party', 'think', 'pet'].includes(mood)) return; // small reactions don't call Iro in
    showBuddy();
    b.classList.remove('m-hop', 'm-party', 'm-nod', 'm-think', 'm-wiggle', 'm-happy', 'm-pet');
    void b.offsetWidth; b.classList.add('m-' + mood);
    clearTimeout(buddyMoodTimer); buddyMoodTimer = setTimeout(() => b.classList.remove('m-' + mood), ms || (mood === 'party' ? 1600 : 900));
    if (mood === 'party') buddyFx(['✨', '⭐', '💖', '✨', '🎉'], 7);
    if (mood === 'happy' || mood === 'hop') buddyFx(['✨'], 2);
    if (mood === 'pet') buddyFx(['💖', '💗', '💕'], 5);
    if (mood === 'think') buddyFx(['❔'], 1);
  }
  function buddyFx(icons, n) {
    const fx = document.getElementById('buddyFx'); if (!fx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.textContent = icons[i % icons.length]; e.style.setProperty('--x', `${Math.round((Math.random() - .3) * 70)}px`); e.style.setProperty('--d', `${(i * .07).toFixed(2)}s`); fx.appendChild(e); setTimeout(() => e.remove(), 1500); }
  }
  function buddySay(text, mood) {
    const b = buddy(), bubble = document.getElementById('buddyBubble'); if (!b || !bubble || !buddyOn()) return;
    showBuddy(Math.max(4200, text.length * 90 + 1800));
    bubble.textContent = text; bubble.hidden = false; bubble.classList.remove('is-visible'); void bubble.offsetWidth; bubble.classList.add('is-visible');
    clearTimeout(buddyBubbleTimer); buddyBubbleTimer = setTimeout(() => { bubble.classList.remove('is-visible'); setTimeout(() => { bubble.hidden = true; }, 250); }, Math.max(2600, text.length * 75));
    if (mood) buddyMood(mood);
  }
  function buddyTalking(on) { const b = buddy(); if (!b || b.classList.contains('is-away')) return; b.classList.toggle('is-talking', !!on && buddyOn()); if (on) showBuddy(); else hideBuddySoon(2200); } // only animates if Iro is already out
  let awayTimer = 0;
  function showBuddy(ms = 3500) { const b = buddy(); if (!b || !buddyOn()) return; b.classList.remove('is-away'); hideBuddySoon(ms); }
  function hideBuddySoon(ms) { clearTimeout(awayTimer); awayTimer = setTimeout(() => { if (buddy()?.classList.contains('is-talking')) return hideBuddySoon(1500); buddy()?.classList.add('is-away'); }, ms); }
  // A comment only now and then, so Iro never nags.

  function buddyReact(kind) { if (buddyOn()) buddyMood(kind === 'undo' ? 'wiggle' : kind === 'clear' ? 'hop' : 'happy'); } // moves only, no comments

  // Context tips when Iro is tapped: helpful, never bossy.
  function buddyTip() {
    const tips = [];
    if (game) tips.push(`Find the glowing part and color it ${game.want}!`);
    if (state.pageId) tips.push('Tap a shape with the paint bucket to fill it.', 'Try the 🎯 game! I’ll ask you for colors.', 'Brushes stay inside the lines on coloring pages.');
    else tips.push('Tap the book to find coloring pages!', 'Try the rainbow brush!', 'Stamps are fun! Tap the star.');
    if (state.tool === 'fill') tips.push('Try stripes or dots on the paint bucket!');
    if (state.tool === 'stamp') tips.push('Tap anywhere to stamp!');
    const t = tips[tipIndex++ % tips.length]; buddySay(t, 'hop'); say(t);
  }
  function wakeBuddy(quiet) {
    if (!asleep) return; asleep = false; buddy()?.classList.remove('is-asleep');
    if (!quiet) buddyMood('hop');
  }
  function sleepBuddy() { if (!buddyOn() || state.drawing || game) { wakeBuddy(true); return; } asleep = true; buddy()?.classList.add('is-asleep'); }
  function buddyNoticeDraw(event) {
    const b = buddy(); if (!b || !buddyOn()) return;
    wakeBuddy(true);
    if (b.classList.contains('is-away')) return;
    const r = b.getBoundingClientRect(), dx = event.clientX - (r.left + r.width / 2), dy = event.clientY - (r.top + r.height / 2);
    b.style.setProperty('--lean', `${Math.max(-10, Math.min(10, dx / 30)).toFixed(1)}deg`);
    b.classList.toggle('is-near', Math.hypot(dx, dy) < 140);
    document.body.classList.add('is-drawing-now');
  }
  function buddyDrawEnd() { document.body.classList.remove('is-drawing-now'); buddy()?.classList.remove('is-near'); state.strokeCount = (state.strokeCount || 0) + 1; if (state.strokeCount % 6 === 0) buddyReact('stroke'); }
  function bindBuddy() {
    const b = buddy(); if (!b) return;
    document.getElementById('buddyToggle')?.addEventListener('click', () => { state.settings.buddy = state.settings.buddy === false; updateSettingsUI(); savePreferences(); if (buddyOn()) buddyMood('party'); });
    let held = false;
    b.addEventListener('pointerdown', e => { e.preventDefault(); held = false; holdTimer = setTimeout(() => { held = true; buddyMood('pet', 1400); haptic([10, 30, 10]); }, 550); });
    const end = () => { clearTimeout(holdTimer); };
    b.addEventListener('pointerup', () => { end(); if (!held) { if (asleep) wakeBuddy(); else buddyTip(); } });
    b.addEventListener('pointerleave', end); b.addEventListener('pointercancel', end);
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); buddyTip(); } });
    ['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, e => { if (!b.contains(e.target)) wakeBuddy(true); }, { passive: true }));
    setTimeout(() => { const t = 'Hi! Let’s make something!'; if (buddyOn()) buddySay(t, 'hop'); say(t); }, 1100);
  }

  initialize();
})();
