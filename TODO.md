# To do

## Correct what the docs say about syncing

Do this before making the repo public.

**Problem:** the docs say data follows your Chrome profile between computers. With a "Load unpacked" install it probably doesn't: Chrome stores synced data under the extension's ID, and without a fixed ID that comes from the folder path, so copies in different folders keep separate data. (Not tested across two computers.)

**Places to fix:**

- [ ] `README.md`, Features: "Settings sync: your name, focus, to-dos, links and settings follow your Chrome profile across machines."
- [ ] `README.md`, To-do list: "Tasks sync through your Chrome profile..." (the limit of about 500 tasks still applies)
- [ ] `README.md`, Notes: "don't sync" implies everything else does
- [ ] `README.md`, permissions table: the `storage` row
- [ ] `help.html`, FAQ: "Does Mirevo sync between my computers?"

**Decide first**, because it changes the wording:

- [ ] Either add a fixed ID (a `key` in `manifest.json`), test syncing on two computers, then describe what works. Export a backup first: the new ID makes Mirevo start empty until you import it.
- [ ] Or leave the ID alone and say each computer keeps its own data, with Export and Import to copy it across.
