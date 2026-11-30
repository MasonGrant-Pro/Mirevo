// Weather from Open-Meteo (free, no API key). Location is either the town set in
// Settings or the browser's location. Results are cached for 30 minutes.
import { local } from './store.js';
import { $, h, svgIcon, ICONS } from './dom.js';
import { togglePanel, isOn } from './panels.js';
import { findPlace } from './places.js';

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
  u.searchParams.set('hourly', 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m,is_day');
  u.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset,uv_index_max,wind_gusts_10m_max');
  u.searchParams.set('timezone', 'auto');
  u.searchParams.set('forecast_days', '5');
  u.searchParams.set('temperature_unit', units === 'f' ? 'fahrenheit' : 'celsius');
  u.searchParams.set('wind_speed_unit', windUnit());
  const res = await fetch(u);
  if (!res.ok) throw new Error(`weather service error (${res.status})`);
  return res.json();
}

async function getWeather(s, force) {
  const typed = s.weatherLocation.trim();
  const picked = typed ? s.weatherPlace : null; // exact place chosen from the suggestions
  const where = picked ? `${picked.lat},${picked.lon}` : typed.toLowerCase() || 'auto';
  const key = `v2|${where}|${s.weatherUnits}|${windUnit()}`;
  const { weatherCache } = await local.get('weatherCache');
  const cached = weatherCache?.key === key ? weatherCache : null;
  if (!force && cached && Date.now() - cached.fetched < TTL) return cached;

  let place;
  if (picked) place = picked;
  else if (typed) place = cached ? cached.place : await findPlace(typed);
  else {
    const coords = await geolocate();
    const same = cached && cached.place.lat === coords.lat && cached.place.lon === coords.lon;
    place = same ? cached.place : { ...coords, name: await placeName(coords.lat, coords.lon) };
  }
  const data = await fetchForecast(place, s.weatherUnits);
  const entry = { key, fetched: Date.now(), place, data };
  await local.set({ weatherCache: entry });
  return entry;
}

/* ---------- UI ---------- */

const round = (n) => `${Math.round(n)}°`;
const percent = (n) => (n == null ? '–' : `${n}%`);
const clock = (iso) => iso.slice(11, 16);

// "Today, 30 Nov" / "Tue, 01 Dec"
function dayLabel(iso, i) {
  const d = new Date(`${iso}T12:00`);
  const name = i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' });
  const month = d.toLocaleDateString(undefined, { month: 'short' });
  return `${name}, ${String(d.getDate()).padStart(2, '0')} ${month}`;
}

function windText(data, value) {
  return `${Math.round(value)} ${(data.current_units?.wind_speed_10m || '').replace('mp/h', 'mph')}`;
}

// BBC Weather uses the same place ids as our town lookup; elsewhere use Yr, which takes coordinates.
function fullForecast(place, dayIndex) {
  if (place.id && place.countryCode === 'GB') {
    return { name: 'BBC Weather', url: `https://www.bbc.co.uk/weather/${place.id}/day${dayIndex}` };
  }
  return { name: 'Yr', url: `https://www.yr.no/en/forecast/daily-table/${place.lat},${place.lon}` };
}

// The current hour where the forecast is for, e.g. "2026-11-30T14"
function hourThere(data) {
  return new Date(Date.now() + data.utc_offset_seconds * 1000).toISOString().slice(0, 13);
}

// Column headings; those from index "end" onwards are right-aligned like their values
function columns(kind, labels, end) {
  return h('div', { class: `wx-cols ${kind}` }, labels.map((label, i) =>
    h('span', { class: i >= end ? 'end' : '', title: label === 'Precip' ? 'Chance of rain, sleet or snow' : undefined }, label)));
}

