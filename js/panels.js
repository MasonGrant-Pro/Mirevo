// Notes, To-do and Weather work as on/off toggles: a push opens one and it stays open
// until the next push. The state is saved, so new tabs (and other open tabs) match.
import { local, onStorageChange } from './store.js';
import { $ } from './dom.js';

const NAMES = ['notes', 'todo', 'weather'];
const KEY = 'panel:'; // one item each, so two tabs never overwrite each other's change

const on = Object.fromEntries(NAMES.map((n) => [n, false]));
const registered = {};
let front = 30;

export const isOn = (name) => on[name];

export async function loadPanels() {
  const saved = await local.get(NAMES.map((n) => KEY + n));
  for (const n of NAMES) on[n] = saved[KEY + n] === true;
  onStorageChange('local', (changes) => {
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
  const dock = $('#dock');
  const app = $('.app').getBoundingClientRect();

  // Notes sits under its button, as tall as the window allows
  const notes = $('#notes-panel');
  if (visible(notes)) {
    const button = $('#toggle-notes').getBoundingClientRect();
    notes.style.setProperty('--room', px(Math.max(200, innerHeight - button.bottom - 22)));
  }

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

  // To-do sits at the bottom right
  const todo = $('#todo-panel');
  if (!visible(todo)) return;
  const full = app.width - 2 * EDGE;
  const besideNotes = visible(notes) ? app.right - EDGE - notes.getBoundingClientRect().right - GAP : full;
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

export function watchLayout() {
  const observer = new ResizeObserver(() => layout());
  for (const sel of ['.app', '#notes-panel', '#todo-panel', '#weather-panel', '.top', '#links']) observer.observe($(sel));
  window.addEventListener('resize', layout);
}
