// The owl of the open Tal decides what happens next, from the stands of the skills (skills.js): how the frogs come
// onto the pads, and which questions of the catalogue (questions.js) a GameRun (runs.js) asks, in which order.
// Pure functions with a chance source `rnd` (0 to 1), so tools/check-offen.mjs can play thousands of events.
//
// An event at the pond: frogs come to the shore (placement: free, "Drei auf die rote!", or "Verteil die Frösche gleich auf beide Seerosen!"),
// then a GameRun (runs.js): per position the owl takes questions of the catalogue (questions.js) or skips the
// position. Each question comes with the chance of its skill's stand: almost always while the child practises
// it, about every fourth event when it is sicher, every tenth when it is long sicher. So "Wie viele?" gets rarer
// by itself. While mehr or weniger is practised, only a clear difference (at least 2: 1 against 4, not 4 against 5).

import { isOpen, isSure, often, asks } from "./skills.js";
import { byId, skillOf } from "./questions.js";
import * as World from "./world.js";
import * as GameRun from "./gamerun.js";

const { dran } = GameRun;
/** How often "Wie viele?" asks both pads while counting is practised; otherwise one pad and then the total. */
export const BOTH_PADS = 0.2;
const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));

/** How many frogs come. Three wrong answers in a row: at most five, and only counting. */
export function frogs(rec, rnd = Math.random, now = Date.now()) {
  if (rec.wrongRow >= 3) return between(rnd, 2, 5);
  if (dran(rec, "zehner", now) && rnd() < 0.5) return 10;
  if (dran(rec, "fuenfer", now) && rnd() < 0.5) return 5;
  if (!isOpen(rec, "zaehlen10", now)) return between(rnd, 2, 5);
  // Counting to 10 is open: mostly 6 to 10 while it is practised, otherwise anything from 3 to 10.
  return dran(rec, "zaehlen10", now) && rnd() < 0.7 ? between(rnd, 6, 10) : between(rnd, 3, 10);
}

export const countSkill = (k) => (k <= 5 ? "zaehlen5" : "zaehlen10");
/** "Setz drei Frösche auf die rote Seerose.": the pad and how many, or null when the owl lets the child place
 *  freely. Up to 5 until counting to 10 is open; never all and never none, so the rest go on the other pad. */
export function target(rec, n, rnd = Math.random, now = Date.now()) {
  const want = isOpen(rec, "legen", now) && rnd() < often(rec, "legen", now);
  if (!want || n < 2) return null;
  const most = Math.min(n - 1, isOpen(rec, "zaehlen10", now) ? 10 : 5);
  return { n, pad: rnd() < 0.5 ? "rot" : "gruen", k: between(rnd, 1, most) };
}

/**
 * How the frogs get onto the pads, and how many come:
 *   { kind: "free", n }           "Setz die Frösche auf die Seerosen."
 *   { kind: "make", n, pad, k }   "Setz drei Frösche auf die rote Seerose."            legen
 *   { kind: "share", n }          "Verteil die Frösche gleich auf beide Seerosen!"  verteilen
 *   { kind: "rest", n }           the same with an odd number: one stays on the shore    verteilen
 *   { kind: "teilen", n, plates, each, rest }   "Teil die Kekse gerecht auf die drei Teller auf!"  teilen
 *                                 two or three plates, given counts, sometimes a rest in the bowl: "Wie viele
 *                                 Kekse bleiben in der Schüssel?" (rest). From the apple tree, 29.11.
 *                                 byOwl: "teilen" is gemeistert, the owl shares and only the rest is asked
 * Sharing comes in slowly: 2 and 4 frogs for the first ten answers, then 6, and up to 10 once counting to 10
 * is open. Once sharing is sicher, about every third time the number is odd and one frog is left over. That is
 * only to be seen ("geht auf" or "einer bleibt übrig"), not a skill that is practised or counted here.
 */
