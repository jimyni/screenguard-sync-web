import { h } from "./shared/dom.js";
import { SUPABASE_URL, SUPABASE_KEY } from "./shared/config.js";

let chosen = null, open = false;

/** Values for the Shortcuts automation that puts the math gate in front of an iPhone app. */
export function iphoneSetup({ sync, rerender }) {
  const items = sync.state.doc.items.filter((i) => i.iosUrl);
  const item = items.find((i) => i.id === chosen) || items[0];
  const copy = (label, value) => h("div", { className: "field" }, h("span", {}, label), h("code", { className: "code" }, value),
    h("button", { className: "btn ghost", onclick: async (e) => { const b = e.target; try { await navigator.clipboard.writeText(value); b.textContent = "Copied"; } catch { b.textContent = "Press and hold the text to copy"; } } }, "Copy"));
  if (!item) return h("section", { className: "card" }, h("h2", {}, "iPhone apps"), h("p", {}, "Add an app with an iPhone app link to your list to set this up."));
  const { code, deviceId } = sync.state;
  const gate = new URL("gate.html", location.href).href + "#" + new URLSearchParams({ item: item.id, d: deviceId, c: code });
  return h("details", { className: "card", open, ontoggle: (e) => { open = e.target.open; } }, h("summary", {}, "Set up math problems for iPhone apps"),
    h("p", {}, "Do this on the iPhone, in Safari, once for each app. It uses Apple's Shortcuts app."),
    h("label", { className: "field" }, h("span", {}, "App"), h("select", { onchange: (e) => { chosen = e.target.value; rerender(); } }, items.map((i) => h("option", { value: i.id, selected: i === item }, i.name)))),
    h("ol", { className: "steps" },
      h("li", {}, `In Shortcuts, open Automation, tap +, choose App, pick ${item.name}, tick "Is Opened" and "Run Immediately", then Next and New Blank Automation.`),
      h("li", {}, 'Add the action "Get Contents of URL" and paste this address:', copy("Address", `${SUPABASE_URL}/rest/v1/rpc/sg_check`)),
      h("li", {}, "Expand that action. Set Method to POST. Under Headers add this one:", copy("Header name", "apikey"), copy("Header value", SUPABASE_KEY)),
      h("li", {}, "Set Request Body to JSON and add three Text fields:", copy("p_code", code), copy("p_device", deviceId), copy("p_item", item.id)),
      h("li", {}, 'Add the action "If", set it to: Contents of URL, contains, gate.'),
      h("li", {}, 'Inside the If, add "Open URLs" with this link:', copy("Link", gate)),
      h("li", {}, `Tap Done, then open ${item.name} to try it.`)),
    h("p", { className: "hint" }, "The link contains your sync code, so keep it private. The gate runs when you open the app; it can't close the app when your minutes run out."));
}
