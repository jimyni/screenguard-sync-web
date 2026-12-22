// Combining screen time from several devices. No DOM.

const PC_BROWSERS = new Set(["chrome", "msedge", "firefox", "brave", "opera", "vivaldi"]);
const base = (name) => name.replace(/\.exe$/i, "");
export const niceName = (r) => r.kind === "site" ? r.name : base(r.name).replace(/^./, (c) => c.toUpperCase());

/**
 * Total seconds. On a PC the Windows app sees "chrome.exe" while the extension sees the websites
 * inside it: the same minutes. So count whichever of the two is larger, not both.
 */
export function totalSeconds(rows) {
  let apps = 0, browsers = 0, sites = 0;
  for (const r of rows) {
    if (r.kind === "site") sites += r.seconds;
    else if (PC_BROWSERS.has(base(r.name).toLowerCase())) browsers += r.seconds;
    else apps += r.seconds;
  }
  return apps + Math.max(browsers, sites);
}

const sumBy = (rows, key, label) => {
  const m = new Map();
  for (const r of rows) { const k = key(r); const e = m.get(k) || { label: label(r), seconds: 0, device: r.device }; e.seconds += r.seconds; m.set(k, e); }
  return [...m.values()].sort((a, b) => b.seconds - a.seconds);
};
export const byName = (rows, kind) => sumBy(rows.filter((r) => r.kind === kind), (r) => niceName(r).toLowerCase(), niceName);
export const byDevice = (rows) => sumBy(rows, (r) => r.device, (r) => r.deviceName);

/** The last n days ending today, oldest first, as YYYY-MM-DD in local time. */
export function lastDays(n, today = new Date()) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (n - 1 - i));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
}

export function duration(s) {
  const m = Math.round(s / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
}
