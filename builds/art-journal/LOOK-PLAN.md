# Art journal · look plan

Written 15 Dec 2026, after the shelf update. Screenshots are in `look/`, taken at 1300 × 850 in the built-in browser.

## What it is going for

From `README.md`, `PLAN.md`, `SHELF-PLAN.md` and the build itself:

- **A real object, not an app.** It is a little pink book you keep your linocuts, lettering, drawings and watercolours in. You tap the charms just to watch them swing. The README's lesson is that the scraps tucked into the cover have to stay put, or the whole book stops feeling real.
- **A warm, lived-in room.** The shelf has one oak board in warm light from the upper left. Your books stand among decorative ones, a vase, a small stack and a cat. Each of your books has a ribbon hanging over the edge.
- **Opening it should feel like a small ceremony.** You take a book down, it turns to face you, the clasp lets go and the cover swings open. The pages fold from the corner like paper, and heavier art paper turns a little slower.
- **The art is the point.** Scans sit on mats with captions. Tools stay out of the way until you ask for them.

In one line: **a quiet, sunlit corner of your studio where your work lives in books you'd want to pick up.**

## What looks off now

| # | What | Evidence |
|---|---|---|
| 1 | **Two different worlds.** The shelf sits on a warm plaster wall, but the journal opens onto plain white. Going from shelf to book feels like changing websites. | `look/01-shelf.jpg`, `look/02-cover.jpg` |
| 2 | **The shelf is thinner than the approved mockup.** The vase, cat, small stack, face-out book, leaning book, "+" slot and Customise button are all missing. The board is a flat brown bar. The shelf takes up about a third of the screen and floats in empty wall. | `look/01-shelf.jpg` vs `look/08-shelf-mockup.jpg` |
| 3 | **The journal spine is hard to read.** "JOURNAL" is set in white over the busy pink fur. All four ribbons are the same pink. | `look/01-shelf.jpg` |
| 4 | **The glow on the wall shows an edge.** The light patch at the upper left has a visible soft-edged shape instead of falling off smoothly. | `look/01-shelf.jpg` (top left) |
| 5 | **The top-left corner is crowded.** "Close book" and the "‹ Shelf" pill stack on top of each other. The pill is in a system sans while the title is in Times. | `look/03-open.jpg` |
| 6 | **The controls look like a debug bar.** "turn · stick · orbit · paper test · − · + · front" is a line of plain text under the book. `SHELF-PLAN.md` already drops orbit and paper test. | `look/03-open.jpg` |
| 7 | **The tool panel is far from the item.** The Scrap panel is fixed at the far left of the screen, away from the sticker being edited. | `look/05-sticker-editor.jpg` |
| 8 | **The art books don't feel like books yet.** There is no cover, clasp or opening. Pages swap instantly with no fold. Empty pages show dashed boxes. The cloth binding is a flat colour. | `look/06-art-book.jpg`, `look/07-art-book-decorate.jpg` |
| 9 | **The type is all fallbacks.** It uses Times New Roman, the system sans and Bradley Hand, with no type that is chosen on purpose. | `style.css`, `books.css` |
| 10 | **The light does not agree.** The shelf casts its shadow down and to the right. The journal's shadows are soft and come from no particular direction. The art book's shadow points down and to the right again. | `look/01`, `look/03`, `look/06` |

What already works and stays as it is: the cover photo, the clasp, the charms, the tucked inserts, the sticker editor, and the new diagonal fold (`look/04-turn.jpg`).

## Built 16 Dec: items 1–3

