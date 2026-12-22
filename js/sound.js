// Soft piano chimes for starting and finishing, and generated background sounds (nothing is downloaded).
(() => {
  "use strict";
  let ctx = null, bg = null, bgKind = "off", muted = false;
  // On a phone the browser can put sound to sleep ("suspended" or "interrupted", e.g. after a call or
  // switching apps). Wake it up on every tap that plays something.
  function ac() {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== "running") ctx.resume(); } catch (e) { ctx = null; }
    return ctx;
  }
  // Everything goes through one main volume knob, so Mute silences it all at once (chimes and background).
  let main = null;
  function out0(c) {
    if (!main) { main = c.createGain(); main.gain.value = muted ? 0 : 1; main.connect(c.destination); }
    return main;
  }
  // ---- Chimes: a soft "felt piano" (muffled hammers, low and warm, a little room around it) ----
  let verb = null, alarm = null;
  function room(c) {
    if (verb) return verb;
    const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const conv = c.createConvolver(), wet = c.createGain(), dry = c.createGain(), inp = c.createGain();
    conv.buffer = ir; wet.gain.value = .32; dry.gain.value = .8;
    inp.connect(dry).connect(out0(c)); inp.connect(conv).connect(wet).connect(out0(c));
    return (verb = inp);
  }
  // One piano note: a few partials, a quick soft attack, a long fade, and a filter that closes like felt.
  function note(c, out, f, t0, vol, len) {
    const lp = c.createBiquadFilter(), g = c.createGain();
    lp.type = "lowpass"; lp.Q.value = .3;
    lp.frequency.setValueAtTime(Math.min(2600, f * 5), t0); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.3), t0 + len * .7);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .012); g.gain.setTargetAtTime(vol * .45, t0 + .02, .25); g.gain.setTargetAtTime(0, t0 + .3, len / 4);
    lp.connect(g).connect(out);
    const nodes = [];
    [[1, 1], [2.002, .32], [3.005, .1], [4.01, .04]].forEach(([h, a]) => {
      const o = c.createOscillator(), og = c.createGain(); o.type = "sine"; o.frequency.value = f * h; og.gain.value = a;
      o.connect(og).connect(lp); o.start(t0); o.stop(t0 + len + .2); nodes.push(o);
    });
    return nodes;
  }
  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note number -> frequency
  // A little phrase: [midi note, beat, length in beats, loudness]
  function phrase(steps, { tempo = .42, vol = .1, len = 3.2 } = {}) {
    const c = ac(); if (!c || muted) return [];
    const out = room(c), t0 = c.currentTime + .05; let nodes = [];
    steps.forEach(([n, beat, l = 1, a = 1]) => { nodes = nodes.concat(note(c, out, NOTE(n), t0 + beat * tempo, vol * a, Math.max(len, l * tempo * 2))); });
    return nodes;
  }
  // ---- Marimba: play is a quick rising run that lands on a happy little roll; pause is two soft notes going down ----
  function bar(c, out, f, t0, vol) {
    const g = c.createGain(); g.connect(out);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(vol * .25, t0 + .18); g.gain.exponentialRampToValueAtTime(.0001, t0 + .9);
    [[1, 1], [3.93, .22], [9.2, .05]].forEach(([h, a], i) => {
      const o = c.createOscillator(), og = c.createGain(); o.type = "sine"; o.frequency.value = f * h; og.gain.value = a;
      if (i) { og.gain.setValueAtTime(a, t0); og.gain.exponentialRampToValueAtTime(.0001, t0 + .12 / i); }
      o.connect(og).connect(g); o.start(t0); o.stop(t0 + 1);
    });
    // the soft knock of the mallet
    const len = Math.floor(c.sampleRate * .02), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain();
    s.buffer = b; bp.type = "bandpass"; bp.frequency.value = f * 2; bp.Q.value = 2; ng.gain.value = vol * .5;
    s.connect(bp).connect(ng).connect(out); s.start(t0);
  }
  function marimba(steps) {
    const c = ac(); if (!c || muted) return;
    const out = c.createGain(); out.gain.value = .6; out.connect(room(c));
    const t0 = c.currentTime + .03;
    steps.forEach(([n, t, v]) => bar(c, out, NOTE(n), t0 + t, v));
  }
  const PLAY = [[67, 0, .26], [71, .075, .26], [74, .15, .26], [79, .225, .26]]
    .concat([0, .07, .14, .21, .28].flatMap((t, i) => [[79, .32 + t, .32 * (1 - i * .15)], [83, .355 + t, .22 * (1 - i * .15)]]));
  const PAUSE = [[74, 0, .16], [67, .12, .13]];
  const start = () => marimba(PLAY);
  const pause = () => marimba(PAUSE);
  // Break over: one note. Time's up: a slow, rocking arpeggio that settles on a chord.
  const tick = () => phrase([[74, 0, 2, .8], [69, .9, 2, .6]], { tempo: .36, vol: .08, len: 2.6 });
  const ENDING = [[50, 0], [57, 1, 1, .8], [66, 2, 1, .9], [64, 3, 1, .8], [62, 4, 1, .75], [57, 5, 1, .7], [61, 6, 3, .8], [50, 6, 4, .6], [69, 6.02, 4, .5]];
  function end() { phrase(ENDING, { tempo: .4, vol: .1, len: 3.6 }); if (!muted && navigator.vibrate) navigator.vibrate(120); }
  // ---- "You did it!" sounds for finishing a step (pick one in Settings) ----
  function voice(c, out, f, t0, dur, { type = "sine", vol = .1, attack = .01, release = .25, cutoff = 0, vib = 0 } = {}) {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = f * vib; l.connect(lg).connect(o.frequency); l.start(t0 + .12); l.stop(t0 + dur + release + .1); }
    let node = o;
    if (cutoff) { const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 1; lp.frequency.setValueAtTime(cutoff * .35, t0); lp.frequency.linearRampToValueAtTime(cutoff, t0 + .05); lp.frequency.setTargetAtTime(cutoff * .55, t0 + .1, .3); o.connect(lp); node = lp; }
    node.connect(g).connect(out);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.setValueAtTime(vol, t0 + dur); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur + release);
    o.start(t0); o.stop(t0 + dur + release + .05);
  }
  function bell(c, out, f, t0, vol) {
    [[1, 1], [2.76, .32], [5.4, .1], [8.93, .04]].forEach(([h, a]) => {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * h;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol * a, t0 + .003); g.gain.exponentialRampToValueAtTime(.0001, t0 + 1.5 / Math.sqrt(h));
      o.connect(g).connect(out); o.start(t0); o.stop(t0 + 1.6);
    });
  }
  const YAY = {
    // a marimba run up to a happy roll, with a low "bong" underneath
    fiesta(c, out, t0) {
      [[72, 0], [76, .07], [79, .14], [84, .21], [88, .28]].forEach(([n, t]) => bar(c, out, NOTE(n), t0 + t, .3));
      [0, .06, .12, .18, .24, .3, .36].forEach((t, i) => { bar(c, out, NOTE(91), t0 + .42 + t, .26 * (1 - i * .1)); bar(c, out, NOTE(96), t0 + .45 + t, .17 * (1 - i * .1)); });
      bar(c, out, NOTE(60), t0 + .42, .36); bar(c, out, NOTE(48), t0 + .42, .3);
    },
    // trumpets: ta-ta-ta-DAAA
    tada(c, out, t0) {
      const b = (n, t, d, v = .06) => voice(c, out, NOTE(n), t0 + t, d, { type: "sawtooth", vol: v, attack: .02, release: .2, cutoff: NOTE(n) * 6, vib: d > .3 ? .007 : 0 });
      b(67, 0, .09); b(67, .14, .09); b(67, .28, .09);
      [72, 76, 79].forEach((n) => b(n, .44, .8, .045)); b(60, .44, .8, .045);
      bell(c, out, NOTE(96), t0 + .46, .05);
    },
    // a twinkle of bells running up, then a bright chord
    sparkle(c, out, t0) {
      [79, 84, 86, 88, 91, 96, 98, 100].forEach((n, i) => bell(c, out, NOTE(n), t0 + i * .065, .08));
      [84, 88, 91, 96].forEach((n) => bell(c, out, NOTE(n), t0 + .62, .07));
    },
    // a video-game "level up"
    arcade(c, out, t0) {
      [72, 76, 79, 84, 88, 91].forEach((n, i) => voice(c, out, NOTE(n), t0 + i * .06, .05, { type: "square", vol: .04, attack: .003, release: .03 }));
      for (let i = 0; i < 8; i++) voice(c, out, NOTE(i % 2 ? 96 : 91), t0 + .4 + i * .05, .04, { type: "square", vol: .035, attack: .002, release: .02 });
      voice(c, out, NOTE(96), t0 + .82, .35, { type: "square", vol: .035, attack: .002, release: .25 });
    },
  };
  let yayKind = "fiesta";
  // big = all four steps done: the sound, then a shower of bells, then the sound again a step higher.
  function yay(kind = yayKind, big = false) {
    const c = ac(); if (!c || muted) return;
    const out = c.createGain(); out.gain.value = .85; out.connect(room(c));
    const t0 = c.currentTime + .04, play = YAY[kind] || YAY.fiesta;
    play(c, out, t0);
    if (big) { YAY.sparkle(c, out, t0 + 1.15); if (kind !== "sparkle") play(c, out, t0 + 2); }
    if (navigator.vibrate) navigator.vibrate([60, 40, 90]);
  }
  // Time's up: the phrase plays once (or the "you did it" sound when the step is done). Muting during it fades it out.
  function alarmStart(onStop, happy) {
    alarmStop(); if (muted) return;
    if (happy) yay(); else end();
    alarm = { id: null, cut: setTimeout(() => { const a = alarm; alarm = null; if (a && a.onStop) a.onStop(); }, 6000), onStop };
  }
  function alarmStop() {
    if (!alarm) return; const a = alarm; alarm = null;
    clearInterval(a.id); clearTimeout(a.cut);
    try { if (verb) { const c = ac(); verb.gain.cancelScheduledValues(c.currentTime); verb.gain.setValueAtTime(verb.gain.value, c.currentTime); verb.gain.linearRampToValueAtTime(0, c.currentTime + .4); const v = verb; verb = null; setTimeout(() => { try { v.disconnect(); } catch (e) {} }, 500); } } catch (e) {}
    if (a.onStop) a.onStop();
  }
  function setMuted(m) {
    m = !!m; if (m === muted) return;
    muted = m; if (muted) alarmStop();
    if (main && ctx) { const now = ctx.currentTime; main.gain.cancelScheduledValues(now); main.gain.setValueAtTime(main.gain.value, now); main.gain.linearRampToValueAtTime(muted ? 0 : 1, now + .25); }
  }

  function noiseBuffer(c, color) {
    const len = c.sampleRate * 4, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (color === "brown") { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
      }
    }
    return buf;
  }
  function loop(c, buf) { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; return s; }

  // Bach, Prelude in C major (BWV 846), public domain: one chord per bar, played as a broken chord.
  const PRELUDE = [
    [60, 64, 67, 72, 76], [60, 62, 69, 74, 77], [59, 62, 67, 74, 77], [60, 64, 67, 72, 76], [60, 64, 69, 76, 81], [60, 62, 66, 69, 74],
    [59, 62, 67, 74, 79], [59, 60, 64, 67, 72], [57, 60, 64, 67, 72], [50, 57, 62, 66, 72], [55, 59, 62, 67, 71], [55, 58, 64, 67, 73],
    [53, 57, 62, 69, 74], [53, 56, 62, 65, 71], [52, 55, 60, 67, 72], [52, 53, 57, 60, 65], [50, 53, 57, 60, 65], [43, 50, 55, 59, 65],
    [48, 52, 55, 60, 64], [48, 55, 58, 60, 64], [41, 53, 57, 60, 64], [42, 48, 57, 60, 63], [44, 53, 59, 60, 62], [43, 53, 55, 59, 62],
    [43, 52, 55, 60, 64], [43, 50, 55, 60, 65], [43, 50, 55, 59, 65], [43, 51, 57, 60, 66], [43, 52, 55, 60, 67], [43, 50, 55, 60, 65],
    [43, 50, 55, 59, 65], [36, 48, 55, 58, 64], [36, 48, 53, 57, 64], [36, 47, 55, 62, 65], [36, 48, 52, 55, 60],
  ];
  function makeRoom(c, dest, wetAmt = .35, secs = 2.8) {
    const len = Math.floor(c.sampleRate * secs), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const conv = c.createConvolver(), wet = c.createGain(), dry = c.createGain(), inp = c.createGain();
    conv.buffer = ir; wet.gain.value = wetAmt; dry.gain.value = .85;
    inp.connect(dry).connect(dest); inp.connect(conv).connect(wet).connect(dest);
    return inp;
  }

  function setBg(kind) {
    stopBg(); bgKind = kind; if (kind === "off") return;
    const c = ac(); if (!c) return;
    const master = c.createGain(); master.gain.setValueAtTime(0, c.currentTime); master.gain.linearRampToValueAtTime(1, c.currentTime + 2);
    master.connect(out0(c));
    const nodes = [master];
    let pump = null;
    if (kind === "stream") {
      // A gentle stream: low, soft rushing water, a lighter ripple on top, and the odd small bubble.
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200; lp.connect(master);
      const s1 = loop(c, noiseBuffer(c, "brown")), bp1 = c.createBiquadFilter(), g1 = c.createGain();
      bp1.type = "bandpass"; bp1.frequency.value = 520; bp1.Q.value = .6; g1.gain.value = .55;
      s1.connect(bp1).connect(g1).connect(lp); s1.start(); nodes.push(s1);
      const s2 = loop(c, noiseBuffer(c, "white")), bp2 = c.createBiquadFilter(), g2 = c.createGain();
      bp2.type = "bandpass"; bp2.frequency.value = 1700; bp2.Q.value = 1.2; g2.gain.value = .012;
      s2.connect(bp2).connect(g2).connect(lp); s2.start(); nodes.push(s2);
      let next = c.currentTime + .2, rip = c.currentTime;
      pump = (until) => {
        // ripples: the brighter layer swells and settles, never quite still
        while (rip < until) { const d = .25 + Math.random() * .5; g2.gain.linearRampToValueAtTime(.006 + Math.random() * .018, rip + d); bp2.frequency.linearRampToValueAtTime(1300 + Math.random() * 900, rip + d); rip += d; }
        while (next < until) {
          const o = c.createOscillator(), g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null, f = 380 + Math.random() * 520, d = .04 + Math.random() * .05;
          o.type = "sine"; o.frequency.setValueAtTime(f, next); o.frequency.exponentialRampToValueAtTime(f * (1.6 + Math.random() * .8), next + d);
          g.gain.setValueAtTime(.0001, next); g.gain.exponentialRampToValueAtTime(.006 + Math.random() * .012, next + .008); g.gain.exponentialRampToValueAtTime(.0001, next + d);
          o.connect(g); if (pan) { pan.pan.value = Math.random() * 1.6 - .8; g.connect(pan).connect(lp); } else g.connect(lp);
          o.start(next); o.stop(next + d + .02);
          next += .08 + Math.random() * .35;
        }
      };
    } else if (kind === "classical") {
      // Quiet felt piano, slow and even: Bach's Prelude in C, looping.
      const out = makeRoom(c, master, .4, 3.2), step = .24; // one sixteenth note
      let next = c.currentTime + .3, bar = 0, i = 0;
      pump = (until) => {
        while (next < until) {
          const ch = PRELUDE[bar], last = bar === PRELUDE.length - 1;
          if (last) { ch.forEach((n, k) => note(c, out, NOTE(n), next + k * .05, .05, 6)); next += 16 * step + 3; bar = 0; i = 0; continue; }
          const idx = [0, 1, 2, 3, 4, 2, 3, 4][i % 8], n = ch[idx];
          note(c, out, NOTE(n), next, idx === 0 ? .065 : idx === 1 ? .055 : .044, idx < 2 ? 4 : 2.2);
          i++; next += step;
          if (i === 16) { i = 0; bar++; }
        }
      };
    } else if (kind === "binaural") {
      // 10 Hz difference between ears (alpha, calm focus). Needs headphones.
      const merger = c.createChannelMerger(2), g = c.createGain(); g.gain.value = .07;
      [[200, 0], [210, 1]].forEach(([f, ch]) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(merger, 0, ch); o.start(); nodes.push(o); });
      merger.connect(g).connect(master);
      const s = loop(c, noiseBuffer(c, "brown")), lp = c.createBiquadFilter(), ng = c.createGain(); lp.type = "lowpass"; lp.frequency.value = 600; ng.gain.value = .12;
      s.connect(lp).connect(ng).connect(master); s.start(); nodes.push(s);
    }
    if (pump) {
      // Schedule a little ahead of time, a few times a second.
      pump(c.currentTime + 1.5);
      const id = setInterval(() => { if (bg) pump(c.currentTime + 1.5); }, 400);
      nodes.push({ stop: () => clearInterval(id) });
    }
    bg = { master, nodes, pump };
  }
  function stopBg() {
    if (!bg) return;
    const { master, nodes } = bg; bg = null;
    try { const c = ac(); master.gain.cancelScheduledValues(c.currentTime); master.gain.setValueAtTime(master.gain.value, c.currentTime); master.gain.linearRampToValueAtTime(0, c.currentTime + .6); } catch (e) {}
    setTimeout(() => nodes.forEach((n) => { try { n.stop ? n.stop() : 0; n.disconnect && n.disconnect(); } catch (e) {} }), 700);
  }
  window.Sound = { unlock: ac, start, pause, end, tick, yay, YAYS: Object.keys(YAY), setYay: (k) => { if (YAY[k]) yayKind = k; }, alarmStart, alarmStop, setMuted, get ringing() { return !!alarm; }, get muted() { return muted; }, setBg, stopBg, get bg() { return bgKind; }, KINDS: ["off", "stream", "classical", "binaural"], _pump: (u) => bg && bg.pump && bg.pump(u) };
})();
