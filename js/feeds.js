// RSS / Atom feeds. Extension pages can fetch any site they've been allowed to
// (feed-access.js), so no proxy server is needed. Results are cached so new tabs render instantly.
import { local } from './store.js';
import { canRead, allowNotice } from './feed-access.js';
import { h, safeUrl, timeAgo } from './dom.js';

const REFRESH_AFTER = 20 * 60 * 1000; // 20 minutes

function decodeEntities(s) {
  if (!/&[#a-z0-9]+;/i.test(s)) return s;
  return new DOMParser().parseFromString(s, 'text/html').documentElement.textContent;
}

// First non-empty text of a direct child with this local name (skips atom:link etc).
function childText(el, name) {
  for (const c of el.children) {
    if (c.localName === name) {
      const t = c.textContent.trim();
      if (t) return decodeEntities(t).replace(/\s+/g, ' ');
    }
  }
  return '';
}

function atomLink(el) {
  const links = [...el.children].filter((c) => c.localName === 'link');
  const l = links.find((x) => (x.getAttribute('rel') || 'alternate') === 'alternate') || links[0];
  return l?.getAttribute('href') || '';
}

function toTime(s) {
  const t = s ? Date.parse(s) : NaN;
  return Number.isNaN(t) ? null : t;
}

export function parseFeed(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('not a valid feed');
  const root = doc.documentElement;

  if (root.localName === 'feed') {
    // Atom
    const items = [...root.children]
      .filter((c) => c.localName === 'entry')
      .map((e) => ({
        title: childText(e, 'title'),
        link: atomLink(e),
        date: toTime(childText(e, 'published') || childText(e, 'updated')),
      }));
    return { title: childText(root, 'title'), link: atomLink(root), items: items.filter((i) => i.title) };
  }

  if (root.localName === 'rss' || root.localName === 'RDF') {
    // RSS 2.0, or RSS 1.0 (RDF) where items sit next to <channel>
    const channel = [...root.children].find((c) => c.localName === 'channel') || root;
    const parent = root.localName === 'rss' ? channel : root;
    const items = [...parent.children]
      .filter((c) => c.localName === 'item')
      .map((i) => {
        const guid = childText(i, 'guid');
        return {
          title: childText(i, 'title'),
          link: childText(i, 'link') || (guid.startsWith('http') ? guid : ''),
          date: toTime(childText(i, 'pubDate') || childText(i, 'date')),
        };
      });
    return { title: childText(channel, 'title'), link: childText(channel, 'link'), items: items.filter((i) => i.title) };
  }

  throw new Error('not an RSS or Atom feed');
}

export async function fetchFeed(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseFeed(await res.text());
}

function feedCard(feed) {
  const title = h('a', { class: 'feed-title' }, feed.title);
  const status = h('div', { class: 'status' }, 'Loading…');
  const list = h('ol');
  const el = h('section', { class: 'feed' }, h('h3', {}, title), status, list);
  return {
    el,
    fill(entry, count) {
      const site = safeUrl(entry.link);
      if (site) title.href = site;
      list.replaceChildren(
        ...entry.items.slice(0, count).map((it) =>
          h('li', {},
            h('a', { href: safeUrl(it.link) || undefined },
              it.title,
              it.date ? h('span', { class: 'meta' }, timeAgo(it.date)) : null)))
      );
      status.className = 'status';
      status.textContent = 'No stories right now.';
      status.hidden = entry.items.length > 0;
    },
    blocked(notice, hasItems) {
      status.className = 'status';
      status.replaceChildren(notice);
      status.hidden = false;
      if (!hasItems) list.replaceChildren();
    },
    loading(on) {
      el.classList.toggle('loading', on);
    },
    error(message, hasItems) {
      status.className = 'status error';
      status.textContent = message;
      status.hidden = false;
      if (!hasItems) list.replaceChildren();
    },
  };
}

/* ---------- Loading & caching (shared by the side panel and the News menu) ---------- */

let cache = null; // { url: { fetched, link, items } }
const inFlight = new Map(); // url -> promise, so two widgets never fetch the same feed twice

async function getCache() {
  if (!cache) {
    const { feedCache = {} } = await local.get('feedCache');
    cache ||= feedCache;
  }
  return cache;
}

function refreshFeed(url) {
  if (!inFlight.has(url)) {
    inFlight.set(url, (async () => {
      const feed = await fetchFeed(url);
      cache[url] = { fetched: Date.now(), link: feed.link, items: feed.items.slice(0, 30) };
      return cache[url];
    })().finally(() => inFlight.delete(url)));
  }
  return inFlight.get(url);
}

// Calls onUpdate(feed, { entry, loading, error }) straight away with anything cached,
// then again when a stale feed has been refreshed (or failed to, or isn't allowed yet).
export async function loadFeeds(feeds, onUpdate, { force = false } = {}) {
  await getCache();
  let changed = false;
  await Promise.all(
    feeds.map(async (f) => {
      const cached = cache[f.url];
      const stale = force || !cached || Date.now() - cached.fetched >= REFRESH_AFTER;
      onUpdate(f, { entry: cached, loading: stale, error: null });
      if (!stale) return;
      if (!(await canRead(f.url))) return onUpdate(f, { entry: cached, loading: false, error: null, blocked: true });
      try {
        const entry = await refreshFeed(f.url);
        changed = true;
        onUpdate(f, { entry, loading: false, error: null });
      } catch (e) {
        onUpdate(f, { entry: cached, loading: false, error: e.message });
      }
    })
  );
  if (changed) {
    const inUse = new Set(feeds.map((f) => f.url));
    for (const url of Object.keys(cache)) if (!inUse.has(url)) delete cache[url];
    await local.set({ feedCache: cache });
  }
}

export async function renderNews(container, settings, { force = false } = {}) {
  const cards = new Map();
  container.replaceChildren(
    ...settings.feeds.map((f) => {
      const card = feedCard(f);
      cards.set(f.id, card);
      return card.el;
    })
  );
  if (!settings.feeds.length) {
    container.append(h('p', { class: 'empty' }, 'No feeds yet. Add some in Settings.'));
    return;
  }
  await loadFeeds(settings.feeds, (f, { entry, loading, error, blocked }) => {
    const card = cards.get(f.id);
    card.loading(loading);
    if (entry) card.fill(entry, settings.feedItems);
    if (blocked) card.blocked(allowNotice(f, settings.feeds), !!entry);
    if (error) card.error(entry ? `Couldn't refresh (${error}).` : `Couldn't load this feed (${error}).`, !!entry);
  }, { force });
}
