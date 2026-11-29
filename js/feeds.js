// RSS / Atom feeds. Extension pages can fetch any site (host_permissions), so
// no proxy server is needed. Results are cached so new tabs render instantly.
import { local } from './store.js';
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

export async function renderNews(container, settings, { force = false } = {}) {
  const { feedCache = {} } = await local.get('feedCache');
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

  for (const f of settings.feeds) {
    if (feedCache[f.url]) cards.get(f.id).fill(feedCache[f.url], settings.feedItems);
  }

  let changed = false;
  await Promise.all(
    settings.feeds.map(async (f) => {
      const cached = feedCache[f.url];
      if (!force && cached && Date.now() - cached.fetched < REFRESH_AFTER) return;
      const card = cards.get(f.id);
      card.loading(true);
      try {
        const feed = await fetchFeed(f.url);
        feedCache[f.url] = { fetched: Date.now(), link: feed.link, items: feed.items.slice(0, 30) };
        changed = true;
        card.fill(feedCache[f.url], settings.feedItems);
      } catch (e) {
        card.error(cached ? `Couldn't refresh (${e.message}).` : `Couldn't load this feed (${e.message}).`, !!cached);
      } finally {
        card.loading(false);
      }
    })
  );

  if (changed) {
    const inUse = new Set(settings.feeds.map((f) => f.url));
    for (const url of Object.keys(feedCache)) if (!inUse.has(url)) delete feedCache[url];
    await local.set({ feedCache });
  }
}
