// ============================================================================
// AETHER-01 // MAIN CONTROLLER, TACTILE UI, ODOMETER, LCD SCOPE & PERSISTENCE
// ============================================================================

import {
  CHANNEL_MODES,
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

const STORAGE_KEY = 'aether01_state_v1';

const audio = new AetherAudioEngine();

// ============================================================================
// APPLICATION STATE
// ============================================================================
function clonePreset(p) {
  return JSON.parse(JSON.stringify(p));
}

function createDefaultState() {
  const first = clonePreset(BUILTIN_PRESETS[0]);
  return {
    theme: 'dark-studio', // 'dark-studio' | 'archival-beige'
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

let state = loadState();

// Sleep timer runtime state (not persisted as running across reloads)
let timerStepIdx = 0; // index into TIMER_STEPS
let timerRemainingSec = 0;
let timerInterval = null;

function loadState() {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return {
      ...def,
      ...parsed,
      channels: { ...def.channels, ...(parsed.channels || {}) },
      music: { ...def.music, ...(parsed.music || {}) },
      customMixes: Array.isArray(parsed.customMixes) ? parsed.customMixes : []
    };
  } catch (_) {
    return def;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

// ============================================================================
// DOM REFERENCES
// ============================================================================
const dom = {
  html: document.documentElement,
  metaTheme: document.getElementById('meta-theme-color'),
  ledPwr: document.getElementById('led-pwr'),

  // LCD
  lcdPatch: document.getElementById('lcd-patch'),
  lcdSleep: document.getElementById('lcd-sleep'),
  lcdKeyBpm: document.getElementById('lcd-key-bpm'),
  lcdLayers: document.getElementById('lcd-layers'),
  lcdStatus: document.getElementById('lcd-engine-status'),
  lcdFilterHz: document.getElementById('lcd-filter-hz'),
  lcdScope: document.getElementById('lcd-scope'),
  activeMixTag: document.getElementById('active-mix-tag'),

  // Music bay
  musicBay: document.querySelector('.music-bay'),
  btnMusicEng: document.getElementById('btn-music-eng'),
  ledMusicEng: document.getElementById('led-music-eng'),
  btnMusicKey: document.getElementById('btn-music-key'),
  valMusicKey: document.getElementById('val-music-key'),
  btnMusicDrift: document.getElementById('btn-music-drift'),
  valMusicDrift: document.getElementById('val-music-drift'),
  bankPads: Array.from(document.querySelectorAll('.hw-pad')),
  trackMusic: document.getElementById('track-music'),
  fillMusic: document.getElementById('fill-music'),
  capMusic: document.getElementById('cap-music'),
  valMusicLvl: document.getElementById('val-music-lvl'),

  // Master transport
  btnPlay: document.getElementById('btn-play'),
  playIcon: document.getElementById('play-icon'),
  playLabel: document.getElementById('play-label'),
  btnPresetPrev: document.getElementById('btn-preset-prev'),
  btnPresetNext: document.getElementById('btn-preset-next'),
  presetIdx: document.getElementById('preset-idx'),
  btnTimer: document.getElementById('btn-timer'),
  odometer: document.getElementById('timer-odometer'),
  odoDrums: [
    document.getElementById('odo-m1'),
    document.getElementById('odo-m2'),
    document.getElementById('odo-s1'),
    document.getElementById('odo-s2')
  ],
  dial: document.getElementById('master-filter-dial'),
  dialCap: document.getElementById('dial-cap'),

  // SYS drawer
  btnSys: document.getElementById('btn-sys'),
  sysBackdrop: document.getElementById('sys-backdrop'),
  btnSysClose: document.getElementById('btn-sys-close'),
  themeBtns: Array.from(document.querySelectorAll('[data-theme-choice]')),
  qualBtns: Array.from(document.querySelectorAll('[data-qual]')),
  clickBtns: Array.from(document.querySelectorAll('[data-clicks]')),
  customMixName: document.getElementById('custom-mix-name'),
  btnSaveMix: document.getElementById('btn-save-mix'),
  sysSavedList: document.getElementById('sys-saved-list'),
  btnExportJson: document.getElementById('btn-export-json'),
  btnImportJson: document.getElementById('btn-import-json'),
  btnResetDefaults: document.getElementById('btn-reset-defaults'),
  sysIoArea: document.getElementById('sys-io-area'),
  sysIoConfirm: document.getElementById('sys-io-confirm'),
  btnApplyImport: document.getElementById('btn-apply-import'),
  btnCancelImport: document.getElementById('btn-cancel-import'),
  sysToast: document.getElementById('sys-toast')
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
  const digits = [
    Math.floor(mins / 10),
    mins % 10,
    Math.floor(secs / 10),
    secs % 10
  ];
  digits.forEach((d, idx) => {
    const strip = dom.odoDrums[idx].querySelector('.odo-strip');
    strip.style.transform = `translateY(-${d * 20}px)`;
  });

  if (clamped > 0) {
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    dom.lcdSleep.textContent = clamped <= 60 && audio.isPlaying
      ? `FADE ${mm}:${ss}`
      : `SLP ${mm}:${ss}`;
    dom.odometer.classList.toggle('running', audio.isPlaying);
  } else {
    dom.lcdSleep.textContent = 'SLP: OFF';
    dom.odometer.classList.remove('running');
  }
}

function cycleSleepTimer() {
  audio.playUiClick('ratchet');
  timerStepIdx = (timerStepIdx + 1) % TIMER_STEPS.length;
  const minutes = TIMER_STEPS[timerStepIdx];
  timerRemainingSec = minutes * 60;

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

  // Smooth 60-second automatic master fade-out approaching zero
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
      if (timerRemainingSec === 0) {
        dom.lcdSleep.textContent = 'SLP: OFF';
      }
    }, 3500);
  }
}

// ============================================================================
// SYNC ENGINE & UI FROM STATE
// ============================================================================
function applyTheme(theme) {
  state.theme = theme === 'archival-beige' ? 'archival-beige' : 'dark-studio';
  dom.html.setAttribute('data-theme', state.theme);
  dom.metaTheme.setAttribute('content', state.theme === 'archival-beige' ? '#dfd8c8' : '#18191c');
  dom.themeBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themeChoice === state.theme);
  });
}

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
  const strip = document.querySelector(`.fader-strip[data-channel="${chName}"]`);
  const modeMeta = CHANNEL_MODES[chName].find((m) => m.id === c.mode) || CHANNEL_MODES[chName][0];

  document.getElementById(`mode-text-${chName}`).textContent = modeMeta.label;
  const track = document.getElementById(`track-${chName}`);
  const fill = document.getElementById(`fill-${chName}`);
  const cap = document.getElementById(`cap-${chName}`);
  const muteBtn = document.getElementById(`mute-${chName}`);
  const muteLed = document.getElementById(`led-mute-${chName}`);

  const pct = Math.max(0, Math.min(100, Math.round(c.level)));
  track.setAttribute('aria-valuenow', String(pct));
  // Keep cap neatly inside track height (8%..92% visual center)
  const visPct = 8 + (pct / 100) * 84;
  fill.style.height = `${Math.max(0, visPct - 4)}%`;
  cap.style.bottom = `${visPct}%`;

  const isActive = !c.muted && pct > 0;
  strip.classList.toggle('muted', c.muted);
  muteBtn.setAttribute('aria-pressed', String(c.muted));
  muteLed.classList.toggle('on', isActive);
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
  const visPct = 6 + (pct / 100) * 88;
  dom.fillMusic.style.width = `${Math.max(0, visPct - 3)}%`;
  dom.capMusic.style.left = `${visPct}%`;
  dom.valMusicLvl.textContent = `${pct}%`;
}

