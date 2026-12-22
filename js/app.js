// ============================================================================
// AETHER-01 // GAME BOY × FOLIO-01 NON-TOUCH LIVE 50-STATION CONTROLLER
// 100% of on-screen navigation is driven by physical D-Pad, A/B, Roller & Pills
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

const STORAGE_KEY = 'aether01_gb50_v4';
const WARMTH_STEPS = [
  { offset: -20, label: 'DARK (-20)' },
  { offset: -10, label: 'WARM (-10)' },
  { offset: 0,   label: 'NORMAL (0)' },
  { offset: 10,  label: 'CRISP (+10)' },
  { offset: 20,  label: 'OPEN (+20)' }
];

// Crisp 11x11 1-bit Game Boy Pixel Art Realm Icons (2 frames each for subtle life)
const PIXEL_ART = {
  watch: [
    [
      '....1.1....',
      '.....1.....',
      '....111....',
      '...11111...',
      '..1.1.1.1..',
      '..1111111..',
      '...11111...',
      '...11011...',
      '...11011...',
      '..1111111..',
      '.111111111.'
    ],
    [
      '.....1.....',
      '....111....',
      '.....1.....',
      '...11111...',
      '..1.1.1.1..',
      '..1111111..',
      '...11111...',
      '...11011...',
      '...11011...',
      '..1111111..',
      '.111111111.'
    ]
  ],
  city: [
    [
      '......11...',
      '......11...',
      '..111.111..',
      '..101.101..',
      '..111.1111.',
      '.1111.1011.',
      '.101111101.',
      '.111011111.',
      '.101110101.',
      '.111111111.',
      '11111111111'
    ],
    [
      '......11...',
      '......11...',
      '..111.111..',
      '..111.101..',
      '..101.1111.',
      '.1111.1111.',
      '.101111001.',
      '.111011111.',
      '.111110111.',
      '.111111111.',
      '11111111111'
    ]
  ],
  gamer: [
    [
      '..1.....1..',
      '...1...1...',
      '..1111111..',
      '.110111011.',
      '11111111111',
      '1.1111111.1',
      '1.1.....1.1',
      '...11.11...',
      '...........',
      '..1111111..',
      '.1.......1.'
    ],
    [
      '..1.....1..',
      '1..1...1..1',
      '1.1111111.1',
      '11101110111',
      '.111111111.',
      '..1111111..',
      '..1.....1..',
      '.1.......1.',
      '...........',
      '..1111111..',
      '.1.......1.'
    ]
  ],
  study: [
    [
      '.....1.....',
      '....111....',
      '.....1.....',
      '.1111.1111.',
      '11001.10011',
      '11011.11011',
      '11001.10011',
      '11111.11111',
      '11111111111',
      '.111111111.',
      '...........'
    ],
    [
      '....1......',
      '....111....',
      '.....1.....',
      '.1111.1111.',
      '11001.10011',
      '11011.11011',
      '11001.10011',
      '11111.11111',
      '11111111111',
      '.111111111.',
      '...........'
    ]
  ],
  sanctuary: [
    [
      '.....1.....',
      '...11111...',
      '.....1.....',
      '....111....',
      '...11011...',
      '..1100011..',
      '..1100011..',
      '..1100011..',
      '..1100011..',
      '.111111111.',
      '11111111111'
    ],
    [
      '.....1.....',
      '...11111...',
      '.....1.....',
      '..1.111.1..',
      '...11011...',
      '..1100011..',
      '..1100011..',
      '..1100011..',
      '..1100011..',
      '.111111111.',
      '11111111111'
    ]
  ],
  wild: [
    [
      '.....1.....',
      '....111....',
      '...11111...',
      '....111....',
      '...11111...',
      '..1111111..',
      '.111111111.',
      '.....1.....',
      '1.11...11.1',
      '.1..111..1.',
      '11111111111'
    ],
    [
      '.....1.....',
      '....111....',
      '...11111...',
      '....111....',
      '...11111...',
      '..1111111..',
      '.111111111.',
      '.....1.....',
      '.11...11.1.',
      '1..111..1.1',
      '11111111111'
    ]
  ]
};

const audio = new AetherStationEngine();

