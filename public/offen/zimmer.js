// The owl's room of the open Tal (#/zimmer, 30.11.): a window with the sky, a calendar, the day plan on the wall and a
// table. The world is simulated in zimmer-welt.js; this screen only draws it and plays its events. The setup stays the
// same all the time (asked for 30.11.: "easy setup, like the picnic"): only the sky, what the owl does, the cards on
// the table and the day in the calendar change. Answers come as picture cards under the scene; the days of the
// calendar can be tapped themselves.

import { textsIn } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./zimmer-welt.js";
import { setup } from "./scene.js";
import { figure } from "./figures.js";

/** The figure of a thing on the table (zimmer-welt.js DAUER). */
const DING = { klatschen: "klatsch", keks: "keks", baden: "wanne", schlafen: "bett" };

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.zimmer;
  const S = setup(root, { place: "zimmer", X, title: Y.title });
  const { rec, scene, below, askTap, cards, yesNo } = S;

  const stage = el("div", "zi-stage");
  const layer = (cls) => {
    const n = el("div", cls);
    stage.append(n);
    return n;
  };
  layer("zi-wand");
  layer("zi-tisch");
  const fenster = layer("zi-fenster");
  fenster.setAttribute("aria-label", Y.fenster);
  const kalender = layer("zi-kalender");
  kalender.setAttribute("aria-label", Y.kalender);
  const plan = layer("zi-plan");
  plan.setAttribute("aria-label", Y.plan);
  const jetzt = layer("zi-jetzt"); // what the owl does now, big on the table
  const karten = layer("zi-karten");
  scene.append(stage);

  const world = Welt.create();
  let tage = []; // the days of the calendar

  /** A little sky: the window's picture at a time of day (also the answer cards). */
  const himmel = (zeit, cls = "") => {
    const h = el("span", `zi-himmel z-${zeit ?? "zu"} ${cls}`.trim());
    h.append(el("span", "zi-sonne"));
    if (zeit === "nacht") h.append(el("span", "zi-sterne"));
    return h;
  };
  const bild = (name) => {
    const b = el("span", "zi-bild");
    b.append(figure(name));
    return b;
  };

  /** The room from the state of the world. */
  function draw(neu = {}) {
    const s = world.state;
    fenster.replaceChildren(himmel(s.zeit), el("span", `zi-vorhang${s.zeit ? "" : " zu"}`));
    tage = Y.tage.map((name, i) => {
      const b = button(`zi-tag${i === s.heute ? " heute" : ""}${i > s.heute ? " spaeter" : ""}`, Y.tagName[i]);
      b.dataset.item = String(i);
      b.append(el("span", "zi-tagname", name));
      if (i <= s.heute) b.append(figure(s.wetter[i]));
      return b;
    });
    kalender.replaceChildren(...tage);
    plan.replaceChildren(
      ...Welt.TAG.map((t, k) => {
        const slot = el("span", `zi-slot${s.plan[k] === null && k < s.plan.length ? " luecke" : ""}${k === s.tun ? " jetzt" : ""}${k === s.tun && neu.tun ? " neu" : ""}`);
        if (k < s.plan.length && s.plan[k] !== null) slot.append(figure(Welt.BILD[t]));
        return slot;
      }),
    );
    jetzt.replaceChildren(...(s.tun !== null ? [bild(Welt.BILD[Welt.TAG[s.tun]])] : []));
    karten.replaceChildren(
      ...s.karten.map((d) => {
        const c = el("span", `zi-karte${neu.karten ? " neu" : ""}`);
        c.append(figure(DING[d]));
        c.dataset.item = d;
        return c;
      }),
    );
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) return false;
    if (e.type === "zeit" || e.type === "vorhang") {
      draw();
      await wait(700);
    } else if (e.type === "tun") {
      draw({ tun: true });
      sound.tap();
      await wait(500);
    } else if (e.type === "karten") {
      draw({ karten: true });
      sound.tap();
      await wait(450);
    } else {
      draw();
      await wait(350);
    }
    return true;
  }

  /** Taps one after the other for each item of the answer; one answer for the skill: right when no tap went wrong. */
  async function inOrder(text, st, nodes) {
    voice.ask(text, true, true);
    let ok = true;
    const left = [...st.answer];
    while (left.length) {
      const free = nodes.filter((n) => left.includes(n.dataset.item));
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
      let item = node.dataset.item;
      if (item !== left[0]) {
        ok = false;
        sound.wrong();
        shake(node);
        item = left[0];
        const right = nodes.find((n) => n.dataset.item === item);
        right.classList.add("answer");
        await Promise.all([voice.tell(X.wrongLook), wait(900)]);
        right.classList.remove("answer");
      }
      left.shift();
      nodes.find((n) => n.dataset.item === item).classList.add("gelegt");
      sound.tap();
      await wait(250);
    }
    S.count(st.skill, ok);
    if (ok) {
      sound.right();
      await voice.tell(S.said(true));
    }
  }

  const himmelKarten = () => cards(Welt.ZEITEN, (z) => himmel(z, "klein"), (z) => Y.zeitName[z]);
  const bildKarten = (list) => cards(list, (t) => figure(Welt.BILD[t]), (t) => Y.tun[t]);
  const dingKarten = (list) => cards(list, (d) => figure(DING[d]), (d) => Y.ding[d]);

  /** One question in the room as it is now: its events, the question, then what happens with the answer. */
  async function question(st) {
    voice.newTask();
    for (const e of st.events) await act(e);
    const is = (n) => String(n.dataset.item) === String(st.answer);
    const s = world.state;
    if (st.id === "zeit") await askTap(Y.zeit, st.skill, himmelKarten(), is);
    else if (st.id === "machZeit") await askTap(Y.machZeit[st.p.zeit], st.skill, himmelKarten(), is);
    else if (st.id === "zeitDanach") await askTap(Y.zeitDanach, st.skill, himmelKarten(), is);
    else if (st.id === "zeitStimmt") await askTap(X.eule(Y.zeitSagt[st.p.sagt]), st.skill, yesNo(), is);
    else if (st.id === "zeitTun") await askTap(Y.zeitTun, st.skill, bildKarten(st.p.wahl), is);
    else if (st.id === "vorher") await askTap(Y.vorher, st.skill, bildKarten(st.p.wahl), is);
    else if (st.id === "naechstes") await askTap(Y.naechstes, st.skill, bildKarten(st.p.wahl), is);
    else if (st.id === "tagOrdnen") await inOrder(Y.tagOrdnen, st, bildKarten(st.p.wahl));
    else if (st.id === "tagStimmt") await askTap(X.eule(Y.erstDann(st.p.erst, st.p.dann)), st.skill, yesNo(), is);
    else if (st.id === "tagLuecke") await askTap(Y.tagLuecke, st.skill, bildKarten(st.p.wahl), is);
    else if (st.id === "dauer") await askTap(Y.dauer(s.karten[0], s.karten[1]), st.skill, dingKarten(s.karten), is);
    else if (st.id === "dauerOrdnen") await inOrder(Y.dauerOrdnen, st, dingKarten(s.karten));
    else if (st.id === "zuerst") await askTap(Y.zuerst, st.skill, dingKarten(s.karten), is);
    else if (st.id === "dauerStimmt") await askTap(X.eule(Y.laenger(st.p.a, st.p.b)), st.skill, yesNo(), is);
    else if (st.id === "kurz") await askTap(Y.kurz, st.skill, dingKarten(s.karten), is);
    else if (st.id === "gestern") await askTap(Y.gestern, st.skill, cards(Welt.WETTER, (w) => figure(w), (w) => Y.wetter[w]), is);
    else if (st.id === "woche") await askTap(Y.woche(s.heute), st.skill, tage, is);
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
        for (const e of st.events) await act(e);
        continue;
      }
      await question(st);
    }
    voice.newTask();
    await wait(500);
    await voice.tell(Y.ende);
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
