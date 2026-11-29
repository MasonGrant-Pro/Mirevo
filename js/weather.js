// Weather from Open-Meteo (free, no API key). Location is either the town set in
// Settings or the browser's location. Results are cached for 30 minutes.
import { local } from './store.js';
import { $, h, svgIcon, ICONS } from './dom.js';
import { popover } from './popover.js';

const TTL = 30 * 60 * 1000;

const WMO = [
  [[0], 'Clear', 'clear'],
  [[1], 'Mostly clear', 'clear'],
  [[2], 'Partly cloudy', 'partly'],
  [[3], 'Overcast', 'cloud'],
  [[45, 48], 'Fog', 'fog'],
  [[51, 53, 55, 56, 57], 'Drizzle', 'rain'],
  [[61, 63, 65, 66, 67], 'Rain', 'rain'],
  [[71, 73, 75, 77], 'Snow', 'snow'],
  [[80, 81, 82], 'Showers', 'rain'],
  [[85, 86], 'Snow showers', 'snow'],
  [[95, 96, 99], 'Thunderstorm', 'storm'],
];

function describe(code, isDay = 1) {
  const m = WMO.find(([codes]) => codes.includes(code));
  const label = m ? m[1] : 'Unknown';
  let kind = m ? m[2] : 'cloud';
  if (!isDay && kind === 'clear') kind = 'night';
  return { label, kind };
}

function windUnit() {
  return /^en-(GB|US)/.test(navigator.language) ? 'mph' : 'kmh';
}

// "Brighton" or "Brighton, UK" / "Portland, Oregon"
async function geocode(query) {
  const [name, ...rest] = query.split(',').map((s) => s.trim());
  const hint = rest.join(' ').toLowerCase();
  const u = new URL('https://geocoding-api.open-meteo.com/v1/search');
  u.searchParams.set('name', name);
  u.searchParams.set('count', '10');
  u.searchParams.set('language', 'en');
  const res = await fetch(u);
  if (!res.ok) throw new Error(`location lookup failed (${res.status})`);
  const { results = [] } = await res.json();
  const aliases = { uk: 'gb', 'united kingdom': 'gb', england: 'gb', usa: 'us', 'united states': 'us' };
  const match = hint
    ? results.find((r) =>
        [r.country, r.country_code, r.admin1, r.admin2]
          .filter(Boolean)
          .some((v) => v.toLowerCase() === hint || v.toLowerCase() === aliases[hint]))
    : results[0];
  const place = match || results[0];
  if (!place) throw new Error(`couldn't find "${query}"`);
  return { lat: place.latitude, lon: place.longitude, name: place.name };
}

function geolocate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('location unavailable'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }),
      (e) => reject(new Error(e.code === 1 ? 'location access is blocked' : 'location unavailable')),
      { maximumAge: 6 * 3600 * 1000, timeout: 10000 }
    );
  });
}

async function placeName(lat, lon) {
  try {
    const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
    const j = await res.json();
    return j.city || j.locality || j.principalSubdivision || '';
  } catch {
    return '';
  }
}

async function fetchForecast({ lat, lon }, units) {
  const u = new URL('https://api.open-meteo.com/v1/forecast');
  u.searchParams.set('latitude', lat);
  u.searchParams.set('longitude', lon);
  u.searchParams.set('current', 'temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m');
  u.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max');
  u.searchParams.set('timezone', 'auto');
  u.searchParams.set('forecast_days', '5');
  u.searchParams.set('temperature_unit', units === 'f' ? 'fahrenheit' : 'celsius');
  u.searchParams.set('wind_speed_unit', windUnit());
  const res = await fetch(u);
  if (!res.ok) throw new Error(`weather service error (${res.status})`);
  return res.json();
}

