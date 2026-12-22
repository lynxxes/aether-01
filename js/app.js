// ============================================================================
// AETHER-01 // GAME BOY × FOLIO-01 NON-TOUCH LIVE 50-STATION CONTROLLER
// 100% of on-screen navigation is driven by physical D-Pad, A/B, Roller & Pills
// ============================================================================

import {
  CHASSIS_THEMES,
  LCD_THEMES,
  CURATED_THEMES,
  REALM_BANKS,
  TIMER_STEPS,
  STATIONS
} from './presets.js?v=28';
import {
  AetherStationEngine,
  filterPercentToHz,
  formatHz
} from './audio-engine.js?v=29';
import { STATION_PIXEL_ART } from './pixel-art.js';
import { AetherTelemetry, getTelemetryBaseUrl } from './telemetry.js';

const STORAGE_KEY = 'aether01_gb50_v4';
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
    chassis: 'pocket-black',
    lcd: 'dmg-olive',
    stationIndex: 0,
    warmthOffset: 0,
    quality: 'studio',
    uiClicks: true,
    haptics: true,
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
      haptics: typeof p.haptics === 'boolean' ? p.haptics : def.haptics,
      favorites: Array.isArray(p.favorites) ? p.favorites : def.favorites
    };
  } catch (_) {
    return def;
  }
}

let state = loadState();

// Hardware LCD power & GBA boot state machine ('off' | 'booting' | 'on' | 'shutting-down')
let powerState = 'off';
const powerTimers = [];

// In-LCD Game Boy OS navigation state (100% D-Pad + A/B driven)
let uiMode = 'live'; // 'live' | 'sys-main' | 'sys-fav' | 'sys-stats'
let sysCursor = 0;   // 0..10 in sys-main
let favCursor = 0;   // 0..favorites.length-1 in sys-fav
const SYS_MAIN_COUNT = 11;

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

const telemetry = new AetherTelemetry(() => {
  const stn = currentStation();
  const thIdx = CURATED_THEMES.findIndex((t) => t.chassis === state.chassis && t.lcd === state.lcd);
  return {
    stationNum: stn.num,
    stationName: stn.name,
    bank: stn.bank,
    bit: stn.bit || 16,
    style: stn.music ? stn.music.style : 'pure-fx',
    chassis: state.chassis,
    lcd: state.lcd,
    themeId: thIdx >= 0 ? CURATED_THEMES[thIdx].id : 'custom',
    isPlaying: audio.isPlaying
  };
});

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
  lcdScreen: $('lcd-screen'),
  lcdViewBoot: $('lcd-view-boot'),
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
  sysStatsMenu: $('sys-stats-menu'),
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

// ============================================================================
// DUAL-PLATFORM HARDWARE HAPTIC ENGINE (iOS TAPTIC ENGINE + ANDROID VIBRATION)
// Each physical control has its own tactile weight & waveform signature:
//  - iOS 17.4–27+: Direct-tap transparent <label> -> <input type="checkbox" switch>
//    overlay on every button (fires real iPhone Taptic Engine even on iOS 26.5+!)
//  - iOS 17.4–26.4: Optional multi-pulse follow-up tick on heavy/confirm switches
//  - Android / Web Vibration API: Custom per-button millisecond vibration waveforms
// ============================================================================
const IS_IOS = typeof navigator !== 'undefined' && (
  /iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
);

const HAPTIC_PROFILES = {
  // Silicone membrane cross D-pad: tight, snappy directional rocker click
  dpad:      { vibrate: 11,           iosFollowUpMs: null },
  // Large convex A button (Random / Confirm): weighty affirmative ABS dome pop
  btnA:      { vibrate: [17, 20, 9],  iosFollowUpMs: [56] },
  // Large convex B button (Back / Normal): cushioned medium dome thump
  btnB:      { vibrate: 13,           iosFollowUpMs: null },
  // B button saving a Favorite (★): warm rising success double-pulse
  favAdd:    { vibrate: [10, 38, 22], iosFollowUpMs: [66] },
  // B button removing a Favorite: soft single drop
  favRemove: { vibrate: 9,            iosFollowUpMs: null },
  // SELECT · SYS elastomeric rubber pill: light, soft silicone rubber detent
  pillSys:   { vibrate: 8,            iosFollowUpMs: null },
  // START · SLEEP elastomeric pill stepping timer: crisp mechanical odometer notch
  pillSleep: { vibrate: [9, 26, 7],   iosFollowUpMs: [54] },
  // START · SLEEP resetting to OFF: soft settle click
  sleepOff:  { vibrate: 12,           iosFollowUpMs: null },
  // Power slide switch ON: heavy metallic slide-latch + spring lock-in
  powerOn:   { vibrate: [24, 34, 15], iosFollowUpMs: [62] },
  // Power slide switch OFF: firm mechanical slide-down clack
  powerOff:  { vibrate: 22,           iosFollowUpMs: null },
  // Horizontal 6-bank molded plastic thumbwheel tooth detent
  wheel:     { vibrate: 7,            iosFollowUpMs: [0] },
  // SYS menu adjustment step
  sysStep:   { vibrate: 9,            iosFollowUpMs: null }
};

