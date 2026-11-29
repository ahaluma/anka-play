// The daily play time (asked for 29.11.): the parents set how long a child plays each day, and can give extra
// time for today, once a day: 15 minutes for children under 6, 30 minutes for children from 6. Without a choice of
// the parents the age decides: 20 minutes a day under 6, 30 minutes from 6. A guest (no age) is treated like a
// child under 6.
// Time counts only while a place or the memory world is open and the page is in front (engine/main.js ticks).
// When the time is up, the owl says goodbye at the end of the round, never in the middle of a question
// (offen/meilenstein.js), and the map sleeps until tomorrow (engine/ui/home.js).
//
// Stored per child ("guest" for the guest), on this device:
//   spielzeit:<id>  { minutes?: number (0 = no limit), extra?: { day, minutes } }   the parents' choice
//   gespielt:<id>   { day, ms }                                                       played today

import { store } from "./store.js";
import { age, today } from "./profiles.js";

/** The choices on the parents' page, in minutes; 0 = no limit. */
export const CHOICES = [10, 15, 20, 30, 45, 60, 0];
const big = (kid) => (age(kid) ?? 0) >= 6;
/** Minutes a day without a choice of the parents. */
export const byAge = (kid) => (big(kid) ? 30 : 20);
/** Extra minutes the parents can give for today. */
export const extraStep = (kid) => (big(kid) ? 30 : 15);

const idOf = (kid) => kid?.id ?? "guest";
const plan = (kid) => store.get(`spielzeit:${idOf(kid)}`, null) ?? {};

/** The minutes a day: the parents' choice or by age; 0 = no limit. */
export function minutes(kid) {
  const m = plan(kid).minutes;
  return Number.isInteger(m) && m >= 0 ? m : byAge(kid);
}
/** Did the parents choose the minutes (not by age)? */
export const chosen = (kid) => Number.isInteger(plan(kid).minutes);

/** The parents choose the minutes a day; null: by age again. */
export function setMinutes(kid, m) {
  const p = plan(kid);
  if (m === null) delete p.minutes;
  else p.minutes = m;
  store.set(`spielzeit:${idOf(kid)}`, p);
}

/** Extra minutes given for today (0 when none). */
export function extraToday(kid, day = today()) {
  const e = plan(kid).extra;
  return e?.day === day ? e.minutes : 0;
}
/** Give the extra time for today; once a day. Returns whether it was given. */
export function giveExtra(kid, day = today()) {
  if (extraToday(kid, day)) return false;
  const p = plan(kid);
  p.extra = { day, minutes: extraStep(kid) };
  store.set(`spielzeit:${idOf(kid)}`, p);
  return true;
}

/** Milliseconds played today. */
export function played(kid, day = today()) {
  const g = store.get(`gespielt:${idOf(kid)}`, null);
  return g?.day === day ? g.ms : 0;
}
/** Count `ms` more played today. */
export function tick(kid, ms, day = today()) {
  store.set(`gespielt:${idOf(kid)}`, { day, ms: played(kid, day) + ms });
}

/** Milliseconds left today: Infinity without a limit. */
export function left(kid, day = today()) {
  const m = minutes(kid);
  if (!m) return Infinity;
  return Math.max(0, (m + extraToday(kid, day)) * 60000 - played(kid, day));
}
export const isUp = (kid, day = today()) => left(kid, day) <= 0;
