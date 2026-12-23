import { itemState } from "./core.js";
import { h } from "./dom.js";
import { countdownLines, makeProblem, praise } from "./problems.js";
import { problemView } from "./problem-view.js";

/**
 * Pause -> problems -> unlock.
 * leave(): go away from the blocked thing. proceed(item): open it.
 * manualOpen: end on an "Open" button instead of going straight there (iPhone needs a tap).
 */
export async function mountGate(root, { sync, itemId, fixedBlock, label, leave, proceed, manualOpen }) {
  const body = h("div", { className: "gate-body" });
  const title = h("h1", { className: "gate-title" }, label || "");
  root.replaceChildren(h("main", { className: "gate" },
    h("div", { className: "wordmark" }, "ScreenGuard"),
    h("div", { className: "orb", "aria-hidden": "true" }), title, body,
    h("button", { className: "btn ghost", id: "leave", onclick: (e) => {
      if (!trying || manualOpen) return leave();
      show(h("p", { className: "gate-quote" }, "Good call.")); trying = false; gone = true; e.target.hidden = true;
      setTimeout(leave, 900);
    } }, "Not now")));
  let trying = false, gone = false; // gone: they chose not to, so nothing may take the screen back
  const show = (...k) => gone || body.replaceChildren(...k.flat().filter(Boolean));
  const note = (t) => h("p", { className: "gate-note" }, t);

  if (fixedBlock) return show(note(fixedBlock));
  show(note("Checking…"));
  let offline = false;
  try { await sync.pull(); } catch (e) { offline = true; if (!sync.state.doc) return show(note(e.message)); }

  const { doc } = sync.state;
  const item = doc.items.find((i) => i.id === itemId);
  if (!item) return proceed(null);
  title.textContent = item.name;
  document.title = "Paused · " + item.name;
  const state = itemState(sync.state, item);
  const finish = () => {
    if (!manualOpen) return proceed(item);
    show(h("button", { className: "btn", id: "open", onclick: () => proceed(item) }, "Open " + item.name));
  };
  if (state === "open") return finish();
  if (state === "blocked") return show(note(doc.message || "This is blocked right now."));
  if (state === "limit") return show(note(`You've used all ${item.opensPerDay} unlocks for today, across all your devices.`));
  if (offline) return show(note("You need an internet connection to unlock this."));

  trying = true;
  const used = sync.state.opens?.[item.id] || 0;
  const usage = note(item.opensPerDay ? `${used} of ${item.opensPerDay} unlocks used today` : `${used} unlock${used === 1 ? "" : "s"} today`);

  if (doc.pauseSeconds > 0) {
    await new Promise((done) => {
      let left = doc.pauseSeconds;
      const lines = countdownLines(doc.message, used), quote = h("p", { className: "gate-quote coach" }, lines[0]);
      const num = h("div", { className: "countdown", role: "timer" }, String(left));
      show(quote, num, usage);
      let shown = 0;
      const t = setInterval(() => {
        if (document.hidden) return; // waiting only counts while you're looking at it
        num.textContent = String(--left);
        if (++shown % 5 === 0 && left > 1) quote.textContent = lines[(shown / 5) % lines.length];
        if (left <= 0) { clearInterval(t); done(); }
      }, 1000);
    });
  }

  const total = doc.challenge.type === "math" ? doc.challenge.count : 0;
  let said = "";
  for (let solved = 0; solved < total;) {
    const right = await new Promise((done) => {
      const view = problemView(makeProblem(doc.challenge.difficulty, doc.challenge.kinds), done);
      show(h("p", { className: "gate-note", id: "progress" }, `Problem ${solved + 1} of ${total}`), view, said);
      view.start();
    });
    if (right) solved++;
    said = h("p", { className: right ? "gate-praise" : "gate-error", role: "alert" }, right ? praise(total - solved) : "Not quite. Here's a new one.");
  }

  const go = h("button", { className: "btn", id: "unlock" }, `Unlock for ${item.unlockMinutes || doc.unlockMinutes} min`);
  const err = h("p", { className: "gate-error", role: "alert" });
  go.addEventListener("click", async () => {
    go.disabled = true;
    try { await sync.unlock(item.id); finish(); } catch (e) { err.textContent = e.message; go.disabled = false; }
  });
  show(h("p", { className: "gate-quote" }, doc.reflection || "Still want to open it?"), go, err, usage);
}
