// Card tidy-up, asked for on December 23, 2026: cards that taught the same thing become one card, a few English
// sides are clearer, and a few examples that showed the wrong meaning are fixed.
// Only the wording below is touched, and only cards made before this was published (or starter cards). Running it
// again changes nothing, so every device can do it safely. A kept card keeps its progress.
window.Tidy = (() => {
  "use strict";
  const PUBLISHED = 1798052506000;
  // keep: the card that stays. fold: cards that go away. note: added under the answer. ex: also keep the folded examples.
  const FOLD = [
    { keep: "ya que", fold: ["puesto que", "dado que"], note: "Formal versions, mostly in writing: puesto que, dado que." },
    { keep: "sin embargo", fold: ["no obstante"], note: "Very formal version: no obstante." },
    { keep: "por eso", fold: ["por esta razón"], note: "More formal: por esta razón." },
    { keep: "por lo tanto", fold: ["por consiguiente", "en consecuencia", "por lo cual"], note: "Same idea, mostly in writing: por lo cual, por consiguiente, en consecuencia." },
    { keep: "debido a", fold: ["a causa de"], note: "Same idea: a causa de." },
    { keep: "en cuanto a", fold: ["respecto a", "con respecto a", "en relación con"], note: "Same idea: respecto a, con respecto a, en relación con." },
    { keep: "siempre y cuando", fold: ["siempre que", "con tal de que"], note: "Same idea: con tal de que. (Siempre que can mean this too, but it's usually “every time that”.)" },
    { keep: "a menos que", fold: ["salvo que", "excepto que"], note: "Same idea: salvo que, excepto que." },
    { keep: "en cuanto", fold: ["tan pronto como"], note: "Same idea: tan pronto como." },
    { keep: "en resumen", fold: ["en suma", "en conclusión", "para concluir", "en definitiva", "en pocas palabras"], note: "Same idea: en pocas palabras. More formal: en conclusión, para concluir, en definitiva, en suma." },
    { keep: "al contrario", fold: ["por el contrario"], note: "More formal: por el contrario." },
    { keep: "sobre todo", fold: ["especialmente", "en particular"], note: "Same idea: especialmente, en particular." },
    { keep: "o sea", fold: ["es decir", "en otras palabras"], note: "More formal: es decir, en otras palabras." },
    { keep: "por un lado… por otro…", fold: ["por un lado... por otro lado...", "por otra parte"], note: "On its own, por otra parte = on the other hand." },
    { keep: "además", fold: ["asimismo"], note: "Formal version: asimismo." },
    { keep: "para empezar", fold: ["en primer lugar"], note: "More formal: en primer lugar." },
    { keep: "para que…", fold: ["con el fin de que"], note: "Formal version: con el fin de que." },
    { keep: "me da tristeza", fold: ["Me pone triste.", "Me entristece que no estés aquí."], note: "Same idea: me pone triste. With another verb: me entristece que no estés aquí." },
    { keep: "¿Me echas la mano?", fold: ["echarle una mano a alguien"], note: "In general: echarle una mano a alguien = to give someone a hand." },
    { keep: "acostarse", fold: ["acostarse / acostado/a"], note: "acostado/a = lying down." },
    { keep: "desvelarse / el desvelo", fold: ["trasnochar"], note: "Same idea: trasnochar." },
    { keep: "un par de (horas, veces)", fold: ["hace un par de semanas"], ex: true, note: "hace un par de semanas = a couple of weeks ago." },
    { keep: "y así fue como…", fold: ["Así fue como lo conocí."], note: "Así fue como lo conocí = That's how I met him." },
    { keep: "chúpame", fold: ["¡Chúpame, perro!"], note: "Also: ¡Chúpame, perro!" },
    { keep: "yo me encargo", fold: ["no te preocupes, yo me encargo"], ex: true },
    { keep: "vale la pena", fold: ["no vale la pena"], note: "The opposite: no vale la pena." },
    { keep: "estoy de acuerdo contigo", fold: ["no estoy de acuerdo"], note: "The opposite: no estoy de acuerdo." },
    { keep: "se me hizo tarde", fold: ["se nos hizo tarde"], note: "We're running late: se nos hizo tarde." },
    { keep: "¡Qué padre!", fold: ["está bien padre"], note: "Also: está bien padre = it's really cool." },
    { keep: "llevarse bien con", fold: ["no se llevan"], note: "The opposite: no se llevan = they don't get along." },
    { keep: "mis suegros", fold: ["mi suegra"], note: "mi suegra = my mother-in-law; mi suegro = my father-in-law." },
    { keep: "juntarse en casa de…", fold: ["se junta toda la familia"], ex: true },
    { keep: "se acabó el gas", fold: ["se acabó el agua caliente"], ex: true, en: "the gas ran out / the hot water ran out", es: "se acabó el gas / se acabó el agua caliente" },
    { keep: "se fue la luz", fold: ["se fue el agua"], ex: true, en: "the power went out / the water got cut off", es: "se fue la luz / se fue el agua" },
    { keep: "se me hace raro", fold: ["se me hace muy caro"], ex: true, en: "it seems… to me (strange, expensive…) (MX)", es: "se me hace…" },
  ];
  // [Spanish, English it has now, clearer English]
  const LABEL = [
    ["ya que", "since / given that", "since / given that… (everyday)"],
    ["como…", "since (because)… (at the start)", "since… (gives your reason first)"],
    ["total que…", "so in the end… / long story short", "so anyway… (wrapping up a story)"],
    ["en resumen", "in summary", "in short / to sum up"],
    ["o sea", "I mean / in other words", "I mean… / in other words (everyday)"],
    ["lo que quiero decir es que…", "what I mean is that…", "what I'm trying to say is that…"],
    ["ya nos vamos", "we're heading out", "we're leaving now (saying goodbye)"],
    ["ya voy saliendo", "I'm heading out now", "I'm just heading out the door"],
    ["cuando era chiquito", "when he was little", "when he was little (affectionate)"],
    ["por fin", "finally (at last)", "finally! (at last)"],
    ["por último", "lastly / finally", "lastly (the last point)"],
    ["en realidad", "actually / in reality", "actually… (correcting something)"],
    ["a pesar de que", "despite the fact that / although", "despite the fact that"],
    ["pícaro/a", "mischievous / sly / flirty", "mischievous / sly"],
    ["acerca de", "about / regarding", "about (a topic)"],
    ["aun así", "even so / nevertheless", "even so"],
    ["mientras que", "whereas / while", "whereas (comparing two things)"],
    ["así que", "so / therefore", "so… (everyday)"],
    ["acostarse", "go to bed", "go to bed / lie down"],
    ["encima", "on top of that / furthermore", "and on top of that… (one more thing, often bad)"],
    ["arrullarse", "to cuddle up / to coo", "to lull to sleep", "arrullar"],
  ];
  // [Spanish, start of the example that shows the wrong thing, new example, note]
  const EXAMPLE = [
    ["encima", "Deja las llaves encima", "Llegó tarde y encima se enojó conmigo.", "Encima de = on top of (a table)."],
    ["la fuente", "Nos vemos en la fuente", "¿De dónde sacaste eso? ¿Cuál es tu fuente?", "Also: a fountain."],
    ["la voluntad", "¿Cuánto le debo por cuidarme", "Me falta fuerza de voluntad para levantarme temprano.", "«Lo que sea su voluntad» = whatever you'd like to give."],
    ["Apuesto a que…", "Apuesto a que el Chivas", "Apuesto a que las Chivas pierden otra vez este fin de semana."],
    ["arrullarse", "arrullar a un bebé =", "La abuela arrulló al bebé hasta que se durmió."],
  ];

  // rules: a review file { at, fold, label, example } made for you privately and loaded in My cards. Without one,
  // the changes listed above are used.
  function run(S, key, rules) {
    const R = rules || { at: PUBLISHED, fold: FOLD, label: LABEL, example: EXAMPLE };
    const now = Date.now(), old = {}, all = Object.values(S.cards);
    const touchable = (c) => c.starter || (c.created || 0) < R.at;
    const byEs = {}; for (const c of all) if (touchable(c)) (byEs[key(c.es)] = byEs[key(c.es)] || []).push(c);
    const find = (es) => (byEs[key(es)] || []).find((c) => S.cards[c.id]);
    const before = (c) => { if (!old[c.id]) old[c.id] = JSON.parse(JSON.stringify(c)); };
    // A starter card you've never studied counts up by 1 instead of getting today's date: that beats the old wording
    // on your other devices, but never beats a copy you've really studied.
    const touch = (c) => { c.updated = c.starter && (c.updated || 0) < 1e6 ? (c.updated || 0) + 1 : now; };
    const addNote = (c, n) => { if (n && !String(c.note || "").includes(n)) c.note = [c.note, n].filter(Boolean).join(" "); };

    for (const [es, bad, good, note] of R.example || []) {
      const c = find(es); if (!c) continue;
      const i = bad ? (c.examples || []).findIndex((x) => String(x).startsWith(bad)) : (c.examples || []).length ? -1 : 0; if (i < 0) continue;
      before(c); c.examples[i] = good; addNote(c, note); touch(c);
    }
    for (const [es, from, to, es2] of R.label || []) {
      const c = find(es); if (!c || c.en !== from) continue;
      before(c); c.en = to; if (es2) c.es = es2; touch(c);
    }
    for (const f of R.fold || []) {
      const c = find(f.keep); if (!c) continue;
      const gone = f.fold.map(find).filter((x) => x && x.id !== c.id);
      if (!gone.length) { if (!rules) repair(c, f, before, touch, addNote); continue; }
      before(c); addNote(c, f.note);
      for (const g of gone) {
        before(g);
        if (f.ex) c.examples = [...new Set([...(c.examples || []), ...(g.examples || [])])];
        delete S.cards[g.id]; (S.deleted = S.deleted || {})[g.id] = now;
      }
      if (f.en) c.en = f.en; if (f.es) c.es = f.es;
      touch(c);
    }
    const n = Object.keys(old).length;
    // The cards as they were, kept on this device just in case.
    if (n && !(rules && rules.dry)) try { const k = "estudio.beforeTidy"; localStorage.setItem(k, JSON.stringify({ ...old, ...JSON.parse(localStorage.getItem(k) || "{}") })); } catch (e) { /* no room: skip */ }
    return n > 0;
  }
  // The first version of this lost the new wording of starter cards you hadn't studied yet when devices synced
  // (the folded card stayed away, but the kept card went back to its old text). Put it back.
  function repair(c, f, before, touch, addNote) {
    if (!c.starter) return;
    const deck = Object.values(window.STARTER_DECK || {}).flat(), row = (es) => deck.find((r) => r[1] === es);
    const ex = f.ex ? f.fold.map((es) => (row(es) || [])[2]).filter((x) => x && !c.examples.includes(x)) : [];
    const note = f.note && !String(c.note || "").includes(f.note), orig = row(f.keep), en = f.en && orig && c.en === orig[0];
    if (!note && !ex.length && !en) return;
    before(c); if (note) addNote(c, f.note); c.examples = [...c.examples, ...ex];
    if (en) { c.en = f.en; if (f.es) c.es = f.es; }
    touch(c);
  }
  return { run, FOLD, LABEL, EXAMPLE };
})();
