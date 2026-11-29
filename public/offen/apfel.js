// The apple tree of the open Tal: its simulated world and what the owl plans there. Pure, no screen
// (apfelbaum.js draws it, tools/check-offen.mjs plays it).
//
// State: { tree, basket, hares: [a, b, …] } apples on the tree, in the basket, in front of each hare.
// Events:
//   { type: "wachsen", n }        n apples grow on the tree (a new event starts; hares and basket empty)
//   { type: "leer" }              a new event starts with a bare tree (hares and basket empty)
//   { type: "wachs" }             one apple grows on the tree (the child taps the crown)
//   { type: "pflueck" }           one apple from the tree into the basket
//   { type: "zurueck" }           one apple from the basket back onto the tree
//   { type: "hasen", n }          n hares come to share (two, later three)
//   { type: "gib", to }           one apple from the basket to hare `to`
//   { type: "nimm", from }        one apple from hare `from` back into the basket
// An event that cannot happen is refused and changes nothing.

import { isOpen, isSure, often, stand, asks } from "./skills.js";

const RULES = {
  wachsen: (s, e) => (e.n > 0 ? { tree: e.n, basket: 0, hares: [] } : null),
  leer: () => ({ tree: 0, basket: 0, hares: [] }),
  wachs: (s) => (s.tree < 10 ? { ...s, tree: s.tree + 1 } : null),
  pflueck: (s) => (s.tree > 0 ? { ...s, tree: s.tree - 1, basket: s.basket + 1 } : null),
  zurueck: (s) => (s.basket > 0 ? { ...s, tree: s.tree + 1, basket: s.basket - 1 } : null),
  hasen: (s, e) => (e.n >= 2 && e.n <= 3 ? { ...s, hares: Array(e.n).fill(0) } : null),
  gib: (s, e) => (s.basket > 0 && e.to in s.hares ? { ...s, basket: s.basket - 1, hares: s.hares.map((h, i) => (i === e.to ? h + 1 : h)) } : null),
  nimm: (s, e) => (s.hares[e.from] > 0 ? { ...s, basket: s.basket + 1, hares: s.hares.map((h, i) => (i === e.from ? h - 1 : h)) } : null),
};

export function next(state, event) {
  const rule = RULES[event.type];
  return rule ? rule(state, event) : null;
}

export function create(state = { tree: 0, basket: 0, hares: [] }) {
  const w = {
    state: { ...state, hares: [...state.hares] },
    send(event) {
      const s = next(w.state, event);
      if (!s) return false;
      w.state = s;
      return true;
    },
  };
  return w;
}

/** Is every hare's pile the same, with fewer apples left in the basket than there are hares? */
export const fair = (s) => s.hares.length > 0 && s.hares.every((h) => h === s.hares[0]) && s.basket < s.hares.length;

const DRAN = ["neu", "uebt", "wackelt"];
/** How often the apples fall by themselves instead of being picked. */
export const FALL = 0.2;
const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
export const countSkill = (k) => (k <= 5 ? "zaehlen5" : "zaehlen10");
/** The skill of "Wie viele sind jetzt im Korb?" after one more apple fell: one more, once it is open. */
export const oneMoreSkill = (rec, k, now = Date.now()) => (isOpen(rec, "dazu", now) ? "dazu" : countSkill(k));

/** Questions per event at the tree (picking not counted): very few at first, then longer, but not overdone. */
export const MIN_Q = 2;
export const MAX_Q = 5;
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);
/** A child new here: a small tree and one question besides picking (asked for every place 28.11.: very easy at first). */
export const early = (rec) => answers(rec, "zaehlen5") + answers(rec, "legen") < 6;

/** How many questions a plan asks. */
export const questions = (p) => [p.askFirst, p.askBasket, p.askLeft, p.oneFalls, !!p.share].filter(Boolean).length;

/**
 * One event at the tree. It starts with the child tapping the bare crown until n apples have grown (nothing to
 * get wrong), then:
 *   { n, pick, share: null | { hares, each, rest }, askFirst, askBasket, askLeft, oneFalls, fall }
 * in this order: "Wie viele Äpfel hängen auf dem Baum?" (askFirst), picking, "Wie viele Äpfel sind im Korb?"
 * (askBasket), "Wie viele hängen noch am Baum?" (askLeft), one more apple falls: "Wie viele sind jetzt im
 * Korb?" (oneFalls, one more), sharing among hares. At least MIN_Q questions per event.
 * n apples grow; "Pflück vier Äpfel." (Menge legen) takes `pick` of them, or about every fifth time (fall)
 * they fall into the basket by themselves; "Wie viele hängen noch?" (counting)
 * when askLeft. Once sharing fairly is open (sicher at the pond first), the owl often brings hares: the picked
 * apples are shared among them, "Gib jedem gleich viele.", and once that is sicher sometimes with a rest:
 * "Wie viele bleiben übrig?". Up to 5 until counting to 10 is open.
 */
