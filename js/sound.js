// Soft piano chimes for starting and finishing, and generated background sounds (nothing is downloaded).
(() => {
  "use strict";
  let ctx = null, bg = null, bgKind = "off";
  function ac() {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; }
    return ctx;
  }
  // ---- Chimes: a soft "felt piano" (muffled hammers, low and warm, a little room around it) ----
  let muted = false, verb = null, alarm = null;
  function room(c) {
    if (verb) return verb;
    const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const conv = c.createConvolver(), wet = c.createGain(), dry = c.createGain(), inp = c.createGain();
    conv.buffer = ir; wet.gain.value = .32; dry.gain.value = .8;
    inp.connect(dry).connect(c.destination); inp.connect(conv).connect(wet).connect(c.destination);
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
  // Start: two quiet notes rising. Break over: one note. Time's up: a slow, rocking arpeggio that settles on a chord.
  const start = () => phrase([[62, 0, 1, .8], [69, 1, 2, .9]], { tempo: .32, vol: .09, len: 2.4 });
  const tick = () => phrase([[74, 0, 2, .8], [69, .9, 2, .6]], { tempo: .36, vol: .08, len: 2.6 });
  const ENDING = [[50, 0], [57, 1, 1, .8], [66, 2, 1, .9], [64, 3, 1, .8], [62, 4, 1, .75], [57, 5, 1, .7], [61, 6, 3, .8], [50, 6, 4, .6], [69, 6.02, 4, .5]];
  function end() { phrase(ENDING, { tempo: .4, vol: .1, len: 3.6 }); if (!muted && navigator.vibrate) navigator.vibrate(120); }
  // The alarm plays the phrase every 9 seconds until it's stopped, and stops by itself after one minute.
  function alarmStart(onStop) {
    alarmStop(); if (muted) return;
    end();
    const id = setInterval(() => end(), 9000), cut = setTimeout(() => alarmStop(), 60 * 1000);
    alarm = { id, cut, onStop };
  }
  function alarmStop() {
    if (!alarm) return; const a = alarm; alarm = null;
    clearInterval(a.id); clearTimeout(a.cut);
    try { if (verb) { const c = ac(); verb.gain.cancelScheduledValues(c.currentTime); verb.gain.setValueAtTime(verb.gain.value, c.currentTime); verb.gain.linearRampToValueAtTime(0, c.currentTime + .4); const v = verb; verb = null; setTimeout(() => { try { v.disconnect(); } catch (e) {} }, 500); } } catch (e) {}
    if (a.onStop) a.onStop();
  }
  function setMuted(m) { muted = !!m; if (muted) alarmStop(); }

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

  function setBg(kind) {
    stopBg(); bgKind = kind; if (kind === "off") return;
    const c = ac(); if (!c) return;
    const master = c.createGain(); master.gain.setValueAtTime(0, c.currentTime); master.gain.linearRampToValueAtTime(1, c.currentTime + 2);
    master.connect(c.destination);
    const nodes = [master];
    if (kind === "white") {
      const s = loop(c, noiseBuffer(c, "white")), lp = c.createBiquadFilter(), g = c.createGain();
      lp.type = "lowpass"; lp.frequency.value = 9000; g.gain.value = .05;
      s.connect(lp).connect(g).connect(master); s.start(); nodes.push(s);
    } else if (kind === "green") {
      // "green noise": soft noise centred around the middle of hearing, like a distant waterfall
      const s = loop(c, noiseBuffer(c, "white")), bp = c.createBiquadFilter(), g = c.createGain();
      bp.type = "bandpass"; bp.frequency.value = 500; bp.Q.value = .5; g.gain.value = .22;
      s.connect(bp).connect(g).connect(master); s.start(); nodes.push(s);
    } else if (kind === "rain") {
      const s = loop(c, noiseBuffer(c, "brown")), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), g = c.createGain();
      hp.type = "highpass"; hp.frequency.value = 300; lp.type = "lowpass"; lp.frequency.value = 5000; g.gain.value = .5;
      s.connect(hp).connect(lp).connect(g).connect(master); s.start(); nodes.push(s);
      const h = c.createBufferSource(); h.buffer = noiseBuffer(c, "white"); h.loop = true;
      const hf = c.createBiquadFilter(), hg = c.createGain(); hf.type = "highpass"; hf.frequency.value = 6000; hg.gain.value = .012;
      h.connect(hf).connect(hg).connect(master); h.start(); nodes.push(h);
      // drops on leaves and the roof
      const drops = setInterval(() => {
        if (!bg) return;
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          const t0 = c.currentTime + Math.random() * .25, o = c.createOscillator(), dg = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
          o.type = "sine"; o.frequency.setValueAtTime(1800 + Math.random() * 2600, t0); o.frequency.exponentialRampToValueAtTime(400 + Math.random() * 300, t0 + .05);
          dg.gain.setValueAtTime(.0001, t0); dg.gain.exponentialRampToValueAtTime(.015 + Math.random() * .02, t0 + .004); dg.gain.exponentialRampToValueAtTime(.0001, t0 + .07);
          o.connect(dg); if (pan) { pan.pan.value = Math.random() * 2 - 1; dg.connect(pan).connect(master); } else dg.connect(master);
          o.start(t0); o.stop(t0 + .1);
        }
      }, 120);
      nodes.push({ stop: () => clearInterval(drops) });
    } else if (kind === "binaural") {
      // 10 Hz difference between ears (alpha, calm focus). Needs headphones.
      const merger = c.createChannelMerger(2), g = c.createGain(); g.gain.value = .07;
      [[200, 0], [210, 1]].forEach(([f, ch]) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(merger, 0, ch); o.start(); nodes.push(o); });
      merger.connect(g).connect(master);
      const s = loop(c, noiseBuffer(c, "brown")), lp = c.createBiquadFilter(), ng = c.createGain(); lp.type = "lowpass"; lp.frequency.value = 600; ng.gain.value = .12;
      s.connect(lp).connect(ng).connect(master); s.start(); nodes.push(s);
    }
    bg = { master, nodes };
  }
  function stopBg() {
    if (!bg) return;
    const { master, nodes } = bg; bg = null;
    try { const c = ac(); master.gain.cancelScheduledValues(c.currentTime); master.gain.setValueAtTime(master.gain.value, c.currentTime); master.gain.linearRampToValueAtTime(0, c.currentTime + .6); } catch (e) {}
    setTimeout(() => nodes.forEach((n) => { try { n.stop ? n.stop() : 0; n.disconnect && n.disconnect(); } catch (e) {} }), 700);
  }
  window.Sound = { unlock: ac, start, end, tick, alarmStart, alarmStop, setMuted, get ringing() { return !!alarm; }, get muted() { return muted; }, setBg, stopBg, get bg() { return bgKind; }, KINDS: ["off", "rain", "green", "white", "binaural"] };
})();
