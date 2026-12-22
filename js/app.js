// ============================================================================
// AETHER-01 // RETRO HANDHELD CONTROLLER, IN-LCD SYS OS & 144 HARDWARE COMBOS
// ============================================================================

import {
  CHASSIS_THEMES,
  LCD_THEMES,
  CHANNEL_MODES,
  MUSIC_BANKS,
  MUSIC_KEYS,
  MUSIC_DRIFTS,
  TIMER_STEPS,
  BUILTIN_PRESETS
} from './presets.js';
import {
  AetherAudioEngine,
  filterPercentToHz,
  formatHz
} from './audio-engine.js';

const STORAGE_KEY = 'aether01_handheld_v2';
const ODO_DIGIT_PX = 16;

const audio = new AetherAudioEngine();

// ============================================================================
// APPLICATION STATE
// ============================================================================
function cloneObj(o) {
  return JSON.parse(JSON.stringify(o));
}

function createDefaultState() {
  const first = cloneObj(BUILTIN_PRESETS[0]);
  return {
    chassis: 'obsidian',  // 1 of 12 CHASSIS_THEMES
    lcd: 'sage-lcd',      // 1 of 12 LCD_THEMES
    quality: 'studio',    // 'studio' | 'eco'
    uiClicks: true,
    presetIndex: 0,
    patchName: first.name,
    isCustomModified: false,
    channels: first.channels,
    music: first.music,
    filter: first.filter,
    customMixes: []
  };
}

function loadState() {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    const validChassis = CHASSIS_THEMES.some((t) => t.id === parsed.chassis) ? parsed.chassis : def.chassis;
    const validLcd = LCD_THEMES.some((t) => t.id === parsed.lcd) ? parsed.lcd : def.lcd;
    return {
      ...def,
      ...parsed,
      chassis: validChassis,
      lcd: validLcd,
      channels: { ...def.channels, ...(parsed.channels || {}) },
      music: { ...def.music, ...(parsed.music || {}) },
      customMixes: Array.isArray(parsed.customMixes) ? parsed.customMixes : []
    };
  } catch (_) {
    return def;
  }
}

let state = loadState();
let sysOpen = false;
let activeSysTab = 'chassis';

// Sleep timer runtime state
let timerStepIdx = 0;
let timerRemainingSec = 0;
let timerInterval = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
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

  // LCD Views
  lcdViewLive: $('lcd-view-live'),
  lcdViewSys: $('lcd-view-sys'),
  lcdPresetTag: $('lcd-preset-tag'),
  lcdComboTag: $('lcd-combo-tag'),
  lcdSleep: $('lcd-sleep'),
  lcdPatch: $('lcd-patch'),
  lcdKeyBpm: $('lcd-key-bpm'),
  lcdScope: $('lcd-scope'),
  lcdFilterHz: $('lcd-filter-hz'),
  lcdStatus: $('lcd-engine-status'),
  lcdLayers: $('lcd-layers'),
  telNoise: $('tel-noise'),
  telRain: $('tel-rain'),
  telNature: $('tel-nature'),
  telHearth: $('tel-hearth'),
  telMusic: $('tel-music'),

  // In-LCD SYS OS
  btnSys: $('btn-sys'),
  btnSysClose: $('btn-sys-close'),
  sysTabs: Array.from(document.querySelectorAll('[data-sys-tab]')),
  sysPanes: {
    chassis: $('sys-pane-chassis'),
    screen: $('sys-pane-screen'),
    dsp: $('sys-pane-dsp'),
    mem: $('sys-pane-mem')
  },
  chassisGrid: $('chassis-grid'),
  lcdGrid: $('lcd-grid'),
  rowDspQuality: $('row-dsp-quality'),
  valDspQuality: $('val-dsp-quality'),
  rowUiClicks: $('row-ui-clicks'),
  valUiClicks: $('val-ui-clicks'),
  rowComboShuffle: $('row-combo-shuffle'),
  rowResetAll: $('row-reset-all'),
  customMixName: $('custom-mix-name'),
  btnSaveMix: $('btn-save-mix'),
  btnExportJson: $('btn-export-json'),
  btnImportJson: $('btn-import-json'),
  sysSavedList: $('sys-saved-list'),
  sysIoBox: $('sys-io-box'),
  sysIoArea: $('sys-io-area'),
  btnApplyImport: $('btn-apply-import'),
  btnCancelImport: $('btn-cancel-import'),
  sysToast: $('sys-toast'),

  // Music Deck
  musicBay: $('music-bay'),
  btnMusicEng: $('btn-music-eng'),
  ledMusicEng: $('led-music-eng'),
  btnMusicKey: $('btn-music-key'),
  valMusicKey: $('val-music-key'),
  btnMusicDrift: $('btn-music-drift'),
  valMusicDrift: $('val-music-drift'),
  bankPads: Array.from(document.querySelectorAll('.hw-sq-pad')),
  trackMusic: $('track-music'),
  fillMusic: $('fill-music'),
  capMusic: $('cap-music'),
  valMusicLvl: $('val-music-lvl'),

  // Tuner & Transport Deck
  btnPresetPrev: $('btn-preset-prev'),
  btnPresetNext: $('btn-preset-next'),
  btnRandMix: $('btn-rand-mix'),
  btnRandCombo: $('btn-rand-combo'),
  dial: $('master-filter-dial'),
  dialCap: $('dial-cap'),
  btnDialReset: $('btn-dial-reset'),
  dialCenterLabel: $('dial-center-label'),
  btnPlay: $('btn-play'),
  playIcon: $('play-icon'),
  playLabel: $('play-label'),
  btnTimer: $('btn-timer'),
  odometer: $('timer-odometer'),
  odoDrums: [$('odo-m1'), $('odo-m2'), $('odo-s1'), $('odo-s2')]
};

