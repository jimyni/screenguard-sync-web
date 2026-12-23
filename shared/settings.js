import { PRESETS, DEFAULT_DOC, newItem, cleanDomain, itemState } from "./core.js";
import { h } from "./dom.js";
import { usageCard } from "./dashboard.js";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STATUS = { open: "Open now", gate: "Needs unlocking", limit: "Daily limit reached", blocked: "Blocked now" };

/**
 * platform: { kind, onChange?(), listApps?(): Promise<[{pkg,label}]>, extra?(ctx): Node|null, extraTab?, startOnExtra?, importDoc?(): Promise<doc|null> }
 */
export async function mountSettings(root, sync, platform = {}) {
  let password = null;  // held in memory only while settings are unlocked
  let draft = null, base = 0, dirty = false, editing = null, message = "", newCode = null;
  const TABS = { blocking: "Blocking", dashboard: "Dashboard", protection: "Protection", devices: "Devices",
    ...(platform.extra && { extra: platform.extraTab }) };
  let tab = platform.startOnExtra ? "extra" : "blocking";
  const changed = () => platform.onChange?.();
  const usage = usageCard(sync, () => render());
  const say = (m) => { message = m; };
  const guard = (f) => async (e) => {
    e?.preventDefault?.(); say("");
    const b = e?.submitter || e?.currentTarget; if (b?.tagName === "BUTTON") b.disabled = true;
    let typed = [];
    try { await f(e); } catch (err) {
      say(err.message);
      typed = [...root.querySelectorAll("input[id]")].map((i) => [i.id, i.value]); // don't make people retype a long code
    }
    if (b) b.disabled = false; // the save bar outlives render()
    render();
    for (const [id, v] of typed) { const i = root.querySelector("#" + id); if (i) i.value = v; }
  };
  const loadDraft = () => { draft = structuredClone(sync.state.doc); base = sync.state.version; dirty = false; editing = null; };
  const touch = () => { dirty = true; bar.hidden = false; };

  const field = (label, control, hint) => h("label", { className: "field" }, h("span", {}, label), control, hint && h("small", {}, hint));
  const num = (obj, key, min, max, blank) => h("input", {
    type: "number", min, max, value: obj[key] ?? "", placeholder: blank || "",
    oninput: (e) => { obj[key] = e.target.value === "" ? null : Number(e.target.value); touch(); } });
  const text = (obj, key, ph) => h("input", { type: "text", value: obj[key], placeholder: ph || "", maxLength: 300, oninput: (e) => { obj[key] = e.target.value; touch(); } });
  const select = (obj, key, opts) => h("select", { onchange: (e) => { obj[key] = e.target.value; touch(); render(); } },
    Object.entries(opts).map(([v, l]) => h("option", { value: v, selected: obj[key] === v }, l)));
  const check = (label, on, set) => h("label", { className: "check" }, h("input", { type: "checkbox", checked: on, onchange: (e) => { set(e.target.checked); touch(); } }), h("span", {}, label));
  const pw = (id, label, ac) => field(label, h("input", { type: "password", id, required: true, minLength: 4, autocomplete: ac }));
  const val = (id) => root.querySelector("#" + id).value;
  const card = (title, ...k) => h("section", { className: "card" }, title && h("h2", {}, title), ...k);

  const bar = h("div", { className: "savebar", hidden: true },
    h("span", {}, "Unsaved changes"),
    h("button", { className: "btn ghost", onclick: () => { loadDraft(); say(""); render(); } }, "Discard"),
    h("button", { className: "btn", id: "save", onclick: guard(async () => {
      try { await sync.save(password, draft, base); } catch (e) {
        if (e.code !== "conflict") throw e;
        loadDraft(); changed();
        throw new Error("Settings were changed on another device. The latest version is loaded; please redo your change.");
      }
      loadDraft(); changed(); say("Saved. Your other devices will pick this up shortly.");
    }) }, "Save"));

  function welcome() {
    return [
      card("Connect this device",
        h("p", {}, "Already using ScreenGuard on another device? Enter its sync code. You'll find it there under Devices."),
        h("form", { onsubmit: guard(async () => { await sync.connect(val("code")); changed(); }) },
          field("Sync code", h("input", { id: "code", type: "text", required: true, placeholder: "XXXXX-XXXXX-XXXXX-XXXXX", autocomplete: "off", autocapitalize: "characters", spellcheck: false })),
          h("button", { className: "btn", type: "submit" }, "Connect"))),
      card("Start fresh",
        h("p", {}, "Choose the password that will be needed to change settings on any device."),
        h("form", { onsubmit: guard(async () => {
          if (val("pw1") !== val("pw2")) throw new Error("The passwords don't match.");
          const p = val("pw1");
          newCode = await sync.create(p, (await platform.importDoc?.()) || { ...DEFAULT_DOC, items: [newItem({ ...PRESETS[0] })] });
          password = p; loadDraft(); changed();
        }) }, pw("pw1", "Password", "new-password"), pw("pw2", "Password again", "new-password"),
          h("p", { className: "hint" }, "Save it somewhere safe. There's no email reset."),
          h("button", { className: "btn", type: "submit" }, "Create"))),
    ];
  }

  const summary = (i) => [
    i.mode === "block" ? "Always blocked" : "Solve to unlock",
    i.schedules.length ? "on schedule" : null,
    i.mode !== "block" && i.opensPerDay ? `${sync.state.opens?.[i.id] || 0}/${i.opensPerDay} unlocks today` : null,
  ].filter(Boolean).join(" · ");

  const extra = () => [platform.extra?.({ sync, rerender: render })];

  function locked() {
    const { doc } = sync.state;
    const unlock = card("Change settings", h("form", { onsubmit: guard(async () => {
      const p = val("pw"); await sync.verify(p); await sync.pull();
      password = p; loadDraft(); changed();
    }) }, pw("pw", "Password", "current-password"), h("button", { className: "btn", type: "submit" }, "Unlock settings")));
    const setting = (label, on) => h("li", {}, h("div", {}, h("strong", {}, label)), h("span", { className: "pill" + (on ? " is-open" : "") }, on ? "On" : "Off"));
    if (tab === "extra") return extra();
    if (tab === "dashboard") return [usage.card()];
    if (tab === "protection") return [card("Protection", h("ul", { className: "items" },
      setting("Block adult sites", doc.adultProtection), setting("Close fully blocked sites instantly", doc.closeBlocked), setting("Block the extensions page", doc.blockExtensionsPage))), unlock];
    if (tab === "devices") return [card("Devices", h("ul", { className: "items" }, (sync.state.devices || []).map(deviceRow))), unlock];
    return [
      card("Your list", doc.items.length ? h("ul", { className: "items" }, doc.items.map((i) => {
        const st = itemState(sync.state, i);
        return h("li", {}, h("div", {}, h("strong", {}, i.name), h("small", {}, i.enabled ? summary(i) : "Off")), h("span", { className: "pill is-" + st }, i.enabled ? STATUS[st] : "Off"));
      })) : h("p", {}, "Nothing on your list yet.")),
      unlock,
    ];
  }

  const deviceRow = (d, removable) => h("li", {},
    h("div", {}, h("strong", {}, d.name || d.kind), h("small", {}, d.id === sync.state.deviceId ? "This device" : "Last synced " + new Date(d.last_seen).toLocaleString())),
    removable === true && d.id !== sync.state.deviceId && h("button", { className: "btn ghost", title: "Remove from this list", onclick: guard(async () => { await sync.forgetDevice(password, d.id); await sync.pull(); }) }, "Remove"));

  function itemEditor(i) {
    const lines = (key, clean, ph) => h("textarea", { rows: 2, placeholder: ph, value: i[key].join("\n"),
      onchange: (e) => { i[key] = e.target.value.split(/[\n,]+/).map(clean).filter(Boolean); e.target.value = i[key].join("\n"); touch(); } });
    const appBtn = platform.listApps && h("button", { type: "button", className: "btn ghost", onclick: guard(async () => {
      const apps = await platform.listApps();
      pickerHost.replaceChildren(h("div", { className: "applist" }, apps.map((a) => h("label", { className: "check" },
        h("input", { type: "checkbox", checked: i.androidPackages.includes(a.pkg), onchange: (e) => {
          i.androidPackages = i.androidPackages.filter((p) => p !== a.pkg).concat(e.target.checked ? a.pkg : []); touch();
        } }), h("span", {}, a.label)))));
    }) }, "Choose from this phone's apps");
    const pickerHost = h("div");
    return h("div", { className: "editor" },
      field("Name", text(i, "name")),
      field("What happens", select(i, "mode", { challenge: "Solve problems to unlock", block: "Fully blocked" })),
      i.mode !== "block" && h("div", { className: "row" },
        field("Unlocks per day", num(i, "opensPerDay", 0, 999), "0 = no limit. Shared by all devices."),
        field("Minutes per unlock", num(i, "unlockMinutes", 1, 720, String(draft.unlockMinutes)), "Blank = your default")),
      field("Websites", lines("domains", cleanDomain, "instagram.com")),
      h("div", { className: "field" }, h("span", {}, "When"),
        h("small", {}, i.schedules.length ? "Only during these times:" : "All the time. Add times to limit it."),
        i.schedules.map((s, n) => h("div", { className: "sched" },
          h("div", { className: "days" }, DAYS.map((d, k) => h("button", { type: "button", className: "day" + (s.days.includes(k) ? " on" : ""), "aria-pressed": String(s.days.includes(k)),
            onclick: () => { if (s.days.length === 1 && s.days[0] === k) return; // no days would mean always on
              s.days = s.days.includes(k) ? s.days.filter((x) => x !== k) : [...s.days, k].sort(); touch(); render(); } }, d))),
          h("input", { type: "time", value: s.start, "aria-label": "From", onchange: (e) => { s.start = e.target.value; touch(); } }), " to ",
          h("input", { type: "time", value: s.end, "aria-label": "Until", onchange: (e) => { s.end = e.target.value; touch(); } }),
          h("button", { type: "button", className: "btn ghost", onclick: () => { i.schedules.splice(n, 1); touch(); render(); } }, "Remove"))),
        h("button", { type: "button", className: "btn ghost", onclick: () => { i.schedules.push({ days: [0, 1, 2, 3, 4], start: "09:00", end: "17:00" }); touch(); render(); } }, "Add times")),
      h("details", {}, h("summary", {}, "Apps on each device"),
        field("Android apps (package names)", lines("androidPackages", (s) => s.trim(), "com.instagram.android")), appBtn, pickerHost,
        field("Windows apps (.exe names)", lines("windowsExes", (s) => s.trim(), "Discord.exe")),
        field("iPhone app link", text(i, "iosUrl", "instagram://"), "Opens the app after you solve the problems on iPhone.")),
      h("div", { className: "row" },
        h("button", { type: "button", className: "btn ghost danger", onclick: () => { draft.items = draft.items.filter((x) => x !== i); editing = null; touch(); render(); } }, "Remove from list"),
        h("button", { type: "button", className: "btn ghost", onclick: () => { editing = null; render(); } }, "Done")));
  }

  function unlocked() {
    const has = (p) => draft.items.some((i) => i.id === p.id);
    const add = (over) => { const i = newItem(over); draft.items.push(i); editing = i.id; touch(); render(); };
    const codeText = sync.state.code;
    if (tab === "extra") return extra();
    if (tab === "dashboard") return [usage.card()];
    if (tab === "protection") return [
      card("Adult sites", check("Block adult sites", draft.adultProtection, (v) => { draft.adultProtection = v; }),
        h("p", { className: "hint" }, "Uses ScreenGuard's list of well-known sites. It can't catch every site, and it doesn't cover iPhone.")),
      card("Fully blocked sites", check("Close fully blocked sites instantly", draft.closeBlocked, (v) => { draft.closeBlocked = v; }),
        h("p", { className: "hint" }, "In browsers with the extension: closes the tab when you open a fully blocked or adult site, instead of showing the block screen. Sites you can unlock with problems still show it.")),
      card("Extensions page", check("Block the browser's extensions page", draft.blockExtensionsPage, (v) => { draft.blockExtensionsPage = v; }),
        h("p", { className: "hint" }, "Keeps you from switching ScreenGuard off on the browser's extensions page. To change or update extensions, turn this off first. It can't stop someone removing ScreenGuard from its toolbar icon's menu.")),
    ];
    if (tab === "devices") return [
      card("Sharing screen time", check("Combine screen time from all my devices", draft.syncUsage, (v) => { draft.syncUsage = v; }),
        h("p", { className: "hint" }, "Sends each day's time per app and website to the sync server, so every device can show the total. Private windows are never counted. Turning this off deletes what was sent.")),
      card("Devices",
        h("p", {}, "To add a device, open ScreenGuard there and enter this sync code:"), h("code", { className: "code" }, codeText),
        h("ul", { className: "items" }, (sync.state.devices || []).map((d) => deviceRow(d, true))),
        h("button", { className: "btn ghost danger", onclick: guard(async () => {
          if (!confirm("Disconnect this device? ScreenGuard will stop blocking here. Your settings stay on your other devices.")) return;
          await sync.disconnect(); password = draft = null; dirty = false; changed();
        }) }, "Disconnect this device")),
      card("Password", h("form", { onsubmit: guard(async () => {
        if (val("np1") !== val("np2")) throw new Error("The new passwords don't match.");
        const p = val("np1"); await sync.changePassword(password, p); password = p; say("Password changed for all devices.");
      }) }, h("div", { className: "row" }, pw("np1", "New password", "new-password"), pw("np2", "New password again", "new-password")), h("button", { className: "btn ghost", type: "submit" }, "Change password"))),
    ];
    return [
      newCode && card("Your sync code", h("p", {}, "Enter this on each of your other devices to share these settings."),
        h("code", { className: "code" }, newCode), h("button", { className: "btn ghost", onclick: () => { newCode = null; render(); } }, "Got it")),
      card("Your list",
        h("ul", { className: "items" }, draft.items.map((i) => h("li", { className: editing === i.id ? "open" : "" },
          h("div", { className: "itemhead" },
            h("input", { type: "checkbox", checked: i.enabled, "aria-label": i.name + " on", onchange: (e) => { i.enabled = e.target.checked; touch(); } }),
            h("div", {}, h("strong", {}, i.name || "New item"), h("small", {}, summary(i))),
            h("button", { className: "btn ghost", onclick: () => { editing = editing === i.id ? null : i.id; render(); } }, editing === i.id ? "Close" : "Edit")),
          editing === i.id && itemEditor(i)))),
        h("div", { className: "chips" }, PRESETS.filter((p) => !has(p)).map((p) => h("button", { className: "chip", onclick: () => { draft.items.push(newItem({ ...structuredClone(p) })); touch(); render(); } }, "+ " + p.name))),
        h("form", { className: "row", onsubmit: (e) => {
          e.preventDefault(); const d = cleanDomain(val("site"));
          if (!d) { say("Enter a website like example.com."); return render(); }
          say(""); add({ name: d, domains: [d] });
        } }, h("input", { id: "site", type: "text", placeholder: "Another website, e.g. example.com", "aria-label": "Website", autocapitalize: "none" }), h("button", { className: "btn ghost", type: "submit" }, "Add website")),
        h("button", { className: "btn ghost", onclick: () => add({ name: "New app" }) }, "Add an app")),
      card("To unlock something",
        field("Challenge", select(draft.challenge, "type", { math: "Math problems", none: "Just wait" })),
        draft.challenge.type === "math" && h("div", { className: "row" },
          field("How many problems", num(draft.challenge, "count", 1, 20)),
          field("Difficulty", select(draft.challenge, "difficulty", { easy: "Easy: 7 + 12", medium: "Medium: 64 − 27", hard: "Hard: 23 × 8" }))),
        h("div", { className: "row" },
          field("Pause first (seconds)", num(draft, "pauseSeconds", 0, 300)),
          field("Minutes per unlock", num(draft, "unlockMinutes", 1, 720))),
        field("Message while waiting", text(draft, "message", "Leave blank for a random quote")),
        field("Question before unlocking", text(draft, "reflection", "Still want to open it?"))),
    ];
  }

  function render() {
    const y = scrollY;
    bar.hidden = !(password && dirty);
    root.replaceChildren(h("div", { className: "app" },
      h("header", {}, h("div", { className: "brand" }, "ScreenGuard"),
        password && h("button", { className: "btn ghost", id: "lock", onclick: () => {
          if (dirty && !confirm("Discard unsaved changes?")) return;
          password = draft = newCode = null; dirty = false; editing = null; say(""); render();
        } }, "Lock settings")),
      message && h("p", { className: "notice", role: "status" }, message),
      sync.connected && h("nav", { className: "tabs", "aria-label": "Settings" }, Object.entries(TABS).map(([id, label]) => h("button", {
        type: "button", id: "tab-" + id, "aria-current": tab === id ? "page" : null,
        onclick: () => { tab = id; say(""); render(); scrollTo(0, 0); root.querySelector("#tab-" + id).focus(); } }, label))),
      ...(!sync.connected ? welcome() : password ? unlocked() : locked()).filter(Boolean),
      bar));
    scrollTo(0, y);
  }

  const refresh = async () => {
    if (!sync.connected || document.hidden) return;
    usage.refresh();
    try { await sync.pull(); } catch (e) {
      if (e.code === "offline" || !sync.state.doc) return;
    }
    if (password && !dirty && !editing) loadDraft();
    const typing = root.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)
      || [...root.querySelectorAll("input[id]")].some((i) => i.value); // a half-typed password must survive
    if (!dirty && !editing && !typing) render();
  };
  render();
  await refresh();
  setInterval(refresh, 15000);
  document.addEventListener("visibilitychange", refresh);
}
