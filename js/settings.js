import { sync } from './store.js';
import { $, h, svgIcon, ICONS } from './dom.js';
import { fetchFeed } from './feeds.js';

export const DEFAULT_FEEDS = [
  { id: 'bhafc', title: 'Brighton & Hove Albion', url: 'https://feeds.bbci.co.uk/sport/football/teams/brighton-and-hove-albion/rss.xml' },
  { id: 'hn', title: 'Hacker News', url: 'https://news.ycombinator.com/rss' },
  { id: 'monevator', title: 'Monevator', url: 'https://monevator.com/feed/' },
  { id: 'bbc', title: 'BBC News', url: 'https://feeds.bbci.co.uk/news/rss.xml' },
  { id: 'register', title: 'The Register', url: 'https://www.theregister.com/headlines.atom' },
];

export const DEFAULTS = {
  userName: '',
  clock24: false,
  show: { search: true, focus: true, quote: true, news: true },
  photoSource: 'picsum',
  photoChange: 'daily',
  unsplashKey: '',
  unsplashQuery: 'landscape, nature',
  feedItems: 5,
  feeds: DEFAULT_FEEDS,
};

export async function loadSettings() {
  const { settings = {} } = await sync.get('settings');
  return {
    ...structuredClone(DEFAULTS),
    ...settings,
    show: { ...DEFAULTS.show, ...settings.show },
  };
}

export function saveSettings(s) {
  return sync.set({ settings: s });
}

// Wires up the settings dialog. onChange(newSettings, changedKeys:Set)
export function initSettingsUI(getSettings, onChange) {
  const dialog = $('#settings');
  const form = $('#settings-form');
  const el = (name) => form.elements.namedItem(name);
  let s;

  async function commit(next) {
    const changed = new Set(Object.keys(next).filter((k) => JSON.stringify(next[k]) !== JSON.stringify(s[k])));
    if (!changed.size) return;
    s = next;
    await saveSettings(s);
    onChange(structuredClone(s), changed);
  }

  function fill() {
    el('userName').value = s.userName;
    el('clock24').checked = s.clock24;
    for (const k of Object.keys(s.show)) el(`show.${k}`).checked = s.show[k];
    el('photoSource').value = s.photoSource;
    el('photoChange').value = s.photoChange;
    el('unsplashKey').value = s.unsplashKey;
    el('unsplashQuery').value = s.unsplashQuery;
    el('feedItems').value = s.feedItems;
    renderFeedEditor();
    toggleConditional();
  }

  function readGeneral() {
    const show = {};
    for (const k of Object.keys(s.show)) show[k] = el(`show.${k}`).checked;
    return {
      ...s,
      userName: el('userName').value.trim(),
      clock24: el('clock24').checked,
      show,
      photoSource: el('photoSource').value,
      photoChange: el('photoChange').value,
      unsplashKey: el('unsplashKey').value.trim(),
      unsplashQuery: el('unsplashQuery').value.trim(),
      feedItems: Math.min(20, Math.max(1, parseInt(el('feedItems').value, 10) || DEFAULTS.feedItems)),
    };
  }

  function toggleConditional() {
    for (const node of form.querySelectorAll('[data-when]')) {
      node.hidden = el('photoSource').value !== node.dataset.when;
    }
  }

  function moveFeed(i, delta) {
    const feeds = [...s.feeds];
    const j = i + delta;
    if (j < 0 || j >= feeds.length) return;
    [feeds[i], feeds[j]] = [feeds[j], feeds[i]];
    commit({ ...s, feeds }).then(renderFeedEditor);
  }

  function renderFeedEditor() {
    const list = $('#feed-editor');
    list.replaceChildren(
      ...s.feeds.map((f, i) => {
        const name = h('input', { class: 'feed-name', value: f.title, 'aria-label': 'Feed name', 'data-feed': '' });
        name.addEventListener('change', () => {
          const feeds = s.feeds.map((x, k) => (k === i ? { ...x, title: name.value.trim() || x.title } : x));
          commit({ ...s, feeds });
        });
        const btn = (icon, label, fn) =>
          h('button', { type: 'button', class: 'icon-btn small', title: label, 'aria-label': label, onclick: fn }, svgIcon(ICONS[icon]));
        return h('li', {},
          name,
          h('div', { class: 'feed-url', title: f.url }, f.url),
          h('div', { class: 'feed-actions' },
            btn('up', 'Move up', () => moveFeed(i, -1)),
            btn('down', 'Move down', () => moveFeed(i, 1)),
            btn('close', 'Remove feed', () => commit({ ...s, feeds: s.feeds.filter((_, k) => k !== i) }).then(renderFeedEditor))));
      })
    );
  }

  async function addFeed() {
    const input = $('#new-feed-url');
    const button = $('#add-feed');
    const error = $('#feed-error');
    const url = input.value.trim();
    if (!url) return;
    error.hidden = true;
    button.disabled = true;
    button.textContent = 'Checking…';
    try {
      const host = new URL(url).hostname;
      if (s.feeds.some((f) => f.url === url)) throw new Error('already added');
      const feed = await fetchFeed(url);
      const feeds = [...s.feeds, { id: crypto.randomUUID(), title: feed.title || host, url }];
      input.value = '';
      await commit({ ...s, feeds });
      renderFeedEditor();
    } catch (e) {
      error.textContent = `Couldn't add that feed (${e.message}). Make sure it's an RSS or Atom feed URL, not the website's homepage.`;
      error.hidden = false;
    } finally {
      button.disabled = false;
      button.textContent = 'Add';
    }
  }

  form.addEventListener('change', (e) => {
    if (e.target.closest('#feed-editor, .add-feed')) return;
    toggleConditional();
    commit(readGeneral());
  });
  $('#add-feed').addEventListener('click', addFeed);
  $('#new-feed-url').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addFeed();
    }
  });
  // Enter in a feed name shouldn't close the dialog
  $('#feed-editor').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.target.blur();
    }
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // click on the backdrop
  });

  $('#open-settings').addEventListener('click', () => {
    s = structuredClone(getSettings());
    fill();
    dialog.showModal();
  });
}
