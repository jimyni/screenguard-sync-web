// Rules shared by every ScreenGuard client. No DOM, no platform APIs.
// windows/sync/core.py and supabase/schema.sql implement the same evaluate();
// tests/vectors.json keeps them in agreement.

export const PRESETS = [
  { id: "instagram", name: "Instagram", domains: ["instagram.com"], androidPackages: ["com.instagram.android"], windowsExes: ["Instagram.exe"], iosUrl: "instagram://" },
  { id: "tiktok", name: "TikTok", domains: ["tiktok.com"], androidPackages: ["com.zhiliaoapp.musically", "com.ss.android.ugc.trill"], windowsExes: ["TikTok.exe"], iosUrl: "snssdk1233://" },
  { id: "youtube", name: "YouTube", domains: ["youtube.com", "youtu.be"], androidPackages: ["com.google.android.youtube"], windowsExes: [], iosUrl: "youtube://" },
  { id: "facebook", name: "Facebook", domains: ["facebook.com"], androidPackages: ["com.facebook.katana"], windowsExes: ["Facebook.exe"], iosUrl: "fb://" },
  { id: "x", name: "X (Twitter)", domains: ["x.com", "twitter.com"], androidPackages: ["com.twitter.android"], windowsExes: [], iosUrl: "twitter://" },
  { id: "reddit", name: "Reddit", domains: ["reddit.com"], androidPackages: ["com.reddit.frontpage"], windowsExes: [], iosUrl: "reddit://" },
  { id: "snapchat", name: "Snapchat", domains: ["snapchat.com"], androidPackages: ["com.snapchat.android"], windowsExes: [], iosUrl: "snapchat://" },
  { id: "netflix", name: "Netflix", domains: ["netflix.com"], androidPackages: ["com.netflix.mediaclient"], windowsExes: ["Netflix.exe"], iosUrl: "nflx://" },
  { id: "twitch", name: "Twitch", domains: ["twitch.tv"], androidPackages: ["tv.twitch.android.app"], windowsExes: ["Twitch.exe"], iosUrl: "twitch://" },
  { id: "discord", name: "Discord", domains: ["discord.com"], androidPackages: ["com.discord"], windowsExes: ["Discord.exe"], iosUrl: "discord://" },
];

export const DEFAULT_DOC = {
  schema: 1,
  items: [],
  challenge: { type: "math", count: 3, difficulty: "easy" }, // type: math | none
  pauseSeconds: 5,
  unlockMinutes: 10,
  message: "",
  reflection: "",
  adultProtection: false,
  closeBlocked: false, // browser extension: close tabs on fully blocked sites instead of showing the gate
  blockExtensionsPage: false, // browser extension: keep people off chrome://extensions
  syncUsage: false, // send daily screen time to the server so devices can show each other's
};

const clampInt = (v, lo, hi, dflt) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && v !== null && v !== "" ? Math.min(hi, Math.max(lo, n)) : dflt;
};
const strings = (a) => [...new Set((Array.isArray(a) ? a : []).map((s) => String(s).trim()).filter(Boolean))];
const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

