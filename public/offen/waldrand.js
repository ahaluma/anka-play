// The edge of the wood of the open Tal (#/waldrand), with the nests folded in (28.11.): patterns and sorting. The
// world is simulated in waldrand-welt.js; this screen only draws it and plays its events. A round: the child taps
// the basket and the garland between the two trees grows, one thing per tap (nothing to get wrong). "Was kommt
// als Nächstes an die Girlande?", the answer is hung up; the wind blows one away: "Was fehlt?" Then birds take
// the garland down into the nests below: "In welches Nest gehört der Zapfen?" The nests stay and fill up; once
// sorting is sicher their signs fall off and the cuckoo comes: "Was passt in diesem Nest nicht?"

import { textsIn } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./waldrand-welt.js";
import { figure } from "./figures.js";
import { setup } from "./scene.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.waldrand;
  const S = setup(root, { place: "waldrand", X, title: Y.title, skills: Welt.SKILLS });
  const { rec, scene, below, askTap, cards, onward } = S;

  const top = el("div", "wald-top");
  const string = el("div", "wald-string");
  top.append(el("span", "wald-tree"), string, el("span", "wald-tree"));
  const middle = el("div", "wald-middle");
  const korb = button("wald-korb", Y.korbName);
  const air = el("div", "wald-air"); // where a bird or the cuckoo flies with its thing
  middle.append(korb, air);
  const nestRow = el("div", "wald-nests");
  scene.append(top, middle, nestRow);

  const world = Welt.create();
  let nestNodes = [];

  const thing = (ding, cls = "", tap = false) => {
    const t = tap ? button(`wald-thing ${cls}`.trim(), Y.things[ding]) : el("span", `wald-thing ${cls}`.trim());
    if (ding) {
      t.dataset.item = ding;
      t.append(figure(ding));
    }
    return t;
  };
  const drawString = () => {
    string.replaceChildren(...world.state.girlande.map((d) => (d ? thing(d) : thing(null, "gap"))));
  };
  const drawNests = () => {
    nestNodes = world.state.nester.map((n, i) => {
      const box = button("wald-nest", Y.nestName(n.zeichen));
      box.dataset.at = i;
      const inside = el("span", "wald-in");
      n.drin.forEach((d, j) => {
        const t = thing(d, "", true);
        t.dataset.at = j;
        inside.append(t);
      });
      box.append(inside, el("span", "wald-bowl"));
      if (n.schild) {
        const sign = el("span", "wald-sign");
        sign.append(figure(n.zeichen));
        box.append(sign);
      }
      return box;
    });
    nestRow.replaceChildren(...nestNodes);
  };
  const flyer = (ding, kuckuck = false) => {
    const b = el("span", `wald-bird ${kuckuck ? "kuckuck" : "c-blau"} pop`);
    b.append(figure("vogel"), thing(ding, "carried"));
    air.replaceChildren(b);
    return b;
  };

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const gapAt = world.state.girlande.indexOf(null);
    if (!world.send(e)) throw new Error(`waldrand: the event ${e.type} cannot happen`);
    const s = world.state;
    if (e.type === "anfangen" || e.type === "abwehen") drawString();
    else if (e.type === "haengen" || e.type === "flicken") {
      drawString();
      const node = e.type === "haengen" ? string.lastChild : string.children[gapAt];
      node?.classList.add("pop");
      sound.tap();
      await wait(350);
    } else if (e.type === "wind") {
      string.children[e.at]?.classList.add("away");
      await wait(600);
      drawString();
    } else if (e.type === "nest") {
      drawNests();
      nestNodes.at(-1).classList.add("pop");
      await wait(400);
    } else if (e.type === "schild") {
      nestNodes[e.nest]?.querySelector(".wald-sign")?.classList.add("away");
      await wait(600);
      drawNests();
    } else if (e.type === "abholen") {
      string.lastChild?.classList.add("away");
      await wait(400);
      drawString();
      flyer(s.vogel);
      await wait(500);
    } else if (e.type === "ablegen") {
      air.firstChild?.classList.add("away");
      await wait(400);
      air.replaceChildren();
      drawNests();
      nestNodes[e.nest].querySelector(".wald-in").lastChild?.classList.add("pop");
      sound.tap();
      await wait(450);
    } else if (e.type === "kuckuck") {
      flyer(e.ding, true);
      await wait(700);
      air.firstChild?.classList.add("away");
      drawNests();
      nestNodes[e.nest].querySelector(".wald-in").children[e.at]?.classList.add("pop");
      sound.tap();
      await wait(600);
      air.replaceChildren();
    } else if (e.type === "rauswerfen") {
      nestNodes[e.nest].querySelector(".wald-in").children[e.at]?.classList.add("away");
      await wait(500);
      drawNests();
    }
  }

  /** Whatever comes is announced before, so the child watches the right place (28.11.). */
  async function announce(e) {
    const text = !e ? null : e.type === "wind" ? Y.wind : e.type === "abholen" ? Y.vogel : e.type === "kuckuck" ? Y.kuckuck : null;
    if (text) await voice.tell(text);
  }

  /** The free action: every tap on the basket hangs the next thing of the pattern. "Tipp auf den Korb!" each time a
   *  new chain begins (28.11.); while the child hangs on to one that is there, the nodding basket says it. */
  function hangUp(m, n, say) {
    korb.classList.add("offer");
    const asked = say ? voice.ask(Y.korb, true, true) : Promise.resolve();
    return new Promise((resolve) => {
      let k = 0;
      let hanging = Promise.resolve();
      const f = async () => {
        if (document.body.classList.contains("listening") || k >= n) return;
        const i = k++; // taken before the animation, so quick taps hang the pattern in order
        if (k >= n) {
          korb.removeEventListener("click", f);
          korb.classList.remove("offer");
        }
        hanging = hanging.then(() => act({ type: "haengen", ding: Welt.nth(m, i) }));
        await hanging;
        if (i === n - 1) asked.then(resolve);
      };
      korb.addEventListener("click", f);
    });
  }

  async function ask(st, i, steps) {
    if (st.form === "ding") {
      const gap = st.id === "naechstes" ? thing(null, "gap") : null;
      if (gap) string.append(gap);
      const m = world.state.muster;
      const ks = Welt.kinds(m);
      const other = Welt.THINGS.filter((d) => !ks.includes(d));
      const easy = (rec.skills.muster2?.right ?? 0) < 4;
      const options = Welt.shuffled(Math.random, easy || ks.length >= 3 ? ks : [...ks, other[0]]);
      const nodes = cards(options, (d) => figure(d), (d) => Y.things[d]);
      // The first garland question of the round says what to do; the next one only asks on.
      const again = steps.slice(0, i).some((x) => x.id === "naechstes");
      const text = st.id === "luecke" ? Y.luecke : again ? Y.dann : Y.next;
      await askTap(text, st.skill, nodes, (n) => n.dataset.item === st.answer);
      below.replaceChildren();
      gap?.remove();
      return;
    }
    if (st.form === "nest") {
      await askTap(Y.nest(world.state.vogel), st.skill, nestNodes, (n) => Number(n.dataset.at) === st.answer);
      return;
    }
    const box = nestNodes[st.p.nest];
    box.classList.add("asked");
    const inside = [...box.querySelectorAll(".wald-in .wald-thing")];
    await askTap(Y.passt, st.skill, inside, (n) => Number(n.dataset.at) === st.answer);
    box.classList.remove("asked");
  }

  async function round() {
    voice.newTask();
    scene.classList.remove("bye");
    const p = Welt.plan(rec, world.state);
    for (const e of p.before) await act(e);
    await wait(300);
    await hangUp(world.state.muster, p.taps, !world.state.girlande.length);
    voice.newTask();
    await wait(400);
    for (const [i, st] of p.steps.entries()) {
      voice.newTask();
      await announce(st.events.at(0));
      for (const e of st.events) await act(e);
      await ask(st, i, p.steps);
      for (const e of st.after) await act(e);
      await wait(300);
    }
    voice.newTask();
    string.querySelectorAll(".wald-thing").forEach((t) => t.classList.add("away"));
    await wait(500);
    for (const e of p.end) await act(e);
    await onward();
    return round();
  }

  drawString();
  drawNests();
  round().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
