// ============================================================================
// AETHER-01 // UTC-SYNCHRONIZED PROCEDURAL LIVE STATION AUDIO ENGINE
// Zero external audio files, zero MP3 loops, zero servers.
// Deterministic UTC PRNG ensures every listener on a station hears the same bar!
// ============================================================================

const KEY_ROOT_MIDI = { C: 48, D: 50, F: 53, G: 55, A: 57 };
const PENTA_MAJ = [0, 2, 4, 7, 9];
const PENTA_MIN = [0, 3, 5, 7, 10];
const SCALE_MAJ = [0, 2, 4, 5, 7, 9, 11];
const SCALE_MIN = [0, 2, 3, 5, 7, 8, 10];
const SCALE_KOTO_MAJ = [0, 2, 5, 7, 9];
const SCALE_KOTO_MIN = [0, 1, 5, 7, 8];

// Iconic 8-bar Game Boy / GBA JRPG chord progressions (every bass, fifth & tone is strictly diatonic!)
// Each chord: { bass, fifth, tones: [root, 3rd, 5th, 7th/oct, 9th/add] }
const JRPG_PROG_MAJ = [
  // 0: Pokémon Emerald / Golden Sun Town (Imaj9 -> V/7 -> vi9 -> iii7 -> IVmaj9 -> I/3 -> ii9 -> V11)
  [
    { bass: 0,  fifth: 7,  tones: [0, 4, 7, 11, 14] },
    { bass: 11, fifth: 7,  tones: [7, 11, 14, 19, 21] },
    { bass: 9,  fifth: 4,  tones: [9, 12, 16, 19, 23] },
    { bass: 4,  fifth: 11, tones: [4, 7, 11, 14, 19] },
    { bass: 5,  fifth: 12, tones: [5, 9, 12, 16, 19] },
    { bass: 4,  fifth: 7,  tones: [0, 4, 7, 12, 14] },
    { bass: 2,  fifth: 9,  tones: [2, 5, 9, 12, 16] },
    { bass: 7,  fifth: 2,  tones: [7, 11, 14, 17, 21] }
  ],
  // 1: Chrono Trigger / Sanctuary Uplift (IVmaj9 -> Vadd9 -> iii7 -> vi9 -> ii9 -> V9 -> Imaj9 -> Iadd9)
  [
    { bass: 5,  fifth: 12, tones: [5, 9, 12, 16, 19] },
    { bass: 7,  fifth: 2,  tones: [7, 11, 14, 19, 21] },
    { bass: 4,  fifth: 11, tones: [4, 7, 11, 14, 16] },
    { bass: 9,  fifth: 4,  tones: [9, 12, 16, 19, 21] },
    { bass: 2,  fifth: 9,  tones: [2, 5, 9, 12, 16] },
    { bass: 7,  fifth: 2,  tones: [7, 11, 14, 17, 19] },
    { bass: 0,  fifth: 7,  tones: [0, 4, 7, 11, 14] },
    { bass: 0,  fifth: 7,  tones: [0, 7, 12, 14, 16] }
  ],
  // 2: Zelda / Pastoral Hearth Village (Iadd9 -> IVmaj7 -> vi7 -> Vadd9 -> IVmaj9 -> I/3 -> ii7 -> Vsus4)
  [
    { bass: 0,  fifth: 7,  tones: [0, 4, 7, 12, 14] },
    { bass: 5,  fifth: 12, tones: [5, 9, 12, 16, 19] },
    { bass: 9,  fifth: 4,  tones: [9, 12, 16, 19, 21] },
    { bass: 7,  fifth: 2,  tones: [7, 11, 14, 19, 21] },
    { bass: 5,  fifth: 12, tones: [5, 9, 12, 16, 21] },
    { bass: 4,  fifth: 7,  tones: [0, 4, 7, 12, 16] },
    { bass: 2,  fifth: 9,  tones: [2, 5, 9, 12, 14] },
    { bass: 7,  fifth: 2,  tones: [7, 12, 14, 19, 21] }
  ],
  // 3: GBA Skyship / Nostalgic Overworld (Imaj7 -> Vadd9 -> vi9 -> IVmaj7 -> iii7 -> vi7 -> ii9 -> V11)
  [
    { bass: 0,  fifth: 7,  tones: [0, 4, 7, 11, 16] },
    { bass: 7,  fifth: 2,  tones: [7, 11, 14, 19, 21] },
    { bass: 9,  fifth: 4,  tones: [9, 12, 16, 19, 23] },
    { bass: 5,  fifth: 12, tones: [5, 9, 12, 16, 19] },
    { bass: 4,  fifth: 11, tones: [4, 7, 11, 14, 19] },
    { bass: 9,  fifth: 4,  tones: [9, 12, 16, 19, 21] },
    { bass: 2,  fifth: 9,  tones: [2, 5, 9, 12, 16] },
    { bass: 7,  fifth: 2,  tones: [7, 12, 14, 17, 21] }
  ]
];

const JRPG_PROG_MIN = [
  // 0: Final Fantasy VI / Watchtower Heroic (i9 -> bVII6 -> bVImaj7 -> bIIIadd9 -> iv9 -> i/3 -> bVImaj7 -> v7)
  [
    { bass: 0,  fifth: 7,  tones: [0, 3, 7, 10, 14] },
    { bass: 10, fifth: 5,  tones: [10, 14, 17, 22, 24] },
    { bass: 8,  fifth: 3,  tones: [8, 12, 15, 19, 22] },
    { bass: 3,  fifth: 10, tones: [3, 7, 10, 14, 17] },
    { bass: 5,  fifth: 12, tones: [5, 8, 12, 15, 19] },
    { bass: 3,  fifth: 7,  tones: [0, 3, 7, 12, 14] },
    { bass: 8,  fifth: 3,  tones: [8, 12, 15, 19, 24] },
    { bass: 7,  fifth: 2,  tones: [7, 10, 14, 17, 19] }
  ],
  // 1: Chrono Trigger / Corridor of Time (i9 -> bVImaj9 -> bIIImaj7 -> bVIIadd9 -> iv9 -> bVImaj7 -> bVII -> v7)
  [
    { bass: 0,  fifth: 7,  tones: [0, 3, 7, 12, 14] },
    { bass: 8,  fifth: 3,  tones: [8, 12, 15, 19, 22] },
    { bass: 3,  fifth: 10, tones: [3, 7, 10, 14, 19] },
    { bass: 10, fifth: 5,  tones: [10, 14, 17, 22, 24] },
    { bass: 5,  fifth: 12, tones: [5, 8, 12, 15, 19] },
    { bass: 8,  fifth: 3,  tones: [8, 12, 15, 19, 24] },
    { bass: 10, fifth: 5,  tones: [10, 14, 17, 20, 22] },
    { bass: 7,  fifth: 2,  tones: [7, 10, 14, 19, 22] }
  ],
  // 2: Golden Sun / Twilight Forest (iadd9 -> iv7 -> bVIIadd9 -> bIIImaj7 -> bVImaj9 -> iv9 -> bVII -> i9)
  [
    { bass: 0,  fifth: 7,  tones: [0, 3, 7, 10, 14] },
    { bass: 5,  fifth: 12, tones: [5, 8, 12, 15, 19] },
    { bass: 10, fifth: 5,  tones: [10, 14, 17, 22, 24] },
    { bass: 3,  fifth: 10, tones: [3, 7, 10, 14, 19] },
    { bass: 8,  fifth: 3,  tones: [8, 12, 15, 19, 22] },
    { bass: 5,  fifth: 12, tones: [5, 8, 12, 15, 17] },
    { bass: 10, fifth: 5,  tones: [10, 14, 17, 22, 24] },
    { bass: 0,  fifth: 7,  tones: [0, 3, 7, 12, 14] }
  ],
  // 3: Nujabes / Midnight GBA Lo-Fi (i9 -> iv9 -> bVImaj9 -> v9 -> bIIImaj9 -> bVImaj7 -> iv9 -> v7sus4)
  [
    { bass: 0,  fifth: 7,  tones: [0, 3, 7, 10, 14] },
    { bass: 5,  fifth: 12, tones: [5, 8, 12, 15, 19] },
    { bass: 8,  fifth: 3,  tones: [8, 12, 15, 19, 22] },
    { bass: 7,  fifth: 2,  tones: [7, 10, 14, 17, 22] },
    { bass: 3,  fifth: 10, tones: [3, 7, 10, 14, 17] },
    { bass: 8,  fifth: 3,  tones: [8, 12, 15, 19, 22] },
    { bass: 5,  fifth: 12, tones: [5, 8, 12, 15, 19] },
    { bass: 7,  fifth: 2,  tones: [7, 12, 14, 17, 22] }
  ]
];

