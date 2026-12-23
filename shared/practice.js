import { h } from "./dom.js";
import { KINDS, makeProblem } from "./problems.js";
import { problemView } from "./problem-view.js";

const KEY = "screenguard-practice", ROUND = 60;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } };
const LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard" };

/** Problems just for fun. Needs no password and unlocks nothing. The returned element keeps its own state between redraws. */
export function practiceCard() {
  const root = h("section", { className: "card practice" });
  const saved = { level: "easy", kinds: Object.keys(KINDS), best: {}, ...load() };
  let game = null, timer = null;
  const stop = () => { clearInterval(timer); timer = null; };

  function menu(result) {
    stop(); game = null;
    const best = saved.best[saved.level];
    root.replaceChildren(...[h("h2", {}, "Practice"),
      result && h("p", { className: "notice", role: "status" }, result),
      h("p", { className: "hint" }, "Just for fun. It needs no password and doesn't unlock anything."),
      h("fieldset", { className: "field choice" }, h("legend", {}, "Level"), h("div", { className: "options" }, Object.entries(LEVELS).map(([v, l]) =>
        h("label", { className: "option" }, h("input", { type: "radio", name: "practice-level", value: v, checked: v === saved.level, onchange: () => { saved.level = v; save(saved); menu(); root.querySelector("input:checked").focus(); } }), h("span", {}, l))))),
      kindBoxes("What to practice", saved.kinds, (k) => { saved.kinds = k; save(saved); }),
      h("div", { className: "row" },
        h("button", { className: "btn", id: "practice-start", onclick: () => play(false) }, "Start practicing"),
        h("button", { className: "btn ghost", id: "practice-round", onclick: () => play(true) }, `${ROUND}-second round`)),
      best && h("p", { className: "hint" }, `Your best round on ${LEVELS[saved.level]}: ${best} solved`)].filter(Boolean));
  }

  function play(timed) {
    game = { timed, solved: 0, streak: 0, tried: 0, left: ROUND, note: "" };
    if (timed) timer = setInterval(() => {
      if (!root.isConnected || document.hidden) return; // paused while you're elsewhere
      game.left--; const t = root.querySelector("#practice-time"); if (t) t.textContent = time();
      if (game.left <= 0) finish();
    }, 1000);
    next();
  }
  const time = () => `${Math.max(0, game.left)}s left`;

  function next() {
    const p = makeProblem(saved.level, saved.kinds);
    const view = problemView(p, (right) => {
      game.tried++;
      if (right) { game.solved++; game.streak++; } else game.streak = 0;
      game.note = right ? (game.streak > 2 ? `Right. That's ${game.streak} in a row.` : "Right.") : `Not quite. The answer was ${p.answer}.`;
      next();
    });
    root.replaceChildren(
      h("div", { className: "pstats" }, h("span", {}, `${game.solved} solved`), h("span", {}, `${game.streak} in a row`), game.timed && h("span", { id: "practice-time", role: "timer" }, time())),
      h("p", { className: "pnote", role: "status" }, game.note), view,
      h("div", { className: "row pend" }, h("button", { className: "btn ghost", onclick: () => { game.note = ""; next(); } }, "Skip"), h("button", { className: "btn ghost", id: "practice-stop", onclick: finish }, "Stop")));
    view.start();
  }

  function finish() {
    const { timed, solved, tried, left } = game;
    let text = tried ? `You solved ${solved} of ${tried}.` : "";
    if (timed && left <= 0) {
      const best = saved.best[saved.level] || 0;
      text = `Time's up. You solved ${solved}.` + (solved > best ? " That's your best round yet." : best ? ` Your best is ${best}.` : "");
      if (solved > best) { saved.best[saved.level] = solved; save(saved); }
    }
    menu(text);
  }
  menu();
  return root;
}

/** Tick boxes for the kinds of problem. The last one can't be unticked. */
export function kindBoxes(title, chosen, set) {
  return h("fieldset", { className: "field choice kinds" }, h("legend", {}, title), h("div", { className: "options" }, Object.entries(KINDS).map(([k, label]) =>
    h("label", { className: "option" }, h("input", { type: "checkbox", value: k, checked: chosen.includes(k), onchange: (e) => {
      const now = Object.keys(KINDS).filter((x) => (x === k ? e.target.checked : chosen.includes(x)));
      if (!now.length) { e.target.checked = true; return; }
      set(chosen = now);
    } }), h("span", {}, label)))));
}
