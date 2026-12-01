import { sync, isExtension } from './store.js';
import { $, h, svgIcon, ICONS } from './dom.js';
import { fetchFeed } from './feeds.js';
import { askToRead, canRead, stopReading } from './feed-access.js';
import { MAX_CLOCKS, validTimeZone } from './clocks.js';
import { downloadBackup, readBackup, restoreBackup, addNotes } from './backup.js';
import { attachPlaceSuggest, placeLabel } from './places.js';

// Their sites are in host_permissions in manifest.json, so they work without asking
export const DEFAULT_FEEDS = [
  { id: 'bbc', title: 'BBC News', url: 'https://feeds.bbci.co.uk/news/rss.xml' },
  { id: 'hn', title: 'Hacker News', url: 'https://news.ycombinator.com/rss' },
  { id: 'register', title: 'The Register', url: 'https://www.theregister.com/headlines.atom' },
];

export const DEFAULTS = {
  userName: '',
  clock24: false,
  linksNewTab: true,
  show: { search: true, links: true, weather: true, focus: true, quote: true, news: true, todo: true, timer: true, notes: true, clocks: true },
  photoSource: 'picsum',
  photoChange: 'daily',
  unsplashKey: '',
  unsplashQuery: 'landscape, nature',
  weatherLocation: '',
  weatherPlace: null, // exact place, when picked from the suggestions
  todoPriority: true,
  weatherUnits: navigator.language === 'en-US' ? 'f' : 'c',
  timer: { focus: 25, short: 5, long: 15 },
  clocks: [], // { id, name, tz }
  feedItems: 5,
  feeds: DEFAULT_FEEDS,
};

export async function loadSettings() {
  const { settings = {} } = await sync.get('settings');
  return {
    ...structuredClone(DEFAULTS),
    ...settings,
    show: { ...DEFAULTS.show, ...settings.show },
    timer: { ...DEFAULTS.timer, ...settings.timer },
  };
}

const clampInt = (v, min, max, fallback) => Math.min(max, Math.max(min, parseInt(v, 10) || fallback));

export function saveSettings(s) {
  return sync.set({ settings: s });
}