export function placement(rec, rnd = Math.random, now = Date.now()) {
  const want = (id) => isOpen(rec, id, now) && rnd() < often(rec, id, now);
  const big = isOpen(rec, "zaehlen10", now);
  // Sharing among two or three, with a rest: its own short event (the apple tree's sharing, 29.11.).
  // While "rest" is still asked once "teilen" is gemeistert, the owl shares by itself and asks the rest, so the
  // rest can always come (the apple tree's deadlock, found 29.11.).
  const restOnly = !asks(rec, "teilen", now) && asks(rec, "rest", now) && isOpen(rec, "rest", now);
  if (rec.wrongRow < 3 && ((asks(rec, "teilen", now) && rnd() < often(rec, "teilen", now)) || (restOnly && rnd() < often(rec, "rest", now)))) return teilen(rec, big, rnd, now);
  const kinds = [];
  if (rec.wrongRow < 3 && want("verteilen")) kinds.push("share");
  const goal = target(rec, frogs(rec, rnd, now), rnd, now);
  if (goal) kinds.push("make");
  const kind = kinds.length ? kinds[Math.floor(rnd() * kinds.length)] : "free";
  if (kind === "share" && isSure(rec, "verteilen", now) && rnd() < 1 / 3) return { kind: "rest", n: 2 * between(rnd, 1, big ? 4 : 2) + 1 };
  if (kind === "share") {
    const s = rec.skills.verteilen;
    const answers = s ? s.right + s.wrong : 0;
    const most = answers < 10 ? 4 : big ? 10 : 6;
    return { kind, n: 2 * between(rnd, 1, most / 2) };
  }
  if (kind === "make") return { kind, n: goal.n, pad: goal.pad, k: goal.k };
  return { kind, n: frogs(rec, rnd, now) };
}

/** Sharing among plates: three once two are sicher (and counting to 10 is open), else two; a rest in the bowl
 *  while "rest" is in the Fragenkatalog (at least every third time); 1 to 4 on each plate (1 to 2 up to 5). */
export function teilen(rec, big, rnd = Math.random, now = Date.now()) {
  const plates = isSure(rec, "teilen", now) && big && rnd() < 0.5 ? 3 : 2;
  const byOwl = !asks(rec, "teilen", now); // the owl shares, only the rest is asked
  const withRest = asks(rec, "rest", now) && (byOwl || rnd() < Math.max(often(rec, "rest", now), 0.3));
  const rest = withRest ? between(rnd, 1, plates - 1) : 0;
  const most = Math.floor(((big ? 10 : 5) - rest) / plates);
  const each = between(rnd, 1, Math.max(1, Math.min(most, big ? 4 : 2)));
  return { kind: "teilen", n: plates * each + rest, plates, each, rest, byOwl };
}

/** A difference a child sees without counting, while the comparing words are still practised. */
export const clear = (a, b) => Math.abs(a - b) >= 2;
export const partnerSkill = (n) => (n === 5 ? "fuenfer" : n === 10 ? "zehner" : null);

/** What a question's `fits` may ask about the child: is a skill open, is it being practised, is it a hard moment,
 *  how many answers it gave. */
export const context = (rec, now = Date.now()) => ({
  open: (id) => isOpen(rec, id, now),
  dran: (id) => dran(rec, id, now),
  easy: rec.wrongRow >= 3,
  // How many answers the child gave for a skill: a new perspective comes once the easy one is known (30.11.).
  answers: (id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0),
});

/**
 * Plan a GameRun (runs.js) at the pond, with the one owl of every place (gamerun.js). How a pond question offers
 * itself: the catalogue's `fits` and `params`, and two that follow the scene of the run so far:
 *   - "Wie viele?": while counting is practised about every fifth run both pads, otherwise one pad (and then the
 *     total); never the pad whose frogs were just guessed behind the masks; only a pad whose counting is in the
 *     Fragenkatalog; filled up with last of all;
 *   - "Zusammen": always right after one pad was counted, when that counting is in the catalogue.
 * While mehr or weniger is practised, only a clear difference (the catalogue's `fits`).
 * Returns [{ q, p }]: the catalogue question and what was chosen for it (a pad).
 */
export function plan(run, rec, scene, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const offer = (q, s, chosen) => {
    if (!q.fits(s, ctx)) return [];
    if (q.id === "wie-viele") {
      const known = chosen.find((c) => c.q.id === "maske")?.p;
      const two = dran(rec, countSkill(Math.max(s.rot, s.gruen)), now) && rnd() < BOTH_PADS;
      const pads = (two ? ["rot", "gruen"] : [rnd() < 0.5 ? "rot" : "gruen"]).filter((x) => x !== known);
      return pads.map((p) => ({ p, skill: countSkill(s[p]), last: true }));
    }
    if (q.id === "zusammen") {
      const counted = chosen.filter((c) => c.q.id === "wie-viele");
      return [{ p: null, skill: skillOf(q, s, null), always: counted.length === 1 }];
    }
    const p = q.params ? q.params(s, rnd, ctx) : null;
    return [{ p, skill: skillOf(q, s, p), chance: q.chance ?? 1 }];
  };
  const steps = GameRun.plan(run, { rec, rnd, now, world: World.create(scene), byId, offer, events: (q, s, p) => q.events?.(s, p) ?? [] });
  return steps.map(({ q, p }) => ({ q, p }));
}
