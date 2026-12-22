// ============================================================================
// AETHER-01 // 100% PROCEDURAL WEB AUDIO ENGINE
// Zero external audio files, zero MP3 loops, zero API keys.
// ============================================================================

const KEY_ROOT_MIDI = {
  C: 48, // C3
  D: 50, // D3
  F: 53, // F3
  G: 55, // G3
  A: 57  // A3
};

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const PENTATONIC = [0, 2, 4, 7, 9];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// Logarithmic filter cutoff mapping: 0..100 -> 220Hz..18000Hz
export function filterPercentToHz(pct) {
  const norm = clamp(pct / 100, 0, 1);
  return 220 * Math.pow(18000 / 220, norm);
}

export function formatHz(hz) {
  if (hz >= 1000) {
    return `${(hz / 1000).toFixed(1)}K`;
  }
  return `${Math.round(hz)}HZ`;
}

// ============================================================================
// NOISE & IMPULSE RESPONSE BUFFER GENERATORS
// ============================================================================
function crossfadeLoopEdges(data, fadeSamples) {
  const len = data.length;
  const f = Math.min(fadeSamples, Math.floor(len / 8));
  for (let i = 0; i < f; i++) {
    const t = i / f;
    // Equal-power-ish cosine crossfade from tail into head
    const fadeIn = 0.5 - 0.5 * Math.cos(Math.PI * t);
    const fadeOut = 1 - fadeIn;
    data[i] = data[i] * fadeIn + data[len - f + i] * fadeOut;
  }
}

function generateNoiseBuffers(ctx) {
  const sr = ctx.sampleRate;
  const fadeSamples = Math.floor(sr * 0.12);

  // 1. White Noise (7s stereo uncorrelated)
  const whiteLen = sr * 7;
  const white = ctx.createBuffer(2, whiteLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const out = white.getChannelData(ch);
    for (let i = 0; i < whiteLen; i++) {
      out[i] = (Math.random() * 2 - 1) * 0.45;
    }
    crossfadeLoopEdges(out, fadeSamples);
  }

  // 2. Pink Noise — Paul Kellet's refined 7-stage filter (11s stereo)
  const pinkLen = sr * 11;
  const pink = ctx.createBuffer(2, pinkLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const out = pink.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    // Warm up filter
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
    for (let i = 0; i < pinkLen; i++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.96900 * b2 + wn * 0.1538520;
      b3 = 0.86650 * b3 + wn * 0.3104856;
      b4 = 0.55000 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.095;
      b6 = wn * 0.115926;
      out[i] = clamp(sample, -0.95, 0.95);
    }
    crossfadeLoopEdges(out, fadeSamples);
  }

  // 3. Brown Noise — Leaky Integrator (13s stereo)
  const brownLen = sr * 13;
  const brown = ctx.createBuffer(2, brownLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const out = brown.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < brownLen; i++) {
      const wn = Math.random() * 2 - 1;
      last = (last + 0.02 * wn) / 1.02;
      out[i] = clamp(last * 3.1, -0.95, 0.95);
    }
    crossfadeLoopEdges(out, fadeSamples);
  }

  // 4. Short impulse noise burst (60ms mono) for droplets/crackles/clicks
  const impLen = Math.floor(sr * 0.06);
  const impulse = ctx.createBuffer(1, impLen, sr);
  const impData = impulse.getChannelData(0);
  for (let i = 0; i < impLen; i++) {
    impData[i] = Math.random() * 2 - 1;
  }

  return { white, pink, brown, impulse };
}

// Synthesize algorithmic lush stereo cathedral reverb impulse response
function generateReverbIR(ctx, duration = 4.2, decay = 3.1) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * duration);
  const ir = ctx.createBuffer(2, len, sr);
  const attackSamples = Math.floor(sr * 0.032);

  for (let ch = 0; ch < 2; ch++) {
    const out = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const wn = Math.random() * 2 - 1;
      // Progressive high-frequency air damping over tail
      const damp = 0.18 + 0.72 * (1 - t);
      lp = lp + damp * (wn - lp);
      const env = Math.pow(1 - t, decay);
      const bloom = i < attackSamples ? i / attackSamples : 1;
      out[i] = lp * env * bloom * 0.68;
    }
  }
  return ir;
}

