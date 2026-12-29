'use strict';
// The same 84 lines draw everything on the site. Each shape says where every line runs:
// for line i at t (0 start, 1 end) it gives [x, y, width, tone, alpha] in design units, y downwards.

const LINES = 84;
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const TONE = { ink: 0, teal: 1, violet: 2, ochre: 3, green: 4, red: 5, blue: 6, soft: 7 };

// A smooth curve through points, measured so that it can be walked by distance.
function curveThrough(points, steps = 28) {
  const out = [];
  const at = i => points[clamp(i, 0, points.length - 1)];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(points[points.length - 1].slice());
  const dist = [0];
  for (let i = 1; i < out.length; i++) dist.push(dist[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  const length = dist[dist.length - 1];
  const find = s => {
    let lo = 0, hi = dist.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (dist[mid] <= s) lo = mid; else hi = mid; }
    return lo + clamp((s - dist[lo]) / (dist[hi] - dist[lo] || 1));
  };
  const point = s => {
    const f = find(clamp(s, 0, length)), i = Math.min(out.length - 2, Math.floor(f)), k = f - i;
    return [lerp(out[i][0], out[i + 1][0], k), lerp(out[i][1], out[i + 1][1], k)];
  };
  const nearest = p => {
    let best = 0, d = Infinity;
    out.forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; best = i; } });
    return dist[best];
  };
  return { length, point, nearest };
}

// Cuts a portrait out of its black background, so that several can stand in front of one another.
function cutout(image) {
  const w = image.width, h = image.height, canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0);
  const picture = g.getImageData(0, 0, w, h), px = picture.data;
  const seen = (x, y) => { const k = (y * w + x) * 4; return px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11 > 26; };
  const near = (list, r, pick) => list.map((_, y) => pick(...list.slice(Math.max(0, y - r), y + r + 1)));
  // how far the figure reaches from the middle on each row; a black agal leaves a gap that is closed again
  const reach = step => {
    let rows = Array.from({ length: h }, (_, y) => {
      for (let x = step > 0 ? 0 : w - 1, run = 0; x >= 0 && x < w; x += step) { run = seen(x, y) ? run + 1 : 0; if (run > 5) return (w / 2 - x) * step + 5; }
      return -w / 2;
    });
    rows = near(near(rows, 27, Math.max), 27, Math.min);
    for (let y = Math.round(h * 0.5); y < h; y++) rows[y] = Math.max(rows[y], rows[y - 1]);
    return near(rows, 4, (...r) => r.reduce((a, b) => a + b) / r.length);
  };
  const left = reach(1), right = reach(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[(y * w + x) * 4 + 3] = 255 * smooth(-1, 5, Math.min(x - w / 2 + left[y], w / 2 + right[y] - x));
  const pixels = new Uint8Array(px);
  // the coarse version also fades at the shoulders
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[(y * w + x) * 4 + 3] *= (1 - smooth(0.7, 0.96, y / h)) * (1 - smooth(0.3, 0.48, Math.abs(x / w - 0.5)));
  g.putImageData(picture, 0, 0);
  return { canvas, pixels, width: w, height: h };
}

// The outline of Saudi Arabia, longitude and latitude, drawn from Natural Earth 1:50m (public domain).
const SAUDI = ('52,19 51,18.9 50,18.7 49,18.6 48.2,18.2 47.8,17.7 47.5,17.3 47.4,17.1 47,16.95 46.7,17.3 46.1,17.25 45.4,17.3 45.2,17.4 44.4,17.4 43.9,17.3 43.5,17.5 '
  + '43.3,17.5 43.2,17.3 43.1,17 43.2,16.8 43.1,16.6 42.8,16.4 42.7,16.7 42.5,17 42.3,17.2 42.3,17.4 42.05,17.7 41.7,17.9 41.4,18.4 41.2,18.7 41.1,19.1 40.8,19.6 40.5,20 '
  + '40.1,20.3 39.7,20.4 39.5,20.7 39.1,21.3 39.1,21.7 39,22 39.1,22.4 39,22.8 38.8,23.05 38.5,23.6 38.1,24.1 37.6,24.3 37.2,24.8 37.2,25.1 36.9,25.65 36.7,26 36.5,26.1 '
  + '36.1,26.8 35.6,27.4 35.2,28 34.8,28.1 34.6,28.1 34.8,28.6 34.95,29.35 36,29.2 36.5,29.5 36.75,29.85 37.5,30 37.65,30.3 38,30.5 37,31.5 39,32 39.2,32.1 40.4,31.9 '
  + '41.3,31.5 42.1,31.1 42.9,30.5 43.8,29.85 44.7,29.2 46.4,29.1 47.4,29 47.7,28.5 48.4,28.55 48.8,27.9 48.8,27.7 49.2,27.5 49.3,27.3 49.5,27.15 50,26.8 50.15,26.65 '
  + '50,26.65 50.2,26.4 50.15,26.1 50.05,26.1 50.2,25.7 50.5,25.4 50.6,25 50.85,24.7 51.2,24.6 51.4,24.6 51.3,24.35 51.6,24.25 51.6,24.1 52,23.6 52.55,22.95 53.6,22.8 '
  + '55,22.63 55.2,22.7 55.65,22 55,20 54,19.65').split(' ').map(p => p.split(',').map(Number));

