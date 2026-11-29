// What a child can, place by place, for the parents' page (eltern/eltern.js). Pure functions over the child's
// skill record (offen/skills.js, key "offen:<child>") and memory levels (memory/deck.js, key "memory:<child>"):
// no screen, no storage (tools/check-eltern.mjs runs them in Node).
//
// The record is shared by all places: a skill learnt at the pond counts at the apple tree too. A skill that two
// places practise is listed under both, but counted once in the totals.

import * as S from "../offen/skills.js";
import { PLACES } from "../offen/places.js";
import { SKILLS_AT } from "../offen/tal.js";
import { TABLES, LADDERS } from "../memory/deck.js";

const SURE = new Set(["sicher", "lange", "gemeistert"]);

/** Every place in the ring's order with its skills (S.report lines), how many are sicher and whether it was played. */
export function progress(rec, now = Date.now()) {
  const lines = Object.fromEntries(S.report(rec, now).map((r) => [r.id, r]));
  const places = PLACES.map(({ id }) => {
    const skills = (SKILLS_AT[id] ?? []).map((k) => lines[k]);
    return {
      id,
      skills,
      sure: skills.filter((r) => SURE.has(r.stand)).length,
      played: skills.some((r) => r.right + r.wrong > 0),
    };
  });
  const all = Object.values(lines);
  return {
    places,
    stars: rec.stars,
    answers: all.reduce((n, r) => n + r.right + r.wrong, 0),
    sure: all.filter((r) => SURE.has(r.stand)).length,
    skills: all.length,
  };
}

/** The memory tables this child has played: level (1-based) of how many. */
export const memoryLevels = (levels) =>
  TABLES.filter((t) => Number.isInteger(levels?.[t])).map((t) => ({ id: t, level: levels[t] + 1, of: LADDERS[t].length }));
