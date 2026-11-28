// The garden of the open Tal (#/garten): directions and ways. The world is simulated in garten-welt.js; this
// screen only draws it and plays its events. A run: the child steers the mole with the four arrow buttons, five
// taps, nothing to get wrong. Then the owl's questions, each built on the state the one before left: a plan of one
// arrow lies by the garden ("In welchem Beet kommt der Maulwurf raus?"), the child digs by a word ("Grab einen
// Schritt nach links!") or a vegetable grows on each side ("Welches Gemüse wächst links vom Maulwurf?"), the child
// lays a way to a vegetable with the arrows, a longer plan ("Zu welchem Gemüse gräbt der Maulwurf?"), a plan with
// one wrong arrow ("Welcher Pfeil ist falsch?"). Then the harvest, and the next run starts where the mole is.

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
  const { rec, count, scene, below, askTap, signButton, onward } = S;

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
  const vegOf = (k) => bed(k)?.querySelector(".gt-veg");

  function drawGarden() {
    const s = world.state;
    garden.style.setProperty("--n", s.n);
    garden.replaceChildren();
    for (const k of Object.keys(beds)) delete beds[k];
    for (let y = 0; y < s.n; y++)
      for (let x = 0; x < s.n; x++) {
        const k = Welt.key({ x, y });
        const b = button("gt-bed", Y.bed);
        b.dataset.key = k;
        beds[k] = b;
        garden.append(b);
        if (s.beete[k]) b.append(veg(s.beete[k]));
      }
    if (s.maul) bed(Welt.key(s.maul)).append(mole);
  }
  function veg(ding) {
    const v = el("span", "gt-veg");
    v.dataset.ding = ding;
    v.setAttribute("aria-label", Y.ding[ding].name);
    v.append(figure(ding));
    return v;
  }
  function drawZettel(pfeile, fresh = false) {
    zettel.replaceChildren();
    zettel.classList.remove("used");
    (pfeile ?? []).forEach((d, i) => {
      const t = el("span", "gt-tile");
      t.dataset.i = i;
      t.setAttribute("aria-label", Y.dir[d]);
      t.append(arrow(d));
      if (fresh) t.classList.add("pop");
      zettel.append(t);
    });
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
    if (!world.send(e)) throw new Error(`garten: the event ${e.type} cannot happen`);
    const s = world.state;
    if (e.type === "groesse") drawGarden();
    else if (e.type === "auftauchen") {
      moveMole(s.maul);
      sound.tap();
      await wait(600);
    } else if (e.type === "graben") {
      moveMole(s.maul);
      sound.tap();
      await wait(350);
    } else if (e.type === "wachsen") {
      const v = veg(e.ding);
      v.classList.add("grow");
      bed(Welt.key(e)).append(v);
      sound.tap();
      await wait(650);
    } else if (e.type === "zettel") {
      drawZettel(s.zettel, true);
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
      tiles.forEach((t) => t.classList.remove("now"));
      zettel.classList.add("used"); // walked: the plan is put away, until it is asked about or a new one comes
      await wait(300);
    } else if (e.type === "korrigieren") {
      const t = zettel.children[e.i];
      t.replaceChildren(arrow(e.dir));
      t.setAttribute("aria-label", Y.dir[e.dir]);
      zettel.classList.remove("used");
      t.classList.add("fixed", "pop");
      sound.tap();
      await wait(800);
    } else if (e.type === "ernte") {
      const gone = [...garden.querySelectorAll(".gt-veg"), ...zettel.children];
      gone.forEach((g) => g.classList.add("away"));
      await wait(550);
      gone.forEach((g) => g.remove());
    }
  }

  /** Whoever comes or goes is announced before (28.11.): what grows, the harvest. */
  async function announce(events) {
    const grow = events.filter((e) => e.type === "wachsen");
    if (grow.length === 1) await voice.tell(Y.waechst(Y.ding[grow[0].ding]));
    else if (grow.length > 1) await voice.tell(Y.wachsen);
  }

  /** The four arrow buttons in a cross. `extra`: buttons beside it (take back an arrow, the tick). */
  function arrowPad(extra = []) {
    const box = el("div", "gt-pad");
    const keys = Welt.DIR_IDS.map((d) => {
      const b = button(`btn gt-key k-${d}`, Y.dir[d]);
      b.dataset.dir = d;
      b.append(arrow(d, "btn-sign"));
      box.append(b);
      return b;
    });
    const wrap = el("div", "gt-controls");
    wrap.append(box);
    if (extra.length) {
      const side = el("div", "gt-side");
      side.append(...extra);
      wrap.append(side);
    }
    below.replaceChildren(wrap);
    return keys;
  }

  /** The free action: five taps on the arrows, the mole digs. At the edge he bumps: nothing is wrong. */
  function steer() {
    const keys = arrowPad();
    keys.forEach((k) => k.classList.add("offer"));
    const asked = voice.ask(Y.steer, true, true);
    return new Promise((resolve) => {
      let n = 0;
      const offs = keys.map((k) => {
        const f = () => {
          if (document.body.classList.contains("listening")) return;
          if (!world.send({ type: "graben", dir: k.dataset.dir })) {
            shake(mole);
            sound.tap();
          } else {
            moveMole(world.state.maul);
            sound.tap();
          }
          if (++n >= Welt.FREE_STEPS) {
            offs.forEach((off) => off());
            asked.then(() => {
              below.replaceChildren();
              resolve();
            });
          }
        };
        k.addEventListener("click", f);
        return () => k.removeEventListener("click", f);
      });
    });
  }

  /** "Leg mit den Pfeilen den Weg zur Karotte!": arrows tapped onto the plan, one back with the cross, then the
   *  tick. The mole digs what the child laid. One answer for the skill; after a miss the owl sets the mole back
   *  and lays the right way. */
  async function layWay(st) {
    const from = { ...world.state.maul };
    const ding = world.state.beete[st.answer];
    bed(st.answer).classList.add("asked");
    await voice.ask(Y.legen(Y.ding[ding]), true, true);
    const laid = [];
    drawZettel(laid);
    const undo = signButton("btn gt-undo", Y.undo, "no");
    const tick = signButton("btn ok gt-tick", X.done, "ok");
    const keys = arrowPad([undo, tick]);
    const sync = () => {
      drawZettel(laid);
      zettel.lastChild?.classList.add("pop");
      tick.disabled = !laid.length;
      undo.disabled = !laid.length;
      keys.forEach((k) => (k.disabled = laid.length >= 6));
    };
    sync();
    await new Promise((resolve) => {
      keys.forEach((k) =>
        k.addEventListener("click", () => {
          if (laid.length < 6) laid.push(k.dataset.dir);
          sound.tap();
          sync();
        }),
      );
      undo.addEventListener("click", () => {
        laid.pop();
        sound.tap();
        sync();
      });
      tick.addEventListener("click", () => laid.length && resolve());
    });
    below.replaceChildren();
    await act({ type: "zettel", pfeile: laid });
    await act({ type: "ablaufen" });
    const right = Welt.key(world.state.maul) === st.answer;
    if (right) sound.right();
    else sound.wrong();
    count(st.skill, right);
    await voice.tell(right ? X.right : X.wrong);
    if (!right) {
      await act({ type: "auftauchen", ...from });
      for (const e of st.act) await act(e);
    }
    bed(st.answer).classList.remove("asked");
  }

  async function ask(st) {
    const p = st.p;
    if (st.form === "beet") return askTap(Y.wo, st.skill, Object.values(beds), (b) => b.dataset.key === st.answer);
    if (st.form === "gemuese") {
      const text = st.id === "was-seite" ? Y.seite[p.seite] : Y.welches;
      const nodes = [...garden.querySelectorAll(".gt-veg")];
      return askTap(text, st.skill, nodes, (v) => v.parentNode.dataset.key === st.answer);
    }
    if (st.form === "pfeil") {
      // By the word only: the arrows are on the buttons, the word links or rechts is spoken.
      const keys = arrowPad();
      await askTap(Y.nachWort[p.dir], st.skill, keys, (k) => k.dataset.dir === p.dir);
      below.replaceChildren();
      for (const e of st.act) await act(e);
      return;
    }
    if (st.form === "plan") return layWay(st);
    // zettel: tap the wrong arrow on the plan.
    zettel.classList.remove("used");
    const goal = Welt.key(p.ziel);
    bed(goal).classList.add("asked");
    await askTap(Y.fehler(Y.ding[world.state.beete[goal]]), st.skill, [...zettel.children], (t) => Number(t.dataset.i) === st.answer);
    bed(goal).classList.remove("asked");
  }

  async function run() {
    voice.newTask();
    scene.classList.remove("bye");
    for (const e of Welt.start(rec, world.state)) await act(e);
    await steer();
    voice.newTask();
    await wait(400);
    const p = Welt.plan(rec, world.state);
    for (const st of p.steps) {
      voice.newTask();
      await announce(st.events);
      for (const e of st.events) await act(e);
      await ask(st);
      for (const e of st.after) await act(e);
      await wait(300);
    }
    voice.newTask();
    if (Object.keys(world.state.beete).length) await voice.tell(Y.ernte);
    for (const e of p.end) await act(e);
    await onward();
    return run();
  }

  drawGarden();
  run().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