// ============================================================================
// MECHANICAL ROLLING ODOMETER (00:00 .. 99:00)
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

function renderOdometer(totalSeconds) {
  const clamped = Math.max(0, Math.min(99 * 60 + 59, Math.floor(totalSeconds)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  const digits = [Math.floor(mins / 10), mins % 10, Math.floor(secs / 10), secs % 10];
  digits.forEach((d, idx) => {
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
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  audio.setSleepFadeRatio(1.0);
  renderOdometer(timerRemainingSec);
  if (timerRemainingSec > 0) {
    timerInterval = setInterval(tickSleepTimer, 1000);
  }
}

function tickSleepTimer() {
  if (!audio.isPlaying) {
    dom.odometer.classList.remove('running');
    return;
  }
  if (timerRemainingSec <= 0) return;
  timerRemainingSec -= 1;
  if (timerRemainingSec <= 60) {
    audio.setSleepFadeRatio(timerRemainingSec / 60);
  }
  renderOdometer(timerRemainingSec);
  if (timerRemainingSec <= 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerStepIdx = 0;
    audio.pause();
    syncTransportUI();
    dom.lcdSleep.textContent = 'SLP: DONE';
    setTimeout(() => {
      if (timerRemainingSec === 0) dom.lcdSleep.textContent = 'SLP: OFF';
    }, 3500);
  }
}

// ============================================================================
// 12 CHASSIS × 12 LCD SCREEN THEME ENGINE (144 HARDWARE COMBOS)
// ============================================================================
function applyHardwareThemes() {
  const chMeta = CHASSIS_THEMES.find((t) => t.id === state.chassis) || CHASSIS_THEMES[0];
  const lcdMeta = LCD_THEMES.find((t) => t.id === state.lcd) || LCD_THEMES[0];

  dom.html.setAttribute('data-chassis', chMeta.id);
  dom.html.setAttribute('data-lcd', lcdMeta.id);
  dom.metaTheme.setAttribute('content', chMeta.metaColor);
  dom.lcdComboTag.textContent = `${chMeta.name} · ${lcdMeta.name}`;

  // Sync active highlights in 3x4 swatch grids
  dom.chassisGrid.querySelectorAll('.lcd-swatch-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.chassisId === chMeta.id);
  });
  dom.lcdGrid.querySelectorAll('.lcd-swatch-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lcdId === lcdMeta.id);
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
      showToast(`CHASSIS: ${t.name} (${t.sub.toUpperCase()})`);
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
      showToast(`SCREEN: ${t.name} (${t.sub.toUpperCase()})`);
    });
    dom.lcdGrid.appendChild(btn);
  });
}

function shuffleHardwareCombo() {
  audio.playUiClick('ratchet');
  const nextCh = CHASSIS_THEMES[Math.floor(Math.random() * CHASSIS_THEMES.length)];
  const nextLcd = LCD_THEMES[Math.floor(Math.random() * LCD_THEMES.length)];
  state.chassis = nextCh.id;
  state.lcd = nextLcd.id;
  applyHardwareThemes();
  saveState();
  showToast(`COMBO: ${nextCh.name} + ${nextLcd.name}`);
}

