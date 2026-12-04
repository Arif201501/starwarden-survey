// STARWARDEN — log.js
// The discovery log: the last entries of the survey, newest first.
// The HUD panel shows the newest six.

export function createLog() {
  return { entries: [] };
}

/** Add a line. `clock` is seconds left on the mission clock, shown as T-mm:ss. */
export function addLog(log, text, clock) {
  const total = Math.max(0, Math.round(clock));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  log.entries.unshift({ text, stamp: `T-${mm}:${ss}` });
  if (log.entries.length > 24) log.entries.length = 24;
}

export function lastEntries(log, n) {
  return log.entries.slice(0, n);
}
