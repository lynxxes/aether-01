// ============================================================================
// AETHER-01 // 12 CHASSIS THEMES, 12 LCD THEMES & 15 PROCEDURAL PRESETS
// ============================================================================

export const CHASSIS_THEMES = [
  { id: 'obsidian',   name: 'OBSIDIAN',   sub: 'AA-2400 Matte Charcoal', swatch: '#1e2024', accent: '#ff7020', metaColor: '#18191c' },
  { id: 'archival',   name: 'ARCHIVAL',   sub: 'FOLIO-01 Warm Putty',    swatch: '#dfd8c8', accent: '#c99b49', metaColor: '#dfd8c8' },
  { id: 'walnut',     name: 'WALNUT',     sub: 'Oiled Studio Wood',      swatch: '#3a271c', accent: '#d97b28', metaColor: '#2c1d14' },
  { id: 'ceramic',    name: 'CERAMIC',    sub: 'Braun Snow White',       swatch: '#ecece8', accent: '#e0531f', metaColor: '#e6e6e2' },
  { id: 'olive-drab', name: 'OLIVE DRAB', sub: 'Field Recorder Alloy',   swatch: '#464d3d', accent: '#e69b28', metaColor: '#3a4033' },
  { id: 'cobalt',     name: 'COBALT',     sub: 'Anodized Hi-Fi Navy',    swatch: '#1f2d46', accent: '#ff8a2a', metaColor: '#192438' },
  { id: 'crimson',    name: 'CRIMSON',    sub: 'Famicom Burgundy',       swatch: '#592026', accent: '#f0b849', metaColor: '#48191e' },
  { id: 'titanium',   name: 'TITANIUM',   sub: 'Bead-Blasted Silver',    swatch: '#a6aab0', accent: '#e65b1c', metaColor: '#94989e' },
  { id: 'mustard',    name: 'MUSTARD',    sub: '70s Industrial Ochre',   swatch: '#c89b3c', accent: '#232220', metaColor: '#b58930' },
  { id: 'forest',     name: 'FOREST',     sub: 'British Racing Green',   swatch: '#1f3a2e', accent: '#e0a23b', metaColor: '#182e24' },
  { id: 'atomic',     name: 'ATOMIC',     sub: 'Smoked Indigo Shell',    swatch: '#2a2540', accent: '#ff8e3c', metaColor: '#211d33' },
  { id: 'copper',     name: 'COPPER',     sub: 'Burnished Patina',       swatch: '#5e3828', accent: '#f2b149', metaColor: '#4a2b1f' }
];

export const LCD_THEMES = [
  { id: 'sage-lcd',    name: 'SAGE LCD',    sub: 'Backlit Olive Matrix',  swatch: '#a6b189', fg: '#1d2415' },
  { id: 'amber-crt',   name: 'AMBER CRT',   sub: 'Phosphor Warm Amber',   swatch: '#1b1104', fg: '#ffb338' },
  { id: 'paper-eink',  name: 'PAPER E-INK', sub: 'FOLIO Archival Paper',  swatch: '#eceae1', fg: '#1e1d1a' },
  { id: 'game-dmg',    name: 'GAME DMG',    sub: '1989 Dot-Matrix Green', swatch: '#8bac0f', fg: '#0f380f' },
  { id: 'crimson-led', name: 'CRIMSON LED', sub: 'Studio Broadcast Red',  swatch: '#1c0809', fg: '#ff4838' },
  { id: 'ice-backlit', name: 'ICE EL',      sub: 'Indiglo Cyan Backlit',  swatch: '#0a222b', fg: '#5ef2ff' },
  { id: 'phosphor-p1', name: 'PHOSPHOR P1', sub: 'Oscilloscope Emerald',  swatch: '#06170b', fg: '#3dff78' },
  { id: 'mono-silver', name: 'MONO SILVER', sub: 'Reflective Pocket LCD', swatch: '#c5ccc8', fg: '#171c1b' },
  { id: 'vfd-teal',    name: 'VFD TEAL',    sub: '80s Hi-Fi Fluorescent', swatch: '#071416', fg: '#49ffd2' },
  { id: 'sunset-gold', name: 'SUNSET GOLD', sub: 'Transflective Marigold',swatch: '#d6a43e', fg: '#2b1806' },
  { id: 'neon-plasma', name: 'PLASMA',      sub: 'Gas-Plasma Terminal',   swatch: '#1c0b04', fg: '#ff731d' },
  { id: 'midnight',    name: 'MIDNIGHT',    sub: 'Low-Glare Bedside',     swatch: '#0d1322', fg: '#8fb4ff' }
];

