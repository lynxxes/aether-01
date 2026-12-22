// ============================================================================
// AETHER-01 // CLOUD RUN STATIC PWA + LIVE FIRESTORE TELEMETRY SERVER
// Serves the handheld PWA, Owner Stats Dashboard, and privacy-safe /api/pulse
// telemetry backed by Firestore Enterprise (aether-01-db) via firebase-admin.
// ============================================================================

const http = require('http');
const fs = require('fs');
const path = require('path');
const { initializeApp, applicationDefault, getApps } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');

const PORT = Number(process.env.PORT) || 8080;
const ROOT_DIR = __dirname;

// Load Firebase project & named database ID from firebase-applet-config.json
let fbConfig = { projectId: 'industrious-wording-ztpdm', firestoreDatabaseId: 'aether-01-db' };
try {
  const raw = fs.readFileSync(path.join(ROOT_DIR, 'firebase-applet-config.json'), 'utf8');
  fbConfig = { ...fbConfig, ...JSON.parse(raw) };
} catch (_) {}

const PROJECT_ID = fbConfig.projectId || process.env.GOOGLE_CLOUD_PROJECT || 'industrious-wording-ztpdm';
const DATABASE_ID = fbConfig.firestoreDatabaseId || 'aether-01-db';

let db = null;
try {
  const app = getApps().length
    ? getApps()[0]
    : initializeApp({ projectId: PROJECT_ID });
  db = getFirestore(app, DATABASE_ID);
  console.log(`[AETHER-01] Firestore initialized: ${PROJECT_ID} / ${DATABASE_ID}`);
} catch (err) {
  console.error('[AETHER-01] Firestore init warning:', err && err.message ? err.message : err);
}

// ============================================================================
// SECURITY & STATIC FILE CONFIGURATION
// ============================================================================
const ALLOWED_PUBLIC_FILES = new Set([
  '/',
  '/index.html',
  '/stats',
  '/stats.html',
  '/styles.css',
  '/stats.css',
  '/manifest.json',
  '/sw.js',
  '/firebase-applet-config.json'
]);

const ALLOWED_PUBLIC_PREFIXES = ['/js/', '/icons/'];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (origin === 'https://lynxxes.github.io') return true;
  if (/^https:\/\/[a-z0-9-]+\.(run\.app|cloud\.run)$/i.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (!origin) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// ============================================================================
// IN-MEMORY LIVE PRESENCE CACHE + SANITIZATION HELPERS
// ============================================================================
const ACTIVE_WINDOW_MS = 75_000;
const activeSessions = new Map(); // sessionId -> { lastSeenMs, stationNum, isPlaying, seenNew }
const sessionRateMap = new Map(); // sessionId -> lastPulseMs
let cachedPeakConcurrent = 0;
let cachedSummaryMini = { totalSessions: 0, totalListenSeconds: 0, peakConcurrent: 0 };
let hydratedFromDb = false;

function pruneActiveSessions() {
  const cutoff = Date.now() - ACTIVE_WINDOW_MS;
  for (const [id, info] of activeSessions.entries()) {
    if (info.lastSeenMs < cutoff) activeSessions.delete(id);
  }
  for (const [id, ts] of sessionRateMap.entries()) {
    if (ts < cutoff) sessionRateMap.delete(id);
  }
}

async function hydrateFromFirestoreOnce() {
  if (hydratedFromDb || !db) return;
  hydratedFromDb = true;
  try {
    const sumSnap = await db.collection('stats_global').doc('summary').get();
    if (sumSnap.exists) {
      const d = sumSnap.data() || {};
      cachedPeakConcurrent = Number(d.peakConcurrent) || 0;
      cachedSummaryMini = {
        totalSessions: Number(d.totalSessions) || 0,
        totalListenSeconds: Number(d.totalListenSeconds) || 0,
        peakConcurrent: cachedPeakConcurrent
      };
    }
    const cutoffTs = Timestamp.fromMillis(Date.now() - ACTIVE_WINDOW_MS);
    const recentSnap = await db.collection('sessions').where('lastSeenAt', '>=', cutoffTs).limit(200).get();
    recentSnap.forEach((doc) => {
      const d = doc.data() || {};
      const seenMs = d.lastSeenAt && typeof d.lastSeenAt.toMillis === 'function' ? d.lastSeenAt.toMillis() : Date.now();
      activeSessions.set(doc.id, {
        lastSeenMs: seenMs,
        stationNum: Number(d.stationNum) || 1,
        isPlaying: Boolean(d.isPlaying),
        seenNew: true
      });
    });
  } catch (err) {
    console.warn('[AETHER-01] Hydrate skipped:', err && err.message ? err.message : err);
  }
}

function cleanStr(val, maxLen, fallback = '') {
  if (typeof val !== 'string') return fallback;
  return val.replace(/[^\w\s:/.\-+&]/g, '').trim().slice(0, maxLen) || fallback;
}

function cleanKey(val, maxLen, fallback = 'unknown') {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen);
  return cleaned || fallback;
}