function renderDialUI() {
  const pct = Math.max(0, Math.min(100, Math.round(state.filter)));
  dom.dial.setAttribute('aria-valuenow', String(pct));
  const deg = -135 + (pct / 100) * 270;
  dom.dialCap.style.transform = `rotate(${deg}deg)`;
  dom.lcdFilterHz.textContent = `LPF ${formatHz(filterPercentToHz(pct))}`;
}

function renderLcdMeta() {
  dom.lcdPatch.textContent = state.isCustomModified
    ? `${state.patchName} *`
    : state.patchName;

  const activeChannels = ['noise', 'rain', 'nature', 'hearth'].filter(
    (k) => !state.channels[k].muted && state.channels[k].level > 0
  ).length;
  const totalActive = activeChannels + (state.music.enabled && state.music.level > 0 ? 1 : 0);
  dom.lcdLayers.textContent = `LYR: ${totalActive} ACTV`;

  if (state.music.enabled) {
    const bpm = audio.getEstimatedBpm();
    const bpmText = bpm > 0 ? `${bpm} BPM` : 'BEATLESS';
    dom.lcdKeyBpm.textContent = `${state.music.bank.toUpperCase()} · ${state.music.key} MAJ · ${bpmText}`;
  } else {
    dom.lcdKeyBpm.textContent = 'MUSIC ENG: BYPASS';
  }

  const liveTag = audio.isPlaying ? 'LIVE' : 'STANDBY';
  dom.lcdStatus.textContent = `ENGINE: ${liveTag} / ${audio.getSampleRateLabel()} / ZERO-LOOP`;

  dom.presetIdx.textContent = String(state.presetIndex + 1).padStart(2, '0');
  dom.activeMixTag.textContent = state.isCustomModified ? 'MODIFIED' : `PATCH ${String(state.presetIndex + 1).padStart(2, '0')}/12`;
}

