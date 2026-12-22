// ============================================================================
// AETHER-01 // BUILT-IN PRESETS & CHANNEL METADATA
// ============================================================================

export const CHANNEL_MODES = {
  noise: [
    { id: 'white', label: 'WHITE', full: 'White Noise' },
    { id: 'pink', label: 'PINK', full: 'Pink Noise' },
    { id: 'brown', label: 'BROWN', full: 'Brown Noise' },
    { id: 'fan', label: 'FAN HUM', full: 'Studio Fan Hum' }
  ],
  rain: [
    { id: 'drizzle', label: 'DRIZZLE', full: 'Soft Drizzle' },
    { id: 'downpour', label: 'DOWNPOUR', full: 'Heavy Downpour' },
    { id: 'rooftin', label: 'ROOF TIN', full: 'Roof Tin Rain' },
    { id: 'thunder', label: 'THUNDER', full: 'Distant Thunder' }
  ],
  nature: [
    { id: 'forest', label: 'FOREST', full: 'Night Forest' },
    { id: 'wind', label: 'PINE WND', full: 'Pine Wind' },
    { id: 'crickets', label: 'CRICKETS', full: 'Night Crickets' },
    { id: 'surf', label: 'OCEAN', full: 'Ocean Surf' }
  ],
  hearth: [
    { id: 'fire', label: 'FIRE', full: 'Crackling Fire' },
    { id: 'vinyl', label: 'VINYL', full: 'Vinyl Crackle' },
    { id: 'train', label: 'TRAIN', full: 'Train Cabin' },
    { id: 'creek', label: 'CREEK', full: 'Forest Creek' }
  ]
};

export const MUSIC_KEYS = ['C', 'D', 'F', 'G', 'A'];
export const MUSIC_DRIFTS = ['SLOW', 'MED', 'STILL'];
export const TIMER_STEPS = [0, 15, 30, 45, 60, 90];