function clampNum(val, lo, hi, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

function readJsonBody(req, maxBytes = 8192) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (_) {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

// ============================================================================
// TELEMETRY API HANDLERS
// ============================================================================
async function handlePulse(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message });
  }

  const sessionId = typeof body.sessionId === 'string' && /^[a-zA-Z0-9_-]{8,48}$/.test(body.sessionId)
    ? body.sessionId
    : null;
  if (!sessionId) {
    return sendJson(res, 400, { ok: false, error: 'INVALID_SESSION_ID' });
  }

  const nowMs = Date.now();
  const eventType = cleanStr(body.event, 20, 'heartbeat');
  const prevPulseMs = sessionRateMap.get(sessionId) || 0;
  if (eventType === 'heartbeat' && nowMs - prevPulseMs < 1500) {
    return sendJson(res, 200, { ok: true, throttled: true });
  }
  sessionRateMap.set(sessionId, nowMs);

  await hydrateFromFirestoreOnce();
  pruneActiveSessions();

  const stationNum = clampNum(body.stationNum, 1, 50, 1);
  const stationName = cleanStr(body.stationName, 48, `STN ${String(stationNum).padStart(3, '0')}`);
  const bank = cleanKey(body.bank, 24, 'watch');
  const bit = Number(body.bit) === 8 ? 8 : 16;
  const style = cleanKey(body.style, 24, 'pure_fx');
  const chassis = cleanKey(body.chassis, 32, 'pocket-black');
  const lcd = cleanKey(body.lcd, 32, 'dmg-olive');
  const themeId = cleanKey(body.themeId, 32, 'custom');
  const isPlaying = Boolean(body.isPlaying);
  const deviceType = ['mobile', 'tablet', 'desktop'].includes(body.deviceType) ? body.deviceType : 'mobile';
  const orientation = body.orientation === 'landscape' ? 'landscape' : 'portrait';
  const installMode = body.installMode === 'pwa' ? 'pwa' : 'browser';
  const timezone = cleanStr(body.timezone, 64, 'UTC');
  const tzKey = cleanKey(timezone, 48, 'UTC');
  const localHour = clampNum(body.localHour, 0, 23, 12);
  const utcHour = String(new Date().getUTCHours()).padStart(2, '0');

  const deltaSec = clampNum(body.deltaSec, 0, 60, 0);
  const deltaClicks = clampNum(body.deltaClicks, 0, 100, 0);
  const deltaTunes = clampNum(body.deltaTunes, 0, 30, 0);
  const deltaSleepTimers = clampNum(body.deltaSleepTimers, 0, 10, 0);
  const deltaRandomRolls = clampNum(body.deltaRandomRolls, 0, 20, 0);

  const prevInfo = activeSessions.get(sessionId);
  const isNewSession = Boolean(body.isNewSession) && !(prevInfo && prevInfo.seenNew);

  activeSessions.set(sessionId, {
    lastSeenMs: nowMs,
    stationNum,
    isPlaying,
    seenNew: true
  });

  const liveCount = activeSessions.size;
  let livePlaying = 0;
  const activeStationSet = new Set();
  for (const s of activeSessions.values()) {
    if (s.isPlaying) {
      livePlaying++;
      activeStationSet.add(s.stationNum);
    }
  }

  if (db) {
    try {
      const batch = db.batch();
      const sessRef = db.collection('sessions').doc(sessionId);
      const sessionPayload = {
        sessionId,
        stationNum,
        stationName,
        bank,
        bit,
        style,
        chassis,
        lcd,
        themeId,
        isPlaying,
        deviceType,
        orientation,
        installMode,
        timezone,
        lastSeenAt: FieldValue.serverTimestamp(),
        listenSec: FieldValue.increment(deltaSec),
        tuneCount: FieldValue.increment(deltaTunes),
        clicks: FieldValue.increment(deltaClicks)
      };
      if (isNewSession) {
        sessionPayload.startedAt = FieldValue.serverTimestamp();
      }
      batch.set(sessRef, sessionPayload, { merge: true });

      const sumRef = db.collection('stats_global').doc('summary');
      const stnKey = String(stationNum).padStart(3, '0');
      const summaryUpdate = {
        lastUpdatedAt: FieldValue.serverTimestamp(),
        [`hourlyActivity.${utcHour}`]: FieldValue.increment(1)
      };

      if (isNewSession) {
        summaryUpdate.totalSessions = FieldValue.increment(1);
        summaryUpdate[`deviceBreakdown.${deviceType}`] = FieldValue.increment(1);
        summaryUpdate[`orientationBreakdown.${orientation}`] = FieldValue.increment(1);
        summaryUpdate[`timezoneCounts.${tzKey}`] = FieldValue.increment(1);
        summaryUpdate[`chassisCounts.${chassis}`] = FieldValue.increment(1);
        summaryUpdate[`lcdCounts.${lcd}`] = FieldValue.increment(1);
        summaryUpdate[`themeCounts.${themeId}`] = FieldValue.increment(1);
        if (installMode === 'pwa') summaryUpdate.pwaSessions = FieldValue.increment(1);
        if (localHour >= 0 && localHour <= 4) summaryUpdate.nightOwlSessions = FieldValue.increment(1);
        cachedSummaryMini.totalSessions += 1;
      }

      if (eventType === 'theme') {
        summaryUpdate[`chassisCounts.${chassis}`] = FieldValue.increment(1);
        summaryUpdate[`lcdCounts.${lcd}`] = FieldValue.increment(1);
        summaryUpdate[`themeCounts.${themeId}`] = FieldValue.increment(1);
      }

      if (deltaTunes > 0 || isNewSession) {
        const inc = Math.max(1, deltaTunes);
        summaryUpdate.totalTuneEvents = FieldValue.increment(inc);
        summaryUpdate[`stationCounts.${stnKey}`] = FieldValue.increment(inc);
        summaryUpdate[`bankCounts.${bank}`] = FieldValue.increment(inc);
        summaryUpdate[`styleCounts.${style}`] = FieldValue.increment(inc);
      }

      if (deltaSec > 0) {
        summaryUpdate.totalListenSeconds = FieldValue.increment(deltaSec);
        summaryUpdate[`stationSeconds.${stnKey}`] = FieldValue.increment(deltaSec);
        if (bit === 8) summaryUpdate.total8BitSeconds = FieldValue.increment(deltaSec);
        else summaryUpdate.total16BitSeconds = FieldValue.increment(deltaSec);
        cachedSummaryMini.totalListenSeconds += deltaSec;
      }

      if (deltaClicks > 0) summaryUpdate.totalButtonClicks = FieldValue.increment(deltaClicks);
      if (deltaSleepTimers > 0) summaryUpdate.totalSleepTimers = FieldValue.increment(deltaSleepTimers);
      if (deltaRandomRolls > 0) summaryUpdate.totalRandomRolls = FieldValue.increment(deltaRandomRolls);

      if (liveCount > cachedPeakConcurrent) {
        cachedPeakConcurrent = liveCount;
        cachedSummaryMini.peakConcurrent = liveCount;
        summaryUpdate.peakConcurrent = liveCount;
        summaryUpdate.peakConcurrentAt = FieldValue.serverTimestamp();
      }

      batch.set(sumRef, summaryUpdate, { merge: true });
      await batch.commit();
    } catch (err) {
      console.error('[AETHER-01] Pulse Firestore write error:', err && err.message ? err.message : err);
    }
  }

  return sendJson(res, 200, {
    ok: true,
    liveListeners: liveCount,
    livePlaying,
    activeStationsCount: activeStationSet.size,
    peakConcurrent: Math.max(cachedPeakConcurrent, liveCount)
  });
}

