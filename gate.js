import { mountGate } from "./shared/gate.js";
import { h } from "./shared/dom.js";
import { makeSync } from "./platform.js";

const root = document.getElementById("root");
const p = new URLSearchParams(location.hash.slice(1));
const sync = makeSync();
await sync.load();
// The Shortcut's link carries the code and device, so it still works if Safari cleared its storage.
let problem = "";
if (p.get("c") && p.get("d") && (sync.state.code !== p.get("c") || sync.state.deviceId !== p.get("d"))) {
  try { await sync.connect(p.get("c"), p.get("d")); } catch (e) { problem = e.message; }
}
if (!sync.connected) {
  root.replaceChildren(h("main", { className: "gate" }, h("p", {}, problem || "This device isn't connected yet."), h("a", { href: "index.html" }, "Open ScreenGuard settings")));
} else {
  mountGate(root, {
    sync, itemId: p.get("item"), manualOpen: true,
    leave: () => root.replaceChildren(h("main", { className: "gate" }, h("div", { className: "orb" }), h("h1", { className: "gate-title" }, "Good call."), h("p", { className: "gate-note" }, "Swipe up to go home."))),
    proceed: (item) => { location.href = item?.iosUrl || (item?.domains[0] ? "https://" + item.domains[0] : "index.html"); },
  });
}
addEventListener("hashchange", () => location.reload());
addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
