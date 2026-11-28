// The skills of the newer places of the open Tal, in the order the parents' table shows them. Each place is its own
// simulated world (wiese-welt.js, garten-welt.js, huette-welt.js, waldrand-welt.js, huegel-welt.js, bach-welt.js):
// state, events, question catalogue and the plan of a round in one file; the place's screen draws it,
// tools/check-offen.mjs plays it in Node.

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
  wiese: WIESE_SKILLS,
  garten: GARTEN_SKILLS,
  huette: HUETTE_SKILLS,
  waldrand: WALDRAND_SKILLS,
  huegel: HUEGEL_SKILLS,
  bach: BACH_SKILLS,
  hasenhaus: HASENHAUS_SKILLS,
  spielplatz: SPIELPLATZ_SKILLS,
  werkstatt: WERKSTATT_SKILLS,
};
