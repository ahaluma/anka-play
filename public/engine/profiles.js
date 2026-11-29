// The children on this device: name, age, their owl. Nothing leaves the phone. The places of the Tal share one
// record per child (key "offen:<id>"), the memory world keeps its levels (key "memory:<id>"). Without any child,
// a guest plays. The parents add, change and delete children on their page (eltern/eltern.js).
//
// Stored under "anka:profiles":
//   { v: 1, current: "k1", kids: [{ id, name, age, ageSince: "2026-11-27", hat: "orange", created, readAloud?, typeAnswers? }] }
// Each child chooses their owl by the colour of its hat (HATS). Children added before the owls also have an
// `animal` (an emoji, no longer asked); they get the first hat nobody else has yet.
// The age counts up by itself one year after the day it was entered (no birthday needed).

import { store } from "./store.js";

/** Today as "2026-11-28" (local time). */
export function today(date = new Date()) {
  const z = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${z(date.getMonth() + 1)}-${z(date.getDate())}`;
}

const KEY = "profiles";
export const MIN_AGE = 3;
export const MAX_AGE = 12;
/** Up to this age every sentence is read aloud by itself; later only tasks with numbers up to 20 and on 🔊. */
export const READ_ALOUD_UNTIL = 8;

/** The owls' hats, in the order the form shows them: three colours mostly chosen by girls, one for anyone, three
 *  mostly chosen by boys. Only the colours are shown: any child takes any owl. */
export const HATS = [
  { id: "rosa", color: "#f28cb8" },
  { id: "lila", color: "#a57ad8" },
  { id: "tuerkis", color: "#2fbfb8" },
  { id: "orange", color: "#ff8c3a" },
  { id: "blau", color: "#2f6fd6" },
  { id: "gruen", color: "#3aa35f" },
  { id: "rot", color: "#e5484d" },
];
const isHat = (h) => HATS.some((x) => x.id === h);
/** The first hat none of these children wears yet: orange, then the others in their order. */
export function freeHat(kids = all()) {
  const order = ["orange", ...HATS.map((h) => h.id).filter((h) => h !== "orange")]; // the colour for anyone first
  return order.find((h) => !kids.some((k) => k.hat === h)) ?? "orange";
}


function read() {
  const p = store.get(KEY, null);
  if (!(p && p.v === 1 && Array.isArray(p.kids))) return { v: 1, current: null, kids: [] };
  // Children from before the owls: each gets a hat nobody else has, once.
  const without = p.kids.filter((k) => !isHat(k.hat));
  if (without.length) {
    for (const k of without) k.hat = freeHat(p.kids.filter((x) => isHat(x.hat)));
    store.set(KEY, p);
  }
  return p;
}
const write = (p) => store.set(KEY, p);

/** Age in whole years today, or null. */
export function age(kid, now = new Date()) {
  if (!kid?.age) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(kid.ageSince || "");
  if (!m) return kid.age;
  const [y, mo, d] = m.slice(1).map(Number);
  const before = now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d);
  return kid.age + Math.max(0, now.getFullYear() - y - (before ? 1 : 0));
}

export const all = () => read().kids;
export const get = (id) => all().find((k) => k.id === id) ?? null;

/** The child playing now, or null (a guest). */
export function current() {
  const p = read();
  return p.kids.find((k) => k.id === p.current) ?? null;
}

export function choose(id) {
  const p = read();
  p.current = id && p.kids.some((k) => k.id === id) ? id : null;
  write(p);
}

const clean = ({ name, age: a, hat }, kids) => ({
  name: String(name || "").trim().slice(0, 20),
  age: Math.min(MAX_AGE, Math.max(MIN_AGE, Math.round(Number(a) || MIN_AGE))),
  hat: isHat(hat) ? hat : freeHat(kids),
});

export function add(kid) {
  const p = read();
  let id;
  do id = "k" + Math.random().toString(36).slice(2, 8);
  while (p.kids.some((k) => k.id === id));
  p.kids.push({ id, ...clean(kid, p.kids), ageSince: today(), created: today() });
  p.current = id;
  write(p);
  return id;
}

export function update(id, changes) {
  const p = read();
  const kid = p.kids.find((k) => k.id === id);
  if (!kid) return;
  const newAge = changes.age !== undefined && Number(changes.age) !== age(kid);
  Object.assign(kid, clean({ ...kid, ...changes, age: newAge ? changes.age : kid.age }, p.kids));
  if (newAge) kid.ageSince = today();
  write(p);
}

export function remove(id) {
  const p = read();
  p.kids = p.kids.filter((k) => k.id !== id);
  if (p.current === id) p.current = null;
  write(p);
  forget(id);
}

/** The keys of everything a child has played (the guest: id null). */
export const recordKeys = (id) => RECORDS.map((r) => `${r}:${id ?? "guest"}`);
const RECORDS = ["offen", "memory"];

/** Delete what a child has played; the child stays and starts again. */
export function forget(id) {
  for (const key of recordKeys(id)) store.remove(key);
}

/** Does every sentence read itself aloud for this child, on a map of this band? The places of the Tal (band
 *  "vorschule") read everything aloud. The parents can switch it off for a child (or, from earlier, on
 *  everywhere). Without a band (Home): by age. A guest: yes. */
export function readAloud(kid, band) {
  if (typeof kid?.readAloud === "boolean") return kid.readAloud;
  if (band) return band === "vorschule";
  const a = age(kid);
  return a === null || a < READ_ALOUD_UNTIL;
}

/** The parents' choice for reading aloud: true, false, or null (by age again). */
export function setReadAloud(id, value) {
  const p = read();
  const kid = p.kids.find((k) => k.id === id);
  if (!kid) return;
  if (typeof value === "boolean") kid.readAloud = value;
  else delete kid.readAloud;
  write(p);
}
