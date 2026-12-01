// News Feeds button under the search box. Hover to peek at your feeds, or click to keep it
// open until you click away; hover a feed for its top stories and when each was published.
import { $, h, svgIcon, ICONS, safeUrl, timeAgo } from './dom.js';
import { loadFeeds } from './feeds.js';
import { allowNotice } from './feed-access.js';

const OPEN_DELAY = 120;
const CLOSE_DELAY = 350; // forgiving, so crossing a gap doesn't shut the menu
const SWITCH_DELAY = 90; // lets you move diagonally towards the stories

let getSettings;
let showPanel;
let states = new Map(); // feed id -> { entry, loading, error, blocked }
let activeId = null;
let hoverTimer;
let switchTimer;
let pinned = false; // opened by a click: stays until you click away
let run = 0;

const root = () => $('#news-menu');
const isOpen = () => !$('#news-flyout').hidden;

function publishedText(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const day = d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: !getSettings().clock24 });
  return `${timeAgo(ms)} · ${day}, ${time}`;
}

function renderStories() {
  const box = $('#news-stories');
  const { feeds, feedItems } = getSettings();
  const feed = feeds.find((f) => f.id === activeId);
  box.hidden = !feed;
  if (!feed) return;
  const { entry, loading, error, blocked } = states.get(feed.id) || { loading: true };
  const items = (entry?.items || []).slice(0, feedItems);
  const site = safeUrl(entry?.link);
  box.replaceChildren(
    ...[
      h('h3', {}, site ? h('a', { href: site }, feed.title) : feed.title),
      error && h('p', { class: 'status error' }, entry ? `Couldn't refresh (${error}).` : `Couldn't load this feed (${error}).`),
      blocked && h('p', { class: 'status' }, allowNotice(feed, feeds)),
      !items.length && !error && !blocked && h('p', { class: 'status' }, loading ? 'Loading…' : 'No stories right now.'),
      h('ol', {}, items.map((it) =>
        h('li', {}, h('a', { href: safeUrl(it.link) || undefined },
          it.title,
          it.date ? h('span', { class: 'meta' }, publishedText(it.date)) : null)))),
    ].filter(Boolean)
  );
}

function setActive(id) {
  activeId = id;
  for (const b of document.querySelectorAll('#news-feeds [data-feed-id]')) {
    b.setAttribute('aria-expanded', String(b.dataset.feedId === id));
  }
  renderStories();
}

function renderFeedList() {
  const { feeds } = getSettings();
  $('#news-feeds').replaceChildren(
    ...feeds.map((f) => {
      const b = h('button', { type: 'button', class: 'news-feed', 'data-feed-id': f.id, 'aria-expanded': 'false', 'aria-controls': 'news-stories' },
        h('span', {}, f.title), svgIcon(ICONS.next));
      b.addEventListener('mouseenter', () => {
        clearTimeout(switchTimer);
        switchTimer = setTimeout(() => setActive(f.id), activeId ? SWITCH_DELAY : 0);
      });
      b.addEventListener('mouseleave', () => clearTimeout(switchTimer));
      b.addEventListener('focus', () => setActive(f.id));
      b.addEventListener('click', () => setActive(f.id));
      return b;
    }),
    feeds.length ? '' : h('p', { class: 'status' }, 'No feeds yet. Add some in Settings.'),
    h('button', {
      type: 'button', class: 'text-btn news-all',
      onclick: () => {
        close();
        showPanel();
      },
    }, 'Show all in side panel')
  );
}

function load() {
  const mine = ++run;
  loadFeeds(getSettings().feeds, (f, state) => {
    if (mine !== run) return;
    states.set(f.id, state);
    if (f.id === activeId) renderStories();
  });
}

function open() {
  if (isOpen()) return;
  $('#news-flyout').hidden = false;
  $('#news-menu-btn').setAttribute('aria-expanded', 'true');
  renderFeedList();
  setActive(null);
  load();
}

function close() {
  clearTimeout(hoverTimer);
  clearTimeout(switchTimer);
  activeId = null;
  pinned = false;
  $('#news-flyout').hidden = true;
  $('#news-menu-btn').setAttribute('aria-expanded', 'false');
}

// Called when feeds are added, renamed, removed or reordered
export function resetNewsMenu() {
  states = new Map();
  if (isOpen()) close();
}

export function initNewsMenu(settingsGetter, openSidePanel) {
  getSettings = settingsGetter;
  showPanel = openSidePanel;

  $('#news-menu-btn').addEventListener('click', () => {
    clearTimeout(hoverTimer);
    if (isOpen() && pinned) return close();
    open();
    pinned = true;
  });

  // Hovering peeks at the menu; a click keeps it until you click away
  root().addEventListener('mouseenter', () => {
    clearTimeout(hoverTimer);
    if (isOpen()) load(); // refreshes anything stale in a tab that's been open a while
    else hoverTimer = setTimeout(open, OPEN_DELAY);
  });
  root().addEventListener('mouseleave', () => {
    clearTimeout(hoverTimer);
    clearTimeout(switchTimer);
    if (!pinned) hoverTimer = setTimeout(close, CLOSE_DELAY);
  });
  document.addEventListener('click', (e) => {
    if (isOpen() && !e.composedPath().includes(root())) close();
  });
  root().addEventListener('focusout', (e) => {
    if (!e.relatedTarget || root().contains(e.relatedTarget)) return;
    close();
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      const inside = root().contains(document.activeElement);
      close();
      if (inside) $('#news-menu-btn').focus();
      return;
    }
    if (!root().contains(document.activeElement)) return;
    const here = document.activeElement;
    const inStories = here.closest('#news-stories');
    const group = inStories
      ? [...document.querySelectorAll('#news-stories a')]
      : [...document.querySelectorAll('#news-feeds button')];
    const i = group.indexOf(here);
    let target;
    if (e.key === 'ArrowDown') target = group[Math.min(group.length - 1, i + 1)];
    if (e.key === 'ArrowUp') target = group[Math.max(0, i - 1)];
    if (e.key === 'ArrowRight' && !inStories && activeId) target = document.querySelector('#news-stories a');
    if (e.key === 'ArrowLeft' && inStories) target = document.querySelector(`[data-feed-id="${activeId}"]`);
    if (target) {
      e.preventDefault();
      target.focus();
    }
  });
}