- **One warm room.** The shelf now hangs on the plaster wall, and open books lie on the linen desk. The same window light falls on both. See `look/09-shelf-new.jpg` and `look/10-journal-on-desk.jpg`.
- **Shelf.** It has the oak board, the vase, cat and book stack, a face-out book of prints, a leaning book, cloth spines and varied heights. Tapping a book slides it out, turns it to face you and brings it to the centre while the shelf blurs. Going back slides it into its slot (`look/11-take-down.jpg`). On a phone the face-out book and the stack are hidden so the shelf fits.
- **Art books.** Each opens closed, showing a cloth cover with a paper title label (`look/12-art-book-cover.jpg`). Tapping the cover swings it open. Pages turn with the journal's diagonal fold, a little slower and lifting less (`look/13-art-book-turn.jpg`). Pages are quiet cream, white or black paper with faint grain, and mats are held by black photo corners (`look/14-art-book-open.jpg`).
- Not done: the "+" slot for a new book, because the new-book flow does not exist yet, and dragging a corner to turn an art book page. The arrows and arrow keys turn pages.

## Improvements, ranked

1. **One warm room.** The shelf wall and the journal's desk share one backdrop and one light coming from the upper left. Opening a book should feel like stepping closer, not leaving. *(Code, plus images 1–3.)*
2. **A shelf that matches the approved mockup.** It gets a real oak board, the vase, cat and stack, one face-out book, varied heights, a lean, and the "+" slot. It also gets the take-down animation: the book slides out, turns to face you and grows to the centre, with the shelf blurring behind it. Putting a book back plays it in reverse. *(Code, plus images 4–7.)*
3. **Art books that feel like books.** They get a cloth cover with a title label, an opening swing (using the journal's cover motion, without the clasp), the same diagonal fold with slower, heavier paper, real paper texture, and mats with a small shadow. *(Code, plus images 8–10.)*
4. **Type.** One serif for titles and spines and one handwriting face for notes and captions, both embedded in `index.html` as small subsets so the page stays a single file that works offline. Suggestion: EB Garamond (titles) and Homemade Apple or Caveat (notes). They are free and open. *(Code only.)*
5. **Calm the chrome.** Replace the text tool bar with the dock from the inside-book mockup (Read or Decorate, page count, undo, zoom). Merge "‹ Shelf" and "Close book" into one control at the top left. Move the item tool bar next to the selected item. *(Code only. This is step 7 of `SHELF-PLAN.md`, done with the new look.)*
6. **Spines and ribbons.** Spine titles go on a small paper label so they read over any cover. Each book gets its own ribbon colour. Spines get a soft rounded highlight so they look round instead of flat. *(Code, plus image 9.)*
7. **Lighting pass.** Every shadow falls down and to the right from the one upper-left light: books, mats, stickers, the clasp. A faint window-light pattern drifts very slowly across the wall, and stops under reduced motion. *(Code, plus image 3.)*
8. **Page-turn polish.** A slight sheen on the lifting corner, a soft shadow cast onto the page underneath, and a small paper sound that is off by default. Art paper turns slower and lifts less, as `SHELF-PLAN.md` already says. *(Code only.)*

## What Claude can do in code

Claude can do all of 1–8 except making the textures and objects. That covers: shared backdrop and light, the shelf layout and take-down animation, art book cover and fold, embedded fonts, the dock and merged header, spine labels and ribbon colours, consistent shadows, page-turn sheen, reduced-motion fallbacks, and checks at 1300, 1024, 768 and 390 px. Until your images arrive, Claude builds with CSS stand-ins, so each image is a straight swap.

## Images (made 16 Dec)

All 12 below were generated in Higgsfield on the default model (GPT Image 2.6, 1k) for about 12 credits. They are in `assets/` as WebP. The full-size PNGs are in `assets/raw/`, which git ignores. Papers and wall tile with no visible seam. Show the cloth at 512 px or larger, because at small sizes its fine weave makes a moiré pattern.

### Original brief

Save each one into `builds/art-journal/assets/` using the file name given, as PNG or WebP. Claude packs them into `index.html`, converts them to WebP and keeps each under about 300 KB. For a transparent image, generate it on plain white and remove the background yourself, or use a model that outputs transparency.

| # | File | Size · ratio | Background | Where it goes |
|---|---|---|---|---|
| 1 | `wall-plaster.webp` | 2048 × 2048 · 1:1, tileable | Opaque | The wall behind the shelf and behind the open journal |
| 2 | `desk-linen.webp` | 2560 × 1600 · 16:10 | Opaque | The surface the open journal lies on |
| 3 | `light-window.webp` | 2560 × 1440 · 16:9 | Opaque (Claude blends it as multiply) | Window light over the wall and desk |
| 4 | `shelf-oak.webp` | 3072 × 256 · 12:1 (generate at 21:9 and crop to one board) | Transparent | The shelf board |
| 5 | `vase.webp` | 1024 × 1024 · 1:1 | Transparent | On the shelf, left end |
| 6 | `cat.webp` | 1024 × 1024 · 1:1 | Transparent | On the shelf, right end |
| 7 | `book-stack.webp` | 1024 × 1024 · 1:1 | Transparent | Lying flat on the shelf |
| 8 | `cloth-linen.webp` | 1024 × 1024 · 1:1, tileable | Opaque | Art book covers and spines (Claude tints it per book) |
| 9 | `paper-cream.webp`, `paper-white.webp`, `paper-black.webp` | 2048 × 2048 · 1:1, tileable | Opaque | Pages of the art books, and the journal's page paper |
| 10 | `photo-corner.webp` | 512 × 512 · 1:1 | Transparent | Corner holders on art book mats |

### Prompts to paste

1. **wall-plaster.webp:** `Seamless tileable texture of a warm off-white limewash plaster wall, soft cream and pale sand tones, very subtle trowel marks and fine grain, evenly lit, no shadows, no objects, no text, flat straight-on view, photographic, high detail`
2. **desk-linen.webp:** `Top-down photo of a natural oatmeal linen tablecloth on a desk, soft creases, warm afternoon daylight from the upper left, gentle falloff to the lower right, nothing on the cloth, no text, photographic, shallow texture detail`
3. **light-window.webp:** `Soft window light falling on a plain white wall, blurred shadows of a four-pane window frame and a few out-of-focus leaves, light coming from the upper left, warm late-afternoon tone, very soft edges, no objects, no text, photographic`
4. **shelf-oak.webp:** `Single floating wall shelf made of light white oak, seen straight on at eye level, long and thin, visible straight grain, softly rounded front edge, warm light from the upper left, isolated on a plain white background, no objects on it, no text, product photo`
5. **vase.webp:** `Small handmade matte white ceramic bud vase with two thin dried branches with tiny berries, front view at eye level, soft warm light from the upper left, isolated on a plain white background, no text, product photo`
6. **cat.webp:** `Small cream ceramic cat figurine with a sleepy face and a tiny pink nose, sitting, front view at eye level, soft warm light from the upper left, isolated on a plain white background, no text, product photo`
7. **book-stack.webp:** `Short stack of three slim hardcover books lying flat, dusty pink, sage green and cream cloth covers, no titles, side view at eye level, soft warm light from the upper left, isolated on a plain white background, no text, product photo`
8. **cloth-linen.webp:** `Seamless tileable texture of mid-grey bookbinding linen cloth, fine even weave, slightly matte, evenly lit, flat straight-on view, no folds, no text, macro photographic`
9. **paper-cream.webp:** `Seamless tileable texture of cream cotton rag art paper, soft visible fibres and gentle tooth, evenly lit, flat straight-on view, no marks, no text, macro photographic`. For `paper-white.webp`, change the start to `cold-press white watercolour paper with pronounced tooth`. For `paper-black.webp`, change it to `deep charcoal black art paper with fine fibres`.
10. **photo-corner.webp:** `One vintage black paper photo corner, a small triangular album mount with a slight sheen, top-down view, soft light from the upper left, isolated on a plain white background, no text, product photo`

Nothing here touches your photos or existing artwork. The cover, scans and sample pieces stay exactly as they are.