// ============================================================================
// SYNC ENGINE & RENDER UI
// ============================================================================
function applyAllAudioFromState() {
  audio.uiClicksEnabled = state.uiClicks;
  audio.setQuality(state.quality);
  audio.setMasterFilter(state.filter);

  for (const chName of ['noise', 'rain', 'nature', 'hearth']) {
    const c = state.channels[chName];
    audio.setChannelMode(chName, c.mode);
    audio.setChannelLevel(chName, c.level);
    audio.setChannelMute(chName, c.muted);
  }

  audio.setMusicEnabled(state.music.enabled);
  audio.setMusicBank(state.music.bank);
  audio.setMusicLevel(state.music.level);
  audio.setMusicKey(state.music.key);
  audio.setMusicDrift(state.music.drift);
}

function renderChannelUI(chName) {
  const c = state.channels[chName];
  const strip = document.querySelector(`.roller-strip[data-channel="${chName}"]`);
  const modeMeta = CHANNEL_MODES[chName].find((m) => m.id === c.mode) || CHANNEL_MODES[chName][0];

  $(`mode-text-${chName}`).textContent = modeMeta.label;
  const track = $(`track-${chName}`);
  const fill = $(`fill-${chName}`);
  const cap = $(`cap-${chName}`);
  const muteBtn = $(`mute-${chName}`);
  const muteLed = $(`led-mute-${chName}`);

  const pct = Math.max(0, Math.min(100, Math.round(c.level)));
  track.setAttribute('aria-valuenow', String(pct));
  const visPct = 5 + (pct / 100) * 90;
  fill.style.height = `${pct}%`;
  cap.style.bottom = `${visPct}%`;

  const isActive = !c.muted && pct > 0;
  strip.classList.toggle('muted', c.muted);
  muteBtn.setAttribute('aria-pressed', String(c.muted));
  muteLed.classList.toggle('on', isActive);

  // Update LCD numeric telemetry
  const telMap = { noise: dom.telNoise, rain: dom.telRain, nature: dom.telNature, hearth: dom.telHearth };
  telMap[chName].textContent = c.muted ? '--' : String(pct).padStart(2, '0');
}

function renderMusicUI() {
  const m = state.music;
  dom.btnMusicEng.setAttribute('aria-pressed', String(m.enabled));
  dom.ledMusicEng.classList.toggle('on', m.enabled);
  dom.musicBay.classList.toggle('engine-off', !m.enabled);

  dom.valMusicKey.textContent = m.key;
  dom.valMusicDrift.textContent = m.drift;

  dom.bankPads.forEach((pad) => {
    const isSel = pad.dataset.bank === m.bank;
    pad.classList.toggle('active', isSel);
    pad.setAttribute('aria-checked', String(isSel));
  });

  const pct = Math.max(0, Math.min(100, Math.round(m.level)));
  dom.trackMusic.setAttribute('aria-valuenow', String(pct));
  const visPct = 4 + (pct / 100) * 92;
  dom.fillMusic.style.width = `${pct}%`;
  dom.capMusic.style.left = `${visPct}%`;
  dom.valMusicLvl.textContent = `${pct}%`;
  dom.telMusic.textContent = m.enabled ? String(pct).padStart(2, '0') : '--';
}

function renderDialUI() {
  const pct = Math.max(0, Math.min(100, Math.round(state.filter)));
  dom.dial.setAttribute('aria-valuenow', String(pct));
  const deg = -135 + (pct / 100) * 270;
  dom.dialCap.style.transform = `rotate(${deg}deg)`;
  const hzStr = formatHz(filterPercentToHz(pct));
  dom.lcdFilterHz.textContent = `LPF ${hzStr}`;
  dom.dialCenterLabel.textContent = hzStr;
}

function renderLcdMeta() {
  dom.lcdPatch.textContent = state.isCustomModified ? `${state.patchName} *` : state.patchName;
  dom.lcdPresetTag.textContent = `PST ${String(state.presetIndex + 1).padStart(2, '0')}/${BUILTIN_PRESETS.length}`;

  const activeChannels = ['noise', 'rain', 'nature', 'hearth'].filter(
    (k) => !state.channels[k].muted && state.channels[k].level > 0
  ).length;
  const totalActive = activeChannels + (state.music.enabled && state.music.level > 0 ? 1 : 0);
  dom.lcdLayers.textContent = `LYR: ${totalActive}`;

  if (state.music.enabled) {
    const bankLabel = state.music.bank === 'chiptune' ? '8-BIT' : state.music.bank.toUpperCase();
    const bpm = audio.getEstimatedBpm();
    const bpmText = bpm > 0 ? `${bpm}BPM` : 'DRONE';
    dom.lcdKeyBpm.textContent = `${bankLabel} · ${state.music.key} · ${bpmText}`;
  } else {
    dom.lcdKeyBpm.textContent = 'MUSIC: OFF';
  }

  const liveTag = audio.isPlaying ? 'LIVE' : 'STANDBY';
  dom.lcdStatus.textContent = `ENGINE: ${liveTag} / ${audio.getSampleRateLabel()} / ZERO-LOOP`;
}

