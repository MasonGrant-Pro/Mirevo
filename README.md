# Mirevo

**A calm, focused new tab for Chrome that distils your day into one place.**

Mirevo replaces Chrome's new tab page with a full-screen photo, the time, one thing to focus on today, your to-dos, a focus timer, the weather and the top stories from the sites you follow. No account, no subscription, no tracking. Everything is stored in your own browser.

![Mirevo's new tab page: a mountain photo with the time, world clocks, a greeting and today's focus](docs/screenshots/home.webp)

| News feeds | Notes, weather and to-dos |
|:---:|:---:|
| ![News menu open, listing feeds and the top stories from one of them](docs/screenshots/news.webp) | ![Notes, the 5-day forecast and a to-do list open around the clock](docs/screenshots/panels.webp) |

<p align="center"><img src="docs/screenshots/timer.webp" width="60%" alt="The focus timer counting down, with the time left shown at the top of the page"><br><sub>Focus timer. Screenshots show sample tasks, notes and stories. Photos from <a href="https://unsplash.com/">Unsplash</a>, credited in each shot.</sub></p>

---

## Features

- **Photo backdrop:** a full-screen photo that changes once a day (or with every tab), credited to the photographer. The next photo is downloaded in the background, so new tabs open instantly.
- **Clock and greeting:** "Good morning, Alex." 12- or 24-hour.
- **Daily focus:** write down the one thing that matters today, then tick it off. It resets every morning.
- **Focus timer:** Pomodoro-style focus and break sessions (25/5/15 minutes by default; every fourth break is a long one). The countdown shows at the top of the page and in the tab title, stays in step across all tabs, and sends a desktop notification when time's up, even if no Mirevo tab is open.
- **To-do list:** tasks split into tabs (Personal and Work to start with; add, rename, reorder or delete them, up to five). Each task has a high, medium or low priority. Click a task's name to edit it (pencil), move it to another tab, change its priority and see when it was added. Sort by priority or drag into your own order. Priorities can be switched off.
- **Notes:** plain-text notes that save as you type. Drag them into your own order and pin the important ones to the top. Resize the panel, or hide the note to leave just the list.
- **World clocks:** up to six cities in a row above the main clock, marked when it's already tomorrow or still yesterday there.
- **Weather:** current conditions in the corner, and a 5-day forecast with rain chance when you click. Click a day for the hour-by-hour view, with a link to the full forecast. Uses your location, or a town you choose.
- **Quick links:** a row of your favourite sites, with icons, across the top of the page. Up to eight; drag to reorder.
- **News:** hover the News Feeds button under the search box to list your feeds, then hover a feed for its top stories and when each was published. A side panel shows every feed at once. Works with any RSS or Atom feed. Add, rename, reorder or remove feeds in Settings. Results are cached and refresh every 20 minutes.
- **Quote of the day:** a short quote at the bottom of the page. Click it for another.
- **Search:** searches with your default search engine, in a new tab or the same one.
- **Sync:** sign in to Chrome with the same account on each computer, with sync on, and your settings, feeds, clocks, links, focus and tasks follow you. Notes stay on the computer you write them on.
- **Backup:** export everything to one file and import it on another computer, or add just its notes.
- **Help & FAQ:** a built-in guide, linked from the top of Settings.
- **Panels that stay put:** Notes, Weather and To-do are on/off buttons. What you leave open stays open in other tabs and new ones.
- **Links your way:** quick links, stories and searches open in a new tab, or the same one if you prefer.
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

**Updating from before 0.8.0:** export a backup first (**Settings → Backup**). Mirevo gets a new ID, so it starts empty until you import it.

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

Or start typing a town in **Settings → Weather** and pick it from the suggestions, and no location access is needed. Add a comma to narrow the matches, e.g. `Portland, Oregon`. You can also choose °C or °F there. Forecasts come from [Open-Meteo](https://open-meteo.com/), which is free and needs no key. They're cached for 30 minutes. The full-forecast link opens BBC Weather for UK towns picked from the suggestions, and [Yr](https://www.yr.no/) otherwise.

### To-do list

Chrome's storage limits allow about 500 tasks in total. If Chrome refuses a save, Mirevo tells you and puts the list back as it was. Click **Clear done** now and then to free up space.

### Quick links

Click **+** next to the search box and enter a website (e.g. `bbc.co.uk`). The name is optional. You can have up to eight links, and they run onto more lines if they need to. The first 15 characters of each name are shown; hover for the full name and address. Hover a link to remove it, or drag links to reorder them. Icons come from Chrome's own favicon cache, so a site you've never visited may show a plain icon until you've been there.

### Focus timer

Click the stopwatch in the bottom-right corner. Choose **Focus**, **Short break** or **Long break**, then **Start**. You can look at the other modes while a timer is active; it's only replaced if you start another. You can change the lengths in **Settings → Focus timer**.

When a session ends you'll hear a chime (in the tab you're looking at) and get a desktop notification. Click the notification to open a new tab. If notifications don't appear on a Mac, allow them for Google Chrome in **System Settings → Notifications**.

