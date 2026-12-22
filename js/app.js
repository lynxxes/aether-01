// ============================================================================
// AETHER-01 // GAME BOY × AA-2400 × FOLIO-01 LIVE 50-STATION RADIO CONTROLLER
// ============================================================================

import {
  CHASSIS_THEMES,
  LCD_THEMES,
  REALM_BANKS,
  TIMER_STEPS,
  STATIONS
} from './presets.js';
import {
  AetherStationEngine,
  filterPercentToHz,
  formatHz
} from './audio-engine.js';

const STORAGE_KEY = 'aether01_radio50_v3';
const ODO_DIGIT_PX = 16;
const WARMTH_STEPS = [
  { offset: -20, label: 'DARK (-20)' },
  { offset: -10, label: 'WARM (-10)' },
  { offset: 0,   label: 'NORMAL (0)' },
  { offset: 10,  label: 'CRISP (+10)' },
  { offset: 20,  label: 'OPEN (+20)' }
];

const audio = new AetherStationEngine();

// ============================================================================
// APPLICATION STATE
// ============================================================================
function createDefaultState() {
  return {
    chassis: 'obsidian',
    lcd: 'sage-lcd',
    stationIndex: 0, // 0..49 (STN 001..050)
    warmthOffset: 0,
    quality: 'studio',
    uiClicks: true,
    favorites: [1, 2, 10, 19] // Pre-seeded iconic realms: Keeping Watch, By The Hearth, City Lo-Fi, City 8-Bit
  };
}

function loadState() {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    return {
      ...def,
      ...p,
      chassis: CHASSIS_THEMES.some((t) => t.id === p.chassis) ? p.chassis : def.chassis,
      lcd: LCD_THEMES.some((t) => t.id === p.lcd) ? p.lcd : def.lcd,
      stationIndex: Math.max(0, Math.min(STATIONS.length - 1, Number(p.stationIndex) || 0)),
      favorites: Array.isArray(p.favorites) ? p.favorites : def.favorites
    };
  } catch (_) {
    return def;
  }
}

let state = loadState();
let sysOpen = false;
let timerStepIdx = 0;
let timerRemainingSec = 0;
let timerInterval = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function currentStation() {
  return STATIONS[state.stationIndex] || STATIONS[0];
}

// ============================================================================
// DOM REFERENCES
// ============================================================================
const $ = (id) => document.getElementById(id);

const dom = {
  html: document.documentElement,
  metaTheme: $('meta-theme-color'),
  ledPwr: $('led-pwr'),
  sigBars: $('sig-bars'),

  // LCD Live View
  lcdViewLive: $('lcd-view-live'),
  lcdViewSys: $('lcd-view-sys'),
  lcdStnNum: $('lcd-stn-num'),
  lcdPatch: $('lcd-patch'),
  lcdFavStar: $('lcd-fav-star'),
  lcdLivePill: $('lcd-live-pill'),
  lcdScene: $('lcd-scene'),
  lcdScope: $('lcd-scope'),
  lcdStyleBadge: $('lcd-style-badge'),
  lcdSleep: $('lcd-sleep'),
  lcdTunerCursor: $('lcd-tuner-cursor'),
  lcdSyncStatus: $('lcd-sync-status'),
  lcdComboMini: $('lcd-combo-mini'),
  lcdBankSpans: Array.from(document.querySelectorAll('[data-lcd-bank]')),

  // In-LCD SYS OS
  btnSys: $('btn-sys'),
  btnSysClose: $('btn-sys-close'),
  sysTabs: Array.from(document.querySelectorAll('[data-sys-tab]')),
  sysPanes: {
    chassis: $('sys-pane-chassis'),
    screen: $('sys-pane-screen'),
    audio: $('sys-pane-audio'),
    fav: $('sys-pane-fav')
  },
  chassisGrid: $('chassis-grid'),
  lcdGrid: $('lcd-grid'),
  rowWarmth: $('row-warmth'),
  valWarmth: $('val-warmth'),
  rowDspQuality: $('row-dsp-quality'),
  valDspQuality: $('val-dsp-quality'),
  rowUiClicks: $('row-ui-clicks'),
  valUiClicks: $('val-ui-clicks'),
  rowResetAll: $('row-reset-all'),
  sysFavList: $('sys-fav-list'),
  sysToast: $('sys-toast'),

  // Zone 3: 6 Realm Bank Pads + Vertical Scan Roller
  realmPads: Array.from(document.querySelectorAll('.realm-pad')),
  scanRoller: $('scan-roller'),
  scanNeedle: $('scan-needle'),
  scanCurNum: $('scan-cur-num'),

  // Zone 4: Game Boy D-Pad + Rotary Tuner + B/A Buttons
  btnDpadUp: $('btn-dpad-up'),
  btnDpadDown: $('btn-dpad-down'),
  btnDpadLeft: $('btn-dpad-left'),
  btnDpadRight: $('btn-dpad-right'),
  dial: $('station-dial'),
  dialCap: $('dial-cap'),
  btnDialOk: $('btn-dial-ok'),
  dialOkLabel: $('dial-ok-label'),
  btnGbB: $('btn-gb-b'),
  btnGbA: $('btn-gb-a'),

  // Zone 5: Transport & Odometer
  btnPlay: $('btn-play'),
  playIcon: $('play-icon'),
  playLabel: $('play-label'),
  btnTimer: $('btn-timer'),
  odometer: $('timer-odometer'),
  odoDrums: [$('odo-m1'), $('odo-m2'), $('odo-s1'), $('odo-s2')]
};

