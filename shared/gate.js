import { mathProblem, itemState } from "./core.js";
import { h } from "./dom.js";

const QUOTES = [
  "What you focus on expands. Choose wisely.",
  "The urge passes in about 90 seconds. You can outlast it.",
  "You've already been here. What are you actually looking for?",
  "Great things are built one uninterrupted hour at a time.",
  "Is this moving you closer to who you want to be?",
];

/**
 * Pause -> math -> unlock.
 * leave(): go away from the blocked thing. proceed(item): open it.
 * manualOpen: end on an "Open" button instead of going straight there (iPhone needs a tap).
 */
export async function mountGate(root, { sync, itemId, fixedBlock, label, leave, proceed, manualOpen }) {
  const body = h("div", { className: "gate-body" });
  const title = h("h1", { className: "gate-title" }, label || "");
  root.replaceChildren(h("main", { className: "gate" },
    h("div", { className: "wordmark" }, "ScreenGuard"),
    h("div", { className: "orb", "aria-hidden": "true" }), title, body,
    h("button", { className: "btn ghost", id: "leave", onclick: leave }, "Not now")));
  const show = (...k) => body.replaceChildren(...k.flat().filter(Boolean));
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

  const used = sync.state.opens?.[item.id] || 0;
  const usage = note(item.opensPerDay ? `${used} of ${item.opensPerDay} unlocks used today` : `${used} unlock${used === 1 ? "" : "s"} today`);

  if (doc.pauseSeconds > 0) {
    await new Promise((done) => {
      let left = doc.pauseSeconds;
      const num = h("div", { className: "countdown", role: "timer" }, String(left));
      show(h("p", { className: "gate-quote" }, doc.message || QUOTES[Math.floor(Math.random() * QUOTES.length)]), num, usage);
      const t = setInterval(() => {
        if (document.hidden) return; // waiting only counts while you're looking at it
        num.textContent = String(--left);
        if (left <= 0) { clearInterval(t); done(); }
      }, 1000);
    });
  }

  const total = doc.challenge.type === "math" ? doc.challenge.count : 0;
  let wrong = false;
  for (let solved = 0; solved < total;) {
    const p = mathProblem(doc.challenge.difficulty);
    const ok = await new Promise((done) => {
      const input = h("input", { className: "answer", id: "answer", inputMode: "numeric", autocomplete: "off", "aria-label": "Answer to " + p.text, required: true });
      show(
        h("p", { className: "gate-note", id: "progress" }, `Problem ${solved + 1} of ${total}`),
        h("form", { onsubmit: (e) => { e.preventDefault(); done(input.value.trim() !== "" && Number(input.value) === p.answer); } },
          h("div", { className: "problem", id: "problem" }, p.text + " ="), input, h("button", { className: "btn", type: "submit" }, "Check")),
        h("p", { className: "gate-error", role: "alert" }, wrong ? "Not quite. Here's a new one." : ""));
      input.focus();
    });
    wrong = !ok;
    if (ok) solved++;
  }

  const go = h("button", { className: "btn", id: "unlock" }, `Unlock for ${item.unlockMinutes || doc.unlockMinutes} min`);
  const err = h("p", { className: "gate-error", role: "alert" });
  go.addEventListener("click", async () => {
    go.disabled = true;
    try { await sync.unlock(item.id); finish(); } catch (e) { err.textContent = e.message; go.disabled = false; }
  });
  show(h("p", { className: "gate-quote" }, doc.reflection || "Still want to open it?"), go, err, usage);
}
