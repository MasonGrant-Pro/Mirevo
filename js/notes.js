// Notes: a list on the left, plain-text editor on the right, saved as you type. A note is one
// piece of text; its first line is shown in its own box so it can look like a heading.
//
// Your order and pins are kept apart from the notes ("noteOrder": { order, pinned }, both lists
// of ids), so older versions still show every note and a change to one never touches the other.
//
// Kept in this computer's local storage, one item per note ("note:<id>"), because
// Chrome's sync storage caps each item at 8 KB and everything at 100 KB.
import { local, localByPrefix, onStorageChange } from './store.js';
import { $, h, svgIcon, ICONS, timeAgo } from './dom.js';
import { togglePanel, layout } from './panels.js';
import { makeSortable } from './sortable.js';

const PREFIX = 'note:';
const ORDER = 'noteOrder';
const OPEN = 'noteOpen'; // the note that was showing, or null for just the list
const SAVE_DELAY = 400;

let notes = new Map(); // id -> { id, text, created, updated }
let order = []; // ids, top first
let pinned = new Set();
let activeId = null;
let dirty = false; // the open note has typing that isn't saved yet
let saveTimer;
let confirming = false;

// Pinned first, then your order. Notes not in it yet are new, so they go above the rest.
function sorted() {
  const at = new Map(order.map((id, i) => [id, i]));
  const place = (n) => at.get(n.id) ?? -1;
  return [...notes.values()].sort((a, b) =>
    pinned.has(b.id) - pinned.has(a.id) || place(a) - place(b) || b.created - a.created);
}

function readOrder(saved) {
  const ids = (v) => (Array.isArray(v) ? v.filter((id) => typeof id === 'string') : []);
  pinned = new Set(ids(saved?.pinned));
  order = saved
    ? ids(saved.order)
    : [...notes.values()].sort((a, b) => b.updated - a.updated).map((n) => n.id); // as it was before you could choose
}

async function saveOrder(ids) {
  order = ids;
  pinned = new Set([...pinned].filter((id) => notes.has(id)));
  renderList();
  renderPin();
  try {
    await local.set({ [ORDER]: { order, pinned: [...pinned] } });
  } catch (e) {
    status(`Order not saved (${e.message})`, true);
  }
}