// ============================================================================
// APPLICATION STATE
// ============================================================================
function createDefaultState() {
  return {
    chassis: 'pocket-black',
    lcd: 'dmg-olive',
    stationIndex: 0,
    warmthOffset: 0,
    quality: 'studio',
    uiClicks: true,
    favorites: [1, 2, 10, 19]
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

// In-LCD Game Boy OS navigation state (100% D-Pad + A/B driven)
let uiMode = 'live'; // 'live' | 'sys-main' | 'sys-fav'
let sysCursor = 0;   // 0..7 in sys-main
let favCursor = 0;   // 0..favorites.length-1 in sys-fav
const SYS_MAIN_COUNT = 8;

// Sleep timer runtime state
let timerStepIdx = 0;
let timerRemainingSec = 0;
let timerInterval = null;
let animFrameToggle = 0;

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
}

function currentStation() {
  return STATIONS[state.stationIndex] || STATIONS[0];
}

function currentBankIndex() {
  const stn = currentStation();
  const idx = REALM_BANKS.findIndex((b) => b.id === stn.bank);
  return idx >= 0 ? idx : 0;
}

// ============================================================================
// DOM REFERENCES
// ============================================================================
const $ = (id) => document.getElementById(id);

const dom = {
  html: document.documentElement,
  metaTheme: $('meta-theme-color'),

  // Power Slide Switch & Bezel LED
  btnPlay: $('btn-play'),
  swLblOff: $('sw-lbl-off'),
  swLblOn: $('sw-lbl-on'),
  ledPwr: $('led-pwr'),
  sigBars: $('sig-bars'),

  // Non-Touch LCD Views
  lcdViewLive: $('lcd-view-live'),
  lcdViewSys: $('lcd-view-sys'),
  lcdStnNum: $('lcd-stn-num'),
  lcdRealmName: $('lcd-realm-name'),
  lcdLivePill: $('lcd-live-pill'),
  lcdPatch: $('lcd-patch'),
  lcdFavStar: $('lcd-fav-star'),
  lcdScene: $('lcd-scene'),
  lcdPixelArt: $('lcd-pixel-art'),
  lcdScope: $('lcd-scope'),
  lcdStyleBadge: $('lcd-style-badge'),
  lcdSleep: $('lcd-sleep'),
  lcdTunerCursor: $('lcd-tuner-cursor'),
  lcdSyncStatus: $('lcd-sync-status'),
  lcdComboMini: $('lcd-combo-mini'),

  // In-LCD Game Boy SYS OS
  sysHeaderTitle: $('sys-header-title'),
  sysMainMenu: $('sys-main-menu'),
  sysFavMenu: $('sys-fav-menu'),
  sysToast: $('sys-toast'),
  sysHintBar: $('sys-hint-bar'),

  // Game Boy Horizontal 6-Bank Plastic Thumbwheel & Counter
  bankRoller: $('bank-roller'),
  bankRollerRibs: $('bank-roller-ribs'),
  bankRollerMarker: $('bank-roller-marker'),
  bankRollerLabels: Array.from(document.querySelectorAll('#bank-roller-labels span')),
  rollerBankLabel: $('roller-bank-label'),
  odometer: $('timer-odometer'),
  odoColon: $('odo-colon'),
  odoCaption: $('odo-caption'),
  odoDrums: [$('odo-d1'), $('odo-d2'), $('odo-d3'), $('odo-d4')],

  // Oversized Game Boy D-Pad, B/A & Angled SELECT/START
  btnDpadUp: $('btn-dpad-up'),
  btnDpadDown: $('btn-dpad-down'),
  btnDpadLeft: $('btn-dpad-left'),
  btnDpadRight: $('btn-dpad-right'),
  btnGbB: $('btn-gb-b'),
  btnGbA: $('btn-gb-a'),
  lblGbB: $('lbl-gb-b'),
  lblGbA: $('lbl-gb-a'),
  btnSys: $('btn-sys'),
  btnTimer: $('btn-timer')
};

function haptic(ms = 8) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch (_) {}
}

// ============================================================================
// MECHANICAL 4-DIGIT DRUM ODOMETER (SLEEP TIMER OR LIVE STATION COUNTER)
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
  renderOdometer();
}

function getOdoDigitHeight() {
  const first = dom.odoDrums[0]?.querySelector('.odo-digit');
  return first ? first.getBoundingClientRect().height || 20 : 20;
}

