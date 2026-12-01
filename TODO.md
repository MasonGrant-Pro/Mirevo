# To do

## How changes are released

- `main` is the public, working copy. `dev` is where new work happens.
- On this Mac, `Momentum Replica` stays on `main` (the copy used every day) and `Mirevo-dev` is on `dev`.

Before merging `dev` into `main`:

- [ ] All automated checks pass in a fresh Chrome profile
- [ ] Existing data still loads: update a profile that has notes, tasks and settings from the current `main`
- [ ] Export and Import still work, including a backup made by the current `main`
- [ ] Tried by hand in a separate Chrome profile
- [ ] README and Help match the new behaviour, and the version number in `manifest.json` is raised

Then merge, tag the release (e.g. `v0.5.0`) so there's a version to go back to, and update the other laptops.

## Feedback from daily use

### Notes (added 1 Dec 2026)

- [ ] **Reorder:** drag and drop notes in the left-hand list.
  - The list is currently sorted by last edited. Once it's in your own order, editing a note shouldn't move it.
  - New notes go at the top, under any pinned ones.
- [ ] **Pin:** a pin button at the right-hand end of the note's header line pins it to the top of the list.
  - Several notes can be pinned, and pinned notes can be reordered among themselves.
  - Pinned notes show a small pin in the list.
- [ ] **Hide the note body:** clicking the selected note in the list hides the body and leaves just the list. Clicking any note shows its body again.
- [ ] **Remember it:** the Notes button still shows and hides the whole widget. It reopens as it was left: list only, or list and the selected note. Also in new tabs.
- [ ] **Resize:** drag the bottom edge of the Notes widget to change its height, the right edge to change its width, or the corner for both.
  - The size is remembered, including in new tabs. With the body hidden, the widget narrows to the list; showing the body brings the width back.
  - It can't go off the screen, or smaller than is usable.
- [ ] While building:
  - Backups must include the order and pins. Import currently keeps only each note's text and dates.
  - Order and pin changes must reach other open tabs. Currently a change is ignored unless the note's edited time is newer.
  - Open Notes panels must still keep clear of the others when the width changes.

### To-do list (added 1 Dec 2026)

- [ ] **No delete x while editing:** hide the x on a task while its name is being edited, because it looks like it closes the edit box but deletes the task. It still shows on hover the rest of the time.

### Search box (added 1 Dec 2026)

- [ ] **Open searches in a new tab:** when Settings is set to open links in a new tab, searches from the search box should too. Otherwise they stay in the same tab.
- [ ] Update the setting's label, README and Help to mention searches.

### Quick links and timer (added 1 Dec 2026)

- [ ] **Links across the top:** let the links use the full width between the search box and the weather.
  - Cause: the top bar is three columns (`1fr auto 1fr`), so the links only get about half the page, even with no timer running. When they don't fit, the whole group drops below the search box.
  - Links always stay beside the search box, never under it. If they don't fit, they span more than one line.
  - Clicking the search box makes it wider (200 to 380px), so the links must reflow smoothly beside it.
  - The timer, world clocks and panels must allow for more than one line of links.
  - Check with long link names, 10 links, narrow windows and the news panel open.
- [ ] **Link limits:** up to 10 links, with names up to 20 characters.
  - The + button is hidden or says why at 10.
  - Nothing already saved is lost: longer names are shortened on screen only, and extra links are kept. The same goes for imported backups.
  - Names made from the website address follow the limit too.
- [ ] **Timer countdown below the links:** still centred on the page, and clear of the links, world clocks and open panels.

## End of the session: fixed ID and folder rename

Do these together, after the feedback above is merged and tested, so there's only one export and import.

- [ ] Export a backup from the live copy. The new ID makes Mirevo start empty until it's imported.
- [ ] Add a fixed ID (a `key` in `manifest.json`), so the ID no longer depends on the folder. Keep the private key out of the repo.
- [ ] Test on `dev`, then merge.
- [ ] Rename the `Momentum Replica` folder to `Mirevo-live`, run `git worktree repair`, load it in Chrome again and import the backup.
- [ ] Export, update and import on each other laptop.
- [ ] Test syncing on two computers, then update the README and Help.
