'use strict';
// The score: what the lines are, what the words say, and when. Time is counted in screens scrolled.

(() => {
  const root = document.documentElement, $ = id => document.getElementById(id);
  const FONTS = { arabic: '"Reem Kufi"', latin: 'Gloock', numbers: '"Abril Fatface"', body: '"Readex Pro"' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const END = 24.8;

  // when each part holds still; between two parts the lines turn from one into the other
  const T = {
    name: [0, 0.2],
    // one scene: the map, night falls on it, and Riyadh grows out of its heart
    home: [0.75, 0.95], dusk0: 0.98, rise: 1.28, land: [1.6, 2.15],
    // one plate: the light passes over the rulers, then all of them are lit
    court: [2.6, 5.05], light: [2.74, 2.92, 3.1, 3.28, 3.46, 3.64, 3.84, 4.22], all: 4.6,
    dawn0: [5.35, 5.45], flow: [5.9, 6.9], dusk: [7.2, 7.3],
    numbers: [7.75, 8.27, 8.79, 9.31, 9.83], numberHold: 0.3,
    dawn: [10.45, 10.55], study: [11, 11.95],
    career: [12.4, 17.55], stop: n => 12.55 + n * 0.72, stopHold: n => n > 4 ? 0.62 : 0.38, over: [16.85, 17.25],
    dusk2: [17.85, 17.95], auto: [18.4, 19.6], tools: 19, charts: [20.05, 20.75], project: [21.2, 21.95],
    dawn2: [22.25, 22.35], seals: [22.8, 23.45], dusk3: [23.75, 23.85], end: [24.35, END + 1],
  };
  const NIGHTS = [[T.dusk0, 1], [T.dawn0[0], 0], [T.dusk[0], 1], [T.dawn[0], 0], [T.dusk2[0], 1], [T.dawn2[0], 0], [T.dusk3[0], 1]];
  // where each piece of the sound begins
  const SCENES = [[0, 'open'], [0.45, 'land'], [2.35, 'court'], [5.2, 'waves'], [7.35, 'numbers'], [10.6, 'study'], [12.25, 'career'],
    [18, 'tech'], [19.8, 'charts'], [20.95, 'project'], [22.35, 'seals'], [23.9, 'end'], [END + 0.01, 'end']];
  let stage, lang = 'ar', D = -1, text = CONTENT.ar, art, faces, track = [], labels = [], gate = [];
  let S = 0, speed = 0, time = 0, last = 0, chosen = false, intro = 0, fresh = 1, leave = 0, stamped = 0, whole = -1, lit = -1, stir = 1, skipped = false;
  const lean = { ar: 0, en: 0, hot: null };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };

  const inOut = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const out = x => 1 - Math.pow(1 - clamp(x), 3);

  /* ---------- the lines ---------- */

  function careerView(s) {
    const { stations } = art.career, tall = stage.tall, hh = stage.half[1];
    const at = n => tall ? { x: 0, y: stations[n].y + 34, z: 1 } : { x: stations[n].x + 50, y: stations[n].y + 5, z: 1 };
    const count = stations.length;
    let v = at(0);
    for (let n = 1; n < count; n++) {
      const a = T.stop(n - 1) + T.stopHold(n - 1), b = T.stop(n), q = (s - a) / (b - a);
      if (q <= 0) break;
      const k = inOut(q), from = at(n - 1), to = at(n);
      v = { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k), z: 1 - 0.14 * Math.sin(clamp(q) * Math.PI) };
    }
    const far = inOut((s - T.over[0]) / (T.over[1] - T.over[0]));
    if (far > 0) {
      const lastStop = stations[count - 1];
      const all = tall
        ? { x: 0, y: 0, z: 1 }
        : { x: lastStop.x / 2 + 30, y: lastStop.y / 2 - 22, z: 0.178 };
      if (tall) { all.z = (hh * 2 - 78) / lastStop.y; all.y = (hh - 60) / all.z; }
      const z = Math.exp(lerp(Math.log(v.z), Math.log(all.z), far));
      // move in step with the scale, so that the zoom stays centred
      const k = Math.abs(all.z - v.z) > 1e-4 ? (1 / z - 1 / v.z) / (1 / all.z - 1 / v.z) : far;
      v = { x: lerp(v.x, all.x, k), y: lerp(v.y, all.y, k), z };
    }
    return v;
  }
  function careerPlace(s) { const v = careerView(s); return [-v.x * v.z * D, -v.y * v.z, v.z, 0]; }
  function careerReach(s) {
    const { stations } = art.career;
    let r = stations[0].reach;
    for (let n = 1; n < stations.length; n++) r = lerp(r, stations[n].reach, smooth(T.stop(n - 1) + T.stopHold(n - 1) - 0.05, T.stop(n) + 0.16, s));
    return lerp(r, 1.01, smooth(T.over[0], T.over[1], s));
  }

  // the seal of the choice opens into the frame of the portrait
  const introPlace = () => {
    const tall = stage.tall, k = inOut(intro / 0.62);
    const from = tall ? [0, 0, 0.98] : [0, 0, 0.92], to = tall ? [0, -stage.half[1] * 0.27, 1] : [-40 * D, 0, 1];
    const pull = (lean.ar - lean.en) * 3 * (1 - k);
    return [
      lerp(from[0] + (tall ? 0 : pull), to[0], k), lerp(from[1] - (tall ? pull : 0), to[1], k),
      lerp(from[2], to[2], k) * (1 + 0.05 * Math.sin(k * Math.PI)), time * 0.055 + k * 2.4 * D + S * 0.5 * D,
    ];
  };

  function buildTrack() {
    const whole = [0, 1.01], none = [0, 0.05, 0, 0], tall = stage.tall, hh = stage.half[1];
    const still = (shape, [from, to], extra = {}) => ({ shape, from, to, flip: D, swell: none, window: () => whole, place: () => [0, 0, 1, 0], ...extra });
    const pageY = tall ? -hh + 15 + art.page.h / 2 : 1, ground = () => [mouse.sx, mouse.sy, 1, 0];
    track = [
      still('frame', [-1, T.name[1]], { flip: 1, place: introPlace }),
      still('home', T.home, { place: ground }), still('rise', [T.rise, T.rise], { place: ground }), still('land', T.land, { place: ground }),
      still('court', T.court),
      still('line', T.dawn0),
      still('waves', T.flow, { swell: [tall ? 3.6 : 3, 0.05, 0.6, 3.1], place: () => [mouse.sx * 1.5, mouse.sy, 1, 0] }),
      still('line', T.dusk),
      ...text.numbers.map((_, i) => still(`number${i}`, [T.numbers[i], T.numbers[i] + T.numberHold], {
        swell: [0.4, 0.07, 0.8, 1.5], place: () => [mouse.sx * 1.2, (tall ? -8 : -5) + mouse.sy, 1, 0],
      })),
      still('line', T.dawn),
      still('braid', T.study, { swell: [0.5, 0.06, 0.8, 1] }),
      still('career', T.career, { place: careerPlace, window: s => [0, careerReach(s)] }),
      still('line', T.dusk2),
      still('chain', T.auto), still('charts', T.charts, { swell: [0.12, 0.1, 0.9, 2] }),
      still('project', T.project),
      still('line', T.dawn2),
      still('seals', T.seals, { place: () => [mouse.sx, mouse.sy, 1, 0] }),
      still('line', T.dusk3),
      still('page', T.end, {
        // on download the page slides away and a new one is drawn
        place: () => {
          const away = leave < 0.5 ? Math.pow(leave * 2, 3) * hh * 2.4 : 0;
          return [(tall ? 0 : 39 * D) + mouse.sx * 1.4, pageY + mouse.sy + away + Math.sin(time * 0.8) * 0.5, 1, 0];
        },
        window: () => [0, leave >= 0.5 ? out((leave - 0.5) * 2) * 1.01 : 1.01],
      }),
    ];
  }

  function threadAt(s) {
    let i = track.findIndex(k => s <= k.to);
    if (i < 0) i = track.length - 1;
    let a = track[i], b = a, mix = 0;
    if (s < a.from) { b = a; a = track[i - 1]; mix = (s - a.to) / (b.from - a.to); }
    if (intro < 0.66 && i === 0) { a = { ...track[0], shape: 'rosette' }; b = track[0]; mix = clamp(intro / 0.66); }
    const freeze = k => ({ shape: k.shape, place: k.place(s), flip: k.flip, swell: k.swell, window: k.window(s) });
    const auto = smooth(T.auto[0] - 0.4, T.auto[0], s) * (1 - smooth(T.auto[1], T.auto[1] + 0.3, s));
    const ride = smooth(T.career[0], T.career[0] + 0.3, s) * (1 - smooth(T.career[1], T.career[1] + 0.2, s));
    const news = smooth(T.project[0] - 0.2, T.project[0], s) * (1 - smooth(T.project[1], T.project[1] + 0.2, s));
    // Riyadh sends out a wave of light, and behind the rulers light runs along the lines
    const beat = calm ? 0 : smooth(T.home[0] - 0.12, T.home[0], s) * (1 - smooth(T.land[1], T.land[1] + 0.2, s)), [rx, ry] = art.spot;
    const royal = smooth(T.court[0], T.court[0] + 0.3, s) * (1 - smooth(T.court[1], T.court[1] + 0.2, s));
    return {
      a: freeze(a), b: freeze(b), mix, time, frame: Math.floor(time * 12), boil: calm ? 0 : 1, opacity: 1 - 0.45 * royal, ring: [rx + mouse.sx, ry + mouse.sy, time / 2.6 % 1, beat],
      swirl: calm ? 0 : 0.34, pulse: auto > 0 ? [auto, 0.34, 2, 0] : ride > 0 ? [ride * 0.8, 0.12, 3, 0] : news > 0 ? [news * 0.8, 0.3, 2, art.project.enter] : royal > 0 ? [royal * 0.6, 0.1, 1, 0] : [0, 0, 1, 0],
    };
  }

  /* ---------- the words ---------- */

  function buildLabels() {
    labels.forEach(l => stage.forget(l.word)); labels = [];
    const tall = stage.tall, [hw, hh] = stage.half, pick = (wide, high) => tall ? high : wide;
    const display = lang === 'ar' ? FONTS.arabic : FONTS.latin, bold = lang === 'ar' ? 700 : 400;
    // when: [[starts to come, is there], [starts to go, is gone]], or 'intro' with its moment and the way out
    const add = (words, at, look, when) => {
      const align = look.align || 'center', opening = when[0] === 'intro';
      const l = {
        look: { font: display, weight: bold, ...look, align }, x: at[0], y: at[1],
        in: when[0], out: opening ? when.slice(1) : when[1] || [99, 100],
        follow: look.follow, tone: look.tone ?? TONE.ink, seed: labels.length * 3.7,
      };
      l.word = stage.word(words, l.look, D);
      // hung from its first line, for texts that may run over several
      if (look.hang) l.y += l.word.h / 2 - l.word.pad;
      labels.push(l);
    };
    const body = { font: FONTS.body, weight: 400 }, start = pick('start', 'center');

    // opening
    add(pick(text.name.replace(' ', '\n'), text.name), pick([4, -4], [0, hh * 0.27 + 2]), { size: 21, fit: pick(Math.min(76, hw - 8), 82), align: start, leading: 1.14 }, ['intro', 0.42, 0.35, 0.75]);
    add(text.hint, pick([4, 26], [0, hh - 22]), { ...body, size: pick(4.4, 5), align: start, tone: TONE.teal }, ['intro', 0.74, 0.1, 0.4]);

    // where I come from: one sentence, written while the map and then the city take shape
    const landOut = [T.land[1], T.land[1] + 0.18];
    add(text.land[0], pick([-70, -15], [0, 29]), { size: pick(10.4, 9), fit: pick(54, 82), align: start }, [[T.home[0] - 0.25, T.home[0]], landOut]);
    add(text.land[1], pick([-70, 4], [0, 45.5]), { size: pick(10.4, 9), fit: pick(54, 82), align: start, leading: 1.3 }, [[T.rise - 0.02, T.land[0] + 0.02], landOut]);

    // the rulers: a name is written when the light reaches the portrait, and stays
    const courtOut = [T.court[1], T.court[1] + 0.15];
    text.kings.forEach((k, i) => {
      const p = art.plates[i], when = [[T.light[i] - 0.1, T.light[i] + 0.06], courtOut], wide = p.lead ? pick(28, 40) : pick(15.2, 26), x = p.lead ? Math.sign(p.x) * pick(15.6, 21.5) : p.x;
      add(k.name, [x, p.name], { size: p.size, fit: wide }, when);
      add(k.sub, [x, p.name + p.size * 0.72], { ...body, size: p.lead ? pick(2.5, 2.7) : pick(2.3, 2.7), wrap: wide, fit: wide, hang: true, leading: 1.2, tone: p.lead ? TONE.teal : TONE.soft }, when);
    });
    add(text.legacy[0], [0, pick(31, hh - 31)], { size: pick(6.6, 7), fit: pick(130, 82) }, [[2.84, 3.12], courtOut]);
    add(text.legacy[1], [0, pick(39.4, hh - 21.5)], { size: pick(6.6, 7), fit: pick(130, 82) }, [[3.86, 4.16], courtOut]);
    // liquidity
    const [f0, f1] = T.flow;
    add(text.flow[0], [0, 0], { size: pick(13, 11), fit: pick(128, 82), wrap: pick(0, 72) }, [[f0 - 0.15, f0 + 0.05], [f0 + 0.4, f0 + 0.5]]);
    add(text.flow[1], [0, 0], { size: pick(13, 11), fit: pick(128, 82), wrap: pick(0, 72) }, [[f0 + 0.48, f0 + 0.66], [f1, f1 + 0.18]]);

    // numbers
    text.numbers.forEach((n, i) => add(n.say, [0, pick(31, 32)], { ...body, size: pick(6.4, 6), fit: 130, wrap: pick(0, 72) },
      [[T.numbers[i] - 0.1, T.numbers[i] + 0.06], [T.numbers[i] + T.numberHold, T.numbers[i] + T.numberHold + 0.1]]));

    // study
    const st = text.study, [a0, a1] = T.study, parted = pick([a1, a1 + 0.2], [a0 + 0.4, a0 + 0.5]);
    add(st.a, pick([-70, -29], [0, -44]), { size: 9.5, align: start, tone: TONE.ochre, fit: 80 }, [[a0 - 0.2, a0], parted]);
    add(st.b, pick([-70, 28], [0, 42]), { size: 9.5, align: start, tone: TONE.blue, fit: 80 }, [[a0, a0 + 0.2], parted]);
    add(st.end, pick([40, -11], [0, -38]), { size: pick(8.4, 9.5), tone: TONE.teal, fit: pick(64, 80) }, [pick([a0 + 0.3, a0 + 0.52], [a0 + 0.5, a0 + 0.66]), [a1, a1 + 0.2]]);

    // career
    text.career.forEach((c, n) => {
      const s = art.career.stations[n], a = T.stop(n), tone = art.career.tones[n];
      const when = [[a - 0.14, a + 0.04], [a + T.stopHold(n), a + T.stopHold(n) + 0.1]], follow = 'career';
      const place = (wide, high) => pick([s.x + 26, s.y + wide], [s.x, s.y + high]);
      add(c.year, [s.x, s.y], { font: FONTS.numbers, weight: 400, size: pick(6.4, 7.4), follow, tone }, when);
      add(c.title, place(-17, 34), { size: pick(10, 9.4), fit: pick(92, 66), align: start, follow }, when);
      add(c.at, place(-7, 43.5), { ...body, weight: 600, size: pick(4.7, 4.5), fit: pick(92, 66), align: start, follow, tone }, when);
      add(c.did, place(-1.6, 48.5), { ...body, size: pick(3.7, n > 4 ? 3.45 : 4), wrap: pick(c.did.includes('\n') ? 0 : 80, n > 4 ? 71 : 66), fit: pick(77, 71), align: start, follow, hang: true, leading: 1.36 }, when);
    });
    add(text.careerEnd, pick([-70, -22], [0, -hh + 25]), { size: pick(12, 9.6), align: start, fit: pick(84, 80), leading: 1.25 },
      [[T.over[1] - 0.22, T.over[1] + 0.02], [T.career[1], T.career[1] + 0.2]]);

    // ideas first, then the tools that carry them out, in the same five rings
    const ch = art.chain, [b0, b1] = T.auto, bm = T.tools, edge = tall ? ch.spots[4][1] + ch.R : 0, over = [bm - 0.08, bm + 0.02], after = [b1, b1 + 0.18];
    const head = pick([0, -28], [0, -(hh + edge) / 2 + 5]), foot = pick([0, 29], [0, (hh + edge) / 2 + 1]);
    [[text.ideas, text.fields, b0 - 0.25, over], [text.auto, text.tools, bm - 0.02, after]].forEach(([say, rings, from, gone]) => {
      add(say.title, head, { size: pick(11, 9.4), fit: pick(130, 82) }, [[from, from + 0.2], gone]);
      rings.forEach((w, n) => add(w, ch.spots[n], { ...body, weight: 600, size: pick(4.1, 3.9), fit: ch.R * 1.35, leading: 1.2 },
        [[from + 0.06 + n * 0.035, from + 0.2 + n * 0.035], gone]));
      add(say.say, foot, { ...body, size: pick(5.4, 4.8), wrap: pick(0, 78), fit: pick(134, 82) }, [[from + 0.14, from + 0.32], gone]);
    });
    // dashboards
    const ct = art.charts, top = ct.spots[0][1] - ct.h / 2, [c0, c1] = T.charts;
    add(text.charts.title, pick([0, -35], [0, top - 21]), { size: 8.6, fit: pick(120, 82) }, [[c0 - 0.25, c0], [c1, c1 + 0.2]]);
    add(text.charts.say, pick([0, -26.5], [0, top - 10]), { ...body, size: pick(4.3, 4), wrap: pick(0, 78), fit: pick(120, 82), tone: TONE.soft }, [[c0 - 0.15, c0 + 0.08], [c1, c1 + 0.2]]);
    text.charts.names.forEach((w, n) => add(w, [ct.spots[n][0], ct.spots[n][1] + ct.h / 2 + 4], { ...body, weight: 600, size: pick(3.8, 4.1) },
      [[c0 - 0.1 + n * 0.05, c0 + 0.12 + n * 0.05], [c1, c1 + 0.2]]));

    // the project
    const pr = art.project, [p0, p1] = T.project, w = text.project, under = pr.box.y + pr.box.h, way = [p1, p1 + 0.2];
    add(w.tag, pick([-70, -33], [0, under + 8]), { ...body, weight: 600, size: pick(4.2, 4.2), fit: pick(58, 82), align: start, tone: TONE.teal }, [[p0 - 0.25, p0 - 0.05], way]);
    add(w.title, pick([-70, -24.5], [0, under + 18]), { size: pick(11.5, 11), fit: pick(58, 82), align: start }, [[p0 - 0.2, p0], way]);
    add(w.say, pick([-70, -11.5], [0, under + 30.5]), { ...body, size: pick(4.1, 4.5), wrap: pick(62, 74), align: start }, [[p0 - 0.12, p0 + 0.08], way]);
    root.style.setProperty('--project-y', pick(-3.2, under + 39));
    if (!tall) w.sources.forEach((name, n) => add(name, [-70, pr.bands[n] - 2.7], { ...body, size: 2.7, fit: 40, align: start, tone: TONE.soft }, [[p0 - 0.1 + n * 0.05, p0 + 0.1 + n * 0.05], way]));

    // certificates
    const se = art.seals, [d0, d1] = T.seals, big = se.R / 15.4;
    add(text.seals.title, pick([0, -35], [0, se.spots[0][1] - se.R - 11]), { size: pick(9, 9.4), fit: 82 }, [[d0 - 0.25, d0], [d1, d1 + 0.2]]);
    text.seals.items.forEach(([name, by], n) => {
      const when = [[d0 - 0.15 + n * 0.05, d0 + 0.02 + n * 0.05], [d1, d1 + 0.2]], [x, y] = se.spots[n], two = name.includes('\n');
      add(name, [x, y - (two ? 2 : 1.6) * big], name.length < 5 ? { font: FONTS.latin, weight: 400, size: 6.4 * big, fit: 16 * big } : { ...body, weight: 600, size: 3 * big, fit: 17.4 * big, leading: 1.25 }, when);
      add(by, [x, y + (two ? 4.4 : 4) * big], { ...body, size: 2.35 * big, fit: 15 * big, tone: se.tones[n] === TONE.ink ? TONE.soft : se.tones[n] }, when);
    });

    // the end
    const pageBottom = tall ? -hh + 15 + art.page.h : 0;
    add(text.end.title, pick([-68, -18.5], [0, pageBottom + 15]), { size: pick(12.5, 10), align: start, fit: 78, leading: 1.25 }, [[T.end[0] - 0.22, T.end[0] + 0.05]]);
    root.style.setProperty('--end-y', pick(3.5, pageBottom + 30));

    // the choice at the very beginning, always in both languages
    gate.forEach(l => stage.forget(l.word));
    gate = [['ar', 'العربية', 'اختر لغتك', -1], ['en', 'English', 'Choose your language', 1]].flatMap(([id, name, ask, dir]) => {
      const x = pick((hw + 28) / 2 * -dir, 0), y = pick(0, id === 'ar' ? -54 : 50);
      const face = id === 'ar' ? { font: FONTS.arabic, weight: 700, size: 15 } : { font: FONTS.latin, size: 12.4 };
      return [
        { id, x, y: y - 2, dir, word: stage.word(name, { ...face, align: 'center' }, dir), tone: TONE.ink },
        { id, x, y: y + 9.5, dir, word: stage.word(ask, { ...body, size: 3.9, align: 'center' }, dir), tone: TONE.soft },
      ];
    });
  }

  function drawLabels(s) {
    const frame = Math.floor(time * 12);
    for (const l of labels) {
      let came, gone;
      if (l.in === 'intro') {
        const [at, from, to] = l.out;
        came = chosen ? clamp((intro - at) / 0.22) : 0; gone = smooth(from, to, s);
      } else { came = clamp((s - l.in[0]) / (l.in[1] - l.in[0])); gone = clamp((s - l.out[0]) / (l.out[1] - l.out[0])); }
      came *= fresh;
      if (came <= 0 || gone >= 1) { l.was = null; continue; }

      let x = l.x * D, y = l.y, scale = 1;
      if (l.follow === 'career') { const p = careerPlace(s); x = p[0] + l.x * D * p[2]; y = p[1] + l.y * p[2]; scale = p[2]; }
      const { w, h, pad } = l.word;
      if (l.look.align === 'center') x -= w * scale / 2;
      else x += D > 0 ? -pad * scale : (pad - w) * scale;
      y -= h * scale / 2;
      if (!l.follow) y += (1 - out(came)) * 2.4 - gone * gone * 3;

      const pos = [x, y], reach = 7;
      const motion = l.was && !calm ? pos.map((v, i) => clamp((v - l.was[i]) * 0.8, -reach, reach)) : [0, 0];
      l.was = pos;
      stage.label({
        word: l.word, x, y, scale, tone: l.tone, motion, dir: D, seed: l.seed + frame % 9,
        blur: calm ? 0 : (1 - out(came)) * 1.7 + gone * 2.4, wipe: calm ? 1 : out(came), opacity: (calm ? came : smooth(0, 0.5, came)) * (1 - gone),
      });
    }
    const left = 1 - smooth(0, 0.16, intro);
    if (left > 0) for (const l of gate) {
      const mine = lean[l.id], other = lean[l.id === 'ar' ? 'en' : 'ar'], going = chosen ? 1 - left : 0;
      const scale = 1 + mine * 0.07 + going * (l.id === lang ? 0.25 : -0.1);
      stage.label({
        word: l.word, x: l.x - l.word.w * scale / 2, y: l.y - l.word.h * scale / 2, scale, dir: l.dir, seed: frame % 9, motion: [0, 0], wipe: 1,
        tone: mine > 0.5 ? TONE.teal : l.tone, blur: other * 0.35 + going * 2, opacity: left * (1 - other * 0.55),
      });
    }
  }

  /* ---------- the portraits ---------- */

  // which ruler the light is on: -1 none yet, 8 all of them
  const lightAt = s => s < T.court[0] - 0.1 || s > T.court[1] + 0.05 ? -1 : s >= T.all - 0.04 ? 8 : T.light.filter(t => s >= t - 0.06).length - 1;

  function drawPhotos(s, night) {
    const frame = Math.floor(time * 12);
    const mine = smooth(0.5, 0.92, intro) * (1 - smooth(T.name[1], T.name[1] + 0.3, s));
    if (mine > 0) {
      const p = introPlace(), size = 48.6 * p[2];
      stage.photo({ face: 'me', x: p[0], y: p[1], w: size, h: size, develop: mine, night, frame, round: true, plates: true });
    }
    // the whole plate is there from the start, in the shade; the light moves from one to the next, and at the end falls on all
    const all = smooth(T.all - 0.12, T.all + 0.12, s), gone = 1 - smooth(T.court[1], T.court[1] + 0.2, s);
    if (s > T.court[0] - 0.4 && gone > 0) for (const i of art.paint) {
      const { x, y, w, h, lead } = art.plates[i], k = text.kings[i], next = T.light[i + 1] ?? T.all;
      const on = smooth(T.light[i] - 0.14, T.light[i] + 0.03, s) * (1 - smooth(next - 0.1, next + 0.08, s)), seen = smooth(T.light[i], T.light[i] + 0.2, s);
      const light = lerp(lerp(0.12 + 0.24 * seen, 1, on), lead ? 1 : 0.72, all), late = lead ? 0 : 0.05 * (i < 3 ? 2 - i : i - 3);
      const develop = smooth(T.court[0] - 0.18 + late, T.court[0] + 0.06 + late, s) * gone;
      const near = 1 + (lead ? 0.03 : 0.02) * on, drift = lead ? 1.5 : 0.6;
      if (develop > 0) stage.photo({ face: k.face, x: x * D + mouse.sx * drift, y: y + mouse.sy * drift * 0.5, w: w * near, h: h * near, develop, night, frame, plates: k.face === 'mbs', lit: light });
    }
  }
  /* ---------- the page around the canvas ---------- */

  function nameSound() {
    const say = Sound.on ? text.ui.soundOff : text.ui.soundOn;
    $('sound').setAttribute('aria-label', say); $('sound').title = say;
  }

  function fillPage() {
    root.lang = lang; root.dir = text.dir; document.title = text.title;
    $('other').textContent = text.ui.other; $('other').lang = lang === 'ar' ? 'en' : 'ar';
    $('skip').textContent = text.ui.skip;
    nameSound();
    const request = CV_REQUEST[lang];
    $('download').href = LINKS.email + '?subject=' + encodeURIComponent(request.subject) + '&body=' + encodeURIComponent(request.body);
    $('download').querySelector('span').textContent = text.ui.download; $('meta').textContent = text.ui.meta;
    for (const k of Object.keys(LINKS)) { const a = $(`to-${k}`); a.textContent = text.ui[k]; a.href = LINKS[k]; }

    // the same story as plain text, for screen readers, search engines and browsers without WebGL
    const el = (tag, words) => { const e = document.createElement(tag); e.textContent = words.replace(/\n/g, ' '); return e; };
    const list = items => { const u = document.createElement('ul'); u.append(...items.map(i => el('li', i))); return u; };
    const parts = [
      [0, el('h1', text.name)],
      [T.home[0], el('p', text.land.join(' '))],
      [T.court[0], el('p', text.legacy.join(' ')), list(text.kings.map(k => `${k.name}, ${k.sub}`))],
      [T.flow[0], ...text.flow.map(f => el('p', f))],
      [T.numbers[0], list(text.numbers.map(n => `${n.big} ${n.say}`))],
      [T.study[0], el('h2', `${text.study.a} ${text.study.b}`), el('p', text.study.end)],
      [T.stop(0), el('h2', text.careerEnd), list(text.career.map(c => `${c.year}: ${c.title}, ${c.at}. ${c.did}`))],
      [T.auto[0], el('h2', text.ideas.title), el('p', text.ideas.say), list(text.fields), el('h2', text.auto.title), el('p', text.auto.say), list(text.tools)],
      [T.charts[0], el('h2', text.charts.title), el('p', text.charts.say), list(text.charts.names)],
      [T.project[0], el('h2', text.project.title), el('p', `${text.project.tag}. ${text.project.say}`), list(text.project.sources)],
      [T.seals[0], el('h2', text.seals.title), list(text.seals.items.map(i => i.join(', ')))],
      [T.end[0], el('h2', text.end.title)],
    ];
    $('story').replaceChildren(...parts.map(([at, ...nodes]) => {
      const s = document.createElement('section'); s.style.setProperty('--at', at); s.append(...nodes); return s;
    }));
  }

  function build() {
    text = CONTENT[lang]; D = text.dir === 'rtl' ? -1 : 1;
    const [hw, hh] = stage.half;
    art = buildShapes({ hw, hh, tall: stage.tall, dir: D, text, fonts: FONTS, samples: stage.samples, faces });
    stage.setShapes(art.data);
    buildTrack(); buildLabels(); fillPage();
    root.classList.toggle('tall', stage.tall);
    root.style.setProperty('--u', `${stage.unit}px`);
  }

  function choose(id, quick) {
    if (chosen) return;
    const change = id !== lang; lang = id;
    if (change) build();
    chosen = true; lean.hot = null; root.classList.add('chosen');
    if (quick || calm) intro = 1;
    // a real press on the page is what lets a browser play sound
    if (!quick && !Sound.on) { root.classList.toggle('loud', Sound.toggle()); nameSound(); }
    Sound.chime();
  }
  function swap() { lang = lang === 'ar' ? 'en' : 'ar'; build(); fresh = calm ? 1 : 0; }

  let sizeW = 0, sizeH = 0;
  function measure(force) {
    const w = root.clientWidth, h = stage.canvas.clientHeight || innerHeight;
    if (!w || !h || (!force && w === sizeW && h === sizeH)) return;
    const keep = sizeH ? scrollY / sizeH : 0;
    sizeW = w; sizeH = h; stage.resize(w, h); build();
    if (chosen && keep) scrollTo(0, keep * h);
  }

  // which paper is showing, and how far the next one has opened from the middle line
  function nightAt(s) {
    let from = 0, to = 0, done = 1;
    for (const [at, value] of NIGHTS) { if (s < at) break; from = to; to = value; done = clamp((s - at) / 0.5); }
    return { from, to, done, open: calm ? Number(done > 0.5) : Math.pow(done, 1.7) };
  }

  function draw(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!calm) time += dt;
    const goal = chosen ? clamp(scrollY / sizeH, 0, END) : 0, before = S;
    S = calm ? goal : S + (goal - S) * (1 - Math.exp(-dt / 0.09));
    if (Math.abs(goal - S) < 0.0003) S = goal;
    speed = lerp(speed, (S - before) / (dt || 1), 0.4);
    if (chosen && intro < 1) intro = Math.min(1, intro + dt / 2.9);
    if (fresh < 1) fresh = Math.min(1, fresh + dt / 0.7);
    if (leave > 0) { leave += dt / 1.9; if (leave >= 1) leave = 0; }
    for (const id of ['ar', 'en']) lean[id] += ((lean.hot === id ? 1 : 0) - lean[id]) * (1 - Math.exp(-dt / 0.1));
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt / 0.35)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt / 0.35));

    const sky = nightAt(S), night = lerp(sky.from, sky.to, smooth(0, 0.35, sky.done)), thread = threadAt(S);
    // stir: how much is moving. The colour fringe, the streaks and the grain follow it and settle when the scene does
    const between = Math.sin(clamp(thread.mix) * Math.PI), moving = clamp(Math.abs(speed) * 1.5);
    const wish = calm ? 0 : clamp(Math.max(Math.abs(speed) * 0.42, between * (0.12 + 0.5 * moving), chosen && intro < 1 ? 0.6 * Math.sin(intro * Math.PI) : 0, leave > 0 ? 0.6 : 0, (1 - fresh) * 0.5));
    stir += (wish - stir) * (1 - Math.exp(-dt / (wish > stir ? 0.07 : 0.3)));
    if (stir < 0.004) stir = 0;
    stage.begin(sky.from, sky.to, sky.open, night);
    stage.thread(thread);
    drawPhotos(S, night);
    drawLabels(S);
    stage.finish({
      frame: Math.floor(time * 12), from: sky.from, to: sky.to, open: sky.open,
      fringe: calm ? 0 : 0.06 + stir * 3, flash: 0, stir,
    });

    root.classList.toggle('night', (sky.done > 0.9 ? sky.to : sky.from) === 1);
    root.classList.toggle('open', intro > 0.7);
    root.classList.toggle('shown', S > T.project[0] - 0.05 && S < T.project[1] + 0.05);
    root.classList.toggle('ended', S > T.end[0] - 0.12);
    if (skipped && S === goal) { skipped = false; $('download').focus({ preventScroll: true }); }
    if (S !== before) $('progress').style.transform = `scaleY(${(S / END).toFixed(4)})`;
    hear(thread.mix, sky);
  }

  // tells the sound where the story is; it works the same way in both directions
  function hear(mix, sky) {
    const n = Math.max(0, SCENES.findIndex(([at]) => S < at) - 1), [from, scene] = SCENES[n], to = SCENES[n + 1][0];
    const light = lightAt(S), passed = T.numbers.filter(t => S >= t).length, station = text.career.filter((_, i) => S >= T.stop(i)).length;
    const part = scene === 'court' ? light : scene === 'numbers' ? passed - 1 : scene === 'career' ? (S >= T.over[0] ? 6 : station - 1) : scene === 'tech' ? Number(S >= T.tools) : 0;
    Sound.follow({ scene, q: clamp((S - from) / (to - from)), part, speed, night: sky.open > 0.5 ? sky.to : sky.from, mix: clamp(mix) });
    // when somebody jumps over half the story, it does not all sound at once
    const quiet = Math.abs(speed) > 7;
    const landed = passed + station + text.seals.items.filter((_, i) => S >= T.seals[0] + i * 0.05).length;
    if (landed !== stamped && !quiet) {
      const back = landed < stamped, count = scene === 'numbers' ? passed : scene === 'career' ? station : landed - passed - station;
      Sound.land(scene, back ? count : count - 1, back);
    }
    // the last station gives way to the whole road
    if (part === 6 && whole === 5 && !quiet) Sound.climb();
    whole = scene === 'career' ? part : -1;
    stamped = landed;
    if (light !== lit && light >= 0 && !quiet) { const p = art.plates[light]; Sound.herald(light, p ? p.x * D / stage.half[0] : 0, light < lit); }
    lit = light;
  }
  function tick(now) {
    requestAnimationFrame(tick);
    const goal = chosen ? clamp(scrollY / sizeH, 0, END) : 0;
    const busy = goal !== S || stir > 0.01 || (chosen && intro < 1) || fresh < 1 || leave > 0 || (!chosen && lean.hot);
    // at rest the scene breathes at 24 drawings a second, that is enough and it saves the battery
    if (!busy && now - last < (calm ? 250 : 1000 / 24 - 4)) return;
    draw(now);
  }

  async function begin() {
    history.scrollRestoration = 'manual'; scrollTo(0, 0);
    root.style.setProperty('--len', END);
    try { stage = new Stage($('stage'), Math.min(innerWidth, screen.width) < 700 ? 400 : 512); }
    catch (e) {
      console.warn(e.message); root.classList.add('plain', 'chosen', 'open', 'ended');
      const show = id => { lang = id; text = CONTENT[id]; fillPage(); };
      show(navigator.language.startsWith('ar') ? 'ar' : 'en'); $('other').onclick = () => show(lang === 'ar' ? 'en' : 'ar');
      return;
    }
    const pictures = Promise.all(Object.entries(FACES).map(async ([id, src]) => { const i = new Image(); i.src = src; await i.decode(); return [id, i]; })).then(Object.fromEntries);
    const wanted = [['700', FONTS.arabic, 'إبراهيم'], ['400', FONTS.latin, 'Ibrahem'], ['400', FONTS.numbers, '500M+'],
      ['400', FONTS.body, 'مدير Manager'], ['600', FONTS.body, 'مدير Manager']];
    const fonts = Promise.all(wanted.map(([w, f, t]) => document.fonts.load(`${w} 40px ${f}`, t))).catch(() => {});
    const late = await Promise.race([fonts.then(() => false), new Promise(r => setTimeout(r, 4500, true))]);
    faces = await pictures;
    for (const k of CONTENT.ar.kings) faces[k.face] = cutout(faces[k.face]);
    stage.setPhotos(faces);
    measure(true);
    if (late) fonts.then(() => build());

    addEventListener('resize', () => measure());
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || calm) return;
      mouse.x = (e.clientX / innerWidth - 0.5) * 2; mouse.y = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });
    for (const id of ['ar', 'en']) {
      const b = $(`pick-${id}`);
      b.onclick = () => choose(id);
      b.onpointerenter = b.onfocus = () => { lean.hot = id; };
      b.onpointerleave = b.onblur = () => { if (lean.hot === id) lean.hot = null; };
    }
    $('other').onclick = swap;
    $('skip').onclick = () => { scrollTo(0, END * sizeH); skipped = true; };
    $('sound').onclick = () => { root.classList.toggle('loud', Sound.toggle()); nameSound(); };
    $('download').onclick = () => { if (!calm && !leave) leave = 0.001; Sound.chime(); };
    document.addEventListener('visibilitychange', () => Sound.rest(document.hidden));
    stage.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });

    root.classList.add('ready');
    const asked = new URLSearchParams(location.search).get('lang');
    if (asked === 'ar' || asked === 'en') choose(asked, true);
    requestAnimationFrame(t => { last = t; tick(t); });
  }
  begin();
})();