export const BUILTIN_PRESETS = [
  {
    id: 'night-watch',
    name: '01 NIGHT WATCH',
    channels: {
      noise:  { level: 34, mode: 'brown',   muted: false },
      rain:   { level: 62, mode: 'drizzle', muted: false },
      nature: { level: 24, mode: 'forest',  muted: false },
      hearth: { level: 18, mode: 'vinyl',   muted: true }
    },
    music: { enabled: true, bank: 'pads', level: 48, key: 'D', drift: 'SLOW' },
    filter: 66
  },
  {
    id: 'rainy-study',
    name: '02 RAINY STUDY',
    channels: {
      noise:  { level: 22, mode: 'pink',    muted: false },
      rain:   { level: 68, mode: 'rooftin', muted: false },
      nature: { level: 0,  mode: 'wind',    muted: true },
      hearth: { level: 36, mode: 'vinyl',   muted: false }
    },
    music: { enabled: true, bank: 'lofi', level: 58, key: 'F', drift: 'MED' },
    filter: 72
  },
  {
    id: 'upper-room',
    name: '03 UPPER ROOM',
    channels: {
      noise:  { level: 28, mode: 'pink',    muted: false },
      rain:   { level: 38, mode: 'drizzle', muted: false },
      nature: { level: 15, mode: 'wind',    muted: true },
      hearth: { level: 0,  mode: 'fire',    muted: true }
    },
    music: { enabled: true, bank: 'worship', level: 66, key: 'G', drift: 'SLOW' },
    filter: 76
  },
  {
    id: 'cabin-hearth',
    name: '04 CABIN HEARTH',
    channels: {
      noise:  { level: 25, mode: 'brown',   muted: false },
      rain:   { level: 44, mode: 'rooftin', muted: false },
      nature: { level: 34, mode: 'wind',    muted: false },
      hearth: { level: 74, mode: 'fire',    muted: false }
    },
    music: { enabled: true, bank: 'piano', level: 40, key: 'C', drift: 'SLOW' },
    filter: 62
  },
  {
    id: 'deep-sleep',
    name: '05 DEEP SLEEP',
    channels: {
      noise:  { level: 72, mode: 'brown',   muted: false },
      rain:   { level: 46, mode: 'downpour', muted: false },
      nature: { level: 18, mode: 'surf',    muted: false },
      hearth: { level: 0,  mode: 'fire',    muted: true }
    },
    music: { enabled: false, bank: 'pads', level: 26, key: 'D', drift: 'STILL' },
    filter: 38
  },
  {
    id: 'pine-ridge',
    name: '06 PINE RIDGE',
    channels: {
      noise:  { level: 18, mode: 'pink',    muted: false },
      rain:   { level: 0,  mode: 'drizzle', muted: true },
      nature: { level: 70, mode: 'wind',    muted: false },
      hearth: { level: 54, mode: 'creek',   muted: false }
    },
    music: { enabled: true, bank: 'piano', level: 46, key: 'A', drift: 'SLOW' },
    filter: 78
  },
  {
    id: 'midnight-train',
    name: '07 MIDNIGHT TRAIN',
    channels: {
      noise:  { level: 32, mode: 'fan',     muted: false },
      rain:   { level: 52, mode: 'drizzle', muted: false },
      nature: { level: 0,  mode: 'forest',  muted: true },
      hearth: { level: 78, mode: 'train',   muted: false }
    },
    music: { enabled: true, bank: 'lofi', level: 44, key: 'C', drift: 'SLOW' },
    filter: 56
  },
  {
    id: 'coastal-drift',
    name: '08 COASTAL DRIFT',
    channels: {
      noise:  { level: 26, mode: 'pink',    muted: false },
      rain:   { level: 22, mode: 'drizzle', muted: false },
      nature: { level: 78, mode: 'surf',    muted: false },
      hearth: { level: 0,  mode: 'creek',   muted: true }
    },
    music: { enabled: true, bank: 'pads', level: 52, key: 'F', drift: 'STILL' },
    filter: 68
  },
  {
    id: 'lofi-loft',
    name: '09 LO-FI LOFT',
    channels: {
      noise:  { level: 24, mode: 'fan',     muted: false },
      rain:   { level: 38, mode: 'drizzle', muted: false },
      nature: { level: 14, mode: 'crickets', muted: true },
      hearth: { level: 48, mode: 'vinyl',   muted: false }
    },
    music: { enabled: true, bank: 'lofi', level: 68, key: 'D', drift: 'MED' },
    filter: 74
  },
  {
    id: 'felt-and-rain',
    name: '10 FELT & RAIN',
    channels: {
      noise:  { level: 15, mode: 'pink',    muted: false },
      rain:   { level: 64, mode: 'drizzle', muted: false },
      nature: { level: 26, mode: 'crickets', muted: false },
      hearth: { level: 22, mode: 'vinyl',   muted: false }
    },
    music: { enabled: true, bank: 'piano', level: 64, key: 'G', drift: 'SLOW' },
    filter: 80
  },
  {
    id: 'thunder-sanctuary',
    name: '11 THUNDER SANCTUARY',
    channels: {
      noise:  { level: 36, mode: 'brown',   muted: false },
      rain:   { level: 76, mode: 'thunder', muted: false },
      nature: { level: 22, mode: 'forest',  muted: false },
      hearth: { level: 38, mode: 'fire',    muted: false }
    },
    music: { enabled: true, bank: 'worship', level: 56, key: 'C', drift: 'STILL' },
    filter: 60
  },
  {
    id: 'solar-drone',
    name: '12 SOLAR DRONE',
    channels: {
      noise:  { level: 30, mode: 'white',   muted: false },
      rain:   { level: 0,  mode: 'drizzle', muted: true },
      nature: { level: 42, mode: 'wind',    muted: false },
      hearth: { level: 28, mode: 'creek',   muted: false }
    },
    music: { enabled: true, bank: 'pads', level: 70, key: 'A', drift: 'STILL' },
    filter: 70
  }
];
