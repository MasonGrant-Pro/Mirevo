// Notes: a list on the left, plain-text editor on the right, saved as you type.
//
// Kept in this computer's local storage, one item per note ("note:<id>"), because
// Chrome's sync storage caps each item at 8 KB and everything at 100 KB.
import { local, localByPrefix, onStorageChange } from './store.js';
import { $, h, svgIcon, ICONS, timeAgo } from './dom.js';
import { togglePanel } from './panels.js';

const PREFIX = 'note:';
const SAVE_DELAY = 400;

let notes = new Map(); // id -> { id, text, created, updated }
let activeId = null;
let dirty = false; // the open note has typing that isn't saved yet
let saveTimer;
let confirming = false;

const sorted = () => [...notes.values()].sort((a, b) => b.updated - a.updated);
const title = (n) => n.text.trim().split('\n')[0].trim() || 'New note';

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
  $('#note-list').replaceChildren(
    ...sorted().map((n) =>
      h('li', {},
        h('button', { type: 'button', class: 'note-item', 'aria-current': String(n.id === activeId), onclick: () => select(n.id) },
          h('span', { class: 'note-title' }, title(n)),
          h('span', { class: 'note-when' }, timeAgo(n.updated)))))
  );
  $('#note-none').hidden = notes.size > 0;
}

function renderEditor() {
  const n = notes.get(activeId);
  const box = $('#note-text');
  $('#note-editor').hidden = !n;
  if (n && box.value !== n.text) box.value = n.text;
  describeActive();
  renderFooter();
}

function renderFooter() {
  $('#note-confirm').hidden = !confirming;
  $('#note-delete').hidden = confirming;
  $('#note-status').hidden = confirming;
}

async function select(id) {
  if (id === activeId) return $('#note-text').focus();
  await leave();
  activeId = id;
  confirming = false;
  renderList();
  renderEditor();
  $('#note-text').focus();
}

async function create() {
  await leave();
  const now = Date.now();
  const n = { id: crypto.randomUUID(), text: '', created: now, updated: now };
  notes.set(n.id, n);
  activeId = n.id;
  confirming = false;
  renderList();
  renderEditor();
  $('#note-text').focus();
}

async function remove() {
  const id = activeId;
  clearTimeout(saveTimer);
  dirty = false;
  confirming = false;
  notes.delete(id);
  activeId = sorted()[0]?.id || null;
  renderList();
  renderEditor();
  await local.remove(PREFIX + id);
}

export async function initNotes(settingsGetter) {
  for (const n of Object.values(await localByPrefix(PREFIX))) if (n) notes.set(n.id, n);

  togglePanel('notes', $('#toggle-notes'), $('#notes-panel'), {
    enabled: () => settingsGetter().show.notes,
    onShow: (byUser) => {
      if (!notes.has(activeId)) activeId = sorted()[0]?.id || null;
      renderList();
      renderEditor();
      if (activeId && byUser) $('#note-text').focus();
    },
  });

  $('#note-new').addEventListener('click', create);
  $('#note-text').addEventListener('input', (e) => {
    const n = notes.get(activeId);
    if (!n) return;
    n.text = e.target.value;
    n.updated = Date.now();
    dirty = true;
    status('Saving…');
    renderList();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, SAVE_DELAY);
  });
  $('#note-text').addEventListener('blur', save);
  // Closing or switching tab mid-sentence shouldn't lose it
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });
  window.addEventListener('pagehide', save);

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
    if (!touched) return;
    if (activeId && !notes.has(activeId)) activeId = sorted()[0]?.id || null;
    renderList();
    const n = notes.get(activeId);
    if (n && $('#note-text').value === n.text) return; // echo of our own save: leave the cursor alone
    renderEditor();
  });
}
