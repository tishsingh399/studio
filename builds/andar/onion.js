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
// Bounding box of an image's opaque pixels.
function alphaBox(img) {
  const {w: W, h: H} = sizeOf(img), c = Object.assign(document.createElement('canvas'), {width: W, height: H}), g = c.getContext('2d', {willReadFrequently: true});
  g.drawImage(img, 0, 0); const a = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (a[(y * W + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return {x: x0, y: y0, w: x1 - x0, h: y1 - y0};
}
const polyBox = poly => { const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]); return {x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)}; };
const toPath = poly => { const p = new Path2D(); poly.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };

// ---- Load pictures and cut each exploded render into layers.
const hero = await load(museum.image), heroSoft = soften(hero), heroSize = sizeOf(hero);
const SH = 70; // shadow padding, layer pixels
await Promise.all(rooms.map(async r => {
  r.path = toPath(r.poly); r.heroBox = polyBox(r.poly);
  r.img = await load(r.image); r.selfBox = alphaBox(r.img);
  if (r.layers) {
    r.set = splitLayers(await load(r.layers), r.cut);
    // Assembled, the stack is as tall as the room's own picture; exploded, it is as tall as the render. Squeeze in between.
    const L = r.set.layers, bottom = r.set.base.y + r.set.base.h, spread = bottom - Math.min(...L.map(l => l.box.y));
    const assembled = r.selfBox.h * r.set.base.w / r.selfBox.w, squeeze = Math.max(0, spread - assembled);
    const reach = Math.max(...L.map(l => bottom - (l.box.y + l.box.h)));
    L.forEach(l => l.drop = squeeze * (bottom - (l.box.y + l.box.h)) / reach);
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
  r.anim = {fade: 0, ps: r.set.layers.map(() => ({p: 0}))};
}));

// ---- Hover: layers lift off one after another, from the base up; they settle back from the top down.
// One timeline per hover (gsap-skills: sequence with timelines and stagger, not chained delays).
function explode(r, on) {
  const a = r.anim;
  r.tl?.kill();
  if (motion.matches) { a.ps.forEach(o => o.p = on ? 1 : 0); r.tl = gsap.to(a, {fade: on ? 1 : 0, duration: .2}); return; }
  r.tl = on
    ? gsap.timeline({defaults: {ease: 'expo.out'}})
        .to(a, {fade: 1, duration: .22, ease: 'power2.out'}, 0)
        .to(a.ps, {p: 1, duration: 1.05, stagger: .07}, .08)
    : gsap.timeline({defaults: {ease: 'power3.inOut'}})
        .to(a.ps, {p: 0, duration: .6, stagger: {each: .045, from: 'end'}}, 0)
        .to(a, {fade: 0, duration: .25, ease: 'power2.in'}, '>-0.1');
}
let hovered = null;
function setHover(r) {
  if (r === hovered) return;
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
const frameOf = v => { const z = sizeOfView(v); return fit(z.w, z.h); };

// Exploded layers placed so their base sits on `target` (a box in the view's own pixels).
// Where the exploded stack sits: its base on `target`, shrunk if needed so its top stays below `minTop`.
function placeOf(r, target, minTop) {
  const set = r.set, bottom = set.base.y + set.base.h, spread = bottom - Math.min(...set.layers.map(l => l.box.y));
  const s = Math.min(target.w / set.base.w, (target.y + target.h - minTop) / spread);
  return {s, dx: target.x + target.w / 2 - (set.base.x + set.base.w / 2) * s, dy: target.y + target.h - (set.base.y + set.base.h) * s, top: target.y + target.h - spread * s};
}
// Rectangle of layer k (at its current lift), in the view's pixels.
function layerRect(r, P, k) {
  const L = r.set.layers[k], p = r.anim.ps[k].p, lift = r.set.single ? -p * 24 : (1 - p) * L.drop;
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
  ctx.drawImage(heroSoft, 0, 0);
  for (const r of rooms) if (r.anim.fade > .002) {
    const a = r.anim.fade, g = ctx.globalAlpha;
    ctx.globalAlpha = g * .55 * a; ctx.fillStyle = '#e2dfd4'; ctx.fillRect(0, 0, heroSize.w, heroSize.h);
    ctx.globalAlpha = g * .9 * a; ctx.drawImage(r.patch, 0, 0); ctx.globalAlpha = g;
    drawLayers(r, placeOf(r, r.heroBox, (84 - f.y) / f.s), a);
  }
}
const roomPlace = (r, f) => placeOf(r, r.selfBox, (84 - f.y) / f.s);
function drawRoom(v, f, opts) {
  const r = v.room, a = r.anim.fade;
  ctx.setTransform(dpr * f.s, 0, 0, dpr * f.s, dpr * f.x, dpr * f.y);
  if (a < 1) { const g = ctx.globalAlpha; ctx.globalAlpha = g * (1 - a); ctx.drawImage(r.img, 0, 0); ctx.globalAlpha = g; }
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
  const reduced = motion.matches;
  const R = {x: mix(fr.x, ib.x, e), y: mix(fr.y, ib.y, e), w: mix(fr.w, ib.w, e)}, k = R.w / fr.w, si = R.w / ib.w;
  const blur = px => { if (!reduced && px > .2) ctx.filter = `blur(${px * dpr}px)`; };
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
  hovered = keepOpen ? room : null; layerHover = null; rooms.forEach(x => x.button.classList.remove('on'));
  trans = to ? {outer, inner: to, t: 0} : {outer: top(), inner: outer, t: 1};
  if (scrubbed) Object.assign(trans, {scrub: true, out: !to, goal: trans.t}); // the wheel drives t (see below)
  else gsap.to(trans, {t: to ? 1 : 0, duration: motion.matches ? .25 : 1.2, ease: motion.matches ? 'none' : 'power3.inOut', onComplete: () => { trans = null; }});
  updateText();
}
// Which layer of the open room is under the pointer (alpha test, top layer first).
let layerHover = null;
function layerAt(v, e) {
  const r = v.room; if (r.set.single || r.anim.fade < .5) return null;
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
  b.onclick = () => go({kind: 'room', room: r});
  nav.append(b); r.button = b;
}
function updateText() {
  const v = top(), parts = [$('#title'), $('#line')];
  gsap.killTweensOf(parts);
  gsap.to(parts, {opacity: 0, y: -6, duration: motion.matches ? 0 : .18, ease: 'power2.in', onComplete: () => {
    const t = v.kind === 'museum' ? {name: museum.title, text: museum.line}
      : v.kind === 'room' ? {name: v.room.name, text: v.room.text + (v.room.set.single ? '' : ' Point at it to open it up, then click a layer to go inside.')}
      : v.kind === 'layer' ? {name: v.room.cut?.names?.[v.k] ?? v.room.name, text: `${v.room.name}. One layer, on its own.`}
      : v.room.inside;
    $('#title').textContent = t.name; $('#line').textContent = t.text;
    if (motion.matches) gsap.to(parts, {opacity: 1, y: 0, duration: .2});
    else gsap.fromTo(parts, {opacity: 0, y: 14, filter: 'blur(4px)'}, {opacity: 1, y: 0, filter: 'blur(0px)', duration: .6, stagger: .09, ease: 'power3.out', delay: .25, clearProps: 'filter'});
  }});
  $('#back').hidden = stack.length < 2;
  $('#back').textContent = stack.length > 2 ? `Back to ${stack[stack.length - 2].room.name}` : 'Back to the museum';
  nav.classList.toggle('off', v.kind !== 'museum');
  nav.querySelectorAll('button').forEach(b => b.tabIndex = v.kind === 'museum' ? 0 : -1);
}
$('#back').onclick = () => go();
addEventListener('keydown', e => { if (e.key === 'Escape') go(); });

// ---- Pointer: hover opens a room into its layers; click goes one layer in.
function hit(e) {
  const v = top(); if (trans) return null;
  const f = frameOf(v), x = (e.clientX - f.x) / f.s, y = (e.clientY - f.y) / f.s;
  if (v.kind === 'museum') {
    const h = hovered, b = h?.heroBox; // over the open room's floating stack, it stays the room you are on
    if (h && h.anim.fade > .5 && x > b.x && x < b.x + b.w && y > h.top && y < b.y + b.h) return h;
    ctx.setTransform(1, 0, 0, 1, 0, 0); return rooms.find(r => ctx.isPointInPath(r.path, x, y)) || null;
  }
  if (v.kind === 'room') { const b = v.room.selfBox; return x > b.x && x < b.x + b.w && y > b.y - b.h * .5 && y < b.y + b.h ? v.room : null; }
  return null;
}
cv.addEventListener('pointermove', e => {
  if (trans) return;
  const v = top(), r = hit(e);
  if (v.kind === 'museum') { setHover(r); layerHover = null; }
  else if (v.kind === 'room') { setHover(r || (layerAt(v, e) != null ? v.room : null)); layerHover = layerAt(v, e); }
  cv.classList.toggle('pointer', (v.kind === 'museum' && !!r) || layerHover != null);
});
cv.addEventListener('pointerleave', () => { setHover(null); layerHover = null; });
cv.addEventListener('click', e => {
  if (trans) return;
  const v = top();
  if (v.kind === 'museum') { const r = hit(e); if (r) go({kind: 'room', room: r}); return; }
  if (v.kind === 'room') {
    const k = layerAt(v, e); if (k == null) return;
    go(k === v.room.cut?.insideAt && v.room.inside ? {kind: 'inside', room: v.room, k} : {kind: 'layer', room: v.room, k});
  }
});
// Wheel: scrolling scrubs the zoom itself, smoothed. Let go past halfway and it finishes; short of it, it springs back.
let wheelLock = 0, settleTimer;
function startScrub(dir) {
  const v = top();
  if (dir < 0) { if (stack.length < 2) return false; go(null, true); }
  else if (v.kind === 'museum' && hovered) go({kind: 'room', room: hovered}, true);
  else if (v.kind === 'room' && layerHover != null) go(layerHover === v.room.cut?.insideAt && v.room.inside ? {kind: 'inside', room: v.room, k: layerHover} : {kind: 'layer', room: v.room, k: layerHover}, true);
  else return false;
  return true;
}
function settle() {
  const tr = trans; if (!tr?.scrub) return;
  const done = tr.out ? tr.goal < .5 : tr.goal > .5;
  gsap.to(tr, {t: done === tr.out ? 0 : 1, duration: .7, ease: 'power3.out', overwrite: true, onComplete: () => {
    trans = null;
    if (!done) { // sprang back: undo the step and pick the room back up
      if (tr.out) stack.push(tr.inner); else stack.pop();
      if (top().kind === 'museum' && tr.inner.kind === 'room') setHover(tr.inner.room);
      updateText();
    }
  }});
}
addEventListener('wheel', e => {
  if (Math.abs(e.deltaY) < 1) return;
  if (motion.matches) { // reduced motion: one step per gesture, no scrubbing
    if (trans || performance.now() < wheelLock || Math.abs(e.deltaY) < 8) return;
    wheelLock = performance.now() + 900; startScrub(Math.sign(e.deltaY)) && Object.assign(trans, {goal: trans.out ? 0 : 1}) && settle(); return;
  }
  if (trans && !trans.scrub) return;
  if (!trans && !startScrub(Math.sign(e.deltaY))) return;
  trans.goal = Math.min(1, Math.max(0, trans.goal + e.deltaY / 700));
  gsap.to(trans, {t: trans.goal, duration: .6, ease: 'power3.out', overwrite: true});
  clearTimeout(settleTimer); settleTimer = setTimeout(settle, 160);
}, {passive: true});

// ---- Render loop on GSAP's ticker, so tweens and frames share one clock.
let dpr = 1;
function resize() { dpr = Math.min(devicePixelRatio, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
addEventListener('resize', resize); resize();
const label = $('#label');
gsap.ticker.add(() => {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, cv.width, cv.height);
  if (trans) drawTransition(trans.t); else drawView(top(), frameOf(top()));
  const v = top();
  if (!trans && v.kind === 'museum' && hovered) {
    const f = frameOf(v), b = hovered.heroBox;
    label.textContent = hovered.name; label.style.opacity = 1;
    label.style.left = f.x + (b.x + b.w / 2) * f.s + 'px'; label.style.top = Math.max(76, f.y + (hovered.top ?? b.y) * f.s - 10) + 'px';
  } else label.style.opacity = 0;
});
updateText();
window.__onion = () => ({depth: stack.length - 1, view: top().kind, room: top().room?.id, hover: hovered?.id, transitioning: !!trans,
  drops: Object.fromEntries(rooms.map(r => [r.id, r.set.layers.map(L => Math.round(L.drop))]))});
window.__lh = () => layerHover;
