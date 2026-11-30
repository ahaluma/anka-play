// The seesaw of the open Tal (#/wippe, 30.11.): a seesaw on the meadow and a basket with a pumpkin, a stone, an apple,
// a pebble and a big balloon. The world is simulated in wippe-welt.js; this screen only draws it and plays its events.
// The setup stays the same all the time (asked for 30.11.: "easy setup, like the picnic"): only what sits on the two
// seats changes, and whether the owl still holds the seesaw level (two posts under it). The heavier side goes down.

import { textsIn } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./wippe-welt.js";
import { setup } from "./scene.js";
import { figure } from "./figures.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.wippe;
  const S = setup(root, { place: "wippe", X, title: Y.title });
  const { rec, scene, below, askTap, cards, yesNo } = S;

  const stage = el("div", "wi-stage");
  const layer = (cls) => {
    const n = el("div", cls);
    stage.append(n);
    return n;
  };
  layer("wi-himmel");
  layer("wi-wiese");
  const stuetzen = [layer("wi-stuetze links"), layer("wi-stuetze rechts")];
  const brett = layer("wi-brett");
  layer("wi-bock");
  const korb = layer("wi-korb");
  korb.setAttribute("aria-label", Y.korb);
  scene.append(stage);

  /** The two seats on the board; each holds what sits there, as a button to tap. */
  const SITZ = Object.fromEntries(
    Welt.SEITEN.map((seite) => {
      const b = button(`wi-sitz ${seite}`, Y.seite[seite]);
      brett.append(b);
      return [seite, b];
    }),
  );
  /** The things of the basket, one button each, in a fixed order. */
  const DING = Object.fromEntries(
    Welt.DINGE.map((d) => {
      const b = button(`wi-ding d-${d}`, Y.name[d]);
      b.dataset.item = d;
      b.append(figure(d));
      korb.append(b);
      return [d, b];
    }),
  );

  const world = Welt.create();

  /** The seesaw from the state of the world. */
  function draw() {
    const s = world.state;
    for (const seite of Welt.SEITEN) {
      const d = s[seite];
      const n = SITZ[seite];
      n.replaceChildren(...(d ? [figure(d)] : []));
      n.dataset.item = d ?? "";
      n.classList.toggle("d-ballon", d === "ballon");
      n.classList.toggle("leer", !d);
    }
    const imKorb = Welt.imKorb(s);
    for (const d of Welt.DINGE) DING[d].classList.toggle("weg", !imKorb.includes(d));
    const unten = Welt.unten(s);
    brett.style.transform = `rotate(${unten === "links" ? -12 : unten === "rechts" ? 12 : 0}deg)`;
    stuetzen.forEach((n) => n.classList.toggle("an", s.halt));
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const vorher = Welt.unten(world.state);
    if (!world.send(e)) return false;
    draw();
    const jetzt = Welt.unten(world.state);
    if (jetzt !== vorher && jetzt) {
      sound.tap();
      await wait(900);
    } else if (e.type === "setzen") {
      sound.tap();
      await wait(600);
    } else await wait(e.type === "zurueck" ? 450 : 500);
    return true;
  }

  const aufWippe = () => Welt.SEITEN.map((seite) => SITZ[seite]).filter((n) => n.dataset.item);
  const imKorb = () => Welt.imKorb(world.state).map((d) => DING[d]);

  /** One question at the seesaw: its events, the question, then what happens with the answer. */
  async function question(st) {
    voice.newTask();
    for (const e of st.events) await act(e);
    const is = (n) => String(n.dataset.item) === String(st.answer);
    const p = st.p;
    let after = st.after;
    if (st.id === "sehen") await askTap(Y.sehen, st.skill, aufWippe(), is);
    else if (st.id === "leg") {
      // Any thing heavy enough is right; the one tapped goes on the free seat.
      let tapped = null;
      const nodes = imKorb();
      const mark = (ev) => (tapped = ev.currentTarget);
      nodes.forEach((n) => n.addEventListener("click", mark, true));
      const ok = await askTap(Y.leg[p.ding], st.skill, nodes, (n) => st.answer.includes(n.dataset.item));
      nodes.forEach((n) => n.removeEventListener("click", mark, true));
      if (ok && tapped) after = [{ type: "setzen", seite: p.seite === "links" ? "rechts" : "links", ding: tapped.dataset.item }];
    } else if (st.id === "vorher") await askTap(Y.vorher, st.skill, aufWippe(), is);
    else if (st.id === "stimmt") await askTap(X.eule(Y.sagt[p.wort](world.state[p.seite])), st.skill, yesNo(), is);
    else if (st.id === "tiere") await askTap(Y.tiere[p.tier], st.skill, cards(p.wahl, (t) => figure(t), (t) => Y.tier[t]), is);
    below.replaceChildren();
    for (const e of after ?? []) await act(e);
    await wait(600);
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
