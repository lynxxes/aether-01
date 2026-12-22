// ============================================================================
// AETHER-01 // LIVE BROADCAST TELEMETRY & OWNER STATS DASHBOARD CONTROLLER
// Uses Firebase Auth (Google Sign-In) + real-time Firestore onSnapshot streams
// gated strictly behind onAuthStateChanged + owner admin security rules.
// ============================================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

import {
  CHASSIS_THEMES,
  LCD_THEMES,
  CURATED_THEMES,
  REALM_BANKS,
  STATIONS
} from './presets.js';
import { loadPersonalStats, getTelemetryBaseUrl } from './telemetry.js';

const $ = (id) => document.getElementById(id);

const dom = {
  connLed: $('conn-led'),
  connLabel: $('conn-label'),
  ownerEmail: $('owner-email'),
  btnSignin: $('btn-signin'),
  btnSignout: $('btn-signout'),
  btnGateSignin: $('btn-gate-signin'),
  btnOpenBrowser: $('btn-open-browser'),
  alertBanner: $('alert-banner'),
  authGate: $('auth-gate'),
  gateMiniLive: $('gate-mini-live'),
  liveDashboard: $('live-dashboard'),

  kpiLiveNow: $('kpi-live-now'),
  kpiLiveSub: $('kpi-live-sub'),
  kpiActivePct: $('kpi-active-pct'),
  kpiStationsLive: $('kpi-stations-live'),
  kpiTopLiveStn: $('kpi-top-live-stn'),
  kpiTotalTime: $('kpi-total-time'),
  kpiTotalSessions: $('kpi-total-sessions'),
  kpiUtcClock: $('kpi-utc-clock'),
  kpiGlobalVibe: $('kpi-global-vibe'),
  kpiGlobalEra: $('kpi-global-era'),

  liveRadarMeta: $('live-radar-meta'),
  liveStationList: $('live-station-list'),
  quirkyGrid: $('quirky-grid'),
  matrix50: $('matrix-50'),
  matrixInspector: $('matrix-inspector'),
  topStationsList: $('top-stations-list'),
  bitSplitWrap: $('bit-split-wrap'),
  realmBanksList: $('realm-banks-list'),
  topChassisList: $('top-chassis-list'),
  topLcdList: $('top-lcd-list'),
  hourlyChart: $('hourly-chart'),
  deviceChips: $('device-chips'),
  tzChips: $('tz-chips'),

  passportRank: $('passport-rank'),
  passportGrid: $('passport-grid')
};

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

let auth = null;
let db = null;
let unsubSessions = null;
let unsubSummary = null;
let latestSessions = [];
let latestSummary = {};

// ============================================================================
// STRUCTURED FIRESTORE ERROR HANDLING
// ============================================================================
function showAlert(msg) {
  dom.alertBanner.textContent = msg;
  dom.alertBanner.hidden = false;
}

function hideAlert() {
  dom.alertBanner.hidden = true;
}

function handleFirestoreError(error, operationType, path) {
  const u = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: u?.emailVerified || null,
      isAnonymous: u?.isAnonymous || null,
      tenantId: u?.tenantId || null,
      providerInfo: u?.providerData?.map((p) => ({ providerId: p.providerId, email: p.email })) || []
    }
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  if (/permission|insufficient/i.test(errInfo.error)) {
    showAlert(`Access restricted: signed-in account (${u?.email || 'none'}) does not have owner telemetry permissions for ${path}. Sign in with the project owner Google Account.`);
  } else {
    showAlert(`Telemetry stream error (${path}): ${errInfo.error}`);
  }
}

