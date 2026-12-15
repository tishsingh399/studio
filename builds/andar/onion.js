import {museum, rooms} from './rooms.js';
import {splitLayers} from './layers.js';
const gsap = window.gsap;
const $ = s => document.querySelector(s);
const cv = $('#view'), ctx = cv.getContext('2d');
const clamp = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const sizeOf = i => ({w: i.naturalWidth || i.width, h: i.naturalHeight || i.height});

// A copy whose edges fade out, so a picture sits on the page without a visible rectangle.
function soften(img, edge = .09) {
  const {w: W, h: H} = sizeOf(img), c = Object.assign(document.createElement('canvas'), {width: W, height: H}), g = c.getContext('2d');
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'destination-in';
  for (const [x0, y0, x1, y1] of [[0, 0, W * edge, 0], [W, 0, W * (1 - edge), 0], [0, 0, 0, H * edge], [0, H, 0, H * (1 - edge)]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  return c;
}
// Only the building's own pieces (solid islands of at least `min` pixels) and their soft edges within 2px; the faint
// streaks, noise and corner marks some renders carry in their transparent background go (Scene 03 card).
function clean(img, min = 400) {
  const {w: W, h: H} = sizeOf(img), c = Object.assign(document.createElement('canvas'), {width: W, height: H}), g = c.getContext('2d', {willReadFrequently: true});
  g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, W, H), d = im.data, keep = new Uint8Array(W * H), seen = new Uint8Array(W * H);
  const nb = (i, x) => [x + 1 < W ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W < W * H ? i + W : -1, i - W];
  for (let s0 = 0; s0 < W * H; s0++) {
    if (d[s0 * 4 + 3] < 60 || seen[s0]) continue;
    const st = [s0], all = [s0]; seen[s0] = 1;
    while (st.length) { const i = st.pop(); for (const j of nb(i, i % W)) if (j >= 0 && !seen[j] && d[j * 4 + 3] >= 60) { seen[j] = 1; st.push(j); all.push(j); } }
    if (all.length >= min) for (const i of all) keep[i] = 1;
  }
  for (let pass = 0; pass < 2; pass++) { const add = [];
    for (let i = 0; i < W * H; i++) if (!keep[i] && d[i * 4 + 3] && nb(i, i % W).some(j => j >= 0 && keep[j])) add.push(i);
    for (const i of add) keep[i] = 1; }
  for (let i = 0; i < W * H; i++) if (!keep[i]) d[i * 4 + 3] = 0;
  g.putImageData(im, 0, 0); return c;
}
// Bounding box of an image's opaque pixels.
function alphaBox(img) {
  const {w: W, h: H} = sizeOf(img), c = Object.assign(document.createElement('canvas'), {width: W, height: H}), g = c.getContext('2d', {willReadFrequently: true});
  g.drawImage(img, 0, 0); const a = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (a[(y * W + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return {x: x0, y: y0, w: x1 - x0, h: y1 - y0};
}
// The picture with its own backdrop removed: flood the backdrop in from the edges, stepping only across
// near-equal neighbours (the slab's edge lines stop it), keep the largest piece left, feather its edge.
function cutout(img, step = 10) {
  const {w: W, h: H} = sizeOf(img), c = Object.assign(document.createElement('canvas'), {width: W, height: H}), g = c.getContext('2d', {willReadFrequently: true});
  g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, W, H).data, bg = new Uint8Array(W * H), q = [];
  const near = (i, j) => Math.abs(d[i * 4] - d[j * 4]) + Math.abs(d[i * 4 + 1] - d[j * 4 + 1]) + Math.abs(d[i * 4 + 2] - d[j * 4 + 2]) <= step;
  for (let x = 0; x < W; x++) q.push(x, x + (H - 1) * W); for (let y = 0; y < H; y++) q.push(y * W, y * W + W - 1);
  for (const i of q) bg[i] = 1;
  while (q.length) { const i = q.pop(), x = i % W;
    for (const j of [x + 1 < W ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W < W * H ? i + W : -1, i - W]) if (j >= 0 && !bg[j] && near(i, j)) { bg[j] = 1; q.push(j); } }
  // The picture's own soft shadow under each bottom edge darkens too fast for the flood, which left a grey band with a
  // ragged pale rim. Scanning up from the backdrop, everything below the edge's darkest line goes (the page draws its own shadow).
  const lum = i => d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  for (let x = 0; x < W; x++) for (let y = H - 2; y > 0; y--) {
    const i = y * W + x; if (bg[i] || !bg[i + W]) continue;
    let ym = y, lm = lum(i); for (let k = 1; k <= 28 && y - k > 0 && !bg[i - k * W]; k++) { const l = lum(i - k * W); if (l < lm) { lm = l; ym = y - k; } }
    if (ym < y && lm < 160) for (let yy = ym + 2; yy <= y; yy++) bg[yy * W + x] = 1;
  }
  // Pale specks left on lit edges: near-white pixels touching the backdrop go too (twice, for two-pixel specks).
  for (let pass = 0; pass < 2; pass++) { const drop = [];
    for (let i = W; i < W * H - W; i++) if (!bg[i] && lum(i) >= 226 && (bg[i - 1] || bg[i + 1] || bg[i - W] || bg[i + W])) drop.push(i);
    for (const i of drop) bg[i] = 1; }
  const lab = new Int32Array(W * H).fill(-1); let best = -1, most = 0;
  for (let s0 = 0, id = 0; s0 < W * H; s0++) { if (bg[s0] || lab[s0] >= 0) continue; let n = 0; const st = [s0]; lab[s0] = id;
    while (st.length) { const i = st.pop(), x = i % W; n++;
      for (const j of [x + 1 < W ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W < W * H ? i + W : -1, i - W]) if (j >= 0 && !bg[j] && lab[j] < 0) { lab[j] = id; st.push(j); } }
    if (n > most) { most = n; best = id; } id++; }
  const m = new ImageData(W, H); for (let i = 0; i < W * H; i++) if (lab[i] === best) m.data[i * 4 + 3] = 255;
  const mask = Object.assign(document.createElement('canvas'), {width: W, height: H}); mask.getContext('2d').putImageData(m, 0, 0);
  g.globalCompositeOperation = 'destination-in'; g.filter = 'blur(1.2px)'; g.drawImage(mask, 0, 0); g.filter = 'none';
  return {canvas: c, mask};
}
const polyBox = poly => { const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]); return {x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)}; };
const toPath = poly => { const p = new Path2D(); poly.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };

