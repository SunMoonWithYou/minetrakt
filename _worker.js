const APP_VERSION = "26.12.28.1.0";
const APP_CSS_VERSION = APP_VERSION;
const TRAKT_AUTH = "https://auth.trakt.tv";
const TRAKT_API = "https://api.trakt.tv";
const ACTIVATE_URL = "https://trakt.tv/activate";
const TMDB_API = "https://api.themoviedb.org/3";
const TMDB_IMG = "https://image.tmdb.org/t/p";
const OMDB_API = "https://www.omdbapi.com";
const DOUBAN_SEARCH = "https://search.douban.com/movie/subject_search";
const DOUBAN_API = "https://raw.githubusercontent.com/MakkaPakka518/List/main/data/douban-hot.json";
const THEATER_API = "https://raw.githubusercontent.com/MakkaPakka518/List/main/data/theater-data.json";
const GUDUO_API = "https://raw.githubusercontent.com/MakkaPakka518/List/main/data/guduo-hot.json";
const QQ_TEASER_API = "https://raw.githubusercontent.com/MakkaPakka518/List/main/data/qq-teaser.json";
const APP_NAME = "MineTrakt";
const THEME_COLOR = "#050505";
const THEME_COLOR_LIGHT = "#ffffff";
const THEME_STORAGE_KEY = "mt:theme";
const BJ_OFFSET_MS = 8 * 3600 * 1000;
const BJ_WD_NAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
/** Per-request player preference (set from cookie in handleFetch) */
let __REQ_PLAYER = "infuse";
function setRequestPlayerFromRequest(request) {
  __REQ_PLAYER = "infuse";
  try {
    const cookie = (request && request.headers && request.headers.get("Cookie")) || "";
    const m = cookie.match(/(?:^|;\s*)mt_player=(libra|infuse|eplayerx)(?:;|$)/);
    if (m) __REQ_PLAYER = m[1];
  } catch (e) {}
}
function getRequestPlayer() {
  const p = __REQ_PLAYER;
  if (p === "libra" || p === "eplayerx") return p;
  return "infuse";
}
function buildPlayHrefFromIds(type, tmdbId, season, episode, play) {
  const id = Math.floor(Number(tmdbId));
  if (!Number.isFinite(id) || id <= 0) return null;
  const player = getRequestPlayer();
  if (player === "libra") {
    let url =
      "https://link.libraplayer.net/detail?type=" +
      (type === "movie" ? "movie" : "tv") +
      "&tmdb=" +
      id;
    if (type !== "movie") {
      const s = season != null ? Math.floor(Number(season)) : null;
      if (s != null && Number.isFinite(s) && s >= 0) {
        url += "&season=" + s;
        const e = episode != null ? Math.floor(Number(episode)) : null;
        if (e != null && Number.isFinite(e) && e > 0) url += "&episode=" + e;
      }
    }
    return url;
  }
  if (player === "eplayerx") {
    return (
      "eplayerx://tmdb-info/detail?id=" +
      id +
      "&type=" +
      (type === "movie" ? "movie" : "tv")
    );
  }
  if (type === "movie") return "infuse://movie/" + id + (play ? "?play" : "");
  let s = season != null ? Math.floor(Number(season)) : 1;
  if (!Number.isFinite(s) || s < 0) s = 1;
  const e = episode != null ? Math.floor(Number(episode)) : null;
  if (e != null && Number.isFinite(e) && e > 0)
    return "infuse://series/" + id + "-" + s + "-" + e + (play ? "?play" : "");
  return "infuse://series/" + id + "-" + s;
}
function playLabel(view) {
  const player = getRequestPlayer();
  if (player === "libra") return "在 Libra 中打开";
  if (player === "eplayerx") return "在 EplayerX 中打开";
  return view ? "在 Infuse 中查看" : "在 Infuse 中播放";
}
function bjFromMs(ms) {
  return new Date(Number(ms) + BJ_OFFSET_MS);
}
function bjDayFromUtcDate(d) {
  if (!d || !Number.isFinite(d.getTime())) return "";
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}
function toBeijingDay(iso) {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  return bjDayFromUtcDate(bjFromMs(t));
}
function bjToday() {
  return bjDayFromUtcDate(bjFromMs(Date.now()));
}
function bjAddDays(dateStr, n) {
  const d = new Date(String(dateStr) + "T00:00:00Z");
  if (!Number.isFinite(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + (Number(n) || 0));
  return bjDayFromUtcDate(d);
}
function bjMondayOf(dateStr) {
  const d = new Date(String(dateStr) + "T00:00:00Z");
  if (!Number.isFinite(d.getTime())) return String(dateStr || "");
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  return bjDayFromUtcDate(d);
}
function bjWeekdayIndex(dateStr) {
  const d = new Date(String(dateStr) + "T00:00:00Z");
  if (!Number.isFinite(d.getTime())) return 0;
  const wd = d.getUTCDay();
  return wd === 0 ? 6 : wd - 1;
}
function bjWeekdayLabel(dateStr) {
  return BJ_WD_NAMES[bjWeekdayIndex(dateStr)] || "";
}
function bjTimeParts(iso) {
  if (!iso) return { timeStr: "", timeLabel: "", day: "" };
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return { timeStr: "", timeLabel: "", day: "" };
  const bj = bjFromMs(t);
  const h = bj.getUTCHours();
  const m = String(bj.getUTCMinutes()).padStart(2, "0");
  const timeStr = `${String(h).padStart(2, "0")}:${m}`;
  const period = h < 12 ? "上午" : h < 18 ? "下午" : "晚上";
  const timeLabel = `${period}${h > 12 ? h - 12 : h || 12}:${m}`;
  return { timeStr, timeLabel, day: bjDayFromUtcDate(bj) };
}

/** YYYY-MM-DD -> "YYYY 年 MM 月 DD 日" */
function fmtAirDateGlobal(d) {
  if (!d) return "";
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  return m[1] + " 年 " + m[2] + " 月 " + m[3] + " 日";
}
function cleanCollectionName(name) {
  const s = String(name || "")
    .replace(/[（(]\s*系列\s*[）)]/g, "")
    .replace(/\s*系列\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return s || String(name || "系列");
}
const THEME_BOOT_SCRIPT = `<script>(function(){try{var K=${JSON.stringify(THEME_STORAGE_KEY)};var t=localStorage.getItem(K);if(t!=='light'&&t!=='dark'&&t!=='system')t='dark';var d=document.documentElement;var dark=(t==='dark')||(t==='system'&&(!window.matchMedia||matchMedia('(prefers-color-scheme: dark)').matches));var resolved=t==='system'?(dark?'dark':'light'):t;d.setAttribute('data-theme',resolved);d.setAttribute('data-theme-pref',t);var c=dark?${JSON.stringify(THEME_COLOR)}:${JSON.stringify(THEME_COLOR_LIGHT)};var tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.setAttribute('content',c);var cs=document.querySelector('meta[name="color-scheme"]');if(cs)cs.setAttribute('content',dark?'dark':'light');var sb=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(sb)sb.setAttribute('content',dark?'black-translucent':'default');d.style.backgroundColor=c;}catch(e){}})();<\/script>`;
const FAVICON_URL = "/assets/favicon.ico?v=" + APP_VERSION;
const ICON_180 = "/assets/icon-180.png?v=" + APP_VERSION;
const ICON_192 = "/assets/icon-192.png?v=" + APP_VERSION;
const ICON_512 = "/assets/icon-512.png?v=" + APP_VERSION;
const LOGO_URL = "/assets/logo.png?v=" + APP_VERSION;
const MANIFEST_URL = "/manifest.webmanifest?v=" + APP_VERSION;
const ASSET_ORIGINS = {
  "/assets/icon-180.png": [
    "https://raw.githubusercontent.com/SunMoonWithYou/minetrakt/main/logo/MineTrakt-logo-192.png",
    "image/png",
  ],
  "/assets/favicon.ico": [
    "https://raw.githubusercontent.com/SunMoonWithYou/minetrakt/main/logo/MineTrakt-logo.ico",
    "image/x-icon",
  ],
  "/assets/icon-192.png": [
    "https://raw.githubusercontent.com/SunMoonWithYou/minetrakt/main/logo/MineTrakt-logo-192.png",
    "image/png",
  ],
  "/assets/icon-512.png": [
    "https://raw.githubusercontent.com/SunMoonWithYou/minetrakt/main/logo/MineTrakt-logo-512.png",
    "image/png",
  ],
  "/assets/logo.png": [
    "https://raw.githubusercontent.com/SunMoonWithYou/minetrakt/main/logo/MineTrakt-logo.png",
    "image/png",
  ],
};
let __chromeMajorCached = 0;
let __chromeMajorOverride = 0;
let __uaOverride = "";
function chromeMajorForUA() {
  if (__chromeMajorOverride) return __chromeMajorOverride;
  if (__chromeMajorCached) return __chromeMajorCached;
  const ANCHOR_MAJOR = 120;
  const ANCHOR_MS = Date.UTC(2023, 11, 1);
  const weeks = Math.floor((Date.now() - ANCHOR_MS) / (7 * 86400 * 1000));
  __chromeMajorCached = Math.min(
    175,
    Math.max(ANCHOR_MAJOR, ANCHOR_MAJOR + Math.floor(weeks / 4) - 3),
  );
  return __chromeMajorCached;
}
function traktAuthUa() {
  if (__uaOverride) return __uaOverride;
  return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeMajorForUA()}.0.0.0 Safari/537.36`;
}
function appUserAgent() {
  return `MineTrakt/${APP_VERSION} (+https://trakt.real-mrtang.workers.dev; Cloudflare-Worker)`;
}
function browserFetchHeaders() {
  const v = chromeMajorForUA();
  return {
    Accept: "application/json, text/plain, **",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
  };
}
let __cookieSecret = "";
let __sharedEnvRef = null;
async function initEnvRuntime(env) {
  __sharedEnvRef = env || null;
  if (__cookieSecret) return;
  if (env && env.COOKIE_SECRET) {
    __cookieSecret = env.COOKIE_SECRET;
  } else if (env && env.TMDB_CACHE && typeof env.TMDB_CACHE.get === "function") {
    const SECRET_KEY = "sys:cookie_secret";
    try {
      let s = await env.TMDB_CACHE.get(SECRET_KEY);
      if (!s) {
        const buf = new Uint8Array(32);
        crypto.getRandomValues(buf);
        s = [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
        await env.TMDB_CACHE.put(SECRET_KEY, s);
      }
      __cookieSecret = s;
    } catch {
      __cookieSecret = env.TRAKT_CLIENT_ID || "minetrakt-dev-fallback";
    }
  } else {
    __cookieSecret =
      (env && env.TRAKT_CLIENT_ID) || "minetrakt-dev-fallback";
  }
  if (env && typeof env.TRAKT_UA_OVERRIDE === "string" && env.TRAKT_UA_OVERRIDE)
    __uaOverride = env.TRAKT_UA_OVERRIDE;
  const cm = Number(env && env.CHROME_UA_MAJOR);
  if (Number.isFinite(cm) && cm >= 100) __chromeMajorOverride = Math.floor(cm);
}
function __utf8Bytes(str) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c < 128) out.push(c);
    else if (c < 2048) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 55296 || c >= 57344)
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else {
      i++;
      const cp = 0x10000 + ((c & 1023) << 10) + (str.charCodeAt(i) & 1023);
      out.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 63),
        0x80 | ((cp >> 6) & 63),
        0x80 | (cp & 63),
      );
    }
  }
  return out;
}
function __sha256Bytes(bytes) {
  const rrot = (v, n) => (v >>> n) | (v << (32 - n));
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
  ];
  let H = [
    0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
    0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19,
  ];
  const msg = bytes.slice();
  const bitLen = msg.length * 8;
  msg.push(0x80);
  while (msg.length % 64 !== 56) msg.push(0);
  for (let i = 0; i < 8; i++)
    msg.push(Math.floor(bitLen / Math.pow(2, (7 - i) * 8)) & 255);
  const w = new Array(64);
  for (let off = 0; off < msg.length; off += 64) {
    for (let i = 0; i < 16; i++)
      w[i] =
        (msg[off + i * 4] << 24) |
        (msg[off + i * 4 + 1] << 16) |
        (msg[off + i * 4 + 2] << 8) |
        msg[off + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rrot(w[i - 15], 7) ^ rrot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rrot(w[i - 2], 17) ^ rrot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3],
        e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = rrot(e, 6) ^ rrot(e, 11) ^ rrot(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rrot(a, 2) ^ rrot(a, 13) ^ rrot(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H = [
      (H[0] + a) | 0, (H[1] + b) | 0, (H[2] + c) | 0, (H[3] + d) | 0,
      (H[4] + e) | 0, (H[5] + f) | 0, (H[6] + g) | 0, (H[7] + h) | 0,
    ];
  }
  const out = [];
  for (const x of H) out.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255);
  return out;
}
function __hmacSha256Hex(key, msg) {
  let k = __utf8Bytes(key);
  if (k.length > 64) k = __sha256Bytes(k);
  while (k.length < 64) k.push(0);
  const oKey = k.map((b) => b ^ 0x5c);
  const iKey = k.map((b) => b ^ 0x36);
  const inner = __sha256Bytes(iKey.concat(__utf8Bytes(msg)));
  const mac = __sha256Bytes(oKey.concat(inner));
  return mac.map((b) => b.toString(16).padStart(2, "0")).join("");
}
function cookieSigHex(payloadB64) {
  return __hmacSha256Hex(__cookieSecret || "minetrakt-dev-fallback", payloadB64);
}
function sameOriginGuard(request) {
  const site = request.headers.get("Sec-Fetch-Site");
  if (site && site !== "same-origin" && site !== "same-site" && site !== "none")
    return new Response("cross-site request blocked", { status: 403 });
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host)
        return new Response("cross-origin request blocked", { status: 403 });
    } catch {
      return new Response("bad origin", { status: 403 });
    }
  }
  return null;
}
const COOKIE_NAME = "trakt_auth";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 90;
const PROFILE_COOKIE = "trakt_profile";
const PAGE_SIZE = 20;
const WATCHLIST_PAGE_SIZE = 30;
const TMDB_KV_TTL = 86400 * 30;
const OMDB_KV_TTL = 86400 * 30;
const WATCHLIST_KV_TTL = 28800;
const CALENDAR_KV_TTL = 12 * 3600;
const TREND_KV_TTL = 86400 * 2;
const UPCOMING_KV_TTL = 86400;
const MISS_KV_TTL = 300;
const MISS_STALE_RETENTION = 60;
const HISTORY_KV_TTL = 4 * 3600;
const PLAYBACK_KV_TTL = 1800;
const USER_SHORT_STALE_RETENTION = 3600;
const STATS_KV_TTL = 86400 * 14;
const PROFILE_KV_TTL = 86400 * 7;
const ENTITY_KV_TTL = 86400 * 30;
const SEASON_KV_TTL = 86400 * 30;
const SEASON_KV_TTL_LIVE = 86400;
const DOUBAN_KV_TTL = 24 * 3600;
const THEATER_KV_TTL = 24 * 3600;
const GUDUO_KV_TTL = 24 * 3600;
const QQ_TEASER_KV_TTL = 24 * 3600;
const PLATFORM_KV_TTL = 12 * 3600;
const PUBLIC_STALE_RETENTION = 48 * 3600;
const KV_STALE_RETENTION = 86400 * 5;
const LAST_GOOD_KV_TTL = 86400 * 7;
const AUTOSYNC_REGISTRY_KEY = "sys:autosync:users";   
const AUTOSYNC_PREF_PREFIX = "as:pref:";              
const AUTOSYNC_PREF_TTL = 86400 * 400;                
const AUTOSYNC_MAX_USERS = 500;                       
const AUTOSYNC_BATCH = 6;                             
const AUTOSYNC_REFRESH_TTL = 7200;                    
const SIG_CHECK_INTERVAL_MINUTES = 8;
const PLAYBACK_FRESH_SEC = SIG_CHECK_INTERVAL_MINUTES * 60;
const HOME_POLL_MINUTES = 15;
const CC_NO_STORE = "no-store";
const CT_JSON = "application/json; charset=utf-8";
const CT_HTML = "text/html; charset=utf-8";
const CACHE_USER_LONG = {
  missTtl: 60,
  swr: true,
  unwrap: true,
  jitter: 300,
};
const CACHE_USER_META = {
  missTtl: 180,
  swr: true,
  jitter: 300,
};
function cacheUser(extra) {
  return Object.assign({}, CACHE_USER_LONG, extra || {});
}
function jsonResp(data, headers, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign(
      { "Content-Type": CT_JSON, "Cache-Control": CC_NO_STORE },
      headers || {},
    ),
  });
}
/**
 * Unified API error response.
 * Shape: { ok:false, error, hint?, code?, rateLimited?, retryAfter?, cooling?, source?, ...extra }
 */
function apiError(message, opts = {}) {
  const status = opts.status != null ? Number(opts.status) : 502;
  const cooling =
    opts.cooling != null
      ? Number(opts.cooling)
      : opts.retryAfter != null
        ? Number(opts.retryAfter)
        : null;
  const source = opts.source || null;
  const error = humanizeApiError(message, { cooling, source });
  const body = { ok: false, error };
  if (opts.code) body.code = String(opts.code);
  if (opts.hint) body.hint = String(opts.hint);
  if (opts.rateLimited) body.rateLimited = true;
  if (opts.retryAfter != null && Number.isFinite(Number(opts.retryAfter))) {
    body.retryAfter = Math.ceil(Number(opts.retryAfter));
    body.cooling = body.retryAfter;
  } else if (cooling != null && Number.isFinite(cooling) && cooling > 0) {
    body.cooling = Math.ceil(cooling);
  }
  if (source) body.source = source;
  if (opts.extra && typeof opts.extra === "object") {
    for (const k of Object.keys(opts.extra)) {
      if (body[k] === undefined) body[k] = opts.extra[k];
    }
  }
  const headers = Object.assign(
    { "Content-Type": CT_JSON, "Cache-Control": CC_NO_STORE },
    opts.headers || {},
  );
  if (body.retryAfter != null) headers["Retry-After"] = String(body.retryAfter);
  return new Response(JSON.stringify(body), { status, headers });
}
function apiOk(data, opts = {}) {
  const status = opts.status != null ? Number(opts.status) : 200;
  const body =
    data && typeof data === "object" && !Array.isArray(data)
      ? Object.assign({ ok: true }, data)
      : { ok: true, data };
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign(
      { "Content-Type": CT_JSON, "Cache-Control": CC_NO_STORE },
      opts.headers || {},
    ),
  });
}
const __enrichHits = new Map();
function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}
const __AUTH_CD_PREFIX = "https://mt-internal.invalid/__authcd/";
async function authCooldownRemaining(ip) {
  try {
    const hit = await caches.default.match(
      __AUTH_CD_PREFIX + encodeURIComponent(ip),
    );
    if (!hit) return 0;
    const until = Number(await hit.text()) || 0;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  } catch {
    return 0;
  }
}
async function clearAuthCooldown(ip, ctx) {
  if (!ip || ip === "unknown") return;
  try {
    const req = new Request(__AUTH_CD_PREFIX + encodeURIComponent(ip));
    const p = caches.default.delete(req);
    if (ctx && typeof ctx.waitUntil === "function")
      ctx.waitUntil(p.catch(() => {}));
    else await p;
  } catch {}
}
async function markAuthCooldown(ip, sec, ctx) {
  if (!ip || ip === "unknown") return;
  const s = Math.max(1, Math.min(Number(sec) || 30, 900));
  try {
    const p = caches.default.put(
      new Request(__AUTH_CD_PREFIX + encodeURIComponent(ip)),
      new Response(String(Date.now() + s * 1000), {
        headers: { "Cache-Control": `public, max-age=${s}` },
      }),
    );
    if (ctx && typeof ctx.waitUntil === "function")
      ctx.waitUntil(p.catch(() => {}));
    else await p;
  } catch {}
}
function allowEnrich(request) {
  const ip = clientIp(request);
  const now = Date.now();
  const arr = (__enrichHits.get(ip) || []).filter((t) => now - t < 60000);
  if (arr.length >= 60) {
    __enrichHits.set(ip, arr);
    return false;
  }
  arr.push(now);
  __enrichHits.set(ip, arr);
  if (__enrichHits.size > 2000) {
    for (const [k, v] of __enrichHits) {
      const last = v && v.length ? v[v.length - 1] : 0;
      if (!last || now - last > 60000) __enrichHits.delete(k);
    }
  }
  return true;
}
const CK = {
  playback: (u) => `pb:v2:${u}`,
  stats: (u) => `stats:${u}`,
  profile: (u) => `prof:${u}:me`,
  history: (u, p = 1) => `hist:${u}:p${p}`,
  calendar: (u, day) => `cal:${u}:${day}`,
  watchProgress: (u, id) => `tpr:${u}:${id}`,
  movieHistory: (u, id) => `tmh:${u}:${id}`,
  showPlayback: (u, id) => `spb:${u}:${id}`,
  playbackList: (u) => `pbl:${u}`,
  watchedEpisodes: (u) => `we:v2:${u}`,
  watchedMovies: (u) => `wm:v1:${u}`,
  watchedShows: (u) => `ws:v1:${u}`,
  cwHide: (u) => `cwh:${u}`,
  entity: (t, id) => `te:${t}:${id}`,
  season: (id, n) => `ts:${id}:${n}`,
  traktSearch: (t, id) => `tsp:${t}:${id}`,
  watchlist: (u, v, s) => `wl:${u}:${v}:${s}`,
  watchlistVersion: (u) => `wlv:${u}`,
  omdb: (id) => `omdb:${id}`,
  enrich: (k) => `e:${k}`,
  enrichBucket: (b) => `eb:v1:${b}`,
  pbImages: (u) => `pbi:${u}`,
  wlImages: (u) => `wli:${u}`,
  calImages: (u) => `cali:${u}`,
  histImages: (u) => `histi:${u}`,
  trend: (p) => `trend:day:${p}`,
  upcoming: "upcoming:v2",
  reco: (u) => `reco:${u}`,
  tmdb: (p) => `td:${p}`,
  douban: "douban:v1:all",
  theater: "theater:v1:all",
  guduo: "guduo:v1:all",
  qqTeaser: "qq-teaser:v1:all",
  platform: (id, page, media) => `plat:${id}:${media}:p${page}`,
  platformPreviews: "plat:pv:v1",
  uidRt: (rt) => `uid:rt:${rt}`,
  uidAt: (at) => `uid:at:${at}`,
  moreHistory: (u, p) => `more:hist:${u}:p${p}`,
  morePlayback: (u, p, l) => `more:pb:v6:${u}:p${p}:l${l}`,
  syncState: (u) => `sync:${u || "anon"}`,
  progressDirty: (u) => `tpred:${u}`,
  summary: (u, period, ref) => `sum3:${u}:${period}:${ref}`,
  lastGood: {
    playback: (u) => `lg:pb:${u}`,
    history: (u, p = 1) => `lg:hist:${u}:p${p}`,
    calendar: (u) => `lg:cal:${u}`,
    watchlist: (u, s = "added") => `lg:wl:${u}:${s}`,
    watchedEpisodes: (u) => `lg:we:${u}`,
    watchedShows: (u) => `lg:ws:${u}`,
    watchProgress: (u, id) => `lg:tpr:${u}:${id}`,
    stats: (u) => `lg:stats:${u}`,
    summary: (u, period, ref) => `lg:sum3:${u}:${period}:${ref}`,
  },
};
function autosyncPrefKey(traktId) {
  return AUTOSYNC_PREF_PREFIX + String(traktId || "anon");
}
async function getAutoSyncPref(env, traktId, ctx) {
  if (!env || !env.TMDB_CACHE || !traktId || kvIsDown()) return null;
  try {
    const raw = await env.TMDB_CACHE.get(autosyncPrefKey(traktId), {
      type: "json",
    });
    kvMarkUp();
    if (raw == null || raw.miss) return null;
    const v = raw && raw.data !== undefined ? raw.data : raw;
    if (!v || v.enabled !== true) return null;
    return v;
  } catch (e) {
    kvMarkDown(e);
    return null;
  }
}
async function setAutoSyncPref(env, ctx, traktId, userKey, enabled) {
  if (!env || !env.TMDB_CACHE || !traktId) return false;
  const key = autosyncPrefKey(traktId);
  try {
    if (!enabled) {
      await env.TMDB_CACHE.delete(key);
      __kvMemStale.delete(key);
      return true;
    }
    const rec = {
      enabled: true,
      traktId: String(traktId),
      userKey: String(userKey || traktId),
      ts: Date.now(),
    };
    await env.TMDB_CACHE.put(key, JSON.stringify(rec), {
      expirationTtl: AUTOSYNC_PREF_TTL,
    });
    kvRemember(key, { data: rec, _ts: Date.now() });
    return true;
  } catch (e) {
    kvMarkDown(e);
    return false;
  }
}
async function listAutoSyncUsers(env, ctx) {
  const out = [];
  if (!env || !env.TMDB_CACHE || kvIsDown()) return out;
  const seen = new Set();
  // Prefer compact registry (1 get) over prefix list + N gets
  try {
    const raw = await env.TMDB_CACHE.get(AUTOSYNC_REGISTRY_KEY, {
      type: "json",
    });
    const v = raw && raw.data !== undefined ? raw.data : raw;
    if (v && Array.isArray(v.users)) {
      for (const u of v.users) {
        if (u && u.enabled !== false && u.traktId) {
          const id = String(u.traktId);
          if (seen.has(id)) continue;
          seen.add(id);
          out.push(u);
        }
      }
    }
  } catch {}
  if (out.length) return out;
  try {
    if (typeof env.TMDB_CACHE.list === "function") {
      let cursor;
      do {
        const page = await env.TMDB_CACHE.list({
          prefix: AUTOSYNC_PREF_PREFIX,
          cursor,
          limit: 100,
        });
        for (const k of page.keys || []) {
          const name = k && k.name;
          if (!name || seen.has(name)) continue;
          seen.add(name);
          try {
            const raw = await env.TMDB_CACHE.get(name, { type: "json" });
            const v = raw && raw.data !== undefined ? raw.data : raw;
            if (v && v.enabled === true && v.traktId) out.push(v);
          } catch {}
        }
        cursor = page.list_complete ? null : page.cursor;
      } while (cursor && out.length < AUTOSYNC_MAX_USERS);
    }
  } catch (e) {
    kvMarkDown(e);
  }
  return out.slice(0, AUTOSYNC_MAX_USERS);
}
function seasonIsDone(data) {
  const eps = data && Array.isArray(data.episodes) ? data.episodes : null;
  if (!eps || !eps.length) return false;
  const now = Date.now();
  for (const ep of eps) {
    if (!ep) continue;
    const air = ep.first_aired ? Date.parse(ep.first_aired) : NaN;
    if (!Number.isFinite(air) || air > now) return false;
  }
  return true;
}
const seasonTtl = (data) =>
  seasonIsDone(data) ? SEASON_KV_TTL : SEASON_KV_TTL_LIVE;
// Per-user serial queues (isolates tenants; global budget still limits total QPS)
const __traktFetchQByUser = new Map();
const __traktFetchLastByUser = new Map();
const TRAKT_FETCH_Q_MAX_USERS = 256;
function __traktMicroClearUser(userKey) {
  const prefix = String(userKey || "__anon__") + "|";
  try {
    for (const k of [...__traktMicro.keys()]) {
      if (typeof k === "string" && k.startsWith(prefix)) __traktMicro.delete(k);
    }
  } catch {}
}
function __traktMicroClearAll() {
  try {
    __traktMicro.clear();
  } catch {}
}
async function fetchT(url, opts = {}, ms = 8000, userKey) {
  const isAuthHost = TRAKT_AUTH_HOST_RE.test(url);
  const isTrakt = TRAKT_HOST_RE.test(url);
  const doFetch = async () => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(url, { ...opts, signal: ctrl.signal });
    } finally {
      clearTimeout(t);
    }
  };
  // auth.trakt.tv must not share api.trakt.tv serial queue — login would stall under load
  if (!isTrakt || isAuthHost) return doFetch();
  const uk = userKey != null && userKey !== "" ? String(userKey) : "__anon__";
  const isWrite = !!(opts && opts.method && opts.method !== "GET");
  let q = __traktFetchQByUser.get(uk);
  if (!q) q = Promise.resolve();
  const run = q.then(async () => {
    const last = __traktFetchLastByUser.get(uk) || 0;
    const wait = Math.max(0, last + 1000 - Date.now());
    if (wait > 0) await sleep(Math.min(wait, 20000));
    try {
      const r = await doFetch();
      // Only invalidate this user's micro cache on successful writes
      if (r && r.ok && isWrite) {
        __traktMicroClearUser(uk);
      }
      return r;
    } finally {
      __traktFetchLastByUser.set(uk, Date.now());
    }
  });
  __traktFetchQByUser.set(
    uk,
    run.then(
      () => {},
      () => {},
    ),
  );
  if (__traktFetchQByUser.size > TRAKT_FETCH_Q_MAX_USERS) {
    // Drop idle settled queues (keep current uk)
    for (const [k, p] of [...__traktFetchQByUser.entries()]) {
      if (k === uk) continue;
      // best-effort prune: if last activity > 2min
      const last = __traktFetchLastByUser.get(k) || 0;
      if (Date.now() - last > 120000) {
        __traktFetchQByUser.delete(k);
        __traktFetchLastByUser.delete(k);
      }
      if (__traktFetchQByUser.size <= TRAKT_FETCH_Q_MAX_USERS) break;
    }
  }
  return run;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const backoff = (i, base = 500, jitter = 500) =>
  sleep(base * (i + 1) + Math.random() * jitter);
const TRAKT_RATE_LOW_WATER = 3; 
const TRAKT_RATE_GATE_CAP_MS = 300000; 
const __traktRateState = new Map(); 
function parseTraktRatelimit(res) {
  try {
    if (!res || !res.headers || typeof res.headers.get !== "function") return null;
    const raw = res.headers.get("X-Ratelimit") || res.headers.get("x-ratelimit");
    if (!raw) return null;
    let j;
    try { j = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { return null; }
    if (!j || typeof j !== "object") return null;
    const limit = Number(j.limit);
    const remaining = Number(j.remaining);
    if (!Number.isFinite(limit) || !Number.isFinite(remaining)) return null;
    const period =
      Number.isFinite(Number(j.period)) && Number(j.period) > 0 ? Number(j.period) : 300;
    const untilMs = j.until ? Date.parse(j.until) : NaN;
    const resetAt =
      Number.isFinite(untilMs) && untilMs > Date.now() ? untilMs : Date.now() + period * 1000;
    return { name: String(j.name || ""), limit, remaining, period, resetAt };
  } catch {
    return null;
  }
}
function observeTraktRatelimit(res, userKey) {
  const info = parseTraktRatelimit(res);
  if (!info) return;
  if (info.name && /POST/i.test(info.name)) return;
  const k = userKey || "__anon__";
  const now = Date.now();
  const prev = __traktRateState.get(k);
  let { remaining, resetAt } = info;
  if (prev && resetAt <= prev.resetAt && remaining > prev.remaining) {
    remaining = prev.remaining;
    resetAt = prev.resetAt;
  }
  __traktRateState.set(k, { limit: info.limit, remaining, resetAt, ts: now });
  if (remaining <= 0 && resetAt > now) {
    kvPutCooldown(TRAKT_CD_KV_USER + k, resetAt);
  }
  if (__traktRateState.size > 800) {
    for (const [key, v] of __traktRateState) {
      if (v.resetAt < now - 60000) __traktRateState.delete(key);
    }
  }
}
function traktRateGateWaitMs(userKey) {
  const k = userKey || "__anon__";
  const st = __traktRateState.get(k);
  if (!st) return 0;
  const now = Date.now();
  if (now >= st.resetAt) {
    __traktRateState.delete(k); 
    return 0;
  }
  if (st.remaining > TRAKT_RATE_LOW_WATER) return 0;
  return Math.min(st.resetAt - now + 100, TRAKT_RATE_GATE_CAP_MS);
}
const TRAKT_AUTH_HOST_RE = /^https?:\/\/auth\.trakt\.tv/;
const TRAKT_HOST_RE = /^https?:\/\/(?:api|auth)\.trakt\.tv/;
const TRAKT_RATE_LIMIT_COOLDOWN = 60000;
const TRAKT_RATE_LIMIT_MAX_COOLDOWN = 300000;
const __traktRateLimitByUser = new Map();
const __traktStrikes = new Map();
const __traktRateLimitSource = new Map();
function isTraktRateLimited(userKey) {
  const k = userKey || "__anon__";
  const until = __traktRateLimitByUser.get(k) || 0;
  return Date.now() < until;
}
function traktRateLimitedRemaining(userKey) {
  const k = userKey || "__anon__";
  const until = __traktRateLimitByUser.get(k) || 0;
  return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}
function markTraktRateLimited(ms, userKey, source = "trakt") {
  const k = userKey || "__anon__";
  const strikes = (__traktStrikes.get(k) || 0) + 1;
  __traktStrikes.set(k, strikes);
  const given = Math.min(Number(ms) || 0, TRAKT_RATE_LIMIT_MAX_COOLDOWN);
  let wait;
  if (source === "cloudflare") {
    wait = Math.max(given, TRAKT_RATE_LIMIT_MAX_COOLDOWN);
  } else if (given > 0) {
    wait = Math.min(given + 1000, TRAKT_RATE_LIMIT_MAX_COOLDOWN);
  } else {
    wait = Math.min(
      TRAKT_RATE_LIMIT_MAX_COOLDOWN,
      TRAKT_RATE_LIMIT_COOLDOWN * Math.pow(2, strikes - 1),
    );
  }
  const until = Date.now() + wait;
  const cur = __traktRateLimitByUser.get(k) || 0;
  if (until > cur) __traktRateLimitByUser.set(k, until);
  const prevSrc = __traktRateLimitSource.get(k);
  if (source === "cloudflare" || !prevSrc)
    __traktRateLimitSource.set(k, source === "cloudflare" ? "cloudflare" : "trakt");
  kvPutCooldown("sys:trakt:cd:u:" + k, until);
  if (source === "cloudflare") kvPutCooldown("sys:trakt:cd:g", until);
  if (__traktRateLimitByUser.size > 500) {
    const now = Date.now();
    for (const [key, v] of __traktRateLimitByUser) {
      if (v < now) {
        __traktRateLimitByUser.delete(key);
        __traktRateLimitSource.delete(key);
      }
    }
  }
  if (__traktStrikes.size > 500) {
    for (const key of __traktStrikes.keys()) {
      if (!__traktRateLimitByUser.has(key)) __traktStrikes.delete(key);
    }
  }
  return wait;
}
function traktRateLimitedSource(userKey) {
  return __traktRateLimitSource.get(userKey || "__anon__") || "trakt";
}
function rateLimitMessage(source, cooling) {
  const sec = cooling != null && Number(cooling) > 0 ? Math.ceil(Number(cooling)) : 0;
  const isCf = source === "cloudflare";
  if (sec > 0) {
    return isCf
      ? `被 Cloudflare 拦截，限流冷却中，约 ${sec} 秒后再试（期间显示缓存，请勿反复操作）`
      : `Trakt 限流中，约 ${sec} 秒后再试（期间显示缓存，请勿反复操作）`;
  }
  return isCf
    ? "被 Cloudflare 拦截，请稍后再试（当前显示缓存）"
    : "Trakt 限流，请稍后再试（当前显示缓存）";
}
function clearTraktStrikes(userKey) {
  const k = userKey || "__anon__";
  if (__traktStrikes.size && __traktStrikes.has(k)) __traktStrikes.delete(k);
}
function consumeRetryAfter(r, userKey) {
  const ra = parseInt(r.headers.get("Retry-After") || "", 10);
  const waitMs =
    Number.isFinite(ra) && ra > 0
      ? Math.min(ra * 1000, TRAKT_RATE_LIMIT_MAX_COOLDOWN)
      : 0;
  return markTraktRateLimited(waitMs, userKey);
}
const TRAKT_CD_KV_GLOBAL = "sys:trakt:cd:g";
const TRAKT_CD_KV_USER = "sys:trakt:cd:u:";
const TRAKT_CD_KV_CHECK_GAP_MS = 20000;
const TRAKT_CD_GLOBAL_MEM_TTL_MS = 60000;
const __traktCdGlobalMem = { until: 0, checkedAt: 0 };
const __traktCdKvChecked = new Map();
function kvPutCooldown(key, untilTs) {
  const env = __sharedEnvRef;
  try {
    const until = Math.floor(Number(untilTs) || 0);
    if (key === TRAKT_CD_KV_GLOBAL) {
      __traktCdGlobalMem.until = until;
      __traktCdGlobalMem.checkedAt = Date.now();
    }
    if (!env || !env.TMDB_CACHE || typeof env.TMDB_CACHE.put !== "function")
      return;
    const ttlSec = Math.ceil((until - Date.now()) / 1000) + 5;
    if (ttlSec < 5) return;
    // Skip KV write when until is not meaningfully higher than last written
    const prev = __kvCdWritten.get(key) || 0;
    if (until <= prev + 5000) return;
    __kvCdWritten.set(key, until);
    if (__kvCdWritten.size > 512) {
      const now = Date.now();
      for (const [k, u] of __kvCdWritten) {
        if (u < now) __kvCdWritten.delete(k);
      }
    }
    env.TMDB_CACHE.put(key, String(until), {
      expirationTtl: Math.min(ttlSec, 3600),
    }).catch(() => {});
  } catch {}
}
function traktCdApplyGlobalMem(uk, now) {
  const g = __traktCdGlobalMem.until;
  if (g > now) {
    const cur = __traktRateLimitByUser.get(uk) || 0;
    if (g > cur) __traktRateLimitByUser.set(uk, g);
  }
}
async function syncTraktCooldownFromKV(env, userKey, ctx) {
  const uk = userKey || "__anon__";
  try {
    if (isTraktRateLimited(uk)) return traktRateLimitedRemaining(uk);
    env = env || __sharedEnvRef;
    if (!env || !env.TMDB_CACHE || typeof env.TMDB_CACHE.get !== "function")
      return 0;
    const now = Date.now();
    traktCdApplyGlobalMem(uk, now);
    if (now - (__traktCdKvChecked.get(uk) || 0) < TRAKT_CD_KV_CHECK_GAP_MS)
      return traktRateLimitedRemaining(uk);
    __traktCdKvChecked.set(uk, now);
    if (__traktCdKvChecked.size > 1024) {
      for (const [k, t] of __traktCdKvChecked) {
        if (now - t > TRAKT_CD_KV_CHECK_GAP_MS) __traktCdKvChecked.delete(k);
      }
    }
    const st = reqKvStat(ctx);
    const needGlobal =
      !__traktCdGlobalMem.checkedAt ||
      now - __traktCdGlobalMem.checkedAt >= TRAKT_CD_GLOBAL_MEM_TTL_MS;
    if (needGlobal) __traktCdGlobalMem.checkedAt = now;
    const [gv, uv] = await Promise.all([
      needGlobal
        ? env.TMDB_CACHE.get(TRAKT_CD_KV_GLOBAL).catch(() => null)
        : Promise.resolve(undefined),
      env.TMDB_CACHE.get(TRAKT_CD_KV_USER + uk).catch(() => null),
    ]);
    kvMarkUp();
    if (st) {
      st.read += needGlobal ? 2 : 1;
      if (needGlobal) {
        if (gv == null) st.miss++;
        else st.hit++;
      }
      if (uv == null) st.miss++;
      else st.hit++;
    }
    if (needGlobal) {
      const gUntil = parseInt(String(gv || ""), 10);
      __traktCdGlobalMem.until = Number.isFinite(gUntil) ? gUntil : 0;
      traktCdApplyGlobalMem(uk, now);
    }
    const uUntil = parseInt(String(uv || ""), 10);
    if (Number.isFinite(uUntil) && uUntil > now) {
      const cur = __traktRateLimitByUser.get(uk) || 0;
      if (uUntil > cur) __traktRateLimitByUser.set(uk, uUntil);
    }
    return traktRateLimitedRemaining(uk);
  } catch {
    return traktRateLimitedRemaining(uk);
  }
}
function classifyRateLimit(res, bodyText = "") {
  const ra = parseInt(res.headers.get("Retry-After") || "", 10);
  const cfMit = res.headers.get("cf-mitigated") || "";
  const xrl =
    res.headers.get("X-Ratelimit") || res.headers.get("x-ratelimit") || "";
  const text = String(bodyText || "");
  let source = "trakt";
  if (xrl) source = "trakt";
  else if (cfMit) source = "cloudflare";
  else if (/error code:\s*1015/i.test(text) || /cf-ray/i.test(text))
    source = "cloudflare";
  let waitMs =
    Number.isFinite(ra) && ra > 0
      ? Math.min(ra * 1000, TRAKT_RATE_LIMIT_MAX_COOLDOWN)
      : 0;
  if (source === "cloudflare" || cfMit)
    waitMs = Math.max(waitMs, TRAKT_RATE_LIMIT_MAX_COOLDOWN);
  return { source, waitMs, cfMitigated: cfMit || null, ratelimit: xrl || null };
}
function authRateLimitWaitSec(
  res,
  { wafSec = 45, defaultSec = 15, maxSec = 90 } = {},
) {
  const wafBlocked = !!res.headers.get("cf-mitigated");
  if (wafBlocked) return Math.min(wafSec, 60);
  const ra = parseInt(res.headers.get("Retry-After") || "", 10);
  if (Number.isFinite(ra) && ra > 0) return Math.min(ra, maxSec);
  return defaultSec;
}
const TRAKT_MAX_INFLIGHT = 8;
const TRAKT_USER_WINDOW_MAX = 90;
const TRAKT_GLOBAL_WINDOW_MAX = 2000;
const TRAKT_BUDGET_WINDOW_MS = 60000;
let __traktInflight = 0;
const __traktUserHits = new Map();
let __traktGlobalHits = [];
function __trimWindow(arr, now, keepFrom) {
  let i = 0;
  while (i < arr.length && arr[i] <= keepFrom) i++;
  if (i) arr.splice(0, i);
  return arr.length;
}
function traktBudgetCheck(userKey) {
  const now = Date.now();
  const from = now - TRAKT_BUDGET_WINDOW_MS;
  __trimWindow(__traktGlobalHits, now, from);
  if (__traktGlobalHits.length >= TRAKT_GLOBAL_WINDOW_MAX) return 1500;
  const uk = userKey || "__anon__";
  let hits = __traktUserHits.get(uk);
  if (!hits) {
    hits = [];
    __traktUserHits.set(uk, hits);
  }
  __trimWindow(hits, now, from);
  if (hits.length >= TRAKT_USER_WINDOW_MAX) {
    return Math.max(300, hits[0] + TRAKT_BUDGET_WINDOW_MS - now);
  }
  if (__traktInflight >= TRAKT_MAX_INFLIGHT) return 300;
  return 0;
}
function traktBudgetTake(userKey) {
  const now = Date.now();
  __traktInflight++;
  __traktGlobalHits.push(now);
  const uk = userKey || "__anon__";
  let hits = __traktUserHits.get(uk);
  if (!hits) {
    hits = [];
    __traktUserHits.set(uk, hits);
  }
  hits.push(now);
}
function traktBudgetRelease() {
  if (__traktInflight > 0) __traktInflight--;
}
let __nitroDownUntil = 0;
const NITRO_DOWN_TTL_MS = 6 * 60 * 60 * 1000;
function traktBudgetStats(userKey) {
  const now = Date.now();
  const from = now - TRAKT_BUDGET_WINDOW_MS;
  __trimWindow(__traktGlobalHits, now, from);
  const uk = userKey || "__anon__";
  const hits = __traktUserHits.get(uk);
  const used = hits ? __trimWindow(hits, now, from) : 0;
  const rateGateMs = traktRateGateWaitMs(userKey); 
  return {
    inflight: __traktInflight,
    maxInflight: TRAKT_MAX_INFLIGHT,
    userUsed: used,
    userMax: TRAKT_USER_WINDOW_MAX,
    globalUsed: __traktGlobalHits.length,
    globalMax: TRAKT_GLOBAL_WINDOW_MAX,
    windowSec: Math.round(TRAKT_BUDGET_WINDOW_MS / 1000),
    throttled: traktBudgetCheck(userKey) > 0 || rateGateMs > 0,
    rateGateSec: rateGateMs > 0 ? Math.ceil(rateGateMs / 1000) : 0, 
    nitroDownFor: __nitroDownUntil > now ? Math.round((__nitroDownUntil - now) / 1000) : 0,
  };
}
function __sweepTraktBudget() {
  const now = Date.now();
  if (__traktUserHits.size > 800) {
    for (const [k, arr] of __traktUserHits) {
      __trimWindow(arr, now, now - TRAKT_BUDGET_WINDOW_MS);
      if (!arr.length) __traktUserHits.delete(k);
    }
  }
}
async function __traktFetchInner(
  url,
  headers,
  { retries = 2, timeout = 12000, userKey, wantPageCount = false, backoffBase = 500 } = {},
  errShape,
) {
  let lastErr = null;
  let waitedOn429 = false;
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetchT(url, { headers }, timeout, userKey);
      observeTraktRatelimit(r, userKey); 
      if (r.status === 401) {
        markTokenInvalid(headers);
        return {
          __error: "HTTP 401",
          __unauthorized: true,
          ...errShape,
        };
      }
      if (r.status === 429) {
        const ra = parseInt(r.headers.get("Retry-After") || "", 10);
        const shortWait = Number.isFinite(ra) && ra > 0 && ra <= 5;
        if (!r.headers.get("cf-mitigated") && shortWait && !waitedOn429) {
          waitedOn429 = true;
          await sleep(Math.min(ra * 1000, 5000) + 250);
          continue;
        }
        if (r.headers.get("cf-mitigated"))
          markTraktRateLimited(TRAKT_RATE_LIMIT_MAX_COOLDOWN, userKey, "cloudflare");
        else consumeRetryAfter(r, userKey);
        return {
          __error: "HTTP 429",
          __cooling: traktRateLimitedRemaining(userKey),
          ...errShape,
        };
      }
      if (r.status === 404) {
        return wantPageCount
          ? Object.defineProperty([], "__pageCount", {
              value: 1,
              enumerable: false,
            })
          : null;
      }
      if (r.status === 403) {
        let bodyText = "";
        try { bodyText = await r.text(); } catch {}
        if (/error code:\s*1015|cf-ray/i.test(bodyText)) {
          markTraktRateLimited(TRAKT_RATE_LIMIT_MAX_COOLDOWN, userKey, "cloudflare");
          return {
            __error: "HTTP 403 (cloudflare)",
            __cooling: traktRateLimitedRemaining(userKey),
            ...errShape,
          };
        }
        return { __error: "HTTP 403", ...errShape };
      }
      if (!r.ok) {
        lastErr = `HTTP ${r.status}`;
        if (i === retries) return { __error: lastErr, ...errShape };
        await backoff(i, backoffBase, 500);
        continue;
      }
      const data = await r.json();
      clearTraktStrikes(userKey);
      if (wantPageCount && Array.isArray(data)) {
        Object.defineProperty(data, "__pageCount", {
          value: parseInt(r.headers.get("X-Pagination-Page-Count") || "1") || 1,
          enumerable: false,
        });
      }
      return data;
    } catch (e) {
      lastErr = String(e);
      if (i === retries) return { __error: lastErr, ...errShape };
      await backoff(i, backoffBase * 1.6, 500);
    }
  }
  return { __error: lastErr || "retries exhausted", ...errShape };
}
const TRAKT_LIVE_MAX_CONCURRENCY = 4;
let __traktLiveActive = 0;
const __traktLiveWaitHi = [];
const __traktLiveWaitLo = [];
function __traktLiveNext() {
  if (__traktLiveActive >= TRAKT_LIVE_MAX_CONCURRENCY) return;
  const job = __traktLiveWaitHi.shift() || __traktLiveWaitLo.shift();
  if (job) job();
}
function traktLiveSerial(fn, lowPriority, urgent) {
  return new Promise((resolve, reject) => {
    const start = () => {
      __traktLiveActive++;
      let p;
      try {
        p = fn();
      } catch (e) {
        p = Promise.reject(e);
      }
      Promise.resolve(p).then(
        (v) => {
          __traktLiveActive--;
          __traktLiveNext();
          resolve(v);
        },
        (e) => {
          __traktLiveActive--;
          __traktLiveNext();
          reject(e);
        },
      );
    };
    if (lowPriority) {
      if (
        __traktLiveActive < TRAKT_LIVE_MAX_CONCURRENCY &&
        !__traktLiveWaitHi.length &&
        !__traktLiveWaitLo.length
      )
        start();
      else __traktLiveWaitLo.push(start);
    } else {
      if (
        __traktLiveActive < TRAKT_LIVE_MAX_CONCURRENCY &&
        !__traktLiveWaitHi.length
      )
        start();
      else if (urgent) __traktLiveWaitHi.unshift(start);
      else __traktLiveWaitHi.push(start);
    }
  });
}
const TRAKT_MICRO_TTL_MS = 180000;
const TRAKT_MICRO_STALE_MS = 30 * 60 * 1000;
const TRAKT_MICRO_MAX = 300;
const __traktMicro = new Map();
const __traktInflightURL = new Map();
function __traktMicroKey(userKey, url) {
  return (userKey || "__anon__") + "|" + url;
}
function __traktMicroGet(key, { allowStale = false } = {}) {
  const e = __traktMicro.get(key);
  if (!e) return null;
  const age = Date.now() - e.ts;
  if (age > TRAKT_MICRO_STALE_MS) {
    __traktMicro.delete(key);
    return null;
  }
  if (age > TRAKT_MICRO_TTL_MS && !allowStale) return null;
  return e.data;
}
function __traktMicroPut(key, data) {
  if (data == null || typeof data !== "object") return;
  if (__traktMicro.size >= TRAKT_MICRO_MAX) {
    const now = Date.now();
    for (const [k, v] of __traktMicro) {
      if (now - v.ts > TRAKT_MICRO_STALE_MS) __traktMicro.delete(k);
    }
    if (__traktMicro.size >= TRAKT_MICRO_MAX) {
      const first = __traktMicro.keys().next().value;
      if (first !== undefined) __traktMicro.delete(first);
    }
  }
  __traktMicro.set(key, { data, ts: Date.now() });
}
function __cloneTraktData(data) {
  if (Array.isArray(data)) {
    const out = data.slice();
    const pc = data.__pageCount;
    if (pc !== undefined)
      Object.defineProperty(out, "__pageCount", {
        value: pc,
        enumerable: false,
      });
    return out;
  }
  if (data && typeof data === "object") return { ...data };
  return data;
}
function __staleClone(data) {
  const d = __cloneTraktData(data);
  if (d && typeof d === "object" && !Array.isArray(d)) d.__stale = true;
  return d;
}
async function traktFetch(
  url,
  headers,
  {
    retries = 2,
    timeout = 12000,
    userKey,
    wantPageCount = false,
    backoffBase = 500,
    lowPriority = false,
    urgent = false,
  } = {},
) {
  const errShape = wantPageCount ? { __pageCount: 1 } : {};
  const mkey = __traktMicroKey(userKey, url);
  const infl = __traktInflightURL.get(mkey);
  if (infl) return infl;
  const fresh = __traktMicroGet(mkey);
  if (fresh) return __cloneTraktData(fresh);
  const run = (async () => {
    if (isTraktRateLimited(userKey)) {
      const stale = __traktMicroGet(mkey, { allowStale: true });
      if (stale) return __staleClone(stale);
      return {
        __error: "429 rate limited",
        __cooling: traktRateLimitedRemaining(userKey),
        ...errShape,
      };
    }
    let waitMs = Math.max(traktRateGateWaitMs(userKey), traktBudgetCheck(userKey));
    if (waitMs > 0 && waitMs <= 2000) {
      __sweepTraktBudget();
      await sleep(waitMs + 50);
      waitMs = Math.max(traktRateGateWaitMs(userKey), traktBudgetCheck(userKey));
    }
    if (waitMs > 0) {
      const stale = __traktMicroGet(mkey, { allowStale: true });
      if (stale) return __staleClone(stale);
      return {
        __error: "budget exceeded",
        __budget: true,
        __cooling: Math.ceil(waitMs / 1000),
        ...errShape,
      };
    }
    traktBudgetTake(userKey);
    try {
      const res = await traktLiveSerial(
        () =>
          __traktFetchInner(
            url,
            headers,
            { retries, timeout, userKey, wantPageCount, backoffBase },
            errShape,
          ),
        lowPriority,
        urgent,
      );
      if (res && !res.__error) __traktMicroPut(mkey, res);
      return res;
    } finally {
      traktBudgetRelease();
    }
  })();
  __traktInflightURL.set(mkey, run);
  const __cleanup = () => {
    const cur = __traktInflightURL.get(mkey);
    if (cur === run) __traktInflightURL.delete(mkey);
  };
  run.then(__cleanup, __cleanup);
  return run;
}
const traktGet = (url, headers, retries = 2, userKey, pri) =>
  traktFetch(url, headers, {
    retries,
    timeout: 12000,
    userKey,
    lowPriority: pri === true || !!(pri && pri.low),
    urgent: !!(pri && pri.urgent),
  });
const KV_MISS = Symbol("kv-miss");
const KV_ERR = Symbol("kv-err");
const KV_MIN_PUT_TTL = 30;
const KV_DOWN_COOLDOWN_MS = 30000;
const LAST_GOOD_MIN_PUT_INTERVAL_MS = 45 * 60 * 1000;
const __lgSig = new Map();
const __kvCdWritten = new Map();
const KV_WRITE_MIN_GAP_MS = 1100;
const KV_RATE_LIMIT_BACKOFF_MS = 1500;
const KV_PENDING_WRITE_MAX = 256;
const __kvPendingWrite = new Map();
const KV_STATIC_CACHE_TTL = 600;
const KV_STATS_SAMPLE_RATE = 0.05;
const KV_STATIC_KEY_RE =
  /^(?:td|te|ts|tsp|omdb|douban|theater|guduo|plat|trend|e):/;
const USER_STATE_KEY_RE =
  /^(?:pb|hist|more:hist|more:pb|lg|we|us|cwh|sync|act|dropped|cal|pbl|wl|wlids|wlv|tpr|tmh|spb|prof|stats|sum2|pbc|uid|lg:put|cwmeta):/;
function isUserStateKey(key) {
  return !!key && USER_STATE_KEY_RE.test(String(key));
}
function kvReadOpts(key, env) {
  const k = String(key || "");
  let ttl = 60;
  if (!isUserStateKey(k) && KV_STATIC_KEY_RE.test(k)) {
    const cfg = Number(env && env.KV_STATIC_CACHE_TTL);
    ttl =
      Number.isFinite(cfg) && cfg >= 30
        ? Math.min(86400, Math.floor(cfg))
        : KV_STATIC_CACHE_TTL;
  }
  return { type: "json", cacheTtl: ttl };
}
const ENRICH_BUCKETS = 16;
const ENRICH_BUCKET_TTL = 86400 * 30;
const ENRICH_BUCKET_MAX = 500;
const ENRICH_BATCH_MAX = 20;
const DEFAULT_JITTER_SEC = 600;
const __KV_LASTPUT_MAX = 5000;
const __kvLastPut = new Map();
const __kvInflight = new Map();
const __kvMemStale = new Map();
const STALE_MAX_AGE = 3600000;
function kvMemStaleSet(key, data, dataTs) {
  __kvMemStale.set(key, {
    data,
    ts: Date.now(),
    _ts: dataTs != null ? dataTs : Date.now(),
  });
  if (__kvMemStale.size > 3000) {
    const entries = [];
    for (const [k, v] of __kvMemStale) entries.push([k, (v && v.ts) || 0]);
    entries.sort((a, b) => a[1] - b[1]);
    const drop = Math.min(800, entries.length);
    for (let i = 0; i < drop; i++) __kvMemStale.delete(entries[i][0]);
  }
}
function kvMemStaleGet(key) {
  const e = __kvMemStale.get(key);
  if (!e) return undefined;
  if (Date.now() - e.ts > STALE_MAX_AGE) {
    __kvMemStale.delete(key);
    return undefined;
  }
  return e;
}
let __kvDownUntil = 0;
function kvIsRateLimitErr(e) {
  if (e == null) return false;
  const code = e.status != null ? e.status : e.code;
  if (String(code).trim() === "429") return true;
  const s = String((e && e.message) || e || "").toLowerCase();
  return /429|rate.?limit|too many requests|writes? per second|per second/i.test(
    s,
  );
}
function kvIsDown() {
  return Date.now() < __kvDownUntil;
}
function kvMarkDown(e) {
  if (kvIsRateLimitErr(e)) return;
  __kvDownUntil = Date.now() + KV_DOWN_COOLDOWN_MS;
}
function kvMarkUp() {
  __kvDownUntil = 0;
}
function kvRemember(key, val) {
  if (val === undefined || val === null || val === KV_MISS) return;
  const data =
    typeof val === "object" && val.data !== undefined ? val.data : val;
  if (!__isErrorPayload(data)) kvMemStaleSet(key, data, val && val._ts);
}
function dropInflight(key) {
  if (!key) return;
  __kvInflight.delete(key);
  __kvInflight.delete("swr:" + key);
  const fp = "force:" + key + ":";
  for (const k of [...__kvInflight.keys()]) {
    if (typeof k === "string" && k.startsWith(fp)) __kvInflight.delete(k);
  }
}
function singleFlight(key, fn) {
  const existing = __kvInflight.get(key);
  if (existing) return existing;
  const p = (async () => {
    try {
      return await fn();
    } finally {
      setTimeout(() => __kvInflight.delete(key), 200);
    }
  })();
  __kvInflight.set(key, p);
  return p;
}
async function kvGetJSON(env, key, memOnly, ctx) {
  if (memOnly) return undefined;
  if (!env.TMDB_CACHE || kvIsDown()) return KV_ERR;
  const kvStat = reqKvStat(ctx);
  let reqCache = null;
  if (ctx && typeof ctx === "object") {
    try {
      if (!ctx.__kvGetCache) ctx.__kvGetCache = new Map();
      reqCache = ctx.__kvGetCache;
      if (reqCache.size > 400) {
        const it = reqCache.keys();
        for (let i = 0; i < 120; i++) {
          const k = it.next().value;
          if (k !== undefined) reqCache.delete(k);
        }
      }
      if (reqCache.has(key)) {
        if (kvStat) kvStat.dedup++;
        return await reqCache.get(key);
      }
    } catch {
      reqCache = null;
    }
  }
  const run = (async () => {
    try {
      const v = await env.TMDB_CACHE.get(key, kvReadOpts(key, env));
      kvMarkUp();
      if (kvStat) {
        kvStat.read++;
        if (v === null || v === undefined) kvStat.miss++;
        else kvStat.hit++;
      }
      return v === null || v === undefined ? KV_MISS : v;
    } catch (e) {
      kvMarkDown(e);
      if (kvStat) {
        kvStat.read++;
        kvStat.err++;
      }
      return KV_ERR;
    }
  })();
  if (reqCache) {
    reqCache.set(key, run);
    const v = await run;
    try {
      reqCache.set(key, Promise.resolve(v));
    } catch {}
    return v;
  }
  return run;
}
function kvDoPut(env, ctx, key, body, putOpts, attempt) {
  return env.TMDB_CACHE.put(key, JSON.stringify(body), putOpts)
    .then(() => {
      kvMarkUp();
    })
    .catch((e) => {
      if (kvIsRateLimitErr(e)) {
        const st = reqKvStat(ctx);
        if (st) st.ratelimit++;
        if (attempt < 1) {
          scheduleCoalescedWrite(
            env,
            ctx,
            key,
            body,
            putOpts,
            KV_RATE_LIMIT_BACKOFF_MS,
            attempt + 1,
          );
        }
      } else {
        kvMarkDown(e);
      }
    });
}
function scheduleCoalescedWrite(
  env,
  ctx,
  key,
  body,
  putOpts,
  delayMs,
  attempt = 0,
) {
  const pending = __kvPendingWrite.get(key);
  if (pending) {
    pending.body = body;
    pending.putOpts = putOpts;
    pending.attempt = attempt;
    return pending.p;
  }
  if (__kvPendingWrite.size >= KV_PENDING_WRITE_MAX) return undefined;
  const p = new Promise((resolve) => setTimeout(resolve, Math.max(0, delayMs)))
    .then(() => {
      const cur = __kvPendingWrite.get(key);
      __kvPendingWrite.delete(key);
      if (!cur) return;
      __kvLastPut.set(key, Date.now());
      return kvDoPut(env, ctx, key, cur.body, cur.putOpts, cur.attempt || 0);
    })
    .catch(() => {});
  p.__coalesced = true;
  __kvPendingWrite.set(key, { body, putOpts, p, attempt });
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
  return p;
}
function kvPutJSON(
  env,
  ctx,
  key,
  payload,
  ttl,
  memOnly,
  force,
  staleRetention,
  unchanged = false,
) {
  if (unchanged) return;
  if (
    payload &&
    typeof payload === "object" &&
    payload !== KV_MISS &&
    !payload._ts
  )
    payload._ts = Date.now();
  kvRemember(key, payload);
  if (memOnly) return;
  if (!env.TMDB_CACHE || kvIsDown()) return;
  if (ttl != null && ttl < KV_MIN_PUT_TTL) return;
  const logicalTtl = ttl || 60;
  const staleRet = staleRetention != null ? staleRetention : KV_STALE_RETENTION;
  const body =
    payload && typeof payload === "object"
      ? { ...payload, _ttl: logicalTtl }
      : payload;
  const putOpts = {
    expirationTtl: Math.min(86400 * 30, Math.max(60, logicalTtl + staleRet)),
  };
  const now = Date.now();
  const kvStat = reqKvStat(ctx);
  if (kvStat) kvStat.write++;
  if (KV_WRITE_MIN_GAP_MS > 0) {
    const last = __kvLastPut.get(key) || 0;
    if (last && now - last < KV_WRITE_MIN_GAP_MS) {
      const st = reqKvStat(ctx);
      if (st) st.throttled++;
      return scheduleCoalescedWrite(
        env,
        ctx,
        key,
        body,
        putOpts,
        KV_WRITE_MIN_GAP_MS - (now - last),
      );
    }
  }
  __kvLastPut.set(key, now);
  if (__kvLastPut.size > __KV_LASTPUT_MAX) {
    const it = __kvLastPut.keys();
    for (let i = 0; i < 1000; i++) {
      const k = it.next().value;
      if (k) __kvLastPut.delete(k);
    }
  }
  const p = kvDoPut(env, ctx, key, body, putOpts, 0);
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
  return p;
}
function __isErrorPayload(d) {
  if (d === null || d === undefined || d === false) return true;
  if (typeof d === "object" && d) {
    if (d.__error) return true;
    if (d.__cooling != null && d.data === undefined && !Array.isArray(d))
      return true;
  }
  return false;
}
function stableJitter(key, maxSec) {
  const m = Math.floor(Number(maxSec) || 0);
  if (m <= 0) return 0;
  const s = String(key);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % m;
}
const REQ_MEMO_MAX = 240;
const REQ_MEMO_EVICT = 80;
function reqMemoMap(ctx) {
  if (!ctx || typeof ctx !== "object") return null;
  try {
    if (!ctx.__mtMemo) ctx.__mtMemo = new Map();
    const m = ctx.__mtMemo;
    if (m.size > REQ_MEMO_MAX) {
      const it = m.keys();
      for (let i = 0; i < REQ_MEMO_EVICT; i++) {
        const k = it.next().value;
        if (k !== undefined) m.delete(k);
      }
    }
    return m;
  } catch {
    return null;
  }
}
function memoGet(m, key) {
  if (!m) return undefined;
  const v = m.get(key);
  if (v !== undefined && m.size > 1) {
    m.delete(key);
    m.set(key, v);
  }
  return v;
}
function reqKvStat(ctx) {
  if (!ctx || typeof ctx !== "object") return null;
  if (!ctx.__kvStat) {
    ctx.__kvStat = {
      read: 0,
      hit: 0,
      miss: 0,
      write: 0,
      del: 0,
      err: 0,
      dedup: 0,
      ratelimit: 0,
      throttled: 0,
      skipLg: 0,
      skipCd: 0,
      skipMiss: 0,
    };
  }
  return ctx.__kvStat;
}
function kvStatsSampleRate(env) {
  const n = Number(env && env.KV_STATS_SAMPLE_RATE);
  return Number.isFinite(n) && n >= 0 && n <= 1 ? n : KV_STATS_SAMPLE_RATE;
}
function flushKvStats(request, env, ctx) {
  try {
    const s = ctx && ctx.__kvStat;
    if (!s || Math.random() >= kvStatsSampleRate(env)) return;
    let path = "-";
    try {
      path = new URL(request.url).pathname || "-";
    } catch {}
    const line = {
      t: "mt-kv",
      path,
      read: s.read | 0,
      hit: s.hit | 0,
      miss: s.miss | 0,
      write: s.write | 0,
      del: s.del | 0,
      err: s.err | 0,
      dedup: s.dedup | 0,
      ratelimit: s.ratelimit | 0,
      throttled: s.throttled | 0,
      skipLg: s.skipLg | 0,
      skipCd: s.skipCd | 0,
      skipMiss: s.skipMiss | 0,
    };
    try {
      console.log(JSON.stringify(line));
    } catch {}
    const ae = env && env.KV_METRICS;
    if (ae && typeof ae.writeDataPoint === "function") {
      try {
        ae.writeDataPoint({
          indexes: [path],
          blobs: [path],
          doubles: [
            line.read,
            line.hit,
            line.miss,
            line.write,
            line.del,
            line.err,
            line.dedup,
            line.ratelimit,
            line.throttled,
          ],
        });
      } catch {}
    }
  } catch {}
}
async function cachedJSON(
  env,
  ctx,
  key,
  fetcher,
  {
    ttl = 3600,
    missTtl = MISS_KV_TTL,
    memOnly = false,
    unwrap = true,
    swr = false,
    jitter,
    userKey,
    bypass = false,
    sourceTracker = null,
    lastGoodKey = null,
    revalidate = true,
    staleRetention = null,
    memFreshMs = 0,
  } = {},
) {
  const memoMap = reqMemoMap(ctx);
  const kvStat = reqKvStat(ctx);
  const jitterSec = stableJitter(
    key,
    jitter != null ? jitter : DEFAULT_JITTER_SEC,
  );
  const ttlBase = (payload) => {
    const v =
      typeof ttl === "function"
        ? ttl(payload && payload.data !== undefined ? payload.data : payload)
        : ttl;
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 3600;
  };
  const ttlSecOf = (payload) => ttlBase(payload) + jitterSec;
  const softAgeOf = (payload) => {
    if (typeof swr === "number") return swr;
    if (swr !== true) return 0;
    return Math.floor(ttlBase(payload) * 0.5);
  };
  function unwrapVal(cached) {
    if (cached === KV_MISS || cached == null) return null;
    if (cached.miss) return null;
    return cached.data !== undefined ? cached.data : cached;
  }
  function ageSec(cached) {
    if (!cached || cached === KV_MISS || !cached._ts) return Infinity;
    return (Date.now() - cached._ts) / 1000;
  }
  function markSource(fromCache, cached, liveAgeSec) {
    if (sourceTracker && typeof sourceTracker === "object") {
      if (fromCache === null) {
        sourceTracker.fromCache = null;
        sourceTracker.age = 0;
        return;
      }
      sourceTracker.fromCache = !!fromCache;
      sourceTracker.age = fromCache
        ? cached && cached._ts
          ? Math.max(0, Math.round((Date.now() - cached._ts) / 1000))
          : 0
        : typeof liveAgeSec === "number" && isFinite(liveAgeSec)
          ? Math.max(0, liveAgeSec)
          : 0;
    }
  }
  function __hashStr(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++)
      h = (((h << 5) + h) | 0) + s.charCodeAt(i);
    return "h" + (h >>> 0).toString(36) + ":" + s.length;
  }
  function __stableStr(v) {
    if (v === undefined) return "null";
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) {
      if (v.length > 40) {
        if (v.length <= 2000) return __hashStr(JSON.stringify(v));
        return (
          "[len:" +
          v.length +
          "|" +
          v
            .slice(0, 500)
            .map((x) => {
              if (!x || typeof x !== "object") return JSON.stringify(x);
              const id =
                (x.ids && (x.ids.trakt || x.ids.tmdb)) ||
                (x.show && x.show.ids && x.show.ids.trakt) ||
                (x.movie && x.movie.ids && x.movie.ids.trakt) ||
                x.paused_at ||
                x.last_watched_at ||
                "";
              return String(id);
            })
            .join(",") +
          "]"
        );
      }
      return "[" + v.map(__stableStr).join(",") + "]";
    }
    const ks = Object.keys(v).sort();
    if (ks.length > 60) {
      return __hashStr(JSON.stringify(v));
    }
    return (
      "{" +
      ks.map((k) => JSON.stringify(k) + ":" + __stableStr(v[k])).join(",") +
      "}"
    );
  }
  function prevRawForTs(prevHint) {
    return prevHint && typeof prevHint === "object" && prevHint._ts
      ? prevHint
      : null;
  }
  async function writeFresh(
    data,
    { force = false, memOnlyOverride = null, prevHint = null } = {},
  ) {
    const prev = await prevRawForTs(prevHint);
    const unchanged = !!(
      prev &&
      prev._ts &&
      __stableStr(prev.data) === __stableStr(data)
    );
    const wts = unchanged ? prev._ts : Date.now();
    const prevWts =
      prev && prev._wts != null
        ? Number(prev._wts) || 0
        : (prev && prev._ts) || 0;
    const nowMs = Date.now();
    const nowWts = unchanged ? prevWts || wts : nowMs;
    const putP = kvPutJSON(
      env,
      ctx,
      key,
      { data, _ts: wts, _wts: nowWts },
      ttlSecOf(data),
      memOnlyOverride != null ? memOnlyOverride : memOnly,
      force,
      staleRetention,
      unchanged,
    );
    if (
      isUserStateKey(key) &&
      putP &&
      typeof putP.then === "function" &&
      !putP.__coalesced
    ) {
      const __bgWrite = putP.catch(() => {});
      if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(__bgWrite);
    }
    kvMemStaleSet(key, data, wts);
    if (memoMap)
      memoMap.set(key, {
        payload: { data, _ts: wts, _wts: nowWts },
        live: true,
      });
    if (unchanged) {
      kvRemember(key, { data, _ts: wts, _wts: nowWts });
    } else {
      writeLastGood(data);
    }
    return unchanged ? Math.max(0, Math.round((nowMs - wts) / 1000)) : 0;
  }
  function tryOldNormal() {
    const st = kvMemStaleGet(key);
    if (st && st.data !== undefined && !__isErrorPayload(st.data)) {
      markSource(true, { _ts: st._ts });
      return { found: true, val: st.data, raw: null, ts: st._ts };
    }
    return { found: false };
  }
  async function tryLastGood() {
    if (!lastGoodKey || !env || !env.TMDB_CACHE || kvIsDown())
      return { found: false };
    const st = reqKvStat(ctx);
    try {
      const lg = await env.TMDB_CACHE.get(lastGoodKey, { type: "json" });
      kvMarkUp();
      if (st) {
        st.read++;
        if (lg == null) st.miss++;
        else st.hit++;
      }
      if (lg && !lg.miss) {
        const v = lg.data !== undefined ? lg.data : lg;
        if (!__isErrorPayload(v)) return { found: true, val: v, raw: lg };
      }
    } catch {}
    return { found: false };
  }
  function writeLastGood(data) {
    if (!lastGoodKey) return;
    const now = Date.now();
    const guardKey = "lgput:" + lastGoodKey;
    const sig = __stableStr(data);
    const st = reqKvStat(ctx);
    if (__lgSig.get(guardKey) === sig) {
      if (st) st.skipLg++;
      return;
    }
    const last = __kvLastPut.get(guardKey) || 0;
    if (last && now - last < LAST_GOOD_MIN_PUT_INTERVAL_MS) {
      if (st) st.skipLg++;
      return;
    }
    __kvLastPut.set(guardKey, now);
    __lgSig.set(guardKey, sig);
    if (__lgSig.size > 512) {
      const it = __lgSig.keys();
      for (let i = 0; i < 128; i++) {
        const k = it.next().value;
        if (k === undefined) break;
        __lgSig.delete(k);
      }
    }
    kvPutJSON(env, ctx, lastGoodKey, { data }, LAST_GOOD_KV_TTL, false);
  }
  async function fallbackChain(knownMiss) {
    const old = tryOldNormal();
    if (old.found) return { found: true, val: old.val };
    if (!knownMiss && env && env.TMDB_CACHE && !kvIsDown()) {
      const st = reqKvStat(ctx);
      try {
        const kvStale = await env.TMDB_CACHE.get(key, { type: "json" });
        kvMarkUp();
        if (st) {
          st.read++;
          if (kvStale == null) st.miss++;
          else st.hit++;
        }
        if (kvStale && !kvStale.miss) {
          const v = kvStale.data !== undefined ? kvStale.data : kvStale;
          if (!__isErrorPayload(v)) {
            const memPayload =
              typeof kvStale === "object" && kvStale.data !== undefined
                ? kvStale
                : { data: v, _ts: (kvStale && kvStale._ts) || Date.now() };
            kvRemember(key, memPayload);
            kvMemStaleSet(key, v, (kvStale && kvStale._ts) || undefined);
            markSource(true, kvStale);
            return { found: true, val: v };
          }
        }
      } catch {
        if (st) {
          st.read++;
          st.err++;
        }
      }
    }
    const lg = await tryLastGood();
    if (lg.found) {
      const memPayload =
        lg.raw && typeof lg.raw === "object" && lg.raw.data !== undefined
          ? lg.raw
          : { data: lg.val, _ts: (lg.raw && lg.raw._ts) || Date.now() };
      kvRemember(key, memPayload);
      kvMemStaleSet(key, lg.val, (lg.raw && lg.raw._ts) || undefined);
      markSource(true, lg.raw || null);
      return { found: true, val: lg.val };
    }
    return { found: false };
  }
  if (bypass) {
    const pack = await singleFlight(
      "force:" + key + ":" + Math.floor(Date.now() / 1000),
      async () => {
        let data = null;
        try {
          data = await fetcher();
        } catch {
          data = null;
        }
        if (data && (data.__error || data.__cooling != null)) data = null;
        if (!__isErrorPayload(data)) {
          let prevHint = null;
          if (!memOnly && env && env.TMDB_CACHE && !kvIsDown()) {
            const st = reqKvStat(ctx);
            try {
              const raw = await env.TMDB_CACHE.get(key, kvReadOpts(key, env));
              kvMarkUp();
              if (st) {
                st.read++;
                if (raw == null) st.miss++;
                else st.hit++;
              }
              if (raw && typeof raw === "object" && !raw.miss) {
                prevHint = raw;
              }
            } catch (e) {
              kvMarkDown(e);
              if (st) {
                st.read++;
                st.err++;
              }
            }
          }
          const liveAge = await writeFresh(data, {
            force: true,
            memOnlyOverride: memOnly ? true : null,
            prevHint,
          });
          return { live: true, val: data, liveAge };
        }
        const fb = await fallbackChain();
        if (fb.found) return { live: false, fromCache: true, val: fb.val };
        return { live: false, val: null };
      },
    );
    if (pack && pack.live) markSource(false, null, pack.liveAge);
    else if (pack && pack.fromCache) markSource(true, { _ts: Date.now() });
    else markSource(null, null);
    const val = pack ? pack.val : null;
    return unwrap ? val : { data: val };
  }
  function needRefresh(cached) {
    if (!cached || cached === KV_MISS || cached.miss || !cached._ts)
      return false;
    const age = ageSec(cached);
    if (age > ttlSecOf(cached)) return true;
    const soft = softAgeOf(cached);
    if (soft > 0 && age > soft) return true;
    return false;
  }
  function scheduleRefresh(staleRaw) {
    if (!ctx || typeof ctx.waitUntil !== "function") return;
    const flightKey = "swr:" + key;
    if (__kvInflight.has(flightKey)) return;
    ctx.waitUntil(
      singleFlight(flightKey, async () => {
        let data = null;
        try {
          data = await fetcher();
        } catch {
          data = null;
        }
        if (data && (data.__error || data.__cooling != null)) data = null;
        const down = kvIsDown();
        if (!__isErrorPayload(data)) {
          await writeFresh(data, {
            memOnlyOverride: memOnly || down,
            prevHint: staleRaw,
          });
        }
      }),
    );
  }
  if (memFreshMs > 0 && !bypass) {
    const fresh = __kvMemStale.get(key);
    if (
      fresh &&
      fresh.data !== undefined &&
      !__isErrorPayload(fresh.data) &&
      Date.now() - (fresh.ts || 0) < memFreshMs
    ) {
      if (kvStat) kvStat.dedup++;
      markSource(true, { _ts: fresh._ts });
      return unwrap ? fresh.data : { data: fresh.data };
    }
  }
  const memoHit = memoGet(memoMap, key);
  const mem = memoHit ? memoHit.payload : undefined;
  if (mem !== undefined) {
    if (mem === KV_MISS) {
      const lg = await tryLastGood();
      if (lg.found) {
        kvRemember(key, {
          data: lg.val,
          _ts: (lg.raw && lg.raw._ts) || Date.now(),
        });
        kvMemStaleSet(key, lg.val, (lg.raw && lg.raw._ts) || undefined);
        markSource(true, lg.raw || null);
        return unwrap ? lg.val : { data: lg.val };
      }
      markSource(null, null);
      return null;
    }
    if (kvStat) kvStat.dedup++;
    if (revalidate && needRefresh(mem)) scheduleRefresh(mem);
    if (memoHit.live) markSource(false, null, 0);
    else markSource(true, mem);
    if (unwrap) return unwrapVal(mem);
    return mem;
  }
  return singleFlight(key, async () => {
    const cached = await kvGetJSON(env, key, memOnly, ctx);
    if (cached !== undefined && cached !== KV_MISS && cached !== KV_ERR) {
      if (!__isErrorPayload(unwrapVal(cached))) {
        kvMemStaleSet(
          key,
          unwrapVal(cached),
          (cached && cached._ts) || undefined,
        );
      }
      if (revalidate && needRefresh(cached)) {
        scheduleRefresh(cached);
      }
      if (memoMap) memoMap.set(key, { payload: cached, live: false });
      markSource(true, cached);
      if (unwrap) return unwrapVal(cached);
      return cached;
    }
    const kvBroken = cached === KV_ERR || cached === undefined;
    let data = null;
    let fetchFailed = false;
    try {
      data = await fetcher();
    } catch {
      data = null;
      fetchFailed = true;
    }
    if (data && (data.__error || data.__cooling != null)) {
      data = null;
      fetchFailed = true;
    }
    if (!__isErrorPayload(data)) {
      const liveAge = await writeFresh(data, {
        memOnlyOverride: memOnly || kvBroken,
        prevHint:
          cached !== undefined && cached !== KV_MISS && cached !== KV_ERR
            ? cached
            : null,
      });
      markSource(false, null, liveAge);
      return unwrap ? data : { data };
    }
    const fb = await fallbackChain(cached === KV_MISS);
    if (fb.found) return unwrap ? fb.val : { data: fb.val };
    const coolingNow = userKey ? isTraktRateLimited(userKey) : false;
    if (!fetchFailed && !coolingNow && !memOnly && missTtl >= KV_MIN_PUT_TTL) {
      // User-state or long miss: write KV. Short static misses: memory only.
      const writeMissKv = isUserStateKey(key) || missTtl >= 900;
      if (writeMissKv) {
        kvPutJSON(
          env,
          ctx,
          key,
          { miss: 1, _ts: Date.now() },
          missTtl,
          false,
          false,
          MISS_STALE_RETENTION,
        );
      } else {
        if (memoMap) memoMap.set(key, { payload: KV_MISS, live: false });
        const stMiss = reqKvStat(ctx);
        if (stMiss) stMiss.skipMiss++;
      }
    }
    markSource(null, null);
    return null;
  });
}
const SW_JS_CONTENT = String.raw`const VERSION = "v${APP_VERSION}";
const RUNTIME_CACHE = "trakt-static-" + VERSION;
const NAV_CACHE = "trakt-nav-" + VERSION;
const IMG_CACHE = "trakt-img-" + VERSION;
const IMG_MAX_ENTRIES = 260;
const NAV_TIMEOUT = 2000;
const LAUNCH_REFRESH_GAP = 20000;
var __launchRefreshAt = 0;
self.addEventListener("install", function () {
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    (async function () {
      var keys = await caches.keys();
      await Promise.all(
        keys
          .filter(function (k) {
            return k !== RUNTIME_CACHE && k !== NAV_CACHE && k !== IMG_CACHE;
          })
          .map(function (k) {
            return caches.delete(k);
          }),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;
  if (req.mode === "navigate") {
    event.respondWith(
      new URL(req.url).pathname === "/"
        ? navigateLaunchSwr(req, event)
        : navigateNetworkFirst(req),
    );
    return;
  }
  if (url.pathname.indexOf("/api/") === 0) return;
  if (url.pathname.indexOf("/auth/") === 0) return;
  if (
    url.pathname === "/img" ||
    /\.(?:png|jpg|jpeg|svg|webp|ico)$/i.test(url.pathname)
  ) {
    event.respondWith(imageCacheFirst(req, event));
    return;
  }
  if (url.pathname === "/app.css" || url.pathname === "/app.js") {
    event.respondWith(networkFirstAsset(req, event));
    return;
  }
  if (
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/favicon.ico" ||
    url.pathname.indexOf("/assets/") === 0 ||
    /\.(?:woff2?|css|js)$/i.test(url.pathname)
  ) {
    event.respondWith(staleWhileRevalidate(req, event));
  }
});
var __cachePs = {};
function navCacheValid(r){ try{return !!r && r.headers.get("X-App-Version") === VERSION;}catch(e){return false;} }
function getCache(name) {
  if (!__cachePs[name]) __cachePs[name] = caches.open(name);
  return __cachePs[name];
}
async function navigateLaunchSwr(req, event) {
  var cache = await getCache(NAV_CACHE);
  var cached = await cache.match(req);
  if (navCacheValid(cached)) {
    var now = Date.now();
    if (!__launchRefreshAt || now - __launchRefreshAt > LAUNCH_REFRESH_GAP) {
      __launchRefreshAt = now;
      var bg = fetch(req)
        .then(function (r) {
          if (r && r.ok) return cache.put(req, r.clone());
        })
        .catch(function () {});
      if (event && typeof event.waitUntil === "function") {
        try {
          event.waitUntil(bg);
        } catch (e) {}
      }
    }
    return cached;
  }
  var r = await fetch(req);
  if (r && r.ok) cache.put(req, r.clone()).catch(function () {});
  return r;
}
async function navigateNetworkFirst(req) {
  var ctrl = new AbortController();
  var timer = setTimeout(function () {
    ctrl.abort();
  }, NAV_TIMEOUT);
  try {
    return await fetch(req, { signal: ctrl.signal });
  } catch (e) {
    try {
      var cache = await getCache(NAV_CACHE);
      var cached = await cache.match(req);
      if (navCacheValid(cached)) return cached;
      if (req.url !== self.location.origin + '/') {
        var rootCached = await cache.match(self.location.origin + '/');
        if (navCacheValid(rootCached)) return rootCached;
      }
    } catch (_) {}
     return new Response(
     '<!DOCTYPE html><html><head><meta charset="utf-8">' +
     '<meta name="viewport" content="width=device-width,initial-scale=1">' +
     '<meta http-equiv="refresh" content="3">' +
     '<meta name="theme-color" content="#050505">' +
     '<title>正在连接…</title>' +
     '<style>html,body{margin:0;height:100%;background:#050505;color:#a8b2c4;' +
     'font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;' +
     'display:flex;align-items:center;justify-content:center}' +
     '.box{display:flex;flex-direction:column;align-items:center;gap:18px;' +
     'text-align:center;padding:24px}' +
     '.spinner{width:36px;height:36px;border:3px solid rgba(255,255,255,.08);' +
     'border-top-color:#a78bfa;border-radius:50%;animation:spin .8s linear infinite}' +
     '@keyframes spin{to{transform:rotate(360deg)}}' +
     '.msg{font-size:.92rem;color:#a8b2c4;letter-spacing:.3px}' +
     '.sub{font-size:.75rem;color:#6b7383;margin-top:-6px}' +
     '</style></head><body><div class="box">' +
     '<div class="spinner"></div>' +
     '<div class="msg">网络较慢，正在重新连接…</div>' +
     '<div class="sub">如果一直卡在这里，请检查网络后刷新</div>' +
     '</div></body></html>',
  {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  },
);
  } finally {
    clearTimeout(timer);
  }
}
async function networkFirstAsset(req, event) {
  var cache = await getCache(RUNTIME_CACHE);
  try {
    var r = await fetch(req, { cache: "no-cache" });
    if (r && r.ok) {
      cache
        .put(req, r.clone())
        .catch(function () {});
      return r;
    }
  } catch (e) {}
  try {
    var cached = await cache.match(req);
    if (cached) return cached;
  } catch (e) {}
  return new Response("", { status: 504 });
}
async function staleWhileRevalidate(req, event) {
  var cacheP = getCache(RUNTIME_CACHE);
  var networkP = fetch(req).then(function (r) {
    if (r && r.ok && r.type !== "opaque") {
      cacheP
        .then(function (c) {
          return c.put(req, r.clone());
        })
        .catch(function () {});
    }
    return r;
  });
  if (event && typeof event.waitUntil === "function") {
    try {
      event.waitUntil(networkP.catch(function () {}));
    } catch (e) {}
  } else {
    networkP.catch(function () {});
  }
  var cached = await cacheP
    .then(function (c) {
      return c.match(req);
    })
    .catch(function () {
      return undefined;
    });
  return cached || networkP;
}
async function imageCacheFirst(req, event) {
  var cache = await getCache(IMG_CACHE);
  var cached = await cache.match(req).catch(function () {
    return undefined;
  });
  if (cached) return cached;
  var r = await fetch(req);
  if (r && r.ok && r.type !== "opaque") {
    var putP = cache
      .put(req, r.clone())
      .then(function () {
        return trimCache(cache, IMG_MAX_ENTRIES);
      })
      .catch(function () {});
    if (event && typeof event.waitUntil === "function") {
      try {
        event.waitUntil(putP);
      } catch (e) {}
    }
  }
  return r;
}
async function trimCache(cache, maxEntries) {
  try {
    var keys = await cache.keys();
    var overflow = keys.length - maxEntries;
    if (overflow <= 0) return;
    for (var i = 0; i < overflow; i++) await cache.delete(keys[i]);
  } catch (e) {}
}`;
async function handleFetch(request, env, ctx) {
    setRequestPlayerFromRequest(request);
    const url = new URL(request.url),
      path = url.pathname;
    if (path === "/" || path === "") return handleSplash();
    await initEnvRuntime(env);
    if (
      request.method === "POST" &&
      (path.startsWith("/api/") ||
        path === "/auth/poll" ||
        path === "/auth/logout")
    ) {
      const blocked = sameOriginGuard(request);
      if (blocked) return blocked;
    }
    if (path.startsWith("/assets/")) return handleAsset(path, ctx);
    if (path === "/app.css") return handleAppCss(request);
    if (path === "/app.js") return handleAppJs(request);
    if (path === "/favicon.ico") return Response.redirect(FAVICON_URL.split("?")[0], 302);
    if (path === "/apple-touch-icon.png" || path === "/apple-touch-icon-precomposed.png")
      return Response.redirect("/assets/icon-180.png", 302);
    if (path === "/avatar") return handleAvatar(request, ctx);
    if (path === "/img") return handleImg(request, ctx);
    if (path === "/logo") return handleLogo(request, ctx);
    if (path === "/manifest.webmanifest") return handleManifest();
    if (path === "/sw.js") return handleServiceWorker();
    if (path === "/auth/device") return handleDevice(request, env, ctx);
    if (path === "/auth/poll" && request.method === "POST")
      return handlePoll(request, env, ctx);
    if (path === "/auth/logout" && request.method === "POST")
      return handleLogout(request, env, ctx);
    if (path === "/api/more") return handleMore(request, env, ctx);
    if (path === "/api/progress") return handleProgress(request, env, ctx);
    if (path === "/api/season") return handleSeason(request, env, ctx);
    if (path === "/api/detail") return handleApiDetail(request, env, ctx);
    if (path === "/api/detail-extras")
      return handleDetailExtras(request, env, ctx);
    if (path === "/api/person") return handlePerson(request, env, ctx);
    if (path === "/api/enrich" && request.method === "POST") {
      const A = await authed(request, env, ctx);
      if (!A.ok) return A.response;
      if (!allowEnrich(request)) {
        return Response.json(
          { error: "请求过于频繁，请稍后再试" },
          { status: 429, headers: { "Retry-After": "60" } },
        );
      }
      return handleEnrich(request, env, ctx);
    }
    if (path === "/api/search") return handleSearch(request, env, ctx);
    if (path === "/api/trending") return handleTrending(request, env, ctx);
    if (path === "/api/upcoming") return handleUpcoming(request, env, ctx);
    if (path === "/api/reco") return handleReco(request, env, ctx);
    if (path === "/api/douban-list") return handleDoubanList(request, env, ctx);
    if (path === "/api/theater-list")
      return handleTheaterList(request, env, ctx);
    if (path === "/api/guduo-list") return handleGuduoList(request, env, ctx);
    if (path === "/api/qq-teaser-list")
      return handleQqTeaserList(request, env, ctx);
    if (path === "/api/platform-list")
      return handlePlatformList(request, env, ctx);
    if (path === "/api/watchlist/add" && request.method === "POST")
      return handleWatchlistAdd(request, env, ctx);
    if (path === "/api/watchlist/remove" && request.method === "POST")
      return handleWatchlistRemove(request, env, ctx);
    if (path === "/api/mark-watched" && request.method === "POST")
      return handleMarkWatched(request, env, ctx);
    if (path === "/api/unmark-watched" && request.method === "POST")
      return handleUnmarkWatched(request, env, ctx);
    if (path === "/api/mark-season-watched" && request.method === "POST")
      return handleMarkSeasonWatched(request, env, ctx);
    if (path === "/api/drop-show" && request.method === "POST")
      return handleDropShow(request, env, ctx);
    if (path === "/api/hide-continue" && request.method === "POST")
      return handleHideContinue(request, env, ctx);
    if (path === "/api/show-calendar")
      return handleShowCalendar(request, env, ctx);
    if (path === "/api/watch-diag") return handleWatchDiag(request, env, ctx);
    if (path === "/api/home-data") return handleHomeData(request, env, ctx);
    if (path === "/api/autosync" && (request.method === "GET" || request.method === "POST"))
      return handleAutoSync(request, env, ctx);
    if (path === "/api/activity-sig")
      return handleActivitySig(request, env, ctx);
    if (path === "/api/summary") return handleSummary(request, env, ctx);
    if (path === "/api/app-version") return handleAppVersion();
    if (path === "/api/auth-status") return handleAuthStatus(request);
    if (path === "/login") return handleLogin(request, env, ctx);
    if (path === "/home") return handleHome(request, env, ctx);
    return handleHome(request, env, ctx);
}
async function runAutosyncScheduled(env, ctx) {
  const started = Date.now();
  await initEnvRuntime(env);
  const users = await listAutoSyncUsers(env, ctx);
  if (!users.length) return;
  let ok = 0,
    skipped = 0,
    failed = 0;
  for (let i = 0; i < users.length; i += AUTOSYNC_BATCH) {
    if (i > 0) await sleep(1500 + Math.floor(Math.random() * 2500)); 
    const batch = users.slice(i, i + AUTOSYNC_BATCH);
    const settled = await Promise.all(
      batch.map((rec, idx) =>
        (async () => {
          if (idx > 0) await sleep(idx * 300 + Math.floor(Math.random() * 400)); 
          const r = await refreshWatchDataForUser(env, ctx, rec);
          if (r && r.skipped) return "skip";
          return !!(r && r.ok);
        })().catch(() => false),
      ),
    );
    for (const s of settled) {
      if (s === "skip") skipped++;
      else s ? ok++ : failed++;
    }
  }
  try {
    if (env && env.TMDB_CACHE && typeof env.TMDB_CACHE.put === "function") {
      await env.TMDB_CACHE.put(
        "sys:autosync:lastRun",
        JSON.stringify({
          ts: Date.now(),
          users: users.length,
          ok,
          skipped,
          failed,
          ms: Date.now() - started,
        }),
        { expirationTtl: 86400 * 14 },
      );
    }
  } catch {}
}
export default {
  async fetch(request, env, ctx) {
    try {
      return await handleFetch(request, env, ctx);
    } finally {
      flushKvStats(request, env, ctx);
    }
  },
  async scheduled(controller, env, ctx) {
    const task = runAutosyncScheduled(env, ctx);
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
    else await task;
  },
};
const LOGO_PROXY_HOST_RE = /^https:\/\/picui\.ogmua\.cn/;
const LOGO_CACHE_TTL = 60 * 86400;
const LOGO_GH_BASE =
  "https://raw.githubusercontent.com/SunMoonWithYou/minetrakt/main/img/";
const LOGO_GH_FILES = {
  Netflix: "Netflix.webp",
  "Disney+": "Disney+.webp",
  "HBO Max": "HBO Max.webp",
  "Apple TV+": "Apple TV+.webp",
  "Prime Video": "Prime Video.webp",
  哔哩哔哩: "哔哩哔哩.webp",
  爱奇艺: "爱奇艺.webp",
  腾讯视频: "腾讯视频.webp",
  优酷: "优酷.webp",
  芒果TV: "芒果TV.webp",
  X剧场: "X.png",
  迷雾剧场: "Fog.png",
  白夜剧场: "BaiYe.png",
  正午阳光: "ZhengWu.png",
  大家剧场: "DaJia.png",
  微尘剧场: "WeiChen.png",
  恋恋剧场: "LianLian.png",
  生花剧场: "ShengHua.png",
  板凳单元: "BanDeng.png",
  小逗剧场: "XiaoDou.png",
  十分剧场: "ShiFen.png",
  横屏短剧: "DuanJu.png",
  萤火单元: "YingHuo.png",
  悬疑剧: "Xuanyi.png",
};
const LOGO_ASSETS = {
};
function __b64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
function logoAssetResponse(label) {
  const asset = LOGO_ASSETS[String(label || "").trim()];
  if (!asset || !asset.b64) return null;
  return new Response(__b64ToBytes(asset.b64), {
    headers: {
      "Content-Type": asset.mime || "image/webp",
      "Cache-Control": "public, max-age=604800",
    },
  });
}
function logoFallback(label) {
  let text = String(label || "")
    .replace(/[<>&"]/g, "")
    .trim()
    .slice(0, 6);
  if (!text) text = "TV";
  const fs =
    text.length <= 2 ? 9 : text.length === 3 ? 8 : text.length === 4 ? 6.5 : 5.5;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 24">' +
    '<rect width="48" height="24" rx="4" fill="rgba(127,127,127,0.15)"/>' +
    '<text x="24" y="' +
    (16 - (9 - fs) * 0.5) +
    '" font-size="' +
    fs +
    '" text-anchor="middle" fill="rgba(127,127,127,0.6)" font-family="sans-serif">' +
    text +
    "</text></svg>";
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=300",
    },
  });
}
async function fetchLogoImage(target, ctx) {
  if (!target) return null;
  try {
    const cacheKey = new Request(target, { method: "GET" });
    const cache = caches.default;
    let resp = await cache.match(cacheKey);
    if (resp) return resp;
    const headers = {
      "User-Agent": traktAuthUa(),
      Accept:
        "image/avif,image/webp,image/apng,image/svg+xml,image*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      Referer: "https://github.com/",
      "Sec-Fetch-Dest": "image",
      "Sec-Fetch-Mode": "no-cors",
      "Sec-Fetch-Site": "cross-site",
    };
    for (let i = 0; i < 2 && !resp; i++) {
      try {
        const upstream = await fetch(target, {
          headers,
          redirect: "follow",
        });
        if (
          upstream.ok &&
          (upstream.headers.get("Content-Type") || "").startsWith("image/")
        ) {
          resp = new Response(upstream.body, upstream);
          resp.headers.delete("content-encoding");
          resp.headers.delete("content-length");
          resp.headers.set(
            "Cache-Control",
            `public, max-age=${LOGO_CACHE_TTL}`,
          );
          if (ctx && typeof ctx.waitUntil === "function")
            ctx.waitUntil(cache.put(cacheKey, resp.clone()).catch(() => {}));
          return resp;
        } else if (i === 0) {
          await new Promise((r) => setTimeout(r, 400));
        }
      } catch {}
    }
  } catch {}
  return null;
}
function logoGithubUrl(label) {
  const name = String(label || "").trim();
  const file = LOGO_GH_FILES[name];
  if (!file) return "";
  return LOGO_GH_BASE + encodeURIComponent(file).replace(/%2F/gi, "/");
}
async function handleLogo(request, ctx) {
  const url = new URL(request.url);
  const target = url.searchParams.get("u") || "";
  const label = url.searchParams.get("t") || "";
  if (target && !LOGO_PROXY_HOST_RE.test(target))
    return new Response("bad url", { status: 400 });
  let resp = null;
  if (target) resp = await fetchLogoImage(target, ctx);
  if (!resp) {
    const gh = logoGithubUrl(label);
    if (gh) resp = await fetchLogoImage(gh, ctx);
  }
  if (!resp) resp = logoAssetResponse(label);
  if (!resp) resp = logoFallback(label);
  return resp;
}
async function proxyImage(request, ctx, cfg) {
  const raw = new URL(request.url).searchParams.get("u") || "";
  let target;
  try {
    target = new URL(raw);
  } catch {
    return new Response("bad url", { status: 400 });
  }
  if (
    target.protocol !== "https:" ||
    target.hostname !== cfg.host ||
    !target.pathname.startsWith(cfg.pathPrefix)
  )
    return new Response("forbidden", { status: 403 });
  let cache = null;
  try {
    cache = caches.default;
  } catch {}
  const cacheKey = new Request(target.toString(), { method: "GET" });
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    } catch {}
  }
  let r;
  try {
    r = await fetch(target.toString(), { headers: cfg.fetchHeaders() });
  } catch {
    return new Response("bad gateway", { status: 502 });
  }
  if (!r.ok)
    return new Response("not found", { status: cfg.notFoundStatus(r.status) });
  const resp = new Response(r.body, {
    status: 200,
    headers: {
      "Content-Type": r.headers.get("Content-Type") || "image/jpeg",
      ...cfg.responseHeaders,
    },
  });
  if (cache && ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(cache.put(cacheKey, resp.clone()).catch(() => {}));
  }
  return resp;
}
async function handleAvatar(request, ctx) {
  return proxyImage(request, ctx, {
    host: "media.trakt.tv",
    pathPrefix: "/images/users/",
    fetchHeaders: () => ({
      "User-Agent": traktAuthUa(),
      Referer: "https://trakt.tv/",
    }),
    notFoundStatus: () => 404,
    responseHeaders: {
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}
function tmdbProxyUrl(u) {
  if (u && typeof u === "string" && u.startsWith("https://image.tmdb.org/"))
    return "/img?u=" + encodeURIComponent(u);
  return u;
}
async function handleImg(request, ctx) {
  return proxyImage(request, ctx, {
    host: "image.tmdb.org",
    pathPrefix: "/t/p/",
    fetchHeaders: () => ({ "User-Agent": traktAuthUa() }),
    notFoundStatus: (status) => (status === 404 ? 404 : 502),
    responseHeaders: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
async function handleAsset(path, ctx) {
  const entry = ASSET_ORIGINS[path];
  if (!entry) return new Response("Not Found", { status: 404 });
  const [origin, type] = entry;
  const cache = caches.default;
  const cacheKey = new Request(origin, { method: "GET" });
  let r = await cache.match(cacheKey);
  if (r) return r;
  try {
    const upstream = await fetchT(origin, {}, 6000);
    if (!upstream.ok) return new Response("", { status: 502 });
    r = new Response(upstream.body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
      },
    });
    if (ctx && typeof ctx.waitUntil === "function")
      ctx.waitUntil(cache.put(cacheKey, r.clone()));
    return r;
  } catch {
    return new Response("", { status: 502 });
  }
}
function immutableAssetResponse(request, etag, cacheHeaders, bodyOrFn, bodyHeaders = {}) {
  if (request && request.headers.get("If-None-Match") === etag) {
    return new Response(null, { status: 304, headers: cacheHeaders });
  }
  const body = typeof bodyOrFn === "function" ? bodyOrFn() : bodyOrFn;
  return new Response(body, { headers: { ...cacheHeaders, ...bodyHeaders } });
}
let __clientScriptsCache = null;
function getClientSideScriptsCached() {
  if (__clientScriptsCache == null) __clientScriptsCache = getClientSideScripts();
  return __clientScriptsCache;
}
let __appJsVerMemo = null;
function appJsVer() {
  if (__appJsVerMemo) return __appJsVerMemo;
  let h = 5381;
  try {
    const body = getClientSideScriptsCached();
    for (let i = 0; i < body.length; i++) {
      h = ((h << 5) + h + body.charCodeAt(i)) | 0;
    }
  } catch {
    h = 0;
  }
  __appJsVerMemo = `${APP_VERSION}.${(h >>> 0).toString(36)}`;
  return __appJsVerMemo;
}
function handleAppCss(request) {
  const etag = `"css-v${APP_CSS_VERSION}"`;
  return immutableAssetResponse(
    request,
    etag,
    {
      "Content-Type": "text/css; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      ETag: etag,
    },
    pageStyles,
  );
}
function handleAppJs(request) {
  const etag = `"js-v${appJsVer()}"`;
  return immutableAssetResponse(
    request,
    etag,
    {
      "Cache-Control": "public, max-age=0, must-revalidate",
      ETag: etag,
    },
    getClientSideScriptsCached,
    { "Content-Type": "application/javascript; charset=utf-8" },
  );
}
function handleManifest() {
  return new Response(
    JSON.stringify({
      name: APP_NAME,
      short_name: APP_NAME,
      description: "首页 · 待看列表 · 追剧日历 · 观看记录",
      start_url: "/",
      scope: "/",
      display: "standalone",
      orientation: "portrait",
      background_color: THEME_COLOR,
      theme_color: THEME_COLOR,
      lang: "zh-CN",
      icons: [
        { src: ICON_192, sizes: "192x192", type: "image/png", purpose: "any" },
        { src: ICON_512, sizes: "512x512", type: "image/png", purpose: "any" },
        {
          src: ICON_512,
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    }),
    {
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
      },
    },
  );
}
function handleAppVersion() {
  return new Response(
    JSON.stringify({ js: appJsVer(), css: APP_CSS_VERSION }),
    {
      headers: {
        "Content-Type": CT_JSON,
        "Cache-Control": CC_NO_STORE,
      },
    },
  );
}
function handleServiceWorker() {
  return new Response(SW_JS_CONTENT, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
async function requireAuth(request, env, ctx) {
  const cookieAuth = readAuth(request);
  if (!cookieAuth) return { ok: false };
  const ck = cookieAuth.__ck || { ver: 1, payload: null, sig: null };
  if (ck.ver === 2) {
    if (cookieSigHex(ck.payload) !== ck.sig) return { ok: false };
  }
  const auth = await refreshIfNeeded(cookieAuth, env, ctx);
  if (!auth) return { ok: false };
  return {
    ok: true,
    auth,
    headers: makeTraktHeaders(env, auth),
    needsCookieUpdate:
      ck.ver === 1 ||
      auth.access_token !== cookieAuth.access_token ||
      auth.trakt_id !== (cookieAuth.trakt_id || null),
  };
}
async function authed(
  request,
  env,
  ctx,
  { html: wantHtml = false, strict = false } = {},
) {
  const a = await requireAuth(request, env, ctx);
  if (!a.ok) {
    return {
      ok: false,
      response: wantHtml ? unauthorizedHtml() : unauthorizedJson(),
    };
  }
  const userKey = await getStableUserId(a.auth, a.headers, env, ctx, {
    strict,
  });
  if (strict && !userKey) {
    const limited = isTraktRateLimited(
      a.auth.refresh_token
        ? String(a.auth.refresh_token)
        : String(a.auth.access_token),
    );
    const msg = limited
      ? "Trakt 官方限流，请稍后再试（无需反复操作）"
      : "登录信息已失效，请重新登录";
    return {
      ok: false,
      response: wantHtml
        ? new Response(msg, {
            status: 401,
            headers: { "Set-Cookie": clearCookieHeader() },
          })
        : Response.json(
            { error: msg, relogin: true, cooling: limited ? 30 : 0 },
            {
              status: 401,
              headers: { "Set-Cookie": clearCookieHeader() },
            },
          ),
    };
  }
  return {
    ok: true,
    auth: a.auth,
    headers: a.headers,
    needsCookieUpdate: a.needsCookieUpdate,
    userKey,
  };
}
function humanizeApiError(codeOrMsg, extra) {
  const s = String(codeOrMsg || "").trim();
  const cooling = extra && extra.cooling != null ? Number(extra.cooling) : null;
  const map = {
    unauthorized: "登录已过期，请重新登录",
    "bad body": "请求数据格式有误，请重试",
    "bad params": "参数有误，请检查后重试",
    "bad id": "无效的条目，请刷新页面后再试",
    empty: "暂时没有数据",
    failed: "操作失败，请稍后重试",
    "no tmdb key": "服务配置不完整，暂无法搜索",
    not_found_on_trakt:
      "Trakt 上暂时没有对应条目，可能是新片或中文内容尚未同步",
    "budget exceeded":
      "请求过于频繁，已主动限速，稍等片刻即可（当前显示缓存，并非 Trakt 限流）",
    "rate limited": "Trakt 限流冷却中，请稍后再试（当前显示缓存）",
  };
  if (map[s]) return map[s];
  if (/budget/i.test(s)) {
    return "请求过于频繁，已主动限速，稍等片刻即可（当前显示缓存，并非 Trakt 限流）";
  }
  if (/Cloudflare|cf-mitigated|error code:\s*1015/i.test(s)) {
    return rateLimitMessage("cloudflare", cooling);
  }
  if (/^429|rate\s*limit|限流|过于频繁/i.test(s)) {
    const src = extra && extra.source === "cloudflare" ? "cloudflare" : "trakt";
    return rateLimitMessage(src, cooling);
  }
  if (/^HTTP\s*401/i.test(s)) return "登录已过期，请重新登录";
  if (/^HTTP\s*403/i.test(s)) return "没有权限执行此操作";
  if (/^HTTP\s*404/i.test(s)) return "未找到对应内容";
  if (/^HTTP\s*429/i.test(s)) {
    const src = extra && extra.source === "cloudflare" ? "cloudflare" : "trakt";
    return rateLimitMessage(src, cooling);
  }
  if (/^HTTP\s*5\d{2}/i.test(s))
    return "Trakt 服务暂时不可用（5xx），请稍后重试（当前可能显示缓存）";
  if (/network|fetch|abort|timeout|网络/i.test(s))
    return "网络连接失败，请检查网络后重试";
  if (/[\u4e00-\u9fff]/.test(s) && s.length > 4) return s;
  return s || "操作失败，请稍后重试";
}
function unauthorizedJson() {
  return apiError("unauthorized", {
    status: 401,
    code: "unauthorized",
    headers: { "Set-Cookie": clearCookieHeader() },
  });
}
function unauthorizedHtml() {
  return new Response(humanizeApiError("unauthorized"), {
    status: 401,
    headers: { "Set-Cookie": clearCookieHeader() },
  });
}
function authJson(auth, needsCookieUpdate, data, status = 200) {
  const headers = { "Content-Type": CT_JSON, "Cache-Control": CC_NO_STORE };
  if (needsCookieUpdate && auth)
    headers["Set-Cookie"] = buildCookie(auth, auth.trakt_id);
  if (data && typeof data === "object") {
    const hasErr = data.error != null && data.error !== "";
    if (hasErr) {
      data = {
        ...data,
        ok: false,
        error: humanizeApiError(data.error, {
          cooling: data.cooling,
          source: data.source,
        }),
      };
    } else if (data.ok === undefined && status < 400) {
      data = { ok: true, ...data };
    } else if (status >= 400 && data.ok === undefined) {
      data = { ok: false, ...data };
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}
function authResp(
  auth,
  needsCookieUpdate,
  body,
  { status = 200, contentType = "text/html; charset=utf-8", extra = {} } = {},
) {
  const h = {
    "Content-Type": contentType,
    "Cache-Control": CC_NO_STORE,
    ...extra,
  };
  if (needsCookieUpdate && auth)
    h["Set-Cookie"] = buildCookie(auth, auth.trakt_id);
  return new Response(body, { status, headers: h });
}
async function parseJsonBody(request) {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return {
      ok: false,
      error: authJson(null, false, { error: "bad body" }, 400),
    };
  }
}
async function traktSyncAction(
  request,
  env,
  ctx,
  {
    allowedTypes,
    idField = "id",
    buildPayload,
    endpoint,
    timeout = 10000,
    afterOk,
    okMessage,
  },
) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  await syncTraktCooldownFromKV(env, userKey, ctx);
  if (isTraktRateLimited(userKey)) {
    const cooling = traktRateLimitedRemaining(userKey);
    const source = traktRateLimitedSource(userKey);
    return authJson(
      auth,
      needsCookieUpdate,
      {
        error: rateLimitMessage(source, cooling),
        rateLimited: true,
        cooling,
        source,
      },
      429,
    );
  }
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.error;
  const body = parsed.body || {};
  const type = body.type,
    rawId = body[idField];
  if (!allowedTypes.includes(type) || rawId == null || rawId === "") {
    return authJson(auth, needsCookieUpdate, { error: "bad params" }, 400);
  }
  const traktId = Number(rawId);
  if (!Number.isFinite(traktId) || traktId <= 0) {
    return authJson(auth, needsCookieUpdate, { error: "bad id" }, 400);
  }
  const payload = buildPayload(type, traktId, body);
  if (!payload)
    return authJson(auth, needsCookieUpdate, { error: "bad params" }, 400);
  let r;
  try {
    r = await fetchT(
      `${TRAKT_API}${endpoint}`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      },
      timeout,
      userKey,
    );
  } catch {
    return authJson(
      auth,
      needsCookieUpdate,
      { error: "请求 Trakt 失败，请稍后重试" },
      502,
    );
  }
  if (!r.ok) {
    const text = await r.text().catch(() => "");
    const payload = { error: "HTTP " + r.status, detail: text };
    if (r.status === 429) {
      const info = classifyRateLimit(r, text);
      let uk = null;
      try {
        uk = await getStableUserId(auth, headers, env, ctx).catch(() => null);
      } catch {}
      const cooling = Math.ceil(
        markTraktRateLimited(
          info.waitMs,
          uk || auth.refresh_token || auth.access_token,
        ) / 1000,
      );
      payload.cooling = cooling;
      payload.source = info.source;
      payload.ratelimit = info.ratelimit;
      payload.cfMitigated = info.cfMitigated;
      payload.error = rateLimitMessage(info.source, cooling);
    }
    return authJson(auth, needsCookieUpdate, payload, r.status);
  }
  if (typeof afterOk === "function")
    await afterOk(auth, headers, env, ctx, body);
  const result = await r.json().catch(() => null);
  const okBody = { ok: true, result };
  if (okMessage)
    okBody.message =
      typeof okMessage === "function"
        ? okMessage(type, body, result)
        : okMessage;
  return authJson(auth, needsCookieUpdate, okBody);
}
/** Headers for auth.trakt.tv device OAuth (no bearer yet) */
function authJsonHeaders() {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "User-Agent": appUserAgent(),
  };
}
async function handleDevice(request, env, ctx) {
  const ip = clientIp(request);
  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  if (force) await clearAuthCooldown(ip, ctx);
  const cd = await authCooldownRemaining(ip);
  if (cd > 0 && !force) {
    return apiError(`授权接口冷却中，请 ${cd} 秒后再试（或点强制重试）`, {
      status: 429,
      code: "auth_cooldown",
      rateLimited: true,
      retryAfter: cd,
      extra: { canForce: true },
    });
  }
  if (!env.TRAKT_CLIENT_ID) {
    return apiError("服务器未配置 TRAKT_CLIENT_ID", {
      status: 500,
      code: "missing_client_id",
      hint: "请在 Cloudflare Worker 环境变量中设置 Trakt 应用 Client ID",
    });
  }
  const codeVerifier = randomString(64),
    codeChallenge = await pkceChallenge(codeVerifier);
  let res;
  try {
    res = await fetchT(
      `${TRAKT_AUTH}/oauth/device/code`,
      {
        method: "POST",
        headers: authJsonHeaders(),
        body: JSON.stringify({
          client_id: env.TRAKT_CLIENT_ID,
          code_challenge: codeChallenge,
          code_challenge_method: "S256",
        }),
      },
      15000,
    );
  } catch (e) {
    const msg = String((e && (e.name || e.message)) || e || "");
    const isAbort =
      /AbortError|aborted|The operation was aborted/i.test(msg) ||
      (e && e.name === "AbortError");
    const isRef = /ReferenceError/i.test(msg);
    return apiError(
      isAbort
        ? "连接 Trakt 授权服务超时，请稍后重试"
        : isRef
          ? "服务器内部错误，请稍后重试"
          : "网络请求失败，请稍后重试",
      {
        status: isRef ? 500 : 502,
        code: isAbort ? "auth_timeout" : isRef ? "server_error" : "network_error",
        hint: isAbort
          ? "Worker 访问 auth.trakt.tv 超时（15s）"
          : isRef
            ? msg.slice(0, 120)
            : "无法连接到 auth.trakt.tv（" + msg.slice(0, 80) + "）",
      },
    );
  }
  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 429) {
      const isCf = !!res.headers.get("cf-mitigated");
      const waitSec = authRateLimitWaitSec(res, {
        wafSec: 45,
        defaultSec: 15,
        maxSec: 90,
      });
      await markAuthCooldown(ip, waitSec, ctx);
      return apiError(
        isCf
          ? `被 Cloudflare 拦截，约 ${waitSec} 秒后可重试（可点强制重试）`
          : `Trakt 授权接口限流，请 ${waitSec} 秒后再获取设备码`,
        {
          status: 429,
          code: "rate_limited",
          rateLimited: true,
          retryAfter: waitSec,
          source: isCf ? "cloudflare" : "trakt",
          extra: { canForce: true },
        },
      );
    }
    if (res.status === 403) {
      return apiError("Trakt 拒绝了请求", {
        status: 502,
        code: "forbidden",
        hint: "TRAKT_CLIENT_ID 可能不正确",
      });
    }
    return apiError("Trakt 服务暂时不可用，请稍后重试", {
      status: 502,
      code: "trakt_unavailable",
      hint: res.status ? "HTTP " + res.status : null,
    });
  }
  const data = await res.json(),
    state = b64urlEncode(
      JSON.stringify({
        device_code: data.device_code,
        code_verifier: codeVerifier,
      }),
    );
  return apiOk({
    state,
    user_code: data.user_code,
    verification_url: ACTIVATE_URL,
    interval: data.interval,
    expires_in: data.expires_in,
  });
}
async function handlePoll(request, env, ctx) {
  const ip = clientIp(request);
  const cd = await authCooldownRemaining(ip);
  if (cd > 0) {
    return apiError("cooling", {
      status: 429,
      code: "auth_cooldown",
      rateLimited: true,
      retryAfter: cd,
      extra: { status: "rate_limited" },
    });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response("bad request", { status: 400 });
  }
  if (!body.state) return new Response("missing state", { status: 400 });
  let decoded;
  try {
    decoded = JSON.parse(b64urlDecode(body.state));
  } catch {
    return new Response("bad state", { status: 400 });
  }
  let res;
  try {
    res = await fetchT(
      `${TRAKT_AUTH}/oauth/device/token`,
      {
        method: "POST",
        headers: authJsonHeaders(),
        body: JSON.stringify({
          code: decoded.device_code,
          client_id: env.TRAKT_CLIENT_ID,
          client_secret: env.TRAKT_CLIENT_SECRET || undefined,
          code_verifier: decoded.code_verifier,
        }),
      },
      10000,
    );
  } catch (e) {
    const msg = String((e && (e.name || e.message)) || e || "");
    const isAbort =
      /AbortError|aborted|The operation was aborted/i.test(msg) ||
      (e && e.name === "AbortError");
    return apiError(
      isAbort
        ? "连接 Trakt 授权服务超时，请稍后重试"
        : "网络请求失败，请稍后重试",
      {
        status: 502,
        code: isAbort ? "auth_timeout" : "network_error",
        extra: {
          status: "network_error",
          detail: String(e && e.message ? e.message : e).slice(0, 120),
        },
      },
    );
  }
  if (res.ok) {
    const data = await res.json();
    const auth = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + data.expires_in * 1000,
      code_verifier: decoded.code_verifier,
      trakt_id: null,
    };
    let traktId = null;
    let meStatus = 0;
    let meProfile = null;
    let meStats = null;
    try {
      const headers = makeTraktHeaders(env, auth);
      const [meRes, statsRes] = await Promise.all([
        fetchT(`${TRAKT_API}/users/me?extended=full`, { headers }, 8000),
        fetchT(`${TRAKT_API}/users/me/stats`, { headers }, 8000).catch(
          () => null,
        ),
      ]);
      meStatus = meRes.status;
      if (meRes.ok) {
        meProfile = await meRes.json();
        const ids = meProfile && meProfile.ids ? meProfile.ids : {};
        if (ids.trakt != null && ids.trakt !== "") traktId = String(ids.trakt);
        else if (ids.slug) traktId = "s:" + String(ids.slug);
      }
      if (statsRes && statsRes.ok) {
        try {
          meStats = await statsRes.json();
        } catch {
          meStats = null;
        }
      }
    } catch {}
    if (!traktId) {
      const limited = meStatus === 429;
      return Response.json(
        {
          ok: false,
          relogin: true,
          error: limited
            ? "Trakt 官方限流，暂时无法获取账号信息，请稍后再登录"
            : "无法获取账号信息，请重新登录",
        },
        { status: limited ? 429 : 502 },
      );
    }
    auth.trakt_id = traktId;
    const userKey = traktId;
    const rt = auth.refresh_token ? String(auth.refresh_token) : "";
    const at = auth.access_token ? String(auth.access_token) : "";
    const puts = [];
    const nowTs = Date.now();
    if (env && env.TMDB_CACHE) {
      if (rt)
        puts.push(
          env.TMDB_CACHE.put(
            CK.uidRt(rt.slice(0, 32)),
            JSON.stringify({ data: traktId, _ts: nowTs }),
            { expirationTtl: 60 * 60 * 24 * 90 },
          ).catch(() => {}),
        );
      if (at)
        puts.push(
          env.TMDB_CACHE.put(
            CK.uidAt(at.slice(0, 24)),
            JSON.stringify({ data: traktId, _ts: nowTs }),
            { expirationTtl: 60 * 60 * 24 * 90 },
          ).catch(() => {}),
        );
      if (meProfile) {
        puts.push(
          env.TMDB_CACHE.put(
            CK.profile(userKey),
            JSON.stringify({ data: meProfile, _ts: nowTs }),
            {
              expirationTtl:
                typeof PROFILE_KV_TTL === "number" ? PROFILE_KV_TTL : 86400,
            },
          ).catch(() => {}),
        );
        kvRemember(CK.profile(userKey), { data: meProfile, _ts: nowTs });
      }
      if (meStats) {
        puts.push(
          env.TMDB_CACHE.put(
            CK.stats(userKey),
            JSON.stringify({ data: meStats, _ts: nowTs }),
            {
              expirationTtl:
                typeof STATS_KV_TTL === "number" ? STATS_KV_TTL : 86400,
            },
          ).catch(() => {}),
        );
        kvRemember(CK.stats(userKey), { data: meStats, _ts: nowTs });
      }
      puts.push(
        writeSharedToken(env, ctx, traktId, {
          access_token: at,
          refresh_token: rt,
          expires_at: Number(auth.expires_at) || 0,
          trakt_id: traktId,
        }),
      );
    }
    if (rt) kvRemember(CK.uidRt(rt.slice(0, 32)), traktId);
    if (at) kvRemember(CK.uidAt(at.slice(0, 24)), traktId);
    if (ctx && typeof ctx.waitUntil === "function")
      ctx.waitUntil(Promise.all(puts));
    else Promise.all(puts).catch(() => {});
    const cookieHeaders = [buildCookie(auth, traktId)];
    try {
      const avatarUrl = pickAvatar(meProfile).url;
      const displayName =
        (meProfile && (meProfile.name || meProfile.username)) || "";
      if (displayName || avatarUrl)
        cookieHeaders.push(
          buildProfileCookie({ name: displayName, avatar: avatarUrl }),
        );
    } catch {}
    const headers = new Headers({ "Content-Type": "application/json" });
    for (const c of cookieHeaders) headers.append("Set-Cookie", c);
    return new Response(JSON.stringify({ ok: true, userKey }), {
      status: 200,
      headers,
    });
  }
  const rawText = await res.text();
  let err = "unknown";
  try {
    err = JSON.parse(rawText).error;
  } catch {}
  if (
    err === "authorization_pending" ||
    err === "slow_down" ||
    /pending|slow_down/i.test(String(err))
  ) {
    return Response.json({ status: err === "slow_down" ? "slow_down" : "authorization_pending" }, { status: 202 });
  }
  if (err === "access_denied") {
    return Response.json(
      { status: "denied", message: "你拒绝了授权，请重新登录" },
      { status: 403 },
    );
  }
  if (err === "expired_token" || err === "already_used") {
    return Response.json(
      { status: "expired", message: "授权码已过期，请重新获取" },
      { status: 410 },
    );
  }
  if (res.status === 429) {
    const isCf = !!res.headers.get("cf-mitigated");
    const waitSec = authRateLimitWaitSec(res, {
      wafSec: 30,
      defaultSec: 10,
      maxSec: 60,
    });
    await markAuthCooldown(ip, waitSec, ctx);
    return Response.json(
      {
        status: "rate_limited",
        message: isCf
          ? "授权轮询被 Cloudflare 拦截，稍后自动重试"
          : "Trakt 授权轮询被限流，稍后自动重试",
        retryAfter: waitSec,
        source: isCf ? "cloudflare" : "trakt",
      },
      { status: 429, headers: { "Retry-After": String(waitSec) } },
    );
  }
  return Response.json(
    {
      status: "error",
      message: "授权服务暂时不可用，请稍后重试",
      detail: err,
      http: res.status,
    },
    { status: 502 },
  );
}
async function handleLogout(request, env, ctx) {
  try {
    const cookieAuth = readAuth(request);
    if (cookieAuth && env) {
      const auth =
        (await refreshIfNeeded(cookieAuth, env, ctx).catch(() => null)) ||
        cookieAuth;
      const headers = makeTraktHeaders(env, auth);
      const userKey = await getStableUserId(auth, headers, env, ctx).catch(
        () => null,
      );
      if (userKey && userKey !== "anon" && env.TMDB_CACHE) {
        const fixedKeys = [
          CK.profile(userKey),
          CK.playback(userKey),
          CK.stats(userKey),
          CK.history(userKey, 1),
          CK.watchlistVersion(userKey),
          auth && auth.trakt_id
            ? TOKEN_SHARED_PREFIX + auth.trakt_id
            : null,
        ].filter(Boolean);
        const st = reqKvStat(ctx);
        if (st) st.del += fixedKeys.length;
        const p = Promise.all(
          fixedKeys.map((k) => env.TMDB_CACHE.delete(k).catch(() => {})),
        );
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
        else p.catch(() => {});
        bustHomeUserCaches(userKey, env, ctx);
      }
    }
  } catch {}
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": clearCookieHeader() },
  });
}
function buildCookie(auth, traktId) {
  const payload = {
    access_token: auth.access_token,
    refresh_token: auth.refresh_token,
    expires_at: auth.expires_at,
    code_verifier: auth.code_verifier,
    trakt_id: traktId
      ? String(traktId)
      : auth.trakt_id
        ? String(auth.trakt_id)
        : null,
  };
  const body = b64urlEncode(JSON.stringify(payload));
  const value = __cookieSecret
    ? `v2.${body}.${cookieSigHex(body)}`
    : body;
  return `${COOKIE_NAME}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${COOKIE_MAX_AGE}`;
}
function readAuth(request) {
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  if (!m) return null;
  try {
    let raw = m[1];
    let ver = 1;
    if (raw.startsWith("v2.")) {
      ver = 2;
      const parts = raw.split(".");
      if (parts.length !== 3) return null;
      raw = parts[1];
    }
    const auth = JSON.parse(b64urlDecode(raw));
    if (auth && !("trakt_id" in auth)) auth.trakt_id = null;
    if (auth) {
      Object.defineProperty(auth, "__ck", {
        value: { ver, payload: raw, sig: ver === 2 ? m[1].split(".")[2] : null },
        enumerable: false,
        configurable: true,
      });
    }
    return auth;
  } catch {
    return null;
  }
}
const TOKEN_EARLY_REFRESH_MS = 24 * 3600 * 1000;
const TOKEN_SHARED_PREFIX = "tk:u:";
async function readSharedToken(env, traktId, ctx) {
  if (!traktId || !env || !env.TMDB_CACHE || kvIsDown()) return null;
  const st = reqKvStat(ctx);
  try {
    const raw = await env.TMDB_CACHE.get(TOKEN_SHARED_PREFIX + traktId, {
      type: "json",
    });
    kvMarkUp();
    if (st) {
      st.read++;
      if (raw == null) st.miss++;
      else st.hit++;
    }
    if (!raw || raw.miss) return null;
    const v = raw.data !== undefined ? raw.data : raw;
    if (!v || !v.access_token) return null;
    return v;
  } catch {
    if (st) {
      st.read++;
      st.err++;
    }
    return null;
  }
}
async function writeSharedToken(env, ctx, traktId, t) {
  if (!traktId || !env || !env.TMDB_CACHE || kvIsDown()) return;
  try {
    const left = Math.ceil((Number(t.expires_at) - Date.now()) / 1000);
    if (!left || !Number.isFinite(left) || left < 120) return;
    const st = reqKvStat(ctx);
    if (st) st.write++;
    await env.TMDB_CACHE.put(
      TOKEN_SHARED_PREFIX + traktId,
      JSON.stringify({ data: t, _ts: Date.now() }),
      { expirationTtl: Math.min(left, 86400 * 30) },
    );
  } catch {}
}
async function refreshIfNeeded(auth, env, ctx) {
  if (!auth || !auth.access_token) return auth;
  const knownBad = tokenIsKnownBad(auth.access_token);
  if (!knownBad && Number(auth.expires_at) - Date.now() > TOKEN_EARLY_REFRESH_MS)
    return auth;
  const shared = await readSharedToken(env, auth.trakt_id, ctx);
  if (shared && Number(shared.expires_at) - Date.now() > 5 * 60_000) {
    __badTokens.delete(String(auth.access_token || "").slice(0, 24));
    return {
      ...auth,
      access_token: shared.access_token,
      refresh_token: shared.refresh_token || auth.refresh_token,
      expires_at: Number(shared.expires_at),
    };
  }
  if (!auth.refresh_token) return auth;
  const rk = String(auth.refresh_token).slice(0, 24);
  const inflight = __refreshInflight.get(rk);
  if (inflight) return await inflight.catch(() => auth);
  const task = (async () => {
    let res;
    try {
      res = await fetchT(
        `${TRAKT_AUTH}/oauth/token`,
        {
          method: "POST",
          headers: authJsonHeaders(),
          body: JSON.stringify({
            refresh_token: auth.refresh_token,
            client_id: env.TRAKT_CLIENT_ID,
            code_verifier: auth.code_verifier,
            grant_type: "refresh_token",
            redirect_uri: "urn:ietf:wg:oauth:2.0:oob",
          }),
        },
        10000,
      );
    } catch {
      return auth;
    }
    if (!res.ok) {
      if (res.status >= 400 && res.status < 500) {
        const again = await readSharedToken(env, auth.trakt_id, ctx);
        if (again && Number(again.expires_at) > Date.now() + 60_000) {
          __badTokens.delete(String(auth.access_token || "").slice(0, 24));
          return {
            ...auth,
            access_token: again.access_token,
            refresh_token: again.refresh_token || auth.refresh_token,
            expires_at: Number(again.expires_at),
          };
        }
        return null;
      }
      return auth;
    }
    const data = await res.json().catch(() => null);
    if (!data || !data.access_token) return auth;
    const next = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || auth.refresh_token,
      expires_at: Date.now() + (Number(data.expires_in) || 0) * 1000,
      code_verifier: auth.code_verifier,
      trakt_id: auth.trakt_id || null,
    };
    __badTokens.delete(String(auth.access_token || "").slice(0, 24));
    try {
      await writeSharedToken(env, ctx, auth.trakt_id, next);
    } catch {}
    return next;
  })();
  __refreshInflight.set(rk, task);
  try {
    return await task;
  } finally {
    __refreshInflight.delete(rk);
  }
}
const __refreshInflight = new Map();
const __badTokens = new Map();
const BAD_TOKEN_TTL_MS = 3600000;
function markTokenInvalid(headers) {
  try {
    const at = headers && headers.Authorization ? String(headers.Authorization) : "";
    const tok = at.replace(/^Bearer\s+/i, "").trim();
    if (!tok) return;
    __badTokens.set(tok.slice(0, 24), Date.now());
    if (__badTokens.size > 2000) {
      const now = Date.now();
      for (const [k, t] of __badTokens) {
        if (now - t > BAD_TOKEN_TTL_MS) __badTokens.delete(k);
      }
    }
  } catch {}
}
function tokenIsKnownBad(accessToken) {
  try {
    const tok = String(accessToken || "").trim();
    if (!tok) return false;
    const at = __badTokens.get(tok.slice(0, 24));
    return !!at && Date.now() - at < BAD_TOKEN_TTL_MS;
  } catch {
    return false;
  }
}
function makeTraktHeaders(env, auth) {
  const h = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "trakt-api-version": "2",
    "trakt-api-key": env.TRAKT_CLIENT_ID,
    "User-Agent": appUserAgent(),
  };
  if (auth && auth.access_token) {
    h.Authorization = `Bearer ${auth.access_token}`;
  }
  return h;
}
async function getStableUserId(
  auth,
  headers,
  env,
  ctx,
  { strict = false } = {},
) {
  if (!auth) return strict ? null : "anon";
  if (auth.trakt_id) return String(auth.trakt_id);
  const rt = auth.refresh_token ? String(auth.refresh_token) : "";
  const at = auth.access_token ? String(auth.access_token) : "";
  const memKey = rt ? CK.uidRt(rt.slice(0, 32)) : CK.uidAt(at.slice(0, 24));
  const memStale = kvMemStaleGet(memKey);
  if (memStale && memStale.data != null) {
    const uid0 = String(memStale.data);
    if (/^\d+$/.test(uid0) || uid0.startsWith("s:")) return uid0;
  }
  if (env && env.TMDB_CACHE) {
    const st = reqKvStat(ctx);
    try {
      const raw = await env.TMDB_CACHE.get(memKey, kvReadOpts(memKey, env));
      kvMarkUp();
      if (st) {
        st.read++;
        if (raw == null) st.miss++;
        else st.hit++;
      }
      if (raw != null) {
        const uid = String(
          typeof raw === "object" && raw.data != null ? raw.data : raw,
        );
        if (uid && uid !== "null" && uid !== "undefined") {
          kvRemember(memKey, uid);
          return uid;
        }
      }
    } catch (e) {
      kvMarkDown(e);
      if (st) {
        st.read++;
        st.err++;
      }
    }
  }
  if (isTraktRateLimited(rt || at)) {
    if (strict) return null;
  }
  if (traktBudgetCheck(rt || at || null) > 0 && !strict) {
    const stale = kvMemStaleGet(memKey);
    if (stale && stale.data) return String(stale.data);
    return rt ? "r" + rt.slice(0, 20) : at ? "a" + at.slice(0, 16) : "anon";
  }
  traktBudgetTake(rt || at || null);
  try {
    const r = await fetchT(`${TRAKT_API}/users/me`, { headers }, 8000);
    if (r.ok) {
      const me = await r.json();
      const ids = me && me.ids ? me.ids : {};
      let uid = null;
      if (ids.trakt != null && ids.trakt !== "") uid = String(ids.trakt);
      else if (ids.slug) uid = "s:" + String(ids.slug);
      if (uid) {
        kvRemember(memKey, uid);
        try {
          if (env && env.TMDB_CACHE && typeof env.TMDB_CACHE.put === "function") {
            const st = reqKvStat(ctx);
            if (st) st.write++;
            env.TMDB_CACHE.put(memKey, JSON.stringify(uid), {
              expirationTtl: 86400 * 30,
            }).catch(() => {});
          }
        } catch {}
        if (rt && memKey !== CK.uidRt(rt.slice(0, 32))) {
          try {
            if (env && env.TMDB_CACHE && typeof env.TMDB_CACHE.put === "function") {
              const st = reqKvStat(ctx);
              if (st) st.write++;
              env.TMDB_CACHE.put(CK.uidRt(rt.slice(0, 32)), JSON.stringify(uid), {
                expirationTtl: 86400 * 30,
              }).catch(() => {});
            }
          } catch {}
        }
        return uid;
      }
    } else if (r.status === 429) {
      consumeRetryAfter(r, rt || at);
      if (strict) return null;
    } else if (r.status === 401 || r.status === 403) {
      markTokenInvalid(headers);
      if (strict) return null;
    }
  } catch {
  } finally {
    traktBudgetRelease();
  }
  if (strict) return null;
  const userId = rt
    ? "r" + rt.slice(0, 20)
    : at
      ? "a" + at.slice(0, 16)
      : "anon";
  kvRemember(memKey, userId);
  return userId;
}
function rememberTraktUserId(auth, traktId) {
  if (!auth || !traktId) return;
  const id = String(traktId);
  const rt = auth.refresh_token ? String(auth.refresh_token) : "";
  const at = auth.access_token ? String(auth.access_token) : "";
  if (rt) kvRemember(CK.uidRt(rt.slice(0, 32)), id);
  if (at) kvRemember(CK.uidAt(at.slice(0, 24)), id);
}
function clearCookieHeader() {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}
function readProfileHint(request) {
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${PROFILE_COOKIE}=([^;]+)`));
  if (!m) return null;
  try {
    return JSON.parse(b64urlDecode(m[1]));
  } catch {
    return null;
  }
}
function pickAvatar(profile) {
  const out = { url: "", alts: [] };
  if (!profile || typeof profile !== "object") return out;
  const collect = (a) => {
    if (!a) return;
    if (typeof a === "string") {
      if (!out.url) out.url = a;
      out.alts.push(a);
      return;
    }
    if (typeof a === "object") {
      const full = a.full || "",
        med = a.medium || "",
        th = a.thumb || "";
      if (!out.url) out.url = full || med || th || "";
      if (med) out.alts.push(med);
      if (th) out.alts.push(th);
    }
  };
  collect(profile.images && profile.images.avatar);
  collect(profile.avatar);
  const seen = new Set();
  out.alts = out.alts.filter((u) => {
    if (!u || u === out.url || seen.has(u)) return false;
    seen.add(u);
    return true;
  });
  return out;
}
function buildProfileCookie(profile) {
  const data = { name: profile.name || profile.username || "", username: profile.username || "", avatar: profile.avatar || "" };
  return `${PROFILE_COOKIE}=${b64urlEncode(JSON.stringify(data))}; Secure; SameSite=Lax; Path=/; Max-Age=${COOKIE_MAX_AGE}`;
}
async function getWatchlistVersion(env, ctx, userKey) {
  if (!userKey) return "0";
  const key = CK.watchlistVersion(userKey);
  const memStale = kvMemStaleGet(key);
  if (memStale && memStale.data != null) {
    const mv = String(memStale.data);
    const memTtl = mv && mv !== "0" ? 60000 : 30000;
    if (Date.now() - (memStale.ts || 0) < memTtl) return mv || "0";
  }
  if (!env || !env.TMDB_CACHE || kvIsDown()) return "0";
  const st = reqKvStat(ctx);
  try {
    const raw = await env.TMDB_CACHE.get(key, kvReadOpts(key, env));
    kvMarkUp();
    if (st) {
      st.read++;
      if (raw == null) st.miss++;
      else st.hit++;
    }
    if (raw == null) {
      kvMemStaleSet(key, "0");
      return "0";
    }
    const v = String(
      typeof raw === "object" && raw.data != null ? raw.data : raw,
    );
    return v || "0";
  } catch (e) {
    kvMarkDown(e);
    if (st) {
      st.read++;
      st.err++;
    }
    return "0";
  }
}
function invalidateWatchlistCache(env, ctx, userKey) {
  if (env && env.TMDB_CACHE && userKey) {
    const verKey = CK.watchlistVersion(userKey);
    const bump = (async () => {
      let cur = 0;
      const st = reqKvStat(ctx);
      if (!kvIsDown()) {
        try {
          const raw = await env.TMDB_CACHE.get(verKey, { type: "json" });
          kvMarkUp();
          if (st) {
            st.read++;
            if (raw == null) st.miss++;
            else st.hit++;
          }
          if (raw != null) {
            const n =
              typeof raw === "object" && raw.data != null
                ? Number(raw.data)
                : Number(raw);
            if (Number.isFinite(n)) cur = n;
          }
        } catch (e) {
          kvMarkDown(e);
          if (st) {
            st.read++;
            st.err++;
          }
        }
      }
      const next = String(Math.max(cur + 1, Date.now()));
      const payload = { data: next, _ts: Date.now(), _ttl: 86400 * 30 };
      kvRemember(verKey, payload);
      if (!kvIsDown()) {
        try {
          if (st) st.write++;
          await env.TMDB_CACHE.put(verKey, JSON.stringify(payload), {
            expirationTtl: 86400 * 30,
          });
          kvMarkUp();
        } catch (e) {
          kvMarkDown(e);
        }
      }
    })();
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(bump);
    return bump;
  }
  return Promise.resolve();
}
function progressDirtyKey(userKey, showId) {
  return showId ? `tpred:${userKey}:${showId}` : CK.progressDirty(userKey);
}
function markProgressDirty(env, ctx, userKey, showId) {
  if (!userKey || !env || !env.TMDB_CACHE || (showId !== undefined && !showId))
    return Promise.resolve();
  const key = progressDirtyKey(userKey, showId);
  __kvMemStale.delete(key);
  const st = reqKvStat(ctx);
  if (st) st.write++;
  const p = env.TMDB_CACHE.put(
    key,
    JSON.stringify({ data: Date.now(), _ts: Date.now() }),
    { expirationTtl: 86400 },
  ).catch(() => {});
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
  return p;
}
async function progressDirtyAt(env, userKey, showId, ctx) {
  if (
    !userKey ||
    (showId !== undefined && !showId) ||
    !env ||
    !env.TMDB_CACHE ||
    kvIsDown()
  )
    return 0;
  const st = reqKvStat(ctx);
  try {
    const raw = await env.TMDB_CACHE.get(progressDirtyKey(userKey, showId), {
      type: "json",
    });
    kvMarkUp();
    if (st) {
      st.read++;
      if (raw == null) st.miss++;
      else st.hit++;
    }
    if (!raw || raw.miss) return 0;
    const v = raw.data !== undefined ? raw.data : raw;
    return Number(v) || 0;
  } catch {
    if (st) {
      st.read++;
      st.err++;
    }
    return 0;
  }
}
function clearProgressDirty(env, ctx, userKey, showId) {
  if (!userKey || (showId !== undefined && !showId) || !env || !env.TMDB_CACHE)
    return;
  const key = progressDirtyKey(userKey, showId);
  __kvMemStale.delete(key);
  const st = reqKvStat(ctx);
  if (st) st.del++;
  const p = env.TMDB_CACHE.delete(key).catch(() => {});
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
}
function userCacheKeys(userKey) {
  return {
    exact: [
      CK.playback(userKey),
      CK.stats(userKey),
      CK.history(userKey, 1),
      CK.lastGood.playback(userKey),
      CK.lastGood.history(userKey, 1),
      CK.pbImages(userKey),
      CK.watchedEpisodes(userKey),
      CK.watchedShows(userKey),
      CK.cwHide(userKey),
      CK.playbackList(userKey),
      CK.syncState(userKey),
      `act:${userKey}`,
      `pbi:${userKey}`,
    ],
    prefix: [
      `hist:${userKey}:`,
      `more:hist:${userKey}:`,
      `more:pb:v6:${userKey}:`,
      `lg:hist:${userKey}:`,
      `sum2:${userKey}:`,
      `sum3:${userKey}:`,
      `tpr:${userKey}:`,
      `tmh:${userKey}:`,
      `spb:${userKey}:`,
      `we:v2:${userKey}`,
      `cwh:${userKey}`,
      `prof:${userKey}:`,
      `cal:${userKey}:`,
    ],
  };
}
function bustHomeUserCaches(userKey, env, ctx) {
  if (!userKey) return Promise.resolve();
  try {
    if (ctx && ctx.__mtMemo) ctx.__mtMemo.clear();
  } catch {}
  const sumPrefix = `sum2:${userKey}:`;
  const sum3Prefix = `sum3:${userKey}:`;
  const statsKey = CK.stats(userKey);
  for (const k of [...__summaryMem.keys()]) {
    if (k.startsWith(sumPrefix) || k.startsWith(sum3Prefix) || k === statsKey)
      __summaryMem.delete(k);
  }
  const { exact, prefix } = userCacheKeys(userKey);
  const exact2 = [...exact, userStateCacheKey(userKey)];
  for (const k of [...__kvLastPut.keys()]) {
    if (exact2.includes(k) || prefix.some((p) => k.startsWith(p))) {
      __kvLastPut.delete(k);
    }
  }
  for (const k of exact2) {
    __kvLastPut.delete(k);
    __kvLastPut.delete("lgput:" + k);
  }
  for (const k of [...__kvInflight.keys()]) {
    if (typeof k !== "string") continue;
    const bases = [k];
    if (k.startsWith("swr:")) bases.push(k.slice(4));
    if (k.startsWith("force:")) bases.push(k.slice(6).replace(/:\d+$/, ""));
    if (
      bases.some(
        (b) => exact2.includes(b) || prefix.some((p) => b.startsWith(p)),
      )
    ) {
      __kvInflight.delete(k);
    }
  }
  if (env && env.TMDB_CACHE) {
    const hardKeys = [
      CK.playback(userKey),
      CK.watchedMovies(userKey),
      CK.history(userKey, 1),
      CK.history(userKey, 2),
      CK.history(userKey, 3),
      CK.stats(userKey),
      CK.watchedShows(userKey),
      CK.syncState(userKey),
      `act:${userKey}`,
    ];
    const p = safeDeleteKvKeys(env, ctx, hardKeys);
    markProgressDirty(env, ctx, userKey);
    const extra = (async () => {
      try {
        if (!env.TMDB_CACHE || typeof env.TMDB_CACHE.list !== "function") return;
        const prefixes = [
          `more:hist:${userKey}:`,
          `more:pb:v6:${userKey}:`,
          `hist:${userKey}:`,
          `sum3:${userKey}:`,
        ];
        const toDel = [];
        for (const prefix of prefixes) {
          let cursor;
          do {
            const page = await env.TMDB_CACHE.list({
              prefix,
              cursor,
              limit: 100,
            });
            for (const k of page.keys || []) {
              if (k && k.name) toDel.push(k.name);
            }
            cursor = page.list_complete ? null : page.cursor;
          } while (cursor);
        }
        if (toDel.length) await safeDeleteKvKeys(env, ctx, toDel);
      } catch {}
    })();
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(extra);
    return Promise.all([p, extra]);
  }
  return Promise.resolve();
}
async function runLimited(taskFns, concurrency = 2, delayMs = 150) {
  let idx = 0;
  async function worker() {
    while (idx < taskFns.length) {
      const myIdx = idx++;
      try {
        await taskFns[myIdx]();
      } catch (e) {}
      if (idx < taskFns.length) await sleep(delayMs);
    }
  }
  const workers = [];
  const n = Math.min(concurrency, taskFns.length);
  for (let i = 0; i < n; i++) workers.push(worker());
  await Promise.all(workers);
}
async function tmdbGet(url) {
  try {
    const r = await fetchT(url, {}, 8000);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}
function tmdbUrl(path, env, extra = {}) {
  const sep = path.includes("?") ? "&" : "?";
  const q = new URLSearchParams({
    language: "zh-CN",
    api_key: env.TMDB_API_KEY,
    ...extra,
  });
  return `${TMDB_API}${path}${sep}${q}`;
}
const TMDB_MEM_TTL_MS = 1800000;
const TMDB_MEM_MAX = 1500;
const __tmdbDetailMem = new Map();
async function tmdbDetailCached(path, env, ctx, ttl = TMDB_KV_TTL) {
  if (!env.TMDB_API_KEY) return null;
  const now = Date.now();
  const hit = __tmdbDetailMem.get(path);
  if (hit && now - hit.at < TMDB_MEM_TTL_MS) {
    const st = reqKvStat(ctx);
    if (st) st.dedup++;
    return hit.v;
  }
  const data = await cachedJSON(
    env,
    ctx,
    CK.tmdb(path),
    () => tmdbGet(tmdbUrl(path, env)),
    {
      ttl,
      missTtl: MISS_KV_TTL,
      swr: Math.min(86400, Math.floor(ttl * 0.25)),
      jitter: 200,
    },
  );
  if (data && typeof data === "object" && !__isErrorPayload(data)) {
    __tmdbDetailMem.set(path, { v: data, at: Date.now() });
    if (__tmdbDetailMem.size > TMDB_MEM_MAX) {
      let drop = 300;
      for (const k of __tmdbDetailMem.keys()) {
        if (drop-- <= 0) break;
        __tmdbDetailMem.delete(k);
      }
    }
  }
  return data;
}
function tmdbPoster(path, size = "w780") {
  return path ? `${TMDB_IMG}/${size}${path}` : null;
}
async function tmdbSeasonStillMap(tmdbId, season, env, ctx) {
  if (!env || !env.TMDB_API_KEY) return null;
  const sid = Number(tmdbId),
    sn = Number(season);
  if (!Number.isFinite(sid) || sid <= 0) return null;
  if (!Number.isFinite(sn) || sn < 0) return null;
  const data = await tmdbDetailCached(
    `/tv/${sid}/season/${sn}`,
    env,
    ctx,
    TMDB_KV_TTL,
  );
  if (!data || !Array.isArray(data.episodes)) return null;
  const map = new Map();
  for (const ep of data.episodes) {
    if (ep && ep.episode_number != null && ep.still_path) {
      map.set(Number(ep.episode_number), tmdbPoster(ep.still_path, "w342"));
    }
  }
  return map;
}
async function tmdbEpisodeZhMap(tmdbId, season, env, ctx) {
  if (!env || !env.TMDB_API_KEY) return null;
  const sid = Number(tmdbId),
    sn = Number(season);
  if (!Number.isFinite(sid) || sid <= 0) return null;
  if (!Number.isFinite(sn) || sn < 0) return null;
  const data = await tmdbDetailCached(
    `/tv/${sid}/season/${sn}`,
    env,
    ctx,
    TMDB_KV_TTL,
  );
  if (!data || !Array.isArray(data.episodes)) return null;
  const map = new Map();
  for (const ep of data.episodes) {
    if (ep && ep.episode_number != null && ep.name) {
      const n = Number(ep.episode_number);
      if (Number.isFinite(n)) map.set(n, String(ep.name).trim());
    }
  }
  return map.size ? map : null;
}
async function attachEpisodeZhTitles(list, env, ctx, maxFetch = 40) {
  if (!env || !env.TMDB_API_KEY || !Array.isArray(list) || !list.length)
    return list;
  const limit = Math.max(0, Number(maxFetch) || 0);
  const groups = new Map();
  const targets = [];
  for (const item of list) {
    if (!item || !item.episode) continue;
    const show = item.show || (item.episode.show || null);
    const tmdbId =
      (show && show.ids && show.ids.tmdb) ||
      (item.episode.ids && item.episode.ids.tmdb) ||
      null;
    const ep = item.episode;
    const season =
      ep.season != null ? ep.season : ep.season_number != null ? ep.season_number : null;
    const number =
      ep.number != null
        ? ep.number
        : ep.episode_number != null
          ? ep.episode_number
          : null;
    if (!tmdbId || season == null || number == null) continue;
    if (ep.__zhTitle) continue;
    const key = tmdbId + ":" + season;
    if (!groups.has(key))
      groups.set(key, { tmdbId, season: Number(season), eps: [] });
    groups.get(key).eps.push({ item, ep, number: Number(number) });
  }
  let groupKeys = [...groups.keys()];
  if (limit > 0 && groupKeys.length > limit) groupKeys = groupKeys.slice(0, limit);
  if (!groupKeys.length) return list;
  await Promise.all(
    groupKeys.map(async (key) => {
      const g = groups.get(key);
      try {
        const map = await tmdbEpisodeZhMap(g.tmdbId, g.season, env, ctx);
        if (!map) return;
        for (const { item, ep, number } of g.eps) {
          const zh = map.get(number);
          if (zh) {
            ep.__zhTitle = zh;
            item.__zhTitle = zh;
          }
        }
      } catch (_) {}
    }),
  );
  return list;
}
async function tmdbEpisodeStill(tmdbId, season, episode, env, ctx) {
  if (!env || !env.TMDB_API_KEY) return null;
  const sid = Number(tmdbId),
    sn = Number(season),
    en = Number(episode);
  if (!Number.isFinite(sid) || sid <= 0) return null;
  if (!Number.isFinite(sn) || sn < 0) return null;
  if (!Number.isFinite(en) || en <= 0) return null;
  const map = await tmdbSeasonStillMap(sid, sn, env, ctx);
  if (map && map.has(en)) return map.get(en);
  const data = await tmdbDetailCached(
    `/tv/${sid}/season/${sn}/episode/${en}`,
    env,
    ctx,
    TMDB_KV_TTL,
  );
  if (data && data.still_path) return tmdbPoster(data.still_path, "w342");
  return null;
}
async function tmdbShowBackdrop(tmdbId, env, ctx, kind) {
  if (!env || !env.TMDB_API_KEY) return null;
  const sid = Number(tmdbId);
  if (!Number.isFinite(sid) || sid <= 0) return null;
  const primary = kind === "movie" ? "movie" : "tv";
  const other = primary === "movie" ? "tv" : "movie";
  const data = await tmdbDetailCached(
    `/${primary}/${sid}`,
    env,
    ctx,
    86400 * 7,
  );
  if (data && data.backdrop_path) return tmdbPoster(data.backdrop_path, "w1280");
  const alt = await tmdbDetailCached(`/${other}/${sid}`, env, ctx, TMDB_KV_TTL);
  if (alt && alt.backdrop_path) return tmdbPoster(alt.backdrop_path, "w1280");
  return null;
}
async function tmdbZhTitle(kind, tmdbId, env, ctx) {
  if (!env || !env.TMDB_API_KEY || !tmdbId) return null;
  const path = kind === "movie" ? `/movie/${tmdbId}` : `/tv/${tmdbId}`;
  const data = await tmdbDetailCached(path, env, ctx, TMDB_KV_TTL);
  if (!data) return null;
  return (data.name || data.title || "").trim() || null;
}
const IMG_MAP_KV_TTL = 86400 * 30;
const IMG_MAP_MIN_PUT_INTERVAL_MS = 10 * 60 * 1000;
const IMG_MAP_MEM_TTL_MS = 60000;
const __IMG_MAP_LAST_PUT = new Map();
const __imgMapMem = new Map();
async function loadImageMap(env, key, ctx) {
  if (!key) return {};
  if (!env || !env.TMDB_CACHE || kvIsDown()) return {};
  const hit = __imgMapMem.get(key);
  if (hit && Date.now() - hit.at < IMG_MAP_MEM_TTL_MS) {
    const st = reqKvStat(ctx);
    if (st) st.dedup++;
    return hit.map;
  }
  const st = reqKvStat(ctx);
  try {
    const raw = await env.TMDB_CACHE.get(key, kvReadOpts(key, env));
    kvMarkUp();
    if (st) {
      st.read++;
      if (raw == null) st.miss++;
      else st.hit++;
    }
    const v = raw && raw.data !== undefined ? raw.data : raw;
    const out = v && typeof v === "object" && !Array.isArray(v) ? v : {};
    kvRemember(key, { data: out, _ts: (raw && raw._ts) || Date.now() });
    __imgMapMem.set(key, { map: out, at: Date.now() });
    if (__imgMapMem.size > 1200) {
      let drop = 200;
      for (const k of __imgMapMem.keys()) {
        if (drop-- <= 0) break;
        __imgMapMem.delete(k);
      }
    }
    return out;
  } catch (e) {
    kvMarkDown(e);
    if (st) {
      st.read++;
      st.err++;
    }
    const out = {};
    kvRemember(key, { data: out, _ts: Date.now() });
    return out;
  }
}
function saveImageMap(env, ctx, key, map) {
  if (!key || !map || typeof map !== "object") return;
  const ks = Object.keys(map);
  if (ks.length > 400) {
    for (let i = 0; i < ks.length - 400; i++) delete map[ks[i]];
  }
  const now = Date.now();
  const payload = { data: map, _ts: now, _ttl: IMG_MAP_KV_TTL };
  kvRemember(key, payload);
  __imgMapMem.set(key, { map, at: now });
  if (!env || !env.TMDB_CACHE || kvIsDown()) return;
  const last = __IMG_MAP_LAST_PUT.get(key) || 0;
  if (last && now - last < IMG_MAP_MIN_PUT_INTERVAL_MS) return;
  __IMG_MAP_LAST_PUT.set(key, now);
  if (__IMG_MAP_LAST_PUT.size > 1000) {
    const it = __IMG_MAP_LAST_PUT.keys();
    for (let i = 0; i < 200; i++) {
      const k = it.next().value;
      if (k) __IMG_MAP_LAST_PUT.delete(k);
    }
  }
  const st = reqKvStat(ctx);
  if (st) st.write++;
  const p = env.TMDB_CACHE.put(key, JSON.stringify(payload), {
    expirationTtl: Math.min(86400 * 30, IMG_MAP_KV_TTL + KV_STALE_RETENTION),
  })
    .then(() => kvMarkUp())
    .catch((e) => {
      kvMarkDown(e);
    });
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
  else p.catch(() => {});
}
function pbImageKey(entry) {
  if (!entry) return null;
  if (entry.movie && entry.movie.ids && entry.movie.ids.trakt != null)
    return "m:" + entry.movie.ids.trakt;
  const show = entry.show;
  if (!show || !show.ids || show.ids.trakt == null) return null;
  const ep =
    entry.episode || (entry.progress && entry.progress.next_episode) || null;
  const s = ep ? (ep.season != null ? ep.season : ep.season_number) : "";
  const n = ep ? (ep.number != null ? ep.number : ep.episode_number) : "";
  return "s:" + show.ids.trakt + ":" + s + ":" + n;
}
function applyPbImage(j, imgMap) {
  const rec = j.k ? imgMap[j.k] : null;
  if (!rec) return false;
  if (rec.s) {
    j.entry.__stillUrl = rec.s;
    if (j.ep) j.ep.__stillUrl = rec.s;
  }
  if (rec.b) j.entry.__backdropUrl = rec.b;
  if (rec.t) j.entry.__zhTitle = rec.t;
  if (rec.e && j.ep) j.ep.__zhTitle = rec.e;
  j.entry.__tmdbId = j.tmdbId;
  if (j.ep) j.ep.__tmdbId = j.tmdbId;
  if (
    j.kind === "tv" &&
    j.ep &&
    j.season != null &&
    j.number != null &&
    !rec.e
  )
    return false;
  return true;
}
const CW_UPCOMING_WINDOW_MS = 8 * 3600 * 1000;
const CW_AIRING_WINDOW_MS = 2 * 3600 * 1000;
const CW_AIRED_WINDOW_MS = 72 * 3600 * 1000;
const CW_LOCAL_EXTRA_CAP = 8;
function isLocalAirEntry(entry) {
  return !!(entry && (entry.__localUpcoming || entry.__localAired));
}
function entryProgressPercent(entry) {
  if (!entry) return null;
  if (typeof entry.progress === "number") return entry.progress;
  if (entry.progress && typeof entry.progress.percent === "number")
    return entry.progress.percent;
  return null;
}
function targetEpisodeOf(entry) {
  if (!entry) return null;
  const pr = entry.progress;
  if (pr && typeof pr === "object" && pr.next_episode)
    return pr.next_episode;
  if (entry.episode && typeof entry.episode === "object") return entry.episode;
  if (pr && typeof pr === "object" && pr.last_episode) return pr.last_episode;
  return null;
}
function isUnairedTarget(entry) {
  if (!entry || isLocalAirEntry(entry)) return false;
  const ep = targetEpisodeOf(entry);
  if (!ep) return false;
  const fa = Date.parse(ep.first_aired || ep.aired_at || "");
  if (!Number.isFinite(fa) || fa <= 0) return false;
  return fa > Date.now();
}
const STALE_PAUSE_GRACE_MS = 30 * 60 * 1000;
function isStalePause(entry, watchedSet) {
  if (!entry || !entry.paused_at || isLocalAirEntry(entry)) return false;
  const showLastMap = watchedSet && watchedSet.__showLastAt;
  if (
    !showLastMap ||
    !entry.show ||
    !entry.show.ids ||
    entry.show.ids.trakt == null
  )
    return false;
  const sid = Number(entry.show.ids.trakt);
  const lastMs = Number(showLastMap[sid] || showLastMap[String(sid)] || 0);
  const pausedMs = Date.parse(entry.paused_at);
  if (!Number.isFinite(pausedMs)) return false;
  const dataTs = Number(watchedSet.__dataTs) || 0;
  if (dataTs && pausedMs > dataTs) return false;
  return lastMs > 0 && pausedMs + STALE_PAUSE_GRACE_MS < lastMs;
}
function residualPlaybackVerdict(entry, watchedSet) {
  if (!entry || !watchedSet) return "unsure";
  if (!entry.episode || !entry.episode.ids || entry.episode.ids.trakt == null)
    return "unsure";
  try {
    const epId = Number(entry.episode.ids.trakt);
    const sid =
      entry.show && entry.show.ids && entry.show.ids.trakt != null
        ? entry.show.ids.trakt
        : null;
    const byShow = watchedSet.__byShow;
    const showLastAt = watchedSet.__showLastAt;
    const sKey = sid != null ? String(sid) : null;
    const lastAt =
      sKey && showLastAt ? Number(showLastAt[sid] || showLastAt[sKey]) : NaN;
    const pausedMs = Date.parse(
      entry.paused_at ||
        entry.last_watched_at ||
        (entry.progress && entry.progress.last_watched_at) ||
        "",
    );
    const isFreshRewatch =
      Number.isFinite(lastAt) && lastAt > 0 &&
      Number.isFinite(pausedMs) && pausedMs > lastAt;
    if (!isFreshRewatch) {
      if (typeof watchedSet.has === "function" && watchedSet.has(epId))
        return "drop";
      if (sKey != null) {
        if (byShow && typeof byShow === "object" && byShow[sKey]) {
          const seasons = byShow[sKey];
          let maxS = -1, maxE = -1;
          for (const sk of Object.keys(seasons)) {
            const sn = Number(sk);
            const eps = seasons[sk];
            if (!Number.isFinite(sn) || !eps || typeof eps !== "object") continue;
            for (const ek of Object.keys(eps)) {
              const en = Number(ek);
              if (!Number.isFinite(en)) continue;
              if (sn > maxS || (sn === maxS && en > maxE)) {
                maxS = sn; maxE = en;
              }
            }
          }
          const sn = Number(
            entry.episode.season != null
              ? entry.episode.season
              : entry.episode.season_number,
          );
          const en = Number(
            entry.episode.number != null
              ? entry.episode.number
              : entry.episode.episode_number,
          );
          if (Number.isFinite(sn) && Number.isFinite(en) && maxS >= 0) {
            if (sn < maxS || (sn === maxS && en <= maxE)) return "drop";
          }
        }
        const fa = Date.parse(
          (entry.episode.first_aired || entry.episode.aired_at) ||
            entry.paused_at ||
            "",
        );
        if (
          Number.isFinite(lastAt) && lastAt > 0 &&
          Number.isFinite(fa) && fa <= lastAt
        )
          return "drop";
      }
    }
  } catch {}
  const p = entryProgressPercent(entry);
  if (typeof p === "number" && p > 0 && p < 95) return "keep";
  if (typeof p !== "number" || p <= 0) return "drop";
  return "drop";
}
function filterContinueEntries(list, watchedSet) {
  if (!Array.isArray(list)) return [];
  if (!watchedSet) return list.filter(Boolean);
  return list.filter((e) => {
    if (!e) return false;
    if (isLocalAirEntry(e)) return true;
    if (e.episode && e.episode.ids && e.episode.ids.trakt != null) {
      const verdict = residualPlaybackVerdict(e, watchedSet);
      if (verdict === "drop") return false;
      if (verdict === "keep") return true;
    }
    if (isStalePause(e, watchedSet)) return false;
    return true;
  });
}
function bumpShowLastAt(map, sid, atMs) {
  if (sid == null || !Number.isFinite(atMs)) return;
  const k = Number(sid);
  if (!map[k] || atMs > map[k]) map[k] = atMs;
}
function mergeContinueLists(
  playbackList,
  upNextList,
  limit = 20,
  droppedIds = null,
  watchedEpIds = null,
  hideMap = null,
  localAiredList = null,
  watchedMovieIds = null,
) {
  const seen = new Map();
  const out = [];
  const movieWatched =
    watchedMovieIds instanceof Set
      ? watchedMovieIds
      : watchedMovieIds
        ? new Set([...watchedMovieIds].map(Number))
        : null;
  const dropped =
    droppedIds instanceof Set
      ? droppedIds
      : droppedIds
        ? new Set([...droppedIds].map(Number))
        : null;
  const watched =
    watchedEpIds instanceof Set
      ? watchedEpIds
      : watchedEpIds
        ? new Set([...watchedEpIds].map(Number))
        : null;
  const autoUnhide = new Set();
  const autoUndrop = new Set();
  function keyOf(entry) {
    if (!entry) return null;
    if (entry.movie && entry.movie.ids && entry.movie.ids.trakt != null)
      return "m:" + entry.movie.ids.trakt;
    const show = entry.show;
    if (!show || !show.ids || show.ids.trakt == null) return null;
    return "s:" + show.ids.trakt;
  }
  function entryTime(entry) {
    if (!entry) return 0;
    if (entry.__localUpcoming || entry.__localAired) {
      return Date.parse(entry.__firstAired || entry.paused_at || "") || 0;
    }
    const t =
      entry.paused_at ||
      entry.last_watched_at ||
      (entry.progress && entry.progress.last_watched_at) ||
      "";
    return Date.parse(t) || 0;
  }
  function showIdOf(entry) {
    if (!entry) return null;
    const show = entry.show;
    const movie = entry.movie;
    const id =
      (show && show.ids && show.ids.trakt) ||
      (movie && movie.ids && movie.ids.trakt);
    return id == null ? null : Number(id);
  }
  function isDropped(entry) {
    if (!dropped || !dropped.size) return false;
    const id = showIdOf(entry);
    return id != null && dropped.has(Number(id));
  }
  function isRevivedAfterDrop(entry) {
    const id = showIdOf(entry);
    if (id == null) return false;
    const atMap = dropped && dropped.__at;
    if (!atMap || typeof atMap !== "object") return false;
    const atMs = Number(atMap[String(id)] || atMap[id] || 0);
    if (!Number.isFinite(atMs) || atMs <= 0) return false;
    const raw =
      (entry && entry.paused_at) ||
      (entry && entry.last_watched_at) ||
      (entry && entry.progress && entry.progress.last_watched_at) ||
      "";
    const at = Date.parse(raw);
    return Number.isFinite(at) && at > atMs;
  }
  function isFinishedPlayback(entry) {
    if (!entry) return false;
    const p = entry.progress;
    if (typeof p === "number" && p >= 95) return true;
    return false;
  }
  function isCaughtUp(entry) {
    if (!entry || !entry.progress || typeof entry.progress !== "object")
      return false;
    const completed = Number(entry.progress.completed);
    const aired = Number(entry.progress.aired);
    if (!Number.isFinite(completed) || !Number.isFinite(aired) || aired <= 0)
      return false;
    return completed >= aired;
  }
  const skipStats = {
    error: 0,
    dropped: 0,
    hidden: 0,
    finished: 0,
    caughtUp: 0,
    notStarted: 0,
    watched: 0,
    stale: 0,
    unaired: 0,
  };
  function markSkip(why) {
    skipStats[why] = (skipStats[why] || 0) + 1;
    return true;
  }
  function hasFreshPlayback(entry) {
    if (!entry || entry.__localUpcoming || entry.__localAired) return false;
    if (typeof entry.progress === "number" && entry.paused_at) {
      const ms = Date.parse(entry.paused_at);
      return Number.isFinite(ms) && ms > 0;
    }
    if (entry.last_watched_at || (entry.progress && entry.progress.last_watched_at)) {
      return true;
    }
    return false;
  }
  function shouldSkip(entry) {
    if (!entry || entry.__error) return markSkip("error");
    if (isUnairedTarget(entry)) return markSkip("unaired");
    const isOfficialPlayback =
      typeof entry.progress === "number" && !!entry.paused_at && !entry.__localUpcoming && !entry.__localAired;
    if (isOfficialPlayback) {
      if (isDropped(entry)) {
        if (isRevivedAfterDrop(entry)) {
          const sid = showIdOf(entry);
          if (sid != null) autoUndrop.add(sid);
        } else {
          return markSkip("dropped");
        }
      }
      if (hideMap && isCwHiddenEntry(entry, hideMap)) return markSkip("hidden");
      if (watched && !isLocalAirEntry(entry)) {
        const verdict = residualPlaybackVerdict(entry, watched);
        if (verdict === "drop") return markSkip("watched");
      }
      return false;
    }
    if (isDropped(entry)) {
      if (isRevivedAfterDrop(entry)) {
        const sid = showIdOf(entry);
        if (sid != null) autoUndrop.add(sid);
      } else {
        return markSkip("dropped");
      }
    }
    if (
      movieWatched &&
      entry.movie &&
      entry.movie.ids &&
      entry.movie.ids.trakt != null &&
      movieWatched.has(Number(entry.movie.ids.trakt))
    )
      return markSkip("watched");
    if (hideMap && isCwHiddenEntry(entry, hideMap)) return markSkip("hidden");
    if (hideMap) {
      const show = entry && entry.show;
      const sid = show && show.ids && show.ids.trakt;
      if (sid != null) {
        const h = hideMap[String(sid)] || hideMap[sid];
        if (h && !isCwHiddenEntry(entry, hideMap)) {
          autoUnhide.add(Number(sid));
        }
      }
    }
    if (typeof entry.progress === "number" && isFinishedPlayback(entry))
      return markSkip("finished");
    if (entry.progress && typeof entry.progress === "object") {
      if (isCaughtUp(entry)) return markSkip("caughtUp");
      const completed = Number(entry.progress.completed);
      const aired = Number(entry.progress.aired);
      const hasAiredEpisodes = Number.isFinite(aired) && aired > 0;
      if (
        !hasAiredEpisodes &&
        (!Number.isFinite(completed) || completed <= 0)
      ) {
        return markSkip("notStarted");
      }
    }
    if (
      !isLocalAirEntry(entry) &&
      watched &&
      entry.episode &&
      entry.episode.ids &&
      entry.episode.ids.trakt
    ) {
      const verdict = residualPlaybackVerdict(entry, watched);
      if (verdict === "drop") return markSkip("watched");
    }
    if (isStalePause(entry, watched)) return markSkip("stale");
    return false;
  }
  function pushList(list) {
    if (!Array.isArray(list)) return;
    for (const entry of list) {
      if (shouldSkip(entry)) continue;
      if (entry && entry.__isRewatch) delete entry.__isRewatch;
      const k = keyOf(entry);
      if (k) {
        if (seen.has(k)) {
          const idx = seen.get(k);
          const oldEntry = out[idx];
          const newIsLocal = !!(
            entry && (entry.__localUpcoming || entry.__localAired)
          );
          const oldIsLocal = !!(
            oldEntry && (oldEntry.__localUpcoming || oldEntry.__localAired)
          );
          if (newIsLocal && !oldIsLocal) continue;
          if (entryTime(entry) > entryTime(out[idx])) {
            out[idx] = entry;
          }
          continue;
        }
        seen.set(k, out.length);
      }
      out.push(entry);
    }
  }
  pushList(playbackList);
  pushList(localAiredList);
  pushList(upNextList);
  out.sort((a, b) => {
    const rank = (x) => {
      if (!x) return 0;
      if (x.__localUpcoming) return 2;
      if (x.__localAired) return 1;
      return 0;
    };
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    const fa = Date.parse(a.__firstAired || a.paused_at || "") || 0;
    const fb = Date.parse(b.__firstAired || b.paused_at || "") || 0;
    if (ra === 2) return fa - fb;
    if (ra === 1) return fb - fa;
    const ta =
      a.paused_at ||
      a.last_watched_at ||
      (a.progress && a.progress.last_watched_at) ||
      "";
    const tb =
      b.paused_at ||
      b.last_watched_at ||
      (b.progress && b.progress.last_watched_at) ||
      "";
    return (Date.parse(String(tb)) || 0) - (Date.parse(String(ta)) || 0);
  });
  const cap = Math.max(1, limit | 0);
  const isLocalAirItem = (x) =>
    !!(x && (x.__localUpcoming || x.__localAired));
  let result;
  if (out.length <= cap) {
    result = out.slice();
  } else {
    const normalPart = out.filter((x) => !isLocalAirItem(x));
    const localPart = out.filter(isLocalAirItem).slice(0, CW_LOCAL_EXTRA_CAP);
    result = normalPart.slice(0, cap).concat(localPart);
  }
  if (autoUnhide.size) {
    Object.defineProperty(result, "__autoUnhide", {
      value: [...autoUnhide],
      enumerable: false,
    });
  }
  if (autoUndrop.size) {
    Object.defineProperty(result, "__autoUndrop", {
      value: [...autoUndrop],
      enumerable: false,
    });
  }
  Object.defineProperty(result, "__skipStats", {
    value: skipStats,
    enumerable: false,
  });
  return result;
}
function applyRewatchFlags(list, watchedEpIds) {
  if (!Array.isArray(list)) return list;
  const set =
    watchedEpIds instanceof Set
      ? watchedEpIds
      : watchedEpIds
        ? new Set([...watchedEpIds].map(Number))
        : null;
  for (const entry of list) {
    if (!entry) continue;
    if (entry.__isRewatch) delete entry.__isRewatch;
    if (!set || !set.size) continue;
    const ep =
      entry.episode || (entry.progress && entry.progress.next_episode) || null;
    const id = ep && ep.ids && ep.ids.trakt;
    if (id != null && set.has(Number(id))) {
      entry.__isRewatch = true;
    }
  }
  return list;
}
async function attachContinueStillsForPlayback(
  list,
  env,
  ctx,
  userKey,
  opts = {},
) {
  if (!env || !env.TMDB_API_KEY || !Array.isArray(list) || !list.length)
    return list;
  const maxFetch =
    opts.maxFetch != null ? Math.max(0, Number(opts.maxFetch) || 0) : 20;
  const imgKey = CK.pbImages(userKey || "anon");
  const imgMap = await loadImageMap(env, imgKey, ctx);
  const normalized = [];
  for (const entry of list) {
    if (!entry) continue;
    if (entry.movie && entry.movie.ids && entry.movie.ids.tmdb) {
      const j = {
        entry,
        ep: null,
        tmdbId: entry.movie.ids.tmdb,
        season: null,
        number: null,
        kind: "movie",
        k: pbImageKey(entry),
      };
      if (!applyPbImage(j, imgMap) && normalized.length < maxFetch) {
        normalized.push(j);
      }
      continue;
    }
    let ep = null,
      show = null;
    if (entry.episode && entry.show) {
      ep = entry.episode;
      show = entry.show;
    } else if (entry.show && entry.progress && entry.progress.next_episode) {
      ep = entry.progress.next_episode;
      show = entry.show;
    } else if (entry.show) {
      show = entry.show;
    } else {
      continue;
    }
    const tmdbId = show && show.ids && show.ids.tmdb;
    if (!tmdbId) continue;
    const season = ep
      ? ep.season != null
        ? ep.season
        : ep.season_number
      : null;
    const number = ep
      ? ep.number != null
        ? ep.number
        : ep.episode_number
      : null;
    const j = {
      entry,
      ep,
      tmdbId,
      season,
      number,
      kind: "tv",
      k: pbImageKey(entry),
    };
    if (!applyPbImage(j, imgMap) && normalized.length < maxFetch) {
      normalized.push(j);
    }
  }
  if (!normalized.length) return list;
  const seasonKey = (id, s) => id + ":" + s;
  const seasonMaps = new Map();
  const needSeasons = [];
  for (const j of normalized) {
    if (j.kind !== "tv" || j.season == null) continue;
    const k = seasonKey(j.tmdbId, j.season);
    if (!seasonMaps.has(k)) {
      seasonMaps.set(k, null);
      needSeasons.push({ k, tmdbId: j.tmdbId, season: j.season });
    }
  }
  await Promise.all(
    needSeasons.map(async (s) => {
      try {
        const map = await tmdbSeasonStillMap(s.tmdbId, s.season, env, ctx);
        seasonMaps.set(s.k, map);
      } catch (_) {
        seasonMaps.set(s.k, null);
      }
    }),
  );
  await Promise.all(
    normalized.map(async (j) => {
      try {
        j.entry.__tmdbId = j.tmdbId;
        if (j.ep) j.ep.__tmdbId = j.tmdbId;
        const zhP = tmdbZhTitle(
          j.kind === "movie" ? "movie" : "tv",
          j.tmdbId,
          env,
          ctx,
        ).catch(() => null);
        const epZhP = (async () => {
          if (j.kind !== "tv" || j.season == null || j.number == null)
            return null;
          if (j.ep && j.ep.__zhTitle) return j.ep.__zhTitle;
          const map = await tmdbEpisodeZhMap(j.tmdbId, j.season, env, ctx);
          const zhEp = map ? map.get(Number(j.number)) : null;
          return zhEp || null;
        })().catch(() => null);
        const artP = (async () => {
          if (j.kind === "tv" && j.season != null && j.number != null) {
            const map = seasonMaps.get(seasonKey(j.tmdbId, j.season));
            let still =
              map && map.has(Number(j.number))
                ? map.get(Number(j.number))
                : null;
            if (!still) {
              still = await tmdbEpisodeStill(
                j.tmdbId,
                j.season,
                j.number,
                env,
                ctx,
              );
            }
            if (still) {
              j.entry.__stillUrl = still;
              if (j.ep) j.ep.__stillUrl = still;
            }
          }
          if (!j.entry.__stillUrl) {
            const bd = await tmdbShowBackdrop(j.tmdbId, env, ctx, j.kind);
            if (bd) j.entry.__backdropUrl = bd;
          }
        })();
        const bounds = await Promise.all([zhP, artP, epZhP]);
        const zh = bounds[0];
        const epZh = bounds[2];
        if (zh) j.entry.__zhTitle = zh;
        if (epZh && j.ep) {
          j.ep.__zhTitle = epZh;
        }
      } catch (_) {}
    }),
  );
  let dirty = false;
  for (const j of normalized) {
    if (!j.k) continue;
    const old = imgMap[j.k] || {};
    let changed = false;
    if (j.entry.__stillUrl && j.entry.__stillUrl !== old.s) {
      old.s = j.entry.__stillUrl;
      changed = true;
    }
    if (j.entry.__backdropUrl && j.entry.__backdropUrl !== old.b) {
      old.b = j.entry.__backdropUrl;
      changed = true;
    }
    if (j.entry.__zhTitle && j.entry.__zhTitle !== old.t) {
      old.t = j.entry.__zhTitle;
      changed = true;
    }
    if (j.ep && j.ep.__zhTitle && j.ep.__zhTitle !== old.e) {
      old.e = j.ep.__zhTitle;
      changed = true;
    }
    if (changed) {
      imgMap[j.k] = old;
      dirty = true;
    }
  }
  if (dirty) saveImageMap(env, ctx, imgKey, imgMap);
  return list;
}
async function attachEntityPosters(list, env, ctx, imgKey, maxFetch = 30) {
  if (!env || !Array.isArray(list) || !list.length) return list;
  if (!env.TMDB_API_KEY) return list;
  const limit = maxFetch != null ? Math.max(0, Number(maxFetch) || 0) : 30;
  const map = await loadImageMap(env, imgKey, ctx);
  let dirty = false;
  const jobs = [];
  for (const item of list) {
    if (!item) continue;
    const entity = item.movie || item.show;
    if (!entity) continue;
    const tmdbId = entity.ids && entity.ids.tmdb;
    if (!tmdbId) continue;
    const isMovie = !!item.movie;
    const kind = isMovie ? "movie" : "tv";
    const k = (isMovie ? "m:" : "s:") + tmdbId;
    if (map[k] && map[k].p) {
      entity.__posterUrl = map[k].p;
      item.__posterUrl = map[k].p;
      if (map[k].t) {
        entity.__zhTitle = map[k].t;
        item.__zhTitle = map[k].t;
      } else if (jobs.length < limit) {
        jobs.push({ item, entity, tmdbId, kind, k, needName: true });
      }
      continue;
    }
    if (jobs.length >= limit) continue;
    jobs.push({ item, entity, tmdbId, kind, k });
  }
  await Promise.all(
    jobs.map(async (j) => {
      try {
        const data = await tmdbDetailCached(
          `/${j.kind}/${j.tmdbId}`,
          env,
          ctx,
          TMDB_KV_TTL,
        );
        if (!data) return;
        const zh = (data.name || data.title || "").trim();
        if (zh) {
          j.entity.__zhTitle = zh;
          j.item.__zhTitle = zh;
        }
        if (data.poster_path) {
          const url = tmdbPoster(data.poster_path, "w342");
          j.entity.__posterUrl = url;
          j.item.__posterUrl = url;
          const old = map[j.k] || {};
          if (old.p !== url) {
            old.p = url;
            map[j.k] = old;
            dirty = true;
          }
        }
        const old = map[j.k] || {};
        if (zh && zh !== old.t) {
          old.t = zh;
          map[j.k] = old;
          dirty = true;
        }
      } catch (_) {}
    }),
  );
  if (dirty) saveImageMap(env, ctx, imgKey, map);
  return list;
}
async function attachWatchlistStills(list, env, ctx, userKey, opts = {}) {
  if (!env || !Array.isArray(list) || !list.length) return list;
  const maxFetch =
    opts.maxFetch != null
      ? Math.max(0, Number(opts.maxFetch) || 0)
      : WATCHLIST_PAGE_SIZE;
  const imgKey = CK.wlImages(userKey || "anon");
  const imgMap = await loadImageMap(env, imgKey, ctx);
  let dirty = false;
  if (env.TMDB_API_KEY) {
    const posterJobs = [];
    for (const item of list) {
      if (!item) continue;
      const movie = item.movie;
      const show = item.show;
      const entity = movie || show;
      if (!entity) continue;
      const tmdbId = entity.ids && entity.ids.tmdb;
      if (!tmdbId) continue;
      const kind = movie ? "movie" : "tv";
      const k = (movie ? "m:" : "s:") + tmdbId;
      if (imgMap[k] && imgMap[k].p) {
        entity.__posterUrl = imgMap[k].p;
        item.__posterUrl = imgMap[k].p;
        if (imgMap[k].t) {
          entity.__zhTitle = imgMap[k].t;
          item.__zhTitle = imgMap[k].t;
        } else if (posterJobs.length < maxFetch) {
          posterJobs.push({ item, entity, tmdbId, kind, k, needName: true });
        }
        continue;
      }
      if (posterJobs.length >= maxFetch) continue;
      posterJobs.push({ item, entity, tmdbId, kind, k });
    }
    await Promise.all(
      posterJobs.map(async (j) => {
        try {
          const data = await tmdbDetailCached(
            `/${j.kind}/${j.tmdbId}`,
            env,
            ctx,
            TMDB_KV_TTL,
          );
          if (!data) return;
          const zh = (data.name || data.title || "").trim();
          if (zh) {
            j.entity.__zhTitle = zh;
            j.item.__zhTitle = zh;
          }
          if (data.poster_path) {
            const url = tmdbPoster(data.poster_path, "w342");
            j.entity.__posterUrl = url;
            j.item.__posterUrl = url;
            const old = imgMap[j.k] || {};
            if (old.p !== url) {
              old.p = url;
              imgMap[j.k] = old;
              dirty = true;
            }
          }
          const old = imgMap[j.k] || {};
          if (zh && zh !== old.t) {
            old.t = zh;
            imgMap[j.k] = old;
            dirty = true;
          }
        } catch (_) {}
      }),
    );
  }
  if (env.TMDB_API_KEY) {
    const jobs = [];
    for (const item of list) {
      if (!item || !item.episode || !item.show) continue;
      if (item.__stillUrl || (item.episode && item.episode.__stillUrl))
        continue;
      const ep = item.episode;
      const show = item.show;
      const tmdbId = show.ids && show.ids.tmdb;
      const season = ep.season != null ? ep.season : ep.season_number;
      const number = ep.number != null ? ep.number : ep.episode_number;
      if (!tmdbId || season == null || number == null) continue;
      const k = pbImageKey(item);
      if (k && imgMap[k] && imgMap[k].s) {
        item.__stillUrl = imgMap[k].s;
        ep.__stillUrl = imgMap[k].s;
        continue;
      }
      if (jobs.length >= maxFetch) continue;
      jobs.push({ item, ep, tmdbId, season, number, k });
    }
    await Promise.all(
      jobs.map(async (j) => {
        try {
          const url = await tmdbEpisodeStill(
            j.tmdbId,
            j.season,
            j.number,
            env,
            ctx,
          );
          if (url) {
            j.item.__stillUrl = url;
            j.ep.__stillUrl = url;
            if (j.k) {
              const old = imgMap[j.k] || {};
              if (old.s !== url) {
                old.s = url;
                imgMap[j.k] = old;
                dirty = true;
              }
            }
          }
        } catch (_) {}
      }),
    );
  }
  if (dirty) saveImageMap(env, ctx, imgKey, imgMap);
  return list;
}
function mapTmdbItem(r, typeHint) {
  if (!r || !r.id) return null;
  const mt = typeHint || r.media_type;
  const isMovie = mt === "movie";
  if (mt !== "movie" && mt !== "tv" && mt !== "show") return null;
  const dateStr = r.release_date || r.first_air_date || "";
  return {
    type: isMovie ? "movie" : "show",
    tmdbId: r.id,
    title: isMovie
      ? r.title || r.original_title || ""
      : r.name || r.original_name || r.title || "",
    year: dateStr.slice(0, 4),
    date: dateStr,
    poster: r.poster_path ? tmdbPoster(r.poster_path) : null,
    overview: r.overview || "",
    popularity: r.popularity || 0,
  };
}
function isUsableBoardPayload(data) {
  if (data == null) return false;
  if (Array.isArray(data)) return data.length > 0;
  if (typeof data !== "object") return false;
  try {
    const keys = Object.keys(data);
    if (!keys.length) return false;
    let hasItems = false;
    for (const k of keys) {
      if (
        k === "last_updated" ||
        k === "updated_at" ||
        k === "updatedAt" ||
        k === "source" ||
        k === "billboard_date"
      )
        continue;
      const v = data[k];
      if (Array.isArray(v) && v.length > 0) {
        hasItems = true;
        break;
      }
      if (v && typeof v === "object" && !Array.isArray(v)) {
        for (const sk of Object.keys(v)) {
          const sv = v[sk];
          if (Array.isArray(sv) && sv.length > 0) {
            hasItems = true;
            break;
          }
          if (sv && typeof sv === "object" && !Array.isArray(sv)) {
            for (const ssk of Object.keys(sv)) {
              if (Array.isArray(sv[ssk]) && sv[ssk].length > 0) {
                hasItems = true;
                break;
              }
            }
          }
          if (hasItems) break;
        }
      }
      if (hasItems) break;
    }
    return hasItems;
  } catch {
    return false;
  }
}
function fillEmptyBoardArrays(fresh, stale) {
  if (!fresh || typeof fresh !== "object" || !stale || typeof stale !== "object")
    return fresh;
  if (Array.isArray(fresh) || Array.isArray(stale)) {
    if (Array.isArray(fresh) && fresh.length) return fresh;
    if (Array.isArray(stale) && stale.length) return stale;
    return fresh;
  }
  const out = { ...fresh };
  for (const k of Object.keys(fresh)) {
    const f = fresh[k];
    const s = stale[k];
    if (Array.isArray(f)) {
      if (!f.length && Array.isArray(s) && s.length) out[k] = s;
    } else if (f && typeof f === "object" && s && typeof s === "object") {
      out[k] = fillEmptyBoardArrays(f, s);
    }
  }
  return out;
}
const MEM_CACHE_TTL = 12 * 3600 * 1000;
const __hotListMem = new Map();
const __summaryMem = new Map();
function memCacheGet(map, key) {
  const e = map.get(key);
  if (!e) return undefined;
  if (Date.now() - e.ts > MEM_CACHE_TTL) {
    map.delete(key);
    return undefined;
  }
  return e.data;
}
function memCacheSet(map, key, data, cap) {
  if (data === undefined || data === null) return;
  map.set(key, { data, ts: Date.now() });
  const limit = cap || 32;
  if (map.size > limit) {
    const drop = Math.max(1, Math.ceil(limit / 4));
    const it = map.keys();
    for (let i = 0; i < drop; i++) {
      const k = it.next().value;
      if (k) map.delete(k);
    }
  }
}
function siteHeaders() {
  return {
    Accept: "application/json, text/plain, */*",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "User-Agent": appUserAgent(),
  };
}
async function getBoardRaw(
  env,
  ctx,
  { key, url, ttl, force = false, validateOnFetch = true, swr = true },
) {
  if (!force) {
    const hit = memCacheGet(__hotListMem, key);
    if (hit !== undefined) return hit;
  }
  const data = await cachedJSON(
    env,
    ctx,
    key,
    async () => {
      try {
        const headers = siteHeaders();
        const etagKey = key + ":etag";
        let prevEtag = null;
        try {
          if (env && env.TMDB_CACHE) {
            const st = reqKvStat(ctx);
            const ev = await env.TMDB_CACHE.get(etagKey);
            kvMarkUp();
            if (st) {
              st.read++;
              if (ev == null) st.miss++;
              else st.hit++;
            }
            if (ev) prevEtag = ev;
          }
        } catch {}
        if (prevEtag) headers["If-None-Match"] = prevEtag;
        const r = await fetchT(url, { headers }, 10000);
        if (r.status === 304) {
          return null;
        }
        if (!r.ok) return null;
        let data = await r.json();
        if (validateOnFetch && !isUsableBoardPayload(data)) return null;
        if (!isUsableBoardPayload(data)) return null;
        try {
          if (env && env.TMDB_CACHE && !kvIsDown()) {
            const rawOld = await env.TMDB_CACHE.get(key, kvReadOpts(key, env));
            kvMarkUp();
            const oldPayload =
              rawOld && rawOld.data !== undefined ? rawOld.data : rawOld;
            if (oldPayload && typeof oldPayload === "object" && !oldPayload.miss) {
              data = fillEmptyBoardArrays(data, oldPayload);
            }
          }
        } catch {}
        const etag = r.headers.get("ETag") || r.headers.get("etag");
        if (etag && env && env.TMDB_CACHE) {
          try {
            const st = reqKvStat(ctx);
            if (st) st.write++;
            env.TMDB_CACHE.put(etagKey, etag, { expirationTtl: ttl || 86400 }).catch(() => {});
          } catch {}
        }
        return data;
      } catch {
        return null;
      }
    },
    {
      ttl,
      missTtl: 600,
      swr: force ? false : swr,
      jitter: 300,
      bypass: !!force,
      revalidate: !!force,
      staleRetention: PUBLIC_STALE_RETENTION,
      lastGoodKey: "lg:board:" + key,
    },
  );
  if (isUsableBoardPayload(data)) memCacheSet(__hotListMem, key, data, 8);
  return data;
}
async function getDoubanRaw(env, ctx, force) {
  return getBoardRaw(env, ctx, {
    key: CK.douban,
    url: DOUBAN_API,
    ttl: DOUBAN_KV_TTL,
    force,
    validateOnFetch: true,
    swr: true,
  });
}
function mapDoubanItem(x) {
  if (!x) return null;
  const tmdbId = x.tmdbId || (x.type === "tmdb" && x.id) || x.id;
  if (!tmdbId) return null;
  return {
    tmdbId: String(tmdbId),
    title: x.title || "",
    year: (x.releaseDate || "").slice(0, 4),
    poster: x.posterPath
      ? `https://image.tmdb.org/t/p/w500${x.posterPath}`
      : null,
    overview: x.description || "",
    rating: Number(x.rating) || 0,
    region: x.regionTitle || "",
    genre: x.genreTitle || "",
    kind: "tv",
  };
}
function collectDoubanLists(data, keys) {
  const out = [];
  if (!data) return out;
  for (const k of keys) {
    const v = data[k];
    if (Array.isArray(v)) out.push(...v);
  }
  return out;
}
function pickDoubanSection(data, section, filter) {
  if (!data) return [];
  const typeFilter = filter || "all";
  let tvRaw = [];
  if (section === "domestic") tvRaw = collectDoubanLists(data, ["tv_domestic"]);
  else if (section === "jpkr")
    tvRaw = collectDoubanLists(data, ["tv_japanese", "tv_korean"]);
  else if (section === "western")
    tvRaw = collectDoubanLists(data, ["tv_american"]);
  else if (section === "animation")
    tvRaw = collectDoubanLists(data, ["tv_animation"]);
  else if (section === "documentary")
    tvRaw = collectDoubanLists(data, ["tv_documentary"]);
  else if (section === "variety")
    tvRaw = collectDoubanLists(data, ["show_domestic", "show_foreign"]);
  else if (section === "hktw")
    tvRaw = [];
  else tvRaw = Array.isArray(data.tv) ? data.tv : [];
  let mvRaw = [];
  if (section === "domestic")
    mvRaw = collectDoubanLists(data, ["movie_domestic", "movies_domestic"]);
  else if (section === "jpkr")
    mvRaw = collectDoubanLists(data, [
      "movie_japanese",
      "movie_korean",
      "movies_japanese",
      "movies_korean",
    ]);
  else if (section === "western")
    mvRaw = collectDoubanLists(data, ["movie_american", "movies_american"]);
  else if (section === "hktw" || section === "animation" || section === "documentary" || section === "variety")
    mvRaw = [];
  const seen = new Set(),
    out = [],
    MAX = 150;
  function push(list, kind) {
    for (const x of list) {
      const item = mapDoubanItem(x);
      if (!item) continue;
      if (seen.has(item.tmdbId)) continue;
      seen.add(item.tmdbId);
      item.kind = kind;
      out.push(item);
      if (out.length >= MAX) return true;
    }
    return false;
  }
  if (typeFilter === "movie") push(mvRaw, "movie");
  else if (typeFilter === "tv") push(tvRaw, "tv");
  else {
    push(mvRaw, "movie");
    push(tvRaw, "tv");
  }
  return out;
}
function renderBoardMediaItems(items, mapItem, opts = {}) {
  if (!Array.isArray(items) || !items.length) return "";
  const kindKey = opts.kindKey || "kind";
  return items
    .map((x, i) => {
      const isMovie = x[kindKey] === "movie";
      const base = {
        poster: x.poster,
        tag: isMovie ? "电影" : "剧集",
        tagClass: isMovie ? "movie" : "episode",
        title: x.title,
        overview: x.overview,
        line1: x.year || "",
        line2: "",
        delay: Math.min(i, 24) * 20,
        detailType: isMovie ? "movie" : "show",
        detailId: "tmdb-" + x.tmdbId,
      };
      return mediaItem(
        mapItem ? Object.assign(base, mapItem(x, i, isMovie)) : base,
      );
    })
    .join("");
}
function renderDoubanItems(items) {
  return renderBoardMediaItems(items, (x) => ({
    line2: [x.region, x.genre].filter(Boolean).join(" · "),
  }));
}
function renderTheaterItems(items) {
  return renderBoardMediaItems(items, (x) => ({
    line2: x.platform || "",
  }));
}
function renderGuduoItems(items) {
  return renderBoardMediaItems(items, (x, i, isMovie) => {
    const tag = x.category || (isMovie ? "电影" : "剧集");
    const heatLine = x.heat
      ? `热度 ${x.heat}`
      : [x.region, x.genre].filter(Boolean).join(" · ");
    return {
      tag: x.rank != null ? `#${x.rank}` : tag,
      line1: [x.year, tag].filter(Boolean).join(" · "),
      line2: heatLine,
    };
  });
}
/** 豆瓣热播合并分类（首页 tabs / 弹窗共用） */
/** 分类条数：只统计源数组长度，不做 map/去重（tab 空态足够） */
const DOUBAN_SECTION_SOURCE_KEYS = {
  domestic: ["tv_domestic", "movie_domestic", "movies_domestic"],
  jpkr: ["tv_japanese", "tv_korean", "movie_japanese", "movie_korean", "movies_japanese", "movies_korean"],
  western: ["tv_american", "movie_american", "movies_american"],
  animation: ["tv_animation"],
  variety: ["show_domestic", "show_foreign"],
  documentary: ["tv_documentary"],
};
function countDoubanSectionRough(data, section) {
  if (!data) return 0;
  const keys = DOUBAN_SECTION_SOURCE_KEYS[section];
  if (!keys) return 0;
  let n = 0;
  for (const k of keys) {
    const v = data[k];
    if (Array.isArray(v)) n += v.length;
  }
  return n;
}
const DOUBAN_TAB_SECTIONS = [
  { label: "国产剧", section: "domestic" },
  { label: "日韩剧", section: "jpkr" },
  { label: "欧美剧", section: "western" },
  { label: "动画", section: "animation" },
  { label: "综艺", section: "variety" },
  { label: "纪录片", section: "documentary" },
];
const DOUBAN_LABEL_TO_SECTION = Object.fromEntries(
  DOUBAN_TAB_SECTIONS.map((x) => [x.label, x.section]),
);
function resolveDoubanSection(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "all") return "domestic";
  if (DOUBAN_LABEL_TO_SECTION[s]) return DOUBAN_LABEL_TO_SECTION[s];
  if (DOUBAN_TAB_SECTIONS.some((x) => x.section === s)) return s;
  return "domestic";
}
async function handleDoubanList(request, env, ctx) {
  if (!allowEnrich(request))
    return new Response("too many requests", { status: 429 });
  const url = new URL(request.url);
  const section = resolveDoubanSection(
    url.searchParams.get("section") || url.searchParams.get("category") || "domestic",
  );
  const mode = url.searchParams.get("mode") || "grid";
  const filter = url.searchParams.get("filter") || "all";
  const force = url.searchParams.get("force") === "1";
  let data = await getDoubanRaw(env, ctx, force);
  if (!data || typeof data !== "object") {
    data = await fetchBoardDirect(DOUBAN_API);
  }
  const outHeaders = {
    "Content-Type": CT_HTML,
    "Cache-Control": CC_NO_STORE,
  };
  if (mode === "categories") {
    const counts = {};
    const labels = [];
    for (const tab of DOUBAN_TAB_SECTIONS) {
      counts[tab.label] = countDoubanSectionRough(data, tab.section);
      labels.push(tab.label);
    }
    return new Response(JSON.stringify({ categories: labels, counts }), {
      headers: { "Content-Type": CT_JSON, "Cache-Control": CC_NO_STORE },
    });
  }
  const items = pickDoubanSection(data, section, filter);
  const html = renderDoubanItems(items);
  if (!html) {
    const tab = DOUBAN_TAB_SECTIONS.find((x) => x.section === section);
    const label = tab ? tab.label : section;
    const emptyHtml = `<div class="board-empty"><div class="board-empty-t">豆瓣热播「${esc(label)}」暂未更新</div><div class="board-empty-s">这一期该分类还没有可匹配的条目</div></div>`;
    return listResp(emptyHtml, mode, outHeaders);
  }
  return listResp(html, mode, outHeaders);
}
async function getTheaterRaw(env, ctx, force) {
  return getBoardRaw(env, ctx, {
    key: CK.theater,
    url: THEATER_API,
    ttl: THEATER_KV_TTL,
    force,
    validateOnFetch: false,
    swr: 57600,
  });
}
function collectTheaterItems(data) {
  const out = [];
  if (!data || typeof data !== "object") return out;
  for (const key of Object.keys(data)) {
    if (key === "last_updated" || key === "updated_at") continue;
    const node = data[key];
    if (!node || typeof node !== "object") continue;
    walkNode(node, key, out);
  }
  return out;
}
function walkNode(node, platform, out) {
  if (!node) return;
  if (Array.isArray(node)) {
    for (const x of node) {
      if (x && typeof x === "object") {
        const tid =
          x.tmdbId ||
          x.tmdb_id ||
          x.tmdbid ||
          (x.type === "tmdb" && x.id) ||
          x.id;
        if (tid) out.push({ ...x, __platform: platform });
      }
    }
    return;
  }
  if (typeof node === "object") {
    for (const k of Object.keys(node)) {
      walkNode(node[k], platform, out);
    }
  }
}
function normalizeTheaterPlatformName(name) {
  if (!name) return "";
  const s = String(name).trim();
  if (s === "玛卡巴卡的悬疑剧") return "悬疑剧";
  return s;
}
function theaterPlatformOf(x) {
  if (!x) return "";
  if (x.__platform) return normalizeTheaterPlatformName(x.__platform);
  const candidates = [
    x.platform,
    x.platformTitle,
    x.platformName,
    x.channel,
    x.source,
    x.sourceName,
    x.from,
    x.site,
    x.vendor,
    x.tag,
    x.category,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) {
      return normalizeTheaterPlatformName(c);
    }
  }
  return "";
}
function getTheaterPlatforms(data) {
  const list = collectTheaterItems(data);
  const seen = new Set(),
    out = [];
  for (const x of list) {
    const p = theaterPlatformOf(x);
    if (!p || seen.has(p)) continue;
    seen.add(p);
    out.push(p);
  }
  const idx = out.indexOf("悬疑剧");
  if (idx >= 0 && idx !== out.length - 1) {
    out.splice(idx, 1);
    out.push("悬疑剧");
  }
  return out;
}
function pickTheaterSection(data, platform) {
  const list = collectTheaterItems(data);
  const filtered =
    !platform || platform === "all"
      ? list
      : list.filter((x) => theaterPlatformOf(x) === platform);
  const seen = new Set(),
    out = [];
  for (const x of filtered) {
    const tmdbId =
      x.tmdbId ||
      x.tmdb_id ||
      x.tmdbid ||
      (x.type === "tmdb" && x.id) ||
      x.id;
    if (!tmdbId || seen.has(String(tmdbId))) continue;
    seen.add(String(tmdbId));
    out.push({
      tmdbId: String(tmdbId),
      title: x.title || x.name || x.showTitle || "",
      year: String(
        x.releaseDate ||
          x.release_date ||
          x.firstAirDate ||
          x.year ||
          x.date ||
          "",
      ).slice(0, 4),
      poster:
        x.posterPath || x.poster_path
          ? `https://image.tmdb.org/t/p/w500${x.posterPath || x.poster_path}`
          : x.poster || x.cover || x.image || null,
      overview: x.description || x.overview || x.summary || "",
      platform: theaterPlatformOf(x),
      kind:
        x.mediaType === "movie" ||
        x.type === "movie" ||
        x.media_type === "movie" ||
        x.isMovie === true
          ? "movie"
          : "tv",
    });
    if (out.length >= 200) break;
  }
  return out;
}
function listResp(html, mode, headers) {
  if (mode !== "hscroll") return new Response(html, { headers });
  if (!html)
    return new Response(
      '<div class="h-scroll-empty"><span class="spinner"></span></div>',
      {
        headers,
      },
    );
  return new Response(`<div class="h-scroll">${html}</div>`, { headers });
}
async function handleTheaterList(request, env, ctx) {
  if (!allowEnrich(request))
    return new Response("too many requests", { status: 429 });
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") || "grid";
  const platform = url.searchParams.get("platform") || "all";
  const force = url.searchParams.get("force") === "1";
  const data = await getTheaterRaw(env, ctx, force);
  const outHeaders = {
    "Content-Type": CT_HTML,
    "Cache-Control": CC_NO_STORE,
  };
  if (mode === "debug") {
    const Ad = await authed(request, env, ctx);
    if (!Ad.ok) return Ad.response;
    const summary = { type: typeof data, keys: [], sample: null, itemCount: 0 };
    if (data && typeof data === "object") {
      summary.keys = Object.keys(data);
      summary.sample = data;
      const theaterItems = collectTheaterItems(data);
      summary.itemCount = theaterItems.length;
      summary.shape = {};
      for (const k of summary.keys) {
        const v = data[k];
        if (Array.isArray(v)) summary.shape[k] = "array[" + v.length + "]";
        else if (v && typeof v === "object")
          summary.shape[k] =
            "object{" + Object.keys(v).slice(0, 5).join(",") + "}";
        else summary.shape[k] = typeof v;
      }
      summary.firstItem = theaterItems[0] || null;
    }
    return new Response(JSON.stringify(summary).slice(0, 8000), {
      headers: {
        "Content-Type": CT_JSON,
        "Cache-Control": CC_NO_STORE,
      },
    });
  }
  if (mode === "platforms") {
    return new Response(
      JSON.stringify({ platforms: getTheaterPlatforms(data) }),
      {
        headers: {
          "Content-Type": CT_JSON,
          "Cache-Control": CC_NO_STORE,
        },
      },
    );
  }
  if (mode === "previews") {
    const names =
      typeof THEATER_PLATFORMS !== "undefined" &&
      Array.isArray(THEATER_PLATFORMS)
        ? THEATER_PLATFORMS
        : getTheaterPlatforms(data).map((n) => ({ id: n, name: n }));
    const previews = {};
    for (const p of names) {
      const key = p.id || p.name || p;
      const items = pickTheaterSection(data, key);
      previews[key] = items
        .map((x) => x.poster)
        .filter(Boolean)
        .slice(0, 4);
    }
    return new Response(JSON.stringify({ previews }), {
      headers: {
        "Content-Type": CT_JSON,
        "Cache-Control": CC_NO_STORE,
      },
    });
  }
  const html = renderTheaterItems(pickTheaterSection(data, platform));
  return listResp(html, mode, outHeaders);
}
async function getGuduoRaw(env, ctx, force) {
  return getBoardRaw(env, ctx, {
    key: CK.guduo,
    url: GUDUO_API,
    ttl: GUDUO_KV_TTL,
    force,
    validateOnFetch: true,
    swr: true,
  });
}
const GUDUO_CATEGORIES = ["剧集", "电影", "动漫", "综艺"];
function mapGuduoItem(x) {
  if (!x || !x.tmdbId) return null;
  const isMovie =
    x.mediaType === "movie" || x.type === "movie" || x.category === "电影";
  return {
    tmdbId: x.tmdbId,
    title: x.title || "",
    year: String(x.releaseDate || x.year || "").slice(0, 4),
    poster: x.posterPath
      ? `https://image.tmdb.org/t/p/w500${x.posterPath}`
      : x.poster || null,
    overview: x.description || x.overview || "",
    rating: Number(x.rating) || 0,
    heat: x.heat != null ? String(x.heat) : "",
    rank: x.rank != null ? Number(x.rank) : null,
    category: x.category || "",
    region: x.regionTitle || "",
    genre: x.genreTitle || "",
    kind: isMovie ? "movie" : "tv",
  };
}
function pickGuduoSection(data, category) {
  if (!data || typeof data !== "object") return [];
  const cats = data.categories || data;
  const out = [];
  const seen = new Set();
  const MAX = 200;
  function pushList(list) {
    if (!Array.isArray(list)) return;
    for (const x of list) {
      const item = mapGuduoItem(x);
      if (!item || seen.has(item.tmdbId)) continue;
      seen.add(item.tmdbId);
      out.push(item);
      if (out.length >= MAX) return true;
    }
    return false;
  }
  if (!category || category === "all") {
    for (const name of GUDUO_CATEGORIES) {
      if (pushList(cats[name])) break;
    }
    if (out.length < MAX && cats && typeof cats === "object") {
      for (const k of Object.keys(cats)) {
        if (GUDUO_CATEGORIES.includes(k)) continue;
        if (pushList(cats[k])) break;
      }
    }
  } else {
    pushList(cats[category]);
  }
  return out;
}
async function handleGuduoList(request, env, ctx) {
  if (!allowEnrich(request))
    return new Response("too many requests", { status: 429 });
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") || "grid";
  const category = url.searchParams.get("category") || "all";
  const force = url.searchParams.get("force") === "1";
  let data = await getGuduoRaw(env, ctx, force);
  if (!data || typeof data !== "object") {
    data = await fetchBoardDirect(GUDUO_API);
  }
  const outHeaders = {
    "Content-Type": CT_HTML,
    "Cache-Control": CC_NO_STORE,
  };
  if (mode === "debug") {
    const Ad = await authed(request, env, ctx);
    if (!Ad.ok) return Ad.response;
    const cats = (data && data.categories) || {};
    const summary = {
      type: typeof data,
      keys: data && typeof data === "object" ? Object.keys(data) : [],
      categories: Object.keys(cats),
      counts: {},
      billboard_date: data && data.billboard_date,
      last_updated: data && data.last_updated,
    };
    for (const k of Object.keys(cats)) {
      summary.counts[k] = Array.isArray(cats[k]) ? cats[k].length : 0;
    }
    return new Response(JSON.stringify(summary).slice(0, 4000), {
      headers: {
        "Content-Type": CT_JSON,
        "Cache-Control": CC_NO_STORE,
      },
    });
  }
  if (mode === "categories") {
    const cats = (data && data.categories) || {};
    const counts = {};
    for (const k of GUDUO_CATEGORIES) {
      counts[k] = Array.isArray(cats[k]) ? cats[k].length : 0;
    }
    const extra = Object.keys(cats).filter(
      (k) =>
        !GUDUO_CATEGORIES.includes(k) &&
        Array.isArray(cats[k]) &&
        cats[k].length > 0,
    );
    for (const k of extra) counts[k] = cats[k].length;
    const list = GUDUO_CATEGORIES.concat(extra);
    return new Response(JSON.stringify({ categories: list, counts }), {
      headers: {
        "Content-Type": CT_JSON,
        "Cache-Control": CC_NO_STORE,
      },
    });
  }
  const items = pickGuduoSection(data, category);
  const html = renderGuduoItems(items);
  if (!html) {
    const label = category && category !== "all" ? `「${category}」` : "";
    const emptyHtml = `<div class="board-empty"><div class="board-empty-t">骨朵${esc(label)}榜今日暂未更新</div><div class="board-empty-s">数据源这一期只推了有内容的榜单，其余分类等它更新后会自动出现</div></div>`;
    return listResp(emptyHtml, mode, outHeaders);
  }

  return listResp(html, mode, outHeaders);
}
async function getQqTeaserRaw(env, ctx, force) {
  return getBoardRaw(env, ctx, {
    key: CK.qqTeaser,
    url: QQ_TEASER_API,
    ttl: QQ_TEASER_KV_TTL,
    force,
    // qq-teaser 顶层是 channels.tv/movie/...，不是数组；放宽校验，失败再直连兜底
    validateOnFetch: false,
    swr: true,
  });
}
/** qq-teaser.json channels key -> 中文分类（与骨朵 tabs 对齐，复用图标） */
const QQ_TEASER_CHANNEL_MAP = {
  tv: "剧集",
  movie: "电影",
  anime: "动漫",
  variety: "综艺",
};
const QQ_TEASER_CATEGORIES = ["剧集", "电影", "动漫", "综艺"];
const QQ_TEASER_LABEL_TO_CHANNEL = {
  剧集: "tv",
  电影: "movie",
  动漫: "anime",
  综艺: "variety",
  // 兼容英文 / 别名
  tv: "tv",
  movie: "movie",
  anime: "anime",
  variety: "variety",
  电视剧: "tv",
  影片: "movie",
  动画: "anime",
};
function normalizeQqTeaserCategory(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "all") return "all";
  if (QQ_TEASER_LABEL_TO_CHANNEL[s]) {
    const ch = QQ_TEASER_LABEL_TO_CHANNEL[s];
    return QQ_TEASER_CHANNEL_MAP[ch] || s;
  }
  return s;
}
function mapQqTeaserItem(x, categoryLabel) {
  if (!x) return null;
  const tmdbId = x.tmdbId || x.id;
  if (!tmdbId) return null;
  const isMovie = x.mediaType === "movie" || x.type === "movie";
  const title = x.displayTitle || x.title || "";
  return {
    tmdbId: tmdbId,
    title,
    year: String(x.releaseDate || x.year || "").slice(0, 4),
    poster: x.posterPath
      ? `https://image.tmdb.org/t/p/w500${x.posterPath}`
      : x.poster || null,
    overview: x.teaser || x.description || x.overview || "",
    rating: Number(x.rating) || 0,
    teaser: x.teaser || "",
    episodeText: x.episodeText || "",
    tags: Array.isArray(x.tags) ? x.tags : [],
    source: x.source || "",
    category: categoryLabel || QQ_TEASER_CHANNEL_MAP[x.mediaType] || "",
    genre:
      x.genre ||
      x.genreTitle ||
      (Array.isArray(x.tags) ? x.tags.slice(0, 2).join(" / ") : ""),
    kind: isMovie ? "movie" : "tv",
  };
}
function pickQqTeaserSection(data, category) {
  if (!data || typeof data !== "object") return [];
  // 兼容：channels.tv 或顶层 tv
  const channels =
    data.channels && typeof data.channels === "object"
      ? data.channels
      : data;
  const out = [];
  const seen = new Set();
  const MAX = 200;
  function pushList(list, label) {
    if (!Array.isArray(list)) return false;
    for (const x of list) {
      const item = mapQqTeaserItem(x, label);
      if (!item || seen.has(String(item.tmdbId))) continue;
      seen.add(String(item.tmdbId));
      out.push(item);
      if (out.length >= MAX) return true;
    }
    return false;
  }
  const cat = normalizeQqTeaserCategory(category);
  if (!cat || cat === "all") {
    for (const label of QQ_TEASER_CATEGORIES) {
      const ch = QQ_TEASER_LABEL_TO_CHANNEL[label];
      if (pushList(channels[ch], label)) break;
    }
  } else {
    const ch = QQ_TEASER_LABEL_TO_CHANNEL[cat] || QQ_TEASER_LABEL_TO_CHANNEL[category] || cat;
    const label = QQ_TEASER_CHANNEL_MAP[ch] || cat;
    pushList(channels[ch] || channels[cat] || channels[category], label);
  }
  return out;
}
function renderQqTeaserItems(items) {
  return renderBoardMediaItems(items, (x, i, isMovie) => {
    const tag = x.category || (isMovie ? "电影" : "剧集");
    const line2 =
      x.teaser ||
      x.episodeText ||
      [x.genre].filter(Boolean).join(" · ");
    return {
      tag,
      line1: [x.year, tag].filter(Boolean).join(" · "),
      line2,
    };
  });
}
/** 榜单 JSON 直连兜底（绕过可能被污染的 KV miss） */
async function fetchBoardDirect(url, isOk) {
  const tryOnce = async (headers) => {
    const r = await fetchT(url, { headers }, 15000);
    if (!r || !r.ok) return null;
    const data = await r.json();
    if (typeof isOk === "function") return isOk(data) ? data : null;
    return isUsableBoardPayload(data) ? data : null;
  };
  try {
    let data = await tryOnce(siteHeaders());
    if (data) return data;
    return await tryOnce({ Accept: "application/json" });
  } catch {
    return null;
  }
}
function isQqTeaserPayload(data) {
  if (!data || typeof data !== "object") return false;
  if (data.channels && typeof data.channels === "object") {
    return Object.keys(data.channels).some((k) => Array.isArray(data.channels[k]) && data.channels[k].length);
  }
  return ["tv", "movie", "anime", "variety"].some((k) => Array.isArray(data[k]) && data[k].length);
}
async function fetchQqTeaserDirect() {
  return fetchBoardDirect(QQ_TEASER_API, isQqTeaserPayload);
}
async function handleQqTeaserList(request, env, ctx) {
  if (!allowEnrich(request))
    return new Response("too many requests", { status: 429 });
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") || "grid";
  const category = url.searchParams.get("category") || "all";
  const force = url.searchParams.get("force") === "1";
  let data = await getQqTeaserRaw(env, ctx, force);
  // 缓存未命中 / 结构异常时直连 raw 兜底
  if (!data || !(data.channels || data.tv || data.movie)) {
    data = await fetchQqTeaserDirect();
  }
  const outHeaders = {
    "Content-Type": CT_HTML,
    "Cache-Control": CC_NO_STORE,
  };
  if (mode === "debug") {
    const Ad = await authed(request, env, ctx);
    if (!Ad.ok) return Ad.response;
    const channels = (data && (data.channels || data)) || {};
    const summary = {
      type: typeof data,
      keys: data && typeof data === "object" ? Object.keys(data) : [],
      channels: Object.keys(channels).filter((k) => Array.isArray(channels[k])),
      counts: {},
      updatedAt: data && (data.updatedAt || data.last_updated),
      source: data && data.source,
      sample: null,
    };
    for (const k of Object.keys(channels)) {
      if (Array.isArray(channels[k])) summary.counts[k] = channels[k].length;
    }
    const tv = channels.tv;
    if (Array.isArray(tv) && tv[0]) {
      summary.sample = {
        title: tv[0].displayTitle || tv[0].title,
        tmdbId: tv[0].tmdbId,
        mediaType: tv[0].mediaType,
        teaser: tv[0].teaser,
      };
    }
    return new Response(JSON.stringify(summary).slice(0, 8000), {
      headers: {
        "Content-Type": CT_JSON,
        "Cache-Control": CC_NO_STORE,
      },
    });
  }
  if (mode === "categories") {
    const channels = (data && (data.channels || data)) || {};
    const counts = {};
    for (const label of QQ_TEASER_CATEGORIES) {
      const ch = QQ_TEASER_LABEL_TO_CHANNEL[label];
      counts[label] = Array.isArray(channels[ch]) ? channels[ch].length : 0;
    }
    return new Response(
      JSON.stringify({ categories: QQ_TEASER_CATEGORIES.slice(), counts }),
      {
        headers: {
          "Content-Type": CT_JSON,
          "Cache-Control": CC_NO_STORE,
        },
      },
    );
  }
  let items = pickQqTeaserSection(data, category);
  // 仍为空且未 force：再直连一次，避免 KV miss 缓存空结果
  if (!items.length && !force) {
    const fresh = await fetchQqTeaserDirect();
    if (fresh) items = pickQqTeaserSection(fresh, category);
  }
  const html = renderQqTeaserItems(items);
  if (!html) {
    const label = category && category !== "all" ? `「${category}」` : "";
    const emptyHtml = `<div class="board-empty"><div class="board-empty-t">国内看点${esc(label)}暂未更新</div><div class="board-empty-s">爱优腾芒哔看点数据这一期还没有内容，更新后会自动出现</div></div>`;
    return listResp(emptyHtml, mode, outHeaders);
  }
  return listResp(html, mode, outHeaders);
}
const PLATFORMS = {
  hbomax: {
    id: "hbomax",
    name: "HBO Max",
    region: "国外",
    logo: "",
    kind: "watch",
    providers: [1899, 384],
    watchRegion: "US",
  },
  netflix: {
    id: "netflix",
    name: "Netflix",
    region: "国外",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d2e2d114.webp",
    kind: "watch",
    providers: [8],
    watchRegion: "US",
  },
  disney: {
    id: "disney",
    name: "Disney+",
    region: "国外",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d31c3e92.webp",
    kind: "watch",
    providers: [337],
    watchRegion: "US",
  },
  appletv: {
    id: "appletv",
    name: "Apple TV+",
    region: "国外",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d2f8bbd9.webp",
    kind: "watch",
    providers: [350],
    watchRegion: "US",
  },
  prime: {
    id: "prime",
    name: "Prime Video",
    region: "国外",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d3007455.webp",
    kind: "watch",
    providers: [9, 119],
    watchRegion: "US",
  },
  bilibili: {
    id: "bilibili",
    name: "哔哩哔哩",
    region: "国内",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d2e54fb3.webp",
    kind: "network",
    networks: [1605],
  },
  iqiyi: {
    id: "iqiyi",
    name: "爱奇艺",
    region: "国内",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d2e05ad8.webp",
    kind: "network",
    networks: [1330],
  },
  tencent: {
    id: "tencent",
    name: "腾讯视频",
    region: "国内",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d2fefe09.webp",
    kind: "network",
    networks: [2007],
  },
  youku: {
    id: "youku",
    name: "优酷",
    region: "国内",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d30c04e7.webp",
    kind: "network",
    networks: [1419],
  },
  mgtv: {
    id: "mgtv",
    name: "芒果TV",
    region: "国内",
    logo: "https://picui.ogmua.cn/s1/2026/10/14/6acf1d30dabe2.webp",
    kind: "network",
    networks: [1631],
  },
};
function renderPlatformItems(items) {
  return renderBoardMediaItems(
    items,
    (x) => ({ line2: x.platformName || "" }),
    { kindKey: "type" },
  );
}
async function fetchPlatformDiscover(plat, media, page, env) {
  if (!env.TMDB_API_KEY || !plat) return { items: [], totalPages: 1 };
  const pageNum = Math.max(1, Math.min(20, page || 1));
  const wantMovie = media === "all" || media === "movie";
  const wantTv = media === "all" || media === "tv";
  const jobs = [];
  function baseParams(extra, mediaType) {
    const today = new Date().toISOString().slice(0, 10);
    const isMovie = mediaType === "movie";
    const sortBy = isMovie
      ? "primary_release_date.desc"
      : "first_air_date.desc";
    const dateLte = isMovie ? "primary_release_date.lte" : "first_air_date.lte";
    return {
      language: "zh-CN",
      sort_by: sortBy,
      include_adult: "false",
      page: String(pageNum),
      [dateLte]: today,
      ...extra,
    };
  }
  if (plat.kind === "watch") {
    const providerStr = (plat.providers || []).join("|");
    const region = plat.watchRegion || "US";
    if (wantMovie && providerStr) {
      jobs.push(
        tmdbGet(
          tmdbUrl(
            "/discover/movie",
            env,
            baseParams(
              {
                with_watch_providers: providerStr,
                watch_region: region,
                with_watch_monetization_types: "flatrate",
              },
              "movie",
            ),
          ),
        ).then((d) => ({ media: "movie", data: d })),
      );
    }
    if (wantTv && providerStr) {
      jobs.push(
        tmdbGet(
          tmdbUrl(
            "/discover/tv",
            env,
            baseParams(
              {
                with_watch_providers: providerStr,
                watch_region: region,
                with_watch_monetization_types: "flatrate",
              },
              "tv",
            ),
          ),
        ).then((d) => ({ media: "tv", data: d })),
      );
    }
  } else if (plat.kind === "network") {
    const netStr = (plat.networks || []).join("|");
    if (wantTv && netStr) {
      jobs.push(
        tmdbGet(
          tmdbUrl(
            "/discover/tv",
            env,
            baseParams({ with_networks: netStr }, "tv"),
          ),
        ).then((d) => ({ media: "tv", data: d })),
      );
    }
  }
  const results = await Promise.all(jobs);
  const seen = new Set();
  const out = [];
  let maxPages = 1;
  for (const r of results) {
    if (!r || !r.data) continue;
    const tp = Number(r.data.total_pages) || 1;
    if (tp > maxPages) maxPages = tp;
    if (!Array.isArray(r.data.results)) continue;
    for (const row of r.data.results) {
      const item = mapTmdbItem(row, r.media === "movie" ? "movie" : "tv");
      if (!item || !item.tmdbId || seen.has(item.type + ":" + item.tmdbId))
        continue;
      seen.add(item.type + ":" + item.tmdbId);
      item.platformName = plat.name;
      out.push(item);
    }
  }
  out.sort((a, b) => {
    const da = a.date || "";
    const db = b.date || "";
    if (!da && !db) return (b.popularity || 0) - (a.popularity || 0);
    if (!da) return 1;
    if (!db) return -1;
    return db.localeCompare(da);
  });
  return { items: out, totalPages: Math.min(5, maxPages) };
}
async function loadPlatformPreviews(env, ctx, force) {
  const cacheKey = CK.platformPreviews;
  if (!force) {
    const raw = await kvGetJSON(env, cacheKey, false, ctx);
    if (raw && raw !== KV_MISS && raw !== KV_ERR) {
      const v = raw.data !== undefined ? raw.data : raw;
      if (v && v.items && typeof v.items === "object") return v.items;
    }
  }
  const items = {};
  const queue = HOME_PLATFORM_IDS.filter((pid) => PLATFORMS[pid]);
  let failures = 0;
  const worker = async () => {
    while (queue.length) {
      const pid = queue.shift();
      try {
        const r = await fetchPlatformDiscover(PLATFORMS[pid], "all", 1, env);
        items[pid] = (r.items || [])
          .filter((x) => x.poster)
          .slice(0, 5)
          .map((x) => x.poster);
      } catch {
        items[pid] = [];
        failures++;
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  const payload = { items };
  kvRemember(cacheKey, payload);
  if (failures === 0)
    kvPutJSON(
      env,
      ctx,
      cacheKey,
      payload,
      PLATFORM_KV_TTL,
      false,
      !!force,
      PUBLIC_STALE_RETENTION,
    );
  return items;
}
async function handlePlatformList(request, env, ctx) {
  if (!allowEnrich(request))
    return new Response("too many requests", { status: 429 });
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim().toLowerCase();
  const mode = url.searchParams.get("mode") || "grid";
  const rawMedia = (url.searchParams.get("media") || "all").toLowerCase();
  const media = rawMedia === "movie" || rawMedia === "tv" ? rawMedia : "all";
  const force = url.searchParams.get("force") === "1";
  const page = Math.max(
    1,
    Math.min(5, parseInt(url.searchParams.get("page") || "1", 10) || 1),
  );
  const outHeadersHtml = {
    "Content-Type": CT_HTML,
    "Cache-Control": CC_NO_STORE,
  };
  const outHeadersJson = {
    "Content-Type": CT_JSON,
    "Cache-Control": CC_NO_STORE,
  };
  if (mode === "previews") {
    if (!env.TMDB_API_KEY) return jsonResp({ items: {} }, outHeadersJson);
    const items = await loadPlatformPreviews(env, ctx, force);
    return jsonResp({ items }, outHeadersJson);
  }
  const plat = PLATFORMS[id];
  if (!plat) {
    if (mode === "json" || mode === "preview")
      return jsonResp({ error: "unknown", items: [] }, outHeadersJson);
    return new Response('<div class="empty"><p>未知平台</p></div>', {
      headers: outHeadersHtml,
    });
  }
  if (!env.TMDB_API_KEY) {
    if (mode === "json" || mode === "preview")
      return jsonResp({ error: "no tmdb", items: [] }, outHeadersJson);
    return new Response('<div class="empty"><p>未配置 TMDB</p></div>', {
      headers: outHeadersHtml,
    });
  }
  if (mode === "preview") {
    const all = await loadPlatformPreviews(env, ctx, force);
    let posters = Array.isArray(all[id]) ? all[id] : null;
    if (!posters) {
      try {
        const r = await fetchPlatformDiscover(plat, "all", 1, env);
        posters = (r.items || [])
          .filter((x) => x.poster)
          .slice(0, 5)
          .map((x) => x.poster);
      } catch {
        posters = [];
      }
    }
    return jsonResp({ id, name: plat.name, posters }, outHeadersJson);
  }
  const data = await cachedJSON(
    env,
    ctx,
    CK.platform(id, page, media),
    () => fetchPlatformDiscover(plat, media, page, env),
    {
      ttl: PLATFORM_KV_TTL,
      missTtl: 600,
      swr: force ? false : Math.floor(PLATFORM_KV_TTL * 0.5),
      jitter: 300,
      bypass: !!force,
      revalidate: !!force,
      staleRetention: PUBLIC_STALE_RETENTION,
    },
  );
  const list =
    data && Array.isArray(data.items)
      ? data.items
      : Array.isArray(data)
        ? data
        : [];
  const totalPages = (data && data.totalPages) || 1;
  if (mode === "json") {
    return new Response(
      JSON.stringify({
        id,
        name: plat.name,
        page,
        totalPages,
        hasMore: page < totalPages,
        items: list,
      }),
      { headers: outHeadersJson },
    );
  }
  const html = renderPlatformItems(list);
  if (mode === "hscroll") return listResp(html, mode, outHeadersHtml);
  const hasMore = page < totalPages ? "1" : "0";
  const body = html || `<div class="empty"><p>${plat.name} 暂无内容</p></div>`;
  return new Response(
    `<div class="platform-result" data-page="${page}" data-total-pages="${totalPages}" data-has-more="${hasMore}" data-platform-id="${id}">${body}</div>`,
    { headers: outHeadersHtml },
  );
}
function traktSyncPayload(kind, id) {
  const entry = { ids: { trakt: id } };
  if (kind === "movie") return { movies: [entry] };
  if (kind === "show") return { shows: [entry] };
  if (kind === "season") return { seasons: [entry] };
  if (kind === "episode") return { episodes: [entry] };
  return null;
}
async function resolveTraktIdFromTmdb(tmdbId, type, headers, userKey) {
  if (!tmdbId) return null;
  const id = String(tmdbId).trim();
  if (!/^\d+$/.test(id)) return null;
  async function tryOnce(t) {
    const qs = t ? `?type=${t}` : "";
    const arr = await traktGet(
      `${TRAKT_API}/search/tmdb/${id}${qs}`,
      headers,
      1,
      userKey,
    );
    if (!Array.isArray(arr) || !arr.length) return null;
    const prefer = t === "movie" ? "movie" : t === "show" ? "show" : null;
    if (
      prefer &&
      arr[0][prefer] &&
      arr[0][prefer].ids &&
      arr[0][prefer].ids.trakt
    ) {
      return arr[0][prefer].ids.trakt;
    }
    for (const item of arr) {
      if (item.movie && item.movie.ids && item.movie.ids.trakt)
        return item.movie.ids.trakt;
      if (item.show && item.show.ids && item.show.ids.trakt)
        return item.show.ids.trakt;
    }
    return null;
  }
  let traktId = await tryOnce(type);
  if (traktId) return traktId;
  const other = type === "movie" ? "show" : "movie";
  traktId = await tryOnce(other);
  if (traktId) return traktId;
  return await tryOnce(null);
}
async function fetchOmdbRatings(imdbId, env, ctx) {
  if (!imdbId || !env.OMDB_API_KEY) return null;
  let id = String(imdbId).trim();
  if (/^\d+$/.test(id)) id = "tt" + id.padStart(7, "0");
  if (!/^tt\d+$/i.test(id)) return null;
  id = id.toLowerCase();
  return cachedJSON(
    env,
    ctx,
    CK.omdb(id),
    async () => {
      let d = null;
      try {
        const url = `${OMDB_API}/?i=${encodeURIComponent(id)}&apikey=${encodeURIComponent(env.OMDB_API_KEY)}`;
        const r = await fetchT(url, {}, 8000);
        if (r.ok) d = await r.json();
      } catch {}
      if (!d || d.Response !== "True") return null;
      const out = {};
      if (Array.isArray(d.Ratings)) {
        for (const r of d.Ratings) {
          const match = String(r.Value).match(/[\d.]+/);
          const v = match ? parseFloat(match[0]) : NaN;
          if (!Number.isFinite(v)) continue;
          if (r.Source === "Internet Movie Database") out.imdb = v;
          else if (r.Source === "Rotten Tomatoes") out.rt = Math.round(v);
          else if (r.Source === "Metacritic") out.metacritic = Math.round(v);
        }
      }
      if (out.imdb == null && d.imdbRating && d.imdbRating !== "N/A") {
        const v = parseFloat(d.imdbRating);
        if (Number.isFinite(v)) out.imdb = v;
      }
      if (out.metacritic == null && d.Metascore && d.Metascore !== "N/A") {
        const v = parseInt(d.Metascore, 10);
        if (Number.isFinite(v)) out.metacritic = v;
      }
      return Object.keys(out).length ? out : null;
    },
    { ttl: OMDB_KV_TTL, missTtl: 3600 },
  );
}
async function fetchTmdbVideos(type, id, env, ctx) {
  if (!env.TMDB_API_KEY) return null;
  return cachedJSON(
    env,
    ctx,
    `vid:${type}:${id}`,
    async () => {
      const mk = (lang) =>
        `${TMDB_API}/${type}/${id}/videos?language=${lang}&api_key=${env.TMDB_API_KEY}`;
      const zhRes = await tmdbGet(mk("zh-CN"));
      const zhList = zhRes && Array.isArray(zhRes.results) ? zhRes.results : [];
      const hasZhPlayable = zhList.some(
        (v) =>
          v &&
          v.site === "YouTube" &&
          v.key &&
          (v.type === "Trailer" || v.type === "Teaser"),
      );
      if (hasZhPlayable) return { results: zhList };
      const enRes = await tmdbGet(mk("en-US"));
      const enList = enRes && Array.isArray(enRes.results) ? enRes.results : [];
      const merged = [...zhList, ...enList];
      return merged.length ? { results: merged } : null;
    },
    {
      ttl: TMDB_KV_TTL,
      missTtl: MISS_KV_TTL,
      swr: 3600,
      jitter: 200,
    },
  );
}
function mcTier(n) {
  if (n >= 61) return "high";
  if (n >= 40) return "mid";
  return "low";
}
const RATING_LOGOS = {
  tmdb: `<svg class="ext-logo" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#01B4E4" d="M6.62 12a2.291 2.291 0 0 1 2.292-2.295h-.013A2.291 2.291 0 0 1 11.189 12a2.291 2.291 0 0 1-2.29 2.291h.013A2.291 2.291 0 0 1 6.62 12zm10.72-4.062h4.266a2.291 2.291 0 0 0 2.29-2.291 2.291 2.291 0 0 0-2.29-2.296H17.34a2.291 2.291 0 0 0-2.291 2.296 2.291 2.291 0 0 0 2.29 2.29zM2.688 20.645h8.285a2.291 2.291 0 0 0 2.291-2.292 2.291 2.291 0 0 0-2.29-2.295H2.687a2.291 2.291 0 0 0-2.291 2.295 2.291 2.291 0 0 0 2.29 2.292zm10.881-6.354h.81l1.894-4.586H15.19l-1.154 3.008h-.013l-1.135-3.008h-1.154zm4.208 0h1.011V9.705h-1.011zm2.878 0h3.235v-.93h-2.223v-.933h1.99v-.934h-1.99v-.855h2.107v-.934h-3.112zM1.31 7.941h1.01V4.247h1.31v-.895H0v.895h1.31zm3.747 0h1.011V5.959h1.958v1.984h1.011v-4.59h-1.01v1.711H6.061V3.351H5.057zm5.348 0h3.242v-.933H11.41v-.934h1.99v-.933h-1.99v-.856h2.107v-.934h-3.112zM.162 14.296h1.005v-3.52h.013l1.167 3.52h.765l1.206-3.52h.013v3.52h1.011v-4.59H3.82L2.755 12.7h-.013L1.686 9.705H.156zm14.534 6.353h1.641a3.188 3.188 0 0 0 .98-.149 2.531 2.531 0 0 0 .824-.437 2.123 2.123 0 0 0 .567-.713 2.193 2.193 0 0 0 .223-.983 2.399 2.399 0 0 0-.218-1.07 1.958 1.958 0 0 0-.586-.716 2.405 2.405 0 0 0-.873-.392 4.349 4.349 0 0 0-1.046-.13h-1.519zm1.013-3.656h.596a2.26 2.26 0 0 1 .606.08 1.514 1.514 0 0 1 .503.244 1.167 1.167 0 0 1 .34.412 1.28 1.28 0 0 1 .13.587 1.546 1.546 0 0 1-.13.658 1.127 1.127 0 0 1-.347.433 1.41 1.41 0 0 1-.518.238 2.797 2.797 0 0 1-.649.07h-.538zm4.686 3.656h1.88a2.997 2.997 0 0 0 .613-.064 1.735 1.735 0 0 0 .554-.214 1.221 1.221 0 0 0 .402-.39 1.105 1.105 0 0 0 .155-.606 1.188 1.188 0 0 0-.071-.415 1.01 1.01 0 0 0-.204-.34 1.087 1.087 0 0 0-.317-.24 1.297 1.297 0 0 0-.413-.13v-.012a1.203 1.203 0 0 0 .575-.366.962.962 0 0 0 .216-.648 1.081 1.081 0 0 0-.149-.603 1.022 1.022 0 0 0-.389-.354 1.673 1.673 0 0 0-.54-.169 4.463 4.463 0 0 0-.6-.041h-1.712zm1.011-3.734h.687a1.4 1.4 0 0 1 .24.022.748.748 0 0 1 .22.075.432.432 0 0 1 .16.147.418.418 0 0 1 .061.236.47.47 0 0 1-.055.233.433.433 0 0 1-.146.156.62.62 0 0 1-.204.084 1.058 1.058 0 0 1-.23.026h-.745zm0 1.835h.765a1.96 1.96 0 0 1 .266.02 1.015 1.015 0 0 1 .26.07.519.519 0 0 1 .204.152.406.406 0 0 1 .08.26.481.481 0 0 1-.06.253.519.519 0 0 1-.16.168.62.62 0 0 1-.217.09 1.155 1.155 0 0 1-.237.027H21.4z"/></svg>`,
  imdb: `<svg class="ext-logo" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#F5C518" d="M22.3781 0H1.6218C.7411.0583.0587.7437.0018 1.5953l-.001 20.783c.0585.8761.7125 1.543 1.5559 1.6191A.337.337 0 0 0 1.6016 24h20.7971a.4579.4579 0 0 0 .0437-.002c.8727-.0768 1.5568-.8271 1.5568-1.7085V1.7098c0-.8914-.696-1.6416-1.584-1.7078A.3294.3294 0 0 0 22.3781 0zm0 .496a1.2144 1.2144 0 0 1 1.1252 1.2139v20.5797c0 .6377-.4875 1.1602-1.1045 1.2145H1.6016c-.5967-.0543-1.0645-.5297-1.1053-1.1258V1.6284C.5371 1.0185 1.0184.5364 1.6217.496h20.7564zM4.7954 8.2603v7.3636H2.8899V8.2603h1.9055zm6.5367 0v7.3636H9.6707v-4.9704l-.6711 4.9704H7.813l-.6986-4.8618-.0066 4.8618h-1.668V8.2603h2.468c.0748.4476.1492.9694.2307 1.5734l.2712 1.8713.4407-3.4447h2.4817zm2.9772 1.3289c.0742.0404.122.108.1417.2034.0279.0953.0345.3118.0345.6442v2.8548c0 .4881-.0345.7867-.0955.8954-.0609.1152-.2304.1695-.5018.1695V9.5211c.204 0 .3457.0205.4211.0681zm-.0211 6.0347c.4543 0 .8006-.0265 1.0245-.0742.2304-.0477.4204-.1357.5694-.2648.1556-.1218.2642-.298.3251-.5219.0611-.2238.1021-.6648.1021-1.3224v-2.5832c0-.6986-.0271-1.1668-.0742-1.4039-.041-.237-.1431-.4543-.3126-.6437-.1695-.1973-.4198-.3324-.7456-.421-.3191-.0808-.8542-.1285-1.7694-.1285h-1.4244v7.3636h2.3051zm5.14-1.7827c0 .3523-.0199.5762-.0544.6708-.033.0947-.1894.1424-.3046.1424-.1086 0-.19-.0477-.2238-.1351-.041-.0887-.0609-.2986-.0609-.6238v-1.9469c0-.3324.0199-.5423.0543-.6237.0338-.0808.1086-.122.2171-.122.1153 0 .2709.0412.3114.1425.041.0947.0609.2986.0609.6032v1.8926zm-2.4747-5.5809v7.3636h1.7157l.1152-.4675c.1556.1894.3251.3324.5152.4271.1828.0881.4608.1357.678.1357.3047 0 .5629-.0748.7802-.237.2165-.1562.3589-.3462.4198-.5628.0543-.2173.0887-.543.0887-.9841v-2.0675c0-.4409-.0139-.7324-.0344-.8681-.0199-.1357-.0742-.2781-.1695-.4204-.1021-.1425-.2437-.251-.4272-.3325-.1834-.0742-.3999-.1152-.6576-.1152-.2172 0-.4952.0477-.6846.1285-.1835.0887-.353.2238-.5086.4007V8.2603h-1.8309z"/></svg>`,
  rt: `<svg class="ext-logo" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="#FA320A" d="M5.866 0L4.335 1.262l2.082 1.8c-2.629-.989-4.842 1.4-5.012 2.338 1.384-.323 2.24-.422 3.344-.335-7.042 4.634-4.978 13.148-1.434 16.094 5.784 4.612 13.77 3.202 17.91-1.316C27.26 13.363 22.993.65 10.86 2.766c.107-1.17.633-1.503 1.243-1.602-.89-1.493-3.67-.734-4.556 1.374C7.52 2.602 5.866 0 5.866 0zM4.422 7.217H6.9c2.673 0 2.898.012 3.55.202 1.06.307 1.868.973 2.313 1.904.05.106.092.206.13.305l7.623.008.027 2.912-2.745-.024v7.549l-2.982-.016v-7.522l-2.127.016a2.92 2.92 0 0 1-1.056 1.134c-.287.176-.3.19-.254.264.127.2 2.125 3.642 2.125 3.659l-3.39.019-2.013-3.376c-.034-.047-.122-.068-.344-.084l-.297-.02.037 3.48-3.075-.038zm3.016 2.288l.024.338c.014.186.024.729.024 1.206v.867l.582-.025c.32-.013.695-.049.833-.078.694-.146 1.048-.478 1.087-1.018.027-.378-.063-.636-.303-.87-.318-.309-.761-.416-1.733-.418Z"/></svg>`,
  mc: `<svg class="ext-logo" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="#FFFFFF" d="M11.99 0A12 12 0 1 0 24 12v-.014A12 12 0 0 0 11.99 0Zm-.055 2.564a9.399 9.399 0 0 1 9.407 9.389v.01a9.399 9.399 0 1 1-9.408-9.399Zm-1.61 17.198 2.046-2.046-3.94-3.94c-.165-.166-.345-.373-.442-.608-.221-.47-.318-1.203.221-1.742.664-.664 1.548-.387 2.406.47l3.788 3.788 2.046-2.046-3.954-3.954a2.48 2.48 0 0 1-.456-.622c-.263-.539-.25-1.216.235-1.7.677-.678 1.562-.429 2.544.553l3.677 3.677 2.046-2.046-3.982-3.982c-2.018-2.018-3.912-1.949-5.212-.65-.498.499-.802 1.024-.954 1.618a4.026 4.026 0 0 0-.055 1.686l-.027.028c-.996-.414-2.13-.166-3 .705-1.162 1.161-1.12 2.392-.982 3.11l-.042.043-1.009-.816-1.77 1.77a64.1 64.1 0 0 1 2.213 2.1z"/></svg>`,
  trakt: `<svg class="ext-logo" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="#ED1C24" d="m15.082 15.107-.73-.73 9.578-9.583a4.499 4.499 0 0 0-.115-.575L13.662 14.382l1.08 1.08-.73.73-1.81-1.81L23.422 3.144c-.075-.15-.155-.3-.25-.44L11.508 14.377l2.154 2.155-.73.73-7.193-7.199.73-.73 4.309 4.31L22.546 1.86A5.618 5.618 0 0 0 18.362 0H5.635A5.637 5.637 0 0 0 0 5.634V18.37A5.632 5.632 0 0 0 5.635 24h12.732C21.477 24 24 21.48 24 18.37V6.19l-8.913 8.918zm-4.314-2.155L6.814 8.988l.73-.73 3.954 3.96zm1.075-1.084-3.954-3.96.73-.73 3.959 3.96zm9.853 5.688a4.141 4.141 0 0 1-4.14 4.14H6.438a4.144 4.144 0 0 1-4.139-4.14V6.438A4.141 4.141 0 0 1 6.44 2.3h10.387v1.04H6.438c-1.71 0-3.099 1.39-3.099 3.1V17.55c0 1.71 1.39 3.105 3.1 3.105h11.117c1.71 0 3.1-1.395 3.1-3.105v-1.754h1.04v1.754z"/></svg>`,
  douban: `<svg class="ext-logo" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="#2D963D" d="M.51 3.06h22.98V.755H.51V3.06Zm20.976 2.537v9.608h-2.137l-1.669 5.76H24v2.28H0v-2.28h6.32l-1.67-5.76H2.515V5.597h18.972Zm-5.066 9.608H7.58l1.67 5.76h5.501l1.67-5.76ZM18.367 7.9H5.634v5.025h12.733V7.9Z"/></svg>`,
};
function renderExtRatings(r, opts = {}) {
  const out = [];
  if (r && r.imdb != null)
    out.push(
      `<span class="ext-rating ext-imdb" title="IMDb ${r.imdb.toFixed(1)}/10">${RATING_LOGOS.imdb}<span class="ext-score">${r.imdb.toFixed(1)}</span></span>`,
    );
  if (r && r.metacritic != null)
    out.push(
      `<span class="ext-rating ext-mc" title="Metacritic ${r.metacritic}/100">${RATING_LOGOS.mc}<span class="ext-score mc-score-${mcTier(r.metacritic)}">${r.metacritic}</span></span>`,
    );
  if (r && r.rt != null)
    out.push(
      `<span class="ext-rating ext-rt" title="Rotten Tomatoes ${r.rt}%">${RATING_LOGOS.rt}<span class="ext-score">${r.rt}%</span></span>`,
    );
  if (opts.tmdb != null) {
    const pct = Math.round(Number(opts.tmdb) * 10);
    out.push(
      `<span class="ext-rating ext-tmdb" title="TMDB User Score ${pct}%">${RATING_LOGOS.tmdb}<span class="ext-score">${pct}%</span></span>`,
    );
  }
  if (opts.trakt != null) {
    const t = Number(opts.trakt);
    const score = t <= 10 ? Math.round(t * 10) : Math.round(t);
    out.push(
      `<span class="ext-rating ext-trakt" title="Trakt ${score}%">${RATING_LOGOS.trakt}<span class="ext-score">${score}%</span></span>`,
    );
  }
  if (opts.doubanUrl)
    out.push(
      `<a class="ext-rating ext-douban" href="${esc(opts.doubanUrl)}" target="_blank" rel="noopener" title="在豆瓣搜索该片">${RATING_LOGOS.douban}<span class="ext-score">↗</span></a>`,
    );
  return out.join("");
}
async function fetchWatchlistRaw(headers, sort, userKey, debug, lowPriority) {
  const qs = `extended=full&images=poster`;
  const pri = lowPriority ? { low: true } : undefined;
  const [movies, shows] = await Promise.all([
    traktGet(`${TRAKT_API}/sync/watchlist/movies?${qs}`, headers, 1, userKey, pri),
    traktGet(`${TRAKT_API}/sync/watchlist/shows?${qs}`, headers, 1, userKey, pri),
  ]);
  let seasons = [];
  let episodes = [];
  if (!(movies && movies.__error) && !(shows && shows.__error) && !isTraktRateLimited(userKey)) {
    const se = await Promise.all([
      traktGet(`${TRAKT_API}/sync/watchlist/seasons?${qs}`, headers, 1, userKey, pri),
      traktGet(`${TRAKT_API}/sync/watchlist/episodes?${qs}`, headers, 1, userKey, pri),
    ]);
    seasons = se[0];
    episodes = se[1];
  }
  if (debug) {
    debug.movies = Array.isArray(movies)
      ? movies.length
      : movies && movies.__error
        ? movies.__error
        : "null";
    debug.shows = Array.isArray(shows)
      ? shows.length
      : shows && shows.__error
        ? shows.__error
        : "null";
    debug.seasons = Array.isArray(seasons)
      ? seasons.length
      : seasons && seasons.__error
        ? seasons.__error
        : "null";
    debug.episodes = Array.isArray(episodes)
      ? episodes.length
      : episodes && episodes.__error
        ? episodes.__error
        : "null";
  }
  if (movies && movies.__error) return { __error: movies.__error };
  if (shows && shows.__error) return { __error: shows.__error };
  const merged = [];
  if (Array.isArray(movies)) for (const x of movies) merged.push(x);
  if (Array.isArray(shows)) for (const x of shows) merged.push(x);
  if (Array.isArray(seasons)) for (const x of seasons) merged.push(x);
  if (Array.isArray(episodes)) for (const x of episodes) merged.push(x);
  switch (sort) {
    case "title":
      merged.sort((a, b) =>
        String((a.movie && a.movie.title) || (a.show && a.show.title) || "")
          .toLowerCase()
          .localeCompare(
            String(
              (b.movie && b.movie.title) || (b.show && b.show.title) || "",
            ).toLowerCase(),
          ),
      );
      break;
    case "released":
      merged.sort(
        (a, b) =>
          ((b.movie && b.movie.year) || (b.show && b.show.year) || 0) -
          ((a.movie && a.movie.year) || (a.show && a.show.year) || 0),
      );
      break;
    default:
      merged.sort((a, b) =>
        (b.listed_at || "").localeCompare(a.listed_at || ""),
      );
  }
  return merged;
}
async function getWatchlist(
  headers,
  sort = "added",
  env,
  ctx,
  userKey,
  force,
  sourceTracker,
  lowPriority,
) {
  if (!env) return fetchWatchlistRaw(headers, sort, userKey, undefined, lowPriority);
  const prefix = userKey || "anon";
  const debug = {};
  const ver = await getWatchlistVersion(env, ctx, prefix);
  const data = await cachedJSON(
    env,
    ctx,
    CK.watchlist(prefix, ver, sort),
    () => fetchWatchlistRaw(headers, sort, userKey, debug, lowPriority),
    {
      ttl: WATCHLIST_KV_TTL,
      missTtl: 180,
      swr: force ? true : false,
      jitter: 300,
      bypass: !!force,
      revalidate: !!force,
      lastGoodKey: CK.lastGood.watchlist(prefix, sort),
      staleRetention: 86400,
      ...(sourceTracker ? { sourceTracker } : {}),
    },
  );
  if (sourceTracker) sourceTracker.debug = debug;
  if (Array.isArray(data)) return data;
  if (env.TMDB_CACHE && !kvIsDown()) {
    try {
      const lgKey = CK.lastGood.watchlist(prefix, sort);
      const st = reqKvStat(ctx);
      const raw = await env.TMDB_CACHE.get(lgKey, kvReadOpts(lgKey, env));
      kvMarkUp();
      if (st) {
        st.read++;
        if (raw == null) st.miss++;
        else st.hit++;
      }
      if (raw != null) {
        const v =
          typeof raw === "object" && raw.data !== undefined ? raw.data : raw;
        if (Array.isArray(v) && v.length) {
          if (sourceTracker) {
            sourceTracker.fromCache = true;
            sourceTracker.age = raw._ts
              ? Math.max(0, Math.round((Date.now() - raw._ts) / 1000))
              : 0;
          }
          return v;
        }
      }
    } catch (e) {
      kvMarkDown(e);
    }
  }
  return null;
}
async function getWatchlistTmdbIds(headers, env, ctx, userKey, type, lowPriority) {
  const merged = await getWatchlist(
    headers,
    "added",
    env,
    ctx,
    userKey,
    undefined,
    undefined,
    lowPriority,
  );
  if (!Array.isArray(merged)) return [];
  const ids = [];
  for (const x of merged) {
    const item = type === "movies" ? x.movie : x.show;
    if (item && item.ids && item.ids.tmdb != null) {
      const n = Number(item.ids.tmdb);
      if (Number.isFinite(n)) ids.push(n);
    }
  }
  return ids;
}
async function handleSearch(request, env, ctx) {
  const url = new URL(request.url),
    q = (url.searchParams.get("q") || "").trim(),
    typeFilter = url.searchParams.get("type") || "all";
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, needsCookieUpdate } = A;
  const outHeaders = {
    "Content-Type": CT_JSON,
    "Cache-Control": CC_NO_STORE,
  };
  if (needsCookieUpdate)
    outHeaders["Set-Cookie"] = buildCookie(auth, auth.trakt_id);
  if (!q) return jsonResp({ items: [] }, outHeaders);
  if (!env.TMDB_API_KEY)
    return jsonResp({ items: [], error: "no tmdb key" }, outHeaders);
  const wantMovie = typeFilter === "all" || typeFilter === "movie";
  const wantShow = typeFilter === "all" || typeFilter === "show";
  const [movieRes, tvRes] = await Promise.all([
    wantMovie
      ? tmdbGet(
          tmdbUrl("/search/movie", env, { query: q, include_adult: "false" }),
        )
      : Promise.resolve(null),
    wantShow
      ? tmdbGet(
          tmdbUrl("/search/tv", env, { query: q, include_adult: "false" }),
        )
      : Promise.resolve(null),
  ]);
  const merged = [];
  if (movieRes && Array.isArray(movieRes.results)) {
    for (const r of movieRes.results) {
      const item = mapTmdbItem(r, "movie");
      if (item) merged.push(item);
    }
  }
  if (tvRes && Array.isArray(tvRes.results)) {
    for (const r of tvRes.results) {
      const item = mapTmdbItem(r, "tv");
      if (item) merged.push(item);
    }
  }
  merged.sort((a, b) => b.popularity - a.popularity);
  return jsonResp({ items: merged.slice(0, 30) }, outHeaders);
}
async function handleReco(request, env, ctx) {
  const A = await authed(request, env, ctx, { strict: true });
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const url = new URL(request.url);
  const limit = Math.max(
    1,
    Math.min(20, parseInt(url.searchParams.get("limit") || "10", 10) || 10),
  );
  const force = url.searchParams.get("force") === "1";
  const cacheKey = CK.reco(userKey);
  const data = await cachedJSON(
    env,
    ctx,
    cacheKey,
    () => __buildReco(headers, userKey, limit, env, ctx),
    {
      ttl: 86400,
      missTtl: 600,
      swr: false,
      unwrap: true,
      jitter: 600,
      lastGoodKey: "lg:" + cacheKey,
      ...(force ? { bypass: true, revalidate: true } : {}),
    },
  );
  if (!data || data.__error || !Array.isArray(data.items) || !data.items.length) {
    return authJson(auth, needsCookieUpdate, {
      items: [],
      error: (data && data.__error) || null,
    });
  }
  return authJson(auth, needsCookieUpdate, {
    items: data.items,
    updatedAt: data.updatedAt || null,
  });
}
async function __buildReco(headers, userKey, limit, env, ctx) {
  const kinds = [
    ["movie", "movies"],
    ["show", "shows"],
  ];
  const raw = [];
  for (const [kind, path] of kinds) {
    if (isTraktRateLimited(userKey)) continue;
    const r = await traktFetch(
      `${TRAKT_API}/recommendations/${path}?limit=${limit}&ignore_collected=true`,
      headers,
      { retries: 1, timeout: 10000, userKey },
    );
    if (!r || r.__error || !Array.isArray(r)) continue;
    for (const it of r) {
      const ids = (it && it.ids) || {};
      const tmdbId = Number(ids.tmdb) || null;
      if (!tmdbId) continue;
      raw.push({
        type: kind,
        tmdbId,
        traktId: Number(ids.trakt) || null,
        title: it.title || "",
        year: Number(it.year) || null,
        poster: null,
        overview: "",
      });
    }
  }
  if (!raw.length) return { __error: "empty" };
  if (env && env.TMDB_API_KEY) {
    const capped = raw.slice(0, 20);
    const keys = capped.map(
      (it) => (it.type === "movie" ? "movie" : "tv") + ":tmdb:" + it.tmdbId,
    );
    try {
      const enriched = await enrichBatch(keys, env, ctx);
      for (let i = 0; i < capped.length; i++) {
        const v = enriched && enriched[keys[i]];
        if (!v) continue;
        if (v.title) capped[i].title = v.title;
        if (v.poster) capped[i].poster = v.poster;
        if (v.overview) capped[i].overview = v.overview;
      }
    } catch {}
    return { items: capped, updatedAt: Date.now() };
  }
  return { items: raw.slice(0, 20), updatedAt: Date.now() };
}
async function handleTrending(request, env, ctx) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  if (!env.TMDB_API_KEY) return Response.json({ items: [] });
  const url = new URL(request.url);
  const page = Math.max(
    1,
    Math.min(5, parseInt(url.searchParams.get("page") || "1", 10) || 1),
  );
  const data = await cachedJSON(
    env,
    ctx,
    CK.trend(page),
    () => tmdbGet(tmdbUrl("/trending/all/day", env, { page })),
    {
      ttl: TREND_KV_TTL,
      missTtl: 600,
      swr: 3600,
      jitter: 600,
    },
  );
  const items = [];
  const results = data && Array.isArray(data.results) ? data.results : [];
  for (const r of results) {
    const item = mapTmdbItem(r);
    if (item) items.push(item);
  }
  return new Response(JSON.stringify({ items }), {
    headers: {
      "Content-Type": CT_JSON,
      "Cache-Control": CC_NO_STORE,
    },
  });
}
async function handleUpcoming(request, env, ctx) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  if (!env.TMDB_API_KEY)
    return Response.json({ items: [], html: "" }, { headers: { "Cache-Control": CC_NO_STORE } });
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") || "timeline";
  const force = url.searchParams.get("force") === "1";
  const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const future = new Date(Date.now() + 8 * 3600 * 1000 + 60 * 86400000)
    .toISOString()
    .slice(0, 10);
  const data = await cachedJSON(
    env,
    ctx,
    CK.upcoming,
    async () => {
      const base = {
        region: "CN",
        sort_by: "popularity.desc",
        "primary_release_date.gte": today,
        "primary_release_date.lte": future,
        include_adult: "false",
      };
      const [p1, p2] = await Promise.all([
        tmdbGet(tmdbUrl("/discover/movie", env, { ...base, page: "1" })),
        tmdbGet(tmdbUrl("/discover/movie", env, { ...base, page: "2" })),
      ]);
      return {
        results: [
          ...((p1 && p1.results) || []),
          ...((p2 && p2.results) || []),
        ],
      };
    },
    {
      ttl: UPCOMING_KV_TTL,
      missTtl: 600,
      swr: 3600,
      jitter: 300,
      ...(force ? { bypass: true } : {}),
    },
  );
  const results = data && Array.isArray(data.results) ? data.results : [];
  const items = [];
  const seen = new Set();
  for (const r of results) {
    const m = mapTmdbItem(r, "movie");
    if (!m || !m.date) continue;
    if (seen.has(m.tmdbId)) continue; 
    seen.add(m.tmdbId);
    const d = String(m.date).slice(0, 10);
    if (d < today) continue; 
    if (d > future) continue; 
    const days = Math.max(
      0,
      Math.round((new Date(d + "T00:00:00Z") - new Date(today + "T00:00:00Z")) / 86400000),
    );
    items.push({ ...m, date: d, days });
  }
  items.sort(
    (a, b) =>
      a.date < b.date ? -1 : a.date > b.date ? 1 : (b.popularity || 0) - (a.popularity || 0),
  );
  const cap = mode === "grid" ? 60 : 30; 
  const shown = items.slice(0, cap);
  if (mode === "grid") {
    const html = renderBoardMediaItems(shown, (x) => ({
      line1: x.date || "",
      line2: x.days === 0 ? "今日上映" : `${x.days} 天后上映`,
    }));
    return new Response(html || '<div class="cw-empty"><div class="cw-empty-title">暂无即将上映的电影</div></div>', {
      headers: { "Content-Type": CT_HTML, "Cache-Control": CC_NO_STORE },
    });
  }
  return Response.json({ items: shown }, { headers: { "Cache-Control": CC_NO_STORE } });
}
async function handleWatchlistAdd(request, env, ctx) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.error;
  const body = parsed.body || {},
    type = body.type,
    tmdbId = body.tmdbId,
    rawId = body.id;
  if ((type !== "movie" && type !== "show") || (!tmdbId && !rawId)) {
    return authJson(auth, needsCookieUpdate, { error: "bad params" }, 400);
  }
  let traktId = null;
  if (rawId && !tmdbId) {
    const n = Number(rawId);
    if (!Number.isFinite(n) || n <= 0)
      return authJson(auth, needsCookieUpdate, { error: "bad id" }, 400);
    traktId = n;
  } else {
    traktId = await resolveTraktIdFromTmdb(tmdbId, type, headers, userKey);
    if (!traktId) {
      return authJson(
        auth,
        needsCookieUpdate,
        {
          error: "Trakt 上暂时没有对应条目，可能是新片或中文内容尚未同步",
          code: "not_found_on_trakt",
        },
        404,
      );
    }
  }
  const payload = traktSyncPayload(type, traktId);
  let r;
  try {
    r = await fetchT(
      `${TRAKT_API}/sync/watchlist`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      },
      10000,
    );
  } catch {
    return authJson(
      auth,
      needsCookieUpdate,
      { error: "请求 Trakt 失败，请稍后重试" },
      502,
    );
  }
  if (!r.ok) {
    const errText = await r.text().catch(() => "");
    return authJson(
      auth,
      needsCookieUpdate,
      { error: "HTTP " + r.status, detail: errText },
      r.status,
    );
  }
  await invalidateWatchlistCache(env, ctx, userKey);
  const result = await r.json().catch(() => null);
  return authJson(auth, needsCookieUpdate, {
    ok: true,
    traktId,
    message: "已加入待看列表",
    result,
  });
}
async function handleWatchlistRemove(request, env, ctx) {
  return traktSyncAction(request, env, ctx, {
    allowedTypes: ["movie", "show", "season", "episode"],
    endpoint: "/sync/watchlist/remove",
    buildPayload: (type, id) => traktSyncPayload(type, id),
    okMessage: "已移出待看列表",
    afterOk: async (auth, headers, env, ctx) => {
      const userKey = await getStableUserId(auth, headers, env, ctx);
      await invalidateWatchlistCache(env, ctx, userKey);
    },
  });
}
async function handleDelayedMarkWatched(request, env, ctx, body) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, needsCookieUpdate, userKey } = A;
  const epId = Number(body.id != null ? body.id : body.traktId);
  if (!Number.isFinite(epId) || epId <= 0)
    return authJson(auth, needsCookieUpdate, { error: "bad id" }, 400);
  const showId = Number(body.showId != null ? body.showId : body.show_id);
  const seasonN = Number(
    body.season != null ? body.season : body.seasonNumber,
  );
  const epN = Number(body.number != null ? body.number : body.episodeNumber);
  const byShowAdd =
    Number.isFinite(showId) &&
    showId > 0 &&
    Number.isFinite(seasonN) &&
    Number.isFinite(epN)
      ? { [String(showId)]: { [String(seasonN)]: [epN] } }
      : undefined;
  try {
    await patchWatchedEpisodes(env, ctx, userKey, { add: [epId], byShowAdd });
    await rememberPendingWatched(env, ctx, userKey, { add: [epId], byShowAdd });
    await enqueueDelayedSync(env, ctx, userKey, {
      id: epId,
      showId: Number.isFinite(showId) && showId > 0 ? showId : null,
      season: Number.isFinite(seasonN) ? seasonN : null,
      number: Number.isFinite(epN) ? epN : null,
      fa: String(body.firstAired),
    });
    await bustHomeUserCaches(userKey, env, ctx);
    if (Number.isFinite(showId) && showId > 0) {
      await markProgressDirty(env, ctx, userKey, showId);
      try {
        await safeDeleteKvKeys(
          env,
          ctx,
          [
            CK.watchProgress(userKey, showId),
            CK.lastGood.watchProgress
              ? CK.lastGood.watchProgress(userKey, showId)
              : null,
          ].filter(Boolean),
        );
      } catch {}
    }
  } catch {}
  return authJson(auth, needsCookieUpdate, {
    ok: true,
    delayed: true,
    traktId: epId,
    message: "已本地标记为已看，将于播出后自动同步到 Trakt",
  });
}
async function handleMarkWatched(request, env, ctx) {
  try {
    const pre = await parseJsonBody(request.clone());
    const b0 = pre.ok ? pre.body || {} : null;
    const faMs = b0 && b0.firstAired ? Date.parse(b0.firstAired) : NaN;
    if (
      b0 &&
      b0.type === "episode" &&
      Number.isFinite(faMs) &&
      faMs > Date.now() + 60 * 1000
    ) {
      return await handleDelayedMarkWatched(request, env, ctx, b0);
    }
  } catch {}
  return traktSyncAction(request, env, ctx, {
    allowedTypes: ["movie", "episode"],
    endpoint: "/sync/history",
    buildPayload: (type, id) => traktSyncPayload(type, id),
    okMessage: (type) =>
      type === "episode"
        ? "已标记本集已看"
        : type === "movie"
          ? "已标记电影已看"
          : "已标记为已看",
    afterOk: async (auth, headers, env, ctx, body) => {
      const userKey = await getStableUserId(auth, headers, env, ctx);
      try {
        const type = body && body.type;
        const id = body && (body.id != null ? body.id : body.traktId);
        if (
          (type === "movie" || type === "episode") &&
          id != null &&
          Number(id) > 0
        ) {
          await fetchT(
            `${TRAKT_API}/sync/playback/${type}/${Number(id)}`,
            { method: "DELETE", headers },
            6000,
          ).catch(() => null);
        }
      } catch {}
      await bustHomeUserCaches(userKey, env, ctx);
      try {
        const type = body && body.type;
        const id = body && (body.id != null ? body.id : body.traktId);
        const showId =
          body && (body.showId != null ? body.showId : body.show_id);
        if (showId && Number(showId) > 0) {
          const sid = Number(showId);
          await markProgressDirty(env, ctx, userKey, sid);
          try {
            await safeDeleteKvKeys(env, ctx, [
              CK.watchProgress(userKey, sid),
              CK.lastGood.watchProgress
                ? CK.lastGood.watchProgress(userKey, sid)
                : null,
            ].filter(Boolean));
          } catch {}
        }
        if (type === "episode" && Number(id) > 0) {
          const sid =
            showId && Number(showId) > 0 ? Number(showId) : null;
          const seasonN = Number(body && (body.season ?? body.seasonNumber));
          const epN = Number(body && (body.number ?? body.episodeNumber));
          const byShowAdd =
            sid && Number.isFinite(seasonN) && Number.isFinite(epN)
              ? { [String(sid)]: { [String(seasonN)]: [epN] } }
              : undefined;
          await patchWatchedEpisodes(env, ctx, userKey, {
            add: [Number(id)],
            byShowAdd,
          });
          await rememberPendingWatched(env, ctx, userKey, {
            add: [Number(id)],
            byShowAdd,
          });
        }
        if (type === "movie" && Number(id) > 0) {
          await rememberPendingWatched(env, ctx, userKey, {
            movieAdd: [Number(id)],
          });
          try {
            await safeDeleteKvKeys(env, ctx, [
              CK.movieHistory(userKey, Number(id)),
            ]);
          } catch {}
        }
      } catch {}
    },
  });
}
async function handleUnmarkWatched(request, env, ctx) {
  return traktSyncAction(request, env, ctx, {
    allowedTypes: ["movie", "episode"],
    endpoint: "/sync/history/remove",
    buildPayload: (type, id) => traktSyncPayload(type, id),
    okMessage: "已取消观看记录",
    afterOk: async (auth, headers, env, ctx, body) => {
      const userKey = await getStableUserId(auth, headers, env, ctx);
      await bustHomeUserCaches(userKey, env, ctx);
      try {
        const type = body && body.type;
        const id = body && (body.id != null ? body.id : body.traktId);
        const showId =
          body && (body.showId != null ? body.showId : body.show_id);
        if (type === "episode" && Number(id) > 0) {
          await removeDelayedSync(env, ctx, userKey, [Number(id)]);
          await patchWatchedEpisodes(env, ctx, userKey, {
            remove: [Number(id)],
          });
          await rememberPendingWatched(env, ctx, userKey, {
            remove: [Number(id)],
          });
          if (showId && Number(showId) > 0) {
            await markProgressDirty(env, ctx, userKey, Number(showId));
            try {
              await safeDeleteKvKeys(env, ctx, [
                CK.watchProgress(userKey, Number(showId)),
              ]);
            } catch {}
          }
        }
        if (type === "movie" && Number(id) > 0) {
          await rememberPendingWatched(env, ctx, userKey, {
            movieRemove: [Number(id)],
          });
          try {
            await safeDeleteKvKeys(env, ctx, [
              CK.movieHistory(userKey, Number(id)),
            ]);
          } catch {}
        }
      } catch {}
    },
  });
}
async function handleMarkSeasonWatched(request, env, ctx) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.error;
  const body = parsed.body || {};
  const showId = Number(body.showId),
    season = Number(body.season);
  if (!Number.isFinite(showId) || showId <= 0 || !Number.isFinite(season)) {
    return authJson(auth, needsCookieUpdate, { error: "参数无效" }, 400);
  }
  let seasonData = await cachedJSON(
    env,
    ctx,
    CK.season(showId, season),
    async () => {
      const r = await traktGet(
        `${TRAKT_API}/shows/${showId}/seasons/${season}?extended=full,episodes`,
        headers,
        2,
        userKey,
      );
      return r && !r.__error ? r : null;
    },
    { ttl: seasonTtl, missTtl: 60, swr: 3600, jitter: 300 },
  );
  if (!seasonData || !Array.isArray(seasonData.episodes)) {
    try {
      const r = await traktFetch(
        `${TRAKT_API}/shows/${showId}/seasons/${season}?extended=full,episodes`,
        headers,
        { retries: 1, timeout: 12000, userKey },
      );
      if (r && !r.__error && Array.isArray(r.episodes)) {
        seasonData = r;
        kvPutJSON(
          env,
          ctx,
          CK.season(showId, season),
          { data: r },
          seasonTtl(r),
          false,
          false,
        );
      }
    } catch {}
  }
  if (!seasonData || !Array.isArray(seasonData.episodes)) {
    try {
      const all = await traktFetch(
        `${TRAKT_API}/shows/${showId}/seasons?extended=full,episodes`,
        headers,
        { retries: 1, timeout: 15000, userKey },
      );
      if (Array.isArray(all)) {
        const found = all.find((s) => s && s.number === season);
        if (found && Array.isArray(found.episodes)) {
          seasonData = found;
          kvPutJSON(
            env,
            ctx,
            CK.season(showId, season),
            { data: found },
            seasonTtl(found),
            false,
            false,
          );
        }
      }
    } catch {}
  }
  if (!seasonData || !Array.isArray(seasonData.episodes)) {
    if (isTraktRateLimited(userKey)) {
      return authJson(
        auth,
        needsCookieUpdate,
        {
          error: "Trakt 限流中，请稍后重试",
          cooling: traktRateLimitedRemaining(userKey),
        },
        429,
      );
    }
    return authJson(
      auth,
      needsCookieUpdate,
      { error: "无法获取第 " + season + " 季的信息，请稍后重试" },
      502,
    );
  }
  const now = Date.now();
  const episodes = seasonData.episodes
    .filter((ep) => ep && ep.number != null && ep.first_aired)
    .filter((ep) => new Date(ep.first_aired).getTime() <= now)
    .map((ep) => ({ ids: { trakt: ep.ids && ep.ids.trakt } }))
    .filter((ep) => ep.ids.trakt);
  if (!episodes.length) {
    return authJson(auth, needsCookieUpdate, {
      ok: true,
      marked: 0,
      message: "本季暂无可标记的已播出集数",
    });
  }
  let r;
  try {
    r = await fetchT(
      `${TRAKT_API}/sync/history`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ episodes }),
      },
      15000,
    );
  } catch {
    return authJson(
      auth,
      needsCookieUpdate,
      { error: "网络错误，请稍后重试" },
      502,
    );
  }
  if (!r.ok) {
    const text = await r.text().catch(() => "");
    if (r.status === 429) {
      consumeRetryAfter(r, userKey);
      return authJson(
        auth,
        needsCookieUpdate,
        {
          error: "Trakt 限流中，请稍后重试",
          cooling: traktRateLimitedRemaining(userKey),
        },
        429,
      );
    }
    return authJson(
      auth,
      needsCookieUpdate,
      { error: "Trakt 返回 HTTP " + r.status, detail: text },
      r.status,
    );
  }
  const result = await r.json().catch(() => null);
  await bustHomeUserCaches(userKey, env, ctx);
  try {
    const ids = [];
    const byShowAdd = {};
    for (const ep of seasonData.episodes) {
      const tid = ep && ep.ids && ep.ids.trakt;
      if (tid == null) continue;
      ids.push(Number(tid));
      const sn = String(Number(ep.season != null ? ep.season : season));
      const en = Number(ep.number);
      if (!Number.isFinite(en)) continue;
      if (!byShowAdd[String(showId)]) byShowAdd[String(showId)] = {};
      if (!byShowAdd[String(showId)][sn]) byShowAdd[String(showId)][sn] = [];
      byShowAdd[String(showId)][sn].push(en);
    }
    if (ids.length) {
      await patchWatchedEpisodes(env, ctx, userKey, { add: ids, byShowAdd });
    }
  } catch {}
  const seasonKey = CK.season(showId, season);
  if (env && env.TMDB_CACHE) {
    const st = reqKvStat(ctx);
    if (st) st.del++;
    const p = env.TMDB_CACHE.delete(seasonKey).catch(() => {});
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
    await p;
  }
  return authJson(auth, needsCookieUpdate, {
    ok: true,
    marked: episodes.length,
    message: `已标记本季 ${episodes.length} 集为已看`,
    result,
  });
}
async function handleHideContinue(request, env, ctx) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.error;
  const body = parsed.body || {};
  const showId = Number(body.id || body.showId);
  if (!Number.isFinite(showId) || showId <= 0)
    return authJson(auth, needsCookieUpdate, { error: "bad id" }, 400);
  let s = body.season != null ? Number(body.season) : null;
  let e = body.episode != null ? Number(body.episode) : null;
  if (!Number.isFinite(s)) s = 0;
  if (!Number.isFinite(e)) e = 0;
  const mediaType = (body.type || body.mediaType || "episode") + "";
  const mediaId = Number(
    body.mediaId != null
      ? body.mediaId
      : body.episodeId != null
        ? body.episodeId
        : body.movieId != null
          ? body.movieId
          : 0,
  );
  let playbackRemoved = false;
  const playbackId = Number(body.playbackId || body.progressId || 0);
  if (playbackId > 0) {
    try {
      const r = await fetchT(
        `${TRAKT_API}/sync/playback/${playbackId}`,
        { method: "DELETE", headers },
        8000,
      );
      if (r && (r.ok || r.status === 404 || r.status === 204)) playbackRemoved = true;
    } catch {}
  }
  if (!playbackRemoved && mediaId > 0 && (mediaType === "episode" || mediaType === "movie")) {
    try {
      const r = await fetchT(
        `${TRAKT_API}/sync/playback/${mediaType}s/${mediaId}`,
        { method: "DELETE", headers },
        8000,
      );
      if (r && (r.ok || r.status === 404)) playbackRemoved = true;
    } catch {}
  }
  let map = {};
  try {
    map = await getCwHideMap(env, ctx, userKey);
  } catch {
    map = {};
  }
  if (!map || typeof map !== "object") map = {};
  const hideAt = Date.now();
  map[String(showId)] = { s, e, at: hideAt };
  kvRemember(CK.cwHide(userKey), { data: map, _ts: hideAt });
  await putCwHideMap(env, ctx, userKey, map);
  if (userKey) {
    bustUserStateBundle(userKey, env, ctx);
    await safeDeleteKvKeys(env, ctx, [CK.playback(userKey)]);
  }
  return authJson(auth, needsCookieUpdate, {
    ok: true,
    showId,
    s,
    e,
    playbackRemoved,
    message: playbackRemoved
      ? "已移除进度，该剧已从继续观看消失"
      : "已从继续观看移除",
  });
}
async function undropShows(headers, env, ctx, userKey, showIds) {
  if (!showIds || !showIds.length || !userKey) return;
  const ids = [...new Set(showIds.map(Number).filter((n) => n > 0))];
  if (!ids.length) return;
  try {
    const payload = { shows: ids.map((id) => ({ ids: { trakt: id } })) };
    const r = await fetchT(
      `${TRAKT_API}/users/hidden/dropped/remove`,
      { method: "POST", headers, body: JSON.stringify(payload) },
      8000,
    );
    if (!r || !r.ok) return;
  } catch {
    return;
  }
  const dropKey = `dropped:${userKey}`;
  try {
    const prevRaw =
      env && env.TMDB_CACHE && !kvIsDown()
        ? await env.TMDB_CACHE.get(dropKey, { type: "json" })
        : null;
    const prevData =
      prevRaw && prevRaw.data !== undefined ? prevRaw.data : prevRaw;
    let nextIds = [];
    if (prevData && Array.isArray(prevData.ids)) {
      const remove = new Set(ids);
      nextIds = prevData.ids.map(Number).filter((n) => !remove.has(n));
    }
    if (typeof __droppedShowIdsMem !== "undefined") {
      __droppedShowIdsMem.set(dropKey, { ids: nextIds, ts: Date.now() });
    }
    await kvPutJSON(
      env,
      ctx,
      dropKey,
      { data: { ids: nextIds }, _ts: Date.now() },
      1800,
      false,
      true,
    );
    if (env && env.TMDB_CACHE) {
      await safeDeleteKvKeys(env, ctx, [CK.playback(userKey)]);
      bustUserStateBundle(userKey, env, ctx);
    }
  } catch {}
}
async function handleDropShow(request, env, ctx) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.error;
  const body = parsed.body || {};
  const showId = Number(body.id || body.showId);
  if (!Number.isFinite(showId) || showId <= 0)
    return authJson(auth, needsCookieUpdate, { error: "bad id" }, 400);
  const payload = { shows: [{ ids: { trakt: showId } }] };
  let result = null;
  try {
    const r = await fetchT(
      `${TRAKT_API}/users/hidden/dropped`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      },
      10000,
    );
    const detail = await r.text().catch(() => "");
    if (!r.ok) {
      return authJson(
        auth,
        needsCookieUpdate,
        { error: "HTTP " + r.status, detail },
        r.status >= 400 && r.status < 600 ? r.status : 502,
      );
    }
    try {
      result = JSON.parse(detail);
    } catch {
      result = {};
    }
  } catch {
    return authJson(
      auth,
      needsCookieUpdate,
      { error: "请求 Trakt 失败，请稍后重试" },
      502,
    );
  }
  try {
    await fetchT(
      `${TRAKT_API}/users/hidden/calendar`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      },
      8000,
    );
  } catch {}
  if (userKey) {
    const dropKey = `dropped:${userKey || "anon"}`;
    let nextIds = [showId];
    try {
      const prevRaw =
        env && env.TMDB_CACHE && !kvIsDown()
          ? await env.TMDB_CACHE.get(dropKey, { type: "json" })
          : null;
      const prevData =
        prevRaw && prevRaw.data !== undefined ? prevRaw.data : prevRaw;
      if (prevData && Array.isArray(prevData.ids)) {
        nextIds = [...new Set(prevData.ids.map(Number).concat(showId))];
      }
    } catch {}
    __droppedShowIdsMem.set(dropKey, { ids: nextIds, ts: Date.now() });
    await kvPutJSON(
      env,
      ctx,
      dropKey,
      { data: { ids: nextIds }, _ts: Date.now() },
      1800,
      false,
      true,
    );
    if (env && env.TMDB_CACHE) {
      await safeDeleteKvKeys(env, ctx, [CK.playback(userKey)]);
      bustUserStateBundle(userKey, env, ctx);
    }
  }
  await bustHomeUserCaches(userKey, env, ctx);
  const added =
    result && result.added && result.added.shows ? result.added.shows : 0;
  return authJson(auth, needsCookieUpdate, {
    ok: true,
    added,
    showId,
    message:
      added === 0
        ? "这部剧已经在弃看列表里了"
        : "已弃看，已从日历和继续观看移除",
    result,
  });
}
async function handleShowCalendar(request, env, ctx) {
  const url = new URL(request.url),
    showId = url.searchParams.get("id"),
    tmdbId = url.searchParams.get("tmdb");
  if (!showId || !/^\d+$/.test(showId))
    return Response.json({ error: "bad params" }, { status: 400 });
  const A = await authed(request, env, ctx, { strict: true });
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const seasons = await traktGet(
    `${TRAKT_API}/shows/${showId}/seasons?extended=full,episodes`,
    headers,
    2,
    userKey,
  );
  if (!Array.isArray(seasons))
    return Response.json({ error: "failed" }, { status: 502 });
  const zhTitles = {};
  let zhShowTitle = "";
  if (tmdbId && /^\d+$/.test(tmdbId) && env.TMDB_API_KEY) {
    try {
      const tmdbShow = await tmdbDetailCached(`/tv/${tmdbId}`, env, ctx);
      if (tmdbShow) {
        if (tmdbShow.name) zhShowTitle = tmdbShow.name;
        if (Array.isArray(tmdbShow.seasons)) {
          const realSeasons = tmdbShow.seasons.filter(
            (s) => s.season_number > 0,
          );
          const seasonDatas = [];
          for (let i = 0; i < realSeasons.length; i += 4) {
            const batch = realSeasons.slice(i, i + 4);
            const part = await Promise.all(
              batch.map((s) =>
                tmdbDetailCached(
                  `/tv/${tmdbId}/season/${s.season_number}`,
                  env,
                  ctx,
                ).catch(() => null),
              ),
            );
            seasonDatas.push(...part);
          }
          for (const sd of seasonDatas) {
            if (!sd || !Array.isArray(sd.episodes)) continue;
            for (const ep of sd.episodes) {
              const key = ep.season_number + "-" + ep.episode_number;
              if (ep.name) zhTitles[key] = ep.name;
            }
          }
        }
      }
    } catch {}
  }
  const episodes = [];
  for (const s of seasons) {
    if (!s || s.number <= 0) continue;
    if (!Array.isArray(s.episodes)) continue;
    for (const ep of s.episodes) {
      if (!ep.first_aired) continue;
      const key = ep.season + "-" + ep.number,
        zh = zhTitles[key];
      episodes.push({
        season: ep.season,
        number: ep.number,
        title: zh || ep.title || "",
        first_aired: ep.first_aired,
      });
    }
  }
  return authResp(
    auth,
    needsCookieUpdate,
    JSON.stringify({ episodes, title: zhShowTitle }),
    {
      extra: { "Cache-Control": CC_NO_STORE },
      contentType: "application/json; charset=utf-8",
    },
  );
}
function __nStat(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
function __pickLifetimeStats(s) {
  if (!s || typeof s !== "object" || s.__error) return null;
  // Flattened cache (from watched fallback or previous pick)
  if (
    typeof s.movies === "number" ||
    typeof s.shows === "number" ||
    typeof s.episodes === "number" ||
    typeof s.hours === "number"
  ) {
    const movies = __nStat(s.movies);
    const shows = __nStat(s.shows);
    const episodes = __nStat(s.episodes);
    const hours = __nStat(s.hours);
    if (!(movies || shows || episodes || hours)) return null;
    return { movies, shows, episodes, hours };
  }
  const mov = s.movies && typeof s.movies === "object" ? s.movies : null;
  const sho = s.shows && typeof s.shows === "object" ? s.shows : null;
  const eps = s.episodes && typeof s.episodes === "object" ? s.episodes : null;
  // Nested breakdown (classic Trakt stats)
  let movies = __nStat(mov && (mov.watched != null ? mov.watched : mov.plays));
  let shows = __nStat(sho && (sho.watched != null ? sho.watched : sho.plays));
  let episodes = __nStat(
    eps && (eps.watched != null ? eps.watched : eps.plays),
  );
  let minutes =
    __nStat(mov && mov.minutes) +
    __nStat(sho && sho.minutes) +
    __nStat(eps && eps.minutes);
  // Newer Trakt fields: root totals often populated when nested watched is 0
  const totalMinutes = __nStat(s.total_minutes);
  const totalPlays = __nStat(s.total_plays);
  if (totalMinutes > minutes) minutes = totalMinutes;
  // progress may carry aggregate minutes / plays on some accounts
  try {
    const prog = s.progress;
    if (prog && typeof prog === "object") {
      const pm = __nStat(prog.minutes || prog.total_minutes || prog.watched_minutes);
      if (pm > minutes) minutes = pm;
    }
  } catch {}
  let hours = minutes > 0 ? Math.round(minutes / 60) : __nStat(s.hours);
  // If nested counts are all 0 but root totals exist, surface plays as episodes proxy
  // so UI is not blank; watched-list fallback can refine movies/shows later.
  if (!(movies || shows || episodes) && (totalPlays > 0 || hours > 0)) {
    episodes = totalPlays > 0 ? totalPlays : episodes;
  }
  if (!(mov || sho || eps || totalMinutes || totalPlays || hours)) return null;
  return { movies, shows, episodes, hours };
}
function __lifetimeIsEmpty(p) {
  return !p || !(p.movies || p.shows || p.episodes || p.hours);
}
async function __fetchLifetimeStatsLive(headers, userKey) {
  try {
    const s = await traktFetch(`${TRAKT_API}/users/me/stats`, headers, {
      retries: 2,
      timeout: 10000,
      userKey,
      urgent: true,
    });
    if (!s || s.__error) return { raw: null, picked: null, err: s && s.__error };
    const p = __pickLifetimeStats(s);
    let debug = null;
    try {
      debug = {
        topKeys: Object.keys(s).slice(0, 16),
        movKeys: s.movies && typeof s.movies === "object" ? Object.keys(s.movies).slice(0, 12) : typeof s.movies,
        shoKeys: s.shows && typeof s.shows === "object" ? Object.keys(s.shows).slice(0, 12) : typeof s.shows,
        epKeys: s.episodes && typeof s.episodes === "object" ? Object.keys(s.episodes).slice(0, 12) : typeof s.episodes,
        movWatched: s.movies && s.movies.watched,
        movPlays: s.movies && s.movies.plays,
        movMinutes: s.movies && s.movies.minutes,
        epWatched: s.episodes && s.episodes.watched,
        epPlays: s.episodes && s.episodes.plays,
        epMinutes: s.episodes && s.episodes.minutes,
        total_minutes: s.total_minutes,
        total_plays: s.total_plays,
        progress: s.progress && typeof s.progress === "object" ? Object.keys(s.progress).slice(0, 12) : s.progress,
      };
    } catch {}
    return { raw: s, picked: p, err: null, debug };
  } catch (e) {
    return { raw: null, picked: null, err: String(e && e.message ? e.message : e) };
  }
}
/** Fallback when /users/me/stats is empty: count sync/watched lists */
async function __lifetimeFromWatched(headers, userKey) {
  try {
    let movies = await traktGet(
      `${TRAKT_API}/sync/watched/movies`,
      headers,
      1,
      userKey,
      { urgent: true },
    );
    let shows = await traktGet(
      `${TRAKT_API}/sync/watched/shows`,
      headers,
      1,
      userKey,
      { urgent: true },
    );
    let movieArr = Array.isArray(movies) && !movies.__error ? movies : [];
    let showArr = Array.isArray(shows) && !shows.__error ? shows : [];
    // Alternate endpoint if sync watched is empty (same data, different path)
    if (!movieArr.length && !showArr.length) {
      movies = await traktGet(
        `${TRAKT_API}/users/me/watched/movies`,
        headers,
        1,
        userKey,
        { urgent: true },
      );
      shows = await traktGet(
        `${TRAKT_API}/users/me/watched/shows`,
        headers,
        1,
        userKey,
        { urgent: true },
      );
      movieArr = Array.isArray(movies) && !movies.__error ? movies : [];
      showArr = Array.isArray(shows) && !shows.__error ? shows : [];
    }
    if (!movieArr.length && !showArr.length) {
      if ((movies && movies.__error) || (shows && shows.__error)) return null;
      return null;
    }
    let episodes = 0;
    for (const s of showArr) {
      if (!s) continue;
      if (Array.isArray(s.seasons)) {
        for (const season of s.seasons) {
          if (!season || !Array.isArray(season.episodes)) continue;
          for (const ep of season.episodes) {
            if (!ep) continue;
            if (ep.last_watched_at || (Number(ep.plays) || 0) > 0) episodes += 1;
          }
        }
      } else {
        const p = Number(s.plays);
        if (Number.isFinite(p) && p > 0) episodes += Math.floor(p);
      }
    }
    return {
      movies: movieArr.length,
      shows: showArr.length,
      episodes,
      hours: 0,
      __source: "watched",
    };
  } catch {
    return null;
  }
}
function __stripLifetimeMeta(p) {
  if (!p || typeof p !== "object") return p;
  const out = {
    movies: Number(p.movies) || 0,
    shows: Number(p.shows) || 0,
    episodes: Number(p.episodes) || 0,
    hours: Number(p.hours) || 0,
  };
  if (p.__source) out.__source = p.__source;
  if (p.__debug) out.__debug = p.__debug;
  return out;
}
async function __loadLifetimeStats(env, ctx, userKey, headers, opts = {}) {
  const forceLive = !!(opts && opts.forceLive);
  const wantDebug = !!(opts && opts.debug);
  const statsKey = CK.stats(userKey);
  let cachedPick = null;
  if (!forceLive) {
    try {
      const hit = memCacheGet(__summaryMem, statsKey);
      const p = __pickLifetimeStats(hit);
      if (p && !__lifetimeIsEmpty(p)) return __stripLifetimeMeta(p);
      if (p) cachedPick = p;
    } catch {}
    try {
      if (env && env.TMDB_CACHE && !kvIsDown()) {
        const st = reqKvStat(ctx);
        const raw = await env.TMDB_CACHE.get(statsKey, { type: "json" });
        kvMarkUp();
        if (st) {
          st.read++;
          if (raw == null) st.miss++;
          else st.hit++;
        }
        if (raw && !raw.miss) {
          const v = raw.data !== undefined ? raw.data : raw;
          // Skip poisoned all-zero stats cache
          const p = __pickLifetimeStats(v);
          if (p && !__lifetimeIsEmpty(p)) return __stripLifetimeMeta(p);
          if (p) cachedPick = p;
        }
        const lg = await env.TMDB_CACHE.get(CK.lastGood.stats(userKey), {
          type: "json",
        });
        if (st) {
          st.read++;
          if (lg == null) st.miss++;
          else st.hit++;
        }
        if (lg && !lg.miss) {
          const v = lg.data !== undefined ? lg.data : lg;
          const p = __pickLifetimeStats(v);
          if (p && !__lifetimeIsEmpty(p)) return __stripLifetimeMeta(p);
          if (p) cachedPick = p;
        }
      }
    } catch {}
  }
  if (isTraktRateLimited(userKey) && !forceLive) {
    return __stripLifetimeMeta(cachedPick);
  }
  const live = await __fetchLifetimeStatsLive(headers, userKey);
  if (live.picked && !__lifetimeIsEmpty(live.picked)) {
    try {
      if (live.raw) {
        kvPutJSON(
          env,
          ctx,
          statsKey,
          { data: live.raw, _ts: Date.now() },
          STATS_KV_TTL,
          false,
        );
        kvPutJSON(
          env,
          ctx,
          CK.lastGood.stats(userKey),
          { data: live.raw, _ts: Date.now() },
          LAST_GOOD_KV_TTL,
          false,
        );
        memCacheSet(__summaryMem, statsKey, live.raw, 240);
      }
    } catch {}
    const out = __stripLifetimeMeta(live.picked);
    out.__source = "stats";
    return out;
  }
  // /users/me/stats empty or failed → watched-list fallback
  if (!isTraktRateLimited(userKey)) {
    const fromWatched = await __lifetimeFromWatched(headers, userKey);
    if (fromWatched && !__lifetimeIsEmpty(fromWatched)) {
      try {
        memCacheSet(__summaryMem, statsKey, fromWatched, 120);
        kvPutJSON(
          env,
          ctx,
          statsKey,
          { data: fromWatched, _ts: Date.now(), __source: "watched" },
          Math.min(STATS_KV_TTL, 86400),
          false,
        );
      } catch {}
      return __stripLifetimeMeta(fromWatched);
    }
  }
  const fallback = live.picked || cachedPick;
  const out = __stripLifetimeMeta(fallback);
  if (out && wantDebug && live.debug) out.__debug = live.debug;
  if (out && live.err) out.__err = String(live.err).slice(0, 80);
  if (out && live.debug && __lifetimeIsEmpty(out)) out.__debug = live.debug;
  return out;
}
async function handleSummary(request, env, ctx) {
  const A = await authed(request, env, ctx, { strict: true });
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const url = new URL(request.url);
  const period = url.searchParams.get("period") === "year" ? "year" : "month";
  const now = new Date(Date.now() + BJ_OFFSET_MS);
  let ref = (url.searchParams.get("ref") || "").trim();
  if (period === "month") {
    if (!/^\d{4}-\d{2}$/.test(ref)) ref = now.toISOString().slice(0, 7);
  } else {
    if (!/^\d{4}$/.test(ref)) ref = String(now.getUTCFullYear());
  }
  const cacheKey = CK.summary(userKey, period, ref);
  const force = url.searchParams.get("force") === "1";
  if (!force) {
    const hit = memCacheGet(__summaryMem, cacheKey);
    if (hit !== undefined) {
      if (!hit.lifetime) {
        try {
          hit.lifetime = await __loadLifetimeStats(env, ctx, userKey, headers);
        } catch {}
      }
      return authJson(auth, needsCookieUpdate, hit);
    }
  }
  const currentRef =
    period === "month"
      ? now.toISOString().slice(0, 7)
      : String(now.getUTCFullYear());
  const isCurrentPeriod = ref === currentRef;
  const sumTtl = isCurrentPeriod ? 86400 * 2 : 86400 * 14;
  const sumSwr = isCurrentPeriod ? 3600 : 86400 * 2;
  const data = await cachedJSON(
    env,
    ctx,
    cacheKey,
    () => buildSummary(headers, period, ref, env, ctx, userKey),
    {
      ttl: sumTtl,
      missTtl: 300,
      swr: sumSwr,
      unwrap: true,
      jitter: 600,
      lastGoodKey: isCurrentPeriod ? CK.lastGood.summary(userKey, period, ref) : null,
      staleRetention: isCurrentPeriod ? KV_STALE_RETENTION : 86400,
      ...(force ? { bypass: true, revalidate: true } : {}),
    },
  );
  if (!data || data.__error) {
    let lifetime = null;
    try {
      lifetime = await __loadLifetimeStats(env, ctx, userKey, headers);
    } catch {}
    return authJson(auth, needsCookieUpdate, {
      error: (data && data.__error) || "empty",
      lifetime,
    });
  }
  try {
    let life = await __loadLifetimeStats(env, ctx, userKey, headers);
    // Month/year summary has activity but lifetime is empty → force one live stats pull
    const hasPeriod =
      (Number(data.movies) || 0) +
        (Number(data.shows) || 0) +
        (Number(data.episodes) || 0) +
        (Number(data.hours) || 0) >
      0;
    if (hasPeriod && __lifetimeIsEmpty(life)) {
      life = await __loadLifetimeStats(env, ctx, userKey, headers, {
        forceLive: true,
        debug: true,
      });
    }
    data.lifetime = life;
  } catch {}
  memCacheSet(__summaryMem, cacheKey, data, 240);
  return authJson(auth, needsCookieUpdate, data);
}
function summaryRange(period, ref) {
  const iso = (ms) => new Date(ms).toISOString();
  if (period === "year") {
    const y = Number(ref);
    return {
      start: iso(Date.UTC(y, 0, 1, 0, 0, 0, 0) - BJ_OFFSET_MS),
      end: iso(Date.UTC(y, 11, 31, 23, 59, 59, 999) - BJ_OFFSET_MS),
      label: `${y} 年`,
    };
  }
  const [ys, m] = ref.split("-");
  const y = Number(ys), mo = Number(m);
  return {
    start: iso(Date.UTC(y, mo - 1, 1, 0, 0, 0, 0) - BJ_OFFSET_MS),
    end: iso(Date.UTC(y, mo, 0, 23, 59, 59, 999) - BJ_OFFSET_MS),
    label: `${y} 年 ${mo} 月`,
  };
}
async function fetchHistoryRange(headers, start, end, userKey) {
  const out = [];
  const limit = 100;
  for (let page = 1; page <= 3; page++) {
    if (page > 1) await sleep(80);
    if (isTraktRateLimited(userKey)) {
      return out.length ? out : null; // 已有部分页则返回，否则 null 走缓存
    }
    const qs = `extended=full&page=${page}&limit=${limit}&start_at=${encodeURIComponent(start)}&end_at=${encodeURIComponent(end)}`;
    const data = await traktFetch(
      `${TRAKT_API}/users/me/history?${qs}`,
      headers,
      {
        retries: 0,
        timeout: 12000,
        userKey,
      },
    );
    if (!data || data.__error) {
      if (page === 1)
        return { __error: (data && data.__error) || "fetch failed" };
      break;
    }
    if (!Array.isArray(data)) return { __error: "invalid response" };
    if (!data.length) break;
    out.push(...data);
    if (data.length < limit) break;
  }
  return out;
}
async function buildSummary(headers, period, ref, env, ctx, userKey) {
  const { start, end, label } = summaryRange(period, ref);
  const items = await fetchHistoryRange(headers, start, end, userKey);
  if (!Array.isArray(items))
    return { __error: (items && items.__error) || "fetch failed" };
  const moviePlays = new Map();
  const showEpisodes = new Map();
  const dayCount = new Map();
  let totalMinutes = 0,
    episodePlays = 0;
  for (const it of items) {
    if (!it) continue;
    const watchedAt = it.watched_at || "";
    let day = "";
    if (watchedAt) {
      try {
        const d = new Date(watchedAt);
        day = new Date(d.getTime() + BJ_OFFSET_MS)
          .toISOString()
          .slice(0, 10);
      } catch {}
    }
    if (day) dayCount.set(day, (dayCount.get(day) || 0) + 1);
    if (it.type === "movie" || it.movie) {
      const m = it.movie || {};
      const traktId = m.ids && m.ids.trakt;
      const tmdbId = m.ids && m.ids.tmdb;
      const id = traktId || tmdbId || (m.ids && m.ids.imdb) || m.title;
      if (!id) continue;
      const key = String(id);
      const runtime = Number(m.runtime) || 0;
      const prev = moviePlays.get(key) || {
        title: m.title || "未知电影",
        year: m.year || "",
        plays: 0,
        minutes: 0,
        tmdb: tmdbId || null,
        traktId: traktId || null,
      };
      prev.plays += 1;
      prev.minutes += runtime;
      if (!prev.traktId && traktId) prev.traktId = traktId;
      if (!prev.tmdb && tmdbId) prev.tmdb = tmdbId;
      totalMinutes += runtime;
      moviePlays.set(key, prev);
    } else if (it.type === "episode" || it.episode || it.show) {
      const s = it.show || {},
        e = it.episode || {};
      const traktId = s.ids && s.ids.trakt,
        tmdbId = s.ids && s.ids.tmdb;
      const sid = traktId || tmdbId || s.title;
      if (!sid) continue;
      const key = String(sid);
      const runtime = Number(e.runtime) || Number(s.runtime) || 0;
      const prev = showEpisodes.get(key) || {
        title: s.title || "未知剧集",
        year: s.year || "",
        epKeys: new Set(),
        plays: 0,
        minutes: 0,
        tmdb: tmdbId || null,
        traktId: traktId || null,
      };
      const epKey =
        e.season != null && e.number != null
          ? `${e.season}-${e.number}`
          : `p${prev.plays}`;
      prev.epKeys.add(epKey);
      prev.plays += 1;
      prev.minutes += runtime;
      if (!prev.traktId && traktId) prev.traktId = traktId;
      if (!prev.tmdb && tmdbId) prev.tmdb = tmdbId;
      episodePlays += 1;
      totalMinutes += runtime;
      showEpisodes.set(key, prev);
    }
  }
  let busiest = null;
  for (const [d, n] of dayCount) {
    if (!busiest || n > busiest.count) busiest = { date: d, count: n };
  }
  let topMovies = [...moviePlays.values()]
    .sort((a, b) => b.plays - a.plays || b.minutes - a.minutes)
    .slice(0, 8);
  let topShows = [...showEpisodes.values()]
    .map((s) => ({
      title: s.title,
      year: s.year,
      episodes: s.epKeys.size,
      plays: s.plays,
      minutes: s.minutes,
      tmdb: s.tmdb,
      traktId: s.traktId,
    }))
    .sort((a, b) => b.episodes - a.episodes || b.plays - a.plays)
    .slice(0, 8);
  async function zhTitle(kind, item) {
    const fallback = item.title || "";
    if (!env || !env.TMDB_API_KEY) return fallback;
    try {
      if (item.tmdb) {
        const d = await tmdbGet(tmdbUrl(`/${kind}/${item.tmdb}`, env));
        const name = d && (d.title || d.name);
        if (name && name.trim()) return name.trim();
      }
      if (fallback) {
        const extra = { query: fallback };
        if (item.year) extra.year = item.year;
        const search = await tmdbGet(tmdbUrl(`/search/${kind}`, env, extra));
        const hit =
          search && search.results && search.results[0]
            ? search.results[0]
            : null;
        if (hit) {
          const name = hit.title || hit.name;
          if (name && name.trim()) {
            if (!item.tmdb && hit.id) item.tmdb = hit.id;
            return name.trim();
          }
        }
      }
    } catch {}
    return fallback;
  }
  await Promise.all([
    ...topMovies.map(async (m, i) => {
      topMovies[i] = { ...m, title: await zhTitle("movie", m) };
    }),
    ...topShows.map(async (s, i) => {
      topShows[i] = { ...s, title: await zhTitle("tv", s) };
    }),
  ]);
  topMovies = topMovies.map((m) => ({
    title: m.title,
    year: m.year,
    plays: m.plays,
    minutes: m.minutes,
    detailType: "movie",
    detailId: m.tmdb ? "tmdb-" + m.tmdb : m.traktId ? String(m.traktId) : null,
  }));
  topShows = topShows.map((s) => ({
    title: s.title,
    year: s.year,
    episodes: s.episodes,
    plays: s.plays,
    minutes: s.minutes,
    detailType: "show",
    detailId: s.tmdb ? "tmdb-" + s.tmdb : s.traktId ? String(s.traktId) : null,
  }));
  const days = [...dayCount.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));
  let prevRef = null,
    nextRef = null;
  if (period === "month") {
    const [y, m] = ref.split("-").map(Number);
    const prev = new Date(Date.UTC(y, m - 2, 1));
    const next = new Date(Date.UTC(y, m, 1));
    prevRef = `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}`;
    nextRef = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
  } else {
    const y = Number(ref);
    prevRef = String(y - 1);
    nextRef = String(y + 1);
  }
  return {
    period,
    ref,
    label,
    prevRef,
    nextRef,
    movies: moviePlays.size,
    moviePlays: [...moviePlays.values()].reduce((s, x) => s + x.plays, 0),
    shows: showEpisodes.size,
    episodes: episodePlays,
    uniqueEpisodes: [...showEpisodes.values()].reduce(
      (s, x) => s + x.epKeys.size,
      0,
    ),
    minutes: totalMinutes,
    hours: Math.round(totalMinutes / 60),
    busiest,
    topMovies,
    topShows,
    days,
    truncated: items.length >= 300,
    sampleSize: items.length,
    diag: {
      start,
      end,
      items: items.length,
      truncated: items.length >= 300,
    },
  };
}
function handleSplash() {
  const html = `<!DOCTYPE html><html lang="zh-CN" style="background:#050508;color-scheme:dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#050508"><meta name="color-scheme" content="dark"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><title>MineTrakt</title><style>html,body{margin:0;background:#050508;height:100%;min-height:100dvh;overflow:hidden;color:#eee}.sp{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#050508}.si{display:flex;flex-direction:column;align-items:center;gap:12px}.mk{width:72px;height:72px;border-radius:18px;background:#1a1028;display:flex;align-items:center;justify-content:center}.sn{font:800 1.15rem -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}.sb{width:96px;height:3px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}.sf{width:40%;height:100%;background:#a78bfa;animation:b .9s linear infinite}@keyframes b{to{transform:translateX(250%)}}</style></head><body><div class="sp"><div class="si"><div class="mk"><svg viewBox="0 0 48 48" width="36" height="36" fill="#a78bfa"><path d="M16 12v24l20-12z"/></svg></div><div class="sn">MineTrakt</div><div class="sb"><div class="sf"></div></div></div></div><script>requestAnimationFrame(function(){var l=document.createElement("link");l.rel="prefetch";l.href="/home?ns=1";document.head.appendChild(l);setTimeout(function(){location.replace("/home?ns=1");},80);});</script></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
async function handleHome(request, env, ctx) {
  const url = new URL(request.url);
  let initialDetail = url.searchParams.get("d");
  if (!initialDetail && url.pathname.startsWith("/detail/")) {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length === 3) initialDetail = parts[1] + "/" + parts[2];
  }
  const cookieAuth = readAuth(request);
  if (!cookieAuth) return Response.redirect(new URL("/login", url), 302);
  const profileHint = readProfileHint(request);
  const skipSplash = url.searchParams.get('ns') === '1';
  return streamHomeShell(initialDetail, profileHint, skipSplash);
}
function assetPreloadLinkHeader() {
  return [
    `</app.css?v=${APP_CSS_VERSION}>; rel=preload; as=style`,
    `</app.js?v=${appJsVer()}>; rel=preload; as=script`,
  ].join(", ");
}
async function handleLogin(request, env, ctx) {
  const url = new URL(request.url);
  if (readAuth(request)) return Response.redirect(new URL("/home", url), 302);
  const posters = await loginTrendingPosters(env, ctx);
  const resp = html(renderLoginPage(posters));
  resp.headers.set("Link", assetPreloadLinkHeader());
  return resp;
}
async function loginTrendingPosters(env, ctx) {
  const collect = (data) =>
    (data && data.results ? data.results : [])
      .map((x) => x && x.poster_path)
      .filter(Boolean);
  let paths = [];
  try {
    if (env && env.TMDB_API_KEY) {
      const data = await cachedJSON(
        env,
        ctx,
        "tmdb:trending:all:week:login",
        async () => {
          const r = await fetch(tmdbUrl("/trending/all/week", env), { cf: { cacheTtl: 3600 } });
          if (!r.ok) return null;
          return r.json();
        },
        { ttl: 6 * 3600, swr: true, revalidate: true },
      );
      paths = collect(data);
      if (paths.length < 24) {
        const data2 = await cachedJSON(
          env,
          ctx,
          "tmdb:popular:movies:login",
          async () => {
            const r = await fetch(tmdbUrl("/movie/popular", env), { cf: { cacheTtl: 3600 } });
            if (!r.ok) return null;
            return r.json();
          },
          { ttl: 6 * 3600, swr: true, revalidate: true },
        );
        const seen = new Set(paths);
        for (const p of collect(data2)) {
          if (!seen.has(p)) {
            paths.push(p);
            seen.add(p);
          }
        }
      }
    }
  } catch {}
  return paths.slice(0, 32);
}
function handleAuthStatus(request) {
  const authed = !!readAuth(request);
  return new Response(JSON.stringify({ loggedIn: authed }), {
    status: authed ? 200 : 401,
    headers: {
      "Content-Type": CT_JSON,
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
function streamHomeShell(initialDetail, profileHint, skipSplash) {
  const cfg = {
    loggedIn: true,
    initialDetail: initialDetail || "",
    profileHint: profileHint || null,
  };
  const cfgJson = JSON.stringify(cfg).replace(/</g, "\\u003c");
  const boot = initialDetail
    ? `<script>window.__initialDetail=${jsStr(initialDetail)};<\/script>`
    : "";
  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      try {
        controller.enqueue(
          enc.encode(
            `<!DOCTYPE html><html lang="zh-CN"><head>${commonHeadMeta()}<link rel="preconnect" href="https://walter.trakt.tv"><link rel="dns-prefetch" href="https://walter.trakt.tv"><link rel="stylesheet" href="/app.css?v=${APP_CSS_VERSION}"><link rel="preload" href="/app.js?v=${appJsVer()}" as="script" fetchpriority="high"><style>${splashCriticalCss()}</style><style>${INLINE_CRITICAL_CSS}</style><script>window.__splashT0=Date.now();window.__splashHidden=false;window.__primaryBootP=null;try{window.__primaryBootP=fetch('/api/home-data?part=playback',{credentials:'same-origin',cache:'no-store'}).then(function(r){if(r.status===401){location.href='/login';return null;}if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(d){window.__primaryBoot=d;return d;}).catch(function(){return null;});}catch(e){}window.__metaBootP=null;try{window.__metaBootP=fetch('/api/home-data?part=meta',{credentials:'same-origin',cache:'no-store'}).then(function(r){if(!r.ok)return null;return r.json();}).catch(function(){return null;});}catch(e){}</script></head><body style="margin:0;min-height:100vh;min-height:100dvh">${skipSplash ? "" : `<div id="splash" class="splash"><div class="si"><div class="mk"><svg viewBox="0 0 48 48" width="36" height="36" fill="#a78bfa"><path d="M16 12v24l20-12z"/></svg></div><div class="sn">MineTrakt</div><div class="sb"><div class="sf"></div></div></div></div>`}`,
          ),
        );
        controller.enqueue(
          enc.encode(renderHomeSkeleton(initialDetail, profileHint)),
        );
        controller.enqueue(
          enc.encode(
            `<script>(function(){try{var v=localStorage.getItem('mt:pb6');if(!v)return;var o=JSON.parse(v);if(!o||(o._exp&&o._exp<Date.now()))return;var d=o.data||o;var html=d&&d.playbackHScrollHtml;if(!html)return;var el=document.getElementById('playback-hscroll');if(el){el.innerHTML=html;window.__earlyPbApplied=1;}}catch(e){}})();<\/script>`,
          ),
        );
        controller.enqueue(
          enc.encode(
            `<script>window.__HOME_CONFIG__=${cfgJson};<\/script>${boot}` +
              pageTail(),
          ),
        );
      } catch (e) {}
      controller.close();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": CT_HTML,
      "X-App-Version": "v" + APP_VERSION,
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
      "X-Content-Type-Options": "nosniff",
      Link: assetPreloadLinkHeader(),
    },
  });
}
async function getUserActivitySig(
  headers,
  env,
  ctx,
  userKey,
  force = false,
  srcTracker = null,
) {
  if (!userKey || userKey === "anon") return null;
  const result = await cachedJSON(
    env,
    ctx,
    `act:${userKey}`,
    async () => {
      const a = await traktFetch(`${TRAKT_API}/sync/last_activities`, headers, {
        retries: 1,
        timeout: 6000,
        userKey,
      });
      if (!a || a.__error) return null;
      const sig = [
        (a.movies && a.movies.watched_at) || "",
        (a.episodes && a.episodes.watched_at) || "",
        (a.shows && a.shows.watched_at) || "",
        (a.seasons && a.seasons.watched_at) || "",
        (a.watchlist && a.watchlist.updated_at) || "",
        (a.episodes && a.episodes.paused_at) || "",
        (a.movies && a.movies.paused_at) || "",
        (a.episodes && a.episodes.collected_at) || "",
        (a.movies && a.movies.collected_at) || "",
      ].join("|");
      const playbackTs =
        [
          a.episodes && a.episodes.paused_at,
          a.episodes && a.episodes.watched_at,
          a.movies && a.movies.paused_at,
          a.movies && a.movies.watched_at,
        ]
          .filter((t) => t && String(t).trim())
          .sort()
          .pop() || null;
      const watchedAt =
        [a.episodes && a.episodes.watched_at, a.movies && a.movies.watched_at]
          .filter((t) => t && String(t).trim())
          .sort()
          .pop() || null;
      return { sig, playbackTs, watchedAt };
    },
    {
      ttl: 180,
      missTtl: 30,
      swr: true,
      revalidate: false,
      jitter: 20,
      memFreshMs: 3000,
      userKey,
      ...(srcTracker ? { sourceTracker: srcTracker } : {}),
      ...(force ? { bypass: true } : {}),
    },
  );
  return result;
}
async function __activityDiffers(headers, env, ctx, userKey) {
  if (!userKey) return false;
  try {
    const cur = await getUserActivitySig(headers, env, ctx, userKey);
    if (!cur || !cur.sig) return false;
    const syncState = await readSyncState(env, userKey, ctx);
    const lastWatched =
      syncState && typeof syncState.watchedAt === "string"
        ? syncState.watchedAt
        : null;
    if (cur.watchedAt && lastWatched) return lastWatched !== cur.watchedAt;
    const last =
      syncState && typeof syncState.sig === "string" ? syncState.sig : null;
    return !!(last && last !== cur.sig);
  } catch {
    return false;
  }
}
const __lastUserState = new Map();
const __droppedShowIdsMem = new Map();
const DROPPED_MEM_TTL = 15000;
const __droppedShowIdsNegative = new Map();
const DROPPED_NEGATIVE_TTL = 5 * 60 * 1000;
async function getDroppedShowIds(headers, env, ctx, userKey) {
  const key = `dropped:${userKey || "anon"}`;
  const now = Date.now();
  const mem = __droppedShowIdsMem.get(key);
  if (mem && now - mem.ts < DROPPED_MEM_TTL) return droppedIdsToSet(mem);
  const negAt = __droppedShowIdsNegative.get(key);
  if (negAt && now - negAt < DROPPED_NEGATIVE_TTL) {
    if (mem) return droppedIdsToSet(mem);
    return new Set();
  }
  const data = await cachedJSON(
    env,
    ctx,
    key,
    async () => {
      if (isTraktRateLimited(userKey)) return null; // 限流：走缓存
      if (traktBudgetCheck(userKey) > 0) {
        return null; // 预算不足：用旧缓存，勿写入错误对象
      }
      traktBudgetTake(userKey);
      const ids = new Set();
      const at = {};
      try {
        for (const mediaType of ["show", "movie"]) {
        for (let page = 1; page <= 2; page++) {
          if (page > 1) await sleep(50);
          if (isTraktRateLimited(userKey)) return null; // 限流：走缓存
          const r = await fetchT(
            `${TRAKT_API}/users/hidden/dropped?type=${mediaType}&page=${page}&limit=100`,
            { headers },
            8000,
          );
          if (r.status === 429) {
            consumeRetryAfter(r, userKey);
            return { __error: "HTTP 429" };
          }
          if (!r.ok) return { __error: "HTTP " + r.status };
          const arr = await r.json();
          if (!Array.isArray(arr)) return { __error: "invalid response" };
          if (!arr.length) break;
          for (const it of arr) {
            const obj = (it && (it.show || it.movie)) || null;
            const id = obj && obj.ids && obj.ids.trakt;
            if (id) {
              ids.add(Number(id));
              const dts = it && it.dropped_at ? Date.parse(it.dropped_at) : NaN;
              if (Number.isFinite(dts) && dts > 0) at[Number(id)] = dts;
            }
          }
          if (arr.length < 100) break;
        }
        }
      } catch (e) {
        return { __error: String(e) };
      } finally {
        traktBudgetRelease();
      }
      return { ids: [...ids], at };
    },
    {
      ttl: 900,
      missTtl: 300,
      swr: true,
      memOnly: false,
      jitter: 600,
      unwrap: true,
    },
  );
  if (data && Array.isArray(data.ids)) {
    const ids = data.ids.map(Number);
    const at = data.at && typeof data.at === "object" ? data.at : {};
    __droppedShowIdsMem.set(key, { ids, at, ts: now });
    __droppedShowIdsNegative.delete(key);
    if (__droppedShowIdsMem.size > 500) {
      const it = __droppedShowIdsMem.keys();
      for (let i = 0; i < 100; i++) {
        const k = it.next().value;
        if (k) __droppedShowIdsMem.delete(k);
      }
    }
    return droppedIdsToSet({ ids, at });
  }
  __droppedShowIdsNegative.set(key, now);
  if (__droppedShowIdsNegative.size > 500) {
    const it = __droppedShowIdsNegative.keys();
    for (let i = 0; i < 100; i++) {
      const k = it.next().value;
      if (k) __droppedShowIdsNegative.delete(k);
    }
  }
  if (mem) return droppedIdsToSet(mem);
  return new Set();
}
const USER_STATE_KV_TTL = 300;
const SYNC_STATE_MEM_TTL_MS = 5000;
const __syncStateMem = new Map();
function syncStateMemGet(key) {
  const e = __syncStateMem.get(key);
  if (!e) return undefined;
  if (Date.now() - e.at > SYNC_STATE_MEM_TTL_MS) {
    __syncStateMem.delete(key);
    return undefined;
  }
  return e.data;
}
function syncStateMemSet(key, data) {
  __syncStateMem.set(key, { data, at: Date.now() });
  if (__syncStateMem.size > 800) {
    const it = __syncStateMem.keys();
    for (let i = 0; i < 200; i++) {
      const k = it.next().value;
      if (k === undefined) break;
      __syncStateMem.delete(k);
    }
  }
}
async function readSyncState(env, userKey, ctx) {
  const key = CK.syncState(userKey);
  const mem = syncStateMemGet(key);
  if (mem !== undefined) {
    const st = reqKvStat(ctx);
    if (st) st.dedup++;
    return mem;
  }
  if (!env || !env.TMDB_CACHE || kvIsDown()) return null;
  return singleFlight(key, async () => {
    const mem2 = syncStateMemGet(key);
    if (mem2 !== undefined) return mem2;
    const st = reqKvStat(ctx);
    try {
      const raw = await env.TMDB_CACHE.get(key, kvReadOpts(key, env));
      kvMarkUp();
      if (st) {
        st.read++;
        if (raw == null) st.miss++;
        else st.hit++;
      }
      if (raw && !raw.miss) {
        const v = raw.data !== undefined ? raw.data : raw;
        if (v && typeof v === "object" && !Array.isArray(v)) {
          kvRemember(key, { data: v, _ts: (raw && raw._ts) || Date.now() });
          syncStateMemSet(key, v);
          return v;
        }
      }
    } catch (e) {
      kvMarkDown(e);
      if (st) {
        st.read++;
        st.err++;
      }
    }
    syncStateMemSet(key, null);
    return null;
  });
}
async function writeSyncState(env, ctx, userKey, patch, persist = true) {
  if (!persist) return;
  const key = CK.syncState(userKey);
  let prev = {};
  const memPrev = syncStateMemGet(key);
  if (memPrev !== undefined) {
    if (memPrev && typeof memPrev === "object" && !Array.isArray(memPrev)) {
      prev = memPrev;
    }
  } else if (env && env.TMDB_CACHE && !kvIsDown()) {
    const st = reqKvStat(ctx);
    try {
      const raw = await env.TMDB_CACHE.get(key, kvReadOpts(key, env));
      kvMarkUp();
      if (st) {
        st.read++;
        if (raw == null) st.miss++;
        else st.hit++;
      }
      const v = raw && raw.data !== undefined ? raw.data : raw;
      if (v && typeof v === "object" && !Array.isArray(v)) {
        prev = v;
        syncStateMemSet(key, v);
      }
    } catch (e) {
      kvMarkDown(e);
      if (st) {
        st.read++;
        st.err++;
      }
    }
  }
  const next = { ...prev, ...(patch || {}) };
  let coreChanged = false;
  const fields = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const k of fields) {
    if (k === "at" || k === "_ts") continue;
    if ((prev[k] != null ? prev[k] : null) !== (next[k] != null ? next[k] : null)) {
      coreChanged = true;
      break;
    }
  }
  kvRemember(key, { data: next, _ts: Date.now() });
  syncStateMemSet(key, next);
  if (!coreChanged && prev.sig) return;
  kvPutJSON(env, ctx, key, { data: next }, 86400 * 30, false);
}
function userStateCacheKey(userKey) {
  return `us:v1:${userKey || "anon"}`;
}
function droppedIdsToSet(src) {
  const arr = Array.isArray(src)
    ? src
    : src && Array.isArray(src.ids)
      ? src.ids
      : [];
  const set = new Set(arr.map(Number).filter(Number.isFinite));
  const at =
    !Array.isArray(src) && src && src.at && typeof src.at === "object"
      ? src.at
      : null;
  if (at) set.__at = at;
  return set;
}
function droppedStateToSet(state) {
  if (!state) return new Set();
  if (Array.isArray(state)) return droppedIdsToSet(state);
  const set = droppedIdsToSet(
    Array.isArray(state.droppedIds) ? state.droppedIds : [],
  );
  if (state.droppedAt && typeof state.droppedAt === "object")
    set.__at = state.droppedAt;
  return set;
}
function watchedStateToSet(watched) {
  const ids =
    watched && Array.isArray(watched.ids)
      ? watched.ids
      : Array.isArray(watched)
        ? watched
        : [];
  const set = new Set(ids.map(Number).filter(Number.isFinite));
  if (watched && watched.showLastAt && typeof watched.showLastAt === "object") {
    set.__showLastAt = watched.showLastAt;
  }
  if (watched && watched.byShow && typeof watched.byShow === "object") {
    set.__byShow = watched.byShow;
  }
  if (watched && watched.dataTs) set.__dataTs = Number(watched.dataTs) || 0;
  return set;
}
async function getUserStateBundle(headers, env, ctx, userKey, force = false) {
  const key = userStateCacheKey(userKey);
  if (!force && userKey) {
    const mem = __lastUserState.get(userKey);
    if (mem && mem.watched) return mem;
  }
  const data = await cachedJSON(
    env,
    ctx,
    key,
    async () => {
      const [droppedSet, watchedRaw, hideMapRaw] = await Promise.all([
        getDroppedShowIds(headers, env, ctx, userKey).catch(() => new Set()),
        getWatchedEpisodeIds(headers, env, ctx, userKey, force).catch(
          () => null,
        ),
        getCwHideMap(env, ctx, userKey).catch(() => ({})),
      ]);
      let watched = { ids: [], showLastAt: {}, byShow: {}, dataTs: 0 };
      if (watchedRaw instanceof Set) {
        watched = {
          ids: [...watchedRaw].map(Number),
          showLastAt: watchedRaw.__showLastAt || {},
          byShow: watchedRaw.__byShow || {},
          dataTs: Number(watchedRaw.__dataTs) || 0,
        };
      } else if (watchedRaw && Array.isArray(watchedRaw.ids)) {
        watched = {
          ids: watchedRaw.ids.map(Number),
          showLastAt: watchedRaw.showLastAt || {},
          byShow: watchedRaw.byShow || {},
          dataTs: Number(watchedRaw.dataTs) || 0,
        };
      } else if (Array.isArray(watchedRaw)) {
        watched = { ids: watchedRaw.map(Number), showLastAt: {}, byShow: {}, dataTs: 0 };
      } else {
        const prev = __lastUserState.get(userKey);
        if (prev && prev.watched) watched = prev.watched;
      }
      const bundle = {
        droppedIds: droppedSet ? [...droppedSet].map(Number) : [],
        droppedAt: (droppedSet && droppedSet.__at) || {},
        watched,
        hideMap:
          hideMapRaw &&
          typeof hideMapRaw === "object" &&
          !Array.isArray(hideMapRaw)
            ? hideMapRaw
            : {},
      };
      if (watchedRaw) {
        __lastUserState.set(userKey, bundle);
        if (__lastUserState.size > 500) {
          const it = __lastUserState.keys();
          for (let i = 0; i < 100; i++) {
            const k = it.next().value;
            if (k) __lastUserState.delete(k);
          }
        }
      }
      return bundle;
    },
    {
      ttl: USER_STATE_KV_TTL,
      missTtl: 60,
      swr: true,
      jitter: 60,
      unwrap: true,
      bypass: !!force,
      revalidate: !!force,
      memOnly: true,
    },
  );
  if (!data) {
    return {
      droppedIds: [],
      watched: { ids: [], showLastAt: {} },
      hideMap: {},
    };
  }
  return data;
}
async function getWatchedShowsFull(headers, env, ctx, userKey, force = false) {
  const src = { fromCache: null, age: 0 };
  const data = await cachedJSON(
    env,
    ctx,
    CK.watchedShows(userKey || "anon"),
    async () => {
      if (isTraktRateLimited(userKey)) return null; // 限流：不写错误对象，交给 lastGood/SWR
      try {
        let r = null;
        let url = `${TRAKT_API}/sync/watched/shows?extended=full`;
        for (let i = 0; i < 3; i++) {
          r = await fetchT(url, { headers }, 20000, userKey);
          if (!r || r.status !== 429) break;
          consumeRetryAfter(r, userKey);
          if (isTraktRateLimited(userKey)) break;
          await backoff(i, 1000, 500);
        }
        if (r && !r.ok && r.status >= 400 && url.indexOf("extended") >= 0) {
          url = `${TRAKT_API}/sync/watched/shows`;
          r = await fetchT(url, { headers }, 20000, userKey);
        }
        if (!r || r.status === 429) return { __error: "HTTP 429" };
        if (!r.ok) return { __error: "HTTP " + r.status };
        const arr = await r.json();
        if (!Array.isArray(arr)) return { items: [] };
        return { items: arr };
      } catch (e) {
        return { __error: String(e) };
      }
    },
    {
      ttl: 900,
      missTtl: 300,
      swr: true,
      jitter: 600,
      sourceTracker: src,
      userKey,
      lastGoodKey: CK.lastGood.watchedShows(userKey || "anon"),
      ...(force ? { bypass: true, revalidate: true } : {}),
    },
  );
  return data && Array.isArray(data.items) ? data.items : null;
}
function bustUserStateBundle(userKey, env, ctx) {
  if (!userKey) return;
  const key = userStateCacheKey(userKey);
  __kvMemStale.delete(key);
  dropInflight(key);
  __kvLastPut.delete(key);
}
function safeDeleteKvKeys(env, ctx, keys) {
  const list = [...new Set((keys || []).filter(Boolean))];
  if (!list.length) return Promise.resolve();
  for (const k of list) {
    __kvMemStale.delete(k);
    __kvLastPut.delete(k);
    __syncStateMem.delete(k);
    __imgMapMem.delete(k);
    dropInflight(k);
  }
  if (!env || !env.TMDB_CACHE) return Promise.resolve();
  const st = reqKvStat(ctx);
  if (st) st.del += list.length;
  const p = Promise.allSettled(list.map((k) => env.TMDB_CACHE.delete(k)))
    .then(() => kvMarkUp())
    .catch((e) => {
      kvMarkDown(e);
    });
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
  return p;
}
const __lastWatchedEp = new Map();
function rememberWatchedEp(userKey, set) {
  if (!userKey || !set) return;
  __lastWatchedEp.set(userKey, set);
  if (__lastWatchedEp.size > 500) {
    const it = __lastWatchedEp.keys();
    for (let i = 0; i < 100; i++) {
      const k = it.next().value;
      if (k) __lastWatchedEp.delete(k);
    }
  }
}
async function getWatchedMovieIds(headers, env, ctx, userKey, force = false) {
  if (!userKey) return new Set();
  const raw = await cachedJSON(
    env,
    ctx,
    CK.watchedMovies(userKey),
    async () => {
      if (isTraktRateLimited(userKey)) return null; // 限流：不写错误对象，交给 lastGood/SWR
      try {
        const res = await fetchT(
          `${TRAKT_API}/sync/watched/movies`,
          { headers },
          20000,
        );
        if (res.status === 429) {
          consumeRetryAfter(res, userKey);
          return null;
        }
        if (!res.ok) return null;
        const arr = await res.json();
        if (!Array.isArray(arr)) return null;
        const ids = [];
        for (const w of arr) {
          const id = w && w.movie && w.movie.ids && w.movie.ids.trakt;
          if (id != null) ids.push(Number(id));
        }
        return { ids };
      } catch {
        return null;
      }
    },
    {
      ttl: 180,
      missTtl: 300,
      swr: 0,
      jitter: 300,
      userKey,
      ...(force ? { bypass: true, revalidate: true } : {}),
    },
  );
  const ids = raw && Array.isArray(raw.ids) ? raw.ids : [];
  return new Set(ids.map(Number).filter(Number.isFinite));
}
async function getWatchedEpisodeIds(headers, env, ctx, userKey, force = false) {
  const src = { fromCache: null, age: 0 };
  const raw = await cachedJSON(
    env,
    ctx,
    CK.watchedEpisodes(userKey || "anon"),
    async () => {
      if (isTraktRateLimited(userKey)) return null; // 限流：不写错误对象，交给 lastGood/SWR
      try {
        const epRes = await fetchT(
          `${TRAKT_API}/sync/watched/episodes`,
          { headers },
          20000,
        );
        if (epRes.status === 429) {
          consumeRetryAfter(epRes, userKey);
          return null;
        }
        if (!epRes.ok) return null;
        const arr = await epRes.json();
        if (!Array.isArray(arr)) return null;
        const out = [];
        const showLastAt = {};
        const byShow = {};
        for (const w of arr) {
          const id = w && w.episode && w.episode.ids && w.episode.ids.trakt;
          if (id != null) out.push(Number(id));
          const sid = w && w.show && w.show.ids && w.show.ids.trakt;
          const at =
            w && w.last_watched_at ? Date.parse(w.last_watched_at) : NaN;
          bumpShowLastAt(showLastAt, sid, at);
          const sn = w && w.episode && w.episode.season;
          const en = w && w.episode && w.episode.number;
          if (sid != null && sn != null && en != null) {
            const sk = String(sid);
            const seasonKey = String(Number(sn));
            const epKey = String(Number(en));
            if (!byShow[sk]) byShow[sk] = {};
            if (!byShow[sk][seasonKey]) byShow[sk][seasonKey] = {};
            byShow[sk][seasonKey][epKey] = 1;
          }
        }
        return { ids: out, showLastAt, byShow };
      } catch {
        return null;
      }
    },
    {
      ttl: 180,
      missTtl: 300,
      swr: 0,
      jitter: 300,
      sourceTracker: src,
      userKey,
      lastGoodKey: CK.lastGood.watchedEpisodes(userKey || "anon"),
      ...(force ? { bypass: true, revalidate: true } : {}),
    },
  );
  let pending = null;
  try {
    pending = await readPendingWatched(env, userKey, ctx);
  } catch {}
  if (!raw) {
    const fallback = __lastWatchedEp.get(userKey || "anon");
    if (pending) {
      const merged = mergeWatchedPayload(
        fallback
          ? {
              ids: [...fallback],
              byShow: fallback.__byShow || {},
              showLastAt: fallback.__showLastAt || {},
            }
          : null,
        pending,
      );
      const s = new Set((merged.ids || []).map(Number));
      if (merged.byShow) s.__byShow = merged.byShow;
      if (merged.showLastAt) s.__showLastAt = merged.showLastAt;
      s.__dataTs = Date.now();
      rememberWatchedEp(userKey, s);
      return s;
    }
    return fallback || null;
  }
  const dataTs =
    src.fromCache === null
      ? 0
      : src.fromCache === false
        ? Date.now()
        : Date.now() - Math.max(0, Number(src.age) || 0) * 1000;
  const mergedRaw = pending ? mergeWatchedPayload(raw, pending) : raw;
  if (Array.isArray(mergedRaw)) {
    const s = new Set(mergedRaw.map(Number));
    s.__dataTs = dataTs;
    rememberWatchedEp(userKey, s);
    return s;
  }
  const set = new Set(
    (Array.isArray(mergedRaw.ids) ? mergedRaw.ids : []).map(Number),
  );
  if (mergedRaw.showLastAt && typeof mergedRaw.showLastAt === "object")
    set.__showLastAt = mergedRaw.showLastAt;
  if (mergedRaw.byShow && typeof mergedRaw.byShow === "object")
    set.__byShow = mergedRaw.byShow;
  set.__dataTs = dataTs;
  rememberWatchedEp(userKey, set);
  if (pending && env && userKey) {
    try {
      const payload = Array.isArray(mergedRaw)
        ? { ids: mergedRaw }
        : mergedRaw;
      kvPutJSON(
        env,
        ctx,
        CK.watchedEpisodes(userKey),
        { data: payload },
        21600,
        false,
        true,
      );
    } catch {}
  }
  return set;
}
async function patchWatchedEpisodes(env, ctx, userKey, ops = {}) {
  if (!userKey || !env || !env.TMDB_CACHE || kvIsDown()) return;
  const add = (ops.add || []).map(Number).filter(Number.isFinite);
  const remove = (ops.remove || []).map(Number).filter(Number.isFinite);
  if (!add.length && !remove.length && !ops.byShowAdd) return;
  const key = CK.watchedEpisodes(userKey);
  try {
    const st = reqKvStat(ctx);
    const raw = await env.TMDB_CACHE.get(key, { type: "json" });
    kvMarkUp();
    if (st) {
      st.read++;
      if (raw == null) st.miss++;
      else st.hit++;
    }
    let d =
      raw && !raw.miss
        ? raw.data !== undefined
          ? raw.data
          : raw
        : null;
    if (!d) d = { ids: [], byShow: {}, showLastAt: {} };
    const baseIds = Array.isArray(d) ? d : Array.isArray(d.ids) ? d.ids : [];
    const ids = new Set(baseIds.map(Number).filter(Number.isFinite));
    for (const id of add) ids.add(id);
    for (const id of remove) ids.delete(id);
    const next = Array.isArray(d)
      ? [...ids]
      : { ...d, ids: [...ids] };
    if (ops.byShowAdd && !Array.isArray(next)) {
      const byShow = next.byShow && typeof next.byShow === "object" ? next.byShow : {};
      for (const [sk, seasons] of Object.entries(ops.byShowAdd)) {
        if (!byShow[sk]) byShow[sk] = {};
        for (const [sn, eps] of Object.entries(seasons)) {
          if (!byShow[sk][sn]) byShow[sk][sn] = {};
          for (const en of eps) byShow[sk][sn][String(en)] = 1;
        }
      }
      next.byShow = byShow;
    }
    await kvPutJSON(env, ctx, key, { data: next }, 21600, false, true);
    __kvMemStale.delete(key);
    try {
      if (ctx && ctx.__mtMemo) ctx.__mtMemo.delete(key);
    } catch {}
    dropInflight(key);
  } catch {}
}
function pendingWatchedKey(userKey) {
  return `pendingWe:${userKey}`;
}
async function rememberPendingWatched(env, ctx, userKey, ops = {}) {
  if (!userKey || !env || !env.TMDB_CACHE || kvIsDown()) return;
    try {
      const key = pendingWatchedKey(userKey);
      let cur = { ids: [], byShow: {}, at: Date.now() };
      const st = reqKvStat(ctx);
      try {
        const raw = await env.TMDB_CACHE.get(key, { type: "json" });
        kvMarkUp();
        if (st) {
          st.read++;
          if (raw == null) st.miss++;
          else st.hit++;
        }
        if (raw && !raw.miss) {
          const d = raw.data !== undefined ? raw.data : raw;
          if (d && typeof d === "object") cur = { ...cur, ...d };
        }
      } catch {}
    const idSet = new Set((cur.ids || []).map(Number).filter(Number.isFinite));
    for (const id of ops.add || []) idSet.add(Number(id));
    for (const id of ops.remove || []) idSet.delete(Number(id));
    cur.ids = [...idSet];
    cur.at = Date.now();
    if (ops.movieAdd || ops.movieRemove) {
      const ms = new Set((cur.movieIds || []).map(Number).filter(Number.isFinite));
      for (const id of ops.movieAdd || []) ms.add(Number(id));
      for (const id of ops.movieRemove || []) ms.delete(Number(id));
      cur.movieIds = [...ms];
    }
    if (ops.byShowAdd) {
      cur.byShow =
        cur.byShow && typeof cur.byShow === "object" ? cur.byShow : {};
      for (const [sk, seasons] of Object.entries(ops.byShowAdd)) {
        if (!cur.byShow[sk]) cur.byShow[sk] = {};
        for (const [sn, eps] of Object.entries(seasons)) {
          if (!cur.byShow[sk][sn]) cur.byShow[sk][sn] = {};
          for (const en of eps) cur.byShow[sk][sn][String(en)] = 1;
        }
      }
    }
    if (st) st.write++;
    await env.TMDB_CACHE.put(
      key,
      JSON.stringify({ data: cur, _ts: Date.now() }),
      { expirationTtl: 600 },
    );
  } catch {}
}
async function readPendingWatched(env, userKey, ctx) {
  if (!userKey || !env || !env.TMDB_CACHE || kvIsDown()) return null;
  const st = reqKvStat(ctx);
  try {
    const raw = await env.TMDB_CACHE.get(pendingWatchedKey(userKey), {
      type: "json",
    });
    kvMarkUp();
    if (st) {
      st.read++;
      if (raw == null) st.miss++;
      else st.hit++;
    }
    if (!raw || raw.miss) return null;
    const d = raw.data !== undefined ? raw.data : raw;
    return d && typeof d === "object" ? d : null;
  } catch {
    if (st) {
      st.read++;
      st.err++;
    }
    return null;
  }
}
function delayedSyncKey(userKey) {
  return `delayedSync:${userKey}`;
}
async function readDelayedSync(env, userKey, ctx) {
  if (!userKey || !env || !env.TMDB_CACHE || kvIsDown()) return [];
  const st = reqKvStat(ctx);
  try {
    const raw = await env.TMDB_CACHE.get(delayedSyncKey(userKey), {
      type: "json",
    });
    kvMarkUp();
    if (st) {
      st.read++;
      if (raw == null) st.miss++;
      else st.hit++;
    }
    if (!raw || raw.miss) return [];
    const d = raw.data !== undefined ? raw.data : raw;
    return Array.isArray(d) ? d : [];
  } catch {
    if (st) {
      st.read++;
      st.err++;
    }
    return [];
  }
}
async function writeDelayedSync(env, ctx, userKey, list) {
  if (!userKey || !env || !env.TMDB_CACHE || kvIsDown()) return;
  try {
    const st = reqKvStat(ctx);
    if (st) st.write++;
    await env.TMDB_CACHE.put(
      delayedSyncKey(userKey),
      JSON.stringify({ data: list, _ts: Date.now() }),
      { expirationTtl: 86400 * 30 },
    );
  } catch {}
}
async function enqueueDelayedSync(env, ctx, userKey, item) {
  const list = await readDelayedSync(env, userKey, ctx);
  const id = Number(item && item.id);
  const next = list.filter((x) => Number(x && x.id) !== id);
  next.push({ ...item, id, at: Date.now() });
  await writeDelayedSync(env, ctx, userKey, next);
}
async function removeDelayedSync(env, ctx, userKey, ids) {
  const set = new Set((ids || []).map(Number).filter(Number.isFinite));
  if (!set.size) return;
  const list = await readDelayedSync(env, userKey, ctx);
  if (!list.length) return;
  const next = list.filter((x) => !set.has(Number(x.id)));
  if (next.length !== list.length)
    await writeDelayedSync(env, ctx, userKey, next);
}
function mergeWatchedPayload(base, pending) {
  if (!pending) return base;
  if (!base) {
    return {
      ids: [...(pending.ids || [])],
      byShow: pending.byShow || {},
      showLastAt: {},
    };
  }
  const isArr = Array.isArray(base);
  const idSet = new Set(
    (isArr ? base : base.ids || []).map(Number).filter(Number.isFinite),
  );
  for (const id of pending.ids || []) idSet.add(Number(id));
  if (isArr) return [...idSet];
  const byShow =
    base.byShow && typeof base.byShow === "object" ? { ...base.byShow } : {};
  if (pending.byShow) {
    for (const [sk, seasons] of Object.entries(pending.byShow)) {
      if (!byShow[sk]) byShow[sk] = {};
      for (const [sn, eps] of Object.entries(seasons || {})) {
        if (!byShow[sk][sn]) byShow[sk][sn] = {};
        Object.assign(byShow[sk][sn], eps);
      }
    }
  }
  return { ...base, ids: [...idSet], byShow };
}
function mergeProgressWithPending(progress, pending, showId) {
  if (!progress || !pending) return progress;
  const showKey = showId != null ? String(showId) : null;
  const byShow = pending.byShow || {};
  const seasonMap = showKey && byShow[showKey] ? byShow[showKey] : null;
  if (!seasonMap || !Array.isArray(progress.seasons)) return progress;
  const seasons = progress.seasons.map((s) => {
    if (!s || s.number == null) return s;
    const sn = String(Number(s.number));
    const epsMark = seasonMap[sn] || seasonMap[String(s.number)];
    if (!epsMark || !Array.isArray(s.episodes)) return s;
    let added = 0;
    const episodes = s.episodes.map((ep) => {
      if (!ep || ep.number == null) return ep;
      const en = String(Number(ep.number));
      if (!epsMark[en] && !epsMark[String(ep.number)]) return ep;
      if (ep.completed) return ep;
      added++;
      return {
        ...ep,
        completed: true,
        last_watched_at: ep.last_watched_at || new Date().toISOString(),
      };
    });
    if (!added) return s;
    const completed = episodes.filter((e) => e && e.completed).length;
    return { ...s, episodes, completed };
  });
  return { ...progress, seasons };
}
async function getCwHideMap(env, ctx, userKey) {
  if (!userKey) return {};
  const raw = await cachedJSON(env, ctx, CK.cwHide(userKey), async () => ({}), {
    ttl: 86400 * 30,
    missTtl: 60,
    swr: true,
    jitter: 120,
  });
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw;
}
function putCwHideMap(env, ctx, userKey, map) {
  if (!userKey) return Promise.resolve();
  const data = map && typeof map === "object" ? map : {};
  return kvPutJSON(
    env,
    ctx,
    CK.cwHide(userKey),
    { data },
    86400 * 30,
    false,
    true,
  );
}
function isCwHiddenEntry(entry, hideMap) {
  if (!entry || !hideMap || typeof hideMap !== "object") return false;
  const show = entry.show;
  const sid = show && show.ids && show.ids.trakt;
  if (sid == null) return false;
  const h = hideMap[String(sid)] || hideMap[sid];
  if (!h || typeof h !== "object") return false;
  const isLocal = !!(entry.__localUpcoming || entry.__localAired);
  const pausedAt = entry.paused_at ? Date.parse(entry.paused_at) : NaN;
  if (
    !isLocal &&
    h.at &&
    Number.isFinite(pausedAt) &&
    pausedAt > Number(h.at)
  ) {
    return false;
  }
  const ep =
    entry.episode || (entry.progress && entry.progress.next_episode) || null;
  if (!ep) return true;
  const s = Number(ep.season != null ? ep.season : ep.season_number);
  const n = Number(ep.number != null ? ep.number : ep.episode_number);
  const hs = Number(h.s);
  const hn = Number(h.e);
  const newer =
    Number.isFinite(s) &&
    Number.isFinite(n) &&
    Number.isFinite(hs) &&
    Number.isFinite(hn) &&
    (s > hs || (s === hs && n > hn));
  if (newer && !isLocal) {
    const fa = ep.first_aired ? Date.parse(ep.first_aired) : NaN;
    const lw = entry.last_watched_at
      ? Date.parse(entry.last_watched_at)
      : entry.progress && entry.progress.last_watched_at
        ? Date.parse(entry.progress.last_watched_at)
        : NaN;
    const hat = Number(h.at) || 0;
    if (Number.isFinite(fa) && fa > hat) return false;
    if (Number.isFinite(lw) && lw > hat) return false;
  }
  return true;
}
function filterCwHiddenList(list, hideMap) {
  if (!Array.isArray(list) || !list.length) return list || [];
  if (!hideMap || typeof hideMap !== "object" || !Object.keys(hideMap).length)
    return list;
  const out = [];
  const autoUnhide = [];
  for (const entry of list) {
    if (!entry) continue;
    const show = entry.show;
    const sid = show && show.ids && show.ids.trakt;
    if (sid == null) {
      out.push(entry);
      continue;
    }
    const h = hideMap[String(sid)] || hideMap[sid];
    if (!h) {
      out.push(entry);
      continue;
    }
    if (isCwHiddenEntry(entry, hideMap)) {
      continue;
    }
    autoUnhide.push(Number(sid));
    out.push(entry);
  }
  if (autoUnhide.length) {
    Object.defineProperty(out, "__autoUnhide", {
      value: autoUnhide,
      enumerable: false,
    });
  }
  return out;
}
function calendarWeekStart(today) {
  const mon = bjMondayOf(today || bjToday());
  return bjAddDays(mon, -7) || String(today || "");
}
function calendarCacheKey(userKey, today) {
  return CK.calendar(userKey || "anon", "w:" + calendarWeekStart(today));
}
async function getCalendarCached(
  today,
  headers,
  env,
  ctx,
  userKey,
  force,
  sourceTracker,
) {
  const prefix = userKey || "anon";
  const startDate = calendarWeekStart(today);
  return cachedJSON(
    env,
    ctx,
    calendarCacheKey(prefix, today),
    async () => {
      const dbg = sourceTracker ? (sourceTracker.debug = {}) : {};
      try {
        if (isTraktRateLimited(userKey)) {
          dbg.rateLimited = true;
          return null; // 限流：走 lastGood/SWR
        }
        const r = await fetchT(
          `${TRAKT_API}/calendars/my/shows/${startDate}/21?extended=full&images=poster`,
          { headers },
          9000,
        );
        if (r.ok) {
          const data = await r.json();
          dbg.items = Array.isArray(data) ? data.length : "null";
          return data;
        }
        if (r.status === 429) {
          consumeRetryAfter(r, userKey);
          dbg.error = "HTTP 429";
          return { __error: "HTTP 429" };
        }
        dbg.error = "HTTP " + r.status;
        return { __error: "HTTP " + r.status };
      } catch (e) {
        dbg.error = String(e);
        return { __error: String(e) };
      }
    },
    {
      ttl: CALENDAR_KV_TTL,
      missTtl: 120,
      swr: force ? true : Math.floor(CALENDAR_KV_TTL * 0.45),
      jitter: 120,
      bypass: !!force,
      revalidate: true,
      lastGoodKey: CK.lastGood.calendar(prefix),
      staleRetention: 86400,
      ...(sourceTracker ? { sourceTracker } : {}),
    },
  );
}
async function handleActivitySig(request, env, ctx) {
  const A = await authed(request, env, ctx, { strict: true });
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  const cur = await getUserActivitySig(headers, env, ctx, userKey, force);
  let last = null;
  if (userKey) {
    const syncState = await readSyncState(env, userKey, ctx);
    if (syncState && typeof syncState.sig === "string") last = syncState.sig;
  }
  return authJson(auth, needsCookieUpdate, {
    sig: cur && cur.sig ? cur.sig : null,
    last,
    changed: !!(cur && cur.sig && last && cur.sig !== last),
    noBaseline: !last,
    playbackTs: (cur && cur.playbackTs) || null,
    hint: "changed=true 表示检测到新的观看/暂停活动，下一次 home-data 刷新会自动绕过缓存拉新数据；noBaseline=true 表示还没有基线记录，首次拉取新数据后会自动建立。",
  });
}
async function handleAutoSync(request, env, ctx) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, needsCookieUpdate, userKey } = A;
  const traktId = auth.trakt_id || userKey;
  if (request.method === "GET") {
    const pref = await getAutoSyncPref(env, traktId, ctx);
    let enabled = !!(pref && pref.enabled);
    return authJson(auth, needsCookieUpdate, {
      enabled,
      traktId: traktId ? String(traktId) : null,
      intervalMin: 60,
    });
  }
  if (request.method === "POST") {
    const parsed = await parseJsonBody(request);
    if (!parsed.ok) return parsed.error;
    const enabled = !!(parsed.body && parsed.body.enabled);
    const saved = await setAutoSyncPref(env, ctx, traktId, userKey, enabled);
    if (!saved) {
      return authJson(auth, needsCookieUpdate, { error: "保存设置失败，请稍后重试" }, 500);
    }
    let tokenReady = false;
    if (enabled) {
      let shared = await readSharedToken(env, traktId, ctx);
      if (!shared || !shared.access_token) {
        await writeSharedToken(env, ctx, traktId, {
          access_token: auth.access_token,
          refresh_token: auth.refresh_token,
          expires_at: auth.expires_at,
          trakt_id: traktId,
        });
        shared = await readSharedToken(env, traktId, ctx);
      }
      tokenReady = !!(shared && shared.access_token);
      if (tokenReady) {
        const task = refreshWatchDataForUser(
          env,
          ctx,
          { traktId, userKey },
        ).catch(() => null);
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
        else task.catch(() => {});
      }
    }
    return authJson(auth, needsCookieUpdate, {
      enabled,
      tokenReady: enabled ? tokenReady : undefined,
      message: !enabled
        ? "已关闭自动更新"
        : tokenReady
          ? "已开启：服务器将每小时自动更新观看记录"
          : "已开启，但未检测到有效令牌，请重新登录后再试",
    });
  }
  return authJson(auth, needsCookieUpdate, { error: "method not allowed" }, 405);
}
async function handleHomeData(request, env, ctx) {
  const A = await authed(request, env, ctx, { strict: true });
  if (!A.ok) {
    return Response.json(
      { login: true },
      {
        status: 401,
        headers: { "Set-Cookie": clearCookieHeader() },
      },
    );
  }
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const url = new URL(request.url);
  const kvCoolingSec = await syncTraktCooldownFromKV(env, userKey, ctx);
  const rateLimitedNow = kvCoolingSec > 0 || isTraktRateLimited(userKey);
  const today = new Date(Date.now() + BJ_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
  const part = url.searchParams.get("part") || "all";
  const force = url.searchParams.get("force") === "1";
  const liveSig = url.searchParams.get("live") === "1";
  const fetchJson = (u, retries = 1, timeout = 7000) =>
    traktFetch(u, headers, {
      retries,
      timeout,
      userKey,
      wantPageCount: true,
      backoffBase: 400,
    });
  const outHeaders = new Headers({
    "Content-Type": CT_JSON,
    "Cache-Control": CC_NO_STORE,
  });
  if (needsCookieUpdate)
    outHeaders.append("Set-Cookie", buildCookie(auth, auth.trakt_id));
  const wantPlayback = part === "playback" || part === "all";
  const wantMeta = part === "meta" || part === "all";
  const wantWatchlist = part === "watchlist" || part === "all";
  const wantCalendar = part === "calendar" || part === "all";
  const wantHistory = part === "history" || part === "all";
  const needUserSig =
    wantPlayback || wantWatchlist || wantCalendar || wantHistory;
  const actSigSrc = { fromCache: null, age: 0 };
  const actSigP = needUserSig
    ? getUserActivitySig(
        headers,
        env,
        ctx,
        userKey,
        (force || liveSig) && !rateLimitedNow,
        actSigSrc,
      )
    : Promise.resolve(null);
  let pbBypass = force;
  let sigBaselineNeeded = false;
  let activityUnchanged = false;
  let pbLastCheckAt = null;
  let syncDataChangedAt = 0;
  let pbWantLive = !!force;
  let watchedBypass = false;
  let partsBypass = force && !rateLimitedNow;
  const syncState = needUserSig ? await readSyncState(env, userKey, ctx) : null;
  if (needUserSig) {
    if (syncState && Number.isFinite(Number(syncState.at))) {
      pbLastCheckAt = Number(syncState.at);
    }
    let sigChanged = false;
    let hasBaseline = false;
    try {
      const sigEarly = await actSigP;
      if (sigEarly && sigEarly.sig) {
        const last =
          syncState && typeof syncState.sig === "string" ? syncState.sig : null;
        if (last === null) {
          sigBaselineNeeded = true;
          syncDataChangedAt = Date.now();
        } else {
          hasBaseline = true;
          if (last !== sigEarly.sig) {
            sigChanged = true;
            syncDataChangedAt = Date.now();
          }
        }
      }
    } catch {}
    if (force) {
      if (rateLimitedNow) {
        pbBypass = false;
        pbWantLive = false;
        activityUnchanged = hasBaseline && !sigChanged;
        watchedBypass = false;
        partsBypass = false;
      } else if (hasBaseline && !sigChanged) {
        pbBypass = false;
        pbWantLive = false;
        activityUnchanged = true;
        watchedBypass = false;
        partsBypass = false;
      } else {
        pbBypass = true;
        pbWantLive = true;
        activityUnchanged = false;
        watchedBypass = true;
        partsBypass = true;
      }
    } else if (sigChanged) {
      pbBypass = true;
      pbWantLive = true;
      activityUnchanged = false;
      watchedBypass = true;
      partsBypass = true;
      try {
        if (userKey && env) {
          const histKeys = [
            CK.history(userKey, 1),
            CK.history(userKey, 2),
            CK.history(userKey, 3),
            CK.stats(userKey),
            CK.playback(userKey),
          ];
          const p = safeDeleteKvKeys(env, ctx, histKeys);
          if (ctx && typeof ctx.waitUntil === "function") {
            ctx.waitUntil(p.then(() => markProgressDirty(env, ctx, userKey)).catch(() => {}));
          } else {
            p.then(() => markProgressDirty(env, ctx, userKey)).catch(() => {});
          }
        }
      } catch {}
    } else if (sigBaselineNeeded) {
      pbBypass = true;
      pbWantLive = true;
      activityUnchanged = false;
      watchedBypass = true;
      partsBypass = true;
    } else {
      pbBypass = false;
      pbWantLive = false;
      activityUnchanged = true;
      partsBypass = false;
    }
  }
  const result = { part };
  result.activityUnchanged = activityUnchanged;
  if (rateLimitedNow) {
    result.rateLimited = true;
    result.cooling = Math.max(kvCoolingSec, traktRateLimitedRemaining(userKey));
  }
  const taskFns = [];
  let playback = null,
    profile = null,
    history = null,
    calendar = null,
    watchlist = null;
  const playbackSrc = { fromCache: true, age: 0 };
  const metaSrc = { fromCache: null, age: 0 };
  const watchlistSrc = { fromCache: true, age: 0 };
  const calendarSrc = { fromCache: true, age: 0 };
  const historySrc = { fromCache: true, age: 0 };
  const opts = (o, hard = true) =>
    force && !rateLimitedNow
      ? hard
        ? { ...o, bypass: true, revalidate: true }
        : { ...o, bypass: false, revalidate: true, swr: true }
      : force
        ? { ...o, bypass: false, revalidate: true, swr: true }
        : { ...o, revalidate: false, swr: false };
  if (wantPlayback) {
    taskFns.push(async () => {
      if (!playbackSrc.debug) playbackSrc.debug = {};
      const forceUserState = !!(watchedBypass || pbBypass || force);
      let doForceUserState = false;
      if (forceUserState && userKey) {
        const lastKey = "usf:" + userKey;
        const last = __kvLastPut.get(lastKey) || 0;
        if (Date.now() - last > 90 * 1000) {
          doForceUserState = true;
          __kvLastPut.set(lastKey, Date.now());
        }
      }
      const userStateP = getUserStateBundle(
        headers,
        env,
        ctx,
        userKey,
        doForceUserState,
      ).catch(() => null);
      const watchedIdsP = getWatchedMovieIds(headers, env, ctx, userKey).catch(
        () => null,
      );
      const rawPb = await cachedJSON(
        env,
        ctx,
        CK.playback(userKey),
        async () => {
          const dbg = playbackSrc.debug || (playbackSrc.debug = {});
          if (isTraktRateLimited(userKey)) {
            dbg.rateLimited = true;
            dbg.cooling = traktRateLimitedRemaining(userKey);
            // 返回 null：不要把限流错误写成「有效数据」，让 cachedJSON 走 lastGood/SWR
            return null;
          }
          const nitroDown = __nitroDownUntil > Date.now();
          const upNextP =
            nitroDown
              ? Promise.resolve([])
              : Promise.race([
                  fetchJson(
                    `${TRAKT_API}/sync/progress/up_next?extended=full&images=poster,screenshot,fanart&limit=30`,
                    1,
                    6000,
                  ).catch((e) => ({ __error: String(e) })),
                  new Promise((r) =>
                    setTimeout(() => r({ __error: "up_next timeout" }), 6500),
                  ),
                ]);
          const [paused, upNextRaw] = await Promise.all([
            fetchJson(`${TRAKT_API}/sync/playback?extended=full`, 1, 12000),
            upNextP,
          ]);
          let upNext = upNextRaw;
          if (nitroDown) {
            dbg.upNextDegraded = "endpoint disabled (cached)";
          }
          if (
            upNext &&
            upNext.__error &&
            /HTTP 40[4]\b|HTTP 410\b/.test(String(upNext.__error))
          ) {
            dbg.upNextDegraded = String(upNext.__error);
            __nitroDownUntil = Date.now() + NITRO_DOWN_TTL_MS;
            upNext = [];
          }
          const pausedOk = Array.isArray(paused) ? paused : null;
          const upNextOk = Array.isArray(upNext) ? upNext : null;
          dbg.paused = pausedOk
            ? pausedOk.length
            : paused && paused.__error
              ? paused.__error
              : "null";
          dbg.upNext = upNextOk
            ? upNextOk.length
            : upNext && upNext.__error
              ? upNext.__error
              : "null";
          if (!pausedOk) {
            const err =
              (paused && paused.__error) || "playback fetch failed";
            dbg.playbackError = String(err);
            return {
              __error: err,
              __cooling: (paused && paused.__cooling) || undefined,
            };
          }
          let upNextFinal = upNextOk;
          if (!upNextFinal) {
            const err = String(
              (upNext && upNext.__error) || "up_next failed",
            );
            dbg.upNextDegraded = err;
            __nitroDownUntil = Math.max(
              __nitroDownUntil,
              Date.now() + 10 * 60 * 1000,
            );
            upNextFinal = [];
          }
          return { paused: pausedOk, upNext: upNextFinal };
        },
        cacheUser({
          bypass: !!(pbBypass || watchedBypass),
          revalidate: true,
          swr: true,
          ttl: PLAYBACK_KV_TTL,
          sourceTracker: playbackSrc,
          lastGoodKey: CK.lastGood.playback(userKey),
          staleRetention: USER_SHORT_STALE_RETENTION,
        }),
      ).catch(() => null);
      try {
        // 限流/错误对象没有 paused/upNext，当作未取到，后面用 KV lastGood 兜底
        const pbUsable =
          rawPb &&
          typeof rawPb === "object" &&
          !rawPb.__error &&
          (Array.isArray(rawPb.paused) || Array.isArray(rawPb.upNext));
        const rawPaused =
          pbUsable && Array.isArray(rawPb.paused) ? rawPb.paused : [];
        const rawUpNext =
          pbUsable && Array.isArray(rawPb.upNext) ? rawPb.upNext : [];
        const userState2 = (await userStateP) || {
          droppedIds: [],
          watched: { ids: [], showLastAt: {} },
          hideMap: {},
        };
        const droppedSet = droppedStateToSet(userState2);
        const freshWatched = watchedStateToSet(userState2.watched);
        if (freshWatched && userKey && __lastWatchedEp) {
          const _lw = __lastWatchedEp.get(userKey);
          if (_lw) {
            if (!freshWatched.__byShow && _lw.__byShow)
              freshWatched.__byShow = _lw.__byShow;
            if (!freshWatched.__showLastAt && _lw.__showLastAt)
              freshWatched.__showLastAt = _lw.__showLastAt;
          }
        }
        const hideMapRaw = userState2.hideMap || {};
        const hideMap =
          hideMapRaw &&
          typeof hideMapRaw === "object" &&
          !Array.isArray(hideMapRaw)
            ? hideMapRaw
            : {};
        let watchedMovieIds = null;
        try {
          watchedMovieIds = await watchedIdsP;
        } catch {}
        playback = mergeContinueLists(
          rawPaused,
          rawUpNext,
          20,
          droppedSet,
          freshWatched,
          hideMap,
          null,
          watchedMovieIds,
        );
        const dbgPb = playbackSrc.debug || (playbackSrc.debug = {});
        dbgPb.rawPaused = rawPaused.length;
        dbgPb.rawUpNext = rawUpNext.length;
        dbgPb.merged = playback ? playback.length : 0;
        dbgPb.watchedCount = freshWatched ? freshWatched.size : null;
        dbgPb.watchedDataTs = (freshWatched && freshWatched.__dataTs) || null;
        dbgPb.droppedCount = droppedSet ? droppedSet.size : 0;
        dbgPb.hideCount = hideMap ? Object.keys(hideMap).length : 0;
        if (playback && playback.__skipStats) {
          dbgPb.skipStats = playback.__skipStats;
        }
        if (playback && playback.__autoUnhide && playback.__autoUnhide.length) {
          let changed = false;
          for (const sid of playback.__autoUnhide) {
            const k = String(sid);
            if (hideMap[k]) {
              delete hideMap[k];
              changed = true;
            }
          }
          if (changed) putCwHideMap(env, ctx, userKey, hideMap);
        }
        if (playback && playback.__autoUndrop && playback.__autoUndrop.length) {
          const toUndrop = playback.__autoUndrop.slice();
          if (ctx && typeof ctx.waitUntil === "function") {
            ctx.waitUntil(
              undropShows(headers, env, ctx, userKey, toUndrop).catch(() => {}),
            );
          } else {
            undropShows(headers, env, ctx, userKey, toUndrop).catch(() => {});
          }
          for (const sid of toUndrop) droppedSet.delete(Number(sid));
        }
        applyRewatchFlags(playback, freshWatched);
        dbgPb.items = playback.length;
        dbgPb.dropped = droppedSet ? droppedSet.size : 0;
        try {
          const nowTs = Date.now();
          const meta = { pauseUpdatedAt: nowTs, continueUpdatedAt: nowTs };
          kvRemember("cwmeta:" + userKey, { data: meta });
          if (!activityUnchanged) {
            kvPutJSON(
              env,
              ctx,
              "cwmeta:" + userKey,
              { data: meta },
              86400 * 14,
              false,
              true,
            );
          }
          Object.defineProperty(playback, "__cwMeta", {
            value: meta,
            enumerable: false,
          });
        } catch {}
        const filtered = filterCwHiddenList(playback, hideMap);
        if (
          filtered &&
          filtered.__autoUnhide &&
          filtered.__autoUnhide.length
        ) {
          let changed = false;
          for (const sid of filtered.__autoUnhide) {
            const k = String(sid);
            if (hideMap[k]) {
              delete hideMap[k];
              changed = true;
            }
          }
          if (changed) putCwHideMap(env, ctx, userKey, hideMap);
        }
        playback = filtered;
        if (Array.isArray(playback) && playback.length) {
          try {
            applyRewatchFlags(playback, freshWatched);
          } catch {}
        }
        if (Array.isArray(playback) && freshWatched) {
          const before = playback.length;
          playback = filterContinueEntries(playback, freshWatched);
          if (playback.length !== before && playbackSrc.debug) {
            playbackSrc.debug.postFilter = {
              before,
              after: playback.length,
            };
          }
        }
      } catch (e) {}
    });
  }
  if (wantHistory) {
    taskFns.push(async () => {
      history = await cachedJSON(
        env,
        ctx,
        CK.history(userKey, 1),
        async () => {
          const dbg = (historySrc.debug = {});
          if (isTraktRateLimited(userKey)) {
            dbg.rateLimited = true;
            dbg.cooling = traktRateLimitedRemaining(userKey);
            return null; // 限流：不缓存错误，走 lastGood/SWR
          }
          const r = await fetchJson(
            `${TRAKT_API}/users/me/history?limit=${PAGE_SIZE}&page=1&extended=full&images=poster`,
          );
          if (r && r.__error) {
            dbg.error = r.__error;
            return null; // 错误不当作有效历史数据写入 KV
          }
          if (Array.isArray(r)) {
            dbg.items = r.length;
            dbg.pageCount = r.__pageCount || 1;
            return { items: r, pageCount: r.__pageCount || 1 };
          }
          dbg.items = "null";
          return r;
        },
        {
          ...opts({
            ...CACHE_USER_LONG,
            ttl: HISTORY_KV_TTL,
          }),
          bypass: !!(partsBypass && force && !activityUnchanged),
          revalidate: !activityUnchanged,
          swr: activityUnchanged ? false : Math.floor(HISTORY_KV_TTL * 0.3),
          sourceTracker: historySrc,
          lastGoodKey: CK.lastGood.history(userKey, 1),
          staleRetention: USER_SHORT_STALE_RETENTION,
        },
      );
    });
  }
  if (wantCalendar) {
    taskFns.push(async () => {
      calendar = await getCalendarCached(
        today,
        headers,
        env,
        ctx,
        userKey,
        !!(partsBypass && (force || !activityUnchanged) && !rateLimitedNow),
        calendarSrc,
      );
    });
  }
  if (wantWatchlist) {
    taskFns.push(async () => {
      try {
        const watchlistForce = !rateLimitedNow && partsBypass;
        watchlist = await getWatchlist(
          headers,
          "added",
          env,
          ctx,
          userKey,
          watchlistForce,
          watchlistSrc,
        );
      } catch (e) {
        watchlist = null;
      }
    });
  }
  if (wantMeta) {
    taskFns.push(async () => {
      profile = await cachedJSON(
        env,
        ctx,
        CK.profile(userKey),
        async () => {
          const p = await fetchJson(`${TRAKT_API}/users/me?extended=full`);
          return p && !p.__error ? p : null;
        },
        {
          ...opts(
            {
              ...CACHE_USER_META,
              ttl: PROFILE_KV_TTL,
            },
            false,
          ),
          sourceTracker: metaSrc,
        },
      );
    });
  }
  const concurrency = Math.min(5, Math.max(1, taskFns.length));
  const gapMs = 0;
  await runLimited(taskFns, concurrency, gapMs);
  const actSig = await actSigP.catch(() => null);
  // 限流或 live 结果为空时，优先用 KV / lastGood 里的继续观看
  if (
    wantPlayback &&
    userKey &&
    env &&
    env.TMDB_CACHE &&
    !kvIsDown() &&
    (playback == null ||
      (isTraktRateLimited(userKey) &&
        (!Array.isArray(playback) || !playback.length)))
  ) {
    try {
      for (const rk of [CK.lastGood.playback(userKey), CK.playback(userKey)]) {
        const raw = await env.TMDB_CACHE.get(rk, kvReadOpts(rk, env));
        const v = raw && raw.data !== undefined ? raw.data : raw;
        if (!v || v.miss || v.__error) continue;
        const restored = mergeContinueLists(
          Array.isArray(v.paused) ? v.paused : [],
          Array.isArray(v.upNext) ? v.upNext : [],
          20,
        );
        if (restored && restored.length) {
          playback = restored;
          playbackSrc.fromCache = true;
          if (playbackSrc.debug) {
            playbackSrc.debug.kvFallback = true;
            playbackSrc.debug.kvKey = rk;
          }
          break;
        }
      }
    } catch {}
  }
  if (wantPlayback) {
    const patch = {};
    const lastSig = syncState && typeof syncState.sig === "string" ? syncState.sig : null;
    const sigNew = !!(actSig && actSig.sig && actSig.sig !== lastSig);
    if (sigNew) {
      patch.sig = actSig.sig;
      if (actSig.watchedAt) patch.watchedAt = actSig.watchedAt;
      patch.at = Date.now();
      if (!syncDataChangedAt) syncDataChangedAt = patch.at;
    }
    if (Object.keys(patch).length) {
      try {
        const p = writeSyncState(env, ctx, userKey, patch, true);
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {}
    }
  }
  if (isTraktRateLimited(userKey)) {
    result.rateLimited = true;
    result.cooling = traktRateLimitedRemaining(userKey);
  } else {
    result.rateLimited = false;
    result.cooling = 0;
  }
  const userUpdatedAt = syncDataChangedAt || null;
  if (userUpdatedAt) result.userUpdatedAt = userUpdatedAt;
  if (wantPlayback) {
    const pbList = Array.isArray(playback) ? playback : [];
    let pbHtml = "";
    try {
      if (pbList.length) {
        const enrichP = attachContinueStillsForPlayback(
          pbList,
          env,
          ctx,
          userKey,
          { maxFetch: 20 },
        );
        await Promise.race([
          enrichP,
          new Promise((r) => setTimeout(r, 800)),
        ]);
        pbHtml = renderContinueItems(pbList, "hscroll");
        if (ctx && typeof ctx.waitUntil === "function")
          ctx.waitUntil(enrichP.catch(() => {}));
      }
    } catch {}
    const rateLimitedNow = isTraktRateLimited(userKey);
    const pbEmptyHint = rateLimitedNow
      ? "Trakt 限流中，稍后会自动同步"
      : "";
    // 有缓存时不会走到 empty；无缓存才提示限流
    const pbEmptyTitle =
      playback == null && !rateLimitedNow
        ? "继续观看加载失败"
        : "暂无继续观看";
    const pbEmptySub = pbEmptyHint
      ? pbEmptyHint
      : playback == null
        ? "稍后重试，或检查网络"
        : "开始观看后，进度会显示在这里";
    result.playbackHScrollHtml =
      pbHtml ||
      '<div class="cw-empty">' +
        '<div class="cw-empty-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
            '<rect x="6" y="8" width="36" height="26" rx="4"/>' +
            '<path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/>' +
            '<path d="M14 40h20"/>' +
          '</svg>' +
        '</div>' +
        '<div class="cw-empty-title">' + pbEmptyTitle + '</div>' +
        '<div class="cw-empty-sub">' + pbEmptySub + '</div>' +
      '</div>';
    result.playbackSource =
      playbackSrc.fromCache === true
        ? "cache"
        : playbackSrc.fromCache === false
          ? "live"
          : "";
    if (force) {
      const budgetNow = traktBudgetStats(userKey);
      if (rateLimitedNow) {
        const left = Math.max(
          1,
          Math.round(
            Math.max(kvCoolingSec, traktRateLimitedRemaining(userKey)),
          ),
        );
        result.refreshBlocked = "rate-limit";
        result.refreshHint = `Trakt 限流冷却中，约 ${left} 秒后才能真刷新`;
      } else if (budgetNow.throttled) {
        result.refreshBlocked = "budget";
        result.refreshHint = budgetNow.rateGateSec > 0
          ? `已按 Trakt 官方额度主动限速，约 ${budgetNow.rateGateSec} 秒后恢复（显示缓存，并非被限流）`
          : `已主动限速（本窗口 ${budgetNow.userUsed}/${budgetNow.userMax} 次），稍等约 1 分钟再刷新即可，并非 Trakt 限流`;
      } else if (result.playbackSource === "cache") {
        const dbgPb = playbackSrc.debug || {};
        const pbErr = dbgPb.playbackError || dbgPb.paused || dbgPb.error || null;
        result.refreshBlocked = "upstream";
        result.refreshHint = pbErr
          ? `Trakt /sync/playback 异常（${pbErr}），已回退到旧数据`
          : "Trakt 返回异常，已回退到上次成功的数据";
      }
    }
    let playbackAgeSec = 0;
    let playbackDataTs = 0;
    let playbackTsSource = null;
    if (typeof playbackSrc.age === "number") {
      playbackAgeSec = playbackSrc.age || 0;
      playbackDataTs = Date.now() - playbackAgeSec * 1000;
      playbackTsSource = "age";
    }
    if (playbackSrc.fromCache === false && playbackSrc.age === 0) {
      playbackDataTs = Date.now();
      playbackAgeSec = 0;
      playbackTsSource = "live-write";
    }
    if (!playbackDataTs) {
      playbackDataTs = userUpdatedAt || Date.now();
      playbackAgeSec = Math.max(
        0,
        Math.round((Date.now() - playbackDataTs) / 1000),
      );
      playbackTsSource = "fallback";
    }
    result.playbackAgeSec = playbackAgeSec;
    result.playbackDataTs = playbackDataTs || null;
    result.playbackTsSource = playbackTsSource;
    const gotLive = playbackSrc.fromCache === false;
    const refreshFailed =
      !!(pbWantLive || force) && !gotLive && !!(playbackSrc.fromCache === true);
    if (gotLive) {
      pbLastCheckAt = Date.now();
    }
    const stableSyncAt =
      syncState && Number.isFinite(Number(syncState.at)) && Number(syncState.at) > 0
        ? Number(syncState.at)
        : 0;
    let latestWatchedAt = 0;
    if (Array.isArray(playback)) {
      for (const it of playback) {
        if (!it || it.__localUpcoming || it.__localAired) continue;
        const t =
          Date.parse(
            it.paused_at ||
              it.last_watched_at ||
              (it.progress && it.progress.last_watched_at) ||
              "",
          ) || 0;
        if (t > latestWatchedAt) latestWatchedAt = t;
      }
    }
    const liveSyncAt = syncDataChangedAt;
    const dataSeenAt = Math.max(latestWatchedAt || 0, stableSyncAt || 0);
    const lastSyncAt =
      liveSyncAt ||
      dataSeenAt ||
      null;
    result.pauseUpdatedAt = lastSyncAt;
    result.continueUpdatedAt = lastSyncAt;
    result.lastSyncAt = lastSyncAt;
    result.playbackDataTs = playbackDataTs || lastSyncAt || null;
    result.stale = refreshFailed;
    result.refreshFailed = refreshFailed;
    if (refreshFailed) {
      result.refreshError =
        (playbackSrc.debug &&
          (playbackSrc.debug.rateLimited
            ? "rate_limited"
            : playbackSrc.debug.error || playbackSrc.debug.paused || null)) ||
        "upstream_failed";
    }
    result.syncMeta = {
      lastSyncAt: lastSyncAt,
      dataTs: playbackDataTs || null,
      checkedAt: pbLastCheckAt || null,
      source: result.playbackSource || null,
      stale: refreshFailed,
      freshSec: PLAYBACK_FRESH_SEC,
    };
    if (url.searchParams.get("debug") === "1") {
      result.playbackDebug = {
        source: result.playbackSource || null,
        ageSec: result.playbackAgeSec,
        dataTs: result.playbackDataTs,
        tsSource: playbackTsSource,
        pauseUpdatedAt: result.pauseUpdatedAt,
        continueUpdatedAt: result.continueUpdatedAt,
        userUpdatedAt: userUpdatedAt || null,
        items: Array.isArray(playback) ? playback.length : null,
        lastActivity: actSig && actSig.playbackTs ? actSig.playbackTs : null,
        ...(playbackSrc.debug || {}),
      };
    }
  }
  if (wantMeta) {
    if (profile && !profile.__error && profile.ids && profile.ids.trakt) {
      rememberTraktUserId(auth, profile.ids.trakt);
    }
    let displayName =
      profile && !profile.__error
        ? profile.name || profile.username || ""
        : "";
    let avatarUrl = "",
      avatarAlts = [];
    try {
      const av = pickAvatar(profile);
      avatarUrl = av.url;
      avatarAlts = av.alts;
    } catch {}
    if (!displayName) {
      try {
        const hint = readProfileHint(request);
        if (hint && (hint.name || hint.username))
          displayName = hint.name || hint.username || "";
      } catch {}
    }
    if (displayName) result.name = displayName;
    result.avatar = avatarUrl || null;
    result.avatarAlt = avatarAlts;
    result.metaSource =
      metaSrc.fromCache === true
        ? "cache"
        : metaSrc.fromCache === false
          ? "live"
          : "";
    result.metaAgeSec = metaSrc.age || 0;
    try {
      const pname = displayName || "";
      const pavatar = avatarUrl || "";
      const hint = readProfileHint(request);
      if (!hint || hint.name !== pname || hint.avatar !== pavatar) {
        if (pname || pavatar)
          outHeaders.append(
            "Set-Cookie",
            buildProfileCookie({ name: pname, avatar: pavatar }),
          );
      }
    } catch {}
  }
  const __renderTasks = [];
  if (wantHistory) { result.historyHtml = ""; result.historyMoreHtml = ""; }
  if (wantCalendar) result.calendarHtml = "";
  if (wantWatchlist) result.watchlistHtml = "";
  if (wantHistory) __renderTasks.push(async () => {
    try {
      const historyItems = Array.isArray(history)
        ? history
        : history && Array.isArray(history.items)
          ? history.items
          : null;
      await attachEntityPosters(
        historyItems,
        env,
        ctx,
        CK.histImages(userKey),
        20,
      ).catch(() => {});
      await attachEpisodeZhTitles(historyItems, env, ctx, 20).catch(() => {});
      let historyPageCount = 1;
      if (history && !Array.isArray(history) && history.pageCount)
        historyPageCount = Number(history.pageCount) || 1;
      else if (historyItems && historyItems.__pageCount)
        historyPageCount = historyItems.__pageCount || 1;
      const historyHasMore =
        historyPageCount > 1 ||
        (Array.isArray(historyItems) && historyItems.length >= PAGE_SIZE);
      result.historyHtml = renderHistoryPage(historyItems, env);
      result.historyMoreHtml = historyHasMore
        ? `<div class="load-more-wrap"><button class="load-more" data-page="2" onclick="loadMoreHistory(this)">加载更多</button></div>`
        : "";
    } catch {
      result.historyHtml = emptyPaneHtml("暂时无法加载观看记录");
      result.historyMoreHtml = "";
    }
  });
  if (wantCalendar) __renderTasks.push(async () => {
    try {
      let calFiltered = calendar;
      if (Array.isArray(calendar) && calendar.length) {
        const droppedIds = await getDroppedShowIds(headers, env, ctx, userKey);
        if (droppedIds && droppedIds.size) {
          calFiltered = calendar.filter((it) => {
            const sid = it && it.show && it.show.ids && it.show.ids.trakt;
            return !(sid && droppedIds.has(Number(sid)));
          });
        }
      }
      await attachEntityPosters(
        calFiltered,
        env,
        ctx,
        CK.calImages(userKey),
        20,
      ).catch(() => {});
      await markCalendarFinales(calFiltered, env, ctx);
      result.calendarHtml = renderCalendarPage(calFiltered, env, {});
    } catch {
      result.calendarHtml = emptyPaneHtml("暂时无法加载追剧日历");
    }
  });
  if (wantWatchlist) __renderTasks.push(async () => {
    try {
      if (!Array.isArray(watchlist)) {
        result.watchlistHtml = emptyPaneHtml("暂时无法加载待看列表");
      } else if (!watchlist.length) {
        result.watchlistHtml = emptyWatchlistHtml();
      } else {
        const list = watchlist;
        await attachWatchlistStills(list, env, ctx, userKey, {
          maxFetch: WATCHLIST_PAGE_SIZE,
        });
        const firstPage = list.slice(0, WATCHLIST_PAGE_SIZE),
          hasMore = list.length > WATCHLIST_PAGE_SIZE,
          cardsHtml = renderWatchlistItems(firstPage, env),
          moreHtml = hasMore
            ? `<div class="load-more-wrap"><button class="load-more" data-page="2" data-sort="added" onclick="loadMoreWatchlist(this)">加载更多</button></div>`
            : "";
        result.watchlistHtml =
          `<div id="watchlist-grid" class="grid">${cardsHtml}</div>` + moreHtml;
      }
    } catch {
      result.watchlistHtml = emptyPaneHtml("暂时无法加载待看列表");
    }
  });
  await Promise.all(__renderTasks.map((f) => f()));
  const isDebug = url.searchParams.get("debug") === "1";
  if (wantWatchlist) {
    result.watchlistSource =
      watchlistSrc.fromCache === true
        ? "cache"
        : watchlistSrc.fromCache === false
          ? "live"
          : "";
    if (isDebug) {
      result.watchlistDebug = {
        source: result.watchlistSource || null,
        items: Array.isArray(watchlist) ? watchlist.length : null,
        ...(watchlistSrc.debug || {}),
      };
    }
  }
  if (wantCalendar) {
    result.calendarSource =
      calendarSrc.fromCache === true
        ? "cache"
        : calendarSrc.fromCache === false
          ? "live"
          : "";
    if (isDebug) {
      result.calendarDebug = {
        source: result.calendarSource || null,
        items: Array.isArray(calendar) ? calendar.length : null,
        ...(calendarSrc.debug || {}),
      };
    }
  }
  if (wantHistory) {
    result.historySource =
      historySrc.fromCache === true
        ? "cache"
        : historySrc.fromCache === false
          ? "live"
          : "";
    if (isDebug) {
      result.historyDebug = {
        source: result.historySource || null,
        items: Array.isArray(history)
          ? history.length
          : history && Array.isArray(history.items)
            ? history.items.length
            : null,
        pageCount:
          history && !Array.isArray(history) && history.pageCount
            ? history.pageCount
            : null,
        ...(historySrc.debug || {}),
      };
    }
  }
  if (isDebug) {
    result.kvStats = ctx && ctx.__kvStat ? ctx.__kvStat : null;
  }
  if (part === "meta") {
    outHeaders.set("Cache-Control", "private, max-age=60, stale-while-revalidate=300");
  } else if (part === "calendar") {
    outHeaders.set("Cache-Control", "private, max-age=120, stale-while-revalidate=600");
  }
  return jsonResp(result, outHeaders);
}
async function refreshWatchDataForUser(env, ctx, rec) {
  const traktId = rec && rec.traktId;
  const userKey = (rec && rec.userKey) || traktId;
  if (!traktId || !env || !env.TMDB_CACHE) return { ok: false, reason: "no-user" };
  const cooling = await syncTraktCooldownFromKV(env, userKey, ctx);
  if (cooling > 0 || isTraktRateLimited(userKey)) {
    return { ok: false, reason: "cooling", cooling };
  }
  let auth = await readSharedToken(env, traktId, ctx);
  if (!auth || !auth.access_token) return { ok: false, reason: "no-token" };
  auth = await refreshIfNeeded(auth, env, ctx);
  if (!auth || !auth.access_token) return { ok: false, reason: "token-refresh-failed" };
  if (auth.trakt_id == null) auth.trakt_id = traktId;
  const headers = makeTraktHeaders(env, auth);
  const fetchJson = (u, retries = 1, timeout = 8000) =>
    traktFetch(u, headers, {
      retries,
      timeout,
      userKey,
      wantPageCount: true,
      backoffBase: 400,
    });
  const src = { fromCache: true, age: 0 };
  const result = { ok: true, userKey, parts: {} };
  try {
    let prevSig = null;
    try {
      const st = await readSyncState(env, userKey, ctx);
      if (st && typeof st.sig === "string") prevSig = st.sig;
    } catch {}
    const freshSig = await getUserActivitySig(headers, env, ctx, userKey, true).catch(
      () => null,
    );
    if (freshSig && freshSig.sig && prevSig && freshSig.sig === prevSig) {
      return { ok: true, userKey, skipped: true, reason: "sig-unchanged" };
    }
    await cachedJSON(
      env,
      ctx,
      CK.history(userKey, 1),
      async () => {
        const r = await fetchJson(
          `${TRAKT_API}/users/me/history?limit=${PAGE_SIZE}&page=1&extended=full&images=poster`,
        );
        if (r && r.__error) return r;
        if (Array.isArray(r)) return { items: r, pageCount: r.__pageCount || 1 };
        return r;
      },
      {
        ...CACHE_USER_LONG,
        ttl: AUTOSYNC_REFRESH_TTL,
        missTtl: MISS_KV_TTL,
        bypass: true,
        revalidate: false,
        swr: 0,
        jitter: 0,
        sourceTracker: src,
        lastGoodKey: CK.lastGood.history(userKey, 1),
        staleRetention: USER_SHORT_STALE_RETENTION,
        userKey,
      },
    );
    result.parts.history = true;
    const rawPb = await cachedJSON(
      env,
      ctx,
      CK.playback(userKey),
      async () => {
        if (isTraktRateLimited(userKey)) return null; // 限流：走 lastGood/SWR
        const upNextP = Promise.race([
          fetchJson(
            `${TRAKT_API}/sync/progress/up_next?extended=full&images=poster,screenshot,fanart&limit=30`,
            1,
            6000,
          ).catch((e) => ({ __error: String(e) })),
          new Promise((r) =>
            setTimeout(() => r({ __error: "up_next timeout" }), 6500),
          ),
        ]);
        const [paused, upNextRaw] = await Promise.all([
          fetchJson(`${TRAKT_API}/sync/playback?extended=full`, 1, 12000),
          upNextP,
        ]);
        if (!Array.isArray(paused)) return { __error: (paused && paused.__error) || "playback fetch failed" };
        const upNext = Array.isArray(upNextRaw) ? upNextRaw : [];
        return { paused, upNext };
      },
      {
        ...CACHE_USER_LONG,
        ttl: AUTOSYNC_REFRESH_TTL,
        bypass: true,
        revalidate: false,
        swr: 0,
        jitter: 0,
        sourceTracker: src,
        lastGoodKey: CK.lastGood.playback(userKey),
        staleRetention: USER_SHORT_STALE_RETENTION,
        userKey,
      },
    );
    result.parts.playback = !!(rawPb && !rawPb.__error);
    if (result.parts.playback && rawPb && !rawPb.__error) {
      try {
        const seed = []
          .concat(Array.isArray(rawPb.paused) ? rawPb.paused : [])
          .concat(Array.isArray(rawPb.upNext) ? rawPb.upNext : []);
        if (seed.length) {
          await attachContinueStillsForPlayback(seed, env, ctx, userKey, {
            maxFetch: 12,
          });
          result.parts.playbackEnriched = true;
        }
      } catch (_) {}
    }
    await getWatchedEpisodeIds(headers, env, ctx, userKey, true).catch(() => null);
    result.parts.watchedEpisodes = true;
    await getWatchedMovieIds(headers, env, ctx, userKey, true).catch(() => null);
    result.parts.watchedMovies = true;
    if (freshSig && freshSig.sig) {
      const patch = { sig: freshSig.sig, at: Date.now() };
      if (freshSig.watchedAt) patch.watchedAt = freshSig.watchedAt;
      if (freshSig.playbackTs) patch.playbackTs = freshSig.playbackTs;
      const p = writeSyncState(env, ctx, userKey, patch, true);
      if (p && typeof p.catch === "function") p.catch(() => {});
    }
  } catch (e) {
    result.ok = false;
    result.error = String(e && e.message ? e.message : e);
  }
  return result;
}
const HOME_PLATFORM_IDS = [
  "netflix",
  "disney",
  "hbomax",
  "appletv",
  "prime",
  "iqiyi",
  "youku",
  "tencent",
  "mgtv",
  "bilibili",
];
const THEATER_PLATFORMS = [
  {
    id: "X剧场",
    name: "X剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece729dcad.webp",
  },
  {
    id: "迷雾剧场",
    name: "迷雾剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece725757e.webp",
  },
  {
    id: "白夜剧场",
    name: "白夜剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece7195f5a.webp",
  },
  {
    id: "正午阳光",
    name: "正午阳光",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece7452614.webp",
  },
  {
    id: "大家剧场",
    name: "大家剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece757f1ff.webp",
  },
  {
    id: "微尘剧场",
    name: "微尘剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece75743b9.webp",
  },
  {
    id: "恋恋剧场",
    name: "恋恋剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece7551af6.webp",
  },
  {
    id: "生花剧场",
    name: "生花剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece73ce3ac.webp",
  },
  {
    id: "板凳单元",
    name: "板凳单元",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece72a3dc6.webp",
  },
  {
    id: "小逗剧场",
    name: "小逗剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece763f652.webp",
  },
  {
    id: "十分剧场",
    name: "十分剧场",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece76b8b4e.webp",
  },
  {
    id: "横屏短剧",
    name: "横屏短剧",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece7501e53.webp",
  },
  {
    id: "萤火单元",
    name: "萤火单元",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece733387d.webp",
  },
  {
    id: "悬疑剧",
    name: "悬疑剧",
    logo: "https://picui.ogmua.cn/s1/2026/10/26/6adece732b0ad.webp",
  },
];
function platformLogoSrc(p) {
  const t = encodeURIComponent(p.name || "");
  if (p.logo) {
    return "/logo?u=" + encodeURIComponent(p.logo) + "&t=" + t;
  }
  return "/logo?t=" + t;
}
function renderPlatformCard(p, extraAttr) {
  const attr = extraAttr || `data-platform-id="${esc(p.id)}"`;
  return `<button type="button" class="platform-card" ${attr} title="${esc(p.name)}"><div class="platform-card-left"><img class="platform-card-logo" src="${platformLogoSrc(p)}" alt="" loading="lazy" decoding="async"><span class="platform-card-name">${esc(p.name)}</span></div><div class="platform-card-right"><div class="platform-card-posters" data-plat-posters="${esc(p.id)}"><span class="platform-card-poster p0 platform-card-poster-ph"></span><span class="platform-card-poster p1 platform-card-poster-ph"></span><span class="platform-card-poster p2 platform-card-poster-ph"></span><span class="platform-card-poster p3 platform-card-poster-ph"></span></div></div></button>`;
}
function renderPlatformRows() {
  const cards = HOME_PLATFORM_IDS.map((id) => PLATFORMS[id]).filter(Boolean);
  return `<div class="platform-rows"><div class="platform-row"><div class="platform-cards">${cards.map((p) => renderPlatformCard(p)).join("")}</div></div></div>`;
}
function renderTheaterPlatformRows() {
  return `<div class="platform-rows theater-platform-rows"><div class="platform-row"><div class="platform-cards">${THEATER_PLATFORMS.map(
    (p) => renderPlatformCard(p, `data-theater-platform="${esc(p.id)}"`),
  ).join("")}</div></div></div>`;
}
function skeletonHtml(n, grid) {
  const count = n || (grid ? 6 : 4);
  let cards = "";
  for (let i = 0; i < count; i++) {
    cards +=
      '<div class="sk-card"' +
      (grid ? "" : ' style="flex:0 0 92px"') +
      '><div class="sk sk-poster"></div><div class="sk sk-line w80"></div>' +
      (grid ? '<div class="sk sk-line w40"></div>' : "") +
      "</div>";
  }
  return grid
    ? '<div class="sk-grid">' + cards + "</div>"
    : '<div class="sk-row" style="display:flex;gap:10px;overflow:hidden">' +
        cards +
        "</div>";
}
function renderHomeSkeleton(initialDetail, profileHint) {
  const boot = initialDetail
    ? `<script>window.addEventListener('load',()=>{const s=${jsStr(initialDetail)},idx=s.indexOf('/');if(idx>0)openDetail(s.slice(0,idx),s.slice(idx+1),false);});<\/script>`
    : "";
  const heroAvatarHtml =
    profileHint && profileHint.avatar
      ? `<img src="${esc(profileHint.avatar)}" alt="" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block">`
      : `<span class="hero-avatar-ph"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.6" r="3.5"/><path d="M4.8 20c1.1-4.1 3.9-6.1 7.2-6.1s6.1 2 7.2 6.1"/></svg></span>`;
  const section = (id, title, extraHtml) =>
    `<div class="home-section"><div class="home-section-head"><h2 class="home-section-title">${title}</h2><button class="home-more-btn" type="button" onclick="openListModal('${id}')"><span>查看更多</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div>${extraHtml || ""}<div class="h-scroll-wrap"><div class="h-scroll" id="${id}-hscroll"><div class="pane-loading has-sk" style="padding:10px 0">${skeletonHtml(4, false)}</div></div></div></div>`;
  return `<div class="container"><div class="top-sticky"><header class="hero"><div class="hero-left"><span class="hero-avatar" id="hero-avatar" aria-hidden="true">${heroAvatarHtml}</span><div class="hero-text"><p class="updated-at" id="updated-at" title="最近一次有数据变化的更新"></p></div></div><div class="hero-actions"><button class="btn-action" id="btn-refresh" onclick="forceRefresh()" title="刷新观看数据（豆瓣/热榜/平台等按日缓存，到期自动更新）"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/></svg><span>刷新</span></button><button class="btn-action" id="btn-autosync" onclick="toggleAutoSync()" title="服务器自动更新观看记录（默认关闭，开启后每小时自动更新）" aria-label="自动更新：关闭" aria-pressed="false"><span class="theme-icon" id="autosync-icon"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span><span id="autosync-label">自动</span></button><button class="btn-action" id="btn-theme" onclick="cycleTheme()" title="主题：深色" aria-label="切换主题：深色"><span class="theme-icon" id="theme-icon"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></span><span>主题</span></button><button class="btn-action" id="btn-logout" onclick="logout()" title="退出登录"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg><span>退出</span></button></div></header></div><section id="playback" class="pane active">${section("playback", "继续观看")}<div class="home-section platform-section"><div class="home-section-head"><h2 class="home-section-title">流媒体平台</h2></div>${renderPlatformRows()}<div class="home-section theater-platform-section"><div class="home-section-head"><h2 class="home-section-title">平台剧场</h2></div>${renderTheaterPlatformRows()}</div>${section("qq-teaser", "国内看点", '<div class="theater-home-tabs" id="qq-teaser-home-tabs" style="display:none"></div>')}${section("guduo", "骨朵热榜", '<div class="theater-home-tabs" id="guduo-home-tabs" style="display:none"></div>')}${section("douban", "豆瓣热播", '<div class="theater-home-tabs" id="douban-home-tabs" style="display:none"></div>')}<div class="home-section upcoming-section"><div class="home-section-head"><h2 class="home-section-title">即将上映</h2><button class="home-more-btn" type="button" onclick="openListModal('upcoming')"><span>查看更多</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div><div class="upcoming-timeline" id="upcoming-timeline"><div class="pane-loading has-sk" style="padding:14px 0">${skeletonHtml(4, false)}</div></div></div></section><section id="progress" class="pane"><div class="progress-wrap"><div class="progress-head"><div class="progress-head-text"><span class="progress-title">进度</span><span class="progress-subtitle" id="progress-cur-label">进行中</span></div><div class="douban-filter-tabs progress-tabs" id="progress-tabs"><button class="douban-filter-tab active" type="button" data-pstatus="ongoing" title="进行中" aria-label="进行中"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12M6 21h12M8 3c0 4.5 4 5 4 9s-4 4.5-4 9M16 3c0 4.5-4 5-4 9s4 4.5 4 9"/></svg></button><button class="douban-filter-tab" type="button" data-pstatus="completed" title="已完成" aria-label="已完成"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg></button><button class="douban-filter-tab" type="button" data-pstatus="ended" title="已完结" aria-label="已完结"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg></button><button class="douban-filter-tab" type="button" data-pstatus="dropped" title="已弃看" aria-label="已弃看"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg></button></div></div><div id="progress-grid" class="grid"><div class="pane-loading has-sk" style="padding:18px 0">${skeletonHtml(6, true)}<div class="loading-note">正在加载进度</div></div></div><div id="progress-more-wrap" class="load-more-wrap" style="display:none"><button type="button" class="load-more" id="progress-more">加载更多</button></div></div></section><section id="watchlist" class="pane"><div class="pane-loading has-sk" style="padding:18px 0">${skeletonHtml(6, true)}<div class="loading-note">正在加载待看</div></div></section><section id="calendar" class="pane"><div class="pane-loading has-sk" style="padding:18px 0">${skeletonHtml(6, true)}<div class="loading-note">正在加载日历</div></div></section><section id="history" class="pane"><div class="grid"></div><div id="history-more"></div></section><section id="search" class="pane"><div class="search-bar"><input id="search-input" class="search-input" type="search" placeholder="搜索电影 / 剧集" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div><div id="search-results" class="grid"></div></section><section id="me" class="pane"><div class="me-hub">
  <div class="me-stat-card">
    <div class="me-stats">
      <div class="me-stat-col">
        <div class="me-stat-title">本月</div>
        <div class="me-stat-grid">
          <div class="me-stat"><b data-mestat="month.movies">–</b><span class="me-stat-label"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 6V4M17 6V4M2 12h20"/></svg>电影</span></div>
          <div class="me-stat"><b data-mestat="month.shows">–</b><span class="me-stat-label"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 21h8M12 19v2"/></svg>剧集</span></div>
          <div class="me-stat"><b data-mestat="month.uniqueEpisodes">–</b><span class="me-stat-label"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>集数</span></div>
          <div class="me-stat"><b data-mestat="month.hours">–</b><span class="me-stat-label"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>小时</span></div>
        </div>
        <button class="me-stat-link" type="button" data-me-act="summary-month">月度回顾 <span>›</span></button>
      </div>
      <div class="me-stat-col">
        <div class="me-stat-title">所有时间</div>
        <div class="me-stat-grid">
          <div class="me-stat"><b data-mestat="life.movies">–</b><span class="me-stat-label"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 6V4M17 6V4M2 12h20"/></svg>电影</span></div>
          <div class="me-stat"><b data-mestat="life.shows">–</b><span class="me-stat-label"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 21h8M12 19v2"/></svg>剧集</span></div>
          <div class="me-stat"><b data-mestat="life.episodes">–</b><span class="me-stat-label"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>集数</span></div>
          <div class="me-stat"><b data-mestat="life.hours">–</b><span class="me-stat-label"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>小时</span></div>
        </div>
        <button class="me-stat-link" type="button" data-me-act="summary-all">查看所有统计 <span>›</span></button>
      </div>
    </div>
  </div>
  <div class="me-sections">
    <div class="me-section" data-melist="calendar"><div class="me-section-head"><h2 class="me-section-title">日历</h2><button class="me-more-btn" type="button" data-goto="calendar"><span>查看更多</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div><div class="h-scroll-wrap"><div class="h-scroll me-hscroll" id="me-list-calendar"><div class="me-list-sk"><span></span><span></span><span></span><span></span><span></span><span></span></div></div></div></div>
    <div class="me-section" data-melist="watchlist"><div class="me-section-head"><h2 class="me-section-title">待看</h2><button class="me-more-btn" type="button" data-goto="watchlist"><span>查看更多</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div><div class="h-scroll-wrap"><div class="h-scroll me-hscroll" id="me-list-watchlist"><div class="me-list-sk"><span></span><span></span><span></span><span></span><span></span><span></span></div></div></div></div>
    <div class="me-section" data-melist="progress"><div class="me-section-head"><h2 class="me-section-title">进度</h2><button class="me-more-btn" type="button" data-goto="progress"><span>查看更多</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div><div class="h-scroll-wrap"><div class="h-scroll me-hscroll" id="me-list-progress"><div class="me-list-sk"><span></span><span></span><span></span><span></span><span></span><span></span></div></div></div></div>
    <div class="me-section" data-melist="history"><div class="me-section-head"><h2 class="me-section-title">历史</h2><button class="me-more-btn" type="button" data-goto="history"><span>查看更多</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div><div class="h-scroll-wrap"><div class="h-scroll me-hscroll" id="me-list-history"><div class="me-list-sk"><span></span><span></span><span></span><span></span><span></span><span></span></div></div></div></div>
  </div>
  <div class="me-settings-card is-collapsed" id="me-player-card">
    <button type="button" class="me-settings-toggle" id="me-player-toggle" aria-expanded="false" aria-controls="me-player-body">
      <span class="me-settings-toggle-main">
        <span class="me-settings-head">播放器</span>
        <span class="me-settings-cur" id="me-player-cur">Infuse</span>
      </span>
      <svg class="me-settings-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
    </button>
    <div class="me-settings-body" id="me-player-body" hidden>
      <div class="me-settings-desc">点击海报播放时跳转的 App，可随时切换</div>
      <div class="player-pref" id="player-pref" role="radiogroup" aria-label="播放器">
        <button type="button" class="player-opt" data-player="infuse" role="radio" aria-checked="false">
          <span class="player-opt-name">Infuse</span>
          <span class="player-opt-check" aria-hidden="true"></span>
        </button>
        <button type="button" class="player-opt" data-player="libra" role="radio" aria-checked="false">
          <span class="player-opt-name">Libra</span>
          <span class="player-opt-check" aria-hidden="true"></span>
        </button>
        <button type="button" class="player-opt" data-player="eplayerx" role="radio" aria-checked="false">
          <span class="player-opt-name">EplayerX</span>
          <span class="player-opt-check" aria-hidden="true"></span>
        </button>
      </div>
    </div>
  </div>
  </div>
</div></section><nav class="tabs"><i class="tab-pill" id="tab-pill" aria-hidden="true"></i><button class="tab active" data-tab="playback"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg><span>首页</span></button><button class="tab" data-tab="me"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c1.1-4 3.9-6.1 7.2-6.1s6.1 2.1 7.2 6.1"/></svg><span>我的</span></button><button class="tab" data-tab="search"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg><span>搜索</span></button></nav></div><div id="list-modal" class="list-modal"><div class="list-modal-backdrop" onclick="closeListModal()"></div><div class="list-modal-panel"><div class="list-modal-head"><h3 class="list-modal-title" id="list-modal-title"></h3><button type="button" class="list-modal-close" onclick="closeListModal()" aria-label="关闭">×</button></div><div class="list-modal-body" id="list-modal-body"></div></div></div><div id="summary-modal" class="summary-modal" role="dialog" aria-modal="true" aria-label="观看小结"><div class="summary-backdrop" onclick="window.__closeSummary()"></div><div class="summary-panel"><div class="summary-head"><h2 class="summary-title">观看小结</h2><button type="button" class="summary-close" onclick="window.__closeSummary()" aria-label="关闭">×</button></div><div id="summary-modal-body" class="summary-body"><div class="pane-loading has-sk" style="padding:18px 0">${skeletonHtml(3, true)}<div class="loading-note">正在统计</div></div></div></div></div><div id="person-modal" class="person-modal"><div class="person-backdrop" onclick="closePerson()"></div><div class="person-panel"><div class="person-panel-head"><div class="person-panel-name" id="person-modal-name"></div><button class="person-close" onclick="closePerson()" aria-label="关闭">×</button></div><div class="person-panel-body" id="person-modal-body"></div></div></div><div id="confirm-modal" class="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title" style="display:none"><div class="confirm-backdrop"></div><div class="confirm-panel"><div class="confirm-icon" id="confirm-icon">?</div><div class="confirm-title" id="confirm-title"></div><div class="confirm-msg" id="confirm-msg"></div><div class="confirm-actions"><button class="confirm-btn confirm-cancel" id="confirm-cancel" type="button">取消</button><button class="confirm-btn confirm-ok" id="confirm-ok" type="button">确定</button></div></div></div><div id="modal" class="modal"><div class="modal-backdrop" onclick="closeDetail()"></div><div class="modal-panel"><div class="modal-shell"><button class="modal-close" onclick="closeDetail()" aria-label="关闭"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="modal-body" id="modal-body"></div></div></div></div><div id="show-cal-modal" class="show-cal-modal"><div class="show-cal-backdrop" onclick="closeShowCal()"></div><div class="show-cal-panel"><div class="show-cal-head"><div class="show-cal-name" id="show-cal-name"></div><button class="show-cal-close" onclick="closeShowCal()" aria-label="关闭">×</button></div><div class="show-cal-info" id="show-cal-info"></div><div class="show-cal-nav"><button onclick="calShiftMonth(-1)" aria-label="上个月">‹</button><div id="show-cal-month">—</div><button onclick="calShiftMonth(1)" aria-label="下个月">›</button></div><div class="show-cal-weekdays"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div><div class="show-cal-grid" id="show-cal-grid"></div><div class="show-cal-legend"><span class="legend-item"><i class="legend-dot legend-past"></i>已播出</span><span class="legend-item"><i class="legend-dot legend-today"></i>今天</span><span class="legend-item"><i class="legend-dot legend-future"></i>待播出</span></div><div class="show-cal-detail" id="show-cal-detail"></div></div></div><script src="/app.js?v=${appJsVer()}" defer><\/script>${boot}`;
}
async function handleDetailExtras(request, env, ctx) {
  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  const tmdbId = url.searchParams.get("tmdb");
  let imdbId = String(url.searchParams.get("imdb") || "").trim();
  if (/^\d+$/.test(imdbId)) imdbId = "tt" + imdbId.padStart(7, "0");
  imdbId = imdbId.toLowerCase();
  if (imdbId && !/^tt\d{1,12}$/.test(imdbId)) imdbId = "";
  if (!type || (type !== "movie" && type !== "show"))
    return new Response("bad params", { status: 400 });
  if (tmdbId && !/^\d{1,12}$/.test(tmdbId))
    return new Response("bad params", { status: 400 });
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  const { auth, needsCookieUpdate } = A;
  const t = type === "movie" ? "movie" : "tv";
  const isMovie = type === "movie";
  const out = {};
  const jobs = [];
  if (tmdbId && env.TMDB_API_KEY) {
    jobs.push(
      tmdbDetailCached(
        `/${t}/${tmdbId}?append_to_response=credits,recommendations,external_ids`,
        env,
        ctx,
      )
        .then((d) => {
          out.tmdbFull = d;
        })
        .catch(() => {}),
    );
    jobs.push(
      fetchTmdbVideos(t, tmdbId, env, ctx)
        .then((v) => {
          out.videos = v;
        })
        .catch(() => {}),
    );
  }
  if (imdbId) {
    jobs.push(
      fetchOmdbRatings(imdbId, env, ctx)
        .then((r) => {
          out.omdb = r;
        })
        .catch(() => {}),
    );
  }
  await Promise.all(jobs);
  const tmdbFull = out.tmdbFull;
  if (!out.omdb && env.OMDB_API_KEY) {
    const fallbackImdb =
      (tmdbFull &&
        (tmdbFull.imdb_id ||
          (tmdbFull.external_ids && tmdbFull.external_ids.imdb_id))) ||
      null;
    if (fallbackImdb && String(fallbackImdb).toLowerCase() !== imdbId) {
      try {
        out.omdb = await fetchOmdbRatings(fallbackImdb, env, ctx);
      } catch {}
    }
  }
  let collectionHtml = "";
  try {
    if (isMovie && tmdbFull && tmdbFull.belongs_to_collection) {
      const colMeta = tmdbFull.belongs_to_collection;
      const colId = colMeta && colMeta.id != null ? Number(colMeta.id) : NaN;
      if (Number.isFinite(colId) && colId > 0 && env.TMDB_API_KEY) {
        let movieCollection = await tmdbDetailCached(
          `/collection/${colId}`,
          env,
          ctx,
        );
        if (
          movieCollection &&
          typeof movieCollection === "object" &&
          !movieCollection.__error &&
          Array.isArray(movieCollection.parts) &&
          movieCollection.parts.length >= 2
        ) {
          if (!movieCollection.name && colMeta.name) {
            movieCollection = Object.assign({}, movieCollection, {
              name: colMeta.name,
            });
          }
          collectionHtml = renderMovieCollectionHtml(movieCollection, tmdbFull) || "";
        }
      }
    }
  } catch {}
  const cast = (
    tmdbFull && tmdbFull.credits && Array.isArray(tmdbFull.credits.cast)
      ? tmdbFull.credits.cast
      : []
  ).slice(0, 20);
  const castHtml = cast
    .map((c) => {
      const pid = c.id ? String(c.id) : "";
      const personAttrs = pid
        ? ` data-person-id="${esc(pid)}" data-person-name="${esc(c.name || "")}" role="button" tabindex="0"`
        : "";
      const cls = "cast" + (pid ? " clickable" : "");
      return `<div class="${cls}"${personAttrs}>${c.profile_path ? `<img class="cast-img" src="${TMDB_IMG}/w342${c.profile_path}" loading="lazy" decoding="async" alt="">` : `<div class="cast-img cast-ph" aria-hidden="true"><svg class="cast-ph-icon" viewBox="0 0 24 24" width="40" height="40" fill="currentColor" aria-hidden="true"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v1.2c0 .7.5 1.2 1.2 1.2h16.8c.7 0 1.2-.5 1.2-1.2v-1.2c0-3.2-6.4-4.8-9.6-4.8z"/></svg></div>`}<div class="cast-name">${esc(c.name || "")}</div><div class="cast-role">${esc(c.character || "")}</div></div>`;
    })
    .join("");
  const videos =
    out.videos && Array.isArray(out.videos.results)
      ? out.videos.results
      : tmdbFull && tmdbFull.videos && Array.isArray(tmdbFull.videos.results)
        ? tmdbFull.videos.results
        : [];
  const trailers = videos.filter(
    (v) =>
      v &&
      v.site === "YouTube" &&
      v.key &&
      (v.type === "Trailer" || v.type === "Teaser"),
  );
  trailers.sort((a, b) => {
    const score = (v) =>
      (v.official ? 100 : 0) +
      (v.type === "Trailer" ? 50 : 0) +
      (v.iso_639_1 === "zh" ? 10 : 0) +
      (v.iso_639_1 === "en" ? 5 : 0);
    return score(b) - score(a);
  });
  const trailersHtml = trailers
    .slice(0, 4)
    .map((v) => {
      const name = v.name || (v.type === "Teaser" ? "先导预告" : "预告片");
      return `<div class="trailer-card" data-yt-key="${esc(v.key)}"><div class="trailer-frame"></div><img class="trailer-thumb" src="https://img.youtube.com/vi/${esc(v.key)}/hqdefault.jpg" loading="lazy" decoding="async" alt="" onerror="this.parentNode.classList.add('no-thumb')"><span class="trailer-play"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" stroke="none"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z"/></svg></span><div class="trailer-name">${esc(name)}</div></div>`;
    })
    .join("");
  const recs = (
    tmdbFull &&
    tmdbFull.recommendations &&
    Array.isArray(tmdbFull.recommendations.results)
      ? tmdbFull.recommendations.results
      : []
  ).slice(0, 12);
  const recsHtml = recs
    .map((r, i) =>
      mediaItem({
        poster: tmdbPoster(r.poster_path),
        tag: isMovie ? "电影" : "剧集",
        tagClass: isMovie ? "movie" : "episode",
        title: r.title || r.name || "",
        overview: r.overview || "",
        line1: ((r.release_date || r.first_air_date || "") + "").slice(0, 4),
        delay: i * 20,
        detailType: isMovie ? "movie" : "show",
        detailId: "tmdb-" + r.id,
      }),
    )
    .join("");
  const tmdbRating =
    tmdbFull &&
    tmdbFull.vote_average != null &&
    Number(tmdbFull.vote_average) > 0
      ? Number(tmdbFull.vote_average)
      : null;
  const ratingsHtml =
    out.omdb || tmdbRating != null
      ? renderExtRatings(out.omdb, { tmdb: tmdbRating })
      : "";
  let traktStatusHtml = "";
  let traktActionsHtml = "";
  try {
    let traktId = String(url.searchParams.get("trakt") || "").trim();
    if (!/^\d{1,12}$/.test(traktId)) traktId = "";
    const userKey =
      A.auth && A.auth.trakt_id ? String(A.auth.trakt_id) : undefined;
    if (!traktId && tmdbId) {
      try {
        const arr = await traktGet(
          `${TRAKT_API}/search/tmdb/${tmdbId}?type=${type}`,
          A.headers,
          1,
          userKey,
          { urgent: true },
        );
        if (Array.isArray(arr) && arr.length) {
          const k = type === "movie" ? "movie" : "show";
          const tid =
            arr[0] && arr[0][k] && arr[0][k].ids && arr[0][k].ids.trakt;
          if (tid != null) traktId = String(tid);
        }
      } catch {}
    }
    if (traktId && tmdbFull) {
      let userProgress = null;
      let pausedEntry = null;
      let movieWatched = null;
      let inWatchlist = false;
      let anyOk = false;
      let progressOk = false;
      let watchedEpIds = null;
      let progressJobP = null;
      const tJobs = [];
      if (type === "show") {
        progressJobP = traktGet(
          `${TRAKT_API}/shows/${traktId}/progress/watched?hidden=false&specials=false`,
          A.headers,
          2,
          userKey,
          { urgent: true },
        ).then((r) => {
          if (r && !r.__error) {
            anyOk = true;
            const totals = traktProgressTotals(r);
            if (totals) {
              userProgress = Object.assign({}, r, {
                aired: totals.aired,
                completed: totals.completed,
                last_watched_at: r.last_watched_at || totals.lastAt || null,
                __syntheticAired: totals.synthetic === true,
              });
              progressOk = true;
            }
          }
          return r;
        });
        tJobs.push(progressJobP.catch(() => {}));
        tJobs.push(
          traktGet(
            `${TRAKT_API}/sync/playback/episodes?limit=100`,
            A.headers,
            2,
            userKey,
            { urgent: true },
          )
            .then((r) => {
              if (Array.isArray(r)) {
                pausedEntry = pickPausedShowEntry(r, traktId);
                anyOk = true;
              }
            })
            .catch(() => {}),
        );
      } else {
        tJobs.push(
          traktGet(
            `${TRAKT_API}/sync/history/movies/${traktId}?limit=1`,
            A.headers,
            2,
            userKey,
            { urgent: true },
          )
            .then((r) => {
              if (Array.isArray(r)) {
                anyOk = true;
                progressOk = true;
                if (r.length)
                  movieWatched = { last_watched_at: r[0].watched_at, plays: null };
              }
            })
            .catch(() => {}),
        );
      }
      tJobs.push(
        getWatchlistTmdbIds(
          A.headers,
          env,
          ctx,
          userKey,
          type === "movie" ? "movies" : "shows",
          true,
        )
          .then((ids) => {
            if (Array.isArray(ids)) {
              anyOk = true;
              const want = Number(tmdbFull.id);
              inWatchlist = ids.some((x) => Number(x) === want);
            }
          })
          .catch(() => {}),
      );
      if (type === "show" && progressJobP) {
        tJobs.push(
          progressJobP
            .catch(() => null)
            .then((r) => {
              const useful = r && !r.__error && !!traktProgressTotals(r);
              if (useful) return null;
              return Promise.race([
                getWatchedEpisodeIds(
                  A.headers,
                  env,
                  ctx,
                  userKey,
                  false,
                ).catch(() => null),
                new Promise((res) => {
                  setTimeout(() => res(null), 1000);
                }),
              ]);
            })
            .then((v) => {
              watchedEpIds = v || null;
              if (v) anyOk = true;
            })
            .catch(() => {}),
        );
      }
      let __tm;
      await Promise.race([
        Promise.all(tJobs),
        new Promise((r) => {
          __tm = setTimeout(r, 1500);
        }),
      ]).finally(() => clearTimeout(__tm));
      if (anyOk) {
        const genres = Array.isArray(tmdbFull.genres)
          ? tmdbFull.genres.map((g) => g.name)
          : [];
        const entity = {
          title: tmdbFull.title || tmdbFull.name || "",
          year: (
            (tmdbFull.release_date || tmdbFull.first_air_date || "") + ""
          ).slice(0, 4),
          overview: tmdbFull.overview || "",
          runtime: tmdbFull.runtime || null,
          rating: null,
          tagline: tmdbFull.tagline || "",
          genres,
          ids: {
            tmdb: tmdbFull.id || null,
            trakt: traktId || null,
            slug: null,
            imdb:
              tmdbFull.imdb_id ||
              (tmdbFull.external_ids && tmdbFull.external_ids.imdb_id) ||
              null,
          },
        };
        let initialSeasonNum = null;
        if (type === "show") {
          const pe = pausedEntry && pausedEntry.episode;
          if (pe && pe.season != null) initialSeasonNum = pe.season;
          if (initialSeasonNum == null && userProgress) {
            if (userProgress.next_episode && userProgress.next_episode.season)
              initialSeasonNum = userProgress.next_episode.season;
            else if (Array.isArray(userProgress.seasons)) {
              const w = userProgress.seasons.filter((x) => x.completed > 0);
              if (w.length) initialSeasonNum = w[w.length - 1].number;
            }
          }
        }
        if (
          initialSeasonNum == null &&
          Array.isArray(tmdbFull.seasons) &&
          tmdbFull.seasons.length
        ) {
          const real = tmdbFull.seasons.filter((s) => s.season_number > 0);
          initialSeasonNum = Number(
            (real.length ? real[real.length - 1] : tmdbFull.seasons[0])
              .season_number,
          );
        }
        const frag = renderDetailFragment({
          type,
          entity,
          traktId,
          userProgress,
          pausedEntry,
          pausedIsRewatch: false,
          movieWatched,
          tmdb: tmdbFull,
          credits: null,
          recommendations: null,
          initialSeasonNum,
          initialSeasonData: null,
          initialTraktEpisodes: [],
          thirdParty: null,
          inWatchlist,
          wlTmdbId: tmdbFull.id || null,
          imdbId,
          deferExtras: false,
          watchedEpIds,
          traktPending: false,
          progressUnknown: !progressOk,
          __traktOnly: true,
        });
        if (frag && typeof frag === "object") {
          traktStatusHtml = frag.statusHtml || "";
          traktActionsHtml = frag.barBtns
            ? `<div class="d-action-bar">${frag.barBtns}</div>`
            : "";
        }
      }
    }
  } catch {}
  return authResp(
    auth,
    needsCookieUpdate,
    JSON.stringify({
      castHtml,
      recsHtml,
      ratingsHtml,
      trailersHtml,
      collectionHtml,
      traktStatusHtml,
      traktActionsHtml,
    }),
    {
      contentType: "application/json; charset=utf-8",
      extra: {
        "Cache-Control": CC_NO_STORE,
      },
    },
  );
}
async function handlePerson(request, env, ctx) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id || !/^\d+$/.test(id))
    return new Response("bad params", { status: 400 });
  const A = await authed(request, env, ctx, { html: true });
  if (!A.ok) return A.response;
  const { auth, needsCookieUpdate } = A;
  if (!env.TMDB_API_KEY)
    return authResp(
      auth,
      needsCookieUpdate,
      emptyView({ text: "TMDB 未配置", error: true }),
      {
        status: 502,
      },
    );
  const person = await tmdbDetailCached(
    `/person/${id}?append_to_response=combined_credits,external_ids`,
    env,
    ctx,
  );
  if (!person)
    return authResp(
      auth,
      needsCookieUpdate,
      emptyView({ text: "加载失败，请稍后重试", error: true }),
      { status: 502 },
    );
  const name = person.name || "";
  const photo = person.profile_path
    ? `${TMDB_IMG}/w500${person.profile_path}`
    : null;
  const dept = person.known_for_department || "";
  const genderMap = { 1: "女", 2: "男" };
  const gender = genderMap[person.gender] || "";
  const birthday = person.birthday || "";
  const deathday = person.deathday || "";
  const place = person.place_of_birth || "";
  const bio = person.biography || "";
  const castCredits = [];
  const cc = person.combined_credits || {};
  if (Array.isArray(cc.cast)) {
    for (const c of cc.cast) {
      if (!c || !c.id) continue;
      const mt = c.media_type;
      if (mt !== "movie" && mt !== "tv") continue;
      castCredits.push(c);
    }
  }
  castCredits.sort((a, b) => {
    const da = a.release_date || a.first_air_date || "";
    const db = b.release_date || b.first_air_date || "";
    return String(db).localeCompare(String(da));
  });
  const creditsHtml = castCredits
    .slice(0, 30)
    .map((c, i) => {
      const isMovie = c.media_type === "movie";
      const title = isMovie
        ? c.title || c.original_title || ""
        : c.name || c.original_name || "";
      const year = ((c.release_date || c.first_air_date || "") + "").slice(
        0,
        4,
      );
      const poster = c.poster_path ? tmdbPoster(c.poster_path) : null;
      const role = c.character || "";
      return mediaItem({
        poster,
        tag: isMovie ? "电影" : "剧集",
        tagClass: isMovie ? "movie" : "episode",
        title,
        line1: year,
        line2: role,
        delay: Math.min(i, 24) * 20,
        detailType: isMovie ? "movie" : "show",
        detailId: "tmdb-" + c.id,
      });
    })
    .join("");
  const rows = [];
  if (dept) rows.push(`<div class="person-row"><b>职业</b>${esc(dept)}</div>`);
  if (gender)
    rows.push(`<div class="person-row"><b>性别</b>${esc(gender)}</div>`);
  if (birthday)
    rows.push(
      `<div class="person-row"><b>生日</b>${esc(birthday)}${deathday ? " — " + esc(deathday) : ""}</div>`,
    );
  if (place)
    rows.push(`<div class="person-row"><b>出生地</b>${esc(place)}</div>`);
  const html = `<div class="person-head">${photo ? `<img class="person-photo" src="${photo}" alt="">` : `<div class="person-photo person-photo-ph" aria-hidden="true"><svg class="cast-ph-icon" viewBox="0 0 24 24" width="40" height="40" fill="currentColor" aria-hidden="true"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v1.2c0 .7.5 1.2 1.2 1.2h16.8c.7 0 1.2-.5 1.2-1.2v-1.2c0-3.2-6.4-4.8-9.6-4.8z"/></svg></div>`}<div class="person-info"><div class="person-name">${esc(name)}</div>${rows.length ? `<div class="person-rows">${rows.join("")}</div>` : ""}</div></div>${bio ? `<div class="person-bio">${esc(bio)}</div>` : ""}${creditsHtml ? `<div class="person-credits-title">参演作品</div><div class="grid">${creditsHtml}</div>` : '<p class="person-sub">暂无参演作品信息</p>'}`;
  return authResp(auth, needsCookieUpdate, html, {
    extra: { "Cache-Control": CC_NO_STORE },
  });
}
async function handleSeason(request, env, ctx) {
  const url = new URL(request.url),
    seasonNum = parseInt(url.searchParams.get("season") || "0"),
    tmdbId = url.searchParams.get("tmdb"),
    slug = url.searchParams.get("slug") || "",
    forceSeason = url.searchParams.get("force") === "1";
  let showId = url.searchParams.get("show") || "";
  if (isNaN(seasonNum) || (!showId && !tmdbId))
    return new Response("bad params", { status: 400 });
  if (tmdbId && !/^\d{1,12}$/.test(tmdbId))
    return new Response("bad params", { status: 400 });
  const A = await authed(request, env, ctx, { html: true, strict: true });
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const kvCoolingSec = await syncTraktCooldownFromKV(env, userKey, ctx);
  const rateLimitedNow = kvCoolingSec > 0 || isTraktRateLimited(userKey);
  let validShowId = !!(showId && /^\d+$/.test(showId));
  if (!validShowId && tmdbId) {
    try {
      const resolved = await cachedJSON(
        env,
        ctx,
        CK.traktSearch("show", tmdbId),
        async () => {
          const arr = await traktGet(
            `${TRAKT_API}/search/tmdb/${tmdbId}?type=show`,
            headers,
            2,
            userKey,
          );
          if (!Array.isArray(arr) || !arr.length) return null;
          return (
            (arr[0].show && arr[0].show.ids && arr[0].show.ids.trakt) || null
          );
        },
        { ttl: ENTITY_KV_TTL, missTtl: 120, swr: 3600, userKey },
      );
      if (resolved != null && /^\d+$/.test(String(resolved))) {
        showId = String(resolved);
        validShowId = true;
      }
    } catch {}
  }
  const freshProgressP =
    validShowId && !rateLimitedNow
      ? __activityDiffers(headers, env, ctx, userKey).catch(() => false)
      : Promise.resolve(false);
  const dirtyAtP = progressDirtyAt(env, userKey, undefined, ctx);
  const progTracker = { fromCache: null, age: 0 };
  const [progress, traktSeason, tmdbSeason, watchedEpIds] = await Promise.all([
    validShowId
      ? (async () => {
          const freshProgress = await freshProgressP;
          return cachedJSON(
            env,
            ctx,
            CK.watchProgress(userKey, showId),
            async () => {
              const r = await traktGet(
                `${TRAKT_API}/shows/${showId}/progress/watched?hidden=false&specials=false`,
                headers,
                2,
                userKey,
              );
              return r && !r.__error ? r : null;
            },
            {
              ttl: 180,
              missTtl: 60,
              swr: 0,
              jitter: 300,
              userKey,
              sourceTracker: progTracker,
              lastGoodKey: CK.lastGood.watchProgress(userKey, showId),
              staleRetention: USER_SHORT_STALE_RETENTION,
              ...((freshProgress || forceSeason || (await dirtyAtP) > 0) &&
              !rateLimitedNow
                ? { bypass: true }
                : {}),
            },
          );
        })()
      : Promise.resolve(null),
    validShowId
      ? cachedJSON(
          env,
          ctx,
          CK.season(showId, seasonNum),
          async () => {
            const r = await traktGet(
              `${TRAKT_API}/shows/${showId}/seasons/${seasonNum}?extended=full,episodes`,
              headers,
              2,
              userKey,
            );
            return r && !r.__error ? r : null;
          },
          {
            ttl: seasonTtl,
            missTtl: 60,
            swr: 3600,
            jitter: 300,
          },
        )
      : Promise.resolve(null),
    tmdbId && env.TMDB_API_KEY
      ? tmdbDetailCached(`/tv/${tmdbId}/season/${seasonNum}`, env, ctx)
      : Promise.resolve(null),
    (async () => {
      let __tm;
      const __p = (async () => {
        const fresh = await freshProgressP;
        return getWatchedEpisodeIds(
          headers,
          env,
          ctx,
          userKey,
          !!forceSeason || !!fresh,
        ).catch(() => null);
      })();
      if (ctx && typeof ctx.waitUntil === "function")
        ctx.waitUntil(__p.then(() => {}, () => {}));
      return Promise.race([
        __p,
        new Promise((r) => {
          __tm = setTimeout(() => r(null), 1800);
        }),
      ]).finally(() => clearTimeout(__tm));
    })(),
  ]);
  if (progTracker.fromCache === false) clearProgressDirty(env, ctx, userKey);
  const seasonProgress = Array.isArray(progress && progress.seasons)
    ? progress.seasons.find((s) => Number(s.number) === Number(seasonNum))
    : null;
  const traktEpisodes =
    traktSeason && Array.isArray(traktSeason.episodes)
      ? traktSeason.episodes
      : Array.isArray(traktSeason)
        ? traktSeason
        : [];
  return authResp(
    auth,
    needsCookieUpdate,
    renderSeasonEpisodes(
      seasonProgress,
      tmdbSeason,
      seasonNum,
      slug,
      traktEpisodes,
      tmdbId,
      watchedEpIds,
      progress,
      validShowId ? showId : null,
      rateLimitedNow && !seasonProgress && !watchedEpIds,
    ),
    { extra: { "Cache-Control": CC_NO_STORE } },
  );
}
async function handleWatchDiag(request, env, ctx) {
  const url = new URL(request.url);
  const showParam = url.searchParams.get("show") || "";
  const tmdbId = url.searchParams.get("tmdb") || "";
  const seasonNum = parseInt(url.searchParams.get("season") || "1", 10);
  const wantLive = url.searchParams.get("live") === "1";
  const A = await authed(request, env, ctx, { strict: true });
  if (!A.ok) return A.response;
  const { headers, userKey } = A;
  const bearer =
    headers && typeof headers.get === "function"
      ? String(headers.get("Authorization") || "")
      : "";
  const rawTok = bearer ? bearer.replace(/^Bearer\s+/i, "").trim() : "";
  const wantReset = url.searchParams.get("reset") === "1";
  let didReset = false;
  if (wantReset) {
    const uk = userKey || "__anon__";
    __nitroDownUntil = 0;
    __traktRateLimitByUser.delete(uk);
    __traktStrikes.delete(uk);
    __traktRateLimitSource.delete(uk);
    try {
      const todayReset = new Date(Date.now() + BJ_OFFSET_MS)
        .toISOString()
        .slice(0, 10);
      await safeDeleteKvKeys(
        env,
        ctx,
        [
          CK.playback(userKey),
          CK.lastGood.playback(userKey),
          calendarCacheKey(userKey, todayReset),
          `act:${userKey}`,
          CK.syncState(userKey),
          "sys:trakt:cd:u:" + uk,
        ].filter(Boolean),
      );
      didReset = true;
    } catch {}
  }
  const kvCooling = await syncTraktCooldownFromKV(env, userKey, ctx);
  const coolingSec =
    kvCooling > 0 ? kvCooling : traktRateLimitedRemaining(userKey);
  let traktId = /^\d+$/.test(showParam) ? showParam : null;
  if (!traktId && /^\d{1,12}$/.test(tmdbId)) {
    const arr = await traktGet(
      `${TRAKT_API}/search/tmdb/${tmdbId}?type=show`,
      headers,
      1,
      userKey,
    );
    if (Array.isArray(arr) && arr[0] && arr[0].show && arr[0].show.ids) {
      traktId = String(arr[0].show.ids.trakt);
    }
  }
  const authInfo = {
    hasToken: !!rawTok,
    scheme: bearer ? bearer.split(/\s+/)[0] : null,
    tokenFp: rawTok ? `${rawTok.slice(0, 6)}…${rawTok.slice(-4)}` : null,
    flaggedInvalid: tokenIsKnownBad(rawTok),
    expiresInSec:
      A.auth && A.auth.expires_at
        ? Math.round((A.auth.expires_at - Date.now()) / 1000)
        : null,
    userKey: userKey || null,
  };
  const budgetInfo = traktBudgetStats(userKey);
  const out = {
    userKey: userKey || null,
    coolingSec,
    traktId,
    tmdbId: tmdbId || null,
    season: seasonNum,
    auth: authInfo,
    budget: budgetInfo,
    kv: {},
    trakt: null,
    watchedList: null,
    reset: didReset,
    nitro: {
      downFor: Math.max(
        0,
        Math.round((__nitroDownUntil - Date.now()) / 1000),
      ),
      note:
        "继续观看的「下一集」来自官方端点 /sync/progress/up_next；" +
        "该端点返回 404/410 时会被静默停用 6 小时，期间继续观看只由 /sync/playback 支撑，" +
        "在 Trakt 上标记看完而不留播放记录的剧就不会出现。",
    },
    verdict: [],
  };
  const readKv = async (key) => {
    try {
      return await env.TMDB_CACHE.get(key, { type: "json" });
    } catch {
      return null;
    }
  };
  try {
    const pbRaw = await readKv(CK.playback(userKey));
    const pbD = pbRaw && pbRaw.data !== undefined ? pbRaw.data : pbRaw;
    out.kv.playback =
      pbRaw && !pbRaw.miss
        ? {
            present: true,
            ageSec:
              pbRaw._ts != null
                ? Math.round((Date.now() - Number(pbRaw._ts)) / 1000)
                : null,
            paused: pbD && Array.isArray(pbD.paused) ? pbD.paused.length : null,
            upNext: pbD && Array.isArray(pbD.upNext) ? pbD.upNext.length : null,
          }
        : { present: false };
    const todayBj = new Date(Date.now() + BJ_OFFSET_MS)
      .toISOString()
      .slice(0, 10);
    const calKey = calendarCacheKey(userKey, todayBj);
    const calRaw = await readKv(calKey);
    const calD = calRaw && calRaw.data !== undefined ? calRaw.data : calRaw;
    out.kv.calendar =
      calRaw && !calRaw.miss
        ? {
            present: true,
            key: calKey,
            ageSec:
              calRaw._ts != null
                ? Math.round((Date.now() - Number(calRaw._ts)) / 1000)
                : null,
            items: Array.isArray(calD) ? calD.length : null,
          }
        : { present: false, key: calKey };
    const actRaw = await readKv(`act:${userKey}`);
    const actD = actRaw && actRaw.data !== undefined ? actRaw.data : actRaw;
    const ss = await readSyncState(env, userKey, ctx);
    out.activity = {
      cachedAgeSec:
        actRaw && actRaw._ts != null
          ? Math.round((Date.now() - Number(actRaw._ts)) / 1000)
          : null,
      cachedSig: actD && actD.sig ? String(actD.sig).slice(0, 80) : null,
      baselineSig: ss && ss.sig ? String(ss.sig).slice(0, 80) : null,
      changed: !!(actD && actD.sig && ss && ss.sig && actD.sig !== ss.sig),
      watchedAt: (ss && ss.watchedAt) || null,
      baselineAgeSec:
        ss && ss.at != null
          ? Math.round((Date.now() - Number(ss.at)) / 1000)
          : null,
    };
    if (coolingSec > 0)
      out.verdict.push(
        `Trakt 冷却中，还剩 ${coolingSec} 秒：这期间点刷新只会拿到缓存`,
      );
    if (budgetInfo.throttled)
      out.verdict.push(
        `本地请求额度已打满（${budgetInfo.userUsed}/${budgetInfo.userMax} 次/分钟），这次刷新会被降级成缓存`,
      );
    if (
      authInfo.expiresInSec != null &&
      authInfo.expiresInSec < 0
    )
      out.verdict.push("access_token 已过期（会自动用 refresh_token 续期）");
    if (out.activity && out.activity.changed)
      out.verdict.push(
        "检测到 Trakt 活动签名与基线不一致，下次自动刷新会拉新数据",
      );
    if (didReset)
      out.verdict.push("已执行 reset：本地冷却、nitro 停用标记与相关缓存已清空，请再点一次刷新");
  } catch (e) {
    out.kv.error = String((e && e.message) || e);
  }
  if (traktId) {
    const raw = await readKv(CK.watchProgress(userKey, traktId));
    if (raw && !raw.miss) {
      const d = raw.data !== undefined ? raw.data : raw;
      out.kv.progress = {
        present: true,
        ageSec: raw._ts ? Math.round((Date.now() - raw._ts) / 1000) : null,
        aired: d && d.aired,
        completed: d && d.completed,
        seasonCount: d && Array.isArray(d.seasons) ? d.seasons.length : 0,
      };
    } else {
      out.kv.progress = { present: false, miss: raw ? !!raw.miss : null };
    }
    const lg = await readKv(CK.lastGood.watchProgress(userKey, traktId));
    out.kv.progressLastGood = lg
      ? {
          present: true,
          ageSec: lg._ts ? Math.round((Date.now() - lg._ts) / 1000) : null,
          completed: lg.data && lg.data.completed,
        }
      : { present: false };
  }
  const weRaw = await readKv(CK.watchedEpisodes(userKey));
  if (weRaw && !weRaw.miss) {
    const d = weRaw.data !== undefined ? weRaw.data : weRaw;
    const ids = Array.isArray(d) ? d : (d && d.ids) || [];
    const byShow = (d && d.byShow) || {};
    const showMap = traktId ? byShow[String(traktId)] : null;
    out.kv.watched = {
      present: true,
      ageSec: weRaw._ts ? Math.round((Date.now() - weRaw._ts) / 1000) : null,
      idCount: ids.length,
      hasByShow: !!showMap,
      seasonKeys: showMap ? Object.keys(showMap).slice(0, 40) : [],
      seasonEps: showMap
        ? Object.keys(
            showMap[String(seasonNum)] || showMap[seasonNum] || {},
          ).slice(0, 200)
        : [],
    };
  } else {
    out.kv.watched = { present: false, miss: weRaw ? !!weRaw.miss : null };
  }
  const weLg = await readKv(CK.lastGood.watchedEpisodes(userKey || "anon"));
  out.kv.watchedLastGood = weLg
    ? {
        present: true,
        ageSec: weLg._ts ? Math.round((Date.now() - weLg._ts) / 1000) : null,
        idCount: weLg.data && Array.isArray(weLg.data.ids) ? weLg.data.ids.length : null,
      }
    : { present: false };
  if (traktId) {
    const r = await traktGet(
      `${TRAKT_API}/shows/${traktId}/progress/watched?hidden=false&specials=false`,
      headers,
      1,
      userKey,
    );
    if (r && !r.__error) {
      const seasons = Array.isArray(r.seasons) ? r.seasons : [];
      const sp = seasons.find((s) => Number(s.number) === Number(seasonNum));
      out.trakt = {
        aired: r.aired,
        completed: r.completed,
        last_watched_at: r.last_watched_at || null,
        seasonCount: seasons.length,
        seasonNumbers: seasons.map((s) => s.number).slice(0, 60),
        seasonHit: !!sp,
        seasonCompleted: sp ? sp.completed : null,
        seasonAired: sp ? sp.aired : null,
        seasonEpisodes: sp && Array.isArray(sp.episodes) ? sp.episodes.length : 0,
      };
    } else {
      out.trakt = { error: (r && r.__error) || "empty", cooling: r && r.__cooling };
    }
  }
  if (wantLive && traktId) {
    const epRes = await fetchT(`${TRAKT_API}/sync/watched/episodes`, { headers }, 20000).catch(() => null);
    if (epRes && epRes.ok) {
      const arr = await epRes.json().catch(() => null);
      if (Array.isArray(arr)) {
        const mine = arr.filter(
          (w) => w && w.show && w.show.ids && String(w.show.ids.trakt) === String(traktId),
        );
        out.watchedList = {
          totalEpisodes: arr.length,
          thisShowEpisodes: mine.length,
          thisSeasonEps: mine
            .filter((w) => Number(w.episode && w.episode.season) === Number(seasonNum))
            .map((w) => w.episode && w.episode.number)
            .slice(0, 200),
        };
      }
    } else if (epRes) {
      out.watchedList = { error: "HTTP " + epRes.status };
    }
  }
  const v = out.verdict;
  if (out.auth && !out.auth.hasToken)
    v.push(
      "当前请求没带 OAuth Token → Trakt 按 Client ID + 出口 IP 计限流（共享池，极小），需要重新登录拿 token",
    );
  else if (out.auth && out.auth.flaggedInvalid)
    v.push(
      "当前 token 刚被 Trakt 判过 401，已登记为失效：下一个请求会强制刷新，期间不再用坏 token 发请求（避免继续消耗共享池额度）",
    );
  else if (out.auth && out.auth.expiresInSec != null && out.auth.expiresInSec < 0)
    v.push(
      `token 已过期 ${-out.auth.expiresInSec}s，下次请求会先刷新再发；刷新失败则会短暂退回未认证请求`,
    );
  if (out.budget && out.budget.rateGateSec > 0)
    v.push(
      `官方额度闸门已触发：Trakt 返回的 X-Ratelimit.remaining 已见底，约 ${out.budget.rateGateSec} 秒后重置。本轮不再发新请求、直接读缓存，这是按官方额度主动停手，不是收到了 429`,
    );
  else if (out.budget && out.budget.throttled)
    v.push(
      `主动限速闸门已触发（本窗口已用 ${out.budget.userUsed}/${out.budget.userMax}）→ 本轮不再发新请求，直接读缓存。这不是被 Trakt 限流，是我们自己压住的量`,
    );
  else if (out.budget && out.budget.userUsed > out.budget.userMax * 0.7)
    v.push(
      `请求预算已用到 ${out.budget.userUsed}/${out.budget.userMax}（60 秒窗口），接近闸门；再频繁操作会被主动降速`,
    );
  if (out.budget && out.budget.nitroDownFor > 0)
    v.push(
      `up_next 端点已被判定不可用，还有 ${out.budget.nitroDownFor}s 不再请求它（继续观看由 /sync/playback 支撑）`,
    );
  if (coolingSec > 0)
    v.push(
      `正在 429 冷却（剩 ${coolingSec}s），此刻所有 Trakt 请求被短路；KV 里若没有可用副本就会显示未看`,
    );
  if (!out.kv.progress || !out.kv.progress.present)
    v.push(
      "KV 里没有这部剧的进度副本（tpr）→ 被写操作删除或 TTL 过期，必须回源；回源失败即空",
    );
  else if (out.kv.progress.ageSec > 1800 + 300)
    v.push(`KV 里的 tpr 已存 ${out.kv.progress.ageSec}s，超过 30 分钟法定 TTL，下次读取必然回源`);
  if (!out.kv.watched.present)
    v.push(
      "KV 里没有已看集清单（we）→ 它 TTL 只有 15 分钟且每次标记已看后必删，回源失败即空",
    );
  if (out.trakt && !out.trakt.error) {
    if (Number(out.trakt.aired) === 0 && Number(out.trakt.completed) > 0)
      v.push(
        `Trakt 返回 aired=0 但 completed=${out.trakt.completed}：渲染层的 "aired > 0" 门槛会把它判成「尚未观看」——这是纯前端判定 bug，与风控无关`,
      );
    if (Number(out.trakt.completed) === 0 && Number(out.trakt.aired) > 0)
      v.push("Trakt 自己就认为 completed=0：记录确实没同步到 Trakt，去 trakt.tv 上核对");
    if (!out.trakt.seasonHit && out.trakt.seasonCount > 0)
      v.push(
        `第 ${seasonNum} 季在 progress 里找不到（Trakt 有 ${out.trakt.seasonNumbers.join(",")}）：季号对不上，只能靠已看清单兜底`,
      );
  }
  if (out.kv.watched.present && out.kv.watched.hasByShow && !out.kv.watched.seasonEps.length)
    v.push("已看清单里有这部剧、但这一季没有任何集号 → 该季确实没标记过，或季号编码不一致");
  if (!v.length) v.push("未发现明显断点：KV 有数据且 Trakt 也有记录，若界面仍不显示，查季号/集号与 TMDB 的对应关系");
  return new Response(JSON.stringify(out, null, 2), {
    headers: { "Content-Type": CT_JSON, "Cache-Control": CC_NO_STORE },
  });
}
async function handleApiDetail(request, env, ctx) {
  try {
    const __t0 = Date.now();
    const __seg = { entity: 0, core: 0, watched: 0 };
    const url = new URL(request.url),
      type = url.searchParams.get("type"),
      rawId = url.searchParams.get("id"),
      forceDetail = url.searchParams.get("force") === "1";
    if (!type || !rawId || (type !== "movie" && type !== "show"))
      return new Response("bad params", { status: 400 });
    const A = await authed(request, env, ctx, { html: true, strict: true });
    if (!A.ok) return A.response;
    const { auth, headers, needsCookieUpdate, userKey } = A;
    const errResponse = (msg, status, extra) =>
      authResp(auth, needsCookieUpdate, emptyView({ text: msg, error: true }), {
        status,
        ...(extra ? { extra } : {}),
      });
    let traktId = null,
      tmdbIdHint = null;
    if (rawId.startsWith("tmdb-")) {
      const hint = rawId.slice(5);
      if (/^\d{1,12}$/.test(hint)) tmdbIdHint = hint;
      else return errResponse("参数无效", 400);
    } else if (/^\d+$/.test(rawId)) traktId = rawId;
    else return errResponse("参数无效", 400);
    const t = type === "movie" ? "movie" : "tv";
    const kvCoolingSec = await syncTraktCooldownFromKV(env, userKey, ctx);
    const rateLimitedNow =
      kvCoolingSec > 0 || isTraktRateLimited(userKey);
    const __deferTrakt = true;
    const entityP = traktId
      ? cachedJSON(
          env,
          ctx,
          CK.entity(type, traktId),
          async () => {
            const r = await traktGet(
              `${TRAKT_API}/${type}s/${traktId}?extended=full,images`,
              headers,
              2,
              userKey,
              { urgent: true },
            );
            return r && !r.__error ? r : null;
          },
          {
            ttl: ENTITY_KV_TTL,
            missTtl: 60,
            swr: 3600,
            jitter: 300,
          },
        )
      : Promise.resolve(null);
    const resolvedP =
      !traktId && tmdbIdHint
        ? cachedJSON(
            env,
            ctx,
            CK.traktSearch(type, tmdbIdHint),
            async () => {
              const arr = await traktGet(
                `${TRAKT_API}/search/tmdb/${tmdbIdHint}?type=${type}`,
                headers,
                2,
                userKey,
                { urgent: true },
              );
              if (!Array.isArray(arr) || !arr.length) return null;
              const key = type === "movie" ? "movie" : "show";
              return (
                (arr[0][key] && arr[0][key].ids && arr[0][key].ids.trakt) ||
                null
              );
            },
            { ttl: ENTITY_KV_TTL, missTtl: 120, swr: 3600 },
          )
        : Promise.resolve(null);
    let tmdbBasicP =
      tmdbIdHint && env.TMDB_API_KEY
        ? tmdbDetailCached(
            `/${t}/${tmdbIdHint}?append_to_response=external_ids`,
            env,
            ctx,
          )
        : null;
    let [entity, resolvedTraktId] = await Promise.all([entityP, resolvedP]);
    __seg.entity = Date.now() - __t0;
    if (resolvedTraktId) traktId = String(resolvedTraktId);
    const tmdbId =
      (entity && entity.ids && entity.ids.tmdb) || tmdbIdHint || null;
    if (!tmdbBasicP) {
      tmdbBasicP =
        tmdbId && env.TMDB_API_KEY
          ? tmdbDetailCached(
              `/${t}/${tmdbId}?append_to_response=external_ids`,
              env,
              ctx,
            )
          : Promise.resolve(null);
    }
    const progTracker = { fromCache: null, age: 0 };
    const userProgressP =
      !__deferTrakt && type === "show" && traktId
        ? (async () =>
            cachedJSON(
              env,
              ctx,
              CK.watchProgress(userKey, traktId),
              async () => {
                let pending = null;
                try {
                  pending = await readPendingWatched(env, userKey, ctx);
                } catch {}
                const pendingFresh =
                  pending &&
                  pending.at &&
                  Date.now() - Number(pending.at) < 120000;
                if (pendingFresh) {
                  try {
                    const st = reqKvStat(ctx);
                    const raw = await env.TMDB_CACHE.get(
                      CK.watchProgress(userKey, traktId),
                      { type: "json" },
                    );
                    kvMarkUp();
                    if (st) {
                      st.read++;
                      if (raw == null) st.miss++;
                      else st.hit++;
                    }
                    const prev =
                      raw && !raw.miss
                        ? raw.data !== undefined
                          ? raw.data
                          : raw
                        : null;
                    if (prev) {
                      return mergeProgressWithPending(prev, pending, traktId);
                    }
                  } catch {}
                }
                const r = await traktGet(
                  `${TRAKT_API}/shows/${traktId}/progress/watched?hidden=false&specials=false`,
                  headers,
                  2,
                  userKey,
                  { urgent: true },
                );
                if (!r || r.__error) return null;
                try {
                  if (!pending) pending = await readPendingWatched(env, userKey, ctx);
                  return mergeProgressWithPending(r, pending, traktId);
                } catch {
                  return r;
                }
              },
              {
              ttl: 180,
              missTtl: 60,
              swr: 0,
              jitter: 300,
              userKey,
              sourceTracker: progTracker,
                lastGoodKey: CK.lastGood.watchProgress(userKey, traktId),
                staleRetention: USER_SHORT_STALE_RETENTION,
                ...((forceDetail ||
                  (await progressDirtyAt(env, userKey, traktId, ctx)) > 0) &&
                !rateLimitedNow
                  ? { bypass: true }
                  : {}),
              },
            ))()
        : Promise.resolve(null);
    const pausedListP =
      type === "show" && traktId && !rateLimitedNow
        ? cachedJSON(
            env,
            ctx,
            CK.playbackList(userKey),
            async () => {
              if (isTraktRateLimited(userKey)) return null; // 限流：不写错误对象，交给 lastGood/SWR
              const r = await traktGet(
                `${TRAKT_API}/sync/playback/episodes?limit=100`,
                headers,
                2,
                userKey,
                { urgent: true },
              );
              return Array.isArray(r) ? r : null;
            },
            {
              ttl: 3600,
              missTtl: 300,
              swr: 0,
              jitter: 300,
              userKey,
              staleRetention: USER_SHORT_STALE_RETENTION,
            },
          )
        : Promise.resolve(null);
    const movieHistoryP =
      !__deferTrakt && type === "movie" && traktId
        ? cachedJSON(
            env,
            ctx,
            CK.movieHistory(userKey, traktId),
            async () => {
              try {
                const pending = await readPendingWatched(env, userKey, ctx);
                if (
                  pending &&
                  Array.isArray(pending.movieIds) &&
                  pending.movieIds.map(Number).includes(Number(traktId))
                ) {
                  return [
                    {
                      watched_at: new Date(
                        Number(pending.at) || Date.now(),
                      ).toISOString(),
                    },
                  ];
                }
              } catch {}
              const r = await traktGet(
                `${TRAKT_API}/sync/history/movies/${traktId}?limit=1`,
                headers,
                2,
                userKey,
                { urgent: true },
              );
              if (!r || r.__error) return null;
              try {
                const pending = await readPendingWatched(env, userKey, ctx);
                if (
                  pending &&
                  Array.isArray(pending.movieIds) &&
                  pending.movieIds.map(Number).includes(Number(traktId)) &&
                  (!Array.isArray(r) || !r.length)
                ) {
                  return [
                    {
                      watched_at: new Date(
                        Number(pending.at) || Date.now(),
                      ).toISOString(),
                    },
                  ];
                }
              } catch {}
              return r;
            },
            { ttl: 1800, missTtl: 60, swr: 0, jitter: 180 },
          )
        : Promise.resolve(null);
    const wlHint =
      (entity && entity.ids && entity.ids.tmdb) || tmdbIdHint || null;
    const wlIdsP =
      !__deferTrakt && wlHint != null
        ? getWatchlistTmdbIds(
            headers,
            env,
            ctx,
            userKey,
            type === "movie" ? "movies" : "shows",
            true,
          ).catch(() => [])
        : Promise.resolve(null);
    const watchedEpIdsP =
      type === "show" && traktId
        ? getWatchedEpisodeIds(
            headers,
            env,
            ctx,
            userKey,
            !!forceDetail,
          ).catch(() => null)
        : Promise.resolve(null);
    if (type === "show" && traktId && ctx && typeof ctx.waitUntil === "function")
      ctx.waitUntil(watchedEpIdsP.then(() => {}, () => {}));
    let __watchedSoftTimer, __wlSoftTimer;
    const __softWait = 200;
    const __w0 = Date.now();
    const [watchedEpIds, wlIdsEarly] = await Promise.all([
      Promise.race([
        watchedEpIdsP,
        new Promise((r) => {
          __watchedSoftTimer = setTimeout(() => r(null), __softWait);
        }),
      ]).finally(() => clearTimeout(__watchedSoftTimer)),
      wlHint != null
        ? Promise.race([
            wlIdsP,
            new Promise((r) => {
              __wlSoftTimer = setTimeout(() => r(null), __softWait);
            }),
          ]).finally(() => clearTimeout(__wlSoftTimer))
        : Promise.resolve(null),
    ]);
    __seg.watched = Date.now() - __w0;
    // Collection is deferred via /api/detail-extras (keeps detail TTFB lower)
    const [tmdbBasic, userProgressRaw, movieHistory, pausedList] =
      await Promise.all([
        tmdbBasicP,
        userProgressP,
        movieHistoryP,
        pausedListP,
      ]);
    const movieCollection = null;
    __seg.core = Date.now() - __t0;
    const __pt = traktProgressTotals(userProgressRaw);
    const userProgress =
      __pt && userProgressRaw && !userProgressRaw.__error
        ? Object.assign({}, userProgressRaw, {
            aired: __pt.aired,
            completed: __pt.completed,
            last_watched_at:
              userProgressRaw.last_watched_at || __pt.lastAt || null,
            __syntheticAired: __pt.synthetic === true,
          })
        : userProgressRaw;
    if (progTracker.fromCache === false) {
      clearProgressDirty(env, ctx, userKey);
      try {
        if (traktId) clearProgressDirty(env, ctx, userKey, traktId);
      } catch {}
      const baseP = (async () => {
        try {
          const cur = await getUserActivitySig(headers, env, ctx, userKey);
          if (!cur || !cur.sig) return;
          const patch = { sig: cur.sig };
          if (cur.watchedAt) patch.watchedAt = cur.watchedAt;
          await writeSyncState(env, ctx, userKey, patch, true);
        } catch {}
      })();
      if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(baseP);
    }
    const pausedEntry = pickPausedShowEntry(pausedList, traktId);
    let pausedIsRewatch = false;
    if (
      pausedEntry &&
      pausedEntry.episode &&
      pausedEntry.episode.ids &&
      pausedEntry.episode.ids.trakt != null &&
      watchedEpIds
    ) {
      pausedIsRewatch = watchedEpIds.has(Number(pausedEntry.episode.ids.trakt));
    }
    if (!entity && !tmdbBasic) {
      const __rl = isTraktRateLimited(userKey);
      const __rlLeft = traktRateLimitedRemaining(userKey);
      return errResponse(
        __rl ? "Trakt 限流中，请稍后重试" : "加载失败，请稍后重试",
        502,
        __rl && __rlLeft > 0
          ? { extra: { "Retry-After": String(__rlLeft) } }
          : undefined,
      );
    }
    if (!entity) {
      const genres =
        tmdbBasic && Array.isArray(tmdbBasic.genres)
          ? tmdbBasic.genres.map((g) => g.name)
          : [];
      entity = {
        title: (tmdbBasic && (tmdbBasic.title || tmdbBasic.name)) || "",
        year: (
          ((tmdbBasic && tmdbBasic.release_date) ||
            (tmdbBasic && tmdbBasic.first_air_date) ||
            "") + ""
        ).slice(0, 4),
        overview: (tmdbBasic && tmdbBasic.overview) || "",
        runtime: (tmdbBasic && tmdbBasic.runtime) || null,
        rating: null,
        tagline: (tmdbBasic && tmdbBasic.tagline) || "",
        genres,
        ids: {
          tmdb: (tmdbBasic && tmdbBasic.id) || null,
          trakt: null,
          slug: null,
          imdb:
            (tmdbBasic &&
              (tmdbBasic.imdb_id ||
                (tmdbBasic.external_ids && tmdbBasic.external_ids.imdb_id))) ||
            null,
        },
      };
    }
    let movieWatched = null;
    if (Array.isArray(movieHistory) && movieHistory.length) {
      const h = movieHistory[0];
      movieWatched = { last_watched_at: h.watched_at, plays: null };
    }
    let inWatchlist = false;
    const wlTmdbId =
      (tmdbBasic && tmdbBasic.id) ||
      (entity && entity.ids && entity.ids.tmdb) ||
      null;
    if (wlTmdbId != null) {
      try {
        const ids = wlIdsEarly;
        if (!ids && ctx && typeof ctx.waitUntil === "function")
          ctx.waitUntil(Promise.resolve(wlIdsP).then(() => {}, () => {}));
        const want = Number(wlTmdbId);
        inWatchlist = Array.isArray(ids) && ids.some((x) => Number(x) === want);
      } catch {}
    }
    let initialSeasonNum = null;
    if (type === "show") {
      const pe = pausedEntry && pausedEntry.episode;
      if (pe && pe.season != null) initialSeasonNum = pe.season;
    }
    if (type === "show" && userProgress && initialSeasonNum == null) {
      if (userProgress.next_episode && userProgress.next_episode.season)
        initialSeasonNum = userProgress.next_episode.season;
      else if (Array.isArray(userProgress.seasons)) {
        const w = userProgress.seasons.filter((s) => s.completed > 0);
        if (w.length) initialSeasonNum = w[w.length - 1].number;
      }
    }
    if (
      initialSeasonNum == null &&
      tmdbBasic &&
      tmdbBasic.seasons &&
      tmdbBasic.seasons.length
    ) {
      const real = tmdbBasic.seasons.filter((s) => s.season_number > 0);
      if (real.length) initialSeasonNum = real[0].season_number;
    }
    const imdbId =
      (tmdbBasic &&
        (tmdbBasic.imdb_id ||
          (tmdbBasic.external_ids && tmdbBasic.external_ids.imdb_id))) ||
      (entity && entity.ids && entity.ids.imdb) ||
      null;
    let bodyHtml;
    try {
      bodyHtml = renderDetailFragment({
        type,
        entity,
        traktId,
        userProgress,
        pausedEntry,
        pausedIsRewatch,
        movieWatched,
        tmdb: tmdbBasic,
        credits: null,
        recommendations: null,
        initialSeasonNum,
        initialSeasonData: null,
        initialTraktEpisodes: [],
        thirdParty: null,
        inWatchlist,
        wlTmdbId,
        imdbId,
        deferExtras: true,
        watchedEpIds,
        traktPending: __deferTrakt,
        progressUnknown:
          type === "show" && !!traktId && !userProgress && rateLimitedNow,
        coolingSec: rateLimitedNow
          ? traktRateLimitedRemaining(userKey)
          : 0,
        collection: movieCollection,
      });
    } catch (renderErr) {
      const dbg =
        new URL(request.url).searchParams.get("debug") === "1";
      return new Response(
        "RENDER ERROR: " +
          (dbg ? (renderErr && renderErr.stack) || renderErr : "internal error"),
        {
          status: 500,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        },
      );
    }
    if (typeof bodyHtml !== "string") {
      return new Response(
        "RENDER RETURNED NON-STRING: " +
          Object.prototype.toString.call(bodyHtml),
        {
          status: 500,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        },
      );
    }
    if (
      type === "show" &&
      traktId &&
      initialSeasonNum != null &&
      ctx &&
      typeof ctx.waitUntil === "function"
    ) {
      const warmSeason = Number(initialSeasonNum);
      if (warmSeason >= 0 && warmSeason < 100) {
        ctx.waitUntil(
          cachedJSON(
            env,
            ctx,
            CK.season(traktId, warmSeason),
            async () => {
              const r = await traktGet(
                `${TRAKT_API}/shows/${traktId}/seasons/${warmSeason}?extended=full,episodes`,
                headers,
                1,
                userKey,
              );
              return r && !r.__error ? r : null;
            },
            { ttl: SEASON_KV_TTL, missTtl: 60, swr: true, jitter: 300 },
          ).catch(() => {}),
        );
      }
    }
    return authResp(auth, needsCookieUpdate, bodyHtml, {
      extra: {
        "Cache-Control": CC_NO_STORE,
        "Server-Timing": `entity;dur=${__seg.entity}, watched;dur=${__seg.watched}, core;dur=${__seg.core}, total;dur=${Date.now() - __t0}`,
      },
    });
  } catch (e) {
    const dbg = new URL(request.url).searchParams.get("debug") === "1";
    return new Response(
      "DETAIL EXCEPTION: " + (dbg ? (e && e.stack) || e : "internal error"),
      {
        status: 500,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      },
    );
  }
}
function pickPausedShowEntry(list, traktId) {
  if (!Array.isArray(list) || !list.length || traktId == null) return null;
  const mine = list.filter(
    (p) =>
      p &&
      p.show &&
      p.show.ids &&
      p.show.ids.trakt != null &&
      String(p.show.ids.trakt) === String(traktId),
  );
  if (!mine.length) return null;
  mine.sort((a, b) =>
    String(b.paused_at || "").localeCompare(String(a.paused_at || "")),
  );
  const top = mine[0];
  const pct = typeof top.progress === "number" ? top.progress : null;
  if (pct == null || pct <= 0 || pct >= 100) return null;
  return top;
}
function posterOfTrakt(obj) {
  if (!obj || !obj.images) return null;
  const pick = (arr) => {
    if (!arr || !Array.isArray(arr) || !arr.length) return null;
    if (typeof arr[0] === "string") return arr[0];
    if (typeof arr[0] === "object")
      return arr[0].medium || arr[0].full || arr[0].thumb || null;
    return null;
  };
  return (
    pick(obj.images.poster) ||
    pick(obj.images.screenshot) ||
    pick(obj.images.screenshots) ||
    pick(obj.images.fanart) ||
    null
  );
}
function continueImageOf(item) {
  if (!item) return null;
  return (
    posterOfTrakt(item.episode) ||
    posterOfTrakt(item.show) ||
    posterOfTrakt(item.movie) ||
    null
  );
}
function buildBaseItem(traktItem) {
  const base = {
    tag: "",
    tagClass: "",
    title: "",
    overview: "",
    poster: null,
    line1: "",
    detailType: null,
    detailId: null,
    traktId: null,
    enrichKey: null,
  };
  let kind = traktItem.type;
  if (!kind) {
    if (traktItem.show && traktItem.episode) kind = "episode";
    else if (traktItem.movie) kind = "movie";
    else if (traktItem.show) kind = "show";
  }
  if (kind === "movie" || traktItem.movie) {
    const m = traktItem.movie || {};
    base.tag = "电影";
    base.tagClass = "movie";
    base.title = traktItem.__zhTitle || m.__zhTitle || m.title || "";
    base.overview = m.overview || "";
    base.poster =
      posterOfTrakt(m) || m.__posterUrl || traktItem.__posterUrl || null;
    base.line1 = m.year ? String(m.year) : "";
    base.detailType = "movie";
    base.traktId = m.ids && m.ids.trakt ? String(m.ids.trakt) : null;
    base.detailId =
      m.ids && m.ids.tmdb
        ? "tmdb-" + m.ids.tmdb
        : m.ids && m.ids.trakt
          ? String(m.ids.trakt)
          : null;
    if (m.ids && m.ids.tmdb) base.enrichKey = "movie:tmdb:" + m.ids.tmdb;
    else if (m.ids && m.ids.imdb) base.enrichKey = "movie:imdb:" + m.ids.imdb;
    else if (m.title)
      base.enrichKey = "movie:title:" + m.title + ":" + (m.year || "");
  } else if (
    kind === "episode" ||
    kind === "show" ||
    (traktItem.show && traktItem.episode)
  ) {
    const e = traktItem.episode || {},
      s = traktItem.show || {};
    base.tag = "剧集";
    base.tagClass = "episode";
    base.title = traktItem.__zhTitle || s.__zhTitle || s.title || "";
    base.overview = s.overview || "";
    const showPoster =
      posterOfTrakt(s) ||
      s.__posterUrl ||
      traktItem.__posterUrl ||
      null;
    const epStill =
      (e && (e.__stillUrl || posterOfTrakt(e))) || traktItem.__stillUrl || null;
    base.poster = showPoster || epStill || null;
    base.hasPoster = !!base.poster;
    base.line1 =
      e.season != null && e.number != null
        ? `第 ${e.season} 季 第 ${e.number} 集${
            (e.__zhTitle || e.title) &&
            !/^Episode\s*\d+$/i.test(String(e.__zhTitle || e.title).trim())
              ? " · " + (e.__zhTitle || e.title)
              : ""
          }`
        : s.year
          ? String(s.year)
          : "";
    base.detailType = "show";
    base.traktId =
      kind === "episode" && e.ids && e.ids.trakt
        ? String(e.ids.trakt)
        : s.ids && s.ids.trakt
          ? String(s.ids.trakt)
          : null;
    base.detailId =
      s.ids && s.ids.tmdb
        ? "tmdb-" + s.ids.tmdb
        : s.ids && s.ids.trakt
          ? String(s.ids.trakt)
          : null;
    if (s.ids && s.ids.tmdb) base.enrichKey = "tv:tmdb:" + s.ids.tmdb;
    else if (s.ids && s.ids.tvdb) base.enrichKey = "tv:tvdb:" + s.ids.tvdb;
    else if (s.title)
      base.enrichKey = "tv:title:" + s.title + ":" + (s.year || "");
    if (showPoster) base.lockPoster = true;
  } else if (kind === "season") {
    const se = traktItem.season || {},
      s = traktItem.show || {};
    base.tag = "剧集";
    base.tagClass = "episode";
    base.title = traktItem.__zhTitle || s.__zhTitle || s.title || "";
    base.overview = s.overview || "";
    base.poster =
      posterOfTrakt(s) || s.__posterUrl || traktItem.__posterUrl || null;
    base.line1 =
      se.number != null ? `第 ${se.number} 季` : s.year ? String(s.year) : "";
    base.detailType = "show";
    base.traktId = se.ids && se.ids.trakt ? String(se.ids.trakt) : null;
    base.detailId =
      s.ids && s.ids.tmdb
        ? "tmdb-" + s.ids.tmdb
        : s.ids && s.ids.trakt
          ? String(s.ids.trakt)
          : null;
    if (s.ids && s.ids.tmdb) base.enrichKey = "tv:tmdb:" + s.ids.tmdb;
    else if (s.ids && s.ids.tvdb) base.enrichKey = "tv:tvdb:" + s.ids.tvdb;
    else if (s.title)
      base.enrichKey = "tv:title:" + s.title + ":" + (s.year || "");
  }
  return base;
}
function parseEnrichKey(key) {
  if (!key) return null;
  const i1 = key.indexOf(":");
  if (i1 < 0) return null;
  const i2 = key.indexOf(":", i1 + 1);
  if (i2 < 0) return null;
  const kind = key.slice(0, i1),
    source = key.slice(i1 + 1, i2),
    rest = key.slice(i2 + 1);
  if (kind !== "movie" && kind !== "tv") return null;
  if (source === "title") {
    const lastColon = rest.lastIndexOf(":");
    if (lastColon > 0) {
      const maybeYear = rest.slice(lastColon + 1);
      if (/^\d{4}$/.test(maybeYear)) {
        return {
          kind,
          source,
          title: rest.slice(0, lastColon),
          year: maybeYear,
        };
      }
    }
    return { kind, source, title: rest, year: "" };
  }
  return { kind, source, value: rest };
}
const ENRICH_KEY_RE =
  /^(?:movie|tv):(?:tmdb:\d{1,10}|imdb:tt\d{1,10}|tvdb:\d{1,10}|title:[^\n\r]{1,80})$/;
const ENRICH_MISS_TTL = 600000;
async function fetchEnrichData(key, env) {
  if (!env.TMDB_API_KEY) return null;
  const parsed = parseEnrichKey(key);
  if (!parsed) return null;
  const { kind, source } = parsed;
  let d = null;
  if (source === "tmdb")
    d = await tmdbGet(tmdbUrl(`/${kind}/${parsed.value}`, env));
  else if (source === "imdb") {
    const find = await tmdbGet(
      tmdbUrl(`/find/${parsed.value}`, env, { external_source: "imdb_id" }),
    );
    if (find) {
      const arr = kind === "movie" ? find.movie_results : find.tv_results;
      if (arr && arr.length)
        d = await tmdbGet(tmdbUrl(`/${kind}/${arr[0].id}`, env));
    }
  } else if (source === "tvdb") {
    const find = await tmdbGet(
      tmdbUrl(`/find/${parsed.value}`, env, { external_source: "tvdb_id" }),
    );
    if (find && find.tv_results && find.tv_results.length)
      d = await tmdbGet(tmdbUrl(`/tv/${find.tv_results[0].id}`, env));
  } else if (source === "title") {
    const extra = { query: parsed.title };
    if (parsed.year) extra.year = parsed.year;
    const search = await tmdbGet(tmdbUrl(`/search/${kind}`, env, extra));
    if (search && search.results && search.results.length)
      d = await tmdbGet(tmdbUrl(`/${kind}/${search.results[0].id}`, env));
  }
  return d && (d.title || d.name)
    ? {
        title: d.title || d.name || "",
        overview: d.overview || "",
        poster: d.poster_path ? tmdbPoster(d.poster_path) : null,
      }
    : null;
}
function __bucketGet(items, key) {
  const rec = items[key];
  if (!rec) return undefined;
  const age = Date.now() - (Number(rec.ts) || 0);
  if (rec.m) return age < ENRICH_MISS_TTL ? null : undefined;
  if (age > ENRICH_BUCKET_TTL * 1000) return undefined;
  return { title: rec.t || "", overview: rec.o || "", poster: rec.p || null };
}
async function enrichBatch(keys, env, ctx) {
  const out = {};
  if (!env || !env.TMDB_API_KEY) {
    for (const k of keys) out[k] = null;
    return out;
  }
  const pending = [];
  const keyBucket = new Map();
  for (const key of keys) {
    keyBucket.set(key, stableJitter(key, ENRICH_BUCKETS));
    pending.push(key);
  }
  if (!pending.length) return out;
  const bucketData = new Map();
  const bucketIds = [...new Set(keyBucket.values())];
  if (bucketIds.length && env.TMDB_CACHE && !kvIsDown()) {
    const st = reqKvStat(ctx);
    await Promise.all(
      bucketIds.map(async (b) => {
        try {
          const raw = await env.TMDB_CACHE.get(CK.enrichBucket(b), {
            type: "json",
          });
          const items =
            raw && raw.items && typeof raw.items === "object" ? raw.items : {};
          bucketData.set(b, items);
          kvMarkUp();
          if (st) {
            st.read++;
            if (raw == null) st.miss++;
            else st.hit++;
          }
        } catch (e) {
          bucketData.set(b, {});
          kvMarkDown(e);
          if (st) {
            st.read++;
            st.err++;
          }
        }
      }),
    );
  }
  for (const b of bucketIds) if (!bucketData.has(b)) bucketData.set(b, {});
  const needFetch = [];
  for (const key of pending) {
    const hit = __bucketGet(bucketData.get(keyBucket.get(key)), key);
    if (hit !== undefined) {
      out[key] = hit;
      kvRemember(CK.enrich(key), hit);
      continue;
    }
    const parsed = parseEnrichKey(key);
    if (parsed && parsed.source === "tmdb") {
      const td = await kvGetJSON(
        env,
        CK.tmdb(`/${parsed.kind}/${parsed.value}`),
        false,
        ctx,
      );
      if (td && td !== KV_MISS && td !== KV_ERR) {
        const d = td.data !== undefined ? td.data : td;
        if (d && (d.title || d.name)) {
          const v = {
            title: d.title || d.name || "",
            overview: d.overview || "",
            poster: d.poster_path ? tmdbPoster(d.poster_path) : null,
          };
          out[key] = v;
          const b = keyBucket.get(key);
          if (!bucketData.has(b)) bucketData.set(b, {});
          bucketData.get(b)[key] = {
            t: v.title,
            o: v.overview,
            p: v.poster,
            ts: Date.now(),
          };
          continue;
        }
      }
    }
    needFetch.push(key);
  }
  const queue = needFetch.slice();
  const results = new Map();
  const worker = async () => {
    while (queue.length) {
      const key = queue.shift();
      try {
        results.set(key, await fetchEnrichData(key, env));
      } catch {
        results.set(key, null);
      }
    }
  };
  await Promise.all([
    worker(),
    worker(),
    worker(),
    worker(),
    worker(),
    worker(),
  ]);
  const dirty = new Set();
  for (const [key, val] of results) {
    const b = keyBucket.get(key);
    const items = bucketData.get(b) || {};
    if (val) {
      items[key] = {
        t: val.title || "",
        o: val.overview || "",
        p: val.poster || null,
        ts: Date.now(),
      };
    } else {
      items[key] = { m: 1, ts: Date.now() };
    }
    bucketData.set(b, items);
    dirty.add(b);
    out[key] = val;
    kvRemember(CK.enrich(key), val || { miss: 1 });
  }
  for (const b of dirty) {
    const items = bucketData.get(b);
    if (!items) continue;
    const ks = Object.keys(items);
    if (ks.length > ENRICH_BUCKET_MAX) {
      ks.sort((x, y) => (items[x].ts || 0) - (items[y].ts || 0));
      for (let i = 0; i < ks.length - ENRICH_BUCKET_MAX; i++)
        delete items[ks[i]];
    }
    kvPutJSON(
      env,
      ctx,
      CK.enrichBucket(b),
      { items },
      ENRICH_BUCKET_TTL,
      false,
      false,
    );
  }
  return out;
}
async function handleEnrich(request, env, ctx) {
  const A = await authed(request, env, ctx);
  if (!A.ok) return A.response;
  if (!allowEnrich(request)) {
    return Response.json({}, { status: 429 });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({}, { status: 400 });
  }
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (!rawItems.length) return Response.json({});
  const seen = new Set();
  const keys = [];
  for (const it of rawItems) {
    const key = it && it.key;
    if (typeof key !== "string" || !key || key.length > 120) continue;
    if (!ENRICH_KEY_RE.test(key)) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    keys.push(key);
    if (keys.length >= ENRICH_BATCH_MAX) break;
  }
  if (!keys.length) return Response.json({});
  const out = await enrichBatch(keys, env, ctx);
  return new Response(JSON.stringify(out), {
    headers: {
      "Content-Type": CT_JSON,
      "Cache-Control": CC_NO_STORE,
    },
  });
}
function mediaItem(opts) {
  const style =
      opts.delay != null ? ` style="animation-delay:${opts.delay}ms"` : "",
    removeHtml =
      opts.removeType && opts.removeId
        ? `<button class="wl-remove" type="button" data-wl-remove-type="${esc(opts.removeType)}" data-wl-remove-id="${esc(opts.removeId)}" aria-label="从待看列表移除" title="从待看列表移除">×</button>`
        : "",
    dropHtml = opts.posterDropShowId
      ? `<button class="wl-drop" type="button" data-drop-show-id="${esc(String(opts.posterDropShowId))}" aria-label="弃看剧集" title="弃看剧集"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>`
      : "",
    watchedHtml =
      opts.watchedType && opts.watchedId
        ? `<button class="wl-watched" type="button" data-watched-type="${esc(opts.watchedType)}" data-watched-id="${esc(opts.watchedId)}" aria-label="标记为已看" title="标记为已看">✓</button>`
        : "",
    unwatchHtml =
      opts.unwatchType && opts.unwatchId
        ? `<button class="wl-unwatch" type="button" data-unwatch-type="${esc(opts.unwatchType)}" data-unwatch-id="${esc(opts.unwatchId)}" aria-label="取消观看" title="取消观看">↺</button>`
        : "",
    rewatchBadge = opts.isRewatch
      ? `<span class="cw-badge-rewatch">重温</span>`
      : "",
    cwActionsHtml =
      opts.dropShowId && !opts.calendarShowId
        ? `<div class="cw-actions"><button type="button" class="cw-act-btn" data-cw-hide data-cw-drop-id="${esc(String(opts.dropShowId))}" data-cw-name="${esc(opts.title || "")}" data-cw-season="${esc(String(opts.cwSeason != null ? opts.cwSeason : ""))}" data-cw-episode="${esc(String(opts.cwEpisode != null ? opts.cwEpisode : ""))}" data-cw-media-type="${esc(opts.cwMediaType || "")}" data-cw-media-id="${esc(opts.cwMediaId != null ? String(opts.cwMediaId) : "")}" data-cw-playback-id="${esc(opts.cwPlaybackId != null ? String(opts.cwPlaybackId) : "")}">移除进度</button><button type="button" class="cw-act-btn danger" data-cw-drop data-cw-drop-id="${esc(String(opts.dropShowId))}" data-cw-name="${esc(opts.title || "")}">弃看剧集</button></div>`
        : "",
    playHtml = opts.playHref
      ? `<a class="poster-play" href="${esc(opts.playHref)}" rel="noopener" aria-label="${esc(playLabel(false))}" title="${esc(playLabel(false))}" onclick="event.stopPropagation()"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" stroke="none"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z"/></svg></a>`
      : "",
    bar =
      opts.pct != null
        ? `<div class="bar"><div class="bar-fill" style="width:${opts.pct}%"></div></div>`
        : "",
    jumpAttrs =
      opts.jumpSeason != null && opts.jumpEpisode != null
        ? ` data-jump-season="${esc(String(opts.jumpSeason))}" data-jump-episode="${esc(String(opts.jumpEpisode))}"`
        : "",
    dataAttrs =
      opts.detailType && opts.detailId
        ? ` data-detail-type="${esc(opts.detailType)}" data-detail-id="${esc(opts.detailId)}"${jumpAttrs} role="button" tabindex="0"`
        : "",
    enrichAttrs = opts.enrichKey
      ? ` data-enrich-key="${esc(opts.enrichKey)}"`
      : "",
    clickable = opts.detailType && opts.detailId ? " clickable" : "",
    tagHtml =
      opts.tag &&
      (opts.tagClass === "upcoming" ||
        opts.tagClass === "aired" ||
        opts.tagClass === "soon")
        ? `<span class="tag ${esc(opts.tagClass)}">（${esc(opts.tag)}）</span>`
        : "";
  let calendarBtns = "";
  if (opts.calendarShowId) {
    calendarBtns += `<button class="cal-open-btn" type="button" data-cal-show-id="${esc(opts.calendarShowId)}" data-cal-show-name="${esc(opts.calendarShowName || opts.title)}"${opts.calendarTmdbId ? ` data-cal-show-tmdb="${esc(String(opts.calendarTmdbId))}"` : ""} title="查看这部剧的播出日历"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:4px"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>播出日历</button>`;
  }
  if (
    opts.dropShowId &&
    opts.cwMediaType == null &&
    opts.cwSeason == null &&
    opts.cwEpisode == null
  ) {
    calendarBtns += `<button class="cal-drop-btn" type="button" data-drop-show-id="${esc(String(opts.dropShowId))}" title="弃看剧集"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:4px"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>弃看剧集</button>`;
  }
  const calendarBtnHtml = calendarBtns
    ? `<div class="cal-action-row">${calendarBtns}</div>`
    : "";
  const posterSrc = tmdbProxyUrl(opts.poster);
  const lockPosterAttr =
    opts.lockPoster || opts.hasPoster ? ` data-lock-poster="1"` : "";
  const timeBadgeHtml = opts.timeBadge
      ? `<span class="cal-time-badge">${esc(opts.timeBadge)}</span>`
      : "";
    const finaleBadgeHtml = opts.finaleBadge
      ? `<span class="cal-finale-badge">大结局</span>`
      : "";
  return `<div class="item${clickable}"${dataAttrs}${enrichAttrs}${lockPosterAttr}${opts.itemAttrs || ""}${style}>${removeHtml}${watchedHtml}${unwatchHtml}<div class="poster">${posterSrc ? `<img src="${posterSrc}" loading="lazy" decoding="async" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><div class="poster-ph" style="display:none"><span>${opts.tagClass === "movie" ? "🎬" : "📺"}</span></div>` : `<div class="poster-ph"><span>${opts.tagClass === "movie" ? "🎬" : "📺"}</span></div>`}${finaleBadgeHtml}${timeBadgeHtml}${playHtml}${dropHtml}</div><div class="info"><div class="name-row"><span class="name">${esc(opts.title)}</span>${rewatchBadge}${tagHtml}</div>${opts.line1 ? `<div class="meta">${esc(opts.line1)}</div>` : ""}${opts.overview ? `<div class="overview">${esc(opts.overview)}</div>` : ""}${opts.line2 ? `<div class="meta dim">${esc(opts.line2)}</div>` : ""}${bar}${cwActionsHtml}${calendarBtnHtml}</div></div>`;
}
function renderHistoryPage(items, env, isFragment) {
  if (isFragment === undefined) isFragment = false;
  if (!Array.isArray(items))
    return isFragment ? "" : emptyPaneHtml("暂时无法加载观看记录");
  if (!items.length) return isFragment ? "" : emptyView("还没有观看记录");
  const toBJDay = (iso) => {
    if (!iso) return "";
    const t = Date.parse(iso);
    if (!Number.isFinite(t)) return "";
    const d = new Date(t + BJ_OFFSET_MS);
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
  };
  const nowBJ = new Date(Date.now() + BJ_OFFSET_MS);
  const todayStr = `${nowBJ.getUTCFullYear()}-${String(nowBJ.getUTCMonth() + 1).padStart(2, "0")}-${String(nowBJ.getUTCDate()).padStart(2, "0")}`;
  const yest = new Date(nowBJ.getTime() - 86400000);
  const yestStr = `${yest.getUTCFullYear()}-${String(yest.getUTCMonth() + 1).padStart(2, "0")}-${String(yest.getUTCDate()).padStart(2, "0")}`;
  const wdNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const monNames = [
    "一月",
    "二月",
    "三月",
    "四月",
    "五月",
    "六月",
    "七月",
    "八月",
    "九月",
    "十月",
    "十一月",
    "十二月",
  ];
  const cardOf = (item, i) => {
    const when = fmtRelative(item.watched_at),
      delay = isFragment ? 0 : Math.min(i, 24) * 20,
      e = buildBaseItem(item);
    let unwatchType = null,
      unwatchId = null;
    if (item.movie && item.movie.ids && item.movie.ids.trakt) {
      unwatchType = "movie";
      unwatchId = item.movie.ids.trakt;
    } else if (item.episode && item.episode.ids && item.episode.ids.trakt) {
      unwatchType = "episode";
      unwatchId = item.episode.ids.trakt;
    }
    return mediaItem({
      poster: e.poster,
      tag: e.tag,
      tagClass: e.tagClass,
      title: e.title,
      overview: e.overview,
      line1: e.line1,
      line2: when,
      delay,
      detailType: e.detailType,
      detailId: e.detailId,
      enrichKey: e.enrichKey,
      unwatchType,
      unwatchId,
    });
  };
  if (isFragment) {
    return items.map((item, i) => cardOf(item, i)).join("");
  }
  const groups = new Map();
  items.forEach((item) => {
    const day = toBJDay(item.watched_at) || "unknown";
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(item);
  });
  const dayKeys = [...groups.keys()].sort((a, b) => {
    if (a === "unknown") return 1;
    if (b === "unknown") return -1;
    return b.localeCompare(a);
  });
  let idx = 0;
  const sections = dayKeys.map((day) => {
    const list = groups.get(day) || [];
    let labelMain = "其它",
      labelSub = "",
      dayNum = "·";
    if (day !== "unknown") {
      const [yy, mm, dd] = day.split("-").map(Number);
      dayNum = String(dd);
      const wd = wdNames[new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay()];
      if (day === todayStr) {
        labelMain = "今天";
        labelSub = monNames[mm - 1] || "";
      } else if (day === yestStr) {
        labelMain = "昨天";
        labelSub = monNames[mm - 1] || "";
      } else {
        labelMain = wd;
        labelSub = monNames[mm - 1] || "";
      }
    }
    const cards = list.map((item) => cardOf(item, idx++)).join("");
    return `<section class="hist-day" data-day="${esc(day)}"><header class="hist-day-head"><span class="hist-day-num${day === todayStr ? " is-today" : ""}">${esc(dayNum)}</span><div class="hist-day-text"><div class="hist-day-main">${esc(labelMain)}</div><div class="hist-day-sub">${esc(labelSub)}</div></div><span class="hist-day-count">${list.length} 个项目</span></header><div class="hist-day-grid grid">${cards}</div></section>`;
  });
  return `<div class="hist-days">${sections.join("")}</div>`;
}
function emptyWatchlistHtml() {
  return emptyView({ text: "待看列表是空的", sub: "把想看的电影或剧集加入待看，这里就会显示" });
}
function renderWatchlistItems(items, env) {
  if (!Array.isArray(items) || !items.length) return "";
  return items
    .map((item, i) => {
      const e = buildBaseItem(item);
      if (!e.title || !e.detailId) return "";
      const when = item.listed_at
          ? "添加于 " + fmtRelative(item.listed_at)
          : "",
        delay = Math.min(i, 24) * 20,
        removeType = item.movie
          ? "movie"
          : item.show
            ? item.episode
              ? "episode"
              : item.season
                ? "season"
                : "show"
            : null,
        removeId = e.traktId;
      const poster =
        item.__posterUrl ||
        item.__stillUrl ||
        (item.episode && item.episode.__stillUrl) ||
        e.poster;
      const lockPoster = !!(
        item.__posterUrl ||
        item.__stillUrl ||
        (item.episode && item.episode.__stillUrl) ||
        e.lockPoster
      );
      return mediaItem({
        poster,
        tag: e.tag,
        tagClass: e.tagClass,
        title: e.title,
        overview: e.overview,
        line1: e.line1,
        line2: when,
        delay,
        detailType: e.detailType,
        detailId: e.detailId,
        enrichKey: e.enrichKey,
        removeType,
        removeId,
        lockPoster,
        hasPoster: !!poster,
      });
    })
    .filter(Boolean)
    .join("");
}
function buildInfuseHrefForContinue(item) {
  if (!item) return null;
  const pickTmdb = (...cands) => {
    for (const v of cands) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) return Math.floor(n);
    }
    return null;
  };
  const movie = item.movie;
  if (movie) {
    const mid = pickTmdb(
      item.__tmdbId,
      movie.ids && movie.ids.tmdb,
      movie.tmdb,
    );
    if (mid) return buildPlayHrefFromIds("movie", mid, null, null, true);
    return null;
  }
  const show = item.show || {};
  const ep =
    item.episode || (item.progress && item.progress.next_episode) || null;
  const tmdbId = pickTmdb(
    item.__tmdbId,
    show.ids && show.ids.tmdb,
    show.tmdb,
    ep && ep.ids && ep.ids.tmdb,
  );
  if (!tmdbId) return null;
  const season = ep ? (ep.season != null ? ep.season : ep.season_number) : null;
  const number = ep
    ? ep.number != null
      ? ep.number
      : ep.episode_number
    : null;
  const s = Number(season);
  const e = Number(number);
  if (Number.isFinite(s) && s >= 0 && Number.isFinite(e) && e > 0) {
    return buildPlayHrefFromIds("show", tmdbId, s, e, true);
  }
  if (Number.isFinite(s) && s >= 0) {
    return buildPlayHrefFromIds("show", tmdbId, s, null, false);
  }
  return buildPlayHrefFromIds("show", tmdbId, 1, null, false);
}
function renderContinueItems(upNext, mode = "grid") {
  if (mode === true) mode = "fragment";
  const items = [];
  if (Array.isArray(upNext)) {
    for (let entry of upNext) {
      if (entry.episode) {
        if (typeof entry.progress === "number" && entry.progress >= 90)
          continue;
        if (
          entry.__tmdbId &&
          entry.show &&
          entry.show.ids &&
          !entry.show.ids.tmdb
        ) {
          entry = {
            ...entry,
            show: {
              ...entry.show,
              ids: { ...entry.show.ids, tmdb: entry.__tmdbId },
            },
          };
        }
        items.push({
          source: entry.__localAired ? "localair" : "playback",
          sortKey:
            entry.paused_at ||
            entry.last_watched_at ||
            entry.__firstAired ||
            "",
          raw: entry,
          stillUrl:
            entry.__stillUrl ||
            (entry.episode && entry.episode.__stillUrl) ||
            null,
          backdropUrl: entry.__backdropUrl || null,
          zhTitle: entry.__zhTitle || null,
        });
      } else if (entry.show && entry.progress && entry.progress.next_episode) {
        const completed = Number(entry.progress.completed);
        const aired = Number(entry.progress.aired);
        if (Number.isFinite(completed) && completed <= 0) continue;
        if (
          Number.isFinite(completed) &&
          Number.isFinite(aired) &&
          aired > 0 &&
          completed >= aired
        )
          continue;
        const next = entry.progress.next_episode;
        let showObj = entry.show || {};
        if (entry.__tmdbId) {
          const ids = { ...(showObj.ids || {}) };
          if (!ids.tmdb) ids.tmdb = entry.__tmdbId;
          showObj = { ...showObj, ids };
        }
        items.push({
          source: "upnext",
          sortKey:
            entry.last_watched_at || entry.progress.last_watched_at || "",
          showProgress: {
            completed: Number(entry.progress.completed) || 0,
            aired: Number(entry.progress.aired) || 0,
          },
          raw: {
            type: "episode",
            show: showObj,
            episode: next,
            progress: null,
            __stillUrl: entry.__stillUrl || (next && next.__stillUrl) || null,
            __backdropUrl: entry.__backdropUrl || null,
            __zhTitle: entry.__zhTitle || null,
            __tmdbId:
              entry.__tmdbId || (showObj.ids && showObj.ids.tmdb) || null,
          },
          stillUrl: entry.__stillUrl || (next && next.__stillUrl) || null,
          backdropUrl: entry.__backdropUrl || null,
          zhTitle: entry.__zhTitle || null,
        });
      } else if (entry.movie) {
        if (typeof entry.progress === "number" && entry.progress >= 90)
          continue;
        items.push({
          source: "playback",
          sortKey: entry.last_watched_at || entry.paused_at || "",
          raw: entry,
          stillUrl: entry.__stillUrl || null,
          backdropUrl: entry.__backdropUrl || null,
          zhTitle: entry.__zhTitle || null,
        });
      }
    }
  }
  items.sort((a, b) => {
    const rank = (x) => {
      if (!x || !x.raw) return 0;
      if (x.raw.__localUpcoming) return 2;
      if (x.raw.__localAired || x.source === "localair") return 1;
      return 0;
    };
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (ra > 0) {
      const fa =
        Date.parse((a.raw && a.raw.__firstAired) || a.sortKey || "") || 0;
      const fb =
        Date.parse((b.raw && b.raw.__firstAired) || b.sortKey || "") || 0;
      return ra === 2 ? fa - fb : fb - fa;
    }
    return String(b.sortKey || "").localeCompare(String(a.sortKey || ""));
  });
  if (!items.length) {
    const emptyHtml = emptyView({ text: "暂时没有继续观看", sub: "开始观看后，进度会显示在这里" });
    if (mode === "fragment") return "";
    return emptyHtml;
  }
  const parts = items.map((it, i) => {
    const delay = Math.min(i, 24) * 20,
      item = it.raw,
      ep = item.episode || {},
      show = item.show || {},
      isMovie = !!(item.movie && !item.episode),
      playPct =
        typeof item.progress === "number" ? Math.round(item.progress) : null,
      e = buildBaseItem(item);
    let coverImg = null;
    if (mode === "grid") {
      coverImg =
        item.__posterUrl ||
        (show && show.__posterUrl) ||
        posterOfTrakt(show) ||
        (item.movie && (item.movie.__posterUrl || posterOfTrakt(item.movie))) ||
        (e && e.poster) ||
        continueImageOf(item) ||
        null;
      if (!coverImg) {
        coverImg =
          it.stillUrl ||
          item.__stillUrl ||
          (item.episode && item.episode.__stillUrl) ||
          it.backdropUrl ||
          item.__backdropUrl ||
          posterOfTrakt(item.episode) ||
          null;
      }
    } else {
      coverImg =
        it.stillUrl ||
        item.__stillUrl ||
        (item.episode && item.episode.__stillUrl) ||
        it.backdropUrl ||
        item.__backdropUrl ||
        posterOfTrakt(item.episode) ||
        null;
      if (!coverImg) {
        coverImg =
          it.backdropUrl ||
          item.__backdropUrl ||
          continueImageOf(item) ||
          e.poster;
      }
    }
    let barPct =
      typeof playPct === "number" && playPct > 0 && playPct < 100
        ? playPct
        : null;
    let epSeason = ep.season != null ? ep.season : ep.season_number;
    let epNumber = ep.number != null ? ep.number : ep.episode_number;
    if (
      it.source === "upnext" &&
      it.showProgress &&
      typeof it.showProgress.completed === "number" &&
      it.showProgress.completed >= 0 &&
      typeof it.showProgress.aired === "number" &&
      it.showProgress.aired > 0
    ) {
      const expect = it.showProgress.completed + 1;
      if (
        expect >= 1 &&
        expect <= it.showProgress.aired &&
        (epNumber == null || Number(epNumber) !== expect)
      ) {
        if (
          epNumber == null ||
          Number(epNumber) > expect ||
          Number(epNumber) > it.showProgress.aired
        ) {
          if (epSeason == null) epSeason = 1;
          epNumber = expect;
        }
      }
    }
    let epLabel = "";
    if (epSeason != null && epNumber != null) {
      epLabel = `第 ${epSeason} 季 · 第 ${epNumber} 集`;
    } else if (epNumber != null) {
      epLabel = `第 ${epNumber} 集`;
    }
    const showTitle =
      it.zhTitle ||
      item.__zhTitle ||
      e.title ||
      show.title ||
      (item.movie && item.movie.title) ||
      "";
    const epTitle = (
      (ep && (ep.__zhTitle || ep.title || ep.name)) ||
      (item.episode && (item.episode.__zhTitle || item.episode.title || item.episode.name)) ||
      ""
    ).trim();
    let runtimeMin = null;
    const rtRaw =
      (ep && ep.runtime) ||
      (item.episode && item.episode.runtime) ||
      (item.movie && item.movie.runtime) ||
      (show && show.runtime) ||
      null;
    if (rtRaw != null && Number(rtRaw) > 0) runtimeMin = Math.round(Number(rtRaw));
    let totalEps = null;
    const candidates = [];
    if (it.showProgress && Number(it.showProgress.aired) > 0)
      candidates.push(Math.floor(Number(it.showProgress.aired)));
    if (show && show.aired_episodes != null && Number(show.aired_episodes) > 0)
      candidates.push(Math.floor(Number(show.aired_episodes)));
    if (
      show &&
      show.aired_episodes == null &&
      show.episode_count != null &&
      Number(show.episode_count) > 0
    )
      candidates.push(Math.floor(Number(show.episode_count)));
    if (candidates.length) totalEps = Math.max.apply(null, candidates);
    if (totalEps != null && epNumber != null && Number(epNumber) > totalEps)
      totalEps = Math.floor(Number(epNumber));
    const showFinished = !isMovie && calShowIsFinished(show, null);
    let remainEps = null;
    if (
      it.showProgress &&
      typeof it.showProgress.aired === "number" &&
      typeof it.showProgress.completed === "number"
    ) {
      remainEps = Math.max(
        0,
        Math.floor(it.showProgress.aired) - Math.floor(it.showProgress.completed),
      );
    }
    if (
      (remainEps == null || remainEps === 0) &&
      totalEps != null &&
      epNumber != null &&
      Number(epNumber) > 0
    ) {
      const byEp = Math.max(0, totalEps - Number(epNumber));
      if (remainEps == null) remainEps = byEp;
      else remainEps = Math.max(remainEps, byEp);
    }
    const isLocalUp = !!(
      item.__localUpcoming ||
      item.__localAired ||
      (it.raw && (it.raw.__localUpcoming || it.raw.__localAired)) ||
      it.source === "localair"
    );
    let airTimeStr = "";
    let airRemainStr = "";
    let airStatus =
      item.__localAirStatus || (it.raw && it.raw.__localAirStatus) || "";
    if (isLocalUp) {
      const faIso =
        item.__firstAired ||
        (it.raw && it.raw.__firstAired) ||
        it.sortKey ||
        "";
      const faMs = faIso ? Date.parse(faIso) : NaN;
      if (Number.isFinite(faMs)) {
        const bj = new Date(faMs + BJ_OFFSET_MS);
        airTimeStr = `${String(bj.getUTCHours()).padStart(2, "0")}:${String(bj.getUTCMinutes()).padStart(2, "0")}`;
        const nowMs = Date.now();
        if (!airStatus) {
          if (faMs > nowMs) airStatus = "upcoming";
          else if (nowMs - faMs <= 2 * 3600 * 1000) airStatus = "airing";
          else airStatus = "aired";
        }
        if (airStatus === "upcoming") {
          const diffMin = Math.max(0, Math.round((faMs - nowMs) / 60000));
          if (diffMin < 1) airRemainStr = "马上";
          else if (diffMin < 60) airRemainStr = `${diffMin}分钟后`;
          else {
            const h = Math.floor(diffMin / 60);
            const m = diffMin % 60;
            airRemainStr = m ? `${h}小时${m}分后` : `${h}小时后`;
          }
        } else if (airStatus === "airing") {
          airRemainStr = "正在播出";
        } else {
          const agoMin = Math.max(0, Math.round((nowMs - faMs) / 60000));
          if (agoMin < 60) airRemainStr = `${agoMin}分钟前`;
          else {
            const h = Math.floor(agoMin / 60);
            airRemainStr = h < 24 ? `${h}小时前` : `${Math.floor(h / 24)}天前`;
          }
        }
      }
    }
    let watchingLine = "";
    if (epLabel) {
      watchingLine =
        totalEps != null && totalEps > 0
          ? `${epLabel} · ${showFinished ? `共${totalEps}集` : `更新至第${totalEps}集`}`
          : epLabel;
    } else if (isMovie && playPct != null) {
      watchingLine = `已看 ${playPct}%`;
    } else if (it.showProgress && it.showProgress.aired > 0) {
      watchingLine = `已看 ${it.showProgress.completed}/${it.showProgress.aired} 集`;
    }
    const relTimeStr = isLocalUp
      ? ""
      : (fmtRelative(it.sortKey) || "").trim();
    let footRight = "";
    if (isLocalUp) {
      if (airStatus === "airing") footRight = "新";
      else if (airStatus === "upcoming") footRight = airRemainStr || "即将播出";
      else footRight = airRemainStr || "";
    } else if (remainEps != null && remainEps > 0) {
      footRight = `剩${remainEps}集`;
    } else if (item.__isRewatch) {
      footRight = "重温";
      if (relTimeStr) footRight += `·${relTimeStr.replace(/\s/g, "")}`;
    } else if (it.source === "upnext") {
      footRight = "下一集";
    } else if (relTimeStr) {
      footRight = relTimeStr.replace(/\s/g, "");
    }
    const runtimeLabel = runtimeMin ? `${runtimeMin}分钟` : "";
    let watchedType = null,
      watchedId = null;
    const playbackId = item && item.id != null ? Number(item.id) : null;
    if (item.movie && item.movie.ids && item.movie.ids.trakt) {
      watchedType = "movie";
      watchedId = item.movie.ids.trakt;
    } else if (item.episode && item.episode.ids && item.episode.ids.trakt) {
      watchedType = "episode";
      watchedId = item.episode.ids.trakt;
    }
    let playHref = buildInfuseHrefForContinue(item);
    if (
      playHref &&
      playPct != null &&
      playHref.indexOf("infuse://") === 0 &&
      playHref.indexOf("?") < 0
    ) {
      playHref += "?play";
    }
    const dropShowId = !isMovie && show.ids && show.ids.trakt
    ? String(show.ids.trakt)
    : (isMovie && item.movie && item.movie.ids && item.movie.ids.trakt
      ? String(item.movie.ids.trakt)
      : null);
    if (mode === "hscroll" || mode === "fragment") {
      const dataAttrs =
        e.detailType && e.detailId
          ? ` data-detail-type="${esc(e.detailType)}" data-detail-id="${esc(e.detailId)}" role="button" tabindex="0"`
          : "";
      const enrichAttrs = e.enrichKey
        ? ` data-enrich-key="${esc(e.enrichKey)}"`
        : "";
      const clickable = e.detailType && e.detailId ? " clickable" : "";
      const style = delay ? ` style="animation-delay:${delay}ms"` : "";
      const posterHtml = coverImg
        ? `<img src="${tmdbProxyUrl(coverImg)}" loading="lazy" decoding="async" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><div class="poster-ph" style="display:none"><span>${isMovie ? "🎬" : "📺"}</span></div>`
        : `<div class="poster-ph"><span>${isMovie ? "🎬" : "📺"}</span></div>`;
      const playHtml = playHref
        ? `<a class="poster-play" href="${esc(playHref)}" rel="noopener" aria-label="${esc(playLabel(false))}" title="${esc(playLabel(false))}" onclick="event.stopPropagation()"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" stroke="none"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z"/></svg></a>`
        : "";
      const footLeftHtml = runtimeLabel
        ? `<span class="cw-foot-left">${esc(runtimeLabel)}</span>`
        : "";
      let cardFootRight = footRight;
      let footRightCls = footRight === "新" ? " is-new" : "";
      if (
        !isLocalUp &&
        showFinished &&
        epNumber != null &&
        totalEps != null &&
        Number(epNumber) >= totalEps
      ) {
        cardFootRight = "结局";
        footRightCls = " is-final";
      } else if (remainEps != null && remainEps > 0) {
        footRightCls = " is-badge";
      }
      const footRightHtml = cardFootRight
        ? `<span class="cw-foot-right${footRightCls}">${esc(cardFootRight)}</span>`
        : "";
      const footHtml =
        footLeftHtml || footRightHtml
          ? `<div class="cw-foot">${footLeftHtml}${footRightHtml}</div>`
          : "";
      const barHtml =
        barPct != null
          ? `<div class="cw-bar"><div class="cw-bar-fill" style="width:${Math.max(0, Math.min(100, barPct))}%"></div></div>`
          : "";
      const menuHtml = dropShowId
        ? `<button class="cw-more" type="button" data-cw-menu data-cw-drop-id="${esc(dropShowId)}" data-cw-name="${esc(showTitle)}" data-cw-season="${esc(String(epSeason != null ? epSeason : ""))}" data-cw-episode="${esc(String(epNumber != null ? epNumber : ""))}" data-cw-media-type="${esc(watchedType || (isMovie ? "movie" : ""))}" data-cw-media-id="${esc(watchedId != null ? String(watchedId) : dropShowId)}" data-cw-playback-id="${esc(playbackId != null ? String(playbackId) : "")}" aria-label="更多操作" title="更多"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg></button>`
        : "";
      const lockAttr =
        item.__stillUrl ||
        (item.episode && item.episode.__stillUrl) ||
        item.__backdropUrl ||
        coverImg
          ? ` data-lock-poster="1"`
          : "";
      const rewatchBadge = item.__isRewatch
        ? `<span class="cw-badge-rewatch">重温</span>`
        : "";
      const upcomingBadge = isLocalUp && airStatus === "upcoming"
        ? `<span class="cw-badge-upcoming">即将播出</span>`
        : "";
      const watchedHtml =
        watchedType && watchedId
          ? `<button class="wl-watched" type="button" data-watched-type="${esc(watchedType)}" data-watched-id="${esc(String(watchedId))}" data-watched-show="${esc(dropShowId != null ? String(dropShowId) : item.show && item.show.ids && item.show.ids.trakt != null ? String(item.show.ids.trakt) : "")}" data-watched-season="${esc(String(epSeason != null ? epSeason : ""))}" data-watched-episode="${esc(String(epNumber != null ? epNumber : ""))}" data-watched-fa="${esc(String(item.__firstAired || (ep && ep.first_aired) || ""))}" aria-label="标记为已看" title="标记为已看">✓</button>`
          : "";
      const epTitleRaw = (
        (ep && (ep.__zhTitle || ep.title || ep.name)) ||
        ""
      ).trim();
      const isGenericEpTitle =
        /^(?:episode|ep\.?|e)\s*#?\s*\d+(?:\s*[-:.]\s*\d+)?$/i.test(
          epTitleRaw,
        ) ||
        /^第\s*\d+\s*集$/.test(epTitleRaw) ||
        /^\d+$/.test(epTitleRaw);
      let cwWatchingLine = watchingLine;
      if (
        epLabel &&
        epTitleRaw &&
        epTitleRaw !== showTitle &&
        !isGenericEpTitle
      ) {
        cwWatchingLine = `${epLabel} - ${epTitleRaw}`;
      } else if (epLabel) {
        cwWatchingLine = epLabel;
      }
      const jumpAttrs =
        !isMovie && epSeason != null && epNumber != null
          ? ` data-jump-season="${esc(String(epSeason))}" data-jump-episode="${esc(String(epNumber))}"`
          : "";
      const npAttrs = ` data-ep-label="${esc(epLabel)}" data-progress="${typeof playPct === "number" ? playPct : ""}" data-source="${esc(it.source || "")}"${jumpAttrs}`;
      return `<div class="cw-card item${clickable}"${dataAttrs}${enrichAttrs}${lockAttr}${npAttrs}${style}><div class="cw-poster">${posterHtml}${playHtml}${footHtml}${barHtml}${watchedHtml}</div><div class="cw-info"><div class="cw-title-row"><span class="cw-title">${esc(showTitle)}</span>${rewatchBadge}${upcomingBadge}${menuHtml}</div>${cwWatchingLine ? `<div class="cw-watching" title="${esc(cwWatchingLine)}"><span>${esc(cwWatchingLine)}</span></div>` : ""}${(relTimeStr && !isLocalUp) || totalEps != null ? `<div class="cw-meta">${[totalEps != null ? (showFinished ? `共${totalEps}集` : `更新至第${totalEps}集`) : "", relTimeStr && !isLocalUp ? relTimeStr : ""].filter(Boolean).join(" · ")}</div>` : ""}</div></div>`;
    }
    return mediaItem({
      poster: coverImg || e.poster,
      tag: e.tag,
      tagClass: e.tagClass,
      title: showTitle || e.title,
      overview: e.overview || "暂无简介",
      line1:
        watchingLine || (epLabel ? `正在看 ${epLabel}` : e.line1) || "\u00A0",
      line2:
        footRight ||
        (playPct != null ? `已看 ${playPct}%` : "") ||
        "\u00A0",
      pct: barPct != null ? barPct : 0,
      delay,
      detailType: e.detailType,
      detailId: e.detailId,
      enrichKey: e.enrichKey,
      watchedType,
      watchedId,
      playHref,
      dropShowId,
      cwSeason: epSeason,
      cwEpisode: epNumber,
      cwMediaType: watchedType,
      cwMediaId: watchedId,
      cwPlaybackId: playbackId,
      isRewatch: !!item.__isRewatch,
      jumpSeason: !isMovie && epSeason != null ? epSeason : null,
      jumpEpisode: !isMovie && epNumber != null ? epNumber : null,
    });
  });
  return parts.join("");
}
const CAL_FINALE_ENDED_STATUS = {
  ended: 1,
  finished: 1,
  canceled: 1,
  cancelled: 1,
  "已完结": 1,
  "已取消": 1,
};
function calShowIsFinished(show, tmdb) {
  const cands = [show && show.status, show && show.__tmdbStatus, tmdb && tmdb.status];
  for (const c of cands) {
    const raw = String(c || "").trim().toLowerCase();
    if (raw && CAL_FINALE_ENDED_STATUS[raw]) return true;
  }
  return false;
}
function lastSeasonMeta(seasons, numKey, countKey) {
  if (!Array.isArray(seasons)) return null;
  let best = null;
  for (const s of seasons) {
    if (!s) continue;
    const n = Number(s[numKey]);
    if (!Number.isFinite(n) || n <= 0) continue;
    if (!best || n > best.num) best = { num: n, count: Number(s[countKey]) || 0 };
  }
  return best;
}
function isCalendarFinale(item, tmdb) {
  const ep = item && item.episode;
  if (!ep) return false;
  const season = Number(ep.season);
  const num = Number(ep.number);
  if (
    !Number.isFinite(season) ||
    !Number.isFinite(num) ||
    season <= 0 ||
    num <= 0
  )
    return false;
  const show = (item && item.show) || {};
  if (!calShowIsFinished(show, tmdb)) return false;
  const tmdbSeasons = Array.isArray(tmdb && tmdb.seasons)
    ? tmdb.seasons
    : Array.isArray(show.__tmdbSeasons)
      ? show.__tmdbSeasons
      : null;
  if (tmdbSeasons) {
    const last = lastSeasonMeta(tmdbSeasons, "season_number", "episode_count");
    if (last && last.count > 0)
      return season === last.num && num === last.count;
  }
  if (Array.isArray(show.seasons)) {
    const last = lastSeasonMeta(
      show.seasons.map((s) => ({
        number: s && (s.number != null ? s.number : s.season_number),
        episode_count:
          s && (s.episode_count != null ? s.episode_count : s.aired_episodes),
      })),
      "number",
      "episode_count",
    );
    if (last && last.count > 0) return season === last.num && num === last.count;
  }
  const aired = Number(
    show.aired_episodes != null ? show.aired_episodes : show.episode_count,
  );
  if (season === 1 && Number.isFinite(aired) && aired > 0) {
    if (num === aired) return true;
  }
  return false;
}
function calTmdbFinaleMeta(data) {
  if (!data || typeof data !== "object") return null;
  const status = String(data.status || "").trim();
  let seasons = null;
  if (Array.isArray(data.seasons)) {
    seasons = [];
    for (const s of data.seasons) {
      const n = Number(s && s.season_number);
      if (!Number.isFinite(n) || n <= 0) continue;
      const c = Number(s && s.episode_count) || 0;
      if (c > 0) seasons.push({ season_number: n, episode_count: c });
    }
    if (!seasons.length) seasons = null;
  }
  if (!status && !seasons) return null;
  return { status, seasons };
}
const CAL_FINALE_TMDB_LIMIT = 24;
async function markCalendarFinales(items, env, ctx) {
  if (!Array.isArray(items)) return;
  for (const it of items) if (it) delete it.__finale;
  const metaByTmdb = new Map();
  if (env && env.TMDB_API_KEY) {
    const ids = [];
    for (const it of items) {
      const show = it && it.show;
      const tmdbId = show && show.ids && show.ids.tmdb;
      if (!it || !it.episode || !show || !tmdbId) continue;
      if (show.__tmdbSeasons) continue;
      const k = String(tmdbId);
      if (metaByTmdb.has(k) || ids.indexOf(k) >= 0) continue;
      if (ids.length >= CAL_FINALE_TMDB_LIMIT) break;
      ids.push(k);
    }
    await Promise.all(
      ids.map(async (id) => {
        try {
          const data = await tmdbDetailCached(`/tv/${id}`, env, ctx);
          const meta = calTmdbFinaleMeta(data);
          if (meta) metaByTmdb.set(id, meta);
        } catch (_) {}
      }),
    );
    if (metaByTmdb.size) {
      for (const it of items) {
        const show = it && it.show;
        const id = show && show.ids && show.ids.tmdb;
        const meta = id != null ? metaByTmdb.get(String(id)) : null;
        if (!meta) continue;
        if (meta.status) show.__tmdbStatus = meta.status;
        if (meta.seasons) show.__tmdbSeasons = meta.seasons;
      }
    }
  }
  for (const it of items) if (isCalendarFinale(it)) it.__finale = true;
}
function buildCalendarModel(calendar, opts) {
  opts = opts || {};
  const fromToday = opts.fromToday !== false;
  const today = opts.today || bjToday();
  const byDay = new Map();
  if (!Array.isArray(calendar)) {
    return { today, days: [], byDay, items: [], empty: true };
  }
  for (const item of calendar) {
    if (!item) continue;
    const parts = bjTimeParts(item.first_aired);
    const day = parts.day;
    if (!day) continue;
    if (fromToday && day < today) continue;
    const wd = bjWeekdayIndex(day);
    const wdLabel = BJ_WD_NAMES[wd] || "";
    const baseTime = parts.timeLabel || parts.timeStr;
    const timeWithWd = baseTime ? (wdLabel ? wdLabel + " " + baseTime : baseTime) : wdLabel;
    const row = {
      raw: item,
      day,
      weekdayIndex: wd,
      weekdayLabel: wdLabel,
      timeStr: parts.timeStr,
      timeLabel: parts.timeLabel,
      timeWithWd,
      first_aired: item.first_aired || "",
      finale: !!item.__finale,
    };
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(row);
  }
  for (const rows of byDay.values()) {
    rows.sort((a, b) => (a.first_aired || "").localeCompare(b.first_aired || ""));
  }
  const days = Array.from(byDay.keys()).sort();
  const items = [];
  for (const d of days) {
    const rows = byDay.get(d);
    for (const r of rows) items.push(r);
  }
  return { today, days, byDay, items, empty: !days.length };
}
function buildCalendarWeeks(model) {
  const today = model.today;
  const thisMonday = bjMondayOf(today);
  const specs = [
    { key: "this", label: "本周", offset: 0 },
    { key: "next", label: "下周", offset: 7 },
  ];
  const weeks = [];
  for (const spec of specs) {
    const startMonday = bjAddDays(thisMonday, spec.offset);
    const days = [];
    let count = 0;
    for (let i = 0; i < 7; i++) {
      const day = bjAddDays(startMonday, i);
      if (!day) continue;
      const isPast = day < today;
      // 周视图完整 7 天，过去日期也展示已有条目（样式 is-past）
      const rows = model.byDay.get(day) || [];
      count += rows.length;
      days.push({
        day,
        weekdayIndex: bjWeekdayIndex(day),
        weekdayLabel: bjWeekdayLabel(day),
        isToday: day === today,
        isPast,
        items: rows,
        count: rows.length,
      });
    }
    if (count > 0 || spec.key === "this") {
      weeks.push({
        key: spec.key,
        label: spec.label,
        days,
        count,
        hidden: spec.key !== "this",
      });
    }
  }
  return weeks;
}
function renderCalendarItemCard(row, env, zhTitles) {
  const item = row.raw;
  const e = buildBaseItem(item);
  const showTraktId = item.show && item.show.ids ? item.show.ids.trakt : null;
  const zhTitle = showTraktId != null && zhTitles ? zhTitles[showTraktId] : null;
  const displayTitle = zhTitle || e.title || "未知节目";
  let posterUrl = e.poster || "";
  if (posterUrl.includes("/w185/")) posterUrl = posterUrl.replace("/w185/", "/w342/");
  else if (posterUrl.includes("/w500/")) posterUrl = posterUrl.replace("/w500/", "/w342/");
  else if (posterUrl.includes("/w780/")) posterUrl = posterUrl.replace("/w780/", "/w342/");
  return mediaItem({
    poster: posterUrl || e.poster,
    tagClass: "upcoming",
    title: displayTitle,
    overview: "",
    line1: e.line1,
    line2: row.timeWithWd,
    detailType: e.detailType,
    detailId: e.detailId,
    enrichKey: e.enrichKey,
    calendarShowId: showTraktId ? String(showTraktId) : null,
    calendarShowName: displayTitle,
    calendarTmdbId: (item.show && item.show.ids && item.show.ids.tmdb) || null,
    dropShowId: showTraktId ? String(showTraktId) : null,
    timeBadge: row.timeWithWd,
    finaleBadge: !!row.finale,
    itemAttrs: ` data-air-time="${esc(row.timeStr)}" data-air-day="${esc(row.day)}"${row.finale ? ' data-finale="1"' : ''}`,
  });
}
function renderCalendarPage(calendar, env, zhTitles) {
  if (!Array.isArray(calendar)) return emptyPaneHtml("暂时无法加载追剧日历");
  // 周视图保留整段缓存区间数据（含已过日期）；「仅从今天起」只用于外层列表
  const model = buildCalendarModel(calendar, { fromToday: false });
  if (model.empty) return emptyView("未来 30 天没有待播剧集");
  const weeks = buildCalendarWeeks(model);
  const tabs = weeks
    .map(
      (w) =>
        `<button type="button" class="cal-week-tab${w.key === "this" ? " is-on" : ""}" data-week="${w.key}">${w.label}</button>`,
    )
    .join("");
  const panels = weeks
    .map((w) => {
      const strip = w.days
        .map((day) => {
          const n = day.count;
          return `<button type="button" class="cal-strip-day${day.isToday ? " is-today" : ""}" data-day="${day.day}"><span class="cal-strip-wd">${day.weekdayLabel}</span><span class="cal-strip-num">${day.day.slice(8)}</span><span class="cal-strip-mon">${Number(day.day.slice(5, 7))}月</span>${n ? `<span class="cal-strip-dot">${n > 3 ? "• +" + (n - 1) : "•".repeat(Math.min(n, 3))}</span>` : ""}</button>`;
        })
        .join("");
      const cols = w.days
        .map((day) => {
          const parts = day.items.map((row) => renderCalendarItemCard(row, env, zhTitles));
          const emptyDay = `<div class="cal-empty-day${day.isToday ? " is-today-empty" : ""}${day.isPast ? " is-past-empty" : ""}"><span class="cal-empty-txt">${day.isToday ? "今天没有待看" : "无待播"}</span></div>`;
          return `<div class="cal-day-col${day.isToday ? " is-today" : ""}${day.isPast ? " is-past" : ""}" data-day="${day.day}"${day.isToday ? ' data-today="1"' : ""}>
      <div class="cal-day-header">
        <span class="cal-wd">${day.weekdayLabel}</span>
        <span class="cal-num">${day.day.slice(8)}</span>
      </div>
      <div class="cal-day-items">${parts.join("") || emptyDay}</div>
    </div>`;
        })
        .join("");
      return `<div class="cal-week-panel${w.hidden ? "" : " is-on"}" data-week="${w.key}"><div class="cal-strip">${strip}</div><div class="cal-days-row">${cols}</div></div>`;
    })
    .join("");
  return `<div class="cal-week"><div class="cal-week-tabs">${tabs}</div>${panels}</div>`;
}

function firstUnwatchedEpisode(userProgress) {
  if (!userProgress || userProgress.__error) return null;
  const ne = userProgress.next_episode;
  if (ne && ne.season != null && ne.number != null) return ne;
  const seasons = Array.isArray(userProgress.seasons)
    ? userProgress.seasons
    : [];
  for (const s of seasons) {
    if (!s || !(s.number > 0) || !Array.isArray(s.episodes)) continue;
    for (const ep of s.episodes) {
      if (ep && ep.number != null && !ep.completed)
        return { season: s.number, number: ep.number };
    }
  }
  return null;
}
function traktProgressTotals(p) {
  if (!p || p.__error) return null;
  let aired = Number(p.aired) || 0;
  let completed = Number(p.completed) || 0;
  let lastAt = p.last_watched_at || p.last_episode_watched_at || null;
  let lastMs = lastAt ? Date.parse(lastAt) : NaN;
  if (Array.isArray(p.seasons) && p.seasons.length) {
    let sumAired = 0;
    let sumDone = 0;
    for (const s of p.seasons) {
      if (!s) continue;
      const eps = Array.isArray(s.episodes) ? s.episodes : null;
      sumAired += Number(s.aired) || (eps ? eps.length : 0);
      let sDone = Number(s.completed) || 0;
      if (!sDone && eps) {
        for (const e of eps) {
          if (!e) continue;
          const done =
            e.completed === true ||
            e.completed === 1 ||
            (typeof e.completed === "number" && e.completed > 0) ||
            (typeof e.plays === "number" && e.plays > 0) ||
            !!e.last_watched_at;
          if (done) sDone++;
          if (e.last_watched_at) {
            const t = Date.parse(e.last_watched_at);
            if (isFinite(t) && !(t <= lastMs)) {
              lastMs = t;
              lastAt = e.last_watched_at;
            }
          }
        }
      }
      sumDone += sDone;
    }
    if (aired <= 0) aired = sumAired;
    if (sumDone > completed) completed = sumDone;
  }
  if (completed <= 0) return null;
  const synthetic = !(Number(p.aired) > 0);
  return { aired: aired > 0 ? aired : completed, completed, lastAt, synthetic };
}

function renderMovieCollectionHtml(collection, tmdb) {
  if (
    !collection ||
    !Array.isArray(collection.parts) ||
    collection.parts.length < 2
  )
    return "";
  try {
    const curId = tmdb && tmdb.id != null ? Number(tmdb.id) : NaN;
    const colName = cleanCollectionName(
      collection.name ||
        (tmdb &&
          tmdb.belongs_to_collection &&
          tmdb.belongs_to_collection.name) ||
        "系列",
    );
    const parts = collection.parts
      .filter((p) => p && p.id != null && Number(p.id) > 0)
      .slice()
      .sort((a, b) => {
        const da = String((a && a.release_date) || "");
        const db = String((b && b.release_date) || "");
        if (da && db) return da.localeCompare(db);
        if (da) return -1;
        if (db) return 1;
        return Number(a.id) - Number(b.id);
      });
    if (parts.length < 2) return "";
    const cards = parts
      .map((p, i) => {
        const pid = Number(p.id);
        const isCur = Number.isFinite(curId) && pid === curId;
        const stillPath = p.backdrop_path || p.poster_path || "";
        // w500 is enough for horizontal cards; saves bandwidth
        const stillUrl = stillPath ? tmdbPoster(stillPath, "w500") : null;
        const stillHtml = stillUrl
          ? `<img src="${tmdbProxyUrl(stillUrl)}" loading="lazy" decoding="async" alt="">`
          : `<div class="ep-still-ph" aria-hidden="true">🎬</div>`;
        const year = ((p.release_date || "") + "").slice(0, 4);
        const air = fmtAirDateGlobal(p.release_date);
        const pTitle = p.title || p.original_title || `第 ${i + 1} 部`;
        const titleHtml = year
          ? `<span class="ep-num">${esc(year)}</span> ${esc(pTitle)}`
          : esc(pTitle);
        const metaHtml = air
          ? `<div class="ep-card-meta"><span>${esc(air)}</span></div>`
          : "";
        if (isCur) {
          return `<div class="ep-card current-ep" data-collection-part="${esc(String(pid))}" aria-current="true"><div class="ep-card-still">${stillHtml}</div><div class="ep-card-title">${titleHtml}</div>${metaHtml}</div>`;
        }
        return `<div class="ep-card clickable" data-detail-type="movie" data-detail-id="tmdb-${esc(String(pid))}" role="button" tabindex="0"><div class="ep-card-still">${stillHtml}</div><div class="ep-card-title">${titleHtml}</div>${metaHtml}</div>`;
      })
      .join("");
    return (
      `<section class="d-section collection-section">` +
      `<h2 class="d-section-title">` +
      `<span class="collection-label">系列</span>` +
      `<span class="collection-name">${esc(colName)}</span>` +
      `<span class="collection-count">${parts.length} 部</span></h2>` +
      `<div class="seasons-block collection-block" data-collection-id="${esc(String(collection.id || ""))}">` +
      `<div class="ep-grid season-body collection-body" data-loaded="1">${cards}</div>` +
      `</div></section>`
    );
  } catch (e) {
    return "";
  }
}
function renderDetailFragment(d) {
  const type = d.type,
    entity = d.entity,
    traktId = d.traktId,
    userProgress = d.userProgress,
    pausedEntry = d.pausedEntry || null,
    pausedIsRewatch = d.pausedIsRewatch === true,
    movieWatched = d.movieWatched,
    tmdb = d.tmdb,
    credits = d.credits,
    recommendations = d.recommendations,
    initialSeasonNum = d.initialSeasonNum,
    initialSeasonData = d.initialSeasonData,
    initialTraktEpisodes = d.initialTraktEpisodes || [],
    thirdParty = d.thirdParty,
    inWatchlist = d.inWatchlist,
    wlTmdbId = d.wlTmdbId,
    isMovie = type === "movie",
    imdbId = d.imdbId || null,
    deferExtras = !!d.deferExtras,
    watchedEpIds = d.watchedEpIds || null,
    collection = d.collection || null;
  const title = (tmdb && (tmdb.title || tmdb.name)) || (entity && entity.title) || "",
    overview = (tmdb && tmdb.overview) || (entity && entity.overview) || "",
    year =
      (
        ((tmdb && tmdb.release_date) || (tmdb && tmdb.first_air_date) || "") +
        ""
      ).slice(0, 4) || ((entity && entity.year) ? String(entity.year) : ""),
    tmdbRating =
      tmdb && tmdb.vote_average != null && Number(tmdb.vote_average) > 0
        ? Number(tmdb.vote_average)
        : null,
    traktRating = entity && entity.rating ? Number(entity.rating) : null,
    runtimeMin =
      (tmdb && tmdb.runtime) ||
      (tmdb && tmdb.episode_run_time && tmdb.episode_run_time[0]) ||
      (entity && entity.runtime) ||
      0,
    runtimeStr = runtimeMin
      ? runtimeMin >= 60
        ? `${Math.floor(runtimeMin / 60)}h ${runtimeMin % 60}m`
        : `${runtimeMin}m`
      : "",
    genres =
      (tmdb && tmdb.genres && tmdb.genres.map((g) => g.name).join(" · ")) ||
      ((entity && entity.genres) || []).join(" · "),
    poster =
      tmdb && tmdb.poster_path
        ? tmdbPoster(tmdb.poster_path, "w500")
        : posterOfTrakt(entity),
    backdrop =
      tmdb && tmdb.backdrop_path
        ? tmdbPoster(tmdb.backdrop_path, "w780")
        : null,
    tagline = (entity && entity.tagline) || "",
    showSlug = (entity && entity.ids && entity.ids.slug) || "",
    doubanQuery = ((title || "") + (year ? " " + year : "")).trim(),
    doubanUrl = doubanQuery
      ? `${DOUBAN_SEARCH}?search_text=${encodeURIComponent(doubanQuery)}`
      : "";
  const finalImdbId =
    imdbId ||
    (tmdb &&
      (tmdb.imdb_id || (tmdb.external_ids && tmdb.external_ids.imdb_id))) ||
    (entity && entity.ids && entity.ids.imdb) ||
    null;
  const pausedEpInfo = () => {
    if (!pausedEntry || !pausedEntry.episode) return null;
    const pe = pausedEntry.episode;
    const ps = pe.season != null ? pe.season : pe.season_number;
    const pn = pe.number != null ? pe.number : pe.episode_number;
    if (ps == null || pn == null) return null;
    const playPct =
      typeof pausedEntry.progress === "number"
        ? Math.round(pausedEntry.progress)
        : null;
    const verb = pausedIsRewatch ? "重温中" : "正在看";
    return { ps, pn, playPct, verb };
  };
  const pausedStatusHtml = () => {
    const pi = pausedEpInfo();
    if (!pi) return "";
    const title = `${pi.verb} 第${pi.ps}季·${pi.pn}集${pi.playPct != null ? ` · ${pi.playPct}%` : ""}`;
    const sub = pausedEntry.paused_at
      ? "上次 " + fmtRelative(pausedEntry.paused_at)
      : "";
    return `<div class="d-status done d-status-progress"><div class="d-status-row"><div class="d-status-icon">▶</div><div class="d-status-body"><div class="d-status-title">${esc(title)}</div><div class="d-status-sub">${esc(sub)}</div></div></div><div class="bar"><div class="bar-fill" style="width:${pi.playPct != null ? pi.playPct : 0}%"></div></div></div>`;
  };
  const watchedFallback = () => {
    if (!watchedEpIds || traktId == null) return null;
    const byShow =
      watchedEpIds.__byShow && typeof watchedEpIds.__byShow === "object"
        ? watchedEpIds.__byShow
        : null;
    const key = String(traktId);
    let count = 0;
    if (byShow && byShow[key]) {
      for (const seasonMap of Object.values(byShow[key])) {
        if (seasonMap && typeof seasonMap === "object")
          count += Object.keys(seasonMap).length;
      }
    }
    if (!count) return null;
    const lastAt =
      watchedEpIds.__showLastAt && watchedEpIds.__showLastAt[key]
        ? watchedEpIds.__showLastAt[key]
        : null;
    return { count, lastAt };
  };
  let statusHtml = "";
  const wfFallback = !isMovie ? watchedFallback() : null;
  const wlKnown = !!watchedEpIds;
  if (d.traktPending && isMovie && !pausedEntry && !movieWatched) {
    statusHtml = `<div class="d-status" data-trakt-slot="status"><div class="d-status-icon">○</div><div class="d-status-body"><div class="d-status-title">未观看</div><div class="d-status-sub">还没有在 Trakt 上标记</div></div></div>`;
  } else if (d.traktPending && !pausedEntry && !movieWatched) {
    statusHtml = `<div class="d-status d-status-pending" data-trakt-slot="status"><div class="d-status-icon">◌</div><div class="d-status-body"><div class="d-status-title">正在同步观看记录</div><div class="d-status-sub">不影响浏览，稍后自动补上</div></div></div>`;
  } else if (isMovie) {
    if (movieWatched) {
      const playsPart = movieWatched.plays ? `${movieWatched.plays} 次 · ` : "";
      statusHtml = `<div class="d-status done"><div class="d-status-icon">✓</div><div class="d-status-body"><div class="d-status-title">已观看</div><div class="d-status-sub">${esc(playsPart + fmtRelative(movieWatched.last_watched_at))}</div></div></div>`;
    } else if (d.progressUnknown) {
      statusHtml = `<div class="d-status d-status-pending" data-trakt-slot="status"><div class="d-status-icon">◌</div><div class="d-status-body"><div class="d-status-title">观看记录同步中</div><div class="d-status-sub">暂时没取到 Trakt 记录，不代表未看过</div></div></div>`;
    } else {
      statusHtml = `<div class="d-status"><div class="d-status-icon">○</div><div class="d-status-body"><div class="d-status-title">未观看</div><div class="d-status-sub">还没有在 Trakt 上标记</div></div></div>`;
    }
  } else if (
    userProgress &&
    !userProgress.__error &&
    (Number(userProgress.aired) > 0 || Number(userProgress.completed) > 0)
  ) {
    const synthAired = userProgress.__syntheticAired === true;
    const airedBase = synthAired ? 0 : Number(userProgress.aired) || 0;
    const pct = airedBase > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round((userProgress.completed / airedBase) * 100),
          ),
        )
      : 100;
    const pi = pausedEpInfo();
    let title,
      sub,
      barPct = synthAired ? 0 : pct;
    if (pi) {
      title = `${pi.verb} 第${pi.ps}季·${pi.pn}集${pi.playPct != null ? ` · ${pi.playPct}%` : ""}`;
      const parts = [];
      if (userProgress.completed > 0)
        parts.push(
          airedBase > 0
            ? `已看 ${userProgress.completed} / ${userProgress.aired} 集`
            : `已看 ${userProgress.completed} 集`,
        );
      const lastAt = pausedEntry.paused_at || userProgress.last_watched_at;
      if (lastAt) parts.push("上次 " + fmtRelative(lastAt));
      sub = parts.join(" · ");
      if (pi.playPct != null) barPct = pi.playPct;
    } else {
      title =
        airedBase > 0
          ? `已看 ${userProgress.completed} / ${userProgress.aired} 集 · ${pct}%`
          : `已看 ${userProgress.completed} 集`;
      sub = userProgress.last_watched_at
        ? "上次 " + fmtRelative(userProgress.last_watched_at)
        : "";
    }
    if (synthAired && !pi) {
      const parts = [`已看 ${userProgress.completed} 集`];
      if (userProgress.last_watched_at)
        parts.push("上次 " + fmtRelative(userProgress.last_watched_at));
      statusHtml = `<div class="d-status done"><div class="d-status-icon">✓</div><div class="d-status-body"><div class="d-status-title">已观看</div><div class="d-status-sub">${esc(parts.join(" · "))}</div></div></div>`;
    } else {
      statusHtml = `<div class="d-status done d-status-progress"><div class="d-status-row"><div class="d-status-icon">▶</div><div class="d-status-body"><div class="d-status-title">${esc(title)}</div><div class="d-status-sub">${esc(sub)}</div></div></div><div class="bar"><div class="bar-fill" style="width:${barPct}%"></div></div></div>`;
    }
  } else if (!isMovie && pausedEpInfo()) {
    statusHtml = pausedStatusHtml();
  } else if (!isMovie && wfFallback) {
    const parts = [`已看 ${wfFallback.count} 集`];
    if (wfFallback.lastAt) parts.push("上次 " + fmtRelative(wfFallback.lastAt));
    statusHtml = `<div class="d-status done"><div class="d-status-icon">✓</div><div class="d-status-body"><div class="d-status-title">已观看</div><div class="d-status-sub">${esc(parts.join(" · "))}</div></div></div>`;
  } else if (!isMovie && d.progressUnknown && !wlKnown) {
    const sec = Number(d.coolingSec) || 0;
    statusHtml =
      sec > 0
        ? `<div class="d-status d-status-pending"><div class="d-status-icon">◌</div><div class="d-status-body"><div class="d-status-title">未观看</div><div class="d-status-sub">Trakt 限流中，约 ${sec} 秒后自动恢复（不是记录丢失）</div></div></div>`
        : `<div class="d-status d-status-pending"><div class="d-status-icon">◌</div><div class="d-status-body"><div class="d-status-title">观看记录同步中</div><div class="d-status-sub">暂时没读到 Trakt 汇总进度，不代表未看过</div></div></div>`;
  } else if (!isMovie) {
    if (!wlKnown) {
      statusHtml = `<div class="d-status d-status-pending" data-trakt-slot="status"><div class="d-status-icon">◌</div><div class="d-status-body"><div class="d-status-title">观看记录同步中</div><div class="d-status-sub">暂时没取到 Trakt 记录，不代表未看过</div></div></div>`;
    } else {
      statusHtml = `<div class="d-status"><div class="d-status-icon">○</div><div class="d-status-body"><div class="d-status-title">尚未观看</div><div class="d-status-sub">还没有观看记录</div></div></div>`;
    }
  }
  const iconCheck =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7"/></svg>';
  const iconBm =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10a1 1 0 0 1 1 1v16l-6-3.5L6 20V4a1 1 0 0 1 1-1z"/></svg>';
  const iconBmFill =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="none"><path d="M7 3h10a1 1 0 0 1 1 1v16l-6-3.5L6 20V4a1 1 0 0 1 1-1z"/></svg>';
  const iconPlay =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="none"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z"/></svg>';
  const iconShare =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  let barBtns = "";
  if (isMovie && traktId) {
    if (movieWatched)
      barBtns += `<button class="d-act d-act-watched active" type="button" data-unmark-movie="${esc(String(traktId))}" title="取消观看">${iconCheck}</button>`;
    else
      barBtns += `<button class="d-act d-act-watched" type="button" data-mark-movie="${esc(String(traktId))}" title="标记已看">${iconCheck}</button>`;
  } else if (!isMovie && traktId && initialSeasonNum != null) {
    const seasonProgress = Array.isArray(userProgress && userProgress.seasons)
      ? userProgress.seasons.find(
          (s) => Number(s.number) === Number(initialSeasonNum),
        )
      : null;
    const seasonTotal =
      initialSeasonData && Array.isArray(initialSeasonData.episodes)
        ? initialSeasonData.episodes.length
        : 0;
    const seasonWatched = seasonProgress
      ? Number(seasonProgress.completed) || 0
      : 0;
    const seasonAllWatched = seasonTotal > 0 && seasonWatched >= seasonTotal;
    if (seasonAllWatched)
      barBtns += `<button class="d-act d-act-watched active" type="button" disabled title="本季已看完">${iconCheck}</button>`;
    else
      barBtns += `<button class="d-act d-act-watched" type="button" data-mark-season-all="${esc(String(traktId))}" data-season-num="${initialSeasonNum}" title="标记本季已看">${iconCheck}</button>`;
  }
  if (wlTmdbId) {
    if (inWatchlist)
      barBtns += `<button class="d-act d-act-wl active" type="button" disabled title="已在待看">${iconBmFill}</button>`;
    else
      barBtns += `<button class="d-act d-act-wl" type="button" data-wl-add-detail="${esc(String(wlTmdbId))}" data-wl-add-detail-type="${isMovie ? "movie" : "show"}" title="加入待看">${iconBm}</button>`;
  }
  let playHref = "";
  if (isMovie && tmdb && tmdb.id) {
    playHref = buildPlayHrefFromIds("movie", tmdb.id, null, null, true);
  } else if (!isMovie && tmdb && tmdb.id) {
    let seasonForLink = 1;
    try {
      const pinfo = pausedEpInfo();
      if (pinfo && Number(pinfo.ps) > 0) {
        seasonForLink = Number(pinfo.ps);
      } else {
        const ne = firstUnwatchedEpisode(userProgress);
        const s = ne
          ? ne.season != null
            ? ne.season
            : ne.season_number
          : null;
        if (s != null && Number(s) >= 0) seasonForLink = Number(s);
        else if (userProgress && Array.isArray(userProgress.seasons)) {
          for (let i = userProgress.seasons.length - 1; i >= 0; i--) {
            const ss = userProgress.seasons[i];
            if (ss && ss.number != null && (ss.completed > 0 || ss.aired > 0)) {
              seasonForLink = Number(ss.number);
              break;
            }
          }
        }
      }
    } catch (_) {}
    playHref = buildPlayHrefFromIds("show", tmdb.id, seasonForLink, null, false);
  }
  if (playHref)
    barBtns += `<a class="d-act d-act-play" href="${esc(playHref)}" rel="noopener" title="${esc(playLabel(true))}">${iconPlay}</a>`;
  if (tmdb && tmdb.id) {
    const tmdbUrl = isMovie
      ? `https://www.themoviedb.org/movie/${tmdb.id}`
      : `https://www.themoviedb.org/tv/${tmdb.id}`;
    barBtns += `<button class="d-act d-act-share" type="button" data-copy-url="${esc(tmdbUrl)}" title="复制 TMDB 链接">${iconShare}</button>`;
  }
  const actionsHtml = d.traktPending
    ? `<div class="d-action-bar" data-trakt-slot="actions">${barBtns}</div>`
    : barBtns
      ? `<div class="d-action-bar">${barBtns}</div>`
      : "";
  if (d.__traktOnly) return { statusHtml, barBtns };
  const cast = (credits && credits.cast ? credits.cast : []).slice(0, 20);
  const castInner = cast
    .map((c) => {
      const pid = c.id ? String(c.id) : "";
      const personAttrs = pid
        ? ` data-person-id="${esc(pid)}" data-person-name="${esc(c.name || "")}" role="button" tabindex="0"`
        : "";
      const cls = "cast" + (pid ? " clickable" : "");
      return `<div class="${cls}"${personAttrs}>${c.profile_path ? `<img class="cast-img" src="${TMDB_IMG}/w342${c.profile_path}" loading="lazy" decoding="async" alt="">` : `<div class="cast-img cast-ph" aria-hidden="true"><svg class="cast-ph-icon" viewBox="0 0 24 24" width="40" height="40" fill="currentColor" aria-hidden="true"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v1.2c0 .7.5 1.2 1.2 1.2h16.8c.7 0 1.2-.5 1.2-1.2v-1.2c0-3.2-6.4-4.8-9.6-4.8z"/></svg></div>`}<div class="cast-name">${esc(c.name || "")}</div><div class="cast-role">${esc(c.character || "")}</div></div>`;
    })
    .join("");
  const recs = (
    recommendations && recommendations.results ? recommendations.results : []
  ).slice(0, 12);
  const recsInner = recs
    .map((r, i) =>
      mediaItem({
        poster: tmdbPoster(r.poster_path),
        tag: isMovie ? "电影" : "剧集",
        tagClass: isMovie ? "movie" : "episode",
        title: r.title || r.name || "",
        overview: r.overview || "",
        line1: ((r.release_date || r.first_air_date || "") + "").slice(0, 4),
        delay: i * 20,
        detailType: isMovie ? "movie" : "show",
        detailId: "tmdb-" + r.id,
      }),
    )
    .join("");
  let castSectionHtml = "";
  if (deferExtras) {
    castSectionHtml = `<section class="d-section" data-defer-parent="cast"><h2 class="d-section-title">演员</h2><div class="cast-scroll" data-defer-section="cast"><div class="pane-loading has-sk" style="padding:12px 0">${skeletonHtml(4, false)}</div></div></section>`;
  } else if (castInner) {
    castSectionHtml = `<section class="d-section"><h2 class="d-section-title">演员</h2><div class="cast-scroll">${castInner}</div></section>`;
  }
  const trailersSectionHtml = deferExtras
    ? `<section class="d-section" data-defer-parent="trailers"><h2 class="d-section-title">预告片</h2><div class="trailer-grid" data-defer-section="trailers"><div class="pane-loading has-sk" style="padding:12px 0">${skeletonHtml(3, true)}</div></div></section>`
    : "";
  let recsSectionHtml = "";
  if (deferExtras) {
    recsSectionHtml = `<section class="d-section" data-defer-parent="recs"><h2 class="d-section-title">相关推荐</h2><div class="grid" data-defer-section="recs"><div class="pane-loading has-sk" style="padding:12px 0">${skeletonHtml(3, true)}</div></div></section>`;
  } else if (recsInner) {
    recsSectionHtml = `<section class="d-section"><h2 class="d-section-title">相关推荐</h2><div class="grid">${recsInner}</div></section>`;
  }
  let ratingsSectionHtml = "";
  if (deferExtras) {
    const base =
      traktRating != null || doubanUrl
        ? renderExtRatings(null, { trakt: traktRating, doubanUrl })
        : "";
    ratingsSectionHtml = `<div class="detail-ext-ratings">${base}<span data-defer-section="ratings"></span></div>`;
  } else if (
    thirdParty ||
    traktRating != null ||
    tmdbRating != null ||
    doubanUrl
  ) {
    ratingsSectionHtml = `<div class="detail-ext-ratings">${renderExtRatings(thirdParty, { trakt: traktRating, tmdb: tmdbRating, doubanUrl })}</div>`;
  }
  let seasonsHtml = "";
  if (!isMovie && tmdb && tmdb.seasons && tmdb.seasons.length) {
    const seasons = tmdb.seasons.filter((s) => s.season_number > 0);
    const progressSeasons =
      userProgress && Array.isArray(userProgress.seasons)
        ? userProgress.seasons
        : [];
    seasonsHtml = `<div class="seasons-block" data-show="${traktId ? esc(String(traktId)) : ""}" data-tmdb="${esc(String(tmdb.id))}" data-slug="${esc(showSlug)}"><div class="season-pick"><button type="button" class="season-pick-btn" aria-haspopup="listbox"><span class="season-pick-cur">${esc(title)}</span><svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><div class="season-pick-menu" role="listbox"><div class="season-pick-label">选择季</div>${seasons
      .map((s) => {
        const total = s.episode_count || 0;
        const sp = progressSeasons.find(
          (x) => Number(x.number) === Number(s.season_number),
        );
        const watchedN = sp ? Number(sp.completed) || 0 : 0;
        let meta = "";
        if (total > 0) meta = `${watchedN} / ${total} 集`;
        else if (watchedN > 0) meta = `已看 ${watchedN} 集`;
        return `<div class="season-pick-opt" data-season="${s.season_number}" data-ep-total="${total}" role="option" tabindex="0"><span class="season-pick-tick"></span><span class="season-pick-name">${esc(s.name || "第 " + s.season_number + " 季")}</span>${meta ? `<span class="season-pick-meta">${meta}</span>` : ""}</div>`;
      })
      .join("")}</div></div><button type="button" class="ep-quick-btn" aria-label="快速选集" title="快速选集"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>快速选集</span></button><div class="ep-quick-panel"></div><div class="ep-grid season-body"></div></div>`;
  }
  if (isMovie && !seasonsHtml && collection) {
    seasonsHtml = renderMovieCollectionHtml(collection, tmdb);
  } else if (
    isMovie &&
    !seasonsHtml &&
    deferExtras &&
    tmdb &&
    tmdb.belongs_to_collection &&
    tmdb.belongs_to_collection.id
  ) {
    seasonsHtml =
      `<section class="d-section collection-section collection-block" data-defer-parent="collection">` +
      `<h2 class="d-section-title">系列</h2>` +
      `<div class="season-body" data-defer-section="collection"><div class="pane-loading has-sk" style="padding:12px 0">${skeletonHtml(4, true)}</div></div>` +
      `</section>`;
  }

  const rootAttrs = ` data-tmdb-id="${esc(String((tmdb && tmdb.id) || ""))}" data-imdb-id="${esc(String(finalImdbId || ""))}" data-trakt-id="${esc(String(traktId || ""))}" data-douban-query="${esc(doubanQuery)}"`;
  return `<div class="detail-wrap"${rootAttrs}><div class="detail-hero">${backdrop ? `<img class="detail-bg" src="${tmdbProxyUrl(backdrop)}" alt="" fetchpriority="high" decoding="async">` : ""}<div class="detail-inner">${poster ? `<img class="detail-poster" src="${tmdbProxyUrl(poster)}" alt="" fetchpriority="high" decoding="async">` : `<div class="detail-poster detail-poster-ph">${isMovie ? "🎬" : "📺"}</div>`}<div class="detail-info"><h1 class="detail-title">${esc(title)}</h1>${tagline ? `<div class="detail-tagline">${esc(tagline)}</div>` : ""}<div class="detail-meta">${year ? `<span>${esc(year)}</span>` : ""}${runtimeStr ? `<span>${esc(runtimeStr)}</span>` : ""}</div>${ratingsSectionHtml}${genres ? `<div class="detail-genres">${esc(genres)}</div>` : ""}${overview ? `<p class="detail-overview" role="button" tabindex="0" title="点击展开/收起全文" onclick="this.classList.toggle('expanded')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.classList.toggle('expanded')}">${esc(overview)}</p>` : ""}${statusHtml}${actionsHtml}</div></div></div><div class="detail-body">${seasonsHtml}${castSectionHtml}${trailersSectionHtml}${recsSectionHtml}</div></div>`;
}
function renderSeasonEpisodes(
  seasonProgress,
  tmdbSeason,
  seasonNum,
  showSlug,
  traktEpisodes,
  tmdbShowId,
  watchedEpIds,
  fullProgress,
  showTraktId,
  unknownState = false,
) {
  if (
    !tmdbSeason ||
    !Array.isArray(tmdbSeason.episodes) ||
    !tmdbSeason.episodes.length
  )
    return '<div class="ep-empty">暂无剧集信息</div>';
  const watched = new Map();
  if (Array.isArray(seasonProgress && seasonProgress.episodes)) {
    for (const e of seasonProgress.episodes) {
      if (!e || e.number == null) continue;
      watched.set(Number(e.number), e);
    }
  }
  const traktMap = new Map();
  if (Array.isArray(traktEpisodes)) {
    for (const e of traktEpisodes) {
      if (!e || e.number == null) continue;
      traktMap.set(Number(e.number), e);
    }
  }
  const watchedIdSet =
    watchedEpIds instanceof Set
      ? watchedEpIds
      : watchedEpIds
        ? new Set([...watchedEpIds].map(Number))
        : null;
  const byShow =
    watchedIdSet && watchedIdSet.__byShow && typeof watchedIdSet.__byShow === "object"
      ? watchedIdSet.__byShow
      : null;
  const showKey =
    showTraktId != null && String(showTraktId) !== ""
      ? String(showTraktId)
      : null;
  const watchedNums = new Set();
  for (const [n, e] of watched) {
    if (
      e &&
      (e.completed === true ||
        e.completed === 1 ||
        e.completed === "true" ||
        (typeof e.completed === "number" && e.completed > 0) ||
        (typeof e.plays === "number" && e.plays > 0) ||
        e.last_watched_at)
    ) {
      watchedNums.add(Number(n));
    }
  }
  if (byShow && showKey && byShow[showKey]) {
    const seasonMap = byShow[showKey][String(Number(seasonNum))] || byShow[showKey][String(seasonNum)];
    if (seasonMap && typeof seasonMap === "object") {
      for (const k of Object.keys(seasonMap)) {
        const n = Number(k);
        if (Number.isFinite(n)) watchedNums.add(n);
      }
    }
  }
  const fmtAirDate = (d) => fmtAirDateGlobal(d) || (d ? String(d) : "");
  const unknownTip = unknownState
    ? `<div class="ep-unknown-tip">Trakt 限流中，已看标记暂时无法显示。列表和播放入口不受影响，记录也没有丢失，稍后重开本页即可。</div>`
    : "";
  return (
    unknownTip +
    tmdbSeason.episodes
      .map((ep) => {
      const num = ep.episode_number != null ? Number(ep.episode_number) : null;
      const w = num != null ? watched.get(num) : null;
      const traktEp = num != null ? traktMap.get(num) : null;
      const epId =
        (traktEp && traktEp.ids && traktEp.ids.trakt) ||
        (w && w.ids && w.ids.trakt) ||
        null;
      let isWatched = false;
      if (num != null && watchedNums.has(num)) isWatched = true;
      if (
        !isWatched &&
        epId != null &&
        watchedIdSet &&
        watchedIdSet.has(Number(epId))
      )
        isWatched = true;
      if (
        !isWatched &&
        num != null &&
        byShow &&
        showKey &&
        byShow[showKey]
      ) {
        const seasonMap =
          byShow[showKey][String(Number(seasonNum))] ||
          byShow[showKey][String(seasonNum)];
        if (seasonMap && (seasonMap[String(num)] || seasonMap[num]))
          isWatched = true;
      }
      const traktUrl = showSlug
        ? `https://trakt.tv/shows/${showSlug}/seasons/${seasonNum}/episodes/${num}`
        : "";
      const clickable = traktUrl ? " clickable" : "";
      const attrs = traktUrl
        ? ` data-trakt-url="${esc(traktUrl)}" role="link" tabindex="0" title="在 Trakt 中打开"`
        : "";
      const iconPlay = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" stroke="none"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z"/></svg>`;
      let playHtml = "";
      const sid = Number(tmdbShowId);
      if (Number.isFinite(sid) && sid > 0 && num != null) {
        const href = buildPlayHrefFromIds("show", sid, seasonNum, num, true);
        if (href) {
          playHtml = `<a class="poster-play ep-poster-play" href="${esc(href)}" rel="noopener" title="${esc(playLabel(false))}" aria-label="播放" onclick="event.stopPropagation()">${iconPlay}</a>`;
        }
      }
      const checkSvg = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>`;
      const checkAttrs = epId
        ? ` data-episode-id="${esc(String(epId))}" data-show-id="${showTraktId != null ? esc(String(showTraktId)) : ""}" data-season="${esc(String(seasonNum))}" data-number="${num != null ? esc(String(num)) : ""}"`
        : "";
      const checkHtml = unknownState
        ? `<span class="ep-check" title="Trakt 限流中，观看状态暂时无法同步">…</span>`
        : epId
          ? `<button class="ep-check${isWatched ? " watched" : ""}" type="button" aria-label="${isWatched ? "取消已看" : "标记已看"}" title="${isWatched ? "取消已看" : "标记已看"}"${checkAttrs}>${checkSvg}</button>`
          : `<span class="ep-check${isWatched ? " watched" : ""}" title="${isWatched ? "已看" : ""}">${checkSvg}</span>`;
      const still = ep.still_path
        ? tmdbProxyUrl(tmdbPoster(ep.still_path, "w342"))
        : null;
      const stillHtml = still
        ? `<img src="${esc(still)}" loading="lazy" decoding="async" alt="" onerror="this.onerror=null;var bg=document.querySelector('.detail-bg');if(bg&&bg.src)this.src=bg.src">`
        : `<div class="ep-still-ph" data-bg-fallback="1">📺</div>`;
      let title = (ep.name || "").trim();
      if (
        !title ||
        /^Episode\s*\d+$/i.test(title) ||
        /^第\s*\d+\s*集$/.test(title)
      ) {
        title = `第 ${num} 集`;
      }
      const air = fmtAirDate(ep.air_date);
      const metaParts = [];
      if (air) metaParts.push(`<span>${esc(air)}</span>`);
      let epRuntime = Number(ep && ep.runtime);
      if (!Number.isFinite(epRuntime) || epRuntime <= 0)
        epRuntime = Number(traktEp && traktEp.runtime);
      const runtimeHtml = Number.isFinite(epRuntime) && epRuntime > 0
        ? `<span class="ep-runtime">${Math.round(epRuntime)} 分钟</span>`
        : "";
      const metaHtml = metaParts.length
        ? `<div class="ep-card-meta">${metaParts.join('<span class="ep-dot">·</span>')}</div>`
        : "";
      const titleIsGeneric =
        !title ||
        /^第\s*\d+\s*集$/.test(title) ||
        /^Episode\s*\d+$/i.test(title);
      const titleHtml = titleIsGeneric
        ? `第 ${num} 集`
        : `<span class="ep-num">${num}.</span> ${esc(title)}`;
      return `<div class="ep-card${isWatched ? " watched" : ""}${clickable}"${num != null ? ` data-num="${esc(String(num))}"` : ""}${attrs}><div class="ep-card-still">${stillHtml}${runtimeHtml}${playHtml}${checkHtml}</div><div class="ep-card-title">${titleHtml}</div>${metaHtml}</div>`;
      })
      .join("")
  );
}
function emptyView(opts) {
  if (typeof opts === "string") opts = { text: opts };
  const text = opts.text || "";
  const sub = opts.sub || (opts.error ? "稍后重试即可恢复" : "");
  return `<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">${esc(text)}</div>${sub ? `<div class="cw-empty-sub">${esc(sub)}</div>` : ""}</div>`;
}
function emptyPaneHtml(text) {
  return emptyView({ text: text || "加载失败", sub: "稍后重试即可恢复", error: true });
}
function randomString(len) {
  const cs =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~",
    v = new Uint8Array(len);
  crypto.getRandomValues(v);
  let s = "";
  for (let i = 0; i < len; i++) s += cs[v[i] % cs.length];
  return s;
}
async function pkceChallenge(verifier) {
  const data = new TextEncoder().encode(verifier),
    digest = await crypto.subtle.digest("SHA-256", data);
  return b64urlEncode(String.fromCharCode(...new Uint8Array(digest)), true);
}
function b64urlEncode(str, isBinary) {
  let bytes;
  if (isBinary) {
    bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i) & 0xff;
  } else {
    bytes = new TextEncoder().encode(str);
  }
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_");
}
function b64urlDecode(str) {
  let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4;
  if (pad) b64 += "=".repeat(4 - pad);
  const bin = atob(b64),
    bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
function jsStr(s) {
  return JSON.stringify(String(s == null ? "" : s))
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
function pad(n) {
  return String(n == null ? 0 : n).padStart(2, "0");
}
function fmtRelative(iso) {
  if (!iso) return "";
  const d = new Date(iso),
    t = d.getTime();
  if (isNaN(t)) return "";
  const diff = Date.now() - t,
    min = Math.floor(diff / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return min + " 分钟前";
  const h = Math.floor(min / 60);
  if (h < 24) return h + " 小时前";
  const day = Math.floor(h / 24);
  if (day < 7) return day + " 天前";
  return d.toLocaleDateString("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
function html(body) {
  return new Response(body, {
    headers: {
      "Content-Type": CT_HTML,
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}
async function handleMore(request, env, ctx) {
  const url = new URL(request.url),
    type = url.searchParams.get("type"),
    page = Math.min(
      500,
      Math.max(1, parseInt(url.searchParams.get("page") || "2", 10) || 1),
    ),
    limitParam = parseInt(url.searchParams.get("limit") || "0");
  const A = await authed(request, env, ctx, { html: true, strict: true });
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  if (type === "history") {
    const data = await cachedJSON(
      env,
      ctx,
      CK.moreHistory(userKey, page),
      async () => {
        let r;
        try {
          for (let i = 0; i < 3; i++) {
            r = await fetchT(
              `${TRAKT_API}/users/me/history?limit=${PAGE_SIZE}&page=${page}&extended=full&images=poster`,
              { headers },
              9000,
            );
            if (r.status !== 429) break;
            await backoff(i, 1000, 500);
          }
        } catch (e) {
          return { __error: String(e) };
        }
        if (!r || !r.ok) return { __error: "HTTP " + ((r && r.status) || 502) };
        const items = await r.json();
        return {
          items: Array.isArray(items) ? items : [],
          pageCount:
            parseInt(r.headers.get("X-Pagination-Page-Count") || "1") || 1,
        };
      },
      { ttl: 300, missTtl: 60, swr: true, jitter: 120 },
    );
    if (!data || !Array.isArray(data.items))
      return new Response("", { status: 502 });
    const pageCount = data.pageCount || 1;
    await attachEntityPosters(
      data.items,
      env,
      ctx,
      CK.histImages(userKey),
      PAGE_SIZE,
    ).catch(() => {});
    await attachEpisodeZhTitles(data.items, env, ctx, PAGE_SIZE).catch(() => {});
    return authResp(
      auth,
      needsCookieUpdate,
      renderHistoryPage(data.items, env, false),
      {
        extra: {
          "X-Has-More": String(page < pageCount),
          "X-Page": String(page),
          "X-Page-Count": String(pageCount),
        },
      },
    );
  }
  if (type === "playback") {
    const limit = limitParam > 0 ? Math.min(limitParam, 40) : 20;
    function asHomePlaybackList(v, flt) {
      if (Array.isArray(v)) return v.length ? v : null;
      if (v && (Array.isArray(v.paused) || Array.isArray(v.upNext))) {
        const f = flt || {};
        const merged = mergeContinueLists(
          Array.isArray(v.paused) ? v.paused : [],
          Array.isArray(v.upNext) ? v.upNext : [],
          20,
          f.dropped || null,
          f.watched || null,
          f.hideMap || null,
          null,
          f.watchedMovies || null,
        );
        return merged && merged.length ? merged : null;
      }
      return null;
    }
    async function readHomePlaybackList() {
      let flt = null;
      try {
        const userState = await getUserStateBundle(headers, env, ctx, userKey);
        const hideMapRaw = userState && userState.hideMap;
        flt = {
          dropped: droppedStateToSet(userState),
          watched: watchedStateToSet(userState.watched),
          hideMap:
            hideMapRaw &&
            typeof hideMapRaw === "object" &&
            !Array.isArray(hideMapRaw)
              ? hideMapRaw
              : {},
          watchedMovies: await getWatchedMovieIds(
            headers,
            env,
            ctx,
            userKey,
          ).catch(() => null),
        };
      } catch {}
      const tryKeys = [CK.playback(userKey), CK.lastGood.playback(userKey)];
      for (const key of tryKeys) {
        if (env && env.TMDB_CACHE && !kvIsDown()) {
          const st = reqKvStat(ctx);
          try {
            const raw = await env.TMDB_CACHE.get(key, kvReadOpts(key, env));
            kvMarkUp();
            if (st) {
              st.read++;
              if (raw == null) st.miss++;
              else st.hit++;
            }
            if (raw && !raw.miss) {
              const hit = asHomePlaybackList(
                raw.data !== undefined ? raw.data : raw,
                flt,
              );
              if (hit) return hit;
            }
          } catch {}
        }
      }
      return null;
    }
    const data = await cachedJSON(
      env,
      ctx,
      CK.morePlayback(userKey, page, limit),
      async () => {
        let upNextItems = [];
        let pageCountInner = 0;
        let r;
        if (__nitroDownUntil > Date.now()) {
          upNextItems = [];
          r = null;
        } else {
          r = await fetchT(
            `${TRAKT_API}/sync/progress/up_next?extended=full&images=poster,screenshot,fanart&limit=${limit}&page=${page}`,
            { headers },
            12000,
          );
        }
        if (r && (r.status === 404 || r.status === 410)) {
          __nitroDownUntil = Date.now() + NITRO_DOWN_TTL_MS;
          upNextItems = [];
          r = null;
        } else if (r && r.status === 429) {
          consumeRetryAfter(r, userKey);
          return {
            __error: "HTTP 429",
            __cooling: traktRateLimitedRemaining(userKey),
          };
        } else if (!r || !r.ok) {
          return { __error: "HTTP " + ((r && r.status) || 502) };
        } else {
          try {
            upNextItems = await r.json();
          } catch {
            upNextItems = [];
          }
        }
        if (!Array.isArray(upNextItems)) upNextItems = [];
        pageCountInner = r
          ? parseInt(r.headers.get("X-Pagination-Page-Count") || "0") || 0
          : 0;
        let pausedItems = [];
        if (page === 1) {
          try {
            const pr = await fetchT(
              `${TRAKT_API}/sync/playback?extended=full`,
              { headers },
              9000,
            );
            if (pr && pr.ok) {
              const pj = await pr.json();
              if (Array.isArray(pj)) pausedItems = pj;
            }
          } catch {}
        }
        let items = upNextItems;
        if (page === 1) {
          const userState = await getUserStateBundle(
            headers,
            env,
            ctx,
            userKey,
          );
          const droppedSet = droppedStateToSet(userState);
          const watchedEpIds = watchedStateToSet(userState.watched);
          const watchedMovieIds = await getWatchedMovieIds(
            headers,
            env,
            ctx,
            userKey,
          ).catch(() => null);
          const hideMap =
            userState.hideMap &&
            typeof userState.hideMap === "object" &&
            !Array.isArray(userState.hideMap)
              ? userState.hideMap
              : {};
          items = mergeContinueLists(
            pausedItems,
            upNextItems,
            limit,
            droppedSet,
            watchedEpIds,
            hideMap,
            null,
            watchedMovieIds,
          );
          if (
            items &&
            items.__autoUnhide &&
            items.__autoUnhide.length &&
            hideMap
          ) {
            let changed = false;
            for (const sid of items.__autoUnhide) {
              const k = String(sid);
              if (hideMap[k]) {
                delete hideMap[k];
                changed = true;
              }
            }
            if (changed) putCwHideMap(env, ctx, userKey, hideMap);
          }
          if (items && items.__autoUndrop && items.__autoUndrop.length) {
            const toUndrop = items.__autoUndrop.slice();
            if (ctx && typeof ctx.waitUntil === "function") {
              ctx.waitUntil(
                undropShows(headers, env, ctx, userKey, toUndrop).catch(() => {}),
              );
            } else {
              undropShows(headers, env, ctx, userKey, toUndrop).catch(() => {});
            }
            for (const sid of toUndrop) droppedSet.delete(Number(sid));
          }
          items = filterContinueEntries(items, watchedEpIds);
          applyRewatchFlags(items, watchedEpIds);
        } else if (Array.isArray(items) && items.length) {
          try {
            const droppedSet = await getDroppedShowIds(
              headers,
              env,
              ctx,
              userKey,
            );
            if (droppedSet && droppedSet.size) {
              items = items.filter((entry) => {
                const id =
                  entry && entry.show && entry.show.ids && entry.show.ids.trakt;
                return id == null || !droppedSet.has(Number(id));
              });
            }
          } catch {}
        }
        return {
          items: Array.isArray(items) ? items : [],
          pageCount: pageCountInner,
        };
      },
      { ttl: 300, missTtl: 60, swr: true, jitter: 150 },
    );
    let list = data && Array.isArray(data.items) ? data.items : null;
    let pageCount = (data && data.pageCount) || 0;
    let fromFallback = false;
    if (page === 1) {
      const homeList = await readHomePlaybackList();
      if (homeList && homeList.length) {
        list = homeList.slice();
        pageCount = Math.max(pageCount, 1);
      }
    }
    if (!list) list = [];
    const hasMore = pageCount > 0 ? page < pageCount : list.length >= limit;
    await attachContinueStillsForPlayback(list, env, ctx, userKey, {
      maxFetch: limit,
    });
    const mode = (url.searchParams.get("mode") || "fragment").toLowerCase();
    const renderMode =
      mode === "grid" ? "grid" : mode === "hscroll" ? "hscroll" : "fragment";
    const bodyHtml = list.length
      ? renderContinueItems(list, renderMode)
      : "";
    const reallyHasMore = !!(hasMore && list.length > 0);
    return authResp(auth, needsCookieUpdate, bodyHtml || "", {
      extra: {
        "X-Has-More": String(reallyHasMore),
        "X-Page": String(page),
        "X-From-Fallback": String(!!fromFallback),
        "X-Item-Count": String(list.length),
      },
    });
  }
  if (type === "watchlist") {
    const sort = url.searchParams.get("sort") || "added",
      pageNum = Math.max(
        1,
        parseInt(url.searchParams.get("page") || "1", 10) || 1,
      ),
      merged = await getWatchlist(headers, sort, env, ctx, userKey),
      start = (pageNum - 1) * WATCHLIST_PAGE_SIZE,
      slice = Array.isArray(merged)
        ? merged.slice(start, start + WATCHLIST_PAGE_SIZE)
        : [],
      hasMore = Array.isArray(merged)
        ? start + WATCHLIST_PAGE_SIZE < merged.length
        : false;
    await attachWatchlistStills(slice, env, ctx, userKey, {
      maxFetch: WATCHLIST_PAGE_SIZE,
    });
    return authResp(auth, needsCookieUpdate, renderWatchlistItems(slice, env), {
      extra: {
        "X-Has-More": String(hasMore),
        "X-Page": String(pageNum),
        "X-Total": String(Array.isArray(merged) ? merged.length : 0),
      },
    });
  }
  return new Response("", { status: 400 });
}
async function handleProgress(request, env, ctx) {
  const url = new URL(request.url);
  const tab =
    ["ongoing", "completed", "ended", "dropped"].indexOf(
      url.searchParams.get("tab"),
    ) >= 0
      ? url.searchParams.get("tab")
      : "ongoing";
  const page = Math.min(
    500,
    Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1),
  );
  const limit = Math.min(60, Math.max(1, parseInt(url.searchParams.get("limit") || "24", 10) || 24));
  const force = url.searchParams.get("force") === "1";
  const A = await authed(request, env, ctx, { html: true, strict: true });
  if (!A.ok) return A.response;
  const { auth, headers, needsCookieUpdate, userKey } = A;
  const [shows, droppedSet] = await Promise.all([
    getWatchedShowsFull(headers, env, ctx, userKey, force),
    getDroppedShowIds(headers, env, ctx, userKey).catch(() => new Set()),
  ]);
  if (!shows) return authResp(auth, needsCookieUpdate, "", { extra: { "X-Error": "1" } });
  const records = [];
  for (const w of shows) {
    const show = w && w.show;
    if (!show || !show.ids || show.ids.trakt == null) continue;
    const tid = Number(show.ids.trakt);
    const dropped = !!(droppedSet && droppedSet.has(tid));
    let watched = 0;
    let airedFromEps = 0;
    const seasons = Array.isArray(w.seasons) ? w.seasons : [];
    for (const se of seasons) {
      if (!se) continue;
      if (Number.isFinite(+se.aired_episodes) && +se.aired_episodes > airedFromEps)
        airedFromEps = +se.aired_episodes;
      const eps = Array.isArray(se.episodes) ? se.episodes : [];
      for (const ep of eps) {
        if (ep && (ep.plays == null || Number(ep.plays) > 0)) watched++;
        const n = Number(ep && ep.number);
        if (Number.isFinite(n) && n > airedFromEps) airedFromEps = n;
      }
    }
    if (!(watched > 0) && Number.isFinite(+w.plays) && +w.plays > 0)
      watched = +w.plays;
    let aired = Number(show.aired_episodes) || 0;
    if (aired <= 0) aired = airedFromEps;
    const completed = aired > 0 && watched >= aired;
    const ended = calShowIsFinished(show, null);
    const inProgress = watched > 0 && !completed;
    records.push({
      w,
      show,
      tid,
      watched,
      aired,
      dropped,
      completed,
      ended,
      inProgress,
      last:
        w.last_watched_at ||
        w.last_updated_at ||
        (show && show.ids ? "" : ""),
    });
  }
  let picked = [];
  if (tab === "dropped") picked = records.filter((r) => r.dropped);
  else {
    const live = records.filter((r) => !r.dropped);
    if (tab === "completed") picked = live.filter((r) => r.completed);
    else if (tab === "ended") picked = live.filter((r) => r.ended);
    else picked = live.filter((r) => r.inProgress);
  }
  picked.sort((a, b) => String(b.last).localeCompare(String(a.last)));
  const total = picked.length;
  const start = (page - 1) * limit;
  const slice = picked.slice(start, start + limit);
  const mode = (url.searchParams.get("mode") || "fragment").toLowerCase();
  const cards = slice.map((r, i) => {
    const e = buildBaseItem({ type: "show", show: r.show });
    const aired = r.aired;
    const watched = r.watched;
    const pct = aired > 0 ? Math.min(100, Math.round((watched / aired) * 100)) : 0;
    const line1 =
      aired > 0
        ? `已看 ${watched}/${aired} 集`
        : watched > 0
          ? `已看 ${watched} 集`
          : "";
    let line2 = "";
    if (tab === "dropped") line2 = "已弃看";
    else if (r.ended) line2 = "已完结";
    else if (r.completed) line2 = "已看完";
    else if (aired > 0) line2 = `还剩 ${Math.max(0, aired - watched)} 集`;
    return mediaItem({
      poster: e.poster,
      tag: "剧集",
      tagClass: "episode",
      title: e.title,
      overview: "",
      line1: line1 || "\u00A0",
      line2: line2 || "\u00A0",
      pct: pct,
      delay: Math.min(i, 24) * 20,
      detailType: e.detailType,
      detailId: e.detailId,
      enrichKey: e.enrichKey,
      hasPoster: e.hasPoster,
    });
  });
  const html = cards.length
    ? cards.join("")
    : emptyView({
        text:
          tab === "dropped"
            ? "还没有弃看的剧"
            : tab === "ended"
              ? "还没有已完结的剧"
              : tab === "completed"
                ? "还没有看完的剧"
                : "没有正在追的剧",
        sub: "观看记录会自动归类到这里",
      });
  return authResp(auth, needsCookieUpdate, mode === "fragment" ? html : `<div class="grid">${html}</div>`, {
    extra: {
      "X-Total": String(total),
      "X-Has-More": String(start + limit < total),
      "X-Page": String(page),
    },
  });
}
function renderLoginPage(posters) {
  return pageShell(
    `<div class="login-wrap"><a class="login-brand" href="/" aria-label="MineTrakt"><img src="${LOGO_URL}" alt=""><span>MineTrakt</span></a><div class="login-bg"></div><div class="login-posters">${(() => {
  const ps = (posters || []).filter(Boolean);
  const COLS = 10, PER = 6;
  const cols = [];
  for (let i = 0; i < COLS; i++) {
    const col = [];
    for (let k = 0; k < PER; k++) col.push(ps.length ? ps[(i * PER + k) % ps.length] : "");
    cols.push(col);
  }
  return cols.map((col, ci) => {
    const grp = col.filter(Boolean).map(p => `<img class="login-poster" src="/img?u=${encodeURIComponent('https://image.tmdb.org/t/p/w500' + p)}" alt="" loading="lazy">`).join("");
    return `<div class="login-poster-col${ci % 2 ? " rev" : ""}" style="--dur:${(48 + ci * 8).toFixed(0)}s"><div class="grp">${grp}</div><div class="grp" aria-hidden="true">${grp}</div></div>`;
  }).join("");
})()}</div><div class="login-card"><h1 class="login-title">MineTrakt</h1><p class="login-sub">你的追剧助手</p><div id="login-area" class="login-area"><button type="button" class="btn-primary login-btn" id="login-btn" >使用 Trakt 登录</button></div><p class="login-hint">登录后同步观看进度、日历和记录</p></div></div><script>
function __esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

function __loginErrHtml(title, err){
  err=err||{};
  var msg=(err.error&&String(err.error))||'服务器暂时没有响应，请稍后再试';
  var hint=err.hint?String(err.hint):'';
  var code=err.code?String(err.code):'';
  var html='<div class="err-box"><p class="err-title">'+__esc(title)+'</p><p class="err">'+__esc(msg)+'</p>';
  if(hint)html+='<p class="hint">'+__esc(hint)+'</p>';
  if(code)html+='<p class="hint" style="opacity:.55">code: '+__esc(code)+'</p>';
  html+='</div><button class="btn-primary" onclick="startLogin()">重试</button>';
  return html;
}
async function startLogin(force){
  var area=document.getElementById('login-area');
  window.__loginGen=(window.__loginGen||0)+1;
  var gen=window.__loginGen;
  area.innerHTML='<div class="spinner"></div>';
  var r;
  var url='/auth/device'+(force?'?force=1':'');
  try{r=await fetch(url);}
  catch(e){
    if(gen!==window.__loginGen)return;
    area.innerHTML=__loginErrHtml('网络好像断了',{error:'连不上服务器，请检查网络后再试',code:'client_network'});
    return;
  }
  if(gen!==window.__loginGen)return;
  if(!r.ok){
    var err={};
    try{err=await r.json();}catch(e){err={};}
    if(gen!==window.__loginGen)return;
    if(r.status===429||err.rateLimited){
      var wait=Math.min(90,Math.max(5,Number(err.retryAfter)||15));
      var isCf=err.source==='cloudflare';
      var title=isCf?'被 Cloudflare 拦截了':'请求过于频繁';
      var tip=isCf?'授权接口被 Cloudflare 拦了一下，不是账号问题。':'Trakt 限流了。';
      area.innerHTML='<div class="err-box" style="background:rgba(255,184,77,.10);border-color:rgba(255,184,77,.28)"><p class="err-title" style="color:#ffb84d">'+title+'</p><p class="err" style="color:#ffd693">'+tip+'请 <span id="rl-count">'+wait+'</span> 秒后再试</p></div><button class="btn-primary" id="rl-btn" disabled style="opacity:.5;cursor:not-allowed">请稍候…</button><button class="btn-ghost" style="margin-top:10px;width:100%" onclick="startLogin(true)">强制重试</button>';
      var cnt=document.getElementById('rl-count'),btn=document.getElementById('rl-btn'),left=wait;
      var timer=setInterval(function(){
        if(gen!==window.__loginGen){clearInterval(timer);return;}
        left--;
        if(cnt)cnt.textContent=String(Math.max(0,left));
        if(left<=0){clearInterval(timer);if(btn){btn.disabled=false;btn.style.opacity='';btn.style.cursor='';btn.textContent='立即重试';btn.onclick=function(){startLogin();};}}
      },1000);
      return;
    }
    area.innerHTML=__loginErrHtml('没拿到验证码',err);
    return;
  }
  var d=await r.json();
  if(gen!==window.__loginGen)return;
  var activateUrl='https://trakt.tv/activate';
  area.innerHTML='<div class="device-flow">'
    +'<div class="steps">'
    +'<div class="step"><span class="n">1</span><span>打开 <a href="'+activateUrl+'" target="_blank" rel="noopener">trakt.tv/activate</a></span></div>'
    +'<div class="step"><span class="n">2</span><span>输入下方代码</span></div>'
    +'</div>'
    +'<div class="code-box">'+__esc(d.user_code)+'</div>'
    +'<button type="button" class="btn-ghost" id="refresh-code-btn" onclick="startLogin()" style="margin:4px 0 10px">换一个验证码</button>'
    +'<div class="step"><span class="n">3</span><span>在 Trakt 页面点击授权，这里会自动继续</span></div>'
    +'<p id="status" class="status" style="display:none"></p>'
    +'<details class="log-details" open><summary>调试日志</summary><div id="log" class="log-box"></div></details>'
    +'</div>';
  var logEl=document.getElementById('log');
  var waitRow=null,waitRender=null,waitDetail='',waitCls='';
  var waitFrom=Date.now();
  var interval=((d&&d.interval)||5)*1000;
  function p2(n){return (n<10?'0':'')+n;}
  function clock(){var t=new Date();return p2(t.getHours())+':'+p2(t.getMinutes())+':'+p2(t.getSeconds());}
  function waitedSec(){return Math.max(0,Math.round((Date.now()-waitFrom)/1000));}
  function logScroll(){if(!logEl)return;if(logEl.scrollHeight-logEl.scrollTop-logEl.clientHeight<24)logEl.scrollTop=logEl.scrollHeight;}
  function paintWait(){
    if(!waitRow)return;
    waitRow.className='log-row log-wait'+(waitCls?' '+waitCls:'');
    waitRow.title=waitDetail;
    waitRow.innerHTML='<span class="log-t">'+clock()+'</span><span class="log-m">'+(waitRender?waitRender():'')+'</span>';
    logScroll();
  }
  function logWait(render,detail,cls){
    if(!logEl)return;
    waitRender=(typeof render==='function')?render:function(){return String(render);};
    waitDetail=detail||'';
    waitCls=cls||'';
    if(!waitRow){waitRow=document.createElement('div');waitRow.className='log-row log-wait';logEl.appendChild(waitRow);}
    paintWait();
  }
  function logEvent(msg,cls,detail){
    if(!logEl)return;
    if(waitRow&&waitRow.parentNode){waitRow.parentNode.removeChild(waitRow);waitRow=null;waitRender=null;}
    var row=document.createElement('div');
    row.className='log-row'+(cls?' '+cls:'');
    if(detail)row.title=detail;
    row.innerHTML='<span class="log-t">'+clock()+'</span><span class="log-m">'+__esc(msg)+'</span>';
    logEl.appendChild(row);
    logScroll();
  }
  function setStatus(msg,kind){
    try{var st=document.getElementById('status');if(!st)return;st.textContent=msg;st.className='status '+(kind||'');st.style.display='';}catch(e){}
  }
  function pointToRefresh(){
    try{var rb=document.getElementById('refresh-code-btn');if(rb){rb.style.borderColor='rgba(224,85,96,.45)';rb.style.color='#ff8a8a';rb.focus();}}catch(e){}
  }
  logEvent('验证码已生成：'+d.user_code,'log-ok','user_code='+d.user_code);
  logWait(function(){return '等待你在 Trakt 页面完成授权…（已等待 '+waitedSec()+' 秒）';},'authorization_pending');
  var ticker=setInterval(function(){
    if(gen!==window.__loginGen){clearInterval(ticker);return;}
    paintWait();
  },1000);
  function stopTicker(){try{clearInterval(ticker);}catch(e){}}
  var tick=async function(){
    if(gen!==window.__loginGen){stopTicker();return;}
    var r2;
    try{
      r2=await fetch('/auth/poll',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:d.state})});
    }catch(e){
      if(gen!==window.__loginGen){stopTicker();return;}
      logWait(function(){return '网络断了一下，正在重试…（已等待 '+waitedSec()+' 秒）';},String(e),'log-warn');
      setTimeout(tick,interval);
      return;
    }
    if(gen!==window.__loginGen){stopTicker();return;}
    if(r2.status===200){
      stopTicker();
      logEvent('授权成功，正在进入首页…','log-ok','HTTP 200 · ok');
      setStatus('✓ 授权成功，正在进入…','success');
      setTimeout(function(){location.href='/home';},400);
      return;
    }
    var data={},text='';
    try{text=await r2.text();}catch(e){}
    try{data=JSON.parse(text)||{};}catch(e){data={};}
    var raw='HTTP '+r2.status+(data&&(data.status||data.message)?' · '+(data.status||data.message):'');
    if(r2.status===202){
      if(data.status==='slow_down'){
        interval+=2000;
        logWait(function(){return '还在等你授权…（Trakt 说我们问得太急，已自动放慢检查节奏 已等待 '+waitedSec()+' 秒）';},raw);
      }else{
        logWait(function(){return '等待你在 Trakt 页面完成授权…（已等待 '+waitedSec()+' 秒）';},raw);
      }
      setTimeout(tick,interval);
      return;
    }
    if(r2.status===403){
      stopTicker();
      logEvent('授权没有完成 —— 你在 Trakt 页面点了「拒绝授权」。点下面的「换一个验证码」再来一次','log-err',raw);
      setStatus(data.message||'你拒绝了授权，请换一个验证码重试','error');
      pointToRefresh();
      return;
    }
    if(r2.status===410){
      stopTicker();
      logEvent('验证码失效了 —— 等得太久（超过 10 分钟），点下面的「换一个验证码」重新开始','log-err',raw);
      setStatus(data.message||'验证码无效或已过期，请换一个重试','error');
      pointToRefresh();
      return;
    }
    if(r2.status===400){
      stopTicker();
      logEvent('这个验证码已经不能用了（可能刷新过页面），点下面的「换一个验证码」重新开始','log-err',raw);
      setStatus('验证码已失效，请换一个重试','error');
      pointToRefresh();
      return;
    }
    if(r2.status===429){
      var ra=Number(data.retryAfter);
      var ms=(isFinite(ra)&&ra>0)?Math.min(300,Math.max(5,ra))*1000:Math.max(interval,5000);
      var until=Date.now()+ms;
      logWait(function(){var s=Math.max(0,Math.ceil((until-Date.now())/1000));return 'Trakt 限流了，我们安静等 '+s+' 秒再自动重试…';},raw,'log-warn');
      setTimeout(tick,ms);
      return;
    }
    if(r2.status===502||r2.status===503||r2.status===504){
      var detail=String((data&&(data.detail||data.status||data.message))||'');
      var waiting=/pending|slow_down|authorization/i.test(detail);
      logWait(function(){
        if(waiting)return '等待你在 Trakt 页面完成授权…（已等待 '+waitedSec()+' 秒）';
        return '授权检查暂时没成功，正在重试…（已等待 '+waitedSec()+' 秒）';
      },raw,'log-warn');
      setTimeout(tick,Math.max(interval,3000));
      return;
    }
    logWait(function(){return '出了点小状况，正在自动重试…（已等待 '+waitedSec()+' 秒）';},raw,'log-warn');
    setTimeout(tick,interval);
  };
  setTimeout(tick,1000);
}
window.startLogin=startLogin;
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest?e.target.closest('#login-btn,.login-btn'):null;
  if(!b||b.dataset.busy==='1')return;
  e.preventDefault();
  b.dataset.busy='1';
  setTimeout(function(){try{b.dataset.busy='';}catch(e){}},800);
  try{startLogin();}catch(err){
    var area=document.getElementById('login-area');
    if(area)area.innerHTML='<div class="err-box"><p class="err-title">登录脚本出错</p><p class="err">'+String(err&&err.message||err)+'</p></div><button type="button" class="btn-primary" onclick="location.reload()">刷新重试</button>';
  }
});
<\/script><script>(function(){try{var msg=sessionStorage.getItem('mt:relogin');if(!msg)return;sessionStorage.removeItem('mt:relogin');var area=document.getElementById('login-area');if(!area)return;var p=document.createElement('p');p.className='err';p.style.cssText='margin-bottom:14px;text-align:center';p.textContent=msg;area.parentNode.insertBefore(p,area);}catch(e){}})<\/script>`,
  );
}
function commonHeadMeta() {
  return `<meta charset="utf-8">${THEME_BOOT_SCRIPT}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,maximum-scale=1,user-scalable=no"><meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate"><meta http-equiv="Pragma" content="no-cache"><meta name="color-scheme" content="dark light"><meta name="theme-color" content="${THEME_COLOR}"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="${APP_NAME}"><meta name="mobile-web-app-capable" content="yes"><meta name="format-detection" content="telephone=no"><title>${APP_NAME}</title><link rel="icon" href="${FAVICON_URL}" type="image/x-icon"><link rel="apple-touch-icon" href="${ICON_180}" sizes="180x180"><link rel="apple-touch-icon" href="${ICON_192}" sizes="192x192"><link rel="apple-touch-icon" href="${ICON_512}" sizes="512x512"><link rel="manifest" href="${MANIFEST_URL}">`;
}
function pageHeadEarly() {
  return `<!DOCTYPE html><html lang="zh-CN"><head>${commonHeadMeta()}<link rel="preload" as="script" href="/app.js?v=${appJsVer()}" fetchpriority="high"><link rel="preload" href="/app.css?v=${APP_CSS_VERSION}" as="style" fetchpriority="high"><link rel="stylesheet" href="/app.css?v=${APP_CSS_VERSION}"><style>${splashCriticalCss()}</style><style>${INLINE_CRITICAL_CSS}</style></head><body style="margin:0;min-height:100vh;min-height:100dvh">`;
}
function pageTail() {
  const ver = appJsVer();
  return `<script>(function(){function __pdHardHide(){try{var s=document.getElementById('splash');if(!s||!s.parentNode)return;s.classList.add('hide');setTimeout(function(){try{if(s&&s.parentNode)s.parentNode.removeChild(s);}catch(e){}},220);}catch(e){}}var t0=0;try{t0=window.__splashT0||0;}catch(e){}var wait=t0?Math.max(0,420-(Date.now()-t0)):420;setTimeout(function(){try{if(window.__hideSplash&&!window.__splashHidden){window.__hideSplash();return;}}catch(e){}__pdHardHide();},wait);setTimeout(__pdHardHide,3200);})();<\/script><script>(function(){
  var APP_V='${ver}';
  if(!('serviceWorker' in navigator))return;
  if(window.__swRegistered)return;window.__swRegistered=true;
  function regSW(){navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(function(r){try{r.update();}catch(e){}}).catch(function(){});}
  if(window.requestIdleCallback){window.requestIdleCallback(regSW,{timeout:800});}else{setTimeout(regSW,0);}
  var checking=false,lastCheck=0,lastInteract=0;
  ['pointerdown','touchstart','keydown'].forEach(function(ev){
    try{document.addEventListener(ev,function(){lastInteract=Date.now();},{capture:true,passive:true});}catch(e){}
  });
  function checkVersion(){
    var now=Date.now();
    if(checking||now-lastInteract<2000||now-lastCheck<30000)return;
    checking=true;lastCheck=now;
    fetch('/api/app-version',{cache:'no-store',credentials:'same-origin'})
      .then(function(r){if(!r.ok)throw 0;return r.json();})
      .then(function(d){
        checking=false;
        if(d&&d.js&&d.js!==APP_V){
          try{navigator.serviceWorker.getRegistration().then(function(reg){if(reg)reg.update();}).catch(function(){});}catch(e){}
          try{
            if(sessionStorage.getItem('mt:verReload')!==d.js){
              sessionStorage.setItem('mt:verReload',d.js);
              var p=(window.caches&&caches.keys)?caches.keys().then(function(keys){
                return Promise.all(keys.map(function(k){
                  return (k.indexOf('trakt-static-')===0||k.indexOf('trakt-nav-')===0)?caches.delete(k):Promise.resolve();
                }));
              }).catch(function(){}):Promise.resolve();
              p.then(function(){try{location.reload();}catch(e){}});
            }
          }catch(e){}
        }
      })
      .catch(function(){checking=false;});
  }
  try{setTimeout(function(){checkVersion();},1500);}catch(e){}
  window.addEventListener('pageshow',function(e){if(e.persisted)checkVersion();});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')checkVersion();});
})();<\/script><script>(function(){
  var PEND=false,TMR=null;
  function schedule(){
    if(PEND)return;PEND=true;
    if(TMR)clearTimeout(TMR);
    TMR=setTimeout(scan,140);
  }
  function scan(){
    PEND=false;
    var list;
    try{list=document.querySelectorAll('.cw-watching:not([data-cw-mq])');}catch(e){return;}
    if(!list.length)return;
    for(var i=0;i<list.length;i++){
      var el=list[i];
      var sp=el.firstElementChild;
      if(!sp)continue;
      var box=sp.clientWidth;
      if(!box)continue;
      el.setAttribute('data-cw-mq','1');
      var w=sp.scrollWidth||0;
      if(w<=box)continue;
      var sh=Math.round(box-w);
      if(sh>=0)continue;
      var dur=Math.abs(sh)/16;
      if(dur<6)dur=6;
      if(dur>18)dur=18;
      el.style.setProperty('--cw-mq-shift',sh+'px');
      el.style.setProperty('--cw-mq-dur',dur.toFixed(1)+'s');
      el.classList.add('is-marquee');
    }
  }
  function resetAll(){
    var list=document.querySelectorAll('.cw-watching[data-cw-mq]');
    for(var i=0;i<list.length;i++){
      var el=list[i];
      el.classList.remove('is-marquee');
      el.removeAttribute('data-cw-mq');
      el.style.removeProperty('--cw-mq-shift');
      el.style.removeProperty('--cw-mq-dur');
    }
    schedule();
  }
  window.__cwMqScan=scan;
  window.__cwMqReset=resetAll;
  function init(){
    scan();
    try{
      var mo=new MutationObserver(function(){schedule();});
      mo.observe(document.body,{childList:true,subtree:true});
    }catch(e){}
    var rt=null;
    window.addEventListener('resize',function(){if(rt)clearTimeout(rt);rt=setTimeout(resetAll,240);},{passive:true});
    window.addEventListener('orientationchange',function(){setTimeout(resetAll,360);},{passive:true});
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')schedule();});
    document.addEventListener('click',function(e){
      var t=e.target;
      try{if(t&&t.closest&&t.closest('.tab,[data-tab]'))setTimeout(resetAll,300);}catch(err){}
    },true);
  }
  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}
})();<\/script></body></html>`;
}
function pageShell(body) {
  return pageHeadEarly() + body + pageTail();
}
function splashCriticalCss() {
  return `html,body{background:var(--bg-solid,#000);color:var(--text,#eef1f7);margin:0;padding:0;min-height:100%;min-height:100dvh;overscroll-behavior:none}
*{box-sizing:border-box}
html{touch-action:manipulation}
html[data-skip-splash] .splash{display:none!important;animation:none!important;opacity:0!important}.splash{position:fixed;inset:0;top:0;left:0;right:0;bottom:0;width:100%;height:100%;min-height:100dvh;min-height:-webkit-fill-available;box-sizing:border-box;z-index:99999;pointer-events:none;display:flex;align-items:center;justify-content:center;overflow:hidden;transition:opacity .18s ease;background:#050508;}.splash .si{display:flex;flex-direction:column;align-items:center;gap:12px}.splash .mk{width:72px;height:72px;border-radius:18px;background:#1a1028;display:flex;align-items:center;justify-content:center}.splash .sn{font:800 1.15rem -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;color:#eee}.splash .sb{width:96px;height:3px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}.splash .sf{width:40%;height:100%;background:#a78bfa;animation:b .9s linear infinite}@keyframes b{to{transform:translateX(250%)}}.splash-glow{position:absolute;left:50%;top:44%;width:420px;height:420px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,var(--launch-glow,rgba(124,58,237,.22)) 0%,rgba(124,58,237,0) 62%);filter:blur(6px);animation:splashGlowPulse 3.2s ease-in-out infinite}@keyframes splashGlowPulse{0%,100%{opacity:.55;transform:translate(-50%,-50%) scale(.92)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}}
.splash.hide{opacity:0;pointer-events:none;animation:none}
@keyframes splashAutoHide{to{opacity:0;visibility:hidden;pointer-events:none}}
.splash.splash-persist{animation:none!important;opacity:1;visibility:visible;pointer-events:none}
.splash-logo img,.splash-logo svg{width:96px;height:96px;display:block;filter:drop-shadow(0 0 22px rgba(139,124,246,.55));animation:splashLogoIn .42s cubic-bezier(.22,1.1,.36,1) both,splashLogoBreath 2.6s ease-in-out .42s infinite}@keyframes splashLogoIn{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:scale(1)}}@keyframes splashLogoBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}
.splash-bar{width:132px;height:3px;border-radius:3px;background:var(--bar-track,rgba(255,255,255,.10));overflow:hidden}
.splash-bar-fill{width:40%;height:100%;border-radius:3px;background:var(--splash-bar-fill,linear-gradient(90deg,#7d9dd4,#a78bfa));animation:splashBar 1.1s ease-in-out infinite}
@keyframes splashBar{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}
.splash-inner{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:16px}
.splash-name{color:var(--splash-name-b,#a8b2c4);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;font-size:1.25rem;font-weight:800}
.spinner{width:28px;height:28px;border:3px solid var(--spinner-track,#212735);border-top-color:var(--spinner-active,#7d9dd4);border-radius:50%;animation:spin .8s linear infinite;margin:4px auto}
@keyframes spin{to{transform:rotate(360deg)}}
.container{max-width:none;width:100%;margin:0 auto;padding:0 16px calc(64px + env(safe-area-inset-bottom,0px))}
.hero{display:flex;justify-content:space-between;align-items:center;padding:calc(6px + env(safe-area-inset-top)) 0 4px;gap:8px}
.hero-left{display:flex;align-items:center;gap:12px;min-width:0}
.hero-avatar{width:48px;height:48px;border-radius:50%;overflow:hidden;flex-shrink:0;background:var(--surface-2,#16161a);border:2px solid var(--avatar-ring,rgba(167,139,250,.45));pointer-events:none;cursor:default}
.hero-avatar-col{display:flex;flex-direction:column;align-items:center;gap:4px;flex-shrink:0}.hero-avatar-col .updated-times{align-items:center;text-align:center;max-width:88px}.hero-avatar-col .updated-at{font-size:.62rem;line-height:1.25;white-space:nowrap}
.hero-name{font-size:1.3rem;font-weight:800;color:var(--text,#f4f4f5);margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.updated-times{display:flex;flex-direction:column;gap:1px;min-height:0}.updated-at{font-size:.72rem;color:var(--text-mute,#71717a);margin:0;line-height:1.35}
.tabs{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;align-items:stretch;justify-content:space-around;gap:0;margin:0;padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px));background:var(--sticky-bg,rgba(12,12,16,.92));border-top:1px solid var(--sticky-border,rgba(255,255,255,.08))}
.tab{flex:1;min-width:0;background:transparent;border:none;color:var(--text-dim,#a1a1aa);padding:6px 2px 4px;border-radius:12px;font-size:.62rem;font-weight:600;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:48px}
.tab.active{background:transparent;color:var(--tab-active-fg,#fff)}
.pane{display:none}.pane.active{display:block}
.home-section{margin-bottom:14px}
.home-section-title{font-size:.95rem;font-weight:700;color:var(--text,#f4f4f5);margin:0 0 8px;display:flex;align-items:center;gap:8px}.home-section-title::before{content:'';width:3px;height:14px;background:linear-gradient(180deg,#a78bfa,#7c3aed);border-radius:2px}
.h-scroll{display:flex;align-items:flex-start;gap:12px;overflow-x:auto;padding:4px 0 8px;-webkit-overflow-scrolling:touch}
.pane-loading{padding:40px 20px;text-align:center}
.btn-action{display:inline-flex;align-items:center;gap:6px;background:var(--hover-bg,rgba(255,255,255,.04));color:var(--text-dim,#a1a1aa);border:1px solid var(--border,rgba(255,255,255,.08));padding:8px 12px;border-radius:10px;font-size:.8rem}
.btn-action.is-on{color:var(--accent,#a78bfa);border-color:var(--accent,#a78bfa);background:rgba(167,139,250,.10)}
#btn-autosync.is-on{border-width:2px;box-shadow:0 0 0 1px rgba(167,139,250,.35),0 0 12px rgba(167,139,250,.25);background:rgba(167,139,250,.16)}
.btn-action.loading{opacity:.55;pointer-events:none}
`;
}
function getBootstrapScript() {
  return `(function(){try{var __sT=null;window.addEventListener('scroll',function(){var d=document.documentElement;d.classList.add('scrolling');if(__sT)clearTimeout(__sT);__sT=setTimeout(function(){d.classList.remove('scrolling');__sT=null;},120);},{passive:true});}catch(e){}})();(function(){var __CFG=window.__HOME_CONFIG__||{};if(!__CFG.loggedIn)return;window.__HOME_CONFIG__=null;if(__CFG.initialDetail)window.__initialDetail=__CFG.initialDetail;if(!window.__splashT0)window.__splashT0=Date.now();window.__splashHidden=false;window.__hideSplash=function(force){try{var el=document.getElementById('splash');if(!el)return;if(window.__splashHidden&&!force)return;window.__splashHidden=true;if(window.__splashTimer){clearTimeout(window.__splashTimer);window.__splashTimer=null;}var wait=force?0:Math.max(0,420-(Date.now()-(window.__splashT0||Date.now())));window.__splashTimer=setTimeout(function(){try{el.classList.add('hide');setTimeout(function(){try{if(el&&el.parentNode)el.parentNode.removeChild(el);}catch(e){}},140);}catch(e){}},wait);}catch(e){}};setTimeout(function(){if(window.__hideSplash)window.__hideSplash();},80);(function(){var done=false;function early(){if(done)return;done=true;try{if(window.__hideSplash)window.__hideSplash(true);}catch(e){}}document.addEventListener('pointerdown',early,{capture:true,passive:true});document.addEventListener('touchstart',early,{capture:true,passive:true});})();function lsGet(k){try{var v=localStorage.getItem(k);if(!v)return null;var o=JSON.parse(v);if(o&&o._exp&&o._exp<Date.now()){try{localStorage.removeItem(k);}catch(e){}return null;}return o&&o.data?o.data:null;}catch(e){return null;}}function lsSet(k,d,ttlSec){try{localStorage.setItem(k,JSON.stringify({data:d,_exp:Date.now()+ttlSec*1000}));}catch(e){try{localStorage.removeItem(k);}catch(e2){}}}window.__lsGet=lsGet;window.__lsSet=lsSet;try{(function(){var now=Date.now(),rm=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(!k||k.indexOf('mt:sum:')!==0)continue;try{var o=JSON.parse(localStorage.getItem(k)||'null');if(o&&o._exp&&o._exp<now)rm.push(k);}catch(e){rm.push(k);}}for(var j=0;j<rm.length;j++){try{localStorage.removeItem(rm[j]);}catch(e){}}})();}catch(e){}var MT_PB_SNAP_TTL=86400;function setHTML(sel,html){var el=typeof sel==='string'?document.querySelector(sel):sel;if(!el)return;var sx=0,sy=0;try{var sc=el.querySelector?el.querySelector('.h-scroll,.trending-scroll,.cal-days-row,.cal-strip'):null;if(sc){sx=sc.scrollLeft;sy=sc.scrollTop;}}catch(e){}el.innerHTML=html||'';if(sx||sy){try{var s2=el.querySelector?el.querySelector('.h-scroll,.trending-scroll,.cal-days-row,.cal-strip'):null;if(s2){s2.scrollLeft=sx;s2.scrollTop=sy;}}catch(e){}}}window.__setHTML=setHTML;function applyAvatar(url,alts){if(!url)return;var av=document.getElementById('hero-avatar');if(!av)return;var list=[url];if(alts&&alts.length){for(var a=0;a<alts.length;a++){if(alts[a]&&alts[a]!==url)list.push(alts[a]);}}list.push('/avatar?u='+encodeURIComponent(url));var i=0;function next(){if(i>=list.length){av.innerHTML='<span class="hero-avatar-ph"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.6" r="3.5"/><path d="M4.8 20c1.1-4.1 3.9-6.1 7.2-6.1s6.1 2 7.2 6.1"/></svg></span>';return;}var src=list[i++];var img=document.createElement('img');img.onerror=next;img.alt='';img.width=56;img.height=56;img.decoding='async';img.setAttribute('referrerpolicy','no-referrer');img.src=src;av.innerHTML='';av.appendChild(img);}next();}
function __fmtFull(ts){
  var d=new Date(ts);if(isNaN(d.getTime()))return'';
  var p=function(n){return(n<10?'0':'')+n;};
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());
}
function __fmtShort(ts){
  var d=new Date(ts);
  if(isNaN(d.getTime()))return'';
  var p=function(n){return(n<10?'0':'')+n;};
  var now=new Date();
  var diff=now.getTime()-d.getTime();
  if(diff<60000) return '刚刚';
  if(diff<3600000) return Math.floor(diff/60000)+'分钟前';
  var hrs=Math.floor(diff/3600000);
  if(hrs<24) return hrs+'小时前';
  var days=Math.floor(hrs/24);
  if(days<7) return days+'天前';
  if(d.getFullYear()===now.getFullYear()){
    return (d.getMonth()+1)+'月'+d.getDate()+'日';
  }
  return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
}
window.__mtSyncAt = window.__mtSyncAt || null;
function __rememberCwTimes(d){
  if(!d)return;
  var ts = d.lastSyncAt || d.continueUpdatedAt || d.pauseUpdatedAt || d.userUpdatedAt;
  if(ts && isFinite(ts) && ts>0){
    var __n=Number(ts);
    if(window.__mtSyncAt && __n<window.__mtSyncAt)return;
    window.__mtSyncAt = __n;
    try{var payload={ts:window.__mtSyncAt, _exp:Date.now()+86400e3*30};localStorage.setItem('mt:syncAtV2', JSON.stringify(payload));}catch(e){}
  }
}
function __loadCwTimesFromLs(){
  try{var v=localStorage.getItem('mt:syncAtV2');if(v){var o=JSON.parse(v);if(o&&!(o._exp&&o._exp<Date.now())&&o.ts&&isFinite(Number(o.ts)))window.__mtSyncAt=Number(o.ts);}}catch(e){}
  try{localStorage.removeItem('mt:syncAt');}catch(e){}
}
__loadCwTimesFromLs();
function __setUpdatedAt(source,ageSec,dataTs){
  var el=document.getElementById('updated-at');
  if(!el)return;
  var best=null;
  if(dataTs!=null && isFinite(Number(dataTs)) && Number(dataTs)>0){
    best=Number(dataTs);
  } else if(window.__mtSyncAt){
    best=window.__mtSyncAt;
  }
  if(best===null){
    el.textContent='同步中';
    el.title='正在获取同步时间';
    el.classList.remove('flash','src-live');
    el.classList.add('src-cache');
    return;
  }
  var __prev=Number(window.__lastDataUpdateAt||0);
  if(__prev>0 && best<__prev && (Date.now()-__prev)<2592000000){ best=__prev; }
  window.__lastDataUpdateAt=best;
  if(!window.__mtSyncAt || best>window.__mtSyncAt) window.__mtSyncAt=best;
  var same=source==='nochange';
  el.textContent=__fmtShort(best);
  el.title=(same?'已是最新，无需更新。最后同步：':'进度已同步。最后同步时间：')+__fmtFull(best);
  el.classList.remove('flash','src-live','src-cache');
  void el.offsetWidth;
  el.classList.add('flash');
  if(source==='cache'||same) el.classList.add('src-cache');
  else el.classList.add('src-live');
}
document.addEventListener('click',function(e){
  var tab=e.target.closest('.cal-week-tab');
  if(tab){
    var week=tab.dataset.week;
    document.querySelectorAll('.cal-week-tab').forEach(function(x){x.classList.toggle('is-on',x===tab);});
    document.querySelectorAll('.cal-week-panel').forEach(function(p){p.classList.toggle('is-on',p.dataset.week===week);});
    if(week==='this'&&window.scrollCalendarToToday)window.scrollCalendarToToday({force:true});
    return;
  }
  var dayBtn=e.target.closest('.cal-strip-day');
  if(!dayBtn)return;
  var panel=dayBtn.closest('.cal-week-panel');
  if(!panel)return;
  panel.querySelectorAll('.cal-strip-day').forEach(function(x){x.classList.toggle('is-on',x===dayBtn);});
  var col=panel.querySelector('.cal-day-col[data-day="'+dayBtn.dataset.day+'"]');
  if(!col)return;
  __calScrollColIntoView(col,{force:true,align:'start'});
});
function applyPlayback(d,isCache){
  if(!d)return;
  if(d.playbackHScrollHtml){var __pbSame=window.__lastPbHtml===d.playbackHScrollHtml;window.__lastPbHtml=d.playbackHScrollHtml;if(!__pbSame){setHTML('#playback-hscroll',d.playbackHScrollHtml);try{var __ph=document.getElementById('playback-hscroll');if(__ph){var __pi=__ph.querySelectorAll('img[loading="lazy"]');for(var __k=0;__k<Math.min(3,__pi.length);__k++){__pi[__k].loading='eager';__pi[__k].setAttribute('fetchpriority','high');}}}catch(e){}}}
  else{setHTML('#playback-hscroll','<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">暂无继续观看</div><div class="cw-empty-sub">开始观看后，进度会显示在这里</div></div>');}
  try{__rememberCwTimes(d);}catch(e){}
  var src=isCache?'cache':(d.playbackSource||'');
  var age=null;
  var dataTs = d.lastSyncAt || d.continueUpdatedAt || d.pauseUpdatedAt || d.userUpdatedAt || d._dataTs;
  if(dataTs) {
    try{d._dataTs=Number(dataTs);}catch(e){}
    age=Math.max(0,Math.round((Date.now()-Number(dataTs))/1000));
  } else if(d.playbackDataTs){
    try{d._dataTs=Number(d.playbackDataTs);}catch(e){}
    age=Math.max(0,Math.round((Date.now()-Number(d.playbackDataTs))/1000));
  } else if(typeof d.playbackAgeSec==='number'&&isFinite(d.playbackAgeSec)){
    age=Math.max(0,d.playbackAgeSec);
    try{d._dataTs=Date.now()-age*1000;}catch(e){}
  }
  if(isCache){
    __setUpdatedAt('cache',age,dataTs);
  } else if(window.__manualRefreshPending){
    __setUpdatedAt('manual',age,dataTs);
    window.__manualRefreshPending=false;
  } else if(d.activityUnchanged===true){
    __setUpdatedAt('nochange',age,dataTs);
  } else {
    __setUpdatedAt(src||'live',age,dataTs);
  }
  if(window.__scheduleEnrich)window.__scheduleEnrich();
}
window.__applyPlayback=applyPlayback;
try{
  if(window.__mtSyncAt) __setUpdatedAt('boot',null,window.__mtSyncAt);
  else __setUpdatedAt('boot');
}catch(e){}
function applyMeta(d,isCache){if(!d)return;var n=document.getElementById('hero-name');if(n&&d.name){var next=String(d.name).trim();var cur=(n.textContent||'').trim();if(next&&!(next==='我'&&cur&&cur!=='…'&&cur!=='我')){n.textContent=next;}}if(d.avatar)applyAvatar(d.avatar,d.avatarAlt);if(!isCache&&d.name&&String(d.name).trim()&&String(d.name).trim()!=='我'){try{lsSet('mt:meta',{name:d.name,avatar:d.avatar,avatarAlt:d.avatarAlt},604800);}catch(e){}}}window.__applyMeta=applyMeta;var __homeDataLoading=false;
function __fetchWithTimeout(url,opts,ms){
  var ctrl=(typeof AbortController!=='undefined')?new AbortController():null;
  var timer=null;
  if(ctrl){timer=setTimeout(function(){try{ctrl.abort();}catch(e){}},ms||30000);opts=opts||{};opts.signal=ctrl.signal;}
  return fetch(url,opts).then(function(r){if(timer)clearTimeout(timer);return r;},function(e){if(timer)clearTimeout(timer);throw e;});
}
var __loadedParts={};var __partInflight={};var __partDebounceAt={};var PART_DEBOUNCE_MS=8000;
function fetchPart(part,force,live){
  force=!!force;live=!!live;
  if(!force&&!live){
    if(__partInflight[part])return __partInflight[part];
    if(__loadedParts[part]&&__partDebounceAt[part]&&Date.now()-__partDebounceAt[part]<PART_DEBOUNCE_MS){
      return Promise.resolve(__loadedParts[part]);
    }
  }
  var __cacheMode=(force||live||part==='playback'||part==='history')?'no-store':'default';var p=__fetchWithTimeout('/api/home-data?part='+encodeURIComponent(part)+(force?'&force=1':'')+(live?'&live=1':''),{credentials:'same-origin',cache:__cacheMode},30000).then(function(r){if(r.status===401){return r.json().catch(function(){return{};}).then(function(d){var msg=(d&&d.error)||'登录已失效，请重新登录';try{sessionStorage.setItem('mt:relogin',msg);}catch(e){}if(window.__toast)window.__toast(msg,{type:'warn',duration:2200});setTimeout(function(){location.href='/login';},1000);return null;});}if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(d){if(!d)return null;if(d.login){location.href='/login';return null;}if(d&&!d.__error){__loadedParts[part]=d;__partDebounceAt[part]=Date.now();}return d;});
  if(!force&&!live){
    __partInflight[part]=p.finally(function(){try{delete __partInflight[part];}catch(e){}});
    return __partInflight[part];
  }
  return p;
}
window.__fetchPart=fetchPart;function loadPartOnce(part){if(__loadedParts[part])return Promise.resolve(__loadedParts[part]);return fetchPart(part).then(function(d){__loadedParts[part]=d;return d;});}window.__loadPartOnce=loadPartOnce;window.__loadedParts=__loadedParts;function loadHomeData(opts){
  opts=opts||{};
  var silent=!!opts.silent;
  if(__homeDataLoading&&!silent)return;
  __homeDataLoading=true;
  __lastRefreshAt=Date.now();
  var bootState='loading';
  function setBootState(s){bootState=s;try{window.__homeBootState=s;}catch(e){}}
  function finishSplash(){if(!silent&&window.__hideSplash)window.__hideSplash();}
  function showPlaybackError(){
    setBootState('error');
    if(silent)return;
    setHTML('#playback-hscroll','<div class="empty"><p>暂时无法从 Trakt 拉取数据<br><span style="font-size:.82rem;opacity:.75">可能是官方限流或网络异常，请过几分钟再试</span></p><p style="margin-top:12px"><button class="btn-ghost" onclick="location.reload()">重试</button></p></div>');
    finishSplash();
  }
  function onPlayback(d,from){
    if(!d)return;
    var isCache=from==='cache';
    setBootState(isCache?'cache':(from==='live'?'live':from||'live'));
    applyPlayback(d,isCache);
    if(!isCache){
      try{lsSet('mt:pb6',d,MT_PB_SNAP_TTL);}catch(e){}
      if(!silent&&window.__initialDetail){
        var s=window.__initialDetail,idx=s.indexOf('/');
        if(idx>0&&window.openDetail)openDetail(s.slice(0,idx),s.slice(idx+1),false);
        window.__initialDetail=null;
      }
    }
    finishSplash();
  }
  setBootState('loading');
  if(!silent){
    var cachedPb=lsGet('mt:pb6');
    if(cachedPb){try{onPlayback(cachedPb,'cache');}catch(e){}}
    else if(window.__earlyPbApplied)finishSplash();
  }
  function fetchLive(){
    return fetchPart('playback',false,true).then(function(x){onPlayback(x,'live');return x;});
  }
  var pPlayback;
  if(!silent&&window.__primaryBootP){
    pPlayback=window.__primaryBootP.then(function(d){
      window.__primaryBootP=null;
      if(d){
        onPlayback(d,d.playbackSource==='cache'?'cache':'live');
        if(d.playbackSource!=='live')setTimeout(function(){
          if(window.__forceRefreshing||window.__silentRefreshing)return;
          fetchLive().catch(function(){});
        },2500);
        return d;
      }
      return fetchLive();
    }).catch(function(){return fetchLive();});
  }else{
    pPlayback=fetchLive();
  }
  pPlayback=pPlayback.catch(function(){showPlaybackError();});
  Promise.resolve(pPlayback).then(function(){
    __homeDataLoading=false;
    if(!silent){
      var cachedMeta=lsGet('mt:meta');
      if(cachedMeta)setTimeout(function(){try{applyMeta(cachedMeta,true);}catch(e){}},0);
    }
    var runMeta=function(){
      var boot=window.__metaBootP;window.__metaBootP=null;
      var fallback=function(){fetchPart('meta').then(function(d){applyMeta(d,false);}).catch(function(){});};
      if(boot){boot.then(function(d){if(d&&!d.login&&!d.__error)applyMeta(d,false);else fallback();}).catch(fallback);}
      else fallback();
    };
    if(window.requestIdleCallback)requestIdleCallback(runMeta,{timeout:1500});
    else setTimeout(runMeta,200);
  });
}var __lastUserAct=Date.now(),__lastBoardReload=Date.now();['scroll','click','touchstart','keydown'].forEach(function(t){window.addEventListener(t,function(){__lastUserAct=Date.now();},{passive:true});});var __noChangeToastAt=0;
function __onNoChange(reason){
  try{__setUpdatedAt('nochange');}catch(e){}
  if(reason!=='visible')return;
  if(Date.now()-__noChangeToastAt<300000)return;
  __noChangeToastAt=Date.now();
  __toastOnce('nochange','已是最新，暂无更新',{type:'info',duration:2000});
}
function silentRefresh(reason){if(document.hidden)return;var __m=document.getElementById('modal');if(__m&&__m.classList.contains('open'))return;if(window.__forceRefreshing||window.__homeDataLoading)return;if(window.__silentRefreshing)return;
if(reason==='visible'&&Date.now()-(__lastRefreshAt||0)<180*1000)return;
window.__silentRefreshing=true;__lastRefreshAt=Date.now();if(window.__curPane==='me'&&window.__loadMeStats){try{window.__loadMeStats();window.__loadMeLists();}catch(e){}}function __applySilent(d,fromRetry){if(!d)return false;if(d.activityUnchanged===false){if(window.__fetchPartForTab&&!window.__histRefreshInflight){window.__histRefreshInflight=true;window.__fetchPartForTab('history').then(function(hd){if(!hd||__partFailed(hd))return;try{hd.__fetchedAt=Date.now();window.__loadedParts.history=hd;if(window.__applyPart)__applyPart('history',hd);if(window.__savePartSnap)__savePartSnap('history',hd);}catch(e){}}).catch(function(){}).finally(function(){window.__histRefreshInflight=false;});}}var dataTs=d.lastSyncAt||d.continueUpdatedAt||d.pauseUpdatedAt||d.playbackDataTs||null;if(dataTs){try{var n=Number(dataTs);if(isFinite(n)&&n>0)__setUpdatedAt(d.stale||d.refreshFailed?'cache':(d.playbackSource||'live'),null,n);}catch(e){}}if(d.stale||d.refreshFailed){if(window.__toast&&(!window.__staleToastAt||Date.now()-(window.__staleToastAt||0)>120000)){window.__staleToastAt=Date.now();window.__toast(d.cooling?'同步失败（限流），仍显示缓存':'同步失败，仍显示缓存',{type:'warn',duration:2800});}try{lsSet('mt:pb6',d,MT_PB_SNAP_TTL);}catch(e){}return true;}var prevHtml=window.__lastPbHtml||null;var newHtml=(d&&d.playbackHScrollHtml)||null;if(d.activityUnchanged&&newHtml&&prevHtml&&prevHtml===newHtml){try{lsSet('mt:pb6',d,MT_PB_SNAP_TTL);}catch(e){}__onNoChange(reason);return true;}if(newHtml){applyPlayback(d);try{lsSet('mt:pb6',d,MT_PB_SNAP_TTL);}catch(e){}if(prevHtml&&newHtml!==prevHtml&&window.__toast)window.__toast('已自动更新观看进度',{type:'success',duration:2000});return true;}return !!dataTs;}fetchPart('playback',false,true).then(function(d){__applySilent(d);}).catch(function(){return new Promise(function(r){setTimeout(r,2000);}).then(function(){return fetchPart('playback',false,true).then(function(d){if(!__applySilent(d)&&window.__toast)window.__toast('自动同步失败，请稍后手动刷新',{type:'warn',duration:2800});}).catch(function(){if(window.__toast)window.__toast('自动同步失败，请稍后手动刷新',{type:'warn',duration:2800});});});}).finally(function(){window.__silentRefreshing=false;});}window.__refreshStats=silentRefresh;
function __afterWriteSoftRefresh(){
  try{
    if(window.__invalidateMeData)window.__invalidateMeData();
    try{delete window.__loadedParts.playback;}catch(e){}
    try{if(typeof __partDebounceAt!=='undefined')delete __partDebounceAt.playback;}catch(e){}
    try{localStorage.removeItem('mt:pb6');}catch(e){}
    try{window.__cwMoreCache=null;}catch(e){}
  }catch(e){}
  setTimeout(function(){
    if(document.hidden)return;
    if(window.__forceRefreshing||window.__silentRefreshing)return;
    var part=window.__curPane||'playback';
    if(part==='search'||part==='history'||part==='me'||part==='progress'||part==='calendar'||part==='watchlist')part='playback';
    if(part!=='playback')return;
    fetchPart('playback',false,true).then(function(d){
      if(d&&typeof applyPlayback==='function')applyPlayback(d);
      try{if(d)lsSet('mt:pb6',d,MT_PB_SNAP_TTL);}catch(e){}
    }).catch(function(){});
  },1500);
}
window.__afterWriteSoftRefresh=__afterWriteSoftRefresh;
window.forceRefresh=async function(){if(window.__forceRefreshing)return;if(window.__traktCoolingUntil&&Date.now()<window.__traktCoolingUntil){var left=Math.ceil((window.__traktCoolingUntil-Date.now())/1000);if(window.__toast)window.__toast('Trakt 冷却中，约 '+left+' 秒后再试',{type:'warn',duration:2800});return;}window.__forceRefreshing=true;window.__manualRefreshPending=true;try{localStorage.removeItem('mt:pb6');localStorage.removeItem('mt:meta');try{window.__cwMoreCache=null;}catch(e){}}catch(e){}var btn=document.getElementById('btn-refresh');var span=btn&&btn.querySelector('span');var oldText=span?span.textContent:'刷新';if(btn)btn.classList.add('loading');if(span)span.textContent='刷新中';var okCount=0,cacheCount=0,failCount=0,cooling=0,hitLimit=false,pbUnchanged=false,pbSeen=false,blockedHint='';var GAP_OK=1500,GAP_LIMIT=2000;try{
var curPart=window.__curPane||'playback';
var meMode=curPart==='me';
if(curPart==='search'||curPart==='me')curPart='playback';
var wanted=meMode?[]:[curPart];
if(meMode){
  try{
    /* 我的页：始终强刷统计；列表仅在签名有变化时 force，降低 Trakt 压力 */
    var meStatsOk=window.__loadMeStats?await window.__loadMeStats(true):false;
    if(meStatsOk)okCount++;else failCount++;
    var listsForce=true;
    var pb=null;
    try{
      pb=await __enqueueTrakt(function(){return fetchPart('playback',true);});
    }catch(e){pb=null;}
    if(pb){
      pbSeen=true;
      if(pb.activityUnchanged===true){listsForce=false;pbUnchanged=true;}
      if(pb.refreshBlocked&&pb.refreshHint&&!blockedHint)blockedHint=String(pb.refreshHint);
      if(pb.rateLimited===true||(Number(pb.cooling)>0&&pb.rateLimited!==false)){
        hitLimit=true;
        cooling=Math.max(cooling,Number(pb.cooling)||0);
        window.__traktCoolingUntil=Date.now()+Math.max(30,cooling)*1000;
        listsForce=false;
      }
      try{if(typeof applyPlayback==='function')applyPlayback(pb);lsSet('mt:pb6',pb,MT_PB_SNAP_TTL);}catch(e){}
      try{window.__loadedParts=window.__loadedParts||{};window.__loadedParts.playback=pb;}catch(e){}
    }
    var meListRes=window.__loadMeLists?await window.__loadMeLists(listsForce):null;
    var ml=meListRes||{ok:0,cache:0,fail:0};
    okCount+=Number(ml.ok)||0;
    cacheCount+=Number(ml.cache)||0;
    failCount+=Number(ml.fail)||0;
    if(ml.hint&&!blockedHint)blockedHint=String(ml.hint);
    if(!listsForce){pbSeen=true;pbUnchanged=true;}
  }catch(e){failCount++;}
}
var loaded=window.__loadedParts||{};
if(!meMode){try{if(window.__partDebounceAt)delete window.__partDebounceAt[curPart];delete(__partDebounceAt||{})[curPart];}catch(e){}}
for(var i=0;i<wanted.length;i++){var part=wanted[i];if(i>0){var gap=cooling>0?Math.min(Math.max(GAP_LIMIT,cooling*1000+2000),8000):GAP_OK;await new Promise(function(r){setTimeout(r,gap);});}var d=null;try{d=await __enqueueTrakt(function(){return fetchPart(part,true);});}catch(e){d=null;}if(!d){failCount++;continue;}var isCache=false;if(part==='playback'&&d.playbackSource==='cache')isCache=true;if(part==='meta'&&d.metaSource==='cache')isCache=true;if(part==='calendar'&&d.calendarSource==='cache')isCache=true;if(part==='watchlist'&&d.watchlistSource==='cache')isCache=true;if(isCache)cacheCount++;else okCount++;if(part==='playback'){pbSeen=true;if(d&&d.activityUnchanged===true)pbUnchanged=true;if(d&&d.refreshBlocked&&d.refreshHint&&!blockedHint)blockedHint=String(d.refreshHint);applyPlayback(d);try{lsSet('mt:pb6',d,MT_PB_SNAP_TTL);}catch(e){}}else if(part==='meta'){applyMeta(d,false);}else if(part==='watchlist'||part==='calendar'||part==='history'){__applyPart(part,d);__savePartSnap(part,d);}window.__loadedParts[part]=d;if(__partFailed(d)){try{delete window.__loadedParts[part];}catch(e){}}if(d.rateLimited===true||(Number(d.cooling)>0&&d.rateLimited!==false)){hitLimit=true;cooling=Math.max(cooling,Number(d.cooling)||0);window.__traktCoolingUntil=Date.now()+Math.max(30,cooling)*1000;}}if(failCount&&!okCount&&!cacheCount){__errToast('刷新失败',new Error('无法连接，请检查网络后重试'));}else if(blockedHint&&blockedHint.indexOf('主动限速')>=0){__toast(blockedHint,{type:'warn',duration:4500});}else if(hitLimit&&cooling>0){__toast('Trakt 限流约 '+cooling+' 秒，已显示缓存数据',{type:'warn',duration:4200});}else if(hitLimit){__toast('上游繁忙，已显示缓存数据',{type:'warn',duration:3200});}else if(blockedHint){__toast(blockedHint,{type:'warn',duration:4500});}else if(okCount&&!failCount){__toast('已刷新观看数据',{type:'success',duration:1800});}else if(pbSeen&&pbUnchanged&&okCount){__toast('统计已更新，观看无新活动',{type:'success',duration:2000});}else if(pbSeen&&pbUnchanged&&!okCount){__toast('已是最新，暂无更新',{type:'info',duration:2000});try{__setUpdatedAt('nochange');}catch(e){}}else if(failCount||cacheCount){__toast('已更新（部分来自缓存）',{type:'info',duration:2800});}else{__toast('已刷新观看数据',{type:'success',duration:1800});}if(window.__scheduleEnrich)window.__scheduleEnrich();}catch(e){__errToast('刷新失败',e);}finally{if(btn)btn.classList.remove('loading');if(span)span.textContent=oldText;window.__forceRefreshing=false;}};
function startHomeData(){loadHomeData({silent:false});}if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',startHomeData);}else{startHomeData();}var REFRESH_MS=${HOME_POLL_MINUTES}*60*1000;var __lastRefreshAt=Date.now();if(REFRESH_MS>0){var __pollTimer=0;var __pollTick=function(){if(Date.now()-__lastUserAct<20000){clearTimeout(__pollTimer);__pollTimer=setTimeout(__pollTick,30000);return;}silentRefresh();};setInterval(__pollTick,REFRESH_MS);document.addEventListener('visibilitychange',function(){if(document.hidden)return;if(Date.now()-__lastRefreshAt<180*1000)return;silentRefresh('visible');});}})();
`;
}
function getClientSideScripts() {
  return (
    getBootstrapScript() +
    `function __esc(s){s=String(s==null?'':s);return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function __imgProxy(u){return (u&&String(u).indexOf('https://image.tmdb.org/')===0)?'/img?u='+encodeURIComponent(u):u;}
var __toastSeen={};
function __toastOnce(key,message,opts){
  if(!message)return;
  var now=Date.now(),last=__toastSeen[key]||0;
  if(now-last<2500)return;
  __toastSeen[key]=now;
  if(Object.keys(__toastSeen).length>200)__toastSeen={};
  __toast(message,opts);
}
window.__toastOnce=__toastOnce;
async function __apiWrite(url,payload,opts){
  opts=opts||{};
  var prefix=opts.failPrefix!=null?opts.failPrefix:'操作失败';
  var r;
  try{
    r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(payload||{})});
  }catch(e){
    var ne=new Error('网络连接失败，请检查网络后重试');
    ne.network=1;
    if(!opts.silent)__errToast(prefix,ne);
    throw ne;
  }
  var raw='';
  try{raw=await r.text();}catch(e){}
  var data=null;
  try{data=raw?JSON.parse(raw):null;}catch(e){data=null;}
  if(!r.ok){
    if(r.status===401){
      var msg401=(data&&(data.error||data.message))||'登录已失效，请重新登录';
      try{sessionStorage.setItem('mt:relogin',msg401);}catch(e){}
      __toast(msg401,{type:'warn',duration:2200});
      setTimeout(function(){location.href='/login';},900);
      var e401=new Error(msg401);e401.relogin=1;throw e401;
    }
    var rawMsg=(data&&(data.error||data.message))||('HTTP '+r.status);
    if(!data&&raw&&!/^\s*[\[{]/.test(raw))rawMsg='服务暂时不可用（HTTP '+r.status+'）';
    var cooling=Number((data&&data.cooling)||0);
    var source=(data&&data.source)||'';
    var err=new Error(__humanizeClientError(rawMsg,cooling,source));
    err.status=r.status;err.cooling=cooling;err.source=source;
    if(!opts.silent)__errToast(prefix,err);
    throw err;
  }
  var okMsg=(data&&data.message)||opts.okMsg||'';
  if(okMsg&&!opts.silent)
    __toastOnce('ok:'+url+':'+okMsg,okMsg,{type:'success',duration:opts.okDuration||2200});
  if(window.__clearDetailCache)window.__clearDetailCache();
  return data;
}
window.__apiWrite=__apiWrite;
function __toast(message,opts){opts=opts||{};if(!message)return;var type=opts.type||'info';var duration=opts.duration||2600;var container=document.getElementById('toast-container');if(!container){container=document.createElement('div');container.id='toast-container';document.body.appendChild(container);}var toast=document.createElement('div');toast.className='toast toast-'+type;var icons={success:'✓',error:'✕',warn:'!',info:'i'};toast.innerHTML='<span class="toast-icon">'+(icons[type]||icons.info)+'</span><span class="toast-msg">'+__esc(message)+'</span>';container.appendChild(toast);requestAnimationFrame(function(){toast.classList.add('toast-in');});var remove=function(){if(!toast.parentNode)return;toast.classList.remove('toast-in');toast.classList.add('toast-out');setTimeout(function(){if(toast.parentNode)toast.parentNode.removeChild(toast);},260);};var timer=setTimeout(remove,duration);toast.addEventListener('click',function(){clearTimeout(timer);remove();});}window.__toast=__toast;
var __THEME_KEY='mt:theme';
var __THEME_CYCLE=['dark','light','system'];
var __THEME_LABEL={dark:'深色',light:'浅色',system:'跟随系统'};
var __THEME_ICONS={
dark:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
light:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
system:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/></svg>'};
function __getTheme(){try{var t=localStorage.getItem(__THEME_KEY);return __THEME_CYCLE.indexOf(t)>=0?t:'dark';}catch(e){return 'dark';}}
function __resolveDark(t){if(t==='system'){try{return !window.matchMedia||matchMedia('(prefers-color-scheme: dark)').matches;}catch(e){return true;}}return t!=='light';}
function __applyTheme(t){var dark=__resolveDark(t);var d=document.documentElement;var resolved=t==='system'?(dark?'dark':'light'):t;d.setAttribute('data-theme',resolved);d.setAttribute('data-theme-pref',t);var bg=dark?'#050505':'#ffffff';d.style.backgroundColor=bg;var tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.setAttribute('content',bg);var cs=document.querySelector('meta[name="color-scheme"]');if(cs)cs.setAttribute('content',dark?'dark':'light');var sb=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(sb)sb.setAttribute('content',dark?'black-translucent':'default');var icon=document.getElementById('theme-icon');if(icon)icon.innerHTML=__THEME_ICONS[t]||__THEME_ICONS.dark;var btn=document.getElementById('btn-theme');if(btn){btn.setAttribute('aria-label','切换主题：'+__THEME_LABEL[t]);btn.setAttribute('title','主题：'+__THEME_LABEL[t]);}if(t==='system'&&!window.__themeListener){try{window.__themeListener=matchMedia('(prefers-color-scheme: dark)');window.__themeListener.addEventListener('change',function(){var pref=localStorage.getItem('mt:theme')||'dark';if(pref==='system')__applyTheme('system');});}catch(e){}}}
window.__applyTheme=__applyTheme;window.__getTheme=__getTheme;
window.cycleTheme=function(){var cur=__getTheme();var next=__THEME_CYCLE[(__THEME_CYCLE.indexOf(cur)+1)%__THEME_CYCLE.length];try{localStorage.setItem(__THEME_KEY,next);}catch(e){}__applyTheme(next);if(window.__toast)__toast('已切换主题：'+__THEME_LABEL[next],{type:'info',duration:1500});};
(function(){__applyTheme(__getTheme());try{var mq=matchMedia('(prefers-color-scheme: dark)');var onChange=function(){if(__getTheme()==='system')__applyTheme('system');};if(mq.addEventListener)mq.addEventListener('change',onChange);else if(mq.addListener)mq.addListener(onChange);}catch(e){}})();
function __getPlayerPref(){
  try{
    var v=localStorage.getItem('mt:player');
    if(v==='libra'||v==='infuse'||v==='eplayerx')return v;
  }catch(e){}
  return 'infuse';
}
function __setPlayerPref(p){
  if(p!=='libra'&&p!=='infuse'&&p!=='eplayerx')return;
  try{localStorage.setItem('mt:player',p);}catch(e){}
  try{document.cookie='mt_player='+p+';path=/;max-age=31536000;SameSite=Lax';}catch(e){}
}
function __paintPlayerPref(){
  try{
    var cur=__getPlayerPref();
    var wrap=document.getElementById('player-pref');
    if(wrap){
      var btns=wrap.querySelectorAll('.player-opt');
      for(var i=0;i<btns.length;i++){
        var on=btns[i].getAttribute('data-player')===cur;
        btns[i].setAttribute('aria-pressed',on?'true':'false');
        btns[i].setAttribute('aria-checked',on?'true':'false');
      }
    }
    var curEl=document.getElementById('me-player-cur');
    if(curEl)curEl.textContent=__playerDisplayName(cur);
  }catch(e){}
}
function __togglePlayerPrefCard(forceOpen){
  try{
    var card=document.getElementById('me-player-card');
    var body=document.getElementById('me-player-body');
    var btn=document.getElementById('me-player-toggle');
    if(!card||!body||!btn)return;
    var open;
    if(typeof forceOpen==='boolean') open=forceOpen;
    else open=card.classList.contains('is-collapsed');
    if(open){
      card.classList.remove('is-collapsed');
      body.hidden=false;
      btn.setAttribute('aria-expanded','true');
    }else{
      card.classList.add('is-collapsed');
      body.hidden=true;
      btn.setAttribute('aria-expanded','false');
    }
  }catch(e){}
}
function __playerDisplayName(p){
  if(p==='libra')return 'Libra';
  if(p==='eplayerx')return 'EplayerX';
  return 'Infuse';
}
function __infuseToPlayer(href,pref){
  try{
    if(!href||!pref||pref==='infuse')return null;
    href=String(href);
    if(href.indexOf('infuse://')!==0)return null;
    var rest=href.slice(9);
    var q=rest.indexOf('?');
    if(q>=0)rest=rest.slice(0,q);
    var type='', tid=0, season=null, episode=null;
    if(rest.indexOf('movie/')===0){
      type='movie';
      tid=parseInt(rest.slice(6),10);
    }else if(rest.indexOf('series/')===0){
      type='tv';
      var parts=rest.slice(7).split('-');
      tid=parseInt(parts[0],10);
      if(parts.length>=2)season=parseInt(parts[1],10);
      if(parts.length>=3)episode=parseInt(parts[2],10);
    }else return null;
    if(!(tid>0))return null;
    if(pref==='libra'){
      var url='https://link.libraplayer.net/detail?type='+type+'&tmdb='+tid;
      if(type==='tv'&&season!=null&&season>=0){
        url+='&season='+season;
        if(episode!=null&&episode>0)url+='&episode='+episode;
      }
      return url;
    }
    if(pref==='eplayerx'){
      return 'eplayerx://tmdb-info/detail?id='+tid+'&type='+type;
    }
  }catch(e){}
  return null;
}
function __applyPlayHrefs(root){
  try{
    var pref=__getPlayerPref();
    var list=[];
    if(root&&root.matches&&root.matches('a.poster-play, a.d-act-play'))list=[root];
    else{
      var scope=root&&root.querySelectorAll?root:document;
      list=scope.querySelectorAll?Array.prototype.slice.call(scope.querySelectorAll('a.poster-play, a.d-act-play')):[];
    }
    for(var i=0;i<list.length;i++){
      var a=list[i];
      var cur=a.getAttribute('href')||'';
      if(cur.indexOf('infuse://')===0)a.setAttribute('data-infuse-href',cur);
      var infuse=a.getAttribute('data-infuse-href')||'';
      if(!infuse&&cur.indexOf('infuse://')===0)infuse=cur;
      if(!infuse)continue;
      if(pref==='infuse'){
        a.setAttribute('href',infuse);
      }else{
        var alt=__infuseToPlayer(infuse,pref);
        if(alt)a.setAttribute('href',alt);
      }
    }
  }catch(e){}
}
function __watchPlayLinks(){
  try{
    __applyPlayHrefs(document);
    if(window.__playLinkObs)return;
    var obs=new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var m=muts[i];
        if(m.type!=='childList')continue;
        for(var j=0;j<m.addedNodes.length;j++){
          var n=m.addedNodes[j];
          if(n.nodeType===1)__applyPlayHrefs(n);
        }
      }
    });
    obs.observe(document.documentElement,{childList:true,subtree:true});
    window.__playLinkObs=obs;
  }catch(e){}
}
document.addEventListener('click',function(e){
  try{
    var t=e.target;
    if(!t||!t.closest)return;
    var tog=t.closest('#me-player-toggle');
    if(tog){
      __togglePlayerPrefCard();
      return;
    }
    var prefBtn=t.closest('#player-pref .player-opt');
    if(prefBtn){
      var p=prefBtn.getAttribute('data-player');
      if(p==='infuse'||p==='libra'||p==='eplayerx'){
        __setPlayerPref(p);
        __paintPlayerPref();
        __applyPlayHrefs(document);
        if(window.__toast)__toast('已切换播放器：'+__playerDisplayName(p),{type:'info',duration:1600});
      }
      return;
    }
    var pref=__getPlayerPref();
    if(pref==='infuse')return;
    var a=t.closest('a.poster-play, a.d-act-play');
    if(!a)return;
    var raw=a.getAttribute('data-infuse-href')||a.getAttribute('href')||'';
    var alt=__infuseToPlayer(raw,pref);
    if(!alt){
      // already converted href
      if(pref==='libra'&&raw.indexOf('link.libraplayer.net')>=0)return;
      if(pref==='eplayerx'&&raw.indexOf('eplayerx://')===0)return;
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if(e.stopImmediatePropagation)e.stopImmediatePropagation();
    location.href=alt;
  }catch(err){}
},true);
(function(){
  try{__paintPlayerPref();}catch(e){}
  try{__watchPlayLinks();}catch(e){}
  setTimeout(function(){try{__applyPlayHrefs(document);}catch(e){}},500);
  setTimeout(function(){try{__applyPlayHrefs(document);}catch(e){}},2000);
})();
var AUTOSYNC_LS='mt:autosync';var __autosyncOn=false;
function __autosyncPaint(on){__autosyncOn=!!on;try{var b=document.getElementById('btn-autosync');var lb=document.getElementById('autosync-label');var ic=document.getElementById('autosync-icon');if(b){b.classList.toggle('is-on',__autosyncOn);b.setAttribute('aria-pressed',__autosyncOn?'true':'false');b.setAttribute('aria-label','自动更新：'+(__autosyncOn?'已开启':'关闭'));b.title=__autosyncOn?'服务器自动更新已开启（每小时）· 点击关闭':'服务器自动更新（默认关闭）· 点击开启后每小时自动更新';}if(lb)lb.textContent='自动';if(ic){ic.style.color=__autosyncOn?'var(--accent,#a78bfa)':'';}}catch(e){}}
window.toggleAutoSync=function(){var next=!__autosyncOn;var btn=document.getElementById('btn-autosync');if(btn)btn.classList.add('loading');fetch('/api/autosync',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({enabled:next})}).then(function(r){if(r.status===401){location.href='/login';return null;}if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(d){if(!d)return;if(d.error)throw new Error(d.error);var ready=d.tokenReady!==false;__autosyncPaint(!!d.enabled);try{localStorage.setItem(AUTOSYNC_LS,d.enabled?'1':'0');}catch(e){}if(window.__toast)window.__toast(d.message||(__autosyncOn?'已开启自动更新':'已关闭自动更新'),{type:ready?'success':'warn',duration:ready?2400:3600});}).catch(function(e){if(window.__toast)window.__toast('设置失败，请稍后重试',{type:'warn',duration:2600});}).finally(function(){if(btn)btn.classList.remove('loading');});};
(function(){try{__autosyncPaint(localStorage.getItem(AUTOSYNC_LS)==='1');}catch(e){}try{fetch('/api/autosync',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(d){if(d&&typeof d.enabled==='boolean'){__autosyncPaint(d.enabled);try{localStorage.setItem(AUTOSYNC_LS,d.enabled?'1':'0');}catch(e){}}}).catch(function(){});}catch(e){}})();
function __humanizeClientError(msg,cooling,source){msg=String(msg||'').trim();if(!msg)return'操作失败，请稍后重试';if(msg.indexOf('登录已过期')>=0||msg.indexOf('unauthorized')>=0)return'登录已过期，请重新登录';var sec=cooling&&cooling>0?Math.ceil(Number(cooling)):0;var isCf=/Cloudflare|cf-mitigated|error code:\s*1015/i.test(msg)||source==='cloudflare';var isBudget=/budget|主动限速|额度已打满/i.test(msg);if(isBudget)return'操作过于频繁，已主动限速，稍等片刻即可（当前显示缓存，并非 Trakt 限流）';var isLimit=isCf||/Trakt\s*限流|官方限流|限流|过于频繁|429|rate\s*limit/i.test(msg);if(isLimit){if(isCf){if(sec>0)return'被 Cloudflare 拦截，限流冷却中，约 '+sec+' 秒后再试（期间显示缓存，请勿反复操作）';return'被 Cloudflare 拦截，请稍后再试（当前显示缓存）';}if(sec>0)return'Trakt 限流中，约 '+sec+' 秒后再试（期间显示缓存，请勿反复操作）';return'Trakt 限流，请稍后再试（当前显示缓存）';}if(/网络|timeout|abort|Failed to fetch/i.test(msg))return'网络连接失败，请检查网络后重试';if(/^HTTP\\s*5\\d{2}/i.test(msg))return'Trakt 服务暂时不可用（5xx），请稍后重试';if(/^HTTP\\s*404/i.test(msg))return'未找到对应内容';if(/^HTTP\\s*403/i.test(msg))return'没有权限执行此操作';if(/^HTTP\\s*401/i.test(msg))return'登录已过期，请重新登录';if(/^HTTP\\s*\\d+/i.test(msg))return'请求失败，请稍后重试';if(/[\\u4e00-\\u9fff]/.test(msg))return msg;return msg;}function __errToast(prefix,err){
  if(err&&err.__toasted)return;
  if(err&&typeof err==='object'){try{err.__toasted=1;}catch(e){}}
  var msg=(err&&err.message)?err.message:String(err||'未知错误');var cooling=err&&err.cooling;var source=err&&err.source;msg=__humanizeClientError(msg,cooling,source);
  var __k='err:'+prefix+'：'+msg;
  if(__toastSeen[__k]&&Date.now()-__toastSeen[__k]<2500){return;}
  __toastSeen[__k]=Date.now();
  var t='error';if(msg.indexOf('429')>=0||msg.indexOf('限流')>=0||msg.indexOf('频繁')>=0||msg.indexOf('冷却')>=0)t='warn';if(msg.indexOf('网络')>=0||msg.indexOf('暂时不可用')>=0)t='warn';__toast((prefix?prefix+'：':'')+msg,{type:t,duration:t==='warn'?3600:2800});}window.__errToast=__errToast;
async function __apiJson(r){var data=null;try{data=await r.json();}catch(e){data=null;}if(!r.ok){if(r.status===401&&data&&data.relogin){var msg=data.error||'登录已失效，请重新登录';try{sessionStorage.setItem('mt:relogin',msg);}catch(e){}__toast(msg,{type:'warn',duration:2200});setTimeout(function(){location.href='/login';},1000);var err=new Error(msg);err.relogin=true;throw err;}var msg2=(data&&data.error)||('HTTP '+r.status);var err2=new Error(__humanizeClientError(msg2,data&&data.cooling));if(data&&data.cooling!=null)err2.cooling=data.cooling;throw err2;}return data;}window.__apiJson=__apiJson;
function __confirm(opts){opts=opts||{};return new Promise(function(resolve){var modal=document.getElementById('confirm-modal');if(!modal){resolve(window.confirm(opts.message||opts.title||'确认操作'));return;}var iconEl=document.getElementById('confirm-icon'),titleEl=document.getElementById('confirm-title'),msgEl=document.getElementById('confirm-msg'),okBtn=document.getElementById('confirm-ok'),cancelBtn=document.getElementById('confirm-cancel'),backdrop=modal.querySelector('.confirm-backdrop');iconEl.className='confirm-icon'+(opts.tone?' '+opts.tone:'');iconEl.textContent=opts.icon||'?';titleEl.textContent=opts.title||'确认操作';msgEl.textContent=opts.message||'';msgEl.style.display=opts.message?'':'none';okBtn.textContent=opts.okText||'确定';cancelBtn.textContent=opts.cancelText||'取消';okBtn.className='confirm-btn confirm-ok'+(opts.tone==='danger'?' danger':'');var settled=false;function cleanup(){okBtn.removeEventListener('click',onOk);cancelBtn.removeEventListener('click',onCancel);backdrop.removeEventListener('click',onCancel);document.removeEventListener('keydown',onKey,true);modal.classList.remove('open');modal.style.display='none';}function finish(v){if(settled)return;settled=true;cleanup();resolve(v);}function onOk(){finish(true);}function onCancel(){finish(false);}function onKey(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(false);}}okBtn.addEventListener('click',onOk);cancelBtn.addEventListener('click',onCancel);backdrop.addEventListener('click',onCancel);document.addEventListener('keydown',onKey,true);modal.style.display='block';modal.classList.add('open');setTimeout(function(){try{okBtn.focus();}catch(err){}},40);});}window.__confirm=__confirm;
var __traktChain=Promise.resolve(),__traktPending=0;
function __enqueueTrakt(fn){
  var run=function(){return __traktPending>1?new Promise(function(r){setTimeout(r,1100);}).then(fn):fn();};
  __traktPending++;
  if(__traktPending>1)
    __toastOnce('queue','已收到，正在按顺序处理前面的操作…',{type:'info',duration:1800});
  var p=__traktChain.then(run,run);
  var done=function(){__traktPending=Math.max(0,__traktPending-1);};
  p.then(done,done);
  __traktChain=p.catch(function(){});
  return p;
}
window.__enqueueTrakt=__enqueueTrakt;
window.__enqueueWrite=__enqueueTrakt;
function __fadeRemoveCard(card){if(!card)return;card.style.transition='opacity 0.25s ease, transform 0.25s ease';card.style.opacity='0';card.style.transform='scale(0.96)';setTimeout(function(){var day=card.closest('.day'),pane=card.closest('.pane');card.remove();if(day&&!day.querySelector('.item')){day.style.transition='opacity 0.2s ease';day.style.opacity='0';setTimeout(function(){if(day.parentNode)day.remove();__maybeShowEmpty(pane);if(window.__afterWriteSoftRefresh)window.__afterWriteSoftRefresh();},200);return;}__maybeShowEmpty(pane);if(window.__afterWriteSoftRefresh)window.__afterWriteSoftRefresh();},260);}
function __maybeShowEmpty(pane){if(!pane)return;setTimeout(function(){if(pane.querySelector('.item'))return;if(pane.querySelector('.cw-empty,.empty'))return;var grid=pane.querySelector('.grid');if(!grid)return;var pid=pane.id,txt='这里暂时没有内容',sub='';if(pid==='playback'){txt='暂无继续观看';sub='开始观看后，进度会显示在这里';}else if(pid==='watchlist'){txt='待看列表是空的';sub='把想看的电影或剧集加入待看，这里就会显示';}else if(pid==='calendar'){txt='未来 30 天没有待播剧集';}else if(pid==='history'){txt='还没有观看记录';sub='看过的内容会出现在这里';}grid.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">'+txt+'</div>'+(sub?'<div class="cw-empty-sub">'+sub+'</div>':'')+'</div>';},120);}
function __partHtml(d){return d?String((d.watchlistHtml||'')+(d.calendarHtml||'')+(d.historyHtml||'')):'';}
function __partFailed(d){if(!d)return true;var h=__partHtml(d);if(!h&&d.historyMoreHtml==null)return true;return /暂时无法加载/.test(h);}
function __calReduceMotion(){
  try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches);}catch(e){return false;}
}
function __calScrollerOf(el){
  if(!el)return null;
  var node=el.parentElement;
  while(node&&node!==document.body&&node!==document.documentElement){
    var ox='';
    try{ox=window.getComputedStyle(node).overflowX;}catch(e){}
    if((ox==='auto'||ox==='scroll'||ox==='overlay')&&node.scrollWidth>node.clientWidth+2)return node;
    node=node.parentElement;
  }
  var row=el.closest?el.closest('.cal-days-row'):null;
  if(row&&row.scrollWidth>row.clientWidth+2)return row;
  return null;
}
var __calUserScrollAt=0;
try{
  document.addEventListener('scroll',function(e){
    var t=e.target;
    if(!t||!t.classList)return;
    if(t.classList.contains('cal-days-row')||t.classList.contains('cal-strip')){
      if(!t.__calAuto)__calUserScrollAt=Date.now();
    }
  },true);
}catch(e){}
function __calScrollColIntoView(el,opts){
  opts=opts||{};
  if(!el)return false;
  try{var oldSp=document.querySelector('#calendar .cal-tail-spacer');if(oldSp&&oldSp.parentNode)oldSp.parentNode.removeChild(oldSp);}catch(e){}
  var cr=el.getBoundingClientRect();
  if(!cr||!cr.width)return false;
  var sc=__calScrollerOf(el);
  if(!sc){
    if(opts.noPageScroll)return false;
    var sticky=document.querySelector('.top-sticky');
    var headerH=sticky?(sticky.offsetHeight||0):0;
    var cur=window.pageYOffset||document.documentElement.scrollTop||0;
    var se=document.scrollingElement||document.documentElement;
    var wantTop=cr.top+cur-headerH-12;
    var maxTop=Math.max(0,(se.scrollHeight||0)-(se.clientHeight||0));
    var topY=Math.min(Math.max(0,wantTop),maxTop);
    try{clearTimeout(el.__calVFixT1);clearTimeout(el.__calVFixT2);}catch(e){}
    if(Math.abs(cur-topY)>2){
      try{window.scrollTo({top:topY,behavior:'instant'});}
      catch(e){
        try{document.documentElement.classList.add('no-scroll-anim');window.scrollTo(0,topY);document.documentElement.classList.remove('no-scroll-anim');}
        catch(e2){window.scrollTo(0,topY);}
      }
    }
    return true;
  }
  var sr=sc.getBoundingClientRect();
  var fullyVisible=cr.left>=sr.left-1&&cr.right<=sr.right+1;
  if(fullyVisible&&!opts.force)return true;
  var pad=12;
  var curLeft=sc.scrollLeft;
  var left=cr.left-sr.left+curLeft;
  var maxLeft=Math.max(0,sc.scrollWidth-sc.clientWidth);
  var target=opts.align==='start'
    ? left-pad
    : left-Math.max(pad,(sc.clientWidth-cr.width)/2);
  target=Math.min(maxLeft,Math.max(0,target));
  if(Math.abs(target-curLeft)<2&&!opts.force)return true;
  try{sc.__calAuto=true;setTimeout(function(){sc.__calAuto=false;},900);}catch(e){}
  try{sc.scrollTo({left:target,behavior:__calReduceMotion()?'auto':'smooth'});}
  catch(e){sc.scrollLeft=target;}
  try{clearTimeout(sc.__calFixT);}catch(e){}
  try{
    sc.__calFixT=setTimeout(function(){
      var c2=el.getBoundingClientRect(),s2=sc.getBoundingClientRect();
      if(c2.left<s2.left-2||c2.right>s2.right+2){
        try{sc.scrollTo({left:target,behavior:'auto'});}catch(e){sc.scrollLeft=target;}
      }
    },420);
  }catch(e){}
  return true;
}
function __calTodayCol(){
  var on=document.querySelectorAll('.cal-week-panel.is-on .cal-day-col.is-today');
  if(on&&on.length)return on[0];
  var any=document.querySelectorAll('.cal-day-col.is-today');
  return any&&any.length?any[0]:null;
}
window.scrollCalendarToToday=function(opts){
  opts=opts||{};
  var tries=0,maxTries=opts.attempts||8;
  function tick(){
    var pane=document.getElementById('calendar');
    if(!pane||!pane.classList.contains('active')){
      if(!opts.force){return;}
    }
    if(opts.respectUser&&Date.now()-__calUserScrollAt<4000)return;
    var col=__calTodayCol();
    if(!col){
      if(++tries<maxTries)setTimeout(tick,120+tries*80);
      return;
    }
    var panel=col.closest('.cal-week-panel');
    if(panel&&!panel.classList.contains('is-on'))return;
    var ok=__calScrollColIntoView(col,{force:!!opts.force,allowPageScroll:true});
    if(ok)try{window.__calAlignAt=Date.now();}catch(e){}
    var chip=document.querySelector('.cal-week-panel.is-on .cal-strip-day.is-today');
    if(chip)__calScrollColIntoView(chip,{noPageScroll:true});
    if(!ok&&++tries<maxTries)setTimeout(tick,150);
  }
  if(opts.delay)setTimeout(tick,opts.delay);else tick();
};
(function(){
  var t=null;
  function kick(delay,opts){
    if(t)clearTimeout(t);
    t=setTimeout(function(){
      if(window.scrollCalendarToToday)window.scrollCalendarToToday(opts||{attempts:3});
    },delay||120);
  }
  function boot(){kick(120,{attempts:4});setTimeout(function(){kick(0,{attempts:4});},700);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
  window.addEventListener('load',function(){kick(150,{attempts:3});});
  window.addEventListener('resize',function(){kick(180,{attempts:3,respectUser:true});});
  window.addEventListener('orientationchange',function(){kick(320,{attempts:3,respectUser:true});});
  try{
    if(window.ResizeObserver){
      var ro=new ResizeObserver(function(){kick(150,{attempts:2,respectUser:true});});
      var pane=document.getElementById('calendar');
      if(pane)ro.observe(pane);
      var row=document.querySelector('.cal-days-row');
      if(row)ro.observe(row);
    }
  }catch(e){}
})();
function __applyPart(part,d){if(!d)return false;if(part==='watchlist'){if(d.watchlistHtml)__setHTML('#watchlist',d.watchlistHtml);}else if(part==='calendar'){try{d.__fetchedAt=Date.now();}catch(e){}if(d.calendarHtml){__setHTML('#calendar',d.calendarHtml);try{var dropped=JSON.parse(localStorage.getItem('mt:dropped')||'[]');if(Array.isArray(dropped)&&dropped.length){var cal=document.getElementById('calendar');if(cal)dropped.forEach(function(did){cal.querySelectorAll('[data-drop-show-id="'+did+'"]').forEach(function(b){var card=b.closest('.item');if(card){var day=card.closest('.day');card.remove();if(day&&!day.querySelector('.item'))day.remove();}});});}}catch(e){}try{if(window.__scheduleCalAirTick)window.__scheduleCalAirTick();}catch(e){}try{if(window.scrollCalendarToToday)window.scrollCalendarToToday({delay:240,attempts:6});}catch(e){}}}else if(part==='history'){if(d.historyHtml)__setHTML('#history .grid',d.historyHtml);if(d.historyMoreHtml!=null)__setHTML('#history-more',d.historyMoreHtml);}else{return false;}if(window.__scheduleEnrich)window.__scheduleEnrich();try{if(window.__ensureSubBack)window.__ensureSubBack(part);}catch(e){}return true;}
window.__applyPart=__applyPart;window.__partFailed=__partFailed;
var __PART_LS={watchlist:'mt:wl',calendar:'mt:cal',history:'mt:hist'};
var __PART_SNAP_TTL=259200;
function __lsGetSafe(k){try{if(typeof window.__lsGet==='function')return window.__lsGet(k);}catch(e){}try{var v=localStorage.getItem(k);if(!v)return null;var o=JSON.parse(v);if(o&&o._exp&&o._exp<Date.now()){try{localStorage.removeItem(k);}catch(e2){}return null;}return o&&o.data?o.data:null;}catch(e){return null;}}
function __lsSetSafe(k,d,ttlSec){try{if(typeof window.__lsSet==='function'){window.__lsSet(k,d,ttlSec);return;}localStorage.setItem(k,JSON.stringify({data:d,_exp:Date.now()+ttlSec*1000}));}catch(e){}}
function __savePartSnap(part,d){var k=__PART_LS[part];if(!k||!d||__partFailed(d))return;__lsSetSafe(k,d,__PART_SNAP_TTL);}
function __loadPartSnap(part){var k=__PART_LS[part];if(!k)return null;var s=__lsGetSafe(k);return s&&!__partFailed(s)?s:null;}
window.__savePartSnap=__savePartSnap;window.__loadPartSnap=__loadPartSnap;
function __fetchPartForTab(part, retry) {
  try { delete window.__loadedParts[part]; } catch (e) {}
  return window.__loadPartOnce(part)
    .then(function (d) {
      if (__partFailed(d)) {
        try { delete window.__loadedParts[part]; } catch (e) {}
        if (retry !== false) {
          return new Promise(function (r) { setTimeout(r, 800); })
            .then(function () { return __fetchPartForTab(part, false); });
        }
        return null;
      }
      __savePartSnap(part, d);
      return d;
    })
    .catch(function () {
      try { delete window.__loadedParts[part]; } catch (e) {}
      return null;
    });
}
window.__fetchPartForTab = __fetchPartForTab;
(function(){
  var ST={status:'ongoing',page:1,loading:false,hasMore:false,gen:0};
  var P_LABEL={ongoing:'进行中',completed:'已完成',ended:'已完结',dropped:'已弃看'};
  function grid(){return document.getElementById('progress-grid');}
  function moreWrap(){return document.getElementById('progress-more-wrap');}
  function skeleton(){return '<div class="pane-loading has-sk" style="padding:18px 0"><div class="loading-note">正在加载进度</div></div>';}
  function load(status,page,append){
    if(ST.loading)return;
    status=status||ST.status;page=page||1;
    ST.status=status;ST.page=page;ST.loading=true;
    var lab=document.getElementById('progress-cur-label');
    if(lab)lab.textContent=P_LABEL[status]||'进行中';
    var g=grid(),mw=moreWrap(),myGen=++ST.gen;
    if(!g)return;
    if(!append)g.innerHTML=skeleton();
    var btn=document.getElementById('progress-more');
    if(btn){btn.disabled=true;btn.textContent='加载中…';}
    fetch('/api/progress?tab='+encodeURIComponent(status)+'&page='+page+'&limit=24')
      .then(function(r){
        if(!r.ok)throw new Error('HTTP '+r.status);
        return r.text().then(function(t){return{html:t,more:r.headers.get('X-Has-More')==='true',err:r.headers.get('X-Error')==='1'};});
      })
      .then(function(res){
        ST.loading=false;
        if(myGen!==ST.gen)return;
        if(res.err&&!append){g.innerHTML='<div class="cw-empty"><div class="cw-empty-title">进度暂不可用</div><div class="cw-empty-sub">稍后重试即可恢复</div></div>';if(mw)mw.style.display='none';return;}
        if(append){g.insertAdjacentHTML('beforeend',res.html||'');}
        else{g.innerHTML=res.html||'';}
        ST.hasMore=!!res.more;
        if(mw)mw.style.display=ST.hasMore?'':'none';
        if(btn){btn.disabled=false;btn.textContent='加载更多';}
        if(window.__scheduleEnrich)window.__scheduleEnrich();
      })
      .catch(function(){
        ST.loading=false;
        if(myGen!==ST.gen)return;
        if(!append)g.innerHTML='<div class="cw-empty"><div class="cw-empty-title">加载失败</div><div class="cw-empty-sub">请稍后重试</div></div>';
        if(mw)mw.style.display='none';
        if(btn){btn.disabled=false;btn.textContent='加载更多';}
      });
  }
  window.__loadProgress=function(){load(ST.status,1,false);};
  var tabs=document.getElementById('progress-tabs');
  if(tabs)tabs.addEventListener('click',function(e){
    var b=e.target&&e.target.closest&&e.target.closest('[data-pstatus]');
    if(!b)return;
    var s=b.getAttribute('data-pstatus');
    if(!s||s===ST.status)return;
    tabs.querySelectorAll('.douban-filter-tab').forEach(function(x){x.classList.remove('active');});
    b.classList.add('active');
    ST.gen++;ST.loading=false;
    load(s,1,false);
  },{passive:true});
  var more=document.getElementById('progress-more');
  if(more)more.addEventListener('click',function(){
    if(!ST.hasMore||ST.loading)return;
    load(ST.status,ST.page+1,true);
  });
})();
(function(){
  var TAB_ORDER=['playback','me','progress','calendar','watchlist','history','search'];
  var lastTab='playback';
  window.__curPane='playback';
  var SUB_OF_ME={progress:1,calendar:1,watchlist:1,history:1};
  function navTabOf(name){return SUB_OF_ME[name]?'me':name;}
  function setActiveNav(name){
    var nav=navTabOf(name);
    document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('active',x.dataset.tab===nav);});
  }
  window.__gotoTab=function(name){
    var t=document.querySelector('.tab[data-tab="'+navTabOf(name)+'"]');
    if(t)t.click();
    else if(typeof activate==='function')activate(name,null);
  };
  function ensureSubBack(name){
    if(!SUB_OF_ME[name])return;
    var pane=document.getElementById(name);
    if(!pane||pane.querySelector('.sub-back'))return;
    var bar=document.createElement('button');
    bar.type='button';bar.className='sub-back';
    bar.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>我的';
    bar.addEventListener('click',function(){window.__gotoTab('me');});
    pane.insertBefore(bar,pane.firstChild);
  }
  function jumpTop(){
    var de=document.documentElement,bd=document.body;
    try{de.classList.add('no-scroll-anim');}catch(e){}
    try{void de.offsetHeight;}catch(e){}
    try{window.scrollTo({top:0,left:0,behavior:'instant'});}
    catch(e){try{window.scrollTo(0,0);}catch(e2){}}
    try{de.scrollTop=0;}catch(e){}
    try{bd.scrollTop=0;}catch(e){}
    try{requestAnimationFrame(function(){
      try{window.scrollTo({top:0,left:0,behavior:'instant'});}catch(e){try{window.scrollTo(0,0);}catch(e2){}}
      try{de.scrollTop=0;}catch(e){}
      try{bd.scrollTop=0;}catch(e){}
      try{de.classList.remove('no-scroll-anim');}catch(e){}
    });}catch(e){try{de.classList.remove('no-scroll-anim');}catch(e2){}}
  }
  window.__jumpTop=jumpTop;
  function tabIndex(name){
    var i=TAB_ORDER.indexOf(name);
    return i<0?0:i;
  }
  function syncTabPill(){
    var pill=document.getElementById('tab-pill');
    var nav=pill&&pill.parentNode;
    if(!pill||!nav)return;
    var cur=document.querySelector('.tab.active');
    if(!cur){pill.classList.remove('is-ready');return;}
    var w=cur.offsetWidth,h=cur.offsetHeight;
    var x=cur.offsetLeft,y=cur.offsetTop;
    if(!w||!h||!isFinite(x)||!isFinite(y))return;
    pill.style.width=w+'px';
    pill.style.height=h+'px';
    pill.style.transform='translate('+x+'px,'+y+'px)';
    pill.classList.add('is-ready');
  }
  window.__syncTabPill=syncTabPill;
  var __pillRaf=0;
  function scheduleSyncTabPill(){
    if(__pillRaf)return;
    __pillRaf=requestAnimationFrame(function(){
      __pillRaf=0;
      syncTabPill();
    });
  }
  window.addEventListener('resize',scheduleSyncTabPill);
  window.addEventListener('orientationchange',scheduleSyncTabPill);
  try{
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(scheduleSyncTabPill);
  }catch(e){}
  var REDUCE_MOTION=false;
  try{
    REDUCE_MOTION=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  }catch(e){}
  function switchPane(tabName,dir){
    var panes=document.querySelectorAll('.pane');
    var next=document.getElementById(tabName);
    if(!next)return;
    var cur=null;
    for(var i=0;i<panes.length;i++){
      if(panes[i].classList.contains('active')){cur=panes[i];break;}
    }
    if(cur===next)return;
    var anim=REDUCE_MOTION?null:(dir>0?'pane-in-left':(dir<0?'pane-in-right':'pane-in-fade'));
    for(var i=0;i<panes.length;i++){
      panes[i].classList.remove('active','pane-in-left','pane-in-right','pane-in-fade','pane-out-left','pane-out-right');
    }
    if(anim)next.classList.add('active',anim);
    else next.classList.add('active');
    jumpTop();
    setTimeout(function(){
      var y=window.pageYOffset||document.documentElement.scrollTop||0;
      if(y>2&&!(window.__calAlignAt&&Date.now()-window.__calAlignAt<900))jumpTop();
    },160);
    if(anim){
      setTimeout(function(){
        next.classList.remove('pane-in-left','pane-in-right','pane-in-fade');
      },200);
    }
  }
  function activate(tabName,clickedTab){
    if(!tabName)return;
    if(tabName===lastTab){
      jumpTop();
      return;
    }
    var from=lastTab;
    var dir=tabIndex(tabName)-tabIndex(from);
    setActiveNav(tabName);
    lastTab=tabName;
    window.__curPane=tabName;
    switchPane(tabName,dir);
    ensureSubBack(tabName);
    if(tabName==='calendar'&&window.scrollCalendarToToday)setTimeout(function(){window.scrollCalendarToToday({attempts:6});},220);
    scheduleSyncTabPill();
    if(tabName==='search'){
      setTimeout(function(){
        var inp=document.getElementById('search-input');
        if(inp)inp.focus();
        if(inp&&!inp.value.trim()&&window.__loadTrending)window.__loadTrending();
      },80);
      return;
    }
    if(tabName==='me'){
      if(window.__loadMeStats)window.__loadMeStats();
      if(window.__loadMeLists)window.__loadMeLists();
      return;
    }
    if(tabName==='playback')return;
    if(tabName==='progress'){
      var pg=document.getElementById('progress');
      var g=pg&&pg.querySelector('#progress-grid');
      if(g&&g.querySelector('.pane-loading')&&window.__loadProgress)setTimeout(function(){window.__loadProgress();},0);
      return;
    }
    var partMap={watchlist:'watchlist',calendar:'calendar',history:'history'};
    var part=partMap[tabName];
    if(!part)return;
    setTimeout(function(){
      var loaded=window.__loadedParts||{};
      if(loaded[part]&&!__partFailed(loaded[part])){
        __applyPart(part,loaded[part]);
        if(part==='calendar'){
          try{if(window.__scheduleCalAirTick)window.__scheduleCalAirTick();}catch(e){}
          var ts=Number(loaded[part].__fetchedAt||0);
          if(!ts||Date.now()-ts>12*60*1000){
            window.__fetchPartForTab(part).then(function(d){
              if(!d)return;
              d.__fetchedAt=Date.now();
              __applyPart(part,d);
              __savePartSnap(part,d);
              window.__loadedParts[part]=d;
            }).catch(function(){});
          }
        }
        return;
      }
      var snap=__loadPartSnap(part);
      if(snap)__applyPart(part,snap);
      window.__fetchPartForTab(part).then(function(d){
        if(d){
          window.__loadedParts=window.__loadedParts||{};
          window.__loadedParts[part]=d;
          __applyPart(part,d);
          return;
        }
        var lv=snap||__loadPartSnap(part);
        if(lv){
          __applyPart(part,lv);
          if(window.__toast)window.__toast('上游暂不可用，已显示上次数据',{type:'warn',duration:1800});
          return;
        }
        var p=document.getElementById(tabName);
        if(p)p.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">加载失败</div><div class="cw-empty-sub">请稍后重试</div></div>';
      }).catch(function(){
        var lv=snap||__loadPartSnap(part);
        if(lv)__applyPart(part,lv);
      });
    },0);
  }
  window.__activateTab=activate;
  window.__ensureSubBack=ensureSubBack;
  document.querySelectorAll('.tab').forEach(function(t){
    t.addEventListener('click',function(){activate(t.dataset.tab,t);},{passive:true});
  });
  var meHub=document.getElementById('me');
  if(meHub)meHub.addEventListener('click',function(e){
    var a=e.target&&e.target.closest&&e.target.closest('[data-me-act]');
    if(a){
      var act=a.getAttribute('data-me-act');
      if(act==='summary-month'){if(window.__summarySetPeriod)window.__summarySetPeriod('month');if(window.__openSummary)window.__openSummary();return;}
      if(act==='summary-all'){if(window.__summarySetPeriod)window.__summarySetPeriod('year');if(window.__openSummary)window.__openSummary();return;}
      if(act==='summary'){if(window.__openSummary)window.__openSummary();return;}
      if(act==='settings'){if(typeof cycleTheme==='function')cycleTheme();return;}
      return;
    }
    var c=e.target&&e.target.closest&&e.target.closest('[data-goto]');
    if(!c)return;
    var g=c.getAttribute('data-goto');
    if(g)activate(g,c);
  },{passive:true});
  var ME_FRESH_MS=300000;
  var meStatsLoaded=false,meStatsAt=0,meStatsBusy=null;
  window.__loadMeStats=async function(force){
    var me=document.getElementById('me');
    if(!me)return false;
    if(!force){
      if(meStatsLoaded&&Date.now()-meStatsAt<ME_FRESH_MS)return true;
      if(meStatsBusy)return meStatsBusy;
    }
    var run=(async function(){
      try{
        var r=await fetch('/api/summary?period=month'+(force?'&force=1':''),{credentials:'same-origin',cache:'no-store'});
        var d=null;
        try{d=await r.json();}catch(e){d=null;}
        if(!d)return false;
        // 月度拉取失败时服务端仍可能从 KV 带回 lifetime，不能因 d.error 整卡丢弃
        var life=d.lifetime||{};
        var monthTotal=(Number(d.movies)||0)+(Number(d.shows)||0)+(Number(d.episodes)||0)+(Number(d.hours)||0);
        var lifeTotal=(Number(life.movies)||0)+(Number(life.shows)||0)+(Number(life.episodes)||0)+(Number(life.hours)||0);
        // One automatic force retry when period has data but lifetime is empty
        if(!force&&monthTotal>0&&lifeTotal===0&&!window.__meStatsLifeRetried){
          window.__meStatsLifeRetried=true;
          try{
            var r2=await fetch('/api/summary?period=month&force=1',{credentials:'same-origin',cache:'no-store'});
            var d2=null;
            try{d2=await r2.json();}catch(e){d2=null;}
            if(d2){d=d2;life=d2.lifetime||{};}
          }catch(e){}
        }
        var map={
          'month.movies':d.movies,'month.shows':d.shows,
          'month.uniqueEpisodes':d.uniqueEpisodes!=null?d.uniqueEpisodes:d.episodes,
          'month.hours':d.hours,
          'life.movies':life.movies,'life.shows':life.shows,
          'life.episodes':life.episodes,'life.hours':life.hours
        };
        var painted=0;
        Object.keys(map).forEach(function(k){
          var el=me.querySelector('[data-mestat="'+k+'"]');
          if(el&&map[k]!=null&&map[k]!==''){
            el.textContent=String(map[k]);
            painted++;
          }
        });
        if(painted){
          meStatsLoaded=true;
          meStatsAt=Date.now();
        }
        return painted>0;
      }catch(err){return false;}
    })();
    if(!force){
      meStatsBusy=run;
      run.then(function(){if(meStatsBusy===run)meStatsBusy=null;},function(){if(meStatsBusy===run)meStatsBusy=null;});
    }
    return run;
  };
  var meListsLoaded={},meListsPainted=false,meListsAt=0,meListsBusy=null;
  function meExtractItems(html, cap, opts){
    if(!html)return [];
    opts=opts||{};
    try{
      var doc=new DOMParser().parseFromString('<div>'+html+'</div>','text/html');
      var nodes=doc.querySelectorAll('.item');
      var arr=[];
      var today='';
      if(opts.fromToday){
        try{
          var now=new Date();
          var bj=new Date(now.getTime()+8*3600*1000);
          today=bj.getUTCFullYear()+'-'+String(bj.getUTCMonth()+1).padStart(2,'0')+'-'+String(bj.getUTCDate()).padStart(2,'0');
        }catch(e){today='';}
      }
      for(var i=0;i<nodes.length&&arr.length<cap;i++){
        var n=nodes[i];
        if(opts.fromToday&&today){
          var col=n.closest?n.closest('.cal-day-col'):null;
          var dayAttr=n.getAttribute('data-air-day')||'';
          if(!dayAttr&&col)dayAttr=col.getAttribute('data-day')||'';
          if(dayAttr&&dayAttr<today)continue;
          if(col&&col.classList&&col.classList.contains('is-past'))continue;
        }
        if(opts.hideTimeBadge){
          try{
            var badge=n.querySelector&&n.querySelector('.cal-time-badge');
            if(badge)badge.remove();
          }catch(e){}
        }
        arr.push(n.outerHTML);
      }
      return arr;
    }catch(e){return [];}
  }
  function meFillList(pid, cards){
    var box=document.getElementById('me-list-'+pid);
    if(!box)return;
    if(!cards||!cards.length){box.innerHTML='<div class="me-list-empty">暂无内容</div>';return;}
    box.innerHTML=cards.join('');
    try{if(window.__scheduleEnrich)window.__scheduleEnrich();}catch(e){}
  }
  function mePartHtmlOk(html){
    return !!(html&&String(html).indexOf('暂时无法加载')<0);
  }
  function meKeepOld(pid, st){
    if(meListsLoaded[pid]&&meListsLoaded[pid].length){
      if(!meListsPainted)meFillList(pid,meListsLoaded[pid]);
      return true;
    }
    return false;
  }
  window.__loadMeLists=async function(force){
    var me=document.getElementById('me');
    if(!me)return {ok:0,cache:0,fail:0};
    if(!force){
      if(meListsPainted&&meListsAt&&Date.now()-meListsAt<ME_FRESH_MS)return {ok:0,cache:0,fail:0,skipped:true};
      if(meListsBusy)return meListsBusy;
    }
    var run=(async function(){
      var st={ok:0,cache:0,fail:0,hint:''};
      var full=force||!meListsPainted||!meListsAt||(Date.now()-meListsAt>=ME_FRESH_MS);
      function already(pid){return !full&&meListsLoaded[pid];}
      async function loadPartPair(pair){
        var pid=pair[0],field=pair[1],srcKey=pid+'Source';
        if(already(pid)){if(!meListsPainted)meFillList(pid,meListsLoaded[pid]);return;}
        try{
          var d=null;
          if(force&&window.__fetchPart)d=await window.__fetchPart(pid,true);
          else if(window.__fetchPartForTab)d=await window.__fetchPartForTab(pid);
          if(d&&d.refreshHint&&!st.hint)st.hint=String(d.refreshHint);
          var html=d&&typeof d[field]==='string'?d[field]:'';
          var liveOk=mePartHtmlOk(html);
          if(force&&d&&!liveOk){try{delete window.__loadedParts[pid];}catch(e){}}
          var fromSnap=false;
          if(!liveOk&&window.__loadPartSnap){
            var snap=window.__loadPartSnap(pid);
            if(snap&&mePartHtmlOk(snap[field])){html=snap[field];fromSnap=true;}
          }
          if(!liveOk&&!fromSnap){
            st.fail++;
            if(!meKeepOld(pid,st)){meListsLoaded[pid]=[];meFillList(pid,[]);}
            return;
          }
          var cards=meExtractItems(html,16,pid==='calendar'?{fromToday:true,hideTimeBadge:true}:null);
          var prevCards=meListsLoaded[pid];
          var sameCards=!!(prevCards&&prevCards.length===cards.length&&prevCards.join('')===cards.join(''));
          meListsLoaded[pid]=cards;
          if(!sameCards||!meListsPainted)meFillList(pid,cards);
          if(liveOk&&force&&window.__savePartSnap&&d){try{window.__savePartSnap(pid,d);}catch(e){}}
          if(!liveOk)st.cache++;
          else if(d&&(d[srcKey]==='cache'||d.activityUnchanged===true))st.cache++;
          else st.ok++;
        }catch(e){
          st.fail++;
          if(!meKeepOld(pid,st)){meListsLoaded[pid]=[];meFillList(pid,[]);}
        }
      }
      async function loadProgress(){
        if(already('progress')){if(!meListsPainted)meFillList('progress',meListsLoaded['progress']);return;}
        try{
          var r=await fetch('/api/progress?mode=fragment&tab=ongoing&limit=16'+(force?'&force=1':''),{credentials:'same-origin',cache:force?'no-store':'default'});
          var html=await r.text();
          var bad=!r.ok||r.headers.get('X-Error')==='1';
          if(bad||!html){st.fail++;if(!meKeepOld('progress',st)){meListsLoaded['progress']=[];meFillList('progress',[]);}return;}
          var cards=meExtractItems(html,16);
          var prevP=meListsLoaded['progress'];
          var sameP=!!(prevP&&prevP.length===cards.length&&prevP.join('')===cards.join(''));
          meListsLoaded['progress']=cards;
          if(!sameP||!meListsPainted)meFillList('progress',cards);
          st.ok++;
        }catch(e){
          st.fail++;
          if(!meKeepOld('progress',st)){meListsLoaded['progress']=[];meFillList('progress',[]);}
        }
      }
      var pairs=[['history','historyHtml'],['watchlist','watchlistHtml'],['calendar','calendarHtml']];
      if(force){
        /* 强刷时串行 + 间隔，降低并发打满 Trakt */
        for(var i=0;i<pairs.length;i++){
          if(i)await new Promise(function(r){setTimeout(r,900);});
          await loadPartPair(pairs[i]);
        }
        await new Promise(function(r){setTimeout(r,400);});
        await loadProgress();
      }else{
        await Promise.allSettled(pairs.map(function(p){return loadPartPair(p);}).concat([loadProgress()]));
      }
      meListsPainted=true;
      meListsAt=Date.now();
      return st;
    })();
    if(!force){
      meListsBusy=run;
      run.then(function(){if(meListsBusy===run)meListsBusy=null;},function(){if(meListsBusy===run)meListsBusy=null;});
    }
    return run;
  };
  window.__invalidateMeData=function(){
    meStatsLoaded=false;
    meStatsAt=0;
    meListsLoaded={};
    meListsPainted=false;
    meListsAt=0;
    if(window.__curPane==='me'){
      clearTimeout(window.__meSoftRefreshT);
      window.__meSoftRefreshT=setTimeout(function(){
        if(window.__curPane!=='me'||document.hidden)return;
        if(window.__loadMeStats)window.__loadMeStats(true);
        if(window.__loadMeLists)window.__loadMeLists();
      },1200);
    }
  };
  setTimeout(function(){if(window.__loadMeStats)window.__loadMeStats();if(window.__loadMeLists)window.__loadMeLists();},360);
  requestAnimationFrame(function(){
    syncTabPill();
    setTimeout(syncTabPill,120);
  });
})();
(function(){var parts=['watchlist','calendar','history'];for(var i=0;i<parts.length;i++){try{var p=parts[i];window.__loadedParts=window.__loadedParts||{};if(window.__loadedParts[p])continue;var snap=__loadPartSnap(p);if(snap&&!__partFailed(snap))__applyPart(p,snap);}catch(e){}}})();
(function(){var order=['watchlist','calendar','history'];function start(){if(document.hidden)return;var loaded=window.__loadedParts||{};for(var i=0;i<order.length;i++){(function(p){if(loaded[p]&&!__partFailed(loaded[p]))return;__fetchPartForTab(p).then(function(d){if(d)__applyPart(p,d);}).catch(function(){});})(order[i]);}}if(window.requestIdleCallback)window.requestIdleCallback(start,{timeout:1500});else setTimeout(start,300);})();
async function logout(){
  if(!(await __confirm({icon:'➜]',title:'退出登录',message:'确定要退出当前 Trakt 账号吗？',okText:'退出',cancelText:'取消',tone:'warn'})))return;
  try{localStorage.removeItem('mt:pb6');localStorage.removeItem('mt:meta');}catch(e){}
  var r;
  try{
    r=await fetch('/auth/logout',{method:'POST',credentials:'same-origin'});
  }catch(e){
    __errToast('退出失败',new Error('网络连接失败'));
    return;
  }
  if(!r.ok){
    __errToast('退出失败',new Error('HTTP '+r.status));
    return;
  }
  __toast('已退出登录',{type:'success',duration:1200});
  setTimeout(function(){location.href='/login';},350);
}
window.logout=logout;
async function loadMoreHistory(btn){
  if(!btn||btn.disabled)return;
  btn.disabled=true;btn.textContent='加载中…';
  var page=parseInt(btn.dataset.page||'2',10)||2;
  try{
    var r=await fetch('/api/more?type=history&page='+page);
    if(!r.ok)throw new Error('HTTP '+r.status);
    var html=await r.text();
    var wrap=document.querySelector('#history .hist-days');
    if(!wrap)throw new Error('no wrap');
    var tmp=document.createElement('div');tmp.innerHTML=html||'';
    var groups=[].slice.call(tmp.querySelectorAll('.hist-day'));
    var added=0;
    groups.forEach(function(g){
      var day=g.getAttribute('data-day');
      var incoming=[].slice.call(g.querySelectorAll('.hist-day-grid > .item'));
      if(!incoming.length)return;
      var exist=null;
      [].some.call(wrap.querySelectorAll('.hist-day'),function(x){
        if(x.getAttribute('data-day')===day){exist=x;return true;}
        return false;
      });
      if(exist){
        var grid=exist.querySelector('.hist-day-grid');
        if(grid)incoming.forEach(function(c){grid.appendChild(c);added++;});
        var cnt=exist.querySelector('.hist-day-count');
        if(cnt&&grid)cnt.textContent=grid.children.length+' 个项目';
      }else{
        var inserted=false;
        var kids=[].slice.call(wrap.children);
        for(var i=0;i<kids.length;i++){
          var kd=kids[i].getAttribute('data-day');
          var before=(kd==='unknown')?true:(day!=='unknown'&&day>kd);
          if(before){wrap.insertBefore(g,kids[i]);inserted=true;break;}
        }
        if(!inserted)wrap.appendChild(g);
        added+=incoming.length;
      }
    });
    if(window.__scheduleEnrich)window.__scheduleEnrich();
    if(r.headers.get('X-Has-More')==='true'){
      btn.dataset.page=page+1;btn.disabled=false;btn.textContent='加载更多';
    }else{
      btn.textContent='已经到底啦';btn.disabled=true;btn.style.opacity='0.5';btn.style.cursor='default';
    }
  }catch(e){
    btn.textContent='加载失败，点击重试';btn.disabled=false;
    if(window.__toastOnce)__toastOnce('more','加载失败，请稍后重试',{type:'warn',duration:2400});
  }
}
window.loadMoreHistory=loadMoreHistory;
async function loadMoreContinue(btn){
  if(!btn)return;
  btn.disabled=true;btn.textContent='加载中…';
  var page=parseInt(btn.dataset.page||'2',10)||2;
  try{
    if(!window.__cwMoreCache)window.__cwMoreCache={ts:Date.now(),pages:{},hasMoreAfter:{}};
    var cache=window.__cwMoreCache;
    var html='',hasMore=false;
    if(cache.pages[page]!=null&&(Date.now()-(cache.ts||0))<5*60*1000){
      html=cache.pages[page]||'';
      hasMore=!!cache.hasMoreAfter[page];
    }else{
      var r=await fetch('/api/more?type=playback&page='+page+'&limit=20&mode=grid');
      if(!r.ok)throw new Error('HTTP '+r.status);
      html=await r.text();
      hasMore=r.headers.get('X-Has-More')==='true';
      cache.pages[page]=html||'';
      cache.hasMoreAfter[page]=hasMore;
      cache.ts=Date.now();
    }
    var grid=document.getElementById('cw-modal-grid');
    if(grid&&html&&html.trim()&&html.indexOf('暂时没有继续观看')<0&&html.indexOf('class="empty"')<0){
      var tmp=document.createElement('div');tmp.innerHTML=html;
      var existing=new Set();
      grid.querySelectorAll('.cw-card .cw-title, .item .name, .cw-title').forEach(function(el){
        if(el&&el.textContent)existing.add(el.textContent.trim());
      });
      tmp.querySelectorAll('.cw-card, .item').forEach(function(card){
        var t=card.querySelector('.cw-title, .name');
        var name=t?t.textContent.trim():'';
        if(name&&existing.has(name))card.remove();
        else if(name)existing.add(name);
      });
      if(tmp.innerHTML.trim())grid.insertAdjacentHTML('beforeend',tmp.innerHTML);
    }
    if(window.__scheduleEnrich)window.__scheduleEnrich();
    if(hasMore&&html&&html.trim()){
      btn.dataset.page=String(page+1);
      btn.disabled=false;btn.textContent='加载更多';btn.style.opacity='';btn.style.cursor='';
    }else{
      btn.textContent='已经到底啦';btn.disabled=true;btn.style.opacity='0.5';btn.style.cursor='default';
    }
  }catch(e){
    btn.textContent='加载失败，点击重试';btn.disabled=false;
  }
}
window.loadMoreContinue=loadMoreContinue;
async function onWatchlistSortChange(sort){const grid=document.getElementById('watchlist-grid'),pane=document.getElementById('watchlist');if(grid)grid.innerHTML='<div class="pane-loading has-sk" style="padding:18px 0">'+__skGrid(6)+'<div class="loading-note">加载中</div></div>';const oldMore=pane?pane.querySelector('.load-more-wrap'):null;if(oldMore)oldMore.remove();try{const r=await fetch('/api/more?type=watchlist&page=1&sort='+encodeURIComponent(sort));if(!r.ok)throw new Error('HTTP '+r.status);const htmlText=await r.text();if(grid)grid.innerHTML=htmlText||emptyWatchlistInner();const hasMore=r.headers.get('X-Has-More')==='true';if(hasMore&&pane&&grid){const wrap=document.createElement('div');wrap.className='load-more-wrap';wrap.innerHTML='<button class="load-more" data-page="2" data-sort="'+sort+'" onclick="loadMoreWatchlist(this)">加载更多</button>';pane.appendChild(wrap);}if(window.__scheduleEnrich)window.__scheduleEnrich();}catch(e){if(grid)grid.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">加载失败</div><div class="cw-empty-sub">请稍后重试</div></div>';}}
window.onWatchlistSortChange=onWatchlistSortChange;
function emptyWatchlistInner(){return '<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">待看列表是空的</div><div class="cw-empty-sub">把想看的电影或剧集加入待看，这里就会显示</div></div>';}
async function loadMoreWatchlist(btn){return __loadMore(btn,'#watchlist-grid','/api/more?type=watchlist&page='+parseInt(btn.dataset.page||'2')+'&sort='+encodeURIComponent(btn.dataset.sort||'added'));}
window.loadMoreWatchlist=loadMoreWatchlist;
async function __loadMore(btn,gridSel,url){btn.disabled=true;btn.textContent='加载中…';try{const r=await fetch(url);if(!r.ok)throw new Error('HTTP '+r.status);const html=await r.text();const grid=document.querySelector(gridSel);if(grid)grid.insertAdjacentHTML('beforeend',html);if(window.__scheduleEnrich)window.__scheduleEnrich();if(r.headers.get('X-Has-More')==='true'){btn.dataset.page=parseInt(btn.dataset.page||'2')+1;btn.disabled=false;btn.textContent='加载更多';}else{btn.textContent='已经到底啦';btn.disabled=true;btn.style.opacity='0.5';btn.style.cursor='default';}}catch(e){btn.textContent='加载失败，点击重试';btn.disabled=false;if(window.__toastOnce)__toastOnce('more','加载失败，请稍后重试',{type:'warn',duration:2400});}}
document.addEventListener('click',async(e)=>{const btn=e.target.closest('[data-wl-remove-id]');if(!btn)return;e.preventDefault();e.stopPropagation();if(btn.disabled)return;const type=btn.dataset.wlRemoveType,id=btn.dataset.wlRemoveId;if(!type||!id)return;const item=btn.closest('.item'),nameEl=item?item.querySelector('.name'):null,name=nameEl?nameEl.textContent:'';if(!(await __confirm({icon:'🗑',title:'移除待看',message:'确定要把「'+(name||'该条目')+'」从待看列表移除吗？',okText:'移除',tone:'danger'})))return;const prevText=btn.textContent;btn.disabled=true;btn.textContent='…';try{await __enqueueWrite(async()=>{await __apiWrite('/api/watchlist/remove',{type,id},{okMsg:'已移出待看列表',failPrefix:'移除失败'});__fadeRemoveCard(btn.closest('.item'));});}catch(err){btn.disabled=false;btn.textContent=prevText;__errToast('移除失败',err);}},true);
function __ensureCwSheet(){
  var el=document.getElementById('cw-sheet');
  if(el)return el;
  el=document.createElement('div');
  el.id='cw-sheet';
  el.className='cw-sheet';
  el.innerHTML='<div class="cw-sheet-backdrop" data-cw-sheet-close="1"></div><div class="cw-sheet-panel" role="menu"><div class="cw-sheet-title" id="cw-sheet-title"></div><button type="button" class="cw-sheet-item" id="cw-sheet-hide">移除进度</button><button type="button" class="cw-sheet-item danger" id="cw-sheet-drop">弃看剧集</button><button type="button" class="cw-sheet-item" id="cw-sheet-watched" style="display:none">标记为已看</button><button type="button" class="cw-sheet-item cw-sheet-cancel" data-cw-sheet-close="1">取消</button></div>';
  document.body.appendChild(el);
  el.addEventListener('click',function(ev){
    if(ev.target.closest('[data-cw-sheet-close]')){__closeCwSheet();return;}
  });
  var hideBtn=el.querySelector('#cw-sheet-hide');
  if(hideBtn){
    hideBtn.addEventListener('click',function(ev){
      ev.preventDefault();
      ev.stopPropagation();
      var id=el.dataset.dropShowId;
      var name=el.dataset.cwName||'';
      var season=el.dataset.cwSeason||'';
      var episode=el.dataset.cwEpisode||'';
      var mediaType=el.dataset.cwMediaType||'';
      var mediaId=el.dataset.cwMediaId||'';
      var playbackId=el.dataset.cwPlaybackId||'';
      if(!id){__closeCwSheet();return;}
      __closeCwSheet();
      setTimeout(function(){
        if(typeof __hideContinueById==='function') __hideContinueById(id,name,season,episode,mediaType,mediaId,playbackId);
      },80);
    });
  }
  var dropBtn=el.querySelector('#cw-sheet-drop');
  if(dropBtn){
    dropBtn.addEventListener('click',function(ev){
      ev.preventDefault();
      ev.stopPropagation();
      var id=el.dataset.dropShowId;
      var name=el.dataset.cwName||'';
      if(!id){__closeCwSheet();return;}
      __closeCwSheet();
      setTimeout(function(){
        if(typeof __dropShowById==='function') __dropShowById(id,name);
      },80);
    });
  }
  return el;
}
function __closeCwSheet(){
  var el=document.getElementById('cw-sheet');
  if(!el)return;
  el.classList.remove('open');
  el.style.display='none';
  document.body.style.overflow='';
  requestAnimationFrame(function(){
    if(!el.classList.contains('open')) el.style.display='';
  });
}
document.addEventListener('click',function(e){
  var more=e.target.closest('.cw-more');
  if(more){
    e.preventDefault();
    e.stopPropagation();
    var id=more.getAttribute('data-cw-drop-id');
    if(!id)return;
    var name=more.getAttribute('data-cw-name')||'';
    var season=more.getAttribute('data-cw-season')||'';
    var episode=more.getAttribute('data-cw-episode')||'';
    var mediaType=more.getAttribute('data-cw-media-type')||'';
    var mediaId=more.getAttribute('data-cw-media-id')||'';
    var playbackId=more.getAttribute('data-cw-playback-id')||'';
    if(!name){
      var card=more.closest('.cw-card')||more.closest('.item');
      var te=card?(card.querySelector('.cw-title')||card.querySelector('.name')):null;
      if(te)name=(te.textContent||'').trim();
    }
    if(typeof __openCwSheet==='function') __openCwSheet(id,name,season,episode,mediaType,mediaId,playbackId);
    return;
  }
  var hideBtn=e.target.closest('[data-cw-hide]');
  if(hideBtn){
    e.preventDefault();
    e.stopPropagation();
    var id=hideBtn.getAttribute('data-cw-drop-id');
    if(!id)return;
    var name=hideBtn.getAttribute('data-cw-name')||'';
    var season=hideBtn.getAttribute('data-cw-season')||'';
    var episode=hideBtn.getAttribute('data-cw-episode')||'';
    var mediaType=hideBtn.getAttribute('data-cw-media-type')||'';
    var mediaId=hideBtn.getAttribute('data-cw-media-id')||'';
    var playbackId=hideBtn.getAttribute('data-cw-playback-id')||'';
    if(typeof __hideContinueById==='function') __hideContinueById(id,name,season,episode,mediaType,mediaId,playbackId);
    return;
  }
  var dropBtn=e.target.closest('[data-cw-drop]');
  if(dropBtn){
    e.preventDefault();
    e.stopPropagation();
    var id2=dropBtn.getAttribute('data-cw-drop-id');
    if(!id2)return;
    var name2=dropBtn.getAttribute('data-cw-name')||'';
    if(typeof __dropShowById==='function') __dropShowById(id2,name2);
    return;
  }
},true);
document.addEventListener('keydown',function(e){
  if(e.key==='Escape')__closeCwSheet();
});
async function __hideContinueById(id, name, season, episode, mediaType, mediaId, playbackId){
  id=String(id||'').trim();
  if(!id)return;
  name=(name||'').trim();
  var s=season!=null&&season!==''?Number(season):0;
  var e=episode!=null&&episode!==''?Number(episode):0;
  var mt=(mediaType||'episode')+'';
  var mid=mediaId!=null&&mediaId!==''?Number(mediaId):0;
  var pbId=playbackId!=null&&playbackId!==''?Number(playbackId):0;
  if(!(await __confirm({icon:'⌫',title:'移除进度',message:'确定要移除「'+(name||'该剧')+'」的观看进度吗？移除后将从继续观看消失，之后再看或出新集会自动回来；日历与观看历史保留。',okText:'移除进度',tone:'warn'})))return;
  try{
    await __enqueueTrakt(async()=>{
      const payload={id:Number(id),season:s,episode:e};
      if(mid>0&&(mt==='episode'||mt==='movie')){payload.type=mt;payload.mediaId=mid;}
      if(pbId>0) payload.playbackId=pbId;
      await __apiWrite('/api/hide-continue',payload,{okMsg:'已移除进度',failPrefix:'移除失败'});
      document.querySelectorAll('[data-cw-drop-id="'+id+'"]').forEach(function(b){
        const card=b.closest('.item')||b.closest('.cw-card');
        if(card)__fadeRemoveCard(card);
      });
      if(window.__loadedParts){
        delete window.__loadedParts.playback;
        delete window.__loadedParts.all;
      }
      try{
        fetch('/api/home-data?part=playback',{credentials:'same-origin',cache:'no-store'})
          .then(function(r){return r.ok?r.json():null;})
          .then(function(d){
            if(!d)return;
            if(window.__applyPlayback)window.__applyPlayback(d,false);
            else if(d.playbackHScrollHtml){
              var el=document.getElementById('playback-hscroll');
              if(el)el.innerHTML=d.playbackHScrollHtml;
            }
            try{if(window.__lsSet)window.__lsSet('mt:pb6',d,MT_PB_SNAP_TTL);}catch(e){}
          }).catch(function(){});
      }catch(e){}
    });
  }catch(err){
    __errToast('移除失败',err);
  }
}
function __openCwSheet(id,name,season,episode,mediaType,mediaId,playbackId){
  var el=__ensureCwSheet();
  el.dataset.dropShowId=id||'';
  el.dataset.cwName=name||'';
  el.dataset.cwSeason=season!=null?String(season):'';
  el.dataset.cwEpisode=episode!=null?String(episode):'';
  el.dataset.cwMediaType=mediaType||'';
  el.dataset.cwMediaId=mediaId!=null?String(mediaId):'';
  el.dataset.cwPlaybackId=playbackId!=null?String(playbackId):'';
  var t=el.querySelector('#cw-sheet-title');
  if(t)t.textContent=name||'更多操作';
  var dropBtn=el.querySelector('#cw-sheet-drop');
  var watchedBtn=el.querySelector('#cw-sheet-watched');
  var isMovie=(mediaType==='movie');
  if(dropBtn) dropBtn.style.display=isMovie?'none':'';
  if(watchedBtn){
    watchedBtn.style.display=isMovie?'':'none';
    watchedBtn.onclick=function(ev){
      ev.preventDefault();ev.stopPropagation();
      __closeCwSheet();
      setTimeout(function(){
        if(typeof markWatched==='function') markWatched(mediaType,mediaId);
      },80);
    };
  }
  el.style.display='';
  el.classList.add('open');
  document.body.style.overflow='hidden';
}
async function __dropShowById(id, name){
  id=String(id||'').trim();
  if(!id)return;
  name=(name||'').trim();
  if(!(await __confirm({icon:'🗑',title:'弃看剧集',message:'确定要弃看「'+(name||'该剧')+'」吗？弃看后将从追剧日历和继续观看中移除，观看历史保留。',okText:'弃看',tone:'danger'})))return;
  try{
    await __enqueueTrakt(async()=>{
      await __apiWrite('/api/drop-show',{id:Number(id)},{okMsg:'已弃看剧集',failPrefix:'弃看失败'});
      try{
        var ds=JSON.parse(localStorage.getItem('mt:dropped')||'[]');
        if(!Array.isArray(ds))ds=[];
        if(ds.indexOf(String(id))<0)ds.push(String(id));
        localStorage.setItem('mt:dropped',JSON.stringify(ds.slice(-200)));
      }catch(e){}
      document.querySelectorAll('.cw-card [data-cw-drop-id="'+id+'"]').forEach(function(b){
        const card=b.closest('.item');
        if(card)__fadeRemoveCard(card);
      });
      document.querySelectorAll('[data-drop-show-id="'+id+'"]').forEach(function(b){
        const card=b.closest('.item');
        if(card)__fadeRemoveCard(card);
      });
      if(window.__loadedParts){
        delete window.__loadedParts.calendar;
        delete window.__loadedParts.playback;
        delete window.__loadedParts.all;
      }
      try{
        fetch('/api/home-data?part=calendar',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
          if(!d||!d.calendarHtml)return;
          var cal=document.getElementById('calendar');
          if(!cal)return;
          cal.innerHTML=d.calendarHtml;
          try{
            var dropped=JSON.parse(localStorage.getItem('mt:dropped')||'[]');
            if(Array.isArray(dropped)&&dropped.length){
              dropped.forEach(function(did){
                cal.querySelectorAll('[data-drop-show-id="'+did+'"]').forEach(function(b){
                  var card=b.closest('.item');
                  if(card){
                    var day=card.closest('.day');
                    card.remove();
                    if(day&&!day.querySelector('.item'))day.remove();
                  }
                });
              });
            }
          }catch(e){}
          if(window.__scheduleEnrich)window.__scheduleEnrich();
        }).catch(function(){});
        fetch('/api/home-data?part=playback',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
          if(!d||!d.playbackHScrollHtml)return;
          var el=document.getElementById('playback-hscroll');
          if(el)el.innerHTML=d.playbackHScrollHtml;
          if(window.__scheduleEnrich)window.__scheduleEnrich();
        }).catch(function(){});
      }catch(e){}
    });
  }catch(err){
    __errToast('弃看失败',err);
  }
}
window.__dropShowById=__dropShowById;
document.addEventListener('click',async(e)=>{
  const btn=e.target.closest('[data-drop-show-id]');
  if(!btn)return;
  if(btn.closest('#cw-sheet'))return;
  if(btn.style&&btn.style.opacity==='0')return;
  e.preventDefault();
  e.stopPropagation();
  if(btn.disabled)return;
  const id=btn.dataset.dropShowId;
  if(!id)return;
  const item=btn.closest('.item');
  const nameEl=item?(item.querySelector('.cw-title')||item.querySelector('.name')):null;
  const name=nameEl?nameEl.textContent.trim().split(/\s+第/)[0]:'';
  await __dropShowById(id,name);
},true);
function __updateSeasonMeta(block) {
  try {
    var body = block.querySelector('.season-body');
    var cur = block.querySelector('.season-pick-opt.on');
    if (!body || !cur) return;
    var total = Number(body.dataset.epTotal || cur.dataset.epTotal || 0);
    var watchedN = body.querySelectorAll('.ep-card.watched').length;
    var meta = cur.querySelector('.season-pick-meta');
    if (meta && total > 0) meta.textContent = watchedN + ' / ' + total + ' 集';
  } catch (e) {}
  try { __renderQuickPick(block); } catch (e) {}
}
function __renderQuickPick(block) {
  try {
    if (!block) return;
    var panel = block.querySelector('.ep-quick-panel');
    if (!panel) return;
    var body = block.querySelector('.season-body');
    var cards = body ? body.querySelectorAll('.ep-card[data-num]') : [];
    if (!cards.length) {
      panel.innerHTML = '<div class="ep-quick-empty">暂无可选集数</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var n = c.getAttribute('data-num');
      var w = c.classList.contains('watched') ? ' watched' : '';
      html += '<button type="button" class="ep-quick-chip' + w + '" data-jump="' + __esc(n) + '" title="第 ' + __esc(n) + ' 集">' + __esc(n) + '</button>';
    }
    panel.innerHTML = html;
  } catch (e) {}
}
document.addEventListener('click', function (e) {
  var qbtn = e.target.closest('.ep-quick-btn');
  if (qbtn) {
    e.preventDefault(); e.stopPropagation();
    var block = qbtn.closest('.seasons-block');
    if (!block) return;
    block.classList.toggle('quick-open');
    if (block.classList.contains('quick-open')) __renderQuickPick(block);
    return;
  }
  var chip = e.target.closest('.ep-quick-chip');
  if (chip) {
    e.preventDefault(); e.stopPropagation();
    var block = chip.closest('.seasons-block');
    if (!block) return;
    var body = block.querySelector('.season-body');
    var card = body && body.querySelector('.ep-card[data-num="' + chip.dataset.jump + '"]');
    if (!card) return;
    block.classList.remove('quick-open');
    try {
      card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    } catch (err) {
      if (card.scrollIntoView) card.scrollIntoView();
    }
    card.classList.remove('jump-flash');
    void card.offsetWidth;
    card.classList.add('jump-flash');
    setTimeout(function () { card.classList.remove('jump-flash'); }, 1600);
  }
});
function __syncStatusWithSeason(body){
  try{
    var wrap=document.getElementById('modal-body');
    if(!wrap||!body) return;
    var slot=wrap.querySelector('[data-trakt-slot="status"]');
    if(!slot) return;
    var n=body.querySelectorAll('.ep-card.watched').length;
    if(!n) return;
    slot.className='d-status done';
    slot.innerHTML='<div class="d-status-icon">✓</div><div class="d-status-body"><div class="d-status-title">已观看</div><div class="d-status-sub">本季已看 '+n+' 集</div></div>';
  }catch(e){}
}
function __loadSeasonEps(block, seasonNum, epTotal, force, afterLoad) {
  if (!block || seasonNum == null || seasonNum === '') return;
  var body = block.querySelector('.season-body');
  if (!body) return;
  if (body.dataset.loaded && !force) return;
  if (body.dataset.loading) return;
  body.dataset.loading = '1';
  body.innerHTML = __loadingBlock('grid3', '正在加载剧集');
  fetch('/api/season?show=' + encodeURIComponent(block.dataset.show || '') + '&season=' + encodeURIComponent(seasonNum) + '&tmdb=' + encodeURIComponent(block.dataset.tmdb || '') + '&slug=' + encodeURIComponent(block.dataset.slug || ''))
    .then(function(r) { return r.ok ? r.text() : ''; })
    .then(function(html) {
      body.innerHTML = html;
      __syncStatusWithSeason(body);
      try {
        var bgEl = document.querySelector('.detail-bg');
        var bgSrc = bgEl && (bgEl.getAttribute('src') || '');
        if (bgSrc) {
          var phs = body.querySelectorAll('.ep-still-ph[data-bg-fallback]');
          for (var pi = 0; pi < phs.length; pi++) {
            var ph = phs[pi];
            var img = document.createElement('img');
            img.src = bgSrc;
            img.loading = 'lazy';
            img.decoding = 'async';
            img.alt = '';
            img.className = 'ep-bg-fallback';
            ph.replaceWith(img);
          }
        }
      } catch (e) {}
      body.dataset.loaded = '1';
      body.dataset.season = String(seasonNum);
      body.dataset.epTotal = String(epTotal || 0);
      delete body.dataset.loading;
      __updateSeasonMeta(block);
      if (typeof afterLoad === 'function') { try { afterLoad(body); } catch (e) {} }
    })
    .catch(function() {
      body.innerHTML = '<div class="modal-error" style="padding:20px">加载失败，请重试</div>';
      delete body.dataset.loading;
    });
}
function __selectSeason(block, opt) {
  if (!block || !opt) return;
  var opts = block.querySelectorAll('.season-pick-opt');
  for (var i = 0; i < opts.length; i++) opts[i].classList.remove('on');
  opt.classList.add('on');
  var label = block.querySelector('.season-pick-cur');
  var nameEl = opt.querySelector('.season-pick-name');
  if (label && nameEl) label.textContent = nameEl.textContent;
  __loadSeasonEps(block, opt.dataset.season, opt.dataset.epTotal, true);
}
document.addEventListener('click', function(e) {
  var pick = e.target.closest('.season-pick');
  if (pick) {
    var btn = e.target.closest('.season-pick-btn');
    var opt = e.target.closest('.season-pick-opt');
    if (btn) {
      e.preventDefault();
      pick.classList.toggle('open');
      return;
    }
    if (opt) {
      e.preventDefault();
      pick.classList.remove('open');
      __selectSeason(pick.closest('.seasons-block'), opt);
      return;
    }
    return;
  }
  var open = document.querySelectorAll('.season-pick.open');
  for (var j = 0; j < open.length; j++) open[j].classList.remove('open');
});
document.addEventListener('keydown', function(e) {
  if (e.key !== 'Escape') return;
  var open = document.querySelectorAll('.season-pick.open');
  for (var j = 0; j < open.length; j++) open[j].classList.remove('open');
});
document.addEventListener('click',async(e)=>{const btn=e.target.closest('[data-watched-id]');if(!btn)return;e.preventDefault();e.stopPropagation();if(btn.disabled)return;const type=btn.dataset.watchedType,id=btn.dataset.watchedId,showId=btn.dataset.watchedShow||'',seasonN=btn.dataset.watchedSeason||'',epNo=btn.dataset.watchedEpisode||'',fa=btn.dataset.watchedFa||'';if(!type||!id)return;const item=btn.closest('.item');const nameEl=item?(item.querySelector('.name')||item.querySelector('.cw-title')):null;const name=nameEl?nameEl.textContent:'';if(!(await __confirm({icon:'✓',title:'标记已看',message:'确定要把「'+(name||'该条目')+'」标记为已看吗？',okText:'标记',tone:'success'})))return;const prev=btn.textContent;btn.disabled=true;btn.textContent='…';try{await __enqueueTrakt(async()=>{const payload={type,id};if(showId)payload.showId=showId;if(seasonN!=='')payload.season=seasonN;if(epNo!=='')payload.number=epNo;if(fa)payload.firstAired=fa;const faMs=fa?Date.parse(fa):NaN;const okMsg=Number.isFinite(faMs)&&faMs>Date.now()?'已本地标记，播出后自动同步到 Trakt':'已标记为已看';await __apiWrite('/api/mark-watched',payload,{okMsg:okMsg,failPrefix:'标记失败'});__fadeRemoveCard(btn.closest('.item'));});}catch(err){btn.disabled=false;btn.textContent=prev;__errToast('标记失败',err);}},true);
document.addEventListener('click',async(e)=>{const btn=e.target.closest('[data-unwatch-id]');if(!btn)return;e.preventDefault();e.stopPropagation();if(btn.disabled)return;const type=btn.dataset.unwatchType,id=btn.dataset.unwatchId;if(!type||!id)return;const item=btn.closest('.item'),nameEl=item?item.querySelector('.name'):null,name=nameEl?nameEl.textContent:'';if(!(await __confirm({icon:'↺',title:'取消观看',message:'确定要取消「'+(name||'该条目')+'」的观看记录吗？',okText:'取消观看',tone:'warn'})))return;const prev=btn.textContent;btn.disabled=true;btn.textContent='…';try{await __enqueueTrakt(async()=>{await __apiWrite('/api/unmark-watched',{type,id},{okMsg:'已取消观看记录',failPrefix:'取消失败'});__fadeRemoveCard(btn.closest('.item'));});}catch(err){btn.disabled=false;btn.textContent=prev;__errToast('取消失败',err);}},true);
var __searchTimer=null,__searchSeq=0;
function __renderSearchItem(it){var emoji=it.type==='movie'?'🎬':'📺';var poster=it.poster?'<img src="'+__esc(__imgProxy(it.poster))+'" loading="lazy" decoding="async" alt="">':'<div class="poster-ph"><span>'+emoji+'</span></div>';var tag=it.type==='movie'?'电影':'剧集';var ov=it.overview?'<div class="overview">'+__esc(it.overview)+'</div>':'';return '<div class="item clickable" data-detail-type="'+it.type+'" data-detail-id="tmdb-'+it.tmdbId+'" role="button" tabindex="0"><div class="poster">'+poster+'</div><div class="info"><div class="name-row"><span class="name">'+__esc(it.title)+'</span></div><div class="meta">'+tag+(it.year?' · '+__esc(String(it.year)):'')+'</div>'+ov+'</div></div>';}
async function __doSearch(q){var box=document.getElementById('search-results');if(!box)return;if(!q){__loadTrending();return;}var seq=++__searchSeq;box.innerHTML='<div class="pane-loading has-sk" style="padding:18px 0">'+__skGrid(6)+'<div class="loading-note">加载中</div></div>';try{var r=await fetch('/api/search?q='+encodeURIComponent(q));if(seq!==__searchSeq)return;if(!r.ok)throw new Error('HTTP '+r.status);var data=await r.json();if(seq!==__searchSeq)return;var items=(data&&data.items)||[];if(!items.length){box.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">没有找到相关结果</div><div class="cw-empty-sub">换个关键词试试</div></div>';return;}box.innerHTML=items.map(__renderSearchItem).join('');}catch(err){if(seq!==__searchSeq)return;box.innerHTML='<div class="empty"><p>搜索失败：'+__esc(err.message)+'</p></div>';}}
var __trendingLoaded=false;
function __isTrendCollapsed(id){try{return localStorage.getItem('mt:trend-col:'+id)==='1';}catch(e){return false;}}
function __wrapTrendingSection(id,title,itemsHtml){var collapsed=__isTrendCollapsed(id);return '<div class="trending-section'+(collapsed?' is-collapsed':'')+'" data-trend-sec="'+id+'"><button type="button" class="trending-head" aria-expanded="'+(collapsed?'false':'true')+'"><span class="trending-head-label">'+title+'</span><svg class="trending-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="trending-body"><div class="h-scroll trending-scroll">'+itemsHtml+'</div></div></div>';}
async function __loadReco(force){try{var r=await fetch('/api/reco'+(force?'?force=1':''));if(!r.ok)return '';var d=await r.json();var items=(d&&d.items)||[];if(!items.length)return '';return __wrapTrendingSection('reco','Trakt 为你推荐',items.map(__renderSearchItem).join(''));}catch(e){return '';}}
async function __loadTrending(force){var box=document.getElementById('search-results');if(!box)return;var inp=document.getElementById('search-input');if(inp&&inp.value.trim())return;if(box.querySelector('.trending-head')&&!force)return;box.innerHTML='<div class="pane-loading has-sk" style="padding:18px 0">'+__skGrid(6)+'<div class="loading-note">正在加载趋势与推荐</div></div>';var parts=await Promise.all([__loadReco(force),(async function(){try{var r=await fetch('/api/trending');if(!r.ok)throw new Error('HTTP '+r.status);var data=await r.json();var items=(data&&data.items)||[];if(!items.length)return '';__trendingLoaded=true;return __wrapTrendingSection('tmdb','TMDB 今日趋势',items.map(__renderSearchItem).join(''));}catch(err){return '';}})()]);var html=(parts[1]||'')+(parts[0]||'');if(!html){box.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">暂无推荐内容</div></div>';return;}box.innerHTML=html;}
document.addEventListener('click',function(e){var head=e.target.closest('#search-results .trending-head');if(!head)return;var sec=head.closest('.trending-section');if(!sec)return;e.preventDefault();e.stopPropagation();var collapsed=sec.classList.toggle('is-collapsed');head.setAttribute('aria-expanded',collapsed?'false':'true');var id=sec.getAttribute('data-trend-sec');if(id){try{localStorage.setItem('mt:trend-col:'+id,collapsed?'1':'0');}catch(err){}}},true);
function __findHScroll(t){
  var el=t&&t.closest?t.closest('.h-scroll, .trending-scroll, .cal-days-row'):null;
  if(el)return el;
  var n=t;
  while(n&&n.nodeType===1&&n!==document.body&&n!==document.documentElement){
    if(n.scrollWidth>n.clientWidth+2){
      var ov=getComputedStyle(n).overflowX;
      if(ov==='auto'||ov==='scroll')return n;
    }
    n=n.parentElement;
  }
  return null;
}
document.addEventListener('wheel',function(e){var sc=__findHScroll(e.target);if(!sc)return;if(Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;if(sc.scrollWidth<=sc.clientWidth+2)return;var atStart=sc.scrollLeft<=0,atEnd=sc.scrollLeft+sc.clientWidth>=sc.scrollWidth-2;if((e.deltaY<0&&atStart)||(e.deltaY>0&&atEnd))return;e.preventDefault();if(sc.__snapT)clearTimeout(sc.__snapT);if(!sc.__snapOff){sc.__snapOff=1;sc.style.scrollSnapType='none';}sc.scrollLeft+=e.deltaY;sc.__snapT=setTimeout(function(){sc.style.scrollSnapType='';sc.__snapOff=0;},160);},{passive:false});
document.addEventListener('scroll',function(e){
  var t=e.target;
  if(!t||!t.classList||t.nodeType!==1)return;
  var strip,row;
  if(t.classList.contains('cal-days-row')){row=t;strip=t.closest('.cal-week-panel')?t.closest('.cal-week-panel').querySelector('.cal-strip'):null;}
  else if(t.classList.contains('cal-strip')){strip=t;row=t.closest('.cal-week-panel')?t.closest('.cal-week-panel').querySelector('.cal-days-row'):null;}
  else return;
  var other=row===t?strip:row;
  if(!other||other.__calSync===t)return;
  other.__calSync=t;
  other.scrollLeft=t.scrollLeft;
  setTimeout(function(){other.__calSync=null;},0);
},true);
window.__loadTrending=__loadTrending;
(function(){var inp=document.getElementById('search-input');if(!inp)return;inp.addEventListener('input',function(){if(__searchTimer)clearTimeout(__searchTimer);var q=inp.value.trim();if(!q){__loadTrending();return;}__searchTimer=setTimeout(function(){__doSearch(q);},380);});inp.addEventListener('keydown',function(e){if(e.key==='Enter'){if(__searchTimer)clearTimeout(__searchTimer);var q=inp.value.trim();if(q)__doSearch(q);else __loadTrending(true);}});})();
document.addEventListener('click',async(e)=>{const btn=e.target.closest('[data-wl-add-detail]');if(!btn)return;e.preventDefault();e.stopPropagation();if(btn.disabled)return;const type=btn.dataset.wlAddDetailType,tmdbId=btn.dataset.wlAddDetail;if(!type||!tmdbId)return;const nameEl=document.querySelector('.detail-title');const name=nameEl?nameEl.textContent:'';if(!(await __confirm({icon:'＋',title:'加入待看',message:'确定要把「'+(name||'该条目')+'」加入待看列表吗？',okText:'加入',tone:'success'})))return;const prevHtml=btn.innerHTML;btn.disabled=true;btn.classList.add('loading');try{await __enqueueWrite(async()=>{await __apiWrite('/api/watchlist/add',{type:type,tmdbId:Number(tmdbId)||tmdbId},{okMsg:'已加入待看列表',failPrefix:'加入失败'});btn.classList.remove('loading');btn.classList.add('active');btn.disabled=true;btn.removeAttribute('data-wl-add-detail');btn.removeAttribute('data-wl-add-detail-type');btn.setAttribute('title','已在待看');btn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="none"><path d="M7 3h10a1 1 0 0 1 1 1v16l-6-3.5L6 20V4a1 1 0 0 1 1-1z"/></svg>';__toast('已加入待看列表',{type:'success'});try{if(window.__loadedParts)delete window.__loadedParts.watchlist;}catch(e){}try{if(typeof fetchPart==='function'){fetchPart('watchlist',true).then(function(d){if(!d)return;if(window.__applyPart)window.__applyPart('watchlist',d);if(window.__savePartSnap)window.__savePartSnap('watchlist',d);if(window.__loadedParts)window.__loadedParts.watchlist=d;}).catch(function(){});}}catch(e){}if(document.getElementById('watchlist-grid')&&typeof onWatchlistSortChange==='function'){try{onWatchlistSortChange('added');}catch(e){}}if(window.__afterWriteSoftRefresh)window.__afterWriteSoftRefresh();});}catch(err){btn.disabled=false;btn.classList.remove('loading');btn.innerHTML=prevHtml;__errToast('加入失败',err);}},true);
var __listModalSections={
  playback:{title:'继续观看',kind:'playback'},
  upcoming:{title:'即将上映',kind:'simpleGrid',listApi:function(){return '/api/upcoming?mode=grid';},gridId:'upcoming-modal-grid'},
  guduo:{title:'骨朵热榜',kind:'tabsGrid',tabsApi:'/api/guduo-list?mode=categories',tabsKey:'categories',tabsParam:'category',noAll:true,defaultCat:'剧集',listApi:function(cat){return '/api/guduo-list?mode=grid&category='+encodeURIComponent(cat||'剧集');},gridId:'guduo-grid',tabsId:'guduo-filter-tabs'},
  'qq-teaser':{title:'国内看点',kind:'tabsGrid',tabsApi:'/api/qq-teaser-list?mode=categories',tabsKey:'categories',tabsParam:'category',noAll:true,defaultCat:'剧集',listApi:function(cat){return '/api/qq-teaser-list?mode=grid&category='+encodeURIComponent(cat||'剧集');},gridId:'qq-teaser-grid',tabsId:'qq-teaser-filter-tabs'},
  theater:{title:'平台剧场',kind:'simpleGrid',listApi:function(){return '/api/theater-list?platform=all&mode=grid';},gridId:'theater-grid'},
  douban:{title:'豆瓣热播',kind:'tabsGrid',tabsApi:'/api/douban-list?mode=categories',tabsKey:'categories',tabsParam:'category',noAll:true,defaultCat:'国产剧',listApi:function(cat){return '/api/douban-list?mode=grid&category='+encodeURIComponent(cat||'国产剧');},gridId:'douban-grid',tabsId:'douban-filter-tabs'}
};
function __openSimpleGridModal(body,cfg){
  var gid=cfg.gridId||'list-modal-grid';
  body.innerHTML='<div id="'+gid+'" class="grid"><div class="pane-loading has-sk" style="padding:14px 0">'+__skGrid(6)+'</div></div>';
  var grid=document.getElementById(gid);
  var url=typeof cfg.listApi==='function'?cfg.listApi():cfg.listApi;
  fetch(url).then(function(r){return r.ok?r.text():'';}).then(function(html){
    if(!grid)return;
    grid.innerHTML=html||'<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">暂无内容</div></div>';
    if(window.__scheduleEnrich)window.__scheduleEnrich();
  }).catch(function(){if(grid)grid.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">加载失败</div><div class="cw-empty-sub">请稍后重试</div></div>';});
}
function __openTabsGridModal(body,cfg){
  var tabsId=cfg.tabsId||'list-filter-tabs';
  var gid=cfg.gridId||'list-modal-grid';
  body.innerHTML='<div id="'+tabsId+'" class="douban-filter-tabs" style="display:none"></div><div id="'+gid+'" class="grid"><div class="pane-loading has-sk" style="padding:14px 0">'+__skGrid(6)+'</div></div>';
  var grid=document.getElementById(gid),tabsBox=document.getElementById(tabsId);
  function loadList(val){
    if(!grid)return;
    grid.innerHTML='<div class="pane-loading has-sk" style="padding:18px 0">'+__skGrid(6)+'<div class="loading-note">加载中</div></div>';
    var url=typeof cfg.listApi==='function'?cfg.listApi(val):cfg.listApi;
    fetch(url).then(function(r){return r.ok?r.text():'';}).then(function(html){
      grid.innerHTML=html||'<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">暂无内容</div></div>';
      if(window.__scheduleEnrich)window.__scheduleEnrich();
    }).catch(function(){grid.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">加载失败</div><div class="cw-empty-sub">请稍后重试</div></div>';});
  }
  loadList(cfg.noAll?(cfg.defaultCat||'剧集'):'all');
  if(!cfg.tabsApi||!tabsBox)return;
  fetch(cfg.tabsApi).then(function(r){return r.ok?r.json():{};}).then(function(d){
    var list=(d&&d[cfg.tabsKey||'categories'])||[];
    if(!list.length)return;
    var counts=(d&&d.counts)||{};
    var param=cfg.tabsParam||'category';
    var defCat=cfg.defaultCat||(list[0]||'all');
    if(counts&&typeof counts[defCat]==='number'&&counts[defCat]<=0){
      for(var x=0;x<list.length;x++){if(counts[list[x]]>0){defCat=list[x];break;}}
    }
    var html='';
    if(!cfg.noAll){html+=window.__catTabBtnHtml('全部',{active:true,dataVal:'all'});}
    for(var i=0;i<list.length;i++){
      var isAct=false;
      if(cfg.noAll){
        if(list[i]===defCat)isAct=true;
        else if(i===0&&list.indexOf(defCat)<0)isAct=true;
      }
      var cnt=counts[list[i]];
      var isEmpty=(typeof cnt==='number'&&cnt<=0);
      html+=window.__catTabBtnHtml(list[i],{active:isAct,empty:isEmpty,dataVal:list[i],title:isEmpty?'今日暂无数据':''});
    }
    tabsBox.innerHTML=html;tabsBox.style.display='';
    tabsBox.classList.add('theater-home-tabs');
    if(cfg.noAll&&defCat!==(cfg.defaultCat||'剧集'))loadList(defCat);
    tabsBox.addEventListener('click',function(e){
      var btn=e.target.closest('.theater-filter-tab,.douban-filter-tab');if(!btn)return;
      tabsBox.querySelectorAll('.theater-filter-tab,.douban-filter-tab').forEach(function(b){b.classList.remove('active');});
      btn.classList.add('active');
      loadList(btn.getAttribute('data-val')||defCat);
    });
  }).catch(function(){});
}
window.openListModal=function(id){
  var cfg=__listModalSections[id];
  if(!cfg)return;
  var modal=document.getElementById('list-modal');
  var title=document.getElementById('list-modal-title');
  var body=document.getElementById('list-modal-body');
  if(!modal||!title||!body)return;
  title.textContent=cfg.title||'';
  body.innerHTML='<div class="pane-loading has-sk" style="padding:14px 0">'+__skGrid(6)+'</div>';
  modal.classList.add('open');
  document.body.style.overflow='hidden';
  if(cfg.kind==='playback'||id==='playback'){
    body.innerHTML='<div id="cw-modal-grid" class="grid cw-modal-grid"><div class="pane-loading has-sk" style="padding:14px 0">'+__skGrid(6)+'</div></div><div id="cw-modal-more-wrap" class="load-more-wrap" style="display:none"></div>';
    function __cwApplyPage1(res){
      var grid=document.getElementById('cw-modal-grid');
      var wrap=document.getElementById('cw-modal-more-wrap');
      if(!grid)return;
      if(res.html&&res.html.trim()){grid.innerHTML=res.html;}
      else{grid.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">暂无内容</div></div>';}
      if(res.hasMore&&wrap){
        wrap.style.display='';
        wrap.innerHTML='<button class="load-more" data-page="2" type="button" onclick="loadMoreContinue(this)">加载更多</button>';
      }else if(wrap){
        wrap.style.display=res.html&&res.html.trim()?'':'none';
        wrap.innerHTML=res.html&&res.html.trim()?'<div class="load-more-end" style="text-align:center;padding:14px 0 8px;color:var(--text-mute,#71717a);font-size:0.82rem">已经到底啦</div>':'';
      }
      if(window.__scheduleEnrich)window.__scheduleEnrich();
    }
    var cache=window.__cwMoreCache;
    var now=Date.now();
    var TTL=5*60*1000;
    if(cache&&cache.ts&&(now-cache.ts)<TTL&&cache.pages&&cache.pages[1]){
      __cwApplyPage1({html:cache.pages[1],hasMore:!!cache.hasMoreAfter[1]});
      return;
    }
    fetch('/api/more?type=playback&page=1&limit=20&mode=grid').then(function(r){
      if(!r.ok)throw new Error('HTTP '+r.status);
      return r.text().then(function(html){return{html:html,hasMore:r.headers.get('X-Has-More')==='true'};});
    }).then(function(res){
      window.__cwMoreCache={ts:Date.now(),pages:{1:res.html||''},hasMoreAfter:{1:!!res.hasMore}};
      __cwApplyPage1(res);
    }).catch(function(){
      var grid=document.getElementById('cw-modal-grid');
      if(grid)grid.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">加载失败</div><div class="cw-empty-sub">请稍后重试</div></div>';
    });
    return;
  }
  if(cfg.kind==='tabsGrid'){__openTabsGridModal(body,cfg);return;}
  if(cfg.kind==='simpleGrid'){__openSimpleGridModal(body,cfg);return;}
  if(cfg.listApi){__openSimpleGridModal(body,cfg);return;}
};
window.__platformNames={netflix:"Netflix",disney:"Disney+",appletv:"Apple TV+",hbomax:"HBO Max",prime:"Prime Video",iqiyi:"爱奇艺",youku:"优酷",tencent:"腾讯视频",mgtv:"芒果TV",bilibili:"哔哩哔哩"};
window.__platformState={id:null,media:"all",page:1,loading:false,hasMore:false};
window.openPlatformList=function(platformId){
  var name=window.__platformNames[platformId]||platformId;
  var modal=document.getElementById("list-modal");
  var title=document.getElementById("list-modal-title");
  var body=document.getElementById("list-modal-body");
  if(!modal||!title||!body)return;
  title.textContent=name;
  window.__platformState={id:platformId,media:"all",page:1,loading:false,hasMore:false};
  body.innerHTML='<div class="douban-filter-tabs" id="platform-media-tabs"><button class="douban-filter-tab active" data-media="all">全部</button><button class="douban-filter-tab" data-media="movie">电影</button><button class="douban-filter-tab" data-media="tv">剧集</button></div><div id="platform-grid" class="grid"><div class="pane-loading has-sk" style="padding:14px 0">${skeletonHtml(6, true)}</div></div><div class="load-more-wrap" id="platform-more-wrap" style="display:none"><button type="button" class="load-more" id="platform-load-more">加载更多</button></div>';
  modal.classList.add("open");
  document.body.style.overflow="hidden";
  function setLoading(on){
    var btn=document.getElementById("platform-load-more");
    if(btn){btn.disabled=!!on;btn.textContent=on?"加载中…":"加载更多";}
    window.__platformState.loading=!!on;
  }
  function load(media,page,append){
    var st=window.__platformState;
    if(st.loading)return;
    st.media=media||st.media||"all";
    st.page=page||1;
    var grid=document.getElementById("platform-grid");
    var moreWrap=document.getElementById("platform-more-wrap");
    if(!grid)return;
    if(!append)grid.innerHTML='<div class="pane-loading has-sk" style="padding:18px 0">'+__skGrid(6)+'<div class="loading-note">加载中</div></div>';
    setLoading(true);
    fetch("/api/platform-list?id="+encodeURIComponent(st.id)+"&media="+encodeURIComponent(st.media)+"&page="+encodeURIComponent(st.page)+"&mode=grid")
      .then(function(r){return r.ok?r.text():"";})
      .then(function(html){
        setLoading(false);
        var tmp=document.createElement("div");
        tmp.innerHTML=html||"";
        var wrap=tmp.querySelector(".platform-result");
        var inner=wrap?wrap.innerHTML:(html||"");
        var hasMore=wrap&&wrap.getAttribute("data-has-more")==="1";
        var totalPages=wrap?parseInt(wrap.getAttribute("data-total-pages")||"1",10):1;
        st.hasMore=!!hasMore;
        st.page=wrap?parseInt(wrap.getAttribute("data-page")||String(st.page),10):st.page;
        if(append){
          var empty=grid.querySelector(".empty,.pane-loading");
          if(empty)empty.remove();
          grid.insertAdjacentHTML("beforeend",inner);
        }else{
          grid.innerHTML=inner||'<div class="empty"><p>暂无该平台内容</p></div>';
        }
        if(moreWrap)moreWrap.style.display=st.hasMore?"block":"none";
        if(window.__scheduleEnrich)window.__scheduleEnrich();
      })
      .catch(function(){
        setLoading(false);
        if(!append)grid.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">加载失败</div><div class="cw-empty-sub">请稍后重试</div></div>';
      });
  }
  load("all",1,false);
  var tabs=document.getElementById("platform-media-tabs");
  if(tabs){
    tabs.addEventListener("click",function(e){
      var btn=e.target.closest(".douban-filter-tab");
      if(!btn)return;
      tabs.querySelectorAll(".douban-filter-tab").forEach(function(b){b.classList.remove("active");});
      btn.classList.add("active");
      load(btn.getAttribute("data-media")||"all",1,false);
    });
  }
  var moreBtn=document.getElementById("platform-load-more");
  if(moreBtn){
    moreBtn.addEventListener("click",function(){
      var st=window.__platformState;
      if(!st.hasMore||st.loading)return;
      load(st.media,st.page+1,true);
    });
  }
};
document.addEventListener("click",function(e){
  var tBtn=e.target&&e.target.closest&&e.target.closest(".platform-card[data-theater-platform]");
  if(tBtn){
    e.preventDefault();
    e.stopPropagation();
    var tp=tBtn.getAttribute("data-theater-platform");
    if(tp&&window.openTheaterPlatformList)window.openTheaterPlatformList(tp);
    return;
  }
  var btn=e.target&&e.target.closest&&e.target.closest(".platform-card[data-platform-id]");
  if(!btn)return;
  e.preventDefault();
  e.stopPropagation();
  var id=btn.getAttribute("data-platform-id");
  if(id)window.openPlatformList(id);
});
window.openTheaterPlatformList=function(platform){
  var modal=document.getElementById("list-modal");
  var title=document.getElementById("list-modal-title");
  var body=document.getElementById("list-modal-body");
  if(!modal||!title||!body)return;
  platform=platform||"all";
  title.textContent=platform==="all"?"平台剧场":platform;
  body.innerHTML='<div id="theater-grid" class="grid"><div class="pane-loading has-sk" style="padding:14px 0">'+__skGrid(6)+'</div></div>';
  modal.classList.add("open");
  document.body.style.overflow="hidden";
  var tgrid=document.getElementById("theater-grid");
  if(!tgrid)return;
  fetch("/api/theater-list?platform="+encodeURIComponent(platform)+"&mode=grid")
    .then(function(r){return r.ok?r.text():"";})
    .then(function(html){
      tgrid.innerHTML=html||'<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">暂无内容</div></div>';
      if(window.__scheduleEnrich)window.__scheduleEnrich();
    })
    .catch(function(){tgrid.innerHTML='<div class="cw-empty"><div class="cw-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="36" height="26" rx="4"/><path d="M20 16.5v9l8-4.5-8-4.5z" fill="currentColor" stroke="none"/><path d="M14 40h20"/></svg></div><div class="cw-empty-title">加载失败</div><div class="cw-empty-sub">请稍后重试</div></div>';});
};
(function(){
  function paintPosters(el,posters){
    var html="",i;
    for(i=0;i<4;i++){
      if(posters&&posters[i]){
        html+='<img class="platform-card-poster p'+i+'" src="'+__imgProxy(posters[i])+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
      }else{
        html+='<span class="platform-card-poster p'+i+' platform-card-poster-ph"></span>';
      }
    }
    el.innerHTML=html;
  }
  function loadCardPreviews(api,mapKey,filterFn){
    var busy=false;
    return function run(force){
      var all=document.querySelectorAll('[data-plat-posters]');
      var nodes=[];
      for(var i=0;i<all.length;i++){
        if(filterFn(all[i]))nodes.push(all[i]);
      }
      if(!nodes.length||busy)return;
      busy=true;
      var url=api+(force?(api.indexOf('?')>=0?'&':'?')+'force=1':'');
      fetch(url,{credentials:'same-origin'})
        .then(function(r){return r.ok?r.json():null;})
        .then(function(d){
          var map=(d&&d[mapKey])||{};
          for(var i=0;i<nodes.length;i++){
            var el=nodes[i],id=el.getAttribute('data-plat-posters');
            var posters=(id&&map[id])||[];
            el.dataset.loaded='1';
            if(posters.length)paintPosters(el,posters);
          }
        })
        .catch(function(){for(var i=0;i<nodes.length;i++)nodes[i].dataset.loaded='0';})
        .then(function(){busy=false;});
    };
  }
  var runPlatform=loadCardPreviews('/api/platform-list?mode=previews','items',function(el){return !el.closest('.theater-platform-rows');});
  var runTheater=loadCardPreviews('/api/theater-list?mode=previews','previews',function(el){return !!el.closest('.theater-platform-rows');});
  window.__reloadPlatformPreviews=function(force){runPlatform(!!force);};
  window.__reloadTheaterPreviews=function(force){runTheater(!!force);};
})();
(function(){
  function onWheel(e){
    var el=e.target&&e.target.closest&&e.target.closest(".platform-cards");
    if(!el)return;
    if(el.scrollWidth<=el.clientWidth+2)return;
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    if(!e.deltaY)return;
    e.preventDefault();
    el.scrollLeft+=e.deltaY;
  }
  document.addEventListener("wheel",onWheel,{passive:false,capture:true});
})();
window.closeListModal=function(){var modal=document.getElementById('list-modal');if(!modal)return;modal.classList.remove('open');document.body.style.overflow='';};
document.addEventListener('keydown',function(e){if(e.key==='Escape'){var m=document.getElementById('list-modal');if(m&&m.classList.contains('open')){window.closeListModal();return;}}});
async function __loadHScroll(elId,url,keepId){
  var el=document.getElementById(elId);
  if(!el)return;
  el.innerHTML='<div class="pane-loading has-sk" style="padding:14px 0">'+__skGrid(6)+'</div>';
  try{
    var r=await fetch(url);
    var html=r.ok?await r.text():'';
    if(!html){el.innerHTML='<div class="h-scroll-empty"><p>暂无内容</p></div>';return;}
    if(keepId){
      el.outerHTML=html.replace('class="h-scroll"','class="h-scroll" id="'+elId+'"');
    }else{
      var tmp=document.createElement('div');tmp.innerHTML=html;
      var inner=tmp.querySelector('.h-scroll');
      el.innerHTML=inner?inner.innerHTML:html;
    }
    if(window.__scheduleEnrich)window.__scheduleEnrich();
  }catch(e){el.innerHTML='<div class="h-scroll-empty"><p>加载失败，请稍后重试</p></div>';}
}
function __setupNameMarquee(root){
  root=root||document;
  var nodes;
  try{nodes=root.querySelectorAll('.item .name, .item .cw-title, .cw-card .cw-title, .sc-ep-title');}catch(e){return;}
  for(var i=0;i<nodes.length;i++){
    var el=nodes[i];
    if(!el||el.dataset.marqueeDone==='1')continue;
    if(el.closest&&el.closest('.up-item'))continue;
    var item=el.closest?el.closest('.item, .cw-card'):null;
    // 用标题自身当前可见宽度作为约束（已含 flex/padding 裁剪）
    var limit=0;
    try{limit=el.clientWidth||0;}catch(e){limit=0;}
    // 若自身还没撑开，再回退到父级 name-row / info
    if(limit<12){
      var row=el.parentElement;
      var box=item?(item.querySelector('.info')||item.querySelector('.cw-info')||item):null;
      try{
        if(row&&(row.classList.contains('name-row')||row.classList.contains('cw-title-row'))){
          limit=row.clientWidth||0;
          // 扣除同排徽章/标签占用的宽度
          var kids=row.children;
          for(var si=0;si<kids.length;si++){
            if(kids[si]!==el){
              try{limit-=(kids[si].offsetWidth||0)+6;}catch(e2){}
            }
          }
        }else if(box){
          limit=box.clientWidth||0;
          try{
            var cs=window.getComputedStyle(box);
            limit-=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
          }catch(e3){}
        }else if(item){
          limit=item.clientWidth||0;
        }
      }catch(e4){limit=0;}
    }
    // 尚未布局完成时不标记 done，等下次再测
    if(limit<12)continue;
    var txt=el.querySelector('.name-text');
    if(!txt){
      txt=document.createElement('span');
      txt.className='name-text';
      while(el.firstChild)txt.appendChild(el.firstChild);
      el.appendChild(txt);
    }
    // 临时解除约束，测量文字自然宽度
    var prevMax=el.style.maxWidth,prevW=el.style.width,prevWs=el.style.whiteSpace;
    el.classList.add('name-measure');
    el.style.maxWidth='none';
    el.style.width='auto';
    el.style.whiteSpace='nowrap';
    var natural=0;
    try{natural=txt.scrollWidth||el.scrollWidth||0;}catch(e5){natural=0;}
    el.classList.remove('name-measure');
    el.style.maxWidth=prevMax;
    el.style.width=prevW;
    el.style.whiteSpace=prevWs;
    el.dataset.marqueeDone='1';
    var need=natural>limit+2;
    if(!need||el.classList.contains('is-marquee'))continue;
    if(!el.querySelector('.name-clone')){
      var clone=document.createElement('span');
      clone.className='name-text name-clone';
      clone.textContent=txt.textContent;
      clone.setAttribute('aria-hidden','true');
      el.appendChild(clone);
    }
    el.classList.add('is-marquee');
    el.style.maxWidth='100%';
    el.style.overflow='hidden';
    var dist=natural||txt.scrollWidth||0;
    el.style.setProperty('--name-marquee-dist',dist+'px');
    el.style.setProperty('--name-marquee-duration',Math.max(6,dist/26).toFixed(1)+'s');
  }
  // 有尚未布局完成的节点时，短延迟再试一次
  try{
    var pending=root.querySelectorAll('.item .name:not([data-marquee-done]), .item .cw-title:not([data-marquee-done]), .cw-card .cw-title:not([data-marquee-done]), .sc-ep-title:not([data-marquee-done])');
    if(pending&&pending.length&&!window.__marqueeRetrying){
      window.__marqueeRetrying=true;
      setTimeout(function(){
        window.__marqueeRetrying=false;
        try{__setupNameMarquee(root);}catch(e){}
      },220);
    }
  }catch(e){}
}
window.__setupNameMarquee=__setupNameMarquee;
(function(){
  var t=null;
  function resetAndRun(){
    try{
      var nodes=document.querySelectorAll('.item .name[data-marquee-done], .item .cw-title[data-marquee-done], .cw-card .cw-title[data-marquee-done], .sc-ep-title[data-marquee-done]');
      for(var i=0;i<nodes.length;i++){
        var el=nodes[i];
        el.dataset.marqueeDone='';
        el.classList.remove('is-marquee');
        var clone=el.querySelector('.name-clone');
        if(clone)clone.remove();
      }
      if(window.__setupNameMarquee)window.__setupNameMarquee();
    }catch(e){}
  }
  window.addEventListener('resize',function(){
    clearTimeout(t);t=setTimeout(resetAndRun,200);
  },{passive:true});
  window.addEventListener('orientationchange',function(){
    clearTimeout(t);t=setTimeout(resetAndRun,250);
  },{passive:true});
})();
function __setupUpMarquee(box){
  var names=box.querySelectorAll('.up-name');
  for(var i=0;i<names.length;i++){
    var el=names[i];
    if(el.classList.contains('is-marquee'))continue;
    var txt=el.querySelector('.up-name-text');
    if(!txt)continue;
    if(txt.scrollWidth<=el.clientWidth+1)continue;
    var clone=document.createElement('span');
    clone.className='up-name-text up-name-clone';
    clone.textContent=txt.textContent;
    clone.setAttribute('aria-hidden','true');
    el.appendChild(clone);
    el.classList.add('is-marquee');
    var dist=txt.scrollWidth;
    el.style.setProperty('--up-marquee-dist',dist+'px');
    el.style.setProperty('--up-marquee-duration',Math.max(7,dist/28).toFixed(1)+'s');
  }
}
var __upcomingLoaded=false;
async function loadUpcoming(force){
  var box=document.getElementById('upcoming-timeline');
  if(!box)return;
  if(!force&&__upcomingLoaded)return;
  try{
    var r=await fetch('/api/upcoming?mode=timeline'+(force?'&force=1':''));
    if(!r.ok)throw new Error('HTTP '+r.status);
    var d=await r.json();
    var items=(d&&d.items)||[];
    if(!items.length){box.innerHTML='<div class="h-scroll-empty"><p>暂无即将上映的电影</p></div>';__upcomingLoaded=true;return;}
    var html='<div class="up-track"><div class="up-line"></div>';
    for(var i=0;i<items.length;i++){
      var it=items[i];
      var dateStr=String(it.date||'');
      var parts=dateStr.split('-');
      var label=parts.length===3?(Number(parts[1])+'月'+Number(parts[2])+'日'):dateStr;
      var rel=it.days===0?'今日上映':(it.days===1?'明天上映':(it.days+'天后'));
      var poster=it.poster
        ? '<img src="'+__esc(__imgProxy(it.poster))+'" loading="lazy" decoding="async" alt="">'
        : '<div class="up-poster-ph">🎬</div>';
      html+='<div class="up-item '+(it.days===0?'is-today':'')+'" data-detail-type="movie" data-detail-id="tmdb-'+__esc(it.tmdbId)+'" role="button" tabindex="0">'
        +'<div class="up-date">'+__esc(label)+'</div>'
        +'<div class="up-rel">'+__esc(rel)+'</div>'
        +'<div class="up-dot"></div>'
        +'<div class="up-poster">'+poster+'</div>'
        +'<div class="up-name"><span class="up-name-text">'+__esc(it.title||'')+'</span></div>'
        +'</div>';
    }
    html+='</div>';
    box.innerHTML=html;
    __setupUpMarquee(box);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){__setupUpMarquee(box);});
    __upcomingLoaded=true;
    if(window.__scheduleEnrich)window.__scheduleEnrich();
  }catch(e){box.innerHTML='<div class="h-scroll-empty"><p>加载失败，请稍后重试</p></div>';}
}
window.__loadUpcoming=loadUpcoming;
window.__catTabIco=function(name){
  var BASE={
'剧集':'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 21h8M12 19v2"/></svg>',
'电影':'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 6V4M17 6V4M2 12h20"/></svg>',
'动漫':'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/></svg>',
'综艺':'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 4.5 5 .7-3.6 3.5.9 5.1L12 14.8 7.5 16.8l.9-5.1L4.8 8.2l5-.7L12 3z"/></svg>',
'全部':'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/></svg>',
'纪录片':'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l2 2"/></svg>'
  };
  var ALIAS={'国产剧':'剧集','日韩剧':'剧集','欧美剧':'剧集','动画':'动漫','电视剧':'剧集'};
  var key=ALIAS[name]||name;
  return BASE[key]||'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>';
};
window.__catTabBtnHtml=function(label,opts){
  opts=opts||{};
  var cls='theater-filter-tab'+(opts.active?' active':'')+(opts.empty?' is-empty':'');
  var attrs=' type="button" class="'+cls+'"';
  if(opts.dataVal!=null)attrs+=' data-val="'+__esc(String(opts.dataVal))+'"';
  if(opts.dataCategory!=null)attrs+=' data-category="'+__esc(String(opts.dataCategory))+'"';
  if(opts.title)attrs+=' title="'+__esc(String(opts.title))+'"';
  return '<button'+attrs+'><span class="tft-ico">'+window.__catTabIco(label)+'</span><span class="tft-txt">'+__esc(label)+'</span></button>';
};
window.__makeBoardLoader=function(cfg){
  var tabsId=cfg.tabsId,hscrollId=cfg.hscrollId,listApi=cfg.listApi;
  var defaultCat=cfg.defaultCat||'剧集';
  var fallbackCats=cfg.fallbackCats||[defaultCat];
  var param=cfg.param||'category';
  async function loadHScroll(cat,force){
    cat=cat||defaultCat;
    return __loadHScroll(hscrollId,listApi+'?mode=hscroll&'+param+'='+encodeURIComponent(cat)+(force?'&force=1':''));
  }
  async function loadTabs(){
    var tabsBox=document.getElementById(tabsId);
    if(!tabsBox||tabsBox.dataset.loaded==='1')return;
    try{
      var r=await fetch(listApi+'?mode=categories');
      var d=r.ok?await r.json():{categories:[]};
      var cats=(d&&d.categories)||[];
      var cnts=(d&&d.counts)||{};
      cats=cats.length?cats:fallbackCats.slice();
      var first=-1;
      for(var k=0;k<cats.length;k++){
        if(!(typeof cnts[cats[k]]==='number'&&cnts[cats[k]]<=0)){first=k;break;}
      }
      if(first<0)first=0;
      var html='';
      for(var i=0;i<cats.length;i++){
        var p=cats[i];
        var emp=(typeof cnts[p]==='number'&&cnts[p]<=0);
        html+=window.__catTabBtnHtml(p,{active:i===first,empty:emp,dataCategory:p,title:emp?'今日暂无数据':''});
      }
      tabsBox.innerHTML=html;
      tabsBox.style.display='';
      tabsBox.dataset.loaded='1';
      tabsBox.addEventListener('click',function(e){
        var btn=e.target.closest('.theater-filter-tab');
        if(!btn)return;
        tabsBox.querySelectorAll('.theater-filter-tab').forEach(function(b){b.classList.remove('active');});
        btn.classList.add('active');
        loadHScroll(btn.getAttribute('data-category')||defaultCat);
      });
    }catch(e){}
  }
  function bundle(force){
    return function(){
      if(force){
        var t=document.getElementById(tabsId);
        if(t)t.dataset.loaded='0';
      }
      return Promise.resolve(loadTabs()).then(function(){
        var tab=document.querySelector('#'+tabsId+' .theater-filter-tab.active');
        var cat=tab?tab.getAttribute('data-category')||defaultCat:defaultCat;
        return loadHScroll(cat,!!force);
      });
    };
  }
  return {loadHScroll:loadHScroll,loadTabs:loadTabs,bundle:bundle};
};
window.__boardGuduo=window.__makeBoardLoader({
  tabsId:'guduo-home-tabs',hscrollId:'guduo-hscroll',listApi:'/api/guduo-list',
  defaultCat:'剧集',fallbackCats:['剧集','电影','动漫','综艺'],param:'category'
});
window.__boardQqTeaser=window.__makeBoardLoader({
  tabsId:'qq-teaser-home-tabs',hscrollId:'qq-teaser-hscroll',listApi:'/api/qq-teaser-list',
  defaultCat:'剧集',fallbackCats:['剧集','电影','动漫','综艺'],param:'category'
});
window.__boardDouban=window.__makeBoardLoader({
  tabsId:'douban-home-tabs',hscrollId:'douban-hscroll',listApi:'/api/douban-list',
  defaultCat:'国产剧',fallbackCats:['国产剧','日韩剧','欧美剧','动画','综艺','纪录片'],param:'category'
});
async function loadGuduoHScroll(c,f){return window.__boardGuduo.loadHScroll(c,f);}
async function loadQqTeaserHScroll(c,f){return window.__boardQqTeaser.loadHScroll(c,f);}
async function loadDoubanHScroll(c,f){return window.__boardDouban.loadHScroll(c,f);}
async function loadGuduoHomeTabs(){return window.__boardGuduo.loadTabs();}
async function loadQqTeaserHomeTabs(){return window.__boardQqTeaser.loadTabs();}
async function loadDoubanHomeTabs(){return window.__boardDouban.loadTabs();}

(function(){
  var __boardQ=[];
  var __boardActive=0;
  var BOARD_MAX_ACTIVE=3;
  var BOARD_GAP_MS=60;
  function loadDoubanBundle(force){return window.__boardDouban.bundle(force);}
  function loadGuduoBundle(force){return window.__boardGuduo.bundle(force);}
  function loadQqTeaserBundle(force){return window.__boardQqTeaser.bundle(force);}
  function __runBoardQ(){
    while(__boardActive<BOARD_MAX_ACTIVE && __boardQ.length){
      var job=__boardQ.shift();
      __boardActive++;
      Promise.resolve()
        .then(job)
        .catch(function(){})
        .then(function(){
          __boardActive--;
          if(__boardQ.length)setTimeout(__runBoardQ,BOARD_GAP_MS);
        });
    }
  }
  function enqueue(fn){__boardQ.push(fn);__runBoardQ();}
  function loadOne(id,section,force){
    return loadDoubanBundle(!!force);
  }
  function loadGuduoBundle(force){
    return function(){
      if(force){
        var gt=document.getElementById('guduo-home-tabs');
        if(gt)gt.dataset.loaded='0';
      }
      return Promise.resolve(loadGuduoHomeTabs()).then(function(){
        var guduoTab=document.querySelector('#guduo-home-tabs .theater-filter-tab.active');
        var guduoCat=guduoTab?guduoTab.getAttribute('data-category')||'剧集':'剧集';
        return loadGuduoHScroll(guduoCat,!!force);
      });
    };
  }
  function loadQqTeaserBundle(force){
    return function(){
      if(force){
        var qt=document.getElementById('qq-teaser-home-tabs');
        if(qt)qt.dataset.loaded='0';
      }
      return Promise.resolve(loadQqTeaserHomeTabs()).then(function(){
        var tab=document.querySelector('#qq-teaser-home-tabs .theater-filter-tab.active');
        var cat=tab?tab.getAttribute('data-category')||'剧集':'剧集';
        return loadQqTeaserHScroll(cat,!!force);
      });
    };
  }
  function fireTarget(t,force){
    if(!t||!t.el)return;
    if(!force && t.el.getAttribute('data-lazy-loaded')==='1')return;
    t.el.setAttribute('data-lazy-loaded','1');
    if(t.kind==='douban'){
      enqueue(loadDoubanBundle(!!force));
    }else if(t.kind==='guduo'){
      enqueue(loadGuduoBundle(!!force));
    }else if(t.kind==='qq-teaser'){
      enqueue(loadQqTeaserBundle(!!force));
    }else if(t.kind==='platform'){
      enqueue(function(){
        if(window.__reloadPlatformPreviews)window.__reloadPlatformPreviews(!!force);
        return Promise.resolve();
      });
    }else if(t.kind==='theater'){
      enqueue(function(){
        if(window.__reloadTheaterPreviews)window.__reloadTheaterPreviews(!!force);
        return Promise.resolve();
      });
    }
  }
  function collectTargets(){
    var targets=[];
    var douban=document.getElementById('douban-hscroll');
    if(douban)targets.push({el:douban,kind:'douban'});
    var guduo=document.getElementById('guduo-hscroll');
    if(guduo)targets.push({el:guduo,kind:'guduo'});
    var qqTeaser=document.getElementById('qq-teaser-hscroll');
    if(qqTeaser)targets.push({el:qqTeaser,kind:'qq-teaser'});
    var plat=document.querySelector('.platform-section');
    if(plat)targets.push({el:plat,kind:'platform'});
    var theater=document.querySelector('.theater-platform-section');
    if(theater)targets.push({el:theater,kind:'theater'});
    return targets;
  }
  function loadAllNow(){
    var targets=collectTargets();
    if(!targets.length)return;
    for(var i=0;i<targets.length;i++)fireTarget(targets[i],false);
  }
  function start(force){
    if(force){
      var targets=collectTargets();
      for(var i=0;i<targets.length;i++){
        targets[i].el.setAttribute('data-lazy-loaded','0');
        fireTarget(targets[i],true);
      }
      try{if(window.__loadUpcoming)window.__loadUpcoming(true);}catch(e){}
      return;
    }
    loadAllNow();
    try{if(window.__loadUpcoming)window.__loadUpcoming(false);}catch(e){}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){start(false);});
  else start(false);
  window.__reloadDoubanSections=start;
})();
window.__detailHtmlCache=window.__detailHtmlCache||new Map();
function __detailCacheKey(type,id){return '26.12.27.1.0:'+String(type)+'/'+String(id);}
function __getDetailCached(type,id){try{var k=__detailCacheKey(type,id),v=window.__detailHtmlCache.get(k);if(v&&(Date.now()-v.t)<120000&&typeof v.h==='string'&&v.h)return v.h;window.__detailHtmlCache.delete(k);}catch(e){}return null;}
function __putDetailCached(type,id,html){try{if(typeof html==='string'&&html)window.__detailHtmlCache.set(__detailCacheKey(type,id),{h:html,t:Date.now()});}catch(e){}}
function __clearDetailCache(){try{window.__detailHtmlCache.clear();}catch(e){}}
window.__clearDetailCache=__clearDetailCache;
function __nowMs(){try{return performance.now();}catch(e){return Date.now();}}
function __skDetailHero(type,id){
  var title='',poster='';
  try{
    var el=document.querySelector('[data-detail-type="'+type+'"][data-detail-id="'+id+'"]');
    if(el){
      var tn=el.querySelector('.cw-title,.name,.d-title');
      if(tn)title=(tn.textContent||'').trim();
      var im=el.querySelector('img');
      if(im)poster=im.currentSrc||im.src||'';
    }
  }catch(e){}
  var ph=poster
    ? '<img class="detail-poster" src="'+poster.replace(/"/g,'%22')+'" alt="" decoding="async">'
    : '<div class="detail-poster detail-poster-ph">'+(type==='movie'?'🎬':'📺')+'</div>';
  var t=title?title.replace(/&/g,'&amp;').replace(/</g,'&lt;'):'&nbsp;';
  var bar='display:inline-block;border-radius:6px;background:rgba(255,255,255,.13)';
  return '<div class="detail-wrap"><div class="detail-hero"><div class="detail-inner">'+ph
    +'<div class="detail-info"><h1 class="detail-title">'+t+'</h1>'
    +'<div class="detail-meta"><span style="'+bar+';width:96px;height:12px"></span><span style="'+bar+';width:52px;height:12px"></span></div>'
    +'<div class="detail-overview"><span style="'+bar+';width:100%;height:12px"></span><br><span style="'+bar+';margin-top:8px;width:68%;height:12px"></span></div>'
    +'</div></div></div></div>';
}
function __mtDbgOn(){try{return (location.search.indexOf('debug=1')>=0)||localStorage.getItem('mt:dbg')==='1';}catch(e){return false;}}
function __mtDbgShow(body,cached,t0,t1,t2,st){
  var t3=__nowMs(),line;
  if(cached){line='内存缓存命中 · '+(t3-t0).toFixed(0)+'ms';}
  else{line='总计 '+(t3-t0).toFixed(0)+'ms | 等响应 '+(t1-t0).toFixed(0)+' | 收body '+(t2-t1).toFixed(0)+' | 渲染 '+(t3-t2).toFixed(0);}
  if(st)line+='\\n服务端 '+st;
  var d=document.createElement('div');
  d.style.cssText='margin:0 0 10px;padding:7px 9px;border-radius:8px;background:rgba(120,80,255,.16);color:#d6c9ff;font:11px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-all';
  d.textContent=line;
  body.insertBefore(d,body.firstChild);
}
let modalLoadingId=0;window.__lastDetailType=null;window.__lastDetailId=null;async function openDetail(type,id,push=true,force=false){const jumpTarget=window.__detailJumpTarget||null;window.__detailJumpTarget=null;const modal=document.getElementById('modal'),body=document.getElementById('modal-body');if(!modal||!body)return;if(window.__stopTrailers)window.__stopTrailers();window.__lastDetailType=type;window.__lastDetailId=id;try{modal.style.removeProperty('display');}catch(e){}modal.classList.remove('closing');modal.classList.add('open');document.body.style.overflow='hidden';if(push&&location.pathname!=='/detail/'+type+'/'+id){try{history.replaceState({detail:true},'','/detail/'+type+'/'+id);}catch(e){}}const reqId=++modalLoadingId;const __cachedHtml=force?null:__getDetailCached(type,id);if(__cachedHtml){body.innerHTML=__cachedHtml;}else{body.innerHTML=__skDetailHero(type,id);}body.scrollTop=0;var __dt0=__nowMs(),__dt1=0,__dt2=0,__dst='';try{if(!__cachedHtml){var __html=null,__lastErr=null;for(var __ai=0;__ai<3;__ai++){const ctrl=typeof AbortController!=='undefined'?new AbortController():null;const timer=ctrl?setTimeout(function(){try{ctrl.abort();}catch(e){}},15000):null;try{const r=await fetch('/api/detail?type='+encodeURIComponent(type)+'&id='+encodeURIComponent(id)+(force?'&force=1':''),ctrl?{signal:ctrl.signal}:undefined);__dt1=__nowMs();if(timer)clearTimeout(timer);if(reqId!==modalLoadingId)return;if(!r.ok){__lastErr=new Error('HTTP '+r.status);var __ra=0;try{__ra=parseInt(r.headers.get('Retry-After')||'',10)||0;}catch(e){}if(r.status===429||__ra>0){var __cd=__ra>0?__ra:30;try{window.__traktCoolingUntil=Date.now()+__cd*1000;}catch(e){}__lastErr=new Error('HTTP '+r.status+' · 限流约'+__cd+'秒，请稍后重试');break;}if(r.status>=400&&r.status<500)break;continue;}try{__dst=r.headers.get('Server-Timing')||'';}catch(e){}__html=await r.text();__dt2=__nowMs();if(reqId!==modalLoadingId)return;break;}catch(e){__lastErr=e;if(timer)clearTimeout(timer);if(reqId!==modalLoadingId)return;}if(__ai<2)await new Promise(function(res){setTimeout(res,500*(__ai+1));});}if(reqId!==modalLoadingId)return;if(__html==null)throw __lastErr||new Error('detail load failed');__putDetailCached(type,id,__html);body.innerHTML=__html;}
      if(__mtDbgOn()){try{__mtDbgShow(body,!!__cachedHtml,__dt0,__dt1,__dt2,__dst);}catch(e){}}
      var __runDefer=function(){if(window.__detailDeferLoad)window.__detailDeferLoad(type,jumpTarget);};
      setTimeout(__runDefer,0);}catch(e){if(reqId!==modalLoadingId)return;var __em=(e&&e.message)?String(e.message):'';body.innerHTML='<div class="modal-error"><p>加载失败，请稍后重试</p>'+(__em?'<p style="font-size:12px;opacity:.65;margin-top:8px">'+__em.replace(/</g,'&lt;')+'</p>':'')+'<button class="btn-ghost" type="button" style="margin-top:14px" onclick="window.__retryDetail&&window.__retryDetail()">重试</button></div>';}}window.openDetail=openDetail;
function __skGrid(n){
  var cards='';
  for(var i=0;i<(n||6);i++){
    cards+='<div class="sk-card">'
      +'<div class="sk sk-poster"></div>'
      +'<div class="sk sk-line w80"></div>'
      +'<div class="sk sk-line w40"></div>'
      +'</div>';
  }
  return '<div class="sk-grid">'+cards+'</div>';
}
function __skDetail(){
  return '<div class="sk-detail">'
    +'<div class="sk sk-detail-hero"></div>'
    +'<div class="sk-detail-row">'
      +'<div class="sk sk-detail-poster"></div>'
      +'<div class="sk-detail-info">'
        +'<div class="sk sk-line" style="height:18px;width:62%"></div>'
        +'<div class="sk sk-line w40"></div>'
        +'<div class="sk sk-line w80"></div>'
        +'<div class="sk sk-line w60"></div>'
      +'</div>'
    +'</div>'
    +'<div class="sk-pill-row" style="display:flex;gap:8px">'
      +'<div class="sk sk-pill"></div><div class="sk sk-pill"></div><div class="sk sk-pill"></div>'
    +'</div>'
    +'<div class="sk sk-line"></div>'
    +'<div class="sk sk-line w80"></div>'
    +'<div class="sk sk-line w60"></div>'
    +'</div>';
}
function __loadingBlock(kind,text){
  var inner = kind==='detail'
    ? __skDetail()
    : __skGrid(kind==='grid3'?3:(kind==='grid9'?9:6));
  return '<div class="modal-loading has-sk" style="padding:20px 16px">'
    +inner
    +'<div class="loading-note">'+((text||'加载中'))+'</div>'
    +'</div>';
}
function __skSummary(){
  var stats='';
  for(var i=0;i<4;i++){
    stats+='<div class="sk-sum-stat">'
      +'<div class="sk sk-line" style="width:46%;height:20px"></div>'
      +'<div class="sk sk-line w60"></div>'
      +'</div>';
  }
  var rows='';
  for(var i=0;i<3;i++){
    rows+='<div class="sk-sum-row">'
      +'<div class="sk sk-sum-rank"></div>'
      +'<div class="sk-sum-row-body">'
        +'<div class="sk sk-line w80"></div>'
        +'<div class="sk sk-line w40"></div>'
      +'</div>'
      +'</div>';
  }
  function block(titleW){
    return '<div class="sk-sum-block">'
      +'<div class="sk sk-line" style="width:'+titleW+';height:12px"></div>'
      +rows
      +'</div>';
  }
  return '<div class="sk-sum">'
    +'<div class="sk-sum-nav"><div class="sk sk-line" style="width:38%;height:26px"></div></div>'
    +'<div class="sk-sum-stats">'+stats+'</div>'
    +'<div class="sk-sum-block"><div class="sk sk-line" style="width:28%;height:12px"></div><div class="sk sk-sum-heat"></div></div>'
    +block('24%')
    +block('24%')
    +'<div class="loading-note" style="text-align:center">正在统计观看记录</div>'
    +'</div>';
}
window.__retryDetail=function(){if(window.__traktCoolingUntil&&Date.now()<window.__traktCoolingUntil){var left=Math.ceil((window.__traktCoolingUntil-Date.now())/1000);if(window.__toast)window.__toast('Trakt 冷却中，约 '+left+' 秒后再试',{type:'warn',duration:2500});return;}if(window.__lastDetailType&&window.__lastDetailId)openDetail(window.__lastDetailType,window.__lastDetailId,false);};
function __detailDeferLoad(type,jump){var wrap=document.getElementById('modal-body');if(!wrap)return;var root=wrap.querySelector('.detail-wrap')||wrap;var tmdbId=root.dataset.tmdbId||'';var imdbId=root.dataset.imdbId||'';try{var colCur=wrap.querySelector('.collection-block .ep-card.current-ep');if(colCur){setTimeout(function(){try{colCur.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});}catch(e){try{colCur.scrollIntoView();}catch(e2){}}},60);}}catch(e){}var block=wrap.querySelector('.seasons-block:not(.collection-block)');if(!block){var allBlocks=wrap.querySelectorAll('.seasons-block');for(var bi=0;bi<allBlocks.length;bi++){if(!allBlocks[bi].classList.contains('collection-block')){block=allBlocks[bi];break;}}}if(block){var body0=block.querySelector('.season-body');var firstOpt=block.querySelector('.season-pick-opt');var targetOpt=firstOpt;if(jump&&jump.season!=null){var jOpt=block.querySelector('.season-pick-opt[data-season="'+String(Number(jump.season))+'"]');if(jOpt)targetOpt=jOpt;}var afterLoad=null;if(jump&&jump.episode!=null){afterLoad=function(body){try{var card=body&&body.querySelector('.ep-card[data-num="'+String(Number(jump.episode))+'"]');if(!card)return;var olds=body.querySelectorAll('.ep-card.current-ep');for(var oi=0;oi<olds.length;oi++)olds[oi].classList.remove('current-ep');card.classList.add('current-ep');try{card.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});}catch(err){if(card.scrollIntoView)card.scrollIntoView();}}catch(err){}};}if(body0&&!body0.dataset.loaded&&!body0.dataset.loading&&targetOpt){var allOpts=block.querySelectorAll('.season-pick-opt');for(var oi=0;oi<allOpts.length;oi++)allOpts[oi].classList.remove('on');targetOpt.classList.add('on');var curEl=block.querySelector('.season-pick-cur');var nameEl0=targetOpt.querySelector('.season-pick-name');if(curEl&&nameEl0)curEl.textContent=nameEl0.textContent;__loadSeasonEps(block,targetOpt.dataset.season,targetOpt.dataset.epTotal,false,afterLoad);}else if(afterLoad&&body0&&body0.dataset.loaded){afterLoad(body0);}}var placeholders=wrap.querySelectorAll('[data-defer-section]');var __traktSlot=wrap.querySelector('[data-trakt-slot]');if(!placeholders.length&&!__traktSlot)return;var url='/api/detail-extras?type='+encodeURIComponent(type)+'&tmdb='+encodeURIComponent(tmdbId)+'&imdb='+encodeURIComponent(imdbId)+'&trakt='+encodeURIComponent(root.dataset.traktId||'');fetch(url,{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null;}).then(function(data){if(!data)return;placeholders.forEach(function(el){var section=el.dataset.deferSection;var html=data[section+'Html']||'';if(section==='ratings'){if(html)el.innerHTML=html;else el.remove();return;}var parent=el.closest('.d-section')||el;if(!html){if(section==='trailers'){el.innerHTML='<p class="person-sub" style="padding:8px 0;color:var(--text-mute,#71717a);font-size:.85rem">暂无预告片</p>';el.removeAttribute('data-defer-section');}else{parent.style.display='none';}return;}if(section==='collection'){var colParent=el.closest('.collection-block')||el.closest('.collection-section')||el;try{colParent.outerHTML=html;}catch(e){el.innerHTML=html;}try{var colCur=wrap.querySelector('.collection-block .ep-card.current-ep');if(colCur){setTimeout(function(){try{colCur.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});}catch(e2){try{colCur.scrollIntoView();}catch(e3){}}},40);}}catch(e){}return;}el.innerHTML=html;el.removeAttribute('data-defer-section');});var __ts=wrap.querySelector('[data-trakt-slot=\"status\"]');if(__ts)__ts.outerHTML=data.traktStatusHtml||'<div class=\"d-status\"><div class=\"d-status-icon\">○</div><div class=\"d-status-body\"><div class=\"d-status-title\">未观看</div><div class=\"d-status-sub\">还没有在 Trakt 上标记</div></div>';var __ta=wrap.querySelector('[data-trakt-slot=\"actions\"]');if(__ta){if(data.traktActionsHtml)__ta.outerHTML=data.traktActionsHtml;else __ta.removeAttribute('data-trakt-slot');}if(window.__scheduleEnrich)window.__scheduleEnrich();}).catch(function(){placeholders.forEach(function(el){if(el.dataset.deferSection==='ratings'){el.remove();return;}var parent=el.closest('.d-section')||el;parent.style.display='none';});var __tsx=wrap.querySelector('[data-trakt-slot=\"status\"]');if(__tsx){__tsx.innerHTML='<div class="d-status"><div class="d-status-icon">○</div><div class="d-status-body"><div class="d-status-title">未观看</div><div class="d-status-sub">还没有在 Trakt 上标记</div></div></div>';__tsx.removeAttribute('data-trakt-slot');}});};
window.__detailDeferLoad=__detailDeferLoad;
function __stopTrailers(){try{var root=document.getElementById('modal-body')||document.getElementById('modal')||document;var frames=root.querySelectorAll('.trailer-frame iframe, iframe[src*="youtube"]');frames.forEach(function(iframe){try{iframe.src='about:blank';}catch(e){}try{iframe.remove();}catch(e){}});var cards=root.querySelectorAll('.trailer-card.playing');cards.forEach(function(c){c.classList.remove('playing');var f=c.querySelector('.trailer-frame');if(f)f.innerHTML='';});var vids=root.querySelectorAll('video');vids.forEach(function(v){try{v.pause();v.removeAttribute('src');v.load();}catch(e){}});}catch(e){}}
function closeDetail(push=true){const modal=document.getElementById('modal');if(!modal)return;__stopTrailers();modal.classList.remove('open');document.body.style.overflow='';if(push&&location.pathname.startsWith('/detail/')){try{history.replaceState(null,'','/');}catch(e){}}}window.closeDetail=closeDetail;window.__stopTrailers=__stopTrailers;
document.addEventListener('visibilitychange',function(){if(document.hidden&&window.__stopTrailers)window.__stopTrailers();});
document.addEventListener('click',(e)=>{const el=e.target.closest('[data-detail-type]');if(!el)return;const t=el.dataset.detailType,i=el.dataset.detailId;if(!t||!i)return;if(e.target.closest('button,a,.ep-check,.d-mark-btn,.d-watchlist-btn,.poster-play,.cal-open-btn,.cal-drop-btn'))return;e.preventDefault();const js=el.getAttribute('data-jump-season'),je=el.getAttribute('data-jump-episode');window.__detailJumpTarget=(t==='show'&&js!=null&&je!=null)?{season:Number(js),episode:Number(je)}:null;openDetail(t,i);});
document.addEventListener('click',(e)=>{const mb=document.getElementById('modal-body');if(!mb||!mb.contains(e.target))return;const inner=e.target.closest('.detail-hero');if(!inner)return;if(e.target.closest('button,a,.item,.ep-card,.season-pick'))return;const rect=inner.getBoundingClientRect();const y=e.clientY-rect.top;if(y<70)closeDetail();},true);
document.addEventListener('keydown',(e)=>{if(e.key!=='Escape')return;const sc=document.getElementById('show-cal-modal');if(sc&&sc.classList.contains('open')){closeShowCal();return;}closeDetail();});
document.addEventListener('click',(e)=>{if(e.target.closest('.ep-check'))return;const ep=e.target.closest('.ep-card');if(!ep)return;const url=ep.dataset.traktUrl;if(!url)return;e.preventDefault();e.stopPropagation();window.open(url,'_blank','noopener');});
window.addEventListener('popstate',()=>{const path=location.pathname;if(path.startsWith('/detail/')){const parts=path.split('/').filter(Boolean);if(parts.length===3)openDetail(parts[1],parts[2],false);}else{const m=document.getElementById('modal');if(m&&m.classList.contains('open'))closeDetail(false);}});
const __prefetched=new Set();const __prefetchInflight=new Set();
function __prefetchDetail(type,id){if(!type||!id)return;const key=type+'/'+id;if(__prefetched.has(key)||__prefetchInflight.has(key)||__getDetailCached(type,id))return;if(__prefetched.size>=60){const first=__prefetched.values().next().value;if(first!==undefined)__prefetched.delete(first);}__prefetched.add(key);__prefetchInflight.add(key);fetch('/api/detail?type='+encodeURIComponent(type)+'&id='+encodeURIComponent(id),{cache:'default',credentials:'same-origin'}).then(function(r){return r.ok?r.text():null;}).then(function(h){if(h)__putDetailCached(type,id,h);}).catch(function(){}).finally(function(){__prefetchInflight.delete(key);});}
var __pfLastAt=0,__pfCount=0,__pfHoverT=null,__pfHoverKey='',__pfSeen=new Set();
function __pfMaybe(type,id){
  if(!type||!id)return;
  var k=type+'/'+id;
  if(__pfSeen.has(k))return;
  if(__pfCount>=10)return;
  var now=Date.now();
  if(now-__pfLastAt<1200)return;
  __pfSeen.add(k);__pfLastAt=now;__pfCount++;
  __prefetchDetail(type,id);
}
document.addEventListener('touchstart',(e)=>{const el=e.target.closest('[data-detail-type]');if(el)__pfMaybe(el.dataset.detailType,el.dataset.detailId);},{passive:true,capture:true});
document.addEventListener('pointerdown',(e)=>{const el=e.target.closest&&e.target.closest('[data-detail-type]');if(el)__pfMaybe(el.dataset.detailType,el.dataset.detailId);},{passive:true,capture:true});
document.addEventListener('mouseover',(e)=>{const el=e.target.closest&&e.target.closest('[data-detail-type]');if(!el)return;const k=el.dataset.detailType+'/'+el.dataset.detailId;if(k===__pfHoverKey)return;__pfHoverKey=k;if(__pfHoverT)clearTimeout(__pfHoverT);__pfHoverT=setTimeout(function(){__pfHoverT=null;__pfMaybe(el.dataset.detailType,el.dataset.detailId);},250);},{passive:true});
var __showCal={byDay:{},year:0,month:0};
function __pad2(n){return(n<10?'0':'')+n;}
function __bjDay(iso){if(!iso)return '';var d=new Date(new Date(iso).getTime()+${BJ_OFFSET_MS});return d.getUTCFullYear()+'-'+__pad2(d.getUTCMonth()+1)+'-'+__pad2(d.getUTCDate());}
function openShowCalendar(showId,showName,tmdbId){var modal=document.getElementById('show-cal-modal'),nameEl=document.getElementById('show-cal-name'),infoEl=document.getElementById('show-cal-info'),gridEl=document.getElementById('show-cal-grid'),detailEl=document.getElementById('show-cal-detail');if(!modal||!gridEl)return;var now=new Date();__showCal.year=now.getFullYear();__showCal.month=now.getMonth();__showCal.byDay={};modal.classList.add('open');nameEl.textContent=showName||'';infoEl.textContent='正在加载…';gridEl.innerHTML='<div class="modal-loading has-sk" style="grid-column:1/-1;padding:24px 10px">'+__skGrid(3)+'<div class="loading-note">正在加载播出日历</div></div>';detailEl.innerHTML='';renderShowCal();var apiUrl='/api/show-calendar?id='+encodeURIComponent(showId);if(tmdbId)apiUrl+='&tmdb='+encodeURIComponent(tmdbId);fetch(apiUrl).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(data){if(data&&data.title)nameEl.textContent=data.title;var map={},eps=(data&&data.episodes)||[];for(var i=0;i<eps.length;i++){var ep=eps[i],day=__bjDay(ep.first_aired);if(!day)continue;if(!map[day])map[day]=[];map[day].push(ep);}__showCal.byDay=map;if(!eps.length){infoEl.textContent='暂无播出记录';}else{var keys=Object.keys(map).sort(),minLabel=keys[0].slice(0,7),maxLabel=keys[keys.length-1].slice(0,7);infoEl.textContent='共 '+keys.length+' 天有更新 · '+minLabel+' ~ '+maxLabel+'（点 ◀ ▶ 翻月）';}renderShowCal();}).catch(function(){infoEl.textContent='加载失败';gridEl.innerHTML='<div class="modal-error" style="grid-column:1/-1;padding:40px 10px">加载失败</div>';});}
function closeShowCal(){var modal=document.getElementById('show-cal-modal');if(modal)modal.classList.remove('open');}window.closeShowCal=closeShowCal;
function calShiftMonth(delta){var m=__showCal.month+delta,y=__showCal.year;while(m<0){m+=12;y--;}while(m>11){m-=12;y++;}__showCal.month=m;__showCal.year=y;renderShowCal();}window.calShiftMonth=calShiftMonth;
function renderShowCal(){var titleEl=document.getElementById('show-cal-month'),gridEl=document.getElementById('show-cal-grid'),detailEl=document.getElementById('show-cal-detail');if(!titleEl||!gridEl)return;var y=__showCal.year,m=__showCal.month;titleEl.textContent=y+' 年 '+(m+1)+' 月';var firstDow=new Date(Date.UTC(y,m,1)).getUTCDay(),daysInMonth=new Date(Date.UTC(y,m+1,0)).getUTCDate(),todayStr=__bjDay(new Date().toISOString()),html='',i;for(i=0;i<firstDow;i++){html+='<div class="sc-day sc-empty"></div>';}for(var d=1;d<=daysInMonth;d++){var dayStr=y+'-'+__pad2(m+1)+'-'+__pad2(d),eps=__showCal.byDay[dayStr]||[],cls='sc-day';if(eps.length){if(dayStr===todayStr)cls+=' sc-has sc-today-day';else if(dayStr<todayStr)cls+=' sc-has sc-past';else cls+=' sc-has sc-future';}var badge=eps.length?'<span class="sc-badge">'+eps.length+'</span>':'';html+='<div class="'+cls+'" data-day="'+dayStr+'"><span class="sc-num">'+d+'</span>'+badge+'</div>';}gridEl.innerHTML=html;detailEl.innerHTML='';if(!gridEl.dataset.calDelegated){gridEl.dataset.calDelegated='1';gridEl.addEventListener('click',function(ev){var el=ev.target.closest&&ev.target.closest('.sc-day[data-day]');if(!el)return;var day=el.getAttribute('data-day'),arr=__showCal.byDay[day]||[];if(!arr.length)return;var all=gridEl.querySelectorAll('.sc-day');for(var q=0;q<all.length;q++)all[q].classList.remove('sc-active');el.classList.add('sc-active');var dh='';for(var k=0;k<arr.length;k++){var ep=arr[k];dh+='<div class="sc-ep"><span class="sc-ep-tag">S'+__pad2(ep.season)+'E'+__pad2(ep.number)+'</span><span class="sc-ep-title">'+__esc(ep.title||'')+'</span></div>';}detailEl.innerHTML=dh;try{if(window.__setupNameMarquee)window.__setupNameMarquee(detailEl);}catch(e){}});}}
document.addEventListener('click',function(e){var btn=e.target.closest('[data-cal-show-id]');if(!btn)return;e.preventDefault();e.stopPropagation();openShowCalendar(btn.getAttribute('data-cal-show-id'),btn.getAttribute('data-cal-show-name')||'',btn.getAttribute('data-cal-show-tmdb')||'');},true);
function __localWeNote(epId,watched,showId,season,number){
  try{
    var o=JSON.parse(sessionStorage.getItem('mt:localWe')||'{}');
    if(!o.ids)o.ids=[];
    var id=Number(epId);
    if(watched){if(o.ids.indexOf(id)<0)o.ids.push(id);}
    else{o.ids=o.ids.filter(function(x){return Number(x)!==id;});}
    if(showId!=null&&season!=null&&number!=null){
      o.byShow=o.byShow||{};
      var sk=String(showId),sn=String(season),en=String(number);
      o.byShow[sk]=o.byShow[sk]||{};
      o.byShow[sk][sn]=o.byShow[sk][sn]||{};
      if(watched)o.byShow[sk][sn][en]=1;else delete o.byShow[sk][sn][en];
    }
    o.at=Date.now();
    sessionStorage.setItem('mt:localWe',JSON.stringify(o));
  }catch(e){}
}
function __markEpisodeDomWatched(btn,watched){
  try{
    var card=btn&&btn.closest('.ep-card');
    if(!card)return;
    if(watched){
      card.classList.add('watched');
      btn.classList.add('watched');
      btn.title='取消已看';
      btn.setAttribute('aria-label','取消已看');
    }else{
      card.classList.remove('watched');
      btn.classList.remove('watched');
      btn.title='标记已看';
      btn.setAttribute('aria-label','标记已看');
    }
    try{
      var block=card.closest('.seasons-block');
      if(block)__updateSeasonMeta(block);
    }catch(e){}
  }catch(e){}
}
document.addEventListener('click',async(e)=>{
  const btn=e.target.closest('.ep-check');
  if(!btn||btn.tagName!=='BUTTON')return;
  e.preventDefault();e.stopPropagation();
  if(btn.disabled)return;
  const episodeId=btn.dataset.episodeId;
  if(!episodeId){__toast('缺少集 ID，暂时无法同步该集状态',{type:'warn'});return;}
  const wasWatched=btn.classList.contains('watched');
  const verb=wasWatched?'取消':'标记';
  if(!(await __confirm(wasWatched
    ?{icon:'↺',title:'取消已看',message:'确定要取消这一集的已看标记吗？',okText:'取消标记',tone:'warn'}
    :{icon:'✓',title:'标记已看',message:'确定要把这一集标记为已看吗？',okText:'标记',tone:'success'})))return;
  btn.disabled=true;
  try{
    await __enqueueTrakt(async()=>{
      var __sid=btn.getAttribute('data-show-id')||(btn.closest('[data-show-id]')&&btn.closest('[data-show-id]').getAttribute('data-show-id'));
      if(!__sid&&window.__lastDetailType==='show'&&window.__lastDetailId)__sid=window.__lastDetailId;
      var __sn=btn.getAttribute('data-season');
      var __en=btn.getAttribute('data-number');
      await __apiWrite(wasWatched?'/api/unmark-watched':'/api/mark-watched',{type:'episode',id:episodeId,showId:__sid?Number(__sid):undefined,season:__sn!=null&&__sn!==''?Number(__sn):undefined,number:__en!=null&&__en!==''?Number(__en):undefined},{okMsg:wasWatched?'已取消本集已看':'已标记本集已看',failPrefix:wasWatched?'取消失败':'标记失败',silent:true});
      __localWeNote(episodeId,!wasWatched,__sid,__sn,__en);
      __markEpisodeDomWatched(btn,!wasWatched);
      __toast(wasWatched?'已取消本集的「已看」标记':'已标记本集为已看',{type:wasWatched?'info':'success'});
      try{delete window.__loadedParts.history;localStorage.removeItem('mt:hist');window.__cwMoreCache=null;}catch(e){}
      if(window.__afterWriteSoftRefresh)window.__afterWriteSoftRefresh();
    });
  }catch(err){__errToast(verb+'失败',err);}
  btn.disabled=false;
},true);
document.addEventListener('click',async(e)=>{const btn=e.target.closest('[data-mark-movie]');if(!btn)return;e.preventDefault();e.stopPropagation();const id=btn.dataset.markMovie;if(!id)return;if(!(await __confirm({icon:'✓',title:'标记已看',message:'确定要把这部电影标记为已看吗？',okText:'标记',tone:'success'})))return;const prevHTML=btn.innerHTML;btn.disabled=true;btn.style.opacity='0.6';try{await __enqueueTrakt(async()=>{await __apiWrite('/api/mark-watched',{type:'movie',id},{okMsg:'已标记为已看',failPrefix:'标记失败'});
btn.removeAttribute('data-mark-movie');
btn.setAttribute('data-unmark-movie',id);
btn.classList.add('active');
btn.classList.remove('done');
btn.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7"/></svg>';
btn.title='取消观看';
btn.disabled=false;btn.style.opacity='';
try{
  var st=document.querySelector('#modal-body .d-status, .modal-body .d-status, .d-status');
  if(st){st.className='d-status done';st.innerHTML='<div class="d-status-icon">✓</div><div class="d-status-body"><div class="d-status-title">已观看</div><div class="d-status-sub">刚刚</div></div>';}
}catch(e){}
if(window.__afterWriteSoftRefresh)window.__afterWriteSoftRefresh();
});}catch(err){btn.disabled=false;btn.style.opacity='';btn.innerHTML=prevHTML;__errToast('标记失败',err);}},true);
document.addEventListener('click',async(e)=>{const btn=e.target.closest('[data-unmark-movie]');if(!btn)return;e.preventDefault();e.stopPropagation();const id=btn.dataset.unmarkMovie;if(!id)return;if(!(await __confirm({icon:'↺',title:'取消观看',message:'确定要取消这部电影的观看记录吗？',okText:'取消观看',tone:'warn'})))return;const prevHTML=btn.innerHTML;btn.disabled=true;btn.style.opacity='0.6';try{await __enqueueTrakt(async()=>{await __apiWrite('/api/unmark-watched',{type:'movie',id},{okMsg:'已取消观看记录',failPrefix:'取消失败'});
btn.removeAttribute('data-unmark-movie');
btn.setAttribute('data-mark-movie',id);
btn.classList.remove('active','done');
btn.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7"/></svg>';
btn.title='标记已看';
btn.disabled=false;btn.style.opacity='';
try{
  var st=document.querySelector('#modal-body .d-status, .modal-body .d-status, .d-status');
  if(st){st.className='d-status';st.innerHTML='<div class="d-status-icon">○</div><div class="d-status-body"><div class="d-status-title">未观看</div><div class="d-status-sub">还没有在 Trakt 上标记</div></div>';}
}catch(e){}
if(window.__afterWriteSoftRefresh)window.__afterWriteSoftRefresh();
});}catch(err){btn.disabled=false;btn.style.opacity='';btn.innerHTML=prevHTML;__errToast('取消失败',err);}},true);
document.addEventListener('click',async(e)=>{const btn=e.target.closest('[data-mark-season-all]');if(!btn)return;e.preventDefault();e.stopPropagation();if(btn.disabled)return;const showId=btn.dataset.markSeasonAll,season=btn.dataset.seasonNum;if(!showId||season==null||season==='undefined')return;if(!(await __confirm({icon:'✓',title:'标记本季已看',message:'确定要把第 '+season+' 季所有已播出集数标记为已看吗？',okText:'标记',tone:'success'})))return;const prev=btn.textContent;btn.disabled=true;btn.textContent='…';try{await __enqueueTrakt(async()=>{let data=await __apiWrite('/api/mark-season-watched',{showId,season:Number(season)},{silent:true,failPrefix:'标记失败'});if(data==null)data={};if(data&&data.marked===0){btn.disabled=false;btn.textContent=prev;__toast(data.message||'本季暂无可标记的已播出集数',{type:'warn'});return;}btn.textContent='✓ 已标记';btn.classList.add('done');__toast(data.message||('已标记本季 '+(data&&data.marked?data.marked:0)+' 集'),{type:'success'});const parts=location.pathname.split('/').filter(Boolean);if(parts[0]==='detail'&&parts.length===3){}if(window.__afterWriteSoftRefresh)window.__afterWriteSoftRefresh();});}catch(err){btn.disabled=false;btn.textContent=prev;__errToast('标记失败',err);}},true);
let __enrichTimer=null;
const __enrichPromises=new Map();
function __scheduleEnrich(){
  if(__enrichTimer)return;
  __enrichTimer=setTimeout(function(){
    __enrichTimer=null;
    var run=function(){
      try{if(window.__setupNameMarquee)window.__setupNameMarquee();}catch(e){}
      __runEnrich();
    };
    if(typeof requestAnimationFrame==='function'){
      requestAnimationFrame(function(){requestAnimationFrame(run);});
    }else{
      setTimeout(run,32);
    }
  },80);
}
window.__scheduleEnrich=__scheduleEnrich;
async function __runEnrich(){__enrichTimer=null;const els=[...document.querySelectorAll('[data-enrich-key]')];if(!els.length)return;const byKey=new Map();for(const el of els){const k=el.dataset.enrichKey;if(!k)continue;if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(el);el.removeAttribute('data-enrich-key');}if(!byKey.size)return;const needFetch=[];for(const[k,group]of byKey.entries()){const existing=__enrichPromises.get(k);if(existing){existing.then(d=>{if(d)group.forEach(el=>__applyEnrich(el,d));});}else{needFetch.push(k);}}if(!needFetch.length)return;for(let bi=0;bi<needFetch.length;bi+=20){const chunk=needFetch.slice(bi,bi+20);const batchPromise=fetch('/api/enrich',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:chunk.map(function(k){return{key:k};})})}).then(function(r){return r.ok?r.json():{};}).catch(function(){return{};});for(const k of chunk){const perKey=batchPromise.then(function(data){return(data&&data[k])||null;});__enrichPromises.set(k,perKey);perKey.then(function(d){var group=byKey.get(k)||[];if(d)group.forEach(function(el){__applyEnrich(el,d);});else{__enrichPromises.delete(k);group.forEach(function(el){if(!el.hasAttribute('data-enrich-key'))el.setAttribute('data-enrich-key',k);});}});}}if(__enrichPromises.size>400){const arr=[...__enrichPromises.keys()];for(let i=0;i<200;i++)__enrichPromises.delete(arr[i]);}}
function __applyEnrich(el,d){const posterBox=el.querySelector('.cw-poster')||el.querySelector('.poster');const locked=el.getAttribute('data-lock-poster')==='1';if(posterBox&&d.poster&&!locked){const proxiedPoster=__imgProxy(d.poster);let cur=posterBox.querySelector('img');if(cur){if(cur.complete&&cur.naturalWidth>0)return;if(cur.src!==proxiedPoster){cur.src=proxiedPoster;cur.style.display='';const ph=posterBox.querySelector('.poster-ph');if(ph)ph.style.display='none';}}else{cur=posterBox.querySelector('.poster-ph');if(cur){const img=document.createElement('img');img.src=proxiedPoster;img.loading='lazy';img.alt='';img.onerror=function(){this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';};const ph=document.createElement('div');ph.className='poster-ph';ph.style.display='none';ph.innerHTML=cur.innerHTML;cur.replaceWith(img,ph);}}}if(d.title){const nameEl=el.querySelector('.name');if(nameEl)nameEl.textContent=d.title;const cwTitle=el.querySelector('.cw-title');if(cwTitle)cwTitle.textContent=d.title;}if(d.overview){const info=el.querySelector('.info');if(info){let ov=info.querySelector('.overview');if(!ov){ov=document.createElement('div');ov.className='overview';const meta=info.querySelector('.meta');if(meta&&meta.nextSibling)info.insertBefore(ov,meta.nextSibling);else info.appendChild(ov);}ov.textContent=d.overview;}}}
window.__summaryState={period:'month',ref:''};
function __sumDefaultRef(period){var d=new Date(Date.now()+${BJ_OFFSET_MS});if(period==='year')return String(d.getUTCFullYear());return d.toISOString().slice(0,7);}
function __sumHeatmax(days){var m=1;if(days)for(var i=0;i<days.length;i++)if(days[i].count>m)m=days[i].count;return m;}
function __sumRender(data){if(!data||data.error){var em=(data&&data.error==='429 cooling')?'Trakt 正在限流，请稍后再试':'小结加载失败，请稍后重试';var lt=(data&&data.lifetime)?'<div class="sum-muted" style="margin-top:8px">累计：电影 '+data.lifetime.movies+' · 剧集 '+data.lifetime.shows+' · 集数 '+data.lifetime.episodes+'</div>':'';return '<div class="empty"><p>'+em+'</p>'+lt+'<button class="btn-ghost" type="button" style="margin-top:14px" onclick="window.__loadSummary(true,true)">重新统计</button></div>';}if(!data.movies&&!data.shows&&!data.episodes&&data.diag&&data.diag.items===0){return __sumEmptyRender(data);}var max=__sumHeatmax(data.days);var heat='';if(data.days&&data.days.length){heat='<div class="sum-heat">';for(var i=0;i<data.days.length;i++){var d=data.days[i],lv=Math.min(4,Math.ceil((d.count/max)*4));heat+='<span class="sum-heat-cell lv'+lv+'" title="'+__esc(d.date)+' · '+d.count+' 次"></span>';}heat+='</div>';}else heat='<p class="sum-muted">这段时间还没有观看记录</p>';function listBlock(title,rows,kind){if(!rows||!rows.length)return '';var h='<div class="sum-block"><h3 class="sum-h3">'+title+'</h3><div class="sum-list">';for(var i=0;i<rows.length;i++){var r=rows[i],meta='';if(kind==='movie')meta=r.plays+' 次'+(r.minutes?(' · '+r.minutes+' 分钟'):'');else meta=r.episodes+' 集 · '+r.plays+' 次';var clickable=r.detailType&&r.detailId;var openAttr=clickable?(' data-sum-type="'+__esc(r.detailType)+'" data-sum-id="'+__esc(r.detailId)+'" role="button" tabindex="0"'):'';var cls='sum-row'+(clickable?' sum-row-click':'');h+='<div class="'+cls+'"'+openAttr+'><span class="sum-rank">'+(i+1)+'</span><div class="sum-row-body"><div class="sum-row-title">'+__esc(r.title)+(r.year?(' <span class="sum-year">'+r.year+'</span>'):'')+'</div><div class="sum-row-meta">'+meta+'</div></div></div>';}return h+'</div></div>';}var busiest=data.busiest?'<div class="sum-chip">最忙一天 <strong>'+__esc(data.busiest.date)+'</strong> · '+data.busiest.count+' 次</div>':'';var trunc=data.truncated?'<p class="sum-muted">记录较多，仅统计本时段前 '+data.sampleSize+' 条</p>':'';var life=data.lifetime;var lifeHtml='';if(life){lifeHtml='<div class="sum-lifetime"><div class="sum-life-title">全部累计</div><div class="sum-life-grid"><div class="sum-life-item"><div class="sum-life-num">'+(life.movies||0)+'</div><div class="sum-life-label">电影</div></div><div class="sum-life-item"><div class="sum-life-num">'+(life.shows||0)+'</div><div class="sum-life-label">剧集</div></div><div class="sum-life-item"><div class="sum-life-num">'+(life.episodes||0)+'</div><div class="sum-life-label">集数</div></div><div class="sum-life-item"><div class="sum-life-num">'+(life.hours||0)+'</div><div class="sum-life-label">小时</div></div></div></div>';}return '<div class="sum-wrap">'+lifeHtml+'<div class="sum-nav">'+'<button type="button" class="sum-nav-btn" onclick="window.__summaryNav(-1)" aria-label="上一时段">‹</button>'+'<div class="sum-nav-center">'+'<div class="sum-period-tabs">'+'<button type="button" class="sum-period-btn'+(data.period==='month'?' active':'')+'" onclick="window.__summarySetPeriod(\\'month\\')">月度</button>'+'<button type="button" class="sum-period-btn'+(data.period==='year'?' active':'')+'" onclick="window.__summarySetPeriod(\\'year\\')">年度</button>'+'</div>'+'<div class="sum-label">'+__esc(data.label)+'</div>'+'</div>'+'<button type="button" class="sum-nav-btn" onclick="window.__summaryNav(1)" aria-label="下一时段">›</button>'+'<button type="button" class="sum-nav-btn" onclick="window.__loadSummary(true,true)" aria-label="重新统计" title="重新统计">⟳</button>'+'</div>'+'<div class="sum-stats">'+'<div class="sum-stat"><div class="sum-stat-num">'+data.movies+'</div><div class="sum-stat-label">电影</div></div>'+'<div class="sum-stat"><div class="sum-stat-num">'+data.shows+'</div><div class="sum-stat-label">剧集</div></div>'+'<div class="sum-stat"><div class="sum-stat-num">'+data.episodes+'</div><div class="sum-stat-label">集数</div></div>'+'<div class="sum-stat"><div class="sum-stat-num">'+data.hours+'</div><div class="sum-stat-label">小时</div></div>'+'</div>'+busiest+trunc+'<div class="sum-block"><h3 class="sum-h3">观看热力</h3>'+heat+'</div>'+listBlock('电影 TOP',data.topMovies,'movie')+listBlock('剧集 TOP',data.topShows,'show')+'</div>';}
function __sumEmptyRender(data){var dx=data.diag||{};var note=(dx.items===0)?('Trakt 在 '+__esc(data.label||'')+' 这段时间内返回 0 条观看记录'):'';var range=dx.start&&dx.end?('<div class="sum-muted" style="margin-top:6px;font-size:.75rem">查询区间 '+__esc(String(dx.start).slice(0,10))+' ~ '+__esc(String(dx.end).slice(0,10))+'</div>'):'';var life=data.lifetime;var lifeHtml='';if(life){lifeHtml='<div class="sum-lifetime"><div class="sum-life-title">全部累计</div><div class="sum-life-grid">'+'<div class="sum-life-item"><div class="sum-life-num">'+(life.movies||0)+'</div><div class="sum-life-label">电影</div></div>'+'<div class="sum-life-item"><div class="sum-life-num">'+(life.shows||0)+'</div><div class="sum-life-label">剧集</div></div>'+'<div class="sum-life-item"><div class="sum-life-num">'+(life.episodes||0)+'</div><div class="sum-life-label">集数</div></div>'+'<div class="sum-life-item"><div class="sum-life-num">'+(life.hours||0)+'</div><div class="sum-life-label">小时</div></div>'+'</div></div>';}
var nav='<div class="sum-nav">'+'<button type="button" class="sum-nav-btn" onclick="window.__summaryNav(-1)" aria-label="上一时段">‹</button>'+'<div class="sum-nav-center"><div class="sum-period-tabs">'+'<button type="button" class="sum-period-btn'+(data.period==='month'?' active':'')+'" onclick="window.__summarySetPeriod(\\\'month\\\')">月度</button>'+'<button type="button" class="sum-period-btn'+(data.period==='year'?' active':'')+'" onclick="window.__summarySetPeriod(\\\'year\\\')">年度</button>'+'</div><div class="sum-label">'+__esc(data.label||'')+'</div></div>'+'<button type="button" class="sum-nav-btn" onclick="window.__summaryNav(1)" aria-label="下一时段">›</button>'+'<button type="button" class="sum-nav-btn" onclick="window.__loadSummary(true,true)" aria-label="重新统计" title="重新统计">⟳</button>'+'</div>';return '<div class="sum-wrap">'+lifeHtml+nav+'<div class="empty" style="padding:18px 0"><p>这段时间还没有观看记录</p>'+(note?'<p class="sum-muted">'+note+'</p>':'')+range+'<button class="btn-ghost" type="button" style="margin-top:12px" onclick="window.__loadSummary(true,true)">重新统计</button></div></div>';}
window.__summarySetPeriod=function(period){window.__summaryState.period=period;window.__summaryState.ref=__sumDefaultRef(period);window.__loadSummary(true);};
window.__summaryNav=function(dir){var st=window.__summaryState;if(!st._prevRef&&!st._nextRef)return;if(dir<0&&st._prevRef)st.ref=st._prevRef;if(dir>0&&st._nextRef)st.ref=st._nextRef;window.__loadSummary(true);};
document.addEventListener('click',function(e){var row=e.target&&e.target.closest&&e.target.closest('.sum-row-click');if(!row)return;var type=row.getAttribute('data-sum-type'),id=row.getAttribute('data-sum-id');if(!type||!id)return;e.preventDefault();if(typeof openDetail==='function')openDetail(type,id,true);});
window.__openSummary=function(){var modal=document.getElementById('summary-modal');if(!modal)return;try{modal.style.removeProperty('display');}catch(e){modal.style.display='';}modal.classList.remove('closing');modal.classList.add('open');document.body.style.overflow='hidden';
  try{
    var sumBody=document.getElementById('summary-modal-body');
    var loadedAt=Number((sumBody&&sumBody.dataset.loadedAt)||0);
    var stale=!loadedAt||(Date.now()-loadedAt>15*60*1000);
    window.__loadSummary(stale);
  }catch(err){console.error(err);}};
window.__closeSummary=function(){var modal=document.getElementById('summary-modal');if(modal){modal.classList.remove('open');}document.body.style.overflow='';};
window.__loadSummary=async function(force,hard){var body=document.getElementById('summary-modal-body');if(!body)return;if(body.dataset.loaded==='1'&&!force&&!hard)return;var st=window.__summaryState;if(!st.ref)st.ref=__sumDefaultRef(st.period);
  var had=body.dataset.loaded==='1';
  var refKey=st.period+':'+st.ref,prevRef=body.dataset.sumRef;
  body.dataset.sumRef=refKey;
  var fresh=(!had)||hard||(prevRef&&prevRef!==refKey);
  if(fresh)body.innerHTML=__skSummary();
  else if(!body.querySelector('.sum-loading'))body.insertAdjacentHTML('afterbegin','<div class="sum-loading">正在更新…</div>');
  var lsKey='mt:sum:'+st.period+':'+st.ref;
  try{
    var cached=null;
    try{var raw=localStorage.getItem(lsKey);if(raw){var o=JSON.parse(raw);if(o&&o.data&&(!o._exp||o._exp>Date.now()))cached=o.data;}}catch(e){}
    if(cached&&!cached.error&&!force){
      st.ref=cached.ref||st.ref;st.period=cached.period||st.period;
      st._prevRef=cached.prevRef||null;st._nextRef=cached.nextRef||null;
      body.innerHTML=__sumRender(cached);body.dataset.loaded='1';body.dataset.loadedAt=String(Date.now());
      body.dataset.sumRef=st.period+':'+st.ref;
    }
    var r=await fetch('/api/summary?period='+encodeURIComponent(st.period)+'&ref='+encodeURIComponent(st.ref)+(hard?'&force=1':''));
    if(!r.ok)throw new Error('HTTP '+r.status);
    var data=await r.json();
    if(data&&!data.error&&!data.__error){
      st.ref=data.ref||st.ref;st.period=data.period||st.period;
      st._prevRef=data.prevRef||null;st._nextRef=data.nextRef||null;
      body.innerHTML=__sumRender(data);body.dataset.loaded='1';body.dataset.loadedAt=String(Date.now());
      body.dataset.sumRef=st.period+':'+st.ref;
      var __cur=(st.period==='month')?__sumDefaultRef('month'):__sumDefaultRef('year');
      var __lsTtl=(st.ref===__cur)?900e3:7*86400e3;
      try{localStorage.setItem('mt:sum:'+st.period+':'+st.ref,JSON.stringify({data:data,_exp:Date.now()+__lsTtl}));}catch(e){}
    }else if(!cached&&!had){
      body.innerHTML='<div class="empty"><p>小结暂无数据</p></div>';body.dataset.loaded='0';
    }
  }catch(e){
    if(body.dataset.loaded!=='1'){
      body.innerHTML='<div class="empty"><p>小结加载失败，请稍后重试</p></div>';body.dataset.loaded='0';
    }
  }finally{
    var __ld=body.querySelector('.sum-loading');
    if(__ld)__ld.parentNode.removeChild(__ld);
  }
};
document.addEventListener('keydown',function(e){if(e.key==='Escape'){var m=document.getElementById('summary-modal');if(m&&m.classList.contains('open'))window.__closeSummary();}});
let __personLoadingId=0;
window.__openPerson=async function(id,name){if(!id)return;const modal=document.getElementById('person-modal');const body=document.getElementById('person-modal-body');const titleEl=document.getElementById('person-modal-name');if(!modal||!body)return;if(titleEl)titleEl.textContent=name||'';modal.classList.add('open');document.body.style.overflow='hidden';const reqId=++__personLoadingId;body.innerHTML=__loadingBlock('detail','正在加载人物资料');body.scrollTop=0;try{const r=await fetch('/api/person?id='+encodeURIComponent(id));if(reqId!==__personLoadingId)return;if(!r.ok)throw new Error('HTTP '+r.status);body.innerHTML=await r.text();}catch(e){if(reqId!==__personLoadingId)return;body.innerHTML='<div class="modal-error"><p>加载失败，请稍后重试</p></div>';}};
window.closePerson=function(){const modal=document.getElementById('person-modal');if(!modal)return;modal.classList.remove('open');const d=document.getElementById('modal');if(d&&d.classList.contains('open'))return;document.body.style.overflow='';};
document.addEventListener('click',function(e){const el=e.target.closest('[data-person-id]');if(!el)return;e.preventDefault();e.stopPropagation();window.__openPerson(el.getAttribute('data-person-id'),el.getAttribute('data-person-name')||'');});
document.addEventListener('click',function(e){const el=e.target.closest('[data-detail-type]');if(!el)return;if(el.closest('#person-modal')){window.closePerson();document.body.style.overflow='hidden';}},true);
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;const pm=document.getElementById('person-modal');if(pm&&pm.classList.contains('open')){window.closePerson();e.stopPropagation();}},true);
document.addEventListener('click',async function(e){
  var btn=e.target&&e.target.closest&&e.target.closest('[data-copy-url]');
  if(!btn)return;
  e.preventDefault();e.stopPropagation();
  var url=btn.getAttribute('data-copy-url');
  if(!url)return;
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
      await navigator.clipboard.writeText(url);
    }else{
      var ta=document.createElement('textarea');
      ta.value=url;ta.setAttribute('readonly','');
      ta.style.cssText='position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);ta.select();
      document.execCommand('copy');document.body.removeChild(ta);
    }
    if(window.__toast)window.__toast('已复制 TMDB 链接',{type:'success',duration:1800});
  }catch(err){
    if(window.__toast)window.__toast('复制失败',{type:'error',duration:2000});
  }
},true);
document.addEventListener('click',function(e){const card=e.target.closest('.trailer-card');if(!card||card.classList.contains('playing'))return;const key=card.getAttribute('data-yt-key');if(!key)return;card.classList.add('playing');const frame=card.querySelector('.trailer-frame');if(frame){var src='https://www.youtube.com/embed/'+encodeURIComponent(key)+'?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1';frame.innerHTML='<iframe src="'+src+'" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture;web-share" allowfullscreen playsinline referrerpolicy="strict-origin-when-cross-origin"></iframe>'+'<a class="trailer-yt-open" href="https://www.youtube.com/watch?v='+encodeURIComponent(key)+'" target="_blank" rel="noopener" onclick="event.stopPropagation()">在 YouTube 打开</a>';}});
window.addEventListener('load',()=>{setTimeout(__runEnrich,200);});
(function(){
  if(typeof MutationObserver!=='function')return;
  var SEL='.modal,.list-modal,.summary-modal,.person-modal,.confirm-modal,.show-cal-modal,.cw-sheet';
  var CLS=['modal','list-modal','summary-modal','person-modal','confirm-modal','show-cal-modal','cw-sheet'];
  var CLOSE_MS=200;
  var Z_BASE=1000,Z_STEP=10,Z_MAX=8000,zTop=Z_BASE;
  function isOverlay(el){
    if(!el||el.nodeType!==1)return false;
    for(var i=0;i<CLS.length;i++)if(el.classList.contains(CLS[i]))return true;
    return false;
  }
  function all(){
    var out=[],nodes=document.querySelectorAll(SEL);
    for(var i=0;i<nodes.length;i++)if(isOverlay(nodes[i]))out.push(nodes[i]);
    return out;
  }
  function compact(){
    var arr=all(),keep=[];
    for(var i=0;i<arr.length;i++)if(arr[i].__mtZ)keep.push(arr[i]);
    keep.sort(function(a,b){return (a.__mtZ||0)-(b.__mtZ||0);});
    zTop=Z_BASE;
    for(var i=0;i<keep.length;i++){zTop+=Z_STEP;keep[i].__mtZ=zTop;keep[i].style.zIndex=String(zTop);}
  }
  function raise(el){
    if(zTop+Z_STEP>Z_MAX)compact();
    zTop+=Z_STEP;
    el.__mtZ=zTop;
    el.style.zIndex=String(zTop);
  }
  function drop(el){
    if(!el.__mtZ)return;
    delete el.__mtZ;
    el.style.removeProperty('z-index');
  }
  function sync(){
    var arr=all(),any=false;
    for(var i=0;i<arr.length;i++){
      var el=arr[i];
      var now=el.classList.contains('open');
      var was=(el.__mtWas===true);
      var first=(el.__mtWas===undefined);
      el.__mtWas=now;
      if(first||now===was){
        if(now){if(!el.__mtZ)raise(el);any=true;}
        continue;
      }
      if(now){
        if(el.__mtT){clearTimeout(el.__mtT);el.__mtT=null;}
        el.classList.remove('closing');
        drop(el);raise(el);
        try{var pn0=el.querySelector(PANEL_SEL);if(pn0)pn0.__mtH=null;}catch(e){}
        any=true;
        continue;
      }
      el.classList.add('closing');
      any=true;
      if(el.__mtT)clearTimeout(el.__mtT);
      (function(node){
        node.__mtT=setTimeout(function(){
          node.__mtT=null;
          node.classList.remove('closing');
          drop(node);
          var rest=all(),still=false;
          for(var k=0;k<rest.length;k++){
            if(rest[k]!==node&&(rest[k].classList.contains('open')||rest[k].classList.contains('closing'))){still=true;break;}
          }
          if(!still){document.body.style.overflow='';zTop=Z_BASE;}
        },CLOSE_MS);
      })(el);
    }
    if(!any){for(var k2=0;k2<arr.length;k2++)drop(arr[k2]);zTop=Z_BASE;}
    watchPanels();
  }
  var PANEL_SEL='.modal-shell,.list-modal-panel,.summary-panel,.person-panel,.confirm-panel,.show-cal-panel';
  function panelAnim(el,from,to){
    if(el.__mtHA)return;
    el.__mtHA=1;
    var oldOverflow=el.style.overflow;
    el.style.overflow='hidden';
    el.style.height=from+'px';
    void el.offsetHeight;
    el.style.transition='height .3s cubic-bezier(.34,1.06,.5,1)';
    el.style.height=to+'px';
    var done=function(){
      if(!el.__mtHA)return;
      el.__mtHA=0;
      el.style.transition='';
      el.style.height='';
      el.style.overflow=oldOverflow;
    };
    el.addEventListener('transitionend',done,{once:true});
    setTimeout(done,420);
  }
  var ro=null;
  function watchPanels(){
    if(!ro)return;
    var ps=document.querySelectorAll(PANEL_SEL);
    for(var i=0;i<ps.length;i++){
      var el=ps[i];
      if(el.__mtW)continue;
      el.__mtW=1;
      el.__mtH=el.offsetHeight;
      ro.observe(el);
    }
  }
  if(typeof ResizeObserver==='function'){
    ro=new ResizeObserver(function(entries){
      for(var i=0;i<entries.length;i++){
        var el=entries[i].target;
        var h=(entries[i].borderBoxSize&&entries[i].borderBoxSize[0])
          ? entries[i].borderBoxSize[0].blockSize
          : el.offsetHeight;
        var prev=el.__mtH;
        el.__mtH=h;
        if(el.__mtHA)continue;
        if(prev==null||!isFinite(prev)||Math.abs(h-prev)<8)continue;
        var host=el.closest?el.closest('.modal,.list-modal,.summary-modal,.person-modal,.confirm-modal,.show-cal-modal,.cw-sheet'):null;
        if(!host||!host.classList.contains('open'))continue;
        panelAnim(el,prev,h);
      }
    });
  }
  var pending=false;
  function schedule(){
    if(pending)return;
    pending=true;
    (window.requestAnimationFrame||function(f){return setTimeout(f,16);})(function(){pending=false;sync();});
  }
  var mo=new MutationObserver(function(muts){
    for(var i=0;i<muts.length;i++){
      var m=muts[i];
      if(m.type==='attributes'){if(isOverlay(m.target)){sync();return;}}
      else if(m.target===document.body||m.target.parentNode===document.body){schedule();return;}
    }
  });
  mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  sync();
})();`
  );
}

/* Critical CSS overrides — kept next to pageStyles for readability */
const INLINE_CRITICAL_CSS = `
@media (min-width:768px){
  #search-results .trending-scroll>.item,
  #search-results .h-scroll>.item,
  #search-results>.item,
  #search-results .item:not(.trending-scroll .item){
    background:transparent !important;
    background-image:none !important;
    border:0 !important;
    border-radius:0 !important;
    box-shadow:none !important;
    padding:0 !important;
  }
  #search-results .trending-scroll>.item:hover,
  #search-results .h-scroll>.item:hover,
  #search-results>.item:hover,
  #search-results .item:not(.trending-scroll .item):hover{
    background:transparent !important;
    background-image:none !important;
    border:0 !important;
    box-shadow:none !important;
  }
  html[data-theme="light"] #search-results .trending-scroll>.item,
  html[data-theme="light"] #search-results .h-scroll>.item,
  html[data-theme="light"] #search-results>.item,
  html[data-theme="light"] #search-results .item:not(.trending-scroll .item){
    background:transparent !important;
    background-image:none !important;
    border:0 !important;
    box-shadow:none !important;
  }
}
html:not([data-theme="light"]) .top-sticky,
html[data-theme="dark"] .top-sticky{
  background:rgba(20,17,32,0.82) !important;
  -webkit-backdrop-filter:blur(18px) saturate(150%) !important;
  backdrop-filter:blur(18px) saturate(150%) !important;
}
html[data-theme="light"] .top-sticky{
  background:rgba(255,255,255,0.84) !important;
  -webkit-backdrop-filter:blur(18px) saturate(150%) !important;
  backdrop-filter:blur(18px) saturate(150%) !important;
}
html.scrolling:not([data-theme="light"]) .top-sticky,
html.scrolling[data-theme="dark"] .top-sticky{
  background:rgba(20,17,32,0.94) !important;
}
html.scrolling[data-theme="light"] .top-sticky{
  background:rgba(255,255,255,0.95) !important;
}
html:not([data-theme="light"]) .tabs,
html[data-theme="dark"] .tabs{
  background:rgba(20,17,32,0.82) !important;
  -webkit-backdrop-filter:blur(18px) saturate(150%) !important;
  backdrop-filter:blur(18px) saturate(150%) !important;
}
html[data-theme="light"] .tabs{
  background:rgba(255,255,255,0.84) !important;
  -webkit-backdrop-filter:blur(18px) saturate(150%) !important;
  backdrop-filter:blur(18px) saturate(150%) !important;
}
html.scrolling:not([data-theme="light"]) .tabs,
html.scrolling[data-theme="dark"] .tabs{
  background:rgba(20,17,32,0.94) !important;
}
html.scrolling[data-theme="light"] .tabs{
  background:rgba(255,255,255,0.95) !important;
}
@media (min-width:768px){
  #progress-grid>.item{
    background:transparent !important;
    background-image:none !important;
    border:0 !important;
    border-radius:0 !important;
    box-shadow:none !important;
    padding:0 !important;
  }
  #progress-grid>.item:hover{
    background:transparent !important;
    background-image:none !important;
    border:0 !important;
    box-shadow:none !important;
  }
  html[data-theme="light"] #progress-grid>.item,
  html[data-theme="light"] #progress-grid>.item:hover{
    background:transparent !important;
    background-image:none !important;
    border:0 !important;
    box-shadow:none !important;
  }
}
html:not([data-theme="light"]) .modal-shell,
html[data-theme="dark"] .modal-shell,
html:not([data-theme="light"]) .list-modal-panel,
html[data-theme="dark"] .list-modal-panel,
html:not([data-theme="light"]) .cw-sheet-panel,
html[data-theme="dark"] .cw-sheet-panel,
html:not([data-theme="light"]) .summary-panel,
html[data-theme="dark"] .summary-panel,
html:not([data-theme="light"]) .person-panel,
html[data-theme="dark"] .person-panel,
html:not([data-theme="light"]) .confirm-panel,
html[data-theme="dark"] .confirm-panel,
html:not([data-theme="light"]) .show-cal-panel,
html[data-theme="dark"] .show-cal-panel{
  background:rgba(20,17,32,0.66) !important;
  border:1px solid rgba(255,255,255,0.12) !important;
  box-shadow:0 28px 80px rgba(0,0,0,0.55),inset 0 1px 0 rgba(255,255,255,0.10) !important;
  -webkit-backdrop-filter:blur(26px) saturate(170%) !important;
  backdrop-filter:blur(26px) saturate(170%) !important;
}
html[data-theme="light"] .modal-shell,
html[data-theme="light"] .list-modal-panel,
html[data-theme="light"] .cw-sheet-panel,
html[data-theme="light"] .summary-panel,
html[data-theme="light"] .person-panel,
html[data-theme="light"] .confirm-panel,
html[data-theme="light"] .show-cal-panel{
  background:rgba(255,255,255,0.76) !important;
  border:1px solid rgba(255,255,255,0.85) !important;
  box-shadow:0 26px 76px rgba(35,22,70,0.16),inset 0 1px 0 rgba(255,255,255,0.95) !important;
  -webkit-backdrop-filter:blur(26px) saturate(160%) !important;
  backdrop-filter:blur(26px) saturate(160%) !important;
}
html:not([data-theme="light"]) .modal-backdrop,
html[data-theme="dark"] .modal-backdrop,
html:not([data-theme="light"]) .list-modal-backdrop,
html[data-theme="dark"] .list-modal-backdrop,
html:not([data-theme="light"]) .summary-backdrop,
html[data-theme="dark"] .summary-backdrop,
html:not([data-theme="light"]) .person-backdrop,
html[data-theme="dark"] .person-backdrop,
html:not([data-theme="light"]) .confirm-backdrop,
html[data-theme="dark"] .confirm-backdrop,
html:not([data-theme="light"]) .show-cal-backdrop,
html[data-theme="dark"] .show-cal-backdrop,
html:not([data-theme="light"]) .cw-sheet-backdrop,
html[data-theme="dark"] .cw-sheet-backdrop{
  background:rgba(6,5,12,0.32) !important;
}
html[data-theme="light"] .modal-backdrop,
html[data-theme="light"] .list-modal-backdrop,
html[data-theme="light"] .summary-backdrop,
html[data-theme="light"] .person-backdrop,
html[data-theme="light"] .confirm-backdrop,
html[data-theme="light"] .show-cal-backdrop,
html[data-theme="light"] .cw-sheet-backdrop{
  background:rgba(22,18,34,0.16) !important;
}
html:not([data-theme="light"]) .sum-lifetime,
html[data-theme="dark"] .sum-lifetime,
html:not([data-theme="light"]) .sum-stat,
html[data-theme="dark"] .sum-stat,
html:not([data-theme="light"]) .sum-row,
html[data-theme="dark"] .sum-row,
html:not([data-theme="light"]) .d-status,
html[data-theme="dark"] .d-status{
  background:rgba(255,255,255,0.06) !important;
  border-color:rgba(255,255,255,0.10) !important;
  box-shadow:none !important;
}
html[data-theme="light"] .sum-lifetime,
html[data-theme="light"] .sum-stat,
html[data-theme="light"] .sum-row,
html[data-theme="light"] .d-status{
  background:rgba(255,255,255,0.55) !important;
  border-color:rgba(0,0,0,0.06) !important;
  box-shadow:none !important;
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  html:not([data-theme="light"]) .modal-shell,
  html[data-theme="dark"] .modal-shell,
  html:not([data-theme="light"]) .list-modal-panel,
  html[data-theme="dark"] .list-modal-panel,
  html:not([data-theme="light"]) .cw-sheet-panel,
  html[data-theme="dark"] .cw-sheet-panel,
  html:not([data-theme="light"]) .summary-panel,
  html[data-theme="dark"] .summary-panel,
  html:not([data-theme="light"]) .person-panel,
  html[data-theme="dark"] .person-panel,
  html:not([data-theme="light"]) .confirm-panel,
  html[data-theme="dark"] .confirm-panel,
  html:not([data-theme="light"]) .show-cal-panel,
  html[data-theme="dark"] .show-cal-panel{ background: rgba(20,17,32,0.94) !important; }
  html[data-theme="light"] .modal-shell,
  html[data-theme="light"] .list-modal-panel,
  html[data-theme="light"] .cw-sheet-panel,
  html[data-theme="light"] .summary-panel,
  html[data-theme="light"] .person-panel,
  html[data-theme="light"] .confirm-panel,
  html[data-theme="light"] .show-cal-panel{ background: rgba(255,255,255,0.95) !important; }
  html:not([data-theme="light"]) .top-sticky,
  html[data-theme="dark"] .top-sticky,
  html:not([data-theme="light"]) .tabs,
  html[data-theme="dark"] .tabs{ background: rgba(20,17,32,0.96) !important; }
  html[data-theme="light"] .top-sticky,
  html[data-theme="light"] .tabs{ background: rgba(255,255,255,0.96) !important; }
}
#search-results .item,
#progress-grid>.item,
.hist-day-grid .item,
#watchlist .grid>.item,
#watchlist-grid>.item{
  background:transparent !important;
  background-image:none !important;
  border-color:transparent !important;
  box-shadow:none !important;
}
#search-results .item:hover,
#progress-grid>.item:hover,
.hist-day-grid .item:hover,
#watchlist .grid>.item:hover,
#watchlist-grid>.item:hover{
  background:transparent !important;
  border-color:transparent !important;
  box-shadow:none !important;
}
html:not([data-theme="light"]) .cal-day-col:not(.is-today),
html[data-theme="dark"] .cal-day-col:not(.is-today),
html:not([data-theme="light"]) .cal-strip-day:not(.is-today):not(.is-on),
html[data-theme="dark"] .cal-strip-day:not(.is-today):not(.is-on),
.cal-day-col:not(.is-today),
.cal-strip-day:not(.is-today):not(.is-on){
  background:transparent !important;
  background-image:none !important;
  border:1px solid rgba(255,255,255,.12) !important;
  border-radius:20px !important;
  box-shadow:none !important;
}
html:not([data-theme="light"]) .cal-strip-day:not(.is-today):not(.is-on),
html[data-theme="dark"] .cal-strip-day:not(.is-today):not(.is-on),
.cal-strip-day:not(.is-today):not(.is-on){ border-radius:14px !important; }
html[data-theme="light"] .cal-day-col:not(.is-today),
html[data-theme="light"] .cal-strip-day:not(.is-today):not(.is-on){
  background:transparent !important;
  background-image:none !important;
  border:1px solid rgba(15,23,42,.12) !important;
  border-radius:20px !important;
  box-shadow:none !important;
}
html[data-theme="light"] .cal-strip-day:not(.is-today):not(.is-on){ border-radius:14px !important; }
html:not([data-theme="light"]) .cal-day-col:not(.is-today):hover,
html[data-theme="dark"] .cal-day-col:not(.is-today):hover,
html:not([data-theme="light"]) .cal-strip-day:not(.is-today):not(.is-on):hover,
html[data-theme="dark"] .cal-strip-day:not(.is-today):not(.is-on):hover,
.cal-day-col:not(.is-today):hover,
.cal-strip-day:not(.is-today):not(.is-on):hover{
  border-color:rgba(255,255,255,.24) !important;
  background:transparent !important;
  box-shadow:none !important;
}
html[data-theme="light"] .cal-day-col:not(.is-today):hover,
html[data-theme="light"] .cal-strip-day:not(.is-today):not(.is-on):hover{
  border-color:rgba(15,23,42,.24) !important;
  background:transparent !important;
}
.cal-day-items>.item,
.cal-day-items>.item.item{
  background:transparent !important;
  background-image:none !important;
  border-color:transparent !important;
  box-shadow:none !important;
}
.cal-day-items>.item:hover{
  background:transparent !important;
  border-color:transparent !important;
  box-shadow:none !important;
}
html:not([data-theme="light"]) .cal-strip-day.is-on:not(.is-today),
html[data-theme="dark"] .cal-strip-day.is-on:not(.is-today){
  background:rgba(124,58,237,.16) !important;
  border:1px solid rgba(167,139,250,.45) !important;
  box-shadow:none !important;
}
html[data-theme="light"] .cal-strip-day.is-on:not(.is-today){
  background:rgba(124,58,237,.10) !important;
  border:1px solid rgba(124,58,237,.35) !important;
  box-shadow:none !important;
}
@media (max-width:767px){
  #search-results .trending-scroll,
  #progress-grid,
  #watchlist .grid,
  #watchlist-grid,
  .hist-day-grid{
    gap:16px !important;
  }
  html:not([data-theme="light"]) .cal-day-col:not(.is-today),
  html[data-theme="dark"] .cal-day-col:not(.is-today),
  html[data-theme="light"] .cal-day-col:not(.is-today),
  .cal-day-col:not(.is-today){
    border:none !important;
    border-radius:0 !important;
    background:transparent !important;
    box-shadow:none !important;
  }
  html:not([data-theme="light"]) .cal-day-items>.item,
  html[data-theme="dark"] .cal-day-items>.item,
  .cal-day-items>.item,
  .cal-day-items>.item.item{
    border:1px solid rgba(255,255,255,.12) !important;
    border-radius:14px !important;
    background:transparent !important;
    box-shadow:none !important;
  }
  html[data-theme="light"] .cal-day-items>.item,
  html[data-theme="light"] .cal-day-items>.item.item{
    border:1px solid rgba(15,23,42,.12) !important;
    border-radius:14px !important;
    background:transparent !important;
    box-shadow:none !important;
  }
}
`;

let __pageStylesCache = null;
function pageStyles() {
  if (__pageStylesCache) return __pageStylesCache;
  const LIGHT_THEME_VARS = `
  --danger-fg:#ff7b85;
  --chip-bg:#f4f4f5;
  --chip-bg-hover:#e4e4e7;
  --chip-fg:#3f3f46;
  --chip-fg-hover:#18181b;
  --chip-border:rgba(0,0,0,0.1);
  --chip-accent:#7c3aed;
  --pill-bg:rgba(255,255,255,0.92);
  --pill-border:rgba(0,0,0,0.1);
  --pill-shadow:0 8px 28px rgba(0,0,0,0.08);
  --pill-fg:rgba(0,0,0,0.6);
  --pill-act-hover:rgba(0,0,0,0.06);
  --bg:#ffffff;
  --surface:#ffffff;
  --surface-2:#f7f7f8;
  --surface-3:#f1f1f3;
  --border:rgba(0,0,0,0.08);
  --border-strong:rgba(0,0,0,0.14);
  --text:#18181b;
  --text-dim:#52525b;
  --text-mute:#71717a;
  --accent:#7c3aed;
  --accent-2:#6d28d9;
  --accent-soft:rgba(124,58,237,0.09);
  --accent-glow:rgba(124,58,237,0.2);
  --success:#059669;
  --blue:#6d28d9;
  --shadow-card:0 8px 28px rgba(0,0,0,0.08);
  --bg-solid:#ffffff;
  --panel-grad:linear-gradient(165deg,#ffffff 0%,#f7f7f8 100%);
  --hover-bg:rgba(0,0,0,0.035);
  --hover-bg-strong:rgba(0,0,0,0.06);
  --sticky-bg:rgba(243,243,245,0.92);
  --sticky-border:rgba(0,0,0,0.07);
  --sticky-shadow:0 6px 20px rgba(0,0,0,0.1);
  --overlay:rgba(15,18,26,0.42);
  --overlay-strong:rgba(15,18,26,0.45);
  --modal-bg:#ffffff;
  --toast-bg:rgba(24,24,27,0.94);
  --toast-text:#ffffff;
  --bar-track:rgba(0,0,0,0.08);
  --spinner-track:#e4e4e7;
  --spinner-active:#7c3aed;
  --splash-bg:radial-gradient(circle at 50% 45%,#ffffff 0%,#f4f4f6 62%);
  --launch-splash-bg:radial-gradient(120% 90% at 50% 108%,rgba(124,58,237,0.12) 0%,rgba(124,58,237,0) 55%),radial-gradient(110% 85% at 50% -12%,rgba(56,97,190,0.1) 0%,rgba(255,255,255,0) 55%),#ffffff;
  --launch-glow:rgba(124,58,237,0.1);
  --splash-glow-color:rgba(124,58,237,0.22);
  --splash-name-b:#52525b;
  --splash-bar-fill:linear-gradient(90deg,#6d28d9,#7c3aed);
  --name-grad:linear-gradient(135deg,#18181b 20%,#7c3aed 90%);
  --num-grad:linear-gradient(180deg,#18181b 0%,#7c3aed 100%);
  --brand-grad:linear-gradient(135deg,#6d28d9 0%,#7c3aed 100%);
  --brand-grad-hover:linear-gradient(145deg,#7c3aed,#8b5cf6);
  --tab-active-fg:#ffffff;
  --avatar-ring:rgba(124,58,237,0.4);
  --avatar-grad:linear-gradient(135deg,#ede9fe,#ddd6fe);
  --soft-card-grad:linear-gradient(135deg,#ffffff,#f1f1f3);
  --btn-hover-bg:rgba(124,58,237,0.1);
  --btn-hover-border:rgba(124,58,237,0.35);
  --btn-hover-shadow:0 4px 16px rgba(124,58,237,0.18);
  --danger-bg:rgba(248,113,113,0.16);
  --danger-border:rgba(248,113,113,0.5);
  --danger-shadow:0 4px 16px rgba(0,0,0,0.25);
  --poster-ph-bg:rgba(0,0,0,0.06);
  --platform-card-grad:linear-gradient(145deg,#f4f4f5 0%,#e9e9ec 100%);
  --platform-card-text:#3f3f46;
  --platform-shadow-hover:rgba(0,0,0,0.16);
  --scrollbar:#d4d4d8;
  --link:#6d28d9;
  --glass-bg:rgba(255,255,255,0.94);
  --glass-bg-strong:rgba(255,255,255,0.97);
  --glass-bg-soft:rgba(255,255,255,0.88);
  --glass-border:rgba(255,255,255,0.9);
  --glass-border-soft:rgba(0,0,0,0.08);
  --glass-highlight:rgba(255,255,255,1);
  --glass-shadow:0 12px 40px rgba(0,0,0,0.1),inset 0 1px 0 rgba(255,255,255,1);
  --glass-shadow-sm:0 6px 20px rgba(0,0,0,0.08),inset 0 1px 0 rgba(255,255,255,0.9);
  --glass-blur:blur(12px) saturate(165%);
  --dock-bg:rgba(255,255,255,0.92);
  --sheet-glass:rgba(255,255,255,0.96);
  --card-glass:rgba(255,255,255,0.72);
  --close-bg:rgba(255,255,255,0.75);
  --close-fg:#18181b;
  --close-border:rgba(0,0,0,0.08);
  --link-hover:#5b21b6;
  --success-fg:#059669;
  --warn-fg:#b45309;
  --cal-accent:#4a6db8;
  --cal-accent-2:#5b6b88;
  --cal-accent-3:#4a6db8;
  --cal-cell-border:#d4d9e6;
  --cal-soft:rgba(74,109,184,0.12);
  --cal-soft-border:rgba(74,109,184,0.3);
  --shadow-avatar:rgba(0,0,0,0.12);
  --shadow-login:rgba(0,0,0,0.1);
  --detail-hero-grad:linear-gradient(180deg,rgba(255,255,255,0.72),rgba(247,247,248,0.96));
  --detail-bg-filter:brightness(1.05) saturate(0.9);
`;
  __pageStylesCache = `
:root {
  --r-xs: 8px;
  --r-sm: 10px;
  --r-md: 14px;
  --r-lg: 18px;
  --r-xl: 22px;
  --r-full: 999px;
  --shadow-sm: 0 2px 8px rgba(0,0,0,.12), inset 0 1px 0 rgba(255,255,255,.06);
  --shadow-md: 0 6px 20px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.08);
  --shadow-lg: 0 14px 36px rgba(0,0,0,.28), 0 0 0 1px rgba(167,139,250,.16);
  --ease: cubic-bezier(.22,.68,.32,1);
  --t-fast: 140ms;
  --t-base: 220ms;
  --t-slow: 320ms;
}
html[data-theme="light"] {
  --shadow-sm: 0 2px 8px rgba(0,0,0,.06), inset 0 1px 0 rgba(255,255,255,.9);
  --shadow-md: 0 6px 18px rgba(0,0,0,.08), inset 0 1px 0 rgba(255,255,255,.95);
  --shadow-lg: 0 12px 28px rgba(0,0,0,.12), 0 0 0 1px rgba(139,92,246,.14);
}
html[data-theme="light"] {
  --text: #18181b;
  --text-dim: #3f3f46;
  --text-mute: #52525b;
}
html{color-scheme:dark;}html[data-theme="light"]{color-scheme:light;${LIGHT_THEME_VARS}}html.no-scroll-anim,html.no-scroll-anim body{scroll-behavior:auto!important}html,body{overflow-anchor:none}html,body{background:var(--bg-solid);color:var(--text);margin:0;padding:0;min-height:100dvh;scroll-behavior:smooth;transition:background-color 0.2s ease,color 0.2s ease;}*{box-sizing:border-box;margin:0;padding:0;}.splash{position:fixed;inset:0;z-index:9999;pointer-events:none;display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--splash-bg);transition:opacity 0.22s ease;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;-webkit-tap-highlight-color:transparent;animation:splashAutoHide 0.22s ease 0.68s forwards;}.splash.hide{opacity:0;pointer-events:none;animation:none;}@keyframes splashAutoHide{to{opacity:0;visibility:hidden;pointer-events:none}}.splash-glow{position:absolute;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,var(--splash-glow-color) 0%,rgba(125,157,212,0) 70%);animation:splashPulse 2.4s ease-in-out infinite;}.splash-inner{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:20px;}.splash-logo{color:var(--splash-name-b);animation:splashPop 0.38s cubic-bezier(0.22,1.1,0.36,1) both;}.splash-logo img,.splash-logo svg{display:block;}.splash-name{font-size:1.35rem;font-weight:800;letter-spacing:0.4px;background:var(--name-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:splashFadeUp 0.3s ease 0.08s both;}.splash-bar{width:128px;height:3px;border-radius:99px;background:var(--bar-track);overflow:hidden;animation:splashFadeUp 0.3s ease 0.14s both;}.splash-bar-fill{height:100%;width:42%;border-radius:99px;background:var(--splash-bar-fill);animation:splashSlide 0.95s cubic-bezier(0.65,0,0.35,1) infinite;}@keyframes splashPulse{0%,100%{transform:scale(0.85);opacity:0.7}50%{transform:scale(1.12);opacity:1}}@keyframes splashPop{0%{opacity:0;transform:scale(0.55) rotate(-8deg)}60%{opacity:1;transform:scale(1.08) rotate(2deg)}100%{opacity:1;transform:scale(1) rotate(0)}}@keyframes splashFadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}@keyframes splashSlide{0%{transform:translateX(-130%)}100%{transform:translateX(330%)}}.spinner{width:30px;height:30px;border:3px solid var(--spinner-track);border-radius:50%;animation:spin 0.8s linear infinite;margin:4px auto;}@keyframes spin{to{transform:rotate(360deg)}}:root{--bg:#050505;--surface:#0e0e10;--surface-2:#16161a;--surface-3:#1c1c22;--border:rgba(255,255,255,0.08);--border-strong:rgba(255,255,255,0.14);--text:#f4f4f5;--text-dim:#a1a1aa;--text-mute:#71717a;--accent:#a78bfa;--accent-2:#c4b5fd;--accent-soft:rgba(167,139,250,0.12);--accent-glow:rgba(167,139,250,0.28);--success:#34d399;--blue:#c4b5fd;--radius-sm:10px;--radius-md:14px;--radius-lg:18px;--radius-xl:22px;--shadow-card:0 8px 32px rgba(0,0,0,0.55);--bg-solid:#000000;--panel-grad:linear-gradient(165deg,#16161a 0%,#0e0e10 100%);--hover-bg:rgba(255,255,255,0.04);--hover-bg-strong:rgba(255,255,255,0.09);--overlay:rgba(2,4,8,0.78);--overlay-strong:rgba(0,0,0,0.78);--modal-bg:#000000;--toast-bg:rgba(20,22,28,0.96);--toast-text:#ffffff;--bar-track:rgba(255,255,255,0.1);--spinner-track:#212735;--spinner-active:#7d9dd4;--splash-bg:radial-gradient(circle at 50% 45%,#0a0a0a 0%,#000 62%);--launch-splash-bg:radial-gradient(120% 90% at 50% 108%,rgba(124,58,237,0.3) 0%,rgba(124,58,237,0) 55%),radial-gradient(110% 85% at 50% -12%,rgba(56,97,190,0.25) 0%,rgba(0,0,0,0) 55%),#000;--launch-glow:rgba(124,58,237,0.18);--splash-glow-color:rgba(125,157,212,0.55);--splash-name-b:#a8b2c4;--splash-bar-fill:linear-gradient(90deg,#7d9dd4,#a78bfa);--name-grad:linear-gradient(135deg,#fff 20%,#c4b5fd 90%);--num-grad:linear-gradient(180deg,#fff 0%,#c4b5fd 100%);--brand-grad:linear-gradient(135deg,#7c3aed 0%,#a78bfa 100%);--brand-grad-hover:linear-gradient(145deg,#8b5cf6,#a78bfa);--avatar-ring:rgba(167,139,250,0.45);--avatar-grad:linear-gradient(135deg,#1a2233,#2a3a55);--soft-card-grad:linear-gradient(135deg,#16161a,#0e0e10);--btn-hover-bg:rgba(167,139,250,0.1);--btn-hover-border:rgba(167,139,250,0.35);--btn-hover-shadow:0 4px 16px rgba(167,139,250,0.18);--danger-bg:rgba(224,85,96,0.1);--danger-border:rgba(224,85,96,0.35);--danger-shadow:0 4px 16px rgba(224,85,96,0.15);--poster-ph-bg:rgba(0,0,0,0.65);--shadow-avatar:rgba(0,0,0,0.5);--shadow-login:rgba(0,0,0,0.7);--detail-hero-grad:linear-gradient(180deg,rgba(10,14,24,0.6),rgba(10,14,24,0.95));--detail-bg-filter:brightness(0.5);--chip-bg:rgba(255,255,255,0.05);--chip-bg-hover:rgba(255,255,255,0.09);--chip-fg:#a1a1aa;--chip-fg-hover:#f4f4f5;--chip-border:rgba(255,255,255,0.08);--chip-accent:#a78bfa;--pill-bg:linear-gradient(165deg,rgba(255,255,255,0.09) 0%,rgba(255,255,255,0.04) 100%);--pill-border:rgba(255,255,255,0.12);--pill-shadow:0 8px 28px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,255,255,0.06);--pill-fg:rgba(255,255,255,0.55);--pill-act-hover:rgba(255,255,255,0.1);--platform-card-grad:linear-gradient(145deg,#1a1a1a 0%,#0a0a0a 100%);--platform-card-text:#ffffff;--platform-shadow-hover:rgba(0,0,0,0.65);--scrollbar:#2a3345;--link:#c4b5fd;--link-hover:#ddd6fe;--success-fg:#4ade80;--warn-fg:#ffb84d;--danger-fg:#ff8a8a;--cal-accent:#4a6db8;--cal-accent-2:#9db0d0;--cal-accent-3:#7d9dd4;--cal-cell-border:#3a4a68;--cal-soft:rgba(90,120,180,0.22);--cal-soft-border:rgba(140,170,220,0.35);}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;background-attachment:fixed;color:var(--text);-webkit-font-smoothing:antialiased;line-height:1.5;overflow-x:hidden;overscroll-behavior-y:none;}a{color:var(--accent-2);text-decoration:none;transition:color 0.15s;}a:hover{color:var(--link-hover);}img{display:block;max-width:100%;}.container{max-width:880px;width:100%;margin:0 auto;padding:0 16px calc(68px + env(safe-area-inset-bottom,0px));}.app-version{text-align:center;font-size:0.7rem;color:var(--text-mute);opacity:0.7;padding:8px 0 4px;letter-spacing:0.4px;user-select:none;}.pane-loading{padding:60px 20px;text-align:center;}.load-more-wrap{text-align:center;margin-top:24px;}.load-more{color:var(--text);padding:11px 32px;font-size:0.9rem;font-weight:600;cursor:pointer;font-family:inherit;}.load-more:hover:not(:disabled){border-color:rgba(91,124,250,0.45);color:var(--accent-2);box-shadow:0 4px 20px var(--accent-glow);background:var(--surface-3);}.load-more:disabled{cursor:not-allowed;}.login-wrap{min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:20px;position:relative;overflow:hidden;background:#07060c;}
.login-bg{position:absolute;inset:0;background:radial-gradient(ellipse 90% 70% at 50% 45%,rgba(10,8,20,.10),rgba(7,6,12,.62) 55%,rgba(5,4,10,.92) 100%);z-index:1;pointer-events:none;}
.login-posters{position:absolute;inset:-38% -22%;z-index:0;pointer-events:none;display:flex;gap:18px;transform:rotate(-7deg);}
.login-poster-col{flex:1 1 0;min-width:0;display:flex;flex-direction:column;animation:loginColUp var(--dur,60s) linear infinite;will-change:transform;}
.login-poster-col.rev{animation-name:loginColDown;}
.login-poster-col .grp{display:flex;flex-direction:column;gap:18px;flex-shrink:0;}
.login-brand{position:absolute;top:22px;left:26px;z-index:3;display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-weight:800;font-size:1.15rem;letter-spacing:-.02em;}
.login-brand img{width:32px;height:32px;border-radius:8px;object-fit:cover;}
.login-poster{position:static;display:block;width:100%;height:auto;aspect-ratio:2/3;object-fit:cover;border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.5);opacity:.85;filter:brightness(.8) saturate(.92);will-change:auto;}
@keyframes loginColUp{from{transform:translateY(0);}to{transform:translateY(-50%);}}
@keyframes loginColDown{from{transform:translateY(-50%);}to{transform:translateY(0);}}
@keyframes loginFloat{0%,100%{transform:translate(0,0) rotate(var(--r));}50%{transform:translate(8px,-22px) rotate(var(--r));}}
@keyframes posterWallDrift{0%{transform:rotate(-8deg) translate(0,0);}100%{transform:rotate(-8deg) translate(-70px,-45px);}}
@media (max-width:640px){.login-posters{inset:-30% -45%;gap:12px;}.login-poster-col:nth-child(n+5){display:none;}.login-poster-col .grp{gap:12px;}.login-poster{border-radius:10px;}.login-brand{top:16px;left:16px;font-size:1rem;}}@media (min-width:641px) and (max-width:1024px){.login-posters{inset:-34% -30%;}.login-poster-col:nth-child(n+8){display:none;}}.login-card{position:relative;z-index:1;width:100%;max-width:380px;border:1px solid var(--border, rgba(255,255,255,.08));background:var(--surface-1, rgba(255,255,255,.04));border-radius:14px;box-shadow:0 2px 8px rgba(0,0,0,.06);padding:52px 40px;text-align:center;}.login-logo{margin-bottom:24px;}.login-logo img{border-radius:22px;box-shadow:0 12px 32px rgba(124,58,237,.25);}.login-title{font-size:2rem;font-weight:800;letter-spacing:-0.5px;background:linear-gradient(135deg,#fff 0%,#c4b5fd 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;margin:0 0 8px;}.login-sub{color:var(--text-dim);font-size:0.95rem;margin:0 0 36px;}.login-btn{width:100%;padding:16px 32px;font-size:1.05rem;border-radius:16px;background:linear-gradient(135deg,#7c3aed,#a78bfa);box-shadow:0 8px 24px rgba(124,58,237,.4);}.login-btn:hover{transform:translateY(-2px);box-shadow:0 12px 32px rgba(124,58,237,.5);}.login-hint{margin-top:20px;font-size:0.78rem;color:var(--text-mute);}html[data-theme="light"] .login-title{background:linear-gradient(135deg,#18181b 0%,#7c3aed 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;}
html .login-wrap .login-card{background:rgba(20,17,32,.78);border:1px solid rgba(255,255,255,.10);box-shadow:0 28px 80px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.08);-webkit-backdrop-filter:blur(18px) saturate(150%);backdrop-filter:blur(18px) saturate(150%);color:#f4f4f5;}
html .login-wrap .login-title{background:linear-gradient(135deg,#ffffff 0%,#c4b5fd 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;}
html .login-wrap .login-sub{color:#a1a1aa;}
html .login-wrap .login-hint{color:#8b8b94;}
html .login-wrap .login-btn{background:linear-gradient(135deg,#7c3aed,#a78bfa);box-shadow:0 8px 24px rgba(124,58,237,.4);color:#fff;}
html .login-wrap .login-brand{color:#fff;}.btn-primary{background:var(--brand-grad);color:#fff;border:none;padding:13px 30px;border-radius:12px;font-size:0.95rem;font-weight:700;cursor:pointer;box-shadow:0 6px 24px var(--accent-glow);}.btn-primary:hover{filter:brightness(1.08);transform:translateY(-1px);}.btn-ghost{background:var(--chip-bg);color:var(--chip-fg);border:1px solid var(--chip-border);padding:8px 16px;border-radius:10px;font-size:0.85rem;cursor:pointer;transition:all 0.15s;font-family:inherit;}.btn-ghost:hover{color:var(--chip-fg-hover);border-color:var(--chip-border);background:var(--chip-bg-hover);}.steps{display:flex;flex-direction:column;gap:6px;}.step{display:flex;align-items:center;gap:10px;text-align:left;padding:4px 0;font-size:0.9rem;}.step .n{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;background:var(--accent);color:#fff;border-radius:50%;font-size:0.72rem;font-weight:700;flex-shrink:0;}.code-box{font-family:ui-monospace,Menlo,monospace;font-size:1.75rem;font-weight:800;color:#a8c0e8;padding:14px;margin:14px 0;user-select:all;text-align:center;}.status{display:inline-flex;align-items:center;gap:8px;font-size:0.88rem;padding:8px 16px;border-radius:20px;color:var(--text-dim);background:var(--surface-2);}.status.success{color:#4ade80;background:rgba(74,222,128,0.1);}.status.error{color:#e05560;background:rgba(224,85,96,0.12);}.err-box{background:rgba(224,85,96,0.1);border:1px solid rgba(224,85,96,0.28);border-radius:12px;padding:14px;text-align:left;margin-bottom:14px;}.err-title{font-weight:600;color:#e05560;margin-bottom:4px;font-size:0.92rem;}.err{color:#e8a3ab;font-size:0.85rem;}.hint{color:var(--text-dim);font-size:0.82rem;margin-top:6px;}.log-details{margin-top:18px;text-align:left;}.log-details summary{cursor:pointer;font-size:0.76rem;color:var(--text-dim);padding:4px 0;user-select:none;}.log-box{font-size:0.76rem;color:var(--text-dim);background:var(--surface-3);border:1px solid var(--border);border-radius:8px;padding:10px;max-height:190px;overflow:auto;margin-top:6px;line-height:1.65;}.log-row{display:flex;gap:6px;align-items:baseline;padding:1px 0;}.log-t{font-family:ui-monospace,Menlo,monospace;font-size:0.68rem;color:var(--text-mute);flex-shrink:0;font-variant-numeric:tabular-nums;}.log-m{flex:1;min-width:0;word-break:break-word;}.log-wait .log-m{color:var(--text-dim);}.log-ok .log-m{color:#4ade80;}.log-warn .log-m{color:#ffb84d;}.log-err .log-m{color:#e05560;}.hero{display:flex;justify-content:space-between;align-items:center;padding:calc(8px + env(safe-area-inset-top)) 0 6px;gap:10px;}.hero-left{display:flex;align-items:center;gap:12px;min-width:0;}.hero-avatar{width:50px;height:50px;border-radius:50%;overflow:hidden;flex-shrink:0;background:var(--surface-2);}.hero-avatar img{width:100%;height:100%;object-fit:cover;display:block;}.hero-avatar-ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:1.25rem;background:var(--avatar-grad);}.hero-text{min-width:0;flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:1px;}.hero-name{font-size:1.45rem;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:var(--name-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;}.updated-times{display:flex;flex-direction:column;gap:1px;}.updated-at{font-size:0.72rem;color:var(--text-mute);font-weight:400;letter-spacing:0.2px;transition:color 0.4s ease;line-height:1.35;}.updated-at:empty{display:none;}.updated-times:empty{display:none;}.updated-at.flash{animation:updatedFlash 1.1s ease-out;}.updated-at.src-live{color:#4ade80;}.updated-at.src-cache{color:var(--text-mute);}@keyframes updatedFlash{0%{color:var(--accent-2)}100%{color:var(--text-mute)}}.hero-actions{display:flex;gap:8px;flex-shrink:0;}.btn-action{display:inline-flex;align-items:center;gap:6px;color:var(--chip-fg);padding:8px 14px;font-size:0.82rem;font-weight:600;cursor:pointer;font-family:inherit;-webkit-tap-highlight-color:transparent;}.btn-action svg{flex-shrink:0;transition:transform 0.25s ease;}.btn-action:hover{color:var(--chip-fg-hover);border-color:var(--btn-hover-border);background:var(--btn-hover-bg);}.btn-action:hover svg{transform:rotate(180deg);}#btn-logout:hover{color:var(--danger-fg);background:var(--danger-bg);border-color:var(--danger-border);box-shadow:var(--danger-shadow);}#btn-logout:hover svg{transform:translateX(2px);}#btn-theme:hover{color:var(--chip-accent);}#btn-theme:hover svg{transform:none;}#btn-theme svg{transition:opacity 0.2s ease,transform 0.2s ease;}#btn-theme .theme-icon,#btn-autosync .theme-icon{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}@media (max-width:768px){.btn-action span{display:none;}.btn-action{padding:9px;}.hero-actions{gap:6px;}}.stats::before{content:"";position:absolute;top:0;left:10%;right:10%;height:1px;background:linear-gradient(90deg,transparent,rgba(167,139,250,0.35),transparent);}.stat:hover{background:rgba(255,255,255,0.025);}.stat + .stat::before{content:"";position:absolute;left:-4px;top:18%;bottom:18%;width:1px;background:linear-gradient(180deg,transparent,rgba(255,255,255,0.08),transparent);}.tabs{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;align-items:stretch;justify-content:space-around;margin:0;border-top:1px solid var(--sticky-border,rgba(255,255,255,.08));}.top-sticky{position:sticky;top:0;z-index:40;margin:0 -16px;padding:0 16px;border-bottom:1px solid var(--sticky-border);box-shadow:var(--sticky-shadow);}.top-sticky .hero{padding-top:calc(20px + env(safe-area-inset-top));padding-bottom:4px;}@media (min-width:768px){.top-sticky{margin:0 -28px;padding:0 28px 8px;}}@media (min-width:1024px){.top-sticky{margin:0 -36px;padding:0 36px 8px;}}@media (min-width:1280px){.top-sticky{margin:0 -40px;padding:0 40px 8px;}}.tab{flex:1 1 0;min-width:0;background:transparent;border:none;color:var(--text-dim);padding:6px 2px 4px;border-radius:12px;font-size:0.62rem;font-weight:600;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-family:inherit;outline:none;-webkit-tap-highlight-color:transparent;min-height:48px;}.tab svg{flex-shrink:0;opacity:0.85;width:22px;height:22px;}.tab span{overflow:hidden;text-overflow:ellipsis;max-width:100%;line-height:1.1;letter-spacing:0.01em;}@media (hover:hover) and (pointer:fine){.tab:hover{color:var(--text);background:rgba(255,255,255,0.06);}}.tab:active{opacity:.7;}.tab.active{background:transparent;font-weight:700;}.pane{display:none;}.pane.active{display:block;padding-top:12px;}@keyframes fadeIn{to{opacity:1;transform:translateY(0)}}.grid{display:flex;flex-direction:column;gap:10px;}.item{position:relative;display:flex;gap:14px;background:var(--panel-grad);border:1px solid var(--border);border-radius:var(--radius-lg);padding:14px 16px;transition:transform 0.2s ease,border-color 0.2s,box-shadow 0.2s;overflow:hidden;box-shadow:0 4px 20px var(--shadow-card),inset 0 1px 0 var(--hover-bg);text-decoration:none;color:inherit;}.item.clickable{cursor:pointer;}.item.clickable:active{background:var(--surface-2);}@keyframes fadeInUp{from{opacity:0;transform:translateY(10px)}}.item:hover{border-color:rgba(167,139,250,0.25);box-shadow:0 8px 28px rgba(0,0,0,0.45),0 0 0 1px rgba(167,139,250,0.08);transform:translateY(-1px);}.wl-remove,.wl-drop,.wl-watched,.wl-unwatch{position:absolute;top:6px;right:6px;width:26px;height:26px;border-radius:50%;background:rgba(0,0,0,0.65);line-height:1;cursor:pointer;z-index:3;display:flex;align-items:center;justify-content:center;padding:0;font-family:inherit;transition:background 0.15s,transform 0.15s,opacity 0.15s,color 0.15s;}.wl-remove{color:#fff;border:1px solid rgba(255,255,255,0.22);font-size:1rem;font-weight:400;opacity:0.88;}.wl-remove:hover{background:rgba(200,70,80,0.92);opacity:1;transform:scale(1.06);}.wl-drop{position:absolute;top:6px;right:6px;width:30px;height:30px;border-radius:50%;background:rgba(0,0,0,0.72);color:#ff8a8a;border:1px solid rgba(255,120,120,0.55);font-size:0.85rem;opacity:1;z-index:5;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;}.wl-drop:hover{background:rgba(200,70,80,0.95);color:#fff;transform:scale(1.08);}.wl-drop svg{display:block;pointer-events:none;}.wl-drop:disabled{opacity:0.5;cursor:wait;}.cal-action-row{display:flex;flex-direction:row;flex-wrap:nowrap;gap:6px;margin-top:8px;align-self:stretch;width:100%;box-sizing:border-box;}.cal-open-btn,.cal-drop-btn{align-self:auto;margin-top:0;margin-left:0;flex:1 1 0;min-width:0;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 8px;border-radius:var(--r-sm,10px);font-size:0.72rem;font-weight:600;cursor:pointer;font-family:inherit;transition:all 0.15s;white-space:nowrap;box-sizing:border-box;}.cal-open-btn{background:rgba(90,120,180,0.14);border:1px solid rgba(140,170,220,0.35);color:#9db5e0;}.cal-open-btn:hover{background:rgba(120,150,210,0.28);color:#c2d4f0;border-color:rgba(140,170,220,0.65);}.cal-open-btn svg{flex-shrink:0;pointer-events:none;}.cal-drop-btn{background:rgba(224,85,96,0.14);border:1px solid rgba(224,85,96,0.4);color:#ff8a8a;}.cal-drop-btn:hover{background:rgba(224,85,96,0.3);color:#ffb3b3;border-color:rgba(224,85,96,0.65);}.cal-drop-btn svg{flex-shrink:0;pointer-events:none;}.cal-drop-btn:disabled{opacity:0.5;cursor:wait;}.wl-watched{color:#4ade80;border:1px solid rgba(74,222,128,0.45);font-size:0.85rem;font-weight:700;opacity:0.9;}.wl-watched:hover{background:rgba(74,222,128,0.95);color:#000;opacity:1;transform:scale(1.06);}.wl-unwatch{color:#ffb84d;border:1px solid rgba(255,184,77,0.45);font-size:0.9rem;font-weight:700;opacity:0.9;}.wl-unwatch:hover{background:rgba(255,184,77,0.95);color:#000;opacity:1;transform:scale(1.06);}.wl-remove:disabled,.wl-watched:disabled,.wl-unwatch:disabled{opacity:0.5;cursor:wait;}.poster{width:76px;height:114px;border-radius:10px;overflow:hidden;flex-shrink:0;background:var(--surface-2);position:relative;}.poster img{width:100%;height:100%;object-fit:cover;}.poster-ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:1.8rem;background:var(--soft-card-grad);color:var(--text-dim);}.poster-play{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:46px;height:46px;border-radius:50%;background:rgba(8,10,18,0.72);color:#fff;display:flex;align-items:center;justify-content:center;opacity:1;text-decoration:none;border:1px solid rgba(255,255,255,0.24);z-index:4;box-shadow:0 4px 18px rgba(0,0,0,0.55);-webkit-tap-highlight-color:transparent;}.poster-play svg{display:block;margin-left:2px;pointer-events:none;width:24px;height:24px;}.item:hover .poster-play{opacity:1;}.poster-play:hover{background:linear-gradient(145deg,#8b5cf6,#a78bfa);transform:translate(-50%,-50%) scale(1.1);color:#fff;border-color:rgba(255,255,255,0.4);box-shadow:0 8px 28px rgba(139,92,246,0.6);}.poster-play:active{transform:translate(-50%,-50%) scale(0.94);}.info{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:6px;padding-right:4px;}.name-row{display:flex;align-items:baseline;gap:0;overflow:hidden;white-space:nowrap;line-height:1.3;letter-spacing:-0.2px;}.name{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:1rem;font-weight:700;color:var(--text);}.tag{flex:0 0 auto;font-size:inherit;font-weight:inherit;letter-spacing:0;white-space:nowrap;}.tag.upcoming{color:#ffb84d;}.tag.aired{color:#4ade80;}.tag.soon{color:#fbbf24;}.overview{font-size:0.8rem;color:var(--text-dim);overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;line-height:1.45;margin-top:4px;}.meta{font-size:0.8rem;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.meta.dim{color:#7a8394;font-size:0.78rem;margin-top:2px;}.bar{height:3px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden;margin-top:8px;}.bar-fill{height:100%;background:linear-gradient(90deg,#7c3aed,#c4b5fd);border-radius:99px;box-shadow:0 0 10px rgba(167,139,250,0.5);}.search-bar{margin-bottom:16px;}.search-input{width:100%;background:var(--surface);border:1px solid var(--border);color:var(--text);padding:12px 16px;border-radius:12px;font-size:0.95rem;font-family:inherit;outline:none;-webkit-appearance:none;appearance:none;}.search-input:focus{background:var(--surface-2);}.search-input::placeholder{color:var(--text-mute);}.trending-section{grid-column:1/-1;width:100%;margin:0 0 6px;min-width:0;}.trending-head{display:flex;align-items:center;gap:8px;width:100%;background:none;border:none;font:inherit;color:var(--text);cursor:pointer;font-size:0.88rem;font-weight:700;margin:0;padding:4px 2px 6px;letter-spacing:0.2px;text-align:left;-webkit-tap-highlight-color:transparent;}.trending-head::before{content:"";width:3px;height:14px;border-radius:2px;background:linear-gradient(180deg,#f97316,#ef4444);flex-shrink:0;}.trending-section[data-trend-sec="reco"] .trending-head::before{background:linear-gradient(180deg,#a78bfa,#7c3aed);}.trending-head-label{flex:1;min-width:0;}.trending-chev{flex-shrink:0;color:var(--text-dim);transition:transform .2s ease;opacity:.75;}.trending-section.is-collapsed .trending-chev{transform:rotate(-90deg);}.trending-section.is-collapsed .trending-body{display:none;}.trending-body{min-width:0;}.trending-scroll{display:flex;gap:12px;overflow-x:auto;padding:0 2px 6px;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scroll-behavior:smooth;}.home-section{margin-bottom:12px;}.home-section-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}.home-section-title{font-size:1rem;font-weight:700;letter-spacing:0.2px;display:flex;align-items:center;gap:8px;}.home-section-title::before{content:"";width:3px;height:16px;border-radius:2px;}.home-more-btn{background:transparent;border:none;color:var(--text-dim);font-size:0.82rem;font-weight:600;cursor:pointer;font-family:inherit;padding:6px 10px;border-radius:8px;transition:all 0.15s;display:inline-flex;align-items:center;gap:4px;}.home-more-btn:hover{color:var(--accent-2);background:rgba(167,139,250,0.1);}.home-more-btn svg{transition:transform 0.2s ease;}
.upcoming-timeline{overflow-x:auto;padding:6px 0 10px;-webkit-overflow-scrolling:touch;scrollbar-width:none;}
.upcoming-timeline::-webkit-scrollbar{display:none;}
.up-track{display:flex;align-items:flex-start;gap:14px;position:relative;padding-top:2px;}
.up-line{position:absolute;left:8px;right:8px;top:52px;height:1px;background:rgba(167,139,250,.35);z-index:0;}
.up-item{flex:0 0 auto;width:calc(var(--poster-card-w,132px));max-width:40vw;position:relative;z-index:1;cursor:pointer;}
.up-date{font-size:1rem;font-weight:700;color:var(--text,#f4f4f5);line-height:1.2;white-space:nowrap;}
.up-rel{font-size:.72rem;color:var(--text-dim,#a1a1aa);margin-top:2px;white-space:nowrap;}
.up-item.is-today .up-rel{color:#a78bfa;font-weight:600;}
.up-dot{width:11px;height:11px;border-radius:50%;background:#a78bfa;border:2px solid var(--bg-solid,#18181b);box-shadow:0 0 0 2px rgba(167,139,250,.35);margin:9px 0 12px;position:relative;z-index:2;}
.up-item.is-today .up-dot{background:#fff;box-shadow:0 0 0 3px rgba(124,58,237,.55);}
.up-poster{width:100%;aspect-ratio:2/3;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.06);box-shadow:0 8px 20px rgba(0,0,0,.45);}
.up-poster img{width:100%;height:100%;object-fit:cover;display:block;}
.up-poster-ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:2rem;opacity:.5;}
.up-name{font-size:.8rem;font-weight:600;color:var(--text,#f4f4f5);line-height:1.35;margin-top:8px;white-space:nowrap;overflow:hidden;position:relative;}
.up-name-text{display:inline-block;white-space:nowrap;vertical-align:top;}
.up-name.is-marquee .up-name-text{animation:up-marquee var(--up-marquee-duration,10s) linear infinite;}
.up-name.is-marquee .up-name-clone{margin-left:24px;}
.up-name:hover .up-name-text{animation-play-state:paused;}
@keyframes up-marquee{from{transform:translateX(0)}to{transform:translateX(calc(-1 * var(--up-marquee-dist,200px) - 24px))}}
@keyframes name-marquee{from{transform:translateX(0)}to{transform:translateX(calc(-1 * var(--name-marquee-dist,200px) - 24px))}}
.item .info,.item .name-row,.cw-card .cw-info{min-width:0;max-width:100%;overflow:hidden;}
.item .name,.item .cw-title,.cw-card .cw-title{max-width:100%;}
.item .name.name-measure,
.item .cw-title.name-measure,
.cw-card .cw-title.name-measure,
.sc-ep-title.name-measure,
.up-name.name-measure{
  display:block!important;
  -webkit-line-clamp:unset!important;
  line-clamp:unset!important;
  -webkit-box-orient:initial!important;
  white-space:nowrap!important;
  overflow:hidden!important;
}
.item .name.is-marquee,
.item .cw-title.is-marquee,
.cw-card .cw-title.is-marquee,
.sc-ep-title.is-marquee{
  display:block!important;
  -webkit-line-clamp:unset!important;
  line-clamp:unset!important;
  -webkit-box-orient:initial!important;
  white-space:nowrap!important;
  overflow:hidden!important;
  text-overflow:clip!important;
  position:relative;
  max-width:100%;
}
.item .name.is-marquee .name-text,
.item .cw-title.is-marquee .name-text,
.cw-card .cw-title.is-marquee .name-text,
.sc-ep-title.is-marquee .name-text{
  display:inline-block;
  white-space:nowrap;
  vertical-align:top;
  text-overflow:clip;
  animation:name-marquee var(--name-marquee-duration,10s) linear infinite;
}
.item .name.is-marquee .name-clone,
.item .cw-title.is-marquee .name-clone,
.cw-card .cw-title.is-marquee .name-clone,
.sc-ep-title.is-marquee .name-clone{margin-left:24px;}
@media (prefers-reduced-motion:reduce){
  .item .name.is-marquee .name-text,
  .item .cw-title.is-marquee .name-text,
  .cw-card .cw-title.is-marquee .name-text,
  .sc-ep-title.is-marquee .name-text,
  .up-name.is-marquee .up-name-text{animation:none;}
}
.up-item:active .up-poster{transform:scale(.97);transition:transform .15s ease;}.platform-section{margin-bottom:14px;}.platform-rows{display:flex;flex-direction:column;gap:8px;}.platform-row{display:flex;align-items:center;gap:8px;min-width:0;}.platform-cards{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 6px;-webkit-overflow-scrolling:touch;scrollbar-width:none;flex:1;min-width:0;scroll-snap-type:x proximity;}.platform-cards::-webkit-scrollbar{display:none;}.platform-card{flex:0 0 auto;width:min(62vw,232px);height:96px;border:none;border-radius:14px;background:var(--platform-card-grad);box-shadow:0 8px 20px var(--shadow-card),inset 0 1px 0 var(--hover-bg-strong);display:flex;align-items:stretch;padding:0;cursor:pointer;overflow:visible;position:relative;scroll-snap-align:start;-webkit-tap-highlight-color:transparent;font:inherit;color:var(--platform-card-text);}html[data-theme="light"] .platform-card:hover{box-shadow:0 4px 12px rgba(0,0,0,0.03),inset 0 1px 0 #ffffff;}.platform-card-left{flex:0 0 34%;max-width:34%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;z-index:2;position:relative;}.platform-card-logo{border-radius:0;object-fit:contain;object-position:center;flex-shrink:0;box-shadow:none;background:transparent;padding:0;box-sizing:border-box;display:block;}.platform-card-name{display:none;}.platform-card-right{flex:1;position:relative;min-width:0;overflow:visible;}.platform-card-posters{position:absolute;right:-4px;top:50%;transform:translateY(-50%);width:158px;height:100px;pointer-events:none;}.platform-card-poster{position:absolute;width:52px;height:74px;border-radius:8px;object-fit:cover;box-shadow:0 5px 12px rgba(0,0,0,0.32);border:1.5px solid rgba(255,255,255,0.9);background:#c5c9d0;top:50%;margin-top:-37px;transform-origin:50% 100%;}.platform-card-poster.p0{right:8px;z-index:5;transform:rotate(-6deg);}.platform-card-poster.p1{right:36px;z-index:4;transform:rotate(5deg);}.platform-card-poster.p2{right:60px;z-index:3;transform:rotate(-12deg);}.platform-card-poster.p3{right:84px;z-index:2;transform:rotate(10deg);}@media (min-width:768px){.platform-card{flex:1 1 225px;min-width:225px;width:auto;height:96px;border-radius:16px;}.platform-card-logo{border-radius:0;padding:0;}.platform-card-posters{width:168px;height:100px;}.platform-card-poster{width:60px;height:86px;margin-top:-43px;border-radius:10px;}.platform-card-poster.p0{right:10px;transform:rotate(-5deg);}.platform-card-poster.p1{right:42px;transform:rotate(4deg);}.platform-card-poster.p2{right:70px;transform:rotate(-10deg);}.platform-card-poster.p3{right:98px;transform:rotate(8deg);}.platform-cards{gap:12px;}}.h-scroll-wrap{margin:0 -16px;padding:0 16px;}.h-scroll{display:flex;gap:12px;overflow-x:auto;padding:2px 0 8px;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-snap-type:x proximity;}.h-scroll::-webkit-scrollbar{display:none;}.h-scroll-empty{padding:30px 0;text-align:center;}.h-scroll .item{flex:0 0 auto;width:132px;display:flex;flex-direction:column;gap:0;padding:0;border-radius:12px;background:transparent;border:none;overflow:visible;box-shadow:none;scroll-snap-align:start;transform:none;}.h-scroll .item:hover{background:transparent;border:none;box-shadow:none;transform:none;}.h-scroll .item.clickable:active{transform:scale(0.96);background:transparent;}.h-scroll .item .poster{width:100%;height:auto;aspect-ratio:2/3;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,0.5);transition:transform 0.25s ease,box-shadow 0.25s ease;}.h-scroll .item:hover .poster{transform:translateY(-3px);box-shadow:0 12px 28px rgba(91,124,250,0.3),0 4px 16px rgba(0,0,0,0.6);}.h-scroll .item .info{display:block;padding:10px 8px 8px;flex:none;justify-content:flex-start;}.h-scroll .item .name{font-size:0.82rem;line-height:1.3;}.h-scroll .item .overview{display:none;}.h-scroll .item .meta{font-size:0.72rem;margin-top:2px;color:var(--text-dim);}.h-scroll .item .meta.dim{font-size:0.7rem;}.h-scroll .hist-days{display:flex;flex-direction:column;gap:24px;width:100%;padding-top:4px;}.hist-day-head{display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:0 2px;}.hist-day-num{flex-shrink:0;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.05rem;font-weight:800;color:var(--text);background:var(--surface-2,#1c1f2a);border:1px solid var(--border,rgba(255,255,255,.08));}.hist-day-num.is-today{background:linear-gradient(135deg,#7c3aed,#a78bfa);color:#fff;border-color:transparent;}.hist-day-text{flex:1;min-width:0;}.hist-day-main{font-size:0.95rem;font-weight:700;line-height:1.2;}.hist-day-sub{font-size:0.72rem;color:var(--text-dim);margin-top:2px;}.hist-day-count{font-size:0.72rem;color:var(--text-mute,var(--text-dim));flex-shrink:0;}.hist-day-grid{margin:0;}#history.pane{padding-top:8px;}#history>.grid{display:block;padding:20px 0 12px;}#history>.grid>.hist-days{width:100%;}.cw-card{flex:0 0 auto;width:var(--poster-card-w);max-width:var(--poster-card-w);display:flex;flex-direction:column;gap:0;padding:0;border-radius:12px;background:transparent;border:none;overflow:visible;scroll-snap-align:start;position:relative;}.h-scroll .cw-card:hover{background:transparent;border:none;box-shadow:none;transform:none;}.h-scroll .cw-card.clickable:active{transform:scale(0.97);}.cw-poster{position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:var(--surface-2);}html[data-theme="light"] .cw-poster{box-shadow:0 4px 12px rgba(0,0,0,0.06);}.cw-poster img{width:100%;height:100%;object-fit:cover;display:block;}.cw-poster .poster-ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:2rem;color:var(--text-dim);background:var(--soft-card-grad,var(--surface-2));}.cw-overlay{position:absolute;left:8px;bottom:12px;z-index:2;font-size:0.72rem;font-weight:700;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.85);background:rgba(0,0,0,0.45);padding:3px 8px;border-radius:6px;max-width:calc(100% - 16px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.cw-bar{position:absolute;left:0;right:0;bottom:0;height:3px;}.cw-bar-fill{height:100%;background:linear-gradient(90deg,#a78bfa,#7c3aed);}.cw-info{padding:8px 12px 6px;min-width:0;display:flex;flex-direction:column;gap:2px;}.cw-title-row{display:flex;align-items:center;gap:4px;min-width:0;position:relative;line-height:1.25;padding-right:28px;}.cw-title{flex:1;min-width:0;font-size:0.82rem;font-weight:600;line-height:1.25;color:var(--text);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;}.cw-badge-rewatch{display:inline-flex;align-items:center;justify-content:center;padding:0 5px;height:16px;font-size:0.62rem;font-weight:700;color:#fff;background:linear-gradient(135deg,#8b5cf6,#a78bfa);border-radius:4px;margin-left:4px;flex-shrink:0;transform:translateY(-1px);}.cw-badge-upcoming{display:inline-flex;align-items:center;flex-shrink:0;font-size:.62rem;font-weight:800;line-height:1.2;padding:2px 6px;border-radius:6px;background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;letter-spacing:.3px;margin-left:4px;}.cw-watching{font-size:0.72rem;font-weight:500;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.cw-meta{margin-top:0;font-size:0.68rem;line-height:1.25;color:var(--text-mute,var(--text-dim));}.cw-more{position:absolute;right:-8px;top:50%;transform:translateY(-50%);width:36px;height:36px;margin:0;border:none;background:transparent;color:var(--text-dim);border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;font-family:inherit;transition:color 0.15s,background 0.15s;-webkit-tap-highlight-color:transparent;z-index:6;touch-action:manipulation;}.cw-more::before{content:"";position:absolute;inset:-6px;border-radius:50%;}.cw-more:hover,.cw-more:active{color:var(--text);background:rgba(255,255,255,0.1);}.cw-sheet{position:fixed;inset:0;z-index:500;display:none;}.cw-sheet.open{display:block;}.cw-sheet-backdrop{position:absolute;inset:0;}.cw-sheet-panel{position:absolute;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));padding:8px;animation:cwSheetIn 0.2s cubic-bezier(0.2,0.9,0.3,1);}@keyframes cwSheetIn{from{opacity:0;transform:translateY(12px)}}.cw-sheet-title{padding:8px 14px 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.cw-sheet-item{display:block;width:100%;text-align:left;border:none;background:transparent;font-size:1rem;font-weight:600;font-family:inherit;padding:16px 14px;border-radius:12px;cursor:pointer;min-height:48px;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}.cw-sheet-cancel{border-top:1px solid var(--border,rgba(255,255,255,0.08));}@media (min-width:700px){.cw-sheet-panel{left:50%;right:auto;bottom:auto;top:50%;transform:translate(-50%,-50%);width:min(340px,92vw);animation:cwSheetInCenter 0.2s cubic-bezier(0.2,0.9,0.3,1);}@keyframes cwSheetInCenter{from{opacity:0;transform:translate(-50%,-48%) scale(0.96)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}}.cw-modal-grid{padding:2px 0 4px;}.cw-modal-grid .meta{min-height:1.3em;}.cw-modal-grid .overview{-webkit-line-clamp:3;line-height:1.5;min-height:calc(3 * 1.5em);flex:0 0 auto;}.cw-modal-grid .bar{min-height:3px;}@media (min-width:768px){.cw-modal-grid .item{display:flex;flex-direction:column;height:100%;}.cw-modal-grid .info{display:flex;flex-direction:column;flex:1 1 auto;min-width:0;}.cw-modal-grid .cw-actions{margin-top:auto;padding-top:10px;}.cw-modal-grid .cal-action-row{margin-top:auto;padding-top:10px;}}.cw-card .wl-watched{top:6px;right:6px;}@media (min-width:768px){.h-scroll .cw-card{width:260px;}.cw-title{font-size:0.86rem;}}.h-scroll .item .bar{margin-top:6px;}.h-scroll .item .wl-watched,.h-scroll .item .wl-remove,.h-scroll .item .wl-drop,.h-scroll .item .wl-unwatch{top:6px;right:6px;width:24px;height:24px;font-size:0.75rem;}.h-scroll .item .cal-action-row,.h-scroll .item .cal-open-btn{display:none;}.h-scroll .item .poster-play{width:46px;height:46px;opacity:1;}.h-scroll .item .poster-play svg{width:24px;height:24px;}@media (min-width:768px){.h-scroll-wrap{margin:0;padding:0;}.h-scroll .item{width:168px;}}@media (min-width:1024px){.h-scroll .item{width:188px;}}@media (min-width:1280px){.h-scroll .item{width:200px;}}@media (min-width:1600px){.h-scroll .item{width:214px;}}@media (min-width:1920px){.container{width:100%;padding-left:48px;padding-right:48px;}.h-scroll .item{width:228px;}}@media (min-width:2200px){.h-scroll .item{width:240px;}}.grid .item .cw-more{margin-left:auto;flex-shrink:0;width:28px;height:28px;border:none;background:transparent;color:var(--text-dim);border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;}.grid .item .cw-more:hover{color:var(--text);background:var(--chip-bg);}.grid .item .name-row{display:flex;align-items:center;gap:6px;}.cw-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}.cw-act-btn{flex:1 1 auto;min-width:0;padding:8px 12px;border-radius:10px;font-size:0.78rem;font-weight:600;font-family:inherit;cursor:pointer;border:1px solid var(--chip-border);background:var(--chip-bg);color:var(--chip-fg);transition:background 0.15s,border-color 0.15s,color 0.15s;-webkit-tap-highlight-color:transparent;}.cw-act-btn:hover{background:var(--chip-bg-hover);color:var(--chip-fg-hover);}.cw-act-btn.danger{border-color:rgba(224,85,96,0.35);background:rgba(224,85,96,0.1);color:#ff8a8a;}.cw-act-btn.danger:hover{background:rgba(224,85,96,0.18);color:#ffb0b0;}.h-scroll .cw-actions{flex-direction:column;gap:6px;}.h-scroll .cw-act-btn{width:100%;padding:7px 10px;font-size:0.72rem;}.list-modal{position:fixed;inset:0;z-index:150;display:none;}.list-modal.open{display:block;}.list-modal-backdrop{position:absolute;inset:0;animation:fadeIn 0.2s ease;}.list-modal-panel{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(94vw,1000px);max-height:88vh;display:flex;flex-direction:column;background:var(--panel-grad);border:1px solid var(--border-strong);border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,0.85);overflow:hidden;animation:modalIn 0.25s cubic-bezier(0.2,0.9,0.3,1);}.list-modal-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);flex-shrink:0;}.list-modal-title{font-size:1.05rem;font-weight:700;}.list-modal-close{width:40px;height:40px;border-radius:50%;border:1px solid var(--chip-border);background:var(--chip-bg);color:var(--chip-fg);font-size:1.2rem;cursor:pointer;font-family:inherit;line-height:1;display:flex;align-items:center;justify-content:center;transition:all 0.15s;}.list-modal-close:hover{color:#fff;border-color:var(--border-strong);background:rgba(255,255,255,0.08);}.list-modal-body{overflow-y:auto;-webkit-overflow-scrolling:touch;}.douban-filter-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;}
#list-modal-body .douban-filter-tabs.theater-home-tabs,
#list-modal-body .theater-home-tabs{margin:0 0 14px;padding:2px 0 4px;gap:10px;}
#list-modal-body .theater-filter-tab{scroll-snap-align:none;}

.me-hub{padding:10px 0 22px;width:100%;}
.me-stat-card{position:relative;overflow:hidden;border-radius:22px;padding:22px 24px;margin-bottom:26px;border:1px solid rgba(167,139,250,.35);background:linear-gradient(120deg,rgba(139,124,246,.26) 0%,rgba(167,139,250,.16) 45%,rgba(96,165,250,.14) 100%);box-shadow:var(--glass-shadow-sm);}
.me-stat-card::before{content:"";position:absolute;right:-30px;top:-80px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,rgba(196,181,253,.35),transparent 70%);pointer-events:none;}
.me-settings-card{margin:22px 0 8px;padding:10px 14px;border-radius:16px;border:1px solid rgba(167,139,250,.22);background:rgba(167,139,250,.06);}
.me-settings-toggle{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:4px 2px;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent;}
.me-settings-toggle-main{display:flex;align-items:center;gap:10px;min-width:0;}
.me-settings-head{font-size:.9rem;font-weight:750;color:var(--text);line-height:1.25;}
.me-settings-cur{font-size:.75rem;font-weight:650;color:var(--chip-accent,#a78bfa);background:rgba(167,139,250,.14);border:1px solid rgba(167,139,250,.28);padding:2px 8px;border-radius:999px;line-height:1.3;white-space:nowrap;}
.me-settings-chev{flex:0 0 auto;opacity:.7;transition:transform .18s ease;color:var(--text-dim);}
.me-settings-card:not(.is-collapsed) .me-settings-chev{transform:rotate(180deg);}
.me-settings-body{padding:4px 2px 6px;}
.me-settings-desc{font-size:.72rem;color:var(--text-dim);margin:2px 0 10px;line-height:1.35;}
.me-settings-card.is-collapsed{padding:8px 14px;}
.player-pref{display:flex;flex-direction:column;gap:8px;}
.player-opt{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;margin:0;padding:13px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.18);color:var(--text);font-family:inherit;cursor:pointer;text-align:left;transition:border-color .15s,background .15s,box-shadow .15s;-webkit-tap-highlight-color:transparent;}
.player-opt-main{display:flex;flex-direction:column;gap:3px;min-width:0;}
.player-opt-name{font-size:.88rem;font-weight:750;line-height:1.2;}
.player-opt-sub{font-size:.68rem;font-weight:500;color:var(--text-dim);line-height:1.25;}
.player-opt-check{flex:0 0 auto;width:20px;height:20px;border-radius:50%;border:2px solid rgba(255,255,255,.18);position:relative;background:transparent;}
.player-opt[aria-pressed="true"],.player-opt[aria-checked="true"]{border-color:rgba(167,139,250,.55);background:rgba(167,139,250,.14);box-shadow:0 0 0 1px rgba(167,139,250,.12);}
.player-opt[aria-pressed="true"] .player-opt-check,.player-opt[aria-checked="true"] .player-opt-check{border-color:#a78bfa;background:linear-gradient(135deg,#7c3aed,#a78bfa);}
.player-opt[aria-pressed="true"] .player-opt-check::after,.player-opt[aria-checked="true"] .player-opt-check::after{content:"";position:absolute;left:6px;top:3px;width:5px;height:9px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg);}
.player-opt:hover{border-color:rgba(167,139,250,.35);}
html[data-theme="light"] .me-settings-card{background:rgba(124,58,237,.05);border-color:rgba(124,58,237,.16);}
html[data-theme="light"] .player-opt{background:rgba(255,255,255,.7);border-color:rgba(0,0,0,.08);}
html[data-theme="light"] .player-opt-check{border-color:rgba(0,0,0,.15);}
html[data-theme="light"] .player-opt[aria-pressed="true"],html[data-theme="light"] .player-opt[aria-checked="true"]{background:rgba(124,58,237,.08);border-color:rgba(124,58,237,.35);}

.me-user{position:relative;z-index:1;display:flex;align-items:center;gap:14px;padding-bottom:20px;border-bottom:1px solid rgba(167,139,250,.22);}
.me-avatar{flex:0 0 58px;width:58px;height:58px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#7c3aed,#a78bfa);color:#fff;box-shadow:0 6px 18px rgba(124,58,237,.4),inset 0 0 0 2px rgba(255,255,255,.55);}
.me-avatar img{width:100%;height:100%;object-fit:cover;display:block;}.me-avatar .hero-avatar-ph{display:flex;align-items:center;justify-content:center;width:100%;height:100%;}

.me-avatar svg{width:28px;height:28px;}
.me-user-meta{flex:1;min-width:0;}
.me-user-name{font-size:1.15rem;font-weight:800;color:var(--text);line-height:1.2;display:flex;align-items:center;gap:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.me-user-region{font-size:.76rem;color:var(--text-dim);margin-top:4px;display:flex;align-items:center;gap:5px;}
.me-user-region::before{content:"";width:5px;height:5px;border-radius:50%;background:#34d399;box-shadow:0 0 0 3px rgba(52,211,153,.18);}
.me-stats{position:relative;z-index:1;display:grid;grid-template-columns:1fr 1fr;gap:18px;padding-top:18px;}
.me-stat-col{min-width:0;}.me-stat-col+.me-stat-col{border-left:1px solid rgba(167,139,250,.26);padding-left:14px;}
.me-stat-title{font-size:.78rem;font-weight:700;color:var(--text-dim);margin-bottom:12px;letter-spacing:.04em;text-transform:none;display:flex;align-items:center;gap:8px;}.me-stat-title::before{content:"";width:6px;height:6px;border-radius:50%;background:linear-gradient(135deg,#a78bfa,#7c3aed);box-shadow:0 0 8px rgba(124,58,237,.45);flex:0 0 auto;}
.me-stat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 8px;}
.me-stat{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0;}
.me-stat b{font-size:1.15rem;font-weight:800;color:var(--text);line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.02em;}
.me-stat span,.me-stat-label{font-size:.66rem;color:var(--text-dim);}
.me-stat-label{display:inline-flex;align-items:center;gap:5px;line-height:1.2;}
.me-stat-label svg{width:12px;height:12px;flex:0 0 auto;opacity:.92;color:rgba(167,139,250,.95);filter:drop-shadow(0 0 6px rgba(124,58,237,.25));}
html[data-theme="light"] .me-stat-label svg{color:#7c3aed;opacity:.9;filter:none;}
.me-stat-link{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin-top:14px;padding:8px 12px;border-radius:999px;border:1px solid rgba(167,139,250,.35);background:rgba(255,255,255,.05);color:var(--text);font-size:.76rem;font-weight:650;font-family:inherit;cursor:pointer;transition:background .16s,border-color .16s;-webkit-tap-highlight-color:transparent;}
.me-stat-link span{color:var(--chip-accent,#a78bfa);font-size:1rem;line-height:1;}
.me-stat-link:hover{background:rgba(167,139,250,.14);border-color:var(--chip-accent,#a78bfa);}.me-stat-link{white-space:nowrap;}@media (max-width:767px){.me-stat-col+.me-stat-col{padding-left:8px;}.me-stat-link{font-size:.7rem;padding:8px 6px;gap:4px;}}
.me-sections{display:flex;flex-direction:column;gap:22px;}
.me-section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 3px 10px;}
.me-section-title{font-size:.95rem;font-weight:750;color:var(--text);line-height:1.2;display:flex;align-items:center;gap:7px;}
.me-section-title::before{content:"";width:3px;height:14px;border-radius:3px;background:linear-gradient(180deg,#a78bfa,#7c3aed);}
.me-more-btn{display:inline-flex;align-items:center;gap:3px;padding:4px 2px 4px 10px;border:0;background:transparent;color:var(--text-dim);font-size:.74rem;font-weight:600;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .16s;}
.me-more-btn:hover{color:var(--chip-accent,#a78bfa);}
.me-section .h-scroll-wrap{margin:0;}
.me-section .me-hscroll{gap:12px;padding:2px 3px 8px;}
#me-list-calendar .cal-time-badge,
.me-section[data-melist="calendar"] .cal-time-badge{display:none !important;}
.me-list-sk{display:flex;gap:12px;}
.me-list-sk span{flex:0 0 auto;width:var(--poster-card-w,116px);height:calc(var(--poster-card-w,116px) * 1.5);border-radius:var(--glass-radius-sm,18px);background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.09) 50%,rgba(255,255,255,.04) 70%);background-size:200% 100%;animation:meShimmer 1.4s infinite;}
@keyframes meShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
.me-list-empty{font-size:.78rem;color:var(--text-mute);padding:14px 4px;}
.sub-back{display:inline-flex;align-items:center;gap:4px;margin:2px 0 12px;padding:6px 12px 6px 8px;border-radius:999px;border:1px solid var(--glass-border-soft);background:var(--card-glass);color:var(--text-dim);font-size:.8rem;font-weight:600;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.sub-back svg{color:var(--chip-accent,#a78bfa);}
.sub-back:active{transform:scale(.97);}
html[data-theme="light"] .me-stat-card{background:linear-gradient(120deg,#eae6ff 0%,#eef0ff 45%,#e6f2ff 100%);border-color:rgba(124,58,237,.18);}
html[data-theme="light"] .me-stat-card::before{background:radial-gradient(circle,rgba(167,139,250,.28),transparent 70%);}
html[data-theme="light"] .me-user{border-bottom-color:rgba(124,58,237,.14);}
html[data-theme="light"] 
html[data-theme="light"] .me-stat-link{background:rgba(255,255,255,.65);border-color:rgba(124,58,237,.22);}html[data-theme="light"] .me-stat-col+.me-stat-col{border-left-color:rgba(124,58,237,.16);}
html[data-theme="light"] .me-list-sk span{background:linear-gradient(100deg,rgba(0,0,0,.03) 30%,rgba(0,0,0,.07) 50%,rgba(0,0,0,.03) 70%);background-size:200% 100%;}
html[data-theme="light"] .sub-back{background:rgba(255,255,255,.94);border-color:rgba(0,0,0,.08);box-shadow:0 6px 18px rgba(0,0,0,.07);}
@media (min-width:768px){.me-stat-card{padding:28px 32px;margin-bottom:30px;}.me-stat-col+.me-stat-col{padding-left:30px;}.me-avatar{flex-basis:68px;width:68px;height:68px;}.me-user-name{font-size:1.35rem;}.me-stats{gap:40px;padding-top:22px;}.me-stat-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;}.me-stat b{font-size:1.4rem;}.me-stat span{font-size:.72rem;}.me-stat-link{max-width:260px;}.me-sections{gap:28px;}.me-section-title{font-size:1.1rem;}.me-more-btn{font-size:.82rem;}}
.progress-wrap{padding-top:2px;}.progress-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:2px 0 16px;}.progress-head-text{display:flex;flex-direction:column;gap:3px;min-width:0;}.progress-title{font-size:1.18rem;font-weight:800;line-height:1.15;color:var(--text);letter-spacing:.02em;}.progress-subtitle{font-size:.82rem;font-weight:700;color:var(--chip-accent);line-height:1.1;}.progress-tabs{padding-top:0;margin-bottom:0;flex-wrap:nowrap;gap:8px;flex:0 0 auto;}.progress-tabs .douban-filter-tab{width:38px;height:38px;flex:0 0 38px;padding:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--chip-bg);border:1px solid var(--chip-border);color:var(--chip-fg);transition:all .18s ease;}.progress-tabs .douban-filter-tab svg{width:19px;height:19px;display:block;}.progress-tabs .douban-filter-tab:hover{color:var(--chip-accent);border-color:var(--chip-accent);background:var(--chip-bg-hover);transform:translateY(-1px);}.progress-tabs .douban-filter-tab.active{background:var(--brand-grad);color:#fff;border-color:transparent;box-shadow:0 5px 14px rgba(124,58,237,.38);transform:none;}.progress-tabs .douban-filter-tab.active:hover{color:#fff;}html[data-theme="light"] .progress-tabs .douban-filter-tab.active{box-shadow:0 5px 14px rgba(109,40,217,.3);}.douban-filter-tab{background:var(--chip-bg);border:1px solid var(--chip-border);color:var(--chip-fg);padding:7px 16px;border-radius:999px;font-size:0.82rem;font-weight:600;cursor:pointer;font-family:inherit;transition:all 0.15s;-webkit-tap-highlight-color:transparent;}.douban-filter-tab:hover{color:var(--chip-fg-hover);border-color:var(--chip-border);background:var(--chip-bg-hover);}.douban-filter-tab.active{background:var(--brand-grad);color:#fff;border-color:transparent;box-shadow:0 4px 14px rgba(167,139,250,0.3);}.theater-home-tabs{display:flex;gap:10px;overflow-x:auto;padding:2px 16px 14px;margin:0 -16px;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;}.theater-home-tabs::-webkit-scrollbar{display:none;}.theater-filter-tab{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);color:var(--text-dim,rgba(255,255,255,.72));padding:7px 14px 7px 12px;border-radius:999px;font-size:0.8rem;font-weight:650;letter-spacing:.01em;cursor:pointer;font-family:inherit;transition:transform .16s ease,background-color .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease;-webkit-tap-highlight-color:transparent;scroll-snap-align:start;}.theater-filter-tab .tft-ico{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:rgba(167,139,250,.12);color:rgba(167,139,250,.95);flex:0 0 auto;}.theater-filter-tab .tft-ico svg{display:block;}.theater-filter-tab .tft-txt{line-height:1;}.theater-filter-tab:hover{color:var(--text,#fff);border-color:rgba(167,139,250,.28);background:rgba(167,139,250,.10);transform:translateY(-1px);}.theater-filter-tab:active{transform:scale(.97);}.theater-filter-tab.active{background:linear-gradient(135deg,#8b5cf6 0%,#7c3aed 55%,#6d28d9 100%);color:#fff;border-color:transparent;box-shadow:0 6px 18px rgba(124,58,237,.38),inset 0 1px 0 rgba(255,255,255,.18);}.theater-filter-tab.active .tft-ico{background:rgba(255,255,255,.18);color:#fff;}.theater-filter-tab.is-empty{opacity:.48;}.theater-filter-tab.is-empty:not(.active){border-style:dashed;}html[data-theme="light"] .theater-filter-tab{background:rgba(0,0,0,.03);border-color:rgba(0,0,0,.08);color:#52525b;}html[data-theme="light"] .theater-filter-tab .tft-ico{background:rgba(124,58,237,.10);color:#7c3aed;}html[data-theme="light"] .theater-filter-tab:hover{background:rgba(124,58,237,.08);border-color:rgba(124,58,237,.22);color:#18181b;}html[data-theme="light"] .theater-filter-tab.active{color:#fff;box-shadow:0 6px 16px rgba(124,58,237,.28);}@media (min-width:768px){.theater-home-tabs{margin:0;padding-left:0;padding-right:0;}}@media (max-width:599px){.list-modal-panel{top:auto;bottom:0;left:0;right:0;transform:none;width:100%;max-height:92vh;border-radius:18px 18px 0 0;}}.show-cal-modal{position:fixed;inset:0;z-index:240;display:none;}.show-cal-modal.open{display:block;}.show-cal-backdrop{position:absolute;inset:0;background:var(--overlay);animation:fadeIn 0.2s ease;}.show-cal-panel{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);overflow-y:auto;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:20px;box-shadow:0 30px 80px rgba(0,0,0,0.8);animation:modalIn 0.25s cubic-bezier(0.2,0.9,0.3,1);}.show-cal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px;}.show-cal-name{font-size:0.95rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0;}.show-cal-close{width:40px;height:40px;flex-shrink:0;background:var(--chip-bg);border:1px solid var(--chip-border);color:var(--chip-fg);border-radius:50%;cursor:pointer;font-size:1.2rem;line-height:1;display:flex;align-items:center;justify-content:center;transition:all 0.15s;font-family:inherit;}.show-cal-close:hover{color:var(--chip-fg-hover);border-color:var(--chip-border);background:var(--chip-bg-hover);}.show-cal-info{font-size:0.72rem;color:var(--text-dim);margin-bottom:12px;line-height:1.4;}.show-cal-nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;font-size:0.88rem;color:var(--text);font-weight:600;}.show-cal-nav button{width:30px;height:30px;background:var(--chip-bg);border:1px solid var(--chip-border);color:var(--chip-fg);border-radius:8px;cursor:pointer;font-size:1rem;line-height:1;display:flex;align-items:center;justify-content:center;transition:all 0.15s;font-family:inherit;}.show-cal-nav button:hover{color:var(--chip-fg-hover);border-color:var(--chip-border);background:var(--chip-bg-hover);}.show-cal-weekdays{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:0.7rem;color:var(--text-dim);margin-bottom:6px;}.show-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);}.sc-day{position:relative;display:flex;align-items:center;justify-content:center;border-radius:8px;font-size:0.8rem;color:var(--text-dim);cursor:default;border:1px solid transparent;transition:background 0.15s,border-color 0.15s;}.sc-day.sc-has{cursor:pointer;font-weight:700;}.sc-day.sc-past{background:var(--cal-soft);color:var(--cal-accent-2);border-color:rgba(120,150,210,0.5);}.sc-day.sc-past:hover{background:var(--cal-soft-border);color:#d0dcf0;}.sc-day.sc-today-day{background:var(--cal-accent);color:#fff;border-color:#7d9dd4;box-shadow:0 0 14px rgba(125,157,212,0.7);}.sc-day.sc-today-day:hover{background:#5b7fc4;}.sc-day.sc-future{background:rgba(255,184,77,0.18);color:#ffd693;border-color:rgba(255,184,77,0.55);}.sc-day.sc-future:hover{background:rgba(255,184,77,0.4);color:#fff0d0;}.sc-day.sc-active{outline:2px solid #fff;outline-offset:-2px;}.sc-day.sc-empty{visibility:hidden;}.sc-badge{position:absolute;top:2px;right:2px;min-width:14px;height:14px;padding:0 3px;border-radius:7px;background:var(--cal-accent);color:#fff;font-size:0.6rem;font-weight:700;line-height:14px;text-align:center;}.sc-day.sc-future .sc-badge{background:#d99a3a;}.show-cal-legend{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:14px;font-size:0.7rem;color:var(--text-dim);}.legend-item{display:inline-flex;align-items:center;gap:5px;}.legend-dot{display:inline-block;width:10px;height:10px;border-radius:3px;}.legend-past{background:var(--cal-soft-border);border:1px solid rgba(140,170,220,0.8);}.legend-today{background:var(--cal-accent);border:1px solid #7d9dd4;}.legend-future{background:rgba(255,184,77,0.4);border:1px solid rgba(255,184,77,0.8);}.show-cal-detail{margin-top:14px;border-top:1px solid var(--border);padding-top:12px;min-height:20px;}.sc-ep{display:flex;gap:10px;align-items:baseline;padding:6px 0;font-size:0.82rem;}.sc-ep-tag{font-family:ui-monospace,Menlo,monospace;font-size:0.72rem;font-weight:700;color:#7d9dd4;flex-shrink:0;}.sc-ep-title{color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.ext-rating{display:inline-flex;align-items:center;justify-content:center;height:26px;box-sizing:border-box;gap:5px;padding:0 9px 0 7px;border-radius:7px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);line-height:1;font-size:0.82rem;color:var(--text);white-space:nowrap;text-decoration:none;}.ext-rating:hover{background:rgba(255,255,255,0.1);border-color:rgba(255,255,255,0.16);}.ext-logo{display:block;width:16px;height:16px;flex-shrink:0;border-radius:2px;}.ext-score{font-weight:800;letter-spacing:0.2px;font-variant-numeric:tabular-nums;}.ext-rating.ext-imdb{background:rgba(245,197,24,0.14);border-color:rgba(245,197,24,0.35);color:#f5c518;}.ext-rating.ext-imdb .ext-score{color:#f5c518;}.ext-rating.ext-rt{background:rgba(250,50,10,0.12);border-color:rgba(250,50,10,0.32);color:#ff7666;}.ext-rating.ext-rt .ext-score{color:#ff7666;}.ext-rating.ext-mc{background:rgba(255,255,255,0.05);border-color:rgba(255,255,255,0.12);color:var(--text);}.ext-rating.ext-trakt{background:rgba(237,28,36,0.12);border-color:rgba(237,28,36,0.32);color:#ff6b70;}.ext-rating.ext-trakt .ext-score{color:#ff6b70;}.ext-rating.ext-tmdb{background:rgba(1,180,228,0.12);border-color:rgba(1,180,228,0.32);color:#4dd0e1;}.ext-rating.ext-tmdb .ext-score{color:#4dd0e1;}.ext-rating.ext-douban{background:rgba(46,150,61,0.12);border-color:rgba(46,150,61,0.38);color:#4ecb71;}.ext-rating.ext-douban:hover{background:rgba(46,150,61,0.22);border-color:rgba(46,150,61,0.6);color:#6fe089;}.ext-score.mc-score-high{color:#66cc33;}.ext-score.mc-score-mid{color:#ffcc33;}.ext-score.mc-score-low{color:#ff4433;}html[data-theme="light"] .ext-rating{border-color:transparent;}html[data-theme="light"] .ext-rating:hover{filter:brightness(0.93);}html[data-theme="light"] .ext-rating.ext-imdb{background:#f5c518;color:#111;}html[data-theme="light"] .ext-rating.ext-imdb .ext-score{color:#111;}html[data-theme="light"] .ext-rating.ext-imdb .ext-logo path{fill:#111;}html[data-theme="light"] .ext-rating.ext-rt{background:#fa320a;color:#fff;}html[data-theme="light"] .ext-rating.ext-rt .ext-score{color:#fff;}html[data-theme="light"] .ext-rating.ext-rt .ext-logo path{fill:#fff;}html[data-theme="light"] .ext-rating.ext-trakt{background:#ed1c24;color:#fff;}html[data-theme="light"] .ext-rating.ext-trakt .ext-score{color:#fff;}html[data-theme="light"] .ext-rating.ext-trakt .ext-logo path{fill:#fff;}html[data-theme="light"] .ext-rating.ext-tmdb{background:#01b4e4;color:#fff;}html[data-theme="light"] .ext-rating.ext-tmdb .ext-score{color:#fff;}html[data-theme="light"] .ext-rating.ext-tmdb .ext-logo path{fill:#fff;}html[data-theme="light"] .ext-rating.ext-douban{background:#2d963d;color:#fff;}html[data-theme="light"] .ext-rating.ext-douban:hover{background:#257d32;color:#fff;}html[data-theme="light"] .ext-rating.ext-douban .ext-score{color:#fff;}html[data-theme="light"] .ext-rating.ext-douban .ext-logo path{fill:#fff;}html[data-theme="light"] .ext-rating.ext-mc{background:#26292e;border-color:transparent;color:#fff;}html[data-theme="light"] .ext-rating.ext-mc .ext-logo path{fill:#fff;}html[data-theme="light"] .ext-score.mc-score-high{color:#7ee650;}html[data-theme="light"] .ext-score.mc-score-mid{color:#ffd644;}html[data-theme="light"] .ext-score.mc-score-low{color:#ff6659;}.detail-ext-ratings{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px;align-items:center;}.detail-ext-ratings [data-defer-section="ratings"]{display:contents;}@media (min-width:600px){.container{padding-left:20px;padding-right:20px;}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;}.item{border-radius:14px;}.poster{width:72px;height:108px;}}@media (min-width:768px){.container{width:100%;padding:0 28px calc(68px + env(safe-area-inset-bottom,0px));}.hero{padding:12px 0 8px;gap:8px;}.hero-avatar{width:56px;height:56px;}.hero-name{font-size:1.55rem;}.tabs{padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px));}.tab{flex:1 1 0;padding:8px 6px 6px;font-size:0.7rem;min-height:52px;}.tab svg{width:24px;height:24px;}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;}.item{display:flex;flex-direction:column;gap:0;padding:0;border-radius:12px;background:transparent;border:none;overflow:visible;}.item:hover{background:transparent;border:none;}.item.clickable:active{transform:none;background:transparent;}.poster{width:100%;height:auto;aspect-ratio:2/3;border-radius:12px;transition:transform 0.25s ease,box-shadow 0.25s ease;box-shadow:0 4px 16px rgba(0,0,0,0.5);}.item:hover .poster{transform:translateY(-4px);box-shadow:0 12px 32px rgba(91,124,250,0.3),0 4px 16px rgba(0,0,0,0.6);}.info{display:block;padding:12px 14px 14px;flex:none;justify-content:flex-start;}.name{font-size:0.88rem;}.overview{-webkit-line-clamp:2;font-size:0.74rem;margin-top:6px;}.meta{font-size:0.76rem;margin-top:4px;}.meta.dim{font-size:0.72rem;margin-top:6px;}.bar{margin-top:8px;}.wl-remove,.wl-watched,.wl-unwatch{top:8px;right:8px;width:28px;height:28px;}.day-num{font-size:1.6rem;}}@media (min-width:1024px){.container{width:100%;padding:0 36px 100px;}.hero{padding:14px 0 8px;}.hero-name{font-size:1.7rem;}.grid{grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:20px;}.name{font-size:0.9rem;}.overview{-webkit-line-clamp:3;font-size:0.76rem;}.wl-remove,.wl-watched,.wl-unwatch{top:10px;right:10px;width:30px;height:30px;}.wl-watched,.wl-unwatch{font-size:0.95rem;}}@media (min-width:1280px){.container{width:100%;padding:0 40px 110px;}.grid{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:22px;}.hero-name{font-size:1.85rem;}}@media (min-width:1600px){.container{width:100%;}.grid{grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:24px;}}.empty{text-align:center;padding:60px 20px;color:var(--text-dim);}.empty p{margin-top:12px;font-size:0.9rem;}@media (min-width:700px){.empty{padding:100px 20px;}}.modal{position:fixed;inset:0;z-index:220;display:none;}.modal.open{display:block;}.modal-backdrop{position:absolute;inset:0;background:var(--overlay-strong);animation:fadeIn 0.2s ease;}.modal-panel{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px;padding-top:calc(12px + env(safe-area-inset-top));padding-bottom:calc(12px + env(safe-area-inset-bottom));pointer-events:none;}.modal-shell{pointer-events:auto;position:relative;display:flex;flex-direction:column;width:100%;max-width:min(1120px,100%);max-height:100%;background:var(--modal-bg);border:1px solid var(--border);border-radius:18px;box-shadow:0 40px 100px rgba(0,0,0,0.85);animation:modalIn 0.28s cubic-bezier(0.2,0.9,0.3,1);overflow:hidden;}.modal-body{position:relative;width:100%;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;background:var(--modal-bg);-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}.modal-close{position:absolute;top:12px;right:12px;z-index:5;width:40px;height:40px;border-radius:50%;background:rgba(13,16,23,0.86);border:1px solid rgba(255,255,255,0.18);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background 0.15s,transform 0.15s,border-color 0.15s;padding:0;box-shadow:0 4px 16px rgba(0,0,0,0.55);touch-action:manipulation;-webkit-tap-highlight-color:transparent;}.modal-close::before{content:"";position:absolute;inset:-8px;border-radius:50%;}.modal-close:hover{background:rgba(30,38,58,0.95);transform:scale(1.05);border-color:rgba(255,255,255,0.28);}.modal-close:active{transform:scale(0.94);background:rgba(50,60,88,0.95);}@media (max-width:599px){.modal-panel{padding:0;align-items:stretch;justify-content:flex-start;}.modal-shell{position:absolute;left:0;right:0;top:calc(10px + env(safe-area-inset-top));bottom:0;max-width:100%;max-height:none;width:100%;border-radius:16px 16px 0 0;border:none;border-top:1px solid var(--border);}.modal-body{padding-bottom:env(safe-area-inset-bottom);}.detail-inner{padding-top:24px;}.detail-body{padding-bottom:calc(28px + env(safe-area-inset-bottom));}.modal-close{top:12px;right:12px;width:40px;height:40px;background:rgba(13,16,23,0.94);border-color:rgba(255,255,255,0.24);box-shadow:0 6px 22px rgba(0,0,0,0.65),inset 0 1px 0 rgba(255,255,255,0.08);}.modal-close::before{inset:-12px;}.modal-close:active{transform:scale(0.9);background:rgba(50,60,88,0.96);}}@media (min-width:768px) and (max-width:1023px){.modal-shell{max-width:min(880px,92vw);}}@media (min-width:700px){.modal-panel{padding:40px 24px;}}@keyframes modalIn{from{opacity:0;transform:translateY(14px) scale(0.98)}to{opacity:1;transform:translateY(0) scale(1)}}.modal-loading{padding:100px 20px;text-align:center;}.modal-error{padding:80px 20px;text-align:center;color:#9db5e0;font-size:0.9rem;}.detail-hero{position:relative;overflow:hidden;background:var(--surface);border-radius:18px 18px 0 0;}.detail-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(30px) saturate(1.2) var(--detail-bg-filter,brightness(0.5));transform:scale(1.15);z-index:0;}.detail-hero::after{content:"";position:absolute;inset:0;z-index:1;background:var(--detail-hero-grad);}.detail-inner{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;gap:16px;padding:24px 20px 24px;}.detail-poster{width:min(48vw,200px);height:auto;aspect-ratio:2/3;border-radius:14px;object-fit:cover;flex-shrink:0;box-shadow:0 16px 40px var(--shadow-login);margin:0 auto;}.detail-poster-ph{display:flex;align-items:center;justify-content:center;background:var(--surface-2);font-size:2.8rem;color:var(--text-dim);width:min(48vw,200px);aspect-ratio:2/3;}.detail-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;align-items:center;width:100%;}.detail-title{font-size:1.45rem;font-weight:800;letter-spacing:-0.4px;line-height:1.25;color:var(--text);}.detail-tagline{font-size:0.85rem;color:var(--text-dim);font-style:italic;}.detail-meta{display:flex;flex-wrap:wrap;gap:10px;font-size:0.85rem;color:var(--text-dim);justify-content:center;}.detail-genres{font-size:0.82rem;color:var(--text-dim);}.detail-overview{font-size:0.88rem;color:var(--text-dim);line-height:1.55;margin-top:4px;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color 0.15s;}.detail-overview:active{color:var(--text);}.detail-overview.expanded{display:block;-webkit-line-clamp:unset;overflow:visible;cursor:pointer;}.d-status{display:flex;gap:12px;align-items:center;background:var(--panel-grad);border:1px solid var(--border);border-radius:14px;padding:12px 14px;margin-top:8px;width:100%;justify-content:flex-start;}.d-status.done{border-color:rgba(74,222,128,0.3);background:rgba(74,222,128,0.06);}.d-status-progress{flex-direction:column;align-items:stretch;gap:10px;}.d-status-row{display:flex;gap:12px;align-items:center;width:100%;}.d-status-icon{width:32px;height:32px;border-radius:50%;background:var(--surface-2);color:var(--text-dim);display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0;font-size:0.95rem;}.d-status.done .d-status-icon{background:rgba(74,222,128,0.15);color:#4ade80;}.d-status-body{flex:1;min-width:0;text-align:left;}.d-status-title{font-size:0.88rem;font-weight:600;}.d-status-sub{font-size:0.76rem;color:var(--text-dim);margin-top:2px;}.d-action-bar{display:inline-flex;align-items:center;gap:2px;margin-top:16px;padding:4px;background:var(--pill-bg);border:1px solid var(--pill-border);border-radius:999px;box-shadow:var(--pill-shadow);}.d-act{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;border:none;background:transparent;color:var(--pill-fg);cursor:pointer;padding:0;font-family:inherit;-webkit-tap-highlight-color:transparent;text-decoration:none;flex-shrink:0;position:relative;}.d-act svg{display:block;pointer-events:none;}.d-act:hover{background:var(--pill-act-hover);color:#fff;}.d-act:active{transform:scale(0.9);}.d-act:disabled{opacity:0.5;cursor:default;pointer-events:none;}.d-act-watched.active{background:linear-gradient(145deg,#8b5cf6 0%,#a78bfa 55%,#c4b5fd 100%);color:#fff;box-shadow:0 4px 16px rgba(139,92,246,0.5),inset 0 1px 0 rgba(255,255,255,0.25);}.d-act-watched.active:hover{filter:brightness(1.1);color:#fff;}.d-act-wl.active{color:#c4b5fd;background:rgba(167,139,250,0.12);}.d-act-wl.active:hover{background:rgba(167,139,250,0.2);color:var(--accent);}.d-act-play{color:var(--pill-fg);}.d-act-play:hover{background:rgba(167,139,250,0.15);color:var(--accent);}.detail-body{padding:20px 22px 24px;}.d-section{margin-top:8px;margin-bottom:26px;}.d-section:last-child{margin-bottom:0;}.d-section-title{font-size:1rem;font-weight:700;letter-spacing:0.2px;margin-bottom:14px;color:var(--text);display:flex;align-items:center;gap:8px;}.d-section-title::before{content:"";width:3px;height:16px;border-radius:2px;background:#7d9dd4;}.cast-scroll{display:flex;gap:14px;overflow-x:auto;padding-bottom:8px;scrollbar-width:none;}.cast-scroll::-webkit-scrollbar{display:none;}.cast{flex-shrink:0;width:84px;text-align:center;}.cast-img{width:84px;height:84px;border-radius:50%;object-fit:cover;background:var(--surface-2);}.cast-ph{display:flex;align-items:center;justify-content:center;color:var(--text-dim);font-size:0;font-weight:400;background:var(--soft-card-grad);}.cast-ph-icon{width:42%;height:42%;opacity:.55;display:block;}.cast-name{font-size:0.75rem;font-weight:600;margin-top:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.cast-role{font-size:0.68rem;color:var(--text-dim);margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.seasons{display:flex;flex-direction:column;gap:8px;}.season-item{overflow:hidden;}.season-head{width:100%;background:none;border:none;color:inherit;display:flex;align-items:center;gap:10px;padding:14px 16px;cursor:pointer;font-family:inherit;text-align:left;transition:background 0.15s;}.season-head:hover{background:var(--surface-2);}.season-title{font-weight:600;font-size:0.9rem;flex:1;}.season-meta{font-size:0.76rem;color:var(--text-dim);}.chev{width:16px;height:16px;color:var(--text-dim);transition:transform 0.2s ease;flex-shrink:0;}.season-item.open .chev{transform:rotate(180deg);}.season-body{display:none;border-top:1px solid var(--border);background:rgba(0,0,0,0.12);}.season-item.open .season-body{display:block;}.season-body .episode:first-child{border-top:none;}.ep-empty{padding:20px;text-align:center;color:var(--text-dim);font-size:0.85rem;}.episode{display:flex;gap:14px;padding:14px;border-bottom:1px solid var(--border);align-items:stretch;}.episode:last-child{border-bottom:none;}.episode.clickable{cursor:pointer;}.episode.clickable:hover{background:var(--surface-2);}.episode.clickable:active{background:var(--surface-3);}.episode.clickable:hover .ep-title{color:#7d9dd4;}.episode.watched .ep-title{color:var(--text-dim);}.episode.watched.clickable:hover .ep-title{color:#7d9dd4;}.ep-still-wrap{position:relative;flex-shrink:0;width:140px;border-radius:10px;overflow:hidden;background:var(--surface-2);aspect-ratio:16/9;align-self:flex-start;}.ep-still{width:100%;height:100%;object-fit:cover;display:block;}.ep-still-ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:1.6rem;color:var(--text-dim);background:var(--soft-card-grad,var(--surface-2));}.ep-still-badge{position:absolute;top:6px;left:6px;font-size:0.65rem;font-weight:700;padding:2px 6px;border-radius:6px;background:rgba(52,211,153,0.9);color:#052e1c;}.ep-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;}.ep-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;}.ep-title-line{display:flex;align-items:baseline;gap:8px;min-width:0;flex:1;}.ep-num{font-family:ui-monospace,Menlo,monospace;font-size:0.95rem;color:var(--text-dim);font-weight:800;flex-shrink:0;letter-spacing:0.3px;}.ep-title{font-size:0.95rem;font-weight:700;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.ep-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:0.75rem;color:var(--text-dim);margin-top:2px;}.ep-vote{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;background:rgba(167,139,250,0.14);color:#c4b5fd;font-weight:700;font-size:0.72rem;}.ep-dot{opacity:0.45;}.ep-overview{font-size:0.8rem;color:var(--text-dim);margin-top:4px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}.ep-actions{flex-shrink:0;display:flex;align-items:center;gap:8px;}.ep-play-btn{width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(167,139,250,0.16);border:1px solid rgba(167,139,250,0.28);color:#c4b5fd;text-decoration:none;transition:background 0.15s,transform 0.12s;-webkit-tap-highlight-color:transparent;}.ep-play-btn:hover{background:rgba(167,139,250,0.28);color:#ddd6fe;}.ep-play-btn:active{transform:scale(0.94);}.ep-status{font-size:0.78rem;font-weight:600;white-space:nowrap;line-height:1;padding:0;border:none;background:none;font-family:inherit;}.ep-status.watched{color:#4ade80;cursor:default;}.ep-status.unwatched{color:var(--text-dim);}.ep-status.ep-status-unknown{color:var(--text-dim);opacity:.6;font-weight:500;cursor:default;}.ep-unknown-tip{padding:10px 14px;margin-bottom:2px;border-bottom:1px solid var(--border);color:var(--text-dim);font-size:0.78rem;line-height:1.5;}button.ep-status.unwatched{cursor:pointer;-webkit-tap-highlight-color:transparent;}button.ep-status.unwatched:hover{color:#6ee7b7;}@media (max-width:520px){.episode{gap:10px;padding:12px;}.ep-still-wrap{width:112px;}.ep-title{font-size:0.88rem;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;}.ep-overview{-webkit-line-clamp:2;font-size:0.76rem;}}.ep-watch-btn:disabled{opacity:0.6;cursor:wait;}.ep-status.done,.ep-watch-btn.done{color:#4ade80;cursor:default;}.modal-body .grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;}@media (min-width:700px){.detail-inner{flex-direction:row;align-items:flex-start;text-align:left;padding:34px;gap:30px;}.detail-poster{width:220px;height:auto;aspect-ratio:2/3;margin:0;}.detail-info{align-items:flex-start;}.detail-meta{justify-content:flex-start;}.detail-overview{text-align:left;}.detail-title{font-size:1.85rem;}.detail-overview{font-size:0.92rem;-webkit-line-clamp:6;}.detail-body{padding:30px 34px 34px;}.cast{width:96px;}.cast-img{width:96px;height:96px;}.modal-body .grid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:20px;}.detail-ext-ratings{justify-content:flex-start;}.d-action-bar{align-self:flex-start;}}.confirm-modal{position:fixed;inset:0;display:none;}.confirm-modal.open{display:block;}.confirm-backdrop{position:absolute;inset:0;background:var(--overlay);animation:fadeIn 0.18s ease;}.confirm-panel{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(88vw,340px);background:var(--panel-grad);border:1px solid var(--border-strong);border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,0.8);text-align:center;animation:confirmIn 0.22s cubic-bezier(0.2,0.9,0.3,1);}@keyframes confirmIn{from{opacity:0;transform:translate(-50%,-48%) scale(0.95)}}.confirm-icon{width:48px;height:48px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.4rem;background:var(--accent-soft);color:var(--accent-2);}.confirm-icon.danger{background:rgba(224,85,96,0.14);color:#ff7b85;}.confirm-icon.warn{background:rgba(255,184,77,0.14);color:#ffb84d;}.confirm-icon.success{background:rgba(52,211,153,0.14);color:#34d399;}.confirm-title{font-size:1.02rem;font-weight:700;margin-bottom:6px;color:var(--text);}.confirm-msg{font-size:0.84rem;color:var(--text-dim);line-height:1.55;word-break:break-word;}.confirm-actions{display:flex;gap:10px;margin-top:20px;}.confirm-btn{flex:1;padding:11px 14px;border-radius:12px;font-size:0.88rem;font-weight:700;font-family:inherit;cursor:pointer;border:1px solid transparent;transition:all 0.15s;-webkit-tap-highlight-color:transparent;}.confirm-cancel{background:var(--chip-bg);border-color:var(--chip-border);color:var(--chip-fg);}.confirm-cancel:hover{background:var(--chip-bg-hover);color:var(--chip-fg-hover);}.confirm-ok{color:#fff;}.confirm-ok:hover{filter:brightness(1.08);}.confirm-ok.danger{background:linear-gradient(135deg,#dc2626 0%,#f87171 100%);box-shadow:0 6px 20px rgba(248,113,113,0.28);}.confirm-ok:disabled,.confirm-cancel:disabled{opacity:0.6;cursor:wait;}.hero-avatar{border:2px solid rgba(167,139,250,0.5);padding:0;cursor:pointer;font:inherit;color:inherit;}.hero-avatar:active{transform:scale(0.97);}.summary-modal{position:fixed;inset:0;z-index:160;display:none;}.summary-modal.open{display:block;}.summary-backdrop{position:absolute;inset:0;background:var(--overlay);}.summary-panel{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(94vw,480px);max-height:88vh;display:flex;flex-direction:column;background:var(--panel-grad);border:1px solid var(--border-strong);border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,0.85);overflow:hidden;}.summary-head{display:flex;align-items:center;justify-content:space-between;padding:16px 18px 10px;border-bottom:1px solid var(--border);flex-shrink:0;}.summary-title{font-size:1.05rem;font-weight:700;}.summary-close{width:40px;height:40px;border-radius:50%;border:1px solid var(--chip-border);background:var(--chip-bg);color:var(--chip-fg);font-size:1.2rem;cursor:pointer;font-family:inherit;line-height:1;}.summary-close:hover{color:#fff;border-color:var(--border-strong);}.summary-body{overflow-y:auto;padding:12px 16px 20px;-webkit-overflow-scrolling:touch;}@media (max-width:599px){.summary-panel{top:auto;bottom:0;left:0;right:0;transform:none;width:100%;max-height:92vh;border-radius:18px 18px 0 0;}}.sum-wrap{padding:4px 0 24px;}.sum-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:18px;}.sum-nav-btn{width:36px;height:36px;border-radius:10px;border:1px solid var(--chip-border);background:var(--chip-bg);color:var(--text-dim);font-size:1.2rem;cursor:pointer;font-family:inherit;transition:all 0.15s;}.sum-nav-btn:hover{color:#fff;border-color:var(--border-strong);background:rgba(167,139,250,0.12);}.sum-nav-center{flex:1;text-align:center;min-width:0;}.sum-lifetime{margin:0 0 14px;padding:14px 14px 12px;border-radius:14px;background:var(--panel-grad,var(--surface-2));border:1px solid var(--border);}.sum-life-title{font-size:.78rem;font-weight:600;color:var(--text-mute);margin:0 0 10px;letter-spacing:.02em;}.sum-life-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center;}.sum-life-num{font-size:1.15rem;font-weight:800;letter-spacing:-.4px;line-height:1.15;background:var(--num-grad,linear-gradient(135deg,#c4b5fd,#93c5fd));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;}.sum-life-label{font-size:.68rem;color:var(--text-mute);margin-top:4px;font-weight:500;}.sum-period-tabs{display:inline-flex;gap:4px;background:var(--chip-bg);border:1px solid var(--border);border-radius:999px;padding:3px;margin-bottom:8px;}.sum-period-btn{border:none;background:transparent;color:var(--text-dim);padding:6px 14px;border-radius:999px;font-size:0.8rem;font-weight:600;cursor:pointer;font-family:inherit;}.sum-period-btn.active{background:var(--brand-grad);color:#fff;}.sum-label{font-size:1.05rem;font-weight:700;letter-spacing:0.2px;}.sum-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;}.sum-stat{text-align:center;background:var(--panel-grad);border:1px solid var(--border);border-radius:14px;padding:14px 6px;}.sum-stat-num{font-size:1.35rem;font-weight:800;letter-spacing:-0.5px;background:var(--num-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;}.sum-stat-label{font-size:0.7rem;color:var(--text-mute);margin-top:2px;}.sum-chip{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:10px;background:rgba(167,139,250,0.1);border:1px solid rgba(167,139,250,0.25);color:var(--text-dim);font-size:0.82rem;margin-bottom:12px;}.sum-chip strong{color:var(--accent);}.sum-muted{font-size:0.8rem;color:var(--text-mute);margin:6px 0 12px;}.sum-block{margin-top:18px;}.sum-h3{font-size:0.92rem;font-weight:700;margin-bottom:10px;display:flex;align-items:center;gap:8px;}.sum-h3::before{content:"";width:3px;height:14px;border-radius:2px;background:linear-gradient(180deg,#a78bfa,#7c3aed);}.sum-heat{display:flex;flex-wrap:wrap;gap:4px;}.sum-heat-cell{width:12px;height:12px;border-radius:3px;background:rgba(255,255,255,0.06);}.sum-heat-cell.lv1{background:rgba(167,139,250,0.25);}.sum-heat-cell.lv2{background:rgba(167,139,250,0.45);}.sum-heat-cell.lv3{background:rgba(167,139,250,0.7);}.sum-heat-cell.lv4{background:#a78bfa;}.sum-list{display:flex;flex-direction:column;gap:8px;}.sum-row{display:flex;align-items:center;gap:12px;padding:10px 12px;background:var(--panel-grad);border:1px solid var(--border);border-radius:12px;}.sum-rank{width:22px;height:22px;border-radius:6px;background:rgba(167,139,250,0.15);color:#c4b5fd;font-size:0.72rem;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;}.sum-row-body{min-width:0;flex:1;}.sum-row-title{font-size:0.9rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.sum-year{font-weight:500;color:var(--text-mute);font-size:0.8rem;}.sum-row-meta{font-size:0.75rem;color:var(--text-dim);margin-top:2px;}@media (max-width:420px){.sum-stats{gap:6px;}.sum-stat{padding:12px 4px;}.sum-stat-num{font-size:1.15rem;}}#toast-container{position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99999;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:min(92vw,440px);width:max-content;}.toast{pointer-events:auto;display:flex;align-items:center;gap:10px;padding:11px 16px;font-size:0.86rem;font-weight:500;color:var(--toast-text);background:var(--toast-bg);opacity:0;transform:translateY(12px) scale(0.96);transition:opacity 0.22s ease,transform 0.22s ease;cursor:pointer;line-height:1.45;word-break:break-word;max-width:min(92vw,440px);}.toast.toast-in{opacity:1;transform:translateY(0) scale(1);}.toast.toast-out{opacity:0;transform:translateY(8px) scale(0.96);}.toast-icon{flex-shrink:0;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.72rem;font-weight:800;line-height:1;}.toast-info .toast-icon{background:rgba(125,157,212,0.22);color:#a8c0e8;}.toast-success .toast-icon{background:rgba(52,211,153,0.22);color:#6ee7b7;}.toast-error .toast-icon{background:rgba(224,85,96,0.24);color:#ff8a8a;}.toast-warn .toast-icon{background:rgba(255,184,77,0.22);color:#ffd693;}.toast-success{border-color:rgba(52,211,153,0.35);}.toast-error{border-color:rgba(224,85,96,0.35);}.toast-warn{border-color:rgba(255,184,77,0.35);}@media (max-width:420px){.toast{font-size:0.82rem;padding:10px 14px;}}.cast.clickable{cursor:pointer;}.cast.clickable:hover .cast-img{transform:translateY(-2px) scale(1.03);box-shadow:0 8px 20px rgba(167,139,250,0.28);}.cast.clickable:hover .cast-name{color:#c4b5fd;}.cast-img{transition:transform 0.2s ease,box-shadow 0.2s ease;}.cast-name{transition:color 0.15s ease;}.trailer-grid{display:grid;grid-template-columns:1fr;gap:14px;}@media (min-width:600px){.trailer-grid{grid-template-columns:repeat(2,1fr);}}.trailer-card{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:linear-gradient(135deg,#1a1528 0%,#0e0e10 100%);cursor:pointer;border:1px solid var(--border);transition:border-color 0.15s,transform 0.15s;}.trailer-card:hover{border-color:rgba(167,139,250,0.4);transform:translateY(-1px);}.trailer-thumb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;z-index:1;}.trailer-card.no-thumb .trailer-thumb{display:none;}.trailer-play{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:52px;height:52px;border-radius:50%;background:rgba(8,10,18,0.72);border:1px solid rgba(255,255,255,0.28);color:#fff;display:flex;align-items:center;justify-content:center;transition:background 0.15s,transform 0.15s;pointer-events:none;z-index:3;}.trailer-card:hover .trailer-play{background:linear-gradient(145deg,#8b5cf6,#a78bfa);transform:translate(-50%,-50%) scale(1.08);}.trailer-play svg{display:block;margin-left:2px;}.trailer-name{position:absolute;left:0;right:0;bottom:0;padding:22px 12px 9px;font-size:0.8rem;font-weight:600;color:#fff;background:linear-gradient(180deg,transparent,rgba(0,0,0,0.85));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;z-index:3;}.trailer-card.playing .trailer-thumb,.trailer-card.playing .trailer-play,.trailer-card.playing .trailer-name{display:none;}.trailer-frame{position:absolute;inset:0;width:100%;height:100%;background:var(--surface-2);z-index:2;}.trailer-frame:empty{display:none;}.trailer-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;}.trailer-card.playing .trailer-thumb,.trailer-card.playing .trailer-play{opacity:0;pointer-events:none;}.trailer-yt-open{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:3;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.72);color:#fff;font-size:.75rem;text-decoration:none;border:1px solid rgba(255,255,255,.18);}.person-modal{position:fixed;inset:0;display:none;}.person-modal.open{display:block;}.person-backdrop{position:absolute;inset:0;background:var(--overlay);animation:fadeIn 0.2s ease;}.person-panel{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(94vw,760px);max-height:88vh;display:flex;flex-direction:column;background:var(--panel-grad);border:1px solid var(--border-strong);border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,0.85);overflow:hidden;animation:modalIn 0.25s cubic-bezier(0.2,0.9,0.3,1);}.person-panel-head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--border);flex-shrink:0;}.person-panel-name{font-size:1rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0;}.person-close{width:40px;height:40px;flex-shrink:0;border-radius:50%;border:1px solid var(--chip-border);background:var(--chip-bg);color:var(--chip-fg);font-size:1.2rem;cursor:pointer;font-family:inherit;line-height:1;display:flex;align-items:center;justify-content:center;transition:all 0.15s;}.person-close:hover{color:#fff;border-color:var(--border-strong);}.person-panel-body{overflow-y:auto;padding:18px 20px 24px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}@media (max-width:599px){.person-panel{top:auto;bottom:0;left:0;right:0;transform:none;width:100%;max-height:92vh;border-radius:18px 18px 0 0;}}.person-head{display:flex;gap:18px;margin-bottom:18px;}.person-photo{width:110px;height:165px;border-radius:12px;object-fit:cover;flex-shrink:0;background:var(--surface-2);box-shadow:0 8px 24px rgba(0,0,0,0.5);}.person-photo-ph{display:flex;align-items:center;justify-content:center;font-size:0;color:var(--text-dim);background:var(--soft-card-grad);}.person-photo-ph .cast-ph-icon{width:40%;height:40%;opacity:.5;}.person-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;}.person-name{font-size:1.3rem;font-weight:800;letter-spacing:-0.4px;line-height:1.25;}.person-sub{font-size:0.82rem;color:var(--text-dim);}.person-rows{display:flex;flex-direction:column;gap:4px;margin-top:4px;}.person-row{font-size:0.78rem;color:var(--text-dim);line-height:1.5;}.person-row b{color:var(--text);font-weight:600;margin-right:6px;}.person-bio{font-size:0.86rem;color:var(--text-dim);line-height:1.65;white-space:pre-line;margin-bottom:22px;padding-top:4px;border-top:1px solid var(--border);}.person-credits-title{font-size:0.95rem;font-weight:700;margin-bottom:14px;display:flex;align-items:center;gap:8px;}.person-credits-title::before{content:"";width:3px;height:14px;border-radius:2px;background:linear-gradient(180deg,#a78bfa,#7c3aed);}@media (max-width:480px){.person-head{flex-direction:column;align-items:center;text-align:center;gap:12px;}.person-info{align-items:center;}.person-photo{width:130px;height:195px;}.person-rows{align-items:center;}}.btn-action.loading{color:var(--accent-2);border-color:rgba(167,139,250,0.45);background:rgba(167,139,250,0.12);pointer-events:none;}.btn-action.loading svg{transform-origin:50% 50%;animation:btnSpin 0.7s linear infinite;}.btn-action.loading span::after{content:"";display:inline-block;width:0;overflow:hidden;animation:btnDots 1.2s steps(4,end) infinite;}@keyframes btnDots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}@media (max-width:767px){.h-scroll .item.cw-card{width:210px;max-width:210px;}.h-scroll .item.cw-card .cw-title{font-size:0.86rem;}.h-scroll .item.cw-card .cw-watching{font-size:0.74rem;}.h-scroll .item.cw-card .cw-meta{font-size:0.7rem;}.h-scroll .item.cw-card .cw-overlay{font-size:0.72rem;}}@media (min-width:768px){.h-scroll .item.cw-card{width:300px;max-width:300px;}.h-scroll .item.cw-card .cw-title{font-size:0.92rem;}.h-scroll .item.cw-card .cw-watching{font-size:0.8rem;}}.hist-day{margin-top:28px;}.hist-day:first-child{margin-top:4px;}.hist-day-head{margin-top:0;margin-bottom:14px;}:root{--mt-ease:cubic-bezier(.22,.68,.32,1);--mt-spring:cubic-bezier(.34,1.3,.58,1);--mt-t-fast:130ms;--mt-t-base:220ms;--mt-t-slow:360ms;}@keyframes mtFadeUp{from{opacity:0;transform:translateY(14px)}}@keyframes mtFadeDown{from{opacity:0;transform:translateY(-10px)}}@keyframes mtFadeIn{from{opacity:0}to{opacity:1}}@keyframes mtPop{0%{opacity:0;transform:scale(.94)}65%{opacity:1;transform:scale(1.012)}100%{opacity:1;transform:scale(1)}}@keyframes mtShellIn{0%{opacity:0;transform:translateY(26px) scale(.94)}55%{opacity:1;transform:translateY(-4px) scale(1.006)}100%{opacity:1;transform:translateY(0) scale(1)}}@keyframes mtShellOut{0%{opacity:1;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(14px) scale(.965)}}@keyframes mtPanelIn{0%{opacity:0;transform:translate(-50%,-50%) scale(.9)}55%{opacity:1;transform:translate(-50%,-52%) scale(1.008)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}@keyframes mtPanelOut{0%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-46%) scale(.94)}}@keyframes mtSheetIn{0%{opacity:0;transform:translateY(32px) scale(.98)}60%{opacity:1;transform:translateY(-3px) scale(1.004)}}@keyframes mtSheetOut{100%{opacity:0;transform:translateY(24px) scale(.98)}}@keyframes mtBackdropIn{from{opacity:0;}}@keyframes mtBackdropOut{0%{opacity:1}100%{opacity:0;}}@keyframes mtShimmer{from{background-position:130% 0}to{background-position:-130% 0}}@keyframes mtSeasonIn{from{opacity:0;transform:translateY(-6px)}}@keyframes mtTabPill{0%{transform:scale(.92)}60%{transform:scale(1.035)}100%{transform:scale(1)}}@keyframes mtCodeGlow{0%,100%{box-shadow:0 0 0 0 rgba(139,92,246,0)}50%{box-shadow:0 0 0 3px rgba(139,92,246,.16)}}.hero{animation:mtFadeDown var(--mt-t-slow) var(--mt-ease) backwards;}.tabs{animation:mtFadeUp var(--mt-t-slow) var(--mt-ease) .1s backwards;}.stat:nth-child(2){animation-delay:.04s;}.stat:nth-child(3){animation-delay:.08s;}.stat:nth-child(4){animation-delay:.12s;}.stat:hover .stat-num{color:var(--text);}.item{animation:mtFadeUp .44s var(--mt-ease) backwards;}.h-scroll .item{animation:mtFadeUp .42s var(--mt-ease) backwards;}.item:nth-child(2){animation-delay:.045s;}.item:nth-child(3){animation-delay:.09s;}.item:nth-child(4){animation-delay:.135s;}.item:nth-child(5){animation-delay:.18s;}.item:nth-child(6){animation-delay:.225s;}.item:nth-child(7){animation-delay:.27s;}.item:nth-child(8){animation-delay:.315s;}.item:nth-child(n+9){animation-delay:.36s;}.home-section{animation:mtFadeUp .5s var(--mt-ease) backwards;}.home-section:nth-child(2){animation-delay:.05s;}.home-section:nth-child(3){animation-delay:.1s;}.home-section:nth-child(4){animation-delay:.15s;}.home-section:nth-child(n+5){animation-delay:.2s;}.platform-card{animation:mtFadeUp .44s var(--mt-ease) backwards;}.platform-card:nth-child(2){animation-delay:.06s;}.platform-card:nth-child(3){animation-delay:.12s;}.platform-card:nth-child(n+4){animation-delay:.18s;}.hist-days>.hist-day{animation:mtFadeUp .45s var(--mt-ease) backwards;}.hist-days>.hist-day:nth-child(2){animation-delay:.05s;}.hist-days>.hist-day:nth-child(3){animation-delay:.1s;}.hist-days>.hist-day:nth-child(n+4){animation-delay:.15s;}.item.clickable{transition:transform var(--mt-t-base) var(--mt-ease),border-color var(--mt-t-base),box-shadow var(--mt-t-base),background var(--mt-t-base);}.item.clickable:hover{transform:translateY(-3px);}.item.clickable:active{transform:scale(.985);transition-duration:var(--mt-t-fast);}.item:hover .poster img{transform:scale(1.045);}.platform-card{transition:transform var(--mt-t-base) var(--mt-ease),border-color var(--mt-t-base),box-shadow var(--mt-t-base);}.platform-card:hover{transform:translateY(-2px);}.platform-card:active{transform:scale(.985);transition-duration:var(--mt-t-fast);}.poster-play{transition:opacity var(--mt-t-base) var(--mt-ease),transform var(--mt-t-base) var(--mt-spring),background var(--mt-t-fast),box-shadow var(--mt-t-base);}.btn-primary,.btn-ghost,.btn-action{transition:transform var(--mt-t-fast) var(--mt-ease),background var(--mt-t-fast),border-color var(--mt-t-fast),color var(--mt-t-fast),box-shadow var(--mt-t-base),opacity var(--mt-t-fast);}.btn-primary:active,.btn-ghost:active,.btn-action:active{transform:scale(.96);}.btn-primary:hover{box-shadow:0 8px 26px rgba(139,92,246,.32);}.tab.active{animation:none;}.douban-filter-tab,.theater-filter-tab,.cw-act-btn,.wl-remove,.wl-drop,.wl-watched,.wl-unwatch,.cal-open-btn,.cal-drop-btn{transition:transform var(--mt-t-fast) var(--mt-ease),background var(--mt-t-fast),border-color var(--mt-t-fast),color var(--mt-t-fast),opacity var(--mt-t-fast);}.douban-filter-tab:active,.theater-filter-tab:active,.cw-act-btn:active,.wl-remove:active,.wl-drop:active,.wl-watched:active,.wl-unwatch:active,.cal-open-btn:active,.cal-drop-btn:active{transform:scale(.94);}.hero-avatar:hover{transform:scale(1.04);}.hero-avatar img{transition:transform .5s var(--mt-ease);}.hero-avatar:hover img{transform:scale(1.07);}.search-input{transition:border-color var(--mt-t-base),box-shadow var(--mt-t-base),background var(--mt-t-base);}.modal.open .modal-backdrop{animation:mtBackdropIn .24s var(--mt-ease);}.modal.open .modal-shell{animation:mtShellIn .34s var(--mt-spring);}.list-modal.open .list-modal-backdrop{animation:mtBackdropIn .22s var(--mt-ease);}.list-modal.open .list-modal-panel{animation:mtPanelIn .3s var(--mt-spring);}.summary-modal.open .summary-backdrop{animation:mtBackdropIn .22s var(--mt-ease);}.summary-modal.open .summary-panel{animation:mtPanelIn .3s var(--mt-spring);}.person-modal.open .person-backdrop{animation:mtBackdropIn .22s var(--mt-ease);}.person-modal.open .person-panel{animation:mtPanelIn .3s var(--mt-spring);}.confirm-modal.open .confirm-backdrop{animation:mtBackdropIn .18s var(--mt-ease);}.confirm-modal.open .confirm-panel{animation:mtPanelIn .28s var(--mt-spring);}.show-cal-modal.open .show-cal-backdrop{animation:mtBackdropIn .2s var(--mt-ease);}.show-cal-modal.open .show-cal-panel{animation:mtPanelIn .28s var(--mt-spring);}.cw-sheet.open .cw-sheet-backdrop{animation:mtBackdropIn .18s var(--mt-ease);}.cw-sheet.open .cw-sheet-panel{animation:mtSheetIn .26s var(--mt-spring);}@media (max-width:599px){.list-modal.open .list-modal-panel,.summary-modal.open .summary-panel,.person-modal.open .person-panel{animation:mtSheetIn .3s var(--mt-spring);}.list-modal.closing .list-modal-panel,.summary-modal.closing .summary-panel,.person-modal.closing .person-panel{animation:mtSheetOut .16s var(--mt-ease) forwards;}}.modal.closing,.list-modal.closing,.summary-modal.closing,.person-modal.closing,.confirm-modal.closing,.show-cal-modal.closing,.cw-sheet.closing{display:block;}.modal.closing .modal-backdrop,.list-modal.closing .list-modal-backdrop,.summary-modal.closing .summary-backdrop,.person-modal.closing .person-backdrop,.confirm-modal.closing .confirm-backdrop,.show-cal-modal.closing .show-cal-backdrop,.cw-sheet.closing .cw-sheet-backdrop{animation:mtBackdropOut .16s var(--mt-ease) forwards;}.modal.closing .modal-shell{animation:mtShellOut .17s var(--mt-ease) forwards;}.list-modal.closing .list-modal-panel,.summary-modal.closing .summary-panel,.person-modal.closing .person-panel,.confirm-modal.closing .confirm-panel,.show-cal-modal.closing .show-cal-panel{animation:mtPanelOut .16s var(--mt-ease) forwards;}.cw-sheet.closing .cw-sheet-panel{animation:mtSheetOut .16s var(--mt-ease) forwards;}.modal-close,.list-modal-close,.person-close,.show-cal-close,.summary-close{transition:transform var(--mt-t-base) var(--mt-spring),background var(--mt-t-fast),color var(--mt-t-fast);}.modal-close:hover,.list-modal-close:hover,.person-close:hover,.show-cal-close:hover,.summary-close:hover{transform:rotate(90deg) scale(1.06);}.modal-close:active,.list-modal-close:active,.person-close:active,.show-cal-close:active,.summary-close:active{transform:rotate(90deg) scale(.92);}.modal.open .modal-body .detail-hero{animation:mtFadeIn .34s var(--mt-ease) .06s backwards;}.list-modal.open .list-modal-body>*:nth-child(1),.summary-modal.open .summary-body>*:nth-child(1){animation:mtFadeUp .38s var(--mt-ease) .08s backwards;}.list-modal.open .list-modal-body>*:nth-child(2),.summary-modal.open .summary-body>*:nth-child(2){animation:mtFadeUp .38s var(--mt-ease) .13s backwards;}.list-modal.open .list-modal-body>*:nth-child(n+3),.summary-modal.open .summary-body>*:nth-child(n+3){animation:mtFadeUp .38s var(--mt-ease) .18s backwards;}.modal-body .detail-hero{animation:mtFadeIn .3s var(--mt-ease);}.modal-body .detail-body>*{animation:mtFadeUp .42s var(--mt-ease) backwards;}.modal-body .detail-body>*:nth-child(2){animation-delay:.05s;}.modal-body .detail-body>*:nth-child(3){animation-delay:.1s;}.modal-body .detail-body>*:nth-child(4){animation-delay:.15s;}.modal-body .detail-body>*:nth-child(n+5){animation-delay:.2s;}.season-item.open .season-body{animation:mtSeasonIn .26s var(--mt-ease);}.episode{transition:background var(--mt-t-fast);}.episode.clickable:active{transform:scale(.997);}.cw-card:hover .cw-poster img{transform:scale(1.04);}.toast.toast-in .toast-icon{animation:mtPop .42s var(--mt-spring);}.login-card{animation:mtPop .5s var(--mt-spring);}.steps .step:nth-child(1){animation:mtFadeUp .4s var(--mt-ease) backwards;}.steps .step:nth-child(2){animation:mtFadeUp .4s var(--mt-ease) .06s backwards;}.device-flow>.step{animation:mtFadeUp .4s var(--mt-ease) .14s backwards;}.log-row{animation:mtFadeIn .26s var(--mt-ease);}.platform-card-poster-ph{background:linear-gradient(100deg,#c9cdd5 32%,#e9ecf1 50%,#c9cdd5 68%);background-size:230% 100%;animation:mtShimmer 1.6s linear infinite;}*{scrollbar-width:thin;scrollbar-color:var(--scrollbar,rgba(255,255,255,0.12)) transparent;}*::-webkit-scrollbar{width:6px;height:6px;}*::-webkit-scrollbar-track{background:transparent;}*::-webkit-scrollbar-thumb{background:var(--scrollbar,rgba(255,255,255,0.14));border-radius:99px;}*::-webkit-scrollbar-thumb:hover{background:rgba(167,139,250,0.45);}::selection{background:rgba(167,139,250,0.35);color:#fff;}html[data-theme="light"]::selection{background:rgba(139,92,246,0.28);color:#1a1a2e;}:focus-visible{outline:2px solid rgba(167,139,250,0.7);outline-offset:2px;}button:focus:not(:focus-visible),a:focus:not(:focus-visible){outline:none;}.top-sticky::after{content:"";position:absolute;left:8%;right:8%;bottom:0;height:1px;background:linear-gradient(90deg,transparent,rgba(167,139,250,0.35),transparent);pointer-events:none;opacity:0.85;}.hero-name{letter-spacing:-0.3px;}.stat:hover{transform:translateY(-2px);border-color:rgba(167,139,250,0.28);box-shadow:0 10px 28px rgba(0,0,0,0.28),0 0 0 1px rgba(167,139,250,0.08);}html[data-theme="light"] .stat:hover{box-shadow:0 8px 20px rgba(0,0,0,0.06),0 0 0 1px rgba(139,92,246,0.12);}.stat:hover .stat-icon{transform:scale(1.06);}@media (min-width:900px){.tabs{left:0;right:auto;top:0;bottom:0;flex-direction:column;justify-content:flex-start;align-items:stretch;border-top:none;}.tab{flex:0 0 auto;gap:6px;}.tab.active{background:transparent;box-shadow:none;}.container{padding-right:28px;padding-bottom:40px;max-width:1200px;margin-left:0;margin-right:auto;}.top-sticky{margin-left:0;margin-right:0;}}@media (min-width:1200px){.container{padding-right:36px;max-width:1320px;}}.tabs{gap:2px;}.tab{position:relative;}.tab.active{box-shadow:none;}.home-section-title::before,.d-section-title::before,.trending-head::before,.sum-h3::before,.person-credits-title::before{box-shadow:0 0 10px rgba(167,139,250,0.45);}.home-section-title::before{background:linear-gradient(180deg,#c4b5fd,#7c3aed);}.h-scroll .item .poster,.grid .item .poster{box-shadow:0 4px 16px rgba(0,0,0,0.45),inset 0 0 0 1px rgba(255,255,255,0.06);}html[data-theme="light"] .h-scroll .item .poster,html[data-theme="light"] .grid .item .poster{box-shadow:0 4px 14px rgba(0,0,0,0.08),inset 0 0 0 1px rgba(0,0,0,0.04);}.poster img{transition:transform .55s var(--mt-ease),filter .35s ease;}.item:hover .poster img{filter:brightness(1.04) saturate(1.06);}.bar-fill,.cw-bar-fill{position:relative;overflow:hidden;}.bar-fill::after,.cw-bar-fill::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.35),transparent);transform:translateX(-100%);}@keyframes mtBarShine{0%,60%{transform:translateX(-100%)}100%{transform:translateX(120%)}}.platform-card::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(135deg,rgba(255,255,255,0.08) 0%,transparent 42%,transparent 100%);opacity:0.9;}.platform-card:hover{box-shadow:0 16px 36px var(--platform-shadow-hover,rgba(0,0,0,0.55)),0 0 0 1px rgba(167,139,250,0.2),inset 0 1px 0 var(--hover-bg-strong,rgba(255,255,255,0.08));}.empty{position:relative;}.empty p{opacity:0.9;}.empty::before{content:none;display:none;}.spinner{border-color:rgba(167,139,250,0.12);border-top-color:#a78bfa;box-shadow:0 0 12px rgba(167,139,250,0.2);}.pane-loading{min-height:80px;display:flex;align-items:center;justify-content:center;}.btn-action:hover{box-shadow:0 4px 16px rgba(167,139,250,0.16);}.btn-primary{position:relative;overflow:hidden;}.btn-primary::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,rgba(255,255,255,0.18) 50%,transparent 70%);transform:translateX(-120%);transition:transform .5s ease;}.btn-primary:hover::after{transform:translateX(120%);}.search-input:focus{border-color:rgba(124,58,237,0.5);box-shadow:0 0 0 2px rgba(124,58,237,0.16);}.d-action-bar{transition:box-shadow var(--mt-t-base),border-color var(--mt-t-base);}.d-action-bar:hover{border-color:rgba(167,139,250,0.28);box-shadow:var(--pill-shadow),0 0 0 1px rgba(167,139,250,0.1);}.sc-day.sc-has{transition:transform var(--mt-t-fast) var(--mt-ease),background var(--mt-t-fast),border-color var(--mt-t-fast);}.sc-day.sc-has:active{transform:scale(0.92);}.app-version{letter-spacing:0.4px;transition:opacity 0.2s;}.app-version:hover{opacity:1;}.updated-at{position:relative;padding-left:10px;}.updated-at:not(:empty)::before{content:"";position:absolute;left:0;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 0 rgba(74,222,128,0.45);animation:mtLiveDot 2.2s ease-out infinite;}@keyframes mtLiveDot{0%{box-shadow:0 0 0 0 rgba(74,222,128,0.5)}70%{box-shadow:0 0 0 6px rgba(74,222,128,0)}100%{box-shadow:0 0 0 0 rgba(74,222,128,0)}}.cw-poster{transition:box-shadow var(--mt-t-base) var(--mt-ease),transform var(--mt-t-base);}.cw-card:hover .cw-poster{box-shadow:0 10px 28px rgba(0,0,0,0.55),0 0 0 1px rgba(167,139,250,0.2);}.cw-poster img{transition:transform .5s var(--mt-ease);}.code-box{letter-spacing:0.12em;}.list-modal-head,.summary-head,.person-panel-head{position:relative;}.list-modal-head::after,.summary-head::after,.person-panel-head::after{content:"";position:absolute;left:12%;right:12%;bottom:0;height:1px;background:linear-gradient(90deg,transparent,rgba(167,139,250,0.25),transparent);pointer-events:none;}.tab-pill{position:absolute;top:0;left:0;width:0;height:0;border-radius:14px;background:var(--brand-grad,linear-gradient(135deg,#7c3aed,#a78bfa));box-shadow:0 6px 18px var(--accent-glow,rgba(167,139,250,.28));transition:transform .24s cubic-bezier(.4,0,.2,1),width .24s cubic-bezier(.4,0,.2,1),opacity .16s ease;opacity:0;pointer-events:none;z-index:0;will-change:transform,width;}.tab-pill.is-ready{opacity:1;}.tab{position:relative;z-index:1;background:transparent;}.tab.active{background:transparent;color:var(--tab-active-fg,#fff);}.tab.active svg{transform:translateY(-1px);opacity:1;stroke-width:2.4;}.tab.active span{font-weight:700;}.tab svg{transition:transform .28s var(--mt-spring,cubic-bezier(.34,1.3,.58,1)),opacity .2s ease,stroke-width .2s ease;}.tab span{transition:font-weight .2s ease,opacity .2s ease;}@keyframes mtPaneOutLeft{from{opacity:1;transform:translateX(0)}to{opacity:0;transform:translateX(-8px)}}@keyframes mtPaneOutRight{to{opacity:0;transform:translateX(8px)}}.pane.active.pane-out-left{animation:mtPaneOutLeft .08s ease-in both;}.pane.active.pane-out-right{animation:mtPaneOutRight .08s ease-in both;}@keyframes mtPaneInLeft{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:translateX(0)}}@keyframes mtPaneInRight{from{opacity:0;transform:translateX(-12px)}}.pane.active.pane-in-left{animation:mtPaneInLeft .18s ease-out both;}.pane.active.pane-in-right{animation:mtPaneInRight .18s ease-out both;}.pane.active.pane-in-fade{animation:mtPaneInFade .16s ease-out both;}@media (prefers-reduced-motion:reduce){.tab-pill{transition:none;}.pane.active.pane-out-left,.pane.active.pane-out-right,.pane.active.pane-in-left,.pane.active.pane-in-right,.pane.active.pane-in-fade{animation:none;}}@keyframes mtTabTap{0%{transform:scale(1)}40%{transform:scale(.94)}}.tab.tab-tap{animation:mtTabTap .28s var(--mt-spring,cubic-bezier(.34,1.3,.58,1));}.tab.active.tab-tap{animation:mtTabTap .28s var(--mt-spring,cubic-bezier(.34,1.3,.58,1)),mtTabPill .32s var(--mt-ease,cubic-bezier(.22,.68,.32,1));}html{transition:background-color .35s ease,color .25s ease;}body{transition:background-color .35s ease,color .25s ease;}body::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;background:radial-gradient(ellipse 80% 50% at 50% -10%,rgba(124,58,237,0.14),transparent 55%),radial-gradient(ellipse 60% 40% at 100% 20%,rgba(56,97,190,0.08),transparent 50%),radial-gradient(ellipse 50% 35% at 0% 80%,rgba(167,139,250,0.06),transparent 45%);opacity:1;}html[data-theme="light"] body::before{background:radial-gradient(ellipse 80% 50% at 50% -8%,rgba(139,92,246,0.1),transparent 55%),radial-gradient(ellipse 55% 40% at 100% 30%,rgba(99,102,241,0.06),transparent 50%),radial-gradient(ellipse 50% 35% at 0% 85%,rgba(167,139,250,0.05),transparent 45%);}.container{position:relative;z-index:1;}.modal{z-index:220;}.list-modal,.summary-modal,.cw-sheet{z-index:230;}.show-cal-modal{z-index:240;}.person-modal{z-index:250;}.confirm-modal{z-index:260;}#toast-container{z-index:99999;}.hero-name{background:var(--name-grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 2px 12px rgba(167,139,250,0.15));}.hero-avatar{transition:transform var(--mt-t-base) var(--mt-spring),box-shadow var(--mt-t-base) var(--mt-ease);}.hero-avatar:hover{box-shadow:0 0 0 3px rgba(167,139,250,0.55),0 10px 28px rgba(124,58,237,0.35);}@keyframes mtNumPulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.08)}}.stat:nth-child(2) .stat-num{animation-delay:.4s;}.stat:nth-child(3) .stat-num{animation-delay:.8s;}.stat:nth-child(4) .stat-num{animation-delay:1.2s;}@keyframes mtPosterShine{0%{transform:translateX(-120%) skewX(-12deg)}100%{transform:translateX(220%) skewX(-12deg)}}.poster,.cw-poster{position:relative;overflow:hidden;}.poster::after,.cw-poster::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,0.14) 50%,transparent 60%);transform:translateX(-120%) skewX(-12deg);pointer-events:none;opacity:0;z-index:2;}.item:hover .poster::after,.cw-card:hover .cw-poster::after{opacity:1;animation:mtPosterShine .7s ease;}.item:hover .poster,.cw-card:hover .cw-poster{transform:translateY(-3px) scale(1.02);box-shadow:0 14px 36px rgba(0,0,0,0.55),0 0 0 1px rgba(167,139,250,0.22);}html[data-theme="light"] .item:hover .poster,html[data-theme="light"] .cw-card:hover .cw-poster{box-shadow:0 12px 28px rgba(0,0,0,0.12),0 0 0 1px rgba(139,92,246,0.2);}.poster,.cw-poster{transition:transform var(--mt-t-base) var(--mt-ease),box-shadow var(--mt-t-base) var(--mt-ease);}.bar-fill,.cw-bar-fill{box-shadow:0 0 8px rgba(167,139,250,0.55);}@keyframes mtBadgeIn{from{opacity:0;transform:translateY(6px) scale(.92)}}.detail-ext-ratings .ext-rating{animation:mtBadgeIn .38s var(--mt-spring) backwards;}.detail-ext-ratings .ext-rating:nth-child(2){animation-delay:.05s;}.detail-ext-ratings .ext-rating:nth-child(3){animation-delay:.1s;}.detail-ext-ratings .ext-rating:nth-child(4){animation-delay:.15s;}.detail-ext-ratings .ext-rating:nth-child(5){animation-delay:.2s;}.detail-ext-ratings .ext-rating:nth-child(n+6){animation-delay:.25s;}.ext-rating{transition:transform var(--mt-t-fast) var(--mt-spring),box-shadow var(--mt-t-base),filter var(--mt-t-fast);}.ext-rating:hover{transform:translateY(-2px) scale(1.04);filter:brightness(1.08);}@keyframes mtBarGlow{0%,100%{box-shadow:0 0 8px rgba(167,139,250,0.35);opacity:1}50%{box-shadow:0 0 14px rgba(167,139,250,0.7);opacity:.9}}.home-section-title::before,.d-section-title::before,.trending-head::before,.sum-h3::before,.person-credits-title::before{animation:mtBarGlow 2.8s ease-in-out infinite;}.platform-card{position:relative;isolation:isolate;}.platform-card:hover{border-color:rgba(167,139,250,0.35);}@keyframes mtBtnGlow{0%,100%{box-shadow:0 6px 22px rgba(139,92,246,0.28)}50%{box-shadow:0 8px 28px rgba(139,92,246,0.42)}}.btn-primary{animation:mtBtnGlow 3.2s ease-in-out infinite;}.d-act{transition:transform var(--mt-t-fast) var(--mt-spring),background var(--mt-t-fast),color var(--mt-t-fast),box-shadow var(--mt-t-base);}.d-act:hover{box-shadow:0 0 0 4px rgba(167,139,250,0.12);}.d-act-watched.active{animation:mtPop .45s var(--mt-spring);}.toast.toast-in{animation:mtPop .4s var(--mt-spring);}@keyframes mtShimmerStrong{0%{background-position:140% 0}100%{background-position:-140% 0}}.sk{position:relative;overflow:hidden;border-radius:8px;background:var(--sk-base,rgba(255,255,255,.055));}.sk::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 20%,var(--sk-hi,rgba(167,139,250,.14)) 50%,transparent 80%);background-size:240% 100%;animation:mtSkSweep 1.5s linear infinite;}.sk-poster{border-radius:12px;aspect-ratio:2/3;}.sk-line{height:11px;border-radius:6px;}.sk-line.w40{width:40%;}.sk-line.w60{width:60%;}.sk-line.w80{width:80%;}.sk-pill{height:22px;width:64px;border-radius:11px;}.sk-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}.sk-card{display:flex;flex-direction:column;gap:8px;}.sk-card .sk-line+.sk-line{margin-top:6px;}.sk-detail{display:flex;flex-direction:column;gap:14px;padding:4px 0;}.sk-detail-hero{height:180px;border-radius:14px;}.sk-detail-row{display:flex;gap:12px;align-items:flex-start;}.sk-detail-poster{width:96px;flex:0 0 96px;border-radius:12px;aspect-ratio:2/3;}.sk-detail-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px;padding-top:4px;}.sk-sum{display:flex;flex-direction:column;gap:14px;padding:2px 0 6px;}.sk-sum-nav{display:flex;justify-content:center;padding:2px 0;}.sk-sum-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;}.sk-sum-stat{display:flex;flex-direction:column;align-items:center;gap:8px;padding:13px 6px;border-radius:12px;background:var(--surface-2,rgba(255,255,255,.03));}.sk-sum-block{display:flex;flex-direction:column;gap:10px;}.sk-sum-heat{height:46px;border-radius:10px;}.sk-sum-row{display:flex;align-items:center;gap:10px;}.sk-sum-rank{width:18px;height:18px;flex:0 0 18px;border-radius:6px;}.sk-sum-row-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px;}.sum-loading{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding:7px 12px;border-radius:10px;font-size:.76rem;color:var(--text-mute,#71717a);background:var(--surface-2,rgba(255,255,255,.04));border:1px solid var(--border,rgba(255,255,255,.07));}.sum-loading::before{content:"";width:12px;height:12px;flex:0 0 12px;border-radius:50%;border:2px solid var(--border-strong,rgba(255,255,255,.22));border-top-color:var(--accent,#a78bfa);animation:spin .7s linear infinite;}.loading-note{margin-top:12px;font-size:.78rem;color:var(--text-mute,#71717a);letter-spacing:.02em;}.loading-note::after{content:"";display:inline-block;width:0;overflow:hidden;animation:mtLoadingDots 1.3s steps(4,end) infinite;}@supports ((-webkit-mask:radial-gradient(#000,#000)) or (mask:radial-gradient(#000,#000))){.spinner{border:0;background:conic-gradient(from 0deg,rgba(167,139,250,0) 0deg,rgba(167,139,250,.15) 60deg,#a78bfa 300deg,#c4b5fd 355deg,rgba(196,181,253,0) 360deg);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.5px));mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.5px));animation:spin .85s linear infinite;box-shadow:none}}.pane-loading.has-sk .spinner,.modal-loading.has-sk .spinner{display:none;}.modal-loading,.pane-loading{text-align:center;}.modal-loading:not(.has-sk),.pane-loading:not(.has-sk){display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;}@media (prefers-reduced-motion:reduce){.sk::after{animation:none;}.loading-note::after{animation:none;content:"...";}.spinner{animation-duration:1.6s;}}.poster-ph,.cw-poster .poster-ph,.platform-card-poster-ph,.pane-loading .spinner{background-image:linear-gradient(100deg,rgba(255,255,255,0.03) 30%,rgba(167,139,250,0.12) 50%,rgba(255,255,255,0.03) 70%);background-size:220% 100%;}.poster-ph,.cw-poster .poster-ph,.platform-card-poster-ph{animation:mtShimmerStrong 1.5s linear infinite;}.season-item{transition:border-color var(--mt-t-base),box-shadow var(--mt-t-base);}.episode.clickable{position:relative;}.episode.clickable::before{content:"";position:absolute;left:0;top:12%;bottom:12%;width:2px;border-radius:2px;background:transparent;transition:background var(--mt-t-fast),box-shadow var(--mt-t-fast);}.episode.clickable:hover::before{background:linear-gradient(180deg,#a78bfa,#7c3aed);box-shadow:0 0 8px rgba(167,139,250,0.5);}.code-box{animation:mtCodeGlow 2.4s var(--mt-ease) infinite;}.load-more{transition:transform var(--mt-t-fast) var(--mt-ease),border-color var(--mt-t-base),box-shadow var(--mt-t-base),color var(--mt-t-base),background var(--mt-t-base);}.load-more:hover:not(:disabled){transform:translateY(-1px);}.load-more:active:not(:disabled){transform:scale(.97);}.empty{animation:mtFadeUp .5s var(--mt-ease);}@keyframes mtLiveDot{0%{box-shadow:0 0 0 0 rgba(74,222,128,0.55)}70%{box-shadow:0 0 0 7px rgba(74,222,128,0)}}.cw-info{transition:opacity var(--mt-t-base);}.cw-card:hover .cw-title{color:var(--accent-2);}.grid .item:hover .name{color:var(--accent-2);}.search-input:focus{box-shadow:0 0 0 2px rgba(124,58,237,0.16);}@keyframes mtCalPulse{0%,100%{box-shadow:0 0 0 0 rgba(125,157,212,0.45)}50%{box-shadow:0 0 0 6px rgba(125,157,212,0)}}.sc-day.sc-today-day{animation:mtCalPulse 2.4s ease-out infinite;}@keyframes mtSplashFloat{0%,100%{transform:translateY(0);opacity:.6}50%{transform:translateY(-6px);opacity:1}}html[data-theme="light"] .season-item{background:#fff;border-color:rgba(0,0,0,0.1);box-shadow:0 1px 3px rgba(0,0,0,0.04);}html[data-theme="light"] .season-item.open{border-color:rgba(124,58,237,0.35);box-shadow:0 4px 16px rgba(124,58,237,0.08),0 1px 3px rgba(0,0,0,0.04);}html[data-theme="light"] .season-head:hover{background:#f4f4f5;}html[data-theme="light"] .season-title{color:#18181b;}html[data-theme="light"] .season-meta,html[data-theme="light"] .chev{color:#52525b;}html[data-theme="light"] .season-body{background:#f4f4f5;border-top-color:rgba(0,0,0,0.08);}html[data-theme="light"] .episode{border-bottom-color:rgba(0,0,0,0.07);background:transparent;}html[data-theme="light"] .episode.clickable:hover{background:#ebebed;}html[data-theme="light"] .episode.clickable:active{background:#e4e4e7;}html[data-theme="light"] .ep-num{color:#3f3f46;}html[data-theme="light"] .ep-title{color:#18181b;}html[data-theme="light"] .episode.watched .ep-title{color:#71717a;}html[data-theme="light"] .episode.clickable:hover .ep-title,html[data-theme="light"] .episode.watched.clickable:hover .ep-title{color:#6d28d9;}html[data-theme="light"] .ep-meta,html[data-theme="light"] .ep-overview{color:#3f3f46;}html[data-theme="light"] .ep-vote{background:rgba(124,58,237,0.12);color:#5b21b6;border:1px solid rgba(124,58,237,0.22);}html[data-theme="light"] .ep-still-wrap{background:#e4e4e7;box-shadow:0 1px 4px rgba(0,0,0,0.06);}html[data-theme="light"] .ep-still-ph{color:#71717a;background:linear-gradient(135deg,#f4f4f5,#e4e4e7);}html[data-theme="light"] .ep-still-badge{background:#059669;color:#fff;}html[data-theme="light"] .ep-play-btn{background:rgba(124,58,237,0.1);border-color:rgba(124,58,237,0.35);color:#6d28d9;}html[data-theme="light"] .ep-play-btn:hover{background:rgba(124,58,237,0.18);color:#5b21b6;}html[data-theme="light"] .ep-status.watched{color:#047857;}html[data-theme="light"] .ep-status.unwatched,html[data-theme="light"] button.ep-status.unwatched{color:#52525b;}html[data-theme="light"] button.ep-status.unwatched:hover{color:#6d28d9;}html[data-theme="light"] .ep-empty{color:#52525b;}html[data-theme="light"] .detail-overview,html[data-theme="light"] .detail-genres,html[data-theme="light"] .detail-meta,html[data-theme="light"] .detail-tagline{color:#3f3f46;}html[data-theme="light"] .detail-title{color:#18181b;}html[data-theme="light"] .d-status{background:#f7f7f8;border-color:rgba(0,0,0,0.1);}html[data-theme="light"] .d-status-title{color:#18181b;}html[data-theme="light"] .d-status-sub{color:#52525b;}html[data-theme="light"] .d-section-title{color:#18181b;}html[data-theme="light"] .cast-name{color:#18181b;}html[data-theme="light"] .cast-role{color:#52525b;}.cw-foot{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:8px;background:linear-gradient(180deg,transparent,rgba(0,0,0,0.72) 55%,rgba(0,0,0,0.88));pointer-events:none;}.cw-foot-left{flex-shrink:0;font-size:0.68rem;font-weight:700;color:#fff;background:rgba(0,0,0,0.55);border:1px solid rgba(255,255,255,0.12);padding:2px 7px;border-radius:6px;line-height:1.3;}.cw-foot-right{flex:1;min-width:0;margin-left:auto;text-align:right;font-size:0.68rem;font-weight:600;color:rgba(255,255,255,0.92);text-shadow:0 1px 3px rgba(0,0,0,0.65);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.cw-foot-right.is-new{flex:0 0 auto;background:linear-gradient(135deg,#ef4444,#f97316);color:#fff;padding:2px 8px;border-radius:6px;font-weight:800;letter-spacing:0.5px;text-shadow:none;}
.cw-foot-right.is-badge{flex:0 0 auto;background:rgba(0,0,0,0.62);border:1px solid rgba(255,255,255,0.16);color:#fff;padding:2px 8px;border-radius:6px;font-weight:700;text-shadow:none;}
.cw-foot-right.is-final{flex:0 0 auto;background:linear-gradient(135deg,#ef4444,#f97316);color:#fff;padding:2px 8px;border-radius:6px;font-weight:800;letter-spacing:0.5px;text-shadow:none;}
.cw-watching{font-size:0.72rem;font-weight:500;line-height:1.35;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}html[data-theme="light"] .cw-watching{color:#3f3f46;}:root{--glass-bg:rgba(24,24,30,0.94);--glass-bg-strong:rgba(255,255,255,0.14);--glass-bg-soft:rgba(255,255,255,0.06);--glass-border:rgba(255,255,255,0.25);--glass-border-soft:rgba(255,255,255,0.12);--glass-highlight:rgba(255,255,255,0.4);--glass-shadow:0 8px 32px rgba(0,0,0,0.25),inset 0 1px 0 rgba(255,255,255,0.2);--glass-shadow-sm:0 4px 16px rgba(0,0,0,0.15),inset 0 1px 0 rgba(255,255,255,0.12);--glass-blur:blur(12px) saturate(165%);--glass-radius:24px;--glass-radius-sm:18px;--dock-bg:rgba(15,15,21,0.95);--sheet-glass:rgba(25,25,32,0.97);--card-glass:rgba(255,255,255,0.08);}html[data-theme="light"]{--glass-bg:rgba(255,255,255,0.94);--glass-bg-strong:rgba(255,255,255,0.75);--glass-bg-soft:rgba(255,255,255,0.45);--glass-border:rgba(255,255,255,0.85);--glass-border-soft:rgba(0,0,0,0.08);--glass-highlight:rgba(255,255,255,1);--glass-shadow:0 12px 40px rgba(0,0,0,0.1),inset 0 1px 0 rgba(255,255,255,1),inset 0 -1px 0 rgba(0,0,0,0.05);--glass-shadow-sm:0 6px 20px rgba(0,0,0,0.08),inset 0 1px 0 rgba(255,255,255,0.9);--glass-blur:blur(12px) saturate(165%);--dock-bg:rgba(255,255,255,0.92);--sheet-glass:rgba(255,255,255,0.96);--card-glass:rgba(255,255,255,0.55);}body{background:radial-gradient(ellipse 90% 55% at 50% -15%,rgba(124,58,237,0.16),transparent 58%),radial-gradient(ellipse 55% 40% at 100% 10%,rgba(56,97,190,0.1),transparent 50%),radial-gradient(ellipse 50% 35% at 0% 70%,rgba(167,139,250,0.07),transparent 48%),var(--bg-solid);background-attachment:fixed;}html[data-theme="light"] body{background:radial-gradient(ellipse 90% 55% at 50% -12%,rgba(139,92,246,0.12),transparent 58%),radial-gradient(ellipse 55% 40% at 100% 15%,rgba(99,102,241,0.07),transparent 50%),radial-gradient(ellipse 50% 35% at 0% 80%,rgba(167,139,250,0.06),transparent 48%),var(--bg-solid);}.top-sticky{background:var(--glass-bg);}.tabs{left:10px;right:10px;bottom:calc(8px + env(safe-area-inset-bottom,0px));width:auto;padding:6px;border-radius:22px;}html[data-theme="light"] .tabs{box-shadow:0 10px 28px rgba(0,0,0,0.1),0 1px 0 rgba(255,255,255,0.9) inset;}.container{padding-bottom:calc(86px + env(safe-area-inset-bottom,0px));}@media (min-width:900px){.tabs{left:0;right:auto;top:0;bottom:0;border-radius:0 20px 20px 0;border:none;border-right:1px solid var(--glass-border-soft);box-shadow:10px 0 32px rgba(0,0,0,0.25);}.container{padding-right:28px;padding-bottom:40px;}}@media (min-width:1200px){.container{padding-right:36px;}}.search-input,input.search-input{background:var(--glass-bg-soft);border-radius:14px;box-shadow:0 1px 0 var(--glass-highlight) inset;transition:border-color .2s ease,box-shadow .2s ease;}.search-input:focus,input.search-input:focus{outline:none;}.search-bar,.search-row,#search-pane .search-bar{overflow:visible;padding:2px;margin-left:-2px;margin-right:-2px;}html[data-theme="light"] .search-input:focus,
html[data-theme="light"] input.search-input:focus{border-color:rgba(109,40,217,0.55);box-shadow:0 0 0 2px rgba(109,40,217,0.14);background:rgba(255,255,255,0.98);}.cw-card,.item,.platform-card,.stat{background:var(--card-glass);border:1px solid var(--glass-border-soft);border-radius:var(--glass-radius-sm);box-shadow:var(--glass-shadow-sm);transition:transform .22s cubic-bezier(.22,.68,.32,1),box-shadow .22s ease,border-color .2s ease;}.cw-card:hover,.item:hover,.platform-card:hover{border-color:var(--glass-border);box-shadow:var(--glass-shadow);transform:translateY(-2px);}.poster,.cw-poster{border-radius:14px;overflow:hidden;}.btn-action{background:var(--glass-bg-soft);border:1px solid var(--glass-border-soft);border-radius:12px;box-shadow:0 1px 0 var(--glass-highlight) inset;transition:transform .15s ease,background .15s ease;}.btn-action:active{transform:scale(.96);}.hero-avatar{box-shadow:0 0 0 2px rgba(167,139,250,0.35),0 8px 22px rgba(124,58,237,0.22);}.modal-shell,.list-modal-panel,.summary-panel,.person-panel,.confirm-panel,.show-cal-panel{background:var(--sheet-glass);border:1px solid var(--glass-border);border-radius:var(--glass-radius);box-shadow:0 28px 80px rgba(0,0,0,0.5),0 1px 0 var(--glass-highlight) inset;}.login-card{background:var(--sheet-glass);border:1px solid var(--glass-border);border-radius:26px;box-shadow:var(--glass-shadow);}.btn-primary,button.btn-primary{border:1px solid rgba(255,255,255,0.16);}.chip,.d-act,.ext-rating{background:var(--glass-bg-soft);border:1px solid var(--glass-border-soft);box-shadow:0 1px 0 rgba(255,255,255,0.06) inset;}.toast{background:var(--toast-bg);color:var(--toast-text);}html[data-theme="light"] .toast{background:rgba(24,24,27,.94);color:#fff;border-color:rgba(0,0,0,.08);box-shadow:0 12px 28px rgba(0,0,0,.16);}.season-item{background:var(--card-glass);border:1px solid var(--glass-border-soft);border-radius:14px;}.season-item.open{border-color:rgba(167,139,250,0.32);box-shadow:0 8px 24px rgba(124,58,237,0.1);}.load-more{background:var(--glass-bg-soft);border:1px solid var(--glass-border-soft);border-radius:14px;}.code-box{background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:16px;}html[data-theme="light"] .cw-card,html[data-theme="light"] .item,html[data-theme="light"] .platform-card,html[data-theme="light"] .stat{background:var(--card-glass);}html[data-theme="light"]{--text:#18181b;--text-dim:#3f3f46;--text-mute:#52525b;--border:rgba(0,0,0,.1);--border-strong:rgba(0,0,0,.16);--toast-bg:rgba(24,24,27,.94);--toast-text:#fff;}html[data-theme="light"] .name,html[data-theme="light"] .cw-title{color:#18181b;}html[data-theme="light"] .meta,html[data-theme="light"] .overview,html[data-theme="light"] .cw-watching,html[data-theme="light"] .updated-at,html[data-theme="light"] .loading-note,html[data-theme="light"] .empty,html[data-theme="light"] .home-section-title,html[data-theme="light"] .d-section-title{color:#3f3f46;}html[data-theme="light"] .meta.dim{color:#52525b;}html[data-theme="light"] .btn-action{color:#18181b;background:rgba(0,0,0,.04);border-color:rgba(0,0,0,.1);}html[data-theme="light"] .search-input,html[data-theme="light"] input.search-input{color:#18181b;background:rgba(0,0,0,.04);border-color:rgba(0,0,0,.12);}html[data-theme="light"] .search-input::placeholder{color:#71717a;}html[data-theme="light"] .tab{color:#3f3f46;}html[data-theme="light"] .tab svg{opacity:1;color:#3f3f46;stroke:#3f3f46;}html[data-theme="light"] .tab span{color:#3f3f46;opacity:1;}html[data-theme="light"] .tab.active,html[data-theme="light"] .tab.active span,html[data-theme="light"] .tab.active svg{color:var(--tab-active-fg,#fff);stroke:var(--tab-active-fg,#fff);opacity:1;}html[data-theme="light"] .load-more{color:#18181b;background:rgba(0,0,0,.04);border-color:rgba(0,0,0,.12);}html[data-theme="light"] .chip,html[data-theme="light"] .d-act{color:#3f3f46;background:rgba(0,0,0,.04);border-color:rgba(0,0,0,.1);}html[data-theme="light"] .cw-card,html[data-theme="light"] .item,html[data-theme="light"] .platform-card,html[data-theme="light"] .stat,html[data-theme="light"] .season-item{background:rgba(255,255,255,.94);border-color:rgba(0,0,0,.08);color:#18181b;}html[data-theme="light"] .detail-overview,html[data-theme="light"] .detail-meta,html[data-theme="light"] .detail-genres,html[data-theme="light"] .person-bio{color:#3f3f46;}html[data-theme="light"] .tabs .tab,html[data-theme="light"] .tabs .tab span{color:#27272a;opacity:1;}html[data-theme="light"] .tabs .tab svg{opacity:1;color:#27272a;stroke:#27272a;}html[data-theme="light"] .tabs .tab.active,html[data-theme="light"] .tabs .tab.active span,html[data-theme="light"] .tabs .tab.active svg{color:var(--tab-active-fg,#fff);stroke:var(--tab-active-fg,#fff);opacity:1;}@media (max-width:767px){.item:not(.h-scroll .item){padding:14px 16px;}.grid .item{padding:14px 16px;}}@media (min-width:768px){.grid .item .info,.cw-modal-grid .item .info,.list-modal .item .info,.list-modal-panel .item .info{padding:12px 14px 14px;}}.h-scroll .item .info{padding:10px 8px 8px;}.cw-card .cw-info,.cw-info{padding-left:12px;padding-right:12px;}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms;animation-delay:0ms;animation-iteration-count:1;transition-duration:.01ms;scroll-behavior:auto;}}:root{--r-sm:10px;--r-md:12px;--r-lg:16px;--r-xl:20px;--r-full:999px;--poster-sm:72px;--poster-sm-h:108px;--poster-md:140px;--poster-md-h:210px;--poster-lg:170px;--poster-lg-h:255px;--poster-xl:200px;--poster-xl-h:300px;--poster-card-w:var(--poster-md);--poster-list-w:var(--poster-sm);--poster-list-h:var(--poster-sm-h);--poster-radius:12px;--ease:cubic-bezier(.22,.68,.32,1);--t:220ms;--t-fast:140ms;--lift:translateY(-2px);--press:scale(.97);--line:1px solid rgba(255,255,255,.1);--line-strong:1px solid rgba(255,255,255,.16);--e1:0 1px 2px rgba(0,0,0,.18),0 4px 14px rgba(0,0,0,.12);--e2:0 4px 16px rgba(0,0,0,.22),0 1px 0 rgba(255,255,255,.04) inset;--e3:0 12px 40px rgba(0,0,0,.45),0 1px 0 rgba(255,255,255,.05) inset;--e-poster:0 4px 14px rgba(0,0,0,.35);--e-hover:0 8px 24px rgba(0,0,0,.28),0 0 0 1px rgba(167,139,250,.18);}@media (min-width:768px){:root{--poster-card-w:var(--poster-lg);--poster-list-w:80px;--poster-list-h:120px;}}@media (min-width:1024px){:root{--poster-card-w:180px;--poster-list-w:88px;--poster-list-h:132px;}}@media (min-width:1400px){:root{--poster-card-w:var(--poster-xl);--poster-list-w:96px;--poster-list-h:144px;}}html[data-theme="light"]{--line:1px solid rgba(0,0,0,.08);--line-strong:1px solid rgba(0,0,0,.12);--e1:0 1px 2px rgba(0,0,0,.04),0 4px 12px rgba(0,0,0,.05);--e2:0 4px 16px rgba(0,0,0,.07),0 1px 0 rgba(255,255,255,.8) inset;--e3:0 16px 48px rgba(0,0,0,.14),0 1px 0 rgba(255,255,255,.9) inset;--e-poster:0 3px 12px rgba(0,0,0,.1);--e-hover:0 8px 22px rgba(0,0,0,.1),0 0 0 1px rgba(139,92,246,.16);}.btn-primary,.btn-primary::after,.code-box{animation:none;}.btn-primary::after,.poster::after,.cw-poster::after{display:none;}.home-section-title::before,.d-section-title::before,.sum-h3::before,.person-credits-title::before,.trending-head::before{animation:none;box-shadow:none;}.bar-fill::after,.cw-bar-fill::after{animation:none;}.item,.cw-card,.platform-card,.stat,.season-item,.poster,.cw-poster,
.btn-action,.btn-ghost,.btn-primary,button.btn-primary,.load-more,.chip,
.douban-filter-tab,.theater-filter-tab,.sum-period-btn,.confirm-btn,
.cal-open-btn,.cal-drop-btn,.cw-act-btn,.d-act,.ep-play-btn,
.wl-remove,.wl-drop,.wl-watched,.wl-unwatch,.modal-close,.list-modal-close,
.person-close,.show-cal-close,.summary-close,.tab,.hero-avatar,
.search-input,input.search-input,.trending-head,.trending-chev{transition:transform var(--t) var(--ease),box-shadow var(--t) var(--ease),border-color var(--t) var(--ease),background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease),opacity var(--t-fast) var(--ease);}@media (hover:hover) and (pointer:fine){.item.clickable:hover,.platform-card:hover,.stat:hover,.cw-card:hover{transform:var(--lift);box-shadow:var(--e-hover);}.item.clickable:hover>.poster,.h-scroll .item:not(.cw-card):hover>.poster,.trending-scroll>.item:hover>.poster,.cw-card:hover .cw-poster{transform:none;}.btn-action:hover,.btn-ghost:hover,.load-more:hover:not(:disabled),.cal-open-btn:hover,.cal-drop-btn:hover,.chip:hover{transform:var(--lift);}.btn-primary:hover,button.btn-primary:hover{transform:var(--lift);filter:brightness(1.05);}}.item.clickable:active,.platform-card:active,.cw-card:active,
.btn-action:active,.btn-ghost:active,.btn-primary:active,button.btn-primary:active,
.load-more:active:not(:disabled),.douban-filter-tab:active,.theater-filter-tab:active,
.sum-period-btn:active,.confirm-btn:active,.cal-open-btn:active,.cal-drop-btn:active,
.cw-act-btn:active,.d-act:active,.tab:active,.hero-avatar:active,
.wl-remove:active,.wl-drop:active,.wl-watched:active,.wl-unwatch:active{transform:var(--press);transition-duration:var(--t-fast);}.item>.poster{width:var(--poster-list-w);height:var(--poster-list-h);max-width:var(--poster-list-w);aspect-ratio:auto;flex-shrink:0;border-radius:var(--poster-radius);overflow:hidden;box-shadow:var(--e-poster);}.item>.poster img{width:100%;height:100%;object-fit:cover;display:block;}@media (min-width:700px){.grid .item>.poster{width:100%;height:auto;max-width:none;aspect-ratio:2/3;}.grid{grid-template-columns:repeat(auto-fill,minmax(var(--poster-card-w),1fr));}}.h-scroll .item:not(.cw-card),.trending-scroll>.item{flex:0 0 auto;width:var(--poster-card-w);max-width:var(--poster-card-w);padding:0;display:flex;flex-direction:column;background:transparent;border:none;box-shadow:none;}.h-scroll .item:not(.cw-card)>.poster,.trending-scroll>.item>.poster{width:100%;height:auto;max-width:none;aspect-ratio:2/3;border-radius:var(--poster-radius);box-shadow:var(--e-poster);}.h-scroll .item:not(.cw-card) .info,.trending-scroll>.item .info{padding:8px 4px 0;}.h-scroll .item:not(.cw-card) .name,.trending-scroll>.item .name{font-size:.8rem;line-height:1.3;display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:100%;}.h-scroll .item:not(.cw-card) .overview{display:none;}.h-scroll .item:not(.cw-card) .meta,.trending-scroll>.item .meta{font-size:.7rem;margin-top:2px;}.cw-poster,.detail-poster,.ep-still-wrap,.person-photo,.cast-img{border-radius:var(--poster-radius);overflow:hidden;}.cw-poster{box-shadow:var(--e-poster);}.item,.cw-card,.platform-card,.stat,.season-item,.sum-stat,.sum-row,.sum-lifetime{border-radius:var(--r-lg);border:var(--line);box-shadow:var(--e1);}.btn-action,.btn-ghost,.btn-primary,button.btn-primary,.load-more,.chip,.douban-filter-tab,.theater-filter-tab,.sum-period-btn,.confirm-btn,.cal-open-btn,.cal-drop-btn,.cw-act-btn,.search-input,input.search-input,.code-box{border-radius:var(--r-sm);}.btn-primary,button.btn-primary{box-shadow:0 6px 18px rgba(124,58,237,.28),0 1px 0 rgba(255,255,255,.18) inset;}.btn-action,.btn-ghost,.load-more{border:var(--line);box-shadow:none;}.douban-filter-tab,.theater-filter-tab,.sum-period-btn,.chip{border-radius:var(--r-full);}.modal-close,.list-modal-close,.person-close,.show-cal-close,.summary-close,.d-act,.ep-play-btn,.wl-remove,.wl-drop,.wl-watched,.wl-unwatch,.hero-avatar{border-radius:var(--r-full);}.modal-shell,.list-modal-panel,.summary-panel,.person-panel,.confirm-panel,.show-cal-panel,.cw-sheet-panel,.login-card{border-radius:var(--r-xl);border:var(--line-strong);box-shadow:var(--e3);}@media (max-width:599px){.list-modal-panel,.summary-panel,.person-panel,.show-cal-panel,.cw-sheet-panel,.modal-shell{border-radius:var(--r-xl) var(--r-xl) 0 0;}}.toast{border-radius:var(--r-md);border:var(--line);box-shadow:var(--e2);}.tabs{border-radius:22px;border:var(--line);box-shadow:var(--e2);}.tab-pill{border-radius:14px;}.bar,.cw-bar,.bar-fill,.cw-bar-fill{border-radius:var(--r-full);}.search-input,input.search-input{border:var(--line);}.search-input:focus,input.search-input:focus{border-color:rgba(124,58,237,.45);box-shadow:0 0 0 3px rgba(124,58,237,.14);}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms;animation-iteration-count:1;transition-duration:.01ms;}}html[data-theme="light"] .item,html[data-theme="light"] .platform-card,html[data-theme="light"] .stat,html[data-theme="light"] .season-item{background:rgba(255,255,255,.92);}html[data-theme="light"] .cal-day-items>.item,html[data-theme="light"] .cal-day-col .item{background:transparent;background-color:transparent;border:none;box-shadow:none;}.cal-week{margin-bottom:28px;}.cal-week-head{display:flex;align-items:baseline;justify-content:space-between;padding:0 2px 12px;font-size:1.05rem;font-weight:700;}.cal-count{font-size:0.78rem;font-weight:500;color:var(--text-dim);}.cal-days-row{display:flex;gap:12px;width:100%;min-width:0;overflow-x:auto;overflow-y:visible;scroll-snap-type:x proximity;scroll-behavior:auto;touch-action:pan-x pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;padding:4px 2px 10px;align-items:flex-start;}.cal-day-col{display:flex;flex-direction:column;flex:0 0 auto;flex-shrink:0;width:calc(var(--poster-card-w) + 40px);min-width:calc(var(--poster-card-w) + 40px);max-width:none;scroll-snap-align:start;border-radius:14px;background:var(--surface-1, rgba(255,255,255,.04));border:1px solid var(--border, rgba(255,255,255,.08));box-shadow:0 2px 8px rgba(0,0,0,.06);overflow:visible;align-self:flex-start;content-visibility:visible;}.cal-day-col.is-today{background:linear-gradient(180deg,rgba(167,139,250,.2),rgba(167,139,250,.08));border-color:rgba(167,139,250,.4);box-shadow:0 8px 24px rgba(124,58,237,.15),inset 0 1px 0 rgba(255,255,255,.15);}.cal-day-header{display:flex;flex-direction:column;align-items:center;padding:12px 6px 8px;gap:3px;}.cal-wd{font-size:0.72rem;color:var(--text-dim);font-weight:600;}.cal-num{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1rem;font-weight:800;color:var(--text);}.cal-day-col.is-past .poster{position:relative;}.cal-day-col.is-past .poster{position:relative;}.cal-day-col.is-past .poster::after{content:'';display:block !important;position:absolute;inset:0;background:rgba(0,0,0,.62);pointer-events:none;border-radius:inherit;z-index:2;}.cal-day-col.is-past .name,.cal-day-col.is-past .meta{opacity:.45;}.cal-day-items{flex:1;display:flex;flex-direction:column;gap:12px;padding:0 10px 16px;min-height:40px;overflow:visible;}.cal-day-items>.item{flex-direction:column;gap:0;padding:0;width:100%;max-width:none;border-radius:12px;margin:0;background:transparent;border:none;box-shadow:none;overflow:visible;}.cal-day-items>.item:hover{transform:translateY(-2px);}.cal-day-items>.item>.poster{width:100%;max-width:none;min-width:0;height:auto;aspect-ratio:2/3;flex-shrink:0;border-radius:12px;overflow:hidden;position:relative;margin:0;box-shadow:0 8px 20px rgba(0,0,0,.45);}.cal-time-badge{position:absolute;left:8px;bottom:8px;z-index:2;background:rgba(0,0,0,.8);color:#fff;font-size:0.65rem;font-weight:600;padding:3px 7px;border-radius:999px;pointer-events:none;max-width:calc(100% - 16px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.cal-day-items>.item>.poster img{width:100%;height:100%;object-fit:cover;}.cal-day-items>.item .info{padding:8px 2px 0;width:100%;}.cal-day-items>.item .name{font-size:0.85rem;font-weight:700;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}.cal-day-items>.item .meta{font-size:0.7rem;color:var(--text-dim);margin-top:2px;}.cal-day-items>.item .meta.dim{display:none;}.cal-day-items>.item .overview{display:none;}.cal-day-items>.item .cal-action-row{display:flex;gap:4px;margin-top:8px;margin-bottom:4px;width:100%;flex-wrap:wrap;}.cal-day-items>.item .cal-open-btn,.cal-day-items>.item .cal-drop-btn{flex:1 1 auto;min-width:0;font-size:0.62rem;padding:6px 6px;justify-content:center;border-radius:6px;opacity:0.95;white-space:nowrap;overflow:visible;}.cal-empty-day{display:flex;align-items:center;justify-content:center;min-height:18px;padding:6px 0;color:var(--text-dim,#8b93a7);font-size:.72rem;opacity:.5;}@media (max-width:767px){.cal-week{margin-bottom:0;}.cal-week-head{display:none;}.cal-days-row{display:block;overflow:visible;padding:0;}.cal-day-col{display:block;width:100%;max-width:none;min-width:0;border:none;background:transparent;border-radius:0;margin-bottom:18px;padding:0 2px;box-shadow:none;}html[data-theme="dark"] .cal-day-col,html:not([data-theme="light"]) .cal-day-col{background:transparent;border:none;}html[data-theme="light"] .cal-day-col:not(.is-today){background:transparent;border:none;}.cal-day-col.is-today{background:transparent;border:none;}.cal-day-header{flex-direction:row;align-items:center;justify-content:flex-start;padding:0 2px 8px;gap:8px;}.cal-wd{font-size:0.9rem;font-weight:700;color:var(--text);}.cal-num{width:28px;height:28px;font-size:0.88rem;order:-1;color:var(--text);}.cal-day-col.is-today .cal-num{background:#7c3aed;color:#fff;}.cal-day-col.is-past .poster::after{display:block !important;background:rgba(0,0,0,.62);}.cal-day-items{flex-direction:row;overflow-x:auto;gap:12px;padding:0 0 4px;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;touch-action:pan-x pan-y;}.cal-day-items>.item,.cal-day-items>.item.item{flex:0 0 var(--poster-card-w);width:var(--poster-card-w);max-width:var(--poster-card-w);scroll-snap-align:start;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);box-shadow:none;border-radius:14px;padding:8px 8px 10px;margin:0;}html[data-theme="light"] .cal-day-items>.item,
  html[data-theme="light"] .cal-day-items>.item.item{background:rgba(0,0,0,.03);border-color:rgba(0,0,0,.06);}.cal-day-items>.item>.poster{aspect-ratio:2/3;}.cal-day-items>.item .name{font-size:0.8rem;color:var(--text);}.cal-day-items>.item .meta{font-size:0.65rem;color:var(--text-dim);}.cal-day-items>.item .cal-action-row{margin-top:6px;gap:4px;}.cal-day-items>.item .cal-open-btn,.cal-day-items>.item .cal-drop-btn{font-size:0.58rem;padding:5px 4px;}.cal-empty-day.is-today-empty{align-self:stretch;width:100%;min-height:72px;margin:2px 0 4px;opacity:1;border:1px dashed rgba(167,139,250,.38);border-radius:12px;background:linear-gradient(180deg,rgba(167,139,250,.10),rgba(167,139,250,.03));color:var(--accent,#a78bfa);font-size:.82rem;font-weight:600;white-space:nowrap;}}.pane{animation:paneIn .25s ease;}.modal.open .modal-shell,.list-modal.open .list-modal-panel,.show-cal-modal.open .show-cal-panel{animation:modalIn .28s cubic-bezier(.22,.68,.32,1);}@keyframes modalIn{from{opacity:0;transform:translateY(20px) scale(.96)}}.modal-backdrop,.list-modal-backdrop,.show-cal-backdrop{animation:fadeIn .2s ease;}.tab{transition:transform .15s ease,background .15s ease;}.tab:active{transform:scale(.95);}.btn-action,.btn-primary,.btn-ghost{transition:transform .15s ease,box-shadow .15s ease,filter .15s ease;}.btn-action:active,.btn-primary:active,.btn-ghost:active{transform:scale(.96);}@media (max-width:767px){#search-results .trending-scroll,#search-results .h-scroll,.hist-day-grid{display:flex;flex-direction:column;overflow:visible;gap:10px;}#search-results .trending-scroll>.item,#search-results .h-scroll>.item,.hist-day-grid .item,#watchlist .grid > .item,#watchlist-grid > .item{width:100%;max-width:none;flex-direction:row;gap:12px;padding:10px;background:var(--surface-1,rgba(255,255,255,.04));border:1px solid var(--border,rgba(255,255,255,.08));border-radius:14px;box-shadow:0 2px 8px rgba(0,0,0,.06);}#search-results .trending-scroll>.item>.poster,#search-results .h-scroll>.item>.poster,.hist-day-grid .item>.poster{width:var(--poster-list-w);height:var(--poster-list-h);max-width:var(--poster-list-w);flex-shrink:0;aspect-ratio:auto;border-radius:8px;}#search-results .trending-scroll>.item .info,#search-results .h-scroll>.item .info,.hist-day-grid .item .info{flex:1;padding:0;display:flex;flex-direction:column;justify-content:center;}#search-results .trending-scroll>.item .overview,#search-results .h-scroll>.item .overview,.hist-day-grid .item .overview{display:-webkit-box !important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:0.75rem;color:var(--text-dim);margin-top:4px;line-height:1.45;}html[data-theme="light"] #search-results .item,html[data-theme="light"] .hist-day-grid .item{background:rgba(255,255,255,.95);border-color:rgba(0,0,0,.06);}}@media (min-width:900px){.tabs{width:64px;padding:calc(12px + env(safe-area-inset-top,0px)) 6px 12px;gap:4px;}.tab{min-height:52px;padding:10px 4px;font-size:0.65rem;border-radius:12px;}.tab svg{width:22px;height:22px;}.container{padding-left:calc(64px + 20px);}}@media (min-width:1200px){.tabs{width:72px;padding-left:8px;padding-right:8px;}.tab{font-size:0.7rem;min-height:56px;}.container{padding-left:calc(72px + 28px);}}.modal-close,.list-modal-close,.summary-close,.person-close,.show-cal-close,.cw-sheet-cancel{box-shadow:var(--glass-shadow-sm);}html[data-theme="dark"] .modal-close,html[data-theme="dark"] .list-modal-close,html[data-theme="dark"] .summary-close,html[data-theme="dark"] .person-close,html[data-theme="dark"] .show-cal-close{color:#fff;background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.2);}html[data-theme="light"] .modal-close,html[data-theme="light"] .list-modal-close,html[data-theme="light"] .summary-close,html[data-theme="light"] .person-close,html[data-theme="light"] .show-cal-close{color:#18181b;background:rgba(255,255,255,0.7);border-color:rgba(0,0,0,0.08);}.cw-sheet-backdrop{background:rgba(0,0,0,0.45);}.cw-sheet-panel{background:var(--sheet-glass,var(--glass-bg-strong));border:1px solid var(--glass-border);box-shadow:var(--glass-shadow);border-radius:20px;}html[data-theme="dark"] .cw-sheet-panel{background:rgba(28,28,36,0.72);border-color:rgba(255,255,255,0.18);}html[data-theme="light"] .cw-sheet-panel{background:rgba(255,255,255,0.82);border-color:rgba(0,0,0,0.08);}.cw-sheet-item:active{background:rgba(127,127,127,0.12);}.confirm-panel,.summary-panel,.person-panel,.show-cal-panel,.list-modal-panel,.modal-shell{background:var(--sheet-glass,var(--glass-bg-strong));border:1px solid var(--glass-border);box-shadow:var(--glass-shadow);}html[data-theme="dark"] .confirm-panel,html[data-theme="dark"] .summary-panel,html[data-theme="dark"] .person-panel,html[data-theme="dark"] .show-cal-panel,html[data-theme="dark"] .list-modal-panel,html[data-theme="dark"] .modal-shell{background:rgba(22,22,28,0.78);border-color:rgba(255,255,255,0.16);}html[data-theme="light"] .confirm-panel,html[data-theme="light"] .summary-panel,html[data-theme="light"] .person-panel,html[data-theme="light"] .show-cal-panel,html[data-theme="light"] .list-modal-panel,html[data-theme="light"] .modal-shell{background:rgba(255,255,255,0.88);border-color:rgba(0,0,0,0.08);}.list-modal .grid,.list-modal .cw-modal-grid,.list-modal-body .grid,.list-modal-body .cw-modal-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 10px;padding:6px 0 20px;}.list-modal .item,.list-modal .cw-card,.list-modal-body .item,.list-modal-body .cw-card{display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:0;background:transparent;border:none;border-radius:0;box-shadow:none;overflow:visible;width:auto;min-width:0;}.list-modal .item>.poster,.list-modal .cw-poster,.list-modal-body .item>.poster,.list-modal-body .cw-poster{width:100%;max-width:none;height:auto;aspect-ratio:2/3;flex-shrink:0;border-radius:14px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,0.45);position:relative;background:#1a1a1a;}.list-modal .item>.poster img,.list-modal .cw-poster img,.list-modal-body .item>.poster img{width:100%;height:100%;object-fit:cover;display:block;}.list-modal .item .info,.list-modal .cw-info,.list-modal-body .item .info{padding:0 2px;width:100%;min-width:0;background:transparent;}.list-modal .item .name,.list-modal .cw-title,.list-modal-body .item .name{font-size:0.88rem;font-weight:650;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;color:var(--text);margin:0;}.list-modal .item .meta,.list-modal .item .overview,.list-modal-body .item .meta,.list-modal-body .item .overview{font-size:0.74rem;line-height:1.35;margin-top:3px;color:var(--text-dim);background:transparent;}.list-modal .item .overview,.list-modal-body .item .overview{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}html[data-theme="dark"] .list-modal .item,html[data-theme="dark"] .list-modal .cw-card,html[data-theme="dark"] .list-modal-body .item{background:transparent;border:none;}html[data-theme="dark"] .list-modal .item .name,html[data-theme="dark"] .list-modal .cw-title{color:#f4f4f5;}html[data-theme="dark"] .list-modal .item .meta,html[data-theme="dark"] .list-modal .item .overview{color:#a1a1aa;}html[data-theme="light"] .list-modal .item,html[data-theme="light"] .list-modal .cw-card,html[data-theme="light"] .list-modal-body .item{background:transparent;border:none;}html[data-theme="light"] .list-modal .item .name,html[data-theme="light"] .list-modal .cw-title{color:#18181b;}html[data-theme="light"] .list-modal .item .meta,html[data-theme="light"] .list-modal .item .overview{color:#52525b;}@media (min-width:700px){.list-modal .grid,.list-modal .cw-modal-grid,.list-modal-body .grid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:18px 14px;}}.top-sticky{position:sticky;top:0;z-index:40;}html[data-theme="dark"] .top-sticky{background:rgba(12,12,16,0.75);border-bottom:1px solid rgba(255,255,255,0.08);box-shadow:0 4px 24px rgba(0,0,0,0.3);}:root{--close-bg:rgba(255,255,255,0.12);--close-fg:#fff;--close-border:rgba(255,255,255,0.2);--sticky-bg:rgba(12,12,16,0.75);--sticky-border:rgba(255,255,255,0.08);--sticky-shadow:0 4px 24px rgba(0,0,0,0.3);}html[data-theme="light"]{--close-bg:rgba(255,255,255,0.75);--close-fg:#18181b;--close-border:rgba(0,0,0,0.08);--sticky-bg:rgba(255,255,255,0.82);--sticky-border:rgba(0,0,0,0.06);--sticky-shadow:0 4px 20px rgba(0,0,0,0.08);--toast-info-bg:rgba(37,99,235,0.12);--toast-info-fg:#1d4ed8;--toast-ok-bg:rgba(5,150,105,0.12);--toast-ok-fg:#047857;--toast-err-bg:rgba(220,38,38,0.12);--toast-err-fg:#b91c1c;--toast-warn-bg:rgba(217,119,6,0.14);--toast-warn-fg:#b45309;}.top-sticky{border-bottom:1px solid var(--sticky-border);box-shadow:var(--sticky-shadow);}.modal-close,.list-modal-close,.summary-close,.person-close,.show-cal-close,.cw-sheet-cancel{background:var(--close-bg);color:var(--close-fg);border:1px solid var(--close-border);}.cw-sheet-panel,.confirm-panel,.summary-panel,.person-panel,.show-cal-panel,.list-modal-panel,.modal-shell{background:var(--sheet-glass);border:1px solid var(--glass-border-soft);box-shadow:var(--glass-shadow);}html[data-theme="light"] .toast-info .toast-icon{background:var(--toast-info-bg);color:var(--toast-info-fg);}html[data-theme="light"] .toast-success .toast-icon{background:var(--toast-ok-bg);color:var(--toast-ok-fg);}html[data-theme="light"] .toast-error .toast-icon{background:var(--toast-err-bg);color:var(--toast-err-fg);}html[data-theme="light"] .toast-warn .toast-icon{background:var(--toast-warn-bg);color:var(--toast-warn-fg);}html{scroll-behavior:smooth;-webkit-tap-highlight-color:transparent;}body{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility;}button,a,.item,.tab,.cw-card,.platform-card,.btn-action,.home-more-btn,.list-modal-close,.modal-close{touch-action:manipulation;-webkit-tap-highlight-color:transparent;}.h-scroll,.trending-scroll,.cal-days-row,.list-modal-body,.modal-body,.summary-body,.person-body,.show-cal-panel{-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}.h-scroll,.trending-scroll{scroll-behavior:smooth;}.cal-days-row,.cal-strip{scroll-behavior:auto;touch-action:pan-x pan-y;}.item,.cw-card,.platform-card,.tab,.btn-action{transition:transform .16s cubic-bezier(.22,.68,.32,1),opacity .16s ease,background-color .16s ease,box-shadow .16s ease;}.item:active,.cw-card:active,.platform-card:active,.tab:active,.btn-action:active{transform:scale(.97);}.poster img,.cw-poster img{transform:translateZ(0);backface-visibility:hidden;}.modal-shell,.list-modal-panel,.cw-sheet-panel,.summary-panel,.person-panel,.show-cal-panel,.confirm-panel{will-change:transform,opacity;}.pane{animation-duration:.2s;animation-timing-function:cubic-bezier(.22,.68,.32,1);}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto;}.item:active,.cw-card:active,.platform-card:active,.tab:active{transform:none;}}.list-modal-panel,.summary-panel,.person-panel{top:50%;bottom:auto;left:50%;right:auto;transform:translate(-50%,-50%);width:min(92vw,1000px);max-height:88vh;border-radius:18px;}.list-modal.open .list-modal-panel,
.summary-modal.open .summary-panel,
.person-modal.open .person-panel{animation:mtPanelIn .28s cubic-bezier(.22,.68,.32,1);}.list-modal.closing .list-modal-panel,
.summary-modal.closing .summary-panel,
.person-modal.closing .person-panel,
.show-cal-modal.closing .show-cal-panel{animation:mtPanelOut .16s ease forwards;}.cal-finale-badge{position:absolute;left:6px;top:6px;z-index:3;background:rgba(124,58,237,.94);color:#fff;font-size:.68rem;font-weight:700;line-height:1.2;padding:3px 7px;border-radius:8px;letter-spacing:.2px;box-shadow:0 4px 12px rgba(0,0,0,.28);}.cw-poster{position:relative;}.cw-bar{position:absolute;left:0;right:0;bottom:0;height:3px;z-index:4;border-radius:0;}.cw-bar-fill{height:100%;border-radius:0;}.cw-poster .poster-play,.cw-poster .cw-foot,.cw-poster .wl-watched,.cw-poster .cw-bar{display:flex;visibility:visible;opacity:1;}.cw-poster .wl-watched{position:absolute;top:8px;right:8px;z-index:5;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(16,16,20,.55);}.cw-poster .poster-play{width:42px;height:42px;}.cw-foot{padding:16px 8px 8px;}.cw-foot-left{font-size:.66rem;max-width:58%;}.cw-foot-right{font-size:.66rem;max-width:100%;}.cw-foot-right:not(.is-badge):not(.is-new):not(.is-final){padding-left:0;padding-right:0;}.cw-bar{height:3px;background:rgba(255,255,255,.25);}.cw-bar-fill{background:linear-gradient(90deg,#a78bfa,#7c3aed);}@media (max-width:767px){.h-scroll .cw-card .cw-poster{position:relative;overflow:hidden;}.h-scroll .cw-card .poster-play,.h-scroll .cw-card .cw-foot,.h-scroll .cw-card .wl-watched,.h-scroll .cw-card .cw-bar{display:flex;opacity:1;visibility:visible;}.h-scroll .cw-card .poster-play{width:38px;height:38px;}.h-scroll .cw-card .cw-foot{padding:14px 6px 6px;}.h-scroll .cw-card .cw-foot-left,.h-scroll .cw-card .cw-foot-right{font-size:.62rem;padding:2px 6px;}}html[data-theme="light"] .platform-card,
html[data-theme="light"] .platform-card:hover,
html[data-theme="light"] .platform-card:active{box-shadow:none;}html[data-theme="light"] .platform-card:hover{transform:translateY(-3px);}.cal-week-tabs{display:flex;gap:8px;margin:0 0 14px;}.cal-week-tab{border:1px solid var(--glass-border-soft);background:transparent;color:var(--text-dim);border-radius:999px;padding:7px 16px;font-size:.82rem;font-weight:700;}.cal-week-tab.is-on{background:#7c3aed;color:#fff;border-color:#7c3aed;box-shadow:0 6px 16px rgba(124,58,237,.28);}.cal-week-panel{display:none;}.cal-week-panel.is-on{display:block;}.cal-strip{display:flex;gap:12px;overflow-x:auto;padding:2px 2px 12px;-webkit-overflow-scrolling:touch;scroll-behavior:auto;touch-action:pan-x pan-y;overscroll-behavior-x:contain;scroll-snap-type:x proximity;}.cal-strip::-webkit-scrollbar{display:none;}.cal-strip-day{flex:0 0 calc(var(--poster-card-w) + 40px);width:calc(var(--poster-card-w) + 40px);min-width:calc(var(--poster-card-w) + 40px);max-width:calc(var(--poster-card-w) + 40px);box-sizing:border-box;border:1px solid var(--border, rgba(255,255,255,.08));background:var(--surface-1, rgba(255,255,255,.04));border-radius:14px;padding:10px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:1px;color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.06);transition:background .16s ease,border-color .16s ease,transform .16s ease;flex-shrink:0;}.cal-strip-day:hover{transform:translateY(-1px);}.cal-strip-day.is-today{background:rgba(124,58,237,.12);border-color:rgba(124,58,237,.28);}.cal-strip-day.is-on{background:rgba(127,127,127,.14);border-color:transparent;}.cal-strip-wd{font-size:.72rem;color:var(--text-dim);font-weight:600;}.cal-strip-num{font-size:1.35rem;font-weight:800;line-height:1.15;letter-spacing:-.3px;}.cal-strip-mon{font-size:.68rem;color:var(--text-dim);}.cal-strip-dot{margin-top:4px;font-size:.7rem;color:#7c3aed;letter-spacing:1px;line-height:1;}html[data-theme="light"] .cal-strip-day:not(.is-today){background:#fff;}@media (max-width:767px){.cal-strip-day{flex:1 1 0;min-width:72px;max-width:none;}}.cw-card,.h-scroll .item,.platform-card{content-visibility:auto;contain-intrinsic-size:auto 220px;}img{content-visibility:auto;}button,a,.item,.cw-card,.tab,.platform-card{touch-action:manipulation;}.h-scroll,.trending-scroll,.cal-days-row,.cal-strip{overscroll-behavior-x:contain;overscroll-behavior-y:auto;}.cw-card,html[data-theme="light"] .cw-card,html[data-theme="dark"] .cw-card{background:transparent;border:none;box-shadow:none;}.cw-card:hover,.cw-poster,.cw-card:hover .cw-poster{box-shadow:none;border:none;}html[data-theme="dark"] .confirm-panel,html[data-theme="dark"] .cw-sheet-panel,
html:not([data-theme="light"]) .confirm-panel,html:not([data-theme="light"]) .cw-sheet-panel{background:rgba(28,28,32,.96);}html[data-theme="light"] .confirm-panel,html[data-theme="light"] .cw-sheet-panel{background:rgba(255,255,255,.98);}.confirm-backdrop,.cw-sheet-backdrop{background:rgba(0,0,0,.35);}.show-cal-panel{width:min(92vw,420px);max-height:min(78vh,640px);color:var(--text);}html[data-theme="dark"] .show-cal-panel,html:not([data-theme="light"]) .show-cal-panel{background:rgba(24,24,28,.98);}html[data-theme="light"] .show-cal-panel{background:#fff;color:#18181b;}.show-cal-name,.show-cal-info,#show-cal-month,.show-cal-weekdays span,.sc-day{color:var(--text);}html[data-theme="light"] .show-cal-name,html[data-theme="light"] .show-cal-info,html[data-theme="light"] #show-cal-month,html[data-theme="light"] .show-cal-weekdays span{color:#18181b;}.sc-day{color:var(--text-dim);}.show-cal-grid{gap:6px;}.sc-day{aspect-ratio:auto;min-height:42px;height:42px;}@media (min-width:768px){html[data-theme="dark"] .confirm-panel,html[data-theme="dark"] .cw-sheet-panel,html[data-theme="dark"] .show-cal-panel,
  html:not([data-theme="light"]) .confirm-panel,html:not([data-theme="light"]) .cw-sheet-panel,html:not([data-theme="light"]) .show-cal-panel{background:rgba(28,28,32,.98);}html[data-theme="light"] .confirm-panel,html[data-theme="light"] .cw-sheet-panel,html[data-theme="light"] .show-cal-panel{background:#fff;}}.cw-sheet-panel,.confirm-panel,.show-cal-panel{filter:none;}html[data-theme="dark"] .cw-sheet-panel,html[data-theme="dark"] .confirm-panel,html[data-theme="dark"] .show-cal-panel,
html:not([data-theme="light"]) .cw-sheet-panel,html:not([data-theme="light"]) .confirm-panel,html:not([data-theme="light"]) .show-cal-panel{background:#1c1c20;color:#f4f4f5;}html[data-theme="light"] .cw-sheet-panel,html[data-theme="light"] .confirm-panel,html[data-theme="light"] .show-cal-panel{background:#ffffff;color:#18181b;}.cw-sheet-title,.cw-sheet-item,.confirm-title,.confirm-msg,.show-cal-name{color:inherit;text-shadow:none;filter:none;}.cw-sheet-title{color:#3f3f46;}html[data-theme="dark"] .cw-sheet-title{color:#d4d4d8;}html[data-theme="dark"] .cw-sheet-item{color:#fafafa;}html[data-theme="dark"] .cw-sheet-item.danger{color:#f87171;}.cw-sheet-cancel{color:#18181b;font-weight:700;}html[data-theme="dark"] .cw-sheet-cancel{color:#fafafa;}.cw-sheet-backdrop,.confirm-backdrop{background:rgba(0,0,0,.45);}#cw-sheet.open,#confirm-modal.open{display:block;position:fixed;inset:0;}#cw-sheet.open .cw-sheet-panel,#confirm-modal.open .confirm-panel,
#cw-sheet.closing .cw-sheet-panel,#confirm-modal.closing .confirm-panel{position:fixed;top:50%;left:50%;right:auto;bottom:auto;width:min(320px,calc(100vw - 32px));height:auto;margin:0;transform:translate(-50%,-50%);animation:none;will-change:auto;filter:none;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.28);z-index:2;}.cw-sheet-panel{padding:8px;}.confirm-panel{padding:22px 18px 16px;}html[data-theme="dark"] .cw-sheet-panel,html[data-theme="dark"] .confirm-panel,
html:not([data-theme="light"]) .cw-sheet-panel,html:not([data-theme="light"]) .confirm-panel{background:#222226;color:#fff;}html[data-theme="light"] .cw-sheet-panel,html[data-theme="light"] .confirm-panel{background:#fff;color:#111;}.cw-sheet-title{font-size:.85rem;font-weight:600;opacity:.75;}.cw-sheet-item{font-size:1rem;font-weight:600;color:inherit;position:static;width:100%;display:block;}.cw-sheet-cancel{position:static;top:auto;left:auto;right:auto;width:100%;height:auto;margin-top:6px;border-radius:12px;display:block;}.cw-sheet-item.danger{color:#e11d48;}.confirm-title,.confirm-msg{color:inherit;}.douban-filter-tab.is-empty,.theater-filter-tab.is-empty{opacity:.55;font-weight:500;}.douban-filter-tab.is-empty.active,.theater-filter-tab.is-empty.active{opacity:.88;}.douban-filter-tab.is-empty::after,.theater-filter-tab.is-empty::after{content:"";display:inline-block;width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.55;margin-left:6px;vertical-align:middle;}.board-empty{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:38px 20px;border-radius:18px;width:100%;box-sizing:border-box;background:rgba(127,127,127,.08);border:1px dashed rgba(127,127,127,.35);}.board-empty-t{font-size:.95rem;font-weight:650;color:var(--text);line-height:1.4;}.board-empty-s{font-size:.78rem;line-height:1.6;color:var(--text-dim);max-width:30em;}html[data-theme="light"] .board-empty-s{color:#52525b;}:root{--panel-bg:#17171d;--panel-bg-2:#1f1f27;--panel-border:rgba(255,255,255,0.09);--panel-accent:#8b5cf6;--panel-accent-soft:rgba(139,92,246,0.16);--panel-shadow:0 28px 80px rgba(0,0,0,0.6),0 4px 16px rgba(0,0,0,0.4);--panel-radius:20px;--scrim:rgba(8,10,16,0.62);}html[data-theme="light"]{--panel-bg:#ffffff;--panel-bg-2:#f6f6f8;--panel-border:rgba(15,10,30,0.09);--panel-accent:#7c3aed;--panel-accent-soft:rgba(124,58,237,0.1);--panel-shadow:0 28px 80px rgba(35,22,70,0.22),0 4px 14px rgba(0,0,0,0.08);--scrim:rgba(22,18,34,0.42);}.modal-backdrop,.list-modal-backdrop,.summary-backdrop,.person-backdrop,.confirm-backdrop,.show-cal-backdrop,.cw-sheet-backdrop{background:var(--scrim);}.modal-shell,.list-modal-panel,.summary-panel,.person-panel,.show-cal-panel,.login-card{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:var(--panel-radius);box-shadow:var(--panel-shadow);color:var(--text);}.cw-sheet-panel,.confirm-panel{background:var(--panel-bg);border:1px solid var(--panel-border);box-shadow:var(--panel-shadow);color:var(--text);}.list-modal-head,.summary-head,.person-panel-head,.show-cal-head{border-bottom:1px solid var(--panel-border);margin:0 -18px 10px;padding:2px 18px 12px;}.modal-close,.list-modal-close,.summary-close,.person-close,.show-cal-close{background:var(--panel-bg-2);border:1px solid var(--panel-border);color:var(--text-dim);box-shadow:0 2px 8px rgba(0,0,0,0.18);}.modal-close:hover,.list-modal-close:hover,.summary-close:hover,.person-close:hover,.show-cal-close:hover{background:var(--panel-accent-soft);border-color:var(--panel-accent);color:var(--panel-accent);transform:scale(1.06);}.list-modal-body .item,.summary-body .item{border-radius:12px;}.list-modal-body .item:hover,.summary-body .item:hover{background:var(--hover-bg,rgba(255,255,255,0.05));}html[data-theme="light"] .list-modal-body .item:hover,html[data-theme="light"] .summary-body .item:hover{background:rgba(0,0,0,0.04);}.confirm-ok{background:linear-gradient(135deg,#6d28d9,#8b5cf6);border:none;color:#fff;box-shadow:0 6px 18px rgba(124,58,237,0.35);}.confirm-ok:hover{filter:brightness(1.08);transform:translateY(-1px);}.modal-body::-webkit-scrollbar,.list-modal-body::-webkit-scrollbar,.summary-body::-webkit-scrollbar,.person-body::-webkit-scrollbar,.person-panel-body::-webkit-scrollbar,.show-cal-panel::-webkit-scrollbar{width:8px;}.modal-body::-webkit-scrollbar-thumb,.list-modal-body::-webkit-scrollbar-thumb,.summary-body::-webkit-scrollbar-thumb,.person-body::-webkit-scrollbar-thumb,.person-panel-body::-webkit-scrollbar-thumb,.show-cal-panel::-webkit-scrollbar-thumb{background:var(--scrollbar,rgba(255,255,255,0.16));border-radius:99px;}.modal-body::-webkit-scrollbar-thumb:hover,.list-modal-body::-webkit-scrollbar-thumb:hover,.summary-body::-webkit-scrollbar-thumb:hover,.person-body::-webkit-scrollbar-thumb:hover,.person-panel-body::-webkit-scrollbar-thumb:hover{background:var(--panel-accent-soft);}html[data-theme="light"] .modal-body::-webkit-scrollbar-thumb,html[data-theme="light"] .list-modal-body::-webkit-scrollbar-thumb,html[data-theme="light"] .summary-body::-webkit-scrollbar-thumb,html[data-theme="light"] .person-body::-webkit-scrollbar-thumb,html[data-theme="light"] .person-panel-body::-webkit-scrollbar-thumb,html[data-theme="light"] .show-cal-panel::-webkit-scrollbar-thumb{background:#d4d4d8;}.tabs{background:var(--dock-bg,rgba(15,15,21,0.95));}html .confirm-panel,
html .cw-sheet-panel,
html .show-cal-panel,
html[data-theme="dark"] .confirm-panel,
html[data-theme="dark"] .cw-sheet-panel,
html[data-theme="dark"] .show-cal-panel,
html:not([data-theme="light"]) .confirm-panel,
html:not([data-theme="light"]) .cw-sheet-panel,
html:not([data-theme="light"]) .show-cal-panel,
#confirm-modal .confirm-panel,
#confirm-modal.open .confirm-panel,
#cw-sheet .cw-sheet-panel,
#cw-sheet.open .cw-sheet-panel,
.show-cal-modal .show-cal-panel,
.show-cal-modal.open .show-cal-panel{background:rgba(28, 28, 36, 0.58);backdrop-filter:blur(12px) saturate(165%);-webkit-backdrop-filter:blur(12px) saturate(165%);border:1px solid rgba(255, 255, 255, 0.18);box-shadow:0 20px 60px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.15);color:var(--text);}html[data-theme="light"] .confirm-panel,
html[data-theme="light"] .cw-sheet-panel,
html[data-theme="light"] .show-cal-panel,
html[data-theme="light"] #confirm-modal .confirm-panel,
html[data-theme="light"] #cw-sheet .cw-sheet-panel,
html[data-theme="light"] .show-cal-modal .show-cal-panel{background:rgba(255, 255, 255, 0.65);border:1px solid rgba(255, 255, 255, 0.7);box-shadow:0 20px 60px rgba(0, 0, 0, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.85);}.confirm-backdrop,
.show-cal-backdrop,
.cw-sheet-backdrop{background:rgba(8, 10, 16, 0.42);}html[data-theme="light"] .confirm-backdrop,
html[data-theme="light"] .show-cal-backdrop,
html[data-theme="light"] .cw-sheet-backdrop{background:rgba(22, 18, 34, 0.28);}html:not([data-theme="light"]) .top-sticky,
html[data-theme="dark"] .top-sticky{background:rgba(18,18,24,0.90);-webkit-backdrop-filter:blur(18px) saturate(170%) brightness(0.96);backdrop-filter:blur(18px) saturate(170%) brightness(0.96);border-bottom:1px solid rgba(255,255,255,0.09);box-shadow:0 6px 24px rgba(0,0,0,0.22),inset 0 -1px 0 rgba(255,255,255,0.05);}html[data-theme="light"] .top-sticky{background:rgba(252,252,253,0.92);-webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%);border-bottom:1px solid rgba(255,255,255,0.7);box-shadow:0 6px 22px rgba(0,0,0,0.06),inset 0 -1px 0 rgba(0,0,0,0.05);}html:not([data-theme="light"]) .platform-card,
html[data-theme="dark"] .platform-card{background:rgba(18,18,24,0.86);-webkit-backdrop-filter:blur(18px) saturate(170%) brightness(0.96);backdrop-filter:blur(18px) saturate(170%) brightness(0.96);border:1px solid rgba(255,255,255,0.13);box-shadow:0 10px 28px rgba(0,0,0,0.34),inset 0 1px 0 rgba(255,255,255,0.14);}html[data-theme="light"] .platform-card{background:rgba(252,252,253,0.88);-webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%);border:1px solid rgba(255,255,255,0.8);box-shadow:0 10px 26px rgba(0,0,0,0.07),inset 0 1px 0 rgba(255,255,255,0.95);}html:not([data-theme="light"]) .platform-card:hover,
html[data-theme="dark"] .platform-card:hover{background:rgba(26,26,34,0.68);border-color:rgba(167,139,250,0.32);box-shadow:0 16px 36px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,255,255,0.2);}html[data-theme="light"] .platform-card:hover{background:rgba(255,255,255,0.68);border-color:rgba(109,40,217,0.28);}html .list-modal-panel,
html[data-theme="dark"] .list-modal-panel,
html:not([data-theme="light"]) .list-modal-panel{background:rgba(18,18,24,0.86);-webkit-backdrop-filter:blur(18px) saturate(170%) brightness(0.96);backdrop-filter:blur(18px) saturate(170%) brightness(0.96);border:1px solid rgba(255,255,255,0.14);box-shadow:0 30px 80px rgba(0,0,0,0.6),inset 0 1px 0 rgba(255,255,255,0.13);}html[data-theme="light"] .list-modal-panel{background:rgba(252,252,253,0.88);-webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%);border:1px solid rgba(255,255,255,0.85);box-shadow:0 30px 70px rgba(0,0,0,0.16),inset 0 1px 0 rgba(255,255,255,0.95);}.list-modal-backdrop{background:rgba(8,10,16,0.52);}html[data-theme="light"] .list-modal-backdrop{background:rgba(22,18,34,0.34);}html[data-theme="dark"] .summary-panel,
html:not([data-theme="light"]) .summary-panel{background:rgba(22,22,28,0.85);-webkit-backdrop-filter:blur(20px) saturate(165%);backdrop-filter:blur(20px) saturate(165%);border:1px solid rgba(255,255,255,0.14);box-shadow:0 28px 80px rgba(0,0,0,0.6),inset 0 1px 0 rgba(255,255,255,0.12);}html[data-theme="light"] .summary-panel{background:rgba(255,255,255,0.8);-webkit-backdrop-filter:blur(20px) saturate(165%);backdrop-filter:blur(20px) saturate(165%);border:1px solid rgba(255,255,255,0.85);box-shadow:0 28px 70px rgba(35,22,70,0.22),inset 0 1px 0 rgba(255,255,255,0.95);}.list-modal-head{gap:14px;padding:18px 20px 16px 22px;align-items:center;}.list-modal-title{flex:1 1 auto;min-width:0;margin:0;padding:0;text-indent:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.35;}.list-modal-close{flex:0 0 auto;margin:0;padding:0;}@media (max-width:420px){.list-modal-head{padding:16px 16px 14px 18px;gap:10px;}.list-modal-title{font-size:1rem;}}.summary-head h2,.person-panel-head h2,.show-cal-head h2,.modal-head h2{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.platform-card-left{padding:8px 4px 8px 12px;}.platform-card-logo{width:52px;height:52px;}@media (min-width:768px){.platform-card-left{padding:12px 6px 12px 16px;}.platform-card-logo{width:68px;height:68px;}}.platform-card-left{padding-left:14px;padding-right:6px;}@media (min-width:768px){.platform-card-left{padding-left:18px;}}.list-modal-body{padding:18px 20px 26px;}.list-modal-body .item,.list-modal-body .cw-card{padding:10px 4px 8px;}.cw-title,.cw-watching,.cw-meta{padding-left:2px;padding-right:2px;}.item .name,.item .meta{padding-left:2px;padding-right:2px;}.platform-card-name,.theater-card-name,.list-modal .name,.list-modal .meta{padding-left:2px;padding-right:2px;}@media (min-width:600px){.cal-days-row,
  .cal-strip{display:flex;gap:12px;overflow-x:auto;overflow-y:visible;scroll-snap-type:x proximity;touch-action:pan-x pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;min-width:0;scrollbar-width:none;}.cal-strip::-webkit-scrollbar,
  .cal-days-row::-webkit-scrollbar{display:none;}.cal-day-col,
  .cal-strip-day{flex:0 0 auto;flex-shrink:0;width:calc(var(--poster-card-w) + 40px);min-width:calc(var(--poster-card-w) + 40px);max-width:calc(var(--poster-card-w) + 40px);box-sizing:border-box;content-visibility:visible;}}
@media (max-width:767px){
  .cw-modal-grid,.list-modal .cw-modal-grid,.list-modal-body .cw-modal-grid{
    display:flex !important;
    flex-direction:column;
    gap:10px;
    padding:4px 0 16px;
  }
  .cw-modal-grid>.item,.cw-modal-grid>.cw-card,
  .list-modal .cw-modal-grid>.item,.list-modal-body .cw-modal-grid>.item{
    display:flex !important;
    flex-direction:row !important;
    align-items:center;
    gap:12px;
    width:100% !important;
    padding:10px 12px !important;
    background:rgba(255,255,255,.04);
    border:1px solid rgba(255,255,255,.06);
    border-radius:14px;
    box-shadow:none;
  }
  html[data-theme="light"] .cw-modal-grid>.item,
  html[data-theme="light"] .list-modal .cw-modal-grid>.item{
    background:rgba(0,0,0,.03);
    border-color:rgba(0,0,0,.06);
  }
  .cw-modal-grid>.item>.poster,.cw-modal-grid .cw-poster,
  .list-modal .cw-modal-grid>.item>.poster{
    width:72px !important;
    min-width:72px;
    max-width:72px;
    height:108px !important;
    aspect-ratio:auto !important;
    border-radius:10px;
    flex-shrink:0;
  }
  .cw-modal-grid>.item .info,.cw-modal-grid .cw-info,
  .list-modal .cw-modal-grid>.item .info{
    flex:1 1 auto;
    min-width:0;
    padding:0 !important;
    display:flex;
    flex-direction:column;
    gap:2px;
  }
  .cw-modal-grid>.item .name,.cw-modal-grid .cw-title{
    font-size:0.95rem;
    font-weight:700;
    -webkit-line-clamp:1;
  }
  .cw-modal-grid>.item .meta,.cw-modal-grid>.item .overview{
    font-size:0.75rem;
    -webkit-line-clamp:2;
    margin-top:0;
  }
  .cw-modal-grid>.item .cw-actions,.cw-modal-grid .cw-actions{
    display:flex;
    gap:6px;
    margin-top:6px;
  }
  .cw-modal-grid .cw-act-btn{
    font-size:0.72rem;
    padding:5px 10px;
    border-radius:8px;
  }
  .cw-modal-grid>.item .cw-more,.cw-modal-grid .cw-more{
    flex:0 0 auto;
    margin-left:auto;
    width:32px;
    height:32px;
    border-radius:50%;
    background:rgba(255,255,255,.08);
    display:flex;
    align-items:center;
    justify-content:center;
  }
}
@media (min-width:900px){
  .tabs{
    position:fixed;
    left:0;right:auto;top:0;bottom:0;
    width:88px;
    flex-direction:column;
    justify-content:flex-start;
    align-items:stretch;
    border-top:none;
    border-right:1px solid var(--glass-border-soft);
    border-radius:0 20px 20px 0;
    padding:calc(16px + env(safe-area-inset-top,0px)) 10px 16px;
    background:rgba(18,18,24,0.86);
    -webkit-backdrop-filter:blur(18px) saturate(170%) brightness(0.96);
    backdrop-filter:blur(18px) saturate(170%) brightness(0.96);
    box-shadow:10px 0 32px rgba(0,0,0,0.25);
    z-index:60;
  }
  html[data-theme="light"] .tabs{
    background:rgba(252,252,253,0.88);
    -webkit-backdrop-filter:blur(18px) saturate(170%);
    backdrop-filter:blur(18px) saturate(170%);
    border-right:1px solid rgba(0,0,0,0.08);
  }
  .container{
    padding-left:calc(88px + 28px);
    padding-right:28px;
  }
  .top-sticky{
    margin-left:0;
    margin-right:0;
    background:rgba(18,18,24,0.90);
    -webkit-backdrop-filter:blur(18px) saturate(170%) brightness(0.96);
    backdrop-filter:blur(18px) saturate(170%) brightness(0.96);
  }
  html[data-theme="light"] .top-sticky{
    background:rgba(252,252,253,0.92);
    -webkit-backdrop-filter:blur(18px) saturate(170%);
    backdrop-filter:blur(18px) saturate(170%);
  }
}
@media (min-width:1200px){
  .tabs{width:108px;}
  .container{padding-left:calc(108px + 36px);padding-right:36px;}
}
@media (min-width:900px){
  .tabs{z-index:80;}
  .container{
    padding-left:120px !important;
    box-sizing:border-box;
  }
  .top-sticky{
    margin-left:0 !important;
    margin-right:0 !important;
    padding-left:0 !important;
  }
  .h-scroll-wrap{
    margin-left:0 !important;
    margin-right:0 !important;
    padding-left:0 !important;
  }
  .home-section,.platform-section,.theater-platform-section{
    margin-left:0;
    padding-left:0;
  }
}
@media (min-width:1200px){
  .container{padding-left:140px !important;}
}
.list-modal .item .overview,
.list-modal-body .item .overview,
.list-modal .item .meta.dim,
.list-modal-body .item .meta.dim,
.cw-modal-grid .item .overview,
.cw-modal-grid .item .meta.dim{
  display:none !important;
}
@media (max-width:899px){
  .tabs{
    background:rgba(18,18,24,0.55);
    -webkit-backdrop-filter:blur(12px) saturate(165%);
    backdrop-filter:blur(12px) saturate(165%);
    border-top:1px solid rgba(255,255,255,0.08);
  }
  html[data-theme="light"] .tabs{
    background:rgba(252,252,253,0.62);
    -webkit-backdrop-filter:blur(12px) saturate(165%);
    backdrop-filter:blur(12px) saturate(165%);
    border-top:1px solid rgba(0,0,0,0.06);
  }
}
@media (min-width:768px){
  .cal-week-panel{overflow:visible;}
  .cal-days-row,.cal-strip{
    display:flex !important;
    flex-wrap:nowrap !important;
    overflow-x:auto !important;
    overflow-y:visible !important;
    touch-action:pan-x pan-y !important;
    -webkit-overflow-scrolling:touch !important;
    overscroll-behavior-x:contain;
    scroll-snap-type:none;
    min-width:0;
  }
  .cal-day-col,.cal-strip-day,.cal-day-items,.cal-day-items>.item{
    touch-action:pan-x pan-y;
  }
  .cal-day-col,.cal-strip-day{
    flex:0 0 auto !important;
    flex-shrink:0 !important;
  }
}
html[data-theme="light"] .platform-card,
html[data-theme="light"] .platform-card-left,
html[data-theme="light"] .platform-card-right,
html[data-theme="light"] .platform-card-posters,
html[data-theme="light"] .cal-day-col:not(.is-today),
html[data-theme="light"] .cal-strip-day:not(.is-today),
html[data-theme="light"] .cal-day-items>.item,
html[data-theme="light"] .cal-day-items>.item.item{
  background:#fff;
  background-color:#fff;
  border-color:rgba(0,0,0,.06);
  box-shadow:0 4px 14px rgba(0,0,0,.06);
}
.platform-card-poster{position:absolute !important;}
html[data-theme="light"] .cal-day-col.is-today.is-today{background:linear-gradient(180deg,rgba(167,139,250,.2),rgba(167,139,250,.08));border-color:rgba(167,139,250,.4);box-shadow:0 8px 24px rgba(124,58,237,.15),inset 0 1px 0 rgba(255,255,255,.15);}
html[data-theme="light"] .cal-day-col.is-today.is-today .cal-num{background:#7c3aed;color:#fff;}
html[data-theme="light"] .cal-strip-day.is-today.is-today{background:rgba(124,58,237,.12);border-color:rgba(124,58,237,.28);box-shadow:none;}
html[data-theme="dark"] .cal-day-col.is-today.is-today,html:not([data-theme="light"]) .cal-day-col.is-today.is-today{background:linear-gradient(180deg,rgba(167,139,250,.22),rgba(167,139,250,.08));border:1px solid rgba(167,139,250,.4);border-radius:20px;box-shadow:0 8px 24px rgba(124,58,237,.2),inset 0 1px 0 rgba(255,255,255,.12);}
html[data-theme="dark"] .cal-strip-day.is-today.is-today,html:not([data-theme="light"]) .cal-strip-day.is-today.is-today{background:rgba(124,58,237,.18);border-color:rgba(167,139,250,.45);}
html[data-theme="light"] .platform-card-logo,
html[data-theme="light"] .platform-card-poster{
  background:transparent;
}
::selection{background:rgba(124,58,237,.28);color:inherit;}
html[data-theme="light"] ::selection{background:rgba(124,58,237,.18);}
:focus-visible{outline:2px solid rgba(167,139,250,.7);outline-offset:2px;border-radius:10px;}
button:focus-visible,a:focus-visible{outline-offset:3px;}
.poster,.cw-poster,.detail-poster{position:relative;}
.poster img,.cw-poster img,.platform-card-poster{transition:transform .35s cubic-bezier(.22,.68,.32,1),filter .35s ease;}
@media (hover:hover) and (pointer:fine){
  .item.clickable:hover>.poster img,
  .h-scroll .item:hover>.poster img,
  .cw-card:hover .cw-poster img,
  .platform-card:hover .platform-card-poster{transform:scale(1.045);}
  .platform-card:hover{transform:translateY(-2px);}
  .btn-action:hover{background:var(--glass-bg-strong,rgba(255,255,255,.08));}
}
.home-section-title{letter-spacing:.2px;}
.home-section-title::before{border-radius:99px;}
.tab{position:relative;}
.tab.active{font-weight:700;}
.btn-action,.load-more,.cal-open-btn,.cal-drop-btn,.cw-act-btn{
  transition:transform .16s cubic-bezier(.22,.68,.32,1),background-color .16s ease,box-shadow .16s ease,opacity .16s ease;
}
.btn-action:active,.load-more:active,.cal-open-btn:active,.cal-drop-btn:active{transform:scale(.96);}
.cw-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:28px 16px;min-height:0;text-align:center;width:100%;box-sizing:border-box;}
.cw-empty-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;color:rgba(167,139,250,.85);background:rgba(167,139,250,.08);border:1px solid rgba(167,139,250,.16);margin-bottom:2px;}
.cw-empty-icon svg{width:32px;height:32px;}
.cw-empty-title{font-size:.9rem;font-weight:600;letter-spacing:.01em;color:var(--text, #fff);opacity:.88;}
.cw-empty-sub{font-size:.74rem;opacity:.48;max-width:220px;line-height:1.4;}
.h-scroll > .cw-empty,.h-scroll-wrap .cw-empty{flex:1 1 100%;min-width:100%;margin:0;padding:32px 16px 28px;}
@media (max-width:767px){
  .cw-empty{padding:20px 14px 18px;gap:4px;}
  .cw-empty-icon{width:42px;height:42px;border-radius:12px;}
  .cw-empty-icon svg{width:28px;height:28px;}
  .cw-empty-title{font-size:.86rem;}
  .cw-empty-sub{font-size:.72rem;max-width:200px;}
  .h-scroll > .cw-empty,.h-scroll-wrap .cw-empty{padding:24px 14px 20px;}
}
@media (min-width:768px){
  .cw-empty{padding:40px 24px;gap:8px;max-width:420px;margin-left:auto;margin-right:auto;}
  .cw-empty-icon{width:56px;height:56px;border-radius:16px;}
  .cw-empty-icon svg{width:36px;height:36px;}
  .cw-empty-title{font-size:.98rem;}
  .cw-empty-sub{font-size:.8rem;max-width:280px;}
  .h-scroll > .cw-empty,.h-scroll-wrap .cw-empty{max-width:none;margin:0;padding:48px 24px 40px;}
  .pane .cw-empty,.grid .cw-empty{min-height:220px;}
}
.empty{padding:28px 16px;}
.empty p{opacity:.8;}
img{color:transparent;}
.poster-ph,.cw-poster-ph{background:linear-gradient(160deg,rgba(167,139,250,.12),rgba(255,255,255,.04));}
html[data-theme="light"] .poster-ph,html[data-theme="light"] .cw-poster-ph{background:linear-gradient(160deg,rgba(124,58,237,.08),rgba(0,0,0,.03));}
::-webkit-scrollbar{width:10px;height:10px;}
::-webkit-scrollbar-thumb{background:rgba(127,127,127,.28);border-radius:99px;border:2px solid transparent;background-clip:padding-box;}
::-webkit-scrollbar-thumb:hover{background:rgba(167,139,250,.45);background-clip:padding-box;}
.toast{backdrop-filter:blur(12px) saturate(165%);-webkit-backdrop-filter:blur(12px) saturate(165%);}
.chip,.douban-filter-tab,.theater-filter-tab{transition:background-color .16s ease,color .16s ease,transform .16s ease;}
.person-panel{background:var(--panel-grad,linear-gradient(165deg,#16161a 0%,#0e0e10 100%))!important;border:1px solid var(--border-strong)!important;box-shadow:0 30px 80px rgba(0,0,0,0.85)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;will-change:auto!important;}html[data-theme="dark"] .person-panel,html[data-theme="light"] .person-panel{background:var(--panel-grad,linear-gradient(165deg,#16161a 0%,#0e0e10 100%))!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;will-change:auto!important;}.person-panel,.person-panel *{-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;filter:none!important;}.person-panel-head{padding:14px 20px!important;margin:0!important;}.person-panel-name{padding-left:4px;}
.chip:active,.douban-filter-tab:active,.theater-filter-tab:active{transform:scale(.97);}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  .sk::after,
  .btn-primary,
  .home-section-title::before,
  .d-section-title::before,
  .trending-head::before,
  .sum-h3::before,
  .person-credits-title::before,
  .updated-at::before,
  .bar-fill::after,
  .cw-bar-fill::after,
  .splash-glow,
  .splash-bar-fill {
    animation: none !important;
  }
}
.item > .poster,
.cw-poster,
.platform-card-poster,
.h-scroll .item > .poster,
.trending-scroll > .item > .poster {
  overflow: hidden;
}
.item:hover > .poster img,
.cw-card:hover .cw-poster img,
.platform-card:hover .platform-card-poster,
.h-scroll .item:hover > .poster img,
.trending-scroll > .item:hover > .poster img {
  transform: scale(1.045);
  transition: transform var(--t-base) var(--ease);
}
.item:hover,
.cw-card:hover,
.platform-card:hover,
.h-scroll .item:hover,
.trending-scroll > .item:hover {
  transform: translateY(-2px);
  transition: transform var(--t-base) var(--ease), box-shadow var(--t-base) var(--ease);
}
.item:active,
.cw-card:active,
.platform-card:active,
.btn-action:active,
.btn-ghost:active,
.btn-primary:active,
.load-more:active,
.tab:active,
.cal-open-btn:active,
.cal-drop-btn:active,
.cw-act-btn:active,
.d-act:active {
  transform: scale(0.96);
  filter: brightness(0.96);
  transition-duration: var(--t-fast);
}
.cal-days-row,
.cal-strip {
  scroll-snap-type: x proximity;
}
.cal-day-col,
.cal-strip-day {
  scroll-snap-align: start;
}
html[data-theme="light"] .platform-card,
html[data-theme="light"] .platform-card:hover,
html[data-theme="light"] .platform-card:active {
  box-shadow: none !important;
}
html[data-theme="light"] .platform-card {
  background: #fff !important;
  border: 1px solid rgba(0,0,0,0.06) !important;
}
html[data-theme="light"] .cw-bar {
  background: rgba(0, 0, 0, 0.18) !important;
  height: 4px !important;
}
html[data-theme="light"] .cw-bar-fill {
  background: linear-gradient(90deg, #7c3aed, #a78bfa) !important;
  box-shadow: 0 0 6px rgba(124, 58, 237, 0.45);
}
.summary-head,
.summary-head h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 2px;
}
.summary-head h2::before,
.summary-head::before {
  content: '';
  width: 3px;
  height: 16px;
  background: linear-gradient(180deg, #a78bfa, #7c3aed);
  border-radius: 2px;
  flex-shrink: 0;
}
html[data-theme="light"] .summary-head h2::before,
html[data-theme="light"] .summary-head::before {
  background: linear-gradient(180deg, #7c3aed, #a78bfa);
}
.summary-head {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-start !important;
  padding: 14px 20px 14px 22px !important;
  text-align: left !important;
}
.summary-head h2,
.summary-head .summary-title {
  margin: 0 !important;
  padding: 0 !important;
  text-align: left !important;
  flex: 1 1 auto;
  min-width: 0;
}
.summary-close,
.summary-head .modal-close,
.summary-head button {
  margin-left: auto !important;
  flex-shrink: 0;
}
.summary-head h2::before,
.summary-head::before,
.summary-title::before {
  content: none !important;
  display: none !important;
}
@media (max-width:767px){
  .platform-card{width:min(46vw,180px);height:72px;border-radius:12px;overflow:hidden;}
  .platform-card-logo{width:46px;height:46px;}
  .platform-card-posters{width:110px;height:72px;right:0;}
  .platform-card-poster{width:38px;height:54px;margin-top:-27px;}
  .platform-card-poster.p0{right:4px;}
  .platform-card-poster.p1{right:28px;}
  .platform-card-poster.p2{right:48px;}
  .platform-card-left{padding:4px 2px 4px 8px;}
}
@media (min-width:768px){
  #search-results .trending-scroll > .item .overview,
  #search-results .h-scroll > .item .overview {
    display: -webkit-box !important;
    -webkit-line-clamp: 2 !important;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 0.74rem;
    color: var(--text-dim);
    margin-top: 4px;
    line-height: 1.4;
    max-height: 2.8em;
  }
  #search-results .trending-scroll > .item .info,
  #search-results .h-scroll > .item .info {
    min-height: 0;
  }
}
#search .search-bar,
#search-results {
  margin-left: 0;
  margin-right: 0;
}
#search-results .trending-section,
#search-results .trending-body,
#search-results .trending-scroll,
#search-results .h-scroll {
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  width: 100% !important;
  box-sizing: border-box;
}
#search-results .trending-scroll,
#search-results .h-scroll {
  padding-left: 0 !important;
  padding-right: 0 !important;
}
#search-results:has(.trending-section) {
  display: block !important;
  width: 100% !important;
  max-width: 100% !important;
  grid-template-columns: none !important;
  padding: 0 !important;
  margin: 0 !important;
}
#search-results .trending-section {
  width: 100% !important;
  max-width: 100% !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  grid-column: 1 / -1 !important;
}
#search-results .trending-body,
#search-results .trending-scroll,
#search-results .h-scroll {
  width: 100% !important;
  max-width: 100% !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  box-sizing: border-box;
}
#search-results:not(:has(.trending-section)) {
  display: grid !important;
}
#search-results > .item {
  max-width: 100%;
  overflow: hidden;
}
#search-results > .item > .poster img {
  max-width: 100%;
  height: auto;
  object-fit: cover;
}
@media (min-width:768px){
  .hist-day-grid,
  #history .hist-day-grid {
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    gap: 14px !important;
    padding: 4px 2px 12px !important;
    scroll-snap-type: x proximity;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
  }
  .hist-day-grid > .item,
  #history .hist-day-grid > .item {
    flex: 0 0 auto !important;
    width: calc(var(--poster-card-w, 160px) + 8px) !important;
    max-width: calc(var(--poster-card-w, 160px) + 8px) !important;
    flex-direction: column !important;
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    padding: 0 !important;
    border-radius: 0 !important;
    scroll-snap-align: start;
  }
  .hist-day-grid > .item > .poster,
  #history .hist-day-grid > .item > .poster {
    width: 100% !important;
    height: auto !important;
    max-width: none !important;
    aspect-ratio: 2/3 !important;
    border-radius: 12px !important;
  }
  .hist-day-grid > .item .info,
  #history .hist-day-grid > .item .info {
    padding: 8px 4px 0 !important;
    background: transparent !important;
  }
  .hist-day-grid > .item .overview,
  #history .hist-day-grid > .item .overview {
    display: -webkit-box !important;
    -webkit-line-clamp: 2 !important;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 0.74rem;
    margin-top: 4px;
  }
}
@media (max-width:767px){
  #search-results > .item,
  #search-results .item:not(.trending-scroll .item) {
    background: var(--surface-1, rgba(255,255,255,.04)) !important;
    border: 1px solid var(--border, rgba(255,255,255,.08)) !important;
    border-radius: 14px !important;
    box-shadow: 0 2px 8px rgba(0,0,0,.06) !important;
    padding: 10px !important;
    flex-direction: row !important;
    gap: 12px !important;
    width: 100% !important;
    max-width: none !important;
  }
  html[data-theme="light"] #search-results > .item {
    background: rgba(0,0,0,.03) !important;
    border-color: rgba(0,0,0,.06) !important;
  }
  #search-results > .item > .poster {
    width: 72px !important;
    min-width: 72px !important;
    max-width: 72px !important;
    height: 108px !important;
    aspect-ratio: auto !important;
    border-radius: 10px !important;
    flex-shrink: 0 !important;
  }
  #search-results > .item .info {
    flex: 1 !important;
    padding: 0 !important;
    display: flex !important;
    flex-direction: column !important;
    justify-content: center !important;
  }
  #watchlist .grid > .item .name,
  #watchlist-grid > .item .name,
  .hist-day-grid .item .name,
  #search-results > .item .name,
  #search-results .trending-scroll > .item .name,
  #search-results .h-scroll > .item .name {
    font-size: 0.95rem !important;
    font-weight: 700 !important;
    line-height: 1.3 !important;
  }
  #watchlist .grid > .item .meta,
  #watchlist-grid > .item .meta,
  .hist-day-grid .item .meta,
  #search-results > .item .meta,
  #search-results .trending-scroll > .item .meta,
  #search-results .h-scroll > .item .meta {
    font-size: 0.75rem !important;
    margin-top: 2px !important;
  }
  #watchlist .grid > .item .overview,
  #watchlist-grid > .item .overview,
  .hist-day-grid .item .overview,
  #search-results > .item .overview,
  #search-results .trending-scroll > .item .overview,
  #search-results .h-scroll > .item .overview {
    font-size: 0.75rem !important;
    -webkit-line-clamp: 2 !important;
    line-height: 1.45 !important;
    margin-top: 4px !important;
  }
}
@media (max-width:767px){
  .d-section .grid > .item {
    display: flex !important;
    flex-direction: row !important;
    align-items: flex-start !important;
    gap: 12px !important;
    width: 100% !important;
    max-width: none !important;
    padding: 10px !important;
    background: var(--surface-1, rgba(255,255,255,.04)) !important;
    border: 1px solid var(--border, rgba(255,255,255,.08)) !important;
    border-radius: 14px !important;
    box-shadow: 0 2px 8px rgba(0,0,0,.06) !important;
    margin-bottom: 10px;
  }
  html[data-theme="light"] .d-section .grid > .item {
    background: rgba(0,0,0,.03) !important;
    border-color: rgba(0,0,0,.06) !important;
  }
  .d-section .grid > .item > .poster {
    width: 72px !important;
    min-width: 72px !important;
    max-width: 72px !important;
    height: 108px !important;
    aspect-ratio: auto !important;
    border-radius: 10px !important;
    flex-shrink: 0 !important;
  }
  .d-section .grid > .item .info {
    flex: 1 !important;
    min-width: 0 !important;
    padding: 0 !important;
    display: flex !important;
    flex-direction: column !important;
    justify-content: center !important;
  }
  .d-section .grid > .item .name {
    font-size: 0.95rem !important;
    font-weight: 700 !important;
    line-height: 1.3 !important;
  }
  .d-section .grid > .item .meta {
    font-size: 0.75rem !important;
    margin-top: 2px !important;
  }
  .d-section .grid > .item .overview {
    display: -webkit-box !important;
    -webkit-line-clamp: 2 !important;
    -webkit-box-orient: vertical !important;
    overflow: hidden !important;
    font-size: 0.75rem !important;
    color: var(--text-dim) !important;
    margin-top: 4px !important;
    line-height: 1.45 !important;
  }
}
.cw-foot-left,
.cw-foot-right {
  font-weight: 700 !important;
  font-size: 0.7rem !important;
}
.cw-watching {
  font-weight: 600;
}
.cw-watching {
  overflow: hidden;
}
.cw-watching > span {
  display: inline-block;
  max-width: 100%;
  vertical-align: top;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cw-watching.is-marquee > span {
  max-width: none;
  overflow: visible;
  text-overflow: clip;
  animation: cwTitleMarquee var(--cw-mq-dur, 9s) ease-in-out infinite alternate;
  animation-delay: 1.4s;
  will-change: transform;
}
@keyframes cwTitleMarquee {
  0%, 12% { transform: translateX(0); }
  88%, 100% { transform: translateX(var(--cw-mq-shift, 0px)); }
}
@media (prefers-reduced-motion: reduce) {
  .cw-watching.is-marquee > span {
    animation: none;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
html[data-theme="light"] .cw-bar {
  background: rgba(0,0,0,0.22) !important;
  height: 4px !important;
}
html[data-theme="light"] .cw-bar-fill {
  background: linear-gradient(90deg,#6d28d9,#a78bfa) !important;
  box-shadow: 0 0 8px rgba(124,58,237,0.5);
}
.cal-days-row,
.cal-strip {
  scroll-snap-type: x proximity;
}
.cal-day-col,
.cal-strip-day {
  scroll-snap-align: start;
}
.cal-week-tab {
  font-weight: 700;
  padding: 8px 18px;
}
.cal-week-tab.is-on {
  box-shadow: 0 4px 14px rgba(124,58,237,0.35);
}
.season-item.open {
  scroll-margin-top: 12px;
}
.sk-poster { aspect-ratio: 2/3; }
.sk-card { min-height: 180px; }
.empty, .board-empty {
  padding: 32px 16px;
}
.empty p, .board-empty-s {
  font-size: 0.88rem;
  line-height: 1.5;
}
.item, .platform-card, .cal-day-col {
  content-visibility: auto;
  contain-intrinsic-size: auto 220px;
}
.h-scroll .cw-card,
.h-scroll .item.cw-card {
  content-visibility: visible;
  contain-intrinsic-size: none;
}
.h-scroll .item:not(.cw-card) {
  width: calc(var(--poster-card-w) - 18px);
  max-width: calc(var(--poster-card-w) - 18px);
}
@media (min-width: 768px) {
  .h-scroll .item:not(.cw-card) {
    width: calc(var(--poster-card-w) + 18px);
    max-width: calc(var(--poster-card-w) + 18px);
  }
  #watchlist .grid,
  #history .grid,
  #search .grid {
    grid-template-columns: repeat(auto-fill, calc(var(--poster-card-w) + 20px));
    justify-content: start;
  }
@media (min-width:768px){
  #watchlist .grid > .item,
  #history .grid > .item,
  #search .grid > .item,
  #search-results .grid > .item {
    background: transparent;
    border: none;
    box-shadow: none;
    padding: 0;
    border-radius: 0;
    display: flex;
    flex-direction: column;
    gap: 0;
    overflow: visible;
  }
  #watchlist .grid > .item > .poster,
  #history .grid > .item > .poster,
  #search .grid > .item > .poster,
  #search-results .grid > .item > .poster {
    width: 100%;
    height: auto;
    max-width: none;
    aspect-ratio: 2/3;
    border-radius: var(--poster-radius, 12px);
    box-shadow: var(--e-poster, 0 4px 12px rgba(0,0,0,.25));
  }
  #watchlist .grid > .item .info,
  #history .grid > .item .info,
  #search .grid > .item .info,
  #search-results .grid > .item .info {
    padding: 8px 4px 0;
    background: transparent;
  }
  #watchlist .grid > .item .overview,
  #history .grid > .item .overview,
  #search .grid > .item .overview,
  #search-results .grid > .item .overview {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 0.74rem;
    color: var(--text-dim);
    margin-top: 4px;
    line-height: 1.4;
  }
}
  #search .trending-scroll > .item {
    width: calc(var(--poster-card-w) + 18px);
    max-width: calc(var(--poster-card-w) + 18px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .sk::after,
  .btn-primary,
  .splash-glow,
  .splash-bar-fill,
  .home-section-title::before,
  .updated-at::before {
    animation: none !important;
  }
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
.d-section-title {
  cursor: default;
}
.seasons-block {
  margin: 2px 0 8px;
}
.season-pick {
  position: relative;
  display: inline-block;
  z-index: 30;
}
.season-pick-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  max-width: min(72vw, 520px);
  background: none;
  border: 0;
  padding: 7px 12px;
  margin-left: -12px;
  border-radius: 12px;
  color: var(--text);
  font-size: 1.12rem;
  font-weight: 700;
  cursor: pointer;
}
.season-pick-btn:hover {
  background: var(--hover-bg);
}
.season-pick-cur {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.collection-section .d-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.collection-section .collection-label {
  flex: none;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #fff;
  background: linear-gradient(135deg, #7c3aed, #a78bfa);
  padding: 2px 8px;
  border-radius: 6px;
  line-height: 1.4;
}
html[data-theme="light"] .collection-section .collection-label {
  color: #fff;
}
.collection-section .collection-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.collection-section .collection-count,
.collection-block .collection-count {
  flex: none;
  margin-left: 0;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--text-mute, #a1a1aa);
  background: rgba(127, 127, 127, 0.12);
  border: 1px solid rgba(127, 127, 127, 0.16);
}
.collection-block {
  margin: 0;
}
.collection-block .ep-grid {
  margin-top: 4px;
}
.collection-block .ep-card.current-ep {
  cursor: default;
  pointer-events: none;
}
.season-pick-btn .chev {
  flex-shrink: 0;
  opacity: 0.55;
  transition: transform 0.2s ease;
}
.season-pick.open .season-pick-btn .chev {
  transform: rotate(180deg);
}
.season-pick-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: -12px;
  min-width: 250px;
  max-width: min(80vw, 340px);
  background: var(--modal-bg, var(--surface));
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 10px;
  box-shadow: var(--shadow-card);
  display: none;
  z-index: 60;
}
.season-pick.open .season-pick-menu {
  display: block;
}
.season-pick-label {
  font-size: 0.8rem;
  color: var(--text-mute);
  padding: 2px 12px 8px;
}
.season-pick-opt {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 12px;
  border-radius: 12px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text);
}
.season-pick-opt:hover {
  background: var(--hover-bg);
}
.season-pick-tick {
  flex: none;
  width: 18px;
  color: var(--text);
  font-weight: 700;
  text-align: center;
}
.season-pick-opt.on .season-pick-tick::before {
  content: '✓';
}
.season-pick-name {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.season-pick-meta {
  flex: none;
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--text-mute);
}
.ep-grid {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
  gap: 14px;
  margin-top: 14px;
  padding: 2px 2px 8px;
  scroll-snap-type: x proximity;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
}
.ep-card {
  position: relative;
  flex: none;
  width: min(230px, 62vw);
  min-width: 0;
  cursor: pointer;
  scroll-snap-align: start;
}
.ep-card-still {
  position: relative;
  aspect-ratio: 16 / 9;
  border-radius: 14px;
  overflow: hidden;
  background: var(--surface-3);
}
.ep-card-still img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.25s ease;
}
.ep-card:hover .ep-card-still img {
  transform: scale(1.04);
}
.ep-runtime {
  position: absolute;
  left: 8px;
  bottom: 8px;
  z-index: 3;
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.66);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.02em;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55);
  pointer-events: none;
}
html .seasons-block .season-body,
html[data-theme="light"] .seasons-block .season-body {
  background: transparent;
  border-top: 0;
}
, .ep-still-ph {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.7rem;
  opacity: 0.45;
}
.ep-bg-fallback {
  opacity: 1;
  filter: brightness(0.88);
}
.ep-card-title {
  margin-top: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ep-num {
  opacity: 0.75;
}
.ep-card-meta {
  margin-top: 3px;
  font-size: 0.76rem;
  color: var(--text-mute);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ep-check {
  position: absolute;
  right: 7px;
  bottom: 7px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.52);
  color: #fff;
  cursor: pointer;
  z-index: 2;
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  transition: transform 0.15s ease, background 0.15s ease;
}
.ep-check svg {
  width: 12px;
  height: 12px;
}
.ep-check:hover {
  transform: scale(1.12);
}
.ep-check.watched {
  background: var(--success);
}
.ep-check:disabled {
  opacity: 0.65;
  cursor: default;
  transform: none;
}
.ep-poster-play {
  z-index: 3;
}
.ep-quick-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 6px 0 0 12px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-dim);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
.ep-quick-btn:hover {
  background: var(--hover-bg);
  color: var(--text);
}
.ep-quick-panel {
  display: none;
  grid-template-columns: repeat(auto-fill, minmax(40px, 1fr));
  gap: 8px;
  margin-top: 12px;
  padding: 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  width: 100%;
  box-sizing: border-box;
  max-height: min(236px, 42vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.ep-quick-panel::-webkit-scrollbar {
  width: 6px;
}
.ep-quick-panel::-webkit-scrollbar-thumb {
  background: var(--border-strong, rgba(128, 128, 128, 0.4));
  border-radius: 3px;
}
.seasons-block.quick-open .ep-quick-panel {
  display: grid;
}
.ep-quick-empty {
  grid-column: 1 / -1;
  font-size: 0.8rem;
  color: var(--text-mute);
  text-align: center;
  padding: 4px 0;
}
.ep-quick-chip {
  height: 34px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.ep-quick-chip:hover {
  background: var(--hover-bg);
}
.ep-quick-chip.watched {
  background: var(--accent-soft, rgba(124, 58, 237, 0.12));
  border-color: transparent;
  color: var(--success);
}
@keyframes epJumpFlash {
  0%, 55% {
    box-shadow: 0 0 0 3px var(--accent, #7c3aed);
  }
  100% {
    box-shadow: none;
  }
}
.ep-card.jump-flash .ep-card-still {
  animation: epJumpFlash 1.5s ease;
  border-radius: 14px;
}
.ep-card.current-ep .ep-card-still {
  box-shadow: 0 0 0 3px var(--accent, #7c3aed);
  border-radius: 14px;
  animation: none;
}
.ep-card.current-ep .ep-card-title {
  color: var(--accent, #7c3aed);
  font-weight: 600;
}
.hero-left {
  gap: 11px;
}
.hero-left .hero-text {
  flex-direction: row;
  align-items: center;
  gap: 0;
}
.hero-avatar {
  position: relative;
  border: 2px solid transparent;
  background: var(--surface-2, #16161a);
  background:
    linear-gradient(var(--surface-2, #16161a), var(--surface-2, #16161a))
      padding-box,
    conic-gradient(
        from 150deg,
        #8b5cf6 0%,
        #ec4899 34%,
        #38bdf8 68%,
        #8b5cf6 100%
      )
      border-box;
  box-shadow:
    0 6px 16px -9px rgba(139, 92, 246, 0.45),
    0 0 0 1px rgba(255, 255, 255, 0.05) inset;
  pointer-events: none;
  cursor: default;
}
.hero-avatar::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: linear-gradient(
    155deg,
    rgba(255, 255, 255, 0.25),
    rgba(255, 255, 255, 0) 45%
  );
  opacity: 0.3;
  pointer-events: none;
}
.hero-avatar img,
.hero-avatar-ph {
  border-radius: 50%;
}
.hero-avatar-ph {
  color: rgba(255, 255, 255, 0.95);
}
.hero-avatar-ph svg {
  width: 46%;
  height: 46%;
}
#updated-at {
  position: static;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  padding: 5px 11px 5px 10px;
  min-height: 27px;
  border-radius: 999px;
  background: var(--surface-2, rgba(127, 127, 127, 0.08));
  background: color-mix(in srgb, var(--text, #f4f4f5) 6%, transparent);
  border: 1px solid var(--border, rgba(127, 127, 127, 0.16));
  border-color: color-mix(in srgb, var(--text, #f4f4f5) 9%, transparent);
  -webkit-backdrop-filter: blur(10px) saturate(1.2);
  backdrop-filter: blur(10px) saturate(1.2);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 7%, transparent);
  color: var(--text-dim, #a1a1aa);
  font-size: 0.73rem;
  font-weight: 500;
  letter-spacing: 0.01em;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
  white-space: nowrap;
  transition:
    color 0.3s ease,
    background-color 0.3s ease,
    border-color 0.3s ease;
}
#updated-at::before {
  position: static;
  margin: 0;
  width: 6px;
  height: 6px;
  flex: none;
  content: "";
  border-radius: 50%;
  background: var(--text-mute, #a1a1aa);
  opacity: 0.9;
  animation: none;
  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease;
}
#updated-at.src-live {
  color: var(--text, #f4f4f5);
}
#updated-at.src-live::before {
  background: #34d399;
  box-shadow:
    0 0 0 3px rgba(52, 211, 153, 0.12),
    0 0 9px rgba(52, 211, 153, 0.5);
  animation: mtDotBreath 2.6s ease-in-out infinite;
}
#updated-at.src-cache {
  color: var(--text-dim, #a1a1aa);
}
#updated-at.src-cache::before {
  background: #a78bfa;
  opacity: 0.85;
  box-shadow: none;
  animation: none;
}
@keyframes mtDotBreath {
  0%,
  100% {
    box-shadow:
      0 0 0 3px rgba(52, 211, 153, 0.1),
      0 0 8px rgba(52, 211, 153, 0.35);
  }
  50% {
    box-shadow:
      0 0 0 5px rgba(52, 211, 153, 0.05),
      0 0 14px rgba(52, 211, 153, 0.55);
  }
}
html[data-theme="light"] #updated-at {
  background: var(--surface-2, #f4f4f5);
  background: color-mix(in srgb, #0f172a 3.5%, #ffffff);
  border-color: color-mix(in srgb, #0f172a 7%, transparent);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}
html.scrolling .top-sticky { background: rgba(18, 18, 24, 0.96); }
html.scrolling[data-theme="light"] .top-sticky { background: rgba(252, 252, 253, 0.96); }
html.scrolling .tabs { background: rgba(12, 12, 16, 0.96); }
html.scrolling[data-theme="light"] .tabs { background: rgba(252, 252, 253, 0.96); }
.modal-shell,.list-modal-panel,.cw-sheet-panel,.summary-panel,
.person-panel,.show-cal-panel,.confirm-panel { will-change: auto; }
html[data-theme="dark"] .cal-day-col:not(.is-today),
html:not([data-theme="light"]) .cal-day-col:not(.is-today) {
  background: var(--surface-1, rgba(255,255,255,.04)) !important;
  border: 1px solid var(--border, rgba(255,255,255,.08)) !important;
  border-radius: 14px !important;
  box-shadow: 0 2px 8px rgba(0,0,0,.06) !important;
}
html[data-theme="dark"] .cal-strip-day:not(.is-today):not(.is-on),
html:not([data-theme="light"]) .cal-strip-day:not(.is-today):not(.is-on) {
  background: var(--surface-1, rgba(255,255,255,.04)) !important;
  border: 1px solid var(--border, rgba(255,255,255,.08)) !important;
  border-radius: 14px !important;
  box-shadow: 0 2px 8px rgba(0,0,0,.06) !important;
}
.cal-day-col.is-past .poster{position:relative;}
.cal-day-col.is-past .poster::after{
  content:"";
  position:absolute;
  inset:0;
  background:rgba(0,0,0,.45);
  border-radius:inherit;
  pointer-events:none;
}
.cal-day-col.is-past .item{opacity:.85;}
.cal-day-col.is-past .name,.cal-day-col.is-past .meta{opacity:.7;}
html[data-theme="light"],html[data-theme="light"] body{background:#ffffff !important;color:#18181b !important;}
html[data-theme="light"] body::before{background:none !important;}
html[data-theme="light"] .top-sticky{background:rgba(243,243,245,.94) !important;}
html[data-theme="light"] .tabs{background:rgba(255,255,255,.94) !important;}
html[data-theme="light"] .container,html[data-theme="light"] .pane{background:transparent !important;}
.cal-day-col.is-past .poster{position:relative !important;}
.cal-day-col.is-past .poster img{filter:brightness(.42) saturate(.7) !important;}
.cal-day-col.is-past .poster::after{content:"" !important;display:block !important;position:absolute !important;inset:0 !important;background:rgba(0,0,0,.35) !important;pointer-events:none !important;border-radius:inherit !important;z-index:3 !important;}
.item .name,.item .meta{transform:translateZ(0);-webkit-transform:translateZ(0);backface-visibility:hidden;-webkit-font-smoothing:antialiased !important;}
.item .name{color:#fff !important;-webkit-text-stroke:0 !important;text-shadow:0 1px 2px rgba(0,0,0,.6) !important;}
.item .meta{color:rgba(255,255,255,.96) !important;-webkit-text-stroke:0 !important;text-shadow:0 1px 2px rgba(0,0,0,.5) !important;}
html[data-theme="light"] .item .name{color:#18181b !important;-webkit-text-stroke:0 !important;text-shadow:none !important;}
html[data-theme="light"] .item .meta{color:#3f3f46 !important;-webkit-text-stroke:0 !important;text-shadow:none !important;}
.summary-head h2,.summary-title,.sum-label,.sum-life-title,.sum-life-label,.sum-stat-label,.sum-chip,.sum-h3,.sum-row-title,.sum-year,.sum-row-meta,.sum-muted,.sum-period-btn,.sum-nav-btn{transform:translateZ(0);-webkit-transform:translateZ(0);backface-visibility:hidden;-webkit-font-smoothing:antialiased !important;}
.summary-head h2,.summary-title,.sum-label,.sum-life-title,.sum-life-label,.sum-stat-label,.sum-chip,.sum-h3,.sum-row-title,.sum-year,.sum-row-meta,.sum-muted,.sum-period-btn,.sum-nav-btn{-webkit-text-stroke:0 !important;text-shadow:0 1px 2px rgba(0,0,0,.55) !important;}
.sum-row-title{-webkit-text-stroke:0 !important;}
html[data-theme="light"] .summary-head h2,html[data-theme="light"] .summary-title,html[data-theme="light"] .sum-label,html[data-theme="light"] .sum-life-title,html[data-theme="light"] .sum-life-label,html[data-theme="light"] .sum-stat-label,html[data-theme="light"] .sum-chip,html[data-theme="light"] .sum-h3,html[data-theme="light"] .sum-row-title,html[data-theme="light"] .sum-year,html[data-theme="light"] .sum-row-meta,html[data-theme="light"] .sum-muted,html[data-theme="light"] .sum-period-btn,html[data-theme="light"] .sum-nav-btn{-webkit-text-stroke:0 !important;text-shadow:none !important;}
.up-item{width:calc(var(--poster-card-w) - 18px) !important;max-width:calc(var(--poster-card-w) - 18px) !important;}
@media (min-width:768px){.up-item{width:calc(var(--poster-card-w) + 18px) !important;max-width:calc(var(--poster-card-w) + 18px) !important;}}
#search-results .trending-scroll>.item,#search-results .h-scroll>.item,
#search-results>.item,#search-results .item:not(.trending-scroll .item),
.hist-day-grid .item,#watchlist .grid>.item,#watchlist-grid>.item,#progress-grid>.item{
  background:transparent !important;
  background-image:none !important;
  border-color:transparent !important;
  box-shadow:none !important;
}
#search-results .trending-scroll>.item:hover,#search-results .h-scroll>.item:hover,
#search-results>.item:hover,#search-results .item:not(.trending-scroll .item):hover,
.hist-day-grid .item:hover,#watchlist .grid>.item:hover,#watchlist-grid>.item:hover,#progress-grid>.item:hover{
  background:transparent !important;
  border-color:transparent !important;
  box-shadow:none !important;
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  html:not([data-theme="light"]) .top-sticky { background: rgba(18,18,24,0.97) !important; }
  html[data-theme="light"] .top-sticky { background: rgba(243,243,245,0.97) !important; }
}
${INLINE_CRITICAL_CSS}
`;
  return __pageStylesCache;
}
