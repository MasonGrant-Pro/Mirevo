// Focus timer UI. The state is shared through storage, so every open tab shows the
// same countdown; the background worker finishes it and sends the notification.
import { local, isExtension, onStorageChange } from './store.js';
import { $ } from './dom.js';
import { popover } from './popover.js';
import { ALARM, MODE_LABEL, initialTimer, durationMs, completeTimer, sessionsToday } from './timer-core.js';

let state = initialTimer();
let getSettings;
let lastCompletedAt = null;
let viewing = null; // a mode picked to look at while another one is active

const durations = () => getSettings().timer;

const isActive = () => state.status !== 'idle';
const shownMode = () => viewing || state.mode;

// Time left on the active timer, or the full length if there isn't one
function remainingMs() {
  if (state.status === 'running') return Math.max(0, state.endsAt - Date.now());
  if (state.status === 'paused') return state.remaining;
  return durationMs(state.mode, durations());
}

function fmt(ms) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function schedule() {
  if (!isExtension || !chrome.alarms) return;
  if (state.status === 'running') chrome.alarms.create(ALARM, { when: state.endsAt });
  else chrome.alarms.clear(ALARM);
}

async function setState(next) {
  state = next;
  viewing = null;
  render();
  schedule();
  await local.set({ timer: state });
}

const reset = (patch = {}) => setState({ ...state, status: 'idle', endsAt: null, remaining: null, ...patch });

// Looking at another mode leaves the active timer alone; only starting one replaces it.
function pickMode(mode) {
  if (!isActive()) return reset({ mode });
  viewing = mode === state.mode ? null : mode;
  render();
}

function startPause() {
  if (viewing) {
    setState({ ...state, mode: viewing, status: 'running', endsAt: Date.now() + durationMs(viewing, durations()), remaining: null });
  } else if (state.status === 'running') {
    setState({ ...state, status: 'paused', remaining: state.endsAt - Date.now(), endsAt: null });
  } else {
    setState({ ...state, status: 'running', endsAt: Date.now() + remainingMs(), remaining: null });
  }
}

function chime() {
  try {
    const ctx = new AudioContext();
    [[784, 0], [988, 0.22], [1175, 0.44]].forEach(([freq, t]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const at = ctx.currentTime + t;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.7);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.75);
    });
    setTimeout(() => ctx.close(), 2000);
  } catch {
    /* audio not available */
  }
}

// Play a sound once, in the tab you're looking at, when a period finishes.
function noticeCompletion() {
  if (!state.completedAt || state.completedAt === lastCompletedAt) return;
  lastCompletedAt = state.completedAt;
  if (document.visibilityState === 'visible' && Date.now() - state.completedAt < 15000) chime();
}

function tick() {
  if (state.status !== 'running') return;
  // The background worker normally finishes the timer; tabs step in only as a fallback.
  const grace = isExtension ? 5000 : 0;
  if (Date.now() >= state.endsAt + grace) {
    setState(completeTimer(state));
    noticeCompletion();
  } else {
    render();
  }
}

// Centre the panel on its button, as far as the window allows
function place() {
  const panel = $('#timer-panel');
  if (panel.hidden) return;
  const b = $('#toggle-timer').getBoundingClientRect();
  const edge = document.documentElement.clientWidth - 8;
  const left = Math.max(8, Math.min(b.left + b.width / 2 - panel.offsetWidth / 2, edge - panel.offsetWidth));
  panel.style.right = `${panel.offsetParent.getBoundingClientRect().right - left - panel.offsetWidth}px`;
}

export function renderTimer() {
  render();
}

function render() {
  if (!isActive()) viewing = null;
  const left = fmt(remainingMs());
  const mode = shownMode();
  const show = getSettings().show.timer;
  $('#timer-display').textContent = viewing ? fmt(durationMs(viewing, durations())) : left;
  $('#timer-mode-label').textContent = MODE_LABEL[mode];
  for (const b of document.querySelectorAll('[data-timer-mode]')) {
    b.setAttribute('aria-pressed', String(b.dataset.timerMode === mode));
    b.classList.toggle('active', isActive() && b.dataset.timerMode === state.mode);
  }
  $('#timer-start').textContent = viewing ? 'Start' : state.status === 'running' ? 'Pause' : state.status === 'paused' ? 'Resume' : 'Start';
  $('#timer-reset').hidden = !isActive() || !!viewing;
  const n = sessionsToday(state);
  $('#timer-sessions').textContent = viewing
    ? `${MODE_LABEL[state.mode]} ${state.status === 'paused' ? 'paused' : 'still running'} · ${left}`
    : `${n} focus session${n === 1 ? '' : 's'} today`;

  const active = show && isActive();
  const pill = $('#timer-pill');
  pill.hidden = !active;
  if (active) {
    pill.textContent = `${MODE_LABEL[state.mode]} · ${left}${state.status === 'paused' ? ' · paused' : ''}`;
    pill.classList.toggle('paused', state.status === 'paused');
  }
  $('#toggle-timer').classList.toggle('active', state.status === 'running');
  document.title = active && state.status === 'running' ? `${left} · ${MODE_LABEL[state.mode]}` : 'Mirevo';
}

export async function initTimer(settingsGetter) {
  getSettings = settingsGetter;
  const { timer } = await local.get('timer');
  if (timer) state = { ...initialTimer(), ...timer };
  lastCompletedAt = state.completedAt;

  const pop = popover($('#toggle-timer'), $('#timer-panel'), {
    onOpen() {
      viewing = null;
      render();
      place();
    },
  });
  window.addEventListener('resize', place);
  $('#timer-pill').addEventListener('click', (e) => {
    e.stopPropagation(); // or it would count as clicking away
    pop.open();
  });
  $('#timer-start').addEventListener('click', startPause);
  $('#timer-reset').addEventListener('click', () => reset());
  for (const b of document.querySelectorAll('[data-timer-mode]')) {
    b.addEventListener('click', () => pickMode(b.dataset.timerMode));
  }

  onStorageChange('local', (changes) => {
    if (changes.timer) {
      state = { ...initialTimer(), ...changes.timer.newValue };
      viewing = null; // started, paused, reset or finished somewhere else
      noticeCompletion();
      render();
    }
  });

  setInterval(tick, 500);
  tick();
  render();
}
