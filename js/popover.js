// Small pop-up panels anchored to a button. Only one is open at a time;
// clicking outside or pressing Escape closes it.
const openPopovers = new Set();

export function popover(trigger, panel, { onOpen } = {}) {
  const api = {
    trigger,
    panel,
    get isOpen() {
      return !panel.hidden;
    },
    open() {
      closeAll(api);
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      openPopovers.add(api);
      onOpen?.();
    },
    close() {
      panel.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      openPopovers.delete(api);
    },
    toggle() {
      panel.hidden ? api.open() : api.close();
    },
  };
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('click', () => api.toggle());
  return api;
}

function closeAll(except) {
  for (const p of [...openPopovers]) if (p !== except) p.close();
}

document.addEventListener('click', (e) => {
  // composedPath is fixed at dispatch, so it still works if the click re-rendered the panel
  const path = e.composedPath();
  for (const p of [...openPopovers]) {
    if (!path.includes(p.panel) && !path.includes(p.trigger)) p.close();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) closeAll();
});