function syncTransportUI() {
  const playing = audio.isPlaying;
  dom.btnPlay.setAttribute('aria-pressed', String(playing));
  dom.playIcon.textContent = playing ? '❚❚' : '▶';
  dom.playLabel.textContent = playing ? 'LIVE PAUSE' : 'LIVE PLAY / PAUSE';
  dom.ledPwr.classList.toggle('on', playing);
  dom.ledPwr.classList.toggle('standby', !playing);
  dom.sigBars.classList.toggle('live', playing);
  dom.odometer.classList.toggle('running', playing && timerRemainingSec > 0);
  renderLcdMeta();
  updateMediaSession();
}

function renderFullUI() {
  applyHardwareThemes();
  for (const chName of ['noise', 'rain', 'nature', 'hearth']) {
    renderChannelUI(chName);
  }
  renderMusicUI();
  renderDialUI();
  syncTransportUI();
  renderSysControls();
}

function markModified() {
  state.isCustomModified = true;
  renderLcdMeta();
  saveState();
}

// ============================================================================
// 15 PRESETS + PROCEDURAL RANDOM MIX GENERATOR + USER MEMORY
// ============================================================================
function loadBuiltInPreset(index) {
  const len = BUILTIN_PRESETS.length;
  const nextIdx = ((index % len) + len) % len;
  const preset = cloneObj(BUILTIN_PRESETS[nextIdx]);
  state.presetIndex = nextIdx;
  state.patchName = preset.name;
  state.isCustomModified = false;
  state.channels = preset.channels;
  state.music = preset.music;
  state.filter = preset.filter;

  applyAllAudioFromState();
  renderFullUI();
  saveState();
  updateMediaSession();
}

function generateProceduralMix() {
  audio.playUiClick('ratchet');
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const activeMask = [true, Math.random() < 0.78, Math.random() < 0.65, Math.random() < 0.68];
  const chKeys = ['noise', 'rain', 'nature', 'hearth'];
  chKeys.forEach((k, idx) => {
    const m = pick(CHANNEL_MODES[k]).id;
    const active = activeMask[idx];
    state.channels[k] = {
      mode: m,
      level: active ? 22 + Math.floor(Math.random() * 54) : 0,
      muted: !active
    };
  });
  state.music = {
    enabled: Math.random() < 0.85,
    bank: pick(MUSIC_BANKS),
    level: 38 + Math.floor(Math.random() * 34),
    key: pick(MUSIC_KEYS),
    drift: pick(MUSIC_DRIFTS)
  };
  state.filter = 48 + Math.floor(Math.random() * 36);
  state.patchName = `RAND // ${state.music.bank === 'chiptune' ? '8-BIT' : state.music.bank.toUpperCase()}`;
  state.isCustomModified = true;

  applyAllAudioFromState();
  renderFullUI();
  saveState();
  updateMediaSession();
}

function loadMixObject(mix) {
  if (!mix || !mix.channels || !mix.music) return false;
  const clean = cloneObj(mix);
  state.patchName = String(clean.name || 'USER MIX').toUpperCase().slice(0, 20);
  state.isCustomModified = false;
  for (const ch of ['noise', 'rain', 'nature', 'hearth']) {
    if (clean.channels[ch]) {
      state.channels[ch] = {
        level: Number(clean.channels[ch].level) || 0,
        mode: clean.channels[ch].mode || CHANNEL_MODES[ch][0].id,
        muted: Boolean(clean.channels[ch].muted)
      };
    }
  }
  state.music = {
    enabled: Boolean(clean.music.enabled),
    bank: MUSIC_BANKS.includes(clean.music.bank) ? clean.music.bank : 'pads',
    level: Number(clean.music.level) || 50,
    key: MUSIC_KEYS.includes(clean.music.key) ? clean.music.key : 'D',
    drift: MUSIC_DRIFTS.includes(clean.music.drift) ? clean.music.drift : 'SLOW'
  };
  state.filter = typeof clean.filter === 'number' ? clean.filter : 70;

  applyAllAudioFromState();
  renderFullUI();
  saveState();
  updateMediaSession();
  return true;
}