function renderOdometer() {
  const h = getOdoDigitHeight();
  let digits = [0, 0, 0, 1];

  if (timerRemainingSec > 0) {
    const cl = Math.max(0, Math.min(5999, Math.floor(timerRemainingSec)));
    const m = Math.floor(cl / 60);
    const s = cl % 60;
    digits = [Math.floor(m / 10), m % 10, Math.floor(s / 10), s % 10];
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    dom.lcdSleep.textContent = cl <= 60 && audio.isPlaying ? `FADE ${mm}:${ss}` : `SLP ${mm}:${ss}`;
    dom.odoColon.classList.remove('dim');
    dom.odometer.classList.toggle('running', audio.isPlaying);
    dom.odoCaption.textContent = 'SLEEP TIMER';
    dom.btnTimer.classList.add('active');
  } else {
    // When Sleep Timer is OFF, display live Channel # (0001..0050)
    const num = currentStation().num;
    digits = [0, 0, Math.floor(num / 10), num % 10];
    dom.lcdSleep.textContent = 'SLP: OFF';
    dom.odoColon.classList.add('dim');
    dom.odometer.classList.remove('running');
    dom.odoCaption.textContent = 'CH // SLEEP';
    dom.btnTimer.classList.remove('active');
  }

  digits.forEach((d, idx) => {
    dom.odoDrums[idx].querySelector('.odo-strip').style.transform = `translateY(-${d * h}px)`;
  });
}

function cycleSleepTimer() {
  timerStepIdx = (timerStepIdx + 1) % TIMER_STEPS.length;
  timerRemainingSec = TIMER_STEPS[timerStepIdx] * 60;
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  audio.setSleepFadeRatio(1.0);
  renderOdometer();
  if (timerRemainingSec > 0) {
    timerInterval = setInterval(tickSleepTimer, 1000);
  }
}

function tickSleepTimer() {
  if (!audio.isPlaying) { dom.odometer.classList.remove('running'); return; }
  if (timerRemainingSec <= 0) return;
  timerRemainingSec -= 1;
  if (timerRemainingSec <= 60) audio.setSleepFadeRatio(timerRemainingSec / 60);
  renderOdometer();
  if (timerRemainingSec <= 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerStepIdx = 0;
    audio.pause();
    syncTransportUI();
    dom.lcdSleep.textContent = 'SLP: DONE';
    setTimeout(() => { if (timerRemainingSec === 0) renderOdometer(); }, 3000);
  }
}

// ============================================================================
// 12 CHASSIS × 12 LCD SCREEN THEMES (144 HARDWARE COMBOS)
// ============================================================================
function applyHardwareThemes() {
  const ch = CHASSIS_THEMES.find((t) => t.id === state.chassis) || CHASSIS_THEMES[0];
  const lc = LCD_THEMES.find((t) => t.id === state.lcd) || LCD_THEMES[0];
  dom.html.setAttribute('data-chassis', ch.id);
  dom.html.setAttribute('data-lcd', lc.id);
  dom.metaTheme.setAttribute('content', ch.metaColor);
  dom.lcdComboMini.textContent = `${ch.name} · ${lc.name}`;
  drawPixelArt();
}

function cycleChassis(dir) {
  const idx = CHASSIS_THEMES.findIndex((t) => t.id === state.chassis);
  const next = CHASSIS_THEMES[(idx + dir + CHASSIS_THEMES.length) % CHASSIS_THEMES.length];
  state.chassis = next.id;
  applyHardwareThemes();
  saveState();
  showSysToast(`CHASSIS: ${next.name} — ${next.sub.toUpperCase()}`);
}

function cycleLcd(dir) {
  const idx = LCD_THEMES.findIndex((t) => t.id === state.lcd);
  const next = LCD_THEMES[(idx + dir + LCD_THEMES.length) % LCD_THEMES.length];
  state.lcd = next.id;
  applyHardwareThemes();
  saveState();
  showSysToast(`LCD: ${next.name} — ${next.sub.toUpperCase()}`);
}

function shuffleCombo() {
  const ch = CHASSIS_THEMES[Math.floor(Math.random() * CHASSIS_THEMES.length)];
  const lc = LCD_THEMES[Math.floor(Math.random() * LCD_THEMES.length)];
  state.chassis = ch.id;
  state.lcd = lc.id;
  applyHardwareThemes();
  saveState();
  showSysToast(`COMBO: ${ch.name} + ${lc.name}`);
}