// ============================================================================
// FORMATTERS & FUN COMPUTATIONS
// ============================================================================
function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h >= 100) return `${h.toLocaleString()}h ${String(m).padStart(2, '0')}m`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(rem).padStart(2, '0')}s`;
}

function formatCompact(num) {
  const n = Math.floor(Number(num) || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function computeVibeMood(activeSessions) {
  if (!activeSessions.length) return 'QUIET STANDBY';
  const bankCounts = {};
  let playing = 0;
  for (const s of activeSessions) {
    if (s.isPlaying) {
      playing++;
      bankCounts[s.bank] = (bankCounts[s.bank] || 0) + 1;
    }
  }
  if (!playing) return 'TUNING THE DIAL';
  const topBank = Object.entries(bankCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'watch';
  const moods = {
    watch: 'COZY HEARTH WATCH',
    city: 'MIDNIGHT LO-FI WAVE',
    gamer: '8-BIT ARCADE PULSE',
    study: 'DEEP FOCUS FLOW',
    sanctuary: 'SANCTUARY STILLNESS',
    wild: 'WILDERNESS DRIFT'
  };
  return moods[topBank] || 'LIVE BROADCAST';
}

function getActiveSessions(rawList) {
  const cutoff = Date.now() - 80_000;
  return rawList.filter((s) => {
    const ms = s.lastSeenAt && typeof s.lastSeenAt.toMillis === 'function'
      ? s.lastSeenAt.toMillis()
      : (typeof s.lastSeenAt === 'number' ? s.lastSeenAt : 0);
    return ms >= cutoff;
  });
}

// ============================================================================
// PERSONAL CONSOLE PASSPORT (ALWAYS AVAILABLE, EVEN OFFLINE)
// ============================================================================
function renderPersonalPassport() {
  const p = loadPersonalStats();
  const discovered = p.stationsDiscovered.length;
  let rank = 'CARTRIDGE SCOUT';
  if (discovered >= 45 || p.totalListenSec >= 36000) rank = 'AETHER ARCHIVIST';
  else if (discovered >= 25 || p.totalListenSec >= 10800) rank = 'SIGNAL ARCHITECT';
  else if (discovered >= 10 || p.totalListenSec >= 1800) rank = 'REALM EXPLORER';

  dom.passportRank.textContent = `RANK: ${rank}`;

  const topEntry = Object.entries(p.stationSec).sort((a, b) => b[1] - a[1])[0];
  const topStn = topEntry ? STATIONS.find((s) => s.code === topEntry[0]) : null;
  const totalBit = (p.bitSec[8] || 0) + (p.bitSec[16] || 0);
  const pct8 = totalBit > 0 ? Math.round(((p.bitSec[8] || 0) / totalBit) * 100) : 0;

  const tiles = [
    { k: 'STATIONS DISCOVERED', v: `${discovered} / 50`, s: `${Math.round((discovered / 50) * 100)}% of world map unlocked` },
    { k: 'YOUR LISTENING TIME', v: formatDuration(p.totalListenSec), s: `${p.sessionsCount} sessions · ${p.totalTunes} tunes` },
    { k: 'YOUR TOP STATION', v: topStn ? `STN ${topStn.code}` : '—', s: topStn ? `${topStn.name} (${formatDuration(topEntry[1])})` : 'Play a station to log time' },
    { k: 'YOUR HARDWARE WEAR', v: `${formatCompact(p.totalClicks)} CLICKS`, s: totalBit > 0 ? `${pct8}% 8-Bit · ${100 - pct8}% 16-Bit` : `${p.themesTried.length} themes tried` }
  ];

  dom.passportGrid.innerHTML = tiles.map((t) => `
    <div class="passport-tile">
      <span class="passport-k">${t.k}</span>
      <span class="passport-v">${t.v}</span>
      <span class="passport-s">${t.s}</span>
    </div>
  `).join('');
}

// ============================================================================
// REAL-TIME GLOBAL TELEMETRY RENDERER
// ============================================================================
function renderGlobalDashboard() {
  const active = getActiveSessions(latestSessions);
  const playing = active.filter((s) => s.isPlaying);
  const standby = active.length - playing.length;
  const sum = latestSummary || {};

  // Group live listeners by station
  const liveByStation = new Map();
  for (const s of active) {
    const n = Number(s.stationNum) || 1;
    const cur = liveByStation.get(n) || { total: 0, playing: 0 };
    cur.total += 1;
    if (s.isPlaying) cur.playing += 1;
    liveByStation.set(n, cur);
  }

  const activeStationsSorted = Array.from(liveByStation.entries())
    .sort((a, b) => b[1].playing - a[1].playing || b[1].total - a[1].total);

  // 1. HERO KPIs
  dom.kpiLiveNow.textContent = String(active.length);
  dom.kpiLiveSub.textContent = `${playing.length} ON AIR · ${standby} STANDBY`;

  const activeStnCount = activeStationsSorted.length;
  dom.kpiStationsLive.textContent = `${activeStnCount} / 50`;
  dom.kpiActivePct.textContent = `${Math.round((activeStnCount / 50) * 100)}%`;
  if (activeStationsSorted.length > 0) {
    const topStn = STATIONS.find((s) => s.num === activeStationsSorted[0][0]);
    dom.kpiTopLiveStn.textContent = topStn
      ? `HOTTEST: STN ${topStn.code} ${topStn.name} (${activeStationsSorted[0][1].total})`
      : 'BROADCAST ACTIVE';
  } else {
    dom.kpiTopLiveStn.textContent = 'WAITING FOR NEXT LISTENER';
  }

  const totalSec = Number(sum.totalListenSeconds) || 0;
  const totalSess = Number(sum.totalSessions) || 0;
  const peak = Math.max(Number(sum.peakConcurrent) || 0, active.length);
  dom.kpiTotalTime.textContent = formatDuration(totalSec);
  dom.kpiTotalSessions.textContent = `${formatCompact(totalSess)} SESSIONS · PEAK ${peak} LIVE`;

  const s8 = Number(sum.total8BitSeconds) || 0;
  const s16 = Number(sum.total16BitSeconds) || 0;
  const bitSum = s8 + s16;
  const p8 = bitSum > 0 ? Math.round((s8 / bitSum) * 100) : 34;
  const p16 = 100 - p8;
  dom.kpiGlobalVibe.textContent = computeVibeMood(active);
  dom.kpiGlobalEra.textContent = `8-BIT ${p8}% · 16-BIT ${p16}%`;

  // 2. LIVE ON AIR RADAR LIST
  dom.liveRadarMeta.textContent = `${playing.length} PLAYING · ${activeStnCount} CHANNELS`;
  if (!activeStationsSorted.length) {
    dom.liveStationList.innerHTML = `<div class="empty-state">No listeners tuned in right this second — open AETHER-01 on your phone, iPad, or another tab to watch live presence light up!</div>`;
  } else {
    dom.liveStationList.innerHTML = activeStationsSorted.map(([num, counts]) => {
      const stn = STATIONS.find((s) => s.num === num) || STATIONS[0];
      const bitTag = `${stn.bit || 16}B`;
      const styleTag = stn.music ? stn.music.style.replace(/^gb-/, '').toUpperCase() : 'PURE FX';
      return `
        <div class="live-row">
          <div class="live-row-left">
            <span class="live-code">${stn.code}</span>
            <div class="live-title-stack">
              <div class="live-name">${stn.name}</div>
              <div class="live-meta">${bitTag} ${styleTag} · ${counts.playing} ON AIR / ${counts.total} TUNED</div>
            </div>
          </div>
          <span class="live-count-pill">● ${counts.total} LIVE</span>
        </div>
      `;
    }).join('');
  }

  // 3. FUN & QUIRKY STATS
  const dmgBatteryPacks = (totalSec / (15 * 3600)).toFixed(2); // 15 hrs per 4x AA Game Boy pack
  const approxNotes = Math.floor(totalSec * 16.5); // ~16.5 procedural notes/beats/pulses per sec
  const totalClicks = Number(sum.totalButtonClicks) || 0;
  const switchWearPct = ((totalClicks / 10_000_000) * 100).toFixed(4);
  const nightOwls = Number(sum.nightOwlSessions) || 0;
  const nightOwlPct = totalSess > 0 ? Math.round((nightOwls / totalSess) * 100) : 0;
  const pwaCount = Number(sum.pwaSessions) || 0;
  const pwaPct = totalSess > 0 ? Math.round((pwaCount / totalSess) * 100) : 0;
  const sleepTimers = Number(sum.totalSleepTimers) || 0;
  const randRolls = Number(sum.totalRandomRolls) || 0;
  const totalTunes = Number(sum.totalTuneEvents) || 0;
  const utcBarsToday = Math.floor(((Date.now() / 1000) % 86400) / 3.0);

  const quirkyTiles = [
    { k: '1989 DMG AA BATTERIES', v: `${dmgBatteryPacks} PACKS`, sub: '4×AA packs saved (15h/pack)' },
    { k: 'PROCEDURAL NOTES SYNTHED', v: formatCompact(approxNotes), sub: '100% live Web Audio, 0 MP3s' },
    { k: 'PHYSICAL SWITCH WEAR', v: `${formatCompact(totalClicks)}`, sub: `${switchWearPct}% of 10M click rating` },
    { k: 'NIGHT OWL INDEX', v: `${nightOwlPct}%`, sub: `${nightOwls} sessions past midnight` },
    { k: 'SLEEP TIMER LULLABIES', v: formatCompact(sleepTimers), sub: 'Bedtime countdowns armed' },
    { k: 'A-BUTTON RANDOM ROLLS', v: formatCompact(randRolls), sub: `${formatCompact(totalTunes)} total channel tunes` },
    { k: 'HOME SCREEN PWA RATE', v: `${pwaPct}%`, sub: `${pwaCount} installed app sessions` },
    { k: 'GLOBAL UTC BARS TODAY', v: formatCompact(utcBarsToday), sub: 'Synced worldwide on 50 channels' }
  ];

  dom.quirkyGrid.innerHTML = quirkyTiles.map((q) => `
    <div class="quirky-tile">
      <span class="quirky-k">${q.k}</span>
      <span class="quirky-v">${q.v}</span>
      <span class="quirky-sub">${q.sub}</span>
    </div>
  `).join('');

  // 4. 50-STATION HEATMAP MATRIX
  const stnCounts = sum.stationCounts || {};
  const stnSecs = sum.stationSeconds || {};
  const maxStnPlays = Math.max(1, ...Object.values(stnCounts).map((v) => Number(v) || 0));

  dom.matrix50.innerHTML = STATIONS.map((stn) => {
    const live = liveByStation.get(stn.num);
    const plays = Number(stnCounts[stn.code]) || 0;
    const pct = Math.min(100, Math.round((plays / maxStnPlays) * 100));
    return `
      <button type="button" class="matrix-tile${live ? ' is-live' : ''}" data-stn="${stn.num}">
        <div class="matrix-top">
          <span>${stn.code}</span>
          <span class="matrix-bit">${live ? `●${live.total}` : `${stn.bit}B`}</span>
        </div>
        <div class="matrix-name">${stn.name}</div>
        <div class="matrix-bar"><span style="width:${pct}%"></span></div>
      </button>
    `;
  }).join('');

  dom.matrix50.querySelectorAll('.matrix-tile').forEach((btn) => {
    const inspect = () => {
      const n = Number(btn.getAttribute('data-stn'));
      const stn = STATIONS.find((s) => s.num === n);
      if (!stn) return;
      const live = liveByStation.get(n);
      const plays = Number(stnCounts[stn.code]) || 0;
      const secs = Number(stnSecs[stn.code]) || 0;
      const styleTag = stn.music ? `${stn.bit}B ${stn.music.style.replace(/^gb-/, '').toUpperCase()}` : `${stn.bit}B PURE FX`;
      dom.matrixInspector.textContent =
        `STN ${stn.code} · ${stn.name} (${styleTag}) — ${live ? `${live.total} LIVE NOW (${live.playing} playing)` : '0 live now'} · ${plays.toLocaleString()} all-time tunes · ${formatDuration(secs)} listened`;
    };
    btn.addEventListener('mouseenter', inspect);
    btn.addEventListener('click', inspect);
  });

  // 5. TOP 10 MOST-PLAYED STATIONS
  const top10 = STATIONS
    .map((s) => ({
      stn: s,
      plays: Number(stnCounts[s.code]) || 0,
      secs: Number(stnSecs[s.code]) || 0
    }))
    .sort((a, b) => b.secs - a.secs || b.plays - a.plays)
    .slice(0, 10);
  const topScoreMax = Math.max(1, top10[0]?.secs || top10[0]?.plays || 1);

  dom.topStationsList.innerHTML = top10.map((item, idx) => {
    const metric = top10[0]?.secs > 0 ? item.secs : item.plays;
    const widthPct = Math.max(2, Math.round((metric / topScoreMax) * 100));
    return `
      <div class="bar-row">
        <div class="bar-head">
          <span>#${idx + 1} · ${item.stn.code} ${item.stn.name}</span>
          <span class="bar-val">${item.plays} tunes · ${formatDuration(item.secs)}</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${widthPct}%"></div></div>
      </div>
    `;
  }).join('');

  // 6. 8-BIT VS 16-BIT SPLIT & REALM BANKS
  dom.bitSplitWrap.innerHTML = `
    <div class="bit-split-bar">
      <div class="bit-8" style="width:${p8}%"></div>
      <div class="bit-16" style="width:${p16}%"></div>
    </div>
    <div class="bit-split-labels">
      <span style="color:#ff9b42">8-BIT DMG: ${p8}% (${formatDuration(s8)})</span>
      <span style="color:#6cb8ff">16-BIT SNES: ${p16}% (${formatDuration(s16)})</span>
    </div>
  `;

  const bankCounts = sum.bankCounts || {};
  const maxBank = Math.max(1, ...REALM_BANKS.map((b) => Number(bankCounts[b.id]) || 0));
  dom.realmBanksList.innerHTML = REALM_BANKS.map((b) => {
    const c = Number(bankCounts[b.id]) || 0;
    const w = Math.max(2, Math.round((c / maxBank) * 100));
    return `
      <div class="bar-row">
        <div class="bar-head">
          <span>${b.label}</span>
          <span class="bar-val">${c.toLocaleString()} tunes</span>
        </div>
        <div class="bar-track"><div class="bar-fill alt" style="width:${w}%"></div></div>
      </div>
    `;
  }).join('');

  // 7. POPULAR CONSOLE SHELLS & LCD SCREENS
  const chCounts = sum.chassisCounts || {};
  const lcCounts = sum.lcdCounts || {};
  const topCh = CHASSIS_THEMES
    .map((t) => ({ t, c: Number(chCounts[t.id]) || 0 }))
    .sort((a, b) => b.c - a.c)
    .slice(0, 6);
  const topLc = LCD_THEMES
    .map((t) => ({ t, c: Number(lcCounts[t.id]) || 0 }))
    .sort((a, b) => b.c - a.c)
    .slice(0, 6);

  dom.topChassisList.innerHTML = topCh.map(({ t, c }) => `
    <div class="swatch-row">
      <span class="swatch-left"><span class="swatch-dot" style="background:${t.swatch}"></span><span>${t.name}</span></span>
      <span class="bar-val">${c}</span>
    </div>
  `).join('');

  dom.topLcdList.innerHTML = topLc.map(({ t, c }) => `
    <div class="swatch-row">
      <span class="swatch-left"><span class="swatch-dot" style="background:${t.swatch}"></span><span>${t.name}</span></span>
      <span class="bar-val">${c}</span>
    </div>
  `).join('');

  // 8. 24-HOUR UTC ACTIVITY SPARKLINE, DEVICES & TIMEZONES
  const hourly = sum.hourlyActivity || {};
  const curUtcHr = new Date().getUTCHours();
  const maxHr = Math.max(1, ...Array.from({ length: 24 }, (_, h) => Number(hourly[String(h).padStart(2, '0')]) || 0));
  dom.hourlyChart.innerHTML = Array.from({ length: 24 }, (_, h) => {
    const key = String(h).padStart(2, '0');
    const val = Number(hourly[key]) || 0;
    const pct = Math.max(6, Math.round((val / maxHr) * 100));
    return `<div class="hour-bar${h === curUtcHr ? ' now' : ''}" style="height:${pct}%" title="${key}:00Z — ${val} pulses"></div>`;
  }).join('');

  const dev = sum.deviceBreakdown || {};
  const ori = sum.orientationBreakdown || {};
  dom.deviceChips.innerHTML = [
    `<span class="info-chip">MOBILE <strong>${dev.mobile || 0}</strong></span>`,
    `<span class="info-chip">IPAD / TABLET <strong>${dev.tablet || 0}</strong></span>`,
    `<span class="info-chip">DESKTOP <strong>${dev.desktop || 0}</strong></span>`,
    `<span class="info-chip">PORTRAIT <strong>${ori.portrait || 0}</strong></span>`,
    `<span class="info-chip">LANDSCAPE <strong>${ori.landscape || 0}</strong></span>`
  ].join('');

  const tzEntries = Object.entries(sum.timezoneCounts || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  dom.tzChips.innerHTML = tzEntries.length
    ? tzEntries.map(([tz, c]) => `<span class="info-chip">${tz.replace(/_/g, ' ')} <strong>${c}</strong></span>`).join('')
    : '<span class="info-chip">WORLD REGIONS WILL APPEAR AS LISTENERS JOIN</span>';
}

// ============================================================================
// REAL-TIME FIRESTORE SUBSCRIPTION LIFECYCLE
// ============================================================================
function detachListeners() {
  if (unsubSessions) { unsubSessions(); unsubSessions = null; }
  if (unsubSummary) { unsubSummary(); unsubSummary = null; }
}

function attachOwnerListeners() {
  detachListeners();
  if (!db) return;

  dom.connLed.className = 'led-dot live';
  dom.connLabel.textContent = 'LIVE STREAM';

  unsubSessions = onSnapshot(
    collection(db, 'sessions'),
    (snap) => {
      hideAlert();
      latestSessions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderGlobalDashboard();
    },
    (err) => {
      dom.connLed.className = 'led-dot';
      dom.connLabel.textContent = 'RESTRICTED';
      handleFirestoreError(err, OperationType.LIST, 'sessions');
    }
  );

  unsubSummary = onSnapshot(
    doc(db, 'stats_global', 'summary'),
    (snap) => {
      latestSummary = snap.exists() ? snap.data() : {};
      renderGlobalDashboard();
    },
    (err) => handleFirestoreError(err, OperationType.GET, 'stats_global/summary')
  );
}

// ============================================================================
// GOOGLE SIGN-IN & BOOTSTRAP
// ============================================================================
async function triggerSignIn() {
  hideAlert();
  // Normalize 127.0.0.1 to localhost before signInWithPopup (Firebase Auth pre-authorizes localhost)
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return;
  }

  if (!auth) {
    showAlert('Firebase configuration is still loading — please wait a second and try again.');
    return;
  }

  try {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  } catch (err) {
    const code = err?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      dom.btnOpenBrowser.href = standaloneUrl.toString();
      dom.btnOpenBrowser.hidden = false;
      showAlert(`Sign-in popup could not complete (${code}). Open this page directly in your browser using the button below to sign in.`);
    } else {
      showAlert(`Sign-in failed: ${err?.message || String(err)}`);
    }
  }
}

async function fetchPublicGateSummary() {
  const base = getTelemetryBaseUrl();
  if (!base) {
    dom.gateMiniLive.textContent = 'LIVE TELEMETRY READY · SIGN IN ABOVE TO STREAM REAL-TIME DASHBOARD';
    return;
  }
  try {
    const r = await fetch(`${base}/api/public-pulse`, { cache: 'no-store' });
    if (!r.ok) return;
    const d = await r.json();
    if (d && d.ok) {
      dom.gateMiniLive.textContent =
        `PUBLIC PULSE: ${d.liveListeners} ONLINE NOW (${d.livePlaying} ON AIR · ${d.activeStationsCount} STATIONS) · PEAK ${d.peakConcurrent}`;
    }
  } catch (_) {
    dom.gateMiniLive.textContent = 'SIGN IN WITH GOOGLE TO VIEW LIVE FIRESTORE TELEMETRY';
  }
}

async function init() {
  renderPersonalPassport();
  fetchPublicGateSummary();

  // Live UTC clock + periodic prune refresh for active session timeout
  const tickClock = () => {
    const d = new Date();
    dom.kpiUtcClock.textContent =
      `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')}Z`;
  };
  tickClock();
  setInterval(tickClock, 1000);
  setInterval(() => {
    renderPersonalPassport();
    if (auth?.currentUser) renderGlobalDashboard();
  }, 15000);

  // Embedded iframe detection fallback
  if (window.self !== window.top) {
    dom.btnOpenBrowser.href = window.location.href;
    dom.btnOpenBrowser.hidden = false;
  }

  dom.btnSignin.addEventListener('click', triggerSignIn);
  dom.btnGateSignin.addEventListener('click', triggerSignIn);
  dom.btnSignout.addEventListener('click', async () => {
    if (auth) await signOut(auth);
  });

  try {
    const resp = await fetch('./firebase-applet-config.json', { cache: 'no-store' });
    if (!resp.ok) throw new Error('Missing firebase-applet-config.json');
    const firebaseConfig = await resp.json();
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);

    onAuthStateChanged(auth, (user) => {
      if (user) {
        dom.ownerEmail.textContent = user.email || user.displayName || 'SIGNED IN';
        dom.ownerEmail.hidden = false;
        dom.btnSignin.hidden = true;
        dom.btnSignout.hidden = false;
        dom.authGate.hidden = true;
        dom.liveDashboard.hidden = false;
        attachOwnerListeners();
      } else {
        detachListeners();
        dom.ownerEmail.hidden = true;
        dom.btnSignin.hidden = false;
        dom.btnSignout.hidden = true;
        dom.authGate.hidden = false;
        dom.liveDashboard.hidden = true;
        dom.connLed.className = 'led-dot';
        dom.connLabel.textContent = 'STANDBY';
        fetchPublicGateSummary();
      }
    });
  } catch (err) {
    showAlert(`Could not initialize Firebase telemetry: ${err.message}`);
  }
}

init();