let iosProgrammaticSwitchLabel = null;
const hapticTimers = [];

function ensureIosProgrammaticSwitch() {
  if (!IS_IOS || iosProgrammaticSwitchLabel || typeof document === 'undefined') return iosProgrammaticSwitchLabel;
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.tabIndex = -1;
  input.setAttribute('aria-hidden', 'true');
  input.addEventListener('click', (e) => e.stopPropagation());
  label.appendChild(input);
  document.body.appendChild(label);
  iosProgrammaticSwitchLabel = label;
  return label;
}

function pulseIosProgrammaticSwitch() {
  if (!IS_IOS || !state.haptics) return;
  try {
    const lbl = ensureIosProgrammaticSwitch();
    if (lbl) lbl.click();
  } catch (_) {}
}

function attachIosHapticOverlay(btn) {
  if (!IS_IOS || !btn || btn.querySelector('.haptic-hit-layer')) return;
  const label = document.createElement('label');
  label.className = 'haptic-hit-layer';
  label.setAttribute('aria-hidden', 'true');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.tabIndex = -1;
  input.setAttribute('aria-hidden', 'true');
  input.className = 'haptic-switch-input';
  // Prevent the label->input forwarded click from bubbling up and firing button onclick twice
  input.addEventListener('click', (e) => e.stopPropagation());
  label.appendChild(input);
  btn.appendChild(label);
}

function attachIosBankWheelOverlays(rollerEl) {
  if (!IS_IOS || !rollerEl || rollerEl.querySelector('.bank-haptic-grid')) return;
  const grid = document.createElement('div');
  grid.className = 'bank-haptic-grid';
  grid.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < REALM_BANKS.length; i++) {
    const seg = document.createElement('label');
    seg.className = 'bank-haptic-seg';
    seg.setAttribute('aria-hidden', 'true');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    input.className = 'haptic-switch-input';
    input.addEventListener('click', (e) => e.stopPropagation());
    seg.appendChild(input);
    grid.appendChild(seg);
  }
  rollerEl.appendChild(grid);
}

function syncHapticsClass() {
  if (dom.html) dom.html.classList.toggle('haptics-off', !state.haptics);
}

function haptic(profileOrPattern = 'dpad', opts = {}) {
  if (!state.haptics) return;
  const prof = typeof profileOrPattern === 'string'
    ? (HAPTIC_PROFILES[profileOrPattern] || HAPTIC_PROFILES.dpad)
    : { vibrate: profileOrPattern, iosFollowUpMs: null };

  // 1. Android / Web Vibration API — custom tactile waveform per button
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(prof.vibrate);
    }
  } catch (_) {}

  // 2. iOS 17.4–26.4 multi-pulse / drag detent follow-up (iOS 26.5+ uses direct-tap <label> overlay)
  if (IS_IOS && prof.iosFollowUpMs && prof.iosFollowUpMs.length) {
    while (hapticTimers.length) clearTimeout(hapticTimers.pop());
    for (const delay of prof.iosFollowUpMs) {
      // Skip delay 0 if the user just triggered a direct-tap <label> on this gesture
      if (delay === 0 && opts.fromDirectTap) continue;
      if (delay === 0) {
        pulseIosProgrammaticSwitch();
      } else {
        const id = setTimeout(() => pulseIosProgrammaticSwitch(), delay);
        hapticTimers.push(id);
      }
    }
  }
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

let timerLastWallMs = 0;

function cycleSleepTimer() {
  timerStepIdx = (timerStepIdx + 1) % TIMER_STEPS.length;
  timerRemainingSec = TIMER_STEPS[timerStepIdx] * 60;
  timerLastWallMs = Date.now();
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  audio.setSleepFadeRatio(1.0);
  renderOdometer();
  if (timerRemainingSec > 0) {
    haptic('pillSleep');
    audio.playUiClick('sleepStep');
    telemetry.recordSleepTimer();
    timerInterval = setInterval(tickSleepTimer, 1000);
  } else {
    haptic('sleepOff');
    audio.playUiClick('pill');
  }
}

function tickSleepTimer() {
  const nowMs = Date.now();
  if (!audio.isPlaying) {
    timerLastWallMs = nowMs;
    dom.odometer.classList.remove('running');
    return;
  }
  if (timerRemainingSec <= 0) return;

  const elapsedSec = timerLastWallMs > 0 ? Math.max(0, (nowMs - timerLastWallMs) / 1000) : 1;
  if (elapsedSec < 0.85) return;
  timerLastWallMs = nowMs;
  timerRemainingSec = Math.max(0, timerRemainingSec - elapsedSec);

  if (timerRemainingSec <= 60) audio.setSleepFadeRatio(timerRemainingSec / 60);
  renderOdometer();
  if (timerRemainingSec <= 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerStepIdx = 0;
    runPowerOffSequence(false);
    setTimeout(() => { if (timerRemainingSec === 0) renderOdometer(); }, 1000);
  }
}

// ============================================================================
// 15 CHASSIS × 15 LCD SCREEN THEMES (225 HARDWARE COMBOS)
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