// ---- Load pictures and cut each exploded render into layers.
const hero = await load(museum.image), heroSize = sizeOf(hero), heroCut = cutout(hero), heroSoft = heroCut.canvas;
// Scene 01, baked once (blur is expensive live):
// and a soft contact shadow in the museum's own shape, cut away where the museum is so it only lands on the paper.
const A = museum.arrival;
function contactShadow(mask, {w, h}) { // mask: anything whose alpha is the shape
  const c = Object.assign(document.createElement('canvas'), {width: w, height: h}), g = c.getContext('2d'); g.fillStyle = 'rgba(64,44,24,.22)';
  g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 14);
  const s = Object.assign(document.createElement('canvas'), {width: w, height: h}), g2 = s.getContext('2d');
  g2.filter = 'blur(18px)'; g2.drawImage(c, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(s, 0, 0);
  g.globalCompositeOperation = 'destination-out'; g.drawImage(mask, 0, 0); return c;
}
const plinthShadow = contactShadow(heroCut.mask, heroSize);
// Layers that are separate pictures on the room picture's own frame (Scene 02): each is already in place assembled,
// so its box is where it sits when open (lifted) and its drop is the way back down.
async function pieceLayers({pieces, lift}) {
  const layers = await Promise.all(pieces.map(async (src, k) => {
    const img = await load(src), b = alphaBox(img), w = b.w + 2, h = b.h + 2;
    const c = Object.assign(document.createElement('canvas'), {width: w, height: h}), g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(img, -b.x, -b.y);
    return {canvas: c, alpha: g.getImageData(0, 0, w, h).data, box: {x: b.x, y: b.y - lift[k], w, h}, drop: lift[k]};
  }));
  return {layers, base: layers[0].box};
}
const SH = 70; // shadow padding, layer pixels
await Promise.all(rooms.map(async r => {
  r.path = toPath(r.poly);
  r.img = await load(r.image); if (r.cut?.clean) r.img = clean(r.img); r.selfBox = alphaBox(r.img);
  const [hx, hy, hs] = r.home || [];
  r.heroBox = r.home ? {x: hx + r.selfBox.x * hs, y: hy + r.selfBox.y * hs, w: r.selfBox.w * hs, h: r.selfBox.h * hs} : polyBox(r.poly);
  if (r.cut?.pieces) { r.set = await pieceLayers(r.cut); r.shadow = contactShadow(r.img, sizeOf(r.img)); }
  else if (r.layers) {
    const ex = await load(r.layers); r.set = splitLayers(r.cut.clean ? clean(ex) : ex, r.cut);
    // Assembled, the stack is as tall as the room's own picture; exploded, it is as tall as the render. Squeeze in between.
    const L = r.set.layers, bottom = r.set.base.y + r.set.base.h, spread = bottom - Math.min(...L.map(l => l.box.y));
    const assembled = r.selfBox.h * r.set.base.w / r.selfBox.w, squeeze = Math.max(0, spread - assembled);
    const reach = Math.max(...L.map(l => bottom - (l.box.y + l.box.h)));
    L.forEach((l, k) => l.drop = r.cut.drops ? r.cut.drops[k] : squeeze * (bottom - (l.box.y + l.box.h)) / reach); // drops: only some pieces come apart, they settle a little
  }
  else r.set = {layers: [{canvas: r.img, box: {x: 0, y: 0, ...sizeOf(r.img)}, drop: 0}], base: r.selfBox, single: true}; // no exploded render yet: the room lifts as one piece
  // Baked once so hovering never blurs live: each layer's drop shadow, and the feathered patch over the room's old spot.
  for (const L of r.set.layers) {
    const c = Object.assign(document.createElement('canvas'), {width: L.canvas.width + SH * 2, height: L.canvas.height + SH * 2}), g = c.getContext('2d');
    Object.assign(g, {shadowColor: 'rgba(64,44,24,.28)', shadowBlur: 34, shadowOffsetX: 10000, shadowOffsetY: 22});
    g.drawImage(L.canvas, SH - 10000, SH); L.shadow = c; // drawn off-canvas: only its shadow lands
  }
  r.patch = Object.assign(document.createElement('canvas'), {width: heroSize.w, height: heroSize.h});
  { const g = r.patch.getContext('2d'); g.filter = 'blur(28px)'; g.fillStyle = '#e2dfd4'; g.fill(r.path); }
  if (r.inside) { r.inside.img = soften(await load(r.inside.image), .12); r.inside.size = {w: r.inside.img.width, h: r.inside.img.height}; }
  r.anim = {fade: 0, ps: r.set.layers.map(() => ({p: 0})), hv: r.set.layers.map(() => ({v: 0}))};
}));