// ============================================================================
// IN-LCD HARDWARE SYS OS CONTROLS
// ============================================================================
function showToast(msg) {
  dom.sysToast.textContent = msg;
  clearTimeout(showToast._tid);
  showToast._tid = setTimeout(() => {
    dom.sysToast.textContent = 'TAP ITEM TO APPLY · 12×12 = 144 COMBOS';
  }, 2600);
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
  activeSysTab = tabName;
  dom.sysTabs.forEach((btn) => {
    const isSel = btn.dataset.sysTab === tabName;
    btn.classList.toggle('active', isSel);
    btn.setAttribute('aria-selected', String(isSel));
  });
  Object.entries(dom.sysPanes).forEach(([key, pane]) => {
    pane.hidden = key !== tabName;
  });
}

function renderSysControls() {
  dom.valDspQuality.textContent = state.quality === 'eco' ? 'ECO DSP' : 'STUDIO 48K';
  dom.valUiClicks.textContent = state.uiClicks ? 'ON' : 'OFF';

  dom.sysSavedList.innerHTML = '';
  if (state.customMixes.length === 0) {
    const empty = document.createElement('span');
    empty.style.fontSize = '7.5px';
    empty.style.opacity = '0.65';
    empty.textContent = 'NO SAVED USER MIXES YET';
    dom.sysSavedList.appendChild(empty);
    return;
  }

  state.customMixes.forEach((mix, idx) => {
    const chip = document.createElement('div');
    chip.className = 'lcd-chip';
    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.textContent = mix.name;
    loadBtn.addEventListener('click', () => {
      audio.playUiClick('click');
      loadMixObject(mix);
      showToast(`LOADED: ${mix.name}`);
    });
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', () => {
      audio.playUiClick('click');
      state.customMixes.splice(idx, 1);
      saveState();
      renderSysControls();
      showToast('USER MIX DELETED');
    });
    chip.appendChild(loadBtn);
    chip.appendChild(delBtn);
    dom.sysSavedList.appendChild(chip);
  });
}

function bindSysOS() {
  dom.btnSys.addEventListener('click', () => {
    audio.playUiClick('click');
    setSysOpen(!sysOpen);
  });

  dom.btnSysClose.addEventListener('click', () => {
    audio.playUiClick('click');
    setSysOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sysOpen) setSysOpen(false);
  });

  dom.sysTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.playUiClick('click');
      switchSysTab(tab.dataset.sysTab);
    });
  });

  dom.rowDspQuality.addEventListener('click', () => {
    audio.playUiClick('click');
    state.quality = state.quality === 'studio' ? 'eco' : 'studio';
    audio.setQuality(state.quality);
    renderSysControls();
    renderLcdMeta();
    saveState();
    showToast(`DSP MODE: ${state.quality.toUpperCase()}`);
  });

  dom.rowUiClicks.addEventListener('click', () => {
    state.uiClicks = !state.uiClicks;
    audio.uiClicksEnabled = state.uiClicks;
    if (state.uiClicks) audio.playUiClick('click');
    renderSysControls();
    saveState();
    showToast(`TACTILE CLICKS: ${state.uiClicks ? 'ON' : 'OFF'}`);
  });

  dom.rowComboShuffle.addEventListener('click', () => {
    shuffleHardwareCombo();
  });

  dom.rowResetAll.addEventListener('click', () => {
    audio.playUiClick('ratchet');
    state = createDefaultState();
    applyAllAudioFromState();
    renderFullUI();
    saveState();
    showToast('FACTORY DEFAULTS RESTORED');
  });

  dom.btnSaveMix.addEventListener('click', () => {
    audio.playUiClick('click');
    const rawName = (dom.customMixName.value || '').trim().toUpperCase();
    const name = rawName || `USER ${String(state.customMixes.length + 1).padStart(2, '0')}`;
    const mix = {
      name,
      channels: cloneObj(state.channels),
      music: cloneObj(state.music),
      filter: state.filter
    };
    const existing = state.customMixes.findIndex((m) => m.name === name);
    if (existing >= 0) state.customMixes[existing] = mix;
    else state.customMixes.unshift(mix);
    state.patchName = name;
    state.isCustomModified = false;
    dom.customMixName.value = '';
    saveState();
    renderSysControls();
    renderLcdMeta();
    showToast(`SAVED: ${name}`);
  });

  dom.btnExportJson.addEventListener('click', async () => {
    audio.playUiClick('click');
    const payload = JSON.stringify({
      device: 'AETHER-01',
      version: 2,
      name: state.patchName,
      chassis: state.chassis,
      lcd: state.lcd,
      channels: state.channels,
      music: state.music,
      filter: state.filter
    }, null, 2);
    dom.sysIoArea.value = payload;
    dom.sysIoBox.hidden = false;
    try {
      await navigator.clipboard.writeText(payload);
      showToast('PRESET JSON COPIED');
    } catch (_) {
      dom.sysIoArea.select();
      showToast('JSON READY IN BOX');
    }
  });

  dom.btnImportJson.addEventListener('click', () => {
    audio.playUiClick('click');
    dom.sysIoArea.value = '';
    dom.sysIoBox.hidden = false;
    dom.sysIoArea.focus();
  });

  dom.btnCancelImport.addEventListener('click', () => {
    audio.playUiClick('click');
    dom.sysIoBox.hidden = true;
  });

  dom.btnApplyImport.addEventListener('click', () => {
    audio.playUiClick('click');
    try {
      const parsed = JSON.parse(dom.sysIoArea.value);
      if (parsed.chassis && CHASSIS_THEMES.some((t) => t.id === parsed.chassis)) state.chassis = parsed.chassis;
      if (parsed.lcd && LCD_THEMES.some((t) => t.id === parsed.lcd)) state.lcd = parsed.lcd;
      if (loadMixObject(parsed)) {
        dom.sysIoBox.hidden = true;
        showToast(`IMPORTED: ${state.patchName}`);
      } else {
        showToast('INVALID PRESET JSON');
      }
    } catch (_) {
      showToast('JSON PARSE ERROR');
    }
  });
}

