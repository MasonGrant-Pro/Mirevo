// Background service worker: finishes the focus timer and shows a notification,
// even when no Mirevo tab is open.
import { local } from './js/store.js';
import { ALARM, completeTimer, completionMessage } from './js/timer-core.js';

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM) return;
  const { timer } = await local.get('timer');
  if (!timer || timer.status !== 'running') return;
  if (Date.now() < timer.endsAt - 1000) {
    // Fired early (e.g. the timer was restarted); re-arm for the real end time.
    chrome.alarms.create(ALARM, { when: timer.endsAt });
    return;
  }
  const next = completeTimer(timer);
  await local.set({ timer: next });
  const { title, message } = completionMessage(next);
  chrome.notifications.create(`${ALARM}-${next.completedAt}`, {
    type: 'basic',
    iconUrl: 'icons/icon-128.png',
    title,
    message,
    priority: 1,
  });
});

chrome.notifications.onClicked.addListener((id) => {
  if (id.startsWith(ALARM)) {
    chrome.tabs.create({});
    chrome.notifications.clear(id);
  }
});
