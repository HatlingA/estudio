// Chimes for starting and finishing, and generated background sounds (nothing is downloaded).
(() => {
  "use strict";
  let ctx = null, bg = null, bgKind = "off";
  function ac() {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; }
    return ctx;
  }
  function bell(freqs, gap, vol = .22, len = 1.6) {
    const c = ac(); if (!c) return;
    freqs.forEach((f, i) => {
      const t0 = c.currentTime + i * gap;
      [1, 2.01, 3.02].forEach((h, j) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.value = f * h; o.connect(g); g.connect(c.destination);
        const v = vol / (1 + j * 2.5);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .015); g.gain.exponentialRampToValueAtTime(.0008, t0 + len / (1 + j * .6));
        o.start(t0); o.stop(t0 + len + .1);
      });
    });
  }
  const start = () => bell([523.25, 783.99], .14, .16, 1.1);            // soft rising: C → G
  const end = () => { bell([783.99, 659.25, 1046.5], .32, .22, 2); if (navigator.vibrate) navigator.vibrate([180, 90, 180]); };
  const tick = () => bell([1046.5], 0, .08, .5);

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
  window.Sound = { unlock: ac, start, end, tick, setBg, stopBg, get bg() { return bgKind; }, KINDS: ["off", "rain", "green", "white", "binaural"] };
})();