function syncTransportUI() {
  const playing = audio.isPlaying;
  dom.btnPlay.setAttribute('aria-pressed', String(playing));
  dom.playIcon.textContent = playing ? '❚❚' : '▶';
  dom.playLabel.textContent = playing ? 'PAUSE' : 'PLAY';
  dom.ledPwr.classList.toggle('on', playing);
  dom.ledPwr.classList.toggle('standby', !playing);
  dom.odometer.classList.toggle('running', playing && timerRemainingSec > 0);
  renderLcdMeta();
  updateMediaSession();
}

function renderFullUI() {
  applyTheme(state.theme);
  for (const chName of ['noise', 'rain', 'nature', 'hearth']) {
    renderChannelUI(chName);
  }
  renderMusicUI();
  renderDialUI();
  syncTransportUI();
  renderSysDrawerControls();
}

function markModified() {
  state.isCustomModified = true;
  renderLcdMeta();
  saveState();
}

// ============================================================================
// PRESETS & CUSTOM USER MIXES
// ============================================================================
function loadBuiltInPreset(index) {
  const len = BUILTIN_PRESETS.length;
  const nextIdx = ((index % len) + len) % len;
  const preset = clonePreset(BUILTIN_PRESETS[nextIdx]);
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

function loadMixObject(mix) {
  if (!mix || !mix.channels || !mix.music) return false;
  const clean = clonePreset(mix);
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
    bank: ['worship', 'lofi', 'pads', 'piano'].includes(clean.music.bank) ? clean.music.bank : 'pads',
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
// INTERACTIVE HARDWARE CONTROL BINDINGS
// ============================================================================
function bindVerticalFaders() {
  const channels = ['noise', 'rain', 'nature', 'hearth'];

  channels.forEach((chName) => {
    const track = document.getElementById(`track-${chName}`);
    let lastDetent = Math.floor(state.channels[chName].level / 6);

    const updateFromClientY = (clientY) => {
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
      updateFromClientY(e.clientY);
    });

    track.addEventListener('pointermove', (e) => {
      if (track.hasPointerCapture(e.pointerId)) {
        updateFromClientY(e.clientY);
      }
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

    // Mode cycle pill above fader
    const modeBtn = document.getElementById(`mode-${chName}`);
    modeBtn.addEventListener('click', () => {
      audio.playUiClick('click');
      const modes = CHANNEL_MODES[chName];
      const idx = modes.findIndex((m) => m.id === state.channels[chName].mode);
      const next = modes[(idx + 1) % modes.length];
      state.channels[chName].mode = next.id;
      audio.setChannelMode(chName, next.id);
      renderChannelUI(chName);
      markModified();
    });

    // Mute pip button below fader
    const muteBtn = document.getElementById(`mute-${chName}`);
    muteBtn.addEventListener('click', () => {
      audio.playUiClick('click');
      state.channels[chName].muted = !state.channels[chName].muted;
      audio.setChannelMute(chName, state.channels[chName].muted);
      renderChannelUI(chName);
      markModified();
    });
  });
}

function bindMusicControls() {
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

  // Horizontal Music Level Fader
  let lastDetent = Math.floor(state.music.level / 6);
  const updateFromClientX = (clientX) => {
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
    updateFromClientX(e.clientX);
  });

  dom.trackMusic.addEventListener('pointermove', (e) => {
    if (dom.trackMusic.hasPointerCapture(e.pointerId)) {
      updateFromClientX(e.clientX);
    }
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

function bindMasterControls() {
  // Play / Pause Latching Button
  dom.btnPlay.addEventListener('click', async () => {
    audio.ensureContext();
    audio.playUiClick('click');
    await audio.togglePlay();
    syncTransportUI();
  });

  // Preset Cycle Buttons
  dom.btnPresetPrev.addEventListener('click', () => {
    audio.playUiClick('click');
    loadBuiltInPreset(state.presetIndex - 1);
  });

  dom.btnPresetNext.addEventListener('click', () => {
    audio.playUiClick('click');
    loadBuiltInPreset(state.presetIndex + 1);
  });

  // Sleep Timer Plunger
  dom.btnTimer.addEventListener('click', () => {
    cycleSleepTimer();
  });

  // Master Filter / Warmth Knurled Rotary Dial
  let startY = 0;
  let startX = 0;
  let startVal = state.filter;
  let lastRatchet = Math.floor(state.filter / 5);

  const setFilterVal = (val) => {
    const clamped = Math.round(Math.max(0, Math.min(100, val)));
    if (clamped === state.filter) return;
    const ratchet = Math.floor(clamped / 5);
    if (ratchet !== lastRatchet) {
      lastRatchet = ratchet;
      audio.playUiClick('ratchet');
    }
    state.filter = clamped;
    audio.setMasterFilter(clamped);
    renderDialUI();
    markModified();
  };

  dom.dial.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dom.dial.setPointerCapture(e.pointerId);
    audio.ensureContext();
    startY = e.clientY;
    startX = e.clientX;
    startVal = state.filter;
  });

  dom.dial.addEventListener('pointermove', (e) => {
    if (!dom.dial.hasPointerCapture(e.pointerId)) return;
    const dy = startY - e.clientY;
    const dx = e.clientX - startX;
    const delta = (dy + dx * 0.75) * 0.65;
    setFilterVal(startVal + delta);
  });

  dom.dial.addEventListener('wheel', (e) => {
    e.preventDefault();
    setFilterVal(state.filter + (e.deltaY < 0 ? 4 : -4));
  }, { passive: false });

  dom.dial.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      setFilterVal(state.filter + step);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setFilterVal(state.filter - step);
    }
  });
}