// ---- Hover: layers lift off one after another, from the base up; they settle back from the top down.
// One timeline per hover (gsap-skills: sequence with timelines and stagger, not chained delays).
function explode(r, on) {
  const a = r.anim;
  r.tl?.kill();
  if (motion.matches) { a.ps.forEach(o => o.p = on ? 1 : 0); r.tl = gsap.to(a, {fade: on ? 1 : 0, duration: .2}); return; }
  r.tl = on
    ? gsap.timeline({defaults: {ease: 'expo.out'}})
        .to(a, {fade: 1, duration: .3, ease: 'power1.inOut'}, 0) // dissolve while moving, so cut edges never sit still
        .to(a.ps, {p: 1, duration: 1.2, ease: 'power3.inOut', stagger: .09}, 0)
    : gsap.timeline({defaults: {ease: 'power3.inOut'}})
        .to(a.ps, {p: 0, duration: .85, stagger: {each: .06, from: 'end'}}, 0)
        .to(a, {fade: 0, duration: .3, ease: 'power1.inOut'}, '>-0.25');
}
// How much of the layer stack shows. Squeezed together, an exploded render's layers never line up the way the room
// picture does (two bases, stray beams), so the real picture stays until the first lifted layer is well clear.
// Scene 02's pieces line up with the room picture except the roof posts, which stand in front of the walls until the roof is clear.
// Scene 03 (drops): the room picture becomes a different-shaped tower, so it crossfades slowly, timed on the base layer
// (which only ever fades in), not on a quick lift, so it never reads as a cut.
const shown = r => r.set.single ? r.anim.fade : r.anim.fade * (r.cut?.pieces ? smooth(.3, .75, r.anim.ps.at(-1).p) : r.cut?.drops ? smooth(.05, .95, r.anim.ps[0].p) : smooth(.3, .6, r.anim.ps[1].p));
let hovered = null;
function setHover(r) {
  if (r === hovered || tourOn) return;
  if (hovered) explode(hovered, false);
  hovered = r; if (r) explode(r, true);
  rooms.forEach(x => x.button.classList.toggle('on', x === r));
}

// ---- Views. The onion is a stack: museum, then a room, then inside that room.
let stack = [{kind: 'museum'}], trans = null;
const top = () => stack[stack.length - 1];
function fit(w, h) {
  const t = 90, b = 60, W = innerWidth, H = innerHeight - t - b, s = Math.min(W / w, H / h) * .96;
  return {x: (W - w * s) / 2, y: t + (H - h * s) / 2, s};
}
const sizeOfView = v => v.kind === 'museum' ? heroSize : v.kind === 'room' ? sizeOf(v.room.img) : v.kind === 'layer' ? sizeOf(v.room.set.layers[v.k].canvas) : v.room.inside.size;
const phone = () => innerWidth < 700 && innerHeight > innerWidth;
const frameOf = v => {
  if (v.kind === 'museum') return arrivalFrame();
  if (v.kind === 'room' && phone()) { // the room at 92% of the width in the upper part, like Scene 01 on a phone
    const b = v.room.selfBox, s = .92 * innerWidth / b.w; return {x: (innerWidth - b.w * s) / 2 - b.x * s, y: .36 * innerHeight - (b.y + b.h / 2) * s, s};
  }
  const z = sizeOfView(v); return fit(z.w, z.h);
};

