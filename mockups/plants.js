// Realistic-style plant drawings. Each plant is drawn from its growth g (0 → 1).
// Shapes are built from curves with gradients, veins, variegation and soft shadows.
(function () {
  const cubic = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]; };
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  function stem(c, g, n = 48) { let d = ""; for (let i = 0; i <= n * g; i++) { const [x, y] = cubic(...c, i / n); d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); } return d; }
  function angleAt(c, t) { const a = cubic(...c, Math.max(0, t - .02)), b = cubic(...c, Math.min(1, t + .02)); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; }
  function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  let uid = 0;

  // shared gradients / filters, defined once per svg
  function defs(id) {
    return `<defs>
      <linearGradient id="${id}-pothos" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3f7a2e"/><stop offset=".55" stop-color="#5e9b3a"/><stop offset="1" stop-color="#7cb24a"/></linearGradient>
      <linearGradient id="${id}-pothos2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#36692a"/><stop offset="1" stop-color="#5a9238"/></linearGradient>
      <linearGradient id="${id}-mon" x1="0" y1="1" x2=".4" y2="0"><stop offset="0" stop-color="#1f4f2b"/><stop offset=".6" stop-color="#2f6b38"/><stop offset="1" stop-color="#3f8044"/></linearGradient>
      <linearGradient id="${id}-monyoung" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4f8f3c"/><stop offset="1" stop-color="#86b85a"/></linearGradient>
      <linearGradient id="${id}-ech" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c99aa6"/><stop offset=".25" stop-color="#a9c2bb"/><stop offset="1" stop-color="#7fa39c"/></linearGradient>
      <linearGradient id="${id}-ech2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b0b8"/><stop offset=".3" stop-color="#bcd3cc"/><stop offset="1" stop-color="#93b5ad"/></linearGradient>
      <linearGradient id="${id}-snake" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1d3d26"/><stop offset=".5" stop-color="#2e5c38"/><stop offset="1" stop-color="#1f4429"/></linearGradient>
      <linearGradient id="${id}-stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4d7a35"/><stop offset="1" stop-color="#2f5524"/></linearGradient>
      <radialGradient id="${id}-soil" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#4a3526"/><stop offset="1" stop-color="#2b1e15"/></radialGradient>
      <filter id="${id}-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#0b1a0d" flood-opacity=".16"/></filter>
      <filter id="${id}-grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .08 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    </defs>`;
  }

  const POTS = {
    cream: ["#f4f0e8", "#dcd5c9", "#c9c0b2"],
    terra: ["#d08a62", "#b86c47", "#9a5434"],
    sage:  ["#a9bfae", "#8ea795", "#738c7a"],
    char:  ["#4a4642", "#33302d", "#211f1d"],
    blue:  ["#8fa7c4", "#6f8aab", "#56708f"],
  };
  // The pot is drawn in two parts so stems come out of the soil behind the front lip of the rim.
  function pot(id, kind, plant) {
    const [l, m, d] = POTS[kind]; const g = `${id}-pot-${kind}`;
    return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${m}"/><stop offset=".3" stop-color="${l}"/><stop offset=".7" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs>
      <ellipse cx="100" cy="242" rx="44" ry="4.5" fill="#000" opacity=".12"/>
      <path d="M60 186 L140 186 L132 234 Q131 240 124 240 L76 240 Q69 240 68 234 Z" fill="url(#${g})"/>
      <path d="M60 186 L140 186 L132 234 Q131 240 124 240 L76 240 Q69 240 68 234 Z" filter="url(#${id}-grain)" fill="#fff"/>
      <path d="M61 188 L139 188 L138.4 193 L61.6 193 Z" fill="#000" opacity=".1"/>
      <rect x="54" y="173" width="92" height="15" rx="3.5" fill="url(#${g})"/>
      <ellipse cx="100" cy="176" rx="42" ry="3.4" fill="url(#${id}-soil)"/>
      <g class="sway">${plant}</g>
      <path d="M54 177.5 L146 177.5 L146 184.5 Q146 188 142.5 188 L57.5 188 Q54 188 54 184.5 Z" fill="url(#${g})"/>
      <rect x="54" y="177.5" width="92" height="1.6" fill="#fff" opacity=".3"/>`;
  }

  // ---------- leaves ----------
  function pothosLeaf(id, x, y, rot, s, variant, r) {
    if (s <= 0.02) return "";
    const L = 27, cid = `${id}-c${uid++}`;
    const shape = `M0 0 C -6 -1 -13 -6 -13 -13 C -13 -19 -8 -22 -4 -21 C -2 -20.5 -0.6 -19.5 0 -18.5 C 0.6 -19.5 2 -20.5 4 -21 C 8 -22 13 -19 13 -13 C 13 -6 6 -1 0 0 Z`;
    // leaf points along -y; base (petiole) at origin, tip at top: flip so tip goes outward
    const streaks = variant ? [0,1].map(i => `<path d="M${(-5 + i * 7 + r() * 3).toFixed(1)} -2 Q ${(-7 + i * 9 + r() * 3).toFixed(1)} -11 ${(-3 + i * 5 + r() * 2).toFixed(1)} -19" stroke="#e8df9a" stroke-width="${(.6 + r() * .9).toFixed(1)}" fill="none" opacity=".45"/>`).join("") : "";
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(s * L / 22).toFixed(3)}) scale(1 -1) translate(0 21)">
      <clipPath id="${cid}"><path d="${shape}"/></clipPath>
      <path d="${shape}" fill="url(#${id}-${variant === 2 ? "pothos2" : "pothos"})" filter="url(#${id}-sh)"/>
      <g clip-path="url(#${cid})">${streaks}
        <path d="M0 -1 C 0 -8 0 -14 0 -19" stroke="#c9e0a0" stroke-width=".7" fill="none" opacity=".8"/>
        ${[-1, 1].map(sd => [5, 10, 14].map(k => `<path d="M0 -${k} q ${sd * 5} -2 ${sd * 9} -${k / 3 + 2}" stroke="#c9e0a0" stroke-width=".45" fill="none" opacity=".55"/>`).join("")).join("")}
        <path d="M-13 -13 C -10 -20 -4 -22 0 -18.5" stroke="#fff" stroke-width="1" opacity=".18" fill="none"/>
      </g></g>`;
  }
  function monsteraLeaf(id, x, y, rot, s, maturity) {
    if (s <= 0.02) return "";
    const cid = `${id}-m${uid++}`;
    // heart-shaped leaf: petiole joins at the origin, the tip points along -y
    const shape = `M0 -5 C -9 7 -40 7 -47 -14 C -54 -40 -32 -68 0 -74 C 32 -68 54 -40 47 -14 C 40 7 9 7 0 -5 Z`;
    let cuts = "", holes = "";
    if (maturity > .5) {
      const depth = Math.min(1, (maturity - .5) / .4);           // how far the splits reach toward the midrib
      const inner = 44 - 24 * depth;
      [-1, 1].forEach(sd => [12, 27, 42, 56].forEach((yk, k) => {
        const ix = sd * inner * (1 - k * .06), iy = -yk;          // inner end of the split
        const ox = sd * 64, oy = -yk - 22;                         // outside the leaf (clipped)
        const nx = -(oy - iy), ny = ox - ix, nl = Math.hypot(nx, ny), hw = 4 + depth * 2.4;
        cuts += `<path d="M${ix.toFixed(1)} ${iy.toFixed(1)} L${(ox + nx / nl * hw).toFixed(1)} ${(oy + ny / nl * hw).toFixed(1)} L${(ox - nx / nl * hw).toFixed(1)} ${(oy - ny / nl * hw).toFixed(1)} Z" fill="var(--bg)"/>`;
        if (maturity > .82 && k > 0 && k < 3) {
          const hx = sd * (inner * .45 + 3), hy = -yk + 6;
          holes += `<ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="1.6" ry="3.6" transform="rotate(${sd * 58} ${hx.toFixed(1)} ${hy.toFixed(1)})" fill="var(--bg)"/>`;
        }
      }));
    }
    const veins = [-1, 1].map(sd => [10, 22, 34, 46, 58].map(yk => `<path d="M0 -${yk - 2} Q ${sd * 18} -${yk + 4} ${sd * 50} -${yk + 22}" stroke="#a9d08c" stroke-width=".7" fill="none" opacity=".28"/>`).join("")).join("");
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)} ${(s * .92).toFixed(3)})">
      <clipPath id="${cid}"><path d="${shape}"/></clipPath>
      <g filter="url(#${id}-sh)"><g clip-path="url(#${cid})">
        <path d="${shape}" fill="url(#${id}-${maturity > .35 ? "mon" : "monyoung"})"/>
        <path d="M0 -4 C 0 -30 0 -52 0 -73" stroke="#b5d89a" stroke-width="1.4" fill="none" opacity=".55"/>
        ${veins}
        <path d="M-47 -14 C -54 -40 -32 -68 0 -74" stroke="#fff" stroke-width="3" opacity=".08" fill="none"/>
        ${cuts}${holes}
      </g></g></g>`;
  }

  // ---------- plants ----------
  const PLANTS = {
    pothos(id, g, seed = 7, variant = 1) {
      const r = rnd(seed);
      const vines = [
        [[96,176],[78,128],[34,128],[30,234]],
        [[104,176],[124,124],[170,132],[170,226]],
        [[100,176],[94,140],[110,104],[120,80]],
        [[98,176],[86,150],[58,150],[52,196]],
      ];
      let back = "", front = "";
      vines.forEach((c, vi) => {
        const vg = ease(g * 1.3 - vi * .1);
        if (!vg) return;
        const path = `<path d="${stem(c, vg)}" fill="none" stroke="url(#${id}-stem)" stroke-width="2" stroke-linecap="round"/>`;
        let leaves = "";
        const n = 7;
        for (let i = 1; i <= n; i++) {
          const t = i / (n + 1); if (vg < t) continue;
          const [x, y] = cubic(...c, t), side = i % 2 ? 1 : -1;
          const grow = ease((vg - t) / .14) * (.75 + (1 - t) * .45 + r() * .1);
          const v = r() < .55 ? variant : (r() < .5 ? 2 : 0);
          leaves += pothosLeaf(id, x, y, angleAt(c, t) - 90 + side * (50 + r() * 20), grow, v, r);
        }
        if (vi === 2) front += path + leaves; else back += path + leaves;
      });
      return back + front;
    },
    monstera(id, g) {
      const stems = [
        { c: [[100,176],[101,140],[104,104],[108,72]], rot: 18, t0: 0 },
        { c: [[100,176],[95,144],[74,116],[50,104]], rot: -62, t0: .2 },
        { c: [[100,176],[106,140],[128,118],[152,106]], rot: 66, t0: .38 },
        { c: [[100,176],[98,160],[84,150],[66,150]], rot: -84, t0: .58 },
      ];
      let s = "";
      stems.forEach((st, i) => {
        const sg = ease((g - st.t0) / (1 - st.t0) * 1.15);
        if (!sg) return;
        s += `<path d="${stem(st.c, sg)}" fill="none" stroke="url(#${id}-stem)" stroke-width="3.2" stroke-linecap="round"/>`;
        const lg = clamp((sg - .2) / .65); if (!lg) return;
        const [x, y] = cubic(...st.c, sg);
        s += monsteraLeaf(id, x, y, st.rot, (.28 + .5 * lg) * (i === 3 ? .75 : 1), lg);
      });
      return s;
    },
    echeveria(id, g) {
      let s = "";
      const rings = [ { n: 11, len: 52, w: 16, spread: 86 }, { n: 9, len: 44, w: 15, spread: 70 }, { n: 7, len: 35, w: 14, spread: 50 }, { n: 5, len: 26, w: 11, spread: 30 }, { n: 3, len: 17, w: 9, spread: 12 } ];
      // outer ring first (behind), inner rings on top
      rings.forEach((rg, ri) => {
        const k = ease(g * 1.5 - (rings.length - 1 - ri) * .14);
        if (!k) return;
        for (let i = 0; i < rg.n; i++) {
          const a = -rg.spread + 2 * rg.spread * (i / (rg.n - 1 || 1));
          const len = rg.len * (.4 + .6 * k), w = rg.w;
          s += `<g transform="translate(100 177) rotate(${a.toFixed(1)})" filter="url(#${id}-sh)">
            <path d="M0 0 C -${w*.8} -${len*.25} -${w} -${len*.7} -1.2 -${len} L 0 -${len + 3} L 1.2 -${len} C ${w} -${len*.7} ${w*.8} -${len*.25} 0 0 Z" fill="url(#${id}-${ri % 2 ? "ech2" : "ech"})"/>
            <path d="M0 -2 L0 -${len*.85}" stroke="#fff" stroke-width=".8" opacity=".25"/>
            <path d="M-${w*.55} -${len*.35} C -${w*.6} -${len*.6} -${w*.3} -${len*.85} 0 -${len}" stroke="#fff" stroke-width="1.2" opacity=".2" fill="none"/></g>`;
        }
      });
      return s;
    },
    snake(id, g) {
      const leaves = [ [-22, -12, .72, .3], [20, 10, .8, .2], [-10, -4, 1.0, .1], [10, 3, .92, 0], [0, -1, 1.12, .05], [-30, -20, .55, .45], [30, 18, .6, .5] ];
      let s = "";
      leaves.forEach(([dx, rot, h, t0]) => {
        const lg = ease((g - t0) / (1 - t0) * 1.1); if (!lg) return;
        const H = 132 * h * lg, W = 8 + 2 * h;
        const bands = Array.from({ length: Math.max(2, Math.floor(H / 9)) }, (_, k) => {
          const y = -(k + .7) * 9; return `<path d="M-${W} ${y} q ${W*.5} -3.5 ${W} 0 t ${W} 0" stroke="${k % 2 ? "#7ea27a" : "#47744c"}" stroke-width="1.3" fill="none" opacity=".55"/>`; }).join("");
        const cid = `${id}-s${uid++}`;
        const shape = `M-${W} 0 C -${W+2} -${H*.45} -${W*.6} -${H*.85} 0 -${H} C ${W*.6} -${H*.85} ${W+2} -${H*.45} ${W} 0 Z`;
        s += `<g transform="translate(${100 + dx} 178) rotate(${rot})" filter="url(#${id}-sh)">
          <clipPath id="${cid}"><path d="${shape}"/></clipPath>
          <path d="${shape}" fill="url(#${id}-snake)"/>
          <g clip-path="url(#${cid})">${bands}<path d="M-${W*.2} -4 C -${W*.3} -${H*.5} -${W*.15} -${H*.8} 0 -${H}" stroke="#fff" stroke-width="1.4" opacity=".1" fill="none"/></g>
          <path d="${shape}" fill="none" stroke="#d8c86d" stroke-width="2.2" opacity=".95"/></g>`;
      });
      return s;
    },
  };

  window.drawPlant = function (type, potKind, g, opts = {}) {
    const id = "pl" + (uid++);
    const plant = g > 0 ? PLANTS[type](id, g, opts.seed, opts.variant) : `<ellipse cx="100" cy="176" rx="3" ry="2" fill="#7a5a3e"/>`;
    return `<svg viewBox="0 0 200 248" aria-hidden="true">${defs(id)}${pot(id, potKind, plant)}</svg>`;
  };
})();
