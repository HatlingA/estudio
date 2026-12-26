// Welcome scene (Guadalajara rooftops, cathedral spires, papel picado) and the phrase of the day.
(function () {
const SCENES = {
  morning: { sky: "linear-gradient(180deg,#d9654c 0%,#ec8d57 34%,#f6b673 62%,#fcdca3 84%,#fde9c4 100%)", hi: "Buenos <em>días</em>.", sun: { x: 860, y: 600, r: 70, c: "#fff3d2", glow: "#ffe2a0" }, hills: ["#eaa07f", "#dc876c"], stone: "#f1cba8", stoneShade: "#dcae8c", spire: "#f2c14e", tile: "#2f5fae", houses: ["#e5835f", "#f2b45f", "#e2708e", "#5b88c6", "#f6dcbc", "#79b394", "#ee9a52"], win: "rgba(70,30,20,.28)", plaza: "#c66c4b", plaza2: "#b9603f", wall: "#e9a27a", birds: "#7a3b2a" },
  afternoon: { sky: "linear-gradient(180deg,#1f7fb0 0%,#3aa2c6 36%,#7cc6d3 64%,#d9e6c6 86%,#f5e3b5 100%)", hi: "Buenas <em>tardes</em>.", sun: { x: 900, y: 300, r: 54, c: "#fff8e1", glow: "#fff1bf" }, hills: ["#9cc7c7", "#7fb0b0"], stone: "#f4e4c6", stoneShade: "#dccaa6", spire: "#f0b838", tile: "#1f4f9e", houses: ["#d8603a", "#f0ae3a", "#d63b7a", "#2f6db5", "#f7e6cc", "#3f9a74", "#e9874a"], win: "rgba(40,30,30,.3)", plaza: "#c4562f", plaza2: "#b44c28", wall: "#d97a52", birds: "#1f3d55" },
  night: { sky: "linear-gradient(180deg,#120f33 0%,#241c4f 40%,#4b2f6b 68%,#93476e 90%,#c0607a 100%)", hi: "Buenas <em>noches</em>.", sun: { x: 860, y: 320, r: 40, c: "#fdf3dc", glow: "#d9cdf5", moon: true }, hills: ["#2c2652", "#221d45"], stone: "#d7a874", stoneShade: "#b98a5c", spire: "#f4c55a", tile: "#2d4f96", houses: ["#3b2b57", "#4a2f5f", "#2e2a58", "#53325b", "#3a3462", "#43305a"], win: "#ffcf72", plaza: "#2a1f3e", plaza2: "#241a36", wall: "#3a2a52", birds: null },
};
const PP = ["#d63b7a", "#f2a33a", "#2f9a6f", "#2f6db5", "#e0603a", "#8a4fc2"];
// W: how wide the string is. A wide window gets more flags, not bigger ones, so the bottoms are never cut off.
function flagsSVG(W = 1440) {
  const y = (x) => 62 + 74 * (1 - Math.pow((x - W / 2) / (W / 2 + 60), 2));
  let s = `<defs><mask id="ppcut" maskUnits="userSpaceOnUse" x="-4" y="-4" width="64" height="84"><rect x="-4" y="-4" width="64" height="84" fill="#fff"/>
    <circle cx="28" cy="34" r="6.5"/>${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${28 + 13 * Math.cos(a * Math.PI / 180)}" cy="${34 + 13 * Math.sin(a * Math.PI / 180)}" r="3.4"/>`).join("")}
    ${[8, 18, 28, 38, 48].map((x) => `<path d="M${x} 8 l4 5 -4 5 -4 -5z"/>`).join("")}
    <path d="M6 54 l4 4 -4 4 -4 -4z"/><path d="M50 54 l4 4 -4 4 -4 -4z"/><path d="M28 52 l3.5 5 -3.5 5 -3.5 -5z"/></mask></defs>`;
  s += `<path d="M-40 ${y(-40)} Q${W / 2} ${2 * y(W / 2) - (y(-40) + y(W + 40)) / 2} ${W + 40} ${y(W + 40)}" fill="none" stroke="rgba(60,30,30,.45)" stroke-width="1.6"/>`;
  for (let i = 0, x = -10; x < W + 10; i++, x += 64) {
    const yy = y(x + 28), c = PP[i % PP.length];
    s += `<g transform="translate(${x} ${yy})"><g class="pf" style="animation-delay:${-(i * 0.53) % 4.5}s"><path mask="url(#ppcut)" fill="${c}" d="M0 0 H56 V66 l-4.7 6 -4.6 -6 -4.7 6 -4.6 -6 -4.7 6 -4.6 -6 -4.7 6 -4.6 -6 -4.7 6 -4.6 -6 -4.7 6 -4.6 -6 Z"/></g></g>`;
  }
  return s;
}
function sceneSVG(k) {
  const P = SCENES[k]; let s = `<defs><radialGradient id="glow"><stop offset="0" stop-color="${P.sun.glow}" stop-opacity=".75"/><stop offset="1" stop-color="${P.sun.glow}" stop-opacity="0"/></radialGradient>
    <linearGradient id="spireG" x1="0" x2="1"><stop offset="0" stop-color="${P.spire}"/><stop offset=".55" stop-color="${P.spire}"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>`;
  if (k === "night") for (let i = 0; i < 90; i++) { const x = (i * 211) % 1440, yy = (i * 97) % 520 + 10, r = (i % 5 === 0) ? 1.8 : 1.1; s += `<circle class="star" style="animation-delay:${(i % 7) * .4}s" cx="${x}" cy="${yy}" r="${r}" fill="#fff" opacity=".8"/>`; }
  // sun / moon
  s += `<g class="${k === "morning" ? "sunrise" : ""}"><circle cx="${P.sun.x}" cy="${P.sun.y}" r="${P.sun.r * 4}" fill="url(#glow)"/><circle cx="${P.sun.x}" cy="${P.sun.y}" r="${P.sun.r}" fill="${P.sun.c}"/>` +
    (P.sun.moon ? `<circle cx="${P.sun.x - 12}" cy="${P.sun.y - 6}" r="7" fill="#000" opacity=".05"/><circle cx="${P.sun.x + 14}" cy="${P.sun.y + 12}" r="5" fill="#000" opacity=".05"/>` : "") + `</g>`;
  // hills (Sierra in the distance)
  const hill = (base, amp, f, ph, c) => { let d = `M0 900 L0 ${base}`; for (let x = 0; x <= 1440; x += 40) d += ` L${x} ${base - amp * (Math.sin(x / f + ph) * .6 + Math.sin(x / (f * .43) + ph * 2) * .4)}`; return `<path d="${d} L1440 900Z" fill="${c}"/>`; };
  s += hill(600, 46, 210, 1.2, P.hills[0]) + hill(650, 30, 150, 2.8, P.hills[1]);
  // birds
  if (P.birds) [[900, 330], [936, 352], [968, 322], [1000, 450]].forEach(([x, yy], i) => { s += `<g class="bird" style="animation-delay:${-i * 5}s"><path d="M${x} ${yy} q7 -7 14 0 q7 -7 14 0" fill="none" stroke="${P.birds}" stroke-width="2" stroke-linecap="round" opacity=".55"/></g>`; });
  // cathedral (two tiled spires)
  const cx = 1180, ground = 772;
  s += `<g>`;
  s += `<ellipse cx="${cx}" cy="565" rx="52" ry="50" fill="${P.stoneShade}"/><rect x="${cx - 6}" y="500" width="12" height="20" fill="${P.spire}"/>`;
  s += `<rect x="${cx - 128}" y="560" width="256" height="${ground - 560}" fill="${P.stone}"/><path d="M${cx - 70} 560 L${cx} 518 L${cx + 70} 560Z" fill="${P.stone}"/>`;
  s += `<path d="M${cx - 26} ${ground} v-88 a26 26 0 0 1 52 0 v88z" fill="${P.stoneShade}"/><circle cx="${cx}" cy="600" r="15" fill="${P.stoneShade}"/>`;
  [cx - 100, cx + 100].forEach((tx) => {
    s += `<rect x="${tx - 30}" y="450" width="60" height="${ground - 450}" fill="${P.stone}"/><rect x="${tx + 14}" y="450" width="16" height="${ground - 450}" fill="${P.stoneShade}" opacity=".6"/>`;
    s += `<rect x="${tx - 26}" y="398" width="52" height="54" fill="${P.stone}"/>`;
    s += `<path d="M${tx - 15} 446 v-28 a7 7 0 0 1 14 0 v28z M${tx + 1} 446 v-28 a7 7 0 0 1 14 0 v28z" fill="${k === "night" ? "#7a4b2c" : P.stoneShade}"/>`;
    s += `<rect x="${tx - 30}" y="392" width="60" height="7" fill="${P.stoneShade}"/><rect x="${tx - 20}" y="376" width="40" height="17" fill="${P.stone}"/>`;
    s += `<path d="M${tx - 21} 377 Q${tx - 6} 300 ${tx} 232 Q${tx + 6} 300 ${tx + 21} 377Z" fill="url(#spireG)"/>`;
    for (let yy = 365; yy > 260; yy -= 16) { const w = 21 * Math.pow((yy - 232) / 145, .75); s += `<path d="M${tx - w} ${yy} h${2 * w}" stroke="${P.tile}" stroke-width="2.2" opacity=".55"/>`; }
    s += `<path d="M${tx} 232 v-22 M${tx - 6} 218 h12" stroke="${P.stoneShade}" stroke-width="2.4" stroke-linecap="round"/>`;
  });
  s += `</g>`;
  if (k === "night") s = s.replace("</defs>", `<radialGradient id="flood"><stop offset="0" stop-color="#f6c16a" stop-opacity=".22"/><stop offset="1" stop-color="#f6c16a" stop-opacity="0"/></radialGradient></defs>`).replace("<g>", `<ellipse cx="${cx}" cy="520" rx="300" ry="300" fill="url(#flood)"/><g>`);
  // rooftops of the neighbourhood
  for (let i = 0, x = -20; x < 1460; i++) {
    const w = 96 + ((i * 37) % 64), h = 96 + ((i * 53) % 86), top = ground - h, c = P.houses[i % P.houses.length];
    s += `<rect x="${x}" y="${top}" width="${w}" height="${h + 10}" fill="${c}"/><rect x="${x}" y="${top}" width="${w}" height="7" fill="#000" opacity=".1"/>`;
    if (i % 3 === 1) s += `<path d="M${x + w * .2} ${top} h${w * .6} v-10 h-${w * .6}z" fill="${c}"/>`;
    const n = Math.max(1, Math.floor((w - 24) / 36));
    for (let j = 0; j < n; j++) { const wx = x + (w - n * 36) / 2 + j * 36 + 9; const lit = k === "night" ? ((i + j) % 3 !== 0) : true;
      s += `<path d="M${wx} ${top + 46} v-16 a9 9 0 0 1 18 0 v16z" fill="${k === "night" ? (lit ? P.win : "rgba(0,0,0,.35)") : P.win}"/>`;
      if ((i * 3 + j) % 4 === 1) { const fc = k === "night" ? ["#c9488a", "#b23a78"] : ["#d63b7a", "#f2a33a", "#e8559a"]; s += `<rect x="${wx - 3}" y="${top + 46}" width="24" height="6" rx="1.5" fill="${k === "night" ? "#7a3d2a" : "#b8502f"}"/>`;
        for (let f = 0; f < 6; f++) s += `<circle cx="${wx - 1 + f * 4}" cy="${top + 44 - (f % 2) * 3}" r="2.8" fill="${fc[f % fc.length]}"/>`;
        s += `<path d="M${wx + 2} ${top + 52} q-2 8 1 14 M${wx + 15} ${top + 52} q2 6 -1 11" stroke="${k === "night" ? "#2c5a43" : "#3f8a4f"}" stroke-width="2" fill="none" stroke-linecap="round"/>`; } }
    if (h > 130) s += `<path d="M${x + w / 2 - 13} ${ground} v-34 a13 13 0 0 1 26 0 v34z" fill="#000" opacity="${k === "night" ? .35 : .2}"/>`;
    x += w;
  }
  // plaza with saltillo tiles
  s += `<rect x="0" y="${ground}" width="1440" height="${900 - ground}" fill="${P.plaza}"/>`;
  for (let yy = ground + 22, r = 0; yy < 900; yy += 22 + r * 6, r++) s += `<path d="M0 ${yy} H1440" stroke="${P.plaza2}" stroke-width="2"/>`;
  for (let x = -40; x < 1500; x += 70) s += `<path d="M${x} ${ground} L${720 + (x - 720) * 1.9} 900" stroke="${P.plaza2}" stroke-width="2"/>`;
  return s;
}