// ============================================================================
// SYS DRAWER (THEME, QUALITY, CLICKS, SAVE/EXPORT/IMPORT)
// ============================================================================
function showToast(msg) {
  dom.sysToast.textContent = msg;
  clearTimeout(showToast._tid);
  showToast._tid = setTimeout(() => {
    dom.sysToast.textContent = '';
  }, 3000);
}

function renderSysDrawerControls() {
  dom.themeBtns.forEach((b) => b.classList.toggle('active', b.dataset.themeChoice === state.theme));
  dom.qualBtns.forEach((b) => b.classList.toggle('active', b.dataset.qual === state.quality));
  dom.clickBtns.forEach((b) => b.classList.toggle('active', (b.dataset.clicks === 'on') === state.uiClicks));

  dom.sysSavedList.innerHTML = '';
  if (state.customMixes.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'silk-label silk-dim';
    empty.textContent = 'NO USER MIXES SAVED';
    dom.sysSavedList.appendChild(empty);
    return;
  }

  state.customMixes.forEach((mix, idx) => {
    const chip = document.createElement('div');
    chip.className = 'saved-chip';

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.textContent = mix.name;
    loadBtn.title = `Load ${mix.name}`;
    loadBtn.addEventListener('click', () => {
      audio.playUiClick('click');
      loadMixObject(mix);
      showToast(`LOADED: ${mix.name}`);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'chip-del';
    delBtn.textContent = '×';
    delBtn.title = `Delete ${mix.name}`;
    delBtn.addEventListener('click', () => {
      audio.playUiClick('click');
      state.customMixes.splice(idx, 1);
      saveState();
      renderSysDrawerControls();
      showToast('USER MIX DELETED');
    });

    chip.appendChild(loadBtn);
    chip.appendChild(delBtn);
    dom.sysSavedList.appendChild(chip);
  });
}

function bindSysDrawer() {
  const openDrawer = () => {
    audio.playUiClick('click');
    renderSysDrawerControls();
    dom.sysIoArea.hidden = true;
    dom.sysIoConfirm.hidden = true;
    dom.sysBackdrop.hidden = false;
  };
  const closeDrawer = () => {
    audio.playUiClick('click');
    dom.sysBackdrop.hidden = true;
  };

  dom.btnSys.addEventListener('click', openDrawer);
  dom.btnSysClose.addEventListener('click', closeDrawer);
  dom.sysBackdrop.addEventListener('click', (e) => {
    if (e.target === dom.sysBackdrop) closeDrawer();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dom.sysBackdrop.hidden) closeDrawer();
  });

  // Theme switcher
  dom.themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playUiClick('click');
      applyTheme(btn.dataset.themeChoice);
      saveState();
      showToast(`CHASSIS: ${btn.dataset.themeChoice.replace('-', ' ').toUpperCase()}`);
    });
  });

  // Audio Quality switcher
  dom.qualBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playUiClick('click');
      state.quality = btn.dataset.qual;
      audio.setQuality(state.quality);
      renderSysDrawerControls();
      renderLcdMeta();
      saveState();
      showToast(`DSP MODE: ${state.quality.toUpperCase()}`);
    });
  });

  // Tactile Clicks switcher
  dom.clickBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.uiClicks = btn.dataset.clicks === 'on';
      audio.uiClicksEnabled = state.uiClicks;
      if (state.uiClicks) audio.playUiClick('click');
      renderSysDrawerControls();
      saveState();
      showToast(`TACTILE CLICKS: ${state.uiClicks ? 'ON' : 'OFF'}`);
    });
  });

  // Save Custom Mix
  dom.btnSaveMix.addEventListener('click', () => {
    audio.playUiClick('click');
    const rawName = (dom.customMixName.value || '').trim().toUpperCase();
    const name = rawName || `USER MIX ${String(state.customMixes.length + 1).padStart(2, '0')}`;
    const mix = {
      name,
      channels: clonePreset(state.channels),
      music: clonePreset(state.music),
      filter: state.filter
    };
    const existing = state.customMixes.findIndex((m) => m.name === name);
    if (existing >= 0) state.customMixes[existing] = mix;
    else state.customMixes.unshift(mix);
    state.patchName = name;
    state.isCustomModified = false;
    dom.customMixName.value = '';
    saveState();
    renderSysDrawerControls();
    renderLcdMeta();
    showToast(`SAVED TO MEMORY: ${name}`);
  });

  // Export JSON
  dom.btnExportJson.addEventListener('click', async () => {
    audio.playUiClick('click');
    const payload = JSON.stringify({
      device: 'AETHER-01',
      version: 1,
      name: state.patchName,
      channels: state.channels,
      music: state.music,
      filter: state.filter
    }, null, 2);

    dom.sysIoArea.value = payload;
    dom.sysIoArea.hidden = false;
    dom.sysIoConfirm.hidden = true;
    try {
      await navigator.clipboard.writeText(payload);
      showToast('PRESET JSON COPIED TO CLIPBOARD');
    } catch (_) {
      dom.sysIoArea.select();
      showToast('PRESET JSON READY BELOW');
    }
  });

  // Import JSON
  dom.btnImportJson.addEventListener('click', () => {
    audio.playUiClick('click');
    dom.sysIoArea.value = '';
    dom.sysIoArea.hidden = false;
    dom.sysIoConfirm.hidden = false;
    dom.sysIoArea.focus();
  });

  dom.btnCancelImport.addEventListener('click', () => {
    audio.playUiClick('click');
    dom.sysIoArea.hidden = true;
    dom.sysIoConfirm.hidden = true;
  });

  dom.btnApplyImport.addEventListener('click', () => {
    audio.playUiClick('click');
    try {
      const parsed = JSON.parse(dom.sysIoArea.value);
      if (loadMixObject(parsed)) {
        dom.sysIoArea.hidden = true;
        dom.sysIoConfirm.hidden = true;
        showToast(`IMPORTED: ${state.patchName}`);
      } else {
        showToast('INVALID AETHER-01 PRESET FORMAT');
      }
    } catch (_) {
      showToast('JSON PARSE ERROR');
    }
  });

  // Reset Defaults
  dom.btnResetDefaults.addEventListener('click', () => {
    audio.playUiClick('ratchet');
    state = createDefaultState();
    applyAllAudioFromState();
    renderFullUI();
    saveState();
    showToast('FACTORY DEFAULTS RESTORED');
  });
}

