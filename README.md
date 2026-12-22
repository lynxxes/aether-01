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
- **144 Independent Hardware Combos (`12 Chassis × 12 LCD Screens`):** Configured inside the strictly non-touch in-LCD Game Boy `SYS` OS navigated entirely by the D-Pad, `A`, and `B` buttons.
- **Game Boy Handheld Hardware Layout:** Large framed box dot-matrix LCD with animated 1-bit pixel art & live oscilloscope, oversized recessed molded plastic horizontal 6-bank Game Boy-style thumbwheel with rolling grip teeth, 4-digit mechanical channel/sleep counter, top-right ridged hardware Power/Play slide switch (`OFF ◄──► ON` with 1.5s soft fade), oversized Cross D-Pad with molded directional grip grooves, tilted glossy burgundy `B` / `A` buttons, classic angled `SELECT · SYS` and `START · SLEEP` rubber pill buttons (with 60s automatic sleep fade-out), and diagonal Game Boy speaker vents.
- **iOS Silent-Switch Playback & Bespoke Hardware App Icon:** Uses `navigator.audioSession.type = 'playback'` paired with an in-memory silent PCM WAV `<audio>` playback anchor so audio plays on iPhone/iOS even when the physical ringer/silent switch is OFF, plus lock-screen Media Session controls and custom miniature AETHER-01 device icons (`180×180`, `192×192`, `512×512`).