### World clocks

In **Settings → World clocks**, start typing a city and pick it from the list. Clocks can be renamed, reordered and removed. Daylight saving is handled automatically.

### Notes

Click **Notes** in the top-left corner, under News Feeds. Drag notes in the list to reorder them. Click the pin beside a note's title to keep it at the top of the list; pinned notes can be reordered among themselves. Click the note that's showing to hide it and leave just the list. Drag the bottom, right edge or corner to resize the panel, or the line between the list and the note. Notes stay on the computer you write them on. Use a backup to copy them to another.

### Sync

Chrome does the syncing, through your own Google account; Mirevo has no server. On each computer, install Mirevo 0.8.0 or later and sign in to Chrome with the same account, with sync turned on for extensions. A change can take a little while to arrive.

| Syncs | Stays on each computer |
|---|---|
| Settings, including feeds and clocks | Notes, with their order and pins |
| Quick links | Which panels are open, and the size of Notes |
| Tasks and tabs | The running focus timer |
| Daily focus | Cached photos, weather and news |

If you use an Unsplash key, it's saved with your settings, so it syncs too.

To take Mirevo off one computer but keep it on others, turn it off there rather than removing it: removing it may clear the synced data everywhere.

### Backup

Sync isn't a backup: a change or deletion on one computer reaches the others. Export now and then, and use a backup to move your notes.

**Settings → Backup → Export** saves your settings, feeds, clocks, links, focus, tasks and notes (with their order and pins) to one JSON file. Your Unsplash key is left out. The file isn't encrypted, so keep it private.

**Import…** checks the file and shows what's in it, then either replaces everything in Mirevo or just adds its notes to the ones you have. Where Chrome is syncing Mirevo, replacing everything replaces it on your other computers too (except notes). If something goes wrong, your current data is put back.

### News feeds

Paste any RSS or Atom feed URL into **Settings → News Feeds**. Mirevo checks the feed before adding it and uses the feed's own title, which you can rename.

The starter feeds' sites (BBC, Hacker News and The Register) work straight away. For any other site, Chrome asks your permission the first time. A feed that arrives by sync or from a backup shows an **Allow** button until you give it on that computer.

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

## FAQ

The full guide is built in: **Settings → Help & FAQ** ([help.html](help.html)).

### What's the bar across the bottom with "Mirevo" and "Customise Chrome"?

That's Chrome's own footer. Chrome adds it to any new tab page that comes from an extension, and Mirevo can't change it. To remove it, right-click the bar and choose **Hide footer on New Tab page**.

## Privacy and permissions

Mirevo has no server, no analytics and no account. It only talks to the services listed below, and only for the features you have switched on. The full [privacy policy](PRIVACY.md) has the details.

