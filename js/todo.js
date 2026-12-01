// To-do list in a pop-up panel, split into tabs.
//
// Storage (Chrome sync, so it follows your profile). Chrome limits each synced item
// to 8 KB, so every task is its own item rather than one big list:
//   todoLists     [{ id, name, sort: 'manual' | 'priority' }]
//   todo:<id>     { id, list, text, done, priority, created, order }
import { sync, local, onSyncChange } from './store.js';
import { $, h, svgIcon, ICONS } from './dom.js';
import { togglePanel } from './panels.js';
import { makeSortable } from './sortable.js';

const PREFIX = 'todo:';
const PRIORITIES = ['high', 'medium', 'low'];
const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };
const MAX_TABS = 5;
const MAX_TAB_NAME = 10;
const DEFAULT_LISTS = [
  { id: 'personal', name: 'Personal', sort: 'manual' },
  { id: 'work', name: 'Work', sort: 'manual' },
];

let getSettings;
let lists = [];
let todos = [];
let activeList = null;
let expanded = null; // id of the task showing its details
let justEdited = null; // its x stays hidden until the mouse leaves, so a stray click can't delete it
let mode = null; // null | 'add-tab' | 'rename-tab' | 'delete-tab'
let pendingWrites = 0;
let reloadTimer;
let reloadMissed = false;

const newId = () => crypto.randomUUID().slice(0, 8);
const usePriority = () => getSettings().todoPriority;
const currentList = () => lists.find((l) => l.id === activeList) || lists[0];
const inList = (id) => todos.filter((t) => t.list === id);
// Names saved before the limit are shortened on screen only
const tabLabel = (l) => (l.name.length > MAX_TAB_NAME ? `${l.name.slice(0, MAX_TAB_NAME - 1)}…` : l.name);
const isEditing = () => !!document.querySelector('#todo-panel .todo-edit, #todo-panel .tab-edit');

/* ---------- Storage ---------- */

function readAll(all) {
  const savedLists = Array.isArray(all.todoLists) && all.todoLists.length ? all.todoLists : structuredClone(DEFAULT_LISTS);
  const ids = new Set(savedLists.map((l) => l.id));
  const tasks = Object.entries(all)
    .filter(([k, v]) => k.startsWith(PREFIX) && v)
    // A task whose tab was deleted on another computer goes to the first tab rather than vanishing.
    .map(([, t]) => (ids.has(t.list) ? t : { ...t, list: savedLists[0].id }))
    .sort((a, b) => a.order - b.order || a.created - b.created);
  return { savedLists, tasks };
}

// Earlier versions kept every task in one "todos" item.
async function migrate(all) {
  if (!Array.isArray(all.todos)) return all;
  const first = (all.todoLists?.[0] || DEFAULT_LISTS[0]).id;
  const moved = {};
  all.todos.forEach((t, i) => {
    const id = String(t.id).slice(0, 8);
    moved[PREFIX + id] = {
      id, list: first, text: t.text, done: !!t.done, priority: 'medium', created: t.created || Date.now(), order: i,
    };
  });
  await sync.set(moved);
  await sync.remove('todos'); // only once the copies are safely saved
  const { todos: _old, ...rest } = all;
  return { ...rest, ...moved };
}

// Comparable regardless of the order Chrome returns keys in
function fingerprint(ls, ts) {
  const flat = (o) => JSON.stringify(Object.entries(o).sort());
  return JSON.stringify([ls.map(flat), ts.map(flat).sort()]);
}

async function reload() {
  const { savedLists, tasks } = readAll(await sync.get(null));
  if (pendingWrites) {
    reloadMissed = true; // picked up when our own save finishes
    return;
  }
  if (fingerprint(savedLists, tasks) === fingerprint(lists, todos)) return; // echo of our own change
  lists = savedLists;
  todos = tasks;
  render();
}

// Show the change straight away, then save it. If Chrome refuses, put things back and say so.
async function persist(writes, removals = []) {
  pendingWrites += 1;
  showError('');
  render();
  let error = null;
  try {
    if (Object.keys(writes).length) await sync.set(writes);
    if (removals.length) await sync.remove(removals);
  } catch (e) {
    error = e;
  }
  pendingWrites -= 1;
  if (reloadMissed && !pendingWrites) {
    reloadMissed = false;
    if (!error) reload();
  }
  if (error) {
    await reload();
    const full = /quota/i.test(error.message);
    showError(full ? 'Chrome’s sync storage limit was reached, so that wasn’t saved. Clear some finished tasks and try again in a minute.' : `That wasn’t saved (${error.message}).`);
  }
}

