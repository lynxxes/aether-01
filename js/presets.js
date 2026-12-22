// ============================================================================
// AETHER-01 // 50 LIVE PROCEDURAL REALM STATIONS, 6 BANKS & 144 HARDWARE COMBOS
// ============================================================================

export const CHASSIS_THEMES = [
  { id: 'obsidian',   name: 'OBSIDIAN',   sub: 'AA-2400 Matte Charcoal', swatch: '#1e2024', metaColor: '#18191c' },
  { id: 'archival',   name: 'ARCHIVAL',   sub: 'FOLIO-01 Warm Putty',    swatch: '#dfd8c8', metaColor: '#dfd8c8' },
  { id: 'walnut',     name: 'WALNUT',     sub: 'Oiled Studio Wood',      swatch: '#3a271c', metaColor: '#2c1d14' },
  { id: 'ceramic',    name: 'CERAMIC',    sub: 'Braun Snow White',       swatch: '#ecece8', metaColor: '#e6e6e2' },
  { id: 'olive-drab', name: 'OLIVE DRAB', sub: 'Field Recorder Alloy',   swatch: '#464d3d', metaColor: '#3a4033' },
  { id: 'cobalt',     name: 'COBALT',     sub: 'Anodized Hi-Fi Navy',    swatch: '#1f2d46', metaColor: '#192438' },
  { id: 'crimson',    name: 'CRIMSON',    sub: 'Famicom Burgundy',       swatch: '#592026', metaColor: '#48191e' },
  { id: 'titanium',   name: 'TITANIUM',   sub: 'Bead-Blasted Silver',    swatch: '#a6aab0', metaColor: '#94989e' },
  { id: 'mustard',    name: 'MUSTARD',    sub: '70s Industrial Ochre',   swatch: '#c89b3c', metaColor: '#b58930' },
  { id: 'forest',     name: 'FOREST',     sub: 'British Racing Green',   swatch: '#1f3a2e', metaColor: '#182e24' },
  { id: 'atomic',     name: 'ATOMIC',     sub: 'Smoked Indigo Shell',    swatch: '#2a2540', metaColor: '#211d33' },
  { id: 'copper',     name: 'COPPER',     sub: 'Burnished Patina',       swatch: '#5e3828', metaColor: '#4a2b1f' }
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

export const REALM_BANKS = [
  { id: 'watch',     label: 'WATCH & HEARTH',  short: 'WATCH',  range: 'STN 001–009', start: 0,  end: 8 },
  { id: 'city',      label: 'CITY & LO-FI',    short: 'CITY',   range: 'STN 010–018', start: 9,  end: 17 },
  { id: 'gamer',     label: '8-BIT & GAMER',   short: 'GAMER',  range: 'STN 019–027', start: 18, end: 26 },
  { id: 'study',     label: 'STUDY & FOCUS',   short: 'STUDY',  range: 'STN 028–035', start: 27, end: 34 },
  { id: 'sanctuary', label: 'SANCTUARY',       short: 'SANCT',  range: 'STN 036–042', start: 35, end: 41 },
  { id: 'wild',      label: 'WILDERNESS',      short: 'WILD',   range: 'STN 043–050', start: 42, end: 49 }
];

export const TIMER_STEPS = [0, 15, 30, 45, 60, 90];

// Helper to keep station definitions compact and expressive
// env: { wind, fire, rain, city, city8bit, creek, surf, forest, crickets, vinyl, train, clock, forge, ship, thunder }
// music: null | { style: 'pads'|'guitar'|'lofi'|'chiptune'|'piano'|'worship'|'lute', key, mode:'maj'|'min', drift:'SLOW'|'MED'|'STILL', level }
function stn(num, bank, name, scene, env, music, warmth = 68) {
  return {
    num,
    code: String(num).padStart(3, '0'),
    bank,
    name,
    scene,
    env,
    music,
    warmth
  };
}

export const STATIONS = [
  // ==========================================================================
  // BANK 1: WATCH & HEARTH (STN 001–009) — Rugged, Frontier, Watchtower, Cabin
  // ==========================================================================
  stn(1, 'watch', 'KEEPING WATCH',
    'WATCHTOWER WALL · NIGHT WIND, BRAZIER FIRE & CALM PADS',
    { wind: 0.44, fire: 0.42 },
    { style: 'pads', key: 'D', mode: 'min', drift: 'SLOW', level: 0.54 }, 62),

  stn(2, 'watch', 'BY THE HEARTH',
    'STONE FIREPLACE · CRACKLING OAK & ACOUSTIC GUITAR',
    { fire: 0.56, wind: 0.14 },
    { style: 'guitar', key: 'G', mode: 'maj', drift: 'SLOW', level: 0.64 }, 70),

  stn(3, 'watch', 'IRON & ANVIL',
    'BLACKSMITH FORGE · GLOWING COALS, BELLOWS & LOW DRONE',
    { forge: 0.52, fire: 0.46, wind: 0.18 },
    { style: 'pads', key: 'A', mode: 'min', drift: 'STILL', level: 0.44 }, 54),

  stn(4, 'watch', 'TIMBER LODGE',
    'CEDAR CABIN · SOFT WINDOW RAIN, HEARTH & FINGERSTYLE',
    { fire: 0.48, rain: 0.28, wind: 0.16 },
    { style: 'guitar', key: 'C', mode: 'maj', drift: 'SLOW', level: 0.60 }, 66),

  stn(5, 'watch', 'HIGHLAND OUTPOST',
    'NORTHERN RIDGE · COLD PINE WIND & DISTANT LUTE',
    { wind: 0.54, forest: 0.24 },
    { style: 'lute', key: 'D', mode: 'min', drift: 'SLOW', level: 0.56 }, 68),

  stn(6, 'watch', 'CAMPFIRE FRONTIER',
    'OPEN TRAIL CAMP · EMBER FIRE, CRICKETS & FOLK GUITAR',
    { fire: 0.52, crickets: 0.22, wind: 0.18 },
    { style: 'guitar', key: 'D', mode: 'maj', drift: 'SLOW', level: 0.62 }, 72),

  stn(7, 'watch', 'WHISKEY & VINYL',
    'WOOD-PANELED DEN · WARM HEARTH, VINYL & MELLOW RHODES',
    { fire: 0.34, vinyl: 0.34 },
    { style: 'lofi', key: 'F', mode: 'maj', drift: 'SLOW', level: 0.64 }, 64),

  stn(8, 'watch', 'RANGER TOWER',
    'FIRE LOOKOUT · SWEEPING VALLEY WIND & SOFT PIANO',
    { wind: 0.52, forest: 0.28 },
    { style: 'piano', key: 'A', mode: 'min', drift: 'SLOW', level: 0.58 }, 70),

  stn(9, 'watch', 'NIGHT GARRISON',
    'STONE RAMPART · PURE BRAZIER FIRE & NIGHT WIND (NO MUSIC)',
    { wind: 0.52, fire: 0.54, forest: 0.18 },
    null, 58),

  // ==========================================================================
  // BANK 2: CITY & LO-FI (STN 010–018) — Urban Nights, Vinyl, Rhodes, Trains
  // ==========================================================================
  stn(10, 'city', 'CITY LO-FI',
    'ROOFTOP BALCONY · DISTANT TRAFFIC, SOFT RAIN & LO-FI BEATS',
    { city: 0.44, rain: 0.22, vinyl: 0.26 },
    { style: 'lofi', key: 'F', mode: 'maj', drift: 'MED', level: 0.70 }, 72),

  stn(11, 'city', 'MIDNIGHT DINER',
    'NEON CORNER BOOTH · WARM VINYL, SOFT DRIZZLE & JAZZ KEYS',
    { city: 0.32, rain: 0.24, vinyl: 0.32 },
    { style: 'lofi', key: 'D', mode: 'maj', drift: 'SLOW', level: 0.68 }, 68),

  stn(12, 'city', 'SUBWAY LINE 04',
    'LATE COMMUTER CAR · RAIL RHYTHM & DUSTY LO-FI CHORDS',
    { train: 0.56, city: 0.22 },
    { style: 'lofi', key: 'C', mode: 'min', drift: 'MED', level: 0.64 }, 60),

  stn(13, 'city', 'SKYLINE OVERLOOK',
    'PENTHOUSE GLASS · HIGH ALTITUDE WIND, CITY HUM & PADS',
    { wind: 0.36, city: 0.42 },
    { style: 'pads', key: 'G', mode: 'maj', drift: 'SLOW', level: 0.58 }, 66),

  stn(14, 'city', 'TAPE DECK LOFT',
    'BRICK STUDIO · CASSETTE CRACKLE & WARM BOOM-BAP RHODES',
    { vinyl: 0.40, city: 0.18 },
    { style: 'lofi', key: 'A', mode: 'min', drift: 'MED', level: 0.72 }, 70),

  stn(15, 'city', 'NIGHT GARAGE',
    'WRENCH & RADIO · SOFT FAN HUM, DISTANT RAIN & LO-FI',
    { wind: 0.28, rain: 0.26, vinyl: 0.24 },
    { style: 'lofi', key: 'G', mode: 'maj', drift: 'SLOW', level: 0.66 }, 62),

  stn(16, 'city', 'JAZZ BALCONY',
    'UPTOWN EVENING · CITY BREEZE & FELT PIANO VOICINGS',
    { city: 0.36, wind: 0.22 },
    { style: 'piano', key: 'F', mode: 'maj', drift: 'SLOW', level: 0.66 }, 74),

  stn(17, 'city', 'EXPRESS SLEEPER',
    'COASTAL NIGHT TRAIN · CABIN RAILS, WIND & SOFT GUITAR',
    { train: 0.54, wind: 0.24 },
    { style: 'guitar', key: 'D', mode: 'maj', drift: 'SLOW', level: 0.56 }, 62),

  stn(18, 'city', 'DOWNTOWN 3AM',
    'EMPTY AVENUE · PURE CITY HUM & WARM NIGHT WIND (NO MUSIC)',
    { city: 0.58, wind: 0.34, rain: 0.18 },
    null, 56),

  // ==========================================================================
  // BANK 3: 8-BIT & GAMER (STN 019–027) — Chiptune, RPG Towns, Save Rooms
  // ==========================================================================
  stn(19, 'gamer', 'CITY 8-BIT',
    'NEON PIXEL STREET · RETRO CITY FX & 8-BIT CHIPTUNE',
    { city8bit: 0.44, city: 0.28 },
    { style: 'chiptune', key: 'C', mode: 'maj', drift: 'MED', level: 0.70 }, 78),

  stn(20, 'gamer', 'PIXEL TAVERN',
    'RPG INN HEARTH · FIREPLACE, LUTE & COZY 8-BIT ARPS',
    { fire: 0.44, wind: 0.12 },
    { style: 'lute', key: 'G', mode: 'maj', drift: 'MED', level: 0.66 }, 74),

  stn(21, 'gamer', 'OVERWORLD MEADOW',
    '16-BIT GRASSLAND · SOFT WIND, CREEK & CHIPTUNE ADVENTURE',
    { wind: 0.28, creek: 0.26 },
    { style: 'chiptune', key: 'G', mode: 'maj', drift: 'MED', level: 0.66 }, 78),

  stn(22, 'gamer', 'SAVE ROOM SANCTUARY',
    'SAFE HOUSE · SOFT CLOCKWORK, WARM AIR & CALM PIANO',
    { clock: 0.28, wind: 0.20 },
    { style: 'piano', key: 'C', mode: 'min', drift: 'SLOW', level: 0.64 }, 72),

  stn(23, 'gamer', 'DUNGEON TORCHLIGHT',
    'STONE CORRIDOR · FLICKERING TORCH & 8-BIT MINOR DRONE',
    { fire: 0.42, wind: 0.24 },
    { style: 'chiptune', key: 'D', mode: 'min', drift: 'SLOW', level: 0.62 }, 66),

  stn(24, 'gamer', 'STARPORT 1989',
    'ORBITAL DECK · STARSHIP ENGINE HUM & DREAMY CHIPTUNE',
    { ship: 0.48, city8bit: 0.24 },
    { style: 'chiptune', key: 'A', mode: 'min', drift: 'SLOW', level: 0.64 }, 72),

  stn(25, 'gamer', 'CARTRIDGE RAIN',
    'WINDOW SEAT DMG · SOFT MIST RAIN, VINYL & 8-BIT LULLABY',
    { rain: 0.28, vinyl: 0.26 },
    { style: 'chiptune', key: 'F', mode: 'maj', drift: 'STILL', level: 0.64 }, 70),

  stn(26, 'gamer', 'BOSS CAMPFIRE',
    'BEFORE THE GATE · BONFIRE EMBERS, WIND & HEROIC LUTE',
    { fire: 0.48, wind: 0.36 },
    { style: 'lute', key: 'A', mode: 'min', drift: 'SLOW', level: 0.60 }, 66),

  stn(27, 'gamer', 'ORBITAL BRIDGE',
    'DEEP SPACE HULL · PURE STARSHIP HUM & CABIN AIR (NO MUSIC)',
    { ship: 0.62, wind: 0.22 },
    null, 54),

  // ==========================================================================
  // BANK 4: STUDY & FOCUS (STN 028–035) — Libraries, Desk Piano, Clockwork
  // ==========================================================================
  stn(28, 'study', 'ARCHIVAL LIBRARY',
    'OAK READING ROOM · QUIET CLOCK TICK, VINYL & FELT PIANO',
    { clock: 0.26, vinyl: 0.22 },
    { style: 'piano', key: 'D', mode: 'maj', drift: 'SLOW', level: 0.66 }, 74),

  stn(29, 'study', 'RAINY STUDY',
    'ATTIC DESK · GENTLE WINDOW RAIN, VINYL & LO-FI STUDY',
    { rain: 0.32, vinyl: 0.26 },
    { style: 'lofi', key: 'F', mode: 'maj', drift: 'MED', level: 0.66 }, 70),

  stn(30, 'study', 'CANDLELIT DESK',
    'LATE READING · WARM HEARTH, CLOCK & ACOUSTIC GUITAR',
    { fire: 0.30, clock: 0.24 },
    { style: 'guitar', key: 'C', mode: 'maj', drift: 'SLOW', level: 0.64 }, 72),

  stn(31, 'study', 'CONSERVATORY',
    'GLASS ATRIUM · SOFT GARDEN BREEZE & PENTATONIC PIANO',
    { wind: 0.28, forest: 0.20 },
    { style: 'piano', key: 'G', mode: 'maj', drift: 'MED', level: 0.66 }, 76),

  stn(32, 'study', 'DEEP WORK LAB',
    'CLEAN STUDIO · WARM WIND FLOOR & BEATLESS FOCUS PADS',
    { wind: 0.36, ship: 0.22 },
    { style: 'pads', key: 'C', mode: 'maj', drift: 'STILL', level: 0.58 }, 66),

  stn(33, 'study', 'PIXEL POMODORO',
    'RETRO TERMINAL · SOFT CLOCK TICK & CALM 8-BIT STUDY',
    { clock: 0.22, vinyl: 0.18 },
    { style: 'chiptune', key: 'D', mode: 'maj', drift: 'SLOW', level: 0.62 }, 74),

  stn(34, 'study', 'MORNING ROASTERY',
    'SUNLIT CORNER · GENTLE CITY MURMUR & WARM LO-FI KEYS',
    { city: 0.26, vinyl: 0.22 },
    { style: 'lofi', key: 'G', mode: 'maj', drift: 'MED', level: 0.68 }, 74),

  stn(35, 'study', 'QUIET SCRIPTORIUM',
    'MONASTIC DESK · PURE CLOCKWORK & SOFT HEARTH (NO MUSIC)',
    { clock: 0.36, fire: 0.34, wind: 0.18 },
    null, 62),

  // ==========================================================================
  // BANK 5: SANCTUARY (STN 036–042) — Worship, Abbey, Dawn, Still Waters
  // ==========================================================================
  stn(36, 'sanctuary', 'UPPER ROOM',
    'QUIET SANCTUARY · SOFT BREATH WIND & CATHEDRAL WORSHIP',
    { wind: 0.26 },
    { style: 'worship', key: 'G', mode: 'maj', drift: 'SLOW', level: 0.70 }, 74),

  stn(37, 'sanctuary', 'STONE ABBEY',
    'VAULTED HALL · DISTANT HEARTH & SHIMMERING WORSHIP PADS',
    { fire: 0.22, wind: 0.24 },
    { style: 'worship', key: 'D', mode: 'maj', drift: 'STILL', level: 0.68 }, 70),

  stn(38, 'sanctuary', 'STILL WATERS',
    'MISTY LAKE SHORE · GENTLE CREEK, WIND & SOFT PIANO',
    { creek: 0.38, wind: 0.24 },
    { style: 'piano', key: 'F', mode: 'maj', drift: 'SLOW', level: 0.62 }, 74),

  stn(39, 'sanctuary', 'CEDAR PORCH',
    'DUSK VERANDA · CRICKETS, BREEZE & PEACEFUL GUITAR',
    { crickets: 0.22, wind: 0.26 },
    { style: 'guitar', key: 'A', mode: 'maj', drift: 'SLOW', level: 0.64 }, 72),

  stn(40, 'sanctuary', 'DAWN CHAPEL',
    'EARLY LIGHT · WARM AIR BED & REVERENT WORSHIP SWELLS',
    { wind: 0.22, rain: 0.18 },
    { style: 'worship', key: 'C', mode: 'maj', drift: 'SLOW', level: 0.68 }, 72),

  stn(41, 'sanctuary', 'QUIET HARBOR',
    'WOODEN PIER · SOFT OCEAN SWELLS & WARM AMBIENT PADS',
    { surf: 0.42, wind: 0.22 },
    { style: 'pads', key: 'F', mode: 'maj', drift: 'STILL', level: 0.60 }, 66),

  stn(42, 'sanctuary', 'THUNDER SHELTER',
    'SAFE REFUGE · ROLLING DISTANT THUNDER & CATHEDRAL PADS',
    { thunder: 0.52, rain: 0.24, fire: 0.22 },
    { style: 'worship', key: 'C', mode: 'maj', drift: 'STILL', level: 0.58 }, 60),

  // ==========================================================================
  // BANK 6: WILDERNESS (STN 043–050) — Natural Realms & Pure Sleep Soundscapes
  // ==========================================================================
  stn(43, 'wild', 'PINE RIDGE WIND',
    'ALPINE CANOPY · SWEEPING PINE WIND & SOFT LUTE',
    { wind: 0.56, forest: 0.30 },
    { style: 'lute', key: 'D', mode: 'maj', drift: 'SLOW', level: 0.52 }, 68),

  stn(44, 'wild', 'FOREST BROOK',
    'MOSSY STREAM · BABBLING CREEK, BREEZE & FELT PIANO',
    { creek: 0.48, forest: 0.28 },
    { style: 'piano', key: 'C', mode: 'maj', drift: 'SLOW', level: 0.56 }, 74),

  stn(45, 'wild', 'COASTAL DRIFT',
    'MOONLIT COVE · SLOW OCEAN WAVES & DREAMY PADS',
    { surf: 0.54, wind: 0.24 },
    { style: 'pads', key: 'G', mode: 'maj', drift: 'STILL', level: 0.54 }, 64),

  stn(46, 'wild', 'NORTH WIND PASS',
    'FROSTED VALLEY · PURE MOUNTAIN WIND & PINE (NO MUSIC)',
    { wind: 0.68, forest: 0.32 },
    null, 58),

  stn(47, 'wild', 'DEEP OCEAN NIGHT',
    'OPEN COAST · PURE ROLLING OCEAN SURF & BREEZE (NO MUSIC)',
    { surf: 0.66, wind: 0.28 },
    null, 54),

  stn(48, 'wild', 'CABIN THUNDERSTORM',
    'TIMBER ROOF · PURE SOFT RAIN, DISTANT THUNDER & HEARTH',
    { thunder: 0.58, rain: 0.32, fire: 0.36 },
    null, 56),

  stn(49, 'wild', 'MIDNIGHT CRICKETS',
    'SUMMER FIELD · PURE WARM CRICKETS, BREEZE & CREEK',
    { crickets: 0.36, wind: 0.28, creek: 0.28 },
    null, 62),

  stn(50, 'wild', 'DEEP SLEEP WIND',
    'BEDROOM WINDOW · PURE SILKY WIND & WARM LOW RUMBLE',
    { wind: 0.62, ship: 0.32 },
    null, 44)
];
