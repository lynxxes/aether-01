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

// 15 Curated Hardware Editions (each pairs a console shell with its matching LCD screen)
export const CURATED_THEMES = [
  { id: 'onyx-olive',    name: 'ONYX OLIVE',    chassis: 'pocket-black',    lcd: 'dmg-olive',      sub: 'Matte Black + 1989 Olive Matrix' },
  { id: 'playdate',      name: 'PLAYDATE',      chassis: 'playdate-yellow', lcd: 'playdate-crisp', sub: 'Sunburst Yellow + 1-Bit Reflective' },
  { id: 'dmg-1989',      name: 'DMG 1989',      chassis: 'dmg-gray',        lcd: 'pocket-silver',  sub: 'Classic Warm Gray + Silver FSTN' },
  { id: 'atomic-neon',   name: 'ATOMIC NEON',   chassis: 'atomic-purple',   lcd: 'cyber-violet',   sub: 'Translucent Violet + UV Backlit' },
  { id: 'glacier-ice',   name: 'GLACIER ICE',   chassis: 'glacier-clear',   lcd: 'dmg-bivert',     sub: 'Translucent Ice + Bivert Blue' },
  { id: 'jungle-vfd',    name: 'JUNGLE VFD',    chassis: 'jungle-clear',    lcd: 'vfd-emerald',    sub: 'Translucent Emerald + Phosphor P1' },
  { id: 'sakura-coral',  name: 'SAKURA CORAL',  chassis: 'coral-peach',     lcd: 'sakura-pink',    sub: 'Pastel Coral + Sakura Rose Matrix' },
  { id: 'matcha-light',  name: 'MATCHA LIGHT',  chassis: 'mint-matcha',     lcd: 'gb-light',       sub: 'Pastel Mint + EL Mint Backlight' },
  { id: 'indigo-sp',     name: 'INDIGO SP',     chassis: 'indigo-gba',      lcd: 'gba-frontlit',   sub: 'Royal Violet GBA + Cool Frontlit' },
  { id: 'teal-gear',     name: 'TEAL GEAR',     chassis: 'teal-gbc',        lcd: 'game-gear',      sub: 'Turquoise GBC + Backlit Teal' },
  { id: 'berry-virtual', name: 'BERRY RED',     chassis: 'berry-red',       lcd: 'virtual-red',    sub: 'Raspberry Shell + Crimson LED' },
  { id: 'spice-amber',   name: 'SPICE AMBER',   chassis: 'spice-orange',    lcd: 'ips-amber',      sub: 'Tangerine ABS + Warm Amber IPS' },
  { id: 'kiwi-sunset',   name: 'KIWI SUNSET',   chassis: 'kiwi-lime',       lcd: 'sunset-gb',      sub: 'Electric Lime + SGB Ochre Sunset' },
  { id: 'famicom-20th',  name: 'FAMICOM 20TH',  chassis: 'famicom-gold',    lcd: 'paper-mono',     sub: 'Burgundy Gold + Daylight Paper' },
  { id: 'platinum-oled', name: 'PLATINUM OLED', chassis: 'platinum-sp',     lcd: 'midnight-oled',  sub: 'Metallic Silver + Midnight OLED' }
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
// bit: 8 (DMG/NES 8-bit chip voice) | 16 (SNES/GBA 16-bit warm handheld synth)
// env: { wind, fire, rain, city, city8bit, creek, surf, forest, crickets, vinyl, train, clock, forge, ship, thunder,
//        owl, horn, hawk, sparks, pages, coffee, typing, arcade, sonar, seagull, chimes, birds, churchbell, frogs,
//        drip, neon, ice, wrench, whistle, savechime, heartbeat }
// music: null | { style, key, mode:'maj'|'min', drift:'SLOW'|'MED'|'STILL', level, drums }
function stn(num, bank, name, scene, env, music, warmth = 68, bit = 16) {
  return {
    num,
    code: String(num).padStart(3, '0'),
    bank,
    bit,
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
    '16-BIT WATCHTOWER · NIGHT WIND, OWL, WATCHHORN & NOBLE HORN',
    { wind: 0.54, fire: 0.44, owl: 0.62, horn: 0.52 },
    { style: 'gb-brass', key: 'D', mode: 'min', drift: 'SLOW', level: 0.58, drums: 'gb-march' }, 64, 16),

  stn(2, 'watch', 'BY THE HEARTH',
    '16-BIT STONE HEARTH · OAK SPARKS & SIMULATED ACOUSTIC GUITAR',
    { fire: 0.60, sparks: 0.54, wind: 0.28 },
    { style: 'gb-guitar', key: 'G', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-brush' }, 72, 16),

  stn(3, 'watch', 'IRON & ANVIL',
    '8-BIT FORGE · ANVIL RING, BELLOWS, EMBER SPARKS & MARCH DRUMS',
    { forge: 0.64, fire: 0.50, sparks: 0.58 },
    { style: 'gb-brass', key: 'A', mode: 'min', drift: 'SLOW', level: 0.52, drums: 'gb-march' }, 58, 8),

  stn(4, 'watch', 'TIMBER LODGE',
    '16-BIT CEDAR CABIN · SOFT WINDOW RAIN, HEARTH & FINGERSTYLE',
    { fire: 0.52, rain: 0.34, wind: 0.28, chimes: 0.38 },
    { style: 'gb-guitar', key: 'C', mode: 'maj', drift: 'SLOW', level: 0.64, drums: 'gb-shaker' }, 68, 16),

  stn(5, 'watch', 'HIGHLAND OUTPOST',
    '16-BIT NORTHERN RIDGE · PINE WIND, MOUNTAIN HAWK & FANTASY HARP',
    { wind: 0.58, forest: 0.38, hawk: 0.60 },
    { style: 'gb-harp', key: 'D', mode: 'min', drift: 'MED', level: 0.62, drums: 'gb-march' }, 70, 16),

  stn(6, 'watch', 'CAMPFIRE FRONTIER',
    '8-BIT TRAIL CAMP · CRICKETS, PIXEL SPARKS, OWL & CHIP GUITAR',
    { fire: 0.54, crickets: 0.24, sparks: 0.56, owl: 0.50 },
    { style: 'gb-guitar', key: 'D', mode: 'maj', drift: 'MED', level: 0.64, drums: 'gb-shaker' }, 74, 8),

  stn(7, 'watch', 'WHISKEY & VINYL',
    '16-BIT WOOD DEN · GLASS CLINK, HEARTH & UPRIGHT BASS JAZZ',
    { fire: 0.42, vinyl: 0.40, ice: 0.62 },
    { style: 'gb-jazz', key: 'F', mode: 'maj', drift: 'SLOW', level: 0.68, drums: 'gb-jazz' }, 68, 16),

  stn(8, 'watch', 'RANGER TOWER',
    '16-BIT FIRE LOOKOUT · VALLEY WIND, OWL & OCARINA FLUTE',
    { wind: 0.56, forest: 0.38, owl: 0.60 },
    { style: 'gb-flute', key: 'A', mode: 'min', drift: 'SLOW', level: 0.64, drums: 'none' }, 72, 16),

  stn(9, 'watch', 'NIGHT GARRISON',
    '16-BIT RAMPART · PURE BRAZIER, WIND, OWL & WATCHHORN (NO MUSIC)',
    { wind: 0.52, fire: 0.52, sparks: 0.48, horn: 0.56, owl: 0.54 },
    null, 60, 16),

  // ==========================================================================
  // BANK 2: CITY & LO-FI (STN 010–018) — Urban Nights, Vinyl, Jazz, Trains
  // ==========================================================================
  stn(10, 'city', 'CITY LO-FI',
    '16-BIT ROOFTOP · TRAFFIC, CROSSWALK CHIME & GB BOOM-BAP LO-FI',
    { city: 0.50, rain: 0.28, vinyl: 0.34, neon: 0.56 },
    { style: 'gb-lofi', key: 'F', mode: 'maj', drift: 'MED', level: 0.70, drums: 'gb-boom' }, 74, 16),

  stn(11, 'city', 'MIDNIGHT DINER',
    '16-BIT CORNER BOOTH · COFFEE CLINK, DRIZZLE & VIBRAPHONE JAZZ',
    { city: 0.38, rain: 0.30, coffee: 0.66, vinyl: 0.34 },
    { style: 'gb-jazz', key: 'D', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-jazz' }, 72, 16),

  stn(12, 'city', 'SUBWAY LINE 04',
    '8-BIT COMMUTER CAR · RAIL CLACK, METRO CHIME & 8-BIT BOOM-BAP',
    { train: 0.60, city: 0.30, neon: 0.54 },
    { style: 'gb-lofi', key: 'C', mode: 'min', drift: 'MED', level: 0.66, drums: 'gb-boom' }, 66, 8),

  stn(13, 'city', 'SKYLINE OVERLOOK',
    '16-BIT PENTHOUSE · HIGH WIND, CITY CHIME & CHILLHOP POLYSYNTH',
    { wind: 0.48, city: 0.46, neon: 0.52 },
    { style: 'gb-synth', key: 'G', mode: 'maj', drift: 'MED', level: 0.62, drums: 'gb-chill' }, 68, 16),

  stn(14, 'city', 'TAPE DECK LOFT',
    '8-BIT BRICK STUDIO · KEYCAPS, VINYL CRACKLE & CHIP LO-FI BEATS',
    { vinyl: 0.46, typing: 0.56, city: 0.28 },
    { style: 'gb-lofi', key: 'A', mode: 'min', drift: 'MED', level: 0.70, drums: 'gb-boom' }, 72, 8),

  stn(15, 'city', 'NIGHT GARAGE',
    '8-BIT WRENCH SHOP · AM RADIO BLIPS, RAIN & CHILL CHIP GUITAR',
    { wind: 0.34, rain: 0.32, wrench: 0.62, vinyl: 0.32 },
    { style: 'gb-guitar', key: 'G', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-boom' }, 68, 8),

  stn(16, 'city', 'JAZZ BALCONY',
    '16-BIT UPTOWN · EVENING BREEZE, CHIMES & SWUNG JAZZ PIANO',
    { city: 0.42, wind: 0.34, chimes: 0.50 },
    { style: 'gb-piano', key: 'F', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-jazz' }, 76, 16),

  stn(17, 'city', 'EXPRESS SLEEPER',
    '16-BIT NIGHT TRAIN · RAILS, TRAIN WHISTLE & ACOUSTIC GUITAR',
    { train: 0.58, wind: 0.36, whistle: 0.64 },
    { style: 'gb-guitar', key: 'D', mode: 'maj', drift: 'MED', level: 0.62, drums: 'gb-brush' }, 66, 16),

  stn(18, 'city', 'DOWNTOWN 3AM',
    '8-BIT EMPTY AVE · PURE TRAFFIC, CROSSWALK & RAIN FX (NO MUSIC)',
    { city: 0.54, wind: 0.34, rain: 0.22, neon: 0.58 },
    null, 60, 8),

  // ==========================================================================
  // BANK 3: 8-BIT & GAMER (STN 019–027) — DMG Chiptune, RPG Towns, Save Rooms
  // ==========================================================================
  stn(19, 'gamer', 'CITY 8-BIT',
    '8-BIT PIXEL STREET · ARCADE BLIPS, CITY FX & DMG CHIPTUNE',
    { city8bit: 0.58, arcade: 0.62, city: 0.34 },
    { style: 'chiptune', key: 'C', mode: 'maj', drift: 'MED', level: 0.70, drums: 'gb-chip' }, 80, 8),

  stn(20, 'gamer', 'PIXEL TAVERN',
    '16-BIT RPG INN · HEARTH, MUG CLINK, ARCADE & BARDIC HARP',
    { fire: 0.52, ice: 0.56, sparks: 0.46 },
    { style: 'gb-harp', key: 'G', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-shaker' }, 76, 16),

  stn(21, 'gamer', 'OVERWORLD MEADOW',
    '8-BIT GRASSLAND · PIXEL BIRDS, BROOK & ADVENTURE CHIPTUNE',
    { wind: 0.38, creek: 0.38, birds: 0.64 },
    { style: 'chiptune', key: 'G', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-chip' }, 80, 8),

  stn(22, 'gamer', 'SAVE ROOM SANCTUARY',
    '16-BIT SAFE HOUSE · SAVE CRYSTAL, CLOCK & CELESTA MUSIC BOX',
    { clock: 0.34, savechime: 0.66, drip: 0.38 },
    { style: 'gb-musicbox', key: 'C', mode: 'min', drift: 'MED', level: 0.66, drums: 'none' }, 74, 16),

  stn(23, 'gamer', 'DUNGEON TORCHLIGHT',
    '8-BIT CORRIDOR · TORCH SPARKS, CAVE DRIPS & MINOR CHIP KOTO',
    { fire: 0.48, drip: 0.66, sparks: 0.50 },
    { style: 'gb-koto', key: 'D', mode: 'min', drift: 'MED', level: 0.64, drums: 'gb-march' }, 70, 8),

  stn(24, 'gamer', 'STARPORT 1989',
    '8-BIT ORBITAL DECK · STARSHIP HUM, RADAR SONAR & CHIP SYNTH',
    { ship: 0.52, sonar: 0.64, city8bit: 0.38 },
    { style: 'gb-synth', key: 'A', mode: 'min', drift: 'MED', level: 0.64, drums: 'gb-chip' }, 74, 8),

  stn(25, 'gamer', 'CARTRIDGE RAIN',
    '8-BIT WINDOW DMG · SOFT RAIN, SAVE CHIME & 8-BIT MUSIC BOX',
    { rain: 0.34, vinyl: 0.34, savechime: 0.52 },
    { style: 'gb-musicbox', key: 'F', mode: 'maj', drift: 'SLOW', level: 0.66, drums: 'gb-brush' }, 72, 8),

  stn(26, 'gamer', 'BOSS CAMPFIRE',
    '16-BIT BEFORE GATE · BONFIRE SPARKS, HORN & HEROIC RPG HARP',
    { fire: 0.56, wind: 0.44, sparks: 0.56, horn: 0.54 },
    { style: 'gb-harp', key: 'A', mode: 'min', drift: 'MED', level: 0.64, drums: 'gb-march' }, 68, 16),

  stn(27, 'gamer', 'ORBITAL BRIDGE',
    '8-BIT SPACE HULL · PURE STARSHIP HUM & RADAR SONAR (NO MUSIC)',
    { ship: 0.58, sonar: 0.64, wind: 0.24 },
    null, 58, 8),

  // ==========================================================================
  // BANK 4: STUDY & FOCUS (STN 028–035) — Libraries, Desk Piano, Terminals
  // ==========================================================================
  stn(28, 'study', 'ARCHIVAL LIBRARY',
    '16-BIT OAK LIBRARY · PAGE TURNS, CLOCK & SIMULATED FELT PIANO',
    { clock: 0.36, pages: 0.66, vinyl: 0.30 },
    { style: 'gb-piano', key: 'D', mode: 'maj', drift: 'MED', level: 0.66, drums: 'none' }, 76, 16),

  stn(29, 'study', 'RAINY STUDY',
    '16-BIT ATTIC DESK · WINDOW RAIN, PAGE TURNS & LO-FI STUDY',
    { rain: 0.38, pages: 0.58, vinyl: 0.34 },
    { style: 'gb-lofi', key: 'F', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-boom' }, 72, 16),

  stn(30, 'study', 'CANDLELIT DESK',
    '16-BIT LATE STUDY · HEARTH, PAGE TURNS, CLOCK & ACOUSTIC GUITAR',
    { fire: 0.42, clock: 0.34, pages: 0.60 },
    { style: 'gb-guitar', key: 'C', mode: 'maj', drift: 'MED', level: 0.66, drums: 'none' }, 74, 16),

  stn(31, 'study', 'CONSERVATORY',
    '16-BIT GLASS ATRIUM · BIRDS, WIND CHIMES & THUMB-PIANO KALIMBA',
    { wind: 0.38, forest: 0.32, birds: 0.58, chimes: 0.58 },
    { style: 'gb-kalimba', key: 'G', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-shaker' }, 78, 16),

  stn(32, 'study', 'DEEP WORK LAB',
    '8-BIT FOCUS STUDIO · RETRO KEYCAPS, HUM & 8-BIT CHILLHOP SYNTH',
    { wind: 0.42, ship: 0.32, typing: 0.62 },
    { style: 'gb-synth', key: 'C', mode: 'maj', drift: 'MED', level: 0.60, drums: 'gb-chill' }, 68, 8),

  stn(33, 'study', 'PIXEL POMODORO',
    '8-BIT TERMINAL · KEYCAPS, CLOCK, ARCADE PING & 8-BIT STUDY',
    { clock: 0.34, typing: 0.60, arcade: 0.48 },
    { style: 'chiptune', key: 'D', mode: 'maj', drift: 'SLOW', level: 0.64, drums: 'gb-chip' }, 76, 8),

  stn(34, 'study', 'MORNING ROASTERY',
    '16-BIT SUNLIT CAFE · ESPRESSO STEAM, CUP CLINK & CAFE CHILLHOP',
    { city: 0.34, coffee: 0.68, vinyl: 0.30 },
    { style: 'gb-jazz', key: 'G', mode: 'maj', drift: 'MED', level: 0.66, drums: 'gb-chill' }, 76, 16),

  stn(35, 'study', 'QUIET SCRIPTORIUM',
    '16-BIT MONASTIC DESK · PURE CLOCK, PAGES & HEARTH (NO MUSIC)',
    { clock: 0.38, fire: 0.38, pages: 0.66, wind: 0.24 },
    null, 64, 16),

  // ==========================================================================
  // BANK 5: SANCTUARY (STN 036–042) — Organ, Abbey Bells, Koto, Still Waters
  // ==========================================================================
  stn(36, 'sanctuary', 'UPPER ROOM',
    '16-BIT SANCTUARY · SOFT BREATH, ABBEY BELL & CATHEDRAL ORGAN',
    { wind: 0.38, churchbell: 0.56 },
    { style: 'gb-organ', key: 'G', mode: 'maj', drift: 'MED', level: 0.68, drums: 'none' }, 74, 16),

  stn(37, 'sanctuary', 'STONE ABBEY',
    '16-BIT VAULTED HALL · HEARTH, DISTANT BELLS & WORSHIP ORGAN',
    { fire: 0.36, wind: 0.36, churchbell: 0.64 },
    { style: 'gb-organ', key: 'D', mode: 'maj', drift: 'SLOW', level: 0.66, drums: 'none' }, 72, 16),

  stn(38, 'sanctuary', 'STILL WATERS',
    '16-BIT MISTY LAKE · BROOK, CHIMES, POND FROGS & EASTERN KOTO',
    { creek: 0.46, wind: 0.34, chimes: 0.56, frogs: 0.52 },
    { style: 'gb-koto', key: 'F', mode: 'maj', drift: 'SLOW', level: 0.66, drums: 'none' }, 76, 16),

  stn(39, 'sanctuary', 'CEDAR PORCH',
    '16-BIT DUSK PORCH · CRICKETS, WIND CHIMES & COZY KALIMBA',
    { crickets: 0.24, wind: 0.38, chimes: 0.62 },
    { style: 'gb-kalimba', key: 'A', mode: 'maj', drift: 'SLOW', level: 0.66, drums: 'gb-shaker' }, 74, 16),

  stn(40, 'sanctuary', 'DAWN CHAPEL',
    '16-BIT EARLY LIGHT · DAWN BIRDS, ABBEY BELL & CARILLON BELLS',
    { wind: 0.34, rain: 0.24, birds: 0.56, churchbell: 0.54 },
    { style: 'gb-bell', key: 'C', mode: 'maj', drift: 'MED', level: 0.66, drums: 'none' }, 74, 16),

  stn(41, 'sanctuary', 'QUIET HARBOR',
    '16-BIT WOODEN PIER · SURF, SEAGULLS, FOGHORN & OCARINA FLUTE',
    { surf: 0.52, wind: 0.36, seagull: 0.62, horn: 0.52 },
    { style: 'gb-flute', key: 'F', mode: 'maj', drift: 'SLOW', level: 0.64, drums: 'none' }, 68, 16),

  stn(42, 'sanctuary', 'THUNDER SHELTER',
    '16-BIT SAFE REFUGE · ROLLING THUNDER, HEARTH & SANCTUARY ORGAN',
    { thunder: 0.62, rain: 0.32, fire: 0.38 },
    { style: 'gb-organ', key: 'C', mode: 'maj', drift: 'SLOW', level: 0.60, drums: 'none' }, 62, 16),

  // ==========================================================================
  // BANK 6: WILDERNESS (STN 043–050) — Natural Realms & Sleep Soundscapes
  // ==========================================================================
  stn(43, 'wild', 'PINE RIDGE WIND',
    '8-BIT ALPINE RIDGE · PINE WIND, HAWK, OWL & 8-BIT PAN FLUTE',
    { wind: 0.62, forest: 0.42, hawk: 0.58, owl: 0.50 },
    { style: 'gb-flute', key: 'D', mode: 'maj', drift: 'MED', level: 0.62, drums: 'none' }, 72, 8),

  stn(44, 'wild', 'FOREST BROOK',
    '16-BIT MOSSY STREAM · CREEK, BIRDS, FROGS & WOODEN KALIMBA',
    { creek: 0.56, forest: 0.38, birds: 0.58, frogs: 0.54 },
    { style: 'gb-kalimba', key: 'C', mode: 'maj', drift: 'MED', level: 0.64, drums: 'gb-shaker' }, 76, 16),

  stn(45, 'wild', 'COASTAL DRIFT',
    '8-BIT MOONLIT COVE · OCEAN WAVES, GULLS & 8-BIT CHIME BELLS',
    { surf: 0.60, wind: 0.36, seagull: 0.56 },
    { style: 'gb-bell', key: 'G', mode: 'maj', drift: 'SLOW', level: 0.62, drums: 'none' }, 68, 8),

  stn(46, 'wild', 'NORTH WIND PASS',
    '16-BIT FROST VALLEY · PURE MOUNTAIN WIND, PINE & HAWK (NO MUSIC)',
    { wind: 0.64, forest: 0.30, hawk: 0.54 },
    null, 60, 16),

  stn(47, 'wild', 'DEEP OCEAN NIGHT',
    '16-BIT OPEN COAST · PURE SURF, GULLS & FOGHORN (NO MUSIC)',
    { surf: 0.62, wind: 0.26, seagull: 0.48, horn: 0.42 },
    null, 56, 16),

  stn(48, 'wild', 'CABIN THUNDERSTORM',
    '16-BIT TIMBER ROOF · PURE RAIN, THUNDER, HEARTH & SPARKS',
    { thunder: 0.56, rain: 0.30, fire: 0.36, sparks: 0.42 },
    null, 58, 16),

  stn(49, 'wild', 'MIDNIGHT CRICKETS',
    '16-BIT SUMMER FIELD · PURE CRICKETS, POND FROGS & BROOK',
    { crickets: 0.24, frogs: 0.54, wind: 0.24, creek: 0.26 },
    null, 64, 16),

  stn(50, 'wild', 'DEEP SLEEP WIND',
    '8-BIT BEDROOM NIGHT · PURE SILKY WIND & LULLABY PULSE (NO MUSIC)',
    { wind: 0.58, ship: 0.28, heartbeat: 0.56 },
    null, 46, 8)
];
