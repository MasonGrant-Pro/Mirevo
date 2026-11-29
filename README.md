# Mirevo

**A calm, focused new tab for Chrome that distils your day into one place.**

Mirevo replaces Chrome's new tab page with a full-screen photo, the time, one thing to focus on today, and the top stories from the sites you follow. No account, no subscription, no tracking. Everything is stored in your own browser.

---

## Features

- **Photo backdrop:** a full-screen photo that changes once a day (or with every tab), credited to the photographer. The next photo is downloaded in the background, so new tabs open instantly.
- **Clock and greeting:** "Good morning, Alex." 12- or 24-hour.
- **Daily focus:** write down the one thing that matters today, then tick it off. It resets every morning.
- **Quote of the day:** a short quote at the bottom of the page. Click it for another.
- **Search:** searches with your default search engine.
- **News panel:** the top stories from any RSS or Atom feed, one card per source. Add, rename, reorder or remove feeds in Settings. Results are cached and refresh every 20 minutes.
- **Settings sync:** your name, focus and settings follow your Chrome profile across machines.

## Install

Mirevo isn't on the Chrome Web Store yet. Install it from source. It takes about a minute, and the steps are the same on macOS, Windows and Linux.

1. Download the code: **Code → Download ZIP** on GitHub (then unzip it), or:
   ```bash
   git clone https://github.com/MasonGrant-Pro/Mirevo.git
   ```
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (switch in the top-right corner).
4. Click **Load unpacked** and select the `Mirevo` folder (the one containing `manifest.json`).
5. Open a new tab. If Chrome asks whether to keep the new tab page, choose **Keep it**.

It also works in other Chromium browsers (Edge, Brave, Arc, Vivaldi), via their own extensions pages.

**Updating:** run `git pull` (or download a fresh ZIP), then click the reload icon on Mirevo's card in `chrome://extensions`.

> If another new-tab extension is installed, turn it off. Only one extension can own the new tab page.

## Configuration

Open **Settings** with the gear icon in the bottom-right corner.

### Background photos

| Source | Setup | Notes |
|---|---|---|
| **Picsum** (default) | None | Random high-quality photos, originally from Unsplash. |
| **Unsplash** | Free API key | Lets you choose topics, e.g. `mountains, coast, forest`. |

To get an Unsplash key, go to [unsplash.com/developers](https://unsplash.com/developers), click **New Application**, and copy the **Access Key** into Settings. The free tier (50 requests an hour) is plenty, because Mirevo fetches at most one photo per new tab and caches it.

### News feeds

Paste any RSS or Atom feed URL into **Settings → News feeds**. Mirevo checks the feed before adding it and uses the feed's own title, which you can rename.

Some feeds to start with:

| Feed | URL |
|---|---|
| BBC News | `https://feeds.bbci.co.uk/news/rss.xml` |
| BBC Business | `https://feeds.bbci.co.uk/news/business/rss.xml` |
| BBC Sport, your team (e.g. Brighton) | `https://feeds.bbci.co.uk/sport/football/teams/brighton-and-hove-albion/rss.xml` |
| Hacker News front page | `https://news.ycombinator.com/rss` |
| Hacker News, 100+ points only | `https://hnrss.org/frontpage?points=100` |
| Ars Technica | `https://feeds.arstechnica.com/arstechnica/index` |
| The Register | `https://www.theregister.com/headlines.atom` |
| MarketWatch top stories | `https://feeds.content.dowjones.io/public/rss/mw_topstories` |
| Monevator (personal finance) | `https://monevator.com/feed/` |

**Finding a site's feed:** many sites link one in their footer, or at `/feed`, `/rss` or `/rss.xml`. For sites with no feed, services like [RSSHub](https://docs.rsshub.app/) or [rss.app](https://rss.app/) can generate one.

## Privacy and permissions

Mirevo has no server, no analytics and no account. It only talks to the photo source you chose and the feeds you added.

| Permission | Why it's needed |
|---|---|
| `storage` | Saves your settings and focus (Chrome sync storage), plus cached photos and feeds (local storage). |
| `unlimitedStorage` | Room to cache today's and tomorrow's photo without hitting Chrome's 10 MB local limit. |
| `search` | Sends search box queries to *your* default search engine. |
| Access to all sites (`<all_urls>`) | Lets Mirevo fetch any RSS feed you add. Normal web pages are blocked from reading other sites (CORS), but extensions can do it with this permission. Mirevo only requests the feed URLs you add and the photo source. |

## Development

Mirevo is plain HTML, CSS and JavaScript (ES modules), with no build step and no dependencies.

```
manifest.json      Extension config (Manifest V3)
newtab.html        The new tab page
css/newtab.css     All styles
js/main.js         Start-up and wiring: clock, greeting, focus, quote, search, news panel
js/photo.js        Background photo fetching, caching and prefetching
js/feeds.js        RSS/Atom fetching, parsing and the News panel
js/settings.js     Default settings and the Settings dialog
js/quotes.js       The quote list (add your own here)
js/store.js        Storage wrapper (chrome.storage, or localStorage outside the extension)
js/dom.js          Small DOM helpers
```

**Working on it:** edit the files, click reload on the Mirevo card in `chrome://extensions`, then open a new tab. To debug, right-click the page and choose **Inspect**.

**Previewing without installing:**

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765/newtab.html>. Everything works except fetching feeds, which only an installed extension can do (see Privacy and permissions above). Settings are saved to `localStorage` in preview mode.

## Roadmap

- [x] Photo, clock, greeting, daily focus, quote, search
- [x] RSS/Atom news panel with feed management
- [ ] Weather
- [ ] To-do list
- [ ] Quick links
- [ ] Focus / pomodoro timer
- [ ] Notes, countdowns and world clocks
- [ ] Draggable, customisable layout
- [ ] "Unread only" news view
- [ ] Calendar
- [ ] Export / import settings

## Credits

- Photos by the photographers of [Unsplash](https://unsplash.com/), served through [Lorem Picsum](https://picsum.photos/) or the Unsplash API. Each photo is credited on the page.

## License

No license has been chosen yet, so all rights are reserved for now.
