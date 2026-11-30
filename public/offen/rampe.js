// The ramp of the open Tal (#/rampe, 30.11.): a board leaning on a box, a basket at its foot, a crate with a ball,
// a cube, a roll and a brick. The world is simulated in rampe-welt.js; this screen only draws it and plays its events.
// The setup stays the same all the time (asked for 30.11.: "easy setup, like the picnic"): only where the four solids
// are changes. Each solid is one node that moves (and rolls) from the crate to the top of the ramp and down into the
// basket; the child taps the solids themselves.

import { textsIn } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./rampe-welt.js";
import { setup } from "./scene.js";
import { figure } from "./figures.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.rampe;
  const S = setup(root, { place: "rampe", X, title: Y.title });
  const { rec, scene, below, askTap, cards, yesNo } = S;

  const stage = el("div", "ra-stage");
  const layer = (cls) => {
    const n = el("div", cls);
    stage.append(n);
    return n;
  };
  layer("ra-himmel");
  layer("ra-boden");
  layer("ra-podest");
  layer("ra-brett");
  const korb = layer("ra-korb");
  korb.setAttribute("aria-label", Y.korb);
  const kiste = layer("ra-kiste");
  kiste.setAttribute("aria-label", Y.kiste);
  const auge = layer("ra-auge");
  scene.append(stage);

  const world = Welt.create();
  /** The four solids, one node each. */
  const DING = Object.fromEntries(
    Welt.KOERPER.map((d) => {
      const b = button("ra-ding", Y.name[d]);
      b.dataset.item = d;
      b.append(figure(d));
      stage.append(b);
      return [d, b];
    }),
  );

  /** Where each solid stands now (cqw), from the state of the world. */
  function draw(rollend = []) {
    const s = world.state;
    const at = (d, x, y, cls = "") => {
      const n = DING[d];
      n.style.left = `${x}cqw`;
      n.style.top = `${y}cqw`;
      n.className = `ra-ding ${cls}${rollend.includes(d) ? " rollt" : ""}`.trim();
    };
    s.kiste.forEach((d) => at(d, 4 + Welt.KOERPER.indexOf(d) * 14.5, 73));
    s.oben.forEach((d, k) => at(d, 1 + k * 13, 18.5));
    s.korb.forEach((d, k) => at(d, 76 + k * 5, 58 - k * 2, "unten"));
    if (s.blick) at(s.blick, 58, 8, "gross");
    auge.classList.toggle("an", !!s.blick);
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const vorher = world.state;
    if (!world.send(e)) return false;
    if (e.type === "rollen") {
      const rollend = vorher.oben.filter((d) => Welt.ROLLT[d]);
      draw(rollend);
      sound.tap();
      await wait(1100);
    } else if (e.type === "legen" || e.type === "blick") {
      draw();
      sound.tap();
      await wait(600);
    } else {
      draw();
      await wait(e.type === "zurueck" ? 500 : 400);
    }
    return true;
  }

  const inKiste = () => world.state.kiste.map((d) => DING[d]);
  const oben = () => world.state.oben.map((d) => DING[d]);

  /** One question at the ramp: its events, the question, then what happens with the answer. */
  async function question(st) {
    voice.newTask();
    for (const e of st.events) await act(e);
    const is = (n) => String(n.dataset.item) === String(st.answer);
    const p = st.p;
    let after = st.after;
    if (st.id === "zeig") await askTap(Y.zeig[p.ding], st.skill, inKiste(), is);
    else if (st.id === "leg") {
      // Any solid of the kind is right; the one tapped goes onto the ramp.
      let tapped = null;
      const nodes = inKiste();
      const mark = (ev) => (tapped = ev.currentTarget);
      nodes.forEach((n) => n.addEventListener("click", mark, true));
      const ok = await askTap(Y.leg[p.rollt ? "rollt" : "bleibt"], st.skill, nodes, (n) => st.answer.includes(n.dataset.item));
      nodes.forEach((n) => n.removeEventListener("click", mark, true));
      if (ok && tapped) after = [{ type: "legen", ding: tapped.dataset.item }, { type: "rollen" }];
    } else if (st.id === "rollt") await askTap(Y.rollt[p.rollt ? "rollt" : "bleibt"], st.skill, oben(), is);
    else if (st.id === "stimmt") await askTap(X.eule(Y.sagt[p.ding]), st.skill, yesNo(), is);
    else if (st.id === "alltag") await askTap(Y.alltag[p.ding], st.skill, cards(p.wahl, (d) => figure(d), (d) => Y.ding[d]), is);
    else if (st.id === "vonoben") await askTap(Y.vonoben[p.ding], st.skill, cards(p.wahl, (f) => figure(f), (f) => Y.form[f]), is);
    below.replaceChildren();
    for (const e of after ?? []) await act(e);
    await wait(300);
  }

  let erklaert = false;
  async function runde() {
    voice.newTask();
    const p = Welt.plan(rec, world.state);
    if (!erklaert) {
      erklaert = true;
      await voice.tell(Y.start);
    }
    for (const st of p.steps) await question(st);
    voice.newTask();
    for (const e of p.end) await act(e);
    await voice.tell(Y.ende);
    await S.roundEnd();
    return runde();
  }

  draw();
  runde().catch(() => {});
  return () => voice.clear();
}
