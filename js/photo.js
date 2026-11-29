// Background photos. The current photo is cached (as a data URL) so new tabs
// paint instantly, and the next one is pre-downloaded in the background.
import { local, today } from './store.js';

const W = Math.min(2560, Math.round(screen.width * devicePixelRatio));
const H = Math.min(1600, Math.round(screen.height * devicePixelRatio));
const UTM = '?utm_source=daybreak_new_tab&utm_medium=referral';

function sourceKey(s) {
  return s.photoSource === 'unsplash' && s.unsplashKey ? `unsplash:${s.unsplashQuery || ''}` : 'picsum';
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

async function fetchImage(url, init) {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`image ${res.status}`);
  return blobToDataUrl(await res.blob());
}

async function fromPicsum() {
  const page = 1 + Math.floor(Math.random() * 10);
  const res = await fetch(`https://picsum.photos/v2/list?page=${page}&limit=100`);
  if (!res.ok) throw new Error(`picsum ${res.status}`);
  const list = await res.json();
  const p = list[Math.floor(Math.random() * list.length)];
  return {
    dataUrl: await fetchImage(`https://picsum.photos/id/${p.id}/${W}/${H}.jpg`),
    author: p.author,
    authorUrl: p.url, // Picsum photos come from Unsplash; this links the original photo
    source: 'Unsplash',
    sourceUrl: 'https://unsplash.com/' + UTM,
  };
}

async function fromUnsplash(key, query) {
  const u = new URL('https://api.unsplash.com/photos/random');
  u.searchParams.set('orientation', 'landscape');
  u.searchParams.set('content_filter', 'high');
  if (query) u.searchParams.set('query', query);
  const headers = { Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' };
  const res = await fetch(u, { headers });
  if (!res.ok) throw new Error(res.status === 401 ? 'Unsplash key was rejected' : `Unsplash ${res.status}`);
  const p = await res.json();
  // Unsplash's API rules ask apps to ping this when a photo is used.
  fetch(p.links.download_location, { headers }).catch(() => {});
  return {
    dataUrl: await fetchImage(`${p.urls.raw}&w=${W}&q=80&fm=jpg&fit=max`),
    author: p.user.name,
    authorUrl: p.user.links.html + UTM,
    location: p.location?.name || '',
    source: 'Unsplash',
    sourceUrl: 'https://unsplash.com/' + UTM,
  };
}

async function fetchPhoto(s) {
  const src = sourceKey(s);
  const photo = src === 'picsum' ? await fromPicsum() : await fromUnsplash(s.unsplashKey, s.unsplashQuery);
  return { ...photo, src };
}

let prefetching = null;
function prefetch(s) {
  if (prefetching) return prefetching;
  prefetching = fetchPhoto(s)
    .then((nextPhoto) => local.set({ nextPhoto }))
    .catch((e) => console.warn('Photo prefetch failed:', e.message))
    .finally(() => (prefetching = null));
  return prefetching;
}

// Called on every new tab.
export async function initPhoto(s, show) {
  let { photo, nextPhoto } = await local.get(['photo', 'nextPhoto']);
  const src = sourceKey(s);
  if (nextPhoto && nextPhoto.src !== src) nextPhoto = null;

  const keep = photo && photo.src === src && s.photoChange === 'daily' && photo.date === today();
  if (keep) {
    show(photo);
  } else if (nextPhoto) {
    photo = { ...nextPhoto, date: today() };
    await local.set({ photo, nextPhoto: null });
    nextPhoto = null;
    show(photo);
  } else {
    if (photo) show(photo); // show the old one while the new one downloads
    try {
      photo = { ...(await fetchPhoto(s)), date: today() };
      await local.set({ photo });
      show(photo);
    } catch (e) {
      console.warn('Photo fetch failed:', e.message);
      return { error: e.message };
    }
  }
  if (!nextPhoto) prefetch(s);
  return {};
}

// "New photo" button, or when photo settings change.
export async function changePhoto(s, show, { discardQueued = false } = {}) {
  if (prefetching) await prefetching;
  let { nextPhoto } = await local.get('nextPhoto');
  if (discardQueued || nextPhoto?.src !== sourceKey(s)) nextPhoto = null;
  const photo = { ...(nextPhoto || (await fetchPhoto(s))), date: today() };
  await local.set({ photo, nextPhoto: null });
  show(photo);
  prefetch(s);
}
