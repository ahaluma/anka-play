// The skills of every place of the open Tal, in the ring's order (places.js), each in the order the parents' page
// (eltern/eltern.js) shows them. The pond's are the skills without `places` in skills.js; the apple tree also
// practises counting and laying an amount, which are the pond's skills. Each newer place is its own simulated
// world (wiese-welt.js, garten-welt.js, ...): state, events, question catalogue and the plan of a round in one
// file; the place's screen draws it, tools/check-offen.mjs plays it in Node.

import { skillsAt } from "./skills.js";
import { SKILLS as WIESE_SKILLS } from "./wiese-welt.js";
import { SKILLS as GARTEN_SKILLS } from "./garten-welt.js";
import { SKILLS as HUETTE_SKILLS } from "./huette-welt.js";
import { SKILLS as WALDRAND_SKILLS } from "./waldrand-welt.js";
import { SKILLS as HUEGEL_SKILLS } from "./huegel-welt.js";
import { SKILLS as BACH_SKILLS } from "./bach-welt.js";
import { SKILLS as HASENHAUS_SKILLS } from "./hasenhaus-welt.js";
import { SKILLS as SPIELPLATZ_SKILLS } from "./spielplatz-welt.js";
import { SKILLS as WERKSTATT_SKILLS } from "./werkstatt-welt.js";

export const SKILLS_AT = {
  teich: skillsAt("teich").map((k) => k.id),
  wiese: WIESE_SKILLS,
  hasenhaus: HASENHAUS_SKILLS,
  apfelbaum: ["legen", "zaehlen5", "zaehlen10", "teilen", "rest"],
  waldrand: WALDRAND_SKILLS,
  huette: HUETTE_SKILLS,
  huegel: HUEGEL_SKILLS,
  werkstatt: WERKSTATT_SKILLS,
  garten: GARTEN_SKILLS,
  bach: BACH_SKILLS,
  spielplatz: SPIELPLATZ_SKILLS,
};