// ============================================================================
// REAL-TIME RECESSED LCD OSCILLOSCOPE CANVAS
// ============================================================================
function startLcdScope() {
  const canvas = dom.lcdScope;
  const ctx2d = canvas.getContext('2d');
  const buf = new Uint8Array(128);
  let standbyPhase = 0;

  const draw = () => {
    const w = canvas.width;
    const h = canvas.height;
    ctx2d.clearRect(0, 0, w, h);

    const style = getComputedStyle(document.documentElement);
    const fg = style.getPropertyValue('--lcd-fg').trim() || '#ffb338';
    const fgDim = style.getPropertyValue('--lcd-fg-dim').trim() || 'rgba(255,179,56,0.45)';

    // Baseline center dashed reticle
    ctx2d.strokeStyle = fgDim;
    ctx2d.lineWidth = 1;
    ctx2d.setLineDash([2, 3]);
    ctx2d.beginPath();
    ctx2d.moveTo(0, h / 2);
    ctx2d.lineTo(w, h / 2);
    ctx2d.stroke();
    ctx2d.setLineDash([]);

    const live = audio.getWaveformData(buf);
    ctx2d.strokeStyle = fg;
    ctx2d.fillStyle = fg;
    ctx2d.lineWidth = 1.6;

    if (live) {
      // Draw crisp phosphor oscilloscope waveform + subtle dot-matrix bars
      const step = w / buf.length;
      ctx2d.beginPath();
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        const y = h / 2 + v * (h * 1.15);
        const clampedY = Math.max(2, Math.min(h - 2, y));
        const x = i * step;
        if (i === 0) ctx2d.moveTo(x, clampedY);
        else ctx2d.lineTo(x, clampedY);
      }
      ctx2d.stroke();

      // Tiny vertical phosphor level ticks every 8 samples
      ctx2d.globalAlpha = 0.35;
      for (let i = 0; i < buf.length; i += 4) {
        const amp = Math.abs(buf[i] - 128) / 128;
        const barH = Math.min(h - 4, amp * h * 1.8);
        if (barH > 1.5) {
          ctx2d.fillRect(i * step, (h - barH) / 2, 2, barH);
        }
      }
      ctx2d.globalAlpha = 1;
    } else {
      // Calm standby sine-pulse scanline
      standbyPhase += 0.04;
      ctx2d.globalAlpha = 0.55;
      ctx2d.beginPath();
      for (let x = 0; x < w; x += 3) {
        const env = Math.sin((x / w) * Math.PI);
        const y = h / 2 + Math.sin(x * 0.045 + standbyPhase) * 2.2 * env;
        if (x === 0) ctx2d.moveTo(x, y);
        else ctx2d.lineTo(x, y);
      }
      ctx2d.stroke();
      ctx2d.globalAlpha = 1;
    }

    requestAnimationFrame(draw);
  };

  requestAnimationFrame(draw);
}