// ---- Scene 01, Arrival. p is 0 at the top of the page and 1 once the arrival stretch is scrolled.
// 0-.2 hold; .2-.7 push from 55% to 68% of the width, aimed at the tree throughout; .7-1 hold.
const arrivalP = () => motion.matches ? 1 : clamp(scrollY / unitY(INTRO));
function arrivalFrame(p = arrivalP()) {
  const W = innerWidth, H = innerHeight, phone = W < 700 && H > W, k = inOut(phase(p, [.2, .7]));
  const [x0, y0, x1, y1] = A.box, bw = x1 - x0, bh = y1 - y0;
  let width = phone ? .92 : mix(.55, .68, k);
  if (!motion.matches && p === 0) width *= 1 + .004 * Math.sin(performance.now() / 8000 * Math.PI * 2); // a breath while idle at the top
  // On short wide screens height decides: 15% paper above and below at the start, 5% at the end.
  const s = Math.min(width * W / bw, (phone ? .5 : mix(.7, .9, k)) * H / bh);
  const [ax, ay] = A.tree, cy = phone ? .36 : .5, m = phone ? .03 : .05;
  const keep = (v, lo, hi, a, b) => b - a > hi - lo ? v : Math.min(Math.max(v, lo - a), hi - b); // slide back so the plinth stays on screen
  const mr = phone ? m * W : Math.max(m * W, nav.offsetWidth + 64); // the room names sit bottom right: keep 24px+ clear of them
  return {x: keep(W / 2 - ax * s, m * W, W - mr, x0 * s, x1 * s), y: keep(cy * H - ay * s, m * H, H - m * H, y0 * s, y1 * s), s};
}

// Exploded layers placed so their base sits on `target` (a box in the view's own pixels).
// Where the exploded stack sits: its base on `target`, shrunk if needed so its top stays below `minTop`.
function placeOf(r, target, minTop) {
  // Sized by how far apart the layers are right now: full size when together, easing smaller as they rise, so the
  // assembled stack lands exactly where the full picture is and the two never show at different sizes.
  const set = r.set, bottom = set.base.y + set.base.h, spread = bottom - Math.min(...set.layers.map((l, k) => l.box.y + (1 - r.anim.ps[k].p) * l.drop));
  const s = Math.min(target.w / set.base.w, (target.y + target.h - minTop) / spread);
  return {s, dx: target.x + target.w / 2 - (set.base.x + set.base.w / 2) * s, dy: target.y + target.h - (set.base.y + set.base.h) * s, top: target.y + target.h - spread * s};
}
// Rectangle of layer k (at its current lift), in the view's pixels.
function layerRect(r, P, k) {
  const L = r.set.layers[k], p = r.anim.ps[k].p, lift = r.set.single ? -p * 24 : (1 - p) * L.drop - r.anim.hv[k].v * 14; // hv: lifted a little under the pointer
  return {x: P.dx + L.box.x * P.s, y: P.dy + (L.box.y + lift) * P.s, w: L.box.w * P.s, h: L.box.h * P.s};
}
// opts.hover: the layer under the pointer stays full strength, the rest soften.
// opts.focus/opts.e: while going into layer `focus`, the other layers fly apart (above go up, below go down).
function drawLayers(r, P, alpha, opts = {}) {
  r.top = P.top;
  ctx.save(); ctx.globalAlpha *= alpha;
  const base = ctx.globalAlpha;
  r.set.layers.forEach((L, k) => {
    const p = r.anim.ps[k].p, R = layerRect(r, P, k);
    let a = 1, fly = 0;
    if (opts.hover != null && opts.hover !== k) a = .45;
    if (opts.focus != null && opts.focus !== k) { const e = opts.e; fly = (k > opts.focus ? -1 : 1) * e * e * innerHeight / P.s * .9; a *= 1 - smooth(0, .6, e); }
    if (a <= 0.01) return;
    const k2 = R.w / L.canvas.width, y = R.y + fly * P.s;
    if (p > .01) { ctx.globalAlpha = base * a * p; ctx.drawImage(L.shadow, R.x - SH * k2, y - SH * k2, L.shadow.width * k2, L.shadow.height * k2); }
    ctx.globalAlpha = base * a;
    ctx.drawImage(L.canvas, R.x, y, R.w, R.h);
  });
  ctx.restore();
}
function drawMuseum(f) {
  ctx.setTransform(dpr * f.s, 0, 0, dpr * f.s, dpr * f.x, dpr * f.y);
  // sharp from the first frame (Tina, 2026-12-14: no haze on arrival)
  ctx.drawImage(heroSoft, 0, 0);
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(plinthShadow, 0, 0); ctx.globalCompositeOperation = 'source-over';
  // No outlines on the rooms (Tina, 2026-12-14): the caption names the next room.
  if (!tourOn) for (const r of rooms) if (shown(r) > .002) { // hover only: on the tour the rooms open in their own view
    const a = shown(r), g = ctx.globalAlpha;
    ctx.globalAlpha = g * .55 * a; ctx.fillStyle = '#e2dfd4'; ctx.fillRect(0, 0, heroSize.w, heroSize.h);
    ctx.globalAlpha = g * .9 * a; ctx.drawImage(r.patch, 0, 0); ctx.globalAlpha = g;
    drawLayers(r, placeOf(r, r.heroBox, (84 - f.y) / f.s), a);
  }
}
const roomPlace = (r, f) => placeOf(r, r.selfBox, (84 - f.y) / f.s);
function drawRoom(v, f, opts) {
  const r = v.room, a = shown(r);
  ctx.setTransform(dpr * f.s, 0, 0, dpr * f.s, dpr * f.x, dpr * f.y);
  if (a < 1) { const g = ctx.globalAlpha; ctx.globalAlpha = g * (1 - a);
    if (r.shadow) { ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(r.shadow, 0, 0); ctx.globalCompositeOperation = 'source-over'; }
    ctx.drawImage(r.img, 0, 0); ctx.globalAlpha = g; }
  if (a > 0) drawLayers(r, roomPlace(r, f), a, opts || {hover: trans ? null : layerHover});
}
function drawLayer(v, f) {
  ctx.setTransform(dpr * f.s, 0, 0, dpr * f.s, dpr * f.x, dpr * f.y);
  ctx.save(); ctx.shadowColor = 'rgba(64,44,24,.25)'; ctx.shadowBlur = 40 * f.s; ctx.shadowOffsetY = 26 * f.s;
  ctx.drawImage(v.room.set.layers[v.k].canvas, 0, 0); ctx.restore();
}
function drawInside(v, f) { ctx.setTransform(dpr * f.s, 0, 0, dpr * f.s, dpr * f.x, dpr * f.y); ctx.drawImage(v.room.inside.img, 0, 0); }
const drawView = (v, f, opts) => v.kind === 'museum' ? drawMuseum(f) : v.kind === 'room' ? drawRoom(v, f, opts) : v.kind === 'layer' ? drawLayer(v, f) : drawInside(v, f);

