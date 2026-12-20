// Runs Mirevo's real files in plain Node (no installs): a pretend chrome.storage and
// just enough of a pretend page for the to-do list. Nothing in js/ is changed for testing.
// It draws nothing, so check how things look in a browser.

const listeners = new Set();

// Like chrome.storage: hands out copies, and tells listeners about changes.
function makeArea(name) {
  let data = {};
  return {
    failing: 0, // refuse this many writes
    error: 'QUOTA_BYTES quota exceeded',
    async get(keys) {
      const wanted = keys === null ? Object.keys(data) : [].concat(keys);
      return structuredClone(Object.fromEntries(wanted.filter((k) => k in data).map((k) => [k, data[k]])));
    },
    async set(obj) {
      if (this.failing > 0) {
        this.failing -= 1;
        throw new Error(this.error);
      }
      Object.assign(data, structuredClone(obj));
      listeners.forEach((fn) => fn(Object.fromEntries(Object.keys(obj).map((k) => [k, {}])), name));
    },
    async remove(keys) {
      for (const k of [].concat(keys)) delete data[k];
      listeners.forEach((fn) => fn(Object.fromEntries([].concat(keys).map((k) => [k, {}])), name));
    },
    all: () => structuredClone(data),
    fill(next) {
      data = structuredClone(next);
      this.failing = 0;
    },
  };
}

export const sync = makeArea('sync');
export const local = makeArea('local');

globalThis.chrome = {
  storage: { sync, local, onChanged: { addListener: (fn) => listeners.add(fn) } },
};

class El {
  constructor(tag = 'div') {
    Object.assign(this, { tag, children: [], handlers: {}, attrs: {}, dataset: {}, style: {}, className: '', hidden: false, value: '' });
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'data-id') this.dataset.id = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  append(...kids) { this.children.push(...kids); }
  replaceChildren(...kids) { this.children = kids; }
  addEventListener(type, fn) { (this.handlers[type] ||= []).push(fn); }
  fire(type, e = {}) { (this.handlers[type] || []).forEach((fn) => fn({ target: this, preventDefault() {}, stopPropagation() {}, ...e })); }
  set innerHTML(_) { this.children = [new El('svg')]; }
  get firstElementChild() { return this.children[0]; }
  get textContent() { return this.text ?? this.children.map((c) => (c instanceof El ? c.textContent : String(c))).join(''); }
  set textContent(v) { this.text = String(v); }
  find(cls) {
    for (const c of this.children) {
      if (!(c instanceof El)) continue;
      if (c.className.split(' ').includes(cls)) return c;
      const inside = c.find(cls);
      if (inside) return inside;
    }
    return null;
  }
  focus() {}
  remove() {}
  closest() { return null; }
  matches() { return false; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  getClientRects() { return []; } // nothing is on screen
  getBoundingClientRect() { return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }; }
}

let page = new Map();
const byId = (sel) => {
  if (!/^[#.][\w-]+$/.test(sel)) return null; // only single ids and classes are pretended
  if (!page.has(sel)) page.set(sel, new El());
  return page.get(sel);
};
globalThis.document = { querySelector: byId, createElement: (tag) => new El(tag), activeElement: null, addEventListener() {} };

export const settle = () => new Promise((done) => { setTimeout(done, 120); }); // saves, then the 80 ms reload wait

// Opens a new tab's to-do list on whatever is saved now
let tabs = 0;
export async function openTodo() {
  listeners.clear();
  page = new Map();
  tabs += 1;
  const { initTodo } = await import(`../js/todo.js?tab=${tabs}`);
  await initTodo(() => ({ todoPriority: true, clock24: true, show: { todo: true } }));
  const rows = () => byId('#todo-list').children;
  const row = (name) => rows().find((r) => r.find('todo-text').textContent === name);
  return {
    tasks: () => rows().map((r) => r.find('todo-text').textContent),
    error: () => (byId('#todo-error').hidden ? '' : byId('#todo-error').textContent),
    async add(text) {
      byId('#todo-input').value = text;
      byId('#todo-input').fire('keydown', { key: 'Enter' });
      await settle();
    },
    async tick(name) {
      const box = row(name).find('todo-check');
      box.checked = true;
      box.fire('change');
      await settle();
    },
    async remove(name) { row(name).find('todo-delete').fire('click'); await settle(); },
    async clearDone() { byId('#todo-clear-done').fire('click'); await settle(); },
  };
}
