// ============================================================================
// AETHER-01 // UTC-SYNCHRONIZED PROCEDURAL LIVE STATION AUDIO ENGINE
// Zero external audio files, zero MP3 loops, zero servers.
// Deterministic UTC PRNG ensures every listener on a station hears the same bar!
// ============================================================================

const KEY_ROOT_MIDI = { C: 48, D: 50, F: 53, G: 55, A: 57 };
const PENTA_MAJ = [0, 2, 4, 7, 9];
const PENTA_MIN = [0, 3, 5, 7, 10];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Fast deterministic PRNG (Mulberry32) so global UTC time produces identical music everywhere
function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(a, b, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export function filterPercentToHz(pct) {
  const norm = clamp(pct / 100, 0, 1);
  return 320 * Math.pow(16000 / 320, norm);
}

export function formatHz(hz) {
  return hz >= 1000 ? `${(hz / 1000).toFixed(1)}K` : `${Math.round(hz)}HZ`;
}

// ============================================================================
// NOISE, PULSE WAVE & ALGORITHMIC REVERB IR GENERATORS
// ============================================================================
function crossfadeEdges(data, fadeSamples) {
  const len = data.length;
  const f = Math.min(fadeSamples, Math.floor(len / 8));
  for (let i = 0; i < f; i++) {
    const fi = 0.5 - 0.5 * Math.cos(Math.PI * (i / f));
    data[i] = data[i] * fi + data[len - f + i] * (1 - fi);
  }
}

function generateBuffers(ctx) {
  const sr = ctx.sampleRate;
  const fade = Math.floor(sr * 0.14);

  // Pink Noise — Paul Kellet refined 7-stage filter (11s stereo)
  const pink = ctx.createBuffer(2, sr * 11, sr);
  for (let ch = 0; ch < 2; ch++) {
    const out = pink.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let w = 0; w < 2048; w++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.96900 * b2 + wn * 0.1538520;
      b3 = 0.86650 * b3 + wn * 0.3104856;
      b4 = 0.55000 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.0168980;
      b6 = wn * 0.115926;
    }
    for (let i = 0; i < out.length; i++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.96900 * b2 + wn * 0.1538520;
      b3 = 0.86650 * b3 + wn * 0.3104856;
      b4 = 0.55000 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.0168980;
      out[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.095, -0.95, 0.95);
      b6 = wn * 0.115926;
    }
    crossfadeEdges(out, fade);
  }

  // Brown Noise — Leaky Integrator (13s stereo)
  const brown = ctx.createBuffer(2, sr * 13, sr);
  for (let ch = 0; ch < 2; ch++) {
    const out = brown.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < out.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      out[i] = clamp(last * 3.1, -0.95, 0.95);
    }
    crossfadeEdges(out, fade);
  }

  // Short impulse noise burst (60ms mono)
  const impulse = ctx.createBuffer(1, Math.floor(sr * 0.06), sr);
  const impData = impulse.getChannelData(0);
  for (let i = 0; i < impData.length; i++) {
    impData[i] = Math.random() * 2 - 1;
  }

  // Authentic Game Boy 15-bit LFSR Noise (4s mono, sample-and-hold stepped for retro drums & SFX)
  const lfsr = ctx.createBuffer(1, sr * 4, sr);
  const lfsrData = lfsr.getChannelData(0);
  let reg15 = 0x7FFF;
  const step15 = Math.max(2, Math.floor(sr / 11500));
  let hold15 = 0;
  for (let i = 0; i < lfsrData.length; i++) {
    if (i % step15 === 0) {
      const bit = (reg15 ^ (reg15 >> 1)) & 1;
      reg15 = (reg15 >> 1) | (bit << 14);
      hold15 = (reg15 & 1) ? 0.82 : -0.82;
    }
    lfsrData[i] = hold15;
  }

  // Authentic Game Boy 7-bit Metallic LFSR Noise (2s mono, iconic retro hi-hats, cymbals & sparks)
  const lfsr7 = ctx.createBuffer(1, sr * 2, sr);
  const lfsr7Data = lfsr7.getChannelData(0);
  let reg7 = 0x7F;
  const step7 = Math.max(3, Math.floor(sr / 9200));
  let hold7 = 0;
  for (let i = 0; i < lfsr7Data.length; i++) {
    if (i % step7 === 0) {
      const bit = (reg7 ^ (reg7 >> 1)) & 1;
      reg7 = (reg7 >> 1) | (bit << 6);
      hold7 = (reg7 & 1) ? 0.78 : -0.78;
    }
    lfsr7Data[i] = hold7;
  }

  return { pink, brown, impulse, lfsr, lfsr7 };
}

function generateReverbIR(ctx, duration = 4.0, decay = 3.0) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * duration);
  const ir = ctx.createBuffer(2, len, sr);
  const att = Math.floor(sr * 0.032);
  for (let ch = 0; ch < 2; ch++) {
    const out = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      lp = lp + (0.16 + 0.68 * (1 - t)) * ((Math.random() * 2 - 1) - lp);
      out[i] = lp * Math.pow(1 - t, decay) * (i < att ? i / att : 1) * 0.65;
    }
  }
  return ir;
}

