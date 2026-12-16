# Bookshelf · plan

The journal becomes one book on a shelf. You pick a book from the shelf, or make a new one by choosing its type and then customising it. Each type keeps the page fold but gets its own tools.

Design first, then build. Nothing in the live journal changes until the shelf mockup is approved.

## What it should feel like, moment by moment

| When | What you see | What you do |
|---|---|---|
| Arrive | One oak wall shelf in warm light from the upper left. Your books stand among a few textured extras, a vase, a small stack and a cat. Your books carry a ribbon over the shelf edge. When a shelf fills, a new one appears below. | Look around |
| Hover or first tap | That spine slides out a little and its title and type appear on a small paper tag. | Tap again to take it |
| Take a book | It slides out, turns to face you and comes to the centre. The shelf softens behind it. | Tap the cover |
| Open | The clasp releases and the cover swings open, as it does today. | Read or decorate |
| Turn pages | The diagonal fold, the same in every book. Heavier paper in an art book turns a little slower and lifts less. | Drag a corner, or tap an edge arrow |
| Put it back | Close the book. It turns, shrinks and slides back into its slot. | |
| New book | An empty slot with a pale "+" spine. Tapping it shows the three types as sample books standing face out. | Pick a type |
| Customise | A large live preview of the book next to a short set of choices. | Title, cover, paper, extras |
| Done | The new book slides into the empty slot. | Open it |

## The kinds of book

| | Journal | Art book | Sketchbook (later) |
|---|---|---|---|
| For | Collage, scrapbook pages | Your scans and designs, shown well | Page photos of a real sketchbook |
| Pages | Free placement | Layouts: one scan, two scans, or free | One photo fills the page |
| Tray | Stickers, tape, scraps, tickets, my scans | My scans first, then mats, tape corners, captions | My scans |
| Extras | Charms, clasp, inserts | Caption and date under each scan | Date stamp |
| Paper | White | Cream, white or black | Plain, dot or grid |
| Fold | Light paper | Heavier paper | Light paper |

Build Journal and Art book first. Sketchbook waits until those two work.

## Inside every book

The text menus go. In their place:

- **Ribbons.** Section names hang off the top edge of the book. Tapping one jumps to that section.
- **Edge arrows.** Round buttons at both sides of the book for previous and next. Dragging a corner still works.
- **One dock** at the bottom, holding Read or Decorate, the page count, undo and zoom.
- **Decorate tray.** It slides up from the dock, and its tabs depend on the book type.
- **Tool bar.** A small dark tool bar appears next to the selected item instead of at the far left.
- **Dropped:** orbit view and the paper test.

## Saving

Each book is saved separately in the browser, with its type, title, cover, paper, extras, pages and scans. The current journal moves onto the shelf as the first book, and a test confirms every page, scan and note arrives before the old save is retired. Backup and restore work per book. Scans live only in this browser, so the shelf shows a gentle backup reminder.

## Steps

| Step | What | Check with Tina | Time |
|---|---|---|---|
| 1 | Shelf mockup in HTML. **Done 15 Dec**, approved | Yes or changes | 45 min |
| 2 | Inside-book mockup refined: ribbons, arrows, dock, tray, tool bar. **Built 15 Dec**, waiting for Tina | Yes or changes | 30 min |
| 3 | New book flow mockup: type, customise, slide onto shelf | Yes or changes | 30 min |
| 4 | Book storage and journal move, with test | Journal still opens with everything in it | 1 h |
| 5 | Shelf in the app | Try it | 1.5 h |
| 6 | New book flow in the app | Make a book | 1.5 h |
| 7 | New menus inside the book | Try it | 1.5 h |
| 8 | Art book layouts, mats and captions | Make an art book from real scans | 2 h |
| 9 | Phone, keyboard, screen reader and contrast pass | | 1 h |

## Decided (15 Dec 2026)

1. The shelf holds decorative books that are not yours, so it looks full. They do nothing when tapped.
2. An art book can use stickers. They are off by default.
3. Books come in different heights: tall art books, smaller journals.

## Where things stand (15 Dec 2026)

- **Shelf mockup** at `mockups/shelf.html`, approved. One wall shelf, oak board, hanging "Customise shelf" menu (wall colour, bookends, trinkets, add a book), take a book down and put it back, journal opens with a "‹ Shelf" link back. Engineering QA passed at 1300, 1024, 768 and 390 px.
- **Journal** has the diagonal page fold and spring release (in `app.jsx`), and the cursor that was printed into the cover photo has been removed.
- **Inside-book mockup** at `mockups/inside.html`, waiting for review. It has a Journal or Art book switch that exists only in the mockup. Browser-checked at 1300 and 390 px with no console errors.
- **Skeleton and pipeline built 15 Dec** (Tina skipped step 3 for now and asked for empty books plus the plumbing). `index.html` now opens on a shelf with the journal plus three empty art books: Lettering, Watercolour, Sketching. Each book saves on its own; the journal keeps its old save key, so nothing was copied. Art books open with ribbons, edge arrows, dock and tray from the step 2 mockup, and take scans through Add scans (WebP, 2400 px max), one or two scans per page, captions, sections, extra spreads, undo, backup and restore. Files: `books.js`, `shelf.jsx`, `artbook.jsx`, `books.css`, router at the end of `app.jsx`, test `books-test.cjs`.
- Not built yet: the new-book flow, mats/tape corners/date choices, free layout, the cover and clasp on art books, the shelf's take-down animation and Customise menu, and the new menus inside the journal itself.
- Nothing is committed or pushed. A zip is at `~/art-journal-2026-12-15.zip`.
- **Open question:** Tina said the journal's menu and customisation no longer work the way they did. What broke is not yet known.

## Starting a new session

Open `~/studio/builds/art-journal` and say: "Read SHELF-PLAN.md, run QA on the journal, then start step 2." Show every mockup in the browser, not as a video.
