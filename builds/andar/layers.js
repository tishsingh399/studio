// Cut an exploded isometric render into its floating layers using hand-traced outlines.
// Outlines are listed bottom layer first; where outlines overlap, the higher layer keeps the pixels
// (seen from above, an upper layer sits in front of the one below). The base takes whatever is left.
// At full separation the layers recompose the original render exactly.
const STEP = 2;

function shapePath(g, s, ox) {
  g.beginPath();
  if (s.ellipse) { const [cx, cy, rx, ry] = s.ellipse; g.ellipse(cx + ox, cy, rx, ry, 0, 0, Math.PI * 2); }
  else s.forEach(([x, y], i) => i ? g.lineTo(x + ox, y) : g.moveTo(x + ox, y));
  g.closePath();
}

// Where the render's layers float apart with clear gaps, cut along the gaps instead: each separate piece is a
// layer, bottom first. Specks join the piece nearest above or below them. spec.split: [k, outline] cuts piece k in
// two where its layers touch (the part inside the outline becomes the layer above).
function islandLayers(img, spec) {
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, c = Object.assign(document.createElement('canvas'), {width: W, height: H});
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, W, H).data, lab = new Int32Array(W * H).fill(-1), comps = [];
  for (let s0 = 0; s0 < W * H; s0++) {
    if (d[s0 * 4 + 3] < 60 || lab[s0] >= 0) continue;
    const id = comps.length, st = [s0]; lab[s0] = id; let n = 0, y0 = H, y1 = 0;
    while (st.length) { const i = st.pop(), x = i % W, y = (i / W) | 0; n++; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const j of [x + 1 < W ? i + 1 : -1, x > 0 ? i - 1 : -1, y + 1 < H ? i + W : -1, y > 0 ? i - W : -1]) if (j >= 0 && lab[j] < 0 && d[j * 4 + 3] >= 60) { lab[j] = id; st.push(j); } }
    comps.push({n, y0, y1});
  }
  const big = comps.map((c, id) => ({...c, id})).filter(c => c.n >= 400).sort((a, b) => b.y1 - a.y1); // bottom first
  const home = new Int32Array(comps.length);
  comps.forEach((c, id) => { const m = (c.y0 + c.y1) / 2; home[id] = big.reduce((best, b, k) => Math.abs((b.y0 + b.y1) / 2 - m) < Math.abs((big[best].y0 + big[best].y1) / 2 - m) ? k : best, 0); });
  big.forEach((b, k) => home[b.id] = k);
  const masks = big.map(() => new ImageData(W, H));
  for (let i = 0; i < W * H; i++) if (lab[i] >= 0) { const m = masks[home[lab[i]]].data; m[i * 4 + 3] = 255; }
  // Anti-aliased edge pixels below the threshold go with the piece next to them.
  for (let i = 0; i < W * H; i++) if (lab[i] < 0 && d[i * 4 + 3]) { const x = i % W;
    for (const j of [x + 1 < W ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W < W * H ? i + W : -1, i - W]) if (j >= 0 && lab[j] >= 0) { masks[home[lab[j]]].data[i * 4 + 3] = 255; break; } }
  const layers = masks.map(m => { const L = Object.assign(document.createElement('canvas'), {width: W, height: H}); L.getContext('2d').putImageData(m, 0, 0); return L; });
  if (spec.split) {
    const [k, outline] = spec.split, upper = Object.assign(document.createElement('canvas'), {width: W, height: H}), ug = upper.getContext('2d');
    ug.drawImage(layers[k], 0, 0); ug.globalCompositeOperation = 'destination-in'; shapePath(ug, outline, spec.ox || 0); ug.fill();
    const lg = layers[k].getContext('2d'); lg.globalCompositeOperation = 'destination-out'; shapePath(lg, outline, spec.ox || 0); lg.fill();
    layers.splice(k + 1, 0, upper);
  }
  return layers.map(L => { const g2 = L.getContext('2d'); g2.globalCompositeOperation = 'source-in'; g2.drawImage(img, 0, 0); return {canvas: L}; });
}

