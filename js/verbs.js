// 60 common verbs and a conjugator for the forms used in Mexico
// (yo, tú, él/ella/usted, nosotros, ellos/ellas/ustedes; no vosotros).
(() => {
  "use strict";
  const PERSONS = ["yo", "tú", "él / ella / usted", "nosotros", "ellos / ustedes"];
  const TENSES = ["pres", "pret", "imp", "fut", "cond", "subj", "perf", "plup", "condp", "isub", "prfs", "psub"];
  const END = {
    ar: { pres: ["o", "as", "a", "amos", "an"], pret: ["é", "aste", "ó", "amos", "aron"], imp: ["aba", "abas", "aba", "ábamos", "aban"], subj: ["e", "es", "e", "emos", "en"] },
    er: { pres: ["o", "es", "e", "emos", "en"], pret: ["í", "iste", "ió", "imos", "ieron"], imp: ["ía", "ías", "ía", "íamos", "ían"], subj: ["a", "as", "a", "amos", "an"] },
    ir: { pres: ["o", "es", "e", "imos", "en"], pret: ["í", "iste", "ió", "imos", "ieron"], imp: ["ía", "ías", "ía", "íamos", "ían"], subj: ["a", "as", "a", "amos", "an"] },
  };
  const FUT = ["é", "ás", "á", "emos", "án"], COND = ["ía", "ías", "ía", "íamos", "ían"], HABER = ["he", "has", "ha", "hemos", "han"];

  // [infinitive, English, options]
  // sc: stem change (ie, ue, i) · yo: irregular yo (present) · pret: strong preterite stem · fut: future stem
  // part: participle · over: whole tenses that are irregular
  const LIST = [
    ["ser", "to be (what something is)", { over: { pres: ["soy", "eres", "es", "somos", "son"], pret: ["fui", "fuiste", "fue", "fuimos", "fueron"], imp: ["era", "eras", "era", "éramos", "eran"], subj: ["sea", "seas", "sea", "seamos", "sean"] } }],
    ["estar", "to be (how or where)", { pret: "estuv", over: { pres: ["estoy", "estás", "está", "estamos", "están"], subj: ["esté", "estés", "esté", "estemos", "estén"] } }],
    ["tener", "to have", { sc: "ie", yo: "tengo", pret: "tuv", fut: "tendr" }],
    ["hacer", "to do, to make", { yo: "hago", fut: "har", part: "hecho", over: { pret: ["hice", "hiciste", "hizo", "hicimos", "hicieron"] } }],
    ["ir", "to go", { over: { pres: ["voy", "vas", "va", "vamos", "van"], pret: ["fui", "fuiste", "fue", "fuimos", "fueron"], imp: ["iba", "ibas", "iba", "íbamos", "iban"], subj: ["vaya", "vayas", "vaya", "vayamos", "vayan"] } }],
    ["poder", "to be able to, can", { sc: "ue", pret: "pud", fut: "podr" }],
    ["decir", "to say, to tell", { sc: "i", yo: "digo", pret: "dij", fut: "dir", part: "dicho" }],
    ["querer", "to want, to love", { sc: "ie", pret: "quis", fut: "querr" }],
    ["saber", "to know (a fact)", { yo: "sé", pret: "sup", fut: "sabr", over: { subj: ["sepa", "sepas", "sepa", "sepamos", "sepan"] } }],
    ["ver", "to see", { yo: "veo", part: "visto", over: { pret: ["vi", "viste", "vio", "vimos", "vieron"], imp: ["veía", "veías", "veía", "veíamos", "veían"] } }],
    ["dar", "to give", { over: { pres: ["doy", "das", "da", "damos", "dan"], pret: ["di", "diste", "dio", "dimos", "dieron"], subj: ["dé", "des", "dé", "demos", "den"] } }],
    ["venir", "to come", { sc: "ie", yo: "vengo", pret: "vin", fut: "vendr" }],
    ["poner", "to put", { yo: "pongo", pret: "pus", fut: "pondr", part: "puesto" }],
    ["salir", "to go out, to leave", { yo: "salgo", fut: "saldr" }],
    ["llegar", "to arrive", {}],
    ["pasar", "to happen, to spend (time)", {}],
    ["deber", "should, to owe", {}],
    ["quedar", "to stay, to be left, to fit", {}],
    ["creer", "to believe, to think", { part: "creído", over: { pret: ["creí", "creíste", "creyó", "creímos", "creyeron"] } }],
    ["hablar", "to talk, to speak", {}],
    ["llevar", "to take, to carry, to wear", {}],
    ["dejar", "to leave, to let", {}],
    ["seguir", "to keep going, to follow", { sc: "i", yo: "sigo" }],
    ["encontrar", "to find", { sc: "ue" }],
    ["llamar", "to call", {}],
    ["pensar", "to think", { sc: "ie" }],
    ["conocer", "to know (a person or place), to meet", { yo: "conozco" }],
    ["sentir", "to feel", { sc: "ie" }],
    ["vivir", "to live", {}],
    ["volver", "to come back", { sc: "ue", part: "vuelto" }],
    ["tomar", "to take, to drink", {}],
    ["contar", "to tell (a story), to count", { sc: "ue" }],
    ["esperar", "to wait, to hope", {}],
    ["buscar", "to look for", {}],
    ["entender", "to understand", { sc: "ie" }],
    ["pedir", "to ask for, to order", { sc: "i" }],
    ["empezar", "to start", { sc: "ie" }],
    ["trabajar", "to work", {}],
    ["comer", "to eat", {}],
    ["escribir", "to write", { part: "escrito" }],
    ["leer", "to read", { part: "leído", over: { pret: ["leí", "leíste", "leyó", "leímos", "leyeron"] } }],
    ["oír", "to hear", { yo: "oigo", part: "oído", over: { pres: ["oigo", "oyes", "oye", "oímos", "oyen"], pret: ["oí", "oíste", "oyó", "oímos", "oyeron"] } }],
    ["traer", "to bring", { yo: "traigo", pret: "traj", part: "traído" }],
    ["jugar", "to play", { sc: "ue" }],
    ["dormir", "to sleep", { sc: "ue" }],
    ["pagar", "to pay", {}],
    ["comprar", "to buy", {}],
    ["cocinar", "to cook", {}],
    ["limpiar", "to clean", {}],
    ["manejar", "to drive", {}],
    ["preguntar", "to ask (a question)", {}],
    ["recordar", "to remember", { sc: "ue" }],
    ["olvidar", "to forget", {}],
    ["abrir", "to open", { part: "abierto" }],
    ["cerrar", "to close", { sc: "ie" }],
    ["perder", "to lose, to miss", { sc: "ie" }],
    ["ayudar", "to help", {}],
    ["conseguir", "to get, to manage to", { sc: "i", yo: "consigo" }],
    ["preferir", "to prefer", { sc: "ie" }],
    ["terminar", "to finish", {}],
  ];

  const strip = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function change(stem, sc, to) {
    // replace the last stem vowel that changes
    const from = sc === "ue" ? (stem.lastIndexOf("o") >= 0 ? "o" : "u") : "e";
    const i = stem.lastIndexOf(from); if (i < 0) return stem;
    return stem.slice(0, i) + (to || (sc === "ue" ? "ue" : sc === "ie" ? "ie" : "i")) + stem.slice(i + 1);
  }
  // spelling: c/g/z before e (busque, pague, empiece)
  function spell(stem, end) {
    if (!/^[eé]/.test(end)) return stem + end;
    if (stem.endsWith("c")) return stem.slice(0, -1) + "qu" + end;
    if (stem.endsWith("g")) return stem.slice(0, -1) + "gu" + end;
    if (stem.endsWith("z")) return stem.slice(0, -1) + "c" + end;
    return stem + end;
  }

  // -ing forms that aren't regular
  const GER = { ir: "yendo", decir: "diciendo", poder: "pudiendo", venir: "viniendo", dormir: "durmiendo", pedir: "pidiendo", seguir: "siguiendo", sentir: "sintiendo", preferir: "prefiriendo", conseguir: "consiguiendo", leer: "leyendo", creer: "creyendo", "oír": "oyendo", traer: "trayendo" };
  function conjugate([inf, , o]) {
    const type = strip(inf).slice(-2), stem = strip(inf).slice(0, -2) === inf.slice(0, -2) ? inf.slice(0, -2) : strip(inf).slice(0, -2);
    const E = END[type], out = {}, sc = o.sc;
    const boot = (p) => p !== 3; // stem change in all persons but nosotros
    out.pres = E.pres.map((e, p) => (p === 0 && o.yo) ? o.yo : (sc && boot(p) ? change(stem, sc) : stem) + e);
    if (o.pret) {
      const j = o.pret.endsWith("j");
      out.pret = ["e", "iste", "o", "imos", j ? "eron" : "ieron"].map((e) => o.pret + e);
    } else {
      out.pret = E.pret.map((e, p) => {
        let st = stem;
        if (type === "ir" && sc && (p === 2 || p === 4)) st = change(stem, sc, sc === "ue" ? "u" : "i");
        return type === "ar" && p === 0 ? spell(st, e) : st + e;
      });
    }
    out.imp = E.imp.map((e) => stem + e);
    const fs = o.fut || strip(inf);
    out.fut = FUT.map((e) => fs + e);
    out.cond = COND.map((e) => fs + e);
    if (o.yo && o.yo.endsWith("o")) {
      const ys = o.yo.slice(0, -1);
      out.subj = E.subj.map((e) => ys + e);
    } else {
      out.subj = E.subj.map((e, p) => {
        let st = stem;
        if (sc && boot(p)) st = change(stem, sc);
        else if (sc && type === "ir") st = change(stem, sc, sc === "ue" ? "u" : "i");
        if (sc === "i") st = change(stem, "i");
        return type === "ar" ? spell(st, e) : st + e;
      });
    }
    Object.assign(out, o.over || {});
    const part = o.part || stem + (type === "ar" ? "ado" : "ido");
    out.perf = HABER.map((h) => `${h} ${part}`);
    // Built from the forms above: had done, would have done, did (subjunctive), has done (subj.), had done (subj.)
    const had = (l) => l.map((h) => `${h} ${part}`);
    out.plup = had(["había", "habías", "había", "habíamos", "habían"]);
    out.condp = had(["habría", "habrías", "habría", "habríamos", "habrían"]);
    out.prfs = had(["haya", "hayas", "haya", "hayamos", "hayan"]);
    out.psub = had(["hubiera", "hubieras", "hubiera", "hubiéramos", "hubieran"]);
    const ra = out.pret[4].slice(0, -3), acc = { a: "á", e: "é" };
    out.isub = ["ra", "ras", "ra", "ramos", "ran"].map((e, p) => (p === 3 ? ra.slice(0, -1) + (acc[ra.slice(-1)] || ra.slice(-1)) : ra) + e);
    out.part = part;
    out.ger = GER[inf] || (type === "ar" ? stem + "ando" : stem + "iendo");
    return out;
  }

  // Commands, for tú · usted · nosotros · ustedes. "Do" (¡Come!) and "don't" (¡No comas!).
  const CMD_PERSONS = ["tú", "usted", "nosotros", "ustedes"];
  const TU_CMD = { decir: "di", hacer: "haz", ir: "ve", poner: "pon", salir: "sal", ser: "sé", tener: "ten", venir: "ven" };
  // Verbs that sound odd as commands ("¡Puede!", "¡Quiere!") are left out of command practice.
  const NO_CMD = new Set(["poder", "deber", "querer", "saber", "preferir", "sentir", "entender", "conocer", "quedar", "creer", "estar", "pasar", "encontrar", "perder", "olvidar"]);
  function commands(inf, f) {
    const sj = f.subj;
    return {
      cmd: [TU_CMD[inf] || f.pres[2], sj[2], inf === "ir" ? "vamos" : sj[3], sj[4]],
      neg: [sj[1], sj[2], sj[3], sj[4]],
    };
  }
  const VERBS = LIST.map((v) => {
    const forms = conjugate(v);
    return { inf: v[0], en: v[1], forms, o: v[2], ...commands(v[0], forms), noCmd: NO_CMD.has(v[0]) };
  });
  // Why a form is what it is, in one short line, for corrections: regular or irregular, and how it's built.
  // Irregular = different from what the plain rule gives.
  const WHY = {
    en: {
      reg: "Regular: {st}- + -{e}.", whole: "Regular: {v} + -{e}.", list: "Irregular: {l}.", yo: "Irregular with yo. It's one to memorize.", sub1: "Regular: -{t} verbs switch to {w}, so {st}- + -{e}.", stem: "Irregular: the stem is {st}-.",
      chg: "Irregular: the {x} changes to {y}.", nos: "Regular with nosotros: the {x} doesn't change.", fromyo: "Irregular: it comes from yo {y}.", spell: "Spelling change: {x} becomes {y}.",
      isub: "Regular: take {r}, drop -ron, add -{e}.", isubx: "Irregular, because it comes from {r}: drop -ron, add -{e}.", part: "{h} (haber) + {p}.", partx: "{h} (haber) + {p}, an irregular participle.", parta: "{h} (haber) + {p}, with an accent.",
      tu: "Irregular with tú. It's one to memorize.", mem: "Irregular. It's one to memorize.", el: "Same as the él / ella form of the present.", sub: "Same as the present subjunctive.", ger: "Irregular: the {x} changes to {y}.",
    },
    es: {
      reg: "Regular: {st}- + -{e}.", whole: "Regular: {v} + -{e}.", list: "Irregular: {l}.", yo: "Irregular con yo. Hay que memorizarla.", sub1: "Regular: los verbos en -{t} cambian a la {w}, así que {st}- + -{e}.", stem: "Irregular: la raíz es {st}-.",
      chg: "Irregular: la {x} cambia a {y}.", nos: "Regular con nosotros: la {x} no cambia.", fromyo: "Irregular: viene de yo {y}.", spell: "Cambio de ortografía: {x} pasa a {y}.",
      isub: "Regular: toma {r}, quita -ron y agrega -{e}.", isubx: "Irregular, porque viene de {r}: quita -ron y agrega -{e}.", part: "{h} (haber) + {p}.", partx: "{h} (haber) + {p}, un participio irregular.", parta: "{h} (haber) + {p}, con acento.",
      tu: "Irregular con tú. Hay que memorizarla.", mem: "Irregular. Hay que memorizarla.", el: "Igual que la forma de él / ella en presente.", sub: "Igual que el presente de subjuntivo.", ger: "Irregular: la {x} cambia a {y}.",
    },
  };
  function explain(inf, tk, p, lang) {
    const V = VERBS.find((v) => v.inf === inf), o = V.o, f = V.forms, reg = conjugate([inf, "", {}]), type = strip(inf).slice(-2), stem = inf.slice(0, -2);
    const say = (k, v = {}) => WHY[lang === "es" ? "es" : "en"][k].replace(/\{(\w+)\}/g, (_, x) => v[x]);
    const from = o.sc === "ue" ? (inf === "jugar" ? "u" : "o") : "e";
    const turned = (form) => (form.startsWith(change(stem, o.sc).slice(0, -1)) ? o.sc : from === "e" ? "i" : "u"); // what the vowel became in this form
    const spelled = (form) => { const q = stem.slice(-1), now = { c: "qu", g: "gu", z: "c" }[q]; return now && type === "ar" && /[eé]/.test(form.slice(stem.length - 1).replace(/^.*?(?=qu|gu|c)/, "").slice(now.length, now.length + 1)) ? " " + say("spell", { x: q, y: now }) : ""; };
    const list = (t) => say("list", { l: f[t].join(", ") });
    const simple = (t) => {
      const a = f[t][p], e = (END[type][t] || (t === "fut" ? FUT : COND))[p];
      if (t === "fut" || t === "cond") return o.fut ? say("stem", { st: o.fut }) : say("whole", { v: strip(inf), e });
      if (a === reg[t][p]) { const nos = p === 3 && o.sc && type !== "ir" && (t === "pres" || t === "subj") || (p === 3 && o.sc && t === "pres"); return (nos ? say("nos", { x: from }) : t === "subj" ? say("sub1", { t: type, w: type === "ar" ? "e" : "a", st: stem, e }) : say("reg", { st: stem, e })) + ((t === "pret" && p === 0) || t === "subj" ? spelled(a) : ""); }
      if (o.over && o.over[t]) return list(t);
      if (t === "pres" && p === 0 && o.yo) return inf.endsWith("seguir") ? say("chg", { x: "e", y: "i" }) : say("yo");
      if (t === "pret" && o.pret) return say("stem", { st: o.pret });
      if (t === "subj" && o.yo) return say("fromyo", { y: o.yo });
      return say("chg", { x: from, y: turned(a) }) + (t === "subj" ? spelled(a) : "");
    };
    if (["pres", "pret", "imp", "fut", "cond", "subj"].includes(tk)) return simple(tk);
    if (tk === "isub") return say(f.isub[p] === reg.isub[p] ? "isub" : "isubx", { r: f.pret[4], e: ["ra", "ras", "ra", "ramos", "ran"][p] });
    if (tk === "ger") return f.ger === stem + (type === "ar" ? "ando" : "iendo") ? say("reg", { st: stem, e: type === "ar" ? "ando" : "iendo" }) : inf === "ir" ? say("mem") : /yendo$/.test(f.ger) ? say("ger", { x: "i", y: "y" }) : say("ger", { x: from, y: from === "e" ? "i" : "u" });
    if (tk === "cmd" && p === 0) { if (TU_CMD[inf]) return say("tu"); p = 2; return say("el") + (f.pres[2] !== reg.pres[2] ? " " + simple("pres") : ""); }
    if (tk === "cmd" && p === 2 && inf === "ir") return say("mem");
    if (tk === "cmd" || tk === "neg") { p = [1, 2, 3, 4][p]; return say("sub") + (f.subj[p] !== reg.subj[p] ? " " + simple("subj") : ""); }
    const [h] = f[tk][p].split(" "); // he comido, había comido…
    return say(f.part === reg.part ? "part" : strip(f.part) === strip(reg.part) ? "parta" : "partx", { h, p: f.part });
  }
  // look up a typed form: "tuve" → tener, preterite, yo
  const index = new Map();
  for (const v of VERBS) for (const t of TENSES) v.forms[t].forEach((f, p) => {
    for (const k of new Set([f, strip(f)])) { if (!index.has(k)) index.set(k, []); index.get(k).push({ inf: v.inf, tense: t, person: p, form: f }); }
  });
  function lookup(text) {
    const k = String(text || "").trim().toLowerCase().replace(/\s+/g, " ");
    return index.get(k) || index.get(strip(k)) || [];
  }
  window.VERBS = { list: VERBS, PERSONS, TENSES, CMD_PERSONS, lookup, explain, find: (inf) => VERBS.find((v) => strip(v.inf) === strip(String(inf || "").trim().toLowerCase())) };
})();