const JRPG_PROG_KOTO_MIN = [
  { bass: 0, fifth: 7,  tones: [0, 7, 12, 13, 19] },
  { bass: 5, fifth: 12, tones: [5, 12, 13, 17, 24] },
  { bass: 8, fifth: 3,  tones: [8, 12, 13, 19, 20] },
  { bass: 7, fifth: 12, tones: [7, 12, 13, 19, 24] },
  { bass: 5, fifth: 12, tones: [5, 7, 12, 17, 19] },
  { bass: 8, fifth: 0,  tones: [8, 12, 13, 20, 24] },
  { bass: 5, fifth: 12, tones: [5, 12, 17, 19, 24] },
  { bass: 0, fifth: 7,  tones: [0, 7, 12, 19, 24] }
];

const JRPG_PROG_KOTO_MAJ = [
  { bass: 0, fifth: 7,  tones: [0, 7, 12, 14, 19] },
  { bass: 5, fifth: 12, tones: [5, 9, 12, 14, 19] },
  { bass: 7, fifth: 2,  tones: [7, 12, 14, 19, 21] },
  { bass: 0, fifth: 7,  tones: [0, 7, 12, 14, 19] },
  { bass: 9, fifth: 4,  tones: [9, 12, 14, 19, 21] },
  { bass: 5, fifth: 12, tones: [5, 9, 12, 14, 17] },
  { bass: 7, fifth: 2,  tones: [7, 12, 14, 19, 21] },
  { bass: 0, fifth: 7,  tones: [0, 7, 12, 19, 24] }
];

// Curated singing JRPG melody rhythm motifs (step s in 0..7 eighths, duration d in eighths)
const JRPG_RHYTHMS_FLOW = [
  [{ s: 0, d: 3 }, { s: 3, d: 1 }, { s: 4, d: 2 }, { s: 6, d: 2 }],
  [{ s: 0, d: 2 }, { s: 2, d: 1 }, { s: 3, d: 1 }, { s: 4, d: 4 }],
  [{ s: 0, d: 4 }, { s: 4, d: 2 }, { s: 6, d: 1 }, { s: 7, d: 1 }],
  [{ s: 0, d: 2 }, { s: 2, d: 2 }, { s: 4, d: 3 }, { s: 7, d: 1 }]
];

const JRPG_RHYTHMS_BOUNCE = [
  [{ s: 0, d: 1 }, { s: 1, d: 1 }, { s: 2, d: 2 }, { s: 4, d: 3 }, { s: 7, d: 1 }],
  [{ s: 0, d: 2 }, { s: 2, d: 1 }, { s: 3, d: 2 }, { s: 5, d: 1 }, { s: 6, d: 2 }],
  [{ s: 0, d: 3 }, { s: 3, d: 1 }, { s: 4, d: 1 }, { s: 5, d: 1 }, { s: 6, d: 2 }],
  [{ s: 0, d: 2 }, { s: 2, d: 2 }, { s: 4, d: 2 }, { s: 6, d: 1 }, { s: 7, d: 1 }]
];

const JRPG_RHYTHMS_SERENE = [
  [{ s: 0, d: 4 }, { s: 4, d: 4 }],
  [{ s: 0, d: 3 }, { s: 3, d: 2 }, { s: 5, d: 3 }],
  [{ s: 0, d: 4 }, { s: 4, d: 2 }, { s: 6, d: 2 }],
  [{ s: 0, d: 5 }, { s: 5, d: 1 }, { s: 6, d: 2 }]
];

function buildScaleLadder(scale, octMin = 1, octMax = 2) {
  const out = [];
  for (let o = octMin; o <= octMax; o++) {
    for (const deg of scale) out.push(o * 12 + deg);
  }
  out.push((octMax + 1) * 12 + scale[0]);
  return out;
}

