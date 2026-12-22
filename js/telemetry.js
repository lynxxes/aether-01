// ============================================================================
// AETHER-01 // LIVE ANONYMOUS TELEMETRY + LOCAL PERSONAL CONSOLE PASSPORT
// Zero PII. Sends lightweight presence & aggregate pulses to Cloud Run /api/pulse
// and persists personal listening milestones locally in localStorage.
// ============================================================================

const PERSONAL_STATS_KEY = 'aether01_personal_stats_v1';
const SESSION_ID_KEY = 'aether01_tab_session_v1';

// Automatically uses same-origin on Cloud Run / localhost; falls back to deployed Cloud Run URL on GitHub Pages
export const REMOTE_TELEMETRY_ORIGIN = 'https://aether-01-590617742247.us-west2.run.app';

export function getTelemetryBaseUrl() {
  if (typeof location === 'undefined') return '';
  if (location.protocol === 'file:') return REMOTE_TELEMETRY_ORIGIN;
  if (location.hostname === 'lynxxes.github.io') return REMOTE_TELEMETRY_ORIGIN;
  return location.origin;
}

function getOrCreateSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_ID_KEY);
    if (id && /^[a-zA-Z0-9_-]{8,48}$/.test(id)) return id;
    const rand = Array.from(crypto.getRandomValues(new Uint8Array(12)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    id = `ae_${rand}`;
    sessionStorage.setItem(SESSION_ID_KEY, id);
    return id;
  } catch (_) {
    return `ae_${Math.random().toString(36).slice(2, 14)}${Date.now().toString(36)}`;
  }
}

