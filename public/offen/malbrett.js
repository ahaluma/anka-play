// The drawing boards of the open Tal (#/malbrett, 30.11.): two little boards side by side, each with nine fields,
// the owl's on the left and the child's on the right, red and blue chalk below. The world is simulated in
// malbrett-welt.js; this screen only draws it and plays its events. The setup stays the same all the time (asked for
// 30.11.: "easy setup, like the picnic"): only the dots on the boards change. The child taps the fields themselves;
// one tap draws the dot or wipes it away.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./malbrett-welt.js";
import { setup } from "./scene.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.malbrett;
  const S = setup(root, { place: "malbrett", X, title: Y.title });
  const { rec, scene, below, askTap, cards, yesNo } = S;

  const stage = el("div", "mb-stage");
  const layer = (cls) => {
    const n = el("div", cls);
    stage.append(n);
    return n;
  };
  layer("mb-wand");
  const tafelL = layer("mb-tafel links");
  tafelL.setAttribute("aria-label", Y.eule);
  const tafelR = layer("mb-tafel rechts");
  tafelR.setAttribute("aria-label", Y.kind);
  layer("mb-name links").textContent = Y.eule;
  layer("mb-name rechts").textContent = Y.kind;
  const kreide = layer("mb-kreide");
  kreide.append(el("span", "mb-stift rot"), el("span", "mb-stift blau"));
  scene.append(stage);

  const world = Welt.create();
  /** The nine fields of each board, as buttons (tapped for answers). */
  const felder = (tafel, seite) =>
    Array.from({ length: Welt.FELDER }, (_, i) => {
      const b = button("mb-feld", Y.feld(i));
      b.dataset.item = String(i);
      b.dataset.seite = seite;
      tafel.append(b);
      return b;
    });
  const L = felder(tafelL, "links");
  const R = felder(tafelR, "rechts");
  const tuch = el("span", "mb-tuch");
  tafelL.append(tuch);
  const strich = el("span", "mb-strich");
  tafelR.append(strich);

  /** A dot of chalk. */
  const punkt = (farbe) => el("span", `mb-punkt ${farbe}`);
  /** A little board for the answer cards. */
  const klein = (b) => {
    const t = el("span", "mb-klein");
    b.forEach((x) => {
      const f = el("span", "mb-kfeld");
      if (x) f.append(punkt(x));
      t.append(f);
    });
    return t;
  };

  /** The boards from the state of the world. */
  function draw(neu = -1) {
    const s = world.state;
    const fill = (nodes, b, seite) =>
      nodes.forEach((n, i) => {
        n.replaceChildren(...(b[i] ? [punkt(b[i])] : []));
        n.classList.toggle("neu", seite === "rechts" && i === neu);
        n.classList.toggle("zeig", s.zeig === i);
      });
    fill(L, s.links, "links");
    fill(R, s.rechts, "rechts");
    tuch.classList.toggle("zu", s.zu);
    strich.classList.toggle("an", s.spiegel);
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) return false;
    if (e.type === "malen" || e.type === "weg") {
      draw(e.at);
      sound.tap();
      await wait(300);
    } else if (e.type === "zudecken" || e.type === "aufdecken") {
      draw();
      await wait(800);
    } else if (e.type === "aendern") {
      draw();
      await wait(500);
    } else if (e.type === "zeigen") {
      draw();
      sound.tap();
      await wait(400);
    } else {
      draw();
      await wait(e.type === "wischen" ? 300 : 450);
    }
    return true;
  }

  /**
   * Taps on the child's board, any order, one for each field of the answer: each right tap draws (or wipes) at once
   * with `doit(at)`. A tap on a field that is not asked counts the answer wrong: the fields still missing light up
   * and the owl draws them. One answer for the skill.
   */
  async function felderTippen(text, st, doit) {
    voice.ask(text, true, true);
    const left = st.answer.map(String);
    let ok = true;
    while (left.length) {
      const node = await new Promise((resolve) => {
        const free = R.filter((n) => !n.classList.contains("gelegt"));
        const offs = free.map((n) => {
          const f = () => {
            if (document.body.classList.contains("listening")) return;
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
      const at = node.dataset.item;
      if (!left.includes(at)) {
        ok = false;
        sound.wrong();
        shake(node);
        const show = R.filter((n) => left.includes(n.dataset.item));
        show.forEach((n) => n.classList.add("answer"));
        await Promise.all([voice.tell(X.wrongLook), wait(1100)]);
        show.forEach((n) => n.classList.remove("answer"));
        for (const a of left) await doit(Number(a));
        break;
      }
      left.splice(left.indexOf(at), 1);
      node.classList.add("gelegt");
      await doit(Number(at));
    }
    R.forEach((n) => n.classList.remove("gelegt"));
    S.count(st.skill, ok);
    if (ok) {
      sound.right();
      await voice.tell(S.said(true));
    }
  }

  const kartenTafeln = (list) => cards(list.map((_, i) => String(i)), (i) => klein(list[Number(i)]), (i) => Y.karte(Number(i)));
  const zahlen = (list) => cards(list.map(String), (n) => el("b", "mb-zahl", num(Number(n))), (n) => n);
  /** Draw the dot of the owl's board on the child's board, or wipe it away there. */
  const gleich = (at) => act(world.state.links[at] ? { type: "malen", at, farbe: world.state.links[at] } : { type: "weg", at });

  /** One question at the boards: its events, the question, then what happens with the answer. */
  async function question(st) {
    voice.newTask();
    for (const e of st.events) {
      // "Schau gut hin!": the child looks at the owl's board for a moment before the cloth comes.
      if (e.type === "zudecken") {
        await voice.tell(Y.schau);
        await wait(1500);
      }
      await act(e);
    }
    const is = (n) => String(n.dataset.item) === String(st.answer);
    const at = (n) => [st.answer].flat().map(String).includes(n.dataset.item);
    const s = world.state;
    let done = false;
    if (st.id === "waehle") await askTap(Y.waehle, st.skill, kartenTafeln(st.p.karten), is);
    else if (st.id === "nach") {
      await felderTippen(Y.nach, st, gleich);
      done = true;
    } else if (st.id === "naechstes") await askTap(Y.naechstes, st.skill, R, at);
    else if (st.id === "genauStimmt") await askTap(X.eule(Y.genauSagt), st.skill, yesNo(), is);
    else if (st.id === "blau") await askTap(Y.blau[st.p.farbe], st.skill, kartenTafeln(st.p.karten), is);
    else if (st.id === "anders") await askTap(Y.anders, st.skill, [...L, ...R], at);
    else if (st.id === "richten") {
      await felderTippen(Y.richten, st, gleich);
      done = true;
    } else if (st.id === "wieviele") await askTap(Y.wieviele, st.skill, zahlen(st.p.zahlen), is);
    else if (st.id === "zeigStimmt") await askTap(X.eule(Y.hierAnders), st.skill, yesNo(), is);
    else if (st.id === "merken") await askTap(Y.merken, st.skill, L, at);
    else if (st.id === "haelfte") {
      await felderTippen(Y.haelfte, st, (k) => act({ type: "malen", at: k, farbe: s.rechts[Welt.spiegelt(k)] }));
      done = true;
    }
    below.replaceChildren();
    // What the child drew already stands; the owl does only what is still missing.
    for (const e of done ? [] : (st.after ?? [])) await act(e);
    await wait(400);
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
    await wait(300);
    await voice.tell(Y.ende);
    await S.roundEnd();
    return runde();
  }

  draw();
  runde().catch(() => {});
  return () => voice.clear();
}