// ============================================================================
// STATION TUNING & HORIZONTAL 6-BANK PLASTIC THUMBWHEEL
// ============================================================================
function tuneToIndex(idx, playSound = true) {
  const len = STATIONS.length;
  const next = ((idx % len) + len) % len;
  const changed = next !== state.stationIndex;
  state.stationIndex = next;
  const stn = currentStation();

  if (playSound && changed) audio.playUiClick('wheel');
  audio.tuneStation(stn);
  renderStationUI();
  renderOdometer();
  saveState();
  updateMediaSession();
}

function jumpToBank(bankIdx, playSound = true) {
  const clamped = ((bankIdx % REALM_BANKS.length) + REALM_BANKS.length) % REALM_BANKS.length;
  const bank = REALM_BANKS[clamped];
  if (playSound) audio.playUiClick('wheel');
  tuneToIndex(bank.start, false);
}

function renderStationUI() {
  const stn = currentStation();
  const bankIdx = currentBankIndex();
  const bank = REALM_BANKS[bankIdx];
  const norm = state.stationIndex / (STATIONS.length - 1);

  dom.lcdStnNum.textContent = `STN ${stn.code}/050`;
  dom.lcdRealmName.textContent = bank.label;
  dom.lcdPatch.textContent = stn.name;
  dom.lcdScene.textContent = stn.scene;
  dom.lcdFavStar.hidden = !state.favorites.includes(stn.num);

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

  // 50-station LCD frequency bar
  dom.lcdTunerCursor.style.left = `${norm * 100}%`;

  // Horizontal 6-bank Game Boy plastic thumbwheel detent position & rib rotation
  const detentPct = ((bankIdx + 0.5) / REALM_BANKS.length) * 100;
  dom.bankRoller.setAttribute('aria-valuenow', String(bankIdx));
  dom.bankRollerMarker.style.left = `${detentPct}%`;
  if (dom.bankRollerRibs) {
    dom.bankRollerRibs.style.backgroundPosition = `${bankIdx * 28}px 0`;
  }
  dom.bankRollerLabels.forEach((sp, i) => sp.classList.toggle('active', i === bankIdx));
  dom.rollerBankLabel.textContent = `${bank.range.replace('STN ', '')} ${bank.short}`;

  drawPixelArt();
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
  dom.btnPlay.setAttribute('aria-checked', String(playing));
  dom.swLblOff.classList.toggle('lit', !playing);
  dom.swLblOn.classList.toggle('lit', playing);
  dom.lcdLivePill.textContent = playing ? '● ON AIR' : 'STANDBY';
  if (dom.ledPwr) dom.ledPwr.classList.toggle('on', playing);
  if (dom.sigBars) dom.sigBars.classList.toggle('live', playing);
  renderOdometer();
  renderSyncTelemetry();
  updateMediaSession();
}

// ============================================================================
// 1-BIT GAME BOY PIXEL-ART REALM EMBLEM RENDERER
// ============================================================================
function drawPixelArt() {
  const canvas = dom.lcdPixelArt;
  const ctx2d = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx2d.clearRect(0, 0, w, h);

  const st = getComputedStyle(document.documentElement);
  const fg = st.getPropertyValue('--lcd-fg').trim() || '#1b2214';
  const bankId = currentStation().bank;
  const frames = PIXEL_ART[bankId] || PIXEL_ART.watch;
  const grid = frames[audio.isPlaying ? (animFrameToggle % frames.length) : 0];

  const px = 4;
  const ox = Math.floor((w - 11 * px) / 2);
  const oy = Math.floor((h - 11 * px) / 2);
  ctx2d.fillStyle = fg;

  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c] === '1') {
        ctx2d.fillRect(ox + c * px, oy + r * px, px - 0.4, px - 0.4);
      }
    }
  }
}

// ============================================================================
// IN-LCD GAME BOY RPG SYS OS (100% D-PAD + A/B NAVIGATED — ZERO TOUCH!)
// ============================================================================
function showSysToast(msg) {
  dom.sysToast.textContent = msg;
}

