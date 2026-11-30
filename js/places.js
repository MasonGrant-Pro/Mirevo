// Town lookup (Open-Meteo geocoding) plus the suggestion list under the weather
// location box in Settings.
import { h } from './dom.js';

export function placeLabel(p) {
  return [...new Set([p.name, p.admin1, p.country].filter(Boolean))].join(', ');
}

export async function searchPlaces(name, count = 10, signal) {
  const u = new URL('https://geocoding-api.open-meteo.com/v1/search');
  u.searchParams.set('name', name);
  u.searchParams.set('count', String(count));
  u.searchParams.set('language', 'en');
  const res = await fetch(u, { signal });
  if (!res.ok) throw new Error(`location lookup failed (${res.status})`);
  const { results = [] } = await res.json();
  return results.map((r) => ({
    id: r.id, // GeoNames id
    name: r.name,
    admin1: r.admin1 || '',
    country: r.country || '',
    countryCode: r.country_code || '',
    lat: r.latitude,
    lon: r.longitude,
    tz: r.timezone || '',
  }));
}

const ALIASES = { uk: 'gb', usa: 'us' };

// Text typed without picking a suggestion: "Brighton", "Brighton, UK", "Portland, Oregon".
// The part before the comma is looked up; anything after it narrows the matches.
export async function filterPlaces(text, count, signal) {
  const [name, ...rest] = text.split(',').map((s) => s.trim());
  const hints = rest.filter(Boolean).map((s) => s.toLowerCase());
  if (name.length < 2) return [];
  const all = await searchPlaces(name, hints.length ? 50 : count, signal);
  const matches = (p) =>
    hints.every((hint) =>
      [p.country, p.countryCode, p.admin1].some((v) => {
        const value = v.toLowerCase();
        return ALIASES[hint] ? value === ALIASES[hint] : value.startsWith(hint);
      }));
  return all.filter(matches).slice(0, count);
}

export async function findPlace(text) {
  const [match] = await filterPlaces(text, 1);
  if (!match) throw new Error(`couldn't find "${text}"`);
  return match;
}

// Attaches a keyboard-friendly suggestion list to a text input.
// detail(place) is the dimmer text on the right of each suggestion.
export function attachPlaceSuggest(input, list, onPick, detail = (p) => [...new Set([p.admin1, p.country].filter(Boolean))].join(', ')) {
  let results = [];
  let active = -1;
  let timer;
  let request;

  function close() {
    clearTimeout(timer);
    request?.abort();
    request = null;
    results = [];
    active = -1;
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function pick(i) {
    const place = results[i];
    close();
    if (!place) return;
    input.value = placeLabel(place);
    onPick(place);
  }

  function highlight(i) {
    active = i;
    [...list.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
    const li = list.children[i];
    if (li) {
      input.setAttribute('aria-activedescendant', li.id);
      li.scrollIntoView({ block: 'nearest' });
    }
  }

  function message(text) {
    results = [];
    active = -1;
    list.replaceChildren(h('li', { class: 'suggest-note' }, text));
    list.hidden = false;
  }

  async function lookup() {
    const text = input.value.trim();
    request?.abort();
    request = null;
    if (text.length < 2) return close();
    const mine = (request = new AbortController());
    try {
      const found = await filterPlaces(text, 6, mine.signal);
      if (request !== mine) return;
      if (!found.length) return message('No matching places');
      results = found;
      list.replaceChildren(
        ...found.map((p, i) => {
          const li = h('li', { id: `${list.id}-${i}`, role: 'option', 'aria-selected': 'false' },
            h('span', {}, p.name), h('span', { class: 'suggest-detail' }, detail(p)));
          li.addEventListener('mousedown', (e) => {
            e.preventDefault(); // keep focus in the box
            pick(i);
          });
          li.addEventListener('mousemove', () => highlight(i));
          return li;
        })
      );
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      highlight(0);
      list.scrollIntoView({ block: 'nearest' });
    } catch (e) {
      if (e.name !== 'AbortError') message("Couldn't look up places just now");
    }
  }

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(lookup, 200);
  });
  input.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length) highlight((active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (e.key === 'Enter' && results.length) {
      e.preventDefault();
      pick(Math.max(0, active));
    } else if (e.key === 'Escape') {
      e.preventDefault(); // close the list, not the whole dialog
      e.stopPropagation();
      close();
    }
  });
  input.addEventListener('blur', close);
  return { close };
}
