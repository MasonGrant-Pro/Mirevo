// Export everything to one file, and check then restore such a file.
import { sync, local, localByPrefix, today } from './store.js';
import { DEFAULTS } from './settings.js';
import { safeUrl } from './dom.js';
import { validTimeZone, MAX_CLOCKS } from './clocks.js';

const FORMAT = 1;
const SYNC_ITEM_BYTES = 8192;
const SYNC_TOTAL_BYTES = 102400;
const SYNC_ITEMS = 512;

const isTodo = (k) => k.startsWith('todo:');
const inSyncBackup = (k) => ['settings', 'focus', 'links', 'todoLists'].includes(k) || isTodo(k);

const readNotes = async () => ({ ...(await localByPrefix('note:')), ...(await local.get('noteOrder')) });

const pick = (obj, test) => Object.fromEntries(Object.entries(obj).filter(([k]) => test(k)));

/* ---------- Export ---------- */

export async function buildBackup() {
  const synced = pick(await sync.get(null), inSyncBackup);
  const { noteOrder, ...notes } = await readNotes();
  // The Unsplash key is a credential, so it stays out of files that might get shared.
  const { unsplashKey, ...settings } = synced.settings || {};
  return {
    app: 'Mirevo',
    format: FORMAT,
    exported: new Date().toISOString(),
    settings,
    focus: synced.focus || null,
    links: synced.links || [],
    todoLists: synced.todoLists || [],
    todos: Object.values(pick(synced, isTodo)),
    notes: Object.values(notes),
    noteOrder: noteOrder || null,
  };
}