async function handleLeave(req, res) {
  let body = {};
  try {
    body = await readJsonBody(req, 2048);
  } catch (_) {}

  const sessionId = typeof body.sessionId === 'string' && /^[a-zA-Z0-9_-]{8,48}$/.test(body.sessionId)
    ? body.sessionId
    : null;
  if (sessionId) {
    activeSessions.delete(sessionId);
    if (db) {
      try {
        await db.collection('sessions').doc(sessionId).set(
          {
            isPlaying: false,
            lastSeenAt: Timestamp.fromMillis(Date.now() - ACTIVE_WINDOW_MS - 5000)
          },
          { merge: true }
        );
      } catch (_) {}
    }
  }
  return sendJson(res, 200, { ok: true });
}

async function handlePublicPulse(req, res) {
  await hydrateFromFirestoreOnce();
  pruneActiveSessions();
  let livePlaying = 0;
  const activeStationSet = new Set();
  for (const s of activeSessions.values()) {
    if (s.isPlaying) {
      livePlaying++;
      activeStationSet.add(s.stationNum);
    }
  }
  return sendJson(res, 200, {
    ok: true,
    liveListeners: activeSessions.size,
    livePlaying,
    activeStationsCount: activeStationSet.size,
    peakConcurrent: Math.max(cachedPeakConcurrent, activeSessions.size),
    totalSessions: cachedSummaryMini.totalSessions,
    totalListenSeconds: cachedSummaryMini.totalListenSeconds
  });
}

