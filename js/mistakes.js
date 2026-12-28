// My mistakes: what you missed (Claude's corrections, My 5 verbs, translations) in one place, with a short practice
// round: fill in the blank, or English to Spanish. Boxes start empty, and what you got wrong is never shown.
// Nothing here calls Claude: it reuses what's already saved with each day.
// Also home to the "try it yourself" checking that the writing corrections use.
window.Mistakes = (() => {
  "use strict";
  let api = null;
  const S = () => api.S(), esc = (s) => api.esc(s);
  const ROUND = 8, DAY = 864e5;
  // Fix it on two days, then once more about a week later and once more about a month after that.
  const DONE = 4, WAIT = { 2: 7, 3: 30 };
  const dueAt = (m) => m.at + (WAIT[m.days] || 0) * DAY - DAY / 2;

  const TXT = {
    en: {
      title: "My mistakes", lede: "Everything you've missed, collected for you: Claude's corrections, your 5 verbs and your translations. You only ever see the right way to say it. Get each one right on two different days, then it comes back about a week later and again after a month, to make sure it sticks.",
      practice_n: "Practice {n} now", practice_1: "Practice 1 now", to_fix: "Still practicing", got: "Got it", none: "Nothing here yet. What you miss in your verbs, your translations and your writing shows up here by itself.",
      all_got: "Nothing to practice today. ¡Eso!", later: "Coming back later", back_on: "Comes back around {d}", back_tmw: "Comes back tomorrow", again_now: "Back to check it stuck", once: "Right once · one more day to go", missed: "Missed last time",
      r_blank: "Fill in the blank", r_es: "Say it in Spanish", r_en: "Say it in English", of: "{i} of {n}", your_fix: "Your answer", check: "Check", see: "Show me the answer", next: "Next", finish: "Finish",
      right: "¡Eso! That's it.", accent: "Yes! Just watch the accents: <b>{a}</b>", no: "Not quite. Try again, or see the answer.", ans: "The answer is <b>{a}</b>", mine_ok: "Mine means the same, count it as right",
      proof: "You used to miss this one. You've now gotten it right on {n} different days.",
      end: "¡Bien hecho!", end_score: "You got {n} of {m} right on your own.", again: "Practice more", back: "See the whole list", stop: "Stop practicing",
      p_title: "My mistakes", p_sub: "{n} to practice now · {r} coming back later · {g} got it", p_none: "What you miss will collect here by itself.", p_btn: "Practice my mistakes", see_all: "See my mistakes",
      s_verbs: "From My 5 verbs", s_trans: "From your translations",
    },
    es: {
      title: "Mis errores", lede: "Todo lo que has fallado, ya juntado para ti: las correcciones de Claude, tus 5 verbos y tus traducciones. Siempre ves solo la forma correcta. Contéstalo bien en dos días distintos; luego vuelve como una semana después, y otra vez al mes, para que de verdad se te quede.",
      practice_n: "Practicar {n} ahora", practice_1: "Practicar 1 ahora", to_fix: "Por practicar", got: "Ya lo domino", none: "Todavía no hay nada. Lo que falles en tus verbos, tus traducciones y tu escritura aparece aquí solito.",
      all_got: "Hoy no hay nada que practicar. ¡Eso!", later: "Para después", back_on: "Vuelve como el {d}", back_tmw: "Vuelve mañana", again_now: "Vuelve para ver si se te quedó", once: "Bien una vez · falta otro día", missed: "Fallaste la última vez",
      r_blank: "Llena el espacio", r_es: "Dilo en español", r_en: "Dilo en inglés", of: "{i} de {n}", your_fix: "Tu respuesta", check: "Revisar", see: "Ver la respuesta", next: "Siguiente", finish: "Terminar",
      right: "¡Eso!", accent: "¡Sí! Solo ojo con los acentos: <b>{a}</b>", no: "No exactamente. Intenta otra vez o mira la respuesta.", ans: "La respuesta es <b>{a}</b>", mine_ok: "La mía dice lo mismo, cuéntala como buena",
      proof: "Antes fallabas en esta. Ya la contestaste bien en {n} días distintos.",
      end: "¡Bien hecho!", end_score: "Contestaste bien {n} de {m} sin ayuda.", again: "Practicar más", back: "Ver toda la lista", stop: "Dejar de practicar",
      p_title: "Mis errores", p_sub: "{n} por practicar · {r} para después · {g} ya dominados", p_none: "Lo que falles se junta aquí solito.", p_btn: "Practicar mis errores", see_all: "Ver mis errores",
      s_verbs: "De Mis 5 verbos", s_trans: "De tus traducciones",
    },
  };
  const tr = (k, v = {}) => String((TXT[S().lang === "es" ? "es" : "en"])[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");

  // ---------- checking an answer ----------
  const clean = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/[¿?¡!.,;:"'“”‘’«»…()]/g, " ").replace(/\s+/g, " ").trim();
  // Accents only: á é í ó ú ü. The ñ is its own letter, so ano / año never count as the same.
  const plain = (s) => clean(s).replace(/[áéíóúü]/g, (c) => ({ "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u", "ü": "u" }[c]));
  // "ok", "accent" (right except for accents) or "no". A card like "al rato / luego" accepts either one, or both.
  function compare(typed, answer) {
    const a = clean(typed); if (!a) return "";
    const opts = [answer, ...String(answer).split("/")].filter((x) => clean(x));
    if (opts.some((x) => clean(x) === a)) return "ok";
    return opts.some((x) => plain(x) === plain(a)) ? "accent" : "no";
  }
  // When the mistake is only an accent or a capital, "right except for accents" is not a fix.
  function checkFix(typed, f) {
    const res = compare(typed, f.right);
    if (res === "accent" && plain(f.wrong) === plain(f.right)) return "no";
    if (res === "ok" && clean(f.wrong) === clean(f.right) && String(typed).trim() !== String(f.right).trim()) return "no";
    return res;
  }
  // Claude's reason sometimes gives the answer away ("use «fui»"), so those words are blanked until you've tried.
  function hideAnswer(why, f) {
    const had = new Set(clean(f.wrong).split(" ")), give = clean(f.right).split(" ").filter((w) => w && !had.has(w));
    if (!give.length) return String(why || "");
    const full = clean(f.right);
    let s = String(why || "").replace(/(["“«‘'`*])([^"“”«»‘’'`*]{1,80})(["”»’'`*])/g, (m, a, w, b) => {
      const c = clean(w); if (!c) return m;
      return c === full || c.split(" ").some((x) => give.includes(x)) ? `${a}___${b}` : m;
    });
    const long = give.filter((w) => w.length > 3);
    return s.replace(/[\p{L}]+/gu, (w) => (long.includes(w.toLowerCase()) ? "___" : w));
  }

  // ---------- turning a mistake into practice ----------
  // What changed between what you wrote and the right version becomes the blank. Returns text pieces and blanks { a }.
  function blankOut(right, wrong) {
    const toks = String(right).split(/([\p{L}\p{N}]+)/u), W = clean(wrong).split(" ").filter(Boolean), R = toks.filter((_, i) => i % 2).map((x) => clean(x));
    const dp = Array.from({ length: R.length + 1 }, () => new Array(W.length + 1).fill(0));
    for (let i = R.length - 1; i >= 0; i--) for (let j = W.length - 1; j >= 0; j--) dp[i][j] = R[i] === W[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const keep = new Set(); for (let i = 0, j = 0; i < R.length && j < W.length;) { if (R[i] === W[j]) { keep.add(i); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
    const parts = []; let n = 0;
    toks.forEach((x, i) => {
      const last = parts[parts.length - 1], gap = parts.length > 1 && last === " " && parts[parts.length - 2].a;
      if (i % 2 === 0) { if (x) parts.push(x); } else if (keep.has((i - 1) / 2)) parts.push(x);
      else { n++; if (gap) { parts.pop(); parts[parts.length - 1].a += " " + x; } else parts.push({ a: x }); }
    });
    return { parts, n, of: R.length };
  }
  // Claude's reason, without any sentence that repeats the wrong version.
  function cleanWhy(why, wrong, right) {
    const w = clean(wrong); if (!w || (" " + clean(right) + " ").includes(" " + w + " ")) return String(why || "");
    return String(why || "").split(/(?<=[.!?])\s+/).filter((x) => !(" " + clean(x) + " ").includes(" " + w + " ")).join(" ");
  }
  function fixItem(f, corrected) {
    if (clean(f.wrong) === clean(f.right)) return null; // only a capital or a comma: nothing to practice
    const b = blankOut(f.right, f.wrong), low = String(f.right).toLowerCase().trim().replace(/[.!?]+$/, "");
    const ctx = String(corrected || "").split(/(?<=[.!?…])\s+|\n+/).find((x) => x.toLowerCase().includes(low));
    let parts = b.n ? b.parts : null;
    if (ctx && parts) { const at = ctx.toLowerCase().indexOf(low), r = String(f.right).trim().replace(/[.!?]+$/, ""); parts = [ctx.slice(0, at), ...blankOut(r, f.wrong).parts, ctx.slice(at + low.length)].filter(Boolean); }
    const full = ctx && parts ? ctx : f.right, base = { right: full, en: f.en || "", why: cleanWhy(f.why, f.wrong, f.right), strict: plain(f.wrong) === plain(f.right) };
    if (parts && (ctx || b.n < b.of)) return { ...base, parts, hint: f.en ? "" : hideAnswer(base.why, f) };
    return { ...base, parts: [{ a: f.right }], whole: true, ask: f.en || hideAnswer(base.why, f) };
  }
  const verbItem = (m) => {
    const parts = []; let rest = m.es; // the blanks are found one by one, left to right
    for (const b of m.w) { const at = rest.toLowerCase().search(new RegExp(`(?<![\\p{L}])${b.a}(?![\\p{L}])`, "iu")); if (at < 0) continue; if (at) parts.push(rest.slice(0, at)); parts.push({ a: b.a, tag: `${b.inf} · ${api.tenseName(b.tk)}` }); rest = rest.slice(at + b.a.length); }
    if (rest) parts.push(rest);
    return { right: m.es, en: m.en, why: "", parts };
  };
  function transItem(m) {
    if (m.to === "en") return { right: m.en, en: "", ask: m.es, askEs: true, toEn: true, whole: true, parts: [{ a: m.en }], why: "" };
    const b = blankOut(m.es, m.a), base = { right: m.es, en: m.en, why: cleanWhy(m.why, m.a, m.es) };
    if (m.a && b.n && b.n <= b.of * 0.6) return { ...base, parts: b.parts, strict: plain(m.a) === plain(m.es) };
    const [id, i] = String(m.k).split("|"), row = (window.TRANSLATE[id] || [])[Number(i)];
    return { ...base, parts: [{ a: m.es }], whole: true, ask: m.en, also: row ? row[1].split(" / ") : [] };
  }

  // ---------- collecting ----------
  const keyOf = (f) => clean(f.wrong) + ">" + String(f.right || "").trim().toLowerCase();
  function all() {
    const by = {}, out = [];
    const put = (k, from, t, make) => { const old = by[k]; if (old) { if (t > old.t) { old.t = t; old.from = from; } return; } const it = make(); if (!it) return; by[k] = { k, from, t, ...it }; out.push(by[k]); };
    const add = (fixes, from, t, corrected) => (fixes || []).forEach((f) => { if (f && f.wrong && f.right) put(keyOf(f), from, t, () => fixItem(f, corrected)); });
    const today = api.dayKey();
    for (const [k, d] of Object.entries(S().days || {})) {
      const t = new Date(k + "T12:00:00").getTime();
      // Today's writing stays out until you've finished fixing it there (it would give the answers away).
      for (const [fld, from] of [["fixS", "sentences"], ["fixW", "writing"], ["fixD", "diario"]]) { const r = d[fld]; if (r && r.res && !(k === today && r.own && !r.shown)) add(r.res.fixes, from, t, r.res.corrected); }
      const kept = Object.values(d.talks || {}).filter((x) => x && x.kind !== (d.talk || {}).kind);
      for (const x of [d.talk, ...kept]) if (x && x.fb) add(x.fb.fixes, x.kind, t);
      for (const m of (d.vq && d.vq.miss) || []) put("v|" + m.es, "verbs", m.at || t, () => verbItem(m));
      for (const m of (d.tr && d.tr.miss) || []) put(`t|${m.k}|${m.to}`, "trans", m.at || t, () => transItem(m));
    }
    for (const x of S().tests || []) if (x.ai) for (const part of ["writing", "speaking"]) if (x.ai[part]) add(x.ai[part].fixes, "test", x.done || x.started || 0);
    const rec = S().mist || {}, morning = new Date(today + "T00:00:00").getTime();
    for (const m of out) {
      const r = rec[m.k] || {}; m.days = r.days || 0; m.at = r.at || 0; m.missed = !!r.missed; m.got = m.days >= DONE;
      m.fresh = (m.from === "verbs" || m.from === "trans") && m.t >= morning && m.at < m.t; // missed today: it comes back tomorrow
      m.rest = !m.got && (m.fresh || (m.days >= 2 && Date.now() < dueAt(m)));
    }
    return out.sort((a, b) => (b.missed - a.missed) || (a.at - b.at) || (b.t - a.t));
  }
  const open = () => all().filter((m) => !m.got && !m.rest);
  function record(k, ok) {
    const rec = (S().mist = S().mist || {}), r = rec[k] || { days: 0, last: "" }, today = api.dayKey();
    rec[k] = ok ? { days: r.last === today ? r.days : r.days + 1, last: today, at: Date.now(), missed: false } : { days: 0, last: "", at: Date.now(), missed: true };
    api.save();
  }

  // ---------- the practice round ----------
  let round = null; // { list, i, tried, state, vals, own, was }
  const blanksOf = (m) => m.parts.filter((x) => x.a);
  const setUp = () => { const m = round.list[round.i]; round.state = ""; round.tried = false; round.vals = m ? blanksOf(m).map(() => "") : []; };
  function start() { const list = open().slice(0, ROUND); if (!list.length) return; round = { list, i: 0, own: 0 }; setUp(); draw(true); scrollTo(0, 0); }
  function draw(focus) { api.render(); if (focus) { const els = [...document.querySelectorAll(".mi-round .mi-b:not([disabled])")], el = els.find((x) => !x.value) || els[0]; if (el) el.focus({ preventScroll: true }); } }
  function check() {
    if (!round) return; const m = round.list[round.i], bs = blanksOf(m), els = [...document.querySelectorAll(".mi-round .mi-b")];
    round.vals = els.map((x) => x.value); if (round.vals.every((x) => !x.trim())) return;
    const res = bs.map((b, i) => { const r = [b.a, ...(m.also || [])].map((x) => compare(round.vals[i], x) || "no"); return r.includes("ok") ? "ok" : r.includes("accent") && !m.strict ? "accent" : "no"; });
    if (res.includes("no")) { round.tried = true; round.state = "no"; if (!m.whole) round.vals = round.vals.map((x, i) => (res[i] === "no" ? "" : x)); draw(true); return; }
    round.state = res.includes("accent") ? "accent" : "ok"; if (!round.tried) round.own++;
    record(m.k, !round.tried); draw();
  }
  function reveal() { const m = round.list[round.i]; round.was = (S().mist || {})[m.k]; round.state = "shown"; record(m.k, false); draw(); }
  function mineOk() { const m = round.list[round.i]; if (round.was) S().mist[m.k] = round.was; else delete S().mist[m.k]; round.state = "ok"; round.own++; record(m.k, true); draw(); }
  function next() { round.i++; setUp(); draw(true); }

  const answerHtml = (m) => m.parts.map((x) => (x.a ? `<b class="bl ok">${esc(x.a)}</b>` : esc(x))).join("");
  function roundHtml() {
    const { list, i, state } = round;
    if (i >= list.length) return `<div class="card mi-round mi-end"><h2>${tr("end")}</h2><p>${tr("end_score", { n: round.own, m: list.length })}</p>
      <div class="controls">${open().length ? `<button class="cta" data-mi="start">${tr("again")}</button>` : ""}<button class="ghostbtn" data-mi="stop">${tr("back")}</button></div></div>`;
    const m = list[i], done = state && state !== "no", days = (((S().mist || {})[m.k]) || {}).days || 0; let n = -1;
    const box = (x) => { n++; const w = m.whole ? "" : `style="width:${Math.min(16, Math.max(4.5, x.a.length * 0.75 + 1.5))}em"`; const inp = `<input class="mi-b qz-in ${m.whole ? "wide" : ""}" data-n="${n}" ${w} lang="${m.toEn ? "en" : "es"}" value="${esc(round.vals[n] || "")}" aria-label="${tr("your_fix")}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">`; return x.tag ? `<span class="blw">${inp}<small>${esc(x.tag)}</small></span>` : inp; };
    const top = m.whole ? `<p class="tr-q" lang="${m.askEs ? "es" : "en"}">${esc(m.ask)}</p>` : "";
    const fb = !state ? "" : state === "no" ? `<p class="qz-fb no" role="status">${tr("no")}</p>`
      : `<p class="qz-fb ${state === "shown" ? "" : "ok"}" role="status">${state === "ok" ? tr("right") : tr(state === "accent" ? "accent" : "ans", { a: esc(blanksOf(m).map((b) => b.a).join(", ")) })}</p>`;
    return `<div class="card mi-round quiz"><div class="qz-top"><span></span><span>${tr("of", { i: i + 1, n: list.length })}</span></div>
      <div class="qz-bar"><i style="width:${Math.round((i / list.length) * 100)}%"></i></div>
      <p class="qz-tag">${tr(m.toEn ? "r_en" : m.whole ? "r_es" : "r_blank")}</p>${top}
      ${done ? `<p class="qz-s bl-s" lang="${m.toEn ? "en" : "es"}">${answerHtml(m)}</p>` : `<form data-mi-form="round"><p class="qz-s bl-s" lang="es">${m.parts.map((x) => (x.a ? box(x) : esc(x))).join("")}</p>${!m.whole && (m.en || m.hint) ? `<p class="bl-en">${esc(m.en || m.hint)}</p>` : ""}${fb}<div class="row"><button class="cta">${tr("check")}</button><a class="hint" data-mi="see">${tr("see")}</a></div></form>`}
      ${done ? `${!m.whole && m.en ? `<p class="bl-en">${esc(m.en)}</p>` : ""}${fb}${m.why ? `<p class="tr-why">${esc(m.why)}</p>` : ""}${state !== "shown" && days >= 2 ? `<p class="mi-proof">${tr("proof", { n: days })}</p>` : ""}
      <button class="cta mi-next" data-mi="next">${tr(i + 1 < list.length ? "next" : "finish")} →</button>${state === "shown" && m.whole && round.tried ? `<p class="hint"><a data-mi="mine">${tr("mine_ok")}</a></p>` : ""}` : ""}
      <p class="hint center"><a data-mi="stop">${tr("stop")}</a></p></div>`;
  }
  // One mistake to fix: what you wrote, the reason, and a box for your fix. Shared with the writing corrections.
  function tryRow(f, { state, typed, id, form, see, num }) {
    const done = state && state !== "no";
    const fb = !state ? "" : state === "no" ? `<p class="qz-fb no" role="status">${tr("no")}</p>`
      : `<p class="qz-fb ${state === "shown" ? "" : "ok"}" role="status">${tr({ ok: "right", accent: "accent", shown: "ans" }[state], { a: esc(f.right) })}</p>`;
    return `<div class="tryfix ${done ? "done" : ""}"><p class="tf-was">${num ? `<i class="tf-n">${num}</i>` : ""}<mark lang="es">${esc(f.wrong)}</mark></p>
      ${f.why ? `<p class="tf-why">${esc(done ? f.why : hideAnswer(f.why, f))}</p>` : ""}
      ${state === "shown" ? "" : `<form ${form}><input id="${id}" lang="es" value="${esc(done ? f.right : typed)}" aria-label="${tr("your_fix")}" ${done ? "disabled" : ""} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">${done ? "" : `<button class="btn">${tr("check")}</button>`}</form>`}
      ${fb}${done ? "" : `<a class="tf-see" ${see}>${tr("see")}</a>`}</div>`;
  }

  // ---------- the page: only the right way to say each one ----------
  const fromName = (f) => (f === "verbs" ? tr("s_verbs") : f === "trans" ? tr("s_trans") : window.Coach.fromLabel(f));
  function row(m) {
    const note = m.got ? "" : m.fresh ? tr("back_tmw") : m.missed ? tr("missed") : m.days >= 2 ? (m.rest ? tr("back_on", { d: new Date(dueAt(m) + DAY / 2).toLocaleDateString(S().lang === "es" ? "es-MX" : "en-US", { month: "long", day: "numeric" }) }) : tr("again_now")) : m.days ? tr("once") : "";
    return `<div class="fx mi-row"><p class="mi-right" lang="${m.toEn ? "en" : "es"}">${m.whole ? esc(m.right) : answerHtml(m)}</p>
      ${m.toEn ? `<p class="mi-en" lang="es">${esc(m.ask)}</p>` : m.en ? `<p class="mi-en">${esc(m.en)}</p>` : ""}${m.why ? `<p>${esc(m.why)}</p>` : ""}<p class="mi-src">${esc([fromName(m.from), note].filter(Boolean).join(" · "))}</p></div>`;
  }
  function renderPage(el, back) {
    const list = all(), todo = list.filter((m) => !m.got && !m.rest).sort((a, b) => b.t - a.t), rest = list.filter((m) => m.rest).sort((a, b) => b.fresh - a.fresh || dueAt(a) - dueAt(b)), got = list.filter((m) => m.got), n = Math.min(ROUND, todo.length);
    const fold = (k, l) => (l.length ? `<details class="card mi-got"><summary><h3>${tr(k)} <small>${l.length}</small></h3></summary><div class="lt-fixes">${l.map(row).join("")}</div></details>` : "");
    el.innerHTML = `<section class="page narrow mistakes">${back}<h1>${tr("title")}.</h1>
      ${round ? roundHtml() : `<p class="lede">${list.length ? tr("lede") : tr("none")}</p>
      ${n ? `<div class="mi-go"><button class="cta" data-mi="start">${tr(n === 1 ? "practice_1" : "practice_n", { n })}</button></div>` : list.length ? `<p class="banner">${tr("all_got")}</p>` : ""}
      ${fold("to_fix", todo)}${fold("later", rest)}${fold("got", got)}`}
    </section>`;
  }
  function progressCard() {
    const list = all(), n = open().length, r = list.filter((m) => m.rest).length;
    return `<div class="card mi-card"><div><h3>${tr("p_title")}</h3><p class="sub">${list.length ? tr("p_sub", { n, r, g: list.length - n - r }) : tr("p_none")}</p></div>${list.length ? `<a class="btn" href="#mistakes">${tr(n ? "p_btn" : "see_all")}</a>` : ""}</div>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mi]"); if (!b || !api) return;
    const a = b.dataset.mi;
    if (a === "start") start(); else if (a === "see") reveal(); else if (a === "next") next(); else if (a === "mine") mineOk(); else if (a === "stop") { round = null; api.render(); scrollTo(0, 0); }
  });
  document.addEventListener("submit", (e) => { if (e.target.dataset.miForm === "round") { e.preventDefault(); check(); } });
  document.addEventListener("input", (e) => { if (round && e.target.classList.contains("mi-b")) round.vals[Number(e.target.dataset.n)] = e.target.value; });
  addEventListener("hashchange", () => { round = null; });

  return { init(a) { api = a; }, compare, checkFix, hideAnswer, cleanWhy, tryRow, renderPage, progressCard, all, title: () => tr("title"), goLabel: () => tr("p_btn") };
})();