// Wires up the settings dialog. onChange(newSettings, changedKeys:Set)
export function initSettingsUI(getSettings, onChange) {
  const dialog = $('#settings');
  const form = $('#settings-form');
  const el = (name) => form.elements.namedItem(name);
  let s;
  if (isExtension) $('#app-version').textContent = `Version ${chrome.runtime.getManifest().version}`;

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
    el('linksNewTab').value = s.linksNewTab ? 'new' : 'same';
    for (const k of Object.keys(s.show)) el(`show.${k}`).checked = s.show[k];
    el('photoSource').value = s.photoSource;
    el('photoChange').value = s.photoChange;
    el('unsplashKey').value = s.unsplashKey;
    el('unsplashQuery').value = s.unsplashQuery;
    el('weatherLocation').value = s.weatherLocation;
    el('weatherUnits').value = s.weatherUnits;
    el('todoPriority').checked = s.todoPriority;
    for (const k of Object.keys(s.timer)) el(`timer.${k}`).value = s.timer[k];
    el('feedItems').value = s.feedItems;
    renderFeedEditor();
    renderClockEditor();
    resetBackup();
    toggleConditional();
  }

  function readGeneral() {
    const show = {};
    for (const k of Object.keys(s.show)) show[k] = el(`show.${k}`).checked;
    return {
      ...s,
      userName: el('userName').value.trim(),
      clock24: el('clock24').checked,
      linksNewTab: el('linksNewTab').value === 'new',
      show,
      photoSource: el('photoSource').value,
      photoChange: el('photoChange').value,
      unsplashKey: el('unsplashKey').value.trim(),
      unsplashQuery: el('unsplashQuery').value.trim(),
      weatherLocation: el('weatherLocation').value.trim(),
      // Editing the text by hand drops the exact place that was picked
      weatherPlace: s.weatherPlace && placeLabel(s.weatherPlace) === el('weatherLocation').value.trim() ? s.weatherPlace : null,
      weatherUnits: el('weatherUnits').value,
      todoPriority: el('todoPriority').checked,
      timer: {
        focus: clampInt(el('timer.focus').value, 1, 180, DEFAULTS.timer.focus),
        short: clampInt(el('timer.short').value, 1, 60, DEFAULTS.timer.short),
        long: clampInt(el('timer.long').value, 1, 120, DEFAULTS.timer.long),
      },
      feedItems: clampInt(el('feedItems').value, 1, 20, DEFAULTS.feedItems),
    };
  }

  function toggleConditional() {
    for (const node of form.querySelectorAll('[data-when]')) {
      node.hidden = el('photoSource').value !== node.dataset.when;
    }
  }

  // An editable, reorderable list: feeds and world clocks both use it.
  function renderEditor(list, key, nameField, label, detail, onRemove) {
    const redraw = () => renderEditor(list, key, nameField, label, detail, onRemove);
    const change = (items) => commit({ ...s, [key]: items });
    const move = (i, delta) => {
      const items = [...s[key]];
      const j = i + delta;
      if (j < 0 || j >= items.length) return;
      [items[i], items[j]] = [items[j], items[i]];
      change(items).then(redraw);
    };
    list.replaceChildren(
      ...s[key].map((item, i) => {
        const name = h('input', { class: 'feed-name', value: item[nameField], maxlength: '60', 'aria-label': `${label} name` });
        name.addEventListener('change', () => {
          change(s[key].map((x, k) => (k === i ? { ...x, [nameField]: name.value.trim() || x[nameField] } : x)));
        });
        const btn = (icon, title, fn) =>
          h('button', { type: 'button', class: 'icon-btn small', title, 'aria-label': `${title}: ${item[nameField]}`, onclick: fn }, svgIcon(ICONS[icon]));
        return h('li', {},
          name,
          h('div', { class: 'feed-url', title: detail(item) }, detail(item)),
          h('div', { class: 'feed-actions' },
            btn('up', 'Move up', () => move(i, -1)),
            btn('down', 'Move down', () => move(i, 1)),
            btn('close', 'Remove', () => change(s[key].filter((_, k) => k !== i)).then(redraw).then(() => onRemove?.(item)))));
      })
    );
  }

  const renderFeedEditor = () => renderEditor($('#feed-editor'), 'feeds', 'title', 'Feed', (f) => f.url,
    (f) => stopReading(f.url, s.feeds.map((x) => x.url)));

  function renderClockEditor() {
    renderEditor($('#clock-editor'), 'clocks', 'name', 'Clock', (c) => c.tz.replace(/_/g, ' '));
  }

  function clockError(text) {
    $('#clock-error').textContent = text;
    $('#clock-error').hidden = !text;
  }

  async function addClock(place) {
    $('#new-clock').value = '';
    if (!validTimeZone(place.tz)) return clockError(`No time zone was found for ${place.name}.`);
    if (s.clocks.length >= MAX_CLOCKS) return clockError(`You can have up to ${MAX_CLOCKS} clocks. Remove one first.`);
    clockError('');
    await commit({ ...s, clocks: [...s.clocks, { id: crypto.randomUUID(), name: place.name, tz: place.tz }] });
    renderClockEditor();
  }

  /* Backup */

  let pendingBackup = null;

  function backupMessage(text, isError = false) {
    $('#backup-message').textContent = text;
    $('#backup-message').classList.toggle('error', isError);
    $('#backup-message').hidden = !text;
  }

  function resetBackup() {
    pendingBackup = null;
    $('#backup-confirm').hidden = true;
    $('#backup-file').value = '';
    backupMessage('');
    clockError('');
  }

  async function chooseBackup() {
    const file = $('#backup-file').files[0];
    if (!file) return;
    const text = await file.text();
    resetBackup();
    try {
      pendingBackup = readBackup(text);
    } catch (e) {
      return backupMessage(e.message, true);
    }
    const { exported, ...counts } = pendingBackup.summary;
    const parts = Object.entries(counts).map(([k, n]) => `${n} ${n === 1 ? k.slice(0, -1) : k}`);
    const when = exported ? ` from ${exported.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}` : '';
    $('#backup-summary').textContent = `This backup${when} has ${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}. Replace everything in Mirevo now, or just add its notes to the ones here?`;
    $('#backup-notes').hidden = !counts.notes;
    $('#backup-confirm').hidden = false;
    $('#backup-confirm').scrollIntoView({ block: 'nearest' });
  }

  async function importBackup(restore) {
    const buttons = [$('#backup-yes'), $('#backup-notes')];
    for (const b of buttons) b.disabled = true;
    try {
      await restore(pendingBackup);
      location.reload();
    } catch (e) {
      resetBackup();
      backupMessage(e.message, true);
    } finally {
      for (const b of buttons) b.disabled = false;
    }
  }

  async function addFeed() {
    const input = $('#new-feed-url');
    const button = $('#add-feed');
    const error = $('#feed-error');
    const url = input.value.trim();
    if (!url) return;
    const showError = () => {
      error.hidden = false;
      error.scrollIntoView({ block: 'nearest' });
    };
    error.hidden = true;
    button.disabled = true;
    button.textContent = 'Checking…';
    let asked = false;
    try {
      const { hostname: host, protocol } = new URL(url);
      if (!/^https?:$/.test(protocol)) throw new Error('not a web address');
      if (s.feeds.some((f) => f.url === url)) throw new Error('already added');
      if (!(await canRead(url))) {
        if (!(await askToRead([url]))) {
          error.textContent = `Mirevo can't add that feed without permission to read ${host}. Click Add to be asked again.`;
          showError();
          return;
        }
        asked = true;
      }
      const feed = await fetchFeed(url);
      const feeds = [...s.feeds, { id: crypto.randomUUID(), title: feed.title || host, url }];
      input.value = '';
      await commit({ ...s, feeds });
      renderFeedEditor();
    } catch (e) {
      if (asked) stopReading(url, s.feeds.map((f) => f.url));
      error.textContent = `Couldn't add that feed (${e.message}). Make sure it's an RSS or Atom feed URL, not the website's homepage.`;
      showError();
    } finally {
      button.disabled = false;
      button.textContent = 'Add';
    }
  }

  form.addEventListener('change', (e) => {
    if (e.target.closest('#feed-editor, #clock-editor, .add-feed, #settings-clocks, #settings-backup')) return;
    toggleConditional();
    commit(readGeneral());
  });
  attachPlaceSuggest(el('weatherLocation'), $('#place-list'), (place) => {
    commit({ ...readGeneral(), weatherLocation: placeLabel(place), weatherPlace: place });
  });
  $('#add-feed').addEventListener('click', addFeed);
  $('#new-feed-url').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addFeed();
    }
  });
  // Enter in a name shouldn't close the dialog
  for (const list of [$('#feed-editor'), $('#clock-editor')]) {
    list.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('input')) {
        e.preventDefault();
        e.target.blur();
      }
    });
  }
  attachPlaceSuggest($('#new-clock'), $('#clock-list'), addClock, (p) => {
    const where = [...new Set([p.admin1, p.country].filter(Boolean))].join(', ');
    return p.tz ? where : `${where} (no time zone)`;
  });
  $('#new-clock').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') e.preventDefault();
  });
  $('#backup-export').addEventListener('click', async () => {
    resetBackup();
    await downloadBackup();
    backupMessage('Backup saved to your downloads.');
  });
  $('#backup-import').addEventListener('click', () => $('#backup-file').click());
  $('#backup-file').addEventListener('change', chooseBackup);
  $('#backup-yes').addEventListener('click', () => importBackup(restoreBackup));
  $('#backup-notes').addEventListener('click', () => importBackup(addNotes));
  $('#backup-no').addEventListener('click', resetBackup);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // click on the backdrop
  });

  // section: optional fieldset id suffix to scroll to, e.g. "weather"
  function open(section) {
    s = structuredClone(getSettings());
    fill();
    dialog.showModal();
    const target = section && $(`#settings-${section}`);
    if (target) {
      target.scrollIntoView({ block: 'start' });
      target.querySelector('input, select')?.focus();
    }
  }

  $('#open-settings').addEventListener('click', () => open());
  return { open };
}