// ============================================================================
// MEDIA SESSION API (iOS / ANDROID / DESKTOP LOCK-SCREEN CONTROLS)
// ============================================================================
let mediaArtworkUrl = null;

function generateMediaArtwork() {
  if (mediaArtworkUrl) return mediaArtworkUrl;
  try {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#1b1d21';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#ff981a';
    g.lineWidth = 8;
    g.strokeRect(18, 18, 220, 220);
    g.fillStyle = '#140d04';
    g.fillRect(38, 48, 180, 74);
    g.fillStyle = '#ffb338';
    g.font = 'bold 26px monospace';
    g.textAlign = 'center';
    g.fillText('AETHER-01', 128, 94);
    g.fillStyle = '#c9ccd1';
    g.font = 'bold 14px monospace';
    g.fillText('AMBIENT CONSOLE', 128, 168);
    g.fillStyle = '#ff5d14';
    g.beginPath();
    g.arc(128, 206, 12, 0, Math.PI * 2);
    g.fill();
    mediaArtworkUrl = c.toDataURL('image/png');
  } catch (_) {}
  return mediaArtworkUrl;
}

function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  try {
    const art = generateMediaArtwork();
    navigator.mediaSession.metadata = new MediaMetadata({
      title: state.patchName,
      artist: 'AETHER-01 // GENERATIVE CONSOLE',
      album: 'ZERO-LOOP PROCEDURAL AUDIO',
      artwork: art ? [{ src: art, sizes: '256x256', type: 'image/png' }] : []
    });
    navigator.mediaSession.playbackState = audio.isPlaying ? 'playing' : 'paused';
  } catch (_) {}
}

