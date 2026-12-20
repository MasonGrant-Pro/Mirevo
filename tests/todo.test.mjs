// Saved tasks: nothing may be lost, whatever happens.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { sync, local, openTodo } from './harness.mjs';

const task = (id, text, extra = {}) => ({ id, list: 'personal', text, done: false, priority: 'medium', created: 1000, order: 0, ...extra });

beforeEach(() => {
  sync.fill({});
  local.fill({});
});

test('a new task is saved and is there in the next tab', async () => {
  const tab = await openTodo();
  await tab.add('Buy milk');
  await tab.add('Call Sam');
  assert.deepEqual((await openTodo()).tasks(), ['Buy milk', 'Call Sam']);
});

test('ticking, deleting and clearing finished tasks are saved', async () => {
  const tab = await openTodo();
  for (const t of ['One', 'Two', 'Three']) await tab.add(t);
  await tab.tick('One');
  assert.equal(Object.values(sync.all()).find((t) => t.text === 'One').done, true);
  await tab.remove('Two');
  assert.deepEqual((await openTodo()).tasks(), ['One', 'Three']);
  await tab.clearDone();
  assert.deepEqual((await openTodo()).tasks(), ['Three']);
});

test('if Chrome refuses a save, the saved tasks are kept and the page says so', async () => {
  sync.fill({ 'todo:a': task('a', 'Keep me') });
  const tab = await openTodo();
  sync.failing = 1;
  await tab.add('Too much');
  assert.deepEqual(tab.tasks(), ['Keep me']);
  assert.match(tab.error(), /sync storage limit/);
});

test('a task whose tab was deleted elsewhere moves to the first tab', async () => {
  sync.fill({ 'todo:a': task('a', 'Orphan', { list: 'gone' }) });
  assert.deepEqual((await openTodo()).tasks(), ['Orphan']);
});

test('tasks from the oldest versions are brought over', async () => {
  sync.fill({ todos: [{ id: 'old-task-1', text: 'From before', done: true, created: 5 }] });
  assert.deepEqual((await openTodo()).tasks(), ['From before']);
  const saved = sync.all();
  assert.equal(saved.todos, undefined);
  assert.equal(saved['todo:old-task'].done, true);
});

test('if bringing old tasks over fails, the originals stay put', async () => {
  const old = { todos: [{ id: 'old-task-1', text: 'From before' }] };
  sync.fill(old);
  sync.failing = 1;
  const tab = await openTodo();
  assert.deepEqual(sync.all(), old);
  assert.match(tab.error(), /still stored/);
});