// ---- Going in and out: one box travels from the clicked part to its place in the next view.
const innerBox = v => v.kind === 'room' ? v.room.selfBox : v.kind === 'layer' ? {x: 0, y: 0, ...sizeOf(v.room.set.layers[v.k].canvas)}
  : v.room.inside.focus ? {x: v.room.inside.focus[0], y: v.room.inside.focus[1], w: v.room.inside.focus[2], h: v.room.inside.focus[3]} : {x: 0, y: 0, ...v.room.inside.size};
function focusRect(outer, inner) {
  const f = frameOf(outer);
  let b;
  if (outer.kind === 'museum') b = inner.room.heroBox;
  else if (outer.kind === 'room' && inner.k != null) b = layerRect(inner.room, roomPlace(inner.room, f), inner.k);
  else b = inner.room.selfBox;
  return {x: f.x + b.x * f.s, y: f.y + b.y * f.s, w: b.w * f.s};
}
function drawTransition(e) {
  const {outer, inner} = trans, fo = frameOf(outer), fi = frameOf(inner), fr = focusRect(outer, inner), b = innerBox(inner);
  const ib = {x: fi.x + b.x * fi.s, y: fi.y + b.y * fi.s, w: b.w * fi.s};
  const reduced = motion.matches, sharp = reduced || (trans.tour && inner.room?.cut?.pieces); // Scene 02: one move, no blur
  const R = {x: mix(fr.x, ib.x, e), y: mix(fr.y, ib.y, e), w: mix(fr.w, ib.w, e)}, k = R.w / fr.w, si = R.w / ib.w;
  const blur = px => { if (!sharp && px > .2) ctx.filter = `blur(${px * dpr}px)`; };
  ctx.globalAlpha = inner.k != null ? 1 - smooth(.55, .9, e) : 1 - smooth(.3, .8, e);
  blur(smooth(.15, .85, e) * 7); // the view you leave goes soft as it rushes past
  drawView(outer, reduced ? fo : {x: R.x + (fo.x - fr.x) * k, y: R.y + (fo.y - fr.y) * k, s: fo.s * k}, inner.k != null ? {focus: inner.k, e: reduced ? 0 : e} : undefined);
  ctx.filter = 'none'; ctx.globalAlpha = smooth(.2, .7, e);
  blur((1 - smooth(.35, .95, e)) * 7); // the view you arrive in comes into focus
  drawView(inner, reduced ? fi : {x: R.x - b.x * fi.s * si, y: R.y - b.y * fi.s * si, s: fi.s * si});
  ctx.filter = 'none'; ctx.globalAlpha = 1;
}
function go(to, scrubbed) {
  if (trans) return;
  const outer = top();
  if (to) stack.push(to); else if (stack.length > 1) stack.pop(); else return;
  const room = top().kind === 'room' ? top().room : outer.kind === 'room' ? outer.room : null;
  const keepOpen = room && (to ? outer.kind === 'room' : true) && (to || outer.kind !== 'room');
  rooms.forEach(r => { r.tl?.kill(); const open = keepOpen && r === room; r.anim.fade = open ? 1 : 0; r.anim.ps.forEach(o => o.p = open ? 1 : 0); });
  hovered = keepOpen ? room : null; setLayerHover(null); rooms.forEach(x => x.button.classList.remove('on'));
  trans = to ? {outer, inner: to, t: 0} : {outer: top(), inner: outer, t: 1};
  if (scrubbed) Object.assign(trans, {scrub: true, out: !to, goal: trans.t}); // the wheel drives t (see below)
  else gsap.to(trans, {t: to ? 1 : 0, duration: motion.matches ? .25 : 1.2, ease: motion.matches ? 'none' : 'power3.inOut', onComplete: () => { trans = null; }});
  updateText();
}
// Which layer of the open room is under the pointer (alpha test, top layer first).
let layerHover = null;
function setLayerHover(k) { // the layer under the pointer (or a focused layer name) lifts a little; its name darkens
  if (k === layerHover) return; layerHover = k;
  const r = top().room;
  for (const x of rooms) x.anim.hv.forEach((o, i) => gsap.to(o, {v: x === r && i === k ? 1 : 0, duration: motion.matches ? 0 : .35, ease: 'power2.out', overwrite: true}));
  r?.labels?.forEach((b, i) => b.classList.toggle('on', i === k));
}
const enter = (r, k) => go(k === r.cut?.insideAt && r.inside ? {kind: 'inside', room: r, k} : {kind: 'layer', room: r, k});
function layerAt(v, e) {
  const r = v.room; if (r.set.single || shown(r) < .5) return null;
  const f = frameOf(v), P = roomPlace(r, f), x = (e.clientX - f.x) / f.s, y = (e.clientY - f.y) / f.s;
  for (let k = r.set.layers.length - 1; k >= 0; k--) {
    const R = layerRect(r, P, k), L = r.set.layers[k];
    if (x < R.x || y < R.y || x > R.x + R.w || y > R.y + R.h) continue;
    const lx = Math.floor((x - R.x) / P.s), ly = Math.floor((y - R.y) / P.s);
    if (L.alpha[(ly * L.canvas.width + lx) * 4 + 3] > 60) return k;
  }
  return null;
}