// ============================================================================
// TACTILE ROLLER, PAD, DIAL & TRANSPORT BINDINGS
// ============================================================================
function bindVerticalRollers() {
  ['noise', 'rain', 'nature', 'hearth'].forEach((chName) => {
    const track = $(`track-${chName}`);
    let lastDetent = Math.floor(state.channels[chName].level / 6);

    const updateFromY = (clientY) => {
      const rect = track.getBoundingClientRect();
      const rel = 1 - (clientY - rect.top) / rect.height;
      const pct = Math.round(Math.max(0, Math.min(1, rel)) * 100);
      if (pct === state.channels[chName].level) return;

      const detent = Math.floor(pct / 6);
      if (detent !== lastDetent) {
        lastDetent = detent;
        audio.playUiClick('tick');
      }

      state.channels[chName].level = pct;
      if (pct > 0 && state.channels[chName].muted) {
        state.channels[chName].muted = false;
        audio.setChannelMute(chName, false);
      }
      audio.setChannelLevel(chName, pct);
      renderChannelUI(chName);
      markModified();
    };

    track.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      track.setPointerCapture(e.pointerId);
      audio.ensureContext();
      updateFromY(e.clientY);
    });
    track.addEventListener('pointermove', (e) => {
      if (track.hasPointerCapture(e.pointerId)) updateFromY(e.clientY);
    });
    track.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 4;
      let val = state.channels[chName].level;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') val = Math.min(100, val + step);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') val = Math.max(0, val - step);
      else return;
      e.preventDefault();
      audio.playUiClick('tick');
      state.channels[chName].level = val;
      audio.setChannelLevel(chName, val);
      renderChannelUI(chName);
      markModified();
    });

    $(`mode-${chName}`).addEventListener('click', () => {
      audio.playUiClick('click');
      const modes = CHANNEL_MODES[chName];
      const idx = modes.findIndex((m) => m.id === state.channels[chName].mode);
      const next = modes[(idx + 1) % modes.length];
      state.channels[chName].mode = next.id;
      audio.setChannelMode(chName, next.id);
      renderChannelUI(chName);
      markModified();
    });

    $(`mute-${chName}`).addEventListener('click', () => {
      audio.playUiClick('click');
      state.channels[chName].muted = !state.channels[chName].muted;
      audio.setChannelMute(chName, state.channels[chName].muted);
      renderChannelUI(chName);
      markModified();
    });
  });
}

