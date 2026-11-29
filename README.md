# Daybreak New Tab

A personal replacement for Momentum. It replaces Chrome's new tab page with:

- a full-screen photo (new each day, or with every new tab), with photographer credit
- a clock and a "Good morning, Tom." greeting
- a daily focus you can tick off
- a quote of the day (click it for another)
- a search box (uses your default search engine)
- a **News** panel that shows the top stories from your RSS/Atom feeds

## Install it in Chrome (Mac or Windows, same steps)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top-right switch).
3. Click **Load unpacked** and select this folder (`Momentum Replica`).
4. Open a new tab. If Chrome asks whether to keep the change to your new tab page, click **Keep it**.
5. Disable Momentum on the same page so they don't fight over the new tab.

After editing any file, open `chrome://extensions` and click the reload icon on the card, then open a fresh tab.

## Settings

Click the gear icon (bottom right). Settings, your name and your focus are saved in Chrome sync storage, so they follow your Chrome profile. Photos and feed results are cached locally.

- **Photos:** Picsum works with no setup. For topics you choose (e.g. "mountains, coast"), pick Unsplash and paste a free Access Key from <https://unsplash.com/developers> (New Application). The free tier allows 50 requests an hour, which is plenty.
- **Feeds:** paste any RSS or Atom feed URL. Feeds refresh every 20 minutes, or press the refresh icon in the News panel.

Some feed URLs to try:

| Feed | URL |
|---|---|
| Brighton & Hove Albion (BBC) | `https://feeds.bbci.co.uk/sport/football/teams/brighton-and-hove-albion/rss.xml` |
| Hacker News front page | `https://news.ycombinator.com/rss` |
| Hacker News, 100+ points only | `https://hnrss.org/frontpage?points=100` |
| Monevator | `https://monevator.com/feed/` |
| BBC News | `https://feeds.bbci.co.uk/news/rss.xml` |
| BBC Business | `https://feeds.bbci.co.uk/news/business/rss.xml` |
| MarketWatch top stories | `https://feeds.content.dowjones.io/public/rss/mw_topstories` |
| The Register | `https://www.theregister.com/headlines.atom` |
| Ars Technica | `https://feeds.arstechnica.com/arstechnica/index` |

## Project layout

```
manifest.json      Chrome extension config (Manifest V3)
newtab.html        the page
css/newtab.css     styles
js/main.js         wires everything together (clock, greeting, focus, quote, search)
js/photo.js        background photo fetching and caching
js/feeds.js        RSS/Atom fetching, parsing and the News panel
js/settings.js     defaults and the settings dialog
js/quotes.js       quote list (add your own)
js/store.js        storage wrapper (chrome.storage, or localStorage outside the extension)
```

## Previewing without installing

`python3 -m http.server 8765` in this folder, then open <http://localhost:8765/newtab.html>. Everything works except the feeds: an ordinary web page isn't allowed to read other sites (CORS), but the installed extension is.

## Roadmap

- **Phase 3:** weather, to-do list, quick links, pomodoro/focus timer
- **Phase 4:** draggable layout, notes, countdowns, world clocks, unread-only news, calendar
