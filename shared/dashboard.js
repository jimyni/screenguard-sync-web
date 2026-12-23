import { h } from "./dom.js";
import { byDevice, byName, duration, lastDays, totalSeconds } from "./usage.js";

const parse = (day) => new Date(day + "T12:00");
const longDay = (day) => parse(day).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });

/** Screen time from every device: one bar per day; pick a day to see what it was spent on. */
export function usageCard(sync, rerender) {
  let rows = null, picked = null, error = "", fetched = 0, span = 7;

  async function refresh(force) {
    if (!sync.state.doc?.syncUsage || (!force && Date.now() - fetched < 60e3)) return;
    fetched = Date.now();
    try { rows = await sync.readUsage(lastDays(span)[0]); error = ""; } catch (e) { error = e.message; }
    if (force) rerender();
  }

  const list = (title, entries, max = 6) => entries.length > 0 && h("div", { className: "ulist" }, h("h3", {}, title),
    h("ul", {}, entries.slice(0, max).map((e) => h("li", {},
      h("span", { className: "uname" }, e.label), h("span", { className: "uval" }, duration(e.seconds)),
      h("span", { className: "utrack", "aria-hidden": "true" }, h("i", { style: `width:${Math.max(1, 100 * e.seconds / entries[0].seconds)}%` }))))));

  function card() {
    const box = (...k) => h("section", { className: "card usage" }, h("h2", {}, "Screen time on all devices"), ...k);
    if (!sync.state.doc.syncUsage) return box(h("p", { className: "hint" }, 'Off. To see all your devices together, unlock settings and turn on "Combine screen time from all my devices" under Devices.'));
    if (!rows) return box(h("p", { className: "hint" }, error || "Loading…"));
    const days = lastDays(span), today = days.at(-1);
    const day = days.includes(picked) ? picked : today;
    const totals = days.map((d) => totalSeconds(rows.filter((r) => r.day === d)));
    const top = Math.max(...totals, 60), here = rows.filter((r) => r.day === day);
    const average = totals.reduce((a, b) => a + b, 0) / (totals.filter(Boolean).length || 1);
    return box(
      h("div", { className: "row uhead" },
        h("div", {}, h("div", { className: "ubig" }, duration(totals[days.indexOf(day)])), h("small", {}, day === today ? "Today" : longDay(day))),
        h("div", {}, h("div", { className: "ubig" }, duration(average)), h("small", {}, "Average on days used")),
        h("select", { "aria-label": "Period", onchange: (e) => { span = Number(e.target.value); refresh(true); } },
          [[7, "Last 7 days"], [30, "Last 30 days"]].map(([v, l]) => h("option", { value: v, selected: v === span }, l)))),
      h("div", { className: "ubars" + (span > 7 ? " many" : "") }, days.map((d, i) => h("button", {
        type: "button", className: d === day ? "on" : "", "aria-pressed": String(d === day), title: `${longDay(d)}: ${duration(totals[i])}`, "aria-label": `${longDay(d)}: ${duration(totals[i])}`,
        onclick: () => { picked = d; rerender(); },
      }, h("i", { style: `height:calc((100% - 24px) * ${totals[i] ? Math.max(0.02, totals[i] / top) : 0})` }),
        h("span", {}, span === 7 ? parse(d).toLocaleDateString(undefined, { weekday: "short" }) : (span - 1 - i) % 7 === 0 ? parse(d).getDate() : "")))),
      here.length ? h("div", { className: "ulists" }, list("Devices", byDevice(here)), list("Apps", byName(here, "app")), list("Websites", byName(here, "site")))
        : h("p", { className: "hint" }, "Nothing recorded for this day yet. Devices send their time every few minutes."),
      here.some((r) => r.kind === "site") && here.some((r) => r.kind === "app") && h("p", { className: "hint" }, "Websites are also part of your browser's time, so they're counted once in the total."),
      error && h("p", { className: "hint" }, error));
  }
  return { card, refresh };
}
