import { PRESETS, DEFAULT_DOC, newItem, cleanDomain, itemState, moveSite, mergeInto, blockStrictly, parseSites, importSites, exportSites } from "./core.js";
import { h } from "./dom.js";
import { usageCard } from "./dashboard.js";
import { kindBoxes, practiceCard } from "./practice.js";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STATUS = { open: "Open now", gate: "Needs unlocking", limit: "Daily limit reached", blocked: "Blocked now" };

/**
 * platform: { kind, onChange?(), listApps?(): Promise<[{pkg,label}]>, extra?(ctx): Node|null, extraTab?, startOnExtra?, advanced?(ctx): Node (more cards for the Advanced tab), importDoc?(): Promise<doc|null> }
 */
export async function mountSettings(root, sync, platform = {}) {
  let password = null;  // held in memory only while settings are unlocked
  let draft = null, base = 0, dirty = false, editing = null, message = "", newCode = null;
  const TABS = { blocking: "Blocking", dashboard: "Dashboard", practice: "Practice", protection: "Advanced", devices: "Devices",
    ...(platform.extra && { extra: platform.extraTab }) };
  let tab = platform.startOnExtra ? "extra" : "blocking";
  const changed = () => platform.onChange?.();
  const practice = practiceCard();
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
  /** Multiple choice. opts: { value: label } or { value: [label, explanation] } */
  const choice = (title, obj, key, opts) => {
    const name = key + (obj.id || "");
    return h("fieldset", { className: "field choice" }, h("legend", {}, title), h("div", { className: "options" }, Object.entries(opts).map(([v, l]) => {
      const [label, about] = [l].flat();
      return h("label", { className: "option" }, h("input", { type: "radio", name, value: v, checked: obj[key] === v,
        onchange: () => { obj[key] = v; touch(); render(); root.querySelector(`input[name="${name}"]:checked`)?.focus(); } }),
        h("span", {}, label, about && h("small", {}, about)));
    })));
  };
  const check = (label, on, set) => h("label", { className: "check" }, h("input", { type: "checkbox", checked: on, onchange: (e) => { set(e.target.checked); touch(); } }), h("span", {}, label));
  const pw = (id, label, ac) => field(label, h("input", { type: "password", id, required: true, minLength: 4, autocomplete: ac }));
  const val = (id) => root.querySelector("#" + id).value;
  const card = (title, ...k) => h("section", { className: "card" }, title && h("h2", {}, title), ...k);

  const bar = h("div", { className: "savebar", hidden: true },
    h("span", {}, "Unsaved changes"),
    h("button", { className: "btn ghost", onclick: () => { loadDraft(); say(""); render(); } }, "Discard"),
    h("button", { className: "btn", id: "save", onclick: guard(async () => {
      for (const [id, add] of Object.entries(adders)) if (root.querySelector("#" + id)?.value.trim()) add(val(id)); // typed, but Add not pressed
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

  /** Text boxes for adding websites: { id: (text) => void }. Filled in as the page is drawn. */
  let adders = {}, drawn = null;
  const siteForm = (id, placeholder, button, add) => {
    adders[id] = (typed) => {
      const sites = typed.split(/[\s,]+/).filter(Boolean).map((s) => cleanDomain(s) || s);
      const bad = sites.find((s) => !cleanDomain(s));
      if (bad || !sites.length) throw new Error(bad ? `"${bad}" isn't a website. Enter one like example.com.` : "Enter a website like example.com.");
      sites.forEach(add); touch(); root.querySelector("#" + id).value = "";
    };
    return h("form", { className: "row", onsubmit: (e) => {
      e.preventDefault(); say("");
      try { adders[id](val(id)); } catch (err) { say(err.message); }
      render(); root.querySelector("#" + id)?.focus();
    } }, h("input", { id, type: "text", placeholder, "aria-label": placeholder, autocapitalize: "none", autocomplete: "off", spellcheck: false }),
      h("button", { className: "btn ghost", type: "submit" }, button));
  };
  const sitesOnly = platform.kind === "extension"; // apps are handled by ScreenGuard on Windows and the phones
  const appCount = (i) => i.androidPackages.length + i.windowsExes.length;
  const listed = (items) => sitesOnly ? items.filter((i) => i.domains.length || !appCount(i) || i.id === editing) : items;
  const appsNote = (items) => { const n = items.length - listed(items).length; return n > 0 && h("p", { className: "hint" },
    `${n === 1 ? "1 app is" : n + " apps are"} on your list too. You'll find ${n === 1 ? "it" : "them"} in ScreenGuard on your PC or phone.`); };
  const strict = (i) => i.mode === "block";
  const contents = (i) => {
    const sites = i.domains.length === 1 && i.domains[0] === i.name ? [] : i.domains;
    const apps = sitesOnly ? 0 : appCount(i);
    return [sites.slice(0, 4).join(", ") + (sites.length > 4 ? ` and ${sites.length - 4} more` : ""), apps ? (apps === 1 ? "1 app" : apps + " apps") : ""].filter(Boolean).join(" · ");
  };

  const summary = (i) => [
    contents(i),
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
    if (tab === "practice") return [practice];
    if (tab === "protection") return [card("Advanced", h("ul", { className: "items" },
      setting("Block adult sites", doc.adultProtection), sitesOnly && setting("Super strict adult block", doc.adultStrict), setting("Close strictly blocked sites instantly", doc.closeBlocked), setting("Block the extensions page", doc.blockExtensionsPage), platform.advanced && setting("Clean up websites", doc.cleanup.length + doc.cleanupSites.length > 0))), unlock];
    if (tab === "devices") return [card("Devices", h("ul", { className: "items" }, (sync.state.devices || []).map(deviceRow))), unlock];
    const list = (items, none) => items.length ? h("ul", { className: "items" }, items.map((i) => {
      const st = itemState(sync.state, i);
      return h("li", {}, h("div", {}, h("strong", {}, i.name), h("small", {}, summary(i))), h("span", { className: "pill is-" + (i.enabled ? st : "off") }, i.enabled ? STATUS[st] : "Off"));
    })) : h("p", { className: "hint" }, none);
    return [
      card("Strictly blocked", list(listed(doc.items).filter(strict), "Nothing here yet.")),
      card("Solve to unlock", list(listed(doc.items).filter((i) => !strict(i)), "Nothing here yet."), appsNote(doc.items)),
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
    const others = listed(draft.items).filter((o) => o !== i);
    return h("div", { className: "editor" },
      field("Group name", text(i, "name")),
      h("div", { className: "field" }, h("span", {}, "Websites in this group"),
        i.domains.length > 0 && h("ul", { className: "sites" }, i.domains.map((d) => h("li", {}, d,
          h("button", { type: "button", "aria-label": "Remove " + d, title: "Remove", onclick: () => { i.domains = i.domains.filter((x) => x !== d); touch(); render(); } }, "×")))),
        siteForm("group-site", "Add a website, e.g. example.com", "Add to group", (d) => moveSite(draft, d, i)),
        others.length > 0 && h("details", {}, h("summary", {}, "Move something from your list into this group"),
          h("div", { className: "chips" }, others.map((o) => h("button", { type: "button", className: "chip", onclick: () => {
            mergeInto(draft, o, i); touch(); say(`${o.name} now follows the rules of ${i.name}. Nothing changes until you save.`); render();
          } }, "+ " + o.name)))),
        !strict(i) && h("small", {}, "Everything in a group follows the same rules, unlocks together and shares the same daily unlocks.")),
      choice("What happens", i, "mode", { challenge: ["Solve to unlock", "Wait and solve problems, then it opens for a while."], block: ["Strictly blocked", "It can't be opened at all."] }),
      i.mode !== "block" && h("div", { className: "row" },
        field("Unlocks per day", num(i, "opensPerDay", 0, 999), "0 = no limit. Shared by all devices."),
        field("Minutes per unlock", num(i, "unlockMinutes", 1, 720, String(draft.unlockMinutes)), "Blank = your default")),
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
      !sitesOnly && h("details", {}, h("summary", {}, "Apps on each device"),
        field("Android apps (package names)", lines("androidPackages", (s) => s.trim(), "com.instagram.android")), appBtn, pickerHost,
        field("Windows apps (.exe names)", lines("windowsExes", (s) => s.trim(), "Discord.exe")),
        field("iPhone app link", text(i, "iosUrl", "instagram://"), "Opens the app after you solve the problems on iPhone.")),
      h("div", { className: "row" },
        h("button", { type: "button", className: "btn ghost danger", onclick: () => { draft.items = draft.items.filter((x) => x !== i); editing = null; touch(); render(); } }, "Delete this group"),
        h("button", { type: "button", className: "btn ghost", onclick: () => { editing = null; render(); } }, "Done")));
  }

  const moving = { text: "", mode: "block", which: "all" }; // what's filled in under Import and Export
  const plural = (n) => (n === 1 ? "1 website" : n + " websites");
  const firstFew = (a) => a.slice(0, 5).join(", ") + (a.length > 5 ? ` and ${a.length - 5} more` : "");

  function importList() {
    const { sites, bad } = parseSites(moving.text);
    if (!sites.length) throw new Error("No websites found. Put one on each line, like example.com.");
    const next = structuredClone(draft), { added, had } = importSites(next, sites, moving.mode);
    if (JSON.stringify(next).length > 190000) throw new Error("That list is too long to sync. Try a shorter one, up to about 8,000 websites.");
    draft = next; moving.text = "";
    if (added.length) touch();
    say([added.length ? `Added ${plural(added.length)}. Press Save to start blocking.` : "Nothing new to add.",
      had.length && `Already on your list, so left as they were: ${firstFew(had)}.`,
      bad.length && `Skipped, because they aren't websites: ${firstFew(bad)}.`].filter(Boolean).join(" "));
  }

  function transfer() {
    const file = h("input", { type: "file", accept: ".txt,.csv,.text,text/plain", hidden: true, onchange: guard(async () => { const f = file.files[0]; if (f) moving.text = await f.text(); }) });
    const pick = (title, key, opts) => h("fieldset", { className: "field choice" }, h("legend", {}, title), h("div", { className: "options" }, Object.entries(opts).map(([v, l]) =>
      h("label", { className: "option" }, h("input", { type: "radio", name: "moving-" + key, value: v, checked: moving[key] === v, onchange: () => { moving[key] = v; } }), h("span", {}, l)))));
    const list = () => { const l = exportSites(draft, moving.which); if (!l.length) throw new Error("There are no websites to export there."); return l; };
    return [
      card("Import a block list",
        h("label", { className: "field" }, h("span", {}, "Websites, one per line"),
          h("textarea", { id: "import-text", rows: 6, value: moving.text, placeholder: "example.com\nexample.org", spellcheck: false, autocapitalize: "none", oninput: (e) => { moving.text = e.target.value; } })),
        pick("Add them to", "mode", { block: "Strictly blocked", challenge: "Solve to unlock" }),
        h("div", { className: "row" }, h("button", { className: "btn", id: "import", onclick: guard(async () => importList()) }, "Import"),
          h("button", { className: "btn ghost", onclick: () => file.click() }, "Choose a file"), file)),
      card("Export your block list",
        h("p", { className: "hint" }, "Only the websites, one per line. Rules and passwords aren't included."),
        pick("Which websites", "which", { all: "All", block: "Strictly blocked", challenge: "Solve to unlock" }),
        h("div", { className: "row" },
          platform.kind !== "android" && h("button", { className: "btn ghost", id: "export", onclick: guard(async () => { // Android's web view can't save files
            const l = list(), url = URL.createObjectURL(new Blob([l.join("\n") + "\n"], { type: "text/plain" }));
            h("a", { href: url, download: "screenguard-block-list.txt" }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000); say(`Saved ${plural(l.length)} to your downloads.`);
          }) }, "Download"),
          h("button", { className: "btn ghost", id: "export-copy", onclick: guard(async () => { const l = list(); await navigator.clipboard.writeText(l.join("\n")); say(`Copied ${plural(l.length)}.`); }) }, "Copy"))),
    ];
  }

  const lines = (label, key, id, placeholder) => h("label", { className: "field" }, h("span", {}, label), h("textarea", { id: "strict-" + id, rows: 5, placeholder, spellcheck: false, autocapitalize: "none", value: draft[key].join("\n"),
    oninput: (e) => { draft[key] = e.target.value.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean); touch(); } }));

  function unlocked() {
    const has = (p) => draft.items.some((i) => i.id === p.id);
    const row = (i) => h("li", { className: editing === i.id ? "open" : "" },
      h("div", { className: "itemhead" },
        h("input", { type: "checkbox", checked: i.enabled, "aria-label": i.name + " on", onchange: (e) => { i.enabled = e.target.checked; touch(); } }),
        h("div", {}, h("strong", {}, i.name || "New group"), h("small", {}, summary(i))),
        h("button", { className: "btn ghost", onclick: () => { editing = editing === i.id ? null : i.id; render(); } }, editing === i.id ? "Close" : "Edit")),
      editing === i.id && itemEditor(i));
    const rows = (items) => items.length > 0 && h("ul", { className: "items" }, items.map(row));
    const codeText = sync.state.code;
    if (tab === "extra") return extra();
    if (tab === "dashboard") return [usage.card()];
    if (tab === "practice") return [practice];
    if (tab === "protection") return [
      platform.advanced?.({ draft, touch, rerender: render, say }),
      ...transfer(),
      card("To unlock something",
        choice("Challenge", draft.challenge, "type", { math: "Solve problems", none: "Just wait" }),
        draft.challenge.type === "math" && kindBoxes("Kinds of problem", draft.challenge.kinds, (k) => { draft.challenge.kinds = k; touch(); }),
        draft.challenge.type === "math" && choice("Difficulty", draft.challenge, "difficulty", { easy: ["Easy", "47 + 38"], medium: ["Medium", "14 × 6"], hard: ["Hard", "√196, 5!, log₂ 32"] }),
        draft.challenge.type === "math" && field("How many problems", num(draft.challenge, "count", 1, 20)),
        h("div", { className: "row" },
          field("Pause first (seconds)", num(draft, "pauseSeconds", 0, 300)),
          field("Minutes per unlock", num(draft, "unlockMinutes", 1, 720))),
        field("Message while waiting", text(draft, "message", "Shown first. Leave blank for encouragement only")),
        field("Question before unlocking", text(draft, "reflection", "Still want to open it?"))),
      card("Adult sites", check("Block adult sites", draft.adultProtection, (v) => { draft.adultProtection = v; }),
        h("p", { className: "hint" }, sitesOnly ? "Blocks a long list of adult sites, sites with adult words in their name, and adult searches. Also keeps safe search on. It can't catch everything."
          : "The browser extension blocks a long list of adult sites, adult names and adult searches. The Windows and Android apps block only the most visited sites, and iPhone isn't covered.")),
      sitesOnly && card("Super strict", check("Super strict adult block", draft.adultStrict, (v) => { draft.adultStrict = v; render(); }),
        h("p", { className: "hint" }, "Google becomes the only search engine. Also blocks mirrors of X and Reddit, Telegram and other social sites, proxies, risky searches, and pages that look adult. Takes videos out of X and Reddit."),
        h("p", { className: "hint" }, "This will block some harmless pages too. Instagram, TikTok, YouTube, Snapchat, LinkedIn and Discord keep working. It only works in the browser extension for now."),
        draft.adultStrict && [lines("Your own words or websites to block, one per line", "strictWords", "words", "a name\nexample.com"),
          h("p", { className: "hint" }, "Blocked in searches and website addresses. Short words only count on their own."),
          lines("Websites to always allow, one per line", "strictAllow", "allow", "example.com")]),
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
      card("Strictly blocked",
        h("p", { className: "hint" }, "These can't be opened at all."),
        rows(listed(draft.items).filter(strict)),
        siteForm("strict-site", "Block a website, e.g. example.com", "Block", (d) => blockStrictly(draft, d)),
        check("Close strictly blocked sites instantly", draft.closeBlocked, (v) => { draft.closeBlocked = v; }),
        h("p", { className: "hint" }, "In browsers with the extension: closes the tab instead of showing the block screen. This includes adult sites if you block those.")),
      card("Solve to unlock",
        h("p", { className: "hint" }, "Each group has its own rules. Press Edit to add more websites to one. The problems, countdown and block list import are under Advanced."),
        rows(listed(draft.items).filter((i) => !strict(i))), appsNote(draft.items),
        h("div", { className: "chips" }, PRESETS.filter((p) => !has(p)).map((p) => h("button", { className: "chip", onclick: () => {
          const i = newItem({ ...structuredClone(p), domains: [] }); draft.items.push(i);
          p.domains.forEach((d) => { if (!draft.items.some((o) => o.domains.includes(d))) i.domains.push(d); }); // a site already in a group stays there
          touch(); render(); } }, "+ " + p.name))),
        siteForm("site", "New group for a website, e.g. example.com", "Add group", (d) => {
          const had = draft.items.find((i) => i.domains.includes(d));
          if (had) { editing = had.id; return; }
          const i = newItem({ name: d, domains: [d] }); draft.items.push(i); editing = i.id;
        }),
        !sitesOnly && h("button", { className: "btn ghost", onclick: () => { const i = newItem({ name: "New app" }); draft.items.push(i); editing = i.id; touch(); render(); } }, "Add an app")),
    ];
  }

  function render() {
    const y = scrollY;
    const half = Object.keys(adders).filter((id) => id !== "group-site" || drawn === editing).map((id) => [id, root.querySelector("#" + id)?.value]); // websites typed but not added
    adders = {}; drawn = editing;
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
    for (const [id, v] of half) { const box = v && root.querySelector("#" + id); if (box) box.value = v; }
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
    if (!dirty && !editing && !typing && tab !== "practice") render();
  };
  render();
  await refresh();
  setInterval(refresh, 15000);
  document.addEventListener("visibilitychange", refresh);
}