export function splitLayers(img, spec) {
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, ox = spec.ox || 0, shapes = spec.layers;
  if (spec.islands) return measure(img, spec, islandLayers(img, spec));
  // Pixels outside every outline join the layer whose height band they sit in (not the base),
  // so stray edges travel with their own layer instead of staying behind.
  const topOf = sh => sh === 'rest' ? H : sh.ellipse ? sh.ellipse[1] - sh.ellipse[3] : Math.min(...sh.map(p => p[1]));
  const tops = shapes.map(topOf);
  return measure(img, spec, shapes.map((shape, k) => {
    const c = Object.assign(document.createElement('canvas'), {width: W, height: H}), g = c.getContext('2d');
    g.fillStyle = '#000';
    const bandTop = k ? tops[k] : (shapes.length > 1 ? tops[1] : 0), bandBottom = k ? tops[k - 1] === H ? (shapes.length > 1 ? tops[1] : H) : tops[k - 1] : H;
    g.fillRect(0, k === shapes.length - 1 ? 0 : bandTop, W, (k ? bandBottom : H) - (k === shapes.length - 1 ? 0 : bandTop));
    g.globalCompositeOperation = 'destination-out';
    for (const sh of shapes) if (sh !== 'rest') { shapePath(g, sh, ox); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    if (shape !== 'rest') { shapePath(g, shape, ox); g.fill(); }
    g.globalCompositeOperation = 'destination-out';
    for (const up of shapes.slice(k + 1)) { shapePath(g, up, ox); g.fill(); }
    g.globalCompositeOperation = 'source-in';
    g.drawImage(img, 0, 0);
    return {canvas: c};
  }));
}

function measure(img, spec, layers) {
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;

  // Rows of solid pixels per column, to work out how far each layer drops to rest on the one below.
  const w = Math.ceil(W / STEP), h = Math.ceil(H / STEP);
  const probe = Object.assign(document.createElement('canvas'), {width: w, height: h}), pg = probe.getContext('2d', {willReadFrequently: true});
  const cols = layers.map(L => {
    pg.clearRect(0, 0, w, h); pg.drawImage(L.canvas, 0, 0, w, h);
    const a = pg.getImageData(0, 0, w, h).data, top = new Int32Array(w).fill(-1), bot = new Int32Array(w).fill(-1);
    let y0 = h, y1 = 0, x0 = w, x1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 100) {
      if (top[x] < 0) top[x] = y; bot[x] = y; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x;
    }
    L.box = {x: x0 * STEP, y: y0 * STEP, w: (x1 - x0 + 1) * STEP, h: (y1 - y0 + 1) * STEP};
    // Keep only the layer's own rectangle: smaller canvases draw faster, with shadows.
    const crop = Object.assign(document.createElement('canvas'), {width: L.box.w, height: L.box.h});
    const cg = crop.getContext('2d', {willReadFrequently: true}); cg.drawImage(L.canvas, -L.box.x, -L.box.y); L.canvas = crop;
    L.alpha = cg.getImageData(0, 0, crop.width, crop.height).data; // for pointing at a layer
    return {top, bot};
  });
  let drop = 0;
  layers.forEach((L, k) => {
    if (k) {
      let gap = Infinity;
      for (let x = 0; x < w; x++) if (cols[k].bot[x] >= 0 && cols[k - 1].top[x] >= 0) gap = Math.min(gap, cols[k - 1].top[x] - cols[k].bot[x]);
      if (!isFinite(gap)) gap = (layers[k - 1].box.y - (L.box.y + L.box.h)) / STEP;
      drop += Math.max(gap * STEP, 0) + spec.settle;
    }
    L.drop = drop;
  });
  return {layers, base: layers[0].box};
}
