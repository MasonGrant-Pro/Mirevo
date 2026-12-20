// Backups: what goes out must come back, and a bad file must never cost anyone their data.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { sync, local } from './harness.mjs';

const { buildBackup, readBackup, restoreBackup, addNotes } = await import('../js/backup.js');
const { DEFAULTS } = await import('../js/settings.js');

const note = (id, text, updated = 2000) => ({ id, text, created: 1000, updated });
const SYNCED = {
  settings: {
    ...structuredClone(DEFAULTS), userName: 'Alex', clock24: true, unsplashKey: 'secret-key',
    clocks: [{ id: 'c1', name: 'London', tz: 'Europe/London' }],
    weatherPlace: { id: 1, name: 'Leeds', admin1: 'England', country: 'United Kingdom', countryCode: 'GB', lat: 53.8, lon: -1.55, tz: 'Europe/London' },
  },
  focus: { text: 'Write', date: '2026-12-20', done: false },
  links: [{ id: 'l1', title: 'Example', url: 'https://example.com/' }],
  todoLists: [{ id: 'personal', name: 'Personal', sort: 'manual' }, { id: 'work', name: 'Work', sort: 'priority' }],
  'todo:a': { id: 'a', list: 'work', text: 'Send invoice', done: true, priority: 'high', created: 1000, order: 0 },
};
const NOTES = {
  'note:n1': note('n1', 'First\nwith a body'),
  'note:n2': note('n2', 'Second'),
  noteOrder: { order: ['n2', 'n1'], pinned: ['n2'] },
};
const exported = async () => JSON.stringify(await buildBackup());

beforeEach(() => {
  sync.fill(SYNCED);
  local.fill(NOTES);
});

test('a backup brings everything back on an empty computer, except the Unsplash key', async () => {
  const file = await exported();
  assert.ok(!file.includes('secret-key'), 'the key must not be in the file');
  sync.fill({});
  local.fill({});
  await restoreBackup(readBackup(file));
  assert.deepEqual(sync.all(), { ...SYNCED, settings: { ...SYNCED.settings, unsplashKey: '' } });
  assert.deepEqual(local.all(), NOTES);
});

test('replacing everything clears what was there, but keeps this computer’s Unsplash key and other saved things', async () => {
  const file = await exported();
  sync.fill({ settings: { unsplashKey: 'mine' }, 'todo:z': { ...SYNCED['todo:a'], id: 'z' } });
  local.fill({ 'note:z': note('z', 'Old'), timer: { status: 'idle' } });
  await restoreBackup(readBackup(file));
  assert.equal(sync.all()['todo:z'], undefined);
  assert.equal(sync.all().settings.unsplashKey, 'mine');
  assert.deepEqual(local.all(), { ...NOTES, timer: { status: 'idle' } });
});

test('a backup from before notes had an order still imports', async () => {
  const { noteOrder, ...old } = JSON.parse(await exported());
  const read = readBackup(JSON.stringify(old));
  assert.equal(read.summary.notes, 2);
  await restoreBackup(read);
  assert.equal(local.all()['note:n1'].text, 'First\nwith a body');
});

test('files that are not backups, or are from a newer version, are refused', () => {
  for (const bad of ['', 'hello', '[]', '{"app":"Other","format":1}']) assert.throws(() => readBackup(bad), /isn't a Mirevo backup/);
  assert.throws(() => readBackup('{"app":"Mirevo","format":2}'), /newer version/);
});

test('unsafe or broken entries in a file are left out', () => {
  const { synced, summary } = readBackup(JSON.stringify({
    app: 'Mirevo', format: 1,
    settings: { feedItems: 999, clock24: 'yes', madeUp: 1, feeds: [{ id: 'x', title: 'X', url: 'javascript:alert(1)' }] },
    links: [{ id: 'x', title: 'Bad', url: 'javascript:alert(1)' }, { id: 'ok', title: 'Good', url: 'https://example.com/' }],
    todos: [{ id: '../x', text: 'Bad id' }, { id: 'blank', text: '  ' }, { id: 'ok', text: 'Good' }],
  }));
  assert.deepEqual(synced.settings, { feeds: [] });
  assert.deepEqual(synced.links.map((l) => l.title), ['Good']);
  assert.equal(summary.tasks, 1);
  assert.equal(synced['todo:ok'].text, 'Good');
});

test('a backup too big for Chrome sync changes nothing', async () => {
  const todos = Array.from({ length: 600 }, (_, i) => ({ id: `t${i}`, text: 'Task' }));
  await assert.rejects(restoreBackup(readBackup(JSON.stringify({ app: 'Mirevo', format: 1, todos }))), /Nothing was changed/);
  assert.deepEqual(sync.all(), SYNCED);
  assert.deepEqual(local.all(), NOTES);
});

test('if Chrome refuses the import, everything goes back as it was', async () => {
  const other = { app: 'Mirevo', format: 1, todos: [{ id: 'new', text: 'New' }], notes: [note('n9', 'New note')] };
  sync.failing = 2; // the first try and the retry
  await assert.rejects(restoreBackup(readBackup(JSON.stringify(other))), /back as it was/);
  assert.deepEqual(sync.all(), SYNCED);
  assert.deepEqual(local.all(), NOTES);
});

test('adding just the notes removes nothing and keeps the latest edit of each', async () => {
  const file = { app: 'Mirevo', format: 1, notes: [note('n1', 'Older copy', 500), note('n2', 'Newer copy', 9000), note('n3', 'Extra')] };
  await addNotes(readBackup(JSON.stringify(file)));
  const now = local.all();
  assert.equal(now['note:n1'].text, 'First\nwith a body');
  assert.equal(now['note:n2'].text, 'Newer copy');
  assert.equal(now['note:n3'].text, 'Extra');
  assert.deepEqual(now.noteOrder, { order: ['n2', 'n1', 'n3'], pinned: ['n2'] });
  assert.deepEqual(sync.all(), SYNCED);
});