// Synthesize authentic 8-bit Game Boy / NES pulse wave with custom duty cycle (0.125, 0.25)
function createPulseWave(ctx, duty = 0.25, harmonics = 28) {
  const real = new Float32Array(harmonics);
  const imag = new Float32Array(harmonics);
  for (let n = 1; n < harmonics; n++) {
    imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

// ============================================================================
// MAIN AUDIO ENGINE CLASS
// ============================================================================
export class AetherAudioEngine {
  constructor() {
    this.ctx = null;
    this.buffers = null;
    this.isInitialized = false;
    this.isPlaying = false;
    this.uiClicksEnabled = true;
    this.quality = 'studio'; // 'studio' | 'eco'

    // Master nodes
    this.ambientBus = null;
    this.musicBus = null;
    this.musicGain = null;
    this.masterFilter = null;
    this.masterComp = null;
    this.sleepFadeGain = null;
    this.transportGain = null;
    this.analyser = null;

    // Music FX buses
    this.reverbNode = null;
    this.reverbSend = null;
    this.delayL = null;
    this.delayR = null;
    this.delaySend = null;
    this.wobbleSend = null;
    this.wobbleDelay = null;
    this.wobbleLfo = null;

    // Channel registry: each holds { gainNode, activeNodes[], timers[], mode, level, muted }
    this.channels = {
      noise:  { gain: null, nodes: [], timers: [], mode: 'brown',   level: 0.34, muted: false },
      rain:   { gain: null, nodes: [], timers: [], mode: 'drizzle', level: 0.62, muted: false },
      nature: { gain: null, nodes: [], timers: [], mode: 'forest',  level: 0.24, muted: false },
      hearth: { gain: null, nodes: [], timers: [], mode: 'vinyl',   level: 0.18, muted: true }
    };

    // Music engine state
    this.music = {
      enabled: true,
      bank: 'pads',
      level: 0.48,
      key: 'D',
      drift: 'SLOW'
    };

    this.filterPercent = 66;

    // Lookahead scheduler state
    this.schedulerInterval = null;
    this.nextEventTime = 0;
    this.nextBeatTime = 0;
    this.chordStep = 0;
    this.beatStep = 0;
    this.activeMusicVoices = new Set();

    // Separate tiny AudioContext-safe UI click bus (routed straight to destination so clicks work even when paused!)
    this.uiGain = null;
  }

  ensureContext() {
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx({ latencyHint: 'playback' });
    this.buffers = generateNoiseBuffers(this.ctx);
    this.pulse25 = createPulseWave(this.ctx, 0.25);
    this.pulse125 = createPulseWave(this.ctx, 0.125);

    // Master chain
    this.ambientBus = this.ctx.createGain();
    this.ambientBus.gain.value = 0.88;

    this.musicBus = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.music.enabled ? this.music.level * 0.72 : 0;

    this.masterFilter = this.ctx.createBiquadFilter();
    this.masterFilter.type = 'lowpass';
    this.masterFilter.frequency.value = filterPercentToHz(this.filterPercent);
    this.masterFilter.Q.value = 0.7;

    this.masterComp = this.ctx.createDynamicsCompressor();
    this.masterComp.threshold.value = -14;
    this.masterComp.knee.value = 18;
    this.masterComp.ratio.value = 3.2;
    this.masterComp.attack.value = 0.015;
    this.masterComp.release.value = 0.25;

    this.sleepFadeGain = this.ctx.createGain();
    this.sleepFadeGain.gain.value = 1.0;

    this.transportGain = this.ctx.createGain();
    this.transportGain.gain.value = 0.0001;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.82;

    // UI tactile click bus (bypasses transport mute so hardware clicks work in standby)
    this.uiGain = this.ctx.createGain();
    this.uiGain.gain.value = 0.26;
    this.uiGain.connect(this.ctx.destination);

    // Connect master chain
    this.ambientBus.connect(this.masterFilter);
    this.musicBus.connect(this.musicGain);
    this.musicGain.connect(this.masterFilter);

    this.masterFilter.connect(this.masterComp);
    this.masterComp.connect(this.sleepFadeGain);
    this.sleepFadeGain.connect(this.transportGain);
    this.transportGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // Initialize Algorithmic FX buses for generative music
    this._setupMusicFX();

    // Initialize 4 channel gains and build their initial graphs
    for (const chName of Object.keys(this.channels)) {
      const ch = this.channels[chName];
      ch.gain = this.ctx.createGain();
      ch.gain.gain.value = ch.muted ? 0 : ch.level;
      ch.gain.connect(this.ambientBus);
      this._buildChannelGraph(chName);
    }

    this.isInitialized = true;
    return this.ctx;
  }

  _setupMusicFX() {
    const ctx = this.ctx;

    // 1. Algorithmic Stereo Convolver Reverb
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 1.0;

    this.reverbNode = ctx.createConvolver();
    const irDur = this.quality === 'eco' ? 2.4 : 4.3;
    this.reverbNode.buffer = generateReverbIR(ctx, irDur, 3.0);

    const reverbLP = ctx.createBiquadFilter();
    reverbLP.type = 'lowpass';
    reverbLP.frequency.value = 4600;

    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.65;

    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(reverbLP);
    reverbLP.connect(reverbWet);
    reverbWet.connect(this.musicBus);

    // 2. Algorithmic Stereo Cross-Delay (for PIANO & WORSHIP)
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 1.0;

    this.delayL = ctx.createDelay(1.2);
    this.delayR = ctx.createDelay(1.2);
    this.delayL.delayTime.value = 0.375;
    this.delayR.delayTime.value = 0.52;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.38;
    fbR.gain.value = 0.36;

    const dFilter = ctx.createBiquadFilter();
    dFilter.type = 'lowpass';
    dFilter.frequency.value = 2100;

    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    panL.pan.value = -0.58;
    panR.pan.value = 0.58;

    const delayOut = ctx.createGain();
    delayOut.gain.value = 0.48;

    this.delaySend.connect(this.delayL);
    this.delaySend.connect(this.delayR);

    this.delayL.connect(dFilter);
    this.delayR.connect(dFilter);
    dFilter.connect(fbL);
    dFilter.connect(fbR);
    fbL.connect(this.delayR);
    fbR.connect(this.delayL);

    this.delayL.connect(panL);
    this.delayR.connect(panR);
    panL.connect(delayOut);
    panR.connect(delayOut);
    delayOut.connect(this.musicBus);
    delayOut.connect(this.reverbSend);

    // 3. Tape / Lo-Fi Wobble Modulated Delay Bus
    this.wobbleSend = ctx.createGain();
    this.wobbleSend.gain.value = 1.0;

    this.wobbleDelay = ctx.createDelay(0.08);
    this.wobbleDelay.delayTime.value = 0.015;

    this.wobbleLfo = ctx.createOscillator();
    this.wobbleLfo.type = 'triangle';
    this.wobbleLfo.frequency.value = 0.42;
    const wobbleDepth = ctx.createGain();
    wobbleDepth.gain.value = 0.0018;
    this.wobbleLfo.connect(wobbleDepth);
    wobbleDepth.connect(this.wobbleDelay.delayTime);
    this.wobbleLfo.start();

    const wobbleTone = ctx.createBiquadFilter();
    wobbleTone.type = 'lowpass';
    wobbleTone.frequency.value = 2600;

    this.wobbleSend.connect(this.wobbleDelay);
    this.wobbleDelay.connect(wobbleTone);
    wobbleTone.connect(this.musicBus);
    wobbleTone.connect(this.reverbSend);
  }

  setQuality(quality) {
    this.quality = quality === 'eco' ? 'eco' : 'studio';
    if (this.isInitialized && this.reverbNode && this.ctx) {
      const irDur = this.quality === 'eco' ? 2.4 : 4.3;
      this.reverbNode.buffer = generateReverbIR(this.ctx, irDur, 3.0);
    }
  }

  getSampleRateLabel() {
    if (this.quality === 'eco') return 'ECO DSP';
    const sr = this.ctx ? Math.round(this.ctx.sampleRate / 1000) : 48;
    return `${sr}KHZ`;
  }

  // ==========================================================================
  // TRANSPORT PLAY / PAUSE (SMOOTH 1.5s FADE-IN / FADE-OUT)
  // ==========================================================================
  async togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
    return this.isPlaying;
  }

  async play() {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const now = ctx.currentTime;
    this.isPlaying = true;

    // Ensure sleep fade gain is restored if previously faded out
    this.sleepFadeGain.gain.cancelScheduledValues(now);
    this.sleepFadeGain.gain.setValueAtTime(1.0, now);

    // Smooth 1.5s fade-in
    const g = this.transportGain.gain;
    g.cancelScheduledValues(now);
    const cur = Math.max(0.0001, g.value);
    g.setValueAtTime(cur, now);
    g.linearRampToValueAtTime(1.0, now + 1.5);

    this._startMusicScheduler();
  }

  pause() {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    this.isPlaying = false;

    const g = this.transportGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0.0001, now + 1.5);

    this._stopMusicScheduler();
  }

  // Called by sleep timer during final 60 seconds (ratio 1.0 -> 0.0)
  setSleepFadeRatio(ratio) {
    if (!this.ctx || !this.sleepFadeGain) return;
    const now = this.ctx.currentTime;
    const val = clamp(ratio, 0.0001, 1.0);
    this.sleepFadeGain.gain.setTargetAtTime(val, now, 0.15);
  }

  // ==========================================================================
  // MASTER FILTER / WARMTH DIAL
  // ==========================================================================
  setMasterFilter(percent) {
    this.filterPercent = clamp(percent, 0, 100);
    if (!this.ctx || !this.masterFilter) return;
    const hz = filterPercentToHz(this.filterPercent);
    const now = this.ctx.currentTime;
    this.masterFilter.frequency.setTargetAtTime(hz, now, 0.04);
    // Subtle warm analog resonance when turned down
    const q = 0.52 + (1 - this.filterPercent / 100) * 0.45;
    this.masterFilter.Q.setTargetAtTime(q, now, 0.05);
  }

  // ==========================================================================
  // 4-CHANNEL AMBIENT CONTROLS & PROCEDURAL SYNTHESIS GRAPHS
  // ==========================================================================
  setChannelLevel(chName, percent) {
    const ch = this.channels[chName];
    if (!ch) return;
    ch.level = clamp(percent / 100, 0, 1);
    if (this.ctx && ch.gain) {
      const target = ch.muted ? 0 : ch.level;
      ch.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.045);
    }
  }

  setChannelMute(chName, muted) {
    const ch = this.channels[chName];
    if (!ch) return;
    ch.muted = Boolean(muted);
    if (this.ctx && ch.gain) {
      const target = ch.muted ? 0 : ch.level;
      ch.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }
  }

  setChannelMode(chName, modeId) {
    const ch = this.channels[chName];
    if (!ch) return;
    if (ch.mode === modeId && ch.nodes.length > 0) return;
    ch.mode = modeId;
    if (this.isInitialized) {
      this._buildChannelGraph(chName);
    }
  }

  _clearChannelGraph(chName) {
    const ch = this.channels[chName];
    for (const id of ch.timers) {
      clearTimeout(id);
      clearInterval(id);
    }
    ch.timers = [];
    for (const node of ch.nodes) {
      try {
        if (typeof node.stop === 'function') node.stop();
      } catch (_) {}
      try {
        node.disconnect();
      } catch (_) {}
    }
    ch.nodes = [];
  }

  _loopNoise(ch, bufferKey, offsetSec = 0) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[bufferKey];
    src.loop = true;
    src.start(0, offsetSec % src.buffer.duration);
    ch.nodes.push(src);
    return src;
  }

  _addLfo(ch, freq, depth, targetParam, type = 'sine') {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = depth;
    osc.connect(g);
    g.connect(targetParam);
    osc.start();
    ch.nodes.push(osc, g);
    return osc;
  }

  _isChannelAudible(chName) {
    const ch = this.channels[chName];
    return this.isPlaying && ch && !ch.muted && ch.level > 0.01;
  }

  _buildChannelGraph(chName) {
    this._clearChannelGraph(chName);
    const ctx = this.ctx;
    const ch = this.channels[chName];
    const dest = ch.gain;
    const mode = ch.mode;

    // ------------------------------------------------------------------------
    // CHANNEL 1: NOISE (White / Pink / Brown / Fan Hum)
    // ------------------------------------------------------------------------
    if (chName === 'noise') {
      if (mode === 'white') {
        const src = this._loopNoise(ch, 'white', Math.random() * 5);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 9800;
        const shelf = ctx.createBiquadFilter();
        shelf.type = 'highshelf';
        shelf.frequency.value = 3500;
        shelf.gain.value = -4.5;
        const trim = ctx.createGain();
        trim.gain.value = 0.42;

        this._addLfo(ch, 0.061, 1600, lp.frequency);
        src.connect(lp);
        lp.connect(shelf);
        shelf.connect(trim);
        trim.connect(dest);
        ch.nodes.push(lp, shelf, trim);
      } else if (mode === 'pink') {
        const src = this._loopNoise(ch, 'pink', Math.random() * 7);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 5600;
        const low = ctx.createBiquadFilter();
        low.type = 'lowshelf';
        low.frequency.value = 200;
        low.gain.value = 2.5;
        const trim = ctx.createGain();
        trim.gain.value = 0.65;

        this._addLfo(ch, 0.047, 850, lp.frequency);
        src.connect(lp);
        lp.connect(low);
        low.connect(trim);
        trim.connect(dest);
        ch.nodes.push(lp, low, trim);
      } else if (mode === 'brown') {
        const src = this._loopNoise(ch, 'brown', Math.random() * 9);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 36;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 440;
        const trim = ctx.createGain();
        trim.gain.value = 0.92;

        this._addLfo(ch, 0.037, 115, lp.frequency);
        src.connect(hp);
        hp.connect(lp);
        lp.connect(trim);
        trim.connect(dest);
        ch.nodes.push(hp, lp, trim);
      } else if (mode === 'fan') {
        // Cozy box/studio fan airflow + dual harmonic motor hum + subtle blade flutter
        const air = this._loopNoise(ch, 'pink', 1.3);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 290;
        bp.Q.value = 0.7;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 920;

        const airGain = ctx.createGain();
        airGain.gain.value = 0.78;
        this._addLfo(ch, 13.8, 0.045, airGain.gain); // soft blade flutter

        air.connect(bp);
        bp.connect(lp);
        lp.connect(airGain);
        airGain.connect(dest);

        // Warm motor hum harmonics (59.5Hz & 119Hz)
        const hum1 = ctx.createOscillator();
        hum1.type = 'sine';
        hum1.frequency.value = 59.6;
        const hum2 = ctx.createOscillator();
        hum2.type = 'triangle';
        hum2.frequency.value = 119.2;

        const humLP = ctx.createBiquadFilter();
        humLP.type = 'lowpass';
        humLP.frequency.value = 190;
        const humGain = ctx.createGain();
        humGain.gain.value = 0.11;

        hum1.connect(humLP);
        hum2.connect(humLP);
        humLP.connect(humGain);
        humGain.connect(dest);
        hum1.start();
        hum2.start();

        ch.nodes.push(bp, lp, airGain, hum1, hum2, humLP, humGain);
      }
      return;
    }

    // ------------------------------------------------------------------------
    // CHANNEL 2: RAIN (Soft Drizzle / Heavy Downpour / Roof Tin / Distant Thunder)
    // ------------------------------------------------------------------------
    if (chName === 'rain') {
      const bed = this._loopNoise(ch, 'pink', 2.7);
      const hp = ctx.createBiquadFilter();
      const lp = ctx.createBiquadFilter();
      const bedGain = ctx.createGain();

      hp.type = 'highpass';
      lp.type = 'lowpass';

      if (mode === 'drizzle') {
        hp.frequency.value = 720;
        lp.frequency.value = 5400;
        bedGain.gain.value = 0.42;
        this._addLfo(ch, 0.075, 700, lp.frequency);
      } else if (mode === 'downpour') {
        hp.frequency.value = 220;
        lp.frequency.value = 7200;
        bedGain.gain.value = 0.76;
        this._addLfo(ch, 0.092, 1200, lp.frequency);
        // Add low splash wash
        const splash = this._loopNoise(ch, 'brown', 4.1);
        const sLP = ctx.createBiquadFilter();
        sLP.type = 'lowpass';
        sLP.frequency.value = 390;
        const sG = ctx.createGain();
        sG.gain.value = 0.38;
        splash.connect(sLP);
        sLP.connect(sG);
        sG.connect(dest);
        ch.nodes.push(sLP, sG);
      } else if (mode === 'rooftin') {
        hp.frequency.value = 520;
        lp.frequency.value = 3400;
        bedGain.gain.value = 0.36;
      } else if (mode === 'thunder') {
        hp.frequency.value = 360;
        lp.frequency.value = 5200;
        bedGain.gain.value = 0.56;
        this._addLfo(ch, 0.068, 900, lp.frequency);
      }

      bed.connect(hp);
      hp.connect(lp);
      lp.connect(bedGain);
      bedGain.connect(dest);
      ch.nodes.push(hp, lp, bedGain);

      // Stochastic Raindrop Micro-Envelope Generator
      const scheduleDroplet = () => {
        if (!this.isInitialized || ch.mode !== mode) return;
        const rateMs = mode === 'downpour' ? 28 + Math.random() * 55
                     : mode === 'rooftin'  ? 42 + Math.random() * 95
                     : 65 + Math.random() * 140;

        if (this._isChannelAudible('rain')) {
          this._triggerRaindrop(dest, mode);
        }
        const tid = setTimeout(scheduleDroplet, rateMs);
        ch.timers.push(tid);
      };
      scheduleDroplet();

      // Distant Thunder Scheduler (randomly every 18-55 seconds when active)
      if (mode === 'thunder') {
        let firstRoll = true;
        const scheduleThunder = () => {
          if (!this.isInitialized || ch.mode !== 'thunder') return;
          const waitMs = firstRoll
            ? (4500 + Math.random() * 4500)   // subtle preview roll soon after activation
            : (18000 + Math.random() * 37000); // 18s to 55s natural storm spacing
          firstRoll = false;
          const tid = setTimeout(() => {
            if (this._isChannelAudible('rain') && ch.mode === 'thunder') {
              this._triggerThunder(dest);
            }
            scheduleThunder();
          }, waitMs);
          ch.timers.push(tid);
        };
        scheduleThunder();
      }
      return;
    }

    // ------------------------------------------------------------------------
    // CHANNEL 3: NATURE (Night Forest / Pine Wind / Crickets / Ocean Surf)
    // ------------------------------------------------------------------------
    if (chName === 'nature') {
      if (mode === 'forest') {
        // Gentle nocturnal breeze + rustling canopy leaves
        const bed = this._loopNoise(ch, 'pink', 3.4);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1450;
        const bedG = ctx.createGain();
        bedG.gain.value = 0.28;
        this._addLfo(ch, 0.065, 380, lp.frequency);

        const rustle = this._loopNoise(ch, 'pink', 6.2);
        const rBP = ctx.createBiquadFilter();
        rBP.type = 'bandpass';
        rBP.frequency.value = 1700;
        rBP.Q.value = 1.8;
        const rG = ctx.createGain();
        rG.gain.value = 0.14;
        this._addLfo(ch, 0.11, 0.09, rG.gain);

        bed.connect(lp); lp.connect(bedG); bedG.connect(dest);
        rustle.connect(rBP); rBP.connect(rG); rG.connect(dest);
        ch.nodes.push(lp, bedG, rBP, rG);

        // Occasional distant soft nocturnal cricket whisper
        const scheduleForestLife = () => {
          if (!this.isInitialized || ch.mode !== 'forest') return;
          if (this._isChannelAudible('nature')) {
            this._triggerCricketPhrase(dest, 0.12);
          }
          const tid = setTimeout(scheduleForestLife, 2600 + Math.random() * 4400);
          ch.timers.push(tid);
        };
        scheduleForestLife();
      } else if (mode === 'wind') {
        // Pine Wind: dual incommensurate LFO resonant whistling bandpass filters
        const src1 = this._loopNoise(ch, 'pink', 0.9);
        const bp1 = ctx.createBiquadFilter();
        bp1.type = 'bandpass';
        bp1.frequency.value = 390;
        bp1.Q.value = 4.8;
        const g1 = ctx.createGain();
        g1.gain.value = 0.48;
        this._addLfo(ch, 0.067, 170, bp1.frequency);
        this._addLfo(ch, 0.093, 0.24, g1.gain);

        const bp2 = ctx.createBiquadFilter();
        bp2.type = 'bandpass';
        bp2.frequency.value = 820;
        bp2.Q.value = 5.6;
        const g2 = ctx.createGain();
        g2.gain.value = 0.26;
        this._addLfo(ch, 0.113, 280, bp2.frequency);
        this._addLfo(ch, 0.059, 0.15, g2.gain);

        const lowBed = ctx.createBiquadFilter();
        lowBed.type = 'lowpass';
        lowBed.frequency.value = 310;
        const lowG = ctx.createGain();
        lowG.gain.value = 0.34;

        src1.connect(bp1); bp1.connect(g1); g1.connect(dest);
        src1.connect(bp2); bp2.connect(g2); g2.connect(dest);
        src1.connect(lowBed); lowBed.connect(lowG); lowG.connect(dest);
        ch.nodes.push(bp1, g1, bp2, g2, lowBed, lowG);
      } else if (mode === 'crickets') {
        // Soft dusk air floor + biological amplitude-modulated cricket choir
        const floor = this._loopNoise(ch, 'pink', 5.1);
        const fLP = ctx.createBiquadFilter();
        fLP.type = 'lowpass';
        fLP.frequency.value = 950;
        const fG = ctx.createGain();
        fG.gain.value = 0.14;
        floor.connect(fLP); fLP.connect(fG); fG.connect(dest);
        ch.nodes.push(fLP, fG);

        const scheduleCricket = () => {
          if (!this.isInitialized || ch.mode !== 'crickets') return;
          if (this._isChannelAudible('nature')) {
            this._triggerCricketPhrase(dest, 0.28);
          }
          const tid = setTimeout(scheduleCricket, 950 + Math.random() * 1900);
          ch.timers.push(tid);
        };
        scheduleCricket();
      } else if (mode === 'surf') {
        // Ocean Surf: ultra-slow sinusoidal gain & filter swells (0.08 - 0.13 Hz)
        const waveSrc = this._loopNoise(ch, 'pink', 2.2);
        const waveLP = ctx.createBiquadFilter();
        waveLP.type = 'lowpass';
        waveLP.frequency.value = 1150;
        const waveG = ctx.createGain();
        waveG.gain.value = 0.44;

        // Primary wave roll (0.105 Hz ≈ 9.5s wave)
        this._addLfo(ch, 0.105, 860, waveLP.frequency);
        this._addLfo(ch, 0.105, 0.32, waveG.gain);

        // Deep undertow brown wash
        const under = this._loopNoise(ch, 'brown', 7.3);
        const uLP = ctx.createBiquadFilter();
        uLP.type = 'lowpass';
        uLP.frequency.value = 280;
        const uG = ctx.createGain();
        uG.gain.value = 0.46;
        this._addLfo(ch, 0.082, 0.18, uG.gain);

        // Frothy receding foam hiss
        const foamHP = ctx.createBiquadFilter();
        foamHP.type = 'highpass';
        foamHP.frequency.value = 1900;
        const foamG = ctx.createGain();
        foamG.gain.value = 0.12;
        this._addLfo(ch, 0.091, 0.095, foamG.gain);

        waveSrc.connect(waveLP); waveLP.connect(waveG); waveG.connect(dest);
        under.connect(uLP); uLP.connect(uG); uG.connect(dest);
        waveSrc.connect(foamHP); foamHP.connect(foamG); foamG.connect(dest);
        ch.nodes.push(waveLP, waveG, uLP, uG, foamHP, foamG);
      }
      return;
    }

    // ------------------------------------------------------------------------
    // CHANNEL 4: HEARTH (Crackling Fire / Vinyl Crackle / Train Cabin / Creek)
    // ------------------------------------------------------------------------
    if (chName === 'hearth') {
      if (mode === 'fire') {
        // Warm low-rumble brown noise hearth glow + flame flicker
        const rumble = this._loopNoise(ch, 'brown', 1.8);
        const rLP = ctx.createBiquadFilter();
        rLP.type = 'lowpass';
        rLP.frequency.value = 240;
        const rG = ctx.createGain();
        rG.gain.value = 0.65;
        this._addLfo(ch, 0.23, 0.14, rG.gain);
        this._addLfo(ch, 0.13, 75, rLP.frequency);

        const ember = this._loopNoise(ch, 'pink', 4.6);
        const eBP = ctx.createBiquadFilter();
        eBP.type = 'bandpass';
        eBP.frequency.value = 1100;
        eBP.Q.value = 0.8;
        const eG = ctx.createGain();
        eG.gain.value = 0.13;

        rumble.connect(rLP); rLP.connect(rG); rG.connect(dest);
        ember.connect(eBP); eBP.connect(eG); eG.connect(dest);
        ch.nodes.push(rLP, rG, eBP, eG);

        // Poisson-like stochastic fire crackle impulses
        const scheduleCrackle = () => {
          if (!this.isInitialized || ch.mode !== 'fire') return;
          // Exponential inter-arrival for authentic Poisson timing
          const waitMs = Math.max(35, -Math.log(1 - Math.random()) * 175);
          if (this._isChannelAudible('hearth')) {
            this._triggerFireCrackle(dest);
          }
          const tid = setTimeout(scheduleCrackle, waitMs);
          ch.timers.push(tid);
        };
        scheduleCrackle();
      } else if (mode === 'vinyl') {
        // Warm dusty analog floor + delicate 33rpm rumble + sparse dust ticks
        const dust = this._loopNoise(ch, 'pink', 8.2);
        const dLP = ctx.createBiquadFilter();
        dLP.type = 'lowpass';
        dLP.frequency.value = 2600;
        const dHP = ctx.createBiquadFilter();
        dHP.type = 'highpass';
        dHP.frequency.value = 180;
        const dG = ctx.createGain();
        dG.gain.value = 0.16;

        const rumble = this._loopNoise(ch, 'brown', 3.1);
        const rLP = ctx.createBiquadFilter();
        rLP.type = 'lowpass';
        rLP.frequency.value = 90;
        const rG = ctx.createGain();
        rG.gain.value = 0.24;

        dust.connect(dHP); dHP.connect(dLP); dLP.connect(dG); dG.connect(dest);
        rumble.connect(rLP); rLP.connect(rG); rG.connect(dest);
        ch.nodes.push(dLP, dHP, dG, rLP, rG);

        const schedulePop = () => {
          if (!this.isInitialized || ch.mode !== 'vinyl') return;
          const waitMs = Math.max(45, -Math.log(1 - Math.random()) * 210);
          if (this._isChannelAudible('hearth')) {
            this._triggerVinylTick(dest);
          }
          const tid = setTimeout(schedulePop, waitMs);
          ch.timers.push(tid);
        };
        schedulePop();
      } else if (mode === 'train') {
        // Cozy night-train cabin hum + rhythmic rail-joint "da-dum... da-dum"
        const cabin = this._loopNoise(ch, 'brown', 0.5);
        const cLP = ctx.createBiquadFilter();
        cLP.type = 'lowpass';
        cLP.frequency.value = 290;
        const cG = ctx.createGain();
        cG.gain.value = 0.72;
        this._addLfo(ch, 0.16, 45, cLP.frequency);

        const air = this._loopNoise(ch, 'pink', 5.5);
        const aLP = ctx.createBiquadFilter();
        aLP.type = 'lowpass';
        aLP.frequency.value = 720;
        const aG = ctx.createGain();
        aG.gain.value = 0.2;

        cabin.connect(cLP); cLP.connect(cG); cG.connect(dest);
        air.connect(aLP); aLP.connect(aG); aG.connect(dest);
        ch.nodes.push(cLP, cG, aLP, aG);

        const scheduleRailJoint = () => {
          if (!this.isInitialized || ch.mode !== 'train') return;
          if (this._isChannelAudible('hearth')) {
            this._triggerRailClack(dest);
          }
          const tid = setTimeout(scheduleRailJoint, 1380 + (Math.random() - 0.5) * 110);
          ch.timers.push(tid);
        };
        scheduleRailJoint();
      } else if (mode === 'creek') {
        // Babbling forest creek: 3 parallel bubbling resonant bandpass streams + water plinks
        const stream = this._loopNoise(ch, 'pink', 3.9);
        const bands = [
          { freq: 520,  q: 3.8, lfoF: 0.21, lfoD: 190, gain: 0.34, pan: -0.35 },
          { freq: 1120, q: 4.5, lfoF: 0.33, lfoD: 360, gain: 0.24, pan: 0.38 },
          { freq: 2250, q: 3.2, lfoF: 0.47, lfoD: 540, gain: 0.14, pan: 0.0 }
        ];
        for (const b of bands) {
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = b.freq;
          bp.Q.value = b.q;
          const pan = ctx.createStereoPanner();
          pan.pan.value = b.pan;
          const g = ctx.createGain();
          g.gain.value = b.gain;
          this._addLfo(ch, b.lfoF, b.lfoD, bp.frequency);
          stream.connect(bp); bp.connect(pan); pan.connect(g); g.connect(dest);
          ch.nodes.push(bp, pan, g);
        }

        const scheduleBubble = () => {
          if (!this.isInitialized || ch.mode !== 'creek') return;
          if (this._isChannelAudible('hearth')) {
            this._triggerWaterBubble(dest);
          }
          const tid = setTimeout(scheduleBubble, 90 + Math.random() * 260);
          ch.timers.push(tid);
        };
        scheduleBubble();
      }
    }
  }

  // --------------------------------------------------------------------------
  // STOCHASTIC MICRO-SOUND GENERATORS
  // --------------------------------------------------------------------------
  _triggerRaindrop(dest, mode) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.impulse;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    if (mode === 'rooftin') {
      const modes = [640, 1180, 1940, 2680];
      bp.frequency.value = modes[Math.floor(Math.random() * modes.length)] * (0.94 + Math.random() * 0.12);
      bp.Q.value = 7 + Math.random() * 6;
    } else {
      bp.frequency.value = 1600 + Math.random() * 3400;
      bp.Q.value = 2.8 + Math.random() * 3.5;
    }

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.85;

    const env = ctx.createGain();
    const peak = (mode === 'rooftin' ? 0.24 : 0.16) * (0.35 + Math.random() * 0.65);
    const dur = mode === 'rooftin' ? 0.042 : 0.022;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + 0.0025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  _triggerThunder(dest) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 5.2 + Math.random() * 3.8;

    const src = ctx.createBufferSource();
    src.buffer = this.buffers.brown;
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(175 + Math.random() * 65, now);
    lp.frequency.exponentialRampToValueAtTime(58, now + dur);

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.6;

    const env = ctx.createGain();
    const peak = 0.55 + Math.random() * 0.35;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + 0.35 + Math.random() * 0.4);
    // Multi-peak rolling secondary rumble
    env.gain.exponentialRampToValueAtTime(peak * 0.42, now + 1.4);
    env.gain.exponentialRampToValueAtTime(peak * 0.68, now + 2.1);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(lp); lp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now, Math.random() * 6);
    src.stop(now + dur + 0.1);
  }

  _triggerCricketPhrase(dest, maxVol) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const carrierFreq = 4150 + Math.random() * 480;
    const chirps = 3 + Math.floor(Math.random() * 3);

    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.value = carrierFreq;

    const amOsc = ctx.createOscillator();
    amOsc.type = 'sine';
    amOsc.frequency.value = 39 + Math.random() * 5;
    const amGain = ctx.createGain();
    amGain.gain.value = 0.45;

    const modBus = ctx.createGain();
    modBus.gain.value = 0.55;
    amOsc.connect(amGain);
    amGain.connect(modBus.gain);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.85;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);

    const vol = maxVol * (0.35 + Math.random() * 0.65) * 0.18;
    let t = now + 0.02;
    for (let i = 0; i < chirps; i++) {
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vol, t + 0.015);
      env.gain.linearRampToValueAtTime(vol * 0.85, t + 0.085);
      env.gain.linearRampToValueAtTime(0.0001, t + 0.115);
      t += 0.155;
    }

    carrier.connect(modBus);
    modBus.connect(lp);
    lp.connect(pan);
    pan.connect(env);
    env.connect(dest);

    carrier.start(now);
    amOsc.start(now);
    carrier.stop(t + 0.05);
    amOsc.stop(t + 0.05);
  }

  _triggerFireCrackle(dest) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.impulse;

    const isPop = Math.random() < 0.25;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isPop ? 900 + Math.random() * 1400 : 2400 + Math.random() * 3400;
    bp.Q.value = isPop ? 2.2 : 1.4;

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.65;

    const env = ctx.createGain();
    const peak = (isPop ? 0.45 : 0.22) * (0.35 + Math.random() * 0.65);
    const dur = isPop ? 0.028 : 0.012;
    env.gain.setValueAtTime(peak, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp); bp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  _triggerVinylTick(dest) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.impulse;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600 + Math.random() * 2800;

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.45;

    const env = ctx.createGain();
    const peak = 0.06 + Math.random() * 0.13;
    const dur = 0.004 + Math.random() * 0.006;
    env.gain.setValueAtTime(peak, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(hp); hp.connect(pan); pan.connect(env); env.connect(dest);
    src.start(now);
    src.stop(now + dur + 0.005);
  }

  _triggerRailClack(dest) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Authentic paired damped thud: "da-dum"
    [0, 0.165].forEach((offset, idx) => {
      const t = now + offset;
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = idx === 0 ? 220 : 185;

      const env = ctx.createGain();
      const peak = idx === 0 ? 0.32 : 0.24;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

      src.connect(lp); lp.connect(env); env.connect(dest);
      src.start(t);
      src.stop(t + 0.06);
    });
  }

  _triggerWaterBubble(dest) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const base = 420 + Math.random() * 620;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.75, now + 0.024);

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.7;

    const env = ctx.createGain();
    const peak = 0.03 + Math.random() * 0.045;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(pan); pan.connect(env); env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  // ==========================================================================
  // GENERATIVE MUSIC ENGINE (LOOKAHEAD SCHEDULER)
  // ==========================================================================
  setMusicEnabled(enabled) {
    this.music.enabled = Boolean(enabled);
    if (this.ctx && this.musicGain) {
      const target = this.music.enabled ? this.music.level * 0.72 : 0;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
    }
    if (this.isPlaying && this.music.enabled && !this.schedulerInterval) {
      this._startMusicScheduler();
    }
  }

  setMusicBank(bank) {
    if (this.music.bank === bank) return;
    this.music.bank = bank;
    this.chordStep = 0;
    this.beatStep = 0;
    if (this.ctx && this.isPlaying) {
      // Trigger a fresh voice promptly on bank switch
      this.nextEventTime = this.ctx.currentTime + 0.12;
      this.nextBeatTime = this.ctx.currentTime + 0.12;
    }
  }

  setMusicLevel(percent) {
    this.music.level = clamp(percent / 100, 0, 1);
    if (this.ctx && this.musicGain) {
      const target = this.music.enabled ? this.music.level * 0.72 : 0;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }
  }

  setMusicKey(key) {
    if (KEY_ROOT_MIDI[key] !== undefined) {
      this.music.key = key;
    }
  }

  setMusicDrift(drift) {
    this.music.drift = drift;
  }

  getEstimatedBpm() {
    const bank = this.music.bank;
    const drift = this.music.drift;
    if (drift === 'STILL') return bank === 'lofi' ? 54 : 0; // beatless / drone
    if (bank === 'chiptune') return drift === 'MED' ? 92 : 70;
    if (bank === 'lofi') return drift === 'MED' ? 74 : 62;
    if (bank === 'piano') return drift === 'MED' ? 72 : 56;
    if (bank === 'worship') return drift === 'MED' ? 68 : 54;
    return drift === 'MED' ? 60 : 48;
  }

  _startMusicScheduler() {
    if (this.schedulerInterval) return;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.nextEventTime = now + 0.15;
    this.nextBeatTime = now + 0.25;

    this.schedulerInterval = setInterval(() => this._schedulerTick(), 60);
  }

  _stopMusicScheduler() {
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
  }

  _schedulerTick() {
    if (!this.ctx || !this.isPlaying || !this.music.enabled || this.music.level <= 0.005) {
      return;
    }
    const now = this.ctx.currentTime;
    const lookahead = 0.22;

    // Catch up if tab was throttled
    if (this.nextEventTime < now - 0.5) this.nextEventTime = now + 0.1;
    if (this.nextBeatTime < now - 0.5) this.nextBeatTime = now + 0.1;

    // Schedule harmonic / melodic phrases
    while (this.nextEventTime < now + lookahead) {
      const dur = this._scheduleBankPhrase(this.nextEventTime);
      this.nextEventTime += dur;
    }

    // Schedule subtle brushed Lo-Fi or 8-bit chiptune pulse independently
    if ((this.music.bank === 'lofi' || this.music.bank === 'chiptune') && this.music.drift !== 'STILL') {
      const bpm = this.getEstimatedBpm() || 66;
      const eighth = 60 / bpm / 2;
      while (this.nextBeatTime < now + lookahead) {
        if (this.music.bank === 'lofi') {
          this._scheduleLofiBeat(this.nextBeatTime, this.beatStep);
          const swing = (this.beatStep % 2 === 0) ? 1.07 : 0.93;
          this.nextBeatTime += eighth * swing;
        } else {
          this._scheduleChipBeat(this.nextBeatTime, this.beatStep);
          this.nextBeatTime += eighth;
        }
        this.beatStep = (this.beatStep + 1) % 8;
      }
    } else {
      this.nextBeatTime = now + 0.25;
    }
  }

  _scheduleBankPhrase(time) {
    const root = KEY_ROOT_MIDI[this.music.key] || 50;
    const drift = this.music.drift;
    const speedMul = drift === 'MED' ? 0.72 : drift === 'STILL' ? 1.45 : 1.0;
    const bank = this.music.bank;

    if (bank === 'chiptune') {
      // Nostalgic Game Boy / NES 8-bit chiptune progression (I - V - vi - IV)
      const prog = [
        [0, 4, 7, 12],  // I
        [7, 11, 14, 19], // V
        [9, 12, 16, 21], // vi
        [5, 9, 12, 16]   // IV
      ];
      const chord = prog[this.chordStep % prog.length];
      this.chordStep++;
      const bpm = this.getEstimatedBpm() || 64;
      const barDur = drift === 'STILL' ? 5.6 : (60 / bpm) * 4;
      this._playChiptunePhrase(time, root, chord, barDur, drift);
      return barDur;
    }

    if (bank === 'worship') {
      // Slow IV - I - V - vi cathedral progression with octave shimmer swell
      const prog = [
        [5, 9, 12, 16, 19], // IVmaj9
        [0, 7, 12, 14, 16], // Iadd9
        [7, 11, 14, 19, 23], // V
        [9, 12, 16, 19, 21]  // vi7
      ];
      const chord = prog[this.chordStep % prog.length];
      this.chordStep++;
      const dur = 7.2 * speedMul;
      this._playWorshipPad(time, root, chord, dur);
      return dur * 0.78; // smooth overlapping crossfade
    }

    if (bank === 'lofi') {
      // Dusty Rhodes jazz/neo-soul chords (Imaj7 - vi7 - ii9 - V13sus)
      const prog = [
        [0, 4, 7, 11, 14],  // Imaj9
        [9, 12, 16, 19, 23], // vi9
        [2, 5, 9, 12, 16],  // ii9
        [7, 12, 14, 17, 21] // V11
      ];
      const chord = prog[this.chordStep % prog.length];
      this.chordStep++;
      const bpm = this.getEstimatedBpm() || 66;
      const barDur = (60 / bpm) * 4;
      this._playLofiRhodes(time, root, chord, barDur * 1.05);
      return barDur;
    }

    if (bank === 'pads') {
      // Lush beatless ambient synthesizer drones (harmonic fifths/ninths/sus2)
      const voicings = [
        [0, 7, 14, 19],
        [0, 7, 12, 16],
        [5, 12, 14, 19],
        [9, 16, 19, 26]
      ];
      const chord = voicings[this.chordStep % voicings.length];
      this.chordStep++;
      const dur = 9.5 * speedMul;
      this._playAmbientDrone(time, root - 12, chord, dur);
      return dur * 0.68;
    }

    // PIANO: Sparse generative felt-piano / music-box in calm pentatonic scale
    const octaveOffset = Math.random() < 0.25 ? 24 : 12;
    const deg = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
    const noteMidi = root + octaveOffset + deg;
    this._playFeltPianoNote(time, noteMidi, 0.24 + Math.random() * 0.14);

    // Occasional warm left-hand fifth or root resonance
    if (Math.random() < 0.34) {
      const bassDeg = Math.random() < 0.6 ? 0 : 7;
      this._playFeltPianoNote(time + 0.06, root + bassDeg, 0.16);
    }

    const baseGap = drift === 'MED' ? 0.95 : drift === 'STILL' ? 2.6 : 1.65;
    return baseGap * (0.65 + Math.random() * 0.95);
  }

  _playWorshipPad(time, root, intervals, dur) {
    const ctx = this.ctx;
    const bus = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, time);
    lp.frequency.linearRampToValueAtTime(1950, time + dur * 0.45);
    lp.frequency.linearRampToValueAtTime(640, time + dur);

    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.22, time + dur * 0.32);
    bus.gain.setValueAtTime(0.22, time + dur * 0.62);
    bus.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    bus.connect(lp);
    lp.connect(this.musicBus);
    lp.connect(this.reverbSend);

    intervals.forEach((semi, idx) => {
      const freq = midiToFreq(root + semi);
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.value = freq;
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * (4 + idx * 1.6);

      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.28 : 0.14;
      osc.connect(g);
      g.connect(bus);
      osc.start(time);
      osc.stop(time + dur + 0.1);
    });

    // Subtle shimmering octave-up bloom into reverb
    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = midiToFreq(root + intervals[intervals.length - 1] + 12);
    const sEnv = ctx.createGain();
    sEnv.gain.setValueAtTime(0.0001, time + dur * 0.15);
    sEnv.gain.linearRampToValueAtTime(0.055, time + dur * 0.55);
    sEnv.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    shimmer.connect(sEnv);
    sEnv.connect(this.reverbSend);
    shimmer.start(time + dur * 0.1);
    shimmer.stop(time + dur + 0.1);
  }

  _playLofiRhodes(time, root, intervals, dur) {
    const ctx = this.ctx;
    intervals.forEach((semi, idx) => {
      const strumTime = time + idx * 0.028;
      const freq = midiToFreq(root + semi);

      // Warm sine body
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 9;

      // Soft FM tine harmonic
      const tine = ctx.createOscillator();
      tine.type = 'triangle';
      tine.frequency.value = freq * 2;
      const tineGain = ctx.createGain();
      tineGain.gain.setValueAtTime(0.07, strumTime);
      tineGain.gain.exponentialRampToValueAtTime(0.0001, strumTime + 0.55);

      const env = ctx.createGain();
      const peak = idx === 0 ? 0.18 : 0.11;
      env.gain.setValueAtTime(0.0001, strumTime);
      env.gain.linearRampToValueAtTime(peak, strumTime + 0.022);
      env.gain.exponentialRampToValueAtTime(peak * 0.45, strumTime + dur * 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, strumTime + dur);

      osc.connect(env);
      tine.connect(tineGain);
      tineGain.connect(env);
      env.connect(this.wobbleSend);

      osc.start(strumTime);
      tine.start(strumTime);
      osc.stop(strumTime + dur + 0.08);
      tine.stop(strumTime + 0.6);
    });
  }

  _scheduleLofiBeat(time, step) {
    const ctx = this.ctx;
    // Sparse muted boom-bap brushed pulse (8 eighth-note steps per bar)
    const kickSteps = [0, 5];
    const snareSteps = [2, 6];

    if (kickSteps.includes(step)) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(98, time);
      osc.frequency.exponentialRampToValueAtTime(44, time + 0.11);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.24, time + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

      osc.connect(env);
      env.connect(this.musicBus);
      osc.start(time);
      osc.stop(time + 0.18);
    }

    if (snareSteps.includes(step)) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450;
      bp.Q.value = 1.1;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.075, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

      src.connect(bp); bp.connect(env);
      env.connect(this.musicBus);
      env.connect(this.reverbSend);
      src.start(time);
      src.stop(time + 0.06);
    }

    // Ultra-soft brushed hi-hat whisper
    if (step % 2 === 1 || Math.random() < 0.45) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5200;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.028, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.025);
      src.connect(hp); hp.connect(env); env.connect(this.musicBus);
      src.start(time);
      src.stop(time + 0.03);
    }
  }

  _playAmbientDrone(time, root, intervals, dur) {
    const ctx = this.ctx;
    intervals.forEach((semi, idx) => {
      const freq = midiToFreq(root + semi);
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.value = freq;
      oscB.frequency.value = freq * 1.003; // warm beating

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, time);
      lp.frequency.linearRampToValueAtTime(1400, time + dur * 0.5);
      lp.frequency.linearRampToValueAtTime(380, time + dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (idx % 2 === 0 ? -0.45 : 0.45) * (0.4 + idx * 0.15);

      const env = ctx.createGain();
      const peak = idx === 0 ? 0.14 : 0.085;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(peak, time + dur * 0.38);
      env.gain.linearRampToValueAtTime(peak * 0.85, time + dur * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      oscA.connect(lp);
      oscB.connect(lp);
      lp.connect(pan);
      pan.connect(env);
      env.connect(this.musicBus);
      env.connect(this.reverbSend);

      oscA.start(time);
      oscB.start(time);
      oscA.stop(time + dur + 0.15);
      oscB.stop(time + dur + 0.15);
    });
  }

  _playFeltPianoNote(time, midi, vel) {
    const ctx = this.ctx;
    const freq = midiToFreq(midi);
    const dur = 3.6;

    // Warm muffled fundamental + gentle 2nd harmonic
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = freq;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = freq * 2;
    const h2Gain = ctx.createGain();
    h2Gain.gain.setValueAtTime(0.22, time);
    h2Gain.gain.exponentialRampToValueAtTime(0.001, time + 1.1);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3400, freq * 4.5), time);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), time + 1.8);

    const pan = ctx.createStereoPanner();
    pan.pan.value = clamp(((midi - 60) / 24) * 0.6, -0.65, 0.65);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.018);
    env.gain.exponentialRampToValueAtTime(vel * 0.32, time + 0.85);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    // Subtle soft felt hammer thump
    const felt = ctx.createBufferSource();
    felt.buffer = this.buffers.impulse;
    const feltLP = ctx.createBiquadFilter();
    feltLP.type = 'lowpass';
    feltLP.frequency.value = 340;
    const feltG = ctx.createGain();
    feltG.gain.setValueAtTime(vel * 0.18, time);
    feltG.gain.exponentialRampToValueAtTime(0.0001, time + 0.018);
    felt.connect(feltLP); feltLP.connect(feltG); feltG.connect(pan);

    osc1.connect(lp);
    osc2.connect(h2Gain);
    h2Gain.connect(lp);
    lp.connect(pan);
    pan.connect(env);
    env.connect(this.musicBus);
    env.connect(this.delaySend);
    env.connect(this.reverbSend);

    osc1.start(time);
    osc2.start(time);
    felt.start(time);
    osc1.stop(time + dur + 0.1);
    osc2.stop(time + dur + 0.1);
    felt.stop(time + 0.025);
  }

  _playChiptunePhrase(time, root, intervals, barDur, drift) {
    const ctx = this.ctx;
    // Warm retro chip filter so 8-bit square/pulse waves feel lush & cozy
    const chipBus = ctx.createBiquadFilter();
    chipBus.type = 'lowpass';
    chipBus.frequency.value = 3900;
    chipBus.connect(this.musicBus);
    chipBus.connect(this.delaySend);

    // 1. NES Triangle Bassline (root -> fifth -> root)
    const bassNotes = drift === 'STILL' ? [0] : [0, 0, 7, 0];
    const bassStep = barDur / bassNotes.length;
    bassNotes.forEach((off, idx) => {
      const t = time + idx * bassStep;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(root - 12 + intervals[0] + off);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.22, t + 0.012);
      env.gain.setValueAtTime(0.19, t + bassStep * 0.72);
      env.gain.exponentialRampToValueAtTime(0.0001, t + bassStep * 0.96);
      osc.connect(env);
      env.connect(chipBus);
      osc.start(t);
      osc.stop(t + bassStep);
    });

    // 2. 25% Duty Pulse Chiptune Arpeggio / Lullaby Chord Bed
    const arpSteps = drift === 'STILL' ? 4 : drift === 'SLOW' ? 8 : 16;
    const stepDur = barDur / arpSteps;
    for (let i = 0; i < arpSteps; i++) {
      const t = time + i * stepDur;
      const semi = intervals[i % intervals.length];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse25);
      osc.frequency.value = midiToFreq(root + semi + (i % 8 >= 4 ? 12 : 0));

      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.32 : 0.32);

      const env = ctx.createGain();
      const peak = drift === 'STILL' ? 0.085 : 0.095;
      const att = drift === 'STILL' ? 0.08 : 0.008;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + att);
      env.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * (drift === 'STILL' ? 1.15 : 0.85));

      osc.connect(pan);
      pan.connect(env);
      env.connect(chipBus);
      if (drift === 'STILL') env.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + stepDur * 1.2 + 0.04);
    }

    // 3. Delicate 12.5% Duty Pulse Pentatonic Lead Melody (2-4 notes per bar)
    const leadCount = drift === 'STILL' ? 2 : drift === 'SLOW' ? 3 : 4;
    const leadStep = barDur / leadCount;
    for (let i = 0; i < leadCount; i++) {
      if (Math.random() < 0.28) continue;
      const t = time + i * leadStep;
      const deg = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse125);
      osc.frequency.value = midiToFreq(root + 24 + deg);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.075, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + leadStep * 0.78);

      osc.connect(env);
      env.connect(chipBus);
      env.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + leadStep * 0.85);
    }
  }

  _scheduleChipBeat(time, step) {
    const ctx = this.ctx;
    // Retro Game Boy / NES 8-bit pulse kick & crisp LFSR-style noise hats/snare
    if (step === 0 || step === 4) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.075);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.18, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
      osc.connect(env);
      env.connect(this.musicBus);
      osc.start(time);
      osc.stop(time + 0.1);
    }
    if (step === 2 || step === 6) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2600;
      bp.Q.value = 0.9;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.055, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);
      src.connect(bp); bp.connect(env); env.connect(this.musicBus);
      src.start(time);
      src.stop(time + 0.048);
    } else if (step % 2 === 1) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6400;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.022, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.018);
      src.connect(hp); hp.connect(env); env.connect(this.musicBus);
      src.start(time);
      src.stop(time + 0.022);
    }
  }

  // ==========================================================================
  // TACTILE WEB AUDIO UI FEEDBACK (SYNTHESIZED MECHANICAL CLICKS)
  // ==========================================================================
  playUiClick(type = 'click') {
    if (!this.uiClicksEnabled) return;
    // Safely unlock context on gesture if not yet ready
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'suspended') return;
    const now = ctx.currentTime;

    if (type === 'tick') {
      // Ultra-soft muted vertical fader detent tick
      const src = ctx.createBufferSource();
      src.buffer = this.buffers.impulse;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1550;
      bp.Q.value = 2.6;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.24, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.007);
      src.connect(bp); bp.connect(env); env.connect(this.uiGain);
      src.start(now);
      src.stop(now + 0.01);
      return;
    }

    if (type === 'ratchet') {
      // Crisp mechanical ratchet click for rotary dial & timer plunger
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2800, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.011);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.32, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.013);

      osc.connect(env); env.connect(this.uiGain);
      osc.start(now);
      osc.stop(now + 0.016);
      return;
    }

    // Default 'click': short dampened hardware keycap plastic click
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(260, now);
    body.frequency.exponentialRampToValueAtTime(95, now + 0.016);
    const bEnv = ctx.createGain();
    bEnv.gain.setValueAtTime(0.36, now);
    bEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    body.connect(bEnv); bEnv.connect(this.uiGain);
    body.start(now);
    body.stop(now + 0.022);

    const snap = ctx.createBufferSource();
    snap.buffer = this.buffers.impulse;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2200;
    bp.Q.value = 1.8;
    const sEnv = ctx.createGain();
    sEnv.gain.setValueAtTime(0.26, now);
    sEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.009);
    snap.connect(bp); bp.connect(sEnv); sEnv.connect(this.uiGain);
    snap.start(now);
    snap.stop(now + 0.012);
  }

  // ==========================================================================
  // ANALYSER DATA FOR RECESSED LCD OSCILLOSCOPE
  // ==========================================================================
  getWaveformData(targetArray) {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteTimeDomainData(targetArray);
    return true;
  }
}