function getCuratedThemeIndex() {
  return CURATED_THEMES.findIndex((t) => t.chassis === state.chassis && t.lcd === state.lcd);
}

function cycleCuratedTheme(dir) {
  const curIdx = getCuratedThemeIndex();
  const baseIdx = curIdx >= 0 ? curIdx : (dir > 0 ? -1 : 0);
  const next = CURATED_THEMES[(baseIdx + dir + CURATED_THEMES.length) % CURATED_THEMES.length];
  state.chassis = next.chassis;
  state.lcd = next.lcd;
  applyHardwareThemes();
  saveState();
  telemetry.recordThemeChange();
  showSysToast(`THEME: ${next.name} — ${next.sub.toUpperCase()}`);
}

function cycleChassis(dir) {
  const idx = CHASSIS_THEMES.findIndex((t) => t.id === state.chassis);
  const next = CHASSIS_THEMES[(idx + dir + CHASSIS_THEMES.length) % CHASSIS_THEMES.length];
  state.chassis = next.id;
  applyHardwareThemes();
  saveState();
  telemetry.recordThemeChange();
  showSysToast(`CHASSIS: ${next.name} — ${next.sub.toUpperCase()}`);
}

function cycleLcd(dir) {
  const idx = LCD_THEMES.findIndex((t) => t.id === state.lcd);
  const next = LCD_THEMES[(idx + dir + LCD_THEMES.length) % LCD_THEMES.length];
  state.lcd = next.id;
  applyHardwareThemes();
  saveState();
  telemetry.recordThemeChange();
  showSysToast(`LCD: ${next.name} — ${next.sub.toUpperCase()}`);
}