function showError(text) {
  $('#todo-error').textContent = text;
  $('#todo-error').hidden = !text;
}

function updateTodo(id, patch) {
  const next = { ...todos.find((t) => t.id === id), ...patch };
  todos = todos.map((t) => (t.id === id ? next : t));
  return persist({ [PREFIX + id]: next });
}

function removeTodos(ids) {
  const gone = new Set(ids);
  todos = todos.filter((t) => !gone.has(t.id));
  if (gone.has(expanded)) expanded = null;
  return persist({}, ids.map((id) => PREFIX + id));
}

function nextOrder(listId) {
  return inList(listId).reduce((max, t) => Math.max(max, t.order), -1) + 1;
}

function addTodo(text) {
  const list = currentList();
  const t = { id: newId(), list: list.id, text, done: false, priority: 'medium', created: Date.now(), order: nextOrder(list.id) };
  todos = [...todos, t];
  return persist({ [PREFIX + t.id]: t });
}

function saveLists(next) {
  lists = next;
  return persist({ todoLists: lists });
}

/* ---------- Tabs ---------- */

function selectList(id) {
  activeList = id;
  expanded = null;
  mode = null;
  local.set({ todoTab: id });
  render();
}

function tabNameInput(value, onSave) {
  const input = h('input', { class: 'tab-edit', value, maxlength: String(MAX_TAB_NAME), placeholder: 'Tab name', 'aria-label': 'Tab name' });
  let finished = false;
  const finish = (commit) => {
    if (finished) return;
    finished = true;
    mode = null;
    const name = input.value.trim();
    input.remove();
    if (commit && name && name !== value) onSave(name);
    else render();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') {
      e.stopPropagation();
      finish(false);
    }
  });
  input.addEventListener('blur', () => finish(true));
  setTimeout(() => {
    input.focus();
    input.select();
  });
  return input;
}

function addList(name) {
  const list = { id: newId(), name, sort: 'manual' };
  activeList = list.id;
  expanded = null;
  local.set({ todoTab: list.id });
  return saveLists([...lists, list]);
}

async function deleteList(list) {
  const ids = inList(list.id).map((t) => t.id);
  lists = lists.filter((l) => l.id !== list.id);
  todos = todos.filter((t) => t.list !== list.id);
  activeList = lists[0].id;
  expanded = null;
  mode = null;
  local.set({ todoTab: activeList });
  await persist({ todoLists: lists }, ids.map((id) => PREFIX + id));
}

function renderTabs() {
  const list = currentList();
  const rename = () => {
    mode = 'rename-tab';
    render();
  };
  $('#todo-tabs').replaceChildren(
    ...lists.map((l) => {
      const selected = l.id === list.id;
      if (selected && mode === 'rename-tab') {
        return tabNameInput(l.name, (name) => saveLists(lists.map((x) => (x.id === l.id ? { ...x, name } : x))));
      }
      const open = inList(l.id).filter((t) => !t.done).length;
      const tab = h('button', { type: 'button', class: 'todo-tab', 'data-id': l.id, draggable: 'true', 'aria-pressed': String(selected) },
        h('span', {}, tabLabel(l)), open ? h('span', { class: 'tab-count' }, String(open)) : null);
      tab.addEventListener('click', () => {
        if (!selected) selectList(l.id);
      });
      tab.title = l.name;
      if (selected) {
        tab.title = l.name === tabLabel(l) ? 'Double-click to rename' : `${l.name} (double-click to rename)`;
        tab.addEventListener('dblclick', rename);
      }
      return tab;
    }),
    ...(mode === 'add-tab' ? [tabNameInput('', addList)] : [])
  );

  const tools = $('#todo-tab-tools');
  const tool = (icon, label, onclick, disabled = false) =>
    h('button', { type: 'button', class: 'icon-btn small', title: label, 'aria-label': label, onclick, disabled }, svgIcon(ICONS[icon]));
  tools.replaceChildren(
    tool('pencil', `Rename "${list.name}"`, rename),
    tool('plus', lists.length < MAX_TABS ? 'Add a tab' : `You can have up to ${MAX_TABS} tabs`, () => {
      mode = 'add-tab';
      render();
    }, lists.length >= MAX_TABS),
    tool('trash', lists.length > 1 ? `Delete "${list.name}"` : 'You need at least one tab', () => {
      if (inList(list.id).length) {
        mode = 'delete-tab';
        render();
      } else {
        deleteList(list);
      }
    }, lists.length === 1)
  );

  const confirm = $('#todo-confirm');
  confirm.hidden = mode !== 'delete-tab';
  if (mode === 'delete-tab') {
    const n = inList(list.id).length;
    confirm.replaceChildren(
      h('span', {}, `Delete "${list.name}" and its ${n} task${n === 1 ? '' : 's'}?`),
      h('span', { class: 'confirm-actions' },
        h('button', { type: 'button', class: 'text-btn danger', onclick: () => deleteList(list) }, 'Delete'),
        h('button', {
          type: 'button', class: 'text-btn',
          onclick: () => {
            mode = null;
            render();
          },
        }, 'Cancel')));
  }
}

