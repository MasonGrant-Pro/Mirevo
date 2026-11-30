// Storage wrapper. Inside the extension this uses chrome.storage (sync = settings
// that follow your Google profile, local = big cached things like photos/feeds).
// Opened as a plain web page (for development) it falls back to localStorage.

export const isExtension = typeof chrome !== 'undefined' && !!chrome?.storage?.local;

function localStorageArea(prefix) {
  return {
    async get(keys) {
      const out = {};
      const wanted = keys === null
        ? Object.keys(localStorage).filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length))
        : [].concat(keys);
      for (const k of wanted) {
        const v = localStorage.getItem(prefix + k);
        if (v !== null) out[k] = JSON.parse(v);
      }
      return out;
    },
    async set(obj) {
      for (const [k, v] of Object.entries(obj)) localStorage.setItem(prefix + k, JSON.stringify(v));
    },
    async remove(keys) {
      for (const k of [].concat(keys)) localStorage.removeItem(prefix + k);
    },
  };
}

export const sync = isExtension ? chrome.storage.sync : localStorageArea('sync:');
export const local = isExtension ? chrome.storage.local : localStorageArea('local:');

// Local items whose key starts with a prefix, without loading the big cached photos.
export async function localByPrefix(prefix) {
  const keys = local.getKeys ? await local.getKeys() : Object.keys(await local.get(null));
  return local.get(keys.filter((k) => k.startsWith(prefix)));
}

// Fires when another tab (or the background worker) changes storage.
export function onStorageChange(areaName, callback) {
  if (isExtension) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === areaName) callback(changes);
    });
  }
}

export const onSyncChange = (callback) => onStorageChange('sync', callback);

export function today(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
