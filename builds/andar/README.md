# Andar, a museum of India

2026-12 · capture: `capture.jpg` (a still)
Write-up: none yet

![Andar: the Library opened into layers above the museum](capture.jpg)

## What it is
An imagined museum of India that you open like an onion. Andar is Hindi for “inside”. Scroll and it walks you through every room: each one zooms in from the museum, its layers rise apart and settle back, then it zooms out to the next. Click a room to go straight to it, or click a layer to go into that piece. The rooms are Higgsfield renders, each cut into layers along hand-traced outlines. Lenis smooths the scroll, GSAP drives every move, and the page is plain canvas with no framework.

## The one thing I learned
Blur is expensive. Bake shadows and haze once when the page loads, and the hover stays smooth.

## How to run
Open `index.html` through any local server, for example:

```bash
python3 -m http.server
```

then go to http://localhost:8000/builds/andar/. Everything is local (GSAP, Lenis and the Fraunces font are in the folder), so it works offline. Desktop only.