export async function downloadBackup() {
  const blob = new Blob([JSON.stringify(await buildBackup(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mirevo-backup-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/* ---------- Checking a file ---------- */

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const list = (v) => (Array.isArray(v) ? v.filter(isObject) : []);
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const time = (v) => (Number.isFinite(v) ? v : Date.now());
const goodId = (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);

// Keep only settings we know, and only where the type is right.
function cleanSettings(raw) {
  const out = {};
  if (!isObject(raw)) return out;
  for (const [k, def] of Object.entries(DEFAULTS)) {
    const v = raw[k];
    if (['feeds', 'clocks', 'weatherPlace', 'unsplashKey'].includes(k) || v === undefined) continue;
    if (isObject(def)) {
      out[k] = {};
      for (const [k2, def2] of Object.entries(def)) if (isObject(v) && typeof v[k2] === typeof def2) out[k][k2] = v[k2];
    } else if (typeof v === typeof def) {
      out[k] = typeof v === 'string' ? v.slice(0, 200) : v;
    }
  }
  if (!['picsum', 'unsplash'].includes(out.photoSource)) delete out.photoSource;
  if (!['daily', 'tab'].includes(out.photoChange)) delete out.photoChange;
  if (!['c', 'f'].includes(out.weatherUnits)) delete out.weatherUnits;
  if (out.feedItems !== undefined && !(out.feedItems >= 1 && out.feedItems <= 20)) delete out.feedItems;
  for (const k of Object.keys(out.timer || {})) if (!(out.timer[k] >= 1 && out.timer[k] <= 180)) delete out.timer[k];
  if (Array.isArray(raw.feeds)) {
    out.feeds = list(raw.feeds)
      .filter((f) => safeUrl(f.url))
      .map((f) => ({ id: goodId(f.id) ? f.id : crypto.randomUUID(), title: text(f.title, 100) || new URL(f.url).hostname, url: safeUrl(f.url) }));
  }
  if (Array.isArray(raw.clocks)) {
    out.clocks = list(raw.clocks)
      .filter((c) => validTimeZone(c.tz))
      .slice(0, MAX_CLOCKS)
      .map((c) => ({ id: goodId(c.id) ? c.id : crypto.randomUUID(), name: text(c.name, 30) || c.tz, tz: c.tz }));
  }
  const p = raw.weatherPlace;
  if (isObject(p) && Number.isFinite(p.lat) && Number.isFinite(p.lon)) {
    out.weatherPlace = {
      id: Number.isInteger(p.id) ? p.id : null, name: text(p.name, 100), admin1: text(p.admin1, 100),
      country: text(p.country, 100), countryCode: text(p.countryCode, 2), lat: p.lat, lon: p.lon, tz: text(p.tz, 60),
    };
  }
  return out;
}

// Returns { synced, notes, summary } or throws with a message to show.
export function readBackup(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("That file isn't a Mirevo backup.");
  }
  if (!isObject(data) || data.app !== 'Mirevo') throw new Error("That file isn't a Mirevo backup.");
  if (data.format !== FORMAT) throw new Error('That backup was made by a newer version of Mirevo. Update Mirevo and try again.');

  const synced = { settings: cleanSettings(data.settings) };
  if (isObject(data.focus) && typeof data.focus.text === 'string') {
    synced.focus = { text: text(data.focus.text, 120), date: text(data.focus.date, 10), done: !!data.focus.done };
  }
  synced.links = list(data.links)
    .filter((l) => safeUrl(l.url))
    .map((l) => ({ id: goodId(l.id) ? l.id : crypto.randomUUID(), title: text(l.title, 60) || new URL(l.url).hostname, url: safeUrl(l.url) }));

  const tabs = list(data.todoLists)
    .filter((l) => goodId(l.id) && text(l.name, 24).trim())
    .map((l) => ({ id: l.id, name: text(l.name, 24), sort: l.sort === 'priority' ? 'priority' : 'manual' }));
  if (tabs.length) synced.todoLists = tabs;

  const todos = list(data.todos).filter((t) => goodId(t.id) && text(t.text, 200).trim());
  todos.forEach((t, i) => {
    synced[`todo:${t.id}`] = {
      id: t.id, list: goodId(t.list) ? t.list : 'personal', text: text(t.text, 200), done: !!t.done,
      priority: ['high', 'medium', 'low'].includes(t.priority) ? t.priority : 'medium',
      created: time(t.created), order: Number.isFinite(t.order) ? t.order : i,
    };
  });

  const notes = {};
  for (const n of list(data.notes)) {
    if (!goodId(n.id) || typeof n.text !== 'string' || !n.text.trim()) continue;
    notes[`note:${n.id}`] = { id: n.id, text: n.text, created: time(n.created), updated: time(n.updated) };
  }

  const noteCount = Object.keys(notes).length;
  if (isObject(data.noteOrder)) {
    const ids = (v) => (Array.isArray(v) ? [...new Set(v)].filter((id) => goodId(id) && notes[`note:${id}`]) : []);
    notes.noteOrder = { order: ids(data.noteOrder.order), pinned: ids(data.noteOrder.pinned) };
  }

  const when = new Date(data.exported);
  return {
    synced,
    notes,
    summary: {
      exported: Number.isNaN(when.getTime()) ? null : when,
      tasks: todos.length,
      notes: noteCount,
      links: synced.links.length,
      feeds: synced.settings.feeds?.length || 0,
      clocks: synced.settings.clocks?.length || 0,
    },
  };
}

/* ---------- Restoring ---------- */

const bytes = (k, v) => new TextEncoder().encode(k + JSON.stringify(v)).length;

// Puts the store's own keys exactly as given. Writes first, so a refusal changes nothing.
async function replace(area, before, next) {
  const stale = Object.keys(before).filter((k) => !(k in next));
  try {
    await area.set(next);
    if (stale.length) await area.remove(stale);
  } catch {
    // Old and new together may not fit, so make room and try once more
    if (stale.length) await area.remove(stale);
    await area.set(next);
  }
}

// Adds the notes from a backup to the ones here. Nothing is removed; if a note is in both,
// the one edited last is kept.
export async function addNotes({ notes }) {
  const { noteOrder: here, ...mine } = await readNotes();
  const { noteOrder: theirs, ...added } = notes;
  const next = Object.fromEntries(Object.entries(added).filter(([k, n]) => !(mine[k]?.updated >= n.updated)));
  const byEdited = (o) => Object.values(o).sort((a, b) => b.updated - a.updated).map((n) => n.id);
  const ids = (o, k) => (Array.isArray(o?.[k]) ? o[k] : []);
  next.noteOrder = {
    order: [...new Set([...ids(here, 'order'), ...byEdited(mine), ...ids(theirs, 'order'), ...byEdited(added)])],
    pinned: [...new Set([...ids(here, 'pinned'), ...ids(theirs, 'pinned')])],
  };
  await local.set(next);
}

export async function restoreBackup({ synced, notes }) {
  const syncBefore = pick(await sync.get(null), inSyncBackup);
  const notesBefore = await readNotes();
  const next = { ...synced, settings: { ...synced.settings, unsplashKey: syncBefore.settings?.unsplashKey || '' } };

  const sizes = Object.entries(next).map(([k, v]) => bytes(k, v));
  if (Math.max(...sizes) > SYNC_ITEM_BYTES || sizes.reduce((a, b) => a + b, 0) > SYNC_TOTAL_BYTES || sizes.length > SYNC_ITEMS) {
    throw new Error("That backup is too big for Chrome's sync storage. Nothing was changed.");
  }
  try {
    await replace(local, notesBefore, notes);
    await replace(sync, syncBefore, next);
  } catch (e) {
    try {
      await replace(local, notes, notesBefore);
      await replace(sync, next, syncBefore);
    } catch {
      throw new Error(`The import stopped part-way (${e.message}). Wait a minute, then import the file again.`);
    }
    throw new Error(`Couldn't import (${e.message}). Everything is back as it was.`);
  }
}
