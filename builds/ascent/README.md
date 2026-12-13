# Ascent

2026-12-11 · capture: `capture.jpg` (a still), `road.jpg` (the whole scroll), `bridges.jpg` (the bridge films)
Write-up: none yet

![Ascent: a balloon sewn from old maps lifting off a rooftop](capture.jpg)

## What it is
A painted film you scroll. A hot-air balloon sewn from old maps lifts off a village roof, rises into cloud, rides out a storm, climbs above it into the stars and comes down on a hill at dawn. Scroll is the camera: every frame of every clip is tied to the scroll position, so you can push through it fast or crawl through a single lightning flash. Down the left runs a flight log: an altimeter tape that slides under an orange needle as you climb, with each scene's words pinned to it as a log entry ("Log 02 · Cloud base · 1,580 m"). Every time you fire the burner, a mark is stamped on the tape at that height, so the tape keeps a record of how you flew. The idea of a line with ticks and short entries comes from Pear's blue-sky section; the words, type and code are mine.

![The flight log tape](flightlog.jpg)

It's an experiment in reaching the level of the best scroll-story sites with a single HTML file, raw WebGL, a stack of painted frames and two small libraries.

## The one thing I learned
Effects don't make a transition feel powerful, camera continuity does. The scenes started joined by dissolves and felt like slides. Making a short film that begins on the last frame of one clip and ends on the first frame of the next turned two separate paintings into one unbroken climb.

![The two bridge films and the dawn clip, one frame per second](bridges.jpg)

## How it's made

**1. One painted world, fixed before anything was generated.** Mid-century gouache, flat matte colour, visible brush texture. A balloon in clementine orange (#ff8040) stitched from paper maps, deep ink blue, paper cream, and dotted map contour lines drifting through every sky. Empty sky top-left in every frame for the words. Writing this down first is what keeps five separate generations looking like one film.

**2. Stills.** Nano Banana 3 in Higgsfield, 16:9 at 2k, about two tries per scene, picked against the same four checks: the style holds, the top-left is empty, the balloon reads, there's no stray text. Every prompt used the same template:

> Single wide 16:9 MID-CENTURY GOUACHE ILLUSTRATION, flat matte colour fields, visible brush texture, NOT 3D, NOT photo, NOT anime. [scene + camera]. A hot-air balloon stitched from old paper maps, envelope painted clementine orange #ff8040. Dotted contour lines drift across the sky like map isobars. Generous empty flat sky upper-left for text. No gradients, no vignette, no text, no letters anywhere.

The five chosen stills are in `stills/`.

**3. Clips.** Seedance 2.0 (fast, 720p, 5 seconds, no audio), image-to-video from each still. One slow camera move per scene and one small motion only, so nothing melts:

> Slow steady camera [rise / push / drift / tilt / descent], constant speed. Everything stays rigid and the flat gouache painting style holds exactly. Only one gentle motion: [clouds drift / rain falls / stars twinkle]. No cuts, no morphing, no new objects, no people, no text.

**4. Bridges.** Two more Seedance clips with both a start and an end image: the last frame of scene 1 to the first frame of scene 2 (rooftop up into cloud), and the last frame of the storm to the first frame of the stars. The other two joins are shader transitions: a rising dotted "tide" into the storm with a burning edge like a lit fuse, and a "ring" that bursts out of the night sky like paper catching fire and opens onto the dawn. At the very end a soft wave of paper comes all the way down, so the last frame is bare paper, the basket stays on the hill, and a closing card rises in above it.

![The ring transition from the stars to dawn](ring.jpg)

![The melt at the end](melt.jpg)

Seven clips in all, 121 frames each. About 94 credits on a $19 starter month.

**5. Frames.** `frames.sh` cuts each clip into 1440px WebP frames with ffmpeg and cwebp and writes `frames/manifest.json`. The page loads every 32nd frame first, then fills in, always drawing the nearest frame it has, so it's watchable before everything has arrived.

**6. The page.** One `index.html`, two libraries, each used only where it earns its place:
- [Lenis](https://github.com/darkroomengineering/lenis) for the smooth scroll (wheel, trackpad, keys and scrollbar all ease the same way). "Fly again" at the end fades to paper and cuts back to the roof
- [GSAP](https://gsap.com/) for one reversible timeline: the closing card rising in, and folding away again if you scroll back
- one WebGL shader for everything else: a single film during holds and bridges; tide, ring and window burns between scenes, each with a glowing ember edge; the melt at the end; and one sheet of paper texture with a soft drifting light over every frame, so every scene looks printed on the same paper

Tried and left out: [OGL](https://github.com/oframe/ogl) (it shines for 3D meshes; this is one fullscreen shader) and [Theatre.js](https://www.theatrejs.com/) (an editor for tuning keyframes by hand, not something a visitor needs)
- scroll speed feeds the shader: a small zoom kick, a vertical motion blur and a faint colour split that swell and settle
- the painting shifts slightly with the mouse, and the words drift at their own depth on top
- the words soak in like ink through an SVG noise filter instead of fading
- a play layer on a second canvas, one cast per scene: birds that scatter from the cursor on the rooftop, a cursor umbrella the rain splashes off in the storm, a dotted contour trail and click-to-throw shooting stars in the night, dandelion seeds you blow by moving the mouse at dawn, and a click anywhere fires the burner
- at the landing, pieces of the old map flutter down (blow them with the mouse) and pile up along the bottom
- a route map in the corner draws the whole climb as a stitched line; each stop jumps to its scene and an orange dot shows where you are
- the altitude counter smears and rolls like a dial when you scroll fast
- press S for slow motion; reduced motion gets plain crossfades, no streaks, no play layer and no falling scraps

Everything that's words or order lives in the `CONTENT` block at the top: scenes, which transition joins them, and how long each one lasts.

**What it borrowed.** The idea of scroll-scrubbed painted film with dithered burns came from studying [pear.no](https://pear.no/) closely. None of its art, films, fonts, words or code are here; the world, the story and the engine are my own.

![The landing, with map scraps piling up](landing.jpg)

![The whole scroll, start to finish](road.jpg)

## Review against pear.no
A simulated expert review (the hercules agent, real Chrome, real wheel scrolling on both sites) put it at about 70% of the way there: the paintings at rest and the tide burn matched, but blur, overlays and play were stacked on every frame. The fixes that followed: motion blur only on a real fling, the first line and a "Scroll to lift off" cue on arrival, a loader made of the first frame blurred with a real percentage, a calmer ink reveal, the route map moved off the balloon, a sharp counter, the burner hint gone after the first click, one ambient play per scene (rain and seeds now only gather around the cursor), the ring given the tide's burning edge, and an ending where the paper comes all the way down. Pacing (about 60% of the scroll is transitions) still needs real people to judge.

## How to run
Open it through any local server, for example:

```bash
python3 -m http.server
```

then go to http://localhost:8000. Desktop, and it needs a connection for the fonts. To swap in your own films, put mp4s in `source/clips/`, run `./frames.sh`, and edit `CONTENT.flow`.