export function loadPersonalStats() {
  const def = {
    firstSeenAt: Date.now(),
    sessionsCount: 0,
    totalListenSec: 0,
    totalClicks: 0,
    totalTunes: 0,
    totalSleepTimers: 0,
    totalRandomRolls: 0,
    bitSec: { 8: 0, 16: 0 },
    stationsDiscovered: [],
    stationSec: {},
    themesTried: []
  };
  try {
    const raw = localStorage.getItem(PERSONAL_STATS_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return {
      ...def,
      ...parsed,
      bitSec: { 8: 0, 16: 0, ...(parsed.bitSec || {}) },
      stationsDiscovered: Array.isArray(parsed.stationsDiscovered) ? parsed.stationsDiscovered : [],
      stationSec: parsed.stationSec && typeof parsed.stationSec === 'object' ? parsed.stationSec : {},
      themesTried: Array.isArray(parsed.themesTried) ? parsed.themesTried : []
    };
  } catch (_) {
    return def;
  }
}

function savePersonalStats(stats) {
  try {
    localStorage.setItem(PERSONAL_STATS_KEY, JSON.stringify(stats));
  } catch (_) {}
}

function detectDeviceType() {
  if (typeof window === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const w = Math.min(window.innerWidth || 0, window.innerHeight || 0);
  const maxDim = Math.max(window.innerWidth || 0, window.innerHeight || 0);
  if (/iPad|Tablet/i.test(ua) || (navigator.maxTouchPoints > 1 && w >= 640 && maxDim <= 1400)) {
    return 'tablet';
  }
  if (/Mobi|Android|iPhone|iPod/i.test(ua) || maxDim <= 932) {
    return 'mobile';
  }
  return 'desktop';
}

function detectInstallMode() {
  if (typeof window === 'undefined') return 'browser';
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches
    || window.navigator?.standalone === true;
  return standalone ? 'pwa' : 'browser';
}

export class AetherTelemetry {
  constructor(getSnapshotFn) {
    this.getSnapshot = getSnapshotFn;
    this.sessionId = getOrCreateSessionId();
    this.personal = loadPersonalStats();
    this.personal.sessionsCount += 1;
    savePersonalStats(this.personal);

    this.sentNewSession = false;
    this.pendingSec = 0;
    this.pendingClicks = 0;
    this.pendingTunes = 0;
    this.pendingSleepTimers = 0;
    this.pendingRandomRolls = 0;
    this.lastTickMs = Date.now();
    this.liveWorld = {
      liveListeners: 0,
      livePlaying: 0,
      activeStationsCount: 0,
      peakConcurrent: 0,
      online: false
    };

    this._heartbeatId = null;
    this._accumId = null;
  }

  start() {
    this._recordCurrentDiscovery();

    // 1-second local listening time accumulator
    this._accumId = setInterval(() => {
      const now = Date.now();
      const dt = Math.max(0, Math.min(5, (now - this.lastTickMs) / 1000));
      this.lastTickMs = now;
      const snap = this.getSnapshot();
      if (snap && snap.isPlaying) {
        const sec = Math.round(dt);
        if (sec > 0) {
          this.pendingSec += sec;
          this.personal.totalListenSec += sec;
          const bitKey = snap.bit === 8 ? 8 : 16;
          this.personal.bitSec[bitKey] = (this.personal.bitSec[bitKey] || 0) + sec;
          const stnKey = String(snap.stationNum).padStart(3, '0');
          this.personal.stationSec[stnKey] = (this.personal.stationSec[stnKey] || 0) + sec;
          savePersonalStats(this.personal);
        }
      }
    }, 1000);

    // Send initial presence pulse right away and every 25s
    this.pulse('boot');
    this._heartbeatId = setInterval(() => this.pulse('heartbeat'), 25000);

    // Cleanly mark departure on tab close
    const sendLeave = () => {
      const base = getTelemetryBaseUrl();
      if (!base) return;
      try {
        const payload = JSON.stringify({ sessionId: this.sessionId });
        if (navigator.sendBeacon) {
          navigator.sendBeacon(`${base}/api/leave`, new Blob([payload], { type: 'application/json' }));
        }
      } catch (_) {}
    };
    window.addEventListener('pagehide', sendLeave);
    window.addEventListener('beforeunload', sendLeave);
  }

  _recordCurrentDiscovery() {
    const snap = this.getSnapshot();
    if (!snap) return;
    if (snap.stationNum && !this.personal.stationsDiscovered.includes(snap.stationNum)) {
      this.personal.stationsDiscovered.push(snap.stationNum);
      this.personal.stationsDiscovered.sort((a, b) => a - b);
    }
    const comboKey = snap.themeId !== 'custom' ? snap.themeId : `${snap.chassis}+${snap.lcd}`;
    if (comboKey && !this.personal.themesTried.includes(comboKey)) {
      this.personal.themesTried.push(comboKey);
    }
    savePersonalStats(this.personal);
  }

  recordClick() {
    this.pendingClicks += 1;
    this.personal.totalClicks += 1;
    savePersonalStats(this.personal);
  }

  recordTune() {
    this.pendingTunes += 1;
    this.personal.totalTunes += 1;
    this._recordCurrentDiscovery();
    this.pulse('tune');
  }

  recordTransport(isPlaying) {
    this.pulse(isPlaying ? 'play' : 'pause');
  }

  recordThemeChange() {
    this._recordCurrentDiscovery();
    this.pulse('theme');
  }

  recordSleepTimer() {
    this.pendingSleepTimers += 1;
    this.personal.totalSleepTimers += 1;
    savePersonalStats(this.personal);
  }

  recordRandomRoll() {
    this.pendingRandomRolls += 1;
    this.personal.totalRandomRolls += 1;
    savePersonalStats(this.personal);
  }

  async pulse(event = 'heartbeat') {
    const base = getTelemetryBaseUrl();
    if (!base) return;
    const snap = this.getSnapshot();
    if (!snap) return;

    const deltaSec = Math.min(60, this.pendingSec);
    const deltaClicks = Math.min(100, this.pendingClicks);
    const deltaTunes = Math.min(30, this.pendingTunes);
    const deltaSleepTimers = Math.min(10, this.pendingSleepTimers);
    const deltaRandomRolls = Math.min(20, this.pendingRandomRolls);
    const isNewSession = !this.sentNewSession;

    // Drain counters optimistically
    this.pendingSec = Math.max(0, this.pendingSec - deltaSec);
    this.pendingClicks = Math.max(0, this.pendingClicks - deltaClicks);
    this.pendingTunes = Math.max(0, this.pendingTunes - deltaTunes);
    this.pendingSleepTimers = Math.max(0, this.pendingSleepTimers - deltaSleepTimers);
    this.pendingRandomRolls = Math.max(0, this.pendingRandomRolls - deltaRandomRolls);
    this.sentNewSession = true;

    let timezone = 'UTC';
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch (_) {}

    const payload = {
      sessionId: this.sessionId,
      event,
      isNewSession,
      stationNum: snap.stationNum,
      stationName: snap.stationName,
      bank: snap.bank,
      bit: snap.bit,
      style: snap.style,
      chassis: snap.chassis,
      lcd: snap.lcd,
      themeId: snap.themeId,
      isPlaying: snap.isPlaying,
      deviceType: detectDeviceType(),
      orientation: (window.innerWidth > window.innerHeight) ? 'landscape' : 'portrait',
      installMode: detectInstallMode(),
      timezone,
      localHour: new Date().getHours(),
      deltaSec,
      deltaClicks,
      deltaTunes,
      deltaSleepTimers,
      deltaRandomRolls
    };

    try {
      const resp = await fetch(`${base}/api/pulse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok) {
          this.liveWorld = {
            liveListeners: Number(data.liveListeners) || 0,
            livePlaying: Number(data.livePlaying) || 0,
            activeStationsCount: Number(data.activeStationsCount) || 0,
            peakConcurrent: Number(data.peakConcurrent) || 0,
            online: true
          };
        }
      }
    } catch (_) {
      // Offline or unavailable: keep pending counters for next flush
      this.pendingSec += deltaSec;
      this.pendingClicks += deltaClicks;
      this.pendingTunes += deltaTunes;
      this.pendingSleepTimers += deltaSleepTimers;
      this.pendingRandomRolls += deltaRandomRolls;
      if (isNewSession) this.sentNewSession = false;
      this.liveWorld.online = false;
    }
  }

  async fetchPublicPulse() {
    const base = getTelemetryBaseUrl();
    if (!base) return this.liveWorld;
    try {
      const resp = await fetch(`${base}/api/public-pulse`, { cache: 'no-store' });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok) {
          this.liveWorld = {
            liveListeners: Number(data.liveListeners) || 0,
            livePlaying: Number(data.livePlaying) || 0,
            activeStationsCount: Number(data.activeStationsCount) || 0,
            peakConcurrent: Number(data.peakConcurrent) || 0,
            totalSessions: Number(data.totalSessions) || 0,
            totalListenSeconds: Number(data.totalListenSeconds) || 0,
            online: true
          };
        }
      }
    } catch (_) {
      this.liveWorld.online = false;
    }
    return this.liveWorld;
  }
}