// ============================================================================
// MECHANICAL ROLLING ODOMETER
// ============================================================================
function initOdometer() {
  for (const drum of dom.odoDrums) {
    const strip = drum.querySelector('.odo-strip');
    strip.innerHTML = '';
    for (let d = 0; d <= 9; d++) {
      const cell = document.createElement('div');
      cell.className = 'odo-digit';
      cell.textContent = String(d);
      strip.appendChild(cell);
    }
  }
  renderOdometer(0);
}

function renderOdometer(totalSec) {
  const clamped = Math.max(0, Math.min(5999, Math.floor(totalSec)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  [Math.floor(mins / 10), mins % 10, Math.floor(secs / 10), secs % 10].forEach((d, idx) => {
    dom.odoDrums[idx].querySelector('.odo-strip').style.transform = `translateY(-${d * ODO_DIGIT_PX}px)`;
  });

  if (clamped > 0) {
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    dom.lcdSleep.textContent = clamped <= 60 && audio.isPlaying ? `FADE ${mm}:${ss}` : `SLP ${mm}:${ss}`;
    dom.odometer.classList.toggle('running', audio.isPlaying);
  } else {
    dom.lcdSleep.textContent = 'SLP: OFF';
    dom.odometer.classList.remove('running');
  }
}

function cycleSleepTimer() {
  audio.playUiClick('ratchet');
  timerStepIdx = (timerStepIdx + 1) % TIMER_STEPS.length;
  timerRemainingSec = TIMER_STEPS[timerStepIdx] * 60;
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  audio.setSleepFadeRatio(1.0);
  renderOdometer(timerRemainingSec);
  if (timerRemainingSec > 0) {
    timerInterval = setInterval(tickSleepTimer, 1000);
  }
}

function tickSleepTimer() {
  if (!audio.isPlaying) { dom.odometer.classList.remove('running'); return; }
  if (timerRemainingSec <= 0) return;
  timerRemainingSec -= 1;
  if (timerRemainingSec <= 60) audio.setSleepFadeRatio(timerRemainingSec / 60);
  renderOdometer(timerRemainingSec);
  if (timerRemainingSec <= 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerStepIdx = 0;
    audio.pause();
    syncTransportUI();
    dom.lcdSleep.textContent = 'SLP: DONE';
    setTimeout(() => { if (timerRemainingSec === 0) dom.lcdSleep.textContent = 'SLP: OFF'; }, 3500);
  }
}

// ============================================================================
// 12 CHASSIS × 12 LCD THEMES (144 HARDWARE COMBOS)
// ============================================================================
function applyHardwareThemes() {
  const chMeta = CHASSIS_THEMES.find((t) => t.id === state.chassis) || CHASSIS_THEMES[0];
  const lcdMeta = LCD_THEMES.find((t) => t.id === state.lcd) || LCD_THEMES[0];
  dom.html.setAttribute('data-chassis', chMeta.id);
  dom.html.setAttribute('data-lcd', lcdMeta.id);
  dom.metaTheme.setAttribute('content', chMeta.metaColor);
  dom.lcdComboMini.textContent = `${chMeta.name} · ${lcdMeta.name}`;

  dom.chassisGrid.querySelectorAll('.lcd-swatch-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.chassisId === chMeta.id);
  });
  dom.lcdGrid.querySelectorAll('.lcd-swatch-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.lcdId === lcdMeta.id);
  });
}

