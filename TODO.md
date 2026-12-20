# To do

## How changes are released

- `main` is the public, working copy. `dev` is where new work happens.
- On this Mac, `Mirevo-live` stays on `main` (the copy used every day) and `Mirevo-dev` is on `dev`.

Releases are small: one group below at a time, in order. Build it, test it, merge it and tag it before starting the next.

Before merging `dev` into `main`:

- [ ] All automated checks pass in a fresh Chrome profile
- [ ] Existing data still loads: update a profile that has notes, tasks and settings from the current `main`
- [ ] Export and Import still work, including a backup made by the current `main`
- [ ] Tried by hand in a separate Chrome profile
- [ ] README and Help match the new behaviour, the version number in `manifest.json` is raised, and the README's version history lists what changed

Then merge, tag the release (e.g. `v0.5.0`) so there's a version to go back to. The other laptops can wait until the last release.

## Release 1: quick fixes (0.4.1) - small, low risk

- [x] **No delete x while editing a task:** hide the x while a task's name is being edited, because it looks like it closes the edit box but deletes the task. It still shows on hover the rest of the time, and can't be reached by keyboard mid-edit.
- [x] **Searches follow the links setting:** when Settings is set to open links in a new tab, searches from the search box open in one too. Otherwise they stay in the same tab.
- [x] Update the setting's label, README and Help to mention searches.

Released 1 December 2026.

**Test:** edit a task with Enter, Escape, clicking away and clicking where the x was. Search with the setting both ways.

## Release 2: top bar (0.5.0) - medium, layout only

- [x] **Links across the top:** use the full width between the search box and the weather.
  - Cause: the top bar is three columns (`1fr auto 1fr`), so the links only get about half the page, even with no timer running.
  - Links always stay beside the search box, never under it. If they don't fit, they span more than one line.
  - News Feeds and Notes don't move when they do: they stay directly under the search box.
  - Clicking the search box widens it (200 to 380px), so the links reflow beside it. If that looks jumpy, widen it less.
- [x] **Link limits:** up to 8 links, showing the first 15 characters of each name. Hover for the full name.
  - The + button is hidden at 8.
  - Nothing already saved is lost: longer names are shortened on screen only, and extra links are kept. The same goes for imported backups.
- [x] **Version in Settings:** head it "Mirevo Settings" and show the running version at the top of Settings.
- [x] **Timer countdown below the links:** centred on the page, and clear of the links, world clocks and open panels.
- [x] **Keep the running timer:** picking another mode only looks at it. The active timer carries on until it's paused, reset or another is started.
- [x] **Timer panel:** see-through background, centred on the timer icon.
- [x] **News Feeds pop-outs:** the same frosted look as the timer. The news side panel stays as it is.

Released 1 December 2026.

**Test:** 0, 1, 5, 8 and more than 8 links, long names, search box focused, timer on and off, wide to narrow windows, news panel open, dragging links across two lines, Notes and Weather still opening in the right place.

## Release 3: notes list (0.6.0) - medium to large, changes saved data

- [x] **Reorder:** drag and drop notes in the left-hand list.
  - The list is currently sorted by last edited. In your own order, editing a note doesn't move it. Existing notes start in the order they're in now.
  - New notes go at the top, under any pinned ones.
- [x] **Pin:** a pin button at the right-hand end of the note's header line pins it to the top of the list.
  - Several notes can be pinned, and pinned notes can be reordered among themselves.
  - Pinned notes show a small pin in the list.
- [x] **Title as a heading:** the title line in the note is larger and bold. Notes are saved as before.
- [x] Keep the order and pins apart from the notes' text, so going back to an older version still shows every note.
- [x] Reorders and pins reach other open tabs, without disturbing a note being typed.
- [x] Backups include the order and pins. Older backups still import.

Released 1 December 2026.

**Test:** existing notes after updating, reorder and pin with several tabs open, typing while another tab reorders, delete a pinned note, new and old backups, going back to the previous release.

## Release 4: notes window (0.7.0) - large, layout

- [x] **Hide the note body:** clicking the selected note in the list hides the body and leaves just the list. Clicking any note shows its body again.
- [x] **Remember it:** the Notes button still shows and hides the whole widget. It reopens as it was left: list only, or list and the selected note. Also in new tabs.
- [x] **Resize:** drag the bottom edge to change the height, the right edge to change the width, or the corner for both.
  - The size is remembered, including in new tabs. With the body hidden, the widget narrows to the list; showing the body brings the width back.
  - It can't go smaller than is usable. It may cover the clock, but never another open panel.
  - Height: down to the bottom of the screen at most.
  - Width: up to the To-do or Weather panel, whichever comes further left, with a gap. With neither open, up to about the timer button.