function initMediaSessionHandlers() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.setActionHandler('play', async () => {
      await audio.play();
      syncTransportUI();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      audio.pause();
      syncTransportUI();
    });
    navigator.mediaSession.setActionHandler('previoustrack', () => {
      loadBuiltInPreset(state.presetIndex - 1);
    });
    navigator.mediaSession.setActionHandler('nexttrack', () => {
      loadBuiltInPreset(state.presetIndex + 1);
    });
  } catch (_) {}
}

// ============================================================================
// MOBILE iOS AUDIO UNLOCK & SERVICE WORKER REGISTRATION
// ============================================================================
function initMobileAudioUnlock() {
  const unlock = () => {
    if (audio.ctx && audio.ctx.state === 'suspended') {
      audio.ctx.resume().catch(() => {});
    }
  };
  document.addEventListener('touchstart', unlock, { passive: true });
  document.addEventListener('pointerdown', unlock, { passive: true });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

// ============================================================================
// BOOTSTRAP
// ============================================================================
function init() {
  initOdometer();
  applyAllAudioFromState();
  renderFullUI();
  bindVerticalFaders();
  bindMusicControls();
  bindMasterControls();
  bindSysDrawer();
  initMediaSessionHandlers();
  initMobileAudioUnlock();
  startLcdScope();
  registerServiceWorker();
}

init();