| Permission | Why it's needed |
|---|---|
| `storage` | Saves your settings, focus, to-dos and links (in Chrome's sync storage area), plus notes, cached photos, feeds, weather and timer state (local storage). |
| `unlimitedStorage` | Room to cache today's and tomorrow's photo without hitting Chrome's 10 MB local limit. |
| `search` | Sends search box queries to *your* default search engine. |
| `geolocation` | Finds your location for the weather, only if you haven't typed a town. Coordinates are rounded to about 1 km before use. |
| `favicon` | Shows site icons for your quick links from Chrome's own icon cache, so no third-party icon service is used. |
| `alarms`, `notifications` | Lets the focus timer finish and notify you even when no Mirevo tab is open. |
| Access to `feeds.bbci.co.uk`, `news.ycombinator.com`, `www.theregister.com` and `api.theregister.com` | Lets Mirevo read the starter feeds. |
| Access to other sites (optional) | Asked for one site at a time, when you add a feed from it. Normal web pages are blocked from reading other sites (CORS), so an extension needs this. Removing the feed gives it up. |

**Services Mirevo contacts:** your photo source ([Lorem Picsum](https://picsum.photos/) or the [Unsplash API](https://unsplash.com/developers)), [Open-Meteo](https://open-meteo.com/) (weather and town lookup), [BigDataCloud](https://www.bigdatacloud.com/) (turns your rounded coordinates into a town name, only when using your location), and the feeds you add.

## Development

Mirevo is plain HTML, CSS and JavaScript (ES modules), with no build step (apart from zipping it for the store) and no dependencies.

```
manifest.json      Extension config (Manifest V3)
newtab.html        The new tab page
background.js      Service worker: finishes the focus timer and sends notifications
icons/             Extension icons
docs/screenshots/  Images for this README
css/newtab.css     All styles
js/main.js         Start-up and wiring: clock, greeting, focus, quote, search, news panel
js/photo.js        Background photo fetching, caching and prefetching
js/feeds.js        RSS/Atom fetching, parsing, caching and the side panel
js/feed-access.js  Permission to read feeds' sites
js/newsmenu.js     News hover menu under the search box
js/weather.js      Weather widget, 5-day and hourly forecast (Open-Meteo)
js/places.js       Town lookup and suggestions
help.html          Help & FAQ page (css/help.css)
js/clocks.js       World clocks
js/notes.js        Notes
js/backup.js       Export, import and checking of backup files
js/links.js        Quick links
js/todo.js         To-do list: tabs, priorities and storage
js/timer.js        Focus timer UI
js/timer-core.js   Focus timer state logic (shared with background.js)
js/settings.js     Default settings and the Settings dialog
js/panels.js       On/off panels: saved state and layout
js/popover.js      Short-lived pop-up helper
js/sortable.js     Drag-to-reorder helper
js/quotes.js       The quote list (add your own here)
js/store.js        Storage wrapper (chrome.storage, or localStorage outside the extension)
js/dom.js          Small DOM helpers and icons
scripts/package.sh Builds the Chrome Web Store zip
store/             Chrome Web Store text and images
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
- [x] Notes and world clocks
- [x] Export / import settings
- [x] Help / FAQ page
- [ ] Countdowns
- [ ] Draggable, customisable layout
- [ ] "Unread only" news view
- [ ] Calendar

## Version history

The version you're running is shown at the top of Settings.

### 0.9.0 (2 December 2026)

- Mirevo no longer asks for access to every site. Feeds from sites other than the starter feeds' ask for permission when you add them.
- New installs start with BBC News, Hacker News and The Register. Your own feeds aren't changed.
- A privacy policy, new screenshots, and files for the Chrome Web Store.

### 0.8.0 (1 December 2026)

- Mirevo has a fixed ID, so moving or renaming its folder no longer loses your data. **Export a backup before updating**, because the new ID starts empty until you import it.
- Import can add just a backup's notes.

### 0.7.0 (1 December 2026)

- Click the note that's showing to hide it and leave just the list.
- Notes reopens as you left it, including in new tabs.
- Drag the edges of Notes to resize it, and the line between the list and the note.
- Notes makes room when To-do or Weather opens.
- Hover a note in the list for its full title.

### 0.6.0 (1 December 2026)

- Drag notes into your own order. Editing a note no longer moves it.
- Pin notes to the top of the list.
- A note's title stands out as a heading.
- Backups include the order and pins.

### 0.5.0 (1 December 2026)

- Quick links run across the top of the page, beside the search box, onto more than one line if needed.
- Up to eight quick links, showing the first 15 characters of each name. Hover for the full name.
- The focus timer's countdown sits below the links.
- Looking at another timer mode no longer stops the one that's running.
- The focus timer panel is see-through and centred on its icon, and the News Feeds pop-outs have the same frosted look.
- The version number is shown in Settings.

### 0.4.1 (1 December 2026)

- Searches follow the "open in a new tab" setting, like links and stories.
- A task's delete button is hidden while you edit its name.
- The news panel starts closed on a new install.

### 0.4.0 (30 November 2026)

- World clocks.
- Notes.
- Export and import.
- Help & FAQ page.
- Notes, Weather and To-do stay open in other tabs and new ones.
- Links and stories open in a new tab, with a setting for the same tab.

### 0.3.0 (30 November 2026)

- Weather: town suggestions and the hour-by-hour view.
- To-do list: tabs, priorities, details and sorting.
- News Feeds menu under the search box.

### 0.2.0 (29 November 2026)

- Weather, to-do list, quick links and focus timer.

### 0.1.0 (29 November 2026)

- First version: photo, clock, greeting, daily focus, quote, search and news feeds.

## Credits

- Photos by the photographers of [Unsplash](https://unsplash.com/), served through [Lorem Picsum](https://picsum.photos/) or the Unsplash API. Each photo is credited on the page.
- Weather data by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
- Weather icons adapted from [Feather Icons](https://feathericons.com/) (MIT).

## License

No license has been chosen yet, so all rights are reserved for now.