function shuffleCombo() {
  const ch = CHASSIS_THEMES[Math.floor(Math.random() * CHASSIS_THEMES.length)];
  const lc = LCD_THEMES[Math.floor(Math.random() * LCD_THEMES.length)];
  state.chassis = ch.id;
  state.lcd = lc.id;
  applyHardwareThemes();
  saveState();
  telemetry.recordThemeChange();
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
  if (changed) telemetry.recordTune();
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

  const STYLE_LABELS = {
    'gb-guitar': 'GUITAR',
    'gb-piano': 'PIANO',
    'gb-lofi': 'LO-FI',
    chiptune: 'CHIPTUNE',
    'gb-musicbox': 'MUSIC BOX',
    'gb-harp': 'HARP',
    'gb-flute': 'FLUTE',
    'gb-kalimba': 'KALIMBA',
    'gb-organ': 'ORGAN',
    'gb-brass': 'HORN',
    'gb-synth': 'SYNTH',
    'gb-jazz': 'JAZZ',
    'gb-koto': 'KOTO',
    'gb-bell': 'BELLS'
  };
  const bitTag = `${stn.bit || 16}B`;
  if (stn.music) {
    const styleLabel = STYLE_LABELS[stn.music.style] || stn.music.style.toUpperCase();
    const modeLabel = stn.music.mode === 'min' ? 'm' : '';
    dom.lcdStyleBadge.textContent = `${bitTag} ${styleLabel} · ${stn.music.key}${modeLabel}`;
  } else {
    dom.lcdStyleBadge.textContent = `${bitTag} PURE FX`;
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
  const powered = powerState === 'booting' || powerState === 'on' || audio.isPlaying;
  dom.btnPlay.setAttribute('aria-checked', String(powered));
  dom.swLblOff.classList.toggle('lit', !powered);
  dom.swLblOn.classList.toggle('lit', powered);
  dom.lcdLivePill.textContent = audio.isPlaying ? '● ON AIR' : 'STANDBY';
  if (dom.ledPwr) dom.ledPwr.classList.toggle('on', powered);
  if (dom.sigBars) dom.sigBars.classList.toggle('live', audio.isPlaying);
  renderOdometer();
  renderSyncTelemetry();
  updateMediaSession();
}

// ============================================================================
// REALISTIC GAME BOY ADVANCE POWER-ON FLASH / 16-BIT BOOT / POWER-OFF FLASH
// ============================================================================
function clearPowerTimers() {
  while (powerTimers.length) clearTimeout(powerTimers.pop());
}

function hintPowerSwitch() {
  if (!dom.swLblOn) return;
  dom.swLblOn.classList.remove('hint-pulse');
  void dom.swLblOn.offsetWidth;
  dom.swLblOn.classList.add('hint-pulse');
}

function replayBootSplashAnimations() {
  if (!dom.lcdViewBoot) return;
  dom.lcdViewBoot.classList.remove('boot-exit');
  // Re-trigger every keyframe animation cleanly on subsequent power-on cycles
  const animated = dom.lcdViewBoot.querySelectorAll('.boot-wordmark span, .boot-shine, .boot-sparkle, .boot-sub-badge, .boot-micro-copy');
  animated.forEach((el) => {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  });
}

async function runPowerOnSequence() {
  clearPowerTimers();
  powerState = 'booting';
  uiMode = 'live';

  // 1. Trigger crisp GBA backlight power-inrush flash + 16-bit AETHER-01 boot splash
  if (dom.lcdScreen) {
    dom.lcdScreen.classList.remove('powered-off', 'powering-off', 'powering-on');
    void dom.lcdScreen.offsetWidth;
    dom.lcdScreen.classList.add('powering-on');
  }
  dom.lcdViewLive.hidden = true;
  dom.lcdViewSys.hidden = true;
  if (dom.lcdViewBoot) {
    dom.lcdViewBoot.hidden = false;
    replayBootSplashAnimations();
  }

  // 2. Unlock audio, play 16-bit GBA boot jingle solo, and bloom live station audio right behind it
  audio.ensureContext();
  await audio.play(0.95);
  if (powerState !== 'booting') return;
  audio.playGbaBootJingle();
  syncTransportUI();
  telemetry.recordTransport(true);

  // 3. Cross-fade smoothly from animated AETHER-01 splash into live station broadcast
  powerTimers.push(setTimeout(() => {
    if (powerState !== 'booting') return;
    if (dom.lcdViewBoot) dom.lcdViewBoot.classList.add('boot-exit');
  }, 1620));

  powerTimers.push(setTimeout(() => {
    if (powerState !== 'booting') return;
    powerState = 'on';
    if (dom.lcdScreen) dom.lcdScreen.classList.remove('powering-on', 'powered-off', 'powering-off');
    if (dom.lcdViewBoot) {
      dom.lcdViewBoot.hidden = true;
      dom.lcdViewBoot.classList.remove('boot-exit');
    }
    setUiMode('live');
    renderStationUI();
    drawPixelArt();
    syncTransportUI();
  }, 1820));
}

function runPowerOffSequence(playSound = true) {
  clearPowerTimers();
  powerState = 'shutting-down';

  // 1. Trigger realistic GBA LCD bias-collapse flash + horizontal discharge line
  if (dom.lcdScreen) {
    dom.lcdScreen.classList.remove('powered-off', 'powering-on', 'powering-off');
    void dom.lcdScreen.offsetWidth;
    dom.lcdScreen.classList.add('powering-off');
  }

  // 2. Play GBA speaker capacitor-discharge power-off thump & fade audio out cleanly
  if (playSound) audio.playGbaPowerOffSound();
  audio.pause(0.42);
  syncTransportUI();
  telemetry.recordTransport(false);

  // 3. Settle cleanly into dark unlit reflective polarizer glass
  powerTimers.push(setTimeout(() => {
    if (powerState !== 'shutting-down') return;
    powerState = 'off';
    uiMode = 'live';
    if (dom.lcdScreen) {
      dom.lcdScreen.classList.remove('powering-off', 'powering-on');
      dom.lcdScreen.classList.add('powered-off');
    }
    if (dom.lcdViewBoot) {
      dom.lcdViewBoot.hidden = true;
      dom.lcdViewBoot.classList.remove('boot-exit');
    }
    dom.lcdViewLive.hidden = true;
    dom.lcdViewSys.hidden = true;
    dom.btnSys.setAttribute('aria-pressed', 'false');
    syncTransportUI();
  }, 380));
}

function setInstantPowerOn() {
  clearPowerTimers();
  powerState = 'on';
  if (dom.lcdScreen) dom.lcdScreen.classList.remove('powered-off', 'powering-off', 'powering-on');
  if (dom.lcdViewBoot) dom.lcdViewBoot.hidden = true;
  setUiMode('live');
  renderStationUI();
  drawPixelArt();
  syncTransportUI();
}

// ============================================================================
// 50 UNIQUE ANIMATED 1-BIT PIXEL-ART STATION SCENE RENDERER
// ============================================================================
function drawPixelArt() {
  const canvas = dom.lcdPixelArt;
  const ctx2d = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx2d.clearRect(0, 0, w, h);

  const st = getComputedStyle(document.documentElement);
  const fg = st.getPropertyValue('--lcd-fg').trim() || '#1b2214';
  const stnNum = currentStation().num;
  const frames = STATION_PIXEL_ART[stnNum] || STATION_PIXEL_ART[1];
  const grid = frames[animFrameToggle % frames.length];

  const rowsCount = grid.length;
  const colsCount = grid[0] ? grid[0].length : 12;
  const px = 4;
  const ox = Math.floor((w - colsCount * px) / 2);
  const oy = Math.floor((h - rowsCount * px) / 2);
  ctx2d.fillStyle = fg;

  for (let r = 0; r < rowsCount; r++) {
    const row = grid[r];
    for (let c = 0; c < colsCount; c++) {
      if (row[c] === '1') {
        ctx2d.fillRect(ox + c * px, oy + r * px, px - 0.35, px - 0.35);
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

function formatShortDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  if (s < 60) return `${s}S`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}M ${String(s % 60).padStart(2, '0')}S`;
  const h = Math.floor(m / 60);
  return `${h}H ${String(m % 60).padStart(2, '0')}M`;
}

function openStatsDashboard() {
  const base = getTelemetryBaseUrl();
  const target = (location.protocol === 'file:' && base)
    ? `${base}/stats.html`
    : './stats.html';
  showSysToast('OPENING LIVE STATS DASHBOARD...');
  window.location.href = target;
}

function setUiMode(mode) {
  uiMode = mode;
  const inSys = mode !== 'live';
  dom.btnSys.setAttribute('aria-pressed', String(inSys));
  dom.lcdViewLive.hidden = inSys;
  dom.lcdViewSys.hidden = !inSys;
  dom.sysMainMenu.hidden = mode !== 'sys-main';
  dom.sysFavMenu.hidden = mode !== 'sys-fav';
  if (dom.sysStatsMenu) dom.sysStatsMenu.hidden = mode !== 'sys-stats';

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
  } else if (mode === 'sys-stats') {
    dom.lblGbB.textContent = 'BACK';
    dom.lblGbA.textContent = 'OPEN';
    dom.sysHeaderTitle.textContent = 'SYS // LIVE BROADCAST STATS';
    dom.sysHintBar.innerHTML = '<span>A:FULL STATS</span><span>B:BACK</span><span>SEL:EXIT</span>';
    showSysToast('PRESS A TO OPEN FULL LIVE DASHBOARD');
    renderSysStatsMenu();
    telemetry.fetchPublicPulse().then(() => {
      if (uiMode === 'sys-stats') renderSysStatsMenu();
    });
  }
}

function renderSysMainMenu() {
  const thIdx = getCuratedThemeIndex();
  const chIdx = CHASSIS_THEMES.findIndex((t) => t.id === state.chassis);
  const lcIdx = LCD_THEMES.findIndex((t) => t.id === state.lcd);
  const th = thIdx >= 0 ? CURATED_THEMES[thIdx] : null;
  const ch = CHASSIS_THEMES[chIdx] || CHASSIS_THEMES[0];
  const lc = LCD_THEMES[lcIdx] || LCD_THEMES[0];
  const wStep = WARMTH_STEPS.find((w) => w.offset === state.warmthOffset) || WARMTH_STEPS[2];
  const totalCombos = CHASSIS_THEMES.length * LCD_THEMES.length;

  const themeVal = th
    ? `◄ ${th.name} ${String(thIdx + 1).padStart(2, '0')}/${CURATED_THEMES.length} ►`
    : `◄ CUSTOM MIX ►`;
  const liveTag = telemetry.liveWorld.online && telemetry.liveWorld.liveListeners > 0
    ? `${telemetry.liveWorld.liveListeners} ON · A ▸`
    : 'DASHBOARD · A ▸';

  const rows = [
    { label: 'THEME',      val: themeVal },
    { label: 'CHASSIS',    val: `◄ ${ch.name} ${String(chIdx + 1).padStart(2, '0')}/${CHASSIS_THEMES.length} ►` },
    { label: 'LCD SCREEN', val: `◄ ${lc.name} ${String(lcIdx + 1).padStart(2, '0')}/${LCD_THEMES.length} ►` },
    { label: 'TONE LPF',   val: `◄ ${wStep.label} ►` },
    { label: 'DSP MODE',   val: `◄ ${state.quality === 'eco' ? 'ECO DSP' : 'STUDIO 48K'} ►` },
    { label: 'CLICKS',     val: `◄ ${state.uiClicks ? 'ON' : 'OFF'} ►` },
    { label: 'HAPTICS',    val: `◄ ${state.haptics ? 'ON' : 'OFF'} ►` },
    { label: 'SHUFFLE',    val: `[ ${totalCombos} COMBOS · A ]` },
    { label: 'FAVORITES',  val: `[ ${state.favorites.length} SAVED · A ▸ ]` },
    { label: 'LIVE STATS', val: `[ ${liveTag} ]` },
    { label: 'RESET ALL',  val: '[ DEFAULTS · A ]' }
  ];

  // Clean 8-row sliding window so all 11 SYS rows stay crisp with zero overflow on compact screens
  const maxVis = 8;
  const start = Math.max(0, Math.min(sysCursor - (maxVis - 1), rows.length - maxVis));
  const visible = rows.slice(start, start + maxVis);

  dom.sysMainMenu.innerHTML = '';
  visible.forEach((r, offset) => {
    const actualIdx = start + offset;
    const el = document.createElement('div');
    el.className = `os-row${actualIdx === sysCursor ? ' selected' : ''}`;
    el.innerHTML = `<span class="os-row-left"><span>${actualIdx === sysCursor ? '▸' : ' '}</span><span>${r.label}</span></span><span class="os-row-val">${r.val}</span>`;
    dom.sysMainMenu.appendChild(el);
  });
}

function renderSysStatsMenu() {
  if (!dom.sysStatsMenu) return;
  const w = telemetry.liveWorld;
  const p = telemetry.personal;
  let topStnLabel = '—';
  let topSec = 0;
  for (const [code, sec] of Object.entries(p.stationSec || {})) {
    if (sec > topSec) {
      topSec = sec;
      const found = STATIONS.find((s) => s.code === code);
      topStnLabel = found ? `${found.code} ${found.name.slice(0, 12)}` : `STN ${code}`;
    }
  }

  const rows = [
    { label: 'WORLD ONLINE', val: w.online ? `${w.liveListeners} ON · ${w.livePlaying} AIR` : 'SYNCING...' },
    { label: 'STNS ON AIR',  val: w.online ? `${w.activeStationsCount} / 50 LIVE` : '—' },
    { label: 'PEAK CONCUR',  val: w.online ? `${w.peakConcurrent} LISTENERS` : '—' },
    { label: 'DISCOVERED',   val: `${(p.stationsDiscovered || []).length} / 50 STNS` },
    { label: 'YOUR TIME',    val: formatShortDuration(p.totalListenSec) },
    { label: 'YOUR CLICKS',  val: `${p.totalClicks || 0} PRESSES` },
    { label: 'YOUR TOP STN', val: topStnLabel },
    { label: 'FULL STATS',   val: '[ OPEN PAGE · A ▸ ]', highlight: true }
  ];

  dom.sysStatsMenu.innerHTML = '';
  rows.forEach((r) => {
    const el = document.createElement('div');
    el.className = `os-row${r.highlight ? ' selected' : ''}`;
    el.innerHTML = `<span class="os-row-left"><span>${r.highlight ? '▸' : '·'}</span><span>${r.label}</span></span><span class="os-row-val">${r.val}</span>`;
    dom.sysStatsMenu.appendChild(el);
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
    const bitTag = `${stn.bit || 16}B`;
    const tag = stn.music ? `${bitTag} ${stn.music.style.replace(/^gb-/, '').toUpperCase()}` : `${bitTag} FX`;
    el.innerHTML = `<span class="os-row-left"><span>${actualIdx === favCursor ? '▸' : ' '}</span><span>★ ${stn.code} ${stn.name}</span></span><span class="os-row-val">${tag}</span>`;
    dom.sysFavMenu.appendChild(el);
  });
}

function handleSysAdjust(dir) {
  if (sysCursor === 0) { cycleCuratedTheme(dir); }
  else if (sysCursor === 1) { cycleChassis(dir); }
  else if (sysCursor === 2) { cycleLcd(dir); }
  else if (sysCursor === 3) {
    const i = WARMTH_STEPS.findIndex((w) => w.offset === state.warmthOffset);
    const next = WARMTH_STEPS[(i + dir + WARMTH_STEPS.length) % WARMTH_STEPS.length];
    state.warmthOffset = next.offset;
    audio.setWarmthOffset(state.warmthOffset);
    saveState();
    showSysToast(`TONE WARMTH: ${next.label}`);
  } else if (sysCursor === 4) {
    state.quality = state.quality === 'studio' ? 'eco' : 'studio';
    audio.setQuality(state.quality);
    saveState();
    showSysToast(`DSP MODE: ${state.quality.toUpperCase()}`);
  } else if (sysCursor === 5) {
    state.uiClicks = !state.uiClicks;
    audio.uiClicksEnabled = state.uiClicks;
    saveState();
    showSysToast(`MECHANICAL CLICKS: ${state.uiClicks ? 'ON' : 'OFF'}`);
  } else if (sysCursor === 6) {
    state.haptics = !state.haptics;
    syncHapticsClass();
    saveState();
    if (state.haptics) haptic('btnA');
    showSysToast(`TACTILE HAPTICS: ${state.haptics ? 'ON' : 'OFF'}`);
  } else if (sysCursor === 7) {
    shuffleCombo();
  } else if (sysCursor === 8) {
    setUiMode('sys-fav');
    return;
  } else if (sysCursor === 9) {
    setUiMode('sys-stats');
    return;
  } else if (sysCursor === 10) {
    state = createDefaultState();
    audio.uiClicksEnabled = state.uiClicks;
    syncHapticsClass();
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
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    haptic('favRemove');
  } else {
    state.favorites.push(stn.num);
    state.favorites.sort((a, b) => a - b);
    haptic('favAdd');
    audio.playUiClick('favOn');
  }
  renderStationUI();
  saveState();
}

// ============================================================================
// PHYSICAL HARDWARE BUTTON & ROLLER BINDINGS
// ============================================================================
function bindTactileButton(el, soundType, hapticProfile = 'dpad', opts = {}) {
  if (!el) return;
  attachIosHapticOverlay(el);
  let isDown = false;
  el.addEventListener('pointerdown', () => {
    isDown = true;
    el.classList.add('pressed');
    if (hapticProfile) haptic(hapticProfile, { fromDirectTap: true });
    audio.ensureContext();
    if (soundType) audio.playUiClick(soundType);
    if (!opts.skipClickMetric) telemetry.recordClick();
  });
  const onUp = () => {
    if (!isDown) return;
    isDown = false;
    el.classList.remove('pressed');
    if (!opts.noReleaseSound) audio.playUiClick('release');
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
  // Attach zero-latency tactile mechanical press/release sound & per-button haptics
  bindTactileButton(dom.btnDpadUp,    'dpad',    'dpad');
  bindTactileButton(dom.btnDpadDown,  'dpad',    'dpad');
  bindTactileButton(dom.btnDpadLeft,  'dpad',    'dpad');
  bindTactileButton(dom.btnDpadRight, 'dpad',    'dpad');
  bindTactileButton(dom.btnGbA,       'btnA',    'btnA');
  bindTactileButton(dom.btnGbB,       'btnB',    'btnB');
  bindTactileButton(dom.btnSys,       'pill',    'pillSys');
  // START · SLEEP plays its own odometer-notch sound & haptic inside cycleSleepTimer()
  bindTactileButton(dom.btnTimer,     null,      null, { noReleaseSound: false });
  // Power slide switch plays heavy powerOn/powerOff latch sound & haptic inside click handler
  bindTactileButton(dom.btnPlay,      null,      null, { skipClickMetric: true, noReleaseSound: true });

  // Guard helper: while screen power is OFF, physical buttons click & pulse the ON hint
  const requirePoweredOn = () => {
    if (powerState === 'on') return true;
    if (powerState === 'off') hintPowerSwitch();
    return false;
  };

  // 1. Top Hardware Power / Play Slide Switch (Realistic GBA flash-on + 16-bit jingle / flash-off!)
  dom.btnPlay.addEventListener('click', async () => {
    const turningOn = (powerState === 'off' || powerState === 'shutting-down');
    haptic(turningOn ? 'powerOn' : 'powerOff', { fromDirectTap: true });
    telemetry.recordClick();
    if (turningOn) {
      await runPowerOnSequence();
    } else {
      runPowerOffSequence(true);
    }
  });

  // 2. Game Boy Horizontal 6-Bank Plastic Thumbwheel directly under LCD
  attachIosBankWheelOverlays(dom.bankRoller);
  let wheelDragActive = false;
  let wheelStartX = 0;
  let wheelCaptured = false;
  const updateBankFromX = (clientX, liveRoll = false, fromDirectTap = false) => {
    if (!requirePoweredOn()) return;
    const rect = dom.bankRoller.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const norm = Math.max(0, Math.min(0.9999, relX / rect.width));
    if (liveRoll && dom.bankRollerRibs) {
      dom.bankRollerRibs.style.transition = 'none';
      dom.bankRollerRibs.style.backgroundPosition = `${Math.round(relX * 0.85)}px 0`;
    }
    const bIdx = Math.floor(norm * REALM_BANKS.length);
    if (bIdx !== currentBankIndex()) {
      haptic('wheel', { fromDirectTap });
      if (uiMode !== 'live') setUiMode('live');
      jumpToBank(bIdx, true);
    }
  };

  dom.bankRoller.addEventListener('pointerdown', (e) => {
    // Note: CSS touch-action: none handles scroll prevention without calling preventDefault(),
    // allowing direct taps on the 6 iOS Taptic switch segments to fire native hardware haptics.
    wheelDragActive = true;
    wheelStartX = e.clientX;
    wheelCaptured = false;
    audio.ensureContext();
    updateBankFromX(e.clientX, false, true);
  });
  dom.bankRoller.addEventListener('pointermove', (e) => {
    if (!wheelDragActive) return;
    if (!wheelCaptured && Math.abs(e.clientX - wheelStartX) > 4) {
      wheelCaptured = true;
      try { dom.bankRoller.setPointerCapture(e.pointerId); } catch (_) {}
    }
    if (wheelCaptured) {
      updateBankFromX(e.clientX, true, false);
    }
  });
  const endWheelDrag = () => {
    wheelDragActive = false;
    wheelCaptured = false;
    if (dom.bankRollerRibs) {
      dom.bankRollerRibs.style.transition = '';
      dom.bankRollerRibs.style.backgroundPosition = `${currentBankIndex() * 28}px 0`;
    }
  };
  dom.bankRoller.addEventListener('pointerup', endWheelDrag);
  dom.bankRoller.addEventListener('pointercancel', endWheelDrag);
  dom.bankRoller.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!requirePoweredOn()) return;
    haptic('wheel');
    if (uiMode !== 'live') setUiMode('live');
    jumpToBank(currentBankIndex() + (e.deltaY > 0 ? 1 : -1), true);
  }, { passive: false });

  // 3. Classic Game Boy Cross D-Pad (Sound/haptics fire on pointerdown above!)
  dom.btnDpadUp.addEventListener('click', () => {
    audio.ensureContext();
    if (!requirePoweredOn()) return;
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
    if (!requirePoweredOn()) return;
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
    if (!requirePoweredOn()) return;
    if (uiMode === 'live') {
      tuneToIndex(state.stationIndex - 1, false);
    } else if (uiMode === 'sys-main') {
      handleSysAdjust(-1);
    } else if (uiMode === 'sys-fav' || uiMode === 'sys-stats') {
      setUiMode('sys-main');
    }
  });

  dom.btnDpadRight.addEventListener('click', () => {
    audio.ensureContext();
    if (!requirePoweredOn()) return;
    if (uiMode === 'live') {
      tuneToIndex(state.stationIndex + 1, false);
    } else if (uiMode === 'sys-main') {
      handleSysAdjust(1);
    }
  });

  // 4. Widely Spaced Classic Handheld A & B Buttons
  dom.btnGbA.addEventListener('click', () => {
    audio.ensureContext();
    if (!requirePoweredOn()) return;
    if (uiMode === 'live') {
      let rnd = Math.floor(Math.random() * STATIONS.length);
      if (rnd === state.stationIndex) rnd = (rnd + 1) % STATIONS.length;
      telemetry.recordRandomRoll();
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
    } else if (uiMode === 'sys-stats') {
      openStatsDashboard();
    }
  });

  dom.btnGbB.addEventListener('click', () => {
    audio.ensureContext();
    if (!requirePoweredOn()) return;
    if (uiMode === 'live') {
      toggleFavoriteCurrent();
    } else if (uiMode === 'sys-fav' || uiMode === 'sys-stats') {
      setUiMode('sys-main');
    } else if (uiMode === 'sys-main') {
      setUiMode('live');
    }
  });

  // 5. Angled Game Boy SELECT (SYS) & START (SLEEP TIMER) Pills
  dom.btnSys.addEventListener('click', () => {
    audio.ensureContext();
    if (!requirePoweredOn()) return;
    setUiMode(uiMode === 'live' ? 'sys-main' : 'live');
  });

  dom.btnTimer.addEventListener('click', () => {
    audio.ensureContext();
    if (!requirePoweredOn()) {
      audio.playUiClick('pill');
      return;
    }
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

  // Tick UTC sync clock & subtle 1-bit pixel art animation only while screen is powered on
  setInterval(() => {
    animFrameToggle = (animFrameToggle + 1) % 2;
    if (powerState === 'on' && uiMode === 'live') {
      renderSyncTelemetry();
      drawPixelArt();
    }
  }, 850);

  const draw = () => {
    if (powerState === 'on' && uiMode === 'live') {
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
          { src: new URL('./icons/icon-192.png?v=2', location.href).href, sizes: '192x192', type: 'image/png' },
          { src: new URL('./icons/icon-512.png?v=2', location.href).href, sizes: '512x512', type: 'image/png' }
        ]
      : (generateMediaArt() ? [{ src: generateMediaArt(), sizes: '256x256', type: 'image/png' }] : []);
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `STN ${stn.code} • ${stn.name}`,
      artist: 'AETHER-01 // LIVE RADIO',
      album: stn.scene,
      artwork
    });
    navigator.mediaSession.playbackState = audio.isPlaying ? 'playing' : 'paused';
    audio.applyLiveMediaPosition();
  } catch (_) {}
}

function initMediaAndSw() {
  audio.onBackgroundTick = () => tickSleepTimer();
  audio.onExternalTransport = () => {
    if (audio.isPlaying && powerState !== 'on' && powerState !== 'booting') {
      setInstantPowerOn();
    } else if (!audio.isPlaying && (powerState === 'on' || powerState === 'booting')) {
      runPowerOffSequence(false);
    } else {
      syncTransportUI();
    }
    telemetry.recordTransport(audio.isPlaying);
  };

  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', async () => {
        await audio.play();
        setInstantPowerOn();
        telemetry.recordTransport(true);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        runPowerOffSequence(false);
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        runPowerOffSequence(false);
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => tuneToIndex(state.stationIndex - 1, false));
      navigator.mediaSession.setActionHandler('nexttrack', () => tuneToIndex(state.stationIndex + 1, false));
      // Clear seek actions so iOS Lock Screen & CarPlay show a pure LIVE radio indicator
      navigator.mediaSession.setActionHandler('seekto', null);
      navigator.mediaSession.setActionHandler('seekbackward', null);
      navigator.mediaSession.setActionHandler('seekforward', null);
    } catch (_) {}
  }

  const unlock = () => {
    audio._setAudioSessionPlayback();
    if (audio.ctx && (audio.ctx.state === 'suspended' || audio.ctx.state === 'interrupted')) {
      audio.ctx.resume().catch(() => {});
    }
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
  syncHapticsClass();
  ensureIosProgrammaticSwitch();
  audio.setQuality(state.quality);
  audio.setWarmthOffset(state.warmthOffset);
  audio.tuneStation(currentStation());
  applyHardwareThemes();
  renderStationUI();

  // Start realistically powered OFF (dark unlit LCD glass) until the user flips POWER ON
  powerState = 'off';
  if (dom.lcdScreen) {
    dom.lcdScreen.classList.remove('powering-on', 'powering-off');
    dom.lcdScreen.classList.add('powered-off');
  }
  if (dom.lcdViewBoot) dom.lcdViewBoot.hidden = true;
  dom.lcdViewLive.hidden = true;
  dom.lcdViewSys.hidden = true;

  syncTransportUI();
  bindHardwareControls();
  initMediaAndSw();
  telemetry.start();
  startVisualLoops();

  let resizeRaf = 0;
  const onViewportChange = () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      renderOdometer();
      if (powerState === 'on') drawPixelArt();
    });
  };
  window.addEventListener('resize', onViewportChange, { passive: true });
  window.addEventListener('orientationchange', onViewportChange, { passive: true });
}

init();
