// The skills of every place of the open Tal, in the ring's order (places.js), each in the order the parents' page
// (eltern/eltern.js) shows them. The pond's are the skills without `places` in skills.js; the apple tree also
// practises counting and laying an amount, which are the pond's skills. Each newer place is its own simulated
// world (garten-welt.js, huette-welt.js, ...): state, events, question catalogue and the plan of a round in one
// file; the place's screen draws it, tools/check-offen.mjs plays it in Node.

import { skillsAt } from "./skills.js";
import { SKILLS as GARTEN_SKILLS } from "./garten-welt.js";
import { SKILLS as HUETTE_SKILLS } from "./huette-welt.js";
import { SKILLS as SPIELPLATZ_SKILLS } from "./spielplatz-welt.js";
import { SKILLS as BAUKLOTZ_SKILLS } from "./bauklotz-welt.js";
import { SKILLS as BACH_SKILLS } from "./bach-welt.js";
import { SKILLS as TIERHAUS_SKILLS } from "./tierhaus-welt.js";
import { SKILLS as PERLEN_SKILLS } from "./perlen-welt.js";
import { SKILLS as ZIMMER_SKILLS } from "./zimmer-welt.js";
import { SKILLS as MALBRETT_SKILLS } from "./malbrett-welt.js";
import { SKILLS as RAMPE_SKILLS } from "./rampe-welt.js";
import { SKILLS as WIPPE_SKILLS } from "./wippe-welt.js";

export const SKILLS_AT = {
  teich: skillsAt("teich").map((k) => k.id),
  huette: HUETTE_SKILLS,
  garten: GARTEN_SKILLS,
  spielplatz: SPIELPLATZ_SKILLS,
  bauklotz: BAUKLOTZ_SKILLS,
  bach: BACH_SKILLS,
  tierhaus: TIERHAUS_SKILLS,
  perlen: PERLEN_SKILLS,
  zimmer: ZIMMER_SKILLS,
  malbrett: MALBRETT_SKILLS,
  rampe: RAMPE_SKILLS,
  wippe: WIPPE_SKILLS,
};
