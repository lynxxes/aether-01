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

  return { pink, brown, impulse };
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

// Synthesize a 1-second silent 8-bit mono PCM WAV in memory (zero external files).
// Playing a non-muted silent <audio> loop alongside Web Audio forces iOS Safari /
// Home Screen PWAs into AVAudioSessionCategoryPlayback so audio plays even when
// the physical iPhone ringer/silent switch is OFF.
function createSilentWavUrl() {
  const sampleRate = 8000;
  const numSamples = sampleRate; // 1.0s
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
  new Uint8Array(buf, 44).fill(0x80);   // 0x80 = exact zero-amplitude silence
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

// ============================================================================
// MAIN LIVE PROCEDURAL STATION ENGINE
// ============================================================================
export class AetherStationEngine {
  constructor() {
    this.ctx = null;
    this.buffers = null;
    this.pulse25 = null;
    this.pulse125 = null;
    this.isInitialized = false;
    this.isPlaying = false;
    this.uiClicksEnabled = true;
    this.quality = 'studio';
    this.userWarmthOffset = 0; // -30..+30 fine warmth trim from SYS

    // iOS Silent/Ringer-Off Playback Session Anchor
    this.iosAudioEl = null;
    this.iosSilentUrl = null;
    this._iosStopTimer = null;

    // Master buses
    this.envBus = null;
    this.musicBus = null;
    this.masterFilter = null;
    this.masterComp = null;
    this.sleepFadeGain = null;
    this.transportGain = null;
    this.analyser = null;
    this.uiGain = null;

    // FX buses
    this.reverbNode = null;
    this.reverbSend = null;
    this.delaySend = null;
    this.wobbleSend = null;

    // Active station & cleanup registry
    this.currentStation = null;
    this.envNodes = [];
    this.envTimers = [];
    this.envFadeGain = null;

    // UTC-synced lookahead scheduler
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

  _ensureIosPlaybackAnchor() {
    if (this.iosAudioEl || typeof document === 'undefined') return this.iosAudioEl;
    try {
      this.iosSilentUrl = createSilentWavUrl();
      const el = document.createElement('audio');
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.setAttribute('x-webkit-airplay', 'allow');
      el.preload = 'auto';
      el.loop = true;
      el.muted = false; // Must be unmuted so iOS routes through media playback channel
      el.volume = 0.01;
      el.src = this.iosSilentUrl;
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
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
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
        try { this.iosAudioEl.pause(); } catch (_) {}
      }
    };
    if (delayMs > 0) {
      this._iosStopTimer = setTimeout(stopNow, delayMs);
    } else {
      stopNow();
    }
  }

  ensureContext() {
    this._setAudioSessionPlayback();
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx({ latencyHint: 'playback' });
    this.buffers = generateBuffers(this.ctx);
    this.pulse25 = createPulseWave(this.ctx, 0.25);
    this.pulse125 = createPulseWave(this.ctx, 0.125);

    const ctx = this.ctx;
    this.envBus = ctx.createGain();
    this.envBus.gain.value = 0.85;

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.82;

    this.masterFilter = ctx.createBiquadFilter();
    this.masterFilter.type = 'lowpass';
    this.masterFilter.frequency.value = filterPercentToHz(68);
    this.masterFilter.Q.value = 0.65;

    this.masterComp = ctx.createDynamicsCompressor();
    this.masterComp.threshold.value = -14;
    this.masterComp.knee.value = 18;
    this.masterComp.ratio.value = 3.0;
    this.masterComp.attack.value = 0.015;
    this.masterComp.release.value = 0.25;

    this.sleepFadeGain = ctx.createGain();
    this.sleepFadeGain.gain.value = 1.0;

    this.transportGain = ctx.createGain();
    this.transportGain.gain.value = 0.0001;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.84;

    this.uiGain = ctx.createGain();
    this.uiGain.gain.value = 0.24;
    this.uiGain.connect(ctx.destination);

    this.envBus.connect(this.masterFilter);
    this.musicBus.connect(this.masterFilter);
    this.masterFilter.connect(this.masterComp);
    this.masterComp.connect(this.sleepFadeGain);
    this.sleepFadeGain.connect(this.transportGain);
    this.transportGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this._setupFX();
    this.isInitialized = true;

    if (this.currentStation) {
      this._activateStationGraph(this.currentStation);
    }
    return ctx;
  }

  _setupFX() {
    const ctx = this.ctx;

    // 1. Algorithmic Stereo Convolver Reverb
    this.reverbSend = ctx.createGain();
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = generateReverbIR(ctx, this.quality === 'eco' ? 2.4 : 4.2, 3.0);
    const revLP = ctx.createBiquadFilter();
    revLP.type = 'lowpass';
    revLP.frequency.value = 4000;
    const revWet = ctx.createGain();
    revWet.gain.value = 0.62;
    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(revLP);
    revLP.connect(revWet);
    revWet.connect(this.musicBus);

    // 2. Stereo Cross-Delay
    this.delaySend = ctx.createGain();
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
    this.delaySend.connect(dL);
    this.delaySend.connect(dR);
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
    dOut.connect(this.musicBus);
    dOut.connect(this.reverbSend);

    // 3. Tape / Lo-Fi Wobble Bus
    this.wobbleSend = ctx.createGain();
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
    this.wobbleSend.connect(wd);
    wd.connect(wTone);
    wTone.connect(this.musicBus);
    wTone.connect(this.reverbSend);
  }

  setQuality(q) {
    this.quality = q === 'eco' ? 'eco' : 'studio';
    if (this.isInitialized && this.reverbNode && this.ctx) {
      this.reverbNode.buffer = generateReverbIR(this.ctx, this.quality === 'eco' ? 2.4 : 4.2, 3.0);
    }
  }

  setWarmthOffset(offset) {
    this.userWarmthOffset = clamp(offset, -30, 30);
    this._applyStationWarmth();
  }

  getEffectiveWarmth() {
    const base = this.currentStation ? this.currentStation.warmth : 68;
    return clamp(base + this.userWarmthOffset, 10, 100);
  }

  _applyStationWarmth() {
    if (!this.ctx || !this.masterFilter) return;
    const eff = this.getEffectiveWarmth();
    this.masterFilter.frequency.setTargetAtTime(filterPercentToHz(eff), this.ctx.currentTime, 0.08);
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
  // LOAD / TUNE STATION (SEAMLESS CROSSFADE + UTC RESYNC)
  // ==========================================================================
  tuneStation(station) {
    const changed = !this.currentStation || this.currentStation.num !== station.num;
    this.currentStation = station;
    if (!this.isInitialized) return;

    this._applyStationWarmth();
    if (changed) {
      this._activateStationGraph(station);
      this.lastScheduledBar = -1;
      this.lastScheduledBeat = -1;
    }
  }

  _clearEnvGraph() {
    for (const tid of this.envTimers) {
      clearTimeout(tid);
      clearInterval(tid);
    }
    this.envTimers = [];
    for (const n of this.envNodes) {
      try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
      try { n.disconnect(); } catch (_) {}
    }
    this.envNodes = [];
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

    // Fresh soft fade-in bus for smooth zero-click station switching
    const stnGain = ctx.createGain();
    stnGain.gain.setValueAtTime(0.0001, now);
    stnGain.gain.linearRampToValueAtTime(1.0, now + 0.45);
    stnGain.connect(this.envBus);
    this.envNodes.push(stnGain);
    this.envFadeGain = stnGain;

    const env = station.env || {};
    const stnId = station.num;
    // Sync noise buffer offset deterministically to UTC seconds + station ID
    const utcOff = ((Date.now() / 1000) + stnId * 1.7) % 10;

    // 1. SILKY WIND (replaces harsh white noise — warm breezy bed!)
    if (env.wind > 0) {
      const s = this._loopNoise('pink', utcOff);
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 310;
      bp1.Q.value = 2.6;
      const g1 = ctx.createGain();
      g1.gain.value = env.wind * 0.44;
      this._addLfo(0.063, 120, bp1.frequency);
      this._addLfo(0.089, env.wind * 0.16, g1.gain);

      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 620;
      bp2.Q.value = 3.2;
      const g2 = ctx.createGain();
      g2.gain.value = env.wind * 0.22;
      this._addLfo(0.107, 190, bp2.frequency);
      this._addLfo(0.053, env.wind * 0.1, g2.gain);

      const lowBed = ctx.createBiquadFilter();
      lowBed.type = 'lowpass';
      lowBed.frequency.value = 280;
      const lg = ctx.createGain();
      lg.gain.value = env.wind * 0.34;

      s.connect(bp1); bp1.connect(g1); g1.connect(stnGain);
      s.connect(bp2); bp2.connect(g2); g2.connect(stnGain);
      s.connect(lowBed); lowBed.connect(lg); lg.connect(stnGain);
      this.envNodes.push(bp1, g1, bp2, g2, lowBed, lg);
    }

    // 2. SILKY WARM RAIN (zero harsh hiss — rolled off above 2.3kHz!)
    if (env.rain > 0) {
      const s = this._loopNoise('pink', utcOff + 2.3);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 340;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2350; // Silky soft cabin-window rain!
      const shelf = ctx.createBiquadFilter();
      shelf.type = 'lowshelf';
      shelf.frequency.value = 420;
      shelf.gain.value = 3.0;
      const g = ctx.createGain();
      g.gain.value = env.rain * 0.42;
      this._addLfo(0.071, 320, lp.frequency);

      s.connect(hp); hp.connect(lp); lp.connect(shelf); shelf.connect(g); g.connect(stnGain);
      this.envNodes.push(hp, lp, shelf, g);

      // Soft muted wood/window raindrop taps (warm 900-1900Hz, never piercing)
      const dropLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) {
          this._triggerSoftDrop(stnGain, env.rain);
        }
        this.envTimers.push(setTimeout(dropLoop, 85 + Math.random() * 170));
      };
      dropLoop();
    }

    // 3. WARM HEARTH FIRE (deep ember glow + cozy damped wood crackles)
    if (env.fire > 0) {
      const r = this._loopNoise('brown', utcOff + 1.1);
      const rlp = ctx.createBiquadFilter();
      rlp.type = 'lowpass';
      rlp.frequency.value = 210;
      const rg = ctx.createGain();
      rg.gain.value = env.fire * 0.62;
      this._addLfo(0.21, env.fire * 0.14, rg.gain);
      this._addLfo(0.14, 55, rlp.frequency);

      r.connect(rlp); rlp.connect(rg); rg.connect(stnGain);
      this.envNodes.push(rlp, rg);

      const crackleLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerWarmCrackle(stnGain, env.fire);
        const wait = Math.max(55, -Math.log(1 - Math.random()) * 210);
        this.envTimers.push(setTimeout(crackleLoop, wait));
      };
      crackleLoop();
    }

    // 4. BLACKSMITH FORGE (rhythmic bellows swell + distant soft anvil ring)
    if (env.forge > 0) {
      const bSrc = this._loopNoise('brown', utcOff + 4.2);
      const bBP = ctx.createBiquadFilter();
      bBP.type = 'bandpass';
      bBP.frequency.value = 220;
      bBP.Q.value = 1.4;
      const bG = ctx.createGain();
      bG.gain.value = env.forge * 0.34;
      this._addLfo(0.16, env.forge * 0.22, bG.gain);
      bSrc.connect(bBP); bBP.connect(bG); bG.connect(stnGain);
      this.envNodes.push(bBP, bG);

      const anvilLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerDistantAnvil(stnGain, env.forge);
        this.envTimers.push(setTimeout(anvilLoop, 9000 + Math.random() * 14000));
      };
      this.envTimers.push(setTimeout(anvilLoop, 3500));
    }

    // 5. NOCTURNAL CITY AMBIENCE (muffled traffic hum + slow passing cars)
    if (env.city > 0) {
      const hum = this._loopNoise('brown', utcOff + 3.0);
      const hLP = ctx.createBiquadFilter();
      hLP.type = 'lowpass';
      hLP.frequency.value = 290;
      const hG = ctx.createGain();
      hG.gain.value = env.city * 0.56;
      hum.connect(hLP); hLP.connect(hG); hG.connect(stnGain);
      this.envNodes.push(hLP, hG);

      const air = this._loopNoise('pink', utcOff + 6.4);
      const aLP = ctx.createBiquadFilter();
      aLP.type = 'lowpass';
      aLP.frequency.value = 740;
      const aG = ctx.createGain();
      aG.gain.value = env.city * 0.16;
      air.connect(aLP); aLP.connect(aG); aG.connect(stnGain);
      this.envNodes.push(aLP, aG);

      const carLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerPassingCar(stnGain, env.city);
        this.envTimers.push(setTimeout(carLoop, 5500 + Math.random() * 9000));
      };
      this.envTimers.push(setTimeout(carLoop, 2200));
    }

    // 6. RETRO CITY 8-BIT FX (soft distant arcade / crosswalk pixel blips in reverb)
    if (env.city8bit > 0) {
      const blipLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._trigger8BitCityFx(stnGain, env.city8bit);
        this.envTimers.push(setTimeout(blipLoop, 2800 + Math.random() * 5200));
      };
      this.envTimers.push(setTimeout(blipLoop, 1800));
    }

    // 7. FOREST CANOPY
    if (env.forest > 0) {
      const s = this._loopNoise('pink', utcOff + 5.1);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1200;
      const g = ctx.createGain();
      g.gain.value = env.forest * 0.28;
      this._addLfo(0.075, 260, lp.frequency);
      s.connect(lp); lp.connect(g); g.connect(stnGain);
      this.envNodes.push(lp, g);
    }

    // 8. BABBLING CREEK (silky low-passed brook)
    if (env.creek > 0) {
      const s = this._loopNoise('pink', utcOff + 3.8);
      [480, 960, 1750].forEach((freq, i) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = 3.6;
        const pan = ctx.createStereoPanner();
        pan.pan.value = (i - 1) * 0.4;
        const g = ctx.createGain();
        g.gain.value = env.creek * (0.28 - i * 0.06);
        this._addLfo(0.19 + i * 0.13, 180 + i * 110, bp.frequency);
        s.connect(bp); bp.connect(pan); pan.connect(g); g.connect(stnGain);
        this.envNodes.push(bp, pan, g);
      });
    }

    // 9. DEEP WARM OCEAN SURF (LP capped at 780Hz — silky, zero harsh foam)
    if (env.surf > 0) {
      const s = this._loopNoise('pink', utcOff + 2.0);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 540;
      const g = ctx.createGain();
      g.gain.value = env.surf * 0.44;
      this._addLfo(0.102, 260, lp.frequency);
      this._addLfo(0.102, env.surf * 0.28, g.gain);

      const under = this._loopNoise('brown', utcOff + 7.1);
      const uLP = ctx.createBiquadFilter();
      uLP.type = 'lowpass';
      uLP.frequency.value = 240;
      const uG = ctx.createGain();
      uG.gain.value = env.surf * 0.42;
      this._addLfo(0.081, env.surf * 0.16, uG.gain);

      s.connect(lp); lp.connect(g); g.connect(stnGain);
      under.connect(uLP); uLP.connect(uG); uG.connect(stnGain);
      this.envNodes.push(lp, g, uLP, uG);
    }

    // 10. WARM DUSK CRICKETS (soft & distant)
    if (env.crickets > 0) {
      const cLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerSoftCricket(stnGain, env.crickets);
        this.envTimers.push(setTimeout(cLoop, 1400 + Math.random() * 2400));
      };
      cLoop();
    }

    // 11. WARM VINYL DUST & RUMBLE
    if (env.vinyl > 0) {
      const r = this._loopNoise('brown', utcOff + 0.7);
      const rlp = ctx.createBiquadFilter();
      rlp.type = 'lowpass';
      rlp.frequency.value = 95;
      const rg = ctx.createGain();
      rg.gain.value = env.vinyl * 0.26;
      r.connect(rlp); rlp.connect(rg); rg.connect(stnGain);
      this.envNodes.push(rlp, rg);

      const vLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerSoftVinylTick(stnGain, env.vinyl);
        this.envTimers.push(setTimeout(vLoop, Math.max(70, -Math.log(1 - Math.random()) * 260)));
      };
      vLoop();
    }

    // 12. NIGHT TRAIN CABIN
    if (env.train > 0) {
      const cb = this._loopNoise('brown', utcOff + 0.4);
      const clp = ctx.createBiquadFilter();
      clp.type = 'lowpass';
      clp.frequency.value = 260;
      const cg = ctx.createGain();
      cg.gain.value = env.train * 0.68;
      this._addLfo(0.16, 40, clp.frequency);
      cb.connect(clp); clp.connect(cg); cg.connect(stnGain);
      this.envNodes.push(clp, cg);

      const railLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerRailClack(stnGain, env.train);
        this.envTimers.push(setTimeout(railLoop, 1380 + (Math.random() - 0.5) * 90));
      };
      railLoop();
    }

    // 13. COZY LIBRARY PENDULUM CLOCK (60 BPM warm wooden tick-tock)
    if (env.clock > 0) {
      let tickFlip = false;
      const clkId = setInterval(() => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) {
          this._triggerClockTick(stnGain, env.clock, tickFlip);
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
      lp.frequency.value = 320;
      const ag = ctx.createGain();
      ag.gain.value = env.ship * 0.58;
      air.connect(lp); lp.connect(ag); ag.connect(stnGain);

      const d1 = ctx.createOscillator();
      d1.type = 'sine';
      d1.frequency.value = 64;
      const d2 = ctx.createOscillator();
      d2.type = 'triangle';
      d2.frequency.value = 96;
      const dlp = ctx.createBiquadFilter();
      dlp.type = 'lowpass';
      dlp.frequency.value = 160;
      const dg = ctx.createGain();
      dg.gain.value = env.ship * 0.14;
      d1.connect(dlp); d2.connect(dlp); dlp.connect(dg); dg.connect(stnGain);
      d1.start(); d2.start();
      this.envNodes.push(lp, ag, d1, d2, dlp, dg);
    }

    // 15. DISTANT ROLLING THUNDER
    if (env.thunder > 0) {
      let first = true;
      const thLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        const wait = first ? 4500 : 18000 + Math.random() * 32000;
        first = false;
        this.envTimers.push(setTimeout(() => {
          if (this.isPlaying && this.currentStation?.num === stnId) {
            this._triggerThunder(stnGain, env.thunder);
          }
          thLoop();
        }, wait));
      };
      thLoop();
    }
  }

  // --------------------------------------------------------------------------
  // SOFT, WARM ENVIRONMENTAL MICRO-EVENT GENERATORS
  // --------------------------------------------------------------------------
  _triggerSoftDrop(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.impulse;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900 + Math.random() * 1100; // Soft wood/glass raindrop, never harsh
    bp.Q.value = 2.0 + Math.random() * 1.4;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.75;
    const env = ctx.createGain();
    const peak = amt * 0.095 * (0.4 + Math.random() * 0.6);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
    src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now); src.stop(now + 0.03);
  }

  _triggerWarmCrackle(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.impulse;
    const isPop = Math.random() < 0.28;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isPop ? 750 + Math.random() * 900 : 1500 + Math.random() * 1400;
    bp.Q.value = 1.6;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.6;
    const env = ctx.createGain();
    const peak = amt * (isPop ? 0.34 : 0.16) * (0.35 + Math.random() * 0.65);
    const dur = isPop ? 0.026 : 0.012;
    env.gain.setValueAtTime(peak, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now); src.stop(now + dur + 0.01);
  }

  _triggerDistantAnvil(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Soft distant hammer-on-anvil ring bathed in reverb
    [0, 0.55].forEach((off, idx) => {
      if (idx === 1 && Math.random() < 0.4) return;
      const t = now + off;
      [1160, 1745].forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f * (0.98 + Math.random() * 0.04);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(amt * (i === 0 ? 0.045 : 0.022), t + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        osc.connect(env);
        env.connect(dest);
        env.connect(this.reverbSend);
        osc.start(t); osc.stop(t + 1.5);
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
    bp.frequency.setValueAtTime(480, now);
    bp.frequency.linearRampToValueAtTime(260, now + dur); // subtle Doppler drop!
    bp.Q.value = 1.1;
    const pan = ctx.createStereoPanner();
    const dir = Math.random() < 0.5 ? -1 : 1;
    pan.pan.setValueAtTime(-0.85 * dir, now);
    pan.pan.linearRampToValueAtTime(0.85 * dir, now + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amt * 0.22, now + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now, Math.random() * 5); src.stop(now + dur + 0.1);
  }

  _trigger8BitCityFx(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    // Nostalgic soft pixel crosswalk chime or distant arcade power-up ping
    const notes = Math.random() < 0.5 ? [72, 76] : [79, 84, 79];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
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
      env.gain.linearRampToValueAtTime(amt * 0.045, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(env); env.connect(lp);
      osc.start(t); osc.stop(t + 0.16);
    });
  }

  _triggerSoftCricket(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const car = ctx.createOscillator();
    car.type = 'sine';
    car.frequency.value = 3950 + Math.random() * 380;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4600;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.8;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    const vol = amt * 0.05;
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
    bp.frequency.value = 2200 + Math.random() * 1400;
    const env = ctx.createGain();
    env.gain.setValueAtTime(amt * (0.04 + Math.random() * 0.08), now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.006);
    src.connect(bp); bp.connect(env); env.connect(dest);
    src.start(now); src.stop(now + 0.01);
  }

  _triggerRailClack(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    [0, 0.165].forEach((off, idx) => {
      const t = now + off;
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = idx === 0 ? 210 : 175;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amt * (idx === 0 ? 0.3 : 0.22), t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      src.connect(lp); lp.connect(env); env.connect(dest);
      src.start(t); src.stop(t + 0.06);
    });
  }

  _triggerClockTick(dest, amt, tock) {
    const ctx = this.ctx, now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(tock ? 410 : 530, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.014);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    const env = ctx.createGain();
    env.gain.setValueAtTime(amt * 0.16, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(lp); lp.connect(env); env.connect(dest);
    osc.start(now); osc.stop(now + 0.028);
  }

  _triggerThunder(dest, amt) {
    const ctx = this.ctx, now = ctx.currentTime;
    const dur = 5.4 + Math.random() * 3.4;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.brown;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160 + Math.random() * 50, now);
    lp.frequency.exponentialRampToValueAtTime(52, now + dur);
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.55;
    const env = ctx.createGain();
    const pk = amt * 0.62;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(pk, now + 0.42);
    env.gain.exponentialRampToValueAtTime(pk * 0.45, now + 1.5);
    env.gain.exponentialRampToValueAtTime(pk * 0.65, now + 2.2);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(lp); lp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now, Math.random() * 6); src.stop(now + dur + 0.1);
  }

  // ==========================================================================
  // GLOBAL UTC-SYNCED GENERATIVE MUSIC SCHEDULER
  // ==========================================================================
  _getBarDuration(music) {
    if (!music) return 4.0;
    const { style, drift } = music;
    if (style === 'lofi') {
      const bpm = drift === 'MED' ? 74 : drift === 'STILL' ? 56 : 64;
      return (60 / bpm) * 4;
    }
    if (style === 'chiptune') {
      const bpm = drift === 'MED' ? 92 : drift === 'STILL' ? 60 : 72;
      return (60 / bpm) * 4;
    }
    if (style === 'guitar' || style === 'lute') {
      const bpm = drift === 'MED' ? 84 : drift === 'STILL' ? 56 : 68;
      return (60 / bpm) * 4;
    }
    if (style === 'piano') {
      return drift === 'MED' ? 3.2 : drift === 'STILL' ? 5.6 : 4.2;
    }
    if (style === 'worship') {
      return drift === 'MED' ? 5.4 : drift === 'STILL' ? 8.4 : 6.8;
    }
    return drift === 'MED' ? 6.0 : drift === 'STILL' ? 9.0 : 7.4;
  }

  getEstimatedBpm(station = this.currentStation) {
    const m = station?.music;
    if (!m) return 0;
    if (m.drift === 'STILL' && (m.style === 'pads' || m.style === 'worship')) return 0;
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
    if (this.schedulerInterval) return;
    this.schedulerInterval = setInterval(() => this._schedulerTick(), 55);
    this._schedulerTick();
  }

  _stopScheduler() {
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
  }

  _schedulerTick() {
    if (!this.ctx || !this.isPlaying || !this.currentStation || !this.currentStation.music) {
      return;
    }
    const stn = this.currentStation;
    const m = stn.music;
    const utcNow = Date.now() / 1000;
    const audioNow = this.ctx.currentTime;
    const lookahead = 0.22;

    const barDur = this._getBarDuration(m);
    const curBar = Math.floor(utcNow / barDur);

    // If we just tuned in mid-bar, immediately trigger the current bar cleanly if not scheduled yet
    if (this.lastScheduledBar === -1) {
      this.lastScheduledBar = curBar;
      this._scheduleBar(audioNow + 0.06, stn, curBar, barDur);
    }

    // Schedule upcoming global UTC bar boundaries precisely
    const nextBar = curBar + 1;
    const nextBarUtc = nextBar * barDur;
    const deltaSec = nextBarUtc - utcNow;
    if (deltaSec <= lookahead && this.lastScheduledBar < nextBar) {
      this.lastScheduledBar = nextBar;
      this._scheduleBar(audioNow + Math.max(0.02, deltaSec), stn, nextBar, barDur);
    }

    // Schedule synchronized Lo-Fi / Chiptune eighth-note beat grid on global UTC clock
    if ((m.style === 'lofi' || m.style === 'chiptune') && m.drift !== 'STILL') {
      const eighthDur = barDur / 8;
      const curBeat = Math.floor(utcNow / eighthDur);
      const nextBeat = curBeat + 1;
      const beatDelta = nextBeat * eighthDur - utcNow;
      if (beatDelta <= lookahead && this.lastScheduledBeat < nextBeat) {
        this.lastScheduledBeat = nextBeat;
        const step = ((nextBeat % 8) + 8) % 8;
        const swingOff = (m.style === 'lofi' && step % 2 === 1) ? eighthDur * 0.06 : 0;
        if (m.style === 'lofi') this._scheduleLofiBeat(audioNow + Math.max(0.01, beatDelta) + swingOff, step, m.level);
        else this._scheduleChipBeat(audioNow + Math.max(0.01, beatDelta), step, m.level);
      }
    }
  }

  _scheduleBar(time, stn, barIdx, barDur) {
    const m = stn.music;
    const root = KEY_ROOT_MIDI[m.key] || 50;
    const isMin = m.mode === 'min';
    const rng = seededRng(hashSeed(stn.num, barIdx, 17));
    const gainScale = m.level || 0.6;

    if (m.style === 'guitar') {
      // Cozy fingerstyle acoustic campfire guitar
      const prog = isMin
        ? [[0, 3, 7, 12, 15], [8, 12, 15, 20, 24], [3, 7, 10, 15, 19], [7, 10, 14, 19, 22]]
        : [[0, 4, 7, 12, 16], [7, 11, 14, 19, 23], [9, 12, 16, 21, 24], [5, 9, 12, 17, 21]];
      const chord = prog[barIdx % prog.length];
      this._playAcousticGuitarBar(time, root, chord, barDur, gainScale, rng);
      return;
    }

    if (m.style === 'lute') {
      // RPG medieval / highland plucked harp-lute
      const prog = isMin
        ? [[0, 7, 12, 15, 19], [10, 14, 17, 22, 26], [8, 12, 15, 20, 24], [7, 10, 14, 19, 22]]
        : [[0, 7, 12, 16, 19], [5, 9, 12, 17, 21], [7, 11, 14, 19, 23], [0, 7, 14, 16, 21]];
      const chord = prog[barIdx % prog.length];
      this._playLuteBar(time, root, chord, barDur, gainScale, rng);
      return;
    }

    if (m.style === 'chiptune') {
      const prog = isMin
        ? [[0, 3, 7, 12], [8, 12, 15, 20], [3, 7, 10, 15], [10, 14, 17, 22]]
        : [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 16]];
      const chord = prog[barIdx % prog.length];
      this._playChiptuneBar(time, root, chord, barDur, m.drift, isMin, gainScale, rng);
      return;
    }

    if (m.style === 'lofi') {
      const prog = isMin
        ? [[0, 3, 7, 10, 14], [5, 8, 12, 15, 19], [8, 12, 15, 19, 22], [7, 10, 14, 17, 22]]
        : [[0, 4, 7, 11, 14], [9, 12, 16, 19, 23], [2, 5, 9, 12, 16], [7, 12, 14, 17, 21]];
      const chord = prog[barIdx % prog.length];
      this._playLofiRhodes(time, root, chord, barDur * 1.04, gainScale, rng);
      return;
    }

    if (m.style === 'worship') {
      const prog = [
        [5, 9, 12, 16, 19],
        [0, 7, 12, 14, 16],
        [7, 11, 14, 19, 23],
        [9, 12, 16, 19, 21]
      ];
      const chord = prog[barIdx % prog.length];
      this._playWorshipPad(time, root, chord, barDur * 1.28, gainScale);
      return;
    }

    if (m.style === 'pads') {
      const voicings = isMin
        ? [[0, 7, 12, 15], [8, 12, 19, 24], [5, 12, 15, 19], [7, 14, 19, 22]]
        : [[0, 7, 14, 19], [0, 7, 12, 16], [5, 12, 14, 19], [9, 16, 19, 26]];
      const chord = voicings[barIdx % voicings.length];
      this._playAmbientDrone(time, root - 12, chord, barDur * 1.38, gainScale);
      return;
    }

    // PIANO: Deterministic sparse felt-piano notes inside this bar
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    const notesInBar = m.drift === 'MED' ? 4 : m.drift === 'STILL' ? 2 : 3;
    const step = barDur / notesInBar;
    for (let i = 0; i < notesInBar; i++) {
      if (i > 0 && rng() < 0.22) continue;
      const t = time + i * step + rng() * 0.04;
      const oct = rng() < 0.25 ? 24 : 12;
      const deg = scale[Math.floor(rng() * scale.length)];
      this._playFeltPianoNote(t, root + oct + deg, (0.24 + rng() * 0.12) * gainScale);
      if (i === 0 || rng() < 0.35) {
        const bassDeg = rng() < 0.65 ? 0 : 7;
        this._playFeltPianoNote(t + 0.04, root + bassDeg, 0.16 * gainScale);
      }
    }
  }

  // --------------------------------------------------------------------------
  // PROCEDURAL INSTRUMENT SYNTHESIZERS
  // --------------------------------------------------------------------------
  _playAcousticGuitarBar(time, root, chord, barDur, gainScale, rng) {
    const ctx = this.ctx;
    // Wooden acoustic guitar body formant filter
    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 185;
    body.Q.value = 1.4;
    body.gain.value = 4.5;
    body.connect(this.musicBus);
    body.connect(this.reverbSend);

    // Warm Travis-picking pattern (8 eighth-notes per bar)
    const patterns = [
      [0, 2, 3, 1, 4, 2, 3, 1],
      [0, 1, 2, 4, 3, 2, 1, 3],
      [0, 3, 2, 4, 1, 3, 2, 4]
    ];
    const pat = patterns[Math.floor(rng() * patterns.length)];
    const eighth = barDur / 8;

    pat.forEach((ci, step) => {
      if (step > 0 && rng() < 0.1) return;
      const t = time + step * eighth + (rng() - 0.5) * 0.012;
      const midi = root + chord[ci % chord.length];
      const freq = midiToFreq(midi);
      const dur = 1.65;

      // Plucked string: blended triangle + soft sawtooth through fast-decaying LP filter
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'triangle';
      oscB.type = 'sawtooth';
      oscA.frequency.value = freq;
      oscB.frequency.value = freq;
      oscB.detune.value = 2.5;

      const mixB = ctx.createGain();
      mixB.gain.value = 0.28;

      const pluckLP = ctx.createBiquadFilter();
      pluckLP.type = 'lowpass';
      pluckLP.frequency.setValueAtTime(Math.min(3200, freq * 6.5), t);
      pluckLP.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.45), t + 0.55);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (ci - 2) * 0.14;

      const env = ctx.createGain();
      const vel = (step === 0 ? 0.26 : 0.17 + rng() * 0.05) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel, t + 0.009);
      env.gain.exponentialRampToValueAtTime(vel * 0.36, t + 0.38);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      oscA.connect(pluckLP);
      oscB.connect(mixB);
      mixB.connect(pluckLP);
      pluckLP.connect(pan);
      pan.connect(env);
      env.connect(body);

      oscA.start(t); oscB.start(t);
      oscA.stop(t + dur + 0.05); oscB.stop(t + dur + 0.05);
    });
  }

  _playLuteBar(time, root, chord, barDur, gainScale, rng) {
    const ctx = this.ctx;
    const steps = 6;
    const stepDur = barDur / steps;
    for (let i = 0; i < steps; i++) {
      if (i > 0 && rng() < 0.2) continue;
      const t = time + i * stepDur;
      const semi = chord[(i + (rng() < 0.3 ? 1 : 0)) % chord.length];
      const freq = midiToFreq(root + semi + (i % 3 === 2 ? 12 : 0));
      const dur = 1.9;

      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse25);
      osc.frequency.value = freq;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(2600, freq * 4.5), t);
      lp.frequency.exponentialRampToValueAtTime(420, t + 0.65);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (rng() * 2 - 1) * 0.4;

      const env = ctx.createGain();
      const vel = (i === 0 ? 0.17 : 0.12) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus);
      env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + dur + 0.05);
    }
  }

  _playChiptuneBar(time, root, intervals, barDur, drift, isMin, gainScale, rng) {
    const ctx = this.ctx;
    const chipBus = ctx.createBiquadFilter();
    chipBus.type = 'lowpass';
    chipBus.frequency.value = 3800;
    chipBus.connect(this.musicBus);
    chipBus.connect(this.delaySend);

    // 1. NES Triangle Bassline
    const bassNotes = drift === 'STILL' ? [0] : [0, 0, 7, 0];
    const bassStep = barDur / bassNotes.length;
    bassNotes.forEach((off, idx) => {
      const t = time + idx * bassStep;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(root - 12 + intervals[0] + off);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.24 * gainScale, t + 0.012);
      env.gain.setValueAtTime(0.2 * gainScale, t + bassStep * 0.72);
      env.gain.exponentialRampToValueAtTime(0.0001, t + bassStep * 0.96);
      osc.connect(env); env.connect(chipBus);
      osc.start(t); osc.stop(t + bassStep);
    });

    // 2. 25% Duty Pulse Chiptune Arpeggio
    const arpSteps = drift === 'STILL' ? 4 : drift === 'SLOW' ? 8 : 16;
    const stepDur = barDur / arpSteps;
    for (let i = 0; i < arpSteps; i++) {
      const t = time + i * stepDur;
      const semi = intervals[i % intervals.length];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse25);
      osc.frequency.value = midiToFreq(root + semi + (i % 8 >= 4 ? 12 : 0));
      const pan = ctx.createStereoPanner();
      pan.pan.value = i % 2 === 0 ? -0.32 : 0.32;
      const env = ctx.createGain();
      const peak = (drift === 'STILL' ? 0.095 : 0.105) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + (drift === 'STILL' ? 0.08 : 0.008));
      env.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * (drift === 'STILL' ? 1.15 : 0.85));
      osc.connect(pan); pan.connect(env); env.connect(chipBus);
      if (drift === 'STILL') env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + stepDur * 1.2 + 0.04);
    }

    // 3. 12.5% Duty Pulse Pentatonic Lead
    const scale = isMin ? PENTA_MIN : PENTA_MAJ;
    const leadCount = drift === 'STILL' ? 2 : drift === 'SLOW' ? 3 : 4;
    const leadStep = barDur / leadCount;
    for (let i = 0; i < leadCount; i++) {
      if (rng() < 0.26) continue;
      const t = time + i * leadStep;
      const deg = scale[Math.floor(rng() * scale.length)];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse125);
      osc.frequency.value = midiToFreq(root + 24 + deg);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.085 * gainScale, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + leadStep * 0.78);
      osc.connect(env); env.connect(chipBus); env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + leadStep * 0.85);
    }
  }

  _scheduleChipBeat(time, step, gainScale) {
    const ctx = this.ctx;
    if (step === 0 || step === 4) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.075);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.2 * gainScale, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
      osc.connect(env); env.connect(this.musicBus);
      osc.start(time); osc.stop(time + 0.1);
    }
    if (step === 2 || step === 6) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.0;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.06 * gainScale, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);
      src.connect(bp); bp.connect(env); env.connect(this.musicBus);
      src.start(time); src.stop(time + 0.048);
    } else if (step % 2 === 1) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 5400;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.02 * gainScale, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.016);
      src.connect(hp); hp.connect(env); env.connect(this.musicBus);
      src.start(time); src.stop(time + 0.02);
    }
  }

  _playLofiRhodes(time, root, intervals, dur, gainScale, rng) {
    const ctx = this.ctx;
    intervals.forEach((semi, idx) => {
      const t = time + idx * 0.028;
      const freq = midiToFreq(root + semi);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (rng() - 0.5) * 8;

      const tine = ctx.createOscillator();
      tine.type = 'triangle';
      tine.frequency.value = freq * 2;
      const tG = ctx.createGain();
      tG.gain.setValueAtTime(0.075 * gainScale, t);
      tG.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);

      const env = ctx.createGain();
      const peak = (idx === 0 ? 0.2 : 0.12) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.022);
      env.gain.exponentialRampToValueAtTime(peak * 0.45, t + dur * 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(env); tine.connect(tG); tG.connect(env); env.connect(this.wobbleSend);
      osc.start(t); tine.start(t);
      osc.stop(t + dur + 0.08); tine.stop(t + 0.58);
    });
  }

  _scheduleLofiBeat(time, step, gainScale) {
    const ctx = this.ctx;
    if (step === 0 || step === 5) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(96, time);
      osc.frequency.exponentialRampToValueAtTime(44, time + 0.11);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.26 * gainScale, time + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
      osc.connect(env); env.connect(this.musicBus);
      osc.start(time); osc.stop(time + 0.18);
    }
    if (step === 2 || step === 6) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.1;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.08 * gainScale, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
      src.connect(bp); bp.connect(env); env.connect(this.musicBus); env.connect(this.reverbSend);
      src.start(time); src.stop(time + 0.06);
    }
    if (step % 2 === 1) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 4800;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.022 * gainScale, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.022);
      src.connect(hp); hp.connect(env); env.connect(this.musicBus);
      src.start(time); src.stop(time + 0.028);
    }
  }

  _playWorshipPad(time, root, intervals, dur, gainScale) {
    const ctx = this.ctx;
    const bus = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, time);
    lp.frequency.linearRampToValueAtTime(1850, time + dur * 0.45);
    lp.frequency.linearRampToValueAtTime(580, time + dur);

    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.24 * gainScale, time + dur * 0.34);
    bus.gain.setValueAtTime(0.24 * gainScale, time + dur * 0.62);
    bus.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    bus.connect(lp); lp.connect(this.musicBus); lp.connect(this.reverbSend);

    intervals.forEach((semi, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.value = midiToFreq(root + semi);
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * (4 + idx * 1.5);
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.28 : 0.14;
      osc.connect(g); g.connect(bus);
      osc.start(time); osc.stop(time + dur + 0.1);
    });

    const sh = ctx.createOscillator();
    sh.type = 'sine';
    sh.frequency.value = midiToFreq(root + intervals[intervals.length - 1] + 12);
    const sEnv = ctx.createGain();
    sEnv.gain.setValueAtTime(0.0001, time + dur * 0.15);
    sEnv.gain.linearRampToValueAtTime(0.06 * gainScale, time + dur * 0.55);
    sEnv.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    sh.connect(sEnv); sEnv.connect(this.reverbSend);
    sh.start(time + dur * 0.1); sh.stop(time + dur + 0.1);
  }

  _playAmbientDrone(time, root, intervals, dur, gainScale) {
    const ctx = this.ctx;
    intervals.forEach((semi, idx) => {
      const freq = midiToFreq(root + semi);
      const a = ctx.createOscillator();
      const b = ctx.createOscillator();
      a.type = 'triangle'; b.type = 'sine';
      a.frequency.value = freq; b.frequency.value = freq * 1.003;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(320, time);
      lp.frequency.linearRampToValueAtTime(1320, time + dur * 0.5);
      lp.frequency.linearRampToValueAtTime(360, time + dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (idx % 2 === 0 ? -0.45 : 0.45) * (0.4 + idx * 0.15);

      const env = ctx.createGain();
      const pk = (idx === 0 ? 0.16 : 0.095) * gainScale;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(pk, time + dur * 0.38);
      env.gain.linearRampToValueAtTime(pk * 0.85, time + dur * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      a.connect(lp); b.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.reverbSend);
      a.start(time); b.start(time);
      a.stop(time + dur + 0.15); b.stop(time + dur + 0.15);
    });
  }

  _playFeltPianoNote(time, midi, vel) {
    const ctx = this.ctx;
    const freq = midiToFreq(midi);
    const dur = 3.5;

    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.value = freq;

    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 2;
    const h2 = ctx.createGain();
    h2.gain.setValueAtTime(0.2, time);
    h2.gain.exponentialRampToValueAtTime(0.001, time + 1.0);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3100, freq * 4.2), time);
    lp.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.35), time + 1.7);

    const pan = ctx.createStereoPanner();
    pan.pan.value = clamp(((midi - 60) / 24) * 0.55, -0.6, 0.6);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.018);
    env.gain.exponentialRampToValueAtTime(vel * 0.32, time + 0.85);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    o1.connect(lp); o2.connect(h2); h2.connect(lp);
    lp.connect(pan); pan.connect(env);
    env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
    o1.start(time); o2.start(time);
    o1.stop(time + dur + 0.1); o2.stop(time + dur + 0.1);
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
    if (type === 'pill') {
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