const FRASES = [
  { es: "¡Échale ganas!", en: "Give it your all.", note: "What everyone says before something hard. Today, that's you.", ex: "Mañana es tu examen de manejo. ¡Échale ganas!", exen: "Your driving test is tomorrow. Give it your all!" },
  { es: "¿Qué onda?", en: "What's up?", note: "The everyday hello between friends.", ex: "¿Qué onda? ¿Cómo te fue en el trabajo?", exen: "What's up? How was work?" },
  { es: "¡Qué padre!", en: "How cool!", note: "Padre here has nothing to do with dads. Padrísimo is even better.", ex: "¿Te vas a Oaxaca el fin de semana? ¡Qué padre!", exen: "You're going to Oaxaca this weekend? How cool!" },
  { es: "No hay bronca.", en: "No problem.", note: "Bronca is literally a fight. No fight, no problem.", ex: "—Perdón, llegué tarde. —No hay bronca, apenas vamos empezando.", exen: "—Sorry I'm late. —No problem, we're just getting started." },
  { es: "Ahorita vengo.", en: "I'll be right back.", note: "Ahorita can mean now, in a bit, or never. Context is everything.", ex: "Voy a la tienda por tortillas, ahorita vengo.", exen: "I'm going to the store for tortillas, I'll be right back." },
  { es: "¡Aguas!", en: "Watch out!", note: "From when people shouted it before tossing water out the window.", ex: "¡Aguas con el escalón, está roto!", exen: "Watch out for the step, it's broken!" },
  { es: "Me late.", en: "I like it. Sounds good to me.", note: "¿Unos tacos? Me late.", ex: "—¿Vamos por unos tacos al pastor? —Me late.", exen: "—Want to go get tacos al pastor? —Sounds good to me." },
  { es: "¡Órale!", en: "Wow! / Come on! / OK, let's do it!", note: "One word, a dozen meanings. The tone tells you which.", ex: "¿Ya terminaste todo? ¡Órale, qué rápido!", exen: "You finished everything already? Wow, that was fast!" },
  { es: "¿Neta?", en: "For real?", note: "La neta means the truth. Neta, neta: honestly.", ex: "¿Neta te vas a vivir a Monterrey?", exen: "For real, you're moving to Monterrey?" },
  { es: "Ni modo.", en: "Oh well. Nothing to be done.", note: "The shrug you say out loud.", ex: "Se fue la luz y no pudimos ver el partido. Ni modo.", exen: "The power went out and we couldn't watch the game. Oh well." },
  { es: "Ya merito.", en: "Almost there.", note: "A very Mexican little word. Keep going, ya merito.", ex: "Ya merito llegamos, nada más faltan dos cuadras.", exen: "We're almost there, just two more blocks." },
  { es: "Está de pelos.", en: "It's awesome.", note: "Literally 'it's of hairs.' Don't ask, just use it.", ex: "El concierto de anoche estuvo de pelos.", exen: "Last night's concert was awesome." },
  { es: "Me cae bien.", en: "I like him (or her).", note: "For people. For things, use me gusta.", ex: "Tu vecina me cae muy bien, es súper amable.", exen: "I really like your neighbor, she's super nice." },
  { es: "¡No manches!", en: "No way!", note: "The polite version. You'll hear stronger ones.", ex: "¡No manches! ¿Ganaste la rifa?", exen: "No way! You won the raffle?" },
  { es: "Me da flojera.", en: "I can't be bothered.", note: "Not today, though. Today you study.", ex: "Me da flojera cocinar hoy, mejor pedimos pizza.", exen: "I can't be bothered to cook today, let's just order pizza." },
  { es: "A poco.", en: "Really? No way?", note: "Said with raised eyebrows: ¿A poco sí?", ex: "¿A poco ya leíste todo el libro?", exen: "No way, you already read the whole book?" },
  { es: "Sale y vale.", en: "Deal. Sounds good.", note: "Or just sale. Short, friendly, very chilango and very tapatío too.", ex: "—Nos vemos a las ocho en la plaza. —Sale y vale.", exen: "—See you at eight in the plaza. —Deal." },
  { es: "Poco a poco se anda lejos.", en: "Little by little, you go far.", note: "A dicho for days like this one.", ex: "No te desesperes con el español: poco a poco se anda lejos.", exen: "Don't get frustrated with Spanish: little by little, you go far." },
  { es: "Camarón que se duerme, se lo lleva la corriente.", en: "The shrimp that falls asleep gets swept away.", note: "You snooze, you lose.", ex: "Compra ya los boletos, que camarón que se duerme, se lo lleva la corriente.", exen: "Buy the tickets now: you snooze, you lose." },
  { es: "Más vale tarde que nunca.", en: "Better late than never.", note: "Starting late today? This one's for you.", ex: "Por fin arreglaron la calle. Más vale tarde que nunca.", exen: "They finally fixed the street. Better late than never." },
  { es: "¿Mande?", en: "Pardon? / Yes?", note: "The polite Mexican answer when someone calls you or you didn't hear.", ex: "—¡Oye! —¿Mande? —¿Me pasas la sal?", exen: "—Hey! —Yes? —Can you pass me the salt?" },
  { es: "¡Qué oso!", en: "How embarrassing!", note: "Oso is a bear. Nobody knows why.", ex: "Me tropecé enfrente de todos en la boda. ¡Qué oso!", exen: "I tripped in front of everyone at the wedding. How embarrassing!" },
  { es: "Es bien buena onda.", en: "He's (she's) really nice.", note: "Buena onda: good vibes, a good person.", ex: "El señor de la tienda es bien buena onda, siempre me regala un dulce.", exen: "The man at the corner store is really nice, he always gives me a candy." },
  { es: "No te agüites.", en: "Don't be sad. Don't get down.", note: "Agüitado: bummed out.", ex: "No te agüites, la próxima vez te va a salir mejor.", exen: "Don't get down, next time it'll go better." },
  { es: "Ponte las pilas.", en: "Get with it. Focus up.", note: "Literally 'put your batteries in.'", ex: "Ponte las pilas, que el examen es el lunes.", exen: "Get with it, the exam is on Monday." },
  { es: "Me cayó el veinte.", en: "The penny dropped. Now I get it.", note: "From old pay phones that took 20-centavo coins.", ex: "Después de tres explicaciones, por fin me cayó el veinte.", exen: "After three explanations, it finally clicked." },
  { es: "De volada.", en: "Right away. In a flash.", note: "Voy de volada: I'm on my way, quick.", ex: "Espérame tantito, voy de volada al cajero.", exen: "Wait a sec, I'll run to the ATM real quick." },
  { es: "Andar de pata de perro.", en: "To be out and about all day.", note: "Like a dog that never stays home.", ex: "Anduve de pata de perro todo el día haciendo mandados.", exen: "I was out and about all day running errands." },
  { es: "Hacer una vaquita.", en: "To chip in money together.", note: "Everyone puts in a little for the pizza.", ex: "Hagamos una vaquita para el regalo de la maestra.", exen: "Let's chip in for the teacher's gift." },
  { es: "Estoy hasta el gorro.", en: "I'm fed up.", note: "Up to the top of my hat.", ex: "Estoy hasta el gorro del tráfico en las mañanas.", exen: "I'm fed up with the morning traffic." },
  { es: "Es bien codo.", en: "He's (she's) really stingy.", note: "Codo is elbow. Picture someone holding their elbow tight.", ex: "Es bien codo, nunca deja propina.", exen: "He's really stingy, he never leaves a tip." },
  { es: "Pan comido.", en: "Piece of cake.", note: "Literally 'eaten bread.'", ex: "Con un poco de práctica, este ejercicio es pan comido.", exen: "With a little practice, this exercise is a piece of cake." },
  { es: "¡Ay, Jalisco, no te rajes!", en: "Jalisco, don't back down!", note: "A classic song, and a good motto for a study day in Guadalajara.", ex: "Faltan cinco minutos y vamos perdiendo, pero ¡ay, Jalisco, no te rajes!", exen: "Five minutes left and we're losing, but Jalisco, don't back down!" },
  { es: "Agarrar la onda.", en: "To get it. To catch on.", note: "¿Agarraste la onda? Did you get it?", ex: "Al principio no entendía el juego, pero ya le agarré la onda.", exen: "At first I didn't get the game, but now I've caught on." },
  { es: "Hablando de Roma, el burro se asoma.", en: "Speak of the devil.", note: "Talk about Rome, and the donkey shows up.", ex: "Justo estábamos hablando de ti. Hablando de Roma, el burro se asoma.", exen: "We were just talking about you. Speak of the devil." },
  { es: "Echarse un taco.", en: "To grab a bite.", note: "It doesn't have to be a taco. But it usually is.", ex: "¿Nos echamos un taco antes de irnos?", exen: "Shall we grab a bite before we go?" },
  { es: "Estar en las nubes.", en: "To be daydreaming.", note: "Back down to earth: it's study time.", ex: "Perdón, ¿qué dijiste? Estaba en las nubes.", exen: "Sorry, what did you say? I was daydreaming." },
  { es: "Con todo.", en: "All in. Full force.", note: "How we're doing today's session.", ex: "Hoy le vamos a entrar con todo al subjuntivo.", exen: "Today we're going all in on the subjunctive." },
  { es: "¿Qué le dijo un pez a otro pez?\n¡Nada!", en: "What did one fish say to the other? Nothing. (Or: it swims.)", note: "Nada means both 'nothing' and 'it swims.'" },
  { es: "¿Qué hace una abeja en el gimnasio?\n¡Zumba!", en: "What does a bee do at the gym? Zumba!", note: "Zumbar means to buzz." },
  { es: "¿Cuál es el café más peligroso?\n¡El ex-preso!", en: "What's the most dangerous coffee? The ex-con.", note: "Ex-preso sounds like espresso." },
  { es: "El que es perico, dondequiera es verde.", en: "A parrot is green wherever it goes.", note: "Talent shows up anywhere.", ex: "Mi abuela cocina delicioso aquí o en la playa: el que es perico, dondequiera es verde.", exen: "My grandma cooks deliciously here or at the beach: real talent shows wherever you go." },
];
  const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const sceneFor = (h) => (h >= 5 && h < 12 ? "morning" : h >= 12 && h < 19 ? "afternoon" : "night");
  window.EstudioScene = {
    SCENES, FRASES, flagsSVG, sceneSVG, sceneFor,
    frase: (shift = 0) => FRASES[(((dayNum() + shift) % FRASES.length) + FRASES.length) % FRASES.length],
  };
})();