function buildThemeGrids() {
  dom.chassisGrid.innerHTML = '';
  CHASSIS_THEMES.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lcd-swatch-btn';
    btn.dataset.chassisId = t.id;
    btn.title = `${t.name} — ${t.sub}`;
    btn.innerHTML = `<span class="swatch-chip" style="background:${t.swatch}"></span><span>${t.name}</span>`;
    btn.addEventListener('click', () => {
      audio.playUiClick('click');
      state.chassis = t.id;
      applyHardwareThemes();
      saveState();
      showToast(`CHASSIS: ${t.name}`);
    });
    dom.chassisGrid.appendChild(btn);
  });

  dom.lcdGrid.innerHTML = '';
  LCD_THEMES.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lcd-swatch-btn';
    btn.dataset.lcdId = t.id;
    btn.title = `${t.name} — ${t.sub}`;
    btn.innerHTML = `<span class="swatch-chip" style="background:${t.swatch};box-shadow:inset 0 0 0 2px ${t.fg}"></span><span>${t.name}</span>`;
    btn.addEventListener('click', () => {
      audio.playUiClick('click');
      state.lcd = t.id;
      applyHardwareThemes();
      saveState();
      showToast(`SCREEN: ${t.name}`);
    });
    dom.lcdGrid.appendChild(btn);
  });
}

function shuffleHardwareCombo() {
  audio.playUiClick('ratchet');
  state.chassis = CHASSIS_THEMES[Math.floor(Math.random() * CHASSIS_THEMES.length)].id;
  state.lcd = LCD_THEMES[Math.floor(Math.random() * LCD_THEMES.length)].id;
  applyHardwareThemes();
  saveState();
  showToast(`COMBO: ${state.chassis.toUpperCase()} + ${state.lcd.toUpperCase()}`);
}

// ============================================================================
// STATION TUNING & UI RENDERING
// ============================================================================
function tuneToIndex(idx, playSound = true) {
  const len = STATIONS.length;
  const next = ((idx % len) + len) % len;
  const changed = next !== state.stationIndex;
  state.stationIndex = next;
  const stn = currentStation();

  if (playSound && changed) audio.playUiClick('ratchet');
  audio.tuneStation(stn);
  renderStationUI();
  saveState();
  updateMediaSession();
}

function renderStationUI() {
  const stn = currentStation();
  const norm = state.stationIndex / (STATIONS.length - 1); // 0..1

  dom.lcdStnNum.textContent = `STN ${stn.code}`;
  dom.lcdPatch.textContent = stn.name;
  dom.lcdScene.textContent = stn.scene;

  const isFav = state.favorites.includes(stn.num);
  dom.lcdFavStar.hidden = !isFav;
  dom.dialOkLabel.textContent = isFav ? '★' : 'OK';

  // Music / Ambience style badge
  if (stn.music) {
    const styleLabel = stn.music.style === 'chiptune' ? '8-BIT' : stn.music.style.toUpperCase();
    const modeLabel = stn.music.mode === 'min' ? 'MIN' : 'MAJ';
    const bpm = audio.getEstimatedBpm(stn);
    dom.lcdStyleBadge.textContent = bpm > 0
      ? `${styleLabel} · ${stn.music.key} ${modeLabel}`
      : `${styleLabel} · DRONE`;
  } else {
    dom.lcdStyleBadge.textContent = 'PURE AMBIENCE';
  }

  // 50-Station LCD Tuner Scale Cursor
  dom.lcdTunerCursor.style.left = `${norm * 100}%`;

  // Vertical SCAN/TUNE Roller Needle & Readout
  dom.scanRoller.setAttribute('aria-valuenow', String(stn.num));
  dom.scanNeedle.style.top = `${4 + norm * 92}%`;
  dom.scanCurNum.textContent = stn.code;

  // Central Rotary Dial Angle (-135deg..+135deg across 50 stations)
  dom.dial.setAttribute('aria-valuenow', String(stn.num));
  dom.dialCap.style.transform = `rotate(${-135 + norm * 270}deg)`;

  // 6 Realm Bank Pads + LCD Bank Strip
  dom.realmPads.forEach((pad) => {
    const isSel = pad.dataset.bank === stn.bank;
    pad.classList.toggle('active', isSel);
    pad.setAttribute('aria-checked', String(isSel));
  });
  dom.lcdBankSpans.forEach((sp) => {
    sp.classList.toggle('active', sp.dataset.lcdBank === stn.bank);
  });

  renderSyncTelemetry();
}

