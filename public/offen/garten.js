// The garden of the open Tal (#/garten): directions and ways, as a loop. The world is simulated in garten-welt.js;
// this screen only draws it and plays its events. A carrot grows (seen, not said), "Hilf dem Maulwurf zur Karotte!", the child steers the mole to it with
// the four arrow buttons (free, cannot be wrong: at the edge he bumps), he eats it. Then one or two guesses: a plan
// of arrows lies by the garden, "In welchem Beet kommt der Maulwurf raus?", and he digs it. Then the next carrot.
// About every second time a guess comes right after the carrot grew: "Kommt der Maulwurf genau bei der Karotte
// raus?" (tick or cross) or "In welchem Beet kommt er raus?"; if the plan brings him there, he eats it at once.

import { textsIn } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./garten-welt.js";
import { figure } from "./figures.js";
import { setup } from "./scene.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.garten;
  const S = setup(root, { place: "garten", X, title: Y.title, skills: Welt.SKILLS });
  const { rec, scene, below, askTap } = S;

  const zettel = el("div", "gt-zettel");
  const garden = el("div", "gt-garden");
  scene.append(zettel, garden);

  const world = Welt.create();
  const beds = {}; // key "x,y" -> bed button
  const mole = el("span", "gt-mole");
  mole.append(figure("maulwurf"));
  mole.setAttribute("aria-label", Y.mole);
  const arrow = (dir, cls = "gt-arrow-fig") => figure("pfeil", `${cls} dir-${dir}`);
  const bed = (k) => beds[k];
  const tile = (d, fresh = false) => {
    const t = el("span", `gt-tile${fresh ? " pop" : ""}`);
    t.setAttribute("aria-label", Y.dir[d]);
    t.append(arrow(d));
    return t;
  };
  let carrotNode = null;

  garden.style.setProperty("--n", world.state.n);
  for (let y = 0; y < world.state.n; y++)
    for (let x = 0; x < world.state.n; x++) {
      const k = Welt.key({ x, y });
      const b = button("gt-bed", Y.bed);
      b.dataset.key = k;
      beds[k] = b;
      garden.append(b);
    }

  const moveMole = (c, bump = false) => {
    bed(Welt.key(c)).append(mole);
    mole.classList.remove("pop");
    void mole.offsetWidth;
    mole.classList.add("pop");
    if (bump) shake(mole);
  };

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) return false;
    const s = world.state;
    if (e.type === "auftauchen") {
      moveMole(s.maul);
      sound.tap();
      await wait(500);
    } else if (e.type === "graben") {
      // The step is written on the trail: steering →, → leaves → → on the paper.
      if (before.spur?.length === 0) zettel.replaceChildren();
      zettel.append(tile(e.dir, true));
      moveMole(s.maul);
      sound.tap();
    } else if (e.type === "wachsen") {
      zettel.replaceChildren(); // a new carrot, a fresh trail
      carrotNode = el("span", "gt-veg grow");
      carrotNode.setAttribute("aria-label", Y.carrot);
      carrotNode.append(figure("karotte"));
      bed(Welt.key(e)).append(carrotNode);
      sound.tap();
      await wait(650);
    } else if (e.type === "fressen") {
      carrotNode?.classList.add("eaten");
      sound.right();
      await wait(700);
      carrotNode?.remove();
      carrotNode = null;
    } else if (e.type === "zettel") {
      zettel.replaceChildren(
        ...s.zettel.map((d) => tile(d, true)),
      );
      await wait(700);
    } else if (e.type === "ablaufen") {
      // Arrow by arrow: the arrow on the plan lights up, the mole digs one bed; at the edge he bumps.
      const way = Welt.walk(before, before.maul, before.zettel);
      const tiles = [...zettel.children];
      for (let i = 1; i < way.length; i++) {
        tiles.forEach((t, j) => t.classList.toggle("now", j === i - 1));
        moveMole(way.at(i), Welt.key(way.at(i)) === Welt.key(way.at(i - 1)));
        sound.tap();
        await wait(520);
      }
      await wait(300);
    } else if (e.type === "weglegen") {
      [...zettel.children].forEach((t) => t.classList.add("away"));
      await wait(450);
      zettel.replaceChildren();
    }
    return true;
  }

  /** The four arrow buttons in a cross, under the garden. */
  function arrowPad() {
    const box = el("div", "gt-pad");
    const keys = Welt.DIR_IDS.map((d) => {
      const b = button(`btn gt-key k-${d}`, Y.dir[d]);
      b.dataset.dir = d;
      b.append(arrow(d, "btn-sign"));
      box.append(b);
      return b;
    });
    below.replaceChildren(box);
    return keys;
  }

  /** Steering: the child digs the mole to the carrot, tap by tap. Nothing is wrong; at the edge he bumps. Every
   *  time the owl says what to do: "Hilf dem Maulwurf zur Karotte!" (asked for 28.11.). */
  function steer() {
    const keys = arrowPad();
    keys.forEach((k) => k.classList.add("offer"));
    voice.ask(Y.steer, true, true);
    return new Promise((resolve) => {
      let busy = false;
      const offs = keys.map((k) => {
        const f = async () => {
          if (busy) return;
          keys.forEach((x) => x.classList.remove("offer"));
          if (!(await act({ type: "graben", dir: k.dataset.dir }))) {
            shake(mole);
            sound.tap();
            return;
          }
          if (Welt.key(world.state.maul) !== Welt.key(world.state.karotte)) return;
          busy = true;
          offs.forEach((off) => off());
          below.replaceChildren();
          await wait(250);
          await act({ type: "fressen" });
          resolve();
        };
        k.addEventListener("click", f);
        return () => k.removeEventListener("click", f);
      });
    });
  }

  /** One guess: the plan lies down, the question, then he digs it (and eats the carrot if he lands on it). */
  async function guess(st) {
    voice.newTask();
    for (const e of st.events) await act(e);
    if (st.form === "janein") {
      // Tick or cross, signs instead of words.
      const box = el("div", "answers words");
      const nodes = ["ja", "nein"].map((v) => {
        const b = S.signButton("btn word-btn", v === "ja" ? X.yes : X.no, v === "ja" ? "ok" : "no");
        b.dataset.v = v;
        box.append(b);
        return b;
      });
      below.replaceChildren(box);
      bed(Welt.key(world.state.karotte)).classList.add("asked");
      await askTap(Y.trifft, st.skill, nodes, (b) => b.dataset.v === st.answer);
      bed(Welt.key(world.state.karotte)).classList.remove("asked");
      below.replaceChildren();
    } else await askTap(Y.wo, st.skill, Object.values(beds), (b) => b.dataset.key === st.answer);
    for (const e of st.after) await act(e);
    await wait(300);
  }

  async function loop() {
    voice.newTask();
    await act(Welt.carrot(rec, world.state));
    await wait(300);
    // Now and then a guess right after the carrot grew: does the plan reach it, or where does he come out?
    for (const st of Welt.first(rec, world.state)) await guess(st);
    if (world.state.karotte) await steer();
    voice.newTask();
    await wait(400);
    for (const st of Welt.guesses(rec, world.state)) await guess(st);
    // The next carrot just grows: the picture shows it, nothing is said (28.11.).
    await wait(400);
    return loop();
  }

  async function begin() {
    for (const e of Welt.start(world.state)) await act(e);
    return loop();
  }

  begin().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
