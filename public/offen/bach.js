// The stream of the open Tal (#/bach): shapes and sizes, built into something that stays. The world is simulated
// in bach-welt.js; this screen only draws it and plays its events. A round: the child taps the water and the
// stream washes stones ashore, one per tap (nothing to get wrong; "Tipp ins Wasser!" only once a visit). "Leg das
// Dreieck in die Mauer!": the stone goes into the wall (the dam) in the water. "Jetzt bringt der Bach neue Steine." "Wo ist
// noch ein Dreieck?" "Jetzt bringt der Bach zwei Stöcke." "Welcher Stock ist länger?": first the shorter one
// is tried and does not reach the other bank, then the longer one is laid across the water as a bridge. Three sticks, laid from short to long, stand as a fence; two things go onto the seesaw and it tips. In
// the evening the stream takes what lies loose; the dam, the bridge and the fence stay. Two towers of pebbles:
// "Welcher Turm ist höher?" (it stands in the yard). Two glasses: "In welchem Glas ist mehr Wasser?" (it waters
// the flower, which grows).

import { textsIn } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./bach-welt.js";
import { figure } from "./figures.js";
import { setup } from "./scene.js";
import { isOpen } from "./skills.js";

/** Where each part of a picture sits in the sand: centre x, y and size in px of a 140 px square, and a turn. */
const TEILE = {
  haus: [{ x: 70, y: 40, s: 96 }, { x: 70, y: 100, s: 80 }],
  baum: [{ x: 70, y: 46, s: 90 }, { x: 70, y: 110, s: 70, r: 90 }],
  boot: [{ x: 74, y: 44, s: 80 }, { x: 70, y: 102, s: 116 }],
  eis: [{ x: 70, y: 40, s: 76 }, { x: 70, y: 98, s: 82, r: 180 }],
};
const FIG = { kuerbis: "kuerbis", stein: "stein", apfel: "apple", kiesel: "kiesel" };

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.bach;
  const S = setup(root, { place: "bach", X, title: Y.title });
  const { rec, count, scene, askTap } = S;

  // The water with the dam and the bridge; the bank with what lies loose (stones and things, sticks below); the
  // yard with the fence and the seesaw.
  const water = el("div", "bach-water");
  water.setAttribute("aria-label", Y.water);
  const damm = el("div", "bach-damm");
  const bruecke = el("span", "bach-bruecke");
  water.append(bruecke, damm);
  const bank = el("div", "bach-bank");
  const bild = el("div", "bach-bild"); // the picture the owl draws in the sand
  bild.hidden = true;
  const pile = el("div", "bach-pile");
  const sticks = el("div", "bach-sticks");
  bank.append(bild, pile, sticks);
  const yard = el("div", "bach-yard");
  const zaun = el("div", "bach-zaun");
  const yturm = el("span", "bach-yturm"); // the higher tower stands here
  const blume = el("span", "bach-blume"); // the flower the fuller glass waters
  blume.append(el("span", "bach-stalk"), el("span", "bach-bloom"));
  const wippe = el("div", "bach-wippe");
  const beam = el("div", "bach-beam");
  wippe.append(beam, el("span", "bach-post"));
  yard.append(zaun, yturm, blume, wippe);
  wippe.hidden = !isOpen(rec, "schwerer"); // the seesaw stands there once weighing is practised
  scene.append(water, bank, yard);

  const world = Welt.create();
  const nodes = new Map(); // id -> the thing on the bank

  const shape = (form, style = "") => {
    const f = figure(form);
    if (style) f.style.transform = style;
    return f;
  };
  const make = (x) => {
    if (x.art === "stein") {
      const n = button(`bach-stone f-${x.form}`, Y.names[x.form]);
      n.append(shape(x.form, `rotate(${x.dreh}deg) scale(${x.dreh ? (x.gross ? 1 : 0.62) : 0.85})`));
      return n;
    }
    if (x.art === "stock") {
      const n = button("bach-stick", Y.stick);
      n.style.setProperty("--len", x.len);
      n.append(el("span", "bach-wood"));
      return n;
    }
    if (x.art === "turm") {
      const n = button("bach-tower", Y.tower);
      for (let i = 0; i < x.h; i++) n.append(el("span", "bach-pebble"));
      return n;
    }
    if (x.art === "glas") {
      const n = button("bach-glas", Y.glass);
      const f = el("span", "bach-fill");
      f.style.setProperty("--fill", x.fill);
      n.append(f);
      return n;
    }
    const n = button(`bach-ding d-${x.ding}`, Y.things[x.ding]);
    n.append(figure(FIG[x.ding]));
    return n;
  };
  const put = (x) => {
    const n = make(x);
    n.dataset.id = x.id;
    n.classList.add("wash");
    (x.art === "stock" ? sticks : pile).append(n);
    nodes.set(x.id, n);
    return n;
  };
  const leave = async (ids) => {
    const gone = ids.map((id) => nodes.get(id)).filter(Boolean);
    gone.forEach((n) => n.classList.add("away"));
    await wait(450);
    gone.forEach((n) => n.remove());
    ids.forEach((id) => nodes.delete(id));
  };
  const drawDamm = (fresh = false) => {
    damm.replaceChildren(
      ...world.state.damm.map((form, i, all) => {
        const s = el("span", `bach-dstone f-${form}${fresh && i === all.length - 1 ? " wash" : ""}`);
        s.dataset.form = form;
        s.append(shape(form));
        return s;
      }),
    );
  };
  const drawBruecke = () => bruecke.classList.toggle("on", world.state.bruecke !== null);
  /** A stick laid across the water, from the sand towards the grass on the other side (29.11.). The longer one
   *  reaches just into the grass; the shorter one is drawn in proportion to it, so it ends in the water. */
  const gap = () => water.getBoundingClientRect().height - 20 + 8; // from the sand to the far bank
  const across = (len, long) => `${((gap() + 12) * len) / long}px`;
  const drawZaun = () => {
    zaun.replaceChildren(
      ...world.state.zaun.map((len) => {
        const p = el("span", "bach-post-z");
        p.style.setProperty("--len", len);
        return p;
      }),
    );
  };
  const drawBild = () => {
    const b = world.state.bild;
    bild.hidden = !b;
    if (!b) return bild.replaceChildren();
    bild.replaceChildren(
      ...b.teile.map((t, i) => {
        const at = TEILE[b.name][i];
        const s = el("span", `bach-slot${t.drin ? " full" : ""}`);
        s.style.cssText = `left:${at.x - at.s / 2}px;top:${at.y - at.s / 2}px;width:${at.s}px;height:${at.s}px`;
        s.append(shape(t.form, at.r ? `rotate(${at.r}deg)` : ""));
        return s;
      }),
    );
  };
  const drawTurm = () => {
    yturm.replaceChildren(...Array.from({ length: world.state.turm ?? 0 }, () => el("span", "bach-pebble")));
  };
  const drawBlume = () => blume.style.setProperty("--grow", world.state.blume);
  drawBlume();
  const drawWippe = () => {
    const w = world.state.wippe;
    beam.replaceChildren();
    wippe.classList.remove("down-links", "down-rechts");
    if (!w) return;
    for (const side of ["links", "rechts"]) {
      const t = el("span", `bach-seat ${side}`);
      t.append(figure(FIG[w[side]]));
      beam.append(t);
    }
  };

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    const before = world.state;
    if (!world.send(e)) throw new Error(`bach: the event ${e.type} cannot happen`);
    const s = world.state;
    if (e.type === "bringen") {
      for (const x of s.ufer.filter((x) => !before.ufer.some((y) => y.id === x.id))) {
        put(x);
        sound.tap();
        await wait(350);
      }
      await wait(250);
    } else if (e.type === "damm") {
      await leave([e.id]);
      drawDamm(true);
      sound.tap();
      await wait(500);
    } else if (e.type === "bruecke") {
      // The old bridge floats away first. Then the shorter stick of the pair is tried: it does not reach the
      // other bank, and it is put back.
      const len = s.bruecke;
      if (before.bruecke !== null) {
        bruecke.classList.add("away");
        await wait(500);
        bruecke.classList.remove("on", "away");
      }
      const short = before.ufer.filter((x) => x.art === "stock" && x.id !== e.id).at(-1);
      if (short && short.len < len) {
        const probe = el("span", "bach-bruecke probe on");
        probe.style.height = across(short.len, len);
        water.append(probe);
        const told = voice.tell(Y.kurz);
        await wait(900);
        probe.classList.add("sinks");
        await wait(700);
        probe.classList.add("back");
        await wait(400);
        probe.remove();
        await told;
      }
      await leave([e.id]);
      bruecke.style.height = across(len, len);
      drawBruecke();
      bruecke.classList.add("wash");
      sound.tap();
      const told = short && short.len < len ? voice.tell(Y.lang) : null;
      await wait(600);
      bruecke.classList.remove("wash");
      await told;
    } else if (e.type === "zaun") {
      await leave(e.ids);
      sticks.querySelectorAll(".bach-line").forEach((l) => l.remove());
      drawZaun();
      sound.tap();
      await wait(500);
    } else if (e.type === "wippe") {
      await leave([e.links, e.rechts]);
      drawWippe();
      await wait(500);
      wippe.classList.add(`down-${Welt.tips(s.wippe)}`); // it tips a moment later, so the child sees it move
      sound.tap();
      await wait(1100);
    } else if (e.type === "turm") {
      await leave([e.id]);
      drawTurm();
      yturm.classList.add("wash");
      sound.tap();
      await wait(550);
      yturm.classList.remove("wash");
    } else if (e.type === "giessen") {
      nodes.get(e.id).classList.add("pour");
      await wait(600);
      await leave([e.id]);
      drawBlume();
      sound.tap();
      await wait(900);
    } else if (e.type === "zeichnen") {
      drawBild();
      bild.classList.add("draw");
      sound.tap();
      await wait(800);
      bild.classList.remove("draw");
    } else if (e.type === "legen") {
      await leave([e.id]);
      drawBild();
      sound.tap();
      await wait(350);
    } else if (e.type === "abend") {
      if (world.state.bild === null && !bild.hidden) {
        bild.classList.add("away");
        await wait(450);
        bild.classList.remove("away");
        drawBild();
      }
      await leave([...nodes.keys()]);
      drawWippe();
    }
  }

  /** What the stream brings is announced before, so the child watches the water; the picture says the rest. */
  async function announce(st) {
    const e = st.events.at(0);
    if (e?.type === "zeichnen") return voice.tell(Y.malt[e.bild]);
    if (e?.type !== "bringen") return;
    const art = e.sachen[0].art;
    const text = { stein: Y.bringt.steine, ding: Y.bringt.dinge, turm: Y.bringt.tuerme, glas: Y.bringt.glaeser }[art];
    await voice.tell(text ?? (e.sachen.length === 3 ? Y.bringt.stoecke3 : Y.bringt.stoecke2));
  }

  /** The free action: every tap on the water washes the next stone ashore. Said at each round's start (28.11.). */
  function washAll(say) {
    const list = Welt.steine(rec, Math.random, Date.now());
    water.classList.add("offer");
    const asked = say ? voice.ask(Y.wash, true, true) : Promise.resolve();
    return new Promise((resolve) => {
      let busy = Promise.resolve();
      let k = 0;
      const f = () => {
        if (document.body.classList.contains("listening") || k >= list.length) return;
        const x = list[k++]; // taken before the animation, so quick taps wash each stone once
        busy = busy.then(() => act({ type: "bringen", sachen: [x] }));
        if (k === list.length) {
          water.removeEventListener("click", f);
          water.classList.remove("offer");
          busy.then(() => asked).then(resolve);
        }
      };
      water.addEventListener("click", f);
    });
  }

  async function ask(st, fresh) {
    const isRight = (n) => Number(n.dataset.id) === st.answer;
    if (st.id === "form") {
      const stones = world.state.ufer.filter((x) => x.art === "stein").map((x) => nodes.get(x.id));
      return askTap(Y.form[st.p.form], st.skill, stones, isRight);
    }
    if (st.id === "noch") {
      // The dam shows the shape that is meant.
      const hint = [...damm.children].filter((d) => d.dataset.form === st.p.form);
      hint.forEach((d) => d.classList.add("hint"));
      const right = await askTap(Y.noch[st.p.form], st.skill, fresh, isRight);
      hint.forEach((d) => d.classList.remove("hint"));
      return right;
    }
    if (st.id === "stock") return askTap(Y.laenger, st.skill, fresh, isRight);
    if (st.id === "waage") return askTap(Y.schwerer, st.skill, fresh, isRight);
    if (st.id === "bild") return bauen(st);
    if (st.id === "turm") return askTap(Y.hoeher, st.skill, fresh, isRight);
    if (st.id === "glas") return askTap(Y.wasser, st.skill, fresh, isRight);
    return ordnen(st, fresh);
  }

  /** "Bau es mit den Steinen!": the child taps the stones in any order; each goes into the part of its shape.
   *  One answer for the skill; after a miss the owl lays in the rest. Plays the step's `after` itself. */
  async function bauen(st) {
    await voice.ask(Y.bau, true, true);
    let right = true;
    const left = new Set(st.answer);
    while (left.size) {
      const node = await new Promise((resolve) => {
        const all = world.state.ufer.filter((x) => x.art === "stein").map((x) => nodes.get(x.id));
        const offs = all.map((s) => {
          const f = () => {
            if (document.body.classList.contains("listening")) return;
            offs.forEach((off) => off());
            resolve(s);
          };
          s.classList.add("choosable");
          s.addEventListener("click", f);
          return () => {
            s.removeEventListener("click", f);
            s.classList.remove("choosable");
          };
        });
      });
      const id = Number(node.dataset.id);
      if (!left.has(id)) {
        right = false;
        shake(node);
        break;
      }
      left.delete(id);
      await act({ type: "legen", id });
    }
    if (right) sound.right();
    else sound.wrong();
    count(st.skill, right);
    await voice.tell(S.said(right));
    for (const id of st.answer) if (left.has(id)) await act({ type: "legen", id });
    if (!right) await wait(600);
    return right;
  }

  /** "Leg die Stöcke vom kurzen zum langen!": three sticks, tapped in order into a line. One answer for the
   *  skill; after a miss the owl lays them in order. Then they stand as the fence. */
  async function ordnen(st, three) {
    const line = el("div", "bach-line");
    sticks.append(line);
    await voice.ask(Y.ordnen, true, true);
    let right = true;
    for (let i = 0; i < 3; i++) {
      const node = await new Promise((resolve) => {
        const left = three.filter((s) => s.parentNode === sticks);
        const offs = left.map((s) => {
          const f = () => {
            if (document.body.classList.contains("listening")) return;
            offs.forEach((off) => off());
            resolve(s);
          };
          s.classList.add("choosable");
          s.addEventListener("click", f);
          return () => {
            s.removeEventListener("click", f);
            s.classList.remove("choosable");
          };
        });
      });
      if (Number(node.dataset.id) !== st.answer[i]) {
        right = false;
        shake(node);
        break;
      }
      sound.tap();
      line.append(node);
    }
    if (right) sound.right();
    else sound.wrong();
    count(st.skill, right);
    await voice.tell(S.said(right));
    if (!right) {
      for (const id of st.answer) {
        const s = nodes.get(id);
        if (s.parentNode !== line) {
          line.append(s);
          sound.tap();
          await wait(450);
        }
      }
      await wait(600);
    }
    return right;
  }

  async function round() {
    voice.newTask();
    // One area per round (bach-welt.js BEREICHE): stones to wash ashore only when the round is about shapes.
    const area = Welt.bereich(rec);
    if (area === "formen") {
      await washAll(true);
      voice.newTask();
      await wait(400);
    }
    const p = Welt.plan(rec, world.state, Math.random, Date.now(), area);
    for (const st of p.steps) {
      voice.newTask();
      if (st.plain) {
        // The owl builds the stones left on the bank into the wall.
        await voice.tell(Y.mauer);
        for (const e of st.events) await act(e);
        continue;
      }
      await announce(st);
      const from = world.state.id;
      for (const e of st.events) await act(e);
      const fresh = [...nodes.entries()].filter(([id]) => id >= from).map(([, n]) => n);
      await ask(st, fresh);
      if (st.form !== "bauen") for (const e of st.after) await act(e);
      await wait(300);
    }
    voice.newTask();
    for (const e of p.end) await act(e);
    await S.onward();
    return round();
  }

  round().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