export const CHANNEL_MODES = {
  noise: [
    { id: 'white', label: 'WHITE', full: 'White Noise' },
    { id: 'pink',  label: 'PINK',  full: 'Pink Noise' },
    { id: 'brown', label: 'BROWN', full: 'Brown Noise' },
    { id: 'fan',   label: 'FAN',   full: 'Studio Fan Hum' }
  ],
  rain: [
    { id: 'drizzle',  label: 'DRIZZLE', full: 'Soft Drizzle' },
    { id: 'downpour', label: 'POUR',    full: 'Heavy Downpour' },
    { id: 'rooftin',  label: 'TIN RF',  full: 'Roof Tin Rain' },
    { id: 'thunder',  label: 'THUNDER', full: 'Distant Thunder' }
  ],
  nature: [
    { id: 'forest',   label: 'FOREST',  full: 'Night Forest' },
    { id: 'wind',     label: 'PINE',    full: 'Pine Wind' },
    { id: 'crickets', label: 'CRICKET', full: 'Night Crickets' },
    { id: 'surf',     label: 'OCEAN',   full: 'Ocean Surf' }
  ],
  hearth: [
    { id: 'fire',  label: 'FIRE',  full: 'Crackling Fire' },
    { id: 'vinyl', label: 'VINYL', full: 'Vinyl Crackle' },
    { id: 'train', label: 'TRAIN', full: 'Train Cabin' },
    { id: 'creek', label: 'CREEK', full: 'Forest Creek' }
  ]
};

export const MUSIC_BANKS = ['worship', 'lofi', 'pads', 'piano', 'chiptune'];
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
      noise:  { level: 72, mode: 'brown',    muted: false },
      rain:   { level: 46, mode: 'downpour', muted: false },
      nature: { level: 18, mode: 'surf',     muted: false },
      hearth: { level: 0,  mode: 'fire',     muted: true }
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
      noise:  { level: 24, mode: 'fan',      muted: false },
      rain:   { level: 38, mode: 'drizzle',  muted: false },
      nature: { level: 14, mode: 'crickets', muted: true },
      hearth: { level: 48, mode: 'vinyl',    muted: false }
    },
    music: { enabled: true, bank: 'lofi', level: 68, key: 'D', drift: 'MED' },
    filter: 74
  },
  {
    id: 'felt-and-rain',
    name: '10 FELT & RAIN',
    channels: {
      noise:  { level: 15, mode: 'pink',     muted: false },
      rain:   { level: 64, mode: 'drizzle',  muted: false },
      nature: { level: 26, mode: 'crickets', muted: false },
      hearth: { level: 22, mode: 'vinyl',    muted: false }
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
  },
  {
    id: '8bit-nocturne',
    name: '13 8-BIT NOCTURNE',
    channels: {
      noise:  { level: 18, mode: 'pink',    muted: false },
      rain:   { level: 44, mode: 'drizzle', muted: false },
      nature: { level: 0,  mode: 'forest',  muted: true },
      hearth: { level: 30, mode: 'vinyl',   muted: false }
    },
    music: { enabled: true, bank: 'chiptune', level: 66, key: 'C', drift: 'MED' },
    filter: 78
  },
  {
    id: 'pixel-campfire',
    name: '14 PIXEL CAMPFIRE',
    channels: {
      noise:  { level: 16, mode: 'brown',    muted: false },
      rain:   { level: 0,  mode: 'drizzle',  muted: true },
      nature: { level: 34, mode: 'crickets', muted: false },
      hearth: { level: 52, mode: 'fire',     muted: false }
    },
    music: { enabled: true, bank: 'chiptune', level: 56, key: 'G', drift: 'SLOW' },
    filter: 70
  },
  {
    id: 'dmg-cloudscape',
    name: '15 DMG CLOUDSCAPE',
    channels: {
      noise:  { level: 36, mode: 'fan',     muted: false },
      rain:   { level: 48, mode: 'rooftin', muted: false },
      nature: { level: 26, mode: 'wind',    muted: false },
      hearth: { level: 16, mode: 'creek',   muted: false }
    },
    music: { enabled: true, bank: 'chiptune', level: 54, key: 'F', drift: 'STILL' },
    filter: 64
  }
];
