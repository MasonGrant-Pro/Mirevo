// World clocks, in a row above the main clock. Cities are chosen in Settings.
import { $, h } from './dom.js';

export const MAX_CLOCKS = 6;

export function validTimeZone(tz) {
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: tz });
    return typeof tz === 'string' && tz.length > 0;
  } catch {
    return false;
  }
}

// The date somewhere, as yyyy-mm-dd, so days can be compared
const dateIn = (now, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

// Minutes ahead of UTC in a time zone at a given moment
function offsetMinutes(now, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    }).formatToParts(now).map((p) => [p.type, Number(p.value)]));
  const there = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((there - Math.floor(now / 1000) * 1000) / 60000);
}

export function clockInfo(tz, clock24, now = Date.now(), here = undefined) {
  const time = new Date(now).toLocaleTimeString(undefined, {
    timeZone: tz, hour: clock24 ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: clock24 ? 'h23' : 'h12',
  });
  const local = here || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [a, b] = [dateIn(now, tz), dateIn(now, local)];
  const day = a === b ? '' : a > b ? 'Tomorrow' : 'Yesterday';
  const diff = offsetMinutes(now, tz) - offsetMinutes(now, local);
  const hours = `${Math.floor(Math.abs(diff) / 60)}h${Math.abs(diff) % 60 ? ` ${Math.abs(diff) % 60}m` : ''}`;
  const difference = diff === 0 ? 'Same time as you' : `${hours} ${diff > 0 ? 'ahead of' : 'behind'} you`;
  return { time, day, difference };
}

export function renderClocks(settings) {
  const box = $('#clocks');
  box.hidden = !settings.show.clocks || !settings.clocks.length;
  if (box.hidden) return;
  const clocks = settings.clocks
    .filter((c) => validTimeZone(c.tz))
    .map((c) => ({ ...c, ...clockInfo(c.tz, settings.clock24) }));
  box.replaceChildren(
    ...clocks.map((c) =>
      h('li', { title: c.difference },
        h('span', { class: 'clock-city' }, c.name),
        h('span', { class: 'clock-time' }, c.time),
        c.day && h('span', { class: 'clock-day' }, c.day)))
  );
}