function setUiMode(mode) {
  uiMode = mode;
  const inSys = mode !== 'live';
  dom.btnSys.setAttribute('aria-pressed', String(inSys));
  dom.lcdViewLive.hidden = inSys;
  dom.lcdViewSys.hidden = !inSys;
  dom.sysMainMenu.hidden = mode !== 'sys-main';
  dom.sysFavMenu.hidden = mode !== 'sys-fav';

  // Dynamically update physical B / A button sub-labels for clarity
  if (mode === 'live') {
    dom.lblGbB.textContent = 'FAV ★';
    dom.lblGbA.textContent = 'RAND';
  } else if (mode === 'sys-main') {
    dom.lblGbB.textContent = 'EXIT';
    dom.lblGbA.textContent = 'SET';
    dom.sysHeaderTitle.textContent = 'SYS // HARDWARE CONFIG';
    dom.sysHintBar.innerHTML = '<span>▲▼:MOVE</span><span>◄►:CHANGE</span><span>A:SELECT</span><span>B:EXIT</span>';
    renderSysMainMenu();
  } else if (mode === 'sys-fav') {
    dom.lblGbB.textContent = 'BACK';
    dom.lblGbA.textContent = 'TUNE';
    dom.sysHeaderTitle.textContent = `FAVORITES (${state.favorites.length})`;
    dom.sysHintBar.innerHTML = '<span>▲▼:MOVE</span><span>A:TUNE</span><span>B:BACK</span><span>SEL:EXIT</span>';
    favCursor = Math.min(favCursor, Math.max(0, state.favorites.length - 1));
    renderSysFavMenu();
  }
}

function renderSysMainMenu() {
  const chIdx = CHASSIS_THEMES.findIndex((t) => t.id === state.chassis);
  const lcIdx = LCD_THEMES.findIndex((t) => t.id === state.lcd);
  const ch = CHASSIS_THEMES[chIdx] || CHASSIS_THEMES[0];
  const lc = LCD_THEMES[lcIdx] || LCD_THEMES[0];
  const wStep = WARMTH_STEPS.find((w) => w.offset === state.warmthOffset) || WARMTH_STEPS[2];

  const rows = [
    { label: 'CHASSIS',    val: `◄ ${ch.name} ${String(chIdx + 1).padStart(2, '0')}/12 ►` },
    { label: 'LCD SCREEN', val: `◄ ${lc.name} ${String(lcIdx + 1).padStart(2, '0')}/12 ►` },
    { label: 'TONE LPF',   val: `◄ ${wStep.label} ►` },
    { label: 'DSP MODE',   val: `◄ ${state.quality === 'eco' ? 'ECO DSP' : 'STUDIO 48K'} ►` },
    { label: 'CLICKS',     val: `◄ ${state.uiClicks ? 'ON' : 'OFF'} ►` },
    { label: 'SHUFFLE',    val: '[ 144 COMBOS · A ]' },
    { label: 'FAVORITES',  val: `[ ${state.favorites.length} SAVED · A ▸ ]` },
    { label: 'RESET ALL',  val: '[ DEFAULTS · A ]' }
  ];

  dom.sysMainMenu.innerHTML = '';
  rows.forEach((r, idx) => {
    const el = document.createElement('div');
    el.className = `os-row${idx === sysCursor ? ' selected' : ''}`;
    el.innerHTML = `<span class="os-row-left"><span>${idx === sysCursor ? '▸' : ' '}</span><span>${r.label}</span></span><span class="os-row-val">${r.val}</span>`;
    dom.sysMainMenu.appendChild(el);
  });
}

function renderSysFavMenu() {
  dom.sysFavMenu.innerHTML = '';
  if (!state.favorites.length) {
    const empty = document.createElement('div');
    empty.className = 'os-row selected';
    empty.innerHTML = '<span class="os-row-left">NO FAVORITES — PRESS B IN LIVE MODE</span>';
    dom.sysFavMenu.appendChild(empty);
    return;
  }

  // Sliding window of 7 rows so long favorite lists stay cleanly inside box LCD
  const maxVis = 7;
  const start = Math.max(0, Math.min(favCursor - 3, Math.max(0, state.favorites.length - maxVis)));
  const slice = state.favorites.slice(start, start + maxVis);

  slice.forEach((stnNum, offset) => {
    const actualIdx = start + offset;
    const stn = STATIONS.find((s) => s.num === stnNum);
    if (!stn) return;
    const el = document.createElement('div');
    el.className = `os-row${actualIdx === favCursor ? ' selected' : ''}`;
    const tag = stn.music ? (stn.music.style === 'chiptune' ? '8-BIT' : stn.music.style.toUpperCase()) : 'AMB';
    el.innerHTML = `<span class="os-row-left"><span>${actualIdx === favCursor ? '▸' : ' '}</span><span>★ ${stn.code} ${stn.name}</span></span><span class="os-row-val">${tag}</span>`;
    dom.sysFavMenu.appendChild(el);
  });
}