// ---- Words and controls.
const nav = $('#rooms');
for (const r of rooms) {
  const b = document.createElement('button'); b.textContent = r.name;
  b.onmouseenter = b.onfocus = () => { if (top().kind === 'museum' && !trans) setHover(r); };
  b.onmouseleave = b.onblur = () => { if (hovered === r) setHover(null); };
  b.onclick = () => visit(r);
  nav.append(b); r.button = b;
}
function updateText() {
  const v = top(), parts = [$('#title'), $('#line')];
  gsap.killTweensOf(parts);
  gsap.to(parts, {opacity: 0, y: -6, duration: motion.matches ? 0 : .18, ease: 'power2.in', onComplete: () => {
    const t = v.kind === 'museum' ? {name: museum.title, text: museumText}
      : v.kind === 'room' ? {name: v.room.name, text: v.room.text + (v.room.set.single ? '' : ' Click a layer to go inside.')}
      : v.kind === 'layer' ? {name: v.room.cut?.names?.[v.k] ?? v.room.name, text: `${v.room.name}. One layer, on its own.`}
      : v.room.inside;
    $('#title').textContent = t.name; $('#line').textContent = t.text;
    if (motion.matches) gsap.to(parts, {opacity: 1, y: 0, duration: .2});
    else gsap.fromTo(parts, {opacity: 0, y: 14, filter: 'blur(4px)'}, {opacity: 1, y: 0, filter: 'blur(0px)', duration: .6, stagger: .09, ease: 'power3.out', delay: .25, clearProps: 'filter'});
  }});
  $('#back').hidden = stack.length < 2;
  $('#back').textContent = stack.length > 2 ? `Back to ${stack[stack.length - 2].room.name}` : 'Back to the museum';
  const navOn = v.kind === 'museum' || v.kind === 'room'; // in an open room the list stays, the room marked as current
  nav.classList.toggle('off', !navOn);
  nav.querySelectorAll('button').forEach(b => b.tabIndex = navOn ? 0 : -1);
}
$('#back').onclick = () => back();

// ---- Layer names (Scene 02): beside each layer with a leader line while the room is open; a list under the caption on a phone.
const names = $('#layernames');
for (const r of rooms) if (!r.set.single && r.cut?.names) r.labels = r.cut.names.map((n, k) => {
  const b = document.createElement('button'); b.tabIndex = -1;
  b.append(Object.assign(document.createElement('b'), {textContent: n})); // name first: it is the button's accessible name
  if (r.cut.about?.[k]) b.append(Object.assign(document.createElement('span'), {textContent: r.cut.about[k]}));
  b.onmouseenter = b.onfocus = () => setLayerHover(k); b.onmouseleave = b.onblur = () => setLayerHover(null);
  b.onclick = () => { if (!trans && top().room === r) enter(r, k); };
  return b;
});
let labelsOf = null;
function placeLabels() {
  const v = top(), r = v.kind === 'room' ? v.room : null;
  const open = !!r?.labels && !trans && shown(r) > .99 && Math.min(...r.anim.ps.map(o => o.p)) > .97;
  if (r?.labels && labelsOf !== r) { names.replaceChildren(...r.labels); labelsOf = r; }
  names.classList.toggle('on', open); names.setAttribute('aria-hidden', !open);
  labelsOf?.labels.forEach(b => b.tabIndex = open ? 0 : -1);
  if (!open && document.activeElement?.parentElement === names) document.activeElement.blur();
  if (!open || phone()) return;
  const f = frameOf(v), P = roomPlace(r, f), Rs = r.set.layers.map((_, k) => layerRect(r, P, k));
  const right = Math.max(...Rs.map(R => f.x + (R.x + R.w) * f.s)), x = Math.min(right + 48, innerWidth - 40 - Math.max(...r.labels.map(b => b.offsetWidth)));
  r.labels.forEach((b, k) => { const R = Rs[k], y = f.y + (R.y + R.h / 2) * f.s, edge = f.x + (R.x + R.w * .92) * f.s;
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.setProperty('--lead', Math.max(0, x - 10 - edge) + 'px'); });
}
addEventListener('keydown', e => { if (e.key === 'Escape') back(); });

