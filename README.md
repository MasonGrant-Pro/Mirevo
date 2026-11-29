# Mirevo

**A calm, focused new tab for Chrome that distils your day into one place.**

Mirevo replaces Chrome's new tab page with a full-screen photo, the time, one thing to focus on today, your to-dos, a focus timer, the weather and the top stories from the sites you follow. No account, no subscription, no tracking. Everything is stored in your own browser.

---

## Features

- **Photo backdrop:** a full-screen photo that changes once a day (or with every tab), credited to the photographer. The next photo is downloaded in the background, so new tabs open instantly.
- **Clock and greeting:** "Good morning, Alex." 12- or 24-hour.
- **Daily focus:** write down the one thing that matters today, then tick it off. It resets every morning.
- **Focus timer:** Pomodoro-style focus and break sessions (25/5/15 minutes by default; every fourth break is a long one). The countdown shows at the top of the page and in the tab title, stays in step across all tabs, and sends a desktop notification when time's up, even if no Mirevo tab is open.
- **To-do list:** a pop-up list with a count badge. Add with Enter, double-click to edit, drag to reorder, clear finished items in one click.
- **Weather:** current conditions in the corner, and a 5-day forecast with rain chance when you click. Uses your location, or a town you choose.
- **Quick links:** a row of your favourite sites, with icons, next to the search box. Drag to reorder.
- **News panel:** the top stories from any RSS or Atom feed, one card per source. Add, rename, reorder or remove feeds in Settings. Results are cached and refresh every 20 minutes.
- **Quote of the day:** a short quote at the bottom of the page. Click it for another.
- **Search:** searches with your default search engine.
- **Settings sync:** your name, focus, to-dos, links and settings follow your Chrome profile across machines.
- **Make it yours:** every widget can be hidden in Settings.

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

### Weather

By default Mirevo uses your current location, so Chrome may ask permission the first time. On a Mac, Chrome also needs Location Services turned on (**System Settings → Privacy & Security → Location Services → Google Chrome**).

Or type a town in **Settings → Weather**, e.g. `Brighton, UK` or `Portland, Oregon`, and no location access is needed. You can also choose °C or °F there. Forecasts come from [Open-Meteo](https://open-meteo.com/), which is free and needs no key. They're cached for 30 minutes.

### Quick links

Click **+** next to the search box and enter a website (e.g. `bbc.co.uk`). The name is optional. Hover a link to remove it, or drag links to reorder them. Icons come from Chrome's own favicon cache, so a site you've never visited may show a plain icon until you've been there.

### Focus timer

Click the stopwatch in the bottom-right corner. Choose **Focus**, **Short break** or **Long break**, then **Start**. You can change the lengths in **Settings → Focus timer**.

When a session ends you'll hear a chime (in the tab you're looking at) and get a desktop notification. Click the notification to open a new tab. If notifications don't appear on a Mac, allow them for Google Chrome in **System Settings → Notifications**.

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

Mirevo has no server, no analytics and no account. It only talks to the services listed below, and only for the features you have switched on.

| Permission | Why it's needed |
|---|---|
| `storage` | Saves your settings, focus, to-dos and links (Chrome sync storage), plus cached photos, feeds, weather and timer state (local storage). |
| `unlimitedStorage` | Room to cache today's and tomorrow's photo without hitting Chrome's 10 MB local limit. |
| `search` | Sends search box queries to *your* default search engine. |
| `geolocation` | Finds your location for the weather, only if you haven't typed a town. Coordinates are rounded to about 1 km before use. |
| `favicon` | Shows site icons for your quick links from Chrome's own icon cache, so no third-party icon service is used. |
| `alarms`, `notifications` | Lets the focus timer finish and notify you even when no Mirevo tab is open. |
| Access to all sites (`<all_urls>`) | Lets Mirevo fetch any RSS feed you add. Normal web pages are blocked from reading other sites (CORS), but extensions can do it with this permission. Mirevo only requests the feed URLs you add and the services below. |

**Services Mirevo contacts:** your photo source ([Lorem Picsum](https://picsum.photos/) or the [Unsplash API](https://unsplash.com/developers)), [Open-Meteo](https://open-meteo.com/) (weather and town lookup), [BigDataCloud](https://www.bigdatacloud.com/) (turns your rounded coordinates into a town name, only when using your location), and the feeds you add.

## Development

Mirevo is plain HTML, CSS and JavaScript (ES modules), with no build step and no dependencies.

```
manifest.json      Extension config (Manifest V3)
newtab.html        The new tab page
background.js      Service worker: finishes the focus timer and sends notifications
icons/             Extension icons
css/newtab.css     All styles
js/main.js         Start-up and wiring: clock, greeting, focus, quote, search, news panel
js/photo.js        Background photo fetching, caching and prefetching
js/feeds.js        RSS/Atom fetching, parsing and the News panel
js/weather.js      Weather widget and forecast (Open-Meteo)
js/links.js        Quick links
js/todo.js         To-do list
js/timer.js        Focus timer UI
js/timer-core.js   Focus timer state logic (shared with background.js)
js/settings.js     Default settings and the Settings dialog
js/popover.js      Pop-up panel helper
js/sortable.js     Drag-to-reorder helper
js/quotes.js       The quote list (add your own here)
js/store.js        Storage wrapper (chrome.storage, or localStorage outside the extension)
js/dom.js          Small DOM helpers and icons
```

**Working on it:** edit the files, click reload on the Mirevo card in `chrome://extensions`, then open a new tab. To debug, right-click the page and choose **Inspect**.

**Previewing without installing:**

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765/newtab.html>. Most things work, but some need the installed extension: fetching feeds (see Privacy and permissions above), timer notifications, and Chrome's favicon cache. Settings are saved to `localStorage` in preview mode.

**Debugging the background worker:** in `chrome://extensions`, click **service worker** on Mirevo's card to open its console.

## Roadmap

- [x] Photo, clock, greeting, daily focus, quote, search
- [x] RSS/Atom news panel with feed management
- [x] Weather
- [x] To-do list
- [x] Quick links
- [x] Focus / pomodoro timer
- [ ] Notes, countdowns and world clocks
- [ ] Draggable, customisable layout
- [ ] "Unread only" news view
- [ ] Calendar
- [ ] Export / import settings

## Credits

- Photos by the photographers of [Unsplash](https://unsplash.com/), served through [Lorem Picsum](https://picsum.photos/) or the Unsplash API. Each photo is credited on the page.
- Weather data by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
- Weather icons adapted from [Feather Icons](https://feathericons.com/) (MIT).

## License

No license has been chosen yet, so all rights are reserved for now.
