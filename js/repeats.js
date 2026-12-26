// Spots a card that looks like one you already have, when you add a word. Nothing here uses Claude.
// Three kinds: "same" (same Spanish apart from an article, an accent or -o/-a), "note" (it's already in the note of a
// combined card) and "meaning" (different Spanish, same English).
window.Repeats = (() => {
  "use strict";
  const plain = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9/;,]+/g, " ").trim();
  const ART = /^(el|la|los|las|un|una|unos|unas) /;
  const one = (s) => s.replace(/[;,]/g, " ").replace(/\s+/g, " ").trim().replace(ART, "");
  // "la chava" and "el chavo", "ingenua" and "ingenuo/a" count as the same word. Short words are left alone.
  const gender = (s) => (!s.includes(" ") && s.length > 4 ? s.replace(/[oa]$/, "o") : s);
  function esKeys(es) {
    const p = plain(es).replace(/\b(el\/la|la\/el|un\/una) /g, "").replace(/([a-z]{3,}[oa])\/[oa]\b/g, "$1");
    return new Set(p.split("/").map((x) => gender(one(x))).filter((x) => x.length > 1));
  }
  // The meanings on the English side: "however; still / yet" is three.
  function enKeys(en) {
    return new Set(plain(en).split(/[/;,]/).map((x) => x.trim().replace(/^(to be|to|a|an|the|it s|its|i m|i am) /, "").trim()).filter((x) => x.length > 2));
  }
  // Phrases listed in a combined card's note: "Same idea: a causa de." / "mi suegra = my mother-in-law."
  function noteKeys(note) {
    const out = new Set();
    for (const part of String(note || "").split(/[.;](?:\s|$)/)) {
      const list = /^(Same idea|Same meaning|Also|The opposite|More formal|Formal version|Formal versions|Very formal version|In general|Similar)[^:]*:(.*)$/i.exec(part.trim());
      const src = list ? list[2] : part.includes("=") ? part : ""; if (!src) continue;
      for (const x of src.split("=")[0].split(",")) for (const k of esKeys(x)) out.add(k);
    }
    return out;
  }
  const meet = (a, b) => [...a].some((x) => b.has(x));
  function find(cards, { es, en }) {
    const E = esKeys(es), M = enKeys(en), out = [];
    for (const c of cards) {
      const kind = meet(E, esKeys(c.es)) ? "same" : meet(E, noteKeys(c.note)) ? "note" : meet(M, enKeys(c.en)) ? "meaning" : "";
      if (kind) out.push({ c, kind });
    }
    const rank = { same: 0, note: 1, meaning: 2 };
    return out.sort((a, b) => rank[a.kind] - rank[b.kind]).slice(0, 3);
  }
  return { find, esKeys, enKeys, noteKeys };
})();
