# Chrome Web Store listing

Text and images to paste into the Developer Dashboard. Nothing in this folder goes into the package.
The name, version and short summary come from `manifest.json`.

## Store listing tab

**Description**

Mirevo replaces Chrome's new tab page with a calm, full-screen dashboard for your day.

• A beautiful photo backdrop, new each day or with every tab
• Clock, greeting and world clocks
• One daily focus: the thing that matters most today
• To-do list with tabs, priorities and drag-to-reorder
• Notes that save as you type, with pins
• Focus timer with breaks, and a notification when time's up
• Weather now, over five days and hour by hour
• News from any RSS or Atom feed you choose
• Quick links, and search with your own default search engine
• Back up to a file, and sync through your own Chrome account

Private by design. No account, no ads, no analytics and no Mirevo server. What you write stays in your own Chrome storage. Hide anything you don't need in Settings.

Weather data by Open-Meteo. Photos from Unsplash photographers, credited on the page. Feeds outside the starter set ask for your permission when you add them.

**Category:** Tools (or the closest offered)
**Language:** English (United Kingdom), or English
**Store icon:** `store-icon-128.png`
**Screenshots (in order):** `screenshot-1-home.jpg`, `screenshot-2-panels.jpg`, `screenshot-3-news.jpg`, `screenshot-4-timer.jpg`
**Small promo tile:** `promo-440x280.jpg`
**Homepage URL:** https://github.com/MasonGrant-Pro/Mirevo
**Support URL:** https://github.com/MasonGrant-Pro/Mirevo/issues
**Mature content:** No

## Privacy tab

**Single purpose**

Replaces Chrome's new tab page with a personal dashboard showing the time, a daily focus, tasks, notes, weather and the user's chosen news feeds.

**Permission justifications**

| Permission | Justification |
|---|---|
| storage | Saves the user's settings, tasks, links, focus and notes in their own Chrome storage. |
| unlimitedStorage | Caches full-resolution background photos so a new tab opens instantly. Two photos can exceed the default local storage limit. |
| search | Sends searches from the page's search box to the user's own default search engine. |
| geolocation | Shows local weather when the user hasn't chosen a town. Coordinates are rounded to about 1 km. |
| favicon | Shows site icons beside the user's quick links, from Chrome's own cache. |
| alarms | Finishes the focus timer on time when no Mirevo tab is open. |
| notifications | Tells the user when a focus session or break ends. |
| Host permissions | The four required hosts are the sites of the three starter news feeds (BBC News, Hacker News, The Register, which redirects to api.theregister.com). They're read only to fetch the RSS or Atom feeds. The optional `*://*/*` is never granted at install: when the user adds a feed from another site, Mirevo requests that one site, because users can add a feed from any site. No content scripts; pages the user visits are never read. |

**Remote code:** No, I am not using remote code. All code is in the package; only images and data (JSON, RSS and Atom) are fetched.

**Data usage:** tick

- Location: rounded coordinates or a town go to the weather and town-name services.
- Authentication information: only because a user may enter their own Unsplash access key, which is sent to Unsplash.

Leave the rest unticked: tasks, notes, name and links are kept in the user's own Chrome storage and never sent to the developer. Read the dashboard's definitions before certifying; the declaration is yours. Then tick all three certifications.

**Privacy policy URL:** https://github.com/MasonGrant-Pro/Mirevo/blob/main/PRIVACY.md