/* ---------- Tasks ---------- */

function startEditing(li, t) {
  const input = h('input', { class: 'todo-edit', value: t.text, maxlength: '200', 'aria-label': 'Edit task' });
  let finished = false;
  const finish = (commit) => {
    if (finished) return;
    finished = true;
    const text = input.value.trim();
    justEdited = li.matches(':hover') ? t.id : null;
    li.classList.remove('editing');
    input.remove();
    if (commit && text && text !== t.text) updateTodo(t.id, { text });
    else render();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') {
      e.stopPropagation();
      finish(false);
    }
  });
  input.addEventListener('blur', () => finish(true));
  li.querySelector('.todo-main').replaceChildren(input);
  li.draggable = false;
  li.classList.add('editing');
  input.focus();
  input.select();
}

function addedText(t) {
  const d = new Date(t.created);
  const date = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: !getSettings().clock24 });
  return `Added ${date}, ${time}`;
}

function taskDetails(t) {
  const move = h('select', { 'aria-label': 'Move to tab' },
    lists.map((l) => h('option', { value: l.id, selected: l.id === t.list }, tabLabel(l))));
  move.addEventListener('change', () => {
    expanded = null;
    updateTodo(t.id, { list: move.value, order: nextOrder(move.value) });
  });
  return h('div', { class: 'todo-details' },
    lists.length > 1 && h('label', { class: 'move-to' }, 'Tab ', move),
    usePriority() &&
      h('div', { class: 'priority-picker', role: 'group', 'aria-label': 'Priority' },
        PRIORITIES.map((p) =>
          h('button', {
            type: 'button', class: `prio prio-${p}`, 'aria-pressed': String(t.priority === p),
            onclick: () => updateTodo(t.id, { priority: p }),
          }, PRIORITY_LABEL[p]))),
    h('div', { class: 'todo-added' }, addedText(t)));
}

function taskRow(t, sortable) {
  const check = h('input', { type: 'checkbox', class: 'todo-check', checked: !!t.done, 'aria-label': `Done: ${t.text}` });
  check.addEventListener('change', () => updateTodo(t.id, { done: check.checked }));

  const open = expanded === t.id;
  const toggle = () => {
    expanded = open ? null : t.id;
    render();
  };
  const name = h('span', { class: 'todo-text', role: 'button', tabindex: '0', title: 'Show details', 'aria-expanded': String(open) }, t.text);
  name.addEventListener('click', toggle);
  name.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  });

  const pencil = open && h('button', {
    type: 'button', class: 'icon-btn todo-pencil', title: 'Edit', 'aria-label': `Edit ${t.text}`,
    onclick: () => startEditing(li, t),
  }, svgIcon(ICONS.pencil));

  const li = h('li', { class: `todo${t.done ? ' done' : ''}${open ? ' open' : ''}${justEdited === t.id ? ' just-edited' : ''}`, 'data-id': t.id, draggable: String(sortable) },
    h('div', { class: 'todo-row' },
      check,
      h('div', { class: 'todo-main' }, name, pencil),
      usePriority() && h('span', { class: `prio-tag prio-${t.priority}` }, PRIORITY_LABEL[t.priority]),
      h('button', {
        type: 'button', class: 'icon-btn small todo-delete', title: 'Delete', 'aria-label': `Delete ${t.text}`,
        onclick: () => removeTodos([t.id]),
      }, svgIcon(ICONS.close))));
  if (open) li.append(taskDetails(t));
  li.addEventListener('mouseleave', () => {
    if (justEdited !== t.id || !li.isConnected) return;
    justEdited = null;
    li.classList.remove('just-edited');
  });
  return li;
}

