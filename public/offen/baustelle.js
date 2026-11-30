// The building site of the open Tal (#/baustelle, 29.11.): the child and the owl build the animals a house. The
// world is simulated in baustelle-welt.js; this screen only draws it and plays its events. Every part of the house
// has a fixed place in one picture (percent of the stage), so nothing jumps: the ditch with its board in front,
// the ramp on the left, the stairs, the wall with its door, the roof, its window and chimney, the crane's beam at
// the top, the tree on the right. The owl's plan board (Tafel) at the top left shows what the plan asks for. The
// things to choose from lie as picture cards under the scene; the animals and the places are tapped in the scene.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./baustelle-welt.js";
import { setup } from "./scene.js";
import { figure } from "./figures.js";

const DING_FIG = { kuerbis: "kuerbis", stein: "stein", apfel: "apple", kiesel: "kiesel", ballon: "ballon" };
/** How big each thing for the crane is drawn: the balloon is the biggest and the lightest. */
const DING_SIZE = { kuerbis: 0.85, stein: 0.55, apfel: 0.6, kiesel: 0.38, ballon: 1 };
/** Where the animals sit: the middle of the feet, in percent of the stage. */
const SPOT = { auf: [55, 31], unter: [55, 74], neben: [77, 74], vor: [55, 87], hinter: [66, 60], zwischen: [86, 74] };
/** The width of one step of a board, in percent of the stage. */
const STEP = 5;

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.baustelle;
  const S = setup(root, { place: "baustelle", X, title: Y.title });
  const { rec, scene, below, askTap, cards, askStimmt, yesNo } = S;

  const stage = el("div", "bs-stage");
  scene.append(stage);
  const layer = (cls, parent = stage) => {
    const d = el("div", cls);
    parent.append(d);
    return d;
  };
  // The fixed scenery.
  layer("bs-himmel");
  layer("bs-boden");
  const baum = layer("bs-baum");
  baum.append(el("span", "bs-krone"), el("span", "bs-stamm"));
  const rampe = layer("bs-rampe");
  rampe.setAttribute("aria-label", Y.rampe);
  rampe.innerHTML = `<svg viewBox="0 0 30 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30L12 0H30V30Z" class="bs-rampe-fl"/></svg>`;
  const oben = layer("bs-oben"); // the solids on top of the ramp
  const unten = layer("bs-unten"); // the ones that rolled down
  const graben = layer("bs-graben");
  const bruecke = layer("bs-bruecke");
  const probe = layer("bs-probe");
  const treppe = layer("bs-treppe");
  // The house: everything that the puddle mirrors.
  const haus = layer("bs-haus");
  const hinterLayer = layer("bs-hinter", haus); // an animal behind the house is drawn under it
  const mauer = layer("bs-mauer", haus);
  const dach = layer("bs-dach", haus);
  const schornstein = layer("bs-schornstein", haus);
  const tierLayer = layer("bs-tiere", haus);
  const kran = layer("bs-kran");
  const balken = layer("bs-balken", kran);
  const hakenL = layer("bs-hk bs-hk-l", kran);
  const hakenR = layer("bs-hk bs-hk-r", kran);
  const hakenM = layer("bs-hk bs-hk-m", kran);
  balken.append(el("span", "bs-dreh"));
  const tafel = layer("bs-tafel");
  tafel.setAttribute("aria-label", Y.plan);
  const wolke = layer("bs-wolke");
  const pfuetze = layer("bs-pfuetze");
  const spots = layer("bs-spots");

  const world = Welt.create();
  const tierNodes = {};

  const brettFig = (len, cls = "") => {
    const b = el("span", `bs-brett ${cls}`.trim());
    b.style.setProperty("--len", len);
    return b;
  };
  const steinFig = (x) => {
    const s = el("span", `bs-stein${x.gross ? " gross" : ""}`);
    const f = figure(x.form);
    if (x.dreh) f.style.transform = `rotate(${x.dreh}deg)`;
    s.append(f);
    return s;
  };
  const dingFig = (ding) => {
    const d = el("span", "bs-ding");
    d.style.setProperty("--size", DING_SIZE[ding]);
    d.append(figure(DING_FIG[ding]));
    return d;
  };
  const stapelFig = (h) => {
    const s = el("span", "bs-stapel");
    for (let i = 0; i < h; i++) s.append(el("span", "bs-ziegel"));
    return s;
  };
  const fensterFig = (cols, felder, halb = false) => {
    const f = el("span", `bs-fenster c${cols}`);
    [...felder].forEach((c, i) => f.append(el("span", `bs-scheibe${c === "1" ? " voll" : ""}${halb && i % cols >= cols / 2 ? " leer" : ""}`)));
    return f;
  };
  const halbFig = (felder) => fensterFig(2, felder);
  const zahlFig = (n) => el("b", "bs-zahl", num(n));
  const item = (id) => world.state.lager.find((x) => String(x.id) === String(id));
  const sache = (x) =>
    x.art === "brett" ? brettFig(x.len) : x.art === "stein" ? steinFig(x) : x.art === "ding" ? dingFig(x.ding) : x.art === "stapel" ? stapelFig(x.h) : x.art === "fenster" ? fensterFig(x.cols, x.felder) : halbFig(x.felder);
  const label = (x) =>
    x.art === "brett" ? Y.brettName : x.art === "stein" ? Y.formName[x.form] : x.art === "ding" ? Y.dingName[x.ding] : x.art === "stapel" ? Y.stapelName : x.art === "fenster" ? Y.fensterName : Y.haelfteName;
  /** The things brought, as picture cards under the scene. */
  const lagerCards = () => {
    const ids = world.state.lager.map((x) => String(x.id));
    return cards(ids, (id) => sache(item(id)), (id) => label(item(id)));
  };

  const tierFig = (art, cls = "") => {
    const t = el("span", `bs-tier ${cls}`.trim());
    t.dataset.art = art;
    t.setAttribute("aria-label", Y.tierName[art]);
    t.append(figure(art));
    return t;
  };
  const at = (node, platz) => {
    node.style.setProperty("--x", SPOT[platz][0]);
    node.style.setProperty("--y", SPOT[platz][1]);
    node.dataset.platz = platz;
  };

  /** The whole picture from the state of the world; `e` is the event that changed it (for its animation). */
  function draw(e = {}) {
    const s = world.state;
    const neu = (node, types) => types.includes(e.type) && node.classList.add("neu");
    graben.style.setProperty("--w", s.graben * STEP);
    bruecke.replaceChildren();
    if (s.bruecke !== null) {
      const b = brettFig(s.bruecke);
      neu(b, ["bruecke"]);
      bruecke.append(b);
    }
    oben.replaceChildren(...s.rampe.map((d) => {
      const b = button("bs-solid", Y.koerperName[d]);
      b.dataset.item = d;
      b.append(figure(d));
      neu(b, ["abladen"]);
      return b;
    }));
    unten.replaceChildren(...s.unten.map((d) => {
      const b = el("span", "bs-solid");
      b.append(figure(d));
      neu(b, ["kippen"]);
      return b;
    }));
    treppe.replaceChildren(...s.treppe.map((len) => brettFig(len, e.type === "treppe" ? "neu" : "")));
    mauer.replaceChildren(...Array.from({ length: Welt.MAUER }, (_, i) => {
      const slot = el("span", `bs-platz p${i}`);
      const form = s.mauer[i];
      if (form && s.luecke !== i) {
        const st = steinFig({ form });
        if ((e.type === "mauer" && i === s.mauer.length - 1) || (e.type === "flicken" && i === e.at)) st.classList.add("neu");
        slot.append(st);
      } else if (s.luecke === i) slot.classList.add("loch");
      return slot;
    }));
    dach.replaceChildren();
    if (s.dach) {
      s.dach.teile.forEach((t, i) => {
        const part = el("span", `bs-teil t${i} f-${t.form}${t.drin ? " drin" : ""}`);
        part.append(figure(t.form));
        dach.append(part);
      });
      if (s.fenster) {
        const f = fensterFig(s.fenster.cols, s.fenster.felder);
        neu(f, ["fenster"]);
        dach.querySelector(".t1")?.append(f);
      }
    }
    schornstein.replaceChildren();
    if (s.schornstein !== null) {
      const st = stapelFig(s.schornstein);
      neu(st, ["schornstein"]);
      schornstein.append(st);
    }
    // The crane's beam: the heavier side goes down.
    kran.classList.toggle("tip-links", !!s.kran && Welt.tips(s.kran) === "links");
    kran.classList.toggle("tip-rechts", !!s.kran && Welt.tips(s.kran) === "rechts");
    hakenL.replaceChildren(...(s.kran ? [dingFig(s.kran.links)] : []));
    hakenR.replaceChildren(...(s.kran ? [dingFig(s.kran.rechts)] : []));
    hakenM.replaceChildren(...(s.haken ? [figure(s.haken)] : []));
    // The animals: waiting ones at the left edge of the house, the others on their places.
    tierLayer.replaceChildren();
    hinterLayer.replaceChildren();
    for (const k of Object.keys(tierNodes)) delete tierNodes[k];
    s.tiere.forEach((t, i) => {
      if (!t.platz) {
        if (s.weg?.art === t.art) return;
        const n = tierFig(t.art, "wartet");
        n.style.setProperty("--i", i);
        tierLayer.append(n);
        tierNodes[t.art] = n;
        return;
      }
      const n = tierFig(t.art);
      at(n, t.platz);
      if (e.type === "setzen" && e.art === t.art) n.classList.add("neu");
      (t.platz === "hinter" ? hinterLayer : tierLayer).append(n);
      tierNodes[t.art] = n;
    });
    wolke.classList.toggle("on", s.wolke);
    // The plan board.
    tafel.replaceChildren();
    tafel.classList.remove("zu");
    if (s.kies !== null) {
      const heap = el("span", "bs-kies");
      for (let i = 0; i < s.kies; i++) {
        const k = el("span", "bs-korn");
        // Spread like a heap: more in the middle, fewer at the edges.
        const r = Math.sqrt(((i * 0.618034) % 1)) * 44;
        const a = i * 2.39996;
        k.style.left = `${50 + r * Math.cos(a)}%`;
        k.style.top = `${55 + r * 0.7 * Math.sin(a)}%`;
        heap.append(k);
      }
      tafel.append(heap);
    } else if (s.mass !== null) {
      const m = el("span", "bs-mass");
      m.style.setProperty("--len", s.mass);
      const reihe = el("span", "bs-einheiten");
      for (let i = 0; i < s.mass; i++) reihe.append(el("span", "bs-einheit"));
      m.append(brettFig(s.mass), reihe);
      tafel.append(m);
    } else if (s.vorlage) tafel.append(fensterFig(s.vorlage.cols, s.vorlage.felder, s.vorlage.halb));
    else if (s.dach && !s.dach.teile.every((t) => t.drin)) {
      const plan = el("span", "bs-plan");
      for (const t of s.dach.teile) {
        const part = el("span", `bs-planteil f-${t.form}`);
        part.append(figure(t.form));
        plan.append(part);
      }
      tafel.append(plan);
    }
    tafel.classList.toggle("on", tafel.childElementCount > 0);
    mirror(s);
  }

  /** The puddle: the house and its animals upside down, one animal another when the water ripples. */
  function mirror(s) {
    pfuetze.replaceChildren();
    pfuetze.classList.toggle("on", !!s.spiegel);
    if (!s.spiegel) return;
    const bild = haus.cloneNode(true);
    bild.classList.add("bs-bild");
    for (const n of bild.querySelectorAll(".bs-tier")) {
      n.classList.remove("neu");
      if (n.dataset.art === s.spiegel.art) {
        n.replaceChildren(figure(s.spiegel.statt));
        n.dataset.art = s.spiegel.statt;
      }
    }
    const wasser = el("div", "bs-wasser");
    wasser.append(bild);
    pfuetze.append(wasser);
  }

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) return false;
    draw(e.type === "flicken" ? { ...e, at: before.luecke } : e);
    if (e.type === "versinkt") {
      probe.replaceChildren(brettFig(before.lager.find((x) => x.id === e.id).len, "faellt"));
      sound.wrong();
      await voice.tell(Y.zuKurz);
      probe.replaceChildren();
    } else if (e.type === "bruecke" || e.type === "treppe" || e.type === "mauer" || e.type === "einsetzen" || e.type === "fenster" || e.type === "schornstein" || e.type === "flicken") {
      sound.tap();
      await wait(300);
    } else if (e.type === "kippen") {
      sound.tap();
      await wait(700);
    } else if (e.type === "kran") {
      sound.tap();
      await wait(900);
    } else if (e.type === "ankommen") {
      sound.tap();
      voice.newTask();
      await voice.tell(Y.tiere);
    } else if (e.type === "setzen") {
      sound.tap();
      await wait(350);
    } else if (e.type === "wolke") {
      sound.place("baustelle");
      await wait(700);
    } else if (e.type === "weglaufen") await wait(500);
    else if (e.type === "sonne" || e.type === "zurueck") await wait(500);
    else if (e.type === "kraeuseln") {
      await voice.tell(Y.pfuetze);
    } else if (e.type === "loch") {
      sound.tap();
      await wait(500);
    } else await wait(120);
    return true;
  }

  /** Waits for a tap on one of `nodes`; resolves with it (taps work while the owl still speaks). */
  const tapNode = (nodes) =>
    new Promise((resolve) => {
      const offs = nodes.map((n) => {
        const f = (ev) => {
          ev.stopPropagation();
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

  /** Several taps in a row: in `order` (the stairs, short to long), or in any order (the parts of the roof). One
   *  answer for the skill: right when no tap went wrong. A wrong tap: the right one lights up and is taken. */
  async function folge(text, skill, nodes, order, anyOrder, onPlace) {
    voice.ask(text, true, true);
    const left = [...order];
    let ok = true;
    while (left.length) {
      const free = nodes.filter((n) => !n.classList.contains("taken"));
      const node = await tapNode(free);
      const want = anyOrder ? left : [left[0]];
      let take = node;
      if (!want.includes(node.dataset.item)) {
        ok = false;
        sound.wrong();
        shake(node);
        take = nodes.find((n) => n.dataset.item === want[0]);
        take.classList.add("answer");
        await Promise.all([voice.tell(X.wrongLook), wait(900)]);
        take.classList.remove("answer");
      } else sound.tap();
      take.classList.add("taken");
      left.splice(left.indexOf(take.dataset.item), 1);
      await onPlace(take.dataset.item);
    }
    S.count(skill, ok);
    if (ok) {
      sound.right();
      await voice.tell(S.said(true));
    }
  }

  /** One question on the world as it is now: its events first, then it is asked, then what is built with it. */
  async function question(st) {
    voice.newTask();
    const is = (n) => String(n.dataset.item) === String(st.answer);
    if (st.id === "weg") {
      await voice.tell(Y.schau);
      await wait(1200);
    }
    if (st.id === "reicht") {
      // The board floats over the ditch first, so the child can see whether it reaches.
      for (const e of st.events) await act(e);
      probe.replaceChildren(brettFig(world.state.lager[0].len, "schwebt"));
    } else for (const e of st.events) await act(e);
    const s = world.state;
    if (st.id === "brett") await askTap(Y.brett, st.skill, lagerCards(), is);
    else if (st.id === "reicht") {
      await askTap(Y.reicht, st.skill, yesNo(), (b) => b.dataset.item === st.answer);
      probe.replaceChildren();
    } else if (st.id === "rollt") await askTap(st.p.frage === "rollt" ? Y.rollt : Y.bleibt, st.skill, [...oben.children], is);
    else if (st.id === "kies") {
      await wait(1500);
      tafel.classList.add("zu");
      await askTap(Y.kies, st.skill, cards(Welt.KIES.map(String), (n) => zahlFig(Number(n)), (n) => n), is);
    } else if (st.id === "ordnen") {
      const nodes = lagerCards();
      await folge(Y.ordnen, st.skill, nodes, st.answer.map(String), false, async () => {});
    } else if (st.id === "messen") await askTap(Y.messen, st.skill, cards(st.p.zahlen.map(String), (n) => zahlFig(Number(n)), (n) => n), is);
    else if (st.id === "form") await askTap(Y.form(st.p.form), st.skill, lagerCards(), is);
    else if (st.id === "name") {
      below.replaceChildren(el("div", "bs-zeige"));
      below.firstChild.append(steinFig(s.lager[0]));
      await askStimmt(Y.ist(st.p.sagt), st.skill, st.answer === "ja");
    } else if (st.id === "luecke") await askTap(Y.luecke, st.skill, lagerCards(), is);
    else if (st.id === "ecken") {
      const slot = mauer.querySelector(`.p${st.p.at}`);
      slot.classList.add("gefragt");
      await askTap(Y.ecken, st.skill, cards(st.p.zahlen.map(String), (n) => zahlFig(Number(n)), (n) => n), is);
      slot.classList.remove("gefragt");
    } else if (st.id === "bauen") {
      const nodes = lagerCards();
      await folge(Y.bauen, st.skill, nodes, st.answer.map(String), true, (id) => act({ type: "einsetzen", id: Number(id) }));
    } else if (st.id === "genau") await askTap(Y.genau, st.skill, lagerCards(), is);
    else if (st.id === "haelfte") await askTap(Y.haelfte, st.skill, lagerCards(), is);
    else if (st.id === "schwerer") await askTap(Y.schwerer, st.skill, lagerCards(), is);
    else if (st.id === "stapel") await askTap(Y.stapel, st.skill, lagerCards(), is);
    else if (st.id === "vonoben") await askTap(Y.vonoben(st.p.ding), st.skill, cards(st.p.formen, (f) => figure(f), (f) => Y.formName[f]), is);
    else if (st.id === "setz") {
      const nodes = st.p.frei.map((platz) => {
        const b = button("bs-spot", Y.platzName[platz]);
        at(b, platz);
        b.dataset.item = platz;
        spots.append(b);
        return b;
      });
      tierNodes[st.p.art]?.classList.add("gefragt");
      await askTap(Y.setz(st.p.art, st.p.platz), st.skill, nodes, is);
      spots.replaceChildren();
    } else if (st.id === "wo") {
      const nodes = Welt.sitzen(s).map((t) => tierNodes[t.art]);
      nodes.forEach((n) => (n.dataset.item = n.dataset.art));
      await askTap(Y.wo(st.p.platz), st.skill, nodes, is);
    } else if (st.id === "weg") {
      const arten = s.tiere.map((t) => t.art);
      await askTap(Y.weg, st.skill, cards(arten, (a) => figure(a), (a) => Y.tierName[a]), is);
    } else if (st.id === "spiegel") {
      const nodes = [...pfuetze.querySelectorAll(".bs-tier")];
      nodes.forEach((n) => (n.dataset.item = n.dataset.platz));
      await askTap(Y.spiegel, st.skill, nodes, is);
    }
    below.replaceChildren();
    for (const e of st.after ?? []) await act(e);
    await wait(250);
  }

  let erklaert = false;
  async function haus1() {
    voice.newTask();
    await act(Welt.start());
    if (!erklaert) {
      erklaert = true;
      await voice.tell(Y.start);
    }
    const p = Welt.plan(rec, world.state);
    for (const st of p.steps) {
      if (st.plain) {
        // What the owl builds herself: quickly, without a question.
        for (const e of st.events) await act(e);
        continue;
      }
      await question(st);
    }
    voice.newTask();
    sound.right();
    await voice.tell(Y.fertig);
    await wait(600);
    for (const e of p.end) await act(e);
    await S.roundEnd();
    return haus1();
  }

  draw();
  haus1().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