/** "https://www.Instagram.com/reels" -> "instagram.com"; "" when it isn't a domain. */
export function cleanDomain(input) {
  const host = String(input).trim().toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/[/?#].*$/, "").replace(/:\d+$/, "")
    .replace(/^www\./, "").replace(/\.$/, "");
  return /^([a-z0-9_]([a-z0-9_-]*[a-z0-9])?\.)+[a-z0-9-]{2,}$/.test(host) ? host : "";
}

export const newItem = (over = {}) => ({
  id: "i" + Math.random().toString(36).slice(2, 10),
  name: "", enabled: true, mode: "challenge", // challenge | block
  domains: [], androidPackages: [], windowsExes: [], iosUrl: "",
  schedules: [], opensPerDay: 0, unlockMinutes: null, ...over,
});

/**
 * Moves a website into `target`, out of whatever group had it, so a site never follows two sets of rules.
 * A group that is only about that site (one site, or an untouched preset) brings its apps along.
 */
export function moveSite(doc, domain, target) {
  if (target.domains.includes(domain)) return;
  const from = doc.items.find((i) => i !== target && i.domains.includes(domain));
  const preset = from && PRESETS.find((p) => p.id === from.id);
  if (from && from.domains.every((d) => d === domain || (preset?.domains.includes(domain) && preset.domains.includes(d)))) return mergeInto(doc, from, target);
  if (from) from.domains = from.domains.filter((d) => d !== domain);
  target.domains.push(domain);
}

/** Everything in `from` now follows the rules of `target`. */
export function mergeInto(doc, from, target) {
  for (const k of ["domains", "androidPackages", "windowsExes"]) target[k] = [...new Set([...target[k], ...from[k]])];
  target.iosUrl ||= from.iosUrl;
  doc.items = doc.items.filter((i) => i !== from);
}

/** Puts a website on the strict list, keeping the entry it already had when that entry is only about this site. */
export function blockStrictly(doc, domain) {
  const own = doc.items.find((i) => i.domains.includes(domain));
  if (own?.mode === "block") return void (own.enabled = true);
  const item = newItem({ name: domain, mode: "block" });
  moveSite(doc, domain, item);
  if (own && !doc.items.includes(own)) return void doc.items.push({ ...own, mode: "block", enabled: true });
  doc.items.push(item);
}

/** Fills gaps and drops nonsense so an old or damaged document can't crash a client. */
export function normalize(raw) {
  const d = raw && typeof raw === "object" ? raw : {};
  const c = d.challenge || {};
  const seen = new Set();
  return {
    schema: 1,
    items: (Array.isArray(d.items) ? d.items : []).filter((i) => i && i.id && !seen.has(i.id) && seen.add(i.id)).map((i) => ({
      id: String(i.id),
      name: String(i.name || i.domains?.[0] || "Untitled").slice(0, 60),
      enabled: i.enabled !== false,
      mode: i.mode === "block" ? "block" : "challenge",
      domains: strings(i.domains).map(cleanDomain).filter(Boolean),
      androidPackages: strings(i.androidPackages),
      windowsExes: strings(i.windowsExes),
      iosUrl: /^(?!javascript:|data:|file:|blob:)[a-z][a-z0-9+.-]*:/i.test(i.iosUrl || "") ? i.iosUrl : "",
      schedules: (Array.isArray(i.schedules) ? i.schedules : [])
        .filter((s) => s && isTime(s.start) && isTime(s.end) && Array.isArray(s.days) && s.days.length)
        .map((s) => ({ days: s.days.map(Number).filter((n) => n >= 0 && n <= 6), start: s.start, end: s.end })),
      opensPerDay: clampInt(i.opensPerDay, 0, 999, 0),
      unlockMinutes: clampInt(i.unlockMinutes, 1, 720, null),
    })),
    challenge: {
      type: c.type === "none" ? "none" : "math",
      count: clampInt(c.count, 1, 20, 3),
      difficulty: ["easy", "medium", "hard"].includes(c.difficulty) ? c.difficulty : "easy",
    },
    pauseSeconds: clampInt(d.pauseSeconds, 0, 300, 5),
    unlockMinutes: clampInt(d.unlockMinutes, 1, 720, 10),
    message: String(d.message || "").slice(0, 300),
    reflection: String(d.reflection || "").slice(0, 300),
    adultProtection: d.adultProtection === true,
    closeBlocked: d.closeBlocked === true,
    blockExtensionsPage: d.blockExtensionsPage === true,
    syncUsage: d.syncUsage === true,
  };
}

const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** day: 0=Mon..6=Sun, minute: minutes since midnight. No windows = always active. */
export function scheduleActive(schedules, day, minute) {
  if (!schedules || !schedules.length) return true;
  const prev = (day + 6) % 7;
  return schedules.some((s) => {
    const a = mins(s.start), b = mins(s.end);
    if (b > a) return s.days.includes(day) && minute >= a && minute < b;
    return (s.days.includes(day) && minute >= a) || (s.days.includes(prev) && minute < b);
  });
}

export const localClock = (date = new Date()) => ({
  day: (date.getDay() + 6) % 7, minute: date.getHours() * 60 + date.getMinutes(),
});

/** -> "open" | "gate" | "limit" | "blocked" */
export function evaluate(item, { day, minute, opens = 0, unlocked = false }) {
  if (item.enabled === false) return "open";
  if (!scheduleActive(item.schedules, day, minute)) return "open";
  if (item.mode === "block") return "blocked";
  if (unlocked) return "open";
  if (item.opensPerDay > 0 && opens >= item.opensPerDay) return "limit";
  return "gate";
}

/** State of an item from a cached snapshot {doc, opens, unlocks, day, skew}. */
export function itemState(snap, item, now = Date.now()) {
  const date = new Date(now);
  return evaluate(item, {
    ...localClock(date),
    opens: snap.day === dayKey(date) ? snap.opens?.[item.id] || 0 : 0,
    unlocked: (snap.unlocks?.[item.id] || 0) > now + (snap.skew || 0),
  });
}

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const hostMatches = (host, domain) => host === domain || host.endsWith("." + domain);

export function itemForHost(doc, host) {
  host = host.toLowerCase().replace(/^www\./, "");
  return doc.items.find((i) => i.domains.some((d) => hostMatches(host, d))) || null;
}

const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

export function mathProblem(difficulty = "easy") {
  const op = ["+", "−", "×"][rnd(0, 2)];
  const R = {
    easy: { add: [2, 20], a: [2, 9], b: [2, 5] },
    medium: { add: [11, 99], a: [3, 12], b: [3, 12] },
    hard: { add: [101, 899], a: [12, 39], b: [4, 12] },
  }[difficulty] || { add: [2, 20], a: [2, 9], b: [2, 5] };
  if (op === "×") { const a = rnd(...R.a), b = rnd(...R.b); return { text: `${a} × ${b}`, answer: a * b }; }
  let a = rnd(...R.add), b = rnd(...R.add);
  if (op === "−") { if (b > a) [a, b] = [b, a]; return { text: `${a} − ${b}`, answer: a - b }; }
  return { text: `${a} + ${b}`, answer: a + b };
}
