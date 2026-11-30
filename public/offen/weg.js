// What the child can see of their own way through the Tal (asked for 29.11.: "the child should stay until it has
// learned all skills"). The owl's bookkeeping (skills.js) is invisible to a child; this module turns it into
// things on the map: a petal for every skill that was ever sicher, a keepsake for every place whose skills were
// all sicher once, a sparkle where something new has opened, and the owl's tip where to go next.
// "Ever sicher" (wasSure), not the stand of today: what the child has earned never goes away again, even when a
// skill wobbles and is practised again (the parents' page shows the stand of today).
// Pure functions over the skill record: no screen, no storage (tools/check-offen.mjs runs them in Node).

import { SKILLS, stand, refreshDue, wasMastered, isRand } from "./skills.js";
import { SKILLS_AT } from "./tal.js";
import { PLACES } from "./places.js";

/** The keepsake each place gives once all its skills were sicher: a figure of figures.js. */
export const KEEPSAKES = {
  teich: "keks", // the picnic (was the pond's lotus until 29.11.)
  huette: "kugel",
  garten: "karotte",
  spielplatz: "ball",
  bauklotz: "wuerfel",
  bach: "fahne",
  tierhaus: "hare",
  perlen: "ring",
  zimmer: "sonne",
  malbrett: "falter",
  rampe: "rolle",
  wippe: "kuerbis",
};

const learned = (rec, id) => !!rec.skills[id]?.wasSure;
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);
const def = (id) => SKILLS.find((k) => k.id === id);

/** A skill that opened because the child learned the one before it, and was not tried yet: something new. */
const fresh = (rec, id, now) => def(id)?.after.length > 0 && stand(rec, id, now) === "neu";

/** The skills of a place that count for its keepsake and the end: not the Rand ones (decided 29.11.). */
const core = (id) => (SKILLS_AT[id] ?? []).filter((k) => !isRand(k));

/** Every place in the ring's order: how many skills, how many learned, done, played, something new there. Rand
 *  skills are not counted, but playing one, something new or a check due there still counts. */
export function growth(rec, now = Date.now()) {
  return PLACES.map(({ id }) => {
    const all = SKILLS_AT[id] ?? [];
    const skills = core(id);
    const n = skills.filter((k) => learned(rec, k)).length;
    return {
      id,
      total: skills.length,
      learned: n,
      done: skills.length > 0 && n === skills.length,
      played: all.some((k) => answers(rec, k) > 0),
      fresh: skills.some((k) => fresh(rec, k, now)),
      practising: skills.some((k) => ["uebt", "wackelt"].includes(stand(rec, k, now))),
      // A check is due here: the week's check of a skill sicher for a week, or a Stichprobe of a gemeistert one.
      // The owl sends the child there too, also to a place that is done (review, 29.11.).
      due: all.some((k) => stand(rec, k, now) === "lange" || refreshDue(rec, k, now)),
    };
  });
}

/** The places whose skills are all learned now, of the places that practise `skill`. */
export const doneWith = (rec, skill) =>
  PLACES.filter(({ id }) => (SKILLS_AT[id] ?? []).includes(skill) && core(id).every((k) => learned(rec, k))).map((p) => p.id);

/**
 * Where the owl suggests going next, or null when everything is learned. Only a suggestion: every place stays open.
 *   start   nothing played yet: the pond
 *   neu     something new opened at a place
 *   besuch  a place the child has not played yet
 *   ueben   a place with skills still being practised, or (once every place is done) a place where a check is
 *           due: the week's check or a Stichprobe
 * Among places of the same kind the owl walks on round the ring from the place played last, and does not send the
 * child back to where it just was unless nothing else is left. The same record gives the same tip.
 */
export function tip(rec, last = null, now = Date.now()) {
  const g = growth(rec, now);
  if (!g.some((p) => p.played)) return { place: "teich", why: "start" };
  const from = Math.max(0, PLACES.findIndex((p) => p.id === last));
  const ring = [...g.slice(from + 1), ...g.slice(0, from + 1)]; // the place played last comes at the very end
  const first = (ok) => ring.find((p) => !p.done && ok(p));
  const p = first((p) => p.fresh) ?? first((p) => !p.played) ?? first((p) => p.practising) ?? first(() => true) ?? ring.find((p) => p.due);
  if (!p) return null;
  return { place: p.id, why: p.fresh ? "neu" : !p.played ? "besuch" : "ueben" };
}

/** The end of the Tal (review, 29.11.): every skill was gemeistert once, so the week's check passed everywhere.
 *  The keepsakes come when a place's skills were sicher; the finale and the certificate only now. */
export const allMastered = (rec) => SKILLS.every(({ id, rand }) => rand || wasMastered(rec, id));