function sortedTasks(list) {
  const tasks = inList(list.id);
  if (!usePriority() || list.sort !== 'priority') return tasks.sort((a, b) => a.order - b.order);
  const rank = (t) => PRIORITIES.indexOf(t.priority);
  return tasks.sort((a, b) => a.done - b.done || rank(a) - rank(b) || a.order - b.order);
}

function render() {
  const openCount = todos.filter((t) => !t.done).length;
  const badge = $('#todo-badge');
  badge.textContent = openCount > 99 ? '99+' : String(openCount);
  badge.hidden = openCount === 0;

  if (isEditing()) return; // don't pull the box away mid-edit; finishing redraws

  const list = currentList();
  activeList = list.id;
  renderTabs();

  const byPriority = usePriority() && list.sort === 'priority';
  const sort = $('#todo-sort');
  sort.hidden = !usePriority();
  sort.setAttribute('aria-pressed', String(byPriority));

  const tasks = sortedTasks(list);
  // Redrawing replaces the rows, so put keyboard focus back where it was
  const focused = document.activeElement?.closest?.('#todo-list .todo') && document.activeElement;
  const focusId = focused?.closest('.todo').dataset.id;
  const focusClass = focused?.className.split(' ').join('.');
  $('#todo-list').replaceChildren(...tasks.map((t) => taskRow(t, !byPriority)));
  if (focusId && focusClass) $(`#todo-list [data-id="${focusId}"] .${focusClass}`)?.focus();
  $('#todo-empty').hidden = tasks.length > 0;
  $('#todo-clear-done').hidden = !tasks.some((t) => t.done);
  $('#todo-tools').hidden = sort.hidden && $('#todo-clear-done').hidden; // no empty row
  $('#todo-input').placeholder = `Add to ${tabLabel(list)} and press Enter`;
}

export function renderTodo() {
  if (lists.length) render();
}

export async function initTodo(settingsGetter) {
  getSettings = settingsGetter;
  const all = await sync.get(null);
  const { todoTab } = await local.get('todoTab');
  let data = all;
  try {
    data = await migrate(all);
  } catch (e) {
    showError(`Couldn’t update your saved tasks (${e.message}). They’re still stored; reload to try again.`);
  }
  ({ savedLists: lists, tasks: todos } = readAll(data));
  activeList = todoTab;
  render();

  togglePanel('todo', $('#toggle-todo'), $('#todo-panel'), {
    enabled: () => getSettings().show.todo,
    onShow: (byUser) => {
      if (byUser) $('#todo-input').focus();
    },
  });

  $('#todo-input').addEventListener('keydown', (e) => {
    const text = e.target.value.trim();
    if (e.key === 'Enter' && text) {
      addTodo(text);
      e.target.value = '';
    }
  });
  $('#todo-clear-done').addEventListener('click', () => {
    removeTodos(inList(currentList().id).filter((t) => t.done).map((t) => t.id));
  });
  $('#todo-sort').addEventListener('click', () => {
    const list = currentList();
    const sort = list.sort === 'priority' ? 'manual' : 'priority';
    saveLists(lists.map((l) => (l.id === list.id ? { ...l, sort } : l)));
  });

  makeSortable($('#todo-list'), '.todo', (ids) => {
    const order = new Map(ids.map((id, i) => [id, i]));
    const writes = {};
    todos = todos.map((t) => {
      if (!order.has(t.id) || t.order === order.get(t.id)) return t;
      const next = { ...t, order: order.get(t.id) };
      writes[PREFIX + t.id] = next;
      return next;
    });
    persist(writes);
  });
  makeSortable($('#todo-tabs'), '.todo-tab', (ids) => {
    saveLists(ids.map((id) => lists.find((l) => l.id === id)).filter(Boolean));
  });

  onSyncChange((changes) => {
    if (!Object.keys(changes).some((k) => k === 'todoLists' || k.startsWith(PREFIX))) return;
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(reload, 80);
  });
}