function togglePin() {
  if (!notes.has(activeId)) return;
  if (!pinned.delete(activeId)) pinned.add(activeId);
  // Goes to the top of the group it's joining
  saveOrder([activeId, ...sorted().map((n) => n.id).filter((id) => id !== activeId)]);
  document.querySelector('.note-item[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
}
const title = (n) => n.text.trim().split('\n')[0].trim() || 'New note';

// The two boxes together, as the note's text
const composed = () => $('#note-title').value + ($('#note-text').value ? `\n${$('#note-text').value}` : '');

function fill(text) {
  const at = text.indexOf('\n');
  const head = at < 0 ? text : text.slice(0, at);
  const body = at < 0 ? '' : text.slice(at + 1);
  if ($('#note-title').value !== head) $('#note-title').value = head;
  if ($('#note-text').value !== body) $('#note-text').value = body;
}

function focusAt(box, at) {
  box.focus();
  box.setSelectionRange(at, at);
}

// Existing notes open ready to add to; empty ones at the title
function focusNote() {
  const n = notes.get(activeId);
  if (!n) return;
  if (n.text.trim()) focusAt($('#note-text'), $('#note-text').value.length);
  else $('#note-title').focus();
}

function status(text, isError = false) {
  $('#note-status').textContent = text;
  $('#note-status').classList.toggle('error', isError);
}

function describeActive() {
  const n = notes.get(activeId);
  status(n ? `Edited ${timeAgo(n.updated)}` : '');
}

async function save() {
  clearTimeout(saveTimer);
  const n = notes.get(activeId);
  if (!dirty || !n) return;
  dirty = false;
  try {
    await local.set({ [PREFIX + n.id]: n });
    if (!dirty && activeId === n.id) status('Saved');
  } catch (e) {
    dirty = true;
    status(`Not saved (${e.message})`, true);
  }
}

// Leaving a note: save it, or drop it if nothing was ever written.
async function leave() {
  await save();
  const n = notes.get(activeId);
  if (n && !n.text.trim()) {
    notes.delete(n.id);
    await local.remove(PREFIX + n.id);
  }
}

function renderList() {
  if (document.querySelector('#note-list .dragging')) return; // dropping it redraws
  $('#note-list').replaceChildren(
    ...sorted().map((n) =>
      h('li', { class: 'note-row', 'data-id': n.id, 'data-pinned': String(pinned.has(n.id)), draggable: 'true' },
        h('button', { type: 'button', class: 'note-item', title: title(n), 'aria-current': String(n.id === activeId), onclick: (e) => e.detail < 2 && select(n.id) },
          h('span', { class: 'note-line' },
            h('span', { class: 'note-title' }, title(n)),
            pinned.has(n.id) && h('span', { class: 'note-pinned', title: 'Pinned' }, svgIcon(ICONS.pin))),
          h('span', { class: 'note-when' }, timeAgo(n.updated)))))
  );
  $('#note-none').hidden = notes.size > 0;
}

function renderEditor() {
  const n = notes.get(activeId);
  $('#note-editor').hidden = !n;
  $('#notes-panel').classList.toggle('list-only', !n);
  layout();
  if (n) fill(n.text);
  describeActive();
  renderFooter();
}

function renderPin() {
  const on = pinned.has(activeId);
  const b = $('#note-pin');
  b.setAttribute('aria-pressed', String(on));
  b.title = on ? 'Unpin from the top of the list' : 'Pin to the top of the list';
}

function renderFooter() {
  renderPin();
  $('#note-confirm').hidden = !confirming;
  $('#note-delete').hidden = confirming;
  $('#note-status').hidden = confirming;
}

// Show a note, or (clicking the one that's showing) just the list
async function select(id) {
  await leave();
  show(id === activeId ? null : id);
  confirming = false;
  renderList();
  renderEditor();
  focusNote();
}

function show(id) {
  activeId = id;
  local.set({ [OPEN]: id });
}

async function create() {
  await leave();
  const now = Date.now();
  const n = { id: crypto.randomUUID(), text: '', created: now, updated: now };
  notes.set(n.id, n);
  show(n.id);
  confirming = false;
  renderList();
  renderEditor();
  focusNote();
}

async function remove() {
  const id = activeId;
  clearTimeout(saveTimer);
  dirty = false;
  confirming = false;
  notes.delete(id);
  show(sorted()[0]?.id || null);
  renderList();
  renderEditor();
  await local.remove(PREFIX + id);
  if (order.includes(id) || pinned.has(id)) await saveOrder(order.filter((x) => x !== id));
}

export async function initNotes(settingsGetter) {
  for (const n of Object.values(await localByPrefix(PREFIX))) if (n) notes.set(n.id, n);
  const { [ORDER]: saved, [OPEN]: wasOpen } = await local.get([ORDER, OPEN]);
  readOrder(saved);
  activeId = wasOpen === null || notes.has(wasOpen) ? wasOpen : sorted()[0]?.id || null;
  if (!saved && notes.size) local.set({ [ORDER]: { order, pinned: [] } }); // so editing one doesn't move it

  togglePanel('notes', $('#toggle-notes'), $('#notes-panel'), {
    enabled: () => settingsGetter().show.notes,
    onShow: (byUser) => {
      if (activeId && !notes.has(activeId)) activeId = sorted()[0]?.id || null;
      renderList();
      renderEditor();
      if (activeId && byUser) focusNote();
    },
  });

  $('#note-new').addEventListener('click', create);
  const head = $('#note-title');
  const body = $('#note-text');
  const edited = () => {
    const n = notes.get(activeId);
    if (!n) return;
    n.text = composed();
    n.updated = Date.now();
    dirty = true;
    status('Saving…');
    renderList();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, SAVE_DELAY);
  };
  body.addEventListener('input', edited);
  head.addEventListener('input', () => {
    // Only one line fits here: the rest of a paste, or of a line split with Enter, goes to the body
    const at = head.value.indexOf('\n');
    if (at >= 0) {
      const rest = head.value.slice(at + 1);
      const caret = head.selectionStart - at - 1;
      head.value = head.value.slice(0, at);
      body.value = body.value ? `${rest}\n${body.value}` : rest;
      if (caret >= 0) focusAt(body, caret);
    }
    edited();
  });
  // Move between the two as if they were one
  head.addEventListener('keydown', (e) => {
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const end = head.selectionStart === head.value.length && head.selectionEnd === head.value.length;
    if (end && ['Enter', 'ArrowRight', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      focusAt(body, 0);
    } else if (end && e.key === 'Delete' && body.value) {
      e.preventDefault();
      joinLines();
    }
  });
  body.addEventListener('keydown', (e) => {
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (body.selectionStart !== 0 || body.selectionEnd !== 0) return;
    if (['ArrowLeft', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      focusAt(head, head.value.length);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      joinLines();
    }
  });
  function joinLines() {
    const caret = head.value.length;
    const [first, ...rest] = body.value.split('\n');
    head.value += first;
    body.value = rest.join('\n');
    focusAt(head, caret);
    edited();
  }
  for (const box of [head, body]) box.addEventListener('blur', save);
  // Closing or switching tab mid-sentence shouldn't lose it
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });
  window.addEventListener('pagehide', save);

  $('#note-pin').append(svgIcon(ICONS.pin));
  $('#note-pin').addEventListener('click', togglePin);

  makeSortable($('#note-list'), '.note-row', (ids) => saveOrder(ids), {
    canSwap: (a, b) => a.dataset.pinned === b.dataset.pinned, // pinned notes stay above the rest
  });

  $('#note-delete').append(svgIcon(ICONS.trash));
  $('#note-delete').addEventListener('click', () => {
    if (!notes.get(activeId)?.text.trim()) return remove();
    confirming = true;
    renderFooter();
    $('#note-confirm-no').focus();
  });
  $('#note-confirm-yes').addEventListener('click', remove);
  $('#note-confirm-no').addEventListener('click', () => {
    confirming = false;
    renderFooter();
  });

  // Another tab changed a note
  onStorageChange('local', (changes) => {
    let touched = false;
    for (const [k, { newValue }] of Object.entries(changes)) {
      if (!k.startsWith(PREFIX)) continue;
      const id = k.slice(PREFIX.length);
      if (id === activeId && dirty) continue; // you're typing here; your version is about to be saved
      if (newValue && notes.get(id)?.updated >= newValue.updated) continue; // an echo of something we already have
      touched = true;
      if (newValue) notes.set(id, newValue);
      else notes.delete(id);
    }
    if (changes[ORDER]) {
      readOrder(changes[ORDER].newValue);
      renderList();
      renderPin();
    }
    if (!touched) return;
    if (activeId && !notes.has(activeId)) activeId = sorted()[0]?.id || null;
    renderList();
    const n = notes.get(activeId);
    if (n && composed() === n.text) return; // echo of our own save: leave the cursor alone
    renderEditor();
  });
}