function nearestToneIn(targetSemi, chordTones, minSemi = 12, maxSemi = 31) {
  let best = clamp(targetSemi, minSemi, maxSemi);
  let bestDist = 999;
  for (const t of chordTones) {
    const pc = ((t % 12) + 12) % 12;
    for (let oct = 0; oct <= 3; oct++) {
      const cand = oct * 12 + pc;
      if (cand < minSemi || cand > maxSemi) continue;
      const d = Math.abs(cand - targetSemi);
      if (d < bestDist) {
        bestDist = d;
        best = cand;
      }
    }
  }
  return best;
}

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
    envBus.gain.value = 1.18;
    const envFilter = ctx.createBiquadFilter();
    envFilter.type = 'lowpass';
    envFilter.frequency.value = 3400;
    envFilter.Q.value = 0.6;
    envBus.connect(envFilter);
    envFilter.connect(masterGain);

    // 2. Discrete World Sound Effects Bus (crackle, owls, horns, anvil, birds, chimes, typing, etc.)
    const sfxBus = ctx.createGain();
    sfxBus.gain.value = 1.24;
    const sfxFilter = ctx.createBiquadFilter();
    sfxFilter.type = 'lowpass';
    sfxFilter.frequency.value = 6800;
    sfxFilter.Q.value = 0.65;
    sfxBus.connect(sfxFilter);
    sfxFilter.connect(masterGain);

    // 3. Handheld Music Bus (multi-voice GBA/GBC JRPG instruments, strings, chords, melody, reverb & delay)
    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.88;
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

  async play(fadeDelaySec = 0) {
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
    const startVal = Math.max(0.0001, g.value);
    g.setValueAtTime(startVal, now);
    if (fadeDelaySec > 0) {
      // Hold station audio silent while the 16-bit GBA boot jingle shines, then bloom smoothly
      g.setValueAtTime(0.0001, now + fadeDelaySec);
      g.linearRampToValueAtTime(1.0, now + fadeDelaySec + 1.15);
    } else {
      g.linearRampToValueAtTime(1.0, now + 1.2);
    }

    this.lastScheduledBar = -1;
    this.lastScheduledBeat = -1;
    this._startScheduler();
  }

  pause(fadeSec = 0.42) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    this.isPlaying = false;

    const g = this.transportGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.linearRampToValueAtTime(0.0001, now + fadeSec);

    this._stopScheduler();
    // Wait until the fade-out completes before releasing the iOS playback session
    this._stopIosPlaybackAnchor(Math.ceil(fadeSec * 1000) + 120);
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

    // 10. WARM DISTANT MEADOW CRICKETS (gentle unhurried evening chorus)
    if (env.crickets > 0) {
      const cLoop = () => {
        if (!this.isInitialized || this.currentStation?.num !== stnId) return;
        if (this.isPlaying) this._triggerSoftCricket(sfxGain, env.crickets);
        this.envTimers.push(setTimeout(cLoop, 2400 + Math.random() * 2600));
      };
      this.envTimers.push(setTimeout(cLoop, 1400 + Math.random() * 1400));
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
    // Warm distant meadow cricket: 2.55-3.05 kHz (avoids harsh 4 kHz ear-canal peak)
    // with realistic 48 Hz wing-stridulation AM flutter and soft distant reverb diffusion
    const baseFreq = 2550 + Math.random() * 480;
    const car = ctx.createOscillator();
    car.type = 'sine';
    car.frequency.value = baseFreq;

    // Gentle 48 Hz AM flutter simulates organic cricket wing stridulation
    const amGain = ctx.createGain();
    amGain.gain.value = 0.68;
    const amLfo = ctx.createOscillator();
    amLfo.type = 'sine';
    amLfo.frequency.value = 46 + Math.random() * 8;
    const amDepth = ctx.createGain();
    amDepth.gain.value = 0.30;
    amLfo.connect(amDepth);
    amDepth.connect(amGain.gain);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = baseFreq;
    bp.Q.value = 1.8;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3100;

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.78;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    const vol = amt * 0.024; // ~5x softer & far gentler than piercing sine
    const chirps = Math.random() < 0.45 ? 2 : 3;
    let t = now + 0.03;
    for (let i = 0; i < chirps; i++) {
      const cDur = 0.068 + Math.random() * 0.018;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vol * (0.85 + Math.random() * 0.25), t + 0.016);
      env.gain.exponentialRampToValueAtTime(0.0001, t + cDur);
      t += cDur + 0.065;
    }

    // Distance mix: mostly warm reverb tail so crickets sit softly in the meadow behind the music
    const drySend = ctx.createGain();
    drySend.gain.value = 0.35;
    const wetSend = ctx.createGain();
    wetSend.gain.value = 0.75;

    car.connect(amGain);
    amGain.connect(bp);
    bp.connect(lp);
    lp.connect(pan);
    pan.connect(env);
    env.connect(drySend);
    drySend.connect(dest);
    if (this.reverbSend) {
      env.connect(wetSend);
      wetSend.connect(this.reverbSend);
    }

    car.start(now); amLfo.start(now);
    car.stop(t + 0.06); amLfo.stop(t + 0.06);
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
    const st = m.style;
    const rng = seededRng(hashSeed(stn.num, barIdx, 17));

    // 16-bar JRPG song form: 0=A1 (intro theme), 1=A2 (full answer), 2=B1 (soaring chorus), 3=B2 (climax & cadence)
    const barIn16 = ((barIdx % 16) + 16) % 16;
    const barIn8 = barIn16 % 8;
    const sectionIdx = Math.floor(barIn16 / 4);
    const sectionB = sectionIdx >= 2;
    const isTurnaround = barIn8 === 7;

    // Gentle musical phrase arc (breathes naturally across 16 bars, lifts slightly in B1/B2 chorus)
    const phraseLift = sectionIdx === 0 ? 0.90 : sectionIdx === 1 ? 0.98 : sectionIdx === 2 ? 1.07 : 1.04;
    const gainScale = (m.level || 0.62) * phraseLift;

    // Pick a strictly-diatonic 8-bar JRPG chord progression tailored to station style & ID
    let prog;
    let scale;
    if (st === 'gb-koto') {
      prog = isMin ? JRPG_PROG_KOTO_MIN : JRPG_PROG_KOTO_MAJ;
      scale = isMin ? SCALE_KOTO_MIN : SCALE_KOTO_MAJ;
    } else {
      const bank = isMin ? JRPG_PROG_MIN : JRPG_PROG_MAJ;
      let progIdx = stn.num % bank.length;
      if (st === 'gb-lofi' || st === 'lofi' || st === 'gb-jazz') progIdx = isMin ? 3 : 0;
      else if (st === 'gb-organ' || st === 'worship' || st === 'gb-bell') progIdx = isMin ? 1 : 1;
      else if (st === 'gb-guitar' || st === 'guitar' || st === 'gb-harp' || st === 'lute') progIdx = (stn.num % 2 === 0) ? 2 : 0;
      else if (st === 'gb-brass') progIdx = isMin ? 0 : 3;
      prog = bank[progIdx % bank.length];
      scale = isMin ? SCALE_MIN : SCALE_MAJ;
    }

    const chord = prog[barIn8];
    const nextChord = prog[(barIn8 + 1) % 8];

    // Compose a memorable, strictly-in-key singing JRPG melody phrase for this bar
    const phraseNotes = this._composeJrpgPhrase(stn, barIdx, barIn8, sectionIdx, chord, nextChord, scale, st);

    const ctxObj = {
      time,
      root,
      chord,
      nextChord,
      scale,
      barIdx,
      barIn8,
      barDur,
      drift: m.drift || 'SLOW',
      isMin,
      is8Bit,
      sectionIdx,
      sectionB,
      isTurnaround,
      gainScale,
      phraseNotes,
      rng
    };

    if (st === 'gb-guitar' || st === 'guitar') { this._playHandheldGuitarBar(ctxObj); return; }
    if (st === 'gb-harp' || st === 'lute')     { this._playHandheldHarpBar(ctxObj); return; }
    if (st === 'chiptune')                     { this._playChiptuneBar(ctxObj); return; }
    if (st === 'gb-lofi' || st === 'lofi')     { this._playHandheldLofiBar(ctxObj); return; }
    if (st === 'gb-jazz')                      { this._playHandheldJazzBar(ctxObj); return; }
    if (st === 'gb-musicbox')                  { this._playHandheldMusicBoxBar(ctxObj); return; }
    if (st === 'gb-flute')                     { this._playHandheldFluteBar(ctxObj); return; }
    if (st === 'gb-kalimba')                   { this._playHandheldKalimbaBar(ctxObj); return; }
    if (st === 'gb-brass')                     { this._playHandheldBrassBar(ctxObj); return; }
    if (st === 'gb-koto')                      { this._playHandheldKotoBar(ctxObj); return; }
    if (st === 'gb-organ' || st === 'worship') { this._playHandheldOrganBar(ctxObj); return; }
    if (st === 'gb-bell')                      { this._playHandheldBellBar(ctxObj); return; }
    if (st === 'gb-synth' || st === 'pads')    { this._playHandheldSynthBar(ctxObj); return; }

    // Default / gb-piano / piano: Multi-voice GBA felt piano & strings ensemble
    this._playHandheldPianoBar(ctxObj);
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

  // ==========================================================================
  // CORE GAME BOY / GBA JRPG COMPOSITIONAL & MULTI-VOICE ENSEMBLE ENGINE
  // Composes memorable 16-bar singing motifs (A1 -> A2 -> B1 Chorus -> B2),
  // strictly diatonic voice-led basslines, lush non-smearing GBA string pads,
  // expressive delayed-vibrato leads, and Section-B counter-melodies.
  // ==========================================================================
  _composeJrpgPhrase(stn, barIdx, barIn8, sectionIdx, chord, nextChord, scale, style) {
    // 16-bar macro cycle gives each station a memorable signature theme that evolves subtly over time
    const macroCycle = Math.floor(barIdx / 16);
    const themeRng = seededRng(hashSeed(stn.num, macroCycle, 91));
    const barRng = seededRng(hashSeed(stn.num, barIdx, 307));

    // Pick rhythm library matching station energy
    const isBounce = (style === 'chiptune' || style === 'gb-kalimba');
    const isSerene = (style === 'gb-organ' || style === 'worship' || style === 'gb-bell' || style === 'gb-synth' || style === 'pads' || style === 'gb-koto');
    const pool = isBounce ? JRPG_RHYTHMS_BOUNCE : (isSerene ? JRPG_RHYTHMS_SERENE : JRPG_RHYTHMS_FLOW);

    // Call-and-response motif reuse: bars 0 & 4 share Motif A; bars 1 & 5 share Motif B; bars 3 & 7 resolve
    const motifA = pool[Math.floor(themeRng() * pool.length)];
    const motifB = pool[Math.floor(themeRng() * pool.length)];
    const motifC = pool[Math.floor(themeRng() * pool.length)];

    let rhythm;
    if (barIn8 === 7) {
      // Full cadence bar: graceful sustained resolution + optional gentle pickup into bar 0
      rhythm = (sectionIdx === 3 || barRng() < 0.5)
        ? [{ s: 0, d: 6 }, { s: 6, d: 2 }]
        : [{ s: 0, d: 4 }, { s: 4, d: 4 }];
    } else if (barIn8 === 3) {
      // Half cadence bar: lyrical breathing hold on the dominant/answer
      rhythm = [{ s: 0, d: 2 }, { s: 2, d: 2 }, { s: 4, d: 4 }];
    } else if (barIn8 === 0 || barIn8 === 4) {
      rhythm = motifA;
    } else if (barIn8 === 1 || barIn8 === 5) {
      rhythm = motifB;
    } else {
      rhythm = motifC;
    }

    // Build 2-octave strictly diatonic scale ladder (+12..+36 semitones above root)
    const ladder = buildScaleLadder(scale, 1, 2);
    const sectionB = sectionIdx >= 2;
    const minSemi = sectionB ? 16 : 12;
    const maxSemi = sectionB ? 31 : 26;

    // Anchor bar start cleanly onto a lush chord tone in the appropriate section register
    const baseAnchor = sectionB ? 23 : 18;
    const startBias = Math.floor(themeRng() * 5) - 2; // Unique starting contour per station
    const barContourShift = [0, 2, 4, 2, 1, 3, 5, 0][barIn8];
    const startTarget = baseAnchor + startBias + barContourShift;
    let curSemi = nearestToneIn(startTarget, chord.tones, minSemi, maxSemi);

    const findLadderIdx = (semi) => {
      let bestI = 0, bestD = 999;
      for (let i = 0; i < ladder.length; i++) {
        const d = Math.abs(ladder[i] - semi);
        if (d < bestD) { bestD = d; bestI = i; }
      }
      return bestI;
    };

    const motifDir = (themeRng() < 0.52) ? 1 : -1;
    const nextAnchor = nearestToneIn(baseAnchor + [0, 2, 4, 2, 1, 3, 5, 0][(barIn8 + 1) % 8], nextChord.tones, minSemi, maxSemi);

    const out = [];
    let lIdx = findLadderIdx(curSemi);
    for (let i = 0; i < rhythm.length; i++) {
      const slot = rhythm[i];
      let semi;
      if (i === 0) {
        semi = curSemi;
      } else if (i === rhythm.length - 1 && (barIn8 === 3 || barIn8 === 7)) {
        // Resolve cadence warmly onto a chord root, 3rd, or 5th
        const resolveTarget = barIn8 === 7 ? (sectionB ? 24 : 19) : (sectionB ? 22 : 17);
        semi = nearestToneIn(resolveTarget, chord.tones, minSemi, maxSemi);
        lIdx = findLadderIdx(semi);
      } else if (slot.s === 4 || slot.d >= 3) {
        // Strong beats & long held notes always lock onto a consonant chord tone!
        const stepBias = (i === 1 ? motifDir : -motifDir) * (barRng() < 0.65 ? 2 : 1);
        const probeIdx = clamp(lIdx + stepBias, 1, ladder.length - 2);
        semi = nearestToneIn(ladder[probeIdx], chord.tones, minSemi, maxSemi);
        lIdx = findLadderIdx(semi);
      } else if (i === rhythm.length - 1 && slot.s >= 6) {
        // Pickup note on beat 4-and glides stepwise toward next bar's opening chord tone
        const dirToNext = nextAnchor > ladder[lIdx] ? 1 : (nextAnchor < ladder[lIdx] ? -1 : 0);
        lIdx = clamp(lIdx + dirToNext, 0, ladder.length - 1);
        semi = ladder[lIdx];
      } else {
        // Expressive stepwise diatonic passing motion (mostly +/-1 scale step, occasional +/-2)
        const dir = barRng() < 0.62 ? motifDir : -motifDir;
        const mag = barRng() < 0.78 ? 1 : 2;
        lIdx = clamp(lIdx + dir * mag, 0, ladder.length - 1);
        semi = ladder[lIdx];
      }

      const accent = (slot.s === 0) ? 1.12 : (slot.s === 4 ? 1.04 : (slot.d >= 3 ? 1.0 : 0.88));
      out.push({ step: slot.s, durSteps: slot.d, semi, accent });
    }
    return out;
  }

  // Warm velvety GBA orchestral strings / soft synth-choir pad (zero chord-overlap smear!)
  _playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, levelMult = 1.0, brightBoost = 1.0) {
    const ctx = this.ctx;
    const dur = barDur * 1.06; // Clean bar boundary — lets reverb glue chords without mud!
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420 * brightBoost, time);
    lp.frequency.linearRampToValueAtTime(Math.min(2400, 1280 * brightBoost), time + dur * 0.42);
    lp.frequency.linearRampToValueAtTime(520 * brightBoost, time + dur);
    lp.Q.value = 0.65;
    lp.connect(this.musicBus);
    lp.connect(this.reverbSend);

    const voicing = chord.tones.slice(0, 4);
    voicing.forEach((semi, idx) => {
      const freq = midiToFreq(root + semi);
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      if (is8Bit) {
        oscA.setPeriodicWave(this.waveTri4);
        oscB.setPeriodicWave(this.pulse50);
      } else {
        oscA.setPeriodicWave(this.waveOrgan4);
        oscB.setPeriodicWave(this.waveTri4);
      }
      oscA.frequency.value = freq;
      oscB.frequency.value = freq;
      oscA.detune.value = (idx % 2 === 0 ? -4.5 : 4.5);
      oscB.detune.value = (idx % 2 === 0 ? 4.2 : -4.2);

      const mixB = ctx.createGain();
      mixB.gain.value = is8Bit ? 0.22 : 0.65;

      const pan = ctx.createStereoPanner();
      pan.pan.value = (idx - 1.5) * 0.28;

      const env = ctx.createGain();
      const pk = (idx === 0 ? 0.068 : 0.048) * gainScale * levelMult;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(pk, time + Math.min(0.28, dur * 0.22));
      env.gain.setValueAtTime(pk * 0.92, time + dur * 0.78);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      oscA.connect(pan);
      oscB.connect(mixB); mixB.connect(pan);
      pan.connect(env); env.connect(lp);
      oscA.start(time); oscB.start(time);
      oscA.stop(time + dur + 0.05); oscB.stop(time + dur + 0.05);
    });
  }

  // Strictly diatonic GBA / Game Boy Bassline (ZERO out-of-key notes!)
  _playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, mode = 'steady') {
    const ctx = this.ctx;
    const eighth = barDur / 8;
    const b0 = chord.bass;
    const b5 = chord.fifth;
    const bOct = b0 + 12;

    const nextB = nextChord ? nextChord.bass : b0;
    const approach = (() => {
      const diff = nextB - b0;
      if (diff === 0) return b5;
      const stepDown = ((nextB - 2) % 12 + 12) % 12;
      const stepDown1 = ((nextB - 1) % 12 + 12) % 12;
      const stepUp = ((nextB + 2) % 12 + 12) % 12;
      if (scale.includes(stepDown)) return nextB - 2;
      if (scale.includes(stepDown1)) return nextB - 1;
      if (scale.includes(stepUp)) return nextB + 2;
      return b5;
    })();

    let hits;
    if (mode === 'bounce') {
      hits = [
        { s: 0, d: 1.8, semi: b0, v: 1.0 },
        { s: 2, d: 1.6, semi: b5, v: 0.78 },
        { s: 4, d: 1.8, semi: b0, v: 0.92 },
        { s: 6, d: 1.0, semi: bOct, v: 0.72 },
        { s: 7, d: 0.9, semi: approach, v: 0.76 }
      ];
    } else if (mode === 'walk') {
      hits = [
        { s: 0, d: 1.9, semi: b0, v: 1.0 },
        { s: 2, d: 1.9, semi: chord.tones[1] % 12, v: 0.82 },
        { s: 4, d: 1.9, semi: b5, v: 0.9 },
        { s: 6, d: 1.9, semi: approach, v: 0.84 }
      ];
    } else if (mode === 'waltz') {
      hits = [
        { s: 0, d: 2.8, semi: b0, v: 1.0 },
        { s: 3, d: 2.2, semi: b5, v: 0.78 },
        { s: 6, d: 1.9, semi: approach, v: 0.74 }
      ];
    } else if (mode === 'pedal') {
      hits = [
        { s: 0, d: 4.0, semi: b0, v: 1.0 },
        { s: 4, d: 3.8, semi: b5, v: 0.76 }
      ];
    } else {
      hits = [
        { s: 0, d: 3.6, semi: b0, v: 1.0 },
        { s: 4, d: 2.8, semi: b5, v: 0.82 },
        { s: 7, d: 1.0, semi: approach, v: 0.68 }
      ];
    }

    hits.forEach((h) => {
      const bt = time + h.s * eighth;
      const bDur = Math.max(0.16, h.d * eighth * 0.96);
      let midi = root - 12 + h.semi;
      while (midi > 52) midi -= 12;
      while (midi < 36) midi += 12;
      const freq = midiToFreq(midi);

      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waveTri4);
      osc.frequency.value = freq;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(is8Bit ? Math.min(920, freq * 5.0) : Math.min(720, freq * 4.2), bt);
      lp.frequency.exponentialRampToValueAtTime(Math.max(170, freq * 1.8), bt + bDur * 0.85);

      const env = ctx.createGain();
      const pk = 0.21 * h.v * gainScale;
      env.gain.setValueAtTime(0.0001, bt);
      env.gain.linearRampToValueAtTime(pk, bt + 0.012);
      env.gain.setValueAtTime(pk * 0.82, bt + bDur * 0.62);
      env.gain.exponentialRampToValueAtTime(0.0001, bt + bDur);

      osc.connect(lp); lp.connect(env); env.connect(this.musicBus);
      osc.start(bt); osc.stop(bt + bDur + 0.04);
    });
  }

  // Expressive Singing GBA / Game Boy JRPG Lead Voice with Delayed Vibrato
  _playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, timbre = 'flute', sectionIdx = 0, levelMult = 1.0) {
    const ctx = this.ctx;
    const eighth = barDur / 8;

    phraseNotes.forEach((n, idx) => {
      const t = time + n.step * eighth;
      const dur = Math.max(0.18, n.durSteps * eighth * 1.02);
      const midi = root + n.semi;
      const freq = midiToFreq(midi);

      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      let mix2Val = 0;
      let lpStart = 2400;
      let lpEnd = 1400;
      let atk = 0.025;
      let baseVel = 0.145;
      let useDelay = true;
      let useWobble = false;
      let vibDepthRatio = 0.0065;

      if (timbre === 'flute') {
        osc.setPeriodicWave(is8Bit ? this.pulse50 : this.waveTri4);
        osc2.type = 'sine';
        osc2.frequency.value = freq * 2;
        mix2Val = is8Bit ? 0.14 : 0.18;
        lpStart = is8Bit ? 2200 : 1950;
        lpEnd = 1350;
        atk = 0.045;
        baseVel = 0.148;
        vibDepthRatio = 0.0075;
      } else if (timbre === 'bamboo') {
        osc.setPeriodicWave(this.waveTri4);
        osc2.setPeriodicWave(this.pulse50);
        osc2.frequency.value = freq * 2;
        mix2Val = 0.12;
        lpStart = 1850;
        lpEnd = 1150;
        atk = 0.055;
        baseVel = 0.142;
        vibDepthRatio = 0.0085;
      } else if (timbre === 'pulse') {
        osc.setPeriodicWave(this.pulse25);
        osc2.setPeriodicWave(this.pulse125);
        osc2.frequency.value = freq;
        osc2.detune.value = 5.5;
        mix2Val = 0.32;
        lpStart = is8Bit ? 3100 : 2500;
        lpEnd = 1650;
        atk = 0.012;
        baseVel = 0.118;
        vibDepthRatio = 0.006;
      } else if (timbre === 'rhodes') {
        osc.setPeriodicWave(this.waveRhodes4);
        osc2.type = 'sine';
        osc2.frequency.value = freq * 2;
        mix2Val = 0.16;
        lpStart = 2450;
        lpEnd = 920;
        atk = 0.014;
        baseVel = 0.142;
        useWobble = true;
        vibDepthRatio = 0.003;
      } else if (timbre === 'horn') {
        osc.setPeriodicWave(is8Bit ? this.pulse25 : this.waveOrgan4);
        osc2.setPeriodicWave(this.waveTri4);
        osc2.frequency.value = freq;
        osc2.detune.value = 4.0;
        mix2Val = 0.45;
        lpStart = 1750;
        lpEnd = 1050;
        atk = 0.055;
        baseVel = 0.132;
        vibDepthRatio = 0.006;
      } else {
        osc.setPeriodicWave(this.wavePiano4);
        osc2.setPeriodicWave(is8Bit ? this.pulse125 : this.waveRhodes4);
        osc2.frequency.value = freq * 2;
        mix2Val = 0.18;
        lpStart = Math.min(3400, freq * 4.8);
        lpEnd = Math.max(580, freq * 1.6);
        atk = 0.011;
        baseVel = 0.155;
        vibDepthRatio = 0.002;
      }

      if ((timbre === 'flute' || timbre === 'bamboo' || timbre === 'horn') && idx > 0 && n.durSteps >= 3) {
        osc.frequency.setValueAtTime(freq * 0.985, t);
        osc.frequency.exponentialRampToValueAtTime(freq, t + 0.045);
      } else {
        osc.frequency.value = freq;
      }

      let vib = null;
      if (dur >= 0.34 && vibDepthRatio > 0.003) {
        vib = ctx.createOscillator();
        vib.type = 'sine';
        vib.frequency.value = timbre === 'pulse' ? 5.8 : 5.1;
        const vEnv = ctx.createGain();
        vEnv.gain.setValueAtTime(0.0001, t);
        vEnv.gain.setValueAtTime(0.0001, t + 0.13);
        vEnv.gain.linearRampToValueAtTime(freq * vibDepthRatio, t + Math.min(dur * 0.7, 0.34));
        vib.connect(vEnv);
        vEnv.connect(osc.frequency);
      }

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lpStart, t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(420, lpEnd), t + dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (sectionIdx >= 2 ? 0.16 : -0.14) + Math.sin(idx * 0.9) * 0.12;

      const env = ctx.createGain();
      const pk = baseVel * n.accent * gainScale * levelMult;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(pk, t + atk);
      if (timbre === 'piano' || timbre === 'rhodes') {
        env.gain.exponentialRampToValueAtTime(pk * 0.42, t + Math.min(dur * 0.65, 0.55));
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.22);
      } else {
        env.gain.setValueAtTime(pk * 0.86, t + dur * 0.72);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
      }

      osc.connect(lp);
      if (mix2Val > 0) {
        const g2 = ctx.createGain();
        g2.gain.value = mix2Val;
        osc2.connect(g2); g2.connect(lp);
      }
      lp.connect(pan); pan.connect(env);
      if (useWobble) env.connect(this.wobbleSend);
      else env.connect(this.musicBus);
      if (useDelay) env.connect(this.delaySend);
      env.connect(this.reverbSend);

      const stopT = t + dur + 0.28;
      osc.start(t); osc2.start(t);
      if (vib) { vib.start(t); vib.stop(stopT); }
      osc.stop(stopT); osc2.stop(stopT);
    });
  }

  // Lush Section A2/B1/B2 Harmony Shadow & Opposite-Channel GBA Counter-Melody!
  _playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, timbre = 'bell', sectionIdx = 2) {
    if (sectionIdx < 1) return;
    const ctx = this.ctx;
    const eighth = barDur / 8;
    const ladder = buildScaleLadder(scale, 1, 2);

    // 1. In Chorus (B1/B2): warm diatonic lower-3rd harmony voice shadowing held melody notes
    if (sectionIdx >= 2) {
      phraseNotes.forEach((n) => {
        if (n.durSteps < 2) return;
        const t = time + n.step * eighth + 0.014;
        const dur = Math.max(0.2, n.durSteps * eighth * 0.94);
        let idx = ladder.findIndex((s) => s >= n.semi);
        if (idx < 0) idx = ladder.length - 1;
        const harmSemi = ladder[Math.max(0, idx - 2)];
        const freq = midiToFreq(root + harmSemi);

        const osc = ctx.createOscillator();
        osc.setPeriodicWave(is8Bit ? this.pulse25 : this.waveTri4);
        osc.frequency.value = freq;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = is8Bit ? 2000 : 1650;

        const pan = ctx.createStereoPanner();
        pan.pan.value = -0.34;

        const env = ctx.createGain();
        const pk = 0.068 * gainScale;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(pk, t + 0.035);
        env.gain.setValueAtTime(pk * 0.84, t + dur * 0.72);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);

        osc.connect(lp); lp.connect(pan); pan.connect(env);
        env.connect(this.musicBus); env.connect(this.reverbSend);
        osc.start(t); osc.stop(t + dur + 0.12);
      });
    }

    // 2. Delicate sparkling GBA glockenspiel / pizzicato off-beat response echoes
    const sparkleSteps = sectionIdx >= 2 ? [2, 5, 7] : [3, 7];
    sparkleSteps.forEach((s, i) => {
      const t = time + s * eighth;
      const tone = chord.tones[(i + 2) % chord.tones.length];
      const freq = midiToFreq(root + 12 + tone);
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(timbre === 'pizz' ? this.wavePluck4 : (is8Bit ? this.pulse125 : this.waveRhodes4));
      osc.frequency.value = freq;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = timbre === 'pizz' ? 1900 : 3200;

      const pan = ctx.createStereoPanner();
      pan.pan.value = i % 2 === 0 ? 0.44 : -0.44;

      const env = ctx.createGain();
      const pk = (sectionIdx >= 2 ? 0.056 : 0.042) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(pk, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + 0.72);
    });
  }

  // ==========================================================================
  // 14 MULTI-VOICE GAME BOY / GBA JRPG STATION ARRANGEMENTS
  // ==========================================================================

  // 1. SIMULATED HANDHELD GUITAR + GBA OCARINA LEAD & WARM STRINGS
  _playHandheldGuitarBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, isTurnaround, phraseNotes, rng } = c;
    const ctx = this.ctx;
    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = is8Bit ? 240 : 190;
    body.Q.value = 1.3;
    body.gain.value = 4.0;
    body.connect(this.musicBus);
    body.connect(this.reverbSend);

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'steady');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 1.05 : 0.72);

    const patterns = [
      [0, 2, 3, 1, 4, 2, 3, 4],
      [0, 1, 2, 4, 3, 2, 4, 3],
      [0, 2, 4, 3, 1, 2, 4, 3]
    ];
    const pat = patterns[Math.floor(rng() * patterns.length)];
    const eighth = barDur / 8;
    pat.forEach((ci, step) => {
      const t = time + step * eighth + (rng() - 0.5) * 0.008;
      const midi = root + chord.tones[ci % chord.tones.length];
      const freq = midiToFreq(midi);
      const dur = is8Bit ? 1.1 : 1.45;

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.setPeriodicWave(this.wavePluck4);
      oscB.setPeriodicWave(is8Bit ? this.pulse25 : this.waveTri4);
      if (isTurnaround && step === 7) {
        oscA.frequency.setValueAtTime(midiToFreq(midi - 2), t);
        oscA.frequency.exponentialRampToValueAtTime(freq, t + 0.045);
        oscB.frequency.setValueAtTime(midiToFreq(midi - 2), t);
        oscB.frequency.exponentialRampToValueAtTime(freq, t + 0.045);
      } else {
        oscA.frequency.value = freq;
        oscB.frequency.value = freq;
      }
      oscB.detune.value = 2.5;

      const mixB = ctx.createGain();
      mixB.gain.value = is8Bit ? 0.30 : 0.25;
      const pluckLP = ctx.createBiquadFilter();
      pluckLP.type = 'lowpass';
      pluckLP.frequency.setValueAtTime(Math.min(3000, freq * 5.2), t);
      pluckLP.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.4), t + 0.5);
      const pan = ctx.createStereoPanner();
      pan.pan.value = -0.26 + (ci - 2) * 0.1;

      const env = ctx.createGain();
      const accent = (step === 0 || step === 4) ? 1.15 : 0.92;
      const vel = 0.125 * accent * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel, t + 0.008);
      env.gain.exponentialRampToValueAtTime(vel * 0.38, t + 0.36);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      oscA.connect(pluckLP); oscB.connect(mixB); mixB.connect(pluckLP);
      pluckLP.connect(pan); pan.connect(env); env.connect(body);
      oscA.start(t); oscB.start(t);
      oscA.stop(t + dur + 0.04); oscB.stop(t + dur + 0.04);
    });

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, is8Bit ? 'pulse' : 'flute', sectionIdx, 0.95);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'pizz', sectionIdx);
  }

  // 2. SIMULATED HANDHELD FANTASY HARP / LUTE + SINGING OCARINA & STRINGS
  _playHandheldHarpBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes, rng } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'pedal');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 1.1 : 0.8);

    const steps = 8;
    const stepDur = barDur / steps;
    const order = sectionB ? [0, 2, 4, 3, 2, 4, 1, 3] : [0, 1, 2, 4, 3, 2, 4, 1];
    for (let i = 0; i < steps; i++) {
      const t = time + i * stepDur;
      const semi = chord.tones[order[i] % chord.tones.length];
      const freq = midiToFreq(root + semi + (i === 4 ? 12 : 0));
      const dur = 1.5;

      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.pulse25 : this.wavePluck4);
      osc.frequency.value = freq;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(2800, freq * 4.6), t);
      lp.frequency.exponentialRampToValueAtTime(440, t + 0.6);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.34 : 0.34);

      const env = ctx.createGain();
      const vel = ((i === 0 || i === 4) ? 0.13 : 0.095 + rng() * 0.02) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel, t + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.reverbSend);
      osc.start(t); osc.stop(t + dur + 0.05);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, 'flute', sectionIdx, 1.0);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // 3. CLASSIC 8-BIT/GBA ADVENTURE CHIPTUNE (BOUNCY BASS + ARPS + SINGING PULSE DUET)
  _playChiptuneBar(c) {
    const { time, root, chord, nextChord, scale, barDur, drift, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;
    const chipBus = ctx.createBiquadFilter();
    chipBus.type = 'lowpass';
    chipBus.frequency.value = is8Bit ? 3900 : 3400;
    chipBus.connect(this.musicBus);
    chipBus.connect(this.delaySend);

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, true, drift === 'STILL' ? 'steady' : 'bounce');

    if (sectionIdx >= 1) {
      this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 0.92 : 0.65, 1.15);
    }

    const arpSteps = drift === 'STILL' ? 8 : 16;
    const stepDur = barDur / arpSteps;
    const arpTones = chord.tones.slice(0, 4);
    for (let i = 0; i < arpSteps; i++) {
      const t = time + i * stepDur;
      const idx = sectionB ? ((i * 3) % arpTones.length) : (i % arpTones.length);
      const semi = arpTones[idx];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pulse25);
      osc.frequency.value = midiToFreq(root + semi + (i % 8 >= 4 ? 12 : 0));
      const pan = ctx.createStereoPanner();
      pan.pan.value = i % 2 === 0 ? -0.36 : 0.36;
      const env = ctx.createGain();
      const peak = (drift === 'STILL' ? 0.068 : (i % 4 === 0 ? 0.078 : 0.058)) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 0.88);
      osc.connect(pan); pan.connect(env); env.connect(chipBus);
      osc.start(t); osc.stop(t + stepDur + 0.03);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, true, 'pulse', sectionIdx, 1.05);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, true, 'bell', sectionIdx);
  }

  // 4. HANDHELD LO-FI RHODES + VELVET GBA STRINGS + SOULFUL MELODY
  _playHandheldLofiBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'steady');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 0.88 : 0.6, 0.85);

    const strikeChord = (startTime, notes, dur, velMult) => {
      notes.forEach((semi, idx) => {
        const t = startTime + idx * 0.022;
        const freq = midiToFreq(root + semi);
        const osc = ctx.createOscillator();
        osc.setPeriodicWave(is8Bit ? this.pulse25 : this.waveRhodes4);
        osc.frequency.value = freq;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(Math.min(2400, freq * 4.2), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.4), t + dur * 0.85);
        const pan = ctx.createStereoPanner();
        pan.pan.value = (idx - 2) * 0.16;
        const env = ctx.createGain();
        const pk = (idx === 0 ? 0.105 : 0.078) * velMult * gainScale;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(pk, t + 0.015);
        env.gain.exponentialRampToValueAtTime(pk * 0.48, t + dur * 0.52);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(lp); lp.connect(pan); pan.connect(env);
        env.connect(this.wobbleSend); env.connect(this.reverbSend);
        osc.start(t); osc.stop(t + dur + 0.05);
      });
    };

    strikeChord(time, chord.tones, barDur * 0.68, 1.0);
    strikeChord(time + barDur * 0.625, chord.tones.slice(1), barDur * 0.42, 0.72);

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, 'rhodes', sectionIdx, 0.96);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // 5. HANDHELD FELT PIANO + WARM GBA STRINGS & SINGING MELODY (ZERO WRONG 3RDS!)
  _playHandheldPianoBar(c) {
    const { time, root, chord, nextChord, scale, barDur, drift, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes, rng } = c;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'pedal');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 1.0 : 0.72);

    const lhSteps = drift === 'STILL' ? 4 : 8;
    const lhDur = barDur / lhSteps;
    const lhOrder = [0, 2, 3, 2, 1, 3, 4, 2];
    for (let j = 0; j < lhSteps; j++) {
      const lt = time + j * lhDur + rng() * 0.008;
      const semi = chord.tones[lhOrder[j] % chord.tones.length];
      const vel = (j === 0 ? 0.135 : (j === 4 ? 0.115 : 0.088)) * gainScale;
      this._playFeltPianoNote(lt, root + semi, vel, Math.min(2.1, barDur * 0.85), is8Bit);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, 'piano', sectionIdx, 1.02);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  _playFeltPianoNote(time, midi, vel, dur = 2.2, is8Bit = false) {
    const ctx = this.ctx;
    const freq = midiToFreq(midi);

    const o1 = ctx.createOscillator();
    o1.setPeriodicWave(this.wavePiano4);
    o1.frequency.value = freq;

    const o2 = ctx.createOscillator();
    o2.setPeriodicWave(is8Bit ? this.pulse125 : this.waveTri4);
    o2.frequency.value = freq * 2;
    const h2 = ctx.createGain();
    h2.gain.setValueAtTime(is8Bit ? 0.20 : 0.16, time);
    h2.gain.exponentialRampToValueAtTime(0.001, time + 0.65);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3200, freq * 4.4), time);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), time + 1.2);

    const pan = ctx.createStereoPanner();
    pan.pan.value = clamp(((midi - 60) / 24) * 0.5, -0.55, 0.55);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.011);
    env.gain.exponentialRampToValueAtTime(vel * 0.36, time + 0.62);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    o1.connect(lp); o2.connect(h2); h2.connect(lp);
    lp.connect(pan); pan.connect(env);
    env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
    o1.start(time); o2.start(time);
    o1.stop(time + dur + 0.08); o2.stop(time + dur + 0.08);
  }

  // 6. HANDHELD MUSIC BOX / CELESTA + LULLABY STRINGS & SINGING CELESTA THEME
  _playHandheldMusicBoxBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'waltz');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 0.95 : 0.72, 0.9);

    const steps = 8;
    const stepDur = barDur / steps;
    const order = [0, 2, 3, 2, 1, 3, 4, 2];
    for (let i = 0; i < steps; i++) {
      const t = time + i * stepDur;
      const semi = chord.tones[order[i] % chord.tones.length];
      const freq = midiToFreq(root + 12 + semi);

      const tine = ctx.createOscillator();
      tine.setPeriodicWave(is8Bit ? this.pulse125 : this.waveRhodes4);
      tine.frequency.value = freq;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 3400;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.42 : 0.42);
      const env = ctx.createGain();
      const pk = (i % 2 === 0 ? 0.095 : 0.072) * gainScale;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(pk, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);

      tine.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      tine.start(t); tine.stop(t + 1.45);
    }

    this._playJrpgLeadVoice(time, root + 12, phraseNotes, barDur, gainScale, is8Bit, 'piano', sectionIdx, 0.72);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // 7. HANDHELD OCARINA / WOODEN FLUTE + CELTIC HARP + WARM STRINGS
  _playHandheldFluteBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'waltz');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 1.05 : 0.78);

    const stepDur = barDur / 8;
    const harpPat = [0, 1, 2, 3, 2, 4, 3, 2];
    for (let i = 0; i < 8; i++) {
      const ht = time + i * stepDur;
      const hOsc = ctx.createOscillator();
      hOsc.setPeriodicWave(this.wavePluck4);
      hOsc.frequency.value = midiToFreq(root + chord.tones[harpPat[i] % chord.tones.length]);
      const hLp = ctx.createBiquadFilter();
      hLp.type = 'lowpass'; hLp.frequency.value = 1650;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.32 : 0.32);
      const hEnv = ctx.createGain();
      hEnv.gain.setValueAtTime(0.0001, ht);
      hEnv.gain.linearRampToValueAtTime((i % 4 === 0 ? 0.11 : 0.082) * gainScale, ht + 0.009);
      hEnv.gain.exponentialRampToValueAtTime(0.0001, ht + barDur * 0.45);
      hOsc.connect(hLp); hLp.connect(pan); pan.connect(hEnv);
      hEnv.connect(this.musicBus); hEnv.connect(this.reverbSend);
      hOsc.start(ht); hOsc.stop(ht + barDur * 0.5);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, 'flute', sectionIdx, 1.08);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'pizz', sectionIdx);
  }

  // 8. HANDHELD KALIMBA / MARIMBA + TROPICAL GBA STRINGS & FLUTE LEAD
  _playHandheldKalimbaBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'waltz');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 0.92 : 0.65);

    const stepDur = barDur / 8;
    const pat = sectionB ? [0, 3, 2, 4, 1, 4, 3, 2] : [0, 2, 1, 3, 4, 2, 3, 1];
    for (let i = 0; i < 8; i++) {
      const kt = time + i * stepDur;
      const semi = chord.tones[pat[i] % chord.tones.length];
      const freq = midiToFreq(root + semi + (i % 4 === 3 ? 12 : 0));

      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.waveTri4 : this.waveRhodes4);
      osc.frequency.value = freq;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = Math.min(2600, freq * 3.4);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.38 : 0.38);
      const env = ctx.createGain();
      const pk = (i % 3 === 0 ? 0.135 : 0.098) * gainScale;
      env.gain.setValueAtTime(0.0001, kt);
      env.gain.linearRampToValueAtTime(pk, kt + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, kt + 0.58);

      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(kt); osc.stop(kt + 0.65);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, is8Bit ? 'pulse' : 'flute', sectionIdx, 0.92);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // 9. HANDHELD MIDNIGHT JAZZ (DIATONIC WALKING BASS + VIBRAPHONE CHORDS + COOL LEAD)
  _playHandheldJazzBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'walk');

    if (sectionIdx >= 1) {
      this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 0.72 : 0.48, 0.8);
    }

    [0, 0.625].forEach((pos, cIdx) => {
      const ct = time + pos * barDur;
      const dur = cIdx === 0 ? barDur * 0.62 : barDur * 0.44;
      const notes = cIdx === 0 ? chord.tones : chord.tones.slice(1);
      notes.forEach((semi, nIdx) => {
        const t = ct + nIdx * 0.018;
        const osc = ctx.createOscillator();
        osc.setPeriodicWave(is8Bit ? this.pulse25 : this.waveRhodes4);
        osc.frequency.value = midiToFreq(root + semi);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 2150;
        const env = ctx.createGain();
        const pk = (nIdx === 0 ? 0.105 : 0.078) * (cIdx === 0 ? 1.0 : 0.76) * gainScale;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(pk, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(lp); lp.connect(env);
        env.connect(this.wobbleSend); env.connect(this.reverbSend);
        osc.start(t); osc.stop(t + dur + 0.05);
      });
    });

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, 'rhodes', sectionIdx, 0.98);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // 10. HANDHELD WATCHTOWER HORN & NOBLE GBA ORCHESTRAL STRINGS
  _playHandheldBrassBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'steady');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 1.25 : 0.98, 1.12);

    const stepDur = barDur / 4;
    for (let i = 0; i < 4; i++) {
      const pt = time + i * stepDur;
      const pOsc = ctx.createOscillator();
      pOsc.setPeriodicWave(this.wavePluck4);
      pOsc.frequency.value = midiToFreq(root + chord.tones[i % chord.tones.length]);
      const pLp = ctx.createBiquadFilter();
      pLp.type = 'lowpass'; pLp.frequency.value = 1400;
      const pEnv = ctx.createGain();
      pEnv.gain.setValueAtTime(0.0001, pt);
      pEnv.gain.linearRampToValueAtTime(0.095 * gainScale, pt + 0.012);
      pEnv.gain.exponentialRampToValueAtTime(0.0001, pt + stepDur * 0.95);
      pOsc.connect(pLp); pLp.connect(pEnv);
      pEnv.connect(this.musicBus); pEnv.connect(this.reverbSend);
      pOsc.start(pt); pOsc.stop(pt + stepDur + 0.05);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, 'horn', sectionIdx, 1.04);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'pizz', sectionIdx);
  }

  // 11. HANDHELD EASTERN KOTO + SHAKUHACHI BAMBOO FLUTE & ZEN STRINGS
  _playHandheldKotoBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'pedal');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 0.85 : 0.62, 0.82);

    const stepDur = barDur / 8;
    const order = sectionB ? [0, 3, 2, 4, 3, 1, 4, 2] : [0, 1, 3, 2, 4, 3, 2, 1];
    for (let i = 0; i < 8; i++) {
      const kt = time + i * stepDur;
      const semi = chord.tones[order[i] % chord.tones.length];
      const freq = midiToFreq(root + semi);
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.pulse125 : this.wavePluck4);
      if (i === 0 || i === 4) {
        osc.frequency.setValueAtTime(freq * 1.032, kt);
        osc.frequency.exponentialRampToValueAtTime(freq, kt + 0.06);
      } else {
        osc.frequency.value = freq;
      }
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(3200, freq * 4.8), kt);
      lp.frequency.exponentialRampToValueAtTime(480, kt + 0.55);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.36 : 0.36);
      const env = ctx.createGain();
      const pk = (i === 0 || i === 4 ? 0.135 : 0.092) * gainScale;
      env.gain.setValueAtTime(0.0001, kt);
      env.gain.linearRampToValueAtTime(pk, kt + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, kt + 1.35);
      osc.connect(lp); lp.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(kt); osc.stop(kt + 1.45);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, 'bamboo', sectionIdx, 0.96);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // 12. HANDHELD CATHEDRAL ORGAN / SANCTUARY WORSHIP + SHIMMER HARP & CHOIR LEAD
  _playHandheldOrganBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'pedal');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 1.3 : 1.05, 1.2);

    const pulseCount = sectionB ? 8 : 4;
    const pStep = barDur / pulseCount;
    for (let i = 0; i < pulseCount; i++) {
      const pt = time + i * pStep;
      const semi = chord.tones[i % chord.tones.length];
      const sh = ctx.createOscillator();
      sh.setPeriodicWave(is8Bit ? this.pulse125 : this.waveRhodes4);
      sh.frequency.value = midiToFreq(root + semi + 12);
      const pan = ctx.createStereoPanner();
      pan.pan.value = i % 2 === 0 ? -0.4 : 0.4;
      const sEnv = ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, pt);
      sEnv.gain.linearRampToValueAtTime(0.056 * gainScale, pt + 0.025);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, pt + pStep * 1.35);
      sh.connect(pan); pan.connect(sEnv);
      sEnv.connect(this.delaySend); sEnv.connect(this.reverbSend);
      sh.start(pt); sh.stop(pt + pStep * 1.45);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, sectionB ? 'horn' : 'flute', sectionIdx, 0.94);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // 13. HANDHELD CARILLON BELLS + WARM SANCTUARY STRINGS & SINGING FLUTE
  _playHandheldBellBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'pedal');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 1.05 : 0.85, 1.05);

    const count = sectionB ? 6 : 4;
    const bStep = barDur / count;
    for (let i = 0; i < count; i++) {
      const bt = time + i * bStep;
      const semi = chord.tones[i % chord.tones.length];
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(is8Bit ? this.pulse125 : this.waveRhodes4);
      osc.frequency.value = midiToFreq(root + 12 + semi);
      const pan = ctx.createStereoPanner();
      pan.pan.value = -0.45 + (i / Math.max(1, count - 1)) * 0.9;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, bt);
      env.gain.linearRampToValueAtTime(0.082 * gainScale, bt + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, bt + 1.8);
      osc.connect(pan); pan.connect(env);
      env.connect(this.musicBus); env.connect(this.delaySend); env.connect(this.reverbSend);
      osc.start(bt); osc.stop(bt + 1.9);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, 'flute', sectionIdx, 0.92);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // 14. HANDHELD DREAMY 8-BIT/16-BIT POLYSYNTH PAD + CHIP ARP + SINGING LEAD
  _playHandheldSynthBar(c) {
    const { time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, sectionIdx, sectionB, phraseNotes } = c;
    const ctx = this.ctx;

    this._playJrpgBass(time, root, chord, nextChord, scale, barDur, gainScale, is8Bit, 'steady');
    this._playJrpgWarmStrings(time, root, chord, barDur, gainScale, is8Bit, sectionB ? 1.22 : 1.0, 1.15);

    const shimmerCount = is8Bit ? 8 : (sectionB ? 8 : 4);
    const sStep = barDur / shimmerCount;
    for (let i = 0; i < shimmerCount; i++) {
      const st = time + i * sStep;
      const semi = chord.tones[i % chord.tones.length];
      const sh = ctx.createOscillator();
      sh.setPeriodicWave(is8Bit ? this.pulse25 : this.waveRhodes4);
      sh.frequency.value = midiToFreq(root + 12 + semi);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.46 : 0.46);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(0.056 * gainScale, st + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, st + sStep * 1.25);
      sh.connect(pan); pan.connect(env);
      env.connect(this.delaySend); env.connect(this.reverbSend);
      sh.start(st); sh.stop(st + sStep * 1.35);
    }

    this._playJrpgLeadVoice(time, root, phraseNotes, barDur, gainScale, is8Bit, is8Bit ? 'pulse' : 'flute', sectionIdx, 0.96);
    this._playJrpgCounterVoice(time, root, phraseNotes, chord, scale, barDur, gainScale, is8Bit, 'bell', sectionIdx);
  }

  // ==========================================================================
  // 16-BIT GBA STARTUP BOOT JINGLE & HARDWARE POWER-OFF CAPACITOR THUMP
  // ==========================================================================
  playGbaBootJingle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const trigger = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;

      // Crisp mechanical power slide switch clack (when UI clicks are enabled)
      if (this.uiClicksEnabled) {
        this._synthUiSound('powerOn');
      }

      // Dedicated stereo jingle bus routed cleanly to output (independent of transportGain)
      const jBus = this.ctx.createGain();
      jBus.gain.value = 0.42;
      const jLP = this.ctx.createBiquadFilter();
      jLP.type = 'lowpass';
      jLP.frequency.value = 5400;
      jBus.connect(jLP);
      jLP.connect(this.ctx.destination);

      // 1. Rising 16-bit crystal arpeggio synced to A-E-T-H-E-R-0-1 letter drops (0.08s -> 0.46s)
      const arp = [
        { freq: 523.25, t: 0.08, dur: 0.24, pan: -0.42, vel: 0.24 }, // C5
        { freq: 783.99, t: 0.165, dur: 0.24, pan: -0.22, vel: 0.26 }, // G5
        { freq: 987.77, t: 0.25, dur: 0.26, pan: 0.0,   vel: 0.28 }, // B5
        { freq: 1174.66, t: 0.335, dur: 0.28, pan: 0.22, vel: 0.29 }, // D6
        { freq: 1318.51, t: 0.42, dur: 0.32, pan: 0.42,  vel: 0.30 }  // E6
      ];
      arp.forEach((n) => {
        const st = now + n.t;
        const o1 = this.ctx.createOscillator();
        const o2 = this.ctx.createOscillator();
        o1.setPeriodicWave(this.waveRhodes4 || this.pulse25);
        o2.setPeriodicWave(this.pulse125 || this.pulse25);
        o1.frequency.value = n.freq;
        o2.frequency.value = n.freq * 2;
        const g2 = this.ctx.createGain();
        g2.gain.value = 0.16;
        const pan = this.ctx.createStereoPanner();
        pan.pan.value = n.pan;
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, st);
        env.gain.linearRampToValueAtTime(n.vel, st + 0.009);
        env.gain.exponentialRampToValueAtTime(0.0001, st + n.dur);
        o1.connect(pan); o2.connect(g2); g2.connect(pan);
        pan.connect(env); env.connect(jBus);
        o1.start(st); o2.start(st);
        o1.stop(st + n.dur + 0.04); o2.stop(st + n.dur + 0.04);
      });

      // 2. Iconic shimmering 16-bit GBA "ba-DING!" chime synced to logo shine glint (0.56s -> 1.65s)
      const ding = [
        // Warm pickup "ba-"
        { freq: 783.99,  t: 0.54, dur: 0.18, pan: -0.15, vel: 0.30, wave: 'rhodes' }, // G5
        // Shimmering "-DING!" crystalline major-9th bell chord
        { freq: 1046.50, t: 0.63, dur: 1.02, pan: -0.32, vel: 0.34, wave: 'bell' },   // C6
        { freq: 1318.51, t: 0.635, dur: 0.98, pan: 0.28, vel: 0.24, wave: 'bell' },   // E6
        { freq: 1567.98, t: 0.64, dur: 0.94, pan: -0.18, vel: 0.22, wave: 'bell' },   // G6
        { freq: 2093.00, t: 0.645, dur: 0.88, pan: 0.36, vel: 0.16, wave: 'bell' },   // C7 sparkle
        // Warm 16-bit triangle foundation chord cushion underneath
        { freq: 261.63,  t: 0.62, dur: 0.95, pan: 0.0,   vel: 0.28, wave: 'tri' },    // C4
        { freq: 392.00,  t: 0.625, dur: 0.92, pan: -0.2, vel: 0.18, wave: 'tri' },    // G4
        { freq: 587.33,  t: 0.63, dur: 0.90, pan: 0.2,   vel: 0.14, wave: 'tri' }     // D5 (add9 warmth!)
      ];

      ding.forEach((n) => {
        const st = now + n.t;
        const o1 = this.ctx.createOscillator();
        const o2 = this.ctx.createOscillator();
        if (n.wave === 'tri') {
          o1.setPeriodicWave(this.waveTri4);
          o2.type = 'sine';
          o2.frequency.value = n.freq * 2;
        } else if (n.wave === 'rhodes') {
          o1.setPeriodicWave(this.waveRhodes4);
          o2.type = 'sine';
          o2.frequency.value = n.freq * 2;
        } else {
          // Crystalline 16-bit FM-bell shimmer (detuned stereo overtone)
          o1.type = 'sine';
          o2.type = 'sine';
          o2.frequency.value = n.freq * 2.003;
        }
        o1.frequency.value = n.freq;

        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(n.wave === 'bell' ? 0.28 : 0.14, st);
        g2.gain.exponentialRampToValueAtTime(0.001, st + n.dur * 0.55);

        const pan = this.ctx.createStereoPanner();
        pan.pan.value = n.pan;

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, st);
        env.gain.linearRampToValueAtTime(n.vel, st + 0.009);
        env.gain.exponentialRampToValueAtTime(n.vel * 0.38, st + Math.min(0.28, n.dur * 0.35));
        env.gain.exponentialRampToValueAtTime(0.0001, st + n.dur);

        o1.connect(pan); o2.connect(g2); g2.connect(pan);
        pan.connect(env); env.connect(jBus);
        o1.start(st); o2.start(st);
        o1.stop(st + n.dur + 0.05); o2.stop(st + n.dur + 0.05);
      });

      setTimeout(() => {
        try { jBus.disconnect(); jLP.disconnect(); } catch (_) {}
      }, 1900);
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  playGbaPowerOffSound() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (this.uiClicksEnabled) {
      this._synthUiSound('powerOff');
    }

    // Authentic subtle GBA speaker power-rail discharge "thwup" as voltage collapses
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(94, now);
    thump.frequency.exponentialRampToValueAtTime(28, now + 0.055);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    thump.connect(lp); lp.connect(env); env.connect(ctx.destination);
    thump.start(now); thump.stop(now + 0.08);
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
