// The beads of the open Tal (#/waldrand; the edge of the wood until 29.11.): patterns and sorting with a bead
// necklace and bowls. The code still says garland, nest and bird for the necklace, the bowls and the owl's hand. The
// world is simulated in waldrand-welt.js; this screen only draws it and plays its events. A round: the child taps
// the basket and the garland between the two trees grows, one thing per tap (nothing to get wrong). "Was kommt
// als Nächstes an die Girlande?", the answer is hung up; the wind blows one away: "Was fehlt?" Then birds take
// the garland down into the nests below: "In welches Nest gehört der Zapfen?" The nests stay and fill up; once
// sorting is sicher their signs fall off and the cuckoo comes: "Was passt in diesem Nest nicht?" Later the owl claps
// a rhythm, the beats show above the basket: "Was kommt jetzt? Klatschen oder stampfen?" or "Mach es nach!"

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
  const S = setup(root, { place: "waldrand", X, title: Y.title });
  const { rec, count, scene, below, askTap, cards, onward } = S;

  const top = el("div", "wald-top");
  const string = el("div", "wald-string");
  top.append(el("span", "wald-knot"), string, el("span", "wald-knot"));
  const middle = el("div", "wald-middle");
  const korb = button("wald-korb", Y.korbName);
  const air = el("div", "wald-air"); // where a bead is carried to a bowl, or rolls in
  middle.append(korb, air);
  const nestRow = el("div", "wald-nests");
  scene.append(top, middle, nestRow);

  const world = Welt.create();
  let nestNodes = [];

  const thing = (ding, cls = "", tap = false) => {
    const t = tap ? button(`wald-thing ${cls}`.trim(), Y.things[ding]) : el("span", `wald-thing ${cls}`.trim());
    if (ding) {
      t.dataset.item = ding;
      t.append(figure(`perle-${ding}`));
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
        sign.append(figure(`perle-${n.zeichen}`));
        box.append(sign);
      }
      return box;
    });
    nestRow.replaceChildren(...nestNodes);
  };
  const flyer = (ding, kuckuck = false) => {
    // No bird any more: the bead itself floats over the bowls (taken by the owl, or rolling in).
    const b = el("span", `wald-bird ${kuckuck ? "kuckuck" : ""} pop`);
    b.append(thing(ding, "carried"));
    air.replaceChildren(b);
    return b;
  };

  const beat = (d, cls = "") => {
    const b = el("span", `wald-beat ${cls}`.trim());
    if (d) b.append(figure(d));
    return b;
  };
  let takt = null; // the row of the owl's beats, in the air above the basket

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
    } else if (e.type === "takt") {
      takt = el("div", "wald-takt");
      takt.perlen = e.perlen ?? null; // the necklace this rhythm comes from: each beat shows its bead
      air.replaceChildren(takt);
      await wait(300);
    } else if (e.type === "schlag") {
      takt.querySelector(".gap")?.remove();
      const b = beat(e.ding, "pop");
      if (takt.perlen) b.append(thing(Welt.nth(takt.perlen, takt.querySelectorAll(".wald-beat").length), "badge"));
      takt.classList.remove("zu");
      takt.append(b);
      sound.move(e.ding === "klatsch" ? "👏" : "🦶");
      await wait(620); // one beat
    } else if (e.type === "still") {
      await wait(500);
      air.replaceChildren();
      takt = null;
    } else if (e.type === "rauswerfen") {
      nestNodes[e.nest].querySelector(".wald-in").children[e.at]?.classList.add("away");
      await wait(500);
      drawNests();
    }
  }

  /** Whatever comes is announced before, so the child watches the right place (28.11.). */
  async function announce(e) {
    const text = !e ? null : e.type === "wind" ? Y.wind : e.type === "abholen" ? Y.vogel : e.type === "kuckuck" ? Y.kuckuck : null;
    if (e?.type === "takt") return voice.tell(e.nach ? Y.nachHoer : Y.hoer);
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

  /** "Mach es nach!": the owl's beats hide, the child claps and stamps with two big buttons, as many beats. */
  async function nachmachen(st) {
    const soll = st.answer.split(" ");
    takt.classList.add("zu");
    const mine = el("div", "wald-takt kind");
    air.append(mine);
    await voice.ask(Y.nach, true, true);
    const box = el("div", "answers tal-cards");
    const got = [];
    await new Promise((resolve) => {
      for (const d of Welt.KLAENGE) {
        const b = button("btn tal-card", Y.klaenge[d]);
        const k = el("span", "wald-klang");
        k.append(figure(d));
        b.append(k);
        b.addEventListener("click", () => {
          if (document.body.classList.contains("listening") || got.length >= soll.length) return;
          got.push(d);
          sound.move(d === "klatsch" ? "👏" : "🦶");
          mine.append(beat(d, "pop"));
          if (got.length === soll.length) resolve();
        });
        box.append(b);
      }
      below.replaceChildren(box);
    });
    below.replaceChildren();
    const right = got.join(" ") === st.answer;
    if (right) sound.right();
    else sound.wrong();
    count(st.skill, right);
    await voice.tell(S.said(right));
    if (!right) {
      takt.classList.remove("zu"); // the owl's beats again, to compare
      await wait(1400);
    }
    mine.remove();
    return right;
  }

  async function ask(st, i, steps) {
    if (st.form === "nach") return nachmachen(st);
    if (st.form === "klang") {
      takt.append(beat(null, "gap"));
      const nodes = cards(Welt.KLAENGE, (d) => {
        const k = el("span", "wald-klang");
        k.append(figure(d));
        return k;
      }, (d) => Y.klaenge[d]);
      const right = await askTap(Y.jetzt, st.skill, nodes, (n) => n.dataset.item === st.answer);
      below.replaceChildren();
      return right;
    }
    if (st.form === "ding") {
      const gap = st.id === "naechstes" ? thing(null, "gap") : null;
      if (gap) string.append(gap);
      const m = world.state.muster;
      const ks = Welt.kinds(m);
      const other = Welt.THINGS.filter((d) => !ks.includes(d));
      const easy = (rec.skills.muster2?.right ?? 0) < 4;
      const options = Welt.shuffled(Math.random, easy || ks.length >= 3 ? ks : [...ks, other[0]]);
      const nodes = cards(options, (d) => figure(`perle-${d}`), (d) => Y.things[d]);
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
      if (st.plain) {
        // The owl sorts a bead herself (sorting is learnt): seen, not asked.
        for (const e of [...st.events, ...st.after]) await act(e);
        await wait(300);
        continue;
      }
      await announce(st.id === "nachmachen" ? { type: "takt", nach: true } : st.events.at(0));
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