function createPulseWave(ctx, duty = 0.25, harmonics = 28) {
  const real = new Float32Array(harmonics);
  const imag = new Float32Array(harmonics);
  for (let n = 1; n < harmonics; n++) {
    imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

// Authentic Game Boy 32-sample 4-bit Wave-RAM wavetable converted via DFT into PeriodicWave
function createQuantizedWave(ctx, shapeFn, harmonics = 16) {
  const N = 32;
  const table = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const raw = clamp(shapeFn(i / N), -1, 1);
    // 4-bit quantization (16 discrete steps like DMG-01 Wave Channel!)
    table[i] = Math.round(((raw + 1) * 0.5) * 15) / 7.5 - 1;
  }
  const real = new Float32Array(harmonics);
  const imag = new Float32Array(harmonics);
  for (let k = 1; k < harmonics; k++) {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) {
      const ang = (2 * Math.PI * k * n) / N;
      re += table[n] * Math.cos(ang);
      im -= table[n] * Math.sin(ang);
    }
    real[k] = (2 * re) / N;
    imag[k] = (2 * im) / N;
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

// Synthesize a 30-second silent 8-bit mono PCM WAV in memory (zero external files).
// Playing a long, DOM-attached, non-muted silent <audio loop> alongside Web Audio
// keeps iOS Safari / Home Screen PWAs and Android Chrome in media playback mode
// (AVAudioSessionCategoryPlayback + Foreground Media Service) so audio plays both
// with the physical ringer switch OFF AND continuously when the screen is locked.
function createSilentWavUrl(durationSec = 30) {
  const sampleRate = 8000;
  const numSamples = sampleRate * durationSec;
  const buf = new ArrayBuffer(44 + numSamples);
  const view = new DataView(buf);
  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);          // PCM
  view.setUint16(22, 1, true);          // Mono
  view.setUint32(24, sampleRate, true); // Sample rate
  view.setUint32(28, sampleRate, true); // Byte rate
  view.setUint16(32, 1, true);          // Block align
  view.setUint16(34, 8, true);          // 8-bit unsigned PCM
  writeStr(36, 'data');
  view.setUint32(40, numSamples, true);
  new Uint8Array(buf, 44).fill(0x80);   // 0x80 = exact mathematical zero silence
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

// ============================================================================
// MAIN LIVE PROCEDURAL STATION ENGINE
// ============================================================================
export class AetherStationEngine {
  constructor() {
    this.ctx = null;
    this.buffers = null;
    this.pulse50 = null;
    this.pulse25 = null;
    this.pulse125 = null;
    this.waveTri4 = null;
    this.wavePluck4 = null;
    this.waveRhodes4 = null;
    this.waveOrgan4 = null;
    this.wavePiano4 = null;
    this.isInitialized = false;
    this.isPlaying = false;
    this.uiClicksEnabled = true;
    this.quality = 'studio';
    this.userWarmthOffset = 0; // -30..+30 fine warmth trim from SYS

    // Lock-screen & iOS silent-switch playback session anchor + watchdog
    this.iosAudioEl = null;
    this.iosSilentUrl = null;
    this._iosStopTimer = null;
    this._lifecycleBound = false;
    this._suppressAnchorEvents = false;
    this._lastWatchdogCtxTime = -1;
    this._lastWatchdogWallMs = 0;
    this._lastBgCallbackMs = 0;
    this.onBackgroundTick = null;
    this.onExternalTransport = null;

    // Master buses (per-station buses live on this.activeStage and are aliased here)
    this.envBus = null;
    this.envFilter = null;
    this.sfxBus = null;
    this.sfxFilter = null;
    this.musicBus = null;
    this.drumBus = null;
    this.drumFilter = null;
    this.masterFilter = null;
    this.masterComp = null;
    this.sleepFadeGain = null;
    this.transportGain = null;
    this.analyser = null;
    this.uiGain = null;
    this.tuneFxGain = null;
    this._activeTuneChirpGain = null;

    // FX buses & cached impulse response
    this.reverbIR = null;
    this.reverbNode = null;
    this.reverbSend = null;
    this.delaySend = null;
    this.wobbleSend = null;

    // Active isolated station stage & cleanup registry
    this.activeStage = null;
    this.currentStation = null;
    this.envNodes = [];
    this.envTimers = [];
    this.envFadeGain = null;

    // Unthrottled Web Worker + UTC-synced lookahead scheduler
    this.schedulerWorker = null;
    this.schedulerWorkerUrl = null;
    this.schedulerInterval = null;
    this.lastScheduledBar = -1;
    this.lastScheduledBeat = -1;
  }

  _setAudioSessionPlayback() {
    try {
      if (typeof navigator !== 'undefined' && 'audioSession' in navigator && navigator.audioSession) {
        if (navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      }
    } catch (_) {}
  }

  applyLiveMediaPosition() {
    try {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') {
        return;
      }
      // W3C Media Session & Safari 15+ / Chrome 81+: duration: Infinity marks an endless
      // LIVE broadcast so iOS Lock Screen, CarPlay, and Android show LIVE instead of a timer.
      navigator.mediaSession.setPositionState({
        duration: Infinity,
        playbackRate: 1.0,
        position: 0
      });
    } catch (_) {
      // Fallback for older browsers that reject Infinity: clear finite duration scrubber
      try { navigator.mediaSession.setPositionState(); } catch (__) {}
    }
  }

  _ensureIosPlaybackAnchor() {
    if (this.iosAudioEl || typeof document === 'undefined') return this.iosAudioEl;
    try {
      this.iosSilentUrl = createSilentWavUrl(120);
      const el = document.createElement('audio');
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.setAttribute('x-webkit-airplay', 'allow');
      el.setAttribute('aria-hidden', 'true');
      el.preload = 'auto';
      el.loop = true;
      el.muted = false; // Must be unmuted at full volume (exact zero PCM) for lock-screen focus
      el.volume = 1.0;
      el.src = this.iosSilentUrl;
      // Attach to DOM without display:none so iOS WebKit preserves background media priority
      el.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0.001;pointer-events:none;';
      if (document.body) document.body.appendChild(el);

      // Re-assert LIVE (Infinity) position state whenever the silent anchor loads, starts, or loops
      const assertLive = () => {
        if (this.isPlaying) this.applyLiveMediaPosition();
      };
      el.addEventListener('loadedmetadata', assertLive);
      el.addEventListener('durationchange', assertLive);
      el.addEventListener('playing', assertLive);
      el.addEventListener('seeked', assertLive);

      // Defensive restart if loop ever hiccups while playing
      el.addEventListener('ended', () => {
        if (this.isPlaying) {
          try {
            el.currentTime = 0;
            const p = el.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
            this.applyLiveMediaPosition();
          } catch (_) {}
        }
      });

      // Sync with Lock Screen / AirPods / CarPlay / OS audio interruptions
      el.addEventListener('pause', () => {
        if (this._suppressAnchorEvents || !this.isPlaying) return;
        this.pause();
        if (typeof this.onExternalTransport === 'function') this.onExternalTransport(false);
      });
      el.addEventListener('play', () => {
        if (this._suppressAnchorEvents || this.isPlaying) return;
        this.play().then(() => {
          if (typeof this.onExternalTransport === 'function') this.onExternalTransport(true);
        }).catch(() => {});
      });

      this.iosAudioEl = el;
    } catch (_) {}
    return this.iosAudioEl;
  }

  _startIosPlaybackAnchor() {
    this._setAudioSessionPlayback();
    if (this._iosStopTimer) {
      clearTimeout(this._iosStopTimer);
      this._iosStopTimer = null;
    }
    const el = this._ensureIosPlaybackAnchor();
    if (el) {
      try {
        this._suppressAnchorEvents = true;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.then(() => {
            if (this.isPlaying) this.applyLiveMediaPosition();
          }).catch(() => {}).finally(() => { this._suppressAnchorEvents = false; });
        } else {
          this._suppressAnchorEvents = false;
          if (this.isPlaying) this.applyLiveMediaPosition();
        }
      } catch (_) {
        this._suppressAnchorEvents = false;
      }
    }
  }

  _stopIosPlaybackAnchor(delayMs = 1600) {
    if (this._iosStopTimer) {
      clearTimeout(this._iosStopTimer);
      this._iosStopTimer = null;
    }
    const stopNow = () => {
      if (this.isPlaying) return;
      if (this.iosAudioEl) {
        try {
          this._suppressAnchorEvents = true;
          this.iosAudioEl.pause();
        } catch (_) {}
        setTimeout(() => { this._suppressAnchorEvents = false; }, 60);
      }
    };
    if (delayMs > 0) {
      this._iosStopTimer = setTimeout(stopNow, delayMs);
    } else {
      stopNow();
    }
  }

  _reviveBackgroundAudio() {
    if (!this.isPlaying) return;
    this._setAudioSessionPlayback();
    if (this.iosAudioEl && this.iosAudioEl.paused) {
      this._startIosPlaybackAnchor();
    }
    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      this.ctx.resume().catch(() => {});
    }
    this.applyLiveMediaPosition();
  }

  _bindLifecycleGuards() {
    if (this._lifecycleBound || typeof document === 'undefined') return;
    this._lifecycleBound = true;

    // Immediately pre-buffer upcoming bars/beats & keep context alive on screen lock
    document.addEventListener('visibilitychange', () => {
      if (!this.isPlaying) return;
      this._reviveBackgroundAudio();
      if (document.hidden) {
        this._schedulerTick(3.6);
      } else {
        this._schedulerTick(0.4);
      }
    });

    // If iOS interrupts/resumes audioSession (e.g. phone call or lock transition)
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession && typeof navigator.audioSession.addEventListener === 'function') {
        navigator.audioSession.addEventListener('statechange', () => {
          if (this.isPlaying && navigator.audioSession.state !== 'active') {
            this._reviveBackgroundAudio();
          }
        });
      }
    } catch (_) {}
  }

  ensureContext() {
    this._setAudioSessionPlayback();
    this._bindLifecycleGuards();
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx({ latencyHint: 'playback' });
    this.ctx.addEventListener('statechange', () => {
      if (this.isPlaying && this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
        this.ctx.resume().catch(() => {});
      }
    });
    this.buffers = generateBuffers(this.ctx);
    this.pulse50 = createPulseWave(this.ctx, 0.5, 24);
    this.pulse25 = createPulseWave(this.ctx, 0.25, 28);
    this.pulse125 = createPulseWave(this.ctx, 0.125, 28);
    // 4-bit DMG/GBA Wave-RAM instrument tables (authentic cozy handheld character)
    this.waveTri4 = createQuantizedWave(this.ctx, (t) => 1 - 4 * Math.abs(t - 0.5), 14);
    this.wavePluck4 = createQuantizedWave(
      this.ctx,
      (t) => 0.65 * Math.sin(2 * Math.PI * t) + 0.35 * Math.sin(4 * Math.PI * t) + 0.18 * Math.sin(6 * Math.PI * t),
      18
    );
    this.waveRhodes4 = createQuantizedWave(
      this.ctx,
      (t) => 0.78 * Math.sin(2 * Math.PI * t) + 0.24 * Math.sin(6 * Math.PI * t) + 0.10 * Math.cos(4 * Math.PI * t),
      16
    );
    this.waveOrgan4 = createQuantizedWave(
      this.ctx,
      (t) => 0.52 * Math.sin(2 * Math.PI * t) + 0.34 * Math.sin(4 * Math.PI * t) + 0.22 * Math.sin(6 * Math.PI * t) + 0.14 * Math.sin(8 * Math.PI * t),
      18
    );
    this.wavePiano4 = createQuantizedWave(
      this.ctx,
      (t) => 0.72 * Math.sin(2 * Math.PI * t) + 0.28 * Math.sin(4 * Math.PI * t) + 0.12 * Math.sin(8 * Math.PI * t),
      16
    );

    const ctx = this.ctx;
    // Global output mastering chain (persists across station changes)
    this.masterComp = ctx.createDynamicsCompressor();
    this.masterComp.threshold.value = -13;
    this.masterComp.knee.value = 16;
    this.masterComp.ratio.value = 3.2;
    this.masterComp.attack.value = 0.012;
    this.masterComp.release.value = 0.22;

    this.sleepFadeGain = ctx.createGain();
    this.sleepFadeGain.gain.value = 1.0;

    this.transportGain = ctx.createGain();
    this.transportGain.gain.value = 0.0001;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.84;

    this.uiGain = ctx.createGain();
    this.uiGain.gain.value = 0.29;
    this.uiGain.connect(ctx.destination);

    // Dedicated bus for Game Boy sound-chip station-tuning SFX (respects Play/Pause & compressor)
    this.tuneFxGain = ctx.createGain();
    this.tuneFxGain.gain.value = 0.72;
    this.tuneFxGain.connect(this.masterComp);

    this.masterComp.connect(this.sleepFadeGain);
    this.sleepFadeGain.connect(this.transportGain);
    this.transportGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Pre-generate algorithmic stereo reverb IR once and reuse across isolated station stages
    this.reverbIR = generateReverbIR(ctx, this.quality === 'eco' ? 2.4 : 4.2, 3.0);

    this.isInitialized = true;
    this._mountStationStage(this.currentStation, false);
    return ctx;
  }

  _createStationStage(withBloom = false) {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const masterGain = ctx.createGain();
    if (withBloom) {
      // Hold near-zero during the 42ms Game Boy carrier scan & old-station hush, then bloom cleanly
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.setValueAtTime(0.0001, now + 0.042);
      masterGain.gain.linearRampToValueAtTime(1.0, now + 0.175);
    } else {
      masterGain.gain.setValueAtTime(1.0, now);
    }
    masterGain.connect(this.masterComp);

    // 1. Continuous World Ambience Bus (wind, hearth, rain, surf, city, forest, train)
    const envBus = ctx.createGain();
    envBus.gain.value = 1.38;
    const envFilter = ctx.createBiquadFilter();
    envFilter.type = 'lowpass';
    envFilter.frequency.value = 3400;
    envFilter.Q.value = 0.6;
    envBus.connect(envFilter);
    envFilter.connect(masterGain);

    // 2. Discrete World Sound Effects Bus (crackle, owls, horns, anvil, birds, chimes, typing, etc.)
    const sfxBus = ctx.createGain();
    sfxBus.gain.value = 1.48;
    const sfxFilter = ctx.createBiquadFilter();
    sfxFilter.type = 'lowpass';
    sfxFilter.frequency.value = 6800;
    sfxFilter.Q.value = 0.65;
    sfxBus.connect(sfxFilter);
    sfxFilter.connect(masterGain);

    // 3. Handheld Music Bus (instruments, chords, arps, reverb & delay)
    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.78;
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = filterPercentToHz(68);
    masterFilter.Q.value = 0.65;
    musicBus.connect(masterFilter);
    masterFilter.connect(masterGain);

    // 4. Dedicated Handheld Percussion & Drum Bus (bypasses dark master LPF)
    const drumBus = ctx.createGain();
    drumBus.gain.value = 1.22;
    const drumFilter = ctx.createBiquadFilter();
    drumFilter.type = 'lowpass';
    drumFilter.frequency.value = 7400;
    drumFilter.Q.value = 0.7;
    drumBus.connect(drumFilter);
    drumFilter.connect(masterGain);

    // 5. Isolated Stereo Convolver Reverb (reuses pre-generated reverbIR buffer!)
    const reverbSend = ctx.createGain();
    const reverbNode = ctx.createConvolver();
    reverbNode.buffer = this.reverbIR;
    const revLP = ctx.createBiquadFilter();
    revLP.type = 'lowpass';
    revLP.frequency.value = 4000;
    const revWet = ctx.createGain();
    revWet.gain.value = 0.62;
    reverbSend.connect(reverbNode);
    reverbNode.connect(revLP);
    revLP.connect(revWet);
    revWet.connect(musicBus);

    // 6. Isolated Stereo Cross-Delay
    const delaySend = ctx.createGain();
    const dL = ctx.createDelay(1.2);
    const dR = ctx.createDelay(1.2);
    dL.delayTime.value = 0.375;
    dR.delayTime.value = 0.52;
    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.34;
    fbR.gain.value = 0.32;
    const dLP = ctx.createBiquadFilter();
    dLP.type = 'lowpass';
    dLP.frequency.value = 2000;
    const pL = ctx.createStereoPanner();
    const pR = ctx.createStereoPanner();
    pL.pan.value = -0.55;
    pR.pan.value = 0.55;
    const dOut = ctx.createGain();
    dOut.gain.value = 0.44;
    delaySend.connect(dL);
    delaySend.connect(dR);
    dL.connect(dLP);
    dR.connect(dLP);
    dLP.connect(fbL);
    dLP.connect(fbR);
    fbL.connect(dR);
    fbR.connect(dL);
    dL.connect(pL);
    dR.connect(pR);
    pL.connect(dOut);
    pR.connect(dOut);
    dOut.connect(musicBus);
    dOut.connect(reverbSend);

    // 7. Isolated Tape / Lo-Fi Wobble Bus
    const wobbleSend = ctx.createGain();
    const wd = ctx.createDelay(0.08);
    wd.delayTime.value = 0.015;
    const wlfo = ctx.createOscillator();
    wlfo.type = 'triangle';
    wlfo.frequency.value = 0.42;
    const wDepth = ctx.createGain();
    wDepth.gain.value = 0.0017;
    wlfo.connect(wDepth);
    wDepth.connect(wd.delayTime);
    wlfo.start();
    const wTone = ctx.createBiquadFilter();
    wTone.type = 'lowpass';
    wTone.frequency.value = 2400;
    wobbleSend.connect(wd);
    wd.connect(wTone);
    wTone.connect(musicBus);
    wTone.connect(reverbSend);

    const stage = {
      masterGain,
      envBus,
      envFilter,
      sfxBus,
      sfxFilter,
      musicBus,
      masterFilter,
      drumBus,
      drumFilter,
      reverbSend,
      reverbNode,
      delaySend,
      wobbleSend,
      envNodes: [],
      envTimers: [],
      fxSources: [wlfo],
      cleanupNodes: [masterGain, fbL, fbR, dL, dR, dLP, reverbNode, wd, wDepth]
    };

    // Alias active stage buses so all synths, drums & SFX route automatically to the active stage
    this.activeStage = stage;
    this.envBus = stage.envBus;
    this.envFilter = stage.envFilter;
    this.sfxBus = stage.sfxBus;
    this.sfxFilter = stage.sfxFilter;
    this.musicBus = stage.musicBus;
    this.masterFilter = stage.masterFilter;
    this.drumBus = stage.drumBus;
    this.drumFilter = stage.drumFilter;
    this.reverbSend = stage.reverbSend;
    this.reverbNode = stage.reverbNode;
    this.delaySend = stage.delaySend;
    this.wobbleSend = stage.wobbleSend;
    this.envNodes = stage.envNodes;
    this.envTimers = stage.envTimers;
    return stage;
  }

  _retireStage(stage, fadeSec = 0.055) {
    if (!stage || !this.ctx) return;
    // Immediately cancel all pending SFX/world timers belonging to the outgoing station
    for (const tid of stage.envTimers) {
      clearTimeout(tid);
      clearInterval(tid);
    }
    stage.envTimers.length = 0;

    const now = this.ctx.currentTime;
    try {
      const g = stage.masterGain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch (_) {}

    // Disconnect and stop all sources cleanly right after the fade-out finishes
    setTimeout(() => {
      for (const n of stage.envNodes) {
        try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
        try { n.disconnect(); } catch (_) {}
      }
      stage.envNodes.length = 0;
      for (const s of stage.fxSources) {
        try { if (typeof s.stop === 'function') s.stop(); } catch (_) {}
        try { s.disconnect(); } catch (_) {}
      }
      for (const c of stage.cleanupNodes) {
        try { c.disconnect(); } catch (_) {}
      }
    }, Math.ceil(fadeSec * 1000) + 35);
  }

  _mountStationStage(station, withBloom = false) {
    this._createStationStage(withBloom);
    this._applyStationWarmth(true);
    if (station) {
      this._activateStationGraph(station);
    }
  }

  // ==========================================================================
  // GAME BOY DMG-01 SOUND-CHIP FREQUENCY CHANGE SFX (~90ms, KEY-LOCKED!)
  // Plays an authentic 4-bit LFSR carrier flutter + rapid stepped 12.5% pulse
  // scan + warm 25% pulse signal-lock ping tuned to the incoming station's key
  // ==========================================================================
  _playGameBoyTuneLock(station) {
    if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running' || !this.tuneFxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Duck any previous tune chirp immediately when rapid-surfing across stations
    if (this._activeTuneChirpGain) {
      try {
        const pg = this._activeTuneChirpGain.gain;
        pg.cancelScheduledValues(now);
        pg.setValueAtTime(Math.max(0.0001, pg.value), now);
        pg.linearRampToValueAtTime(0.0001, now + 0.01);
      } catch (_) {}
    }

    const chirpGain = ctx.createGain();
    chirpGain.gain.setValueAtTime(1.0, now);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2650;
    lp.Q.value = 0.7;
    chirpGain.connect(lp);
    lp.connect(this.tuneFxGain);
    this._activeTuneChirpGain = chirpGain;

    // Resolve target harmonic frequency from incoming station's musical key (or deterministic chime for pure-FX)
    const stnNum = station?.num || 1;
    const rootMidi = station?.music?.key
      ? (KEY_ROOT_MIDI[station.music.key] || 50)
      : (48 + ((stnNum * 5) % 12));
    const targetHz = midiToFreq(rootMidi + 12); // Cozy mid-high lock pitch (~293–587 Hz)

    // 1. DMG-01 CH4 4-bit LFSR-style soft radio-carrier frequency-hop whisper (0 -> 34ms)
    if (this.buffers.white) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.buffers.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(980, now);
      bp.frequency.exponentialRampToValueAtTime(2150, now + 0.034);
      bp.Q.value = 2.6;
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.14, now + 0.005);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      nSrc.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(chirpGain);
      nSrc.start(now, (stnNum * 0.37) % 1.5);
      nSrc.stop(now + 0.042);
    }

    // 2. DMG-01 CH1 12.5% pulse rapid 3-step hardware register frequency scan (0 -> 39ms)
    const scanOsc = ctx.createOscillator();
    if (this.pulse125) scanOsc.setPeriodicWave(this.pulse125);
    else scanOsc.type = 'square';
    scanOsc.frequency.setValueAtTime(targetHz * 0.63, now);
    scanOsc.frequency.setValueAtTime(targetHz * 1.19, now + 0.013);
    scanOsc.frequency.setValueAtTime(targetHz * 0.89, now + 0.026);
    const sEnv = ctx.createGain();
    sEnv.gain.setValueAtTime(0.0001, now);
    sEnv.gain.linearRampToValueAtTime(0.095, now + 0.004);
    sEnv.gain.setValueAtTime(0.088, now + 0.034);
    sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.044);
    scanOsc.connect(sEnv);
    sEnv.connect(chirpGain);
    scanOsc.start(now);
    scanOsc.stop(now + 0.048);

    // 3. DMG-01 CH2 25% pulse warm key-locked signal-acquisition blip (39 -> 96ms)
    const lockOsc = ctx.createOscillator();
    if (this.pulse25) lockOsc.setPeriodicWave(this.pulse25);
    else lockOsc.type = 'square';
    lockOsc.frequency.setValueAtTime(targetHz, now + 0.039);
    const lEnv = ctx.createGain();
    lEnv.gain.setValueAtTime(0.0001, now + 0.038);
    lEnv.gain.linearRampToValueAtTime(0.125, now + 0.043);
    lEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.098);
    lockOsc.connect(lEnv);
    lEnv.connect(chirpGain);
    lockOsc.start(now + 0.038);
    lockOsc.stop(now + 0.105);

    // Cleanup wrapper nodes once done
    setTimeout(() => {
      try { chirpGain.disconnect(); lp.disconnect(); } catch (_) {}
      if (this._activeTuneChirpGain === chirpGain) this._activeTuneChirpGain = null;
    }, 150);
  }

  setQuality(q) {
    this.quality = q === 'eco' ? 'eco' : 'studio';
    if (this.isInitialized && this.ctx) {
      this.reverbIR = generateReverbIR(this.ctx, this.quality === 'eco' ? 2.4 : 4.2, 3.0);
      if (this.reverbNode) this.reverbNode.buffer = this.reverbIR;
    }
  }

  setWarmthOffset(offset) {
    this.userWarmthOffset = clamp(offset, -30, 30);
    this._applyStationWarmth(false);
  }

  getEffectiveWarmth() {
    const base = this.currentStation ? this.currentStation.warmth : 68;
    return clamp(base + this.userWarmthOffset, 10, 100);
  }

  _applyStationWarmth(immediate = false) {
    if (!this.ctx || !this.masterFilter) return;
    const eff = this.getEffectiveWarmth();
    const now = this.ctx.currentTime;
    const targetHz = filterPercentToHz(eff);
    const envHz = clamp(2800 + (eff - 68) * 34, 1800, 4400);
    if (immediate) {
      this.masterFilter.frequency.setValueAtTime(targetHz, now);
      if (this.envFilter) this.envFilter.frequency.setValueAtTime(envHz, now);
    } else {
      this.masterFilter.frequency.setTargetAtTime(targetHz, now, 0.08);
      if (this.envFilter) this.envFilter.frequency.setTargetAtTime(envHz, now, 0.08);
    }
  }

  getSampleRateLabel() {
    if (this.quality === 'eco') return 'ECO DSP';
    return `${this.ctx ? Math.round(this.ctx.sampleRate / 1000) : 48}KHZ`;
  }

  // ==========================================================================
  // TRANSPORT PLAY / PAUSE (SMOOTH 1.5s FADE)
  // ==========================================================================
  async togglePlay() {
    if (this.isPlaying) this.pause();
    else await this.play();
    return this.isPlaying;
  }

  async play() {
    // Must fire synchronously inside user gesture before any await so iOS switches
    // to AVAudioSessionCategoryPlayback even when the physical silent switch is OFF
    this._startIosPlaybackAnchor();
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') await ctx.resume();
    const now = ctx.currentTime;
    this.isPlaying = true;

    this.sleepFadeGain.gain.cancelScheduledValues(now);
    this.sleepFadeGain.gain.setValueAtTime(1.0, now);

    const g = this.transportGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.linearRampToValueAtTime(1.0, now + 1.5);

    this.lastScheduledBar = -1;
    this.lastScheduledBeat = -1;
    this._startScheduler();
  }

  pause() {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    this.isPlaying = false;

    const g = this.transportGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0.0001, now + 1.5);

    this._stopScheduler();
    // Wait until the 1.5s fade-out completes before releasing the iOS playback session
    this._stopIosPlaybackAnchor(1600);
  }

  setSleepFadeRatio(ratio) {
    if (!this.ctx || !this.sleepFadeGain) return;
    this.sleepFadeGain.gain.setTargetAtTime(clamp(ratio, 0.0001, 1.0), this.ctx.currentTime, 0.15);
  }

  // ==========================================================================
  // LOAD / TUNE STATION (INSTANT ZERO-OVERLAP STAGE SWAP + GAME BOY TUNE SFX)
  // ==========================================================================
  tuneStation(station) {
    const changed = !this.currentStation || this.currentStation.num !== station.num;
    this.currentStation = station;
    if (!this.isInitialized) return;

    if (changed) {
      const oldStage = this.activeStage;
      // 1. Cleanly fade & isolate the entire old station (music, drums, reverb, delay, ambience, SFX)
      this._retireStage(oldStage, this.isPlaying ? 0.055 : 0.01);
      // 2. Play crisp Game Boy DMG-01 sound-chip frequency-lock chirp into the new station's key
      if (this.isPlaying) {
        this._playGameBoyTuneLock(station);
      }
      // 3. Immediately mount a fresh isolated stage for the new station with zero bleed
      this._mountStationStage(station, this.isPlaying);
      this.lastScheduledBar = -1;
      this.lastScheduledBeat = -1;
      // 4. Kick the UTC-synced music & drum scheduler immediately so the new station starts right away
      if (this.isPlaying) {
        this._schedulerTick();
      }
    } else {
      this._applyStationWarmth(false);
    }
  }

  _clearEnvGraph() {
    for (const tid of this.envTimers) {
      clearTimeout(tid);
      clearInterval(tid);
    }
    this.envTimers.length = 0;
    for (const n of this.envNodes) {
      try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
      try { n.disconnect(); } catch (_) {}
    }
    this.envNodes.length = 0;
  }

  _loopNoise(bufKey, offsetSec = 0) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[bufKey];
    src.loop = true;
    src.start(0, offsetSec % src.buffer.duration);
    this.envNodes.push(src);
    return src;
  }

  _addLfo(freq, depth, param, type = 'sine') {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = depth;
    osc.connect(g);
    g.connect(param);
    osc.start();
    this.envNodes.push(osc, g);
  }

  _activateStationGraph(station) {
    this._clearEnvGraph();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const hasMusic = Boolean(station.music);

    // Stage masterGain handles the silky 42ms -> 175ms station bloom; keep bed gain crisp & clean
    const envTarget = hasMusic ? 1.0 : 0.86;
    const stnGain = ctx.createGain();
    stnGain.gain.setValueAtTime(envTarget, now);
    stnGain.connect(this.envBus);

    // Dedicated world SFX bus (bypasses dark master LPF via sfxBus)
    const sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(1.0, now);
    sfxGain.connect(this.sfxBus);

    this.envNodes.push(stnGain, sfxGain);
    this.envFadeGain = stnGain;

    const env = station.env || {};
    const stnId = station.num;
    // Sync noise buffer offset deterministically to UTC seconds + station ID
    const utcOff = ((Date.now() / 1000) + stnId * 1.7) % 10;

    // 1. SILKY ROLLING WIND (warm, expressive breezy gusts — zero harsh white noise!)
    if (env.wind > 0) {
      const s = this._loopNoise('pink', utcOff);
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 320;
      bp1.Q.value = 2.2;
      const g1 = ctx.createGain();
      g1.gain.value = env.wind * 0.82;
      this._addLfo(0.068, 140, bp1.frequency);
      this._addLfo(0.093, env.wind * 0.32, g1.gain);

      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 590;
      bp2.Q.value = 2.8;
      const g2 = ctx.createGain();
      g2.gain.value = env.wind * 0.44;
      this._addLfo(0.112, 210, bp2.frequency);
      this._addLfo(0.059, env.wind * 0.20, g2.gain);

      const lowBed = ctx.createBiquadFilter();
      lowBed.type = 'lowpass';
      lowBed.frequency.value = 310;
      const lg = ctx.createGain();
      lg.gain.value = env.wind * 0.62;

      s.connect(bp1); bp1.connect(g1); g1.connect(stnGain);
      s.connect(bp2); bp2.connect(g2); g2.connect(stnGain);
      s.connect(lowBed); lowBed.connect(lg); lg.connect(stnGain);
      this.envNodes.push(bp1, g1, bp2, g2, lowBed, lg);
    }

    // 2. SILKY WARM RAIN (full cozy rainfall rolled off smoothly above 2.1kHz — never harsh!)
    if (env.rain > 0) {
      const s = this._loopNoise('pink', utcOff + 2.3);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 280;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2050; // Silky warm cabin-window rain!
      const shelf = ctx.createBiquadFilter();
      shelf.type = 'lowshelf';
      shelf.frequency.value = 460;
      shelf.gain.value = 4.0;
      const g = ctx.createGain();
      g.gain.value = env.rain * 0.64;
      this._addLfo(0.071, 280, lp.frequency);

      s.connect(hp); hp.connect(lp); lp.connect(shelf); shelf.connect(g); g.connect(stnGain);
      this.envNodes.push(hp, lp, shelf, g);

      // Soft muted wood/window raindrop taps routed to sfxGain so droplets stay tactile
      const dropLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) {
          this._triggerSoftDrop(sfxGain, env.rain);
        }
        this.envTimers.push(setTimeout(dropLoop, 70 + Math.random() * 135));
      };
      dropLoop();
    }

    // 3. WARM HEARTH FIRE (rich ember rumble + vivid damped wood crackles & pops)
    if (env.fire > 0) {
      const r = this._loopNoise('brown', utcOff + 1.1);
      const rlp = ctx.createBiquadFilter();
      rlp.type = 'lowpass';
      rlp.frequency.value = 240;
      const rg = ctx.createGain();
      rg.gain.value = env.fire * 0.96;
      this._addLfo(0.21, env.fire * 0.22, rg.gain);
      this._addLfo(0.14, 65, rlp.frequency);

      r.connect(rlp); rlp.connect(rg); rg.connect(stnGain);
      this.envNodes.push(rlp, rg);

      const crackleLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerWarmCrackle(sfxGain, env.fire);
        const wait = Math.max(45, -Math.log(1 - Math.random()) * 165);
        this.envTimers.push(setTimeout(crackleLoop, wait));
      };
      crackleLoop();
    }

    // 4. BLACKSMITH FORGE (rhythmic bellows swell + resonant anvil ring)
    if (env.forge > 0) {
      const bSrc = this._loopNoise('brown', utcOff + 4.2);
      const bBP = ctx.createBiquadFilter();
      bBP.type = 'bandpass';
      bBP.frequency.value = 240;
      bBP.Q.value = 1.3;
      const bG = ctx.createGain();
      bG.gain.value = env.forge * 0.68;
      this._addLfo(0.17, env.forge * 0.36, bG.gain);
      bSrc.connect(bBP); bBP.connect(bG); bG.connect(stnGain);
      this.envNodes.push(bBP, bG);

      const anvilLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerDistantAnvil(sfxGain, env.forge);
        this.envTimers.push(setTimeout(anvilLoop, 5500 + Math.random() * 8500));
      };
      this.envTimers.push(setTimeout(anvilLoop, 1800));
    }

    // 5. NOCTURNAL CITY AMBIENCE (rich urban hum + Doppler passing cars)
    if (env.city > 0) {
      const hum = this._loopNoise('brown', utcOff + 3.0);
      const hLP = ctx.createBiquadFilter();
      hLP.type = 'lowpass';
      hLP.frequency.value = 320;
      const hG = ctx.createGain();
      hG.gain.value = env.city * 0.86;
      hum.connect(hLP); hLP.connect(hG); hG.connect(stnGain);
      this.envNodes.push(hLP, hG);

      const air = this._loopNoise('pink', utcOff + 6.4);
      const aLP = ctx.createBiquadFilter();
      aLP.type = 'lowpass';
      aLP.frequency.value = 820;
      const aG = ctx.createGain();
      aG.gain.value = env.city * 0.32;
      air.connect(aLP); aLP.connect(aG); aG.connect(stnGain);
      this.envNodes.push(aLP, aG);

      const carLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerPassingCar(sfxGain, env.city);
        this.envTimers.push(setTimeout(carLoop, 4200 + Math.random() * 6800));
      };
      this.envTimers.push(setTimeout(carLoop, 1600));
    }

    // 6. RETRO CITY 8-BIT FX (clear pixel crosswalk chimes & arcade blips in reverb)
    if (env.city8bit > 0) {
      const blipLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._trigger8BitCityFx(sfxGain, env.city8bit);
        this.envTimers.push(setTimeout(blipLoop, 2200 + Math.random() * 3800));
      };
      this.envTimers.push(setTimeout(blipLoop, 1200));
    }

    // 7. FOREST CANOPY (lush pine needles swaying in stereo breeze)
    if (env.forest > 0) {
      const s = this._loopNoise('pink', utcOff + 5.1);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1280;
      const g = ctx.createGain();
      g.gain.value = env.forest * 0.62;
      this._addLfo(0.082, 310, lp.frequency);
      this._addLfo(0.064, env.forest * 0.18, g.gain);
      s.connect(lp); lp.connect(g); g.connect(stnGain);
      this.envNodes.push(lp, g);
    }

    // 8. BABBLING CREEK (silky stereo mountain brook)
    if (env.creek > 0) {
      const s = this._loopNoise('pink', utcOff + 3.8);
      [440, 860, 1480].forEach((freq, i) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = 3.0;
        const pan = ctx.createStereoPanner();
        pan.pan.value = (i - 1) * 0.45;
        const g = ctx.createGain();
        g.gain.value = env.creek * (0.58 - i * 0.12);
        this._addLfo(0.19 + i * 0.13, 180 + i * 110, bp.frequency);
        s.connect(bp); bp.connect(pan); pan.connect(g); g.connect(stnGain);
        this.envNodes.push(bp, pan, g);
      });
    }

    // 9. DEEP WARM OCEAN SURF (LP capped smoothly — lush rolling waves, zero harsh foam)
    if (env.surf > 0) {
      const s = this._loopNoise('pink', utcOff + 2.0);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 580;
      const g = ctx.createGain();
      g.gain.value = env.surf * 0.78;
      this._addLfo(0.102, 260, lp.frequency);
      this._addLfo(0.102, env.surf * 0.42, g.gain);

      const under = this._loopNoise('brown', utcOff + 7.1);
      const uLP = ctx.createBiquadFilter();
      uLP.type = 'lowpass';
      uLP.frequency.value = 260;
      const uG = ctx.createGain();
      uG.gain.value = env.surf * 0.72;
      this._addLfo(0.081, env.surf * 0.28, uG.gain);

      s.connect(lp); lp.connect(g); g.connect(stnGain);
      under.connect(uLP); uLP.connect(uG); uG.connect(stnGain);
      this.envNodes.push(lp, g, uLP, uG);
    }

    // 10. WARM DUSK CRICKETS (clear natural evening chorus)
    if (env.crickets > 0) {
      const cLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerSoftCricket(sfxGain, env.crickets);
        this.envTimers.push(setTimeout(cLoop, 1050 + Math.random() * 1850));
      };
      cLoop();
    }

    // 11. WARM VINYL DUST & RUMBLE
    if (env.vinyl > 0) {
      const r = this._loopNoise('brown', utcOff + 0.7);
      const rlp = ctx.createBiquadFilter();
      rlp.type = 'lowpass';
      rlp.frequency.value = 110;
      const rg = ctx.createGain();
      rg.gain.value = env.vinyl * 0.42;
      r.connect(rlp); rlp.connect(rg); rg.connect(stnGain);
      this.envNodes.push(rlp, rg);

      const vLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerSoftVinylTick(sfxGain, env.vinyl);
        this.envTimers.push(setTimeout(vLoop, Math.max(55, -Math.log(1 - Math.random()) * 210)));
      };
      vLoop();
    }

    // 12. NIGHT TRAIN CABIN (deep steady bogie roll + rhythmic rail clacks)
    if (env.train > 0) {
      const cb = this._loopNoise('brown', utcOff + 0.4);
      const clp = ctx.createBiquadFilter();
      clp.type = 'lowpass';
      clp.frequency.value = 280;
      const cg = ctx.createGain();
      cg.gain.value = env.train * 0.92;
      this._addLfo(0.16, 48, clp.frequency);
      cb.connect(clp); clp.connect(cg); cg.connect(stnGain);
      this.envNodes.push(clp, cg);

      const railLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerRailClack(sfxGain, env.train);
        this.envTimers.push(setTimeout(railLoop, 1340 + (Math.random() - 0.5) * 90));
      };
      railLoop();
    }

    // 13. COZY LIBRARY PENDULUM CLOCK (60 BPM warm wooden tick-tock)
    if (env.clock > 0) {
      let tickFlip = false;
      const clkId = setInterval(() => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) {
          this._triggerClockTick(sfxGain, env.clock, tickFlip);
          tickFlip = !tickFlip;
        }
      }, 1000);
      this.envTimers.push(clkId);
    }

    // 14. STARSHIP / DEEP SLEEP ENGINE HUM
    if (env.ship > 0) {
      const air = this._loopNoise('brown', utcOff + 3.2);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340;
      const ag = ctx.createGain();
      ag.gain.value = env.ship * 0.82;
      air.connect(lp); lp.connect(ag); ag.connect(stnGain);

      const d1 = ctx.createOscillator();
      d1.type = 'sine';
      d1.frequency.value = 64;
      const d2 = ctx.createOscillator();
      d2.type = 'triangle';
      d2.frequency.value = 96;
      const dlp = ctx.createBiquadFilter();
      dlp.type = 'lowpass';
      dlp.frequency.value = 175;
      const dg = ctx.createGain();
      dg.gain.value = env.ship * 0.26;
      d1.connect(dlp); d2.connect(dlp); dlp.connect(dg); dg.connect(stnGain);
      d1.start(); d2.start();
      this.envNodes.push(lp, ag, d1, d2, dlp, dg);
    }

    // 15. DISTANT ROLLING THUNDER
    if (env.thunder > 0) {
      let first = true;
      const thLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        const wait = first ? 3000 : 12000 + Math.random() * 20000;
        first = false;
        this.envTimers.push(setTimeout(() => {
          if (this.isPlaying && this.currentStation?.num === stnId) {
            this._triggerThunder(sfxGain, env.thunder);
          }
          thLoop();
        }, wait));
      };
      thLoop();
    }

    // Helper for present, lively handheld world SFX loops routed cleanly to sfxGain (sfxBus)
    const scheduleSfx = (key, initialMs, minMs, spanMs, fn) => {
      if (!(env[key] > 0)) return;
      const amt = env[key];
      let first = true;
      const loop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        const wait = first ? initialMs : minMs + Math.random() * spanMs;
        first = false;
        this.envTimers.push(setTimeout(() => {
          if (this.isPlaying && this.currentStation?.num === stnId) {
            fn(sfxGain, amt);
          }
          loop();
        }, wait));
      };
      loop();
    };

    // 16–36. HANDCRAFTED 8-BIT & 16-BIT HANDHELD WORLD SOUND EFFECTS
    scheduleSfx('owl',        1800,  5500,  8500, (d, a) => this._triggerOwlHoot(d, a));
    scheduleSfx('horn',       2600, 10000, 13000, (d, a) => this._triggerWatchHorn(d, a));
    scheduleSfx('hawk',       2200,  6500,  9500, (d, a) => this._triggerAlpineBird(d, a));
    scheduleSfx('sparks',      900,  1200,  2600, (d, a) => this._triggerPixelSparks(d, a));
    scheduleSfx('pages',      1800,  4200,  6500, (d, a) => this._triggerPageTurn(d, a));
    scheduleSfx('coffee',     1500,  3600,  5800, (d, a) => this._triggerCoffeeShopFx(d, a));
    scheduleSfx('typing',     1100,  2100,  3800, (d, a) => this._triggerRetroTyping(d, a));
    scheduleSfx('arcade',     1600,  2800,  4800, (d, a) => this._triggerArcadeBlip(d, a));
    scheduleSfx('sonar',      1500,  3200,  5200, (d, a) => this._triggerStarshipSonar(d, a));
    scheduleSfx('seagull',    2100,  5800,  9200, (d, a) => this._triggerCoastalGull(d, a));
    scheduleSfx('chimes',     1400,  3200,  5800, (d, a) => this._triggerWindChimes(d, a));
    scheduleSfx('birds',      1200,  2500,  4600, (d, a) => this._triggerPixelBirds(d, a));
    scheduleSfx('churchbell', 2800, 11000, 14500, (d, a) => this._triggerAbbeyBell(d, a));
    scheduleSfx('frogs',      1600,  3400,  5400, (d, a) => this._triggerPondFrog(d, a));
    scheduleSfx('drip',       1100,  1900,  3600, (d, a) => this._triggerDungeonDrip(d, a));
    scheduleSfx('neon',       2000,  4800,  7200, (d, a) => this._triggerNeonCityChime(d, a));
    scheduleSfx('ice',        1800,  3900,  6600, (d, a) => this._triggerGlassClink(d, a));
    scheduleSfx('wrench',     1900,  4500,  7200, (d, a) => this._triggerGarageRadioFx(d, a));
    scheduleSfx('whistle',    3000,  9500, 12500, (d, a) => this._triggerTrainWhistle(d, a));
    scheduleSfx('savechime',  2100,  7000,  9500, (d, a) => this._triggerSaveCrystal(d, a));
    scheduleSfx('heartbeat',  1200,  1900,  1100, (d, a) => this._triggerLullabyPulse(d, a));
  }

  // --------------------------------------------------------------------------
  // WARM, PRESENT ENVIRONMENTAL MICRO-EVENT GENERATORS
  // --------------------------------------------------------------------------
  _triggerSoftDrop(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.impulse;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 860 + Math.random() * 1050; // Soft wood/glass raindrop, never harsh
    bp.Q.value = 2.0 + Math.random() * 1.4;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.75;
    const env = ctx.createGain();
    const peak = amt * 0.21 * (0.45 + Math.random() * 0.55);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now); src.stop(now + 0.034);
  }

  _triggerWarmCrackle(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.impulse;
    const isPop = Math.random() < 0.32;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isPop ? 720 + Math.random() * 880 : 1450 + Math.random() * 1350;
    bp.Q.value = 1.5;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.62;
    const env = ctx.createGain();
    const peak = amt * (isPop ? 0.58 : 0.30) * (0.42 + Math.random() * 0.58);
    const dur = isPop ? 0.030 : 0.015;
    env.gain.setValueAtTime(peak, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now); src.stop(now + dur + 0.01);
  }

  _triggerDistantAnvil(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Resonant hammer-on-anvil ring bathed in reverb
    [0, 0.52].forEach((off, idx) => {
      if (idx === 1 && Math.random() < 0.35) return;
      const t = now + off;
      [1160, 1745].forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f * (0.98 + Math.random() * 0.04);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(amt * (i === 0 ? 0.14 : 0.072), t + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        osc.connect(env);
        env.connect(dest);
        env.connect(this.reverbSend);
        osc.start(t); osc.stop(t + 1.6);
      });
    });
  }

  _triggerPassingCar(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const dur = 3.8 + Math.random() * 2.4;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.pink;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.linearRampToValueAtTime(250, now + dur); // Doppler drop
    bp.Q.value = 1.05;
    const pan = ctx.createStereoPanner();
    const dir = Math.random() < 0.5 ? -1 : 1;
    pan.pan.setValueAtTime(-0.85 * dir, now);
    pan.pan.linearRampToValueAtTime(0.85 * dir, now + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amt * 0.48, now + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now, Math.random() * 5); src.stop(now + dur + 0.1);
  }

  _trigger8BitCityFx(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Nostalgic pixel crosswalk chime or arcade power-up ping
    const notes = Math.random() < 0.5 ? [72, 76] : [79, 84, 79];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2800;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.7;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);

    notes.forEach((m, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse25);
      osc.frequency.value = midiToFreq(m);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.125, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(env); env.connect(lp);
      osc.start(t); osc.stop(t + 0.18);
    });
  }

  _triggerSoftCricket(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const car = ctx.createOscillator();
    car.type = 'sine';
    car.frequency.value = 3850 + Math.random() * 360;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4600;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.8;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    const vol = amt * 0.115;
    let t = now + 0.02;
    for (let i = 0; i < 3; i++) {
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vol, t + 0.015);
      env.gain.linearRampToValueAtTime(0.0001, t + 0.1);
      t += 0.15;
    }
    car.connect(lp); lp.connect(pan); pan.connect(env); env.connect(dest);
    car.start(now); car.stop(t + 0.05);
  }

  _triggerSoftVinylTick(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.impulse;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2100 + Math.random() * 1400;
    const env = ctx.createGain();
    env.gain.setValueAtTime(amt * (0.11 + Math.random() * 0.16), now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.007);
    src.connect(bp); bp.connect(env); env.connect(dest);
    src.start(now); src.stop(now + 0.012);
  }

  _triggerRailClack(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    [0, 0.165].forEach((off, idx) => {
      const t = now + off;
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = idx === 0 ? 250 : 205;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * (idx === 0 ? 0.58 : 0.44), t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.062);
      src.connect(lp); lp.connect(env); env.connect(dest);
      src.start(t); src.stop(t + 0.07);
    });
  }

  _triggerClockTick(dest, amt, tock) {
    const ctx = this.ctx, now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(tock ? 420 : 545, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.015);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1250;
    const env = ctx.createGain();
    env.gain.setValueAtTime(amt * 0.34, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
    osc.connect(lp); lp.connect(env); env.connect(dest);
    osc.start(now); osc.stop(now + 0.032);
  }

  _triggerThunder(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const dur = 5.4 + Math.random() * 3.4;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.brown;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(185 + Math.random() * 55, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + dur);
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.55;
    const env = ctx.createGain();
    const pk = amt * 0.96;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(pk, now + 0.42);
    env.gain.exponentialRampToValueAtTime(pk * 0.48, now + 1.5);
    env.gain.exponentialRampToValueAtTime(pk * 0.72, now + 2.2);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(lp); lp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now, Math.random() * 6); src.stop(now + dur + 0.1);
  }

  // --- 16-36. HANDCRAFTED 8-BIT & 16-BIT HANDHELD WORLD SOUND EFFECTS ---
  _triggerOwlHoot(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const base = 420 + Math.random() * 45;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.65;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1250;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);
    // Classic 16-bit RPG woodland owl: clear warm "hoo... hoo-hooo"
    [[0, 0.24, base, base * 0.96], [0.46, 0.18, base * 1.03, base], [0.72, 0.42, base, base * 0.87]].forEach(([off, dur, f0, f1]) => {
      const t = now + off;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.24, t + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(env); env.connect(lp);
      osc.start(t); osc.stop(t + dur + 0.04);
    });
  }

  _triggerWatchHorn(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const root = Math.random() < 0.5 ? 110 : 123.47;
    const dur = 3.2;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(380, now);
    lp.frequency.linearRampToValueAtTime(760, now + 1.1);
    lp.frequency.linearRampToValueAtTime(300, now + dur);
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.5;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);
    [1, 1.5].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(idx === 0 ? this.pulse25 : this.waveTri4);
      osc.frequency.value = root * ratio;
      const env = ctx.createGain();
      const pk = amt * (idx === 0 ? 0.19 : 0.13);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(pk, now + 0.82);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(env); env.connect(lp);
      osc.start(now); osc.stop(now + dur + 0.1);
    });
  }

  _triggerAlpineBird(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.72;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2300;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(this.waveTri4);
    osc.frequency.setValueAtTime(1480 + Math.random() * 260, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.72);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amt * 0.17, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
    osc.connect(env); env.connect(lp);
    osc.start(now); osc.stop(now + 0.85);
  }

  _triggerPixelSparks(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const t = now + i * (0.06 + Math.random() * 0.09);
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.lfsr7;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1750 + Math.random() * 1350; bp.Q.value = 2.4;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.65;
      const env = ctx.createGain();
      env.gain.setValueAtTime(amt * 0.22, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
      src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
      src.start(t, Math.random()); src.stop(t + 0.032);
    }
  }

  _triggerPageTurn(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Crisp double-swish of turning a heavy archival page (band-passed LFSR)
    [0, 0.14].forEach((off, idx) => {
      const t = now + off;
      const dur = idx === 0 ? 0.14 : 0.19;
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.lfsr;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 0 ? 1100 : 1450, t);
      bp.frequency.linearRampToValueAtTime(idx === 0 ? 1650 : 900, t + dur);
      bp.Q.value = 1.65;
      const pan = ctx.createStereoPanner();
      pan.pan.value = idx === 0 ? -0.26 : 0.26;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * (idx === 0 ? 0.24 : 0.29), t + dur * 0.4);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
      src.start(t, Math.random() * 2); src.stop(t + dur + 0.02);
    });
  }

  _triggerCoffeeShopFx(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    if (Math.random() < 0.55) {
      // Cozy ceramic cup & spoon clink
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.55;
      pan.connect(dest); pan.connect(this.reverbSend);
      [0, 0.13].forEach((off, idx) => {
        if (idx === 1 && Math.random() < 0.4) return;
        const t = now + off;
        [2350, 3680].forEach((f, i) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = f * (0.97 + Math.random() * 0.06);
          const env = ctx.createGain();
          env.gain.setValueAtTime(amt * (i === 0 ? 0.145 : 0.075), t);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
          osc.connect(env); env.connect(pan);
          osc.start(t); osc.stop(t + 0.14);
        });
      });
    } else {
      // Warm cafe espresso steam puff
      const dur = 0.65;
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.lfsr;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1550; bp.Q.value = 1.2;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amt * 0.22, now + 0.16);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp); bp.connect(env); env.connect(dest);
      src.start(now, Math.random() * 2); src.stop(now + dur + 0.03);
    }
  }

  _triggerRetroTyping(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const keys = 3 + Math.floor(Math.random() * 5);
    let t = now;
    for (let i = 0; i < keys; i++) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.lfsr;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1400 + Math.random() * 700; bp.Q.value = 1.9;
      const env = ctx.createGain();
      env.gain.setValueAtTime(amt * 0.26, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
      src.connect(bp); bp.connect(env); env.connect(dest);
      src.start(t, Math.random() * 2); src.stop(t + 0.024);
      t += 0.085 + Math.random() * 0.07;
    }
    // Tiny retro terminal confirmation blip at end of phrase
    if (Math.random() < 0.48) {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse25);
      osc.frequency.value = 1046.5;
      const env = ctx.createGain();
      env.gain.setValueAtTime(amt * 0.09, t + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      osc.connect(env); env.connect(dest); env.connect(this.reverbSend);
      osc.start(t + 0.04); osc.stop(t + 0.15);
    }
  }

  _triggerArcadeBlip(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const patterns = [[76, 83], [72, 76, 79, 84], [79, 81, 86]];
    const pat = patterns[Math.floor(Math.random() * patterns.length)];
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.65;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3000;
    lp.connect(pan); pan.connect(dest); pan.connect(this.delaySend); pan.connect(this.reverbSend);
    pat.forEach((m, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse25);
      osc.frequency.value = midiToFreq(m);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.13, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      osc.connect(env); env.connect(lp);
      osc.start(t); osc.stop(t + 0.19);
    });
  }

  _triggerStarshipSonar(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const freq = Math.random() < 0.5 ? 880 : 1174.66;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.6;
    pan.connect(dest); pan.connect(this.delaySend); pan.connect(this.reverbSend);
    [0, 0.24].forEach((off, idx) => {
      const t = now + off;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(idx === 0 ? this.pulse125 : this.waveTri4);
      osc.frequency.value = idx === 0 ? freq : freq * 1.25;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 2600;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * (idx === 0 ? 0.14 : 0.085), t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(lp); lp.connect(env); env.connect(pan);
      osc.start(t); osc.stop(t + 0.42);
    });
  }

  _triggerCoastalGull(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.78;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2100;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);
    [0, 0.42].forEach((off, idx) => {
      if (idx === 1 && Math.random() < 0.4) return;
      const t = now + off;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.setValueAtTime(1180 + Math.random() * 180, t);
      osc.frequency.linearRampToValueAtTime(1420, t + 0.11);
      osc.frequency.exponentialRampToValueAtTime(840, t + 0.38);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.145, t + 0.07);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(env); env.connect(lp);
      osc.start(t); osc.stop(t + 0.46);
    });
  }

  _triggerWindChimes(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const notes = [76, 79, 81, 83, 86, 88, 91];
    const count = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const t = now + i * (0.12 + Math.random() * 0.14);
      const m = notes[Math.floor(Math.random() * notes.length)];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveRhodes4);
      osc.frequency.value = midiToFreq(m);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.65;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.135, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      osc.connect(pan); pan.connect(env);
      env.connect(dest); env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + 1.6);
    }
  }

  _triggerPixelBirds(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.75;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2900;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);
    const chirps = 2 + Math.floor(Math.random() * 3);
    const base = 1750 + Math.random() * 550;
    for (let i = 0; i < chirps; i++) {
      const t = now + i * 0.125;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse50);
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * (i % 2 === 0 ? 1.28 : 0.88), t + 0.075);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.115, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
      osc.connect(env); env.connect(lp);
      osc.start(t); osc.stop(t + 0.115);
    }
  }

  _triggerAbbeyBell(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const root = Math.random() < 0.5 ? 293.66 : 329.63;
    const dur = 4.4;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.4;
    pan.connect(dest); pan.connect(this.reverbSend);
    [[1, 0.19], [2.01, 0.095], [2.98, 0.048]].forEach(([ratio, weight], idx) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(idx === 0 ? this.waveOrgan4 : this.waveTri4);
      osc.frequency.value = root * ratio;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amt * weight, now + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur / (idx + 1));
      osc.connect(env); env.connect(pan);
      osc.start(now); osc.stop(now + dur + 0.1);
    });
  }

  _triggerPondFrog(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.72;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 780;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);
    // Warm cozy 16-bit twilight pond frog double-croak
    [0, 0.22].forEach((off) => {
      const t = now + off;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.wavePluck4);
      osc.frequency.setValueAtTime(145 + Math.random() * 35, t);
      osc.frequency.exponentialRampToValueAtTime(215 + Math.random() * 35, t + 0.11);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.24, t + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(env); env.connect(lp);
      osc.start(t); osc.stop(t + 0.18);
    });
  }

  _triggerDungeonDrip(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Iconic resonant cave/dungeon water bloop in deep reverb!
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const f0 = 580 + Math.random() * 280;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 2.1, now + 0.068);
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.72;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amt * 0.23, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(pan); pan.connect(env);
    env.connect(dest); env.connect(this.delaySend); env.connect(this.reverbSend);
    osc.start(now); osc.stop(now + 0.14);
  }

  _triggerNeonCityChime(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Nocturnal Japanese/metro crosswalk chime (two-note minor-third ding-dong)
    const pair = Math.random() < 0.5 ? [76, 72] : [79, 74];
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.6;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2400;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);
    pair.forEach((m, idx) => {
      const t = now + idx * 0.24;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveRhodes4);
      osc.frequency.value = midiToFreq(m);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.145, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);
      osc.connect(env); env.connect(lp);
      osc.start(t); osc.stop(t + 0.64);
    });
  }

  _triggerGlassClink(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.5;
    pan.connect(dest); pan.connect(this.reverbSend);
    [1920, 2940].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f * (0.96 + Math.random() * 0.08);
      const env = ctx.createGain();
      env.gain.setValueAtTime(amt * (idx === 0 ? 0.145 : 0.08), now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      osc.connect(env); env.connect(pan);
      osc.start(now); osc.stop(now + 0.19);
    });
  }

  _triggerGarageRadioFx(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Vintage garage AM radio tuning sweep blip
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(this.waveTri4);
    osc.frequency.setValueAtTime(480 + Math.random() * 400, now);
    osc.frequency.exponentialRampToValueAtTime(920 + Math.random() * 300, now + 0.14);
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass'; lp.frequency.value = 1150; lp.Q.value = 1.5;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amt * 0.14, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(lp); lp.connect(env); env.connect(dest);
    osc.start(now); osc.stop(now + 0.24);
  }

  _triggerTrainWhistle(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const dur = 2.6;
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.55, now);
    pan.pan.linearRampToValueAtTime(0.55, now + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1280;
    lp.connect(pan); pan.connect(dest); pan.connect(this.reverbSend);
    [311.13, 370.0, 466.16].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(idx === 0 ? this.pulse50 : this.waveTri4);
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.96, now + dur); // Doppler drop
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amt * (idx === 0 ? 0.135 : 0.088), now + 0.52);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(env); env.connect(lp);
      osc.start(now); osc.stop(now + dur + 0.1);
    });
  }

  _triggerSaveCrystal(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Classic 16-bit RPG save-room healing crystal chime!
    const chord = [72, 76, 79, 84, 88];
    chord.forEach((m, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(i % 2 === 0 ? this.wavePiano4 : this.pulse125);
      osc.frequency.value = midiToFreq(m);
      const pan = ctx.createStereoPanner();
      pan.pan.value = -0.45 + i * 0.22;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 3400;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * 0.135, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(dest); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + 1.45);
    });
  }

  _triggerLullabyPulse(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Deep pillow sub-pulse + warm breath
    [0, 0.34].forEach((off, idx) => {
      const t = now + off;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 54, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * (idx === 0 ? 0.26 : 0.18), t + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(env); env.connect(dest);
      osc.start(t); osc.stop(t + 0.38);
    });
  }

  // ==========================================================================
  // GLOBAL UTC-SYNCED GENERATIVE MUSIC SCHEDULER
  // ==========================================================================
  _getBarDuration(music) {
    if (!music) return 3.2;
    const { style, drift } = music;
    if (style === 'chiptune') {
      const bpm = drift === 'MED' ? 114 : drift === 'STILL' ? 82 : 96;
      return (60 / bpm) * 4;
    }
    if (style === 'gb-lofi' || style === 'lofi') {
      const bpm = drift === 'MED' ? 86 : drift === 'STILL' ? 70 : 78;
      return (60 / bpm) * 4;
    }
    if (style === 'gb-jazz') {
      const bpm = drift === 'MED' ? 96 : drift === 'STILL' ? 74 : 84;
      return (60 / bpm) * 4;
    }
    if (style === 'gb-kalimba') {
      const bpm = drift === 'MED' ? 104 : drift === 'STILL' ? 80 : 92;
      return (60 / bpm) * 4;
    }
    if (style === 'gb-guitar' || style === 'guitar' || style === 'gb-harp' || style === 'lute' || style === 'gb-koto') {
      const bpm = drift === 'MED' ? 100 : drift === 'STILL' ? 76 : 88;
      return (60 / bpm) * 4;
    }
    if (style === 'gb-musicbox' || style === 'gb-flute') {
      const bpm = drift === 'MED' ? 96 : drift === 'STILL' ? 72 : 84;
      return (60 / bpm) * 4;
    }
    if (style === 'gb-piano' || style === 'piano') {
      return drift === 'MED' ? 2.4 : drift === 'STILL' ? 3.5 : 2.9;
    }
    if (style === 'gb-brass') {
      const bpm = drift === 'MED' ? 84 : drift === 'STILL' ? 66 : 74;
      return (60 / bpm) * 4;
    }
    if (style === 'gb-organ' || style === 'worship') {
      return drift === 'MED' ? 3.6 : drift === 'STILL' ? 4.8 : 4.2;
    }
    // gb-synth, gb-bell, pads
    return drift === 'MED' ? 3.8 : drift === 'STILL' ? 5.0 : 4.4;
  }

  getEstimatedBpm(station = this.currentStation) {
    const m = station?.music;
    if (!m) return 0;
    if (m.drift === 'STILL' && (m.style === 'pads' || m.style === 'gb-synth' || m.style === 'gb-organ' || m.style === 'worship' || m.style === 'gb-bell')) {
      return 0;
    }
    const barDur = this._getBarDuration(m);
    return Math.round(240 / barDur);
  }

  getSyncTelemetry() {
    const utcNow = Date.now() / 1000;
    const barDur = this._getBarDuration(this.currentStation?.music);
    const barIdx = Math.floor(utcNow / barDur);
    const d = new Date();
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return { barIdx, utcStr: `${hh}:${mm}:${ss}Z` };
  }

  _startScheduler() {
    this._lastWatchdogCtxTime = this.ctx ? this.ctx.currentTime : -1;
    this._lastWatchdogWallMs = Date.now();

    // Use an inline Blob Web Worker for the scheduler heartbeat so mobile Safari/Chrome
    // background tab timer throttling does NOT starve music scheduling when locked.
    if (!this.schedulerWorker && typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
      try {
        const src = 'let id=null;self.onmessage=(e)=>{if(e.data==="start"){if(!id)id=setInterval(()=>self.postMessage(1),75);}else if(e.data==="stop"){if(id){clearInterval(id);id=null;}}};';
        this.schedulerWorkerUrl = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
        this.schedulerWorker = new Worker(this.schedulerWorkerUrl);
        this.schedulerWorker.onmessage = () => this._heartbeat();
      } catch (_) {
        this.schedulerWorker = null;
      }
    }

    if (this.schedulerWorker) {
      this.schedulerWorker.postMessage('start');
    } else if (!this.schedulerInterval) {
      this.schedulerInterval = setInterval(() => this._heartbeat(), 75);
    }

    this._heartbeat();
  }

  _stopScheduler() {
    if (this.schedulerWorker) {
      try { this.schedulerWorker.postMessage('stop'); } catch (_) {}
    }
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
  }

  _heartbeat() {
    if (!this.isPlaying || !this.ctx) return;

    const wallNow = Date.now();
    // 1. iOS / Mobile Lock-Screen Clock Watchdog: verify AudioContext time is advancing
    if (wallNow - this._lastWatchdogWallMs >= 1400) {
      const curCtxTime = this.ctx.currentTime;
      if (this.ctx.state !== 'running' || curCtxTime <= this._lastWatchdogCtxTime + 0.01) {
        this._reviveBackgroundAudio();
      }
      this._lastWatchdogCtxTime = curCtxTime;
      this._lastWatchdogWallMs = wallNow;
    }

    // 2. Drive background-resilient 1s tick (keeps sleep timer & fade-out exact when locked)
    if (typeof this.onBackgroundTick === 'function' && wallNow - this._lastBgCallbackMs >= 950) {
      this._lastBgCallbackMs = wallNow;
      try { this.onBackgroundTick(); } catch (_) {}
    }

    // 2b. Re-assert LIVE broadcast Media Session state every 4s (keeps CarPlay / Bluetooth locked to LIVE)
    if (!this._lastLivePosMs || wallNow - this._lastLivePosMs >= 4000) {
      this._lastLivePosMs = wallNow;
      this.applyLiveMediaPosition();
    }

    // 3. Schedule UTC-synced music bars & beats with generous lock-screen lookahead
    this._schedulerTick();
  }

  _getDrumKit(music) {
    if (!music) return 'none';
    if (music.drums) return music.drums;
    if (music.style === 'gb-lofi' || music.style === 'lofi') return 'gb-boom';
    if (music.style === 'chiptune') return 'gb-chip';
    if (music.style === 'gb-jazz') return 'gb-jazz';
    return 'none';
  }

  _schedulerTick(overrideLookahead = null) {
    if (!this.ctx || !this.isPlaying || !this.currentStation || !this.currentStation.music) {
      return;
    }
    const stn = this.currentStation;
    const m = stn.music;
    const utcNow = Date.now() / 1000;
    const audioNow = this.ctx.currentTime;
    const isHidden = typeof document !== 'undefined' && document.hidden;
    const lookahead = overrideLookahead != null ? overrideLookahead : (isHidden ? 2.6 : 0.35);

    const barDur = this._getBarDuration(m);
    const curBar = Math.floor(utcNow / barDur);

    // If we just tuned in mid-bar (or resumed from a long stall), immediately trigger current bar
    if (this.lastScheduledBar === -1 || this.lastScheduledBar < curBar - 1) {
      this.lastScheduledBar = curBar;
      this._scheduleBar(audioNow + 0.06, stn, curBar, barDur);
    }

    // Pre-schedule ALL upcoming global UTC bar boundaries within lookahead window (max 4/tick)
    let barsQueued = 0;
    let nextBar = Math.max(curBar + 1, this.lastScheduledBar + 1);
    while (barsQueued < 4) {
      const deltaSec = nextBar * barDur - utcNow;
      if (deltaSec > lookahead) break;
      this.lastScheduledBar = nextBar;
      this._scheduleBar(audioNow + Math.max(0.02, deltaSec), stn, nextBar, barDur);
      nextBar += 1;
      barsQueued += 1;
    }

    // Pre-schedule synchronized 8-bit / 16-bit Game Boy drum tracks within lookahead window
    const drumKit = this._getDrumKit(m);
    if (drumKit !== 'none') {
      const eighthDur = barDur / 8;
      const curBeat = Math.floor(utcNow / eighthDur);
      if (this.lastScheduledBeat < curBeat) {
        this.lastScheduledBeat = curBeat;
      }
      let beatsQueued = 0;
      let nextBeat = this.lastScheduledBeat + 1;
      const isSwung = (drumKit === 'gb-boom' || drumKit === 'gb-chill' || drumKit === 'gb-jazz' || drumKit === 'gb-brush');
      while (beatsQueued < 24) {
        const beatDelta = nextBeat * eighthDur - utcNow;
        if (beatDelta > lookahead) break;
        this.lastScheduledBeat = nextBeat;
        const beatBarIdx = Math.floor(nextBeat / 8);
        const step = ((nextBeat % 8) + 8) % 8;
        const swingOff = (isSwung && step % 2 === 1) ? eighthDur * (drumKit === 'gb-jazz' ? 0.11 : 0.065) : 0;
        const is8Bit = stn.bit === 8;
        this._scheduleHandheldDrum(
          audioNow + Math.max(0.01, beatDelta) + swingOff,
          step,
          beatBarIdx,
          drumKit,
          is8Bit,
          m.level || 0.62,
          eighthDur
        );
        nextBeat += 1;
        beatsQueued += 1;
      }
    }
  }

  _scheduleBar(time, stn, barIdx, barDur) {
    const m = stn.music;
    const root = KEY_ROOT_MIDI[m.key] || 50;
    const isMin = m.mode === 'min';
    const is8Bit = stn.bit === 8;
    const rng = seededRng(hashSeed(stn.num, barIdx, 17));
    // Deterministic 16-bar macro-dynamics phrase arc & 4-bar A/B section lift (100% UTC-synced)
    const phraseLift = 0.86 + 0.28 * Math.sin(((barIdx % 16) / 16) * Math.PI);
    const sectionB = (Math.floor(barIdx / 4) % 2) === 1;
    const isTurnaround = (barIdx % 8) === 7;
    const gainScale = (m.level || 0.6) * phraseLift;
    // Per-station chord rotation so stations sharing an instrument have distinct progressions!
    const chordSlot = (barIdx + (stn.num % 4)) % 4;
    const st = m.style;

    if (st === 'gb-guitar' || st === 'guitar') {
      const prog = isMin
        ? (sectionB
            ? [[5, 8, 12, 17, 20], [3, 7, 10, 15, 19], [8, 12, 15, 20, 24], [7, 10, 14, 19, 22]]
            : [[0, 3, 7, 12, 15], [8, 12, 15, 20, 24], [3, 7, 10, 15, 19], [7, 10, 14, 19, 22]])
        : (sectionB
            ? [[5, 9, 12, 17, 21], [0, 4, 7, 12, 16], [9, 12, 16, 21, 24], [7, 11, 14, 19, 23]]
            : [[0, 4, 7, 12, 16], [7, 11, 14, 19, 23], [9, 12, 16, 21, 24], [5, 9, 12, 17, 21]]);
      this._playHandheldGuitarBar(time, root, prog[chordSlot], barDur, gainScale, is8Bit, sectionB, isTurnaround, rng);
      return;
    }

    if (st === 'gb-harp' || st === 'lute') {
      const prog = isMin
        ? (sectionB
            ? [[3, 10, 15, 19, 22], [10, 14, 17, 22, 26], [8, 12, 15, 20, 24], [7, 11, 14, 19, 22]]
            : [[0, 7, 12, 15, 19], [10, 14, 17, 22, 26], [8, 12, 15, 20, 24], [7, 10, 14, 19, 22]])
        : (sectionB
            ? [[9, 12, 16, 21, 24], [5, 9, 12, 17, 21], [7, 11, 14, 19, 23], [0, 7, 12, 16, 19]]
            : [[0, 7, 12, 16, 19], [5, 9, 12, 17, 21], [7, 11, 14, 19, 23], [0, 7, 14, 16, 21]]);
      this._playHandheldHarpBar(time, root, prog[chordSlot], barDur, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'chiptune') {
      const prog = isMin
        ? (sectionB
            ? [[5, 8, 12, 17], [3, 7, 10, 15], [8, 12, 15, 20], [7, 10, 14, 19]]
            : [[0, 3, 7, 12], [8, 12, 15, 20], [3, 7, 10, 15], [10, 14, 17, 22]])
        : (sectionB
            ? [[5, 9, 12, 17], [7, 11, 14, 19], [9, 12, 16, 21], [7, 11, 14, 19]]
            : [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 16]]);
      this._playChiptuneBar(time, root, prog[chordSlot], barDur, m.drift, isMin, gainScale, is8Bit, sectionB, isTurnaround, rng);
      return;
    }

    if (st === 'gb-lofi' || st === 'lofi') {
      const prog = isMin
        ? (sectionB
            ? [[3, 7, 10, 14, 17], [8, 12, 15, 19, 22], [5, 8, 12, 15, 19], [7, 10, 14, 17, 22]]
            : [[0, 3, 7, 10, 14], [5, 8, 12, 15, 19], [8, 12, 15, 19, 22], [7, 10, 14, 17, 22]])
        : (sectionB
            ? [[5, 9, 12, 16, 19], [4, 7, 11, 14, 19], [2, 5, 9, 12, 16], [7, 12, 14, 17, 21]]
            : [[0, 4, 7, 11, 14], [9, 12, 16, 19, 23], [2, 5, 9, 12, 16], [7, 12, 14, 17, 21]]);
      this._playHandheldLofiBar(time, root, prog[chordSlot], barDur, isMin, gainScale, is8Bit, sectionB, isTurnaround, rng);
      return;
    }

    if (st === 'gb-jazz') {
      const prog = isMin
        ? [[0, 3, 7, 10, 14], [5, 8, 12, 15, 19], [2, 5, 8, 12, 15], [7, 11, 14, 17, 22]]
        : [[2, 5, 9, 12, 16], [7, 11, 14, 17, 21], [0, 4, 7, 11, 14], [9, 12, 16, 19, 23]];
      this._playHandheldJazzBar(time, root, prog[chordSlot], barDur, isMin, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'gb-musicbox') {
      const prog = isMin
        ? [[0, 3, 7, 12], [8, 12, 15, 19], [5, 8, 12, 17], [7, 10, 14, 19]]
        : [[0, 4, 7, 12], [9, 12, 16, 21], [5, 9, 12, 17], [7, 11, 14, 19]];
      this._playHandheldMusicBoxBar(time, root, prog[chordSlot], barDur, isMin, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'gb-flute') {
      const prog = isMin
        ? [[0, 7, 12, 15], [8, 12, 15, 20], [5, 12, 15, 19], [7, 10, 14, 19]]
        : [[0, 7, 12, 16], [5, 9, 12, 17], [9, 12, 16, 21], [7, 11, 14, 19]];
      this._playHandheldFluteBar(time, root, prog[chordSlot], barDur, isMin, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'gb-kalimba') {
      const prog = isMin
        ? [[0, 3, 7, 10, 12], [5, 8, 12, 15, 17], [8, 12, 15, 19, 20], [7, 10, 14, 17, 19]]
        : [[0, 4, 7, 9, 12], [5, 9, 12, 14, 17], [7, 11, 14, 16, 19], [9, 12, 16, 19, 21]];
      this._playHandheldKalimbaBar(time, root, prog[chordSlot], barDur, isMin, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'gb-brass') {
      const prog = isMin
        ? [[0, 7, 12, 15], [10, 14, 17, 22], [8, 12, 15, 19], [7, 11, 14, 19]]
        : [[0, 7, 12, 16], [7, 11, 14, 19], [5, 9, 12, 17], [0, 7, 14, 19]];
      this._playHandheldBrassBar(time, root, prog[chordSlot], barDur, isMin, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'gb-koto') {
      // Japanese Hirajoshi / In-Sen evocative pentatonic chords
      const prog = isMin
        ? [[0, 7, 12, 13, 19], [5, 12, 13, 17, 24], [8, 12, 15, 19, 20], [7, 12, 14, 19, 24]]
        : [[0, 7, 12, 14, 19], [5, 9, 12, 14, 19], [7, 12, 14, 19, 21], [0, 7, 12, 16, 19]];
      this._playHandheldKotoBar(time, root, prog[chordSlot], barDur, isMin, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'gb-organ' || st === 'worship') {
      const prog = sectionB
        ? [[9, 12, 16, 19, 21], [5, 9, 12, 16, 19], [0, 7, 12, 14, 16], [7, 11, 14, 19, 23]]
        : [[5, 9, 12, 16, 19], [0, 7, 12, 14, 16], [7, 11, 14, 19, 23], [9, 12, 16, 19, 21]];
      this._playHandheldOrganBar(time, root, prog[chordSlot], barDur, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'gb-bell') {
      const prog = isMin
        ? [[0, 7, 12, 15, 19], [8, 12, 15, 19, 24], [5, 12, 15, 19, 22], [7, 14, 19, 22, 26]]
        : [[0, 7, 14, 16, 19], [5, 12, 14, 17, 21], [9, 12, 16, 19, 23], [7, 11, 14, 19, 23]];
      this._playHandheldBellBar(time, root, prog[chordSlot], barDur, gainScale, is8Bit, sectionB, rng);
      return;
    }

    if (st === 'gb-synth' || st === 'pads') {
      const voicings = isMin
        ? (sectionB
            ? [[3, 10, 15, 19], [8, 12, 19, 24], [5, 12, 15, 19], [7, 14, 19, 22]]
            : [[0, 7, 12, 15], [8, 12, 19, 24], [5, 12, 15, 19], [7, 14, 19, 22]])
        : (sectionB
            ? [[5, 12, 16, 21], [7, 14, 19, 23], [9, 16, 19, 24], [0, 7, 14, 19]]
            : [[0, 7, 14, 19], [0, 7, 12, 16], [5, 12, 14, 19], [9, 16, 19, 26]]);
      this._playHandheldSynthBar(time, root - 12, voicings[chordSlot], barDur, gainScale, is8Bit, sectionB, rng);
      return;
    }

    // Default / gb-piano / piano: Flowing handheld felt/GBA piano
    this._playHandheldPianoBar(time, root, barIdx, chordSlot, barDur, m.drift, isMin, gainScale, is8Bit, sectionB, rng);
  }

  // ==========================================================================
  // 7-KIT AUTHENTIC 8-BIT (DMG/NES LFSR) & 16-BIT (SNES/SP-404) DRUM ENGINE
  // Routed via dedicated this.drumBus so beats stay crisp & punchy in the mix!
  // ==========================================================================
  _scheduleHandheldDrum(time, step, beatBarIdx, kit, is8Bit, gainScale, eighthDur = 0.35) {
    const ctx = this.ctx;
    const out = this.drumBus || this.musicBus;
    const noiseBuf = this.buffers.lfsr;
    const metalBuf = this.buffers.lfsr7;
    const isFillBar = (beatBarIdx % 4) === 3;
    // Floor drum gain so softer music levels never bury the rhythm track
    const g = Math.max(0.78, gainScale);

    // Punchy Kick (8-bit stepped Wave-RAM drop vs 16-bit warm sub + woody beater click)
    const triggerKick = (t, freqStart, freqEnd, vel, dur) => {
      const osc = ctx.createOscillator();
      if (is8Bit) osc.setPeriodicWave(this.waveTri4);
      else osc.type = 'sine';
      osc.frequency.setValueAtTime(freqStart, t);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur * 0.62);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel * g, t + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(env); env.connect(out);
      osc.start(t); osc.stop(t + dur + 0.02);

      // Crisp beater / chip attack transient so kick reads clearly on phone speakers
      const atk = ctx.createBufferSource();
      atk.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = is8Bit ? 1250 : 820;
      bp.Q.value = 1.5;
      const aEnv = ctx.createGain();
      aEnv.gain.setValueAtTime(vel * (is8Bit ? 0.24 : 0.18) * g, t);
      aEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.016);
      atk.connect(bp); bp.connect(aEnv); aEnv.connect(out);
      atk.start(t, (step * 0.11) % 1.4); atk.stop(t + 0.02);
    };

    // Layered Snare (punchy drum shell snap + crisp filtered LFSR wire crack)
    const triggerSnare = (t, buf, freq, Q, vel, dur, withBody = true, sendRev = true) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = Q;
      const env = ctx.createGain();
      env.gain.setValueAtTime(vel * g, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(env); env.connect(out);
      if (sendRev) env.connect(this.reverbSend);
      src.start(t, (step * 0.17) % 1.5); src.stop(t + dur + 0.02);

      if (withBody) {
        const body = ctx.createOscillator();
        if (is8Bit) body.setPeriodicWave(this.waveTri4);
        else body.type = 'triangle';
        body.frequency.setValueAtTime(is8Bit ? 265 : 220, t);
        body.frequency.exponentialRampToValueAtTime(120, t + 0.052);
        const bEnv = ctx.createGain();
        bEnv.gain.setValueAtTime(vel * 0.85 * g, t);
        bEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
        body.connect(bEnv); bEnv.connect(out);
        body.start(t); body.stop(t + 0.082);
      }
    };

    // Crisp Closed / Open Handheld Hi-Hat & Ride
    const triggerHat = (t, buf, hpFreq, vel, dur, panVal = 0.15) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = hpFreq;
      const pan = ctx.createStereoPanner();
      pan.pan.value = panVal;
      const env = ctx.createGain();
      env.gain.setValueAtTime(vel * g, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(hp); hp.connect(pan); pan.connect(env); env.connect(out);
      src.start(t, (step * 0.23) % 1.2); src.stop(t + dur + 0.015);
    };

    // Pitched Tom / Bongo / Rim Percussion
    const triggerTom = (t, fStart, fEnd, vel, dur, panVal = 0) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t + dur * 0.72);
      const pan = ctx.createStereoPanner();
      pan.pan.value = panVal;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel * g, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(pan); pan.connect(env); env.connect(out); env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + dur + 0.02);
    };

    // 1. GB-BOOM: Flagship 8-Bit & 16-Bit Lo-Fi Hip-Hop Boom-Bap Groove!
    if (kit === 'gb-boom') {
      const ghostKick = (step === 3 && beatBarIdx % 2 === 1);
      if (step === 0 || step === 5 || ghostKick) {
        triggerKick(time, is8Bit ? 190 : (ghostKick ? 105 : 138), 42, ghostKick ? 0.36 : 0.62, 0.18);
      }
      if (step === 7 && isFillBar) {
        triggerKick(time + eighthDur * 0.48, is8Bit ? 160 : 118, 44, 0.36, 0.13);
      }
      if (step === 2 || step === 6) {
        triggerSnare(time, noiseBuf, is8Bit ? 2150 : 1620, 0.9, 0.38, is8Bit ? 0.078 : 0.105, true, true);
        triggerSnare(time + 0.011, is8Bit ? metalBuf : noiseBuf, is8Bit ? 3100 : 2300, 1.3, 0.18, 0.06, false, true);
      }
      if (step === 7 && beatBarIdx % 2 === 0) {
        triggerHat(time, is8Bit ? metalBuf : noiseBuf, 4100, 0.16, 0.135, 0.22);
      } else {
        const isOff = step % 2 === 1;
        triggerHat(time, is8Bit ? metalBuf : noiseBuf, isOff ? 4500 : 3600, isOff ? 0.145 : 0.082, isOff ? 0.042 : 0.026, isOff ? 0.2 : -0.1);
      }
      if (is8Bit && isFillBar && step === 7) {
        triggerTom(time, 235, 120, 0.34, 0.12, -0.25);
      }
      return;
    }

    // 2. GB-CHILL: Smooth 8-Bit / 16-Bit Downtempo Chillhop (Kick + Rimshot + Shaker)
    if (kit === 'gb-chill') {
      if (step === 0 || step === 5) {
        triggerKick(time, is8Bit ? 170 : 124, 44, 0.54, 0.16);
      }
      if (step === 2 || step === 6) {
        triggerTom(time, is8Bit ? 940 : 800, is8Bit ? 430 : 340, 0.30, 0.032, 0.14);
        triggerSnare(time, noiseBuf, 1950, 1.15, 0.18, 0.072, false, true);
      }
      triggerHat(time, is8Bit ? metalBuf : noiseBuf, 4200, step % 2 === 1 ? 0.125 : 0.068, 0.036, step % 2 === 0 ? -0.18 : 0.18);
      return;
    }

    // 3. GB-CHIP: Authentic DMG-01 / NES 8-Bit Adventure Drum Track + Tom Fills!
    if (kit === 'gb-chip') {
      if (step === 0 || step === 4 || (step === 7 && beatBarIdx % 2 === 1)) {
        triggerKick(time, 200, 46, step === 7 ? 0.36 : 0.54, 0.11);
      }
      if (step === 2 || step === 6) {
        triggerSnare(time, noiseBuf, 2500, 0.85, 0.34, 0.068, true, false);
      } else if (step % 2 === 1) {
        triggerHat(time, metalBuf, 4800, 0.145, 0.028, 0.18);
      }
      if (isFillBar && (step === 6 || step === 7)) {
        triggerTom(time + eighthDur * 0.45, step === 6 ? 275 : 190, step === 6 ? 150 : 95, 0.38, 0.105, step === 6 ? -0.25 : 0.25);
      }
      return;
    }

    // 4. GB-BRUSH: Warm Cozy Acoustic Brush & Soft Thump
    if (kit === 'gb-brush') {
      if (step === 0 || (step === 4 && beatBarIdx % 2 === 0) || (step === 5 && beatBarIdx % 2 === 1)) {
        triggerKick(time, is8Bit ? 140 : 102, 42, 0.42, 0.15);
      }
      if (step === 2 || step === 6) {
        triggerSnare(time, noiseBuf, 1520, 0.72, 0.21, 0.11, false, true);
      }
      if (step % 2 === 1) {
        triggerHat(time, is8Bit ? metalBuf : noiseBuf, 3500, 0.095, 0.048, 0.16);
      }
      return;
    }

    // 5. GB-JAZZ: Handheld Swung Ride Cymbal, Crisp Rim & Brushed Snare
    if (kit === 'gb-jazz') {
      if (step === 0 || (step === 5 && isFillBar)) {
        triggerKick(time, 100, 46, 0.38, 0.14);
      }
      if (step === 0 || step === 2 || step === 3 || step === 4 || step === 6 || step === 7) {
        const accent = (step === 2 || step === 6);
        triggerHat(time, metalBuf, 3900, accent ? 0.175 : 0.105, accent ? 0.085 : 0.042, 0.28);
      }
      if (step === 2 || step === 6) {
        triggerTom(time, 840, 360, 0.25, 0.026, -0.15);
        triggerSnare(time, noiseBuf, 1750, 1.0, 0.16, 0.078, false, true);
      }
      return;
    }

    // 6. GB-MARCH: Distant Watchtower / Dungeon Frame-Drum & Tom Pulse
    if (kit === 'gb-march') {
      if (step === 0 || step === 4) {
        triggerKick(time, step === 0 ? 124 : 102, 46, step === 0 ? 0.50 : 0.36, 0.19);
      }
      if (step === 6 || (step === 7 && isFillBar)) {
        triggerSnare(time, noiseBuf, is8Bit ? 1950 : 1380, 0.95, 0.24, 0.082, true, true);
      }
      if (step === 3 && beatBarIdx % 2 === 1) {
        triggerTom(time, 170, 92, 0.32, 0.14, -0.22);
      }
      return;
    }

    // 7. GB-SHAKER: Cozy Handheld Maraca, Clave & Warm Conga/Bongo Percussion
    if (kit === 'gb-shaker') {
      triggerHat(time, is8Bit ? metalBuf : noiseBuf, 4200, step % 2 === 0 ? 0.12 : 0.072, 0.034, step % 2 === 0 ? -0.24 : 0.24);
      if (step === 0 || step === 3) {
        triggerTom(time, step === 0 ? 190 : 275, step === 0 ? 120 : 180, 0.34, 0.12, step === 0 ? -0.2 : 0.2);
      }
      if (step === 2 || step === 5) {
        triggerTom(time, step === 2 ? 1040 : 1260, step === 2 ? 880 : 1080, 0.20, 0.03, 0.15);
      }
    }
  }

  // ==========================================================================
  // 14 HANDHELD-RECREATED 8-BIT & 16-BIT INSTRUMENT SYNTHESIZERS
  // ==========================================================================

  // 1. SIMULATED HANDHELD GUITAR (8-bit Wave-RAM pluck or 16-bit acoustic fingerstyle)
  _playHandheldGuitarBar(time, root, chord, barDur, gainScale, is8Bit, sectionB, isTurnaround, rng) {
    const ctx = this.ctx;
    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = is8Bit ? 240 : 185;
    body.Q.value = 1.4;
    body.gain.value = 4.5;
    body.connect(this.musicBus);
    body.connect(this.reverbSend);

    const patterns = [
      [0, 2, 3, 1, 4, 2, 3, 4],
      [0, 1, 2, 4, 3, 2, 4, 3],
      [0, 3, 2, 4, 1, 3, 4, 2]
    ];
    const pat = patterns[Math.floor(rng() * patterns.length)];
    const eighth = barDur / 8;

    // Warm alternating thumb bass on beats 1 & 3
    [0, 4].forEach((bStep, bIdx) => {
      const bt = time + bStep * eighth;
      const bassMidi = root - 12 + (bIdx === 0 ? chord[0] : chord[1]);
      const bFreq = midiToFreq(bassMidi);
      const bOsc = ctx.createOscillator();
      bOsc.setPeriodicWave(this.waveTri4);
      bOsc.frequency.value = bFreq;
      const bLp = ctx.createBiquadFilter();
      bLp.type = 'lowpass';
      bLp.frequency.setValueAtTime(Math.min(1100, bFreq * 4.2), bt);
      bLp.frequency.exponentialRampToValueAtTime(220, bt + 0.85);
      const bEnv = ctx.createGain();
      const bVel = (bIdx === 0 ? 0.21 : 0.16) * gainScale;
      bEnv.gain.setValueAtTime(0.0001, bt);
      bEnv.gain.linearRampToValueAtTime(bVel, bt + 0.01);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, bt + barDur * 0.56);
      bOsc.connect(bLp); bLp.connect(bEnv); bEnv.connect(body);
      bOsc.start(bt); bOsc.stop(bt + barDur * 0.6);
    });

    pat.forEach((ci, step) => {
      if (step > 0 && rng() < 0.03) return;
      const t = time + step * eighth + (rng() - 0.5) * 0.01;
      const extraOct = (sectionB && step === 6) ? 12 : 0;
      const midi = root + chord[ci % chord.length] + extraOct;
      const freq = midiToFreq(midi);
      const dur = is8Bit ? 1.35 : 1.85;

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      if (is8Bit) {
        oscA.setPeriodicWave(this.wavePluck4);
        oscB.setPeriodicWave(this.pulse25);
      } else {
        oscA.setPeriodicWave(this.wavePluck4);
        oscB.type = 'sawtooth';
      }

      if ((step === 3 && rng() < 0.45) || (isTurnaround && step === 7)) {
        const startFreq = midiToFreq(midi - 2);
        oscA.frequency.setValueAtTime(startFreq, t);
        oscA.frequency.exponentialRampToValueAtTime(freq, t + 0.05);
        oscB.frequency.setValueAtTime(startFreq, t);
        oscB.frequency.exponentialRampToValueAtTime(freq, t + 0.05);
      } else {
        oscA.frequency.value = freq;
        oscB.frequency.value = freq;
      }
      oscB.detune.value = 2.5;

      const mixB = ctx.createGain();
      mixB.gain.value = is8Bit ? 0.34 : 0.24;

      const pluckLP = ctx.createBiquadFilter();
      pluckLP.type = 'lowpass';
      const bright = step % 2 === 0 ? 6.4 : 5.0;
      pluckLP.frequency.setValueAtTime(Math.min(3400, freq * bright), t);
      pluckLP.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.45), t + 0.55);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (ci - 2) * 0.16;

      const env = ctx.createGain();
      const accent = (step === 0 || step === 4) ? 1.15 : (step % 2 === 1 ? 0.85 : 1.0);
      const vel = (0.175 + rng() * 0.045) * accent * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel, t + 0.008);
      env.gain.exponentialRampToValueAtTime(vel * 0.42, t + 0.42);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      oscA.connect(pluckLP); oscB.connect(mixB); mixB.connect(pluckLP);
      pluckLP.connect(pan); pan.connect(env); env.connect(body);
      oscA.start(t); oscB.start(t);
      oscA.stop(t + dur + 0.05); oscB.stop(t + dur + 0.05);
    });
  }

  // 2. SIMULATED HANDHELD FANTASY HARP / LUTE
  _playHandheldHarpBar(time, root, chord, barDur, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    // Warm sustained bardic drone fifth on beat 1
    [0, 7].forEach((semi, dIdx) => {
      const dOsc = ctx.createOscillator();
      dOsc.setPeriodicWave(this.waveTri4);
      dOsc.frequency.value = midiToFreq(root - 12 + chord[0] + semi);
      const dLp = ctx.createBiquadFilter();
      dLp.type = 'lowpass'; dLp.frequency.value = 760;
      const dEnv = ctx.createGain();
      const dPk = (dIdx === 0 ? 0.14 : 0.085) * gainScale;
      dEnv.gain.setValueAtTime(0.0001, time);
      dEnv.gain.linearRampToValueAtTime(dPk, time + 0.03);
      dEnv.gain.exponentialRampToValueAtTime(0.0001, time + barDur * 1.14);
      dOsc.connect(dLp); dLp.connect(dEnv);
      dEnv.connect(this.musicBus); dEnv.connect(this.reverbSend);
      dOsc.start(time); dOsc.stop(time + barDur * 1.18);
    });

    // Flowing 8-step baroque RPG harp/lute pluck pattern
    const steps = 8;
    const stepDur = barDur / steps;
    const order = sectionB ? [0, 2, 4, 3, 2, 4, 1, 3] : [0, 1, 2, 4, 3, 2, 4, 1];
    for (let i = 0; i < steps; i++) {
      if (i > 0 && rng() < 0.05) continue;
      const t = time + i * stepDur;
      const semi = chord[order[i] % chord.length];
      const liftOct = (i === 3 || i === 6 || (sectionB && i === 7)) ? 12 : 0;
      const freq = midiToFreq(root + semi + liftOct);
      const dur = 1.9;

      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.pulse25 : this.wavePluck4);
      osc.frequency.value = freq;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(3000, freq * 5.0), t);
      lp.frequency.exponentialRampToValueAtTime(440, t + 0.65);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.34 : 0.34) + (rng() - 0.5) * 0.14;

      const env = ctx.createGain();
      const vel = ((i === 0 || i === 4) ? 0.165 : 0.12 + rng() * 0.03) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel, t + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + dur + 0.05);
    }
  }

  // 3. CLASSIC 8-BIT DMG/NES 4-CHANNEL ADVENTURE CHIPTUNE
  _playChiptuneBar(time, root, intervals, barDur, drift, isMin, gainScale, is8Bit, sectionB, isTurnaround, rng) {
    const ctx = this.ctx;
    const chipBus = ctx.createBiquadFilter();
    chipBus.type = 'lowpass';
    chipBus.frequency.value = is8Bit ? 4200 : 3700;
    chipBus.connect(this.musicBus);
    chipBus.connect(this.delaySend);

    // 1. Driving 8-step bouncy DMG Wave-RAM Triangle Bassline
    const bassNotes = drift === 'STILL'
      ? [0, 7, 0, 5]
      : (isTurnaround ? [0, 0, 7, 5, 7, 10, 12, 7] : [0, 0, 7, 5, 0, 12, 7, 5]);
    const bassStep = barDur / bassNotes.length;
    bassNotes.forEach((off, idx) => {
      const t = time + idx * bassStep;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.value = midiToFreq(root - 12 + intervals[0] + off);
      const env = ctx.createGain();
      const pk = (idx % 2 === 0 ? 0.24 : 0.19) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(pk, t + 0.009);
      env.gain.setValueAtTime(pk * 0.85, t + bassStep * 0.7);
      env.gain.exponentialRampToValueAtTime(0.0001, t + bassStep * 0.96);
      osc.connect(env); env.connect(chipBus);
      osc.start(t); osc.stop(t + bassStep);
    });

    // 2. Sparkling continuous 25% Duty Pulse Chiptune Arpeggio
    const arpSteps = drift === 'STILL' ? 8 : 16;
    const stepDur = barDur / arpSteps;
    for (let i = 0; i < arpSteps; i++) {
      const t = time + i * stepDur;
      const idx = sectionB ? ((i * 3) % intervals.length) : (i % intervals.length);
      const semi = intervals[idx];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse25);
      osc.frequency.value = midiToFreq(root + semi + (i % 8 >= 4 ? 12 : 0));
      const pan = ctx.createStereoPanner();
      pan.pan.value = i % 2 === 0 ? -0.34 : 0.34;
      const env = ctx.createGain();
      const peak = (drift === 'STILL' ? 0.085 : (i % 4 === 0 ? 0.105 : 0.084)) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + (drift === 'STILL' ? 0.025 : 0.006));
      env.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * (drift === 'STILL' ? 1.15 : 0.88));
      osc.connect(pan); pan.connect(env); env.connect(chipBus);
      if (drift === 'STILL') env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + stepDur * 1.2 + 0.04);
    }

    // 3. Active, melodic 12.5% Duty Pulse Pentatonic Lead (6-8 notes/bar)
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    const leadCount = drift === 'STILL' ? 4 : drift === 'SLOW' ? 6 : 8;
    const leadStep = barDur / leadCount;
    let degIdx = Math.floor(rng() * scale.length);
    for (let i = 0; i < leadCount; i++) {
      if (i > 0 && rng() < 0.14) continue;
      const t = time + i * leadStep;
      const delta = rng() < 0.48 ? 1 : (rng() < 0.82 ? -1 : 2);
      degIdx = ((degIdx + delta) % scale.length + scale.length) % scale.length;
      const deg = scale[degIdx];
      const oct = (sectionB && i >= leadCount / 2) ? 24 : (rng() < 0.35 ? 24 : 12);
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse125);
      osc.frequency.value = midiToFreq(root + oct + deg);
      const env = ctx.createGain();
      const contour = 0.8 + 0.3 * Math.sin(((i + 0.5) / leadCount) * Math.PI);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.092 * contour * gainScale, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + leadStep * 0.86);
      osc.connect(env); env.connect(chipBus); env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + leadStep * 0.92);
    }
  }

  // 4. HANDHELD LO-FI RHODES & GAME BOY SUB-BASS
  _playHandheldLofiBar(time, root, intervals, barDur, isMin, gainScale, is8Bit, sectionB, isTurnaround, rng) {
    const ctx = this.ctx;

    const strikeChord = (startTime, notes, dur, velMult) => {
      notes.forEach((semi, idx) => {
        const t = startTime + idx * 0.022;
        const freq = midiToFreq(root + semi);
        const osc = ctx.createOscillator();
        osc.setPeriodicWave(is8Bit ? this.waveRhodes4 : this.waveRhodes4);
        osc.frequency.value = freq;
        osc.detune.value = (rng() - 0.5) * 8;

        const tine = ctx.createOscillator();
        tine.setPeriodicWave(is8Bit ? this.pulse25 : this.waveTri4);
        tine.frequency.value = freq * 2;
        const tG = ctx.createGain();
        tG.gain.setValueAtTime(0.068 * velMult * gainScale, t);
        tG.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

        const env = ctx.createGain();
        const peak = (idx === 0 ? 0.18 : 0.11) * velMult * gainScale;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(peak, t + 0.016);
        env.gain.exponentialRampToValueAtTime(peak * 0.48, t + dur * 0.55);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(env); tine.connect(tG); tG.connect(env); env.connect(this.wobbleSend);
        osc.start(t); tine.start(t);
        osc.stop(t + dur + 0.08); tine.stop(t + 0.48);
      });
    };

    // Beat 1 full Rhodes chord + syncopated mid-bar comping hit
    strikeChord(time, intervals, barDur * 0.72, 1.0);
    const compOffset = (sectionB || rng() < 0.55) ? barDur * 0.625 : barDur * 0.5;
    strikeChord(time + compOffset, intervals.slice(1), barDur * 0.56, 0.78);

    // Warm rhythmic handheld bassline
    const bassSeq = [
      { pos: 0.0, off: intervals[0], dur: barDur * 0.55, vel: 0.24 },
      { pos: 0.625, off: intervals[0] + (isTurnaround ? 5 : 7), dur: barDur * 0.26, vel: 0.17 },
      { pos: 0.875, off: intervals[0] + (isTurnaround ? 2 : 0), dur: barDur * 0.18, vel: 0.15 }
    ];
    bassSeq.forEach((b) => {
      const bt = time + b.pos * barDur;
      const bOsc = ctx.createOscillator();
      if (is8Bit) bOsc.setPeriodicWave(this.waveTri4);
      else bOsc.type = 'sine';
      bOsc.frequency.value = midiToFreq(root - 12 + b.off);
      const bEnv = ctx.createGain();
      bEnv.gain.setValueAtTime(0.0001, bt);
      bEnv.gain.linearRampToValueAtTime(b.vel * gainScale, bt + 0.015);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, bt + b.dur);
      bOsc.connect(bEnv); bEnv.connect(this.musicBus);
      bOsc.start(bt); bOsc.stop(bt + b.dur + 0.04);
    });

    // Silky pentatonic Rhodes top-melody sparkles
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    const melSlots = sectionB ? [0.25, 0.375, 0.625, 0.875] : [0.25, 0.5, 0.75];
    let degIdx = Math.floor(rng() * scale.length);
    melSlots.forEach((slot, mIdx) => {
      if (mIdx > 0 && rng() < 0.18) return;
      const mt = time + slot * barDur + rng() * 0.015;
      degIdx = ((degIdx + (rng() < 0.5 ? 1 : -1)) % scale.length + scale.length) % scale.length;
      const freq = midiToFreq(root + 24 + scale[degIdx]);
      const mOsc = ctx.createOscillator();
      mOsc.setPeriodicWave(is8Bit ? this.pulse125 : this.waveRhodes4);
      mOsc.frequency.value = freq;
      const mEnv = ctx.createGain();
      const mVel = (0.095 + rng() * 0.035) * gainScale;
      const mDur = barDur * 0.38;
      mEnv.gain.setValueAtTime(0.0001, mt);
      mEnv.gain.linearRampToValueAtTime(mVel, mt + 0.012);
      mEnv.gain.exponentialRampToValueAtTime(0.0001, mt + mDur);
      mOsc.connect(mEnv); mEnv.connect(this.wobbleSend); mEnv.connect(this.delaySend);
      mOsc.start(mt); mOsc.stop(mt + mDur + 0.05);
    });
  }

  // 5. SIMULATED HANDHELD FELT / GBA PIANO
  _playHandheldPianoBar(time, root, barIdx, chordSlot, barDur, drift, isMin, gainScale, is8Bit, sectionB, rng) {
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    const progRoots = isMin ? [0, 8, 5, 7] : [0, 5, 9, 7];
    const barRoot = progRoots[chordSlot];
    const lhPattern = isMin ? [0, 7, 12, 15] : [0, 7, 12, 16];
    const notesInBar = drift === 'MED' ? 8 : drift === 'STILL' ? 4 : 6;
    const step = barDur / notesInBar;

    // Continuous rolling left-hand accompaniment
    const lhSteps = drift === 'STILL' ? 2 : 4;
    const lhDur = barDur / lhSteps;
    for (let j = 0; j < lhSteps; j++) {
      const lt = time + j * lhDur + rng() * 0.015;
      const semi = barRoot + lhPattern[j % lhPattern.length];
      const vel = (j === 0 ? 0.19 : 0.125 + rng() * 0.03) * gainScale;
      this._playFeltPianoNote(lt, root + semi, vel, 2.7, is8Bit);
    }

    // Expressive contoured right-hand melody
    let scaleIdx = Math.floor(rng() * scale.length);
    for (let i = 0; i < notesInBar; i++) {
      if (i > 0 && rng() < 0.08) continue;
      const t = time + i * step + rng() * 0.02;
      const move = rng() < 0.45 ? 1 : (rng() < 0.8 ? -1 : 2);
      scaleIdx = ((scaleIdx + move) % scale.length + scale.length) % scale.length;
      const oct = (sectionB && i >= notesInBar / 2 && rng() < 0.45) || rng() < 0.22 ? 24 : 12;
      const deg = scale[scaleIdx];
      const contour = 0.78 + 0.34 * Math.sin(((i + 0.5) / notesInBar) * Math.PI);
      const vel = (0.19 + rng() * 0.08) * contour * gainScale;
      this._playFeltPianoNote(t, root + oct + deg, vel, 2.3, is8Bit);
    }
  }

  _playFeltPianoNote(time, midi, vel, dur = 2.8, is8Bit = false) {
    const ctx = this.ctx;
    const freq = midiToFreq(midi);

    const o1 = ctx.createOscillator();
    o1.setPeriodicWave(this.wavePiano4);
    o1.frequency.value = freq;

    const o2 = ctx.createOscillator();
    o2.setPeriodicWave(is8Bit ? this.pulse125 : this.waveTri4);
    o2.frequency.value = freq * 2;
    const h2 = ctx.createGain();
    h2.gain.setValueAtTime(is8Bit ? 0.24 : 0.18, time);
    h2.gain.exponentialRampToValueAtTime(0.001, time + 0.75);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3400, freq * 4.5), time);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), time + 1.4);

    const pan = ctx.createStereoPanner();
    pan.pan.value = clamp(((midi - 60) / 24) * 0.55, -0.6, 0.6);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.012);
    env.gain.exponentialRampToValueAtTime(vel * 0.36, time + 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    o1.connect(lp); o2.connect(h2); h2.connect(lp);
    lp.connect(pan); pan.connect(env);
    env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
    o1.start(time); o2.start(time);
    o1.stop(time + dur + 0.1); o2.stop(time + dur + 0.1);
  }

  // 6. HANDHELD MUSIC BOX / CELESTA (Save Rooms & Cartridge Lullabies)
  _playHandheldMusicBoxBar(time, root, chord, barDur, isMin, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    // Soft warm sub-triangle lullaby bass on beats 1 & 3
    [0, 0.5].forEach((pos, idx) => {
      const bt = time + pos * barDur;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.value = midiToFreq(root - 12 + chord[idx === 0 ? 0 : 2]);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, bt);
      env.gain.linearRampToValueAtTime(0.15 * gainScale, bt + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, bt + barDur * 0.55);
      osc.connect(env); env.connect(this.musicBus); env.connect(this.reverbSend);
      osc.start(bt); osc.stop(bt + barDur * 0.6);
    });

    // Twinkling 8-step stereo music-box tines
    const steps = 8;
    const stepDur = barDur / steps;
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    for (let i = 0; i < steps; i++) {
      if (i > 0 && rng() < 0.08) continue;
      const t = time + i * stepDur;
      const useMel = (i % 2 === 1 && rng() < 0.65);
      const semi = useMel ? scale[Math.floor(rng() * scale.length)] : chord[i % chord.length];
      const freq = midiToFreq(root + 24 + semi + (sectionB && i >= 6 ? 12 : 0));

      const tine = ctx.createOscillator();
      tine.setPeriodicWave(is8Bit ? this.pulse125 : this.waveRhodes4);
      tine.frequency.value = freq;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 3800;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.45 : 0.45);
      const env = ctx.createGain();
      const pk = (i % 2 === 0 ? 0.125 : 0.095) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(pk, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);

      tine.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      tine.start(t); tine.stop(t + 1.65);
    }
  }

  // 7. HANDHELD OCARINA / WOODEN FLUTE + HARP ACCOMPANIMENT
  _playHandheldFluteBar(time, root, chord, barDur, isMin, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    // Soft plucked harp pulse underneath (4 beats/bar, zero dead space)
    for (let i = 0; i < 4; i++) {
      const ht = time + (i / 4) * barDur;
      const hOsc = ctx.createOscillator();
      hOsc.setPeriodicWave(this.wavePluck4);
      hOsc.frequency.value = midiToFreq(root + chord[i % chord.length]);
      const hLp = ctx.createBiquadFilter();
      hLp.type = 'lowpass'; hLp.frequency.value = 1450;
      const hEnv = ctx.createGain();
      hEnv.gain.setValueAtTime(0.0001, ht);
      hEnv.gain.linearRampToValueAtTime(0.115 * gainScale, ht + 0.01);
      hEnv.gain.exponentialRampToValueAtTime(0.0001, ht + barDur * 0.55);
      hOsc.connect(hLp); hLp.connect(hEnv);
      hEnv.connect(this.musicBus); hEnv.connect(this.reverbSend);
      hOsc.start(ht); hOsc.stop(ht + barDur * 0.6);
    }

    // Expressive hollow handheld flute / ocarina phrase with gentle vibrato
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    const notes = sectionB ? 5 : 4;
    const nDur = barDur / notes;
    let sIdx = Math.floor(rng() * scale.length);
    for (let i = 0; i < notes; i++) {
      if (i > 0 && rng() < 0.12) continue;
      const ft = time + i * nDur;
      sIdx = ((sIdx + (rng() < 0.55 ? 1 : -1)) % scale.length + scale.length) % scale.length;
      const freq = midiToFreq(root + 24 + scale[sIdx]);
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.pulse50 : this.waveTri4);
      osc.frequency.value = freq;

      // Subtle 5.2 Hz vibrato LFO
      const vib = ctx.createOscillator();
      vib.frequency.value = 5.2;
      const vG = ctx.createGain();
      vG.gain.value = freq * 0.008;
      vib.connect(vG); vG.connect(osc.frequency);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = is8Bit ? 2200 : 1850;
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.sin(i * 1.1) * 0.35;
      const env = ctx.createGain();
      const pk = (0.14 + rng() * 0.03) * gainScale;
      env.gain.setValueAtTime(0.0001, ft);
      env.gain.linearRampToValueAtTime(pk, ft + 0.065);
      env.gain.setValueAtTime(pk * 0.85, ft + nDur * 0.72);
      env.gain.exponentialRampToValueAtTime(0.0001, ft + nDur * 1.12);

      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(ft); vib.start(ft);
      osc.stop(ft + nDur * 1.2); vib.stop(ft + nDur * 1.2);
    }
  }

  // 8. HANDHELD KALIMBA / MARIMBA (Bouncy Cozy Polyrhythmic Thumb-Piano)
  _playHandheldKalimbaBar(time, root, chord, barDur, isMin, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    // Warm resonant marimba bass on 1, 2.5, 4
    [0, 0.375, 0.75].forEach((pos, idx) => {
      const bt = time + pos * barDur;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.value = midiToFreq(root - 12 + chord[idx % 2]);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, bt);
      env.gain.linearRampToValueAtTime(0.21 * gainScale, bt + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, bt + 0.45);
      osc.connect(env); env.connect(this.musicBus); env.connect(this.reverbSend);
      osc.start(bt); osc.stop(bt + 0.5);
    });

    // 8-step bouncy wooden thumb-piano notes
    const steps = 8;
    const stepDur = barDur / steps;
    const pat = sectionB ? [0, 3, 2, 4, 1, 4, 3, 2] : [0, 2, 1, 3, 4, 2, 3, 1];
    for (let i = 0; i < steps; i++) {
      if (i > 0 && rng() < 0.08) continue;
      const kt = time + i * stepDur;
      const semi = chord[pat[i] % chord.length];
      const freq = midiToFreq(root + 12 + semi + (i % 4 === 3 ? 12 : 0));

      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.waveTri4 : this.waveRhodes4);
      osc.frequency.value = freq;
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass'; bp.frequency.value = Math.min(2900, freq * 3.6);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.4 : 0.4);
      const env = ctx.createGain();
      const pk = (i % 3 === 0 ? 0.175 : 0.125) * gainScale;
      env.gain.setValueAtTime(0.0001, kt);
      env.gain.linearRampToValueAtTime(pk, kt + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, kt + 0.65);

      osc.connect(bp); bp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(kt); osc.stop(kt + 0.72);
    }
  }

  // 9. HANDHELD MIDNIGHT JAZZ (Walking Upright Bass + Tremolo Vibraphone)
  _playHandheldJazzBar(time, root, chord, barDur, isMin, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    // 1. Walking quarter-note upright bass (4 distinct bass steps per bar!)
    const walk = [chord[0], chord[1], chord[2], chord[2] + (rng() < 0.5 ? 2 : -1)];
    const qDur = barDur / 4;
    walk.forEach((semi, idx) => {
      const bt = time + idx * qDur;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.value = midiToFreq(root - 12 + semi);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 460;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, bt);
      env.gain.linearRampToValueAtTime(0.24 * gainScale, bt + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, bt + qDur * 0.92);
      osc.connect(lp); lp.connect(env); env.connect(this.musicBus);
      osc.start(bt); osc.stop(bt + qDur);
    });

    // 2. Shimmering handheld Vibraphone comping chords on beats 1 & 2.5
    [0, 0.625].forEach((pos, cIdx) => {
      const ct = time + pos * barDur;
      const dur = cIdx === 0 ? barDur * 0.64 : barDur * 0.5;
      const notes = cIdx === 0 ? chord : chord.slice(1);
      notes.forEach((semi, nIdx) => {
        const t = ct + nIdx * 0.018;
        const osc = ctx.createOscillator();
        osc.setPeriodicWave(is8Bit ? this.pulse25 : this.waveRhodes4);
        osc.frequency.value = midiToFreq(root + semi);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 2300;
        const env = ctx.createGain();
        const pk = (nIdx === 0 ? 0.14 : 0.095) * (cIdx === 0 ? 1.0 : 0.8) * gainScale;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(pk, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(lp); lp.connect(env);
        env.connect(this.wobbleSend); env.connect(this.reverbSend);
        osc.start(t); osc.stop(t + dur + 0.06);
      });
    });

    // 3. Cool swung vibraphone / Rhodes jazz lick (3-4 notes weaving across the bar)
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    const lickSlots = sectionB ? [0.16, 0.38, 0.62, 0.84] : [0.25, 0.54, 0.82];
    let degIdx = Math.floor(rng() * scale.length);
    lickSlots.forEach((pos) => {
      if (rng() < 0.16) return;
      const lt = time + pos * barDur;
      degIdx = ((degIdx + (rng() < 0.55 ? 1 : -1)) % scale.length + scale.length) % scale.length;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveRhodes4);
      osc.frequency.value = midiToFreq(root + 24 + scale[degIdx]);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, lt);
      env.gain.linearRampToValueAtTime(0.105 * gainScale, lt + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, lt + barDur * 0.42);
      osc.connect(env); env.connect(this.wobbleSend); env.connect(this.delaySend);
      osc.start(lt); osc.stop(lt + barDur * 0.48);
    });
  }

  // 10. HANDHELD WATCHTOWER HORN & NOBLE STRINGS
  _playHandheldBrassBar(time, root, chord, barDur, isMin, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    const dur = barDur * 1.42;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, time);
    lp.frequency.linearRampToValueAtTime(sectionB ? 1650 : 1280, time + dur * 0.36);
    lp.frequency.linearRampToValueAtTime(480, time + dur);
    lp.connect(this.musicBus); lp.connect(this.reverbSend);

    // Warm noble brass/cello chord pad
    chord.forEach((semi, idx) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(idx === 0 ? this.waveTri4 : (is8Bit ? this.pulse25 : this.waveOrgan4));
      osc.frequency.value = midiToFreq(root - 12 + semi);
      osc.detune.value = (idx % 2 === 0 ? 3 : -3);
      const env = ctx.createGain();
      const pk = (idx === 0 ? 0.19 : 0.11) * gainScale;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(pk, time + dur * 0.2);
      env.gain.setValueAtTime(pk * 0.88, time + dur * 0.68);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(env); env.connect(lp);
      osc.start(time); osc.stop(time + dur + 0.08);
    });

    // Noble pizzicato / plucked horn motif pulsing through the bar
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    const hits = sectionB ? 4 : 3;
    for (let i = 0; i < hits; i++) {
      const mt = time + (i / hits) * barDur + 0.06;
      const deg = scale[(i * 2 + Math.floor(rng() * 2)) % scale.length];
      const mOsc = ctx.createOscillator();
      mOsc.setPeriodicWave(this.pulse25);
      mOsc.frequency.value = midiToFreq(root + 12 + deg);
      const mLp = ctx.createBiquadFilter();
      mLp.type = 'lowpass'; mLp.frequency.value = 1450;
      const mEnv = ctx.createGain();
      mEnv.gain.setValueAtTime(0.0001, mt);
      mEnv.gain.linearRampToValueAtTime(0.09 * gainScale, mt + 0.06);
      mEnv.gain.exponentialRampToValueAtTime(0.0001, mt + barDur / hits * 1.15);
      mOsc.connect(mLp); mLp.connect(mEnv);
      mEnv.connect(this.musicBus); mEnv.connect(this.reverbSend);
      mOsc.start(mt); mOsc.stop(mt + barDur / hits * 1.25);
    }
  }

  // 11. HANDHELD EASTERN KOTO / SHAMISEN
  _playHandheldKotoBar(time, root, chord, barDur, isMin, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    const steps = 8;
    const stepDur = barDur / steps;
    const order = sectionB ? [0, 3, 2, 4, 3, 1, 4, 2] : [0, 1, 3, 2, 4, 3, 2, 1];
    for (let i = 0; i < steps; i++) {
      if (i > 0 && rng() < 0.08) continue;
      const kt = time + i * stepDur;
      const semi = chord[order[i] % chord.length];
      const freq = midiToFreq(root + semi + (i === 4 || i === 7 ? 12 : 0));
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.pulse125 : this.wavePluck4);
      // Iconic subtle koto pitch-bend twang on downbeats!
      if (i === 0 || i === 4) {
        osc.frequency.setValueAtTime(freq * 1.035, kt);
        osc.frequency.exponentialRampToValueAtTime(freq, kt + 0.065);
      } else {
        osc.frequency.value = freq;
      }
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(3600, freq * 5.2), kt);
      lp.frequency.exponentialRampToValueAtTime(480, kt + 0.55);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.38 : 0.38);
      const env = ctx.createGain();
      const pk = (i === 0 || i === 4 ? 0.17 : 0.115) * gainScale;
      env.gain.setValueAtTime(0.0001, kt);
      env.gain.linearRampToValueAtTime(pk, kt + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, kt + 1.5);
      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(kt); osc.stop(kt + 1.6);
    }
  }

  // 12. HANDHELD CATHEDRAL ORGAN / SANCTUARY WORSHIP CHORDS
  _playHandheldOrganBar(time, root, intervals, barDur, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    const dur = barDur * 1.54;
    const bus = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(560, time);
    lp.frequency.linearRampToValueAtTime(sectionB ? 2350 : 1900, time + dur * 0.42);
    lp.frequency.linearRampToValueAtTime(640, time + dur);

    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.24 * gainScale, time + dur * 0.22);
    bus.gain.setValueAtTime(0.24 * gainScale, time + dur * 0.7);
    bus.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    bus.connect(lp); lp.connect(this.musicBus); lp.connect(this.reverbSend);

    intervals.forEach((semi, idx) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(idx === 0 ? this.waveTri4 : (is8Bit ? this.pulse50 : this.waveOrgan4));
      osc.frequency.value = midiToFreq(root + semi);
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * (3.5 + idx * 1.4);
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.28 : 0.145;
      osc.connect(g); g.connect(bus);
      osc.start(time); osc.stop(time + dur + 0.1);
    });

    // Continuous cathedral shimmer bell/harp arpeggio pulses inside each bar
    const pulseCount = sectionB ? 6 : 4;
    const pStep = barDur / pulseCount;
    for (let i = 0; i < pulseCount; i++) {
      const pt = time + i * pStep + rng() * 0.025;
      const semi = intervals[(i + 1) % intervals.length];
      const sh = ctx.createOscillator();
      sh.setPeriodicWave(is8Bit ? this.pulse125 : this.waveRhodes4);
      sh.frequency.value = midiToFreq(root + semi + 12);
      const pan = ctx.createStereoPanner();
      pan.pan.value = i % 2 === 0 ? -0.42 : 0.42;
      const sEnv = ctx.createGain();
      const sVel = (0.058 + rng() * 0.025) * gainScale;
      sEnv.gain.setValueAtTime(0.0001, pt);
      sEnv.gain.linearRampToValueAtTime(sVel, pt + 0.035);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, pt + pStep * 1.6);
      sh.connect(pan); pan.connect(sEnv);
      sEnv.connect(this.delaySend); sEnv.connect(this.reverbSend);
      sh.start(pt); sh.stop(pt + pStep * 1.7);
    }
  }

  // 13. HANDHELD CARILLON BELLS & MEDITATIVE CHIME PAD
  _playHandheldBellBar(time, root, intervals, barDur, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    const dur = barDur * 1.5;
    // Soft warm foundation pad
    intervals.slice(0, 3).forEach((semi, idx) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.value = midiToFreq(root - 12 + semi);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 950;
      const env = ctx.createGain();
      const pk = (idx === 0 ? 0.15 : 0.085) * gainScale;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(pk, time + dur * 0.24);
      env.gain.setValueAtTime(pk * 0.85, time + dur * 0.7);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(lp); lp.connect(env);
      env.connect(this.musicBus); env.connect(this.reverbSend);
      osc.start(time); osc.stop(time + dur + 0.1);
    });

    // Cascading crystalline stereo bell chimes (6 notes/bar)
    const count = sectionB ? 6 : 5;
    const bStep = barDur / count;
    for (let i = 0; i < count; i++) {
      const bt = time + i * bStep + rng() * 0.02;
      const semi = intervals[i % intervals.length];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.pulse125 : this.waveRhodes4);
      osc.frequency.value = midiToFreq(root + 12 + semi + (i >= 3 ? 12 : 0));
      const pan = ctx.createStereoPanner();
      pan.pan.value = -0.5 + (i / (count - 1)) * 1.0;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, bt);
      env.gain.linearRampToValueAtTime(0.092 * gainScale, bt + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, bt + 2.2);
      osc.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(bt); osc.stop(bt + 2.3);
    }
  }

  // 14. HANDHELD DREAMY 8-BIT/16-BIT POLYSYNTH PAD + CHIP ARP
  _playHandheldSynthBar(time, root, intervals, barDur, gainScale, is8Bit, sectionB, rng) {
    const ctx = this.ctx;
    const dur = barDur * 1.56;
    intervals.forEach((semi, idx) => {
      const freq = midiToFreq(root + semi);
      const a = ctx.createOscillator();
      const b = ctx.createOscillator();
      a.setPeriodicWave(is8Bit ? this.pulse50 : this.waveOrgan4);
      b.setPeriodicWave(this.waveTri4);
      a.frequency.value = freq; b.frequency.value = freq * 1.003;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(380, time);
      lp.frequency.linearRampToValueAtTime(sectionB ? 1680 : 1380, time + dur * 0.46);
      lp.frequency.linearRampToValueAtTime(420, time + dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (idx % 2 === 0 ? -0.45 : 0.45) * (0.4 + idx * 0.15);

      const env = ctx.createGain();
      const pk = (idx === 0 ? 0.165 : 0.10) * gainScale;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(pk, time + dur * 0.24);
      env.gain.linearRampToValueAtTime(pk * 0.9, time + dur * 0.72);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      a.connect(lp); b.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.reverbSend);
      a.start(time); b.start(time);
      a.stop(time + dur + 0.15); b.stop(time + dur + 0.15);
    });

    // Sparkling stereo chip arp pulse layer so synth pads stay alive & dynamic
    const shimmerCount = is8Bit ? 8 : (sectionB ? 6 : 4);
    const sStep = barDur / shimmerCount;
    for (let i = 0; i < shimmerCount; i++) {
      const st = time + (i + 0.2) * sStep;
      const semi = intervals[(i + 1) % intervals.length];
      const sh = ctx.createOscillator();
      sh.setPeriodicWave(is8Bit ? this.pulse25 : this.waveRhodes4);
      sh.frequency.value = midiToFreq(root + 24 + semi);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.52 : 0.52);
      const env = ctx.createGain();
      const pk = (0.048 + rng() * 0.02) * gainScale;
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(pk, st + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, st + sStep * 1.4);
      sh.connect(pan); pan.connect(env);
      env.connect(this.delaySend); env.connect(this.reverbSend);
      sh.start(st); sh.stop(st + sStep * 1.5);
    }
  }

  // ==========================================================================
  // TACTILE MECHANICAL HANDHELD BUTTON & SWITCH SOUND ENGINE
  // Each physical control has its own authentic ABS/silicone microswitch profile
  // ==========================================================================
  playUiClick(type = 'click') {
    if (!this.uiClicksEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => this._synthUiSound(type)).catch(() => {});
      return;
    }
    this._synthUiSound(type);
  }

  _synthUiSound(type) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // 1. Subtle micro-spring button release return tick
    if (type === 'release') {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 3400; bp.Q.value = 2.4;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.085, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.0055);
      src.connect(bp); bp.connect(env); env.connect(this.uiGain);
      src.start(now); src.stop(now + 0.008);
      return;
    }

    // 2. Crisp molded plastic thumbwheel gear detent (Game Boy volume wheel tooth)
    if (type === 'wheel' || type === 'ratchet') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2800, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.011);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.30, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.013);
      osc.connect(env); env.connect(this.uiGain);
      osc.start(now); osc.stop(now + 0.016);

      const snap = ctx.createBufferSource();
      snap.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1750; bp.Q.value = 2.2;
      const sEnv = ctx.createGain();
      sEnv.gain.setValueAtTime(0.20, now);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.007);
      snap.connect(bp); bp.connect(sEnv); sEnv.connect(this.uiGain);
      snap.start(now); snap.stop(now + 0.01);
      return;
    }

    // 3. Soft menu cursor tick
    if (type === 'tick') {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1850; bp.Q.value = 2.5;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.24, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.0075);
      src.connect(bp); bp.connect(env); env.connect(this.uiGain);
      src.start(now); src.stop(now + 0.01);
      return;
    }

    // 4. Elastomeric rubber SELECT / START pill squish-click
    if (type === 'pill' || type === 'sleepStep') {
      const body = ctx.createOscillator();
      body.type = 'sine';
      body.frequency.setValueAtTime(175, now);
      body.frequency.exponentialRampToValueAtTime(68, now + 0.022);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 620;
      const bEnv = ctx.createGain();
      bEnv.gain.setValueAtTime(0.34, now);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
      body.connect(lp); lp.connect(bEnv); bEnv.connect(this.uiGain);
      body.start(now); body.stop(now + 0.028);

      const tap = ctx.createBufferSource();
      tap.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 1.6;
      const tEnv = ctx.createGain();
      tEnv.gain.setValueAtTime(0.14, now);
      tEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.008);
      tap.connect(bp); bp.connect(tEnv); tEnv.connect(this.uiGain);
      tap.start(now); tap.stop(now + 0.011);

      // Extra mechanical odometer drum gear-notch when stepping the sleep timer
      if (type === 'sleepStep') {
        const t2 = now + 0.022;
        const notch = ctx.createOscillator();
        notch.type = 'triangle';
        notch.frequency.setValueAtTime(2200, t2);
        notch.frequency.exponentialRampToValueAtTime(640, t2 + 0.011);
        const nEnv = ctx.createGain();
        nEnv.gain.setValueAtTime(0.24, t2);
        nEnv.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.013);
        notch.connect(nEnv); nEnv.connect(this.uiGain);
        notch.start(t2); notch.stop(t2 + 0.016);
      }
      return;
    }

    // 4b. Warm star confirmation sparkle when saving a favorite station with B
    if (type === 'favOn') {
      const notes = [
        { freq: 1174.66, t: now + 0.012, dur: 0.065, gain: 0.11 },
        { freq: 1567.98, t: now + 0.062, dur: 0.125, gain: 0.12 }
      ];
      notes.forEach((n) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = n.freq;
        const e = ctx.createGain();
        e.gain.setValueAtTime(0.0001, n.t);
        e.gain.linearRampToValueAtTime(n.gain, n.t + 0.006);
        e.gain.exponentialRampToValueAtTime(0.0001, n.t + n.dur);
        o.connect(e); e.connect(this.uiGain);
        o.start(n.t); o.stop(n.t + n.dur + 0.015);
      });
      return;
    }

    // 5. Game Boy Power Slide Switch ON (heavy clack + subtle warm 2-note startup harmonic!)
    if (type === 'powerOn') {
      const clack = ctx.createOscillator();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(420, now);
      clack.frequency.exponentialRampToValueAtTime(110, now + 0.022);
      const cEnv = ctx.createGain();
      cEnv.gain.setValueAtTime(0.42, now);
      cEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
      clack.connect(cEnv); cEnv.connect(this.uiGain);
      clack.start(now); clack.stop(now + 0.03);

      const snap = ctx.createBufferSource();
      snap.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.8;
      const sEnv = ctx.createGain();
      sEnv.gain.setValueAtTime(0.32, now);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.011);
      snap.connect(bp); bp.connect(sEnv); sEnv.connect(this.uiGain);
      snap.start(now); snap.stop(now + 0.014);

      // Gentle nostalgic 2-note handheld boot chime (B5 -> E6, soft warm sine)
      const notes = [
        { freq: 987.77, t: now + 0.055, dur: 0.11, gain: 0.14 },
        { freq: 1975.53, t: now + 0.135, dur: 0.28, gain: 0.12 }
      ];
      notes.forEach((n) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = n.freq;
        const e = ctx.createGain();
        e.gain.setValueAtTime(0.0001, n.t);
        e.gain.linearRampToValueAtTime(n.gain, n.t + 0.008);
        e.gain.exponentialRampToValueAtTime(0.0001, n.t + n.dur);
        o.connect(e); e.connect(this.uiGain);
        o.start(n.t); o.stop(n.t + n.dur + 0.02);
      });
      return;
    }

    // 6. Game Boy Power Slide Switch OFF (heavy mechanical slide-down clack)
    if (type === 'powerOff') {
      const clack = ctx.createOscillator();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(280, now);
      clack.frequency.exponentialRampToValueAtTime(68, now + 0.024);
      const cEnv = ctx.createGain();
      cEnv.gain.setValueAtTime(0.42, now);
      cEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      clack.connect(cEnv); cEnv.connect(this.uiGain);
      clack.start(now); clack.stop(now + 0.032);

      const snap = ctx.createBufferSource();
      snap.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1550; bp.Q.value = 1.6;
      const sEnv = ctx.createGain();
      sEnv.gain.setValueAtTime(0.28, now);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.011);
      snap.connect(bp); bp.connect(sEnv); sEnv.connect(this.uiGain);
      snap.start(now); snap.stop(now + 0.014);
      return;
    }

    // 7. Distinct convex A Button (snappy affirmative pop) vs B Button (deeper cushioned thump) vs D-Pad (silicone pivot thock)
    const cfg = type === 'btnA'
      ? { f0: 345, f1: 132, dur: 0.016, bpFreq: 2850, bodyGain: 0.36, snapGain: 0.28 }
      : type === 'btnB'
      ? { f0: 215, f1: 78,  dur: 0.018, bpFreq: 1750, bodyGain: 0.36, snapGain: 0.22 }
      : type === 'dpad'
      ? { f0: 235, f1: 86,  dur: 0.017, bpFreq: 2050, bodyGain: 0.35, snapGain: 0.24 }
      : { f0: 255, f1: 94,  dur: 0.016, bpFreq: 2150, bodyGain: 0.32, snapGain: 0.22 };

    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(cfg.f0, now);
    body.frequency.exponentialRampToValueAtTime(cfg.f1, now + cfg.dur);
    const bEnv = ctx.createGain();
    bEnv.gain.setValueAtTime(cfg.bodyGain, now);
    bEnv.gain.exponentialRampToValueAtTime(0.0001, now + cfg.dur + 0.003);
    body.connect(bEnv); bEnv.connect(this.uiGain);
    body.start(now); body.stop(now + cfg.dur + 0.008);

    const snap = ctx.createBufferSource();
    snap.buffer = this.buffers.impulse;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = cfg.bpFreq; bp.Q.value = 1.9;
    const sEnv = ctx.createGain();
    sEnv.gain.setValueAtTime(cfg.snapGain, now);
    sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.009);
    snap.connect(bp); bp.connect(sEnv); sEnv.connect(this.uiGain);
    snap.start(now); snap.stop(now + 0.013);
  }

  getWaveformData(arr) {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteTimeDomainData(arr);
    return true;
  }
}