async function getWeather(s, force) {
  const key = `${s.weatherLocation.trim().toLowerCase() || 'auto'}|${s.weatherUnits}|${windUnit()}`;
  const { weatherCache } = await local.get('weatherCache');
  if (!force && weatherCache?.key === key && Date.now() - weatherCache.fetched < TTL) return weatherCache;

  let place;
  if (s.weatherLocation.trim()) {
    place = weatherCache?.key === key ? weatherCache.place : await geocode(s.weatherLocation);
  } else {
    const coords = await geolocate();
    const same = weatherCache?.key === key && weatherCache.place.lat === coords.lat && weatherCache.place.lon === coords.lon;
    place = same ? weatherCache.place : { ...coords, name: await placeName(coords.lat, coords.lon) };
  }
  const data = await fetchForecast(place, s.weatherUnits);
  const entry = { key, fetched: Date.now(), place, data };
  await local.set({ weatherCache: entry });
  return entry;
}

/* ---------- UI ---------- */

const round = (n) => `${Math.round(n)}°`;

function dayName(iso, i) {
  if (i === 0) return 'Today';
  return new Date(`${iso}T12:00`).toLocaleDateString(undefined, { weekday: 'short' });
}

function renderPanel(panel, { place, data }) {
  const c = data.current;
  const now = describe(c.weather_code, c.is_day);
  const d = data.daily;
  const windLabel = data.current_units?.wind_speed_10m || '';
  panel.replaceChildren(
    h('div', { class: 'wx-head' },
      h('div', {},
        h('div', { class: 'wx-place' }, place.name || 'Your location'),
        h('div', { class: 'wx-desc' }, now.label)),
      h('div', { class: 'wx-now' }, svgIcon(ICONS[now.kind]), round(c.temperature_2m))),
    h('div', { class: 'wx-stats' },
      h('span', {}, `Feels like ${round(c.apparent_temperature)}`),
      h('span', {}, `Wind ${Math.round(c.wind_speed_10m)} ${windLabel.replace('mp/h', 'mph')}`),
      h('span', {}, `Humidity ${c.relative_humidity_2m}%`)),
    h('ol', { class: 'wx-days' },
      d.time.map((iso, i) =>
        h('li', {},
          h('span', { class: 'wx-day' }, dayName(iso, i)),
          h('span', { class: 'wx-icon', title: describe(d.weather_code[i]).label }, svgIcon(ICONS[describe(d.weather_code[i]).kind])),
          h('span', { class: 'wx-rain' }, d.precipitation_probability_max?.[i] ? `${d.precipitation_probability_max[i]}%` : ''),
          h('span', { class: 'wx-hi' }, round(d.temperature_2m_max[i])),
          h('span', { class: 'wx-lo' }, round(d.temperature_2m_min[i]))))),
    h('a', { class: 'wx-credit', href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener' }, 'Weather data by Open-Meteo')
  );
}

let getSettings;
let openSettings;
let pop;
let timer;

export function initWeather(settingsGetter, settingsOpener) {
  getSettings = settingsGetter;
  openSettings = settingsOpener;
  pop = popover($('#weather-btn'), $('#weather-panel'));
  refreshWeather();
  clearInterval(timer);
  timer = setInterval(() => refreshWeather(), TTL);
}

export async function refreshWeather(force = false) {
  const s = getSettings();
  const btn = $('#weather-btn');
  if (!s.show.weather) return;
  try {
    const entry = await getWeather(s, force);
    const c = entry.data.current;
    const now = describe(c.weather_code, c.is_day);
    btn.classList.remove('wx-error');
    btn.title = `${now.label}. Click for the forecast`;
    btn.replaceChildren(
      h('span', { class: 'wx-top' }, svgIcon(ICONS[now.kind]), h('span', { class: 'wx-temp' }, round(c.temperature_2m))),
      h('span', { class: 'wx-loc' }, entry.place.name || ''));
    renderPanel($('#weather-panel'), entry);
    btn.onclick = null;
  } catch (e) {
    console.warn('Weather:', e.message);
    btn.classList.add('wx-error');
    btn.title = `Weather unavailable: ${e.message}`;
    btn.replaceChildren(h('span', { class: 'wx-loc' }, 'Set weather location'));
    pop.close();
    $('#weather-panel').replaceChildren();
    btn.onclick = (ev) => {
      ev.stopImmediatePropagation();
      pop.close();
      openSettings('weather');
    };
  }
}