export function plan(rec, rnd = Math.random, now = Date.now()) {
  if (early(rec)) {
    // Two or three apples, the child picks one: "Wie viele Äpfel hängen auf dem Baum?" and the picking, no more.
    const n = between(rnd, 2, 3);
    return { n, pick: 1, share: null, askFirst: true, askBasket: false, askLeft: false, oneFalls: false, fall: false, sagt: null };
  }
  const big = isOpen(rec, "zaehlen10", now);
  const top = big ? 10 : 5;
  const wantShare = rec.wrongRow < 3 && isOpen(rec, "teilen", now) && rnd() < often(rec, "teilen", now);
  let share = null;
  let pick;
  if (wantShare) {
    const hares = isSure(rec, "teilen", now) && big && rnd() < 0.5 ? 3 : 2;
    const withRest = asks(rec, "rest", now) && rnd() < Math.max(often(rec, "rest", now), 0.3);
    const rest = withRest ? between(rnd, 1, hares - 1) : 0;
    const most = Math.floor((top - rest) / hares);
    const each = between(rnd, 1, Math.max(1, Math.min(most, big ? 4 : 2)));
    pick = hares * each + rest;
    share = { hares, each, rest };
  } else pick = between(rnd, 1, Math.min(top - 1, big ? 6 : 4));
  const n = Math.min(top, pick + between(rnd, 1, big ? 4 : 2));
  // Counting what still hangs: almost always while counting is practised, now and then once it is sicher.
  const left = n - pick;
  const skill = countSkill(left);
  // About every fifth time the apples fall into the basket by themselves (seen, not told): no picking, so the
  // owl always asks what still hangs.
  // Picking counts for "legen": once that left the Fragenkatalog, the apples always fall by themselves.
  const fall = rnd() < FALL || !asks(rec, "legen", now);
  const askLeft = asks(rec, skill, now) && (fall || rnd() < (DRAN.includes(stand(rec, skill, now)) ? 0.9 : often(rec, skill, now) + 0.15));
  // "Wie viele Äpfel hängen auf dem Baum?" first: every round while counting this many is practised, then about
  // every third round.
  const first = countSkill(n);
  const askFirst = asks(rec, first, now) && (DRAN.includes(stand(rec, first, now)) || rnd() < 1 / 3);
  // Fill up to MIN_Q questions: the basket, one more falling (not while sharing: the basket goes to the hares),
  // what still hangs, and the first question last, so it keeps its own rhythm (every third round once sure).
  // "Wie viele Äpfel sind im Korb?" only when they fell by themselves: after picking the owl's number it would ask
  // what the child just did (28.11.: no pointless steps).
  const p = { n, pick, share, askFirst, askBasket: fall && rnd() < 0.6, askLeft, oneFalls: false, fall };
  const basketSkill = countSkill(pick);
  if (!asks(rec, basketSkill, now)) p.askBasket = false;
  const fill = [
    () => fall && asks(rec, basketSkill, now) && !p.askBasket && (p.askBasket = true),
    () => !share && !p.oneFalls && asks(rec, oneMoreSkill(rec, pick + 1, now), now) && (p.oneFalls = true),
    () => asks(rec, skill, now) && !p.askLeft && (p.askLeft = true),
    () => asks(rec, first, now) && !p.askFirst && (p.askFirst = true),
  ];
  for (const f of fill) if (questions(p) < MIN_Q) f();
  if (questions(p) > MAX_Q) p.askBasket = false;
  // Now and then the first question is a check: "Die Eule sagt: Am Baum hängen 5 Äpfel. Stimmt das?" Half the
  // time the owl is right, else one off.
  p.sagt = null;
  if (p.askFirst && answers(rec, first) >= 6 && rnd() < 0.3) p.sagt = rnd() < 0.5 ? n : n === 1 || rnd() < 0.5 ? n + 1 : n - 1;
  return p;
}
