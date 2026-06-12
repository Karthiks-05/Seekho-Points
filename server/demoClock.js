import { db, DEMO_START_DATE } from './db.js';

// All game logic asks this module for "today". Real wall-clock time is never
// used, which is what lets the demo panel move through days in seconds.

export function getToday() {
  return db.prepare('SELECT virtual_date FROM demo_state WHERE id = 1').get().virtual_date;
}

export function addDays(isoDate, n) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function dayNumber(isoDate) {
  const ms = new Date(`${isoDate}T00:00:00Z`) - new Date(`${DEMO_START_DATE}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

export function advanceDays(n = 1) {
  const next = addDays(getToday(), n);
  db.prepare('UPDATE demo_state SET virtual_date = ? WHERE id = 1').run(next);
  return next;
}

export function resetClock() {
  db.prepare('UPDATE demo_state SET virtual_date = ? WHERE id = 1').run(DEMO_START_DATE);
  return DEMO_START_DATE;
}