function renderPanel(panel, entry) {
  const { place, data } = entry;
  const c = data.current;
  const now = describe(c.weather_code, c.is_day);
  const d = data.daily;
  panel.classList.remove('wx-fixed');
  panel.style.height = '';
  panel.replaceChildren(
    h('div', { class: 'wx-head' },
      h('div', {},
        h('div', { class: 'wx-place' }, place.name || 'Your location'),
        h('div', { class: 'wx-desc' }, now.label)),
      h('div', { class: 'wx-now' }, svgIcon(ICONS[now.kind]), round(c.temperature_2m))),
    h('div', { class: 'wx-stats' },
      h('span', {}, `Feels like ${round(c.apparent_temperature)}`),
      h('span', {}, `Wind ${windText(data, c.wind_speed_10m)}`),
      h('span', {}, `Humidity ${c.relative_humidity_2m}%`)),
    columns('week', ['Day', '', 'Precip', 'High', 'Low'], 2),
    h('ol', { class: 'wx-days' },
      d.time.map((iso, i) =>
        h('li', {},
          h('button', { type: 'button', class: 'wx-day-btn', title: 'Hour by hour', onclick: () => renderDay(panel, entry, i) },
            h('span', { class: 'wx-day' }, dayLabel(iso, i)),
            h('span', { class: 'wx-icon', title: describe(d.weather_code[i]).label }, svgIcon(ICONS[describe(d.weather_code[i]).kind])),
            h('span', { class: 'wx-rain', title: 'Chance of rain, sleet or snow' }, percent(d.precipitation_probability_max?.[i])),
            h('span', { class: 'wx-hi' }, round(d.temperature_2m_max[i])),
            h('span', { class: 'wx-lo' }, round(d.temperature_2m_min[i])))))),
    h('a', { class: 'wx-credit', href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener' }, 'Weather data by Open-Meteo')
  );
}

// Hour-by-hour view for one day
function renderDay(panel, entry, i) {
  const { place, data } = entry;
  const d = data.daily;
  const hr = data.hourly;
  const day = d.time[i];
  const from = hourThere(data);
  const hours = hr.time
    .map((iso, k) => ({ iso, k }))
    .filter(({ iso }) => iso.startsWith(day) && iso.slice(0, 13) >= from);
  const link = fullForecast(place, i);
  const stat = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
  const rainUnit = data.daily_units?.precipitation_sum || 'mm';

  // Stay the height of the 5-day view; the hours scroll inside it
  panel.style.height = `${panel.offsetHeight}px`;
  panel.classList.add('wx-fixed');

  panel.replaceChildren(
    h('div', { class: 'wx-day-head' },
      h('button', { type: 'button', class: 'icon-btn small', title: 'Back to 5 days', 'aria-label': 'Back to 5 days', onclick: () => renderPanel(panel, entry) }, svgIcon(ICONS.back)),
      h('div', {},
        h('div', { class: 'wx-place' }, dayLabel(day, i)),
        h('div', { class: 'wx-desc' }, `${describe(d.weather_code[i]).label}, ${round(d.temperature_2m_max[i])} / ${round(d.temperature_2m_min[i])}`))),
    h('dl', { class: 'wx-detail' },
      stat('Sunrise', clock(d.sunrise[i])),
      stat('Sunset', clock(d.sunset[i])),
      stat('Total precip', `${d.precipitation_sum[i] ?? 0} ${rainUnit}`),
      stat('Max gusts', windText(data, d.wind_gusts_10m_max[i])),
      stat('Max UV', String(Math.round(d.uv_index_max[i] ?? 0)))),
    columns('hour', ['Time', '', 'Temp', 'Precip', 'Wind'], 2),
    h('ol', { class: 'wx-hours', tabindex: '0', 'aria-label': 'Hour by hour' },
      hours.map(({ iso, k }) => {
        const w = describe(hr.weather_code[k], hr.is_day[k]);
        return h('li', {},
          h('span', {}, clock(iso)),
          h('span', { class: 'wx-icon', title: w.label }, svgIcon(ICONS[w.kind])),
          h('span', { class: 'wx-hi' }, round(hr.temperature_2m[k])),
          h('span', { class: 'wx-rain', title: 'Chance of rain, sleet or snow' }, percent(hr.precipitation_probability?.[k])),
          h('span', { class: 'wx-lo', title: 'Wind' }, windText(data, hr.wind_speed_10m[k])));
      })),
    h('a', { class: 'wx-full', href: link.url, target: '_blank', rel: 'noopener' }, `Full forecast on ${link.name}`)
  );
}

let getSettings;
let openSettings;
let timer;
let latest = null;
let failed = false;
let run = 0;

export function initWeather(settingsGetter, settingsOpener) {
  getSettings = settingsGetter;
  openSettings = settingsOpener;
  togglePanel('weather', $('#weather-btn'), $('#weather-panel'), {
    enabled: () => getSettings().show.weather,
    canOpen: () => {
      if (latest) return true;
      if (failed) openSettings('weather');
      return false;
    },
    onShow: () => {
      if (latest) renderPanel($('#weather-panel'), latest);
    },
  });
  // A forecast left open has nothing to show while the weather is unavailable, so a push sets the location
  $('#weather-btn').addEventListener('click', (e) => {
    if (failed && isOn('weather')) {
      e.stopImmediatePropagation();
      openSettings('weather');
    }
  }, true);
  refreshWeather();
  clearInterval(timer);
  timer = setInterval(() => refreshWeather(), TTL);
}

export async function refreshWeather(force = false) {
  const s = getSettings();
  const btn = $('#weather-btn');
  if (!s.show.weather) return;
  const mine = ++run; // ignore a slow reply for a location that has since changed
  try {
    const entry = await getWeather(s, force);
    if (mine !== run) return;
    const isNew = !latest || latest.fetched !== entry.fetched || latest.key !== entry.key;
    latest = entry;
    failed = false;
    const c = entry.data.current;
    const now = describe(c.weather_code, c.is_day);
    btn.classList.remove('wx-error');
    btn.title = `${now.label}. Click for the forecast`;
    btn.replaceChildren(
      h('span', { class: 'wx-top' }, svgIcon(ICONS[now.kind]), h('span', { class: 'wx-temp' }, round(c.temperature_2m))),
      h('span', { class: 'wx-loc' }, entry.place.name || ''));
    if (isNew) renderPanel($('#weather-panel'), entry);
  } catch (e) {
    if (mine !== run) return;
    latest = null;
    failed = true;
    console.info('Weather:', e.message);
    btn.classList.add('wx-error');
    btn.title = `Weather unavailable: ${e.message}`;
    btn.replaceChildren(h('span', { class: 'wx-loc' }, 'Set weather location'));
    $('#weather-panel').replaceChildren(); // empty panels aren't drawn; a later forecast fills it again
  }
}