- [x] **Divider:** drag the line between the list and the note to change how wide each is. It's remembered, and neither side gets too small to use.
- [x] **Full title on hover:** hovering a note in the list shows its full title in a tooltip.
- [x] **Make room:** opening To-do or Weather narrows Notes to leave a gap. Closing them gives back the width you chose. (In a window too narrow for both, they may overlap as now.)

Released 1 December 2026.

**Test:** hide and show with unsaved typing, delete the selected note, reopen in new tabs, resize then use a smaller window, all panels open together, news panel open, short and narrow windows.

## Release 5: fixed ID and folder rename (0.8.0) - small code, highest risk

Order matters: the live folder must not change until its backup is exported, because the new ID starts empty.

- [x] Add a fixed ID (a `key` in `manifest.json`), so the ID no longer depends on the folder. The private key is kept out of the repo.
- [x] Import can add just a backup's notes, so bringing over a second computer's notes doesn't replace synced tasks and settings.
- [x] Automated checks: same ID from two folders, data survives a folder change, a 0.7.0 backup restores everything, going back to 0.7.0 brings back its old data.
- [x] Export a backup from the live copy on every computer, and check each file.
- [x] Choose which computer's tasks, links and settings to keep, because sync may make them the same everywhere.
- [x] Merge into `main`, reload on the main computer and import its backup with Replace everything.
- [x] Update and import on the other laptop (a separate Google account, so it used Replace everything).
- [x] Test syncing on two computers, then update the README and Help.
  - [x] A second computer signed in to the same account picked up the first one's settings without an import.
  - [x] A change on either computer reaches the other.
- [x] Rename the live folder to `Mirevo-live`, run `git worktree repair`, and load it in Chrome again.

**Test:** keep the backup files and the old version until everything is confirmed.

## Release 6: Chrome Web Store (0.9.0) - medium, permissions

- [x] **Site access:** ask for one site at a time when a feed is added, instead of every site at install.
  - Feeds that arrive by sync or a backup show an Allow button. One click covers all that are waiting.
  - Removing a feed gives up its site, unless another feed uses it.
- [x] **Starter feeds:** BBC News, Hacker News and The Register. Saved feeds don't change.
- [x] Privacy policy, store text and images, new README screenshots.
- [x] `scripts/package.sh` builds the store zip.
- [ ] Try it by hand in a separate Chrome profile: add a feed and allow it (prompt seen), add one and decline, remove one.
- [x] Merge into `main`, so the privacy policy's link works, then tag `v0.9.0`.
- [x] First upload, checking the item keeps the ID `oipbimdacbacjmgcjilaanoeaafpklco`.
- [x] Submit for review (2 December 2026).
- [x] Approved and published (3 December 2026): https://chromewebstore.google.com/detail/mirevo/oipbimdacbacjmgcjilaanoeaafpklco
- [x] Made public (December 2026).
- [ ] Once published: move each computer to the store version, exporting a backup first.

**Test:** fresh install, update from 0.8.0, a 0.8.0 backup, allow and decline, feeds from sync, remove a feed.

## Ideas: getting first users (from saved reels, 19 December 2026)

Creators' advice, not tested.

- [ ] List Mirevo on AlternativeTo and SaaSHub as an alternative to the new tab pages people already know. Free, and AI search tools are said to read these pages. [reel](https://www.instagram.com/reel/DdO-45MxCY_/)
- [ ] Find people with the problem and ask them one by one to try it. Watch what confuses them, then ask where they'd tell a friend about it. [reel](https://www.instagram.com/reel/DekwR25lJgt/)
- [ ] Post where people already look, such as Hacker News, rather than relying on a launch day. [reel](https://www.instagram.com/reel/DgYG72Mg9BF/)
- [ ] Talk to likely users before building the next feature, not friends and family. [reel](https://www.instagram.com/reel/Df0yP8wA-Bu/)
- [ ] Keep to one problem, and cut features that don't serve it. [reel](https://www.instagram.com/reel/DfzT3IzBj3L/) A narrow audience is easier to keep than everyone. [reel](https://www.instagram.com/reel/Dfw7Pwap9_f/)
- [ ] For store screenshots and first-run, look at proven screens on sites like Mobbin. Borrow the structure, not the design. [reel](https://www.instagram.com/reel/Dc2UeNSg-Lo/)
