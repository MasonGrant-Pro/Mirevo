// Notes, To-do and Weather work as on/off toggles: a push opens one and it stays open
// until the next push. The state is saved, so new tabs (and other open tabs) match.
import { local, onStorageChange } from './store.js';
import { $ } from './dom.js';

const NAMES = ['notes', 'todo', 'weather'];
const SIZE = 'notesSize'; // the Notes size you chose: { w, h, side }
const KEY = 'panel:'; // one item each, so two tabs never overwrite each other's change

const on = Object.fromEntries(NAMES.map((n) => [n, false]));
const registered = {};
let front = 30;

export const isOn = (name) => on[name];

export async function loadPanels() {
  const saved = await local.get([...NAMES.map((n) => KEY + n), SIZE]);
  readSize(saved[SIZE]);
  for (const n of NAMES) on[n] = saved[KEY + n] === true;
  onStorageChange('local', (changes) => {
    if (changes[SIZE] && !resizing) {
      readSize(changes[SIZE].newValue);
      layout();
    }
    for (const n of NAMES) {
      const change = changes[KEY + n];
      if (!change || on[n] === (change.newValue === true)) continue;
      on[n] = change.newValue === true;
      apply(n, false);
    }
  });
}

// byUser: a push in this tab, as opposed to a restored or matched state. Only a push
// may move keyboard focus, so opening a tab never takes it from the address bar.
function apply(name, byUser) {
  const p = registered[name];
  if (!p) return;
  if (on[name] && p.enabled()) p.show(byUser);
  else p.hide();
  layout();
}

export function setPanel(name, value) {
  if (on[name] === value) return apply(name, true);
  on[name] = value;
  apply(name, true);
  local.set({ [KEY + name]: value });
}

// show(byUser) / hide() change what's on screen; enabled() follows the widget's setting.
function registerPanel(name, { show, hide, enabled }) {
  registered[name] = { show, hide, enabled };
  apply(name, false);
}

// The usual case: one button, one panel. canOpen() may refuse a push.
export function togglePanel(name, button, panel, { onShow, enabled, canOpen } = {}) {
  button.addEventListener('click', () => {
    if (!on[name] && canOpen && !canOpen()) return;
    setPanel(name, !on[name]);
  });
  panel.addEventListener('pointerdown', () => bringToFront(panel));
  registerPanel(name, {
    enabled,
    show(byUser) {
      const opening = panel.hidden;
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      if (byUser) bringToFront(panel);
      if (opening || byUser) onShow?.(byUser);
    },
    hide() {
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    },
  });
}

// After settings change which widgets are shown
export function refreshPanels() {
  for (const n of NAMES) apply(n, false);
}

export function bringToFront(panel) {
  front += 1;
  panel.style.zIndex = String(front);
}

/* ---------- Keeping open panels clear of each other ---------- */

const GAP = 10;
const EDGE = 24;
const TODO_LEAST = 260;
const TODO_ROOM = 200; // shortest useful to-do panel
const visible = (el) => !!el && el.getClientRects().length > 0;
const px = (n) => `${Math.round(n)}px`;

export function layout() {
  const app = $('.app').getBoundingClientRect();

  // Weather drops below any links that would be under it
  const weatherPanel = $('#weather-panel');
  if (visible(weatherPanel)) {
    weatherPanel.style.top = '';
    const p = weatherPanel.getBoundingClientRect();
    const under = [...document.querySelectorAll('.link-chip, #add-link')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.right > p.left);
    const lowest = Math.max(0, ...under.map((r) => r.bottom)) + 6;
    if (lowest > p.top) weatherPanel.style.top = px(lowest - $('#weather').getBoundingClientRect().top);
  }

  layoutTodo(app);
  layoutNotes(); // last, so it makes room for the others
}

function layoutTodo(app) {
  const dock = $('#dock');
  const todo = $('#todo-panel');
  if (!visible(todo)) return;
  // However wide Notes is dragged, To-do gets at least what it has beside Notes' usual width
  const full = app.width - 2 * EDGE;
  const notes = $('#notes-panel');
  const besideNotes = visible(notes) ? app.right - EDGE - notes.getBoundingClientRect().left - usualWidth() - GAP : full;
  const bottom = dock.parentElement.getBoundingClientRect().bottom - 48;
  const weather = $('#weather-panel');
  let room = bottom - EDGE;
  // Fits beneath the weather. (Only a very short window makes them overlap.)
  if (visible(weather)) room = Math.max(TODO_ROOM, bottom - weather.getBoundingClientRect().bottom - GAP);
  // On a very narrow window it may overlap Notes, but nothing goes off screen
  const width = besideNotes >= TODO_LEAST ? Math.min(full, besideNotes) : full;
  dock.style.maxWidth = px(width);
  todo.style.minWidth = px(Math.max(TODO_LEAST, Math.min(400, width)));

  // A long to-do list stops below the main clock rather than covering it
  let todoRoom = room;
  const time = document.createRange();
  time.selectNodeContents($('#clock'));
  const c = time.getBoundingClientRect();
  const t = todo.getBoundingClientRect();
  const below = bottom - c.bottom - GAP;
  if (t.left < c.right && t.right > c.left && below >= TODO_ROOM) todoRoom = Math.min(room, below);
  todo.style.maxHeight = px(todoRoom);
}

