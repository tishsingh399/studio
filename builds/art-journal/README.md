# Art journal

## What it is

A sketchbook for linocuts, lettering, drawings and watercolours. Turn the pages, tuck a scan under a ticket or tap the charms on the spine. The starting spreads use illustrative sample artwork. Your imports stay in your browser.

Inspired by [Nono’s Journal Book](https://x.com/nono_ai_archive/status/2130233422492901548).

## The one thing I learned

When a page turns, the scraps tucked into the cover have to stay put. Even a small shift makes the whole book look like it moved.

## How to run

Open index.html in a browser. Choose Stick to arrange scraps or Turn to flip pages. Use Gallery to import scans and save a backup. Keep the original files separately.

[Open the journal on GitHub Pages](https://tishsingh399.github.io/studio/builds/art-journal/)

### Scans and private backups

Start with `npm start` and open http://127.0.0.1:5189/ (or localhost:5189). Use the same address each time: the browser keeps your library per address.

**Adding scans.** In Sketching, Lettering or Watercolour, choose Decorate, then the page plus, + Add scans, a drop or ⌘V. JPEG, PNG, WebP, HEIC and multipage PDF all work. HEIC goes through macOS `sips` on the local server (Safari reads it directly), and each PDF page becomes its own scan at 300 dpi. If a file can't be read, the dialog stays open and names it.

**The library.** Every original is kept byte for byte in the browser (IndexedDB `tina-library`), with a 1800px preview for the page and a 360px thumbnail for the tray. Books store only a reference, so a scan can sit in several books and is stored once. Thumbnails load as they scroll into view.

**Saving.** Every change saves on this Mac at once; the dock says Saving…, Saved, or Not saved. When the private library is set up, the book backs itself up to GitHub 30 seconds after you stop editing, when you leave the book or switch windows, and when the Mac comes back online. The dock then reads Backed up with the time. Book → Back up now, Restore latest and Earlier versions (one per backup, from git history) are there too. Restores can be undone.

**Setting up the private library.** Clone `tishsingh399/studio-art-private` next to the studio checkout (or set `ART_REPO`), stay on main, and be signed in with the GitHub CLI. The server checks the repository is private before every backup. No token reaches the browser. Originals go to `scans/<sha256>.<ext>`, each book's layout to `<book>/book.json`. Removing a scan from a book does not erase it from the repository's history.

Download backup still saves a single file with previews inside, for opening on another computer without GitHub.

Tests: `node library-test.cjs` runs import, edit, reload, backup and restore against a throwaway local repository; add `--load 300` to time a large library.

### Textures

The desk is ambientCG Wood095 (CC0, ambientcg.com). The cutting mat (assets/cutting-mat.svg) and the leaf shade (assets/leaf-shadow.webp) are drawn in code. The stickers (assets/sticker-*) and extra covers (assets/cover-*) were cut from Higgsfield sheets, 0.75 credits each. Each book gets a few starter pages with empty frames and a sticker, added once, for your own scans.
- Desk objects (`assets/desk-*`), bookmark charms (`assets/charm-*`) and six more covers came from three more Higgsfield sheets (0.75 credits each), cut out in code.
