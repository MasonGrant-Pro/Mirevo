// Permission to read feeds. The starter feeds' sites are allowed when Mirevo is
// installed; any other site is asked for when its feed is added (or, for feeds
// that arrive by sync or a backup, with the Allow button shown beside the feed).
import { isExtension } from './store.js';
import { h } from './dom.js';

const blocked = new Set(); // feed addresses waiting to be allowed

const baseHost = (url) => new URL(url).hostname.replace(/^www\./, '');

// Covers subdomains too, so a feed that redirects to or from www still works
function pattern(url) {
  const host = baseHost(url);
  const named = host.includes('.') && !/^[\d.]+$/.test(host);
  return named ? `*://*.${host}/*` : `*://${host}/*`;
}

export async function canRead(url) {
  if (!isExtension) return true;
  let ok = false;
  try {
    const { protocol, hostname } = new URL(url);
    ok = await chrome.permissions.contains({ origins: [`${protocol}//${hostname}/*`] });
  } catch { /* not an address Chrome can allow */ }
  if (ok) blocked.delete(url);
  else blocked.add(url);
  return ok;
}

// Must be called straight from a click or key press, or Chrome refuses to ask.
export async function askToRead(urls) {
  if (!isExtension) return true;
  return chrome.permissions.request({ origins: [...new Set(urls.map(pattern))] });
}

// Gives up access to a feed's site, unless one of the other feeds still uses it.
export async function stopReading(url, others) {
  if (!isExtension) return;
  blocked.delete(url);
  const uses = (other) => {
    const a = baseHost(url);
    const b = baseHost(other);
    return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
  };
  try {
    if (!others.some(uses)) await chrome.permissions.remove({ origins: [pattern(url)] });
  } catch { /* Chrome may refuse; nothing else depends on it */ }
}

// feeds: every current feed, so one click covers all that are waiting
export function allowNotice(feed, feeds) {
  const host = baseHost(feed.url);
  return h('span', { class: 'feed-notice' }, h('span', {}, `Mirevo needs permission to read ${host}.`),
    h('button', {
      type: 'button', class: 'btn feed-allow',
      onclick: () => {
        const waiting = feeds.map((f) => f.url).filter((u) => blocked.has(u));
        askToRead(waiting.length ? waiting : [feed.url]).catch((e) => console.info('Feed permission:', e.message));
      },
    }, 'Allow'));
}

export function onAccessChange(callback) {
  if (!isExtension) return;
  chrome.permissions.onAdded.addListener(callback);
  chrome.permissions.onRemoved.addListener(callback);
}
