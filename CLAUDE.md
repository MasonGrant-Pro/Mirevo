# Mirevo: working notes for Claude

A new tab page for Chrome, live on the Chrome Web Store. Plain HTML, CSS and JavaScript modules: no build step, no dependencies. Keep it that way.
`README.md` has the file map and features. `TODO.md` has the release checklist and what's next.

## Where to work

- This folder (`Mirevo-dev`, branch `dev`) is for changes.
- `../Mirevo-live` (branch `main`) is the copy Mason uses every day. Never edit it.
- The GitHub repo is public. Nothing private goes in files, commits or screenshots.

## Check every change before saying it's done

1. Run `node --test` from this folder. Every test must pass. For a bug fix, add a test that fails without the fix.
2. If users could see or feel the change, try it in the browser:
   - Run `python3 -m http.server 8765 --bind 127.0.0.1` here in the background and open http://localhost:8765/newtab.html. Stop it afterwards.
   - Use the changed feature with real clicks and typing, then reload and check it was saved.
   - Check the console for new errors.
3. Show the proof: the test totals and a screenshot of the changed part. Say what you did not check.

The tests cover saved tasks and backups only, and draw nothing.
The preview isn't the installed extension: it saves to `localStorage`, can't fetch feeds, and has no sync, permission prompts or timer notifications. If a change touches those, ask Mason to try it in a separate Chrome profile.

## Ask first

- Committing, pushing, merging to `main`, tagging, or anything on the Web Store.
- New permissions or a new outside service. Both also need `PRIVACY.md`, the README and `store/LISTING.md` updated.

## Easy to break

- **People's data:** never rename or reshape what's saved (`settings`, `focus`, `links`, `todoLists`, `todo:<id>`, `note:<id>`, `noteOrder`) without bringing old data over. Backups from older versions must still import.
- **Sync limits:** Chrome allows 8 KB an item, 100 KB and 512 items in total. That's why each task is its own item, and notes stay local.
- **The `key` in `manifest.json`:** it fixes the extension's ID. Changing it makes everyone start empty.
- **New top-level files the extension needs:** add them to the `cp` line in `scripts/package.sh`, or they won't reach the store.
- **The Unsplash key** must never go into a backup file.