/* ---------- Notes: size, divider and making room ---------- */

const LIST_LEAST = 120;
const BODY_LEAST = 230;
const HEIGHT_LEAST = 200;
const between = (v, low, high) => Math.max(low, Math.min(high, v));

let size = {};
let resizing = false;

function readSize(saved) {
  const n = (v) => (Number.isFinite(v) && v > 0 ? v : null);
  size = { w: n(saved?.w), h: n(saved?.h), side: n(saved?.side) };
}

const listOnly = () => $('#notes-panel').classList.contains('list-only');

// Narrow enough to clear the main clock
const usualWidth = () => between(innerWidth / 2 - 260, 360, 620);

function notesLimits() {
  const panel = $('#notes-panel').getBoundingClientRect();
  const top = $('#toggle-notes').getBoundingClientRect().bottom + 6;
  const inTheWay = ['#todo-panel', '#weather-panel'].map((s) => $(s)).filter(visible);
  // With neither open, up to the timer button (or whichever is first at the bottom right)
  if (!inTheWay.length) inTheWay.push(...[...document.querySelectorAll('.controls > .icon-btn')].filter(visible).slice(0, 1));
  const app = $('.app').getBoundingClientRect();
  const right = Math.min(app.right - EDGE + GAP, ...inTheWay.map((el) => el.getBoundingClientRect().left)) - GAP;
  // On a very narrow window there isn't room for both, so they may overlap, but nothing goes off screen
  const least = Math.min(LIST_LEAST + BODY_LEAST, innerWidth - panel.left - EDGE);
  return { w: Math.max(least, right - panel.left), h: Math.max(HEIGHT_LEAST, innerHeight - top - 16) };
}

function layoutNotes() {
  const panel = $('#notes-panel');
  if (!visible(panel)) return;
  const max = notesLimits();
  const w = between(size.w ?? usualWidth(), Math.min(LIST_LEAST + BODY_LEAST, max.w), max.w);
  const side = between(size.side ?? Math.max(150, w * 0.32), LIST_LEAST, Math.max(LIST_LEAST, w - BODY_LEAST));
  panel.style.setProperty('--side', px(side));
  panel.style.width = px(listOnly() ? side : w);
  panel.style.height = px(between(size.h ?? 440, Math.min(HEIGHT_LEAST, max.h), max.h));
}

// Drag a handle (or use the arrow keys on it) to change the size
function resizer(sel, { x, y, divider }) {
  const handle = $(sel);
  let from = null;

  const start = () => {
    const p = $('#notes-panel').getBoundingClientRect();
    return { w: p.width, h: p.height, side: $('.notes-side').getBoundingClientRect().width };
  };
  const apply = (s, dx, dy) => {
    const max = notesLimits();
    if (divider) {
      size.side = between(s.side + dx, LIST_LEAST, s.w - BODY_LEAST);
    } else if (x && listOnly()) {
      size.side = between(s.w + dx, LIST_LEAST, max.w - BODY_LEAST);
    } else if (x) {
      size.w = between(s.w + dx, LIST_LEAST + BODY_LEAST, max.w);
    }
    if (y) size.h = between(s.h + dy, HEIGHT_LEAST, max.h);
    layout();
  };
  const keep = () => local.set({ [SIZE]: size });

  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    from = { ...start(), x: e.clientX, y: e.clientY };
    resizing = true;
  });
  handle.addEventListener('pointermove', (e) => {
    if (from) apply(from, e.clientX - from.x, e.clientY - from.y);
  });
  const end = (e) => {
    if (!from) return;
    const moved = e.clientX !== from.x || e.clientY !== from.y;
    from = null;
    resizing = false;
    if (moved) keep();
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  handle.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
    if (!step || (step[0] && !x && !divider) || (step[1] && !y)) return;
    e.preventDefault();
    apply(start(), ...step);
    keep();
  });
}

export function initNotesResize() {
  resizer('#notes-divider', { divider: true });
  resizer('#notes-right', { x: true });
  resizer('#notes-bottom', { y: true });
  resizer('#notes-corner', { x: true, y: true });
}

export function watchLayout() {
  const observer = new ResizeObserver(() => layout());
  for (const sel of ['.app', '#notes-panel', '#todo-panel', '#weather-panel', '.top', '#links']) observer.observe($(sel));
  window.addEventListener('resize', layout);
}