function renderSyncTelemetry() {
  const { barIdx, utcStr } = audio.getSyncTelemetry();
  const st = audio.isPlaying ? 'LIVE' : 'SYNC';
  const hz = formatHz(filterPercentToHz(audio.getEffectiveWarmth()));
  dom.lcdSyncStatus.textContent = `${st}: ${utcStr} · B${barIdx % 10000} · ${hz}`;
}

function syncTransportUI() {
  const playing = audio.isPlaying;
  dom.btnPlay.setAttribute('aria-pressed', String(playing));
  dom.playIcon.textContent = playing ? '❚❚' : '▶';
  dom.playLabel.textContent = playing ? 'LIVE PAUSE' : 'LIVE PLAY / PAUSE';
  dom.lcdLivePill.textContent = playing ? '● ON AIR' : '● STANDBY';
  dom.ledPwr.classList.toggle('on', playing);
  dom.ledPwr.classList.toggle('standby', !playing);
  dom.sigBars.classList.toggle('live', playing);
  dom.odometer.classList.toggle('running', playing && timerRemainingSec > 0);
  renderSyncTelemetry();
  updateMediaSession();
}

// ============================================================================
// IN-LCD SYS OS (CHASSIS / SCREEN / AUDIO / FAVORITES)
// ============================================================================
function showToast(msg) {
  dom.sysToast.textContent = msg;
  clearTimeout(showToast._tid);
  showToast._tid = setTimeout(() => {
    dom.sysToast.textContent = '12×12 = 144 HARDWARE COMBOS';
  }, 2400);
}

function setSysOpen(open, tabName) {
  sysOpen = Boolean(open);
  dom.btnSys.setAttribute('aria-pressed', String(sysOpen));
  dom.lcdViewLive.hidden = sysOpen;
  dom.lcdViewSys.hidden = !sysOpen;
  if (sysOpen) {
    if (tabName) switchSysTab(tabName);
    renderSysControls();
  }
}

function switchSysTab(tabName) {
  dom.sysTabs.forEach((btn) => {
    const isSel = btn.dataset.sysTab === tabName;
    btn.classList.toggle('active', isSel);
    btn.setAttribute('aria-selected', String(isSel));
  });
  Object.entries(dom.sysPanes).forEach(([k, pane]) => {
    pane.hidden = k !== tabName;
  });
}

function renderSysControls() {
  const wStep = WARMTH_STEPS.find((w) => w.offset === state.warmthOffset) || WARMTH_STEPS[2];
  dom.valWarmth.textContent = wStep.label;
  dom.valDspQuality.textContent = state.quality === 'eco' ? 'ECO DSP' : 'STUDIO 48K';
  dom.valUiClicks.textContent = state.uiClicks ? 'ON' : 'OFF';

  dom.sysFavList.innerHTML = '';
  if (!state.favorites.length) {
    const empty = document.createElement('span');
    empty.style.fontSize = '8px';
    empty.style.opacity = '0.7';
    empty.textContent = 'PRESS DIAL "OK" TO BOOKMARK FAVORITE STATIONS';
    dom.sysFavList.appendChild(empty);
    return;
  }

  state.favorites.forEach((stnNum) => {
    const stn = STATIONS.find((s) => s.num === stnNum);
    if (!stn) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lcd-fav-btn';
    btn.textContent = `★ ${stn.code} ${stn.name}`;
    btn.addEventListener('click', () => {
      audio.playUiClick('click');
      tuneToIndex(stn.num - 1, false);
      setSysOpen(false);
    });
    dom.sysFavList.appendChild(btn);
  });
}

