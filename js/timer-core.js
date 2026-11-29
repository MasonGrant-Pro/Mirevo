// Focus timer state, shared by the new tab page and the background worker.
// State lives in chrome.storage.local under "timer" so every tab shows the same countdown.
import { today } from './store.js';

export const ALARM = 'mirevo-timer';
export const DEFAULT_DURATIONS = { focus: 25, short: 5, long: 15 }; // minutes
export const MODE_LABEL = { focus: 'Focus', short: 'Short break', long: 'Long break' };

export function initialTimer() {
  return {
    mode: 'focus',
    status: 'idle', // idle | running | paused
    endsAt: null, // ms timestamp while running
    remaining: null, // ms left while paused
    sessions: 0, // focus sessions finished today
    sessionsDate: today(),
    completedAt: null,
    finished: null, // mode that just finished
  };
}

export function durationMs(mode, durations = {}) {
  return (Number(durations[mode]) || DEFAULT_DURATIONS[mode]) * 60000;
}

export function sessionsToday(state) {
  return state.sessionsDate === today() ? state.sessions : 0;
}

// Finish the current period and line up the next one (every 4th break is a long one).
export function completeTimer(state) {
  let sessions = sessionsToday(state);
  if (state.mode === 'focus') sessions += 1;
  const next = state.mode === 'focus' ? (sessions % 4 === 0 ? 'long' : 'short') : 'focus';
  return {
    ...state,
    mode: next,
    status: 'idle',
    endsAt: null,
    remaining: null,
    sessions,
    sessionsDate: today(),
    completedAt: Date.now(),
    finished: state.mode,
  };
}

export function completionMessage(state) {
  if (state.finished === 'focus') {
    return {
      title: 'Focus session done',
      message: `Nice work. Time for a ${state.mode === 'long' ? 'long' : 'short'} break.`,
    };
  }
  return { title: 'Break over', message: 'Ready to focus again?' };
}
