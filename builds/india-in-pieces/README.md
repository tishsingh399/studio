# India, in Pieces

2026-12 · capture: `capture.jpg` (a still)
Write-up: none yet

![India, in Pieces: the Library lifted apart in layers above the museum](capture.jpg)

## What it is
An imagined museum you peel like an onion. Point at a room and it lifts apart into isometric layers. Click it to go in, then click a layer to go into that piece. Scroll scrubs the zoom in and out. The rooms are Higgsfield renders, each cut into layers along hand-traced outlines. GSAP drives every move, and the page is plain canvas with no framework.

## The one thing I learned
Blur is expensive. Bake shadows and haze once when the page loads, and the hover stays smooth.

## How to run
Open `index.html` through any local server, for example:

```bash
python3 -m http.server
```

then go to http://localhost:8000/builds/india-in-pieces/. Everything is local (GSAP and the Fraunces font are in the folder), so it works offline. Desktop only.
