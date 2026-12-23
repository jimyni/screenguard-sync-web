// Makes problems from bank.js. windows/sync/problems.py does the same for the Windows app.
import { BANK } from "./bank.js";

export const KINDS = { math: "Math", words: "Word problems", reading: "Reading", puzzles: "Word puzzles", patterns: "Number patterns" };

const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = (a) => a[rnd(0, a.length - 1)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function compute(postfix, vars) {
  const s = [];
  for (const t of postfix.split(" ")) {
    if (t in vars) s.push(vars[t]);
    else if (/^\d+$/.test(t)) s.push(Number(t));
    else if (t === "!") { let r = 1; for (let i = s.pop(); i > 1; i--) r *= i; s.push(r); }
    else { const b = s.pop(), a = s.pop(); s.push(t === "+" ? a + b : t === "-" ? a - b : t === "*" ? a * b : t === "/" ? a / b : a ** b); }
  }
  return s[0];
}

export function fromTemplate(t) {
  const vars = {};
  for (const [k, r] of Object.entries(t.v)) vars[k] = r.of ? pick(r.of) : rnd(...r);
  for (const [k, p] of Object.entries(t.d || {})) vars[k] = compute(p, vars);
  const [name, name2] = shuffle(BANK.names), all = { ...vars, name, name2 };
  return { text: t.t.replace(/\{(\w+)\}/g, (_, k) => all[k]), answer: Math.round(compute(t.a, vars)), hint: t.h || "" };
}

function scramble(word) {
  let s; do s = shuffle(word).join(""); while (s === word);
  return s.toUpperCase().split("").join(" ");
}

const MAKE = {
  math: (level) => fromTemplate(pick(BANK.math[level])),
  words: (level) => ({ ...fromTemplate(pick(BANK.words[level])), long: true }),
  patterns: (level) => ({ lead: "What comes next?", ...fromTemplate(pick(BANK.patterns[level])) }),
  reading: (level) => { const [text, question, ...c] = pick(BANK.reading[level]); return { text, question, long: true, choices: shuffle(c), answer: c[0] }; },
  puzzles: (level) => {
    const type = pick(["same", "odd", "scramble"]), p = pick(BANK[type][level]);
    if (type === "scramble") return { lead: "Unscramble this word", text: scramble(p), answer: p };
    if (type === "odd") return { lead: "Which one doesn't belong?", text: "", choices: shuffle(p), answer: p[0] };
    return { lead: "Which means the same as", text: p[0], choices: shuffle(p.slice(1)), answer: p[1] };
  },
};

let recent = [];

/** {kind, lead, text, question, hint, long, choices | null, answer}. A number answer is typed as digits, a word as letters. */
export function makeProblem(level = "easy", kinds = Object.keys(KINDS)) {
  if (!BANK.math[level]) level = "easy";
  const wanted = Object.keys(KINDS).filter((k) => kinds.includes(k));
  const from = wanted.length ? wanted : Object.keys(KINDS);
  let p, key;
  for (let i = 0; i < 20; i++) { // something not seen lately, and not the same kind twice running
    const kind = pick(from);
    p = { lead: "", question: "", hint: "", long: false, choices: null, ...MAKE[kind](level), kind };
    key = p.answer + p.text.replace(/ /g, p.choices || p.long ? " " : "").slice(0, 60);
    if (!recent.some((r) => r.key === key) && (from.length === 1 || recent.at(-1)?.kind !== kind)) break;
  }
  recent = [...recent, { key, kind: p.kind }].slice(-12);
  return p;
}

export function isRight(problem, typed) {
  const t = String(typed).trim();
  if (problem.choices || typeof problem.answer === "string") return t.toLowerCase() === problem.answer.toLowerCase();
  const n = t.replace(/[\s,$%]/g, "").replace("−", "-");
  return n !== "" && Number(n) === problem.answer;
}

/** What to say during the countdown, in order: your own message, today's count, then encouragement. */
export function countdownLines(message, opens) {
  const { none, one, many } = BANK.counts;
  return [message, (opens ? (opens === 1 ? one : many) : none).replace("{n}", opens), ...shuffle(BANK.messages)].filter(Boolean);
}
export const praise = (left) => `${pick(BANK.praise)}. ${left} to go.`;
