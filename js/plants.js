// Realistic-style plant drawings. Each plant is drawn from its growth g (0 → 1).
// Shapes are built from curves with gradients, veins, variegation and soft shadows.
(function () {
  const cubic = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]; };
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  function stem(c, g, n = 48) { let d = ""; for (let i = 0; i <= n * g; i++) { const [x, y] = cubic(...c, i / n); d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); } return d; }
  function angleAt(c, t) { const a = cubic(...c, Math.max(0, t - .02)), b = cubic(...c, Math.min(1, t + .02)); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; }
  function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  let uid = 0, OPT = {};

  // shared gradients / filters, defined once per svg
  function defs(id, o) {
    const P = o.pothos || ["#3f7a2e", "#5e9b3a", "#7cb24a"], E = o.ech || ["#c99aa6", "#a9c2bb", "#7fa39c"], SN = o.snake || ["#1d3d26", "#2e5c38"];
    const F = o.flower || ["#f6f2f5", "#e9d9e6"];
    return `<defs>
      <linearGradient id="${id}-pothos" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${P[0]}"/><stop offset=".55" stop-color="${P[1]}"/><stop offset="1" stop-color="${P[2]}"/></linearGradient>
      <linearGradient id="${id}-pothos2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${P[0]}"/><stop offset="1" stop-color="${P[1]}"/></linearGradient>
      <linearGradient id="${id}-mon" x1="0" y1="1" x2=".4" y2="0"><stop offset="0" stop-color="#1f4f2b"/><stop offset=".6" stop-color="#2f6b38"/><stop offset="1" stop-color="#3f8044"/></linearGradient>
      <linearGradient id="${id}-monyoung" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4f8f3c"/><stop offset="1" stop-color="#86b85a"/></linearGradient>
      <linearGradient id="${id}-ech" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${E[0]}"/><stop offset=".25" stop-color="${E[1]}"/><stop offset="1" stop-color="${E[2]}"/></linearGradient>
      <linearGradient id="${id}-ech2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${E[0]}"/><stop offset=".3" stop-color="${E[1]}" stop-opacity=".85"/><stop offset="1" stop-color="${E[2]}"/></linearGradient>
      <linearGradient id="${id}-snake" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${SN[0]}"/><stop offset=".5" stop-color="${SN[1]}"/><stop offset="1" stop-color="${SN[0]}"/></linearGradient>
      <linearGradient id="${id}-stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4d7a35"/><stop offset="1" stop-color="#2f5524"/></linearGradient>
      <linearGradient id="${id}-gloss" x1="0" y1="1" x2=".3" y2="0"><stop offset="0" stop-color="#18422a"/><stop offset=".6" stop-color="#2a6340"/><stop offset="1" stop-color="#3d7d50"/></linearGradient>
      <linearGradient id="${id}-fuzz" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3e6b3a"/><stop offset="1" stop-color="#6d9a5a"/></linearGradient>
      <radialGradient id="${id}-fl" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${F[0]}"/><stop offset="1" stop-color="${F[1]}"/></radialGradient>
      <linearGradient id="${id}-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5a3c"/><stop offset="1" stop-color="#5a3f28"/></linearGradient>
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
    talavera: ["#fdfaf3", "#f1eadc", "#d8cdb9"],
    amarillo: ["#f7dc8f", "#eec45e", "#cf9f3d"],
    barro: ["#d98a5f", "#bf6a43", "#9c4f2e"],
  };
  // hand-painted patterns, like Talavera from Puebla
  function decor(kind) {
    const B = "#1f4f9e", Y = "#e8a32e", O = "#c4562f";
    if (kind === "talavera" || kind === "amarillo") {
      const main = kind === "talavera" ? B : O, second = kind === "talavera" ? Y : B;
      const petals = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="100" cy="206" rx="2.6" ry="6.2" transform="rotate(${a} 100 213)" fill="${main}"/>`).join("");
      const side = (x) => `<circle cx="${x}" cy="213" r="5" fill="none" stroke="${main}" stroke-width="1.6"/><circle cx="${x}" cy="213" r="1.8" fill="${second}"/>`;
      return { body: `<path d="M62.6 196 L137.4 196" stroke="${main}" stroke-width="2.4"/><path d="M63.4 199.5 L136.6 199.5" stroke="${second}" stroke-width="1.2"/>
          ${petals}<circle cx="100" cy="213" r="3.4" fill="${second}"/>${side(77)}${side(123)}
          <path d="M68.8 229 L131.2 229" stroke="${second}" stroke-width="1.2"/><path d="M69.4 232.5 L130.6 232.5" stroke="${main}" stroke-width="2.4"/>`,
        rim: Array.from({ length: 11 }, (_, i) => `<circle cx="${59 + i * 8.2}" cy="182.8" r="1.6" fill="${main}"/>`).join("") };
    }
    if (kind === "barro") return { body: `<path d="M63 200 Q 72 194 81 200 T 99 200 T 117 200 T 135 200" stroke="#f5e6c8" stroke-width="1.6" fill="none" opacity=".85"/>
        ${[74, 87, 100, 113, 126].map((x) => `<circle cx="${x}" cy="214" r="1.8" fill="#f5e6c8" opacity=".85"/>`).join("")}`, rim: "" };
    return { body: "", rim: "" };
  }
  // The pot is drawn in two parts so stems come out of the soil behind the front lip of the rim.
  function pot(id, kind, plant) {
    const [l, m, d] = POTS[kind]; const g = `${id}-pot-${kind}`, dc = decor(kind);
    return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${m}"/><stop offset=".3" stop-color="${l}"/><stop offset=".7" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs>
      <ellipse cx="100" cy="242" rx="44" ry="4.5" fill="#000" opacity=".12"/>
      <path d="M60 186 L140 186 L132 234 Q131 240 124 240 L76 240 Q69 240 68 234 Z" fill="url(#${g})"/>
      <path d="M60 186 L140 186 L132 234 Q131 240 124 240 L76 240 Q69 240 68 234 Z" filter="url(#${id}-grain)" fill="#fff"/>
      ${dc.body}
      <path d="M61 188 L139 188 L138.4 193 L61.6 193 Z" fill="#000" opacity=".1"/>
      <rect x="54" y="173" width="92" height="15" rx="3.5" fill="url(#${g})"/>
      <ellipse cx="100" cy="176" rx="42" ry="3.4" fill="url(#${id}-soil)"/>
      <g class="sway">${plant}</g>
      <path d="M54 177.5 L146 177.5 L146 184.5 Q146 188 142.5 188 L57.5 188 Q54 188 54 184.5 Z" fill="url(#${g})"/>
      <rect x="54" y="177.5" width="92" height="1.6" fill="#fff" opacity=".3"/>${dc.rim}`;
  }

  // ---------- leaves ----------
  function pothosLeaf(id, x, y, rot, s, variant, r) {
    if (s <= 0.02) return "";
    const L = 27, cid = `${id}-c${uid++}`;
    const shape = `M0 0 C -6 -1 -13 -6 -13 -13 C -13 -19 -8 -22 -4 -21 C -2 -20.5 -0.6 -19.5 0 -18.5 C 0.6 -19.5 2 -20.5 4 -21 C 8 -22 13 -19 13 -13 C 13 -6 6 -1 0 0 Z`;
    // leaf points along -y; base (petiole) at origin, tip at top: flip so tip goes outward
    const streaks = variant ? [0,1].map(i => `<path d="M${(-5 + i * 7 + r() * 3).toFixed(1)} -2 Q ${(-7 + i * 9 + r() * 3).toFixed(1)} -11 ${(-3 + i * 5 + r() * 2).toFixed(1)} -19" stroke="${OPT.streak || "#e8df9a"}" stroke-width="${(.6 + r() * .9).toFixed(1)}" fill="none" opacity="${OPT.streakOp || .45}"/>`).join("") : "";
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
        ${OPT.speckle ? Array.from({ length: 14 }, (_, k) => `<circle cx="${((k * 37) % 80 - 40).toFixed(1)}" cy="${(-6 - (k * 23) % 62).toFixed(1)}" r="${(1.2 + (k % 4) * .9).toFixed(1)}" fill="#efe6c2" opacity=".85"/>`).join("") : ""}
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
          const y = -(k + .7) * 9; return `<path d="M-${W} ${y} q ${W*.5} -3.5 ${W} 0 t ${W} 0" stroke="${k % 2 ? "#7ea27a" : "#47744c"}" stroke-width="1.3" fill="none" opacity="${OPT.bands ?? .55}"/>`; }).join("");
        const cid = `${id}-s${uid++}`;
        const shape = `M-${W} 0 C -${W+2} -${H*.45} -${W*.6} -${H*.85} 0 -${H} C ${W*.6} -${H*.85} ${W+2} -${H*.45} ${W} 0 Z`;
        s += `<g transform="translate(${100 + dx} 178) rotate(${rot})" filter="url(#${id}-sh)">
          <clipPath id="${cid}"><path d="${shape}"/></clipPath>
          <path d="${shape}" fill="url(#${id}-snake)"/>
          <g clip-path="url(#${cid})">${bands}<path d="M-${W*.2} -4 C -${W*.3} -${H*.5} -${W*.15} -${H*.8} 0 -${H}" stroke="#fff" stroke-width="1.4" opacity=".1" fill="none"/></g>
          ${OPT.margin === "none" ? "" : `<path d="${shape}" fill="none" stroke="${OPT.margin || "#d8c86d"}" stroke-width="2.2" opacity=".95"/>`}</g>`;
      });
      return s;
    },
  };

  // ---------- flowering plants ----------
  const isOpen = (i) => OPT.blooms == null || i < OPT.blooms;
  const flowerAt = (x, y, s, body) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})">${body}</g>`;

  PLANTS.orchid = function (id, g) {
    let s = "";
    // broad glossy leaves resting over the rim
    [[-1, -8, 1], [1, -14, .95], [-1, -30, .8], [1, -36, .72]].forEach(([sd, rot, sz], i) => {
      const k = ease(g * 2.2 - i * .18); if (!k) return;
      const L = 62 * sz * k, W = 13 * sz * (.6 + .4 * k);
      s += `<g transform="translate(${100 + sd * 2} 174) scale(${sd} 1) rotate(${rot})" filter="url(#${id}-sh)">
        <path d="M0 0 C 10 -${W} ${L * .7} -${W * 1.05} ${L} -2 C ${L * .7} ${W * .55} 10 ${W * .5} 0 0 Z" fill="url(#${id}-gloss)"/>
        <path d="M3 -1 C ${L * .4} -4 ${L * .7} -4 ${L - 3} -2" stroke="#fff" stroke-width="1" opacity=".18" fill="none"/></g>`;
    });
    // arching flower spike with blooms
    const c = [[103, 172], [102, 96], [124, 40], [176, 70]];
    const sg = ease((g - .28) / .38); if (!sg) return s;
    s += `<path d="${stem(c, sg)}" fill="none" stroke="#5b6b3a" stroke-width="1.8" stroke-linecap="round"/>`;
    const n = 5;
    for (let i = 0; i < n; i++) {
      const t = .24 + i * .17; if (sg < t) continue;
      const [x, y] = cubic(...c, t);
      const k = ease((g - .55 - i * .05) / .2);
      if (k < .35 || !isOpen(i)) { s += `<ellipse cx="${x}" cy="${y + 4}" rx="${2 + k * 6}" ry="${2.6 + k * 6}" fill="url(#${id}-fl)" stroke="#7e8f4c" stroke-width=".6"/>`; continue; }
      const lip = OPT.lip || "#c0396b";
      s += flowerAt(x + (i % 2 ? 3 : -2), y + 12, .5 + .36 * k, `<g filter="url(#${id}-sh)">
        <ellipse cx="0" cy="-11" rx="4.5" ry="9" fill="url(#${id}-fl)"/>
        <ellipse cx="0" cy="-11" rx="4.5" ry="9" fill="url(#${id}-fl)" transform="rotate(125)"/>
        <ellipse cx="0" cy="-11" rx="4.5" ry="9" fill="url(#${id}-fl)" transform="rotate(-125)"/>
        <ellipse cx="-9" cy="-2" rx="9.5" ry="8.5" fill="url(#${id}-fl)"/>
        <ellipse cx="9" cy="-2" rx="9.5" ry="8.5" fill="url(#${id}-fl)"/>
        <path d="M-4 3 C -6 9 -2 12 0 12 C 2 12 6 9 4 3 C 2 1 -2 1 -4 3 Z" fill="${lip}"/>
        <circle cx="0" cy="0" r="2.2" fill="#f2d15a"/>
        <path d="M-15 -4 C -12 -8 -6 -8 -3 -5" stroke="#fff" stroke-width="1" opacity=".35" fill="none"/></g>`);
    }
    return s;
  };

  PLANTS.anthurium = function (id, g) {
    let s = "";
    const heart = `M0 0 C -10 -6 -26 -8 -26 -26 C -26 -44 -10 -56 0 -66 C 10 -56 26 -44 26 -26 C 26 -8 10 -6 0 0 Z`;
    const leaves = [{ c: [[100,176],[96,140],[70,120],[52,112]], rot: -58 }, { c: [[100,176],[104,140],[132,122],[150,114]], rot: 60 },
                    { c: [[100,176],[100,130],[92,96],[84,78]], rot: -14 }, { c: [[100,176],[98,156],[78,150],[60,154]], rot: -96 }, { c: [[100,176],[103,156],[124,150],[142,156]], rot: 96 }];
    leaves.forEach((L, i) => {
      const sg = ease(g * 1.6 - i * .14); if (!sg) return;
      s += `<path d="${stem(L.c, sg)}" fill="none" stroke="url(#${id}-stem)" stroke-width="2.4" stroke-linecap="round"/>`;
      const [x, y] = cubic(...L.c, sg), sc = .3 + .45 * sg;
      s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${L.rot}) scale(${sc.toFixed(3)})" filter="url(#${id}-sh)">
        <path d="${heart}" fill="url(#${id}-gloss)"/><path d="M0 -2 L0 -64" stroke="#8fbf98" stroke-width="1.2" opacity=".5"/>
        ${[-1, 1].map(sd => `<path d="M0 -14 Q ${sd * 14} -24 ${sd * 18} -44" stroke="#8fbf98" stroke-width=".8" opacity=".35" fill="none"/>`).join("")}
        <path d="M-26 -26 C -26 -44 -10 -56 0 -66" stroke="#fff" stroke-width="2" opacity=".14" fill="none"/></g>`;
    });
    // waxy spathes with a spadix
    const fl = [{ c: [[100,176],[100,130],[118,100],[124,84]], rot: 12 }, { c: [[100,176],[98,140],[82,116],[70,104]], rot: -18 }, { c: [[100,176],[104,150],[126,136],[138,132]], rot: 30 }];
    fl.forEach((F, i) => {
      const sg = ease((g - .4 - i * .1) / .35); if (!sg) return;
      s += `<path d="${stem(F.c, sg)}" fill="none" stroke="#4f7a3a" stroke-width="1.8" stroke-linecap="round"/>`;
      const [x, y] = cubic(...F.c, sg), sc = .25 + .55 * ease((g - .5 - i * .1) / .3);
      if (sc <= .26 || !isOpen(i)) return;
      s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${F.rot}) scale(${sc.toFixed(3)})" filter="url(#${id}-sh)">
        <path d="M0 0 C -8 -6 -22 -4 -24 8 C -26 22 -12 34 0 46 C 12 34 26 22 24 8 C 22 -4 8 -6 0 0 Z" fill="url(#${id}-fl)"/>
        <path d="M-18 4 C -20 14 -12 24 -4 32" stroke="#fff" stroke-width="2.4" opacity=".3" fill="none"/>
        <path d="M0 4 L0 40" stroke="#000" stroke-width=".8" opacity=".12"/>
        <path d="M1 2 C 4 -8 10 -16 16 -20" stroke="${OPT.spadix || "#f1d97a"}" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>`;
    });
    return s;
  };

  PLANTS.violet = function (id, g) {
    let s = "";
    const ring = (n, len, a0, a1, sc, k) => { for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * (i / (n - 1));
      s += `<g transform="translate(100 174) rotate(${a.toFixed(1)})" filter="url(#${id}-sh)">
        <path d="M0 0 L0 -${(len * k).toFixed(1)}" stroke="#5f8a4a" stroke-width="2"/>
        <ellipse cx="0" cy="-${(len * k + 12 * sc).toFixed(1)}" rx="${(12 * sc).toFixed(1)}" ry="${(14 * sc).toFixed(1)}" fill="url(#${id}-fuzz)" stroke="#a9c995" stroke-width=".9" stroke-opacity=".55"/>
        <path d="M0 -${(len * k + 2).toFixed(1)} L0 -${(len * k + 24 * sc).toFixed(1)}" stroke="#a9c995" stroke-width=".7" opacity=".5"/></g>`; } };
    const k1 = ease(g * 1.8), k2 = ease(g * 1.8 - .25), k3 = ease(g * 1.8 - .5);
    if (k1) ring(8, 26, -82, 82, .6 + .5 * k1, k1);
    if (k2) ring(6, 16, -60, 60, .55 + .45 * k2, k2);
    if (k3) ring(4, 6, -36, 36, .5 + .4 * k3, k3);
    const spots = [[100,128],[86,134],[114,133],[93,120],[108,119],[78,146],[122,145],[100,112],[88,108]];
    spots.forEach(([x, y], i) => {
      const k = OPT.blooms == null ? ease((g - .5 - i * .04) / .25) : (isOpen(i) ? 1 : 0); if (!k && OPT.blooms == null) return;
      if (!k) { if (g > .3) s += `<circle cx="${x}" cy="${y + 6}" r="2.2" fill="#6d8f4f"/>`; return; }
      s += `<path d="M100 160 Q ${(100 + (x - 100) * .4).toFixed(1)} ${y + 20} ${x} ${y}" stroke="#7a5a6a" stroke-width=".9" fill="none" opacity=".7"/>`;
      s += flowerAt(x, y, .3 + .7 * k, `<g filter="url(#${id}-sh)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-5" rx="4.4" ry="5.2" transform="rotate(${a})" fill="url(#${id}-fl)"/>`).join("")}
        <circle r="2.1" fill="#f3d23e"/><circle cx="-.6" cy="-.6" r=".8" fill="#fff6b0"/></g>`);
    });
    return s;
  };

  PLANTS.bougainvillea = function (id, g, seed = 4) {
    const r = rnd(seed); let s = "";
    const canes = [[[98,176],[90,120],[60,96],[40,110]], [[102,176],[110,118],[140,92],[162,104]], [[100,176],[100,120],[104,80],[96,46]], [[99,176],[84,140],[62,150],[48,170]]];
    let blooms = "", bi = 0;
    canes.forEach((c, ci) => {
      const cg = ease(g * 1.4 - ci * .12); if (!cg) return;
      s += `<path d="${stem(c, cg)}" fill="none" stroke="url(#${id}-wood)" stroke-width="2.6" stroke-linecap="round"/>`;
      for (let i = 1; i <= 8; i++) {
        const t = i / 9; if (cg < t) continue;
        const [x, y] = cubic(...c, t), side = i % 2 ? 1 : -1, a = angleAt(c, t) + side * 60;
        const k = ease((cg - t) / .15);
        s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(${(.5 + .5 * k).toFixed(2)})" filter="url(#${id}-sh)"><path d="M0 0 C 4 -4 12 -4 16 0 C 12 4 4 4 0 0 Z" fill="url(#${id}-pothos2)"/></g>`;
        if (i % 2 === 0 || i === 8) {
          let bk = ease((g - .45 - (t * .25) - ci * .04) / .25);
          if (OPT.blooms != null) bk = (((bi++) * 7) % 16) < OPT.blooms ? 1 : 0;
          if (!bk) { blooms += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4" fill="#7d9a4a"/>`; continue; }
          const ox = (r() - .5) * 8, oy = (r() - .5) * 8;
          blooms += flowerAt(x + ox, y + oy, .4 + .75 * bk, `<g filter="url(#${id}-sh)" transform="rotate(${(r() * 120).toFixed(0)})">${[0, 120, 240].map(a => `<path d="M0 0 C -6 -3 -7 -11 0 -14 C 7 -11 6 -3 0 0 Z" transform="rotate(${a})" fill="url(#${id}-fl)"/><path d="M0 -2 L0 -11" transform="rotate(${a})" stroke="#000" stroke-width=".5" opacity=".12"/>`).join("")}<circle r="1.6" fill="#fbf6e9"/></g>`);
        }
      }
    });
    return s + blooms;
  };

  // ---------- catalog ----------
  // Every variety someone can collect in the greenhouse.
  window.PLANT_VARIETIES = [
    { id: "pothos-golden", type: "pothos", pot: "talavera", en: "Golden pothos", es: "Potos dorado", opts: { seed: 11, variant: 1 } },
    { id: "pothos-neon", type: "pothos", pot: "barro", en: "Neon pothos", es: "Potos neón", opts: { seed: 5, variant: 0, pothos: ["#7aa62a", "#a3cc3a", "#c9e45a"] } },
    { id: "pothos-marble", type: "pothos", pot: "blue", en: "Marble Queen pothos", es: "Potos Marble Queen", opts: { seed: 3, variant: 1, streak: "#f7f4ea", streakOp: .8 } },
    { id: "monstera", type: "monstera", pot: "terra", en: "Monstera", es: "Monstera", opts: {} },
    { id: "monstera-thai", type: "monstera", pot: "amarillo", en: "Thai Constellation monstera", es: "Monstera Thai Constellation", opts: { speckle: true } },
    { id: "snake-laurentii", type: "snake", pot: "barro", en: "Snake plant", es: "Lengua de suegra", opts: {} },
    { id: "snake-moonshine", type: "snake", pot: "sage", en: "Moonshine snake plant", es: "Lengua de suegra Moonshine", opts: { snake: ["#7f9e92", "#a9c4b8"], margin: "none", bands: .15 } },
    { id: "snake-black", type: "snake", pot: "talavera", en: "Black Coral snake plant", es: "Lengua de suegra Black Coral", opts: { snake: ["#132a1d", "#20402c"], margin: "#3c5a44", bands: .35 } },
    { id: "echeveria-blue", type: "echeveria", pot: "amarillo", en: "Blue echeveria", es: "Echeveria azul", opts: {} },
    { id: "echeveria-lola", type: "echeveria", pot: "barro", en: "Echeveria Lola", es: "Echeveria Lola", opts: { ech: ["#d9a9b6", "#cdb9c9", "#a99aae"] } },
    { id: "echeveria-black", type: "echeveria", pot: "cream", en: "Black Prince echeveria", es: "Echeveria Black Prince", opts: { ech: ["#9b3b4c", "#5a3a44", "#3a2a2e"] } },
    { id: "orchid-white", type: "orchid", pot: "talavera", en: "White orchid", es: "Orquídea blanca", flower: true, opts: { flower: ["#ffffff", "#ece4ec"], lip: "#d7a33a" } },
    { id: "orchid-pink", type: "orchid", pot: "blue", en: "Pink orchid", es: "Orquídea rosa", flower: true, opts: { flower: ["#fbd3e4", "#e58bb3"], lip: "#b5245e" } },
    { id: "orchid-purple", type: "orchid", pot: "amarillo", en: "Purple orchid", es: "Orquídea morada", flower: true, opts: { flower: ["#d9b6ec", "#9a5bbf"], lip: "#5e2380" } },
    { id: "anthurium-red", type: "anthurium", pot: "talavera", en: "Red anthurium", es: "Anturio rojo", flower: true, opts: { flower: ["#ef5a5a", "#b3141f"] } },
    { id: "anthurium-pink", type: "anthurium", pot: "barro", en: "Pink anthurium", es: "Anturio rosa", flower: true, opts: { flower: ["#ffc2d1", "#e9779a"] } },
    { id: "anthurium-white", type: "anthurium", pot: "sage", en: "White anthurium", es: "Anturio blanco", flower: true, opts: { flower: ["#ffffff", "#e7ebe3"], spadix: "#e8d7a2" } },
    { id: "violet-purple", type: "violet", pot: "amarillo", en: "Purple African violet", es: "Violeta africana morada", flower: true, opts: { flower: ["#b58be0", "#6e3fae"] } },
    { id: "violet-pink", type: "violet", pot: "talavera", en: "Pink African violet", es: "Violeta africana rosa", flower: true, opts: { flower: ["#ffc1dc", "#e0679f"] } },
    { id: "violet-blue", type: "violet", pot: "blue", en: "Blue African violet", es: "Violeta africana azul", flower: true, opts: { flower: ["#a8b8f5", "#4b5fc4"] } },
    { id: "bougainvillea-magenta", type: "bougainvillea", pot: "talavera", en: "Magenta bougainvillea", es: "Bugambilia magenta", flower: true, opts: { flower: ["#f160b8", "#b5137a"] } },
    { id: "bougainvillea-orange", type: "bougainvillea", pot: "barro", en: "Orange bougainvillea", es: "Bugambilia naranja", flower: true, opts: { flower: ["#ffb36b", "#e8692a"] } },
    { id: "bougainvillea-white", type: "bougainvillea", pot: "amarillo", en: "White bougainvillea", es: "Bugambilia blanca", flower: true, opts: { flower: ["#ffffff", "#efe9dc"] } },
    { id: "bougainvillea-purple", type: "bougainvillea", pot: "terra", en: "Purple bougainvillea", es: "Bugambilia morada", flower: true, opts: { flower: ["#c78ce8", "#7d33b0"], seed: 9 } },
  ];

  window.drawPlant = function (type, potKind, g, opts = {}) {
    const id = "pl" + (uid++);
    OPT = opts;
    const plant = g > 0 ? PLANTS[type](id, g, opts.seed, opts.variant) : `<ellipse cx="100" cy="176" rx="3" ry="2" fill="#7a5a3e"/>`;
    return `<svg viewBox="0 0 200 248" aria-hidden="true">${defs(id, opts)}${pot(id, potKind, plant)}</svg>`;
  };
  window.drawVariety = function (v, g) { return window.drawPlant(v.type, v.pot, g, v.opts); };
  // Each page draw starts the drawing ids over, so redrawing the same page gives the same picture (no flicker).
  window.resetPlantIds = function () { uid = 0; };
})();
