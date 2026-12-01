// Quick links shown next to the search box. Stored in Chrome sync storage.
import { sync, onSyncChange, isExtension } from './store.js';
import { $, h, svgIcon, ICONS, safeUrl } from './dom.js';
import { popover } from './popover.js';
import { makeSortable } from './sortable.js';

const MAX_LINKS = 10;
const MAX_NAME = 20;

let links = [];

// Names saved before the limit are shortened on screen only
const label = (l) => (l.title.length > MAX_NAME ? `${l.title.slice(0, MAX_NAME - 1)}…` : l.title);

function faviconUrl(url) {
  if (isExtension) {
    const u = new URL(chrome.runtime.getURL('/_favicon/'));
    u.searchParams.set('pageUrl', url);
    u.searchParams.set('size', '32');
    return u.href;
  }
  return `https://www.google.com/s2/favicons?sz=32&domain=${new URL(url).hostname}`;
}

function normalise(input) {
  let s = input.trim();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s}`;
  const url = safeUrl(s);
  if (!url || !new URL(url).hostname.includes('.')) return null;
  return url;
}

function defaultName(url) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  const name = host.split('.')[0];
  return (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, MAX_NAME);
}

async function save(next) {
  links = next;
  render();
  await sync.set({ links });
}

function render() {
  const list = $('#links-list');
  list.replaceChildren(
    ...links.map((l) => {
      const icon = h('img', { src: faviconUrl(l.url), alt: '', width: 16, height: 16 });
      icon.addEventListener('error', () => icon.remove());
      return h('div', { class: 'link-chip', 'data-id': l.id, draggable: 'true' },
        h('a', { href: l.url, title: label(l) === l.title ? l.url : `${l.title}\n${l.url}` }, icon, h('span', {}, label(l))),
        h('button', {
          type: 'button', class: 'link-remove', title: `Remove ${l.title}`, 'aria-label': `Remove ${l.title}`,
          onclick: () => save(links.filter((x) => x.id !== l.id)),
        }, svgIcon(ICONS.close)));
    })
  );
  $('#link-url').setCustomValidity('');
  const full = links.length >= MAX_LINKS;
  const add = $('#add-link');
  add.disabled = full;
  add.title = full ? `You can have up to ${MAX_LINKS} links. Remove one to add another.` : 'Add a quick link';
}

export async function initLinks() {
  ({ links = [] } = await sync.get('links'));
  render();

  const form = $('#link-form');
  const pop = popover($('#add-link'), form, { onOpen: () => $('#link-url').focus() });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (links.length >= MAX_LINKS) { // filled up from another tab
      $('#link-url').setCustomValidity(`You can have up to ${MAX_LINKS} links`);
      $('#link-url').reportValidity();
      return;
    }
    const url = normalise($('#link-url').value);
    if (!url) {
      $('#link-url').setCustomValidity('Enter a website address, e.g. bbc.co.uk');
      $('#link-url').reportValidity();
      return;
    }
    const title = $('#link-name').value.trim() || defaultName(url);
    save([...links, { id: crypto.randomUUID(), title, url }]);
    form.reset();
    pop.close();
  });
  $('#link-url').addEventListener('input', (e) => e.target.setCustomValidity(''));

  makeSortable($('#links-list'), '.link-chip', (ids) => {
    save(ids.map((id) => links.find((l) => l.id === id)).filter(Boolean));
  }, { across: true });

  onSyncChange((changes) => {
    if (changes.links) {
      links = changes.links.newValue || [];
      render();
    }
  });
}
