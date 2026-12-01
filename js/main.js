import { sync, local, today, onSyncChange, isExtension } from './store.js';
import { $, h, svgIcon, ICONS, safeUrl } from './dom.js';
import { loadSettings, saveSettings, initSettingsUI } from './settings.js';
import { initPhoto, changePhoto } from './photo.js';
import { renderNews } from './feeds.js';
import { onAccessChange } from './feed-access.js';
import { QUOTES, quoteIndexForToday } from './quotes.js';
import { initWeather, refreshWeather } from './weather.js';
import { initLinks } from './links.js';
import { initTodo, renderTodo } from './todo.js';
import { initNewsMenu, resetNewsMenu } from './newsmenu.js';
import { loadPanels, refreshPanels, watchLayout, initNotesResize } from './panels.js';
import { renderClocks } from './clocks.js';
import { initNotes } from './notes.js';
import { initTimer, renderTimer } from './timer.js';

let settings;
let settingsUI;
let currentDay = today();

/* ---------- Clock & greeting ---------- */

function renderClock() {
  const d = new Date();
  const m = String(d.getMinutes()).padStart(2, '0');
  const hr = settings.clock24 ? String(d.getHours()).padStart(2, '0') : d.getHours() % 12 || 12;
  $('#clock').textContent = `${hr}:${m}`;
}

function renderGreeting() {
  const hour = new Date().getHours();
  const part = hour < 5 ? 'evening' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  const name = settings.userName;
  $('#greeting').textContent = name ? `Good ${part}, ${name}.` : '';
  $('#name-form').hidden = !!name;
}

function initNameForm() {
  $('#name-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#name-input').value.trim();
    if (!name) return;
    settings = { ...settings, userName: name };
    await saveSettings(settings);
    renderGreeting();
  });
}

function tick() {
  renderClock();
  renderClocks(settings);
  renderGreeting();
  if (today() !== currentDay) {
    currentDay = today();
    renderFocus();
    renderQuote();
  }
  setTimeout(tick, 60000 - (Date.now() % 60000) + 30);
}

/* ---------- Daily focus ---------- */

const PRAISE = ['Nice work.', 'Great job.', 'Way to go.', 'Done and dusted.', 'Good stuff.'];

async function renderFocus() {
  const box = $('#focus');
  box.hidden = !settings.show.focus;
  if (!settings.show.focus) return;

  const { focus } = await sync.get('focus');
  const save = (value) => sync.set({ focus: value }).then(renderFocus);

  if (focus && focus.date === today() && focus.text) {
    const check = h('input', { type: 'checkbox', class: 'focus-check', checked: !!focus.done, 'aria-label': 'Mark focus as done' });
    check.addEventListener('change', () => save({ ...focus, done: check.checked }));
    const clear = h('button', { type: 'button', class: 'icon-btn small focus-clear', title: 'Clear focus', 'aria-label': 'Clear focus', onclick: () => save(null) }, svgIcon(ICONS.close));
    box.replaceChildren(
      h('div', { class: 'focus-label' }, 'Today'),
      h('div', { class: `focus-item${focus.done ? ' done' : ''}` }, check, h('span', { class: 'focus-text' }, focus.text), clear),
      h('div', { class: 'focus-praise' }, focus.done ? PRAISE[focus.text.length % PRAISE.length] : '')
    );
  } else {
    const input = h('input', { class: 'line-input', maxlength: '120', 'aria-label': 'Main focus for today' });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && input.value.trim()) save({ text: input.value.trim(), date: today(), done: false });
    });
    box.replaceChildren(h('label', { class: 'focus-prompt' }, 'What is your main focus for today?'), input);
  }
}

/* ---------- Quote ---------- */

let quoteOffset = 0;
function renderQuote() {
  const el = $('#quote');
  el.hidden = !settings.show.quote;
  const q = QUOTES[quoteIndexForToday(quoteOffset)];
  el.replaceChildren(`“${q.text}”`, h('cite', {}, `— ${q.author}`));
}

/* ---------- Search ---------- */

function initSearch() {
  $('#search').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('#search-input').value.trim();
    if (!text) return;
    if (isExtension && chrome.search?.query) {
      // uses your default search engine
      chrome.search.query({ text, disposition: settings.linksNewTab ? 'NEW_TAB' : 'CURRENT_TAB' });
    } else {
      window.open(`https://www.google.com/search?q=${encodeURIComponent(text)}`, settings.linksNewTab ? '_blank' : '_self');
    }
    if (settings.linksNewTab) $('#search-input').value = ''; // this tab stays, so leave it ready for the next search
  });
}

/* ---------- Photo ---------- */

