// To-do list in a pop-up panel. Stored in Chrome sync storage so it follows your profile.
import { sync, onSyncChange } from './store.js';
import { $, h, svgIcon, ICONS } from './dom.js';
import { popover } from './popover.js';
import { makeSortable } from './sortable.js';

let todos = [];

async function save(next) {
  todos = next;
  render();
  await sync.set({ todos });
}

const update = (id, patch) => save(todos.map((t) => (t.id === id ? { ...t, ...patch } : t)));

function startEditing(li, t) {
  const input = h('input', { class: 'todo-edit', value: t.text, maxlength: '200', 'aria-label': 'Edit to-do' });
  let done = false;
  const finish = (commit) => {
    if (done) return;
    done = true;
    const text = input.value.trim();
    if (commit && text && text !== t.text) update(t.id, { text });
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
  li.querySelector('.todo-text').replaceWith(input);
  li.draggable = false;
  input.focus();
  input.select();
}

function render() {
  const list = $('#todo-list');
  list.replaceChildren(
    ...todos.map((t) => {
      const check = h('input', { type: 'checkbox', class: 'todo-check', checked: !!t.done, 'aria-label': `Done: ${t.text}` });
      check.addEventListener('change', () => update(t.id, { done: check.checked }));
      const li = h('li', { class: `todo${t.done ? ' done' : ''}`, 'data-id': t.id, draggable: 'true' },
        check,
        h('span', { class: 'todo-text', title: 'Double-click to edit' }, t.text),
        h('button', {
          type: 'button', class: 'icon-btn small todo-delete', title: 'Delete', 'aria-label': `Delete ${t.text}`,
          onclick: () => save(todos.filter((x) => x.id !== t.id)),
        }, svgIcon(ICONS.close)));
      li.querySelector('.todo-text').addEventListener('dblclick', () => startEditing(li, t));
      return li;
    })
  );

  const open = todos.filter((t) => !t.done).length;
  const badge = $('#todo-badge');
  badge.textContent = open > 99 ? '99+' : String(open);
  badge.hidden = open === 0;
  $('#todo-empty').hidden = todos.length > 0;
  $('#todo-clear-done').hidden = !todos.some((t) => t.done);
}

export async function initTodo() {
  ({ todos = [] } = await sync.get('todos'));
  render();

  popover($('#toggle-todo'), $('#todo-panel'), { onOpen: () => $('#todo-input').focus() });

  $('#todo-input').addEventListener('keydown', (e) => {
    const text = e.target.value.trim();
    if (e.key === 'Enter' && text) {
      save([...todos, { id: crypto.randomUUID(), text, done: false, created: Date.now() }]);
      e.target.value = '';
    }
  });
  $('#todo-clear-done').addEventListener('click', () => save(todos.filter((t) => !t.done)));

  makeSortable($('#todo-list'), '.todo', (ids) => {
    save(ids.map((id) => todos.find((t) => t.id === id)).filter(Boolean));
  });

  onSyncChange((changes) => {
    if (changes.todos && !document.querySelector('.todo-edit')) {
      todos = changes.todos.newValue || [];
      render();
    }
  });
}
