// ============================================================================
// AETHER-01 // 50 LIVE PROCEDURAL REALM STATIONS, 6 BANKS & 144 HARDWARE COMBOS
// ============================================================================

export const CHASSIS_THEMES = [
  { id: 'pocket-black',    name: 'ONYX POCKET',   sub: 'Matte Pebble ABS Shell',   swatch: '#1f2126', metaColor: '#17191d' },
  { id: 'playdate-yellow', name: 'PLAYDATE GOLD', sub: 'Playful Sunburst Yellow',  swatch: '#f4c724', metaColor: '#dfb114' },
  { id: 'dmg-gray',        name: 'DMG CLASSIC',   sub: '1989 Warm Gray ABS',       swatch: '#d7d5cc', metaColor: '#cfc9be' },
  { id: 'atomic-purple',   name: 'ATOMIC PURPLE', sub: 'Translucent Violet + PCB', swatch: '#5e438f', metaColor: '#362459' },
  { id: 'glacier-clear',   name: 'GLACIER CLEAR', sub: 'Translucent Ice + PCB',    swatch: '#9cb8cc', metaColor: '#6b8599' },
  { id: 'jungle-clear',    name: 'JUNGLE CLEAR',  sub: 'Translucent Emerald + PCB',swatch: '#277a52', metaColor: '#195437' },
  { id: 'coral-peach',     name: 'CORAL PEACH',   sub: 'Warm Pastel Coral Shell',  swatch: '#f07c70', metaColor: '#d96459' },
  { id: 'mint-matcha',     name: 'MINT MATCHA',   sub: 'Soft Pastel Mint Shell',   swatch: '#92d6ba', metaColor: '#72ba9d' },
  { id: 'indigo-gba',      name: 'INDIGO GBA',    sub: 'Royal Violet Matte ABS',   swatch: '#3e3a88', metaColor: '#2d2a66' },
  { id: 'teal-gbc',        name: 'TEAL COLOR',    sub: '1998 Turquoise Matte ABS', swatch: '#147f86', metaColor: '#0e6166' },
  { id: 'berry-red',       name: 'BERRY COLOR',   sub: 'Raspberry Magenta ABS',    swatch: '#b82552', metaColor: '#8c1a3d' },
  { id: 'spice-orange',    name: 'SPICE ORANGE',  sub: 'Tangerine Matte ABS',      swatch: '#d9621e', metaColor: '#ad4b14' },
  { id: 'kiwi-lime',       name: 'KIWI LIME',     sub: 'Electric Lime Matte ABS',  swatch: '#79b828', metaColor: '#5c8f1b' },
  { id: 'famicom-gold',    name: 'FAMICOM 20TH',  sub: 'Burgundy & Brushed Gold',  swatch: '#721b26', metaColor: '#57121b' },
  { id: 'platinum-sp',     name: 'PLATINUM SP',   sub: 'Metallic Silver Shell',    swatch: '#b3b8c0', metaColor: '#989da6' }
];

export const LCD_THEMES = [
  { id: 'dmg-olive',      name: 'DMG OLIVE',     sub: '1989 Dot-Matrix Green',    swatch: '#9aa876', fg: '#1a2411' },
  { id: 'playdate-crisp', name: 'PLAYDATE 1-BIT',sub: 'Sharp Memory Reflective',  swatch: '#cfd4d1', fg: '#1e2024' },
  { id: 'pocket-silver',  name: 'POCKET FSTN',   sub: 'Crisp Silver Monochrome',  swatch: '#c4ccc6', fg: '#161c19' },
  { id: 'gb-light',       name: 'GB LIGHT EL',   sub: 'Electroluminescent Mint',  swatch: '#2ef2c4', fg: '#06332a' },
  { id: 'dmg-bivert',     name: 'BIVERT BLUE',   sub: 'Modded High-Contrast Ice', swatch: '#2e6de0', fg: '#e4f0ff' },
  { id: 'ips-amber',      name: 'AMBER BACKLIT', sub: 'Warm Backlit Matrix',      swatch: '#1f1203', fg: '#ffb63b' },
  { id: 'gba-frontlit',   name: 'SP FRONTLIT',   sub: 'Cool AGS-001 Frontlight',  swatch: '#9db5cc', fg: '#132236' },
  { id: 'virtual-red',    name: 'VIRTUAL RED',   sub: 'Crimson LED Dot-Matrix',   swatch: '#1c0507', fg: '#ff4238' },
  { id: 'vfd-emerald',    name: 'PHOSPHOR P1',   sub: 'Neon Emerald Matrix',      swatch: '#061a0c', fg: '#44ff7d' },
  { id: 'sunset-gb',      name: 'SGB SUNSET',    sub: 'Super GB Ochre Palette',   swatch: '#dea747', fg: '#2b1606' },
  { id: 'paper-mono',     name: 'E-INK PAPER',   sub: 'Daylight Matte Paper LCD', swatch: '#eeeae0', fg: '#1d1c19' },
  { id: 'sakura-pink',    name: 'SAKURA PINK',   sub: 'Pastel Rose Matrix LCD',   swatch: '#f0bccb', fg: '#3b1526' },
  { id: 'cyber-violet',   name: 'ATOMIC NEON',   sub: 'Ultraviolet Backlit IPS',  swatch: '#140a24', fg: '#d678ff' },
  { id: 'game-gear',      name: 'GG TURQUOISE',  sub: 'Backlit Teal Handheld',    swatch: '#0b2f36', fg: '#78ffe8' },
  { id: 'midnight-oled',  name: 'MIDNIGHT OLED', sub: 'Pitch-Black Crisp Ivory',  swatch: '#0a0c10', fg: '#e8edf5' }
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