function toggleFavoriteCurrent() {
  audio.playUiClick('click');
  const num = currentStation().num;
  const idx = state.favorites.indexOf(num);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    showToast(`REMOVED ★ STN ${currentStation().code}`);
  } else {
    state.favorites.push(num);
    state.favorites.sort((a, b) => a - b);
    showToast(`SAVED ★ STN ${currentStation().code}`);
  }
  renderStationUI();
  renderSysControls();
  saveState();
}

// ============================================================================
// HARDWARE CONTROL BINDINGS
// ============================================================================
function bindControls() {
  // 1. 6 Realm Bank Pads
  dom.realmPads.forEach((pad) => {
    pad.addEventListener('click', () => {
      audio.ensureContext();
      audio.playUiClick('click');
      const bank = REALM_BANKS.find((b) => b.id === pad.dataset.bank);
      if (!bank) return;
      const cur = state.stationIndex;
      if (cur >= bank.start && cur <= bank.end) {
        // Already in this realm bank: cycle to next station within the bank!
        const nextInBank = cur < bank.end ? cur + 1 : bank.start;
        tuneToIndex(nextInBank, false);
      } else {
        tuneToIndex(bank.start, false);
      }
    });
  });

  // 2. AA-2400 Vertical SCAN / TUNE Ribbed Roller (scrubs 001..050)
  const updateFromScanY = (clientY) => {
    const rect = dom.scanRoller.getBoundingClientRect();
    const norm = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const idx = Math.round(norm * (STATIONS.length - 1));
    if (idx !== state.stationIndex) tuneToIndex(idx, true);
  };

  dom.scanRoller.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dom.scanRoller.setPointerCapture(e.pointerId);
    audio.ensureContext();
    updateFromScanY(e.clientY);
  });
  dom.scanRoller.addEventListener('pointermove', (e) => {
    if (dom.scanRoller.hasPointerCapture(e.pointerId)) updateFromScanY(e.clientY);
  });
  dom.scanRoller.addEventListener('wheel', (e) => {
    e.preventDefault();
    tuneToIndex(state.stationIndex + (e.deltaY > 0 ? 1 : -1), true);
  }, { passive: false });

  // 3. Game Boy Molded Cross D-Pad
  dom.btnDpadUp.addEventListener('click', () => {
    audio.ensureContext();
    tuneToIndex(state.stationIndex - 1, true);
  });
  dom.btnDpadDown.addEventListener('click', () => {
    audio.ensureContext();
    tuneToIndex(state.stationIndex + 1, true);
  });
  dom.btnDpadLeft.addEventListener('click', () => {
    audio.ensureContext();
    audio.playUiClick('click');
    const curBankIdx = REALM_BANKS.findIndex((b) => b.id === currentStation().bank);
    const prevBank = REALM_BANKS[(curBankIdx - 1 + REALM_BANKS.length) % REALM_BANKS.length];
    tuneToIndex(prevBank.start, false);
  });
  dom.btnDpadRight.addEventListener('click', () => {
    audio.ensureContext();
    audio.playUiClick('click');
    const curBankIdx = REALM_BANKS.findIndex((b) => b.id === currentStation().bank);
    const nextBank = REALM_BANKS[(curBankIdx + 1) % REALM_BANKS.length];
    tuneToIndex(nextBank.start, false);
  });

  // 4. AA-2400 Knurled Rotary Station Tuner Dial
  let startY = 0;
  let startX = 0;
  let startIdx = state.stationIndex;

  dom.dial.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#btn-dial-ok')) return;
    e.preventDefault();
    dom.dial.setPointerCapture(e.pointerId);
    audio.ensureContext();
    startY = e.clientY;
    startX = e.clientX;
    startIdx = state.stationIndex;
  });
  dom.dial.addEventListener('pointermove', (e) => {
    if (!dom.dial.hasPointerCapture(e.pointerId)) return;
    const delta = ((startY - e.clientY) + (e.clientX - startX) * 0.8) / 8;
    const target = Math.max(0, Math.min(STATIONS.length - 1, Math.round(startIdx + delta)));
    if (target !== state.stationIndex) tuneToIndex(target, true);
  });
  dom.dial.addEventListener('wheel', (e) => {
    e.preventDefault();
    tuneToIndex(state.stationIndex + (e.deltaY > 0 ? 1 : -1), true);
  }, { passive: false });

  dom.btnDialOk.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.ensureContext();
    toggleFavoriteCurrent();
  });

  // 5. Game Boy Tilted B (Random Station) & A (Shuffle 144 Combo)
  dom.btnGbB.addEventListener('click', () => {
    audio.ensureContext();
    let rnd = Math.floor(Math.random() * STATIONS.length);
    if (rnd === state.stationIndex) rnd = (rnd + 1) % STATIONS.length;
    tuneToIndex(rnd, true);
  });

  dom.btnGbA.addEventListener('click', () => {
    audio.ensureContext();
    shuffleHardwareCombo();
  });

  // 6. Bottom Transport Bar (Live Play/Pause & Sleep Timer Odometer)
  dom.btnPlay.addEventListener('click', async () => {
    audio.ensureContext();
    audio.playUiClick('click');
    await audio.togglePlay();
    syncTransportUI();
  });

  dom.btnTimer.addEventListener('click', () => {
    cycleSleepTimer();
  });

  // 7. In-LCD SYS OS
  dom.btnSys.addEventListener('click', () => {
    audio.playUiClick('click');
    setSysOpen(!sysOpen);
  });
  dom.btnSysClose.addEventListener('click', () => {
    audio.playUiClick('click');
    setSysOpen(false);
  });
  dom.sysTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.playUiClick('click');
      switchSysTab(tab.dataset.sysTab);
    });
  });

  dom.rowWarmth.addEventListener('click', () => {
    audio.playUiClick('ratchet');
    const idx = WARMTH_STEPS.findIndex((w) => w.offset === state.warmthOffset);
    const next = WARMTH_STEPS[(idx + 1) % WARMTH_STEPS.length];
    state.warmthOffset = next.offset;
    audio.setWarmthOffset(state.warmthOffset);
    renderSysControls();
    renderSyncTelemetry();
    saveState();
    showToast(`TONE: ${next.label}`);
  });

  dom.rowDspQuality.addEventListener('click', () => {
    audio.playUiClick('click');
    state.quality = state.quality === 'studio' ? 'eco' : 'studio';
    audio.setQuality(state.quality);
    renderSysControls();
    saveState();
    showToast(`DSP: ${state.quality.toUpperCase()}`);
  });

  dom.rowUiClicks.addEventListener('click', () => {
    state.uiClicks = !state.uiClicks;
    audio.uiClicksEnabled = state.uiClicks;
    if (state.uiClicks) audio.playUiClick('click');
    renderSysControls();
    saveState();
    showToast(`CLICKS: ${state.uiClicks ? 'ON' : 'OFF'}`);
  });

  dom.rowResetAll.addEventListener('click', () => {
    audio.playUiClick('ratchet');
    state = createDefaultState();
    audio.uiClicksEnabled = state.uiClicks;
    audio.setQuality(state.quality);
    audio.setWarmthOffset(state.warmthOffset);
    audio.tuneStation(currentStation());
    applyHardwareThemes();
    renderStationUI();
    renderSysControls();
    saveState();
    showToast('FACTORY DEFAULTS RESTORED');
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'Escape' && sysOpen) { setSysOpen(false); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); tuneToIndex(state.stationIndex - 1, true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); tuneToIndex(state.stationIndex + 1, true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); dom.btnDpadLeft.click(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); dom.btnDpadRight.click(); }
    else if (e.key === ' ') { e.preventDefault(); dom.btnPlay.click(); }
  });
}

