'use strict';
// The music of the story, played with Web Audio.
// Most of the journey is quiet and is made here: a felt piano, a harp, a small bell, over a slow warm chord.
// From the map of Saudi Arabia to the last of the rulers a recording is played, audio/saudi.m4a, which the owner of this site brought.
// Its rights belong to whoever made it. Without the file a song written for this site takes its place: drums in a slow six, oud, strings and low voices.
// The quiet music is written in D and sounds in C, the key of the recording, so one can take over from the other without a jolt.

const Sound = (() => {
  const STEP = 0.21, BAR = 16; // a sixteenth of the quiet music, about 71 beats a minute
  const PULSE = 0.17, SIX = 12; // half an eighth of the song, twelve in a bar
  // The recording was cut so that it goes round without a seam: what is heard at the end of the loop is what was heard at its start.
  const TUNE = { file: 'audio/saudi.m4a', loop: [2.94, 30.94] }; // in seconds
  let tune = null, playing = null, leaving = null, out; // tune is null while the file is on its way, and false when there is none
  let ctx, master, notes, pad, warm, room, air, sea, sweep, wave, throat, drift, tremble, on = false;
  let scene = '', part = -2, q = 0, go = 0, still = 0, step = 0, base = 0, next = 0, before = 0, theme = -999, mark = 0, turnAt = -1, verse = 'A';
  let held = '', holding = [];

  const pitch = m => 440 * Math.pow(2, (m - 71) / 12);
  const much = (a, b) => a + (b - a) * go;

  /* ---------- the instruments ---------- */

  // over: strength of each overtone. ring: seconds until it has mostly gone. fade: how much sooner the overtones go. rise: softness of the touch.
  // apart: how far the two strings of a pair are from each other, in cents
  const KINDS = {
    felt: { over: [1, 0.3, 0.1, 0.035, 0.012], ring: 1.35, fade: 0.6, rise: 0.014, apart: 0.9 },
    harp: { over: [1, 0.42, 0.15, 0.07, 0.03], ring: 0.8, fade: 0.8, rise: 0.006, apart: 0.9 },
    bell: { over: [1, 0.05, 0, 0.06], ring: 1.1, fade: 0.9, rise: 0.007, apart: 0.9 },
    oud: { over: [1, 0.72, 0.42, 0.26, 0.16, 0.09, 0.05], ring: 0.62, fade: 0.5, rise: 0.004, apart: 2.6 },
  };
  // a drum skin sounds in several heights at once: [height, strength, seconds]
  const SKINS = {
    dum: { modes: [[84, 1, 0.34], [134, 0.5, 0.18], [180, 0.28, 0.11], [226, 0.16, 0.08]], bend: 0.32, slap: 0.1, tone: 900, size: 1.3 },
    tak: { modes: [[232, 0.8, 0.07], [371, 0.4, 0.05], [498, 0.22, 0.035]], bend: 0.06, slap: 0.3, tone: 1700, size: 0.4 },
  };
  const bank = {}, RATE = 24000;

  // one struck string, worked out once and then replayed at nearby heights
  function cast(kind, m) {
    const name = kind + m;
    if (bank[name]) return bank[name];
    const { over, ring, fade, rise, apart } = KINDS[kind], long = ring * Math.pow(2, (62 - m) / 26), size = Math.round(RATE * Math.min(6, long * 4.5));
    const buffer = new AudioBuffer({ length: size, sampleRate: RATE, numberOfChannels: 1 }), d = buffer.getChannelData(0);
    const total = over.reduce((a, b) => a + b, 0) * 2;
    // two strings a hair apart, so the note breathes as it dies away
    for (const cents of [-apart, apart]) over.forEach((level, i) => {
      const k = i + 1, f = pitch(m + cents / 100) * k * (1 + 0.00012 * k * k), w = 2 * Math.PI * f / RATE;
      if (!level || f > RATE * 0.42) return;
      const c = Math.cos(w), s = Math.sin(w), life = long / (1 + fade * i), d1 = Math.exp(-1 / (RATE * life * 0.5)), d2 = Math.exp(-1 / (RATE * life * 1.5));
      let x = 1, y = 0, e1 = 0.68 * level / total, e2 = 0.32 * level / total;
      for (let n = 0; n < size; n++) { const z = x * c - y * s; y = x * s + y * c; x = z; e1 *= d1; e2 *= d2; d[n] += y * (e1 + e2); }
    });
    const up = Math.round(RATE * rise), down = Math.round(size * 0.15);
    for (let n = 0; n < up; n++) d[n] *= 0.5 - 0.5 * Math.cos(Math.PI * n / up);
    for (let n = 0; n < down; n++) d[size - 1 - n] *= n / down;
    return bank[name] = buffer;
  }
  function stretch(kind) {
    if (bank[kind]) return bank[kind];
    const { modes, bend, slap, tone, size } = SKINS[kind], length = Math.round(RATE * size);
    const buffer = new AudioBuffer({ length, sampleRate: RATE, numberOfChannels: 1 }), d = buffer.getChannelData(0), k = 1 - Math.exp(-2 * Math.PI * tone / RATE);
    const turn = modes.map(() => 0); let y = 0, z = 0;
    for (let n = 0; n < length; n++) {
      const t = n / RATE, pull = 1 + bend * Math.exp(-t * 34);
      modes.forEach(([f, level, life], i) => { turn[i] += 2 * Math.PI * f * pull / RATE; d[n] += 0.55 * level * Math.sin(turn[i]) * Math.exp(-t / life); });
      y += k * (hash(n * 0.731) * 2 - 1 - y); z += k * (y - z);
      d[n] = (d[n] + z * slap * 3 * Math.exp(-t * 60)) * Math.min(1, t / 0.003) * Math.min(1, (size - t) * 12);
    }
    return bank[kind] = buffer;
  }
  // they are prepared one by one while the page is idle, so that no note has to wait
  const later = window.requestIdleCallback || (f => setTimeout(f, 80)), todo = [() => stretch('dum'), () => stretch('tak')];
  for (const [kind, from, to] of [['oud', 57, 81], ['felt', 42, 81], ['harp', 48, 87], ['bell', 66, 90]]) for (let m = from; m <= to; m += 3) todo.push(() => cast(kind, m));
  setTimeout(function more() { if (!todo.length) return; todo.shift()(); later(more); }, 900);
  setTimeout(() => fetch(TUNE.file).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b)).then(b => { tune = b; }, () => { tune = false; }), 300);

  const side = (pan, to) => { const p = new StereoPannerNode(ctx, { pan: clamp(pan, -0.8, 0.8) }); p.connect(to); return p; };

  function hit(kind, m, t, level, pan = 0) {
    const near = 3 * Math.round(m / 3), touch = hash(m * 0.37 + step * 1.7), g = new GainNode(ctx, { gain: level * (0.9 + 0.2 * touch) });
    const o = new AudioBufferSourceNode(ctx, { buffer: cast(kind, near), playbackRate: Math.pow(2, (m - near) / 12) });
    // a soft touch is also a darker one
    o.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1100 + level * 6500, Q: 0.3 })).connect(g).connect(side(pan, notes));
    o.start(t + touch * 0.012);
  }
  const roll = (kind, list, t, level, gap = 0.09, pan = 0) => list.forEach((m, i) => hit(kind, m, t + i * gap, level, pan + (i / Math.max(1, list.length - 1) - 0.5) * 0.4));

  // a line of drummers, never quite together
  function drum(kind, t, level, men = 3) {
    for (let i = 0; i < men; i++) {
      const o = new AudioBufferSourceNode(ctx, { buffer: stretch(kind), playbackRate: 1 + (i - 1) * 0.045 + 0.02 * hash(step + i) });
      o.connect(new GainNode(ctx, { gain: level / Math.sqrt(men) })).connect(side((i - (men - 1) / 2) * 0.55, notes)); o.start(t + hash(step * 1.3 + i * 7) * 0.016);
    }
  }

  // a voice that is held: it grows, sings and lets go
  function hold(m, t, length, level, pan, sound, detune, grow, out) {
    const g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(level, t, grow); g.gain.setTargetAtTime(0, t + length, 0.4);
    for (const cents of detune) { const o = new OscillatorNode(ctx, { frequency: pitch(m), detune: cents }); o.setPeriodicWave(sound); tremble.connect(o.detune); for (const f of out) o.connect(f); o.start(t); o.stop(t + length + 2.8); }
    for (const f of out) f.connect(g);
    g.connect(side(pan, notes));
  }
  const bow = (m, t, length, level, pan = 0) => hold(m, t, length, level, pan, wave, [-4, 4], 0.14, [new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1350, Q: 0.3 })]);
  // low men's voices on a closed "oh"
  const hum = (m, t, length, level, pan = 0) => hold(m, t, length, level, pan, throat, [-7, 0, 8], 0.24, [new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 430, Q: 1.6 }), new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 760, Q: 5 })]);

  /* ---------- the harmony ---------- */

  const CHORDS = {
    D: { low: 50, pad: [38, 50, 57, 62, 66], tones: [2, 6, 9] },
    G: { low: 43, pad: [43, 50, 59, 62, 66], tones: [7, 11, 2] },
    A: { low: 45, pad: [45, 52, 57, 61, 64], tones: [9, 1, 4] },
    Bm: { low: 47, pad: [47, 54, 57, 62], tones: [11, 2, 6] },
    Em: { low: 52, pad: [40, 52, 59, 62, 67], tones: [4, 7, 11] },
    Fm: { low: 54, pad: [42, 54, 57, 61, 64], tones: [6, 9, 1] },
  };
  for (const c of Object.values(CHORDS)) { c.up = []; for (let m = 57; m < 100; m++) if (c.tones.includes(m % 12)) c.up.push(m); }
  // the notes of the chord that is held now, counted upwards from the A below middle C, never so high that a harp turns sharp
  const up = i => CHORDS[held || 'D'].up[clamp(Math.round(i), 0, 7)];

  // a new chord grows while the old one is still leaving
  function swell(name, t) {
    if (name === held) return;
    held = name;
    for (const { o, g } of holding) { g.gain.setTargetAtTime(0, t, 0.7); o.forEach(x => x.stop(t + 5)); }
    holding = CHORDS[name].pad.map((m, i) => {
      const g = new GainNode(ctx, { gain: 0 });
      g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(i ? 0.8 : 1, t, 0.65); g.connect(side((i % 2 ? 1 : -1) * i * 0.14, pad));
      const o = [-3, 3].map(detune => { const v = new OscillatorNode(ctx, { frequency: pitch(m), detune }); v.setPeriodicWave(wave); drift.connect(v.detune); v.connect(g); v.start(t); return v; });
      return { o, g };
    });
  }

  function build(context) {
    ctx = context; scene = held = ''; holding = []; part = -2; theme = -999; playing = leaving = null; next = before = go = still = step = base = mark = 0; turnAt = -1; verse = 'A';
    out = new GainNode(ctx, { gain: 0 }); out.connect(ctx.destination);
    master = new GainNode(ctx, { gain: 0.42 });
    master.connect(new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 3200, gain: -5 }))
      .connect(new DynamicsCompressorNode(ctx, { threshold: -20, knee: 20, ratio: 2.5, attack: 0.02, release: 0.4 })).connect(out);

    // a warm hall: the longer it rings, the darker it gets
    const long = 4, tail = ctx.createBuffer(2, ctx.sampleRate * long, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = tail.getChannelData(c); let y = 0, z = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / ctx.sampleRate, k = 1 - Math.exp(-2 * Math.PI * (700 + 3000 * Math.exp(-t * 2.2)) / ctx.sampleRate);
        y += k * (Math.random() * 2 - 1 - y); z += k * (y - z);
        d[i] = z * Math.exp(-t * 1.7) * Math.min(1, t / 0.03) * Math.min(1, (long - t) * 2);
      }
    }
    room = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 170, Q: 0.3 });
    room.connect(new ConvolverNode(ctx, { buffer: tail })).connect(new GainNode(ctx, { gain: 0.55 })).connect(master);

    notes = new GainNode(ctx, { gain: 1 }); notes.connect(master); notes.connect(room);
    pad = new GainNode(ctx, { gain: 0 }); warm = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 600, Q: 0.2 });
    pad.connect(warm); warm.connect(master); warm.connect(room);

    const overtones = list => ctx.createPeriodicWave(new Float32Array(list.length), new Float32Array(list));
    wave = overtones([0, 1, 0.36, 0.17, 0.08, 0.04, 0.02]);
    throat = overtones([0, ...Array.from({ length: 14 }, (_, i) => Math.pow(i + 1, -1.25))]);
    const slow = new OscillatorNode(ctx, { frequency: 0.13 }), quick = new OscillatorNode(ctx, { frequency: 4.4 });
    drift = new GainNode(ctx, { gain: 3 }); tremble = new GainNode(ctx, { gain: 5 });
    slow.connect(drift); quick.connect(tremble); slow.start(); quick.start();

    // a breath of air between two scenes, and slow water under the waves, both low and soft
    const hush = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), h = hush.getChannelData(0);
    for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
    const wind = new AudioBufferSourceNode(ctx, { buffer: hush, loop: true });
    air = new GainNode(ctx, { gain: 0 }); sweep = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 300, Q: 0.7 });
    wind.connect(sweep).connect(air); air.connect(room); air.connect(master);
    sea = new GainNode(ctx, { gain: 0 }); wind.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 420, Q: 0.4 })).connect(sea); sea.connect(master); sea.connect(room);
    wind.start();
  }

  /* ---------- the song of the land and its rulers ---------- */

  function start(t) {
    // somebody who turns back at the edge of the scene finds the tune where it was
    if (leaving) { playing = leaving; leaving = null; playing.f.frequency.setTargetAtTime(18000, t, 0.2); return; }
    const o = new AudioBufferSourceNode(ctx, { buffer: tune, loop: true, loopStart: TUNE.loop[0], loopEnd: TUNE.loop[1] });
    const f = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 18000, Q: 0.2 }), g = new GainNode(ctx, { gain: 0 });
    o.connect(f).connect(g).connect(out); o.start(t);
    playing = { o, f, g };
  }
  // it does not stop, it moves away: darker and softer, while the quiet music comes in
  function leave(t) {
    leaving = playing; playing = null; leaving.end = t + 4;
    leaving.f.frequency.setTargetAtTime(500, t, 0.7); leaving.g.gain.setTargetAtTime(0, t, 0.75);
  }
  const recorded = s => s.song && tune !== false;

  // two verses of eight bars, six eighths in a bar. Each note is [eighth from the start of the verse, note, length in eighths].
  const SONG = {
    A: {
      chords: ['Bm', 'Bm', 'G', 'A', 'Bm', 'G', 'A', 'Bm'],
      tune: [[0, 66, 3], [3, 71, 2], [5, 73, 1], [6, 74, 3], [9, 73, 1], [10, 71, 2], [12, 71, 2], [14, 69, 1], [15, 67, 3], [18, 69, 4], [22, 66, 1], [23, 64, 1],
        [24, 66, 3], [27, 71, 2], [29, 73, 1], [30, 74, 2], [32, 76, 1], [33, 78, 3], [36, 76, 2], [38, 74, 1], [39, 73, 2], [41, 69, 1], [42, 71, 6]],
    },
    B: {
      chords: ['D', 'A', 'G', 'D', 'G', 'A', 'Bm', 'A'],
      tune: [[0, 78, 3], [3, 76, 1], [4, 74, 2], [6, 76, 3], [9, 73, 1], [10, 69, 2], [12, 71, 2], [14, 73, 1], [15, 74, 3], [18, 74, 4], [22, 76, 2],
        [24, 79, 3], [27, 78, 1], [28, 76, 2], [30, 76, 3], [33, 74, 1], [34, 73, 2], [36, 74, 3], [39, 73, 1], [40, 71, 2], [42, 73, 3], [45, 76, 3]],
    },
  };
  // how much of the band is playing: it starts with the map, grows with the towers and with every ruler, and is whole for the Crown Prince
  const power = () => (scene === 'land' ? 0.42 + 0.26 * q : part < 0 ? 0.65 : part < 6 ? 0.68 + 0.04 * part : part < 7 ? 0.93 : 1) * (still > 25 ? 0.6 : 0.86 + 0.14 * go);
  // [step, drum, strength, from which power on]; the pattern is two bars long
  const DRUMS = [[0, 'dum', 1, 0], [6, 'dum', 0.55, 0.4], [4, 'tak', 0.5, 0.45], [8, 'tak', 0.36, 0.6], [10, 'tak', 0.5, 0.52],
    [12, 'dum', 0.8, 0.3], [15, 'tak', 0.26, 0.8], [16, 'tak', 0.5, 0.45], [18, 'dum', 0.6, 0.4], [20, 'tak', 0.4, 0.6], [22, 'dum', 0.42, 0.72], [23, 'tak', 0.24, 0.85]];
  const chordOfSong = n => SONG[verse].chords[Math.floor((n - mark) / SIX) % 8];
  function playSong(n, t) {
    const p = power(), k = n - mark, bar = SIX * PULSE, low = CHORDS[held].low;
    for (const [at, kind, level, from] of DRUMS) if (at === k % 24 && p > from) drum(kind, t, level * (kind === 'dum' ? 0.3 : 0.17) * (0.35 + 0.65 * p), p > 0.6 ? 3 : 2);
    if (k % SIX === 0) {
      bow(low, t, bar * 0.92, 0.035 + 0.035 * p, 0.1);
      if (p > 0.58) { hum(low < 47 ? low + 12 : low, t, bar * 0.9, 0.05 * p, -0.3); hum(up(1) - (up(1) > 60 ? 12 : 0), t, bar * 0.9, 0.035 * p, 0.35); }
    }
    if (k % 2) return;
    for (const [at, m, length] of SONG[verse].tune) if (at === k / 2) {
      hit('oud', m, t, 0.13 + 0.08 * p, -0.15); if (p > 0.5) hit('oud', m - 12, t + 0.01, 0.07 * p, 0.2);
      if (p > 0.42) bow(m - 12, t, length * PULSE * 1.9, 0.045 * p, -0.35);
      if (p > 0.8) bow(m, t, length * PULSE * 1.9, 0.03 * p, 0.35);
    }
  }

  /* ---------- the quiet scenes ---------- */

  // on the way home the song comes back once, slowly, on the piano: [step, note]
  const HOMEWARD = [[0, 78], [6, 76], [8, 74], [12, 76], [18, 73], [20, 69], [24, 71], [28, 73], [30, 74], [36, 74]], UNDER = ['D', 'A', 'G', 'D', 'D'];
  const singing = n => n >= theme && n < theme + 5 * SIX;

  // lines: each is two bars long, written as [eighth, note]
  function line(lines, n, t, kind, level, pan = 0) {
    if (n % 2) return;
    for (const [at, m] of lines[(n >> 5) % lines.length]) if (at === (n % 32) / 2) hit(kind, m, t, level, pan);
  }
  const ground = (n, t, level) => { if (n % BAR === 0) hit('felt', CHORDS[held].low, t, level); };
  const by = (list, bars = 1) => n => list[Math.floor(n / BAR / bars) % list.length];

  const OPEN = [[[0, 66], [3, 69], [6, 64], [10, 62]], [[0, 69], [3, 71], [6, 66]], [[0, 74], [4, 71], [7, 69], [10, 66]], [[0, 64], [3, 66], [6, 62]]];
  const HOME = [[[0, 69], [6, 71], [8, 74]], [[0, 78], [6, 76], [8, 74]], [[0, 71], [6, 69], [8, 66]]];
  const LANDED = { numbers: [66, 71, 74, 76, 78], career: [66, 67, 69, 71, 73, 74], seals: [69, 71, 74, 76, 78, 81, 83] };
  const CLIMB = ['D', 'Em', 'Fm', 'G', 'A', 'D'];
  // light on glass: a few small bells in a row, upwards, or downwards on the way back
  const shimmer = (list, back, t, level = 0.035, gap = 0.08) => roll('bell', back ? [...list].reverse() : list, t, level, gap);
  // pad: how much of the chord is heard. tone: how bright it is. chord: which one, on each beat. play: what one step does.
  // marks: something that happens in the picture, where in the scene, and how it sounds.
  const SCENES = {
    // a few notes on a quiet piano
    open: { pad: 0.05, tone: 560, chord: by(['D', 'G'], 2), play(n, t) { if (n % 32 === 0) hit('felt', CHORDS[held].low, t, much(0.09, 0.13)); line(OPEN, n, t, 'felt', much(0.12, 0.2)); } },
    land: { song: true, pad: 0.036, tone: 560, chord: chordOfSong, play: playSong },
    court: { song: true, pad: 0.045, tone: 700, chord: chordOfSong, play: playSong },
    // water: the harp rises and falls
    waves: {
      marks: [[0.55, (t, back) => shimmer([69, 74, 78, 81], back, t, 0.03, 0.12)]],
      pad: 0.05, tone: 760, chord: by(['D', 'G', 'Em', 'A']),
      play(n, t) {
        const s = Math.sin(n * Math.PI / 16), i = [0, 2, 3, 5, 6, 5, 3, 2][(n >> 1) % 8];
        ground(n, t, much(0.08, 0.14));
        if (n % 2 === 0) hit('harp', up(i), t, much(0.04, 0.09) * (0.7 + 0.5 * s * s), s * 0.6);
        else if (go > 0.4) hit('harp', up(i + 3), t, 0.032 * go, -s * 0.6);
      },
    },
    // an even, quiet step, and each number that lands adds the next note of the melody
    numbers: {
      pad: 0.052, tone: 620, chord: () => ['Bm', 'G', 'D', 'A', 'D'][clamp(part, 0, 4)],
      play(n, t) { ground(n, t, much(0.09, 0.15)); if (n % 4 === 0) hit('felt', up([1, 2, 3, 2][(n >> 2) % 4]), t, much(0.05, 0.1), 0.25); },
    },
    // two studies, two voices: they answer each other and then sing together
    study: {
      marks: [[0.5, (t, back) => { roll('harp', back ? [74, 69, 66, 62] : [62, 66, 69, 74], t, 0.075, 0.1); }]],
      pad: 0.05, tone: 680, chord: by(['Em', 'A', 'D', 'G']),
      play(n, t) {
        const one = smooth(0.35, 0.65, q), i = (n >> 1) % 8, k = i >> 1;
        ground(n, t, much(0.08, 0.13));
        if (n % 2) return;
        if (i % 2 === 0) { hit('felt', up([4, 5, 6, 5][k]), t, much(0.08, 0.15), -0.6 * (1 - one)); if (one > 0.5) hit('harp', up([4, 5, 6, 5][k]) - 12, t, much(0.05, 0.1)); }
        else if (one <= 0.5) hit('harp', up([6, 5, 4, 3][k]), t, much(0.05, 0.1), 0.6 * (1 - one));
      },
    },
    // the chord climbs one step with each station, and the figure under it gains a note
    career: {
      pad: 0.055, tone: 700, chord: n => part > 5 ? by(['D', 'G'])(n) : CLIMB[clamp(part, 0, 5)],
      play(n, t) {
        const i = (n >> 1) % 8, k = clamp(part, 0, 5);
        ground(n, t, much(0.09, 0.16));
        if (n % 2 === 0 && [0, 4, 2, 6, 3, 7].slice(0, k + 2).includes(i) && (i || k > 1)) hit(i % 2 ? 'harp' : 'felt', up([0, 1, 2, 3, 4, 3, 2, 1][i] + (k > 3 ? 1 : 0)), t, much(0.05, 0.1), i % 2 ? 0.4 : -0.2);
      },
    },
    // ideas: single bells, each with its echo. Then the routine that runs by itself: one light figure, always even
    tech: {
      marks: [[0.12, (t, back) => shimmer([66, 69, 74, 76, 78], back, t)], [0.55, (t, back) => shimmer([69, 71, 74, 78, 81], back, t, 0.03, 0.105)]],
      pad: 0.045, tone: 820, chord: n => part ? by(['Bm', 'G', 'D', 'A'])(n) : by(['G', 'D'])(n),
      play(n, t) {
        const at = n % 32;
        ground(n, t, much(0.07, 0.12));
        if (part) { if (n % 2 === 0) hit('harp', up([2, 3, 4, 3, 5, 4, 3, 4][(n >> 1) % 8]), t, much(0.04, 0.085), ((n >> 1) % 4 - 1.5) * 0.3); return; }
        const i = [0, 6, 12, 20, 26].indexOf(at), e = [3, 9, 15, 23, 29].indexOf(at);
        if (i >= 0) hit('bell', up([4, 6, 5, 7, 5][i]), t, much(0.035, 0.075), i % 2 ? 0.5 : -0.5);
        if (e >= 0) hit('bell', up([4, 6, 5, 7, 5][e]), t, much(0.014, 0.03), e % 2 ? -0.6 : 0.6);
      },
    },
    // the melody is a curve, as on the screen
    charts: {
      marks: [[0.14, (t, back) => roll('harp', back ? [81, 78, 76, 74, 71, 69] : [69, 71, 74, 76, 78, 81], t, 0.05, 0.075)]],
      pad: 0.05, tone: 760, chord: by(['Em', 'G', 'D', 'A']),
      play(n, t) {
        const i = n >> 1, v = 0.5 + 0.34 * Math.sin(i * 0.55) + 0.16 * Math.sin(i * 1.31 + 1);
        ground(n, t, much(0.08, 0.13));
        if (n % 2 === 0 && i % 4 !== 3) hit('felt', up(1 + v * 6), t, much(0.06, 0.12), v * 1.2 - 0.6);
      },
    },
    // six streams from both sides that run into the middle
    project: {
      marks: [[0.2, (t, back) => shimmer([71, 74, 78], back, t, 0.03)], [0.55, (t, back) => roll('felt', back ? [69, 66, 62] : [50, 57, 62, 66, 69], t, 0.11, 0.09)]],
      pad: 0.05, tone: 740, chord: n => q > 0.55 ? by(['D', 'G'])(n) : by(['Bm', 'G'])(n),
      play(n, t) { const s = (n >> 1) % 6; ground(n, t, much(0.08, 0.13)); if (n % 2 === 0) hit('harp', up(1 + [0, 3, 1, 4, 2, 5][s]), t, much(0.045, 0.09), (s % 2 ? 0.7 : -0.7) * (1 - q)); },
    },
    seals: { pad: 0.055, tone: 700, chord: by(['G', 'D'], 2), play(n, t) { if (n % 32 === 0) hit('felt', CHORDS[held].low, t, much(0.08, 0.13)); line(HOME, n, t, 'felt', much(0.08, 0.14)); } },
    // the way home: the song once more, softly, and then only the chord
    end: {
      pad: 0.055, tone: 600, chord: n => singing(n) ? UNDER[Math.floor((n - theme) / SIX)] : 'D',
      play(n, t) {
        if (singing(n)) { for (const [at, m] of HOMEWARD) if (at === n - theme) hit('felt', m, t, 0.18); if ((n - theme) % SIX === 0) hit('felt', CHORDS[held].low, t, 0.12); }
        else if (go > 0.1 && theme > 0) line(OPEN, n, t, 'felt', much(0.05, 0.1));
      },
    },
  };

  return {
    build,
    get on() { return on; },
    toggle() {
      if (!ctx) build(new AudioContext());
      on = !on;
      if (on) { ctx.resume(); next = 0; }
      else setTimeout(() => { if (!on) ctx.suspend(); }, 1200);
      out.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, on ? 0.5 : 0.2);
      return on;
    },
    // nothing plays while the page is out of sight
    rest(hidden) { if (ctx && on) { if (hidden) ctx.suspend(); else ctx.resume(); } },
    // called on every drawn frame
    follow(now) {
      if (!on) return;
      const t = ctx.currentTime, fast = clamp(Math.abs(now.speed), 0, 3), dt = clamp(t - before, 0, 0.3), was = q, jump = Math.abs(now.speed) > 7; before = t;
      const wish = clamp(fast * 0.9), turn = 4 * now.mix * (1 - now.mix);
      go += (wish - go) * (1 - Math.exp(-dt / (wish > go ? 0.4 : 3.6)));
      still = wish > 0.03 ? 0 : still + dt;
      // the page breathes as one drawing turns into the next
      air.gain.setTargetAtTime(turn * clamp(fast) * 0.075, t, 0.22);
      sweep.frequency.setTargetAtTime(240 + 460 * now.mix, t, 0.2);
      sea.gain.setTargetAtTime(now.scene === 'waves' ? (0.35 + 0.65 * go) * 0.05 * (0.55 + 0.45 * Math.sin(t * 1.15)) : 0, t, 0.5);

      const changed = now.scene !== scene, old = SCENES[scene], s = SCENES[now.scene];
      if (changed) {
        go = Math.max(go, 0.5); theme = -999;
        // the map and the rulers share one song, which goes on across them. Any other scene begins on the next beat.
        if (!(old && old.song && s.song)) {
          base = Math.ceil(step / 4) * 4; mark = 0; turnAt = -1; verse = 'A';
          if (old && !jump) {
            const at = Math.max(t + 0.02, next + (base - step) * STEP);
            // the song closes on one wide chord, and the quiet music grows out of it
            if (old.song) { roll('felt', [50, 57, 62, 66, 69], at, 0.16, 0.12); bow(50, at, 2.2, 0.05); bow(57, at, 2, 0.035, 0.3); if (tune === false) drum('dum', at, 0.16); }
            // every other turn of the page has its own sweep of the harp, upwards on the way there and downwards on the way back
            else if (!recorded(s)) { const c = CHORDS[s.chord(0)].up.slice(1, 6); roll('harp', now.speed < 0 ? c.reverse() : c, at, 0.055, 0.11); }
          }
        }
        scene = now.scene;
      }
      // the recording plays from the map to the last of the rulers, in both directions, and grows a little with each light
      if (tune && s.song && !playing && !jump) start(t + 0.02);
      if (playing && !s.song) leave(t);
      if (playing) playing.g.gain.setTargetAtTime(now.scene === 'land' ? 0.3 + 0.04 * now.q : 0.34 + 0.012 * clamp(now.part, 0, 8), t, 0.3);
      if (leaving && t > leaving.end) { leaving.o.stop(); leaving = null; }
      if (!changed && !jump && s.marks) for (const [at, sound] of s.marks) if ((was - at) * (now.q - at) < 0) sound(t + 0.02, now.q < at);
      q = now.q;      // when the light reaches the Crown Prince, the song opens into its second verse at the next bar
      if (s.song && now.part === 7 && part < 7 && scene === 'court' && verse === 'A') turnAt = Math.ceil((step - base + 1) / SIX) * SIX;
      part = now.part;
      // the chord steps back when the reader stays with a page, and further when they have been away for a while
      pad.gain.setTargetAtTime(recorded(s) ? 0 : s.pad * (still > 25 ? 0.45 : 0.75 + 0.25 * go), t, recorded(s) ? 0.5 : 1.2);
      // it also brightens while one drawing turns into the next
      warm.frequency.setTargetAtTime(s.tone + (now.night ? -40 : 40) + fast * 60 + turn * 260, t, 0.5);
      if (!changed && scene === 'end' && was < 0.35 && q >= 0.35 && theme < 0) theme = Math.ceil((step - base + 1) / 4) * 4;

      while (next < t + 0.14) {
        if (next < t) next = t + 0.02;
        const n = step - base;
        if (s.song && n === turnAt) { mark = n; turnAt = -1; verse = 'B'; }
        if (s.song && n >= mark + 8 * SIX) { mark += 8 * SIX; verse = verse === 'A' && scene === 'court' && part > 6 ? 'B' : 'A'; }
        if (n >= 0 && !jump && !recorded(s)) {
          if (n % 4 === 0 || !held) swell(s.chord(n), next);
          // when nobody scrolls, one bar in three is played and the others are left to ring; the song itself goes on
          if (s.song || go > 0.06 || singing(n) || (n >> 4) % 3 === 0) s.play(n, next);
        }
        step++; next += s.song ? PULSE : STEP;
      }
    },
    // the light falls on ruler n, and at 8 on all of them: a stroke of the drums on the beat, and the harp one step higher each time
    herald(n, pan = 0, back = false) {
      if (!on) return;
      if (tune !== false) {
        // over the recording only a touch of the harp, from the five notes that fit all of its chords
        if (n < 8 && playing) hit('harp', [62, 64, 66, 69, 71, 74, 76, 78][n], ctx.currentTime + 0.01, back ? 0.08 : 0.13 + n * 0.008, pan * 0.6);
        return;
      }
      const now = ctx.currentTime + 0.01, t = next - PULSE > now ? next - PULSE : Math.max(now, next), side = pan * 0.6;
      if (back || n > 7) { if (n < 8) hit('harp', up(n), t, 0.09, side); return; }
      drum('dum', t, n > 5 ? 0.34 : 0.14 + n * 0.018, n > 5 ? 3 : 2);
      hit('harp', up(n), t, 0.13 + n * 0.006, side);
      if (n > 5) { roll('harp', [up(2), up(3), up(4), up(5)], t, 0.1, 0.085, side); hum(CHORDS[held || 'D'].low + (n > 6 ? 12 : 0), t, 1.6, 0.05, side); }
    },
    // something lands on the page: number, station or seal n (from 0)
    land(what, n, back = false) {
      if (!on || !LANDED[what]) return;
      const list = LANDED[what], m = list[clamp(n, 0, list.length - 1)], t = ctx.currentTime + 0.01, soft = back ? 0.5 : 1;
      // a small weight under each of them, like a stamp on paper
      drum('dum', t, (what === 'seals' ? 0.045 : 0.075) * soft, 1);
      if (what === 'seals') { hit('bell', m, t, 0.075 * soft, (n - 3) * 0.2); return; }
      hit('felt', m, t, 0.2 * soft); hit(what === 'career' ? 'harp' : 'bell', m + (what === 'career' ? -12 : 12), t + 0.03, (what === 'career' ? 0.12 : 0.03) * soft, 0.2);
    },
    // the road of the career seen from above: the whole climb in one run
    climb() { if (on) roll('harp', [62, 64, 66, 69, 71, 74, 78], ctx.currentTime + 0.02, 0.1, 0.16); },
    // a choice was made
    chime() { if (on) roll('felt', [62, 69, 74, 78], ctx.currentTime + 0.05, 0.16, 0.13); },
  };
})();