function handleSysAdjust(dir) {
  if (sysCursor === 0) { cycleChassis(dir); }
  else if (sysCursor === 1) { cycleLcd(dir); }
  else if (sysCursor === 2) {
    const i = WARMTH_STEPS.findIndex((w) => w.offset === state.warmthOffset);
    const next = WARMTH_STEPS[(i + dir + WARMTH_STEPS.length) % WARMTH_STEPS.length];
    state.warmthOffset = next.offset;
    audio.setWarmthOffset(state.warmthOffset);
    saveState();
    showSysToast(`TONE WARMTH: ${next.label}`);
  } else if (sysCursor === 3) {
    state.quality = state.quality === 'studio' ? 'eco' : 'studio';
    audio.setQuality(state.quality);
    saveState();
    showSysToast(`DSP MODE: ${state.quality.toUpperCase()}`);
  } else if (sysCursor === 4) {
    state.uiClicks = !state.uiClicks;
    audio.uiClicksEnabled = state.uiClicks;
    saveState();
    showSysToast(`MECHANICAL CLICKS: ${state.uiClicks ? 'ON' : 'OFF'}`);
  } else if (sysCursor === 5) {
    shuffleCombo();
  } else if (sysCursor === 6) {
    setUiMode('sys-fav');
    return;
  } else if (sysCursor === 7) {
    state = createDefaultState();
    audio.uiClicksEnabled = state.uiClicks;
    audio.setQuality(state.quality);
    audio.setWarmthOffset(0);
    audio.tuneStation(currentStation());
    applyHardwareThemes();
    renderStationUI();
    renderOdometer();
    saveState();
    showSysToast('FACTORY DEFAULTS RESTORED');
  }
  renderSysMainMenu();
}

function toggleFavoriteCurrent() {
  const stn = currentStation();
  const idx = state.favorites.indexOf(stn.num);
  if (idx >= 0) state.favorites.splice(idx, 1);
  else {
    state.favorites.push(stn.num);
    state.favorites.sort((a, b) => a - b);
  }
  renderStationUI();
  saveState();
}

// ============================================================================
// PHYSICAL HARDWARE BUTTON & ROLLER BINDINGS
// ============================================================================
function bindTactileButton(el, soundType, hapticPattern = 10) {
  if (!el) return;
  let isDown = false;
  el.addEventListener('pointerdown', () => {
    isDown = true;
    el.classList.add('pressed');
    haptic(hapticPattern);
    audio.ensureContext();
    audio.playUiClick(soundType);
  });
  const onUp = () => {
    if (!isDown) return;
    isDown = false;
    el.classList.remove('pressed');
    audio.playUiClick('release');
  };
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', () => {
    isDown = false;
    el.classList.remove('pressed');
  });
  el.addEventListener('pointerleave', () => {
    if (isDown) {
      isDown = false;
      el.classList.remove('pressed');
    }
  });
}

