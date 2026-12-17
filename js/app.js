(() => {
  "use strict";

  // ---------- basics ----------
  const KEY = "estudio.v1";
  const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
  const NEW_PER_DAY = 8;
  const MAX_CHUNKS = 5;
  const BLOCKS = [
    { id: "cards", min: 20 },
    { id: "reading", min: 25 },
    { id: "verbs", min: 10 },
    { id: "focus", min: 35 },
  ];
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const endOfDay = (d = new Date()) => startOfDay(d) + DAY - 1;
  const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fmtTime = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

  // ---------- state ----------
  let S = load();

  function blankState() {
    return { v: 1, created: dayKey(), lang: "en", cards: {}, log: [], days: {}, updated: Date.now() };
  }
  function load() {
    let s;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || !s.cards) { s = blankState(); seed(s); }
    return s;
  }
  function save() {
    S.updated = Date.now(); localStorage.setItem(KEY, JSON.stringify(S));
    if (window.EstudioSync) window.EstudioSync.changed();
  }

  function seed(s) {
    // Interleave topics so each day's new cards are a mix.
    const deck = window.STARTER_DECK, topics = Object.keys(deck);
    const longest = Math.max(...topics.map((t) => deck[t].length));
    let n = 0;
    for (let i = 0; i < longest; i++) for (const t of topics) {
      const row = deck[t][i]; if (!row) continue;
      const id = "s" + String(++n).padStart(3, "0");
      s.cards[id] = newCard({ id, en: row[0], es: row[1], ex: row[2], tag: t, order: n, starter: true });
    }
  }
  function newCard({ id, en, es, ex, tag, order, starter }) {
    return {
      id: id || uid(), en: en.trim(), es: es.trim(), examples: ex && ex.trim() ? [ex.trim()] : [],
      tag: tag || "mine", starter: !!starter, order: order ?? Date.now(),
      state: "new", due: 0, ivl: 0, ease: 2.5, reps: 0, lapses: 0, created: Date.now(),
      // Starter cards start "untouched" (0) so a brand-new device never overrides real progress when syncing.
      updated: starter ? 0 : Date.now(),
    };
  }
  function setBlock(id, on) { const d = getDay(); d.blocks[id] = on; d.bupd = Date.now(); }
  function getDay(k = dayKey()) {
    if (!S.days[k]) S.days[k] = { blocks: {}, timers: {}, newSeen: 0, chunks: 0 };
    return S.days[k];
  }

  // ---------- i18n ----------
  const T = () => window.I18N[S.lang] || window.I18N.en;
  function t(key, vars) {
    let s = T()[key] ?? window.I18N.en[key] ?? key;
    if (vars) for (const k in vars) s = s.replaceAll(`{${k}}`, vars[k]);
    return s;
  }
  const topicName = (tag) => T().topics[tag] || tag;

  // ---------- spaced repetition ----------
  // Anki-style: new -> learning steps (minutes) -> review (days). Reviews never land on a weekend.
  function skipWeekend(ts) {
    const d = new Date(ts);
    if (d.getDay() === 6) return ts + 2 * DAY;
    if (d.getDay() === 0) return ts + DAY;
    return ts;
  }
  function dueInDays(days) {
    const base = new Date(); base.setHours(0, 0, 0, 0);
    base.setDate(base.getDate() + days);
    return skipWeekend(base.getTime());
  }
  function fuzz(ivl) { return ivl < 3 ? ivl : Math.round(ivl * (0.95 + Math.random() * 0.1)); }

  // Returns what would happen for each grade: { state, ivl, ease, due, label }
  function schedule(c, g) {
    const now = Date.now();
    let { state, ivl, ease } = c;
    const learn = (mins) => ({ state: "learning", ivl, ease, due: now + mins * MIN, label: mins < 1 ? "<1m" : `${mins}m` });
    const review = (days) => { const d = Math.max(1, Math.round(days)); return { state: "review", ivl: d, ease, due: dueInDays(fuzz(d)), label: dayLabel(d) }; };

    if (state === "new" || state === "learning") {
      const relearning = c.lapses > 0 && ivl > 0;
      if (g === 1) return learn(1);
      if (g === 2) return learn(6);
      if (g === 3) return state === "new" ? learn(10) : review(relearning ? ivl : 1);
      return review(relearning ? Math.max(ivl + 1, 4) : 4);
    }
    // review
    if (g === 1) { ease = Math.max(1.3, ease - 0.2); ivl = Math.max(1, Math.round(ivl * 0.5)); return { ...learn(10), ivl, ease }; }
    if (g === 2) { ease = Math.max(1.3, ease - 0.15); return review(Math.max(ivl + 1, ivl * 1.2)); }
    if (g === 3) return review(Math.max(ivl + 1, ivl * ease));
    ease = ease + 0.15; return review(Math.max(ivl + 2, ivl * ease * 1.3));
  }
  function dayLabel(d) {
    if (d < 30) return `${d}d`;
    if (d < 365) return `${Math.round(d / 30)}mo`;
    return `${(d / 365).toFixed(1)}y`;
  }
  function grade(c, g) {
    const r = schedule(c, g);
    const wasNew = c.state === "new";
    const wasReview = c.state === "review";
    c.state = r.state; c.ivl = r.ivl; c.ease = r.ease;
    if (wasReview && g === 1) c.lapses++;
    c.due = r.due; c.reps++; c.updated = Date.now();
    if (wasNew) getDay().newSeen++;
    S.log.push({ t: Date.now(), id: c.id, g, rev: wasReview, ivl: c.state === "review" ? c.ivl : 0 });
    save();
  }

  function newQueue() {
    // Your own cards (added or from reading) come before the starter deck.
    return Object.values(S.cards).filter((c) => c.state === "new")
      .sort((a, b) => (a.starter - b.starter) || (a.order - b.order));
  }
  function queueCounts() {
    const now = Date.now(), eod = endOfDay();
    const cards = Object.values(S.cards);
    const due = cards.filter((c) => (c.state === "review" && c.due <= eod) || (c.state === "learning" && c.due <= now + 20 * MIN)).length;
    const newLeft = Math.max(0, Math.min(NEW_PER_DAY - getDay().newSeen, newQueue().length));
    return { due, new: newLeft };
  }
  let sessionCount = 0;
  function nextCard(excludeId) {
    const now = Date.now(), eod = endOfDay();
    const cards = Object.values(S.cards).filter((c) => c.id !== excludeId);
    const learning = cards.filter((c) => c.state === "learning" && c.due <= now).sort((a, b) => a.due - b.due);
    if (learning.length) return learning[0];
    const reviews = cards.filter((c) => c.state === "review" && c.due <= eod).sort((a, b) => a.due - b.due);
    const newOk = getDay().newSeen < NEW_PER_DAY;
    const fresh = newOk ? newQueue().filter((c) => c.id !== excludeId) : [];
    // Mix: one new card after every 3 reviews.
    sessionCount++;
    if (fresh.length && (!reviews.length || sessionCount % 4 === 0)) return fresh[0];
    if (reviews.length) return reviews[0];
    // Learn ahead: learning cards due within 20 minutes.
    const soon = cards.filter((c) => c.state === "learning" && c.due <= now + 20 * MIN).sort((a, b) => a.due - b.due);
    if (soon.length) return soon[0];
    if (excludeId && S.cards[excludeId] && S.cards[excludeId].state === "learning" && S.cards[excludeId].due <= now + 20 * MIN) return S.cards[excludeId];
    return null;
  }

  // ---------- timers ----------
  let tickHandle = null;
  function timer(id, k = dayKey()) {
    const d = getDay(k);
    if (!d.timers[id]) d.timers[id] = { elapsed: 0, since: null };
    return d.timers[id];
  }
  const blockDur = (id) => BLOCKS.find((b) => b.id === id).min * MIN;
  const elapsedOf = (tm) => tm.elapsed + (tm.since ? Date.now() - tm.since : 0);
  function startTimer(id) {
    for (const b of BLOCKS) { const o = timer(b.id); if (o.since && b.id !== id) { o.elapsed = elapsedOf(o); o.since = null; } }
    const tm = timer(id); if (!tm.since) tm.since = Date.now();
    unlockAudio(); save(); ensureTick();
  }
  function pauseTimer(id) { const tm = timer(id); tm.elapsed = elapsedOf(tm); tm.since = null; save(); }
  function resetTimer(id) { const tm = timer(id); tm.elapsed = 0; tm.since = null; save(); }
  function checkTimers(silent) {
    let changed = false;
    for (const b of BLOCKS) {
      const tm = timer(b.id);
      if (tm.since && elapsedOf(tm) >= blockDur(b.id)) {
        tm.elapsed = blockDur(b.id); tm.since = null; changed = true;
        setBlock(b.id, true);
        if (!silent) { chime(); toast(`${t("times_up")}: ${t("block_" + b.id)} ✓`); }
      }
    }
    if (changed) save();
    return changed;
  }
  function anyRunning() { return BLOCKS.some((b) => timer(b.id).since); }
  function ensureTick() {
    if (tickHandle) return;
    tickHandle = setInterval(() => {
      const changed = checkTimers(false);
      if (changed) render(); else updateTimerDisplays();
      if (!anyRunning()) { clearInterval(tickHandle); tickHandle = null; }
    }, 1000);
  }
  function updateTimerDisplays() {
    document.querySelectorAll("[data-timer]").forEach((el) => {
      const id = el.dataset.timer, tm = timer(id);
      el.textContent = fmtTime(blockDur(id) - elapsedOf(tm));
    });
    document.querySelectorAll("[data-bar]").forEach((el) => {
      const id = el.dataset.bar; el.style.width = Math.min(100, (elapsedOf(timer(id)) / blockDur(id)) * 100) + "%";
    });
  }

  let audioCtx = null;
  function unlockAudio() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === "suspended") audioCtx.resume(); } catch (e) {} }
  function chime() {
    try {
      unlockAudio();
      [659.25, 880].forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t0 = audioCtx.currentTime + i * 0.35;
        o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.25, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.2);
        o.start(t0); o.stop(t0 + 1.3);
      });
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    } catch (e) {}
  }

  // ---------- habit tracking ----------
  function dayStatus(k) {
    const d = fromKey(k);
    if (isWeekend(d)) return "off";
    if (k < S.created) return "off";
    const rec = S.days[k];
    if (rec && BLOCKS.every((b) => rec.blocks[b.id])) return "full";
    if (rec && rec.blocks.cards) return "cards";
    if (k === dayKey()) return "today";
    if (k > dayKey()) return "future";
    return "missed";
  }
  function streaks() {
    // Walk weekdays from the start date to today.
    let cur = 0, best = 0;
    const d = fromKey(S.created), today = dayKey();
    while (dayKey(d) <= today) {
      const k = dayKey(d), st = dayStatus(k);
      if (st === "full" || st === "cards") { cur++; best = Math.max(best, cur); }
      else if (st === "missed") cur = 0;
      d.setDate(d.getDate() + 1);
    }
    return { cur, best };
  }
  function studiedCounts() {
    let studied = 0, full = 0;
    for (const k in S.days) { const st = dayStatus(k); if (st === "full") { full++; studied++; } else if (st === "cards") studied++; }
    return { studied, full };
  }
  function weekStrip() {
    const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    let html = "";
    for (let i = 0; i < 5; i++) {
      const d = new Date(mon); d.setDate(mon.getDate() + i);
      const k = dayKey(d), st = dayStatus(k);
      html += `<div class="wk ${st}${k === dayKey() ? " is-today" : ""}" title="${k}"><span>${T().wd_short[d.getDay()]}</span><i></i></div>`;
    }
    return html;
  }
  function calendarGrid(weeks = 20) {
    const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7) - (weeks - 1) * 7);
    let cols = "";
    for (let w = 0; w < weeks; w++) {
      let cells = "";
      for (let i = 0; i < 5; i++) {
        const d = new Date(mon); d.setDate(mon.getDate() + w * 7 + i);
        const k = dayKey(d);
        cells += `<i class="cal ${dayStatus(k)}" title="${k}"></i>`;
      }
      const first = new Date(mon); first.setDate(mon.getDate() + w * 7);
      const label = first.getDate() <= 7 ? T().months[first.getMonth()].slice(0, 3) : "";
      cols += `<div class="calcol"><small>${label}</small>${cells}</div>`;
    }
    const rows = [1, 2, 3, 4, 5].map((i) => `<small>${T().wd_short[i]}</small>`).join("");
    return `<div class="calwrap"><div class="calrows"><small>&nbsp;</small>${rows}</div><div class="calgrid">${cols}</div></div>`;
  }

  // ---------- rendering ----------
  const app = () => $("#app");
  function route() { return (location.hash.replace("#", "") || "today").split("?")[0]; }
  function render() {
    document.documentElement.lang = S.lang;
    const r = route();
    document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("active", a.dataset.r === r));
    $("#nav-today").textContent = t("nav_today");
    $("#nav-review").textContent = t("nav_review");
    $("#nav-cards").textContent = t("nav_cards");
    $("#nav-progress").textContent = t("nav_progress");
    $("#lang").textContent = t("lang_toggle");
    if (r === "review") renderReview();
    else if (r === "cards") renderCards();
    else if (r === "progress") renderProgress();
    else renderToday();
  }

  function weekNumber(d = new Date()) {
    const start = fromKey(S.created); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return Math.max(0, Math.floor((startOfDay(d) - start.getTime()) / (7 * DAY)));
  }
  function focusText(dow) {
    const wk = weekNumber(), C = window.CONTENT;
    const topic = C.grammar[wk % C.grammar.length];
    const prompt = dow === 2 ? C.stories[wk % C.stories.length] : C.writing[wk % C.writing.length];
    return { title: t("focus_" + dow), desc: t("focus_desc_" + dow, { topic: esc(topic), prompt: esc(prompt) }), paper: t("focus_paper_" + dow) };
  }

  function timerControls(id) {
    const tm = timer(id), el = elapsedOf(tm), dur = blockDur(id);
    const finished = el >= dur;
    let btns;
    if (finished) btns = `<span class="muted small">${t("times_up")}</span><button class="ghost" data-act="reset" data-id="${id}">${t("reset")}</button>`;
    else if (tm.since) btns = `<button data-act="pause" data-id="${id}">${t("pause")}</button>`;
    else btns = `<button class="primary" data-act="start" data-id="${id}">${el > 0 ? t("resume") : t("start")}</button>${el > 0 ? `<button class="ghost" data-act="reset" data-id="${id}">${t("reset")}</button>` : ""}`;
    return `<div class="timer"><span class="clock${tm.since ? " running" : ""}" data-timer="${id}">${fmtTime(dur - el)}</span>${btns}</div>
            <div class="bar"><div data-bar="${id}" style="width:${Math.min(100, (el / dur) * 100)}%"></div></div>`;
  }

  function renderToday() {
    const now = new Date(), dow = now.getDay(), day = getDay();
    const date = S.lang === "es" ? `${T().weekday[dow]} ${now.getDate()} de ${T().months[now.getMonth()]}` : `${T().weekday[dow]}, ${T().months[now.getMonth()]} ${now.getDate()}`;
    const { cur } = streaks();
    const head = `<header class="page-head">
        <div><p class="eyebrow">${esc(date)}</p><h1>${t("today_title")}</h1></div>
        <div class="streak"><b>${cur}</b><span>${t("streak")}</span></div>
      </header>
      <div class="week">${weekStrip()}</div>`;

    if (isWeekend(now)) {
      app().innerHTML = `${head}<section class="card calm"><h2>${t("weekend_title")}</h2><p>${t("weekend_body")}</p>
        <p><a href="#review" class="link">${t("weekend_review")} →</a></p></section>`;
      return;
    }

    const counts = queueCounts();
    const allDone = BLOCKS.every((b) => day.blocks[b.id]);
    let banner = `<p class="muted">${t("today_intro")} <br><span class="small">${t("bad_day")}</span></p>`;
    if (allDone) banner = `<div class="banner good">${t("all_done")}</div>`;
    else if (day.blocks.cards) banner = `<div class="banner soft">${t("cards_done_only")}</div>`;

    const block = (b, idx, body, paper) => {
      const done = !!day.blocks[b.id];
      return `<section class="card block${done ? " done" : ""}">
        <div class="block-head">
          <button class="check${done ? " on" : ""}" data-act="toggle" data-id="${b.id}" aria-label="${done ? t("undo") : t("mark_done")}">${done ? "✓" : ""}</button>
          <div class="grow"><h2>${idx}. ${body.title} <span class="mins">${b.min} ${t("min")}</span></h2></div>
        </div>
        ${done ? "" : `<div class="block-body">${body.html}${paper ? `<p class="paper">✎ <b>${t("paper")}:</b> ${paper}</p>` : ""}${timerControls(b.id)}</div>`}
      </section>`;
    };

    const cardsHtml = `<p>${t("cards_desc")}</p>
      <p class="muted">${counts.due + counts.new > 0 ? t("cards_counts", counts) : t("cards_none")}</p>
      <p><a class="btn" href="#review">${t("cards_open")} →</a></p>`;

    const chunksLeft = MAX_CHUNKS - day.chunks;
    const readingHtml = `<p>${t("reading_desc")}</p>
      ${chunksLeft > 0 ? `<form id="chunk-form" class="stack">
        <input name="es" placeholder="${t("f_es")}" autocomplete="off" required>
        <input name="en" placeholder="${t("f_en")}" autocomplete="off" required>
        <input name="ex" placeholder="${t("f_ex")}" autocomplete="off">
        <div class="row"><button class="primary" type="submit">${t("add")}</button><span class="muted small">${t("reading_left", { n: day.chunks })}</span></div>
      </form>` : `<p class="muted">${t("reading_full")}</p>`}`;

    const f = focusText(dow);
    const focusHtml = `<p>${f.desc}</p>${dow === 2 ? `<p class="small"><b>${t("connectors")}:</b> ${window.CONTENT.connectors.map(esc).join(" · ")}</p>` : ""}`;

    const syncNote = window.EstudioSync && window.EstudioSync.needsSignIn() ? `<div class="banner soft"><a href="#cards">${t("sync_prompt")}</a></div>` : "";
    app().innerHTML = `${head}${syncNote}${banner}
      ${block(BLOCKS[0], 1, { title: t("block_cards"), html: cardsHtml })}
      ${block(BLOCKS[1], 2, { title: t("block_reading"), html: readingHtml }, t("reading_paper"))}
      ${block(BLOCKS[2], 3, { title: t("block_verbs"), html: `<p>${t("verbs_desc")}</p>` }, t("verbs_paper"))}
      ${block(BLOCKS[3], 4, { title: `${t("block_focus")}: ${f.title}`, html: focusHtml }, f.paper)}`;

    const form = $("#chunk-form");
    if (form) form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const res = addCard({ en: fd.get("en"), es: fd.get("es"), ex: fd.get("ex"), tag: "lectura" });
      if (res === "ok" || res === "merged") { getDay().chunks++; save(); toast(t("added")); render(); }
      else toast(t(res));
    });
    if (anyRunning()) ensureTick();
  }

  // ----- flashcards -----
  let current = null, flipped = false, lastId = null, shownExample = "";
  function renderReview() {
    if (!current || !S.cards[current.id]) { current = nextCard(lastId); flipped = false; pickExample(); }
    const counts = queueCounts();
    const tm = timer("cards"), timeUp = elapsedOf(tm) >= blockDur("cards");
    const timerBit = isWeekend(new Date()) ? "" : timerControls("cards");

    if (!current) {
      if (!isWeekend(new Date()) && !getDay().blocks.cards) { setBlock("cards", true); save(); }
      app().innerHTML = `<header class="page-head"><h1>${t("review_title")}</h1></header>
        <section class="card calm center"><h2>${t("review_done_title")}</h2><p>${t("review_done_body")}</p>
        <p><a class="btn" href="#today">${t("back_today")}</a></p></section>`;
      return;
    }
    const c = current;
    const prev = flipped ? [1, 2, 3, 4].map((g) => schedule(c, g).label) : [];
    app().innerHTML = `<header class="page-head"><h1>${t("review_title")}</h1><span class="muted">${t("left", { n: counts.due + counts.new })}</span></header>
      ${timerBit ? `<div class="card slim">${timerBit}</div>` : ""}
      ${timeUp ? `<div class="banner soft">${t("review_timer_up")}</div>` : ""}
      <section class="card flash" id="flash">
        <p class="tag">${esc(topicName(c.tag))}${c.state === "new" ? ` · <span class="new">${t("st_new")}</span>` : ""}</p>
        <p class="front">${esc(c.en)}</p>
        ${flipped ? `<hr><p class="back">${esc(c.es)}</p>${shownExample ? `<p class="example">${esc(shownExample)}</p>` : ""}`
                  : `<p class="muted small">${t("say_it")}</p>`}
      </section>
      ${flipped
        ? `<div class="grades">
            ${["again", "hard", "good", "easy"].map((k, i) => `<button class="g g${i + 1}" data-act="grade" data-g="${i + 1}"><b>${t(k)}</b><small>${prev[i]}</small></button>`).join("")}
          </div>`
        : `<button class="primary big" data-act="flip">${t("show_answer")}</button>`}
      <div class="row between small muted foot">
        <span class="hide-mobile">${t("keys_hint")}</span>
        <span><button class="link" data-act="edit-current">${t("edit")}</button></span>
      </div>
      <div id="editor"></div>`;
    if (anyRunning()) ensureTick();
  }
  function pickExample() {
    if (!current) { shownExample = ""; return; }
    const ex = current.examples || [];
    shownExample = ex.length ? ex[Math.floor(Math.random() * ex.length)] : "";
  }
  function flip() {
    // On weekdays, turning the first card starts the 20-minute flashcard timer.
    const tm = timer("cards");
    if (!isWeekend(new Date()) && !tm.since && tm.elapsed === 0 && !getDay().blocks.cards) startTimer("cards");
    flipped = true; render();
  }
  function doGrade(g) {
    if (!current || !flipped) return;
    grade(current, g);
    lastId = current.id; current = null; flipped = false;
    render();
  }

  // ----- cards management -----
  function addCard({ en, es, ex, tag }) {
    en = String(en || "").trim(); es = String(es || "").trim(); ex = String(ex || "").trim();
    if (!en || !es) return "need_fields";
    const dup = Object.values(S.cards).find((c) => norm(c.es) === norm(es));
    if (dup) {
      // Same chunk seen in a new context: keep the extra example sentence.
      if (ex && !dup.examples.some((e) => norm(e) === norm(ex))) { dup.examples.push(ex); dup.updated = Date.now(); save(); return "merged"; }
      return "exists";
    }
    const c = newCard({ en, es, ex, tag: tag || "mine" });
    S.cards[c.id] = c; save();
    return "ok";
  }

  let cardSearch = "";
  function renderCards() {
    const all = Object.values(S.cards);
    const q = norm(cardSearch);
    const list = all.filter((c) => !q || norm(c.en + " " + c.es + " " + c.examples.join(" ")).includes(q))
      .sort((a, b) => (b.starter ? 0 : b.created) - (a.starter ? 0 : a.created) || a.order - b.order);
    const shown = list.slice(0, 200);
    const status = (c) => c.state === "new" ? t("st_new") : c.state === "learning" ? t("st_learning") : t("due_in", { d: new Date(c.due).toLocaleDateString(S.lang === "es" ? "es-MX" : "en-US", { month: "short", day: "numeric" }) });
    app().innerHTML = `<header class="page-head"><h1>${t("cards_title")}</h1><span class="muted">${t("total_cards", { n: all.length })}</span></header>
      <section class="card" id="sync-box"></section>
      <section class="card">
        <h2>${t("add_card")}</h2>
        <form id="add-form" class="stack">
          <input name="en" placeholder="${t("f_en")}" required autocomplete="off">
          <input name="es" placeholder="${t("f_es")}" required autocomplete="off">
          <input name="ex" placeholder="${t("f_ex")}" autocomplete="off">
          <select name="tag">${["mine", "casa", "familia", "opiniones", "historias", "diario"].map((k) => `<option value="${k}">${esc(topicName(k))}</option>`).join("")}</select>
          <div><button class="primary" type="submit">${t("add")}</button></div>
        </form>
      </section>
      <section class="card">
        <h2>${t("import_title")}</h2>
        <p class="small muted">${t("import_help")}</p>
        <input type="file" id="csv-file" accept=".csv,.tsv,.txt,text/csv">
        <textarea id="csv-text" rows="4" placeholder="${t("import_paste")}"></textarea>
        <div><button data-act="import-csv">${t("import_btn")}</button></div>
      </section>
      <section class="card">
        <input id="search" type="search" placeholder="${t("search")}" value="${esc(cardSearch)}">
        <ul class="cardlist">
          ${shown.map((c) => `<li data-id="${c.id}">
            <div class="grow"><b>${esc(c.es)}</b><span>${esc(c.en)}</span>${c.examples[0] ? `<em>${esc(c.examples[0])}</em>` : ""}</div>
            <div class="meta"><small>${esc(topicName(c.tag))}</small><small>${status(c)}</small><button class="link" data-act="edit" data-id="${c.id}">${t("edit")}</button></div>
          </li>`).join("")}
        </ul>
        ${list.length > shown.length ? `<p class="muted small">+ ${list.length - shown.length}…</p>` : ""}
      </section>
      <section class="card">
        <h2>${t("backup_title")}</h2>
        <p class="small muted">${t("backup_help")}</p>
        <div class="row wrap">
          <button data-act="export-csv">${t("export_csv")}</button>
          <button data-act="export-json">${t("export_json")}</button>
          <label class="btnlike">${t("import_json")}<input type="file" id="json-file" accept=".json,application/json" hidden></label>
        </div>
      </section>
      <div id="editor"></div>`;

    if (window.EstudioSync) window.EstudioSync.renderBox();
    $("#add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = addCard({ en: fd.get("en"), es: fd.get("es"), ex: fd.get("ex"), tag: fd.get("tag") });
      toast(t(res === "ok" || res === "merged" ? "added" : res));
      if (res === "ok" || res === "merged") { e.target.reset(); renderCards(); }
    });
    const search = $("#search");
    search.addEventListener("input", () => {
      cardSearch = search.value; const pos = search.selectionStart; renderCards();
      const s2 = $("#search"); s2.focus(); s2.setSelectionRange(pos, pos);
    });
    $("#json-file").addEventListener("change", (e) => {
      const file = e.target.files[0]; if (!file) return;
      file.text().then((txt) => {
        try {
          const data = JSON.parse(txt);
          if (!data.cards || !confirm(t("restore_confirm"))) return;
          S = data; save(); toast(t("restored")); render();
        } catch (err) { toast("✗ " + err.message); }
      });
    });
  }

  function openEditor(c) {
    const box = $("#editor"); if (!box) return;
    box.innerHTML = `<div class="modal" role="dialog"><form class="card stack" id="edit-form">
      <h2>${t("edit")}</h2>
      <label>${t("f_en")}<input name="en" value="${esc(c.en)}" required></label>
      <label>${t("f_es")}<input name="es" value="${esc(c.es)}" required></label>
      <label>${t("f_ex")}<textarea name="ex" rows="3">${esc(c.examples.join("\n"))}</textarea></label>
      <div class="row between"><button type="button" class="ghost danger" data-act="delete-card">${t("delete")}</button>
      <span class="row"><button type="button" class="ghost" data-act="close-editor">${t("cancel")}</button><button class="primary" type="submit">${t("save")}</button></span></div>
    </form></div>`;
    const form = $("#edit-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault(); const fd = new FormData(form);
      c.en = String(fd.get("en")).trim(); c.es = String(fd.get("es")).trim();
      c.examples = String(fd.get("ex")).split("\n").map((s) => s.trim()).filter(Boolean);
      c.updated = Date.now(); save(); box.innerHTML = ""; if (current && current.id === c.id) pickExample(); render();
    });
    form.querySelector("[data-act=delete-card]").addEventListener("click", () => {
      if (!confirm(t("delete_confirm"))) return;
      delete S.cards[c.id]; (S.deleted = S.deleted || {})[c.id] = Date.now(); if (current && current.id === c.id) current = null; save(); box.innerHTML = ""; render();
    });
    form.querySelector("[data-act=close-editor]").addEventListener("click", () => { box.innerHTML = ""; });
  }

  // ----- CSV -----
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, "");
    const first = text.split(/\r?\n/).find((l) => l.trim()) || "";
    const delim = [["\t", (first.match(/\t/g) || []).length], [";", (first.match(/;/g) || []).length], [",", (first.match(/,/g) || []).length]]
      .sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], field = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (ch === '"') q = false;
        else field += ch;
      } else if (ch === '"' && field === "") q = true;
      else if (ch === delim) { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += ch;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((f) => f.trim()) && !String(r[0]).startsWith("#"));
  }
  function importCSV(text) {
    const rows = parseCSV(text);
    let n = 0, s = 0;
    if (rows.length && /^(english|ingl[eé]s|front|frente)$/i.test(String(rows[0][0]).trim())) rows.shift();
    for (const r of rows) {
      const strip = (x) => String(x || "").replace(/<[^>]+>/g, "").trim(); // Anki exports may include HTML
      const res = addCard({ en: strip(r[0]), es: strip(r[1]), ex: strip(r[2]), tag: strip(r[3]) || "mine" });
      if (res === "ok") n++; else s++;
    }
    toast(t("imported", { n, s }));
    renderCards();
  }
  function download(name, content, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  const csvField = (s) => /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;

  // ----- progress -----
  function renderProgress() {
    const { cur, best } = streaks();
    const { studied, full } = studiedCounts();
    const cards = Object.values(S.cards);
    const learned = cards.filter((c) => c.state === "review" && c.ivl >= 21).length;
    const notSeen = cards.filter((c) => c.state === "new").length;
    const inProg = cards.length - learned - notSeen;
    const since = Date.now() - 30 * DAY;
    const recent = S.log.filter((l) => l.t >= since);
    const revs = recent.filter((l) => l.rev);
    const retention = revs.length ? Math.round((revs.filter((l) => l.g > 1).length / revs.length) * 100) + "%" : "–";
    const hardest = cards.filter((c) => c.lapses > 0).sort((a, b) => b.lapses - a.lapses).slice(0, 8);

    app().innerHTML = `<header class="page-head"><h1>${t("progress_title")}</h1></header>
      <section class="stats">
        <div class="stat"><b>${cur}</b><span>${t("streak")}</span></div>
        <div class="stat"><b>${best}</b><span>${t("best_streak")}</span></div>
        <div class="stat"><b>${studied}</b><span>${t("days_studied")}</span></div>
        <div class="stat"><b>${full}</b><span>${t("full_days")}</span></div>
      </section>
      <section class="card">
        <h2>${t("habit_title")}</h2>
        ${calendarGrid(window.innerWidth < 600 ? 12 : 20)}
        <div class="legend small">
          <span><i class="cal full"></i>${t("legend_full")}</span>
          <span><i class="cal cards"></i>${t("legend_cards")}</span>
          <span><i class="cal missed"></i>${t("legend_missed")}</span>
          <span><i class="cal off"></i>${t("legend_off")}</span>
        </div>
      </section>
      <section class="card">
        <h2>${t("cards_section")}</h2>
        <div class="stats inner">
          <div class="stat"><b>${learned}</b><span>${t("learned")}<small>${t("learned_note")}</small></span></div>
          <div class="stat"><b>${inProg}</b><span>${t("in_progress")}</span></div>
          <div class="stat"><b>${notSeen}</b><span>${t("not_seen")}</span></div>
          <div class="stat"><b>${retention}</b><span>${t("retention")}<small>${t("retention_note")}</small></span></div>
        </div>
        <div class="progressbar" aria-hidden="true">
          <div class="pb-learned" style="flex:${learned}"></div><div class="pb-prog" style="flex:${inProg}"></div><div class="pb-new" style="flex:${notSeen}"></div>
        </div>
        <h3>${t("hardest")}</h3>
        ${hardest.length ? `<ul class="plain">${hardest.map((c) => `<li><b>${esc(c.es)}</b> · ${esc(c.en)} <small class="muted">×${c.lapses}</small></li>`).join("")}</ul>` : `<p class="muted">${t("hardest_none")}</p>`}
      </section>
      <p class="muted small">${t("coming")}</p>`;
  }

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const act = el.dataset.act, id = el.dataset.id;
    if (act === "start") { startTimer(id); render(); }
    else if (act === "pause") { pauseTimer(id); render(); }
    else if (act === "reset") { resetTimer(id); setBlock(id, false); save(); render(); }
    else if (act === "toggle") { const on = !getDay().blocks[id]; setBlock(id, on); if (on) pauseTimer(id); save(); render(); }
    else if (act === "flip") flip();
    else if (act === "grade") doGrade(Number(el.dataset.g));
    else if (act === "edit-current") { if (current) openEditor(current); }
    else if (act === "edit") openEditor(S.cards[id]);
    else if (act === "import-csv") {
      const file = $("#csv-file").files[0], pasted = $("#csv-text").value;
      if (file) file.text().then(importCSV); else if (pasted.trim()) importCSV(pasted);
    }
    else if (act === "export-csv") {
      const lines = ["english,spanish,example,topic", ...Object.values(S.cards).map((c) => [c.en, c.es, c.examples[0] || "", c.tag].map(csvField).join(","))];
      download(`estudio-cards-${dayKey()}.csv`, lines.join("\n"), "text/csv");
    }
    else if (act === "export-json") download(`estudio-backup-${dayKey()}.json`, JSON.stringify(S), "application/json");
  });
  document.addEventListener("keydown", (e) => {
    if (route() !== "review" || e.target.matches("input, textarea, select") || $(".modal")) return;
    if ((e.key === " " || e.key === "Enter") && !flipped && current) { e.preventDefault(); flip(); }
    else if (flipped && ["1", "2", "3", "4"].includes(e.key)) doGrade(Number(e.key));
  });
  $("#lang").addEventListener("click", () => { S.lang = S.lang === "en" ? "es" : "en"; S.langAt = Date.now(); save(); render(); });
  window.addEventListener("hashchange", () => { window.scrollTo(0, 0); render(); });
  // Another tab or device-sync could change storage; also re-check timers when the phone wakes up.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { S = load(); checkTimers(false); render(); } });
  window.addEventListener("storage", (e) => { if (e.key === KEY) { S = load(); render(); } });

  checkTimers(true);
  render();
  window.__estudio = {
    get state() { return S; },
    // Used by sync: replace local state with a merged copy, without triggering another sync.
    setState(s) { S = s; localStorage.setItem(KEY, JSON.stringify(S)); if (current) current = S.cards[current.id] || null; render(); },
    render, t, schedule, parseCSV,
  };
})();
