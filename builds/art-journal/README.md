# Art journal

## What it is

A sketchbook for linocuts, lettering, drawings and watercolours. Turn the pages, tuck a scan under a ticket or tap the charms on the spine. The starting spreads use illustrative sample artwork. Your imports stay in your browser.

Inspired by [Nono’s Journal Book](https://x.com/nono_ai_archive/status/2130233422492901548).

## The one thing I learned

When a page turns, the scraps tucked into the cover have to stay put. Even a small shift makes the whole book look like it moved.

## How to run

Open index.html in a browser. Choose Stick to arrange scraps or Turn to flip pages. Use Gallery to import scans and save a backup. Keep the original files separately.

[Open the journal on GitHub Pages](https://tishsingh399.github.io/studio/builds/art-journal/)

### Private backups for the art books

Start with `npm start` and open http://127.0.0.1:5189/ in a browser. Keep using the same browser and address to access local saves. The standalone HTML still supports local saves and downloaded backups.

The optional GitHub service runs on loopback and uses the signed-in GitHub CLI and Git. Keep a dedicated clone of the private studio-art-private repository alongside the studio checkout, or set ART_REPO to its absolute path. Leave the clone on main with no unrelated changes. No GitHub token goes in the browser.

In Sketching, Lettering or Watercolour, open Decorate and use the page plus, paste an image, or drop a file. Choose Save to private GitHub to upload that book's processed images and layout. Book → Load from GitHub restores the latest saved copy. Save explicitly after edits. This is a snapshot, not a merge across devices. Files are browser-processed copies up to 2400px. Keep the original scans separately. Removing a scan locally does not erase the files or history in the private repository.
