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

export function splitLayers(img, spec) {
  const W = img.naturalWidth, H = img.naturalHeight, ox = spec.ox || 0, shapes = spec.layers;
  // Pixels outside every outline join the layer whose height band they sit in (not the base),
  // so stray edges travel with their own layer instead of staying behind.
  const topOf = sh => sh === 'rest' ? H : sh.ellipse ? sh.ellipse[1] - sh.ellipse[3] : Math.min(...sh.map(p => p[1]));
  const tops = shapes.map(topOf);
  const layers = shapes.map((shape, k) => {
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
  });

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