function buildShapes({ hw, hh, tall, dir, text, fonts, samples, faces }) {
  const M = samples, N = LINES;
  const half = i => i / (N - 1) * 2 - 1;

  const make = fn => {
    const data = new Float32Array(M * N * 4);
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const [x, y, w, tone, alpha] = fn(j / (M - 1), i, j);
      const k = (i * M + j) * 4;
      data[k] = x; data[k + 1] = y; data[k + 2] = w; data[k + 3] = tone + clamp(alpha) * 0.98;
    }
    return data;
  };

  // The guilloche seal: three woven bands around an empty middle.
  const rosette = () => make((t, i) => {
    const a = t * TAU, band = Math.floor(i / 28), k = (i % 28) / 28 * TAU;
    let r, tone;
    if (band === 0) { const f = i % 2 ? 1 : -1; r = 0.85 + (0.09 + 0.06 * Math.cos(6 * a)) * Math.sin(12 * a * f + k * 2); tone = TONE.teal; }
    else if (band === 1) { r = 0.6 + 0.13 * Math.sin(9 * a - k) + 0.035 * Math.sin(18 * a + 2 * k); tone = TONE.ink; }
    else { const f = i % 2 ? 1 : -1; r = 0.395 + 0.07 * Math.sin(10 * a * f + k * 2); tone = TONE.ochre; }
    return [Math.cos(a) * r * 30, Math.sin(a) * r * 30, 0.13, tone, 0.9];
  });

  // Liquidity: a river that parts in the middle to leave room for the words.
  const waves = () => {
    const gap = tall ? 27 : 15;
    return make((t, i) => {
      const k = half(i), side = k < 0 ? -1 : 1;
      const y = side * (gap + Math.pow(Math.abs(k), 1.25) * (hh * 1.08 - gap));
      const swell = Math.pow(0.5 + 0.5 * Math.sin(t * 11 + i * 0.42 + hash(i) * 1.5), 4);
      const tone = i % 9 === 4 ? TONE.blue : i % 7 === 2 ? TONE.ink : TONE.teal;
      return [(t * 2 - 1) * hw * 1.12, y, 0.1 + 0.55 * swell, tone, 0.95];
    });
  };

  const line = () => make((t, i) => [(t * 2 - 1) * hw * 1.12, half(i) * 0.12, 0.16, TONE.teal, 1]);

  // Banknote engraving: even rows that swell wherever the picture is bright.
  // paint draws that picture in white, in design units measured from the middle; style says what a row does there.
  const etch = (boxH, paint, style) => {
    const span = hw * 1.06, rows = N * 4, cols = 1024, pitch = boxH / N;
    const c = document.createElement('canvas'); c.width = cols; c.height = rows;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, cols, rows);
    g.setTransform(cols / (span * 2), 0, 0, rows / boxH, cols / 2, rows / 2);
    g.fillStyle = '#fff'; paint(g);
    const px = g.getImageData(0, 0, cols, rows).data;
    const ink = (x, i, plate = 0) => {
      const u = Math.round((x / span * 0.5 + 0.5) * (cols - 1));
      let sum = 0;
      for (let a = 0; a < 4; a++) for (let b = -1; b <= 1; b++) sum += px[((i * 4 + a) * cols + clamp(u + b, 0, cols - 1)) * 4 + plate];
      return sum / (12 * 255);
    };
    return make((t, i) => {
      const x = (t * 2 - 1) * span, k = half(i);
      const fade = (1 - smooth(0.72, 1, Math.abs(k))) * (1 - smooth(0.78, 1, Math.abs(t * 2 - 1)));
      return style({ x, real: x * dir, y: k * boxH / 2, k, dark: ink(x * dir, i), under: ink(x * dir, i, 1), fade, pitch });
    });
  };

  const engrave = word => {
    const arabic = /[\u0600-\u06ff]/.test(word), boxH = tall ? 50 : 56;
    return etch(boxH, g => {
      g.font = arabic ? `700 100px ${fonts.arabic}` : `400 100px ${fonts.numbers}`;
      g.direction = arabic ? 'rtl' : 'ltr'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      const m = g.measureText(word);
      const [L, R, A, D] = [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
      const size = Math.min((tall ? 80 : 132) / (L + R), boxH * 0.76 / (A + D));
      g.scale(size, size);
      g.fillText(word, (L - R) / 2, (A - D) / 2);
    }, ({ x, y, k, dark, fade, pitch }) => [
      x, y - 0.55 * pitch * dark + Math.sin(x * 0.09 + k * 2.2) * 0.8,
      lerp(0.07, pitch * 0.7, dark), dark > 0.5 ? TONE.ink : TONE.teal, lerp(0.42 * fade, 1, dark),
    ]);
  };

  // The frame of a medallion, the portrait sits inside it.
  const frame = () => make((t, i) => {
    const a = t * TAU, band = Math.floor(i / 28), k = (i % 28) / 28 * TAU, f = i % 2 ? 1 : -1;
    const [r, tone] = [
      [33 + (2.1 + 1.2 * Math.cos(8 * a)) * Math.sin(16 * a * f + k * 2), TONE.teal],
      [29 + 2.2 * Math.sin(14 * a - k) + 0.6 * Math.sin(28 * a + 2 * k), TONE.ink],
      [25.8 + 1.1 * Math.sin(20 * a * f + k * 2), TONE.ochre],
    ][band];
    return [Math.cos(a) * r, Math.sin(a) * r, 0.14, tone, 0.9];
  });

  // The Kingdom, a ripple that starts in Riyadh, and the towers of Riyadh that grow out of that same point.
  // rise: 0 is the map alone, 1 is the whole skyline. The map is painted in green and the towers in red, only to tell them apart.
  const mapUnit = (tall ? 58 : 69) / 15.9, [mapX, mapY] = tall ? [0, -14] : [31, 1];
  const onMap = (lon, lat) => [(lon - 45.1) * 0.9135 * mapUnit + mapX * dir, (24.25 - lat) * mapUnit + mapY];
  const [rx, ry] = onMap(46.7, 24.65), ground = ry + (tall ? 5.6 : 6.6), scale = tall ? 0.6 : 0.68;
  const towers = (g, rise) => {
    const shade = v => { g.fillStyle = `rgb(${v},0,0)`; };
    // everything comes up from under the ground line
    const on = (x, draw) => { g.save(); g.translate(x, 68 * (1 - rise)); draw(); g.restore(); };
    const block = (x, w, h, v, slant = 0) => on(x, () => { shade(v); g.beginPath(); g.moveTo(-w / 2, 1); g.lineTo(-w / 2, -h); g.lineTo(w / 2, -h - slant); g.lineTo(w / 2, 1); g.fill(); });
    g.save(); g.translate(rx, ground); g.scale(scale, scale);
    g.beginPath(); g.rect(-200, -200, 400, 201); g.clip();
    for (let x = -43, n = 0; x < 25; n++) {
      const w = 2.4 + hash(n + 2) * 4, far = 1 - Math.pow(Math.abs(x + 9) / 36, 2);
      g.save(); g.translate(0, 9 * (1 - Math.min(1, rise * 2))); shade(95 + 90 * hash(n * 1.3)); g.fillRect(x, -(1 + 8 * far * hash(n + 9)), w - 0.5, 12); g.restore(); x += w;
    }
    // the financial district
    [[-14, 5, 25, 120, 3], [-8.5, 4.6, 34, 165, -4], [8, 5, 38, 150, 4], [13.6, 5, 28, 115, -3]].forEach(([x, ...rest]) => block(-25 + x, ...rest));
    on(-25, () => {
      shade(245); g.beginPath();
      [[-4.6, 1], [-5.7, -22], [-4.5, -48], [-2.6, -59], [-0.4, -65], [1.4, -60], [3.4, -63], [4.6, -50], [5.7, -24], [4.6, 1]].forEach(p => g.lineTo(...p)); g.fill();
      g.lineWidth = 0.9; g.strokeStyle = '#280000';
      g.beginPath(); g.moveTo(-5.4, -20); g.lineTo(0.6, -61); g.moveTo(-3, 0); g.lineTo(1.4, -34); g.lineTo(4.6, -52); g.moveTo(1.4, -34); g.lineTo(3.6, 0); g.stroke();
    });
    // Al Faisaliah: four beams that meet over a globe of glass
    on(18, () => {
      shade(235); g.beginPath(); g.moveTo(-6.6, 1); g.quadraticCurveTo(-5.6, -23, 0, -48); g.quadraticCurveTo(5.6, -23, 6.6, 1); g.fill();
      shade(30); [-7, -15, -23].forEach(y => g.fillRect(-8, y, 16, 1));
      g.beginPath(); g.arc(0, -34, 3.3, 0, TAU); g.fill();
      shade(255); g.beginPath(); g.arc(0, -34, 2.3, 0, TAU); g.fill();
    });
    // Kingdom Centre and its open crown, right over the point on the map
    on(0, () => {
      shade(130); g.fillRect(-13, -5, 26, 6);
      shade(255); g.beginPath(); g.moveTo(-6.6, 1); g.quadraticCurveTo(-7.2, -30, -5.2, -54); g.lineTo(5.2, -54); g.quadraticCurveTo(7.2, -30, 6.6, 1); g.fill();
      shade(0); g.beginPath(); g.moveTo(-3.9, -51.8); g.lineTo(3.9, -51.8); g.bezierCurveTo(3.7, -42, 2, -35, 0, -35); g.bezierCurveTo(-2, -35, -3.7, -42, -3.9, -51.8); g.fill();
      shade(150); g.fillRect(1.5, -33, 1, 34);
    });
    g.restore();
  };
  const land = rise => etch(tall ? 104 : 86, g => {
    g.fillStyle = '#0f0'; g.beginPath(); SAUDI.forEach(p => g.lineTo(...onMap(...p))); g.closePath(); g.fill();
    if (rise) towers(g, rise);
  }, ({ x, real, y, k, dark, under, fade, pitch }) => {
    if (dark > 0.12) return [x, y, pitch * 0.8 * Math.min(1, dark * 1.15), dark > 0.42 ? TONE.ink : TONE.ochre, Math.min(1, dark * 1.4)];
    // seen flat the ripple is a circle, under the city it lies down on the ground
    const flat = Math.hypot(real - rx, y - ry), low = Math.hypot((real - rx) * 0.5, (y - ground) * 1.5);
    const d = lerp(flat, low, Math.min(1, rise * 1.6)), ripple = Math.exp(-d / 13) * under * smooth(2.6, 7, d);
    const dot = rise ? 0.36 : d < 3.4 ? 0.98 * smooth(3.4, 2.3, d) : d < 4.4 ? 0.1 : 0.42;
    return [
      x, y + Math.sin(x * 0.07 + k * 3) * 0.7 * (1 - under) + Math.sin(d * 0.95) * 1.5 * ripple,
      lerp(0.07, pitch * (dot + (d < 4.4 && !rise ? 0 : 0.3) * ripple), under),
      under < 0.5 ? TONE.teal : !rise && d < 3.6 ? TONE.ochre : TONE.green, lerp(0.3 * fade, 1 - 0.25 * Math.min(1, rise), under),
    ];
  });

  // One plate for all the rulers: six behind, King Salman and the Crown Prince in front. The order is the order in text.kings.
  const plates = text.kings.map((k, i) => {
    const lead = i > 5, put = (x, y, h, name, size) => ({ x, y, w: h / 1.2, h, lead, name, size });
    if (!tall) return lead
      ? put(i === 6 ? -14.5 : 14.5, -10.5, 62, 17, 4.5)
      : put([-69, -53.5, -37.5, 37.5, 53.5, 69][i], [-3.5, -5, -6.5, -6.5, -5, -3.5][i], 43, [15, 13.5, 12, 12, 13.5, 15][i], 3.1);
    const top = -hh + 12, all = hh * 2 - 56, small = all * 0.28, big = all * 0.385;
    if (lead) { const y = top + all * 0.635; return put(i === 6 ? -21 : 21, y + big / 2, big, y + big * 0.9, 4.2); }
    const y = top + (i < 3 ? 0 : all * 0.32);
    return put((i % 3 - 1) * 28, y + small / 2, small, y + small * 0.94, 3.4);
  });
  const PAINT = [0, 5, 1, 4, 2, 3, 6, 7];
  const court = () => etch(tall ? Math.min(hh * 2, 190) : 88, g => {
    g.fillStyle = '#000';
    PAINT.forEach(i => { const p = plates[i]; g.drawImage(faces[text.kings[i].face].canvas, p.x * dir - p.w / 2, p.y - p.h / 2, p.w, p.h); });
  }, ({ x, y, k, dark, fade, pitch }) => [
    x, y + Math.sin(x * 0.05 + k * 2) * 0.5, lerp(0.07, pitch * 0.72, dark), dark > 0.3 ? TONE.ink : TONE.teal, lerp(0.3 * fade, 1, Math.min(1, dark * 1.4)),
  ]);

  // Najm AI News: six streams of news run into one screen.
  const project = () => {
    const box = tall ? { x: -39, y: -hh + 17, w: 78, h: Math.min(72, hh * 0.8) } : { x: 14, y: -34, w: 60, h: 68 };
    const bands = Array.from({ length: 6 }, (_, b) => tall ? lerp(-hh * 0.9, hh * 0.1, b / 5) : 13.5 + b * 5.4);
    const enter = tall ? 0.16 : 0.42, tones = [TONE.teal, TONE.blue, TONE.green, TONE.ochre, TONE.violet, TONE.red];
    const data = make((t, i) => {
      const b = Math.floor(i / 14), k = i % 14, q = t / enter, r = i - 4, rows = N - 4, inner = 3;
      const rowY = i < 4 ? box.y : box.y + inner + r / (rows - 1) * (box.h - inner * 2);
      if (q < 1) {
        // the streams stay low under the words, then climb to their rows
        const x = lerp(-hw * 1.15, box.x, q);
        return [x, lerp(bands[b] + (k - 6.5) * 0.13, rowY, smooth(tall ? -hw * 1.15 : -15, box.x, x)), 0.13, tones[b], 0.9];
      }
      const f = clamp((t - enter) / (1 - enter));
      if (i < 4) {
        const o = i * 0.16, e = Math.floor(Math.min(3.999, f * 4)), g = f * 4 - e, X = box.x + o, Y = box.y + o, W = box.w - o * 2, H = box.h - o * 2;
        const [x, y] = [[X + W * g, Y], [X + W, Y + H * g], [X + W - W * g, Y + H], [X, Y + H - H * g]][e];
        return [x, y, 0.16, TONE.teal, 1];
      }
      const x = box.x + inner + f * (box.w - inner * 2), pitch = box.h / N;
      let wide = 0.12, a = 0, tone = TONE.ink;
      if (r < 17) {
        // the pulse of the market: three figures
        const card = Math.floor(Math.min(2.999, f * 3)), c = f * 3 - card, inside = c > 0.06 && c < 0.94;
        if (r === 0 || r === 16) { a = inside ? 0.9 : 0; tone = TONE.teal; }
        else if (r === 3) { a = c > 0.14 && c < 0.55 ? 1 : 0; wide = 0.3; tone = TONE.soft; }
        else if (r > 6 && r < 12) { const digit = (c - 0.14) * 7.4; a = c > 0.14 && c < 0.2 + 0.62 && digit % 1 > 0.22 ? 1 : 0; wide = pitch * 0.85; }
        else if (r === 14) { a = c > 0.14 && c < 0.7 ? 0.8 : 0; tone = tones[card]; wide = 0.2; }
      } else if (r > 19 && r < 37) {
        // the short brief, on a dark band
        const hole = (r === 25 || r === 26) ? f > 0.06 && f < 0.52 : r === 31 ? f > 0.06 && f < 0.8 && Math.sin(f * 60) > -0.8 : false;
        a = hole ? 0 : 0.9; wide = pitch * 0.5; tone = TONE.teal;
      } else if (r > 39) {
        // the news itself
        const item = Math.floor((r - 40) / 8), at = (r - 40) % 8, word = Math.sin(f * 58 + r * 5) + Math.sin(f * 33 + r * 2.3) > -1;
        if (at === 1) { a = f < 0.12 ? 1 : 0; tone = tones[(item * 2 + 1) % 6]; wide = pitch * 0.8; }
        else if (at === 3) { a = f < 0.5 + 0.35 * hash(item + 1) && word ? 1 : 0; wide = pitch * 0.72; }
        else if (at === 5) { a = f < 0.75 + 0.2 * hash(item + 4) && word ? 0.8 : 0; tone = TONE.soft; wide = 0.24; }
        else if (at === 7) { a = 0.35; tone = TONE.teal; }
      }
      return [x, rowY, wide, tone, a];
    });
    return { data, box, bands, enter };
  };

  // Two studies, two strands, one line.
  const braid = () => make((t, i) => {
    const n = N / 2, s = i < n ? 1 : -1, k = (i % n) / (n - 1) * 2 - 1;
    const wide = (tall ? 24 : 17) * (1 - smooth(0.16, 0.74, t));
    const turn = Math.max(0, t - 0.22) * TAU * 1.9;
    const x = (t * 2 - 1) * hw * 1.12;
    const y = -s * wide * Math.cos(turn) + (1.1 + wide * 0.17) * Math.sin(k * 1.5 + t * 13);
    const own = s > 0 ? TONE.ochre : TONE.blue;
    return [x, y, 0.13, t > 0.6 + 0.28 * hash(i) ? TONE.teal : own, 0.92];
  });

  // A rope of lines along a curve that opens into rings where something is told.
  const rope = (curve, rings, { core, tones }) => {
    const weigh = s => rings.reduce((sum, r) => sum + 6 * Math.exp(-Math.pow((s - r.s) / (r.R * 1.05), 4)), 1);
    const K = 6000, sum = new Float64Array(K + 1);
    for (let i = 1; i <= K; i++) sum[i] = sum[i - 1] + weigh((i - 0.5) / K * curve.length);
    const walk = new Float64Array(M);
    for (let j = 0, i = 0; j < M; j++) {
      const goal = j / (M - 1) * sum[K];
      while (i < K && sum[i + 1] < goal) i++;
      walk[j] = Math.min(1, (i + (goal - sum[i]) / (sum[Math.min(K, i + 1)] - sum[i] || 1)) / K) * curve.length;
    }
    const along = Array.from(walk, s => {
      const [x, y] = curve.point(s), a = curve.point(s - 0.6), b = curve.point(s + 0.6);
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      return { s, x, y, nx: -dy / d, ny: dx / d };
    });
    const data = make((t, i, j) => {
      const p = along[j], k = half(i), side = k < 0 ? -1 : 1;
      let off = core * Math.sin(k * 1.55 + p.s * 0.045 + hash(i) * 0.5);
      let nearest = 0, best = Infinity;
      rings.forEach((r, n) => {
        const q = (p.s - r.s) / r.R;
        if (Math.abs(p.s - r.s) < best) { best = Math.abs(p.s - r.s); nearest = n; }
        if (Math.abs(q) < 1.12) {
          const h = r.R * Math.sqrt(Math.max(0, 1 - q * q));
          const lace = 0.86 + 0.13 * Math.sin((i % 2 ? 7 : -7) * Math.acos(clamp(q, -1, 1)) + Math.abs(k) * TAU);
          off = lerp(off, side * h * lace, 1 - smooth(0.985, 1.1, Math.abs(q)));
        }
      });
      const tone = i % 4 === 1 ? TONE.ink : tones[nearest % tones.length];
      return [p.x + p.nx * off, p.y + p.ny * off, 0.14, tone, 0.95];
    });
    // where a distance along the curve falls in t
    const when = s => { let j = 0; while (j < M - 1 && walk[j] < s) j++; return j / (M - 1); };
    return { data, when };
  };

  // The career: stations climb away from each other like a chart that keeps rising.
  const career = () => {
    const count = text.career.length, stations = [], pts = [];
    const R = tall ? 15 : 13;
    for (let n = 0; n < count; n++) {
      const [x, y] = tall ? [0, n * 122] : [n * 136, -n * 46];
      const side = n % 2 ? -1 : 1;
      stations.push({ x, y, R });
      if (tall) {
        // the last station has more to say
        const deep = n === count - 1 ? 10 : 0;
        if (!n) pts.push([-hw * 1.3, y - 70], [-hw * 0.5, y - 52], [-6, y - 34]);
        pts.push([0, y - 19], [0, y - 15], [0, y - 8], [0, y], [0, y + 8], [0, y + 15], [side * 5, y + 18], [side * 20, y + 21.5], [side * (hw - 6), y + 31], [side * (hw - 4.5), y + 60], [side * (hw - 10), y + 78 + deep], [side * 10, y + 90 + deep]);
        if (n === count - 1) pts.push([0, y + 112], [0, y + 170]);
      } else {
        if (!n) pts.push([-150, y], [-60, y], [-30, y]);
        pts.push([x - 17, y], [x - 13, y], [x - 7, y], [x, y], [x + 7, y], [x + 13, y], [x + 17, y + 2], [x + 23, y + 13], [x + 32, y + 21], [x + 50, y + 23.5], [x + 84, y + 23.5], [x + 102, y + 17], [x + 111, y - 8]);
        if (n === count - 1) pts.push([x + 122, y - 50], [x + 170, y - 110]);
      }
    }
    const curve = curveThrough(pts);
    const rings = stations.map(s => ({ s: curve.nearest([s.x, s.y]), R: s.R }));
    const tones = [TONE.ochre, TONE.violet, TONE.green, TONE.red, TONE.blue, TONE.teal];
    const { data, when } = rope(curve, rings, { core: 2.3, tones });
    stations.forEach((s, n) => {
      const exit = tall ? [s.x + (n % 2 ? -1 : 1) * (hw - 10), s.y + 78] : [s.x + 102, s.y + 17];
      s.reach = when(curve.nearest(exit));
      s.t = when(rings[n].s);
    });
    return { data, stations, tones };
  };

  // The approval line: one rope through five tools.
  const chain = () => {
    const R = tall ? Math.min(11.5, hh * 0.125) : 13, step = R * 2 + (tall ? 3 : 3.4);
    const spots = text.tools.map((_, n) => { const d = (n - 2) * step; return tall ? [0, d + 3] : [d, 2]; });
    // on a phone the rope ends short of the words above and under it
    const far = tall ? step * 2.5 + 1 : hw * 1.15;
    const curve = tall ? curveThrough([[0, 3 - far], [0, 3 - far * 0.4], [0, 3 + far * 0.4], [0, 3 + far]]) : curveThrough([[-far, 2], [-far * 0.4, 2], [far * 0.4, 2], [far, 2]]);
    const rings = spots.map(p => ({ s: curve.nearest(p), R }));
    return { data: rope(curve, rings, { core: 1.5, tones: [TONE.teal, TONE.blue, TONE.violet, TONE.green, TONE.ochre] }).data, spots, R };
  };

  // Six areas of reporting, six kinds of chart, 14 lines each. Drawings, not data.
  const charts = () => {
    const w = tall ? 36 : 40, h = tall ? Math.min(25, hh * 0.27) : 19;
    const spots = Array.from({ length: 6 }, (_, n) => tall
      ? [(n % 2 ? 1 : -1) * 21.5, (Math.floor(n / 2) - 1) * (h + 15) + 6]
      : [(n % 3 - 1) * 49, (n < 3 ? 0 : 1) * 32 - 11]);
    const tones = [TONE.teal, TONE.blue, TONE.green, TONE.ochre, TONE.red, TONE.violet];
    const data = make((t, i) => {
      const n = Math.floor(i / 14), k = i % 14, f = k / 13, [cx, cy] = spots[n];
      const left = -w / 2, base = h / 2;
      let x, y, a = 0.95, wide = 0.2;
      if (n === 0) {
        x = left + t * w;
        const crest = 0.55 + 0.25 * Math.sin(t * 7) + 0.18 * Math.sin(t * 15 + 1);
        y = base - h * crest * (k + 1) / 14; wide = k === 13 ? 0.55 : 0.16;
      } else if (n === 1) {
        const tallness = 0.35 + 0.6 * Math.abs(Math.sin(k * 1.7 + 0.6)) * (0.6 + 0.4 * f);
        x = left + (k + 0.5) / 14 * w; y = base - t * h * tallness; wide = 1.5;
      } else if (n === 2) {
        x = left + t * w; y = base - h * (0.06 + 0.9 * Math.pow(t, 1.1 + f * 2.2)); wide = k === 0 ? 0.55 : 0.16;
      } else if (n === 3) {
        const r = h * (0.27 + 0.23 * f), sweep = -Math.PI / 2 + t * TAU * 0.76;
        x = Math.cos(sweep) * r; y = Math.sin(sweep) * r; wide = 0.26;
      } else if (n === 4) {
        const mid = 0.25 + 0.5 * f + 0.13 * Math.sin(k * 2.3), body = 0.09 + 0.09 * hash(k + 3);
        x = left + (k + 0.5) / 14 * w; const q = (t - 0.5) * (body * 2 + 0.2);
        y = base - h * clamp(mid + q, 0, 1); wide = Math.abs(q) < body * 0.6 ? 1.5 : 0.18;
      } else {
        x = left + t * w; y = base - h * (k + 0.5) / 14;
        const col = Math.floor(t * 16), on = hash(col * 7.3 + k * 1.9) * (0.5 + 0.5 * Math.sin(col * 0.5 + 1));
        const gap = Math.abs((t * 16) % 1 - 0.5) < 0.36;
        wide = gap ? lerp(0.12, h / 14 * 0.8, on) : 0.03; a = gap ? 0.4 + 0.6 * on : 0;
      }
      // each drawing reads the same way in both languages, only their order follows the language
      return [cx + x * dir, cy + y, wide, tones[n], a];
    });
    return { data, spots, h };
  };

  // Seven certificates, seven seals.
  const seals = () => {
    const f = tall ? Math.min(1, hh / 92) : 1, R = tall ? 18.5 * f : 15.4;
    const spots = tall
      ? [[-21, -50], [21, -50], [-21, -9], [21, -9], [-21, 32], [21, 32], [0, 72]].map(([x, y]) => [x, y * f])
      : [[-54, -10], [-18, -10], [18, -10], [54, -10], [-36, 24], [0, 24], [36, 24]];
    const lobes = [12, 9, 14, 10, 16, 8, 11];
    const tones = [TONE.teal, TONE.violet, TONE.red, TONE.blue, TONE.ochre, TONE.green, TONE.ink];
    const data = make((t, i) => {
      const n = Math.floor(i / 12), k = i % 12, a = t * TAU + n, [cx, cy] = spots[n];
      const r = k < 10 ? 0.86 + 0.13 * Math.sin(lobes[n] * a + k / 10 * TAU) : k === 10 ? 0.7 : 0.67;
      return [cx + Math.cos(a) * r * R, cy + Math.sin(a) * r * R, k < 10 ? 0.15 : 0.22, tones[n], 0.95];
    });
    return { data, spots, R, tones };
  };

  // The résumé itself: a front page, and the second one behind it.
  const page = () => {
    const h = tall ? Math.min(62, hh * 0.72) : 66, w = h * 0.707;
    const n = N / 2;
    const data = make((t, i) => {
      const back = i >= n, k = i % n;
      const lean = back ? 0.1 : -0.035, sx = back ? 5 : 0, sy = back ? -1.5 : 0;
      let x, y, wide = 0.16, a = back ? 0.5 : 1, tone = back ? TONE.teal : TONE.ink;
      if (k < 5) {
        // the edge of the paper
        const o = k * 0.16, q = t * 4, e = Math.floor(Math.min(3.999, q)), f = Math.min(1, q - e);
        const W = w / 2 - o, H = h / 2 - o;
        [x, y] = [[lerp(-W, W, f), -H], [W, lerp(-H, H, f)], [lerp(W, -W, f), H], [-W, lerp(H, -H, f)]][e];
        tone = TONE.teal;
      } else {
        const row = k - 5, rows = n - 5, L = -w / 2 + w * 0.09, W = w * 0.82;
        y = -h / 2 + h * 0.06 + row / (rows - 1) * h * 0.86;
        const head = row === 0 || row === 1, title = !head && row % 7 === 3, rule = row === 6;
        const part = head ? 0.62 : title ? 0.34 : rule ? 1 : 0.62 + 0.36 * hash(row * 3.1 + (back ? 9 : 0));
        x = L + t * W * part;
        // gaps between the words
        const word = Math.sin(t * part * 62 + row * 5) + Math.sin(t * part * 37 + row * 2.3);
        wide = head ? 0.95 : title ? 0.7 : rule ? 0.12 : 0.34;
        if (!head && !rule && !title && word < -0.95) a = 0;
        if (title) tone = TONE.teal;
        // the second page shows only its edge, the first one covers the rest
        if (back) a = 0;
      }
      const c = Math.cos(lean), s = Math.sin(lean);
      return [(x * c - y * s + sx) * dir, x * s + y * c + sy, wide, tone, a];
    });
    return { data, w, h };
  };

  const [c, ch, ct, se, pg, pr] = [career(), chain(), charts(), seals(), page(), project()];
  const data = {
    rosette: rosette(), frame: frame(), home: land(0), rise: land(0.45), land: land(1), court: court(), waves: waves(), line: line(), braid: braid(),
    career: c.data, chain: ch.data, charts: ct.data, project: pr.data, seals: se.data, page: pg.data,
  };
  text.numbers.forEach((n, i) => { data[`number${i}`] = engrave(n.big); });
  return { data, plates, paint: PAINT, spot: [rx, ry], ground, career: c, chain: ch, charts: ct, project: pr, seals: se, page: pg };
}