function bindMusicDeck() {
  dom.btnMusicEng.addEventListener('click', () => {
    audio.playUiClick('click');
    state.music.enabled = !state.music.enabled;
    audio.setMusicEnabled(state.music.enabled);
    renderMusicUI();
    markModified();
  });

  dom.btnMusicKey.addEventListener('click', () => {
    audio.playUiClick('click');
    const idx = MUSIC_KEYS.indexOf(state.music.key);
    state.music.key = MUSIC_KEYS[(idx + 1) % MUSIC_KEYS.length];
    audio.setMusicKey(state.music.key);
    renderMusicUI();
    markModified();
  });

  dom.btnMusicDrift.addEventListener('click', () => {
    audio.playUiClick('click');
    const idx = MUSIC_DRIFTS.indexOf(state.music.drift);
    state.music.drift = MUSIC_DRIFTS[(idx + 1) % MUSIC_DRIFTS.length];
    audio.setMusicDrift(state.music.drift);
    renderMusicUI();
    markModified();
  });

  dom.bankPads.forEach((pad) => {
    pad.addEventListener('click', () => {
      audio.playUiClick('click');
      state.music.bank = pad.dataset.bank;
      if (!state.music.enabled) {
        state.music.enabled = true;
        audio.setMusicEnabled(true);
      }
      audio.setMusicBank(state.music.bank);
      renderMusicUI();
      markModified();
    });
  });

  let lastDetent = Math.floor(state.music.level / 6);
  const updateFromX = (clientX) => {
    const rect = dom.trackMusic.getBoundingClientRect();
    const rel = (clientX - rect.left) / rect.width;
    const pct = Math.round(Math.max(0, Math.min(1, rel)) * 100);
    if (pct === state.music.level) return;
    const detent = Math.floor(pct / 6);
    if (detent !== lastDetent) {
      lastDetent = detent;
      audio.playUiClick('tick');
    }
    state.music.level = pct;
    audio.setMusicLevel(pct);
    renderMusicUI();
    markModified();
  };

  dom.trackMusic.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dom.trackMusic.setPointerCapture(e.pointerId);
    audio.ensureContext();
    updateFromX(e.clientX);
  });
  dom.trackMusic.addEventListener('pointermove', (e) => {
    if (dom.trackMusic.hasPointerCapture(e.pointerId)) updateFromX(e.clientX);
  });
  dom.trackMusic.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 4;
    let val = state.music.level;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') val = Math.min(100, val + step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') val = Math.max(0, val - step);
    else return;
    e.preventDefault();
    audio.playUiClick('tick');
    state.music.level = val;
    audio.setMusicLevel(val);
    renderMusicUI();
    markModified();
  });
}

function bindTunerAndTransport() {
  dom.btnPlay.addEventListener('click', async () => {
    audio.ensureContext();
    audio.playUiClick('click');
    await audio.togglePlay();
    syncTransportUI();
  });

  dom.btnPresetPrev.addEventListener('click', () => {
    audio.playUiClick('click');
    loadBuiltInPreset(state.presetIndex - 1);
  });

  dom.btnPresetNext.addEventListener('click', () => {
    audio.playUiClick('click');
    loadBuiltInPreset(state.presetIndex + 1);
  });

  dom.btnRandMix.addEventListener('click', () => {
    generateProceduralMix();
  });

  dom.btnRandCombo.addEventListener('click', () => {
    shuffleHardwareCombo();
  });

  dom.btnTimer.addEventListener('click', () => {
    cycleSleepTimer();
  });

  // Central AA-2400 Knurled Rotary Dial
  let startY = 0;
  let startX = 0;
  let startVal = state.filter;
  let lastRatchet = Math.floor(state.filter / 5);

  const setFilterVal = (val) => {
    const clamped = Math.round(Math.max(0, Math.min(100, val)));
    if (clamped === state.filter) return;
    const r = Math.floor(clamped / 5);
    if (r !== lastRatchet) {
      lastRatchet = r;
      audio.playUiClick('ratchet');
    }
    state.filter = clamped;
    audio.setMasterFilter(clamped);
    renderDialUI();
    markModified();
  };

  dom.dial.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#btn-dial-reset')) return;
    e.preventDefault();
    dom.dial.setPointerCapture(e.pointerId);
    audio.ensureContext();
    startY = e.clientY;
    startX = e.clientX;
    startVal = state.filter;
  });

  dom.dial.addEventListener('pointermove', (e) => {
    if (!dom.dial.hasPointerCapture(e.pointerId)) return;
    const delta = ((startY - e.clientY) + (e.clientX - startX) * 0.75) * 0.65;
    setFilterVal(startVal + delta);
  });

  dom.dial.addEventListener('wheel', (e) => {
    e.preventDefault();
    setFilterVal(state.filter + (e.deltaY < 0 ? 4 : -4));
  }, { passive: false });

  dom.dial.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setFilterVal(state.filter + step); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setFilterVal(state.filter - step); }
  });

  dom.btnDialReset.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.playUiClick('ratchet');
    setFilterVal(70);
  });
}