function showPhoto(p) {
  const img = new Image();
  img.onload = () => {
    const bg = $('#bg');
    bg.style.backgroundImage = `url("${p.dataUrl}")`;
    bg.classList.add('ready');
  };
  img.src = p.dataUrl;

  const author = safeUrl(p.authorUrl);
  const source = safeUrl(p.sourceUrl);
  $('#credit').replaceChildren(
    p.location ? h('div', {}, p.location) : '',
    h('div', {},
      'Photo by ',
      author ? h('a', { href: author, target: '_blank', rel: 'noopener' }, p.author) : p.author,
      ' on ',
      source ? h('a', { href: source, target: '_blank', rel: 'noopener' }, p.source) : p.source)
  );
}

async function newPhoto(opts) {
  const btn = $('#next-photo');
  if (btn.classList.contains('busy')) return;
  btn.classList.add('busy');
  try {
    await changePhoto(settings, showPhoto, opts);
  } catch (e) {
    console.info('Photo change failed:', e.message);
    btn.title = `Couldn't load a photo (${e.message})`;
  } finally {
    btn.classList.remove('busy');
  }
}

/* ---------- News ---------- */

let newsLoaded = false;

async function refreshNews(force = false) {
  const btn = $('#refresh-news');
  btn.classList.add('busy');
  newsLoaded = true;
  try {
    await renderNews($('#news-list'), settings, { force });
  } finally {
    btn.classList.remove('busy');
  }
}

function reloadNews() {
  newsLoaded = false;
  resetNewsMenu();
  if (!$('#news').hidden) refreshNews();
}

function setNewsOpen(open, remember = true) {
  open = open && settings.show.news;
  $('#news').hidden = !open;
  document.body.classList.toggle('news-open', open);
  if (open && !newsLoaded) refreshNews();
  if (remember) local.set({ newsOpen: open });
}

async function initNews() {
  $('#close-news').addEventListener('click', () => setNewsOpen(false));
  $('#refresh-news').addEventListener('click', () => refreshNews(true));
  const { newsOpen = false } = await local.get('newsOpen');
  setNewsOpen(newsOpen, false);
  onAccessChange(reloadNews);
}

/* ---------- Settings ---------- */

function applyVisibility() {
  const show = settings.show;
  $('#search').hidden = !show.search;
  $('#links').hidden = !show.links;
  $('#weather').hidden = !show.weather;
  $('#news-menu').hidden = !show.news;
  $('#toggle-todo').hidden = !show.todo;
  $('#toggle-timer').hidden = !show.timer;
  $('#toggle-notes').hidden = !show.notes;
  if (!show.news) setNewsOpen(false, false);
  if (!show.timer) $('#timer-panel').hidden = true;
  refreshPanels();
  $('base').target = settings.linksNewTab ? '_blank' : '_self'; // default for every link on the page
}

function onSettingsChanged(next, changed) {
  settings = next;
  applyVisibility();
  renderClock();
  renderClocks(settings);
  renderGreeting();
  renderQuote();
  if (changed.has('show')) {
    renderFocus();
    if (settings.show.news) local.get('newsOpen').then(({ newsOpen = false }) => setNewsOpen(newsOpen, false));
  }
  if (changed.has('feeds') || changed.has('feedItems')) {
    reloadNews();
  }
  if (['photoSource', 'unsplashKey', 'unsplashQuery'].some((k) => changed.has(k))) {
    newPhoto({ discardQueued: true });
  }
  if (changed.has('weatherLocation') || changed.has('weatherUnits') || changed.has('show')) {
    refreshWeather(changed.has('weatherLocation') || changed.has('weatherUnits'));
  }
  renderTimer();
  renderTodo();
}

/* ---------- Start ---------- */

async function start() {
  settings = await loadSettings();
  await loadPanels();
  applyVisibility();
  renderClock();
  renderClocks(settings);
  renderGreeting();
  renderQuote();
  initNameForm();
  initSearch();
  renderFocus();
  setTimeout(tick, 60000 - (Date.now() % 60000) + 30);

  $('#quote').addEventListener('click', () => {
    quoteOffset++;
    renderQuote();
  });
  $('#next-photo').addEventListener('click', () => newPhoto());
  settingsUI = initSettingsUI(() => settings, onSettingsChanged);

  initPhoto(settings, showPhoto);
  initNews();
  initNewsMenu(() => settings, () => setNewsOpen(true));
  initLinks();
  initTodo(() => settings);
  initNotes(() => settings);
  initTimer(() => settings);
  initWeather(() => settings, (section) => settingsUI.open(section));
  initNotesResize();
  watchLayout();

  // Keep several open tabs in step (focus/name changed in another tab).
  onSyncChange((changes) => {
    if (changes.focus) renderFocus();
    if (changes.settings?.newValue) {
      loadSettings().then((s) => onSettingsChanged(s, new Set(['show'])));
    }
  });
}

start();