// ============================================================================
// LIVE DOT-MATRIX LCD OSCILLOSCOPE + UTC SYNC TICKER
// ============================================================================
function startScopeAndClock() {
  const canvas = dom.lcdScope;
  const ctx2d = canvas.getContext('2d');
  const buf = new Uint8Array(128);
  let phase = 0;

  setInterval(() => {
    if (!sysOpen) renderSyncTelemetry();
  }, 1000);

  const draw = () => {
    if (!sysOpen) {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      const st = getComputedStyle(document.documentElement);
      const fg = st.getPropertyValue('--lcd-fg').trim() || '#1b2214';
      const fd = st.getPropertyValue('--lcd-fg-dim').trim() || 'rgba(27,34,20,0.45)';

      ctx2d.strokeStyle = fd;
      ctx2d.lineWidth = 1;
      ctx2d.setLineDash([2, 3]);
      ctx2d.beginPath();
      ctx2d.moveTo(0, h / 2);
      ctx2d.lineTo(w, h / 2);
      ctx2d.stroke();
      ctx2d.setLineDash([]);

      ctx2d.strokeStyle = fg;
      ctx2d.fillStyle = fg;
      ctx2d.lineWidth = 1.6;

      if (audio.getWaveformData(buf)) {
        const step = w / buf.length;
        ctx2d.beginPath();
        for (let i = 0; i < buf.length; i++) {
          const y = Math.max(2, Math.min(h - 2, h / 2 + ((buf[i] - 128) / 128) * (h * 1.15)));
          if (i === 0) ctx2d.moveTo(0, y);
          else ctx2d.lineTo(i * step, y);
        }
        ctx2d.stroke();

        ctx2d.globalAlpha = 0.34;
        for (let i = 0; i < buf.length; i += 4) {
          const bh = Math.min(h - 4, (Math.abs(buf[i] - 128) / 128) * h * 1.85);
          if (bh > 2) ctx2d.fillRect(i * step, (h - bh) / 2, 2.2, bh);
        }
        ctx2d.globalAlpha = 1;
      } else {
        phase += 0.04;
        ctx2d.globalAlpha = 0.55;
        ctx2d.beginPath();
        for (let x = 0; x < w; x += 3) {
          const y = h / 2 + Math.sin(x * 0.045 + phase) * 2.5 * Math.sin((x / w) * Math.PI);
          if (x === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
        ctx2d.stroke();
        ctx2d.globalAlpha = 1;
      }
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

// ============================================================================
// MEDIA SESSION API & PWA BOOTSTRAP
// ============================================================================
let mediaArtUrl = null;
function generateMediaArt() {
  if (mediaArtUrl) return mediaArtUrl;
  try {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#1b1d21'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#ff7c1f'; g.lineWidth = 8; g.strokeRect(18, 18, 220, 220);
    g.fillStyle = '#9fa984'; g.fillRect(36, 44, 184, 84);
    g.fillStyle = '#1b2214'; g.font = 'bold 26px monospace'; g.textAlign = 'center';
    g.fillText('AETHER-01', 128, 94);
    g.fillStyle = '#d8dce2'; g.font = 'bold 13px monospace';
    g.fillText('50 LIVE STATIONS', 128, 168);
    g.fillStyle = '#ff5d14'; g.beginPath(); g.arc(128, 206, 12, 0, Math.PI * 2); g.fill();
    mediaArtUrl = c.toDataURL('image/png');
  } catch (_) {}
  return mediaArtUrl;
}

function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  try {
    const stn = currentStation();
    const art = generateMediaArt();
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `STN ${stn.code} • ${stn.name}`,
      artist: 'AETHER-01 // LIVE REALM RADIO',
      album: stn.scene,
      artwork: art ? [{ src: art, sizes: '256x256', type: 'image/png' }] : []
    });
    navigator.mediaSession.playbackState = audio.isPlaying ? 'playing' : 'paused';
  } catch (_) {}
}

function initMediaSessionAndSw() {
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', async () => { await audio.play(); syncTransportUI(); });
      navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); syncTransportUI(); });
      navigator.mediaSession.setActionHandler('previoustrack', () => tuneToIndex(state.stationIndex - 1, false));
      navigator.mediaSession.setActionHandler('nexttrack', () => tuneToIndex(state.stationIndex + 1, false));
    } catch (_) {}
  }

  const unlock = () => {
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
  };
  document.addEventListener('touchstart', unlock, { passive: true });
  document.addEventListener('pointerdown', unlock, { passive: true });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function init() {
  initOdometer();
  buildThemeGrids();
  audio.uiClicksEnabled = state.uiClicks;
  audio.setQuality(state.quality);
  audio.setWarmthOffset(state.warmthOffset);
  audio.tuneStation(currentStation());
  applyHardwareThemes();
  renderStationUI();
  syncTransportUI();
  renderSysControls();
  bindControls();
  initMediaSessionAndSw();
  startScopeAndClock();
}

init();
