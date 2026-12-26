// My mistakes: every correction Claude has given you (writing, diario, conversations, La Brújula) in one place,
// with a short practice round. Nothing here calls Claude: it reuses the corrections already saved with each day.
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
      title: "My mistakes", lede: "Everything Claude has corrected for you, in one place. Fix each one on two different days. It comes back about a week later, and again a month after that, to make sure it sticks.",
      practice_n: "Practice {n} now", practice_1: "Practice 1 now", to_fix: "Still practicing", got: "Got it", none: "Nothing here yet. When Claude corrects your writing or a conversation, your mistakes show up here.",
      all_got: "Nothing to fix today. ¡Eso!", later: "Coming back later", back_on: "Comes back around {d}", again_now: "Back to check it stuck", due: "Your own mistakes are the best practice there is. A few are ready now.", you_put: "You put", better: "Better", once: "Fixed once · one more day to go", missed: "Missed last time", source_dot: " · ",
      round: "Fix it", of: "{i} of {n}", your_fix: "Your fix", check: "Check", see: "Show me the answer", next: "Next", finish: "Finish", 
      right: "¡Eso! That's it.", accent: "Yes! Just watch the accents: <b>{a}</b>", no: "Not quite. Try again, or see the answer.", ans: "The answer is <b>{a}</b>", 
      end: "¡Bien hecho!", end_score: "You fixed {n} of {m} on your own.", again: "Practice more", back: "See all my mistakes", stop: "Stop practicing",
      p_title: "My mistakes", p_sub: "{n} to practice now · {r} coming back later · {g} got it", p_none: "Claude's corrections will collect here.", p_btn: "Practice my mistakes", see_all: "See my mistakes",
    },
    es: {
      title: "Mis errores", lede: "Todo lo que Claude te ha corregido, en un solo lugar. Corrige cada uno en dos días distintos. Vuelve como una semana después, y otra vez un mes más tarde, para que de verdad se te quede.",
      practice_n: "Practicar {n} ahora", practice_1: "Practicar 1 ahora", to_fix: "Por practicar", got: "Ya lo domino", none: "Todavía no hay nada. Cuando Claude corrija tu escritura o una conversación, tus errores aparecen aquí.",
      all_got: "Hoy no hay nada que corregir. ¡Eso!", later: "Para después", back_on: "Vuelve como el {d}", again_now: "Vuelve para ver si se te quedó", due: "Tus propios errores son la mejor práctica. Ya hay algunos listos.", you_put: "Pusiste", better: "Mejor", once: "Corregido una vez · falta otro día", missed: "Fallaste la última vez", source_dot: " · ",
      round: "Corrígelo", of: "{i} de {n}", your_fix: "Tu corrección", check: "Revisar", see: "Ver la respuesta", next: "Siguiente", finish: "Terminar",
      right: "¡Eso!", accent: "¡Sí! Solo ojo con los acentos: <b>{a}</b>", no: "No exactamente. Intenta otra vez o mira la respuesta.", ans: "La respuesta es <b>{a}</b>",
      end: "¡Bien hecho!", end_score: "Corregiste {n} de {m} sin ayuda.", again: "Practicar más", back: "Ver todos mis errores", stop: "Dejar de practicar",
      p_title: "Mis errores", p_sub: "{n} por practicar · {r} para después · {g} ya dominados", p_none: "Aquí se van juntando las correcciones de Claude.", p_btn: "Practicar mis errores", see_all: "Ver mis errores",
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

  // ---------- collecting ----------
  const keyOf = (f) => clean(f.wrong) + ">" + String(f.right || "").trim().toLowerCase();
  function all() {
    const by = {}, out = [];
    const add = (fixes, from, t) => (fixes || []).forEach((f) => {
      if (!f || !f.wrong || !f.right) return;
      const k = keyOf(f), old = by[k];
      if (old) { old.n++; if (t > old.t) { old.t = t; old.from = from; } return; }
      by[k] = { k, wrong: f.wrong, right: f.right, why: f.why || "", from, t, n: 1 }; out.push(by[k]);
    });
    const today = api.dayKey();
    for (const [k, d] of Object.entries(S().days || {})) {
      const t = new Date(k + "T12:00:00").getTime();
      // Today's writing stays out until you've finished fixing it there (it would give the answers away).
      for (const [fld, from] of [["fixS", "sentences"], ["fixW", "writing"], ["fixD", "diario"]]) { const r = d[fld]; if (r && r.res && !(k === today && r.own && !r.shown)) add(r.res.fixes, from, t); }
      const kept = Object.values(d.talks || {}).filter((x) => x && x.kind !== (d.talk || {}).kind);
      for (const x of [d.talk, ...kept]) if (x && x.fb) add(x.fb.fixes, x.kind, t);
    }
    for (const x of S().tests || []) if (x.ai) for (const part of ["writing", "speaking"]) if (x.ai[part]) add(x.ai[part].fixes, "test", x.done || x.started || 0);
    const rec = S().mist || {};
    for (const m of out) { const r = rec[m.k] || {}; m.days = r.days || 0; m.at = r.at || 0; m.missed = !!r.missed; m.got = m.days >= DONE; m.rest = !m.got && m.days >= 2 && Date.now() < dueAt(m); }
    return out.sort((a, b) => (b.missed - a.missed) || (a.at - b.at) || (b.t - a.t));
  }
  const open = () => all().filter((m) => !m.got && !m.rest);
  function record(k, ok) {
    const rec = (S().mist = S().mist || {}), r = rec[k] || { days: 0, last: "" }, today = api.dayKey();
    rec[k] = ok ? { days: r.last === today ? r.days : r.days + 1, last: today, at: Date.now(), missed: false } : { days: 0, last: "", at: Date.now(), missed: true };
    api.save();
  }

  // ---------- the practice round ----------
  let round = null; // { list, i, tried, state, typed, own }
  function start() { const list = open().slice(0, ROUND); if (!list.length) return; round = { list, i: 0, tried: false, state: "", typed: list[0].wrong, own: 0 }; draw(true); scrollTo(0, 0); }
  function draw(focus) { api.render(); if (focus) { const el = document.querySelector("#mi-in:not([disabled])"); if (el) { el.focus({ preventScroll: true }); el.setSelectionRange(el.value.length, el.value.length); } } }
  function check() {
    const el = document.getElementById("mi-in"); if (!el || !round) return;
    const m = round.list[round.i]; round.typed = el.value;
    const res = checkFix(el.value, m); if (!res) return;
    if (res === "no") { round.tried = true; round.state = "no"; draw(true); return; }
    round.state = res; if (!round.tried) round.own++;
    record(m.k, !round.tried); el.blur(); draw();
  }
  function reveal() { const m = round.list[round.i]; round.state = "shown"; record(m.k, false); draw(); }
  function next() { round.i++; round.state = ""; round.tried = false; const m = round.list[round.i]; round.typed = m ? m.wrong : ""; draw(true); }

  function roundHtml() {
    const { list, i, state } = round;
    if (i >= list.length) return `<div class="card mi-round mi-end"><h2>${tr("end")}</h2><p>${tr("end_score", { n: round.own, m: list.length })}</p>
      <div class="controls">${open().length ? `<button class="cta" data-mi="start">${tr("again")}</button>` : ""}<button class="ghostbtn" data-mi="stop">${tr("back")}</button></div></div>`;
    const m = list[i], done = state && state !== "no";
    return `<div class="card mi-round"><div class="qz-top"><span>${tr("round")}</span><span>${tr("of", { i: i + 1, n: list.length })}</span></div>
      <div class="qz-bar"><i style="width:${Math.round((i / list.length) * 100)}%"></i></div>
      ${tryRow(m, { state, typed: round.typed, id: "mi-in", form: `data-mi-form="round"`, see: `data-mi="see"` })}
      ${done ? `<button class="cta mi-next" data-mi="next">${tr(i + 1 < list.length ? "next" : "finish")} →</button>` : ""}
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

  // ---------- the page ----------
  function row(m) {
    const note = m.got ? "" : m.missed ? tr("missed") : m.days >= 2 ? (m.rest ? tr("back_on", { d: new Date(dueAt(m) + DAY / 2).toLocaleDateString(S().lang === "es" ? "es-MX" : "en-US", { month: "long", day: "numeric" }) }) : tr("again_now")) : m.days ? tr("once") : "";
    return `<div class="fx"><span class="was"><small>${tr("you_put")}</small><s lang="es">${esc(m.wrong)}</s></span><span class="now" lang="es"><small>${tr("better")}</small>${esc(m.right)}</span>
      ${m.why ? `<p>${esc(m.why)}</p>` : ""}<p class="mi-src">${esc([window.Coach.fromLabel(m.from), note].filter(Boolean).join(" · "))}</p></div>`;
  }
  function renderPage(el, back) {
    const list = all(), todo = list.filter((m) => !m.got && !m.rest).sort((a, b) => b.t - a.t), rest = list.filter((m) => m.rest).sort((a, b) => dueAt(a) - dueAt(b)), got = list.filter((m) => m.got), n = Math.min(ROUND, todo.length);
    el.innerHTML = `<section class="page narrow mistakes">${back}<h1>${tr("title")}.</h1>
      ${round ? roundHtml() : `<p class="lede">${list.length ? tr("lede") : tr("none")}</p>
      ${n ? `<div class="mi-go"><button class="cta" data-mi="start">${tr(n === 1 ? "practice_1" : "practice_n", { n })}</button></div>` : list.length ? `<p class="banner">${tr("all_got")}</p>` : ""}
      ${todo.length ? `<div class="card"><h3>${tr("to_fix")} <small>${todo.length}</small></h3><div class="lt-fixes">${todo.map(row).join("")}</div></div>` : ""}
      ${rest.length ? `<details class="card mi-got"><summary><h3>${tr("later")} <small>${rest.length}</small></h3></summary><div class="lt-fixes">${rest.map(row).join("")}</div></details>` : ""}
      ${got.length ? `<details class="card mi-got"><summary><h3>${tr("got")} <small>${got.length}</small></h3></summary><div class="lt-fixes">${got.map(row).join("")}</div></details>` : ""}`}
    </section>`;
  }
  function progressCard() {
    const list = all(), n = open().length, r = list.filter((m) => m.rest).length;
    return `<div class="card mi-card"><div><h3>${tr("p_title")}</h3><p class="sub">${list.length ? tr("p_sub", { n, r, g: list.length - n - r }) : tr("p_none")}</p></div>${list.length ? `<a class="btn" href="#mistakes">${tr(n ? "p_btn" : "see_all")}</a>` : ""}</div>`;
  }
  // Friday's practice: the mistakes that are due.
  function weekSection(wrap) { const n = Math.min(ROUND, open().length); return n ? wrap({ title: tr("title"), html: `<p class="vhow">${tr("due")}</p><a class="btn" href="#mistakes">${tr(n === 1 ? "practice_1" : "practice_n", { n })}</a>` }) : ""; }
  // For "Where to focus" on Progress: mistakes from the last 30 days you haven't got yet.
  function focusRows() {
    const since = Date.now() - 30 * DAY;
    return open().filter((m) => Math.max(m.t, m.at) >= since).map((m) => ({ n: m.n + (m.missed ? 1 : 0), html: `<b>${esc(m.right)}</b> <span>(<s>${esc(m.wrong)}</s>)</span>` }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mi]"); if (!b || !api) return;
    const a = b.dataset.mi;
    if (a === "start") start(); else if (a === "see") reveal(); else if (a === "next") next(); else if (a === "stop") { round = null; api.render(); scrollTo(0, 0); }
  });
  document.addEventListener("submit", (e) => { if (e.target.dataset.miForm === "round") { e.preventDefault(); check(); } });
  document.addEventListener("input", (e) => { if (e.target.id === "mi-in" && round) round.typed = e.target.value; });
  addEventListener("hashchange", () => { round = null; });

  return { init(a) { api = a; }, compare, checkFix, hideAnswer, tryRow, renderPage, progressCard, weekSection, focusRows, all, title: () => tr("title"), goLabel: () => tr("p_btn") };
})();
