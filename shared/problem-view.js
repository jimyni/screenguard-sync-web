import { h } from "./dom.js";
import { isRight } from "./problems.js";

/** One problem with its answer box or choices. done(right) is called once per answer. Call .start() when it is on the page. */
export function problemView(p, done) {
  const box = h("div", { className: "pbox" });
  const text = p.text && h("div", { className: p.long ? "passage" : "problem", id: "problem" }, p.text);
  let input = null, answered = false;
  const answer = (typed) => { if (answered) return; answered = true; done(isRight(p, typed)); };
  box.append(...[
    p.lead && h("p", { className: "gate-note" }, p.lead), text,
    p.question && h("p", { className: "question" }, p.question),
    p.choices ? h("div", { className: "choices" }, p.choices.map((c) => h("button", { type: "button", className: "btn ghost pick", onclick: () => answer(c) }, c)))
      : h("form", { onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) answer(input.value); } },
        input = h("input", { className: "answer", id: "answer", type: "text", inputMode: typeof p.answer === "number" ? "numeric" : "text", maxLength: 20,
          autocomplete: "off", autocapitalize: "none", spellcheck: false, "aria-label": "Answer to " + (p.long ? "the problem" : p.text), required: true }),
        h("button", { className: "btn", type: "submit" }, "Check")),
    p.hint && h("p", { className: "gate-note phint" }, "Hint: " + p.hint),
  ].filter(Boolean));
  return Object.assign(box, { start: () => input?.focus() });
}