function bindHardwareControls() {
  // Attach zero-latency tactile mechanical press/release sound & haptics to every button
  bindTactileButton(dom.btnDpadUp,    'dpad', 10);
  bindTactileButton(dom.btnDpadDown,  'dpad', 10);
  bindTactileButton(dom.btnDpadLeft,  'dpad', 10);
  bindTactileButton(dom.btnDpadRight, 'dpad', 10);
  bindTactileButton(dom.btnGbA,       'btnA', 14);
  bindTactileButton(dom.btnGbB,       'btnB', 11);
  bindTactileButton(dom.btnSys,       'pill', 9);
  bindTactileButton(dom.btnTimer,     'pill', 9);

  // 1. Top Hardware Power / Play Slide Switch (Heavy clack + subtle warm boot chime on ON!)
  dom.btnPlay.addEventListener('click', async () => {
    const turningOn = !audio.isPlaying;
    haptic(turningOn ? [14, 24, 12] : 16);
    audio.ensureContext();
    await audio.togglePlay();
    audio.playUiClick(turningOn ? 'powerOn' : 'powerOff');
    syncTransportUI();
  });

  // 2. Game Boy Horizontal 6-Bank Plastic Thumbwheel directly under LCD
  let wheelDragActive = false;
  const updateBankFromX = (clientX, liveRoll = false) => {
    const rect = dom.bankRoller.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const norm = Math.max(0, Math.min(0.9999, relX / rect.width));
    if (liveRoll && dom.bankRollerRibs) {
      dom.bankRollerRibs.style.transition = 'none';
      dom.bankRollerRibs.style.backgroundPosition = `${Math.round(relX * 0.85)}px 0`;
    }
    const bIdx = Math.floor(norm * REALM_BANKS.length);
    if (bIdx !== currentBankIndex()) {
      haptic(9);
      if (uiMode !== 'live') setUiMode('live');
      jumpToBank(bIdx, true);
    }
  };

  dom.bankRoller.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    wheelDragActive = true;
    dom.bankRoller.setPointerCapture(e.pointerId);
    audio.ensureContext();
    updateBankFromX(e.clientX, false);
  });
  dom.bankRoller.addEventListener('pointermove', (e) => {
    if (wheelDragActive && dom.bankRoller.hasPointerCapture(e.pointerId)) {
      updateBankFromX(e.clientX, true);
    }
  });
  const endWheelDrag = () => {
    wheelDragActive = false;
    if (dom.bankRollerRibs) {
      dom.bankRollerRibs.style.transition = '';
      dom.bankRollerRibs.style.backgroundPosition = `${currentBankIndex() * 28}px 0`;
    }
  };
  dom.bankRoller.addEventListener('pointerup', endWheelDrag);
  dom.bankRoller.addEventListener('pointercancel', endWheelDrag);
  dom.bankRoller.addEventListener('wheel', (e) => {
    e.preventDefault();
    haptic(8);
    if (uiMode !== 'live') setUiMode('live');
    jumpToBank(currentBankIndex() + (e.deltaY > 0 ? 1 : -1), true);
  }, { passive: false });

  // 3. Classic Game Boy Cross D-Pad (Sound/haptics fire on pointerdown above!)
  dom.btnDpadUp.addEventListener('click', () => {
    audio.ensureContext();
    if (uiMode === 'live') {
      jumpToBank(currentBankIndex() - 1, false);
    } else if (uiMode === 'sys-main') {
      sysCursor = (sysCursor - 1 + SYS_MAIN_COUNT) % SYS_MAIN_COUNT;
      renderSysMainMenu();
    } else if (uiMode === 'sys-fav' && state.favorites.length) {
      favCursor = (favCursor - 1 + state.favorites.length) % state.favorites.length;
      renderSysFavMenu();
    }
  });

  dom.btnDpadDown.addEventListener('click', () => {
    audio.ensureContext();
    if (uiMode === 'live') {
      jumpToBank(currentBankIndex() + 1, false);
    } else if (uiMode === 'sys-main') {
      sysCursor = (sysCursor + 1) % SYS_MAIN_COUNT;
      renderSysMainMenu();
    } else if (uiMode === 'sys-fav' && state.favorites.length) {
      favCursor = (favCursor + 1) % state.favorites.length;
      renderSysFavMenu();
    }
  });

  dom.btnDpadLeft.addEventListener('click', () => {
    audio.ensureContext();
    if (uiMode === 'live') {
      tuneToIndex(state.stationIndex - 1, false);
    } else if (uiMode === 'sys-main') {
      handleSysAdjust(-1);
    } else if (uiMode === 'sys-fav') {
      setUiMode('sys-main');
    }
  });

  dom.btnDpadRight.addEventListener('click', () => {
    audio.ensureContext();
    if (uiMode === 'live') {
      tuneToIndex(state.stationIndex + 1, false);
    } else if (uiMode === 'sys-main') {
      handleSysAdjust(1);
    }
  });

  // 4. Widely Spaced Classic Handheld A & B Buttons
  dom.btnGbA.addEventListener('click', () => {
    audio.ensureContext();
    if (uiMode === 'live') {
      let rnd = Math.floor(Math.random() * STATIONS.length);
      if (rnd === state.stationIndex) rnd = (rnd + 1) % STATIONS.length;
      tuneToIndex(rnd, false);
    } else if (uiMode === 'sys-main') {
      handleSysAdjust(1);
    } else if (uiMode === 'sys-fav') {
      if (state.favorites.length) {
        const stnNum = state.favorites[favCursor];
        tuneToIndex(stnNum - 1, false);
        setUiMode('live');
      } else {
        setUiMode('sys-main');
      }
    }
  });

  dom.btnGbB.addEventListener('click', () => {
    audio.ensureContext();
    if (uiMode === 'live') {
      toggleFavoriteCurrent();
    } else if (uiMode === 'sys-fav') {
      setUiMode('sys-main');
    } else if (uiMode === 'sys-main') {
      setUiMode('live');
    }
  });

  // 5. Angled Game Boy SELECT (SYS) & START (SLEEP TIMER) Pills
  dom.btnSys.addEventListener('click', () => {
    audio.ensureContext();
    setUiMode(uiMode === 'live' ? 'sys-main' : 'live');
  });

  dom.btnTimer.addEventListener('click', () => {
    audio.ensureContext();
    cycleSleepTimer();
  });

  // Keyboard support mirroring hardware buttons
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp')    { e.preventDefault(); audio.playUiClick('dpad'); dom.btnDpadUp.click(); }
    else if (e.key === 'ArrowDown')  { e.preventDefault(); audio.playUiClick('dpad'); dom.btnDpadDown.click(); }
    else if (e.key === 'ArrowLeft')  { e.preventDefault(); audio.playUiClick('dpad'); dom.btnDpadLeft.click(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); audio.playUiClick('dpad'); dom.btnDpadRight.click(); }
    else if (e.key === 'Enter' || e.key.toLowerCase() === 'a') { e.preventDefault(); audio.playUiClick('btnA'); dom.btnGbA.click(); }
    else if (e.key === 'Escape' || e.key.toLowerCase() === 'b') { e.preventDefault(); audio.playUiClick('btnB'); dom.btnGbB.click(); }
    else if (e.key === ' ') { e.preventDefault(); dom.btnPlay.click(); }
    else if (e.key.toLowerCase() === 's') { e.preventDefault(); audio.playUiClick('pill'); dom.btnSys.click(); }
  });
}