// ---- Pointer: hover opens a room into its layers; click goes one layer in.
function hit(e) {
  const v = top(); if (trans) return null;
  const f = frameOf(v), x = (e.clientX - f.x) / f.s, y = (e.clientY - f.y) / f.s;
  if (v.kind === 'museum') {
    const h = hovered, b = h?.heroBox; // over the open room's floating stack, it stays the room you are on
    if (h && shown(h) > .5 && x > b.x && x < b.x + b.w && y > h.top && y < b.y + b.h) return h;
    ctx.setTransform(1, 0, 0, 1, 0, 0); return rooms.find(r => ctx.isPointInPath(r.path, x, y)) || null;
  }
  if (v.kind === 'room') { const b = v.room.selfBox; return x > b.x && x < b.x + b.w && y > b.y - b.h * .5 && y < b.y + b.h ? v.room : null; }
  return null;
}
cv.addEventListener('pointermove', e => {
  if (trans) return;
  const v = top(), r = hit(e);
  if (v.kind === 'museum') { setHover(r); setLayerHover(null); }
  else if (v.kind === 'room') { const k = layerAt(v, e); setHover(r || (k != null ? v.room : null)); setLayerHover(k); }
  cv.classList.toggle('pointer', (v.kind === 'museum' && !!r) || layerHover != null);
});
cv.addEventListener('pointerleave', () => { setHover(null); setLayerHover(null); });
cv.addEventListener('click', e => {
  if (trans) return;
  const v = top();
  if (v.kind === 'museum') { const r = hit(e); if (r) visit(r); return; }
  if (v.kind === 'room') {
    const k = layerAt(v, e); if (k != null) enter(v.room, k);
  }
});
// ---- Tour. The page scrolls, smoothed by Lenis, and the scroll position is one timeline through every room:
// for each room, zoom in from the museum, its layers rise apart, settle, close, and zoom back out.
const PER_ROOM_VH = 170, INTRO = 120 / PER_ROOM_VH, OUTRO = .3, UNITS = INTRO + rooms.length + OUTRO; // the arrival is 120vh
const Z_IN = [.1, .34], OPEN = [.34, .58], CLOSE = [.72, .86], Z_OUT = [.86, 1]; // phases within one room's stretch
$('#track').style.height = `${UNITS * PER_ROOM_VH + 100}vh`;
const lenis = motion.matches ? null : new Lenis({lerp: .075, wheelMultiplier: .85});
if (lenis) { gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
// Snapping (Scene 01–03 cards): when scrolling stops, settle on the nearest stop, in tour units. Rooms past
// Scene 03 get stops when their cards are written; scrolled past the last stop, nothing snaps.
const {ScrollTrigger} = window; gsap.registerPlugin(ScrollTrigger);
if (lenis) lenis.on('scroll', ScrollTrigger.update);
const STOPS = [0, INTRO, INTRO + .64, INTRO + 1, INTRO + 1.64, INTRO + 2]; // arrival, then each built room: open, hold, close
ScrollTrigger.create({trigger: '#track', start: 0, end: 'max', snap: {
  snapTo: v => { const u = v * UNITS; if (u > STOPS.at(-1) + .1) return v; return STOPS.reduce((a, b) => Math.abs(b - u) < Math.abs(a - u) ? b : a) / UNITS; },
  duration: motion.matches ? {min: 0, max: 0} : {min: .4, max: .9}, delay: .15, ease: 'power2.inOut'}});
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
const unitY = u => u / UNITS * maxScroll();
const inOut = gsap.parseEase('power2.inOut'), lift = gsap.parseEase('power3.inOut');
rooms.forEach(r => r.view = {kind: 'room', room: r});
let tourOn = false, tourAt = null;
const phase = (f, [a, b]) => clamp((f - a) / (b - a));
function rise(r, x) { // x 0→1: layers rise bottom first; the full picture dissolves while they move
  const n = r.anim.ps.length, st = n > 1 ? (r.cut?.stagger ?? .45) / (n - 1) : 0;
  r.anim.ps.forEach((o, k) => o.p = lift(clamp((x - k * st) / (1 - st * (n - 1)))));
  r.anim.fade = smooth(0, .18, x);
}
function tour() {
  if (stack.length > 2 || (trans && !trans.tour)) return; // inside a layer, or a click zoom running: hands off
  const u = scrollY / maxScroll() * UNITS - INTRO, i = Math.floor(u), f = u - i, r = rooms[i];
  if (!r) { // above the first room or past the last: the museum, and hover is yours again
    if (tourOn) { tourOn = false; trans = null; stack.length = 1; rooms.forEach(x => rise(x, 0)); hovered = null; tourAt = null; syncTour(); }
    return;
  }
  if (!tourOn) { tourOn = true; rooms.forEach(x => { x.tl?.kill(); rise(x, 0); }); }
  if (tourAt !== r) { if (tourAt) rise(tourAt, 0); tourAt = r; hovered = r; }
  stack.length = 1; trans = null;
  // Reduced motion: no push or rise. The open room fades in and out over a short stretch of the scroll.
  const rm = motion.matches, ease = rm ? x => smooth(.4, .6, x) : inOut, opened = x => rise(r, rm ? 1 : x);
  if (f < Z_IN[0]) rise(r, 0); // a beat in the museum, the next room named
  else if (f < Z_IN[1]) { opened(0); trans = {tour: true, outer: stack[0], inner: r.view, t: ease(phase(f, Z_IN))}; }
  else if (f < Z_OUT[0]) { stack.push(r.view); opened(Math.min(phase(f, OPEN), 1 - phase(f, CLOSE))); }
  else { opened(0); trans = {tour: true, outer: stack[0], inner: r.view, t: 1 - ease(phase(f, Z_OUT))}; }
  syncTour();
}
let shownView = null, museumText = museum.line;
const tourU = () => scrollY / maxScroll() * UNITS - INTRO; // <0: the arrival; then room i at i + f
// The museum's line. Scene 01: at 75% of the arrival it names the first room (not under reduced motion: the caption
// holds still). Each room's way out names the next room at 92%, and that holds until the next push-in is done.
function museumLine() {
  const u = tourU(); if (u < 0) return !motion.matches && arrivalP() >= .75 ? A.closingLine : museum.line;
  const i = Math.floor(u), f = u - i;
  if (f < Z_IN[1]) return i === 0 ? (motion.matches ? museum.line : A.closingLine) : rooms[i - 1]?.handoff || museum.line;
  return (f >= .92 && rooms[i]?.handoff) || museum.line;
}
function museumCaption() { const t = museumLine(); if (t !== museumText) { museumText = t; if (top().kind === 'museum') updateText(); } }
function syncTour() { // words, nav and Back follow the view the scroll has landed on
  const v = top(); if (v === shownView) return;
  const f = tourU() % 1; if (v.kind === 'museum' && shownView?.kind === 'room' && f >= Z_OUT[0] && f < .92) return; // on the way out the room's name holds until the next one is named
  shownView = v;
  rooms.forEach(x => x.button.classList.toggle('on', x === tourAt && v.kind !== 'museum'));
  updateText();
}
function scrollToUnit(u, jumpFirst) {
  if (!lenis) return scrollTo(0, unitY(u));
  if (jumpFirst != null) lenis.scrollTo(unitY(jumpFirst), {immediate: true}); // skip past rooms in between
  lenis.scrollTo(unitY(u), {duration: 1.6, easing: inOut});
}
function visit(r) { const i = rooms.indexOf(r); scrollToUnit(INTRO + i + .64, INTRO + i + .02); }
function back() {
  if (stack.length > 2 || !tourOn) return go();
  if (top().kind === 'room') scrollToUnit(INTRO + rooms.indexOf(top().room) + .999); // out to the museum, next room ahead
}
// Inside a layer the scroll holds still; scroll up (or Back, or Escape) to come out.
addEventListener('wheel', e => { if (stack.length > 2 && !trans && e.deltaY < -8) go(); }, {passive: true});

// ---- Render loop on GSAP's ticker, so tweens and frames share one clock.
let dpr = 1;
function resize() { dpr = Math.min(devicePixelRatio, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
addEventListener('resize', resize); resize();
const label = $('#label');
gsap.ticker.add(() => {
  tour(); museumCaption(); placeLabels();
  const held = stack.length > 2; document.documentElement.classList.toggle('held', held); // inside a layer the page holds still
  if (lenis) held ? lenis.isStopped || lenis.stop() : lenis.isStopped && lenis.start();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, cv.width, cv.height);
  if (trans) drawTransition(trans.t); else drawView(top(), frameOf(top()));
  const v = top();
  if (!trans && !tourOn && v.kind === 'museum' && hovered) { // on the tour the caption names the room
    const f = frameOf(v), b = hovered.heroBox;
    label.textContent = hovered.name; label.style.opacity = 1;
    label.style.left = f.x + (b.x + b.w / 2) * f.s + 'px'; label.style.top = Math.max(76, f.y + (hovered.top ?? b.y) * f.s - 10) + 'px';
  } else label.style.opacity = 0;
});
updateText();
window.__onion = () => ({arrival: {p: arrivalP(), frame: arrivalFrame(), box: A.box}, tour: tourOn, at: tourAt?.id, depth: stack.length - 1, view: top().kind, room: top().room?.id, hover: hovered?.id, transitioning: !!trans,
  drops: Object.fromEntries(rooms.map(r => [r.id, r.set.layers.map(L => Math.round(L.drop))]))});
window.__lh = () => layerHover;
window.__tour = () => ({u: tourU(), line: museumText});
