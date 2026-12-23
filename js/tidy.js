// Card tidy-up, asked for on December 23, 2026: cards that taught the same thing become one card, a few English
// sides are clearer.
// Only the wording below is touched, and only cards made before this was published (or starter cards). Running it
// again changes nothing, so every device can do it safely. A kept card keeps its progress.
window.Tidy = (() => {
  "use strict";
  const PUBLISHED = 1798052506000;
  // keep: the card that stays. fold: cards that go away. note: added under the answer. ex: also keep the folded examples.
  const FOLD = [
    { keep: "ya que", fold: ["puesto que", "dado que"], note: "Formal versions, mostly in writing: puesto que, dado que." },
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
    ["o sea", "I mean / in other words", "I mean… / in other words (everyday)"],
    ["lo que quiero decir es que…", "what I mean is that…", "what I'm trying to say is that…"],
    ["ya nos vamos", "we're heading out", "we're leaving now (saying goodbye)"],
    ["ya voy saliendo", "I'm heading out now", "I'm just heading out the door"],
    ["cuando era chiquito", "when he was little", "when he was little (affectionate)"],
    ["por fin", "finally (at last)", "finally! (at last)"],
    ["acostarse", "go to bed", "go to bed / lie down"],
  ];
  // [Spanish, start of an example that shows the wrong thing, new example, note]
  const EXAMPLE = [
  ];

  function run(S, key) {
    const now = Date.now(), old = {}, all = Object.values(S.cards);
    const touchable = (c) => c.starter || (c.created || 0) < PUBLISHED;
    const byEs = {}; for (const c of all) if (touchable(c)) (byEs[key(c.es)] = byEs[key(c.es)] || []).push(c);
    const find = (es) => (byEs[key(es)] || []).find((c) => S.cards[c.id]);
    const before = (c) => { if (!old[c.id]) old[c.id] = JSON.parse(JSON.stringify(c)); };
    // A starter card you've never studied stays "untouched", so a new device can't overwrite real progress when it syncs.
    const touch = (c) => { if (!(c.starter && !c.updated)) c.updated = now; };
    const addNote = (c, n) => { if (n && !String(c.note || "").includes(n)) c.note = [c.note, n].filter(Boolean).join(" "); };

    for (const [es, bad, good, note] of EXAMPLE) {
      const c = find(es), i = c ? (c.examples || []).findIndex((x) => String(x).startsWith(bad)) : -1; if (i < 0) continue;
      before(c); c.examples[i] = good; addNote(c, note); touch(c);
    }
    for (const [es, from, to, es2] of LABEL) {
      const c = find(es); if (!c || c.en !== from) continue;
      before(c); c.en = to; if (es2) c.es = es2; touch(c);
    }
    for (const f of FOLD) {
      const c = find(f.keep); if (!c) continue;
      const gone = f.fold.map(find).filter((x) => x && x.id !== c.id); if (!gone.length) continue;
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
    if (n) try { const k = "estudio.beforeTidy"; localStorage.setItem(k, JSON.stringify({ ...old, ...JSON.parse(localStorage.getItem(k) || "{}") })); } catch (e) { /* no room: skip */ }
    return n > 0;
  }
  return { run, FOLD, LABEL, EXAMPLE };
})();