// ============================================================================
// STATIC FILE SERVER
// ============================================================================
function serveStatic(req, res, urlPath) {
  let cleanPath = urlPath.split('?')[0];
  if (cleanPath === '/' || cleanPath === '') cleanPath = '/index.html';
  if (cleanPath === '/stats' || cleanPath === '/stats/') cleanPath = '/stats.html';

  const allowed = ALLOWED_PUBLIC_FILES.has(cleanPath)
    || ALLOWED_PUBLIC_PREFIXES.some((p) => cleanPath.startsWith(p));
  if (!allowed || cleanPath.includes('..')) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const fullPath = path.join(ROOT_DIR, cleanPath.replace(/^\/+/, ''));
  if (!fullPath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const isSwOrHtml = ext === '.html' || cleanPath === '/sw.js' || cleanPath === '/firebase-applet-config.json';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': isSwOrHtml ? 'no-cache' : 'public, max-age=300'
    });
    res.end(content);
  });
}

// ============================================================================
// HTTP SERVER BOOTSTRAP
// ============================================================================
const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath.startsWith('/api/')) {
    setCorsHeaders(req, res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (urlPath === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        projectId: PROJECT_ID,
        databaseId: DATABASE_ID,
        firestoreReady: Boolean(db),
        uptimeSec: Math.floor(process.uptime())
      });
    }
    if (urlPath === '/api/pulse' && req.method === 'POST') {
      return handlePulse(req, res);
    }
    if (urlPath === '/api/leave' && req.method === 'POST') {
      return handleLeave(req, res);
    }
    if (urlPath === '/api/public-pulse' && req.method === 'GET') {
      return handlePublicPulse(req, res);
    }
    return sendJson(res, 404, { ok: false, error: 'UNKNOWN_API_ROUTE' });
  }

  serveStatic(req, res, urlPath);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[AETHER-01] Listening on http://0.0.0.0:${PORT}`);
});
