// The sticks by the stream of the open Tal (#/bach, 30.11.): sand, a stream and a row of pebbles. The world is
// simulated in bach-welt.js; this screen only draws it and plays its events. The setup stays the same all the time
// (asked for 30.11.: "easy setup, like the picnic"): the sky, the sand on the left, the stream on the right, the
// pebbles in a row. The sticks the owl brings lie in the sand, left-aligned, so their lengths can be compared; the
// child taps the sticks themselves. A number to choose comes as cards under the scene.
//
// Everything is measured in steps of U = 5cqw (one pebble); the stage is 100cqw wide and 120cqw high.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./bach-welt.js";
import { setup } from "./scene.js";
import { figure } from "./figures.js";

const U = 5;
const BACH_X = 60; // the left bank of the stream

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.bach;
  const S = setup(root, { place: "bach", X, title: Y.title });
  const { rec, scene, below, askTap, cards, yesNo, askStimmt } = S;

  const stage = el("div", "ba-stage");
  const layer = (cls) => {
    const n = el("div", cls);
    stage.append(n);
    return n;
  };
  layer("ba-himmel");
  layer("ba-sand");
  const bach = layer("ba-bach");
  bach.setAttribute("aria-label", Y.bach);
  const steine = layer("ba-steine");
  steine.setAttribute("aria-label", Y.steine);
  for (let i = 0; i < Welt.STEINE; i++) steine.append(el("span", "ba-kiesel"));
  const bruecke = layer("ba-bruecke");
  const haufen = layer("ba-haufen");
  const mass = layer("ba-mass");
  const zaun = layer("ba-zaun");
  const pfaehle = layer("ba-pfaehle");
  scene.append(stage);

  const world = Welt.create();
  let nodes = {}; // the sticks in the sand by id
  let posts = {}; // the upright sticks: links, rechts
  let probe = null; // the stick held over the stream (the question "reicht")
  let teil = []; // the fence while the child lays it

  const stock = (len, cls = "") => {
    const s = el("span", `ba-stock ${cls}`.trim());
    s.style.setProperty("--len", len);
    return s;
  };
  const steh = (len, cls = "") => {
    const s = el("span", `ba-pfahl ${cls}`.trim());
    s.style.setProperty("--len", len);
    return s;
  };
  const over = (len) => `left:${BACH_X + (world.state.bach * U) / 2 - (len * U) / 2}cqw`;

  /** The site from the state of the world; `fresh` names what just came (it pops in). */
  function draw(fresh = {}) {
    const s = world.state;
    stage.style.setProperty("--g", s.bach);
    nodes = {};
    const lying = s.haufen.filter((x) => x.id !== probe);
    haufen.replaceChildren(
      ...lying.map((x, i) => {
        const b = button(`ba-liegt${fresh.ids?.includes(x.id) ? " neu" : ""}`, Y.stockName);
        b.dataset.item = String(x.id);
        b.style.top = `${33 + i * 6}cqw`;
        b.append(stock(x.len));
        nodes[x.id] = b;
        return b;
      }),
    );
    bruecke.replaceChildren();
    const held = s.haufen.find((x) => x.id === probe);
    if (held) {
      const b = el("span", "ba-halt");
      b.style.cssText = over(held.len);
      b.append(stock(held.len));
      bruecke.append(b);
    }
    if (s.bruecke !== null) {
      const b = el("span", `ba-quer${fresh.bruecke ? " neu" : ""}`);
      b.style.cssText = over(s.bruecke);
      b.append(stock(s.bruecke));
      bruecke.append(b);
    }
    mass.replaceChildren();
    if (s.mass !== null) mass.append(stock(s.mass, fresh.mass ? "neu" : ""));
    const fence = s.zaun.length ? s.zaun : teil;
    // A missing stick of the owl's fence: a dashed place as high as the stick between its neighbours would be.
    zaun.replaceChildren(...fence.map((len, i) => (len === null ? steh((fence[0] + fence[2]) / 2, "luecke") : steh(len, fresh.zaun || fresh.ein || i === teil.length - 1 ? "neu" : ""))));
    posts = {};
    pfaehle.replaceChildren();
    if (s.pfaehle) {
      for (const seite of ["links", "rechts"]) {
        const b = button(`ba-steht ${seite}${fresh.pfaehle ? " neu" : ""}`, Y.stockName);
        b.dataset.item = seite;
        b.append(steh(s.pfaehle[seite]));
        if (s.pfaehle.fahne === seite) {
          const f = figure("fahne");
          f.classList.add("ba-fahne");
          if (fresh.fahne) f.classList.add("neu");
          b.append(f);
        }
        posts[seite] = b;
        pfaehle.append(b);
      }
    }
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) return false;
    const s = world.state;
    if (e.type === "bringen") {
      draw({ ids: s.haufen.filter((x) => !before.haufen.some((y) => y.id === x.id)).map((x) => x.id) });
      sound.tap();
      await wait(450);
    } else if (e.type === "bruecke") {
      probe = null;
      draw({ bruecke: true });
      sound.tap();
      await wait(500);
    } else if (e.type === "versinkt") {
      // The stick is laid over the stream, it is too short: it falls in and floats away.
      const len = before.haufen.find((x) => x.id === e.id).len;
      probe = null;
      draw();
      const b = el("span", "ba-halt sinkt");
      b.style.cssText = over(len);
      b.append(stock(len));
      bruecke.append(b);
      sound.wrong();
      await Promise.all([voice.tell(Y.zuKurz), wait(1100)]);
      b.remove();
    } else if (e.type === "aufstellen") {
      draw({ pfaehle: true });
      sound.tap();
      await wait(500);
    } else if (e.type === "fahne") {
      draw({ fahne: true });
      sound.right();
      await wait(600);
    } else if (e.type === "zaun") {
      teil = [];
      draw();
      await wait(300);
    } else if (e.type === "sortieren") {
      draw({ zaun: true });
      sound.tap();
      await wait(600);
    } else if (e.type === "zaunLuecke") {
      draw({ zaun: true });
      sound.tap();
      await wait(500);
    } else if (e.type === "einsetzen") {
      draw({ ein: true });
      sound.tap();
      await wait(450);
    } else if (e.type === "anlegen") {
      draw({ mass: true });
      sound.tap();
      await wait(450);
    } else if (e.type === "fertig") {
      stage.classList.add("abfluss");
      await wait(900);
      stage.classList.remove("abfluss");
      draw();
    } else {
      draw();
      await wait(250);
    }
    return true;
  }

  /** "Leg die Stöcke vom kurzen zum langen!": the three tapped one after the other, each goes into the fence.
   *  One answer for the skill, right when no tap went wrong. A wrong tap: the right one lights up and goes. */
  async function ordnen(st) {
    voice.ask(Y.ordnen, true, true);
    const left = st.answer.map(String);
    let ok = true;
    teil = [];
    while (left.length) {
      const free = left.map((id) => nodes[id]);
      const node = await new Promise((resolve) => {
        const offs = free.map((n) => {
          const f = () => {
            offs.forEach((off) => off());
            resolve(n);
          };
          n.classList.add("choosable");
          n.addEventListener("click", f);
          return () => {
            n.removeEventListener("click", f);
            n.classList.remove("choosable");
          };
        });
      });
      let id = node.dataset.item;
      if (id !== left[0]) {
        ok = false;
        sound.wrong();
        shake(node);
        id = left[0];
        nodes[id].classList.add("answer");
        await Promise.all([voice.tell(X.wrongLook), wait(900)]);
      }
      left.shift();
      teil.push(world.state.haufen.find((x) => String(x.id) === id).len);
      nodes[id].classList.add("fort");
      sound.tap();
      draw();
      for (const done of st.answer.slice(0, teil.length)) nodes[done]?.classList.add("fort");
      await wait(300);
    }
    S.count(st.skill, ok);
    if (ok) {
      sound.right();
      await voice.tell(S.said(true));
    }
  }

  /** One question on the site as it is now: its events, the question, then what happens with the answer. */
  async function question(st) {
    voice.newTask();
    if (st.id === "reicht") probe = world.state.id; // the stick about to come is held over the stream
    for (const e of st.events) await act(e);
    const is = (n) => String(n.dataset.item) === String(st.answer);
    if (st.id === "laenger") await askTap(Y.laenger, st.skill, Object.values(nodes), is);
    else if (st.id === "reicht") await askTap(Y.reicht, st.skill, yesNo(), is);
    else if (st.id === "pruefen") {
      const n = nodes[world.state.haufen[st.p.zeigt].id];
      n.classList.add("gehoben");
      await askStimmt(Y.dieser, st.skill, st.answer === "ja");
      n.classList.remove("gehoben");
    } else if (st.id === "welcher") await askTap(Y.welcher, st.skill, Object.values(nodes), is);
    else if (st.id === "zaunpruefen") await askStimmt(Y.zaunStimmt, st.skill, st.answer === "ja");
    else if (st.id === "luecke") await askTap(Y.luecke, st.skill, Object.values(nodes), is);
    else if (st.id === "hoeher") await askTap(Y.hoeher, st.skill, Object.values(posts), is);
    else if (st.id === "ordnen") await ordnen(st);
    else if (st.id === "messen") await askTap(Y.messen, st.skill, cards(st.p.zahlen.map(String), (n) => el("b", "ba-zahl", num(Number(n))), (n) => n), is);
    below.replaceChildren();
    for (const e of st.after ?? []) await act(e);
    await wait(250);
  }

  let erklaert = false;
  async function runde() {
    voice.newTask();
    await act(Welt.start());
    if (!erklaert) {
      erklaert = true;
      await voice.tell(Y.start);
    }
    const p = Welt.plan(rec, world.state);
    for (const st of p.steps) {
      if (st.plain) {
        // What the owl does herself: quickly, without a question.
        for (const e of st.events) await act(e);
        continue;
      }
      await question(st);
    }
    voice.newTask();
    await wait(500);
    await voice.tell(Y.ende);
    for (const e of p.end) await act(e);
    await S.roundEnd();
    return runde();
  }

  draw();
  runde().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
