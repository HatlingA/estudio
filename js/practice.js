// The two typing exercises: My 5 verbs (fill in the blanks) and Translate. Both choose sentences you haven't seen yet,
// and both remember what you miss: My mistakes reads it from the day (fields "vq" and "tr"), so you never type it in.
window.Practice = (() => {
  "use strict";
  let api = null;
  const TXT = {
    en: {
      of: "{i} of {n}", check: "Check", next: "Next", finish: "Finish", ans: "Answer", your: "Your translation",
      right: "¡Eso! That's it.", accent: "Yes! Just watch the accent: <b>{a}</b>", wrong: "Correction:", saved: "Saved in <a class=\"mi-link\" href=\"#mistakes\">My Mistakes</a>, so it comes back later.",
      dunno: "I don't know, show me", b_none: "Pick your verbs above and the sentences show up here.", b_nodata: "These verbs don't have sentences yet. Try \"Choose for me\".",
      end: "¡Bien hecho!", end_n: "{n} of {m} right the first time.", b_more: "More sentences", b_seen: "You've now seen every sentence for these verbs, so some will repeat.",
      to_es: "Say it in Spanish", to_en: "Say it in English", topic: "This week", older: "From an earlier week", checking: "Claude is checking…",
      also: "Another good way", t_more: "Translate {n} more", t_mist: "{n} went to <a class=\"mi-link\" href=\"#mistakes\">My Mistakes</a>. They'll come back later as practice.",
      off: "Claude can't check this right now. Compare it with this answer:", self_ok: "Mine is right", self_no: "Mine is wrong", sheet: "Open the cheat sheet", ph_es: "En español…", ph_en: "In English…",
    },
    es: {
      of: "{i} de {n}", check: "Revisar", next: "Siguiente", finish: "Terminar", ans: "Respuesta", your: "Tu traducción",
      right: "¡Eso!", accent: "¡Sí! Solo ojo con el acento: <b>{a}</b>", wrong: "Corrección:", saved: "Queda en <a class=\"mi-link\" href=\"#mistakes\">Mis errores</a> y vuelve más adelante.",
      dunno: "No sé, muéstrame", b_none: "Escoge tus verbos arriba y aquí aparecen las oraciones.", b_nodata: "Estos verbos todavía no tienen oraciones. Prueba \"Escoge por mí\".",
      end: "¡Bien hecho!", end_n: "{n} de {m} bien a la primera.", b_more: "Más oraciones", b_seen: "Ya viste todas las oraciones de estos verbos, así que algunas se repiten.",
      to_es: "Dilo en español", to_en: "Dilo en inglés", topic: "Esta semana", older: "De una semana anterior", checking: "Claude está revisando…",
      also: "Otra buena forma", t_more: "Traducir {n} más", t_mist: "{n} quedaron en <a class=\"mi-link\" href=\"#mistakes\">Mis errores</a>. Vuelven más adelante como práctica.",
      off: "Claude no puede revisar esto ahorita. Compáralo con esta respuesta:", self_ok: "La mía está bien", self_no: "La mía está mal", sheet: "Abrir el acordeón", ph_es: "En español…", ph_en: "En inglés…",
    },
  };
  const tr = (k, v = {}) => String(TXT[api.S().lang === "es" ? "es" : "en"][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
  const esc = (s) => api.esc(s);
  const compare = (a, b) => window.Mistakes.compare(a, b);
  const bar = (i, n) => `<div class="qz-top"><span></span><span>${tr("of", { i: Math.min(i + 1, n), n })}</span></div><div class="qz-bar"><i style="width:${Math.round((i / n) * 100)}%"></i></div>`;
  const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  // How often each sentence has come up, on any day: the least-seen ones go first, so nothing repeats too soon.
  function seen(field) { const n = {}; for (const d of Object.values(api.S().days || {})) for (const k of (d[field] && d[field].seen) || []) n[k] = (n[k] || 0) + 1; return n; }
  const fresh = (keys, n) => shuffle(keys).sort((a, b) => (n[a] || 0) - (n[b] || 0));
  const put = (field, st) => { api.setField(field, st); api.save(); };

  // ---------- My 5 verbs ----------
  const data = (inf) => (window.BLANKS[inf] || []);
  // "Si yo [tener.isub.0] tiempo…" → the text pieces and the blanks between them
  function parse(key) {
    const [inf, i] = key.split("|"), [es, en] = data(inf)[Number(i)].split("|"), parts = [], blanks = [];
    es.split(/\[([^\]]+)\]/).forEach((x, n) => {
      if (n % 2 === 0) { parts.push(x); return; }
      const [v, tk, p] = x.split("."), V = window.VERBS.find(v), f = V.forms;
      const a = tk === "ger" ? f.ger : tk === "cmd" || tk === "neg" ? V[tk][p] : f[tk][p], ok = [a];
      if (tk === "condp") ok.push(f.psub[p]); // "te hubiera ayudado" is just as common in Mexico
      if (tk === "isub") ok.push(a.replace(/r(a|as|amos|an)$/, (_, e) => "s" + e.replace("a", "e"))); // tuviese
      blanks.push({ inf: V.inf, tk, p: Number(p) || 0, a, ok });
    });
    return { inf, parts, blanks, en };
  }
  const who = (b) => (b.tk === "cmd" || b.tk === "neg" ? window.VERBS.CMD_PERSONS : window.VERBS.PERSONS)[b.p];
  const fill = (q, f) => q.parts.map((x, i) => esc(x) + (i < q.blanks.length ? f(q.blanks[i], i) : "")).join("");
  const plainText = (q) => { const s = q.parts.map((x, i) => x + (q.blanks[i] ? q.blanks[i].a : "")).join(""); return s.replace(/^([¿¡]?)(\p{L})/u, (m, a, b) => a + b.toUpperCase()); };
  function bStart(verbs) {
    const n = seen("vq"), per = {}, picked = [];
    for (const v of verbs) per[v] = fresh(data(v).map((_, i) => v + "|" + i), n);
    const want = Math.min(12, verbs.reduce((s, v) => s + per[v].length, 0));
    // one sentence per verb at a time, and one you've seen before only when every verb has run out of new ones
    while (picked.length < want) { const left = verbs.filter((v) => per[v].length), low = Math.min(...left.map((v) => n[per[v][0]] || 0)); for (const v of shuffle(left)) if ((n[per[v][0]] || 0) === low && picked.length < want) picked.push(per[v].shift()); }
    // never the same verb twice in a row, when there's a choice
    const out = [], left = shuffle(picked); while (left.length) { const last = out.length ? out[out.length - 1].split("|")[0] : ""; const i = Math.max(0, left.findIndex((k) => k.split("|")[0] !== last)); out.push(left.splice(i, 1)[0]); }
    const old = api.getDay().vq || {};
    put("vq", { sig: verbs.join(","), q: out, n: out.length, i: 0, res: [], miss: old.miss || [], seen: [...(old.seen || []), ...out], rep: out.some((k) => n[k]) });
  }
  let bRes = null; // the answer on screen: { a: [typed], st: [ok|accent|no] }
  function blanksHtml() {
    const chosen = (api.getDay().verbs || []).filter(Boolean).map((x) => window.VERBS.find(x)).filter(Boolean).map((v) => v.inf), verbs = chosen.filter((v) => data(v).length);
    if (!verbs.length) return `<div class="quiz"><p class="hint">${tr(chosen.length ? "b_nodata" : "b_none")}</p></div>`;
    let st = api.getDay().vq; if (!st || st.sig !== verbs.join(",")) { bRes = null; bStart(verbs); st = api.getDay().vq; }
    if (st.i >= st.q.length) return `<div class="quiz"><div class="qz-end"><b>${tr("end")}</b><p>${tr("end_n", { n: st.res.slice(0, st.n).filter((x) => x === "ok").length, m: st.n })}</p>
      ${st.res.includes("no") ? `<p class="hint">${tr("saved")}</p>` : ""}<button class="btn" data-pr="b-more">${tr("b_more")}</button></div></div>`;
    const q = parse(st.q[st.i]), done = bRes && bRes.k === st.q[st.i];
    const bad = done && bRes.st.includes("no"), acc = done && !bad && bRes.st.includes("accent");
    const tag = (b) => `${esc(b.inf)}${b.tk === "ger" ? "" : ` (${esc(who(b))})`} · ${esc(api.tenseName(b.tk))}`;
    // what you typed stays in the sentence; what was right, its tense and why go underneath
    const fix = (b) => `<div class="bl-fix"><p>${tr("wrong")} <b lang="es">${esc(b.a)}</b></p><small>${tag(b)}</small><p class="why">${esc(window.VERBS.explain(b.inf, b.tk, b.p, api.S().lang))}</p></div>`;
    const box = (b, i) => done ? `<b class="bl ${bRes.st[i]}">${esc(bRes.a[i]) || "&nbsp;".repeat(7)}</b>` : `<span class="blw"><input class="qz-in" name="b${i}" lang="es" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="${esc(b.inf)}"><small>${tag(b)}</small></span>`;
    return `<div class="quiz">${bar(st.i, st.q.length)}
      <form class="qz-q" data-pr-form="blanks"><p class="qz-s bl-s" lang="es">${fill(q, box)}</p>
      ${done ? `<p class="bl-en">${esc(q.en)}</p>${bad ? `<div class="bl-fixes" role="status">${q.blanks.filter((_, i) => bRes.st[i] === "no").map(fix).join("")}</div>`
        : `<p class="qz-fb ${acc ? "almost" : "ok"}" role="status">${acc ? tr("accent", { a: esc(q.blanks.filter((_, i) => bRes.st[i] === "accent").map((b) => b.a).join(", ")) }) : tr("right")}</p>`}` : ""}
      <div class="row">${done ? `<button type="button" class="cta" data-pr="b-next">${tr(st.i + 1 < st.q.length ? "next" : "finish")} →</button>` : `<button class="cta">${tr("check")}</button><a class="hint" data-pr="b-dunno">${tr("dunno")}</a>`}</div></form></div>`;
  }
  function bCheck(form, giveUp) {
    const st = { ...api.getDay().vq }, k = st.q[st.i], q = parse(k); if (bRes && bRes.k === k) return;
    const a = q.blanks.map((_, i) => String(form.querySelector(`[name=b${i}]`).value || "").trim());
    if (!giveUp && a.some((x) => !x)) { const e = [...form.querySelectorAll("input")].find((x) => !x.value.trim()); if (e) e.focus(); return; }
    const mark = q.blanks.map((b, i) => { const r = b.ok.map((x) => compare(a[i].replace(b.tk === "neg" ? /^no\s+/i : /^$/, ""), x)); return r.includes("ok") ? "ok" : r.includes("accent") ? "accent" : "no"; });
    bRes = { k, a, st: mark }; const bad = mark.includes("no");
    st.res = [...st.res]; st.res[st.i] = bad ? "no" : "ok";
    if (bad) {
      st.miss = [...st.miss, { es: plainText(q), en: q.en, at: Date.now(), w: q.blanks.filter((_, i) => mark[i] === "no").map((b) => ({ a: b.a, inf: b.inf, tk: b.tk })) }];
      q.blanks.forEach((b, i) => { if (mark[i] === "no") api.struggle({ inf: b.inf, tense: b.tk, person: b.p, form: b.a }); });
      // missed one of the 12: one more sentence with that verb goes at the end (a different one)
      if (st.i < st.n) { const v = q.blanks[mark.indexOf("no")].inf, inf = data(v).length ? v : q.inf, more = fresh(data(inf).map((_, i) => inf + "|" + i).filter((x) => !st.q.includes(x)), seen("vq"))[0]; if (more) { st.q = [...st.q, more]; st.seen = [...st.seen, more]; } }
    }
    put("vq", st); redraw("[data-pr=b-next]");
  }

  // ---------- Translate ----------
  const T = () => window.TRANSLATE;
  const pair = (k) => { const [id, i] = k.split("|"), [en, es] = T()[id][Number(i)]; return { id, en, bare: en.replace(/ \([^)]*\)/g, ""), es, all: es.split(" / ") }; };
  const SET = 12, OLD = 3, TO_EN = [2, 5, 8, 11]; // 12 at a time: 9 on the week's topic, 3 older; every third one goes into English
  function tStart() {
    const { id, older } = api.week(), n = seen("tr"), keys = (x) => (T()[x] || []).map((_, i) => x + "|" + i);
    const missed = new Set(); for (const d of Object.values(api.S().days || {})) for (const m of (d.tr && d.tr.miss) || []) if (m.to === "en") missed.add(m.k);
    const old = older.flatMap(keys), o = fresh(old, n).sort((a, b) => missed.has(b) - missed.has(a)).slice(0, OLD), main = fresh(keys(id), n).slice(0, SET - o.length);
    const q = [...main]; o.forEach((k, i) => q.splice(3 + i * 4, 0, k));
    const was = api.getDay().tr || {};
    tRes = null; put("tr", { id, q, i: 0, res: [], miss: was.miss || [], seen: [...(was.seen || []), ...q] });
  }
  let tRes = null, busy = false, draft = ""; // tRes: { k, a, st: ok|accent|no|self, right, why, also }
  function transHtml() {
    const { id } = api.week();
    if (!T()[id]) return `<p class="hint">…</p>`;
    let st = api.getDay().tr; if (!st || st.id !== id) { tStart(); st = api.getDay().tr; }
    if (st.i >= st.q.length) { const miss = st.res.filter((x) => x === "no").length;
      return `<div class="quiz"><div class="qz-end"><b>${tr("end")}</b><p>${tr("end_n", { n: st.q.length - miss, m: st.q.length })}</p>${miss ? `<p class="hint">${tr("t_mist", { n: miss })}</p>` : ""}<button class="btn" data-pr="t-more">${tr("t_more", { n: SET })}</button></div></div>`; }
    const k = st.q[st.i], p = pair(k), toEn = TO_EN.includes(st.i), done = tRes && tRes.k === k && tRes.st !== "self", self = tRes && tRes.k === k && tRes.st === "self";
    const model = toEn ? p.bare : p.all[0];
    let fb = "";
    if (self) fb = `<div class="tr-out"><p>${tr("off")}</p><p class="tr-good">${esc(model)}</p><div class="row"><button type="button" class="btn" data-pr="t-ok">${tr("self_ok")}</button><button type="button" class="btn" data-pr="t-no">${tr("self_no")}</button></div></div>`;
    else if (done) fb = `<div class="tr-out ${tRes.st === "no" ? "no" : "ok"}" role="status"><b>${tRes.st === "no" ? tr("wrong") : tRes.st === "accent" ? tr("accent", { a: esc(tRes.right) }) : tr("right")}</b>
        ${tRes.st === "no" ? `<p class="tr-good">${esc(tRes.right)}</p>${tRes.why ? `<p class="tr-why">${esc(tRes.why)}</p>` : ""}` : compare(tRes.a, model) === "no" ? `<small>${tr("also")}</small><p class="tr-good">${esc(model)}</p>` : ""}</div>
      <button type="button" class="cta" data-pr="t-next">${tr(st.i + 1 < st.q.length ? "next" : "finish")} →</button>`;
    return `<div class="quiz trans">${bar(st.i, st.q.length)}<p class="qz-tag">${tr(toEn ? "to_en" : "to_es")} · ${tr(p.id === id ? "topic" : "older")}</p>
      <p class="tr-q" lang="${toEn ? "es" : "en"}">${esc(toEn ? p.all[0] : p.en)}</p>
      <form data-pr-form="trans"><textarea id="tr-in" rows="2" lang="${toEn ? "en" : "es"}" placeholder="${tr(toEn ? "ph_en" : "ph_es")}" aria-label="${tr("your")}" ${done || self || busy ? "disabled" : ""} autocapitalize="sentences" autocorrect="off" spellcheck="false" enterkeyhint="go">${esc(tRes && tRes.k === k ? tRes.a : draft)}</textarea>
      ${done || self ? "" : busy ? `<p class="hint co-wait">${tr("checking")}</p>` : `<div class="row"><button class="cta">${tr("check")}</button><a class="hint" data-pr="t-dunno">${tr("dunno")}</a></div>`}</form>${fb}</div>`;
  }
  function tDone(k, res) {
    const st = { ...api.getDay().tr }; if (st.q[st.i] !== k) return;
    const p = pair(k), toEn = TO_EN.includes(st.i); tRes = { k, ...res };
    if (res.st !== "self") {
      st.res = [...st.res]; st.res[st.i] = res.st === "no" ? "no" : "ok";
      if (res.st === "no") st.miss = [...st.miss, toEn ? { k, to: "en", es: p.all[0], en: p.bare, at: Date.now() } : { k, to: "es", a: res.a, es: res.right, en: p.en, why: res.why || "", at: Date.now() }];
    }
    put("tr", st); redraw("[data-pr=t-next]");
  }
  async function tCheck(a) {
    const st = api.getDay().tr, k = st.q[st.i], p = pair(k), toEn = TO_EN.includes(st.i); a = String(a || "").trim(); if (!a || busy) return;
    // An answer the site already knows is right needs no Claude (and costs nothing).
    const r = (toEn ? [p.bare] : p.all).map((x) => [compare(a, x), x]), hit = r.find((x) => x[0] === "ok") || r.find((x) => x[0] === "accent");
    if (hit) return tDone(k, { a, st: hit[0], right: hit[1] });
    busy = true; draft = a; redraw();
    const res = await askClaude(toEn, p, a);
    busy = false; draft = "";
    if (res.status !== "ok") return tDone(k, { a, st: "self" });
    // Nothing to change means it's right.
    const fixed = String(res.data.corrected || "").trim() || (toEn ? p.bare : p.all[0]);
    tDone(k, { a, st: compare(a, fixed) || "no", right: fixed, why: (res.data.fixes || []).map((f) => f.why).filter(Boolean).slice(0, 2).join(" ") });
  }

  // The same "correct" job the Diario uses, with a note about the sentence that was being translated.
  function askClaude(toEn, p, text) {
    const prompt = toEn
      ? `Translate into English: "${p.all[0]}" Her text is her ENGLISH translation, so write "corrected" and "right" in English too. Judge only the meaning. If it means the same as "${p.bare}", in any wording, return it unchanged with no fixes.`
      : `Translate into Spanish: "${p.en}" If her translation is natural and means the same, return it unchanged with no fixes, even if you would word it another way (one good answer: "${p.all[0]}"). Otherwise correct it so it does.`;
    return window.EstudioSync.coach({ mode: "correct", kind: "sentences", lang: api.S().lang, prompt, topic: "", text });
  }

  // ---------- drawing, clicks ----------
  function redraw(focus) {
    api.render(); if (focus) focusIn(focus);
  }
  const focusIn = (sel) => { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); };
  document.addEventListener("submit", (e) => {
    const f = e.target.dataset.prForm; if (!f) return; e.preventDefault();
    if (f === "blanks") bCheck(e.target); else tCheck(document.getElementById("tr-in").value);
  });
  document.addEventListener("input", (e) => { if (e.target.id === "tr-in") draft = e.target.value; });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && e.target.id === "tr-in") { e.preventDefault(); tCheck(e.target.value); } });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pr]"); if (!b || !api) return; const act = b.dataset.pr;
    if (act === "b-next") { const st = { ...api.getDay().vq }; st.i++; bRes = null; put("vq", st); api.render(); focusIn("[data-pr-form=blanks] input"); }
    else if (act === "b-dunno") bCheck(b.closest("form"), true);
    else if (act === "b-more") { bRes = null; bStart(api.getDay().vq.sig.split(",")); api.render(); }
    else if (act === "t-next") { const st = { ...api.getDay().tr }; st.i++; tRes = null; draft = ""; put("tr", st); api.render(); focusIn("#tr-in"); }
    else if (act === "t-more") { tStart(); api.render(); }
    else if (act === "t-dunno") { const st = api.getDay().tr, p = pair(st.q[st.i]); tDone(st.q[st.i], { a: "", st: "no", right: TO_EN.includes(st.i) ? p.bare : p.all[0] }); }
    else if (act === "t-ok" || act === "t-no") { const st = api.getDay().tr, p = pair(st.q[st.i]); tDone(st.q[st.i], { a: tRes.a, st: act === "t-ok" ? "ok" : "no", right: TO_EN.includes(st.i) ? p.bare : p.all[0] }); }
  });
  const has = (inf) => data(inf).length > 0;
  return { init(a) { api = a; }, blanksHtml, transHtml, has, _internals: { parse, plainText } };
})();
