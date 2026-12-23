// 60 common verbs and a conjugator for the forms used in Mexico
// (yo, tú, él/ella/usted, nosotros, ellos/ellas/ustedes; no vosotros).
(() => {
  "use strict";
  const PERSONS = ["yo", "tú", "él / ella / usted", "nosotros", "ellos / ustedes"];
  const TENSES = ["pres", "pret", "imp", "fut", "cond", "subj", "perf"];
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
  // The rest of a practice sentence for each verb: "Ayer yo ___ (comer) tacos." Two versions where the words
  // change for more than one person.
  const CTX = {
    ser: ["muy puntual", "muy puntuales"], estar: "en la oficina", tener: "paciencia", hacer: "la tarea", ir: "al mercado",
    poder: "salir temprano", decir: "la verdad", querer: "un café", saber: "la respuesta", ver: "la tele", dar: "una vuelta",
    venir: "a la fiesta", poner: "la mesa", salir: "con amigos", llegar: "tarde", pasar: "el fin de semana en la playa",
    deber: "dormir más", quedar: "en casa", creer: "la historia", hablar: "con el doctor", llevar: "una chamarra",
    dejar: "las llaves en la mesa", seguir: "las instrucciones", encontrar: "las llaves", llamar: "a la abuela",
    pensar: "en el viaje", conocer: "a los vecinos", sentir: "frío", vivir: "cerca del centro", volver: "a casa temprano",
    tomar: "agua", contar: "un chiste", esperar: "el camión", buscar: "trabajo", entender: "la pregunta",
    pedir: "tacos al pastor", empezar: "el proyecto", trabajar: "desde casa", comer: "tacos", escribir: "un correo",
    leer: "el periódico", oír: "música", traer: "el pastel", jugar: "fútbol", dormir: "ocho horas", pagar: "la cuenta",
    comprar: "tortillas", cocinar: "la cena", limpiar: "la cocina", manejar: "con cuidado", preguntar: "el precio",
    recordar: "su nombre", olvidar: "las llaves", abrir: "la ventana", cerrar: "la puerta", perder: "el camión",
    ayudar: "a la vecina", conseguir: "boletos", preferir: "el café", terminar: "la tarea",
  };
  const VERBS = LIST.map((v) => {
    const forms = conjugate(v);
    return { inf: v[0], en: v[1], forms, ...commands(v[0], forms), noCmd: NO_CMD.has(v[0]), ctx: CTX[v[0]] || "" };
  });
  // look up a typed form: "tuve" → tener, preterite, yo
  const index = new Map();
  for (const v of VERBS) for (const t of TENSES) v.forms[t].forEach((f, p) => {
    for (const k of new Set([f, strip(f)])) { if (!index.has(k)) index.set(k, []); index.get(k).push({ inf: v.inf, tense: t, person: p, form: f }); }
  });
  function lookup(text) {
    const k = String(text || "").trim().toLowerCase().replace(/\s+/g, " ");
    return index.get(k) || index.get(strip(k)) || [];
  }
  window.VERBS = { list: VERBS, PERSONS, TENSES, CMD_PERSONS, lookup, find: (inf) => VERBS.find((v) => strip(v.inf) === strip(String(inf || "").trim().toLowerCase())) };
})();