// ============================================================================
// LIVE OSCILLOSCOPE + PIXEL ART ANIMATION + UTC CLOCK
// ============================================================================
function startVisualLoops() {
  const canvas = dom.lcdScope;
  const ctx2d = canvas.getContext('2d');
  const buf = new Uint8Array(128);
  let phase = 0;

  // Tick UTC sync clock & subtle 1-bit pixel art animation
  setInterval(() => {
    animFrameToggle = (animFrameToggle + 1) % 2;
    if (uiMode === 'live') {
      renderSyncTelemetry();
      drawPixelArt();
    }
  }, 850);

  const draw = () => {
    if (uiMode === 'live') {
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
    const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
    const artwork = isHttp
      ? [
          { src: new URL('./icons/icon-192.png', location.href).href, sizes: '192x192', type: 'image/png' },
          { src: new URL('./icons/icon-512.png', location.href).href, sizes: '512x512', type: 'image/png' }
        ]
      : (generateMediaArt() ? [{ src: generateMediaArt(), sizes: '256x256', type: 'image/png' }] : []);
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `STN ${stn.code} • ${stn.name}`,
      artist: 'AETHER-01 // HANDHELD REALM RADIO',
      album: stn.scene,
      artwork
    });
    navigator.mediaSession.playbackState = audio.isPlaying ? 'playing' : 'paused';
  } catch (_) {}
}

function initMediaAndSw() {
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', async () => { await audio.play(); syncTransportUI(); });
      navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); syncTransportUI(); });
      navigator.mediaSession.setActionHandler('previoustrack', () => tuneToIndex(state.stationIndex - 1, false));
      navigator.mediaSession.setActionHandler('nexttrack', () => tuneToIndex(state.stationIndex + 1, false));
    } catch (_) {}
  }

  const unlock = () => {
    audio._setAudioSessionPlayback();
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
  audio.uiClicksEnabled = state.uiClicks;
  audio.setQuality(state.quality);
  audio.setWarmthOffset(state.warmthOffset);
  audio.tuneStation(currentStation());
  applyHardwareThemes();
  renderStationUI();
  syncTransportUI();
  bindHardwareControls();
  initMediaAndSw();
  startVisualLoops();
}

init();
