/** Raven Rug Agua 3 — local-only, append-only player decision journal (Phase 1).
 * No email, account, wallet or personal location is collected or transmitted.
 * This is a CLIENT-SIDE practice log, not a trusted trading or settlement ledger.
 */
const KEY = 'raven-rug-agua-3-guest-decision-journal-v1';
const MAX_EVENTS = 3000;
let fallback = { version: 1, runId: null, events: [] };
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || 'null');
    return data && data.version === 1 && Array.isArray(data.events) ? data : fallback;
  } catch { return fallback; }
}
function write(data) {
  fallback = data;
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
  catch { return false; }
}
function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function normalizeNumber(value) { return typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 10000) / 10000 : null; }
export function recordDecision({ type, choice, world, scenarioId, characterId, before, after, cash, inventory, realizedPL, unrealizedPL, points, details = {} }) {
  const data = read();
  if (!data.runId) data.runId = newId();
  const event = {
    eventId: newId(), runId: data.runId, occurredAt: new Date().toISOString(),
    type: String(type || 'practice').slice(0, 60), choice: String(choice || '').slice(0, 50),
    world: String(world || '').slice(0, 80), scenarioId: String(scenarioId || '').slice(0, 140),
    characterId: String(characterId || '').slice(0, 80),
    before: normalizeNumber(before), after: normalizeNumber(after),
    cash: normalizeNumber(cash), inventory: normalizeNumber(inventory),
    realizedPL: normalizeNumber(realizedPL), unrealizedPL: normalizeNumber(unrealizedPL),
    points: normalizeNumber(points), details,
    source: 'raven-rug-agua-3-client-simulation',
  };
  data.events.push(event);
  // Keep only a bounded on-device event history to avoid browser storage errors.
  if (data.events.length > MAX_EVENTS) data.events.splice(0, data.events.length - MAX_EVENTS);
  write(data);
  return event;
}
export function startNewJournalRun() {
  const data = read(); data.runId = newId(); write(data); return data.runId;
}
export function exportJournal() {
  const data = read();
  const blob = new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString(), simulated: true }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = `raven-rug-practice-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function journalSummary() { const data = read(); return { runId: data.runId, count: data.events.length }; }

/** Read-only clone for producing a private end-of-run report. */
export function getJournalData() { return JSON.parse(JSON.stringify(read())); }
