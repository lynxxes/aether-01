# AETHER-01 // LIVE REALM RADIO · 50 PROCEDURAL STATIONS

A mobile-first, offline-capable Progressive Web App blending the tactile hardware aesthetic of **FOLIO-01**, **AA-2400**, and a **classic Game Boy** into a 50-station global UTC-synchronized procedural soundscape & generative music radio.

**Live PWA:** https://lynxxes.github.io/aether-01/

### Highlights
- **50 Unique Video-Game-Area Live Stations (`STN 001` – `STN 050`) across 6 Realm Banks:**
  - **WATCH & HEARTH (`001–009`):** *Keeping Watch*, *By The Hearth*, *Iron & Anvil*, *Timber Lodge*, *Highland Outpost*, *Campfire Frontier*, *Whiskey & Vinyl*, *Ranger Tower*, *Night Garrison*
  - **CITY & LO-FI (`010–018`):** *City Lo-Fi*, *Midnight Diner*, *Subway Line 04*, *Skyline Overlook*, *Tape Deck Loft*, *Night Garage*, *Jazz Balcony*, *Express Sleeper*, *Downtown 3AM*
  - **8-BIT & GAMER (`019–027`):** *City 8-Bit*, *Pixel Tavern*, *Overworld Meadow*, *Save Room Sanctuary*, *Dungeon Torchlight*, *Starport 1989*, *Cartridge Rain*, *Boss Campfire*, *Orbital Bridge*
  - **STUDY & FOCUS (`028–035`):** *Archival Library*, *Rainy Study*, *Candlelit Desk*, *Conservatory*, *Deep Work Lab*, *Pixel Pomodoro*, *Morning Roastery*, *Quiet Scriptorium*
  - **SANCTUARY (`036–042`):** *Upper Room*, *Stone Abbey*, *Still Waters*, *Cedar Porch*, *Dawn Chapel*, *Quiet Harbor*, *Thunder Shelter*
  - **WILDERNESS (`043–050`):** *Pine Ridge Wind*, *Forest Brook*, *Coastal Drift*, *North Wind Pass*, *Deep Ocean Night*, *Cabin Thunderstorm*, *Midnight Crickets*, *Deep Sleep Wind*
- **Global UTC Clock-Synced Live Radio (Zero Servers):** Every station uses a deterministic Mulberry32 PRNG seeded by `(stationNumber, globalUtcBarIndex)` so listeners tuning into the same station hear the same bar, chords, and notes together in real time.
- **100% Procedural Web Audio Engine:** Acoustic fingerstyle guitar, medieval RPG lute, 8-bit chiptune (25%/12.5% duty-cycle pulse + NES triangle bass + chip drums), lo-fi Rhodes + tape wobble, felt piano, shimmering worship pads, ambient drones, plus silky, non-harsh wind, window rain, fireplace, forge, city, retro city 8-bit FX, clockwork, ocean, and starship layers.
- **225 Independent Hardware Combos (`15 Console Shells × 15 LCD Screens`):** Includes Playdate Gold, Onyx Pocket, DMG Classic, **3 Translucent PCB Editions** (Atomic Purple, Glacier Clear, Jungle Clear), Coral Peach, Mint Matcha, Indigo GBA, Teal Color, Berry Color, Spice Orange, Kiwi Lime, Famicom 20th, and Platinum SP — paired with 15 handheld screen technologies (DMG Olive, Playdate 1-Bit, GB Light EL, Bivert Blue, Sakura Pink, GG Turquoise, Midnight OLED, etc.).
- **50 Unique Animated Pixel-Art Station Scenes (`STN 001`–`STN 050`):** Every station renders its own bespoke 12×12 moving 1-bit pixel picture (flickering watchtower brazier, spinning cassette reels, dancing 8-bit invader, hourglass sand, sweeping lighthouse, bobbing sailboat, sleeping moon, etc.).
- **Full-Screen Edge-to-Edge Playdate × Game Boy Layout:** Slim rounded bezel with edge-to-edge non-touch dot-matrix LCD, recessed horizontal molded plastic 6-bank thumbwheel with rolling grip teeth, 4-digit mechanical channel/sleep counter, top-right Power/Play slide switch + jewel LED, oversized rounded Cross D-Pad & widely spaced glossy `B` / `A` buttons in individual flush shell sockets, raised centered `SELECT · SYS` and `START · SLEEP` pills, and bigger playful oval corner speaker grilles.
- **Per-Button Tactile Audio/Haptics, iOS Silent-Mode Playback & Custom Device Icon:** Tailored mechanical switch sounds and mobile vibration patterns per button, `navigator.audioSession.type = 'playback'` + in-memory silent WAV playback anchor so iPhone plays audio even with the ringer switch OFF, and custom miniature AETHER-01 device icons (`180×180`, `192×192`, `512×512`).