// ============================================================================
// REAL-TIME RETRO DOT-MATRIX LCD OSCILLOSCOPE CANVAS
// ============================================================================
function startLcdScope() {
  const canvas = dom.lcdScope;
  const ctx2d = canvas.getContext('2d');
  const buf = new Uint8Array(128);
  let phase = 0;

  const draw = () => {
    if (!sysOpen) {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      const style = getComputedStyle(document.documentElement);
      const fg = style.getPropertyValue('--lcd-fg').trim() || '#1b2214';
      const fgDim = style.getPropertyValue('--lcd-fg-dim').trim() || 'rgba(27,34,20,0.45)';

      // Reticle center dashed line
      ctx2d.strokeStyle = fgDim;
      ctx2d.lineWidth = 1;
      ctx2d.setLineDash([2, 3]);
      ctx2d.beginPath();
      ctx2d.moveTo(0, h / 2);
      ctx2d.lineTo(w, h / 2);
      ctx2d.stroke();
      ctx2d.setLineDash([]);

      ctx2d.strokeStyle = fg;
      ctx2d.fillStyle = fg;
      ctx2d.lineWidth = 1.8;

      if (audio.getWaveformData(buf)) {
        const step = w / buf.length;
        ctx2d.beginPath();
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          const y = Math.max(2, Math.min(h - 2, h / 2 + v * (h * 1.15)));
          if (i === 0) ctx2d.moveTo(0, y);
          else ctx2d.lineTo(i * step, y);
        }
        ctx2d.stroke();

        // Retro segmented pixel bars
        ctx2d.globalAlpha = 0.34;
        for (let i = 0; i < buf.length; i += 4) {
          const amp = Math.abs(buf[i] - 128) / 128;
          const bh = Math.min(h - 4, amp * h * 1.9);
          if (bh > 2) ctx2d.fillRect(i * step, (h - bh) / 2, 2.5, bh);
        }
        ctx2d.globalAlpha = 1;
      } else {
        phase += 0.04;
        ctx2d.globalAlpha = 0.55;
        ctx2d.beginPath();
        for (let x = 0; x < w; x += 3) {
          const env = Math.sin((x / w) * Math.PI);
          const y = h / 2 + Math.sin(x * 0.04 + phase) * 3.0 * env;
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
// MEDIA SESSION API & MOBILE RESILIENCE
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
    g.fillText('HANDHELD SYNTH', 128, 168);
    g.fillStyle = '#ff5d14'; g.beginPath(); g.arc(128, 206, 12, 0, Math.PI * 2); g.fill();
    mediaArtUrl = c.toDataURL('image/png');
  } catch (_) {}
  return mediaArtUrl;
}

function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  try {
    const art = generateMediaArt();
    navigator.mediaSession.metadata = new MediaMetadata({
      title: state.patchName,
      artist: 'AETHER-01 // HANDHELD SYNTH CONSOLE',
      album: 'ZERO-LOOP PROCEDURAL AUDIO',
      artwork: art ? [{ src: art, sizes: '256x256', type: 'image/png' }] : []
    });
    navigator.mediaSession.playbackState = audio.isPlaying ? 'playing' : 'paused';
  } catch (_) {}
}

function initMediaSessionHandlers() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.setActionHandler('play', async () => { await audio.play(); syncTransportUI(); });
    navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); syncTransportUI(); });
    navigator.mediaSession.setActionHandler('previoustrack', () => loadBuiltInPreset(state.presetIndex - 1));
    navigator.mediaSession.setActionHandler('nexttrack', () => loadBuiltInPreset(state.presetIndex + 1));
  } catch (_) {}
}

function initMobileUnlockAndSw() {
  const unlock = () => {
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
  };
  document.addEventListener('touchstart', unlock, { passive: true });
  document.addEventListener('pointerdown', unlock, { passive: true });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

// ============================================================================
// BOOTSTRAP
// ============================================================================
function init() {
  initOdometer();
  buildThemeGrids();
  applyAllAudioFromState();
  renderFullUI();
  bindVerticalRollers();
  bindMusicDeck();
  bindTunerAndTransport();
  bindSysOS();
  initMediaSessionHandlers();
  initMobileUnlockAndSw();
  startLcdScope();
}

init();
