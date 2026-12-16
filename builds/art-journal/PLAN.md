# Art journal · next experiments

## 1. Put the flip to a fair test

Use Paper test to compare [StPageFlip](https://github.com/Nodlik/StPageFlip) with Turn. The comparison uses four sample spreads in an isolated frame and loads page-flip 2.0.7 from jsDelivr on request. The editor keeps its own renderer. No imported scans are sent into the comparison.

Try a half turn, let go, flick quickly, then reverse direction. Check that the spine stays put and no paper outside the book jumps. Test a phone and trackpad before picking one renderer. Keep the clasp and charms attached to the cover.

## 2. Make the materials behave differently

Place the same sticker over a dark print and bare paper. Keep its colour and white edge the same. Offer translucent washi as an explicit material choice. Let a long press lift one corner to reveal whatever sits underneath. Provide a tap alternative for every drag.

## 3. Make the art the interaction

* Pull a print. Pair a photo of a carved block with a real scan. Lift a corner to peel the first impression away, then compare the next pull. Preserve both originals.
* Use a charm as a bookmark. Drop a tiny brayer on the linocut spread or a nib on the lettering spread. Tap it later from the closed cover to return.
* Add a tracing leaf. Pin a pencil sketch over a finished painting and slide it away to see how the composition changed.
* Put a date on the back. Flip a scan to read a handwritten note or hear a short studio recording. Keep private notes out of shared exports.

## 4. Protect the archive

Add an original-resolution export, a backup reminder, and a read-only edition. Check a round trip in a second browser before trusting the book with the only copy of a scan.

## Development

Run npm install, npm run build and npm start in this folder. The standalone index.html contains the sample asset map. The build reads that map back before bundling the source, so keep index.html in the checkout. Run node stick-test.cjs, node motion-test.cjs and node books-test.cjs for isolated tests. Install Playwright Chromium for npm test.
