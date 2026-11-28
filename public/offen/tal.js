// What the owl plans at the newer places of the open Tal (Pfütze, Hügel, Bach; the meadow, with the sky folded
// into it, and the edge of the wood, with the nests, are their own simulated worlds in wiese-welt.js and
// waldrand-welt.js). Pure, no screen: each place's screen (wiese.js, waldrand.js, …) draws the plan, tools/check-offen.mjs
// plays it in Node.
//
// Every place follows the same beat as the pond: something happens, the child acts freely (nothing to get wrong:
// let the row grow, wash stones ashore …), then a sequence of MIN_Q to MAX_Q questions. Only
// the questions count, each for one skill. Which skill a question practises is drawn by the skills' stands
// (skills.js HOW_OFTEN): what is practised comes often, what is sicher rarely, never not at all.

import { isOpen, often } from "./skills.js";
import { SKILLS as WIESE_SKILLS } from "./wiese-welt.js";
import { SKILLS as GARTEN_SKILLS } from "./garten-welt.js";
import { SKILLS as HUETTE_SKILLS } from "./huette-welt.js";
import { SKILLS as WALDRAND_SKILLS } from "./waldrand-welt.js";

export const MIN_Q = 3;
export const MAX_Q = 5;

const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
export function shuffled(rnd, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const length = (rnd) => MIN_Q + (rnd() < 0.4 ? 1 : 0) + (rnd() < 0.2 ? 1 : 0);
const wasSure = (rec, id) => !!rec.skills[id]?.wasSure;

/** One of the open skills, weighted by how often each should come now. null when none is open. */
export function draw(rec, ids, rnd, now) {
  const open = ids.filter((id) => isOpen(rec, id, now));
  if (!open.length) return null;
  const weights = open.map((id) => often(rec, id, now) + 0.02);
  let r = rnd() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < open.length; i++) if ((r -= weights.at(i)) < 0) return open.at(i);
  return open.at(-1);
}

/** The skills of each place, in the order the parents' table shows them. */
export const SKILLS_AT = {
  wiese: WIESE_SKILLS,
  garten: GARTEN_SKILLS,
  huette: HUETTE_SKILLS,
  waldrand: WALDRAND_SKILLS,
  pfuetze: ["vergleichen", "bildmerken"],
  huegel: ["lage1", "lage2"],
  bach: ["formen", "formen2", "laenger", "schwerer", "ordnen3"],
};

// ---- Pfütze: look closely, remember a picture -----------------------------------------------------------
// Things stand at the edge and their mirror image is in the puddle. The child taps the water and it ripples.
// A leaf drifts onto the water and the wind blows it away: "Wo lag das Blatt?" (six places, later nine). The
// water wobbles and one thing in the mirror changes: "Was ist im Spiegelbild anders?"
//   returns { things, spots, leaf, steps: [{ ask: "blatt", skill } | { ask: "spiegel", at, change, skill }] }
export const RAND = ["blume", "stein", "schnecke", "pilz", "gras"];
export const SPOTS = 6;
export function pfuetze(rec, rnd = Math.random, now = Date.now()) {
  const things = shuffled(rnd, RAND).slice(0, wasSure(rec, "vergleichen") ? 5 : 4);
  const merken = isOpen(rec, "bildmerken", now) && rnd() < Math.max(often(rec, "bildmerken", now), 0.3);
  const spots = wasSure(rec, "bildmerken") ? 9 : SPOTS;
  const leaf = between(rnd, 0, spots - 1);
  const steps = merken ? [{ ask: "blatt", skill: "bildmerken" }] : [];
  const want = length(rnd);
  while (steps.length < want) steps.push({ ask: "spiegel", at: between(rnd, 0, things.length - 1), change: rnd() < 0.5 ? "farbe" : "ding", skill: "vergleichen" });
  return { things, spots, leaf, steps };
}

// ---- Hügel: where is it? --------------------------------------------------------------------------------
// A bench and a stone on the hill. The child taps places and the animals sit there, one per tap. "Wer sitzt auf
// der Bank?" "Setz den Hasen unter die Bank!" Between the questions an animal may hop somewhere else (seen).
//   returns { animals, steps: [{ ask: "wer" | "setz", where, skill }] }
export const LAGE1 = ["auf", "unter", "neben"];
export const LAGE2 = ["vor", "hinter", "zwischen"];
export const TIERE = ["hase", "frosch", "maus", "vogel"];
export function huegel(rec, rnd = Math.random, now = Date.now()) {
  const animals = shuffled(rnd, TIERE).slice(0, 3);
  const steps = [];
  const want = length(rnd);
  let last = null;
  while (steps.length < want) {
    const skill = draw(rec, ["lage1", "lage2"], rnd, now) ?? "lage1";
    const where = pick(rnd, (skill === "lage1" ? LAGE1 : LAGE2).filter((w) => w !== last));
    last = where;
    steps.push({ ask: rnd() < 0.5 ? "wer" : "setz", where, skill });
  }
  return { animals, steps };
}

// ---- Bach: shapes and sizes -----------------------------------------------------------------------------
// The child taps the water and the stream washes stones ashore. "Zeig mir das Dreieck!" Later shapes turned, big
// and small: "Wo ist noch ein Dreieck?" Sticks and a pumpkin come with the water: "Welcher Stock ist länger?"
// "Was ist schwerer?" "Leg sie vom kurzen zum langen!"
//   returns { stones, steps: [{ ask, skill, … }]
export const FORMEN = ["kreis", "dreieck", "quadrat", "rechteck"];
export function bach(rec, rnd = Math.random, now = Date.now()) {
  const stones = shuffled(rnd, FORMEN).slice(0, wasSure(rec, "formen") ? 4 : 3);
  const steps = [];
  const want = length(rnd);
  while (steps.length < want) {
    const skill = draw(rec, ["formen", "formen2", "laenger", "schwerer", "ordnen3"], rnd, now) ?? "formen";
    if (skill === "formen") steps.push({ ask: "form", form: pick(rnd, stones), skill });
    else if (skill === "formen2") {
      const form = pick(rnd, FORMEN);
      const others = shuffled(rnd, FORMEN.filter((f) => f !== form)).slice(0, 2);
      steps.push({ ask: "noch", form, choices: shuffled(rnd, [form, ...others]), skill });
    } else if (skill === "laenger") steps.push({ ask: "stock", more: rnd() < 0.6, a: between(rnd, 3, 9), skill });
    else if (skill === "schwerer") steps.push({ ask: rnd() < 0.5 ? "waage" : "turm", more: rnd() < 0.6, skill });
    else steps.push({ ask: "ordnen", skill });
  }
  // A stick question: the two lengths differ by at least two steps of nine.
  for (const st of steps) if (st.ask === "stock") st.b = st.a <= 5 ? st.a + between(rnd, 2, 4) : st.a - between(rnd, 2, 3);
  return { stones, steps };
}
