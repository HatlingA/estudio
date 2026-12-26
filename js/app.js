(() => {
  "use strict";

  // ---------- basics ----------
  const KEY = "estudio.v1";
  const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
  const NEW_PER_DAY = 10, MORE_NEW = 5;
  const MIN_WORDS = 5;
  const STEPS = ["cards", "reading", "verbs", "focus"];
  const DEFAULT_MINS = { cards: 20, reading: 25, verbs: 10, focus: 35 };
  const PRESETS = { 30: { cards: 10, reading: 10, verbs: 5, focus: 5 }, 60: { cards: 15, reading: 15, verbs: 10, focus: 20 }, 90: DEFAULT_MINS, 120: { cards: 25, reading: 35, verbs: 15, focus: 45 } };
  const CAL_START = "2026-12";
  const BREAK_MS = 5 * 60 * 1000;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const endOfDay = (d = new Date()) => startOfDay(d) + DAY - 1;
  const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fmtTime = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  // For spotting repeats: ignore capitals, punctuation (¿? ¡! . , …) and extra spaces.
  const cardKey = (s) => norm(String(s || "").normalize("NFC").replace(/[¿?¡!.,;:"'«»…()]/g, " "));
  const hashStr = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { let s = seed || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296; };

  // ---------- state ----------
  let S = load();

  function blankState() {
    return { v: 2, created: dayKey(), lang: "en", cards: {}, log: [], days: {}, updated: Date.now() };
  }
  function load() {
    let s;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || !s.cards) { s = blankState(); seed(s); }
    return upgrade(s);
  }
  function upgrade(s) {
    s.settings = s.settings || { mins: { ...DEFAULT_MINS }, sound: "stream", at: 0 };
    // Rain, white and green noise were retired: they become the stream.
    if (["rain", "white", "green"].includes(s.settings.sound)) s.settings.sound = "stream";
    s.garden = s.garden || {};
    s.struggles = s.struggles || [];
    s.v = 2;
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
  function getDay(k = dayKey()) {
    if (!S.days[k]) S.days[k] = { blocks: {}, timers: {}, newSeen: 0, chunks: 0 };
    const d = S.days[k];
    d.upd = d.upd || {};
    return d;
  }
  // A day field that syncs by "last change wins".
  function setField(k, field, val) { const d = getDay(k); d[field] = val; d.upd[field] = Date.now(); }
  function setBlock(id, on) {
    const d = getDay(); d.blocks[id] = on; d.bupd = Date.now(); (d.bat = d.bat || {})[id] = d.bupd;
    if (on && !isWeekend(new Date())) {
      const v = dayPlants()[STEPS.indexOf(id)];
      if (v && !S.garden[v.id]) { S.garden[v.id] = dayKey(); (S.gardenAt = S.gardenAt || {})[v.id] = Date.now(); toast(t("new_plant", { name: plantName(v) })); }
    }
  }
  const minsOf = (id, k = dayKey()) => ((S.days[k] && S.days[k].mins) || S.settings.mins)[id] ?? DEFAULT_MINS[id];
  const totalMins = (k) => STEPS.reduce((n, id) => n + minsOf(id, k), 0);
  function setMins(id, m) {
    const d = getDay(), cur = { ...(d.mins || S.settings.mins) };
    cur[id] = Math.max(5, Math.min(120, m));
    setField(dayKey(), "mins", cur);
  }

  // ---------- i18n ----------
  const T = () => window.I18N[S.lang] || window.I18N.en;
  function t(key, vars) {
    let s = T()[key] ?? window.I18N.en[key] ?? key;
    if (vars) for (const k in vars) s = s.replaceAll(`{${k}}`, vars[k]);
    return s;
  }
  const topicName = (tag) => T().topics[tag] || tag;
  const stepName = (id) => t("step_" + id);
  const tenseName = (tn) => T().tenses[tn];
  const plantName = (v) => (S.lang === "es" ? v.es : v.en);
  const fmtDate = (d, opts) => d.toLocaleDateString(S.lang === "es" ? "es-MX" : "en-US", opts);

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
  function schedule(c, g) {
    const now = Date.now();
    let { state, ivl, ease } = c;
    const learn = (mins) => ({ state: "learning", ivl, ease, due: now + mins * MIN });
    const review = (days) => { const d = Math.max(1, Math.round(days)); return { state: "review", ivl: d, ease, due: dueInDays(fuzz(d)) }; };
    if (state === "new" || state === "learning") {
      const relearning = c.lapses > 0 && ivl > 0;
      if (g === 1) return learn(1);
      if (g === 2) return learn(6);
      if (g === 3) return state === "new" ? learn(10) : review(relearning ? ivl : 1);
      return review(relearning ? Math.max(ivl + 1, 4) : 4);
    }
    if (g === 1) { ease = Math.max(1.3, ease - 0.2); ivl = Math.max(1, Math.round(ivl * 0.5)); return { ...learn(10), ivl, ease }; }
    if (g === 2) { ease = Math.max(1.3, ease - 0.15); return review(Math.max(ivl + 1, ivl * 1.2)); }
    if (g === 3) return review(Math.max(ivl + 1, ivl * ease));
    ease = ease + 0.15; return review(Math.max(ivl + 2, ivl * ease * 1.3));
  }
  function grade(c, g) {
    const day = getDay(); day.before = day.before || {};
    if (!day.before[c.id]) day.before[c.id] = { state: c.state, ivl: c.ivl, ease: c.ease, due: c.due, reps: c.reps, lapses: c.lapses };
    const r = plan && plan.id === c.id && plan.state === c.state && plan[g].state === "review" ? plan[g] : schedule(c, g); // exactly what the button promised
    const wasNew = c.state === "new", wasReview = c.state === "review";
    c.state = r.state; c.ivl = r.ivl; c.ease = r.ease;
    if (wasReview && g === 1) c.lapses++;
    c.due = r.due; c.reps++; c.updated = Date.now();
    if (wasNew) getDay().newSeen++;
    S.log.push({ t: Date.now(), id: c.id, g, rev: wasReview, nw: wasNew || undefined, ivl: c.state === "review" ? c.ivl : 0 });
    save();
  }
  function newQueue() {
    // Your own cards (from reading, struggles or added) come before the starter deck.
    return Object.values(S.cards).filter((c) => c.state === "new").sort((a, b) => (a.starter - b.starter) || (a.order - b.order));
  }
  function queueCounts() {
    const now = Date.now(), eod = endOfDay();
    const cards = Object.values(S.cards);
    const due = cards.filter((c) => (c.state === "review" && c.due <= eod) || (c.state === "learning" && c.due <= now + 20 * MIN)).length;
    const newLeft = Math.max(0, Math.min(newLimit() - (getDay().newSeen || 0), newQueue().length));
    return { due, new: newLeft };
  }
  function newLimit() { return NEW_PER_DAY + (getDay().extraNew || 0); }
  let sessionCount = 0;
  // Rude words stay in your cards, but never as the first card you see when you open Flashcards.
  const RUDE = /\b(ch[uú]pa(me|mela|la)?|ching|pend[eé]j|verga|culer|cul[oe]s?\b|cabr[oó]n|put[ao]s?\b|pinche|mam[oó]n|mamad|cog(er|e|es|iendo)\b|panocha|joto|mierda|carajo|jod(er|ido|ida)|pito\b|ojete|cagad)/i;
  const rude = (c) => RUDE.test(c.es || "") || RUDE.test(c.en || "");
  function nextCard(excludeId) {
    const now = Date.now(), eod = endOfDay();
    const cards = Object.values(S.cards).filter((c) => c.id !== excludeId);
    const learning = cards.filter((c) => c.state === "learning" && c.due <= now).sort((a, b) => a.due - b.due);
    const reviews = cards.filter((c) => c.state === "review" && c.due <= eod).sort((a, b) => a.due - b.due);
    const fresh = (getDay().newSeen || 0) < newLimit() ? newQueue().filter((c) => c.id !== excludeId) : [];
    // First card of this visit (nothing answered yet): the first one in line that isn't rude.
    if (!excludeId) { const clean = [...learning, ...reviews, ...fresh].find((c) => !rude(c)); if (clean) { sessionCount++; return clean; } }
    if (learning.length) return learning[0];
    sessionCount++;
    if (fresh.length && (!reviews.length || sessionCount % 4 === 0)) return fresh[0];
    if (reviews.length) return reviews[0];
    // Finished today's new cards with time still on the clock: bring in a few more fresh ones
    // instead of repeating the same cards.
    const d = getDay();
    if (!fresh.length && (!d.blocks.cards || d.cardsRound) && elapsedOf(timer("cards")) < blockDur("cards")) {
      const more = newQueue().filter((c) => c.id !== excludeId);
      if (more.length) { d.extraNew = (d.extraNew || 0) + MORE_NEW; save(); toast(t("more_cards", { n: Math.min(MORE_NEW, more.length) })); return more[0]; }
    }
    const soon = cards.filter((c) => c.state === "learning" && c.due <= now + 20 * MIN).sort((a, b) => a.due - b.due);
    if (soon.length) return soon[0];
    if (excludeId && S.cards[excludeId] && S.cards[excludeId].state === "learning" && S.cards[excludeId].due <= now + 20 * MIN) return S.cards[excludeId];
    if (practice) {
      // Extra practice: cards you've already met, the ones coming back soonest first (answers don't change their schedule).
      const met = cards.filter((c) => c.state !== "new").sort((a, b) => a.due - b.due);
      const pool = met.length ? met.slice(0, 30) : cards;
      return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    }
    return null;
  }

  // ---------- plants ----------
  function dayPlants(k = dayKey()) {
    const d = getDay(k), V = window.PLANT_VARIETIES;
    if (!d.plants || d.plants.length !== 4) {
      // New varieties first, always at least two that flower.
      const r = rng(hashStr(k)), mix = V.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      const order = [...mix.filter((v) => !S.garden[v.id]), ...mix.filter((v) => S.garden[v.id])];
      const pick = [], kinds = new Set();
      const take = (v) => { if (pick.length < 4 && !pick.includes(v) && !kinds.has(v.type)) { pick.push(v); kinds.add(v.type); } };
      order.filter((v) => v.flower).forEach((v) => { if (pick.filter((x) => x.flower).length < 2) take(v); });
      order.filter((v) => !v.flower).forEach((v) => { if (pick.filter((x) => !x.flower).length < 2) take(v); });
      order.forEach(take);
      const ord = pick.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      // Reading is the step where saved words open flowers, so it always gets a flowering plant.
      const BLOOMERS = ["bougainvillea", "violet"];
      if (!BLOOMERS.includes(ord[1].type)) {
        const fl = ord.findIndex((v) => BLOOMERS.includes(v.type));
        if (fl >= 0) [ord[1], ord[fl]] = [ord[fl], ord[1]];
        else ord[1] = order.find((v) => BLOOMERS.includes(v.type) && !ord.includes(v)) || ord[1];
      }
      d.plants = ord.map((v) => v.id);
    }
    return d.plants.map((id) => V.find((v) => v.id === id) || V[0]);
  }
  function growth(id, k = dayKey()) {
    const d = S.days[k]; if (!d) return 0;
    if (d.blocks[id]) return 1;
    const tm = d.timers[id]; if (!tm) return 0;
    return Math.min(1, elapsedOf(tm) / blockDur(id, k));
  }
  // The reading plant opens one flower per saved word.
  const bloomsFor = (step, k = dayKey()) => (step === "reading" ? (S.days[k] && S.days[k].chunks) || 0 : undefined);
  function varietySvg(v, g, blooms) { return blooms == null ? window.drawVariety(v, g) : window.drawPlant(v.type, v.pot, g, { ...v.opts, blooms }); }
  function plantSvg(step, k, g = growth(step, k)) { return varietySvg(dayPlants(k)[STEPS.indexOf(step)], g, bloomsFor(step, k)); }
  function updatePlants() {
    $$("[data-plant]").forEach((el) => {
      const id = el.dataset.plant, g = Math.max(growth(id), 0.1); // a small sprout before the timer starts
      const key = Math.round(g * 250) + "|" + bloomsFor(id);
      if (el.innerHTML && el.dataset.k === key) return;
      el.dataset.k = key; el.innerHTML = plantSvg(id, dayKey(), g);
    });
  }

  // ---------- timers ----------
  let tickHandle = null;
  function timer(id, k = dayKey()) {
    const d = getDay(k);
    if (!d.timers[id]) d.timers[id] = { elapsed: 0, since: null };
    return d.timers[id];
  }
  const blockDur = (id, k) => minsOf(id, k) * MIN;
  const elapsedOf = (tm) => tm.elapsed + (tm.since ? Date.now() - tm.since : 0);
  const remaining = (id) => blockDur(id) - elapsedOf(timer(id));
  // Every change to a timer is stamped (tm.at), so that when the phone and the computer sync,
  // the newest change wins. (Before, an old "still running" copy could come back from the other
  // device, finish again, and ring the bell and restart the break over and over.)
  function startTimer(id) {
    const now = Date.now();
    for (const b of STEPS) { const o = timer(b); if (o.since && b !== id) { o.elapsed = elapsedOf(o); o.since = null; o.at = now; } }
    const tm = timer(id); if (!tm.since) { tm.since = now; tm.at = now; }
    window.Sound.unlock(); window.Sound.start();
    if (S.settings.sound !== "off") window.Sound.setBg(S.settings.sound);
    save(); ensureTick();
  }
  function pauseTimer(id) { const tm = timer(id); tm.elapsed = Math.min(elapsedOf(tm), blockDur(id)); tm.since = null; tm.at = Date.now(); window.Sound.stopBg(); save(); }
  // You work on a step on its own page (flashcards: the Flashcards page; reading: the focus screen).
  // A cheat sheet counts as working too. Going anywhere else pauses the timer.
  function onWorkPage(id) {
    const r = route();
    if (r.page === "sheets") return true;
    if (id === "cards") return r.page === "review";
    if (r.page !== "today") return false;
    const idx = r.a ? Number(r.a) - 1 : STEPS.findIndex((s) => !getDay().blocks[s]);
    return STEPS[idx] === id;
  }
  // Steps whose timer starts by itself when you work on their page, and the one you're on now (null anywhere else).
  const AUTO = ["verbs", "focus"];
  let awayPaused = null; // the step that was paused because you left
  function workStep() {
    if (isWeekend(new Date())) return null;
    const r = route(), from = r.page === "sheets" ? /^#today(?:\/(\d))?/.exec(sheetFrom || "") : r.page === "today" ? [0, r.a] : null;
    if (!from) return null;
    const id = STEPS[from[1] ? Number(from[1]) - 1 : STEPS.findIndex((s) => !getDay().blocks[s])];
    return AUTO.includes(id) ? id : null;
  }
  // Shows a timer that started or paused by itself without redrawing the page, so typing isn't interrupted.
  function showTimer(id) {
    if (route().page !== "today" || workStep() !== id) return;
    const wk = $("#app .wk");
    if (wk) wk.outerHTML = workCard(id);
    else { const b = $('#app .controls [data-act="begin"], #app .controls [data-act="pause"]'); if (b) b.outerHTML = timer(id).since ? `<button class="cta pause" data-act="pause" data-id="${id}">${ICON.pauseIc}${t("pause")}</button>` : `<button class="cta" data-act="begin" data-id="${id}">${ICON.playIc}${t("resume")}</button>`; }
    updateLive();
  }
  function runningStep() { return STEPS.find((b) => timer(b).since) || null; }
  let lastRing = { id: null, t: 0 }, moreDone = false;
  function checkTimers(silent) {
    let finished = null, changedAny = false;
    for (const b of STEPS) {
      const tm = timer(b);
      if (tm.since && elapsedOf(tm) >= blockDur(b)) {
        const more = b === "cards" && getDay().cardsRound;
        const already = !!getDay().blocks[b] && !more; changedAny = true;
        if (more) setField(dayKey(), "cardsRound", false);
        tm.elapsed = blockDur(b); tm.since = null; tm.at = Date.now();
        // A step that was already finished (or just rang) is tidied up quietly.
        if (!already && !(lastRing.id === b && Date.now() - lastRing.t < 5 * MIN)) finished = b;
        // Reading also needs five saved words; the step waits until they're in.
        if (more) moreDone = true;
        if (b !== "reading" || getDay().chunks >= MIN_WORDS) setBlock(b, true);
      }
    }
    if (changedAny) save();
    if (finished && !silent) {
      lastRing = { id: finished, t: Date.now() };
      window.Sound.stopBg(); window.Sound.alarmStart(() => renderOverlays(), getDay().blocks[finished] ? (allDone() ? "big" : true) : false); onFinished(finished);
    }
    return finished;
  }
  function ensureTick() {
    if (tickHandle) return;
    tickHandle = setInterval(tick, 1000);
  }
  // Flashcards: the timer only runs while you're working the cards. It pauses when you leave the screen
  // (another app or tab, phone locked) and after 2 minutes without turning or grading a card.
  const CARD_IDLE = 2 * MIN;
  let cardAct = Date.now();
  const cardActive = () => { cardAct = Date.now(); };
  function pauseCardsIfIdle() {
    const tm = timer("cards");
    if (tm.since && Date.now() - cardAct > CARD_IDLE) {
      pauseTimer("cards");
      tm.elapsed = Math.max(0, tm.elapsed - Math.max(0, Date.now() - cardAct - CARD_IDLE)); save(); // count only up to the 2-minute mark
      toast(t("cards_idle_paused")); render();
    }
  }
  function tick() {
    pauseCardsIfIdle();
    const fin = checkTimers(false);
    if (fin) render(); else updateLive();
    if (!runningStep() && !(breakState && !breakState.over) && !roundState) { clearInterval(tickHandle); tickHandle = null; }
  }
  function updateLive() {
    $$("[data-timer]").forEach((el) => { el.textContent = fmtTime(remaining(el.dataset.timer)); });
    $$("[data-round]").forEach((el) => { el.textContent = roundState ? fmtTime(roundState.len - (Date.now() - roundState.since)) : ""; });
    if (roundState && Date.now() - roundState.since >= roundState.len) {
      const d = getDay(), done = [...(d.rounds || [])]; done.push(roundState.n); setField(dayKey(), "rounds", done);
      roundState = null; window.Sound.end(); save(); render();
    }
    if (breakState && !breakState.over) {
      const left = breakState.until - Date.now();
      const el = $("[data-break]"); if (el) el.textContent = fmtTime(left);
      // The break screen stays up when time's up, so you choose when to start the next step.
      if (left <= 0) { breakState.over = true; if (!window.Sound.ringing) window.Sound.tick(); renderOverlays(); }
    }
    updatePlants();
  }

  // ---------- focus mode, breaks ----------
  let focusOn = false, breakState = null, roundState = null, showTask = false;
  function onFinished(id) {
    focusOn = false; showTask = false;
    if (id === "cards" && moreDone) { moreDone = false; toast(t("cards_more_done", { n: minsOf("cards") })); render(); return; }
    if (isWeekend(new Date())) { toast(t("weekend_time_up")); render(); return; }
    const next = STEPS.find((s) => !getDay().blocks[s]);
    if (id === "reading" && !getDay().blocks.reading) { toast(t("reading_need_more", { n: MIN_WORDS - getDay().chunks })); return; }
    if (!next) { celebrate(); return; }
    if (next) { breakState = { until: Date.now() + BREAK_MS, after: id, next, idea: Math.floor(Math.random() * 1000) }; ensureTick(); }
    if (route().page !== "today" && route().page !== "review") location.hash = "#today";
  }
  // A step whose timer ran all the way (and, for reading, with five saved words) counts as done, even if another
  // device that was left open with older info saved over the check mark. A step you undid on purpose stays undone.
  function healBlocks() {
    if (isWeekend(new Date())) return false;
    const d = getDay(); let fixed = false;
    for (const s of STEPS) {
      if (d.blocks[s] !== undefined) continue;
      const tm = (d.timers || {})[s];
      if (!tm || tm.since || elapsedOf(tm) < blockDur(s)) continue;
      if (s === "reading" && (d.chunks || 0) < MIN_WORDS) continue;
      d.blocks[s] = true; d.bupd = Date.now(); (d.bat = d.bat || {})[s] = d.bupd; fixed = true;
    }
    return fixed;
  }
  const allDone = () => !isWeekend(new Date()) && STEPS.every((s) => getDay().blocks[s]);
  // A step finished some other way than its timer running out (reading's 5th word saved after the time was up,
  // or "Mark done"): the same "you did it" sound, then the break and the next step, like any other step.
  function finishLive(id) {
    closeModal(); window.Sound.alarmStop(); window.Sound.yay(undefined, allDone());
    onFinished(id); render();
    if (breakState) ensureTick();
  }
  // ---------- all four steps done: a celebration with today's plants (once a day) ----------
  let partyOn = false;
  function celebrate() {
    const d = getDay(); if (d.party || !allDone()) return;
    setField(dayKey(), "party", Date.now()); save();
    partyOn = true; breakState = null; focusOn = false;
    $("#toast").classList.remove("show"); // the new plants are on the celebration screen
    renderParty();
  }
  function renderParty() {
    const el = $("#party"); if (!el) return;
    el.classList.toggle("on", partyOn); if (partyOn) document.body.classList.add("locked");
    if (!partyOn) { el.innerHTML = ""; return; }
    const name = (S.settings.name || "").trim(), mins = Math.round(studyMs(dayKey()) / MIN), { cur } = streaks();
    const cols = ["var(--rosa)", "var(--gold)", "var(--jade)", "var(--blue)", "var(--terra)", "#fff"];
    const bits = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${cols[i % cols.length]};animation-delay:${((i * 0.27) % 2.4).toFixed(2)}s;animation-duration:${(2.6 + (i % 5) * 0.35).toFixed(2)}s;--r:${(i * 47) % 360}deg"></i>`).join("");
    el.innerHTML = `<div class="confetti" aria-hidden="true">${bits}</div>
      <div class="party-in">
        <p class="eyebrow">${t("party_eyebrow")}</p>
        <h1>${esc(name ? t("party_title_n", { name }) : t("party_title"))}</h1>
        <p class="party-en">${t("party_sub")}</p>
        <p class="lede">${t(cur === 1 ? "party_body1" : "party_body", { n: mins, s: cur })}</p>
        <h3>${t("party_plants")}</h3>
        <div class="party-plants">${dayPlants().map((v, i) => `<figure style="animation-delay:${0.3 + i * 0.18}s"><div class="pp">${varietySvg(v, 1, bloomsFor(STEPS[i]))}</div><figcaption>${esc(plantName(v))}${S.garden[v.id] === dayKey() ? `<small>${t("party_new")}</small>` : ""}</figcaption></figure>`).join("")}</div>
        <div class="controls"><a class="cta" href="#patio" data-act="party-close">${t("party_patio")}</a><button class="ghostbtn" data-act="party-close">${t("party_done")}</button></div>
      </div>`;
  }
  function beginStep(id) {
    breakState = null; window.Sound.alarmStop();
    if (id === "cards") { startTimer("cards"); location.hash = "#review"; return; }
    // Open that step's own page under the focus screen, so "Exit focus" lands there.
    const own = "#today/" + (STEPS.indexOf(id) + 1);
    if (location.hash !== own) location.hash = own;
    startTimer(id); focusOn = id === "reading";
    render();
  }

  // ---------- habit tracking ----------
  function dayStatus(k) {
    const d = fromKey(k);
    if (isWeekend(d)) return "off";
    const rec = S.days[k];
    if (rec && STEPS.every((b) => rec.blocks[b])) return "full";
    if (rec && rec.blocks.cards) return "cards";
    if (k === dayKey()) return "today";
    if (k > dayKey()) return "future";
    if (k < S.created) return "before";
    return "missed";
  }
  function streaks() {
    let cur = 0, best = 0;
    const d = fromKey(S.created), today = dayKey();
    while (dayKey(d) <= today) {
      const st = dayStatus(dayKey(d));
      if (st === "full" || st === "cards") { cur++; best = Math.max(best, cur); }
      else if (st === "missed") cur = 0;
      d.setDate(d.getDate() + 1);
    }
    return { cur, best };
  }
  function weekDays(base = new Date()) {
    const mon = new Date(base); mon.setDate(base.getDate() - ((base.getDay() + 6) % 7));
    if (isWeekend(base) && base.getDay() === 6) mon.setDate(mon.getDate() + 7); // Saturday: show next week
    if (base.getDay() === 0) mon.setDate(base.getDate() + 1);
    return [0, 1, 2, 3, 4].map((i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
  }

  // ---------- study time: timers (even unfinished), extra flashcards, and time you log ----------
  function mondayOf(d = new Date()) { const m = new Date(d); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; }
  function studyMs(k) {
    const d = S.days[k]; if (!d) return 0;
    const timers = STEPS.reduce((n, s) => { const tm = (d.timers || {})[s]; return n + (tm ? Math.min(elapsedOf(tm), minsOf(s, k) * MIN) : 0); }, 0);
    return timers + (d.extraMs || 0) + (d.testMs || 0) + (d.logs || []).reduce((n, l) => n + (l.mins || 0) * MIN, 0);
  }
  function studyBetween(from, to) {
    let ms = 0;
    for (const k of Object.keys(S.days)) { const t0 = fromKey(k).getTime(); if (t0 >= from && t0 < to) ms += studyMs(k); }
    return ms;
  }
  const fmtHM = (ms) => { const m = Math.round(ms / MIN); return m >= 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)} m` : `${m} min`; };
  const LOG_KINDS = ["reading", "cards", "talking", "listening", "writing", "other"];
  function openLog() {
    const logs = getDay().logs || [];
    openModal(`<h3>${t("log_title")}</h3><p class="sub">${t("log_help")}</p>
      <form class="stack" data-form="log">
        <div class="pills">${LOG_KINDS.map((k, i) => `<label class="pill"><input type="radio" name="what" value="${k}" ${i ? "" : "checked"} hidden>${t("lk_" + k)}</label>`).join("")}</div>
        <label>${t("log_mins")}<input name="mins" type="number" min="1" max="600" value="15" inputmode="numeric" required></label>
        <div><button class="cta">${t("log_add")}</button></div></form>
      ${logs.length ? `<div class="loglist"><small>${t("logged_today")}</small>${logs.map((l) => `<div class="row"><span>${t("lk_" + l.what)} · ${l.mins} min</span><a data-act="unlog" data-id="${l.id}">${t("log_remove")}</a></div>`).join("")}</div>` : ""}`);
  }
  // The four boxes at the top of Home and Progress.
  function statTiles() {
    const now = new Date(), { cur } = streaks(), V = window.PLANT_VARIETIES;
    const mon = mondayOf(now).getTime(), weekMs = studyBetween(mon, mon + 7 * DAY);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const savedMonth = Object.values(S.cards).filter((c) => !c.starter && c.created >= monthStart).length;
    const week = weekDays(now).map(dayKey);
    return `<div class="tiles">
      <div class="tile" style="--c:var(--blue)"><b>${fmtHM(weekMs)}</b><span>${t("t_time")}</span><a class="tlink" data-act="log-time">${t("log_time")}</a></div>
      <a class="tile" href="#progress" style="--c:var(--terra)"><b>${cur}</b><span>${t("t_streak")}</span><div class="weekrow">${week.map((k) => { const st = dayStatus(k); return `<i class="${st === "full" ? "on" : st === "cards" ? "part" : ""}"></i>`; }).join("")}</div></a>
      <a class="tile" href="#cards" style="--c:var(--rosa)"><b>${savedMonth}</b><span>${t("t_words", { month: esc(T().months[now.getMonth()]) })}</span></a>
      <a class="tile" href="#patio" style="--c:var(--jade)"><b>${Object.keys(S.garden).length}<small> / ${V.length}</small></b><span>${t("t_plants")}</span></a>
    </div>`;
  }

  // ---------- the focus block of each weekday ----------
  function weekNumber(d = new Date()) {
    const start = mondayOf(fromKey(S.created));
    return Math.max(0, Math.round((mondayOf(d).getTime() - start.getTime()) / (7 * DAY)));
  }
  // The grammar plan (js/plan.js). It starts on its first Monday, or on yours if you joined later.
  const PLAN = window.PLAN;
  const addWeeks = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + 7 * n); return x; };
  const planStart = () => new Date(Math.max(fromKey(PLAN.start).getTime(), mondayOf(fromKey(S.created)).getTime()));
  // A review week switches to a topic you missed on La Brújula (two or more misses, and more than the planned one).
  // Only tests finished before that Monday count, so the topic never changes in the middle of a week.
  function reviewTopic(planned, monday, used) {
    const miss = {};
    for (const w of window.LevelTest.missedBefore(monday.getTime())) { const id = PLAN.fromTest[w.topic]; if (id) miss[id] = (miss[id] || 0) + w.n; }
    const best = Object.entries(miss).filter(([id, n]) => n >= 2 && id !== planned && !used.has(id)).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > (miss[planned] || 0) ? best[0] : planned;
  }
  function planWeek(d = new Date()) {
    const monday = mondayOf(d), start = planStart(), n = Math.round((monday.getTime() - start.getTime()) / (7 * DAY));
    if (n < 0) return { n, monday, id: PLAN.before[weekNumber(d) % PLAN.before.length] };
    const at = n % PLAN.weeks.length, w = PLAN.weeks[at];
    if (!w.review) return { n, monday, id: w };
    const used = new Set(); let id = w.review;
    for (let i = 0; i <= at; i++) { const r = PLAN.weeks[i].review; if (!r) continue; id = reviewTopic(r, addWeeks(monday, i - at), used); if (id !== r) used.add(id); }
    return { n, monday, id, review: true, missed: id !== w.review };
  }
  // Two topics from before, to mix in: last week's and one from about a month ago (or the nearest there is).
  function olderTopics(d = new Date()) {
    const now = planWeek(d), first = mondayOf(fromKey(S.created)).getTime(), out = [];
    for (const back of [1, 4, 3, 2, 5, 6]) {
      const m = addWeeks(now.monday, -back); if (m.getTime() < first) continue;
      const id = planWeek(m).id; if (id !== now.id && !out.includes(id)) out.push(id);
      if (out.length === 2) break;
    }
    return out;
  }
  const topicEs = (id) => PLAN.topics[id].es;
  const shortEs = (id) => topicEs(id).replace(/\s*\([^)]*\)/g, "");
  function focusInfo(dow, d = new Date()) {
    const wk = weekNumber(d), C = window.CONTENT, pw = planWeek(d), old = olderTopics(d).map((id) => `<b>${esc(shortEs(id))}</b>`);
    const prompt = dow === 2 ? C.stories[(wk + (d.getMonth() * 3)) % C.stories.length] : C.writing[wk % C.writing.length];
    const why = pw.review && (dow === 1 || dow === 4) ? ` ${t(pw.missed ? "review_missed" : "review_week")}` : "";
    const key = dow === 1 && !old.length ? "focus_desc_1_new" : "focus_desc_" + dow;
    // Tuesday has no "By hand" note: writing the story is the by-hand part.
    return { dow, title: t("focus_" + dow), desc: t(key, { topic: esc(topicEs(pw.id)), prompt: esc(prompt), old: old.join(` ${t("and")} `) }) + why, paper: dow === 2 ? "" : t("focus_paper_" + dow), sheet: (dow === 1 || dow === 4) ? pw.id : dow === 2 ? "connectors" : null };
  }
  const todaysFocusDow = (k = dayKey()) => (S.days[k] && S.days[k].focusDay) || fromKey(k).getDay();

  // ---------- verbs ----------
  function verbHistory(inf, beforeKey = dayKey()) {
    const days = Object.keys(S.days).filter((k) => k < beforeKey && (S.days[k].verbs || []).some((v) => norm(v) === norm(inf))).sort();
    const struggles = S.struggles.filter((s) => s.inf === inf && s.t < fromKey(beforeKey).getTime());
    return { times: days.length, last: days[days.length - 1], struggles };
  }
  function pickVerbs() {
    const r = rng(Date.now() % 100000), today = dayKey(), list = window.VERBS.list;
    const recent = new Set(Object.keys(S.days).filter((k) => k < today && k >= dayKey(new Date(Date.now() - 3 * DAY))).flatMap((k) => S.days[k].verbs || []).map(norm));
    const scored = list.filter((v) => !recent.has(norm(v.inf))).map((v) => {
      const h = verbHistory(v.inf); const recentStruggle = h.struggles.filter((s) => s.t > Date.now() - 30 * DAY).length;
      return [recentStruggle * 3 + (h.times ? 0 : 2) + (h.last ? Math.min(2, (Date.now() - fromKey(h.last)) / (14 * DAY)) : 0) + r() * 2.5, v.inf];
    }).sort((a, b) => b[0] - a[0]);
    return scored.slice(0, 5).map((x) => x[1]);
  }

  // ---------- struggles → flashcards ----------
  function addStruggle(text, meaning) {
    text = String(text || "").trim(); if (!text) return { ok: false };
    const chosen = (getDay().verbs || []).map(norm);
    const hits = window.VERBS.lookup(text);
    const hit = hits.find((h) => chosen.includes(norm(h.inf))) || hits[0];
    if (hit) {
      const en = `${hit.inf} · ${window.VERBS.PERSONS[hit.person]} · ${tenseName(hit.tense)}`;
      const res = addCard({ en, es: hit.form, ex: "", tag: "verbos" });
      S.struggles.push({ t: Date.now(), kind: "verb", inf: hit.inf, tense: hit.tense, person: hit.person, form: hit.form });
      save();
      return { ok: true, msg: t("struggle_verb", { form: esc(hit.form), inf: esc(hit.inf), tense: esc(tenseName(hit.tense)), person: esc(window.VERBS.PERSONS[hit.person]) }) + (res === "exists" ? " " + t("already_card") : " " + t("made_card")) };
    }
    if (!meaning) return { ok: false, needMeaning: true };
    const res = addCard({ en: meaning, es: text, ex: "", tag: "mine" });
    S.struggles.push({ t: Date.now(), kind: "word", text, en: meaning });
    save();
    return { ok: true, msg: res === "exists" ? t("already_card") : t("made_card") };
  }
  function struggleBox() {
    const today = S.struggles.filter((s) => s.t >= startOfDay());
    return `<div class="struggle">
      <label class="lbl">${t("struggle_label")}</label>
      <form class="inline" data-form="struggle"><input name="text" placeholder="${t("struggle_ph")}" autocomplete="off" required>
        <input name="meaning" placeholder="${t("struggle_meaning")}" autocomplete="off" hidden><button class="btn">${t("add")}</button></form>
      <p class="hint" data-struggle-msg>${t("struggle_hint")}</p>
      ${today.length ? `<div class="chips">${today.map((s) => `<span class="chip">${esc(s.form || s.text)}${s.inf ? `<em>${esc(s.inf)}</em>` : ""}</span>`).join("")}</div>` : ""}
    </div>`;
  }

  // ---------- cards ----------
  const hasCard = (es) => Object.values(S.cards).some((c) => cardKey(c.es) === cardKey(es));
  // ----- "This looks like a card you have" -----
  // Asks before a near repeat becomes a new card. go(card) carries on: with the card you chose, or null for a new one.
  let simAsk = null;
  function checkSimilar({ en, es, ex }, box, go) {
    if (hasCard(es)) return go(null); // an exact repeat never makes a second card
    const found = window.Repeats.find(Object.values(S.cards), { en, es }); if (!found.length) return go(null);
    simAsk = { es: String(es).trim(), ex: String(ex || "").trim(), found, go };
    const html = `<div class="sim"><h3>${t("sim_h")}</h3><p class="sub">${t("sim_new", { w: esc(simAsk.es) })}${en ? ` · ${esc(en)}` : ""}</p>
      ${found.map((f, i) => `<div class="sim-c"><div><b>${esc(f.c.es)}</b><span>${esc(f.c.en)}</span><small>${t("sim_" + f.kind)}</small></div><button type="button" class="btn" data-act="sim-use" data-i="${i}">${t(f.kind === "meaning" ? "sim_join" : "sim_use")}</button></div>`).join("")}
      <button type="button" class="ghostbtn" data-act="sim-new">${t("sim_own")}</button><p class="hint">${t("sim_help")}</p></div>`;
    if (box) box.innerHTML = html; else openModal(html);
    const h = $(".sim"); if (h) h.scrollIntoView({ block: "nearest" });
  }
  function simChoose(i) {
    const a = simAsk; if (!a) return; simAsk = null;
    const f = i == null ? null : a.found[i], c = f && S.cards[f.c.id];
    if (c) {
      if (f.kind === "meaning") c.note = [c.note, `Same idea: ${a.es}.`].filter(Boolean).join(" ");
      if (a.ex && !c.examples.some((x) => norm(x) === norm(a.ex))) c.examples.push(a.ex);
      c.updated = c.starter && (c.updated || 0) < 1e6 ? (c.updated || 0) + 1 : Date.now(); save(); // a starter card not studied yet: see touch() in js/tidy.js
    }
    a.go(c || null);
  }
  // A correction from Claude becomes a flashcard: front = the English meaning, back = the right Spanish,
  // with what you said and why underneath.
  function addFixCard({ en, es, note, from }) {
    const res = addCard({ en, es, tag: "fixes" });
    if (res === "ok") {
      const c = Object.values(S.cards).find((x) => cardKey(x.es) === cardKey(es));
      if (c) { c.note = note; c.from = from; c.updated = Date.now(); save(); }
    }
    return res;
  }
  // Cards without an example sentence get one from Claude (the "lookup" function), a few at a time,
  // in the background. Each card is asked about once; if something goes wrong it tries again a day later.
  let filling = false, fillTimer = null;
  const needsExample = (c) => !c.starter && !(c.examples || []).length && !c.exSkip && !(c.exTry && Date.now() - c.exTry < DAY);
  function scheduleExamples(ms = 3000) { clearTimeout(fillTimer); fillTimer = setTimeout(fillExamples, ms); }
  async function fillExamples() {
    if (filling || !window.EstudioSync || !window.EstudioSync.lookup) return;
    filling = true;
    try {
      const todo = Object.values(S.cards).filter(needsExample).sort((a, b) => b.created - a.created).slice(0, 40);
      for (const c0 of todo) {
        const es = String(c0.es || "").trim();
        if (!es || es.length > 120) { c0.exSkip = true; c0.updated = Date.now(); save(); continue; }
        const res = await window.EstudioSync.lookup(es);
        if (res.status === "offline" || res.status === "signin" || res.code === "not_allowed") break; // not signed in or no connection: try another time
        const c = S.cards[c0.id]; if (!c || (c.examples || []).length) continue;
        const ex = res.status === "ok" && res.data && String(res.data.example_es || "").trim();
        if (ex) { c.examples = [ex]; if (res.data.example_en) c.exen = String(res.data.example_en); delete c.exTry; }
        else c.exTry = Date.now();
        c.updated = Date.now(); save();
        if (current && current.id === c.id && !shownExample && ex) { shownExample = ex; if (route().page === "review") render(); }
        await new Promise((r) => setTimeout(r, 800));
      }
    } finally { filling = false; }
  }
  function addCard({ en, es, ex, tag }) {
    en = String(en || "").trim(); es = String(es || "").trim(); ex = String(ex || "").trim();
    if (!en || !es) return "need_fields";
    const dup = Object.values(S.cards).find((c) => cardKey(c.es) === cardKey(es));
    if (dup) {
      if (ex && !dup.examples.some((e) => norm(e) === norm(ex))) { dup.examples.push(ex); dup.updated = Date.now(); save(); return "merged"; }
      return "exists";
    }
    const c = newCard({ en, es, ex, tag: tag || "mine" });
    S.cards[c.id] = c; save();
    if (!ex) scheduleExamples();
    return "ok";
  }

  // =====================================================================
  // rendering
  // =====================================================================
  const app = () => $("#app");
  // Redrawing a page with exactly what's already on screen does nothing: no flicker, the welcome page's
  // opening animation doesn't replay, and anything half-typed stays put. (Signing in and syncing when the
  // site opens used to redraw the page two or three times.)
  (function steadyApp() {
    const el = $("#app"), d = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"), tpl = document.createElement("template");
    Object.defineProperty(el, "innerHTML", {
      configurable: true, get() { return d.get.call(this); },
      set(v) { tpl.innerHTML = v; if (tpl.innerHTML === d.get.call(this)) return; d.set.call(this, v); },
    });
  })();
  // While a timer is running, keep the phone's screen from locking, so the timer keeps going and can ring.
  let wakeLock = null;
  async function keepAwake() {
    const want = !document.hidden && !!(runningStep() || breakState || roundState);
    try {
      if (want && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); }
      else if (!want && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
    } catch (e) { wakeLock = null; }
  }
  function route() {
    const [page, a, b] = (location.hash.replace("#", "") || "welcome").split("/");
    return { page: page === "garden" ? "patio" : page || "welcome", a, b };
  }
  // One light and one dark look. Auto: light by day, dark from 7 pm to 7 am. Older saved picks
  // (morning / afternoon / evening) are read as light / light / dark.
  const THEMES = ["auto", "light", "dark"];
  function themePick() {
    const p = S.settings.theme || "auto";
    return p === "evening" ? "dark" : p === "morning" || p === "afternoon" ? "light" : THEMES.includes(p) ? p : "auto";
  }
  function themeNow() {
    const pick = themePick(), h = new Date().getHours();
    return pick !== "auto" ? pick : h < 7 || h >= 19 ? "dark" : "light";
  }
  function setTheme() {
    const night = themeNow() === "dark";
    document.body.classList.toggle("night", night); document.body.classList.toggle("day", !night);
    document.body.classList.remove("afternoon");
    const m = $('meta[name="theme-color"]'); if (m) m.content = night ? "#142b36" : "#fff8ec";
  }
  function render() {
    keepAwake();
    if (window.resetPlantIds) window.resetPlantIds();
    document.documentElement.lang = S.lang;
    const nv = $(".nav"); if (nv) document.documentElement.style.setProperty("--navh", nv.offsetHeight + "px");
    setTheme();
    const r = route();
    const nav = { home: "nav_home", today: "nav_today", practice: "nav_practice", review: "nav_review", sheets: "nav_sheets", progress: "nav_progress", diario: "nav_diario", patio: "nav_patio" };
    document.body.classList.toggle("on-welcome", r.page === "welcome");
    $$("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    const page0 = r.page === "cards" ? "review" : r.page === "mistakes" ? "mistakes" : r.page === "week" ? "today" : r.page;
    const mn = $("#mnav");
    mn.innerHTML = [["welcome", "nav_welcome"], ...Object.entries(nav), ["mistakes", ""], ["settings", "nav_settings"]].map(([r, k]) => `<a href="#${r}" class="${r === page0 ? "on" : ""}">${k ? t(k) : window.Mistakes.title()}</a>`).join("") + `<a class="mnav-qa" data-act="quick-add">+ ${t("quick_add")}</a>`;
    $$(".nav a.tab").forEach((a) => { a.textContent = t(nav[a.dataset.r]); a.classList.toggle("on", a.dataset.r === r.page || (r.page === "cards" && a.dataset.r === "review") || (r.page === "week" && a.dataset.r === "today") || (r.page === "mistakes" && a.dataset.r === "progress")); });
    const { cur } = streaks();
    $("#streak").textContent = cur ? t("streak_pill", { n: cur }) : "";
    $("#lang").textContent = t("lang_toggle");
    if (r.page === "review") renderReview();
    else if (r.page === "settings") renderSettings();
    else if (r.page === "mistakes") window.Mistakes.renderPage(app(), `<div class="pageback"><a class="iconbtn" href="#progress" aria-label="${t("back_plain")}" title="${t("back_plain")}">${ICON.back}</a></div>`);
    else if (r.page === "cards") renderCards();
    else if (r.page === "sheets") renderSheets(r.a, r.b);
    else if (r.page === "progress") renderProgress(r.a);
    else if (r.page === "patio") renderGarden();
    else if (r.page === "week") renderWeek();
    else if (r.page === "practice") renderPractice(r.a);
    else if (r.page === "test") window.LevelTest.render(app(), r.a, r.b);
    else if (r.page === "diario") window.Coach.renderDiario(app());
    else if (r.page === "home") renderHome();
    else if (r.page === "welcome") renderWelcome();
    else renderToday(r.a);
    window.Sound.setMuted(!!S.settings.mute);
    // Finished all four on another device (or before this page was open): celebrate once when you come to Home or Today.
    if ((r.page === "home" || r.page === "today") && !partyOn && allDone() && !getDay().party) setTimeout(celebrate, 300);
    renderOverlays();
    updatePlants();
    if (runningStep() || (breakState && !breakState.over) || roundState) ensureTick();
    setTimeout(askAccount, 400);
  }

  // ----- Today -----
  function renderToday(sel) {
    const now = new Date(), day = getDay();
    const dateTxt = fmtDate(now, { weekday: "long", month: "long", day: "numeric" });
    if (isWeekend(now)) {
      app().innerHTML = `<section class="page center">
        <div class="eyebrow">${esc(dateTxt)}</div><h1>${t("weekend_title")}</h1><p class="lede">${t("weekend_body")}</p>
        <div class="controls"><a class="cta" href="#practice">${t("practice_btn")}</a><a class="ghostbtn" href="#week">${t("see_week")}</a></div></section>`;
      return;
    }
    const plants = dayPlants();
    const allDone = STEPS.every((s) => day.blocks[s]);
    const first = STEPS.findIndex((s) => !day.blocks[s]);
    let idx = sel ? Math.max(0, Math.min(3, Number(sel) - 1)) : first;
    const stepsRow = `<div class="steps">${STEPS.map((s, i) => {
      const done = day.blocks[s], cls = done ? "done" : i === idx ? "now" : "";
      const label = s === "focus" ? focusInfo(todaysFocusDow()).title : stepName(s);
      return `<a class="step s${i + 1} ${cls}${i === idx && done ? " sel" : ""}" href="#today/${i + 1}"><small><span>${i + 1} · ${minsOf(s)} ${t("min")}</span>${done ? `<span class="chk">✓</span>` : i === first && !sel ? `<span class="nowtag">${t("now")}</span>` : ""}</small><b>${esc(label)}</b></a>`;
    }).join("")}</div>
      <div class="today-meta"><a data-act="times"><b>${t("minutes_today", { n: totalMins() })}</b> · ${t("change")}</a> · <a href="#week">${t("see_week")}</a></div>`;


    if (idx < 0 && allDone) {
      // end of the day: recall, then done
      if (!day.recallDone) {
        const saved = todaysWords();
        app().innerHTML = `<section class="page center">
          <div class="eyebrow">${esc(dateTxt)}</div><h1>${t("recall_title")} <span class="dim">${t("recall_title2")}</span></h1>
          <p class="lede">${t("recall_lede")}</p>
          <form class="recall" data-form="recall"><textarea name="recall" rows="6" placeholder="${t("recall_ph")}">${esc(day.recall || "")}</textarea>
          <div class="controls"><button class="cta">${t("recall_check")}</button></div></form>
          <p class="hint">${t("recall_count", { n: saved.length })}</p>
          ${stepsRow}</section>`;
        return;
      }
      app().innerHTML = `<section class="page center">
        <div class="eyebrow">${esc(dateTxt)}</div><h1>${t("done_title")} <span class="dim">${t("done_title2")}</span></h1>
        <p class="lede">${t("done_lede")}</p>
        <div class="mini-shelf">${plants.map((v, i) => `<div><div class="pot">${window.drawVariety(v, 1)}</div><small>${esc(plantName(v))}</small></div>`).join("")}</div>
        ${recallReview()}
        <div class="controls"><a class="cta" href="#garden">${t("see_garden")}</a><a class="ghostbtn" href="#progress">${t("see_progress")}</a></div>
        ${stepsRow}</section>`;
      return;
    }
    if (idx < 0) idx = 0;
    const id = STEPS[idx], tm = timer(id), el = elapsedOf(tm), done = !!day.blocks[id];
    const running = !!tm.since, fi = focusInfo(todaysFocusDow());
    const heading = id === "focus" ? fi.title : stepName(id);
    const lede = id === "focus" ? t("lede_focus") : t("lede_" + id);
    let cta;
    if (done) {
      const nxt = STEPS.findIndex((s) => !day.blocks[s]);
      cta = nxt >= 0 ? `<a class="cta" href="#today/${nxt + 1}">${t("next_step", { name: esc(nxt === 3 ? fi.title : stepName(STEPS[nxt])) })} →</a>` : `<a class="cta" href="#today">${t("finish_day")} →</a>`;
    } else if (running) cta = id === "cards" ? `<a class="cta" href="#review">${t("back_cards")}</a>` : `<button class="cta pause" data-act="pause" data-id="${id}">${ICON.pauseIc}${t("pause")}</button>`;
    else if (el >= blockDur(id)) cta = id === "reading" ? `<button class="cta" data-act="save-word">+ ${t("save_word")}</button>` : `<button class="cta" data-act="done" data-id="${id}">${t("mark_done")}</button>`;
    else cta = `<button class="cta" data-act="begin" data-id="${id}">${id === "cards" ? t("start_cards") : el > 0 ? `${ICON.playIc}${t("resume")}` : id === "reading" ? t("start_focus") : t("start_timer")}</button>`;
    const paused = !done && !running && el > 0 && el < blockDur(id);
    const working = (id === "verbs" || id === "focus") && !done && el > 0;
    if (working) {
      app().innerHTML = `<section class="page center today working">
        <div class="eyebrow">${esc(dateTxt)}</div>
        <h1>${t("step_n", { n: idx + 1 })} <span class="h-${id}">${esc(heading)}.</span></h1>
        ${workCard(id)}
        <div class="panel">${stepPanel(id, fi)}</div>
        ${stepsRow}
      </section>`;
      return;
    }

    app().innerHTML = `<section class="page center today">
      <div class="eyebrow">${esc(dateTxt)}</div>
      <h1>${t("step_n", { n: idx + 1 })} <span class="h-${id}">${esc(heading)}.</span></h1>
      <p class="lede">${lede}</p>
      <div class="stage" data-plant="${id}" title="${esc(plantName(plants[idx]))}"></div>
      <div class="timer" ${done ? "" : `data-timer="${id}"`}>${done ? "✓" : fmtTime(blockDur(id) - el)}</div>
      <div class="of ${paused ? "paused" : ""}">${done ? esc(t("grew", { name: plantName(plants[idx]) })) : paused ? t("paused") : t("of_minutes", { n: minsOf(id) })}</div>
      <div class="controls">${done || el > 0 ? "" : `<button class="round" data-act="minus" data-id="${id}" aria-label="${t("less_time")}">−5</button>`}${cta}${done ? "" : `<button class="round" data-act="plus" data-id="${id}" aria-label="${t("more_time")}">+5</button>`}</div>
      ${done ? "" : `<div class="today-mute">${muteBtn("small")}</div>`}
      ${done ? `<p class="hint"><a data-act="undo" data-id="${id}">${t("undo")}</a></p>` : running && id === "reading" ? `<p class="hint"><a data-act="enter-focus">${t("back_focus")}</a></p>` : ""}
      <div class="panel">${stepPanel(id, fi)}</div>
      ${stepsRow}
    </section>`;
  }
  function todaysWords() {
    const s0 = startOfDay(), ids = new Set(getDay().words || []);
    return Object.values(S.cards).filter((c) => ids.has(c.id) || (!c.starter && c.created >= s0));
  }
  function recallReview() {
    const d = getDay(), words = todaysWords();
    if (!words.length) return d.recall ? `<div class="card recall-out"><h3>${t("you_wrote")}</h3><p class="pre">${esc(d.recall)}</p></div>` : "";
    const typed = norm(d.recall || "");
    return `<div class="card recall-out"><h3>${t("recall_compare")}</h3><ul class="plain">${words.map((c) => {
      const got = typed && (typed.includes(norm(c.es)) || norm(c.es).split(" ").filter((w) => w.length > 3).some((w) => typed.includes(w)));
      return `<li class="${got ? "got" : ""}"><span>${got ? "✓" : "·"}</span><b>${esc(c.es)}</b> <em>${esc(c.en)}</em></li>`; }).join("")}</ul>
      <p class="hint">${t("recall_note")}</p></div>`;
  }

  // ----- My 5 verbs: quick questions to answer out loud (js/quick.js). Two per verb each round, mixed together,
  // so you use the form instead of reciting a chart. The bar is only a nudge: nothing happens when it runs out. -----
  const THIRD = ["él", "ella", "usted", "mi mamá", "Lupita", "Memo", "Sofía", "Diego", "mi vecina", "el maestro"];
  const THIRD_PL = ["ellos", "ellas", "ustedes", "mis amigos", "mis papás", "los niños"];
  const QK_SECS = 10, QK_OFF = "estudio.quickNoTimer";
  let qk = null; // { sig, list, i, said, at, res }
  const qkVerbs = () => (getDay().verbs || []).filter(Boolean).map((x) => window.VERBS.find(x)).filter((v) => v && window.QUICK[v.inf]);
  const qkSig = () => dayKey() + "|" + qkVerbs().map((v) => v.inf).join(",");
  function qkQuestions(round) {
    const sets = qkVerbs().map((v) => {
      const r = rng(hashStr(dayKey() + v.inf)), all = window.QUICK[v.inf].map((x) => { const [k, q, a] = x.split("|"), tk = k.slice(0, -1), p = Number(k.slice(-1)); return { inf: v.inf, tk, p, q, a, form: v.forms[tk][p] }; });
      const mixed = all.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      return round % 2 ? mixed.slice(2) : mixed.slice(0, 2);
    });
    return [...sets.map((x) => x[0]), ...sets.map((x) => x[1]).reverse()].filter(Boolean);
  }
  function quick() {
    const chosen = (getDay().verbs || []).filter(Boolean), vs = qkVerbs();
    if (!vs.length) return `<div class="quick"><p class="hint">${t(chosen.length ? "drill_unknown" : "drill_none")}</p></div>`;
    if (qk && qk.sig !== qkSig()) qk = null;
    const noTimer = !!localStorage.getItem(QK_OFF), sw = `<p class="hint center"><a data-act="qk-timer">${t(noTimer ? "qk_timer_on" : "qk_timer_off")}</a></p>`;
    if (!qk) return `<div class="quick"><div class="qz-end"><p>${t("qk_ready", { n: vs.length * 2 })}</p><button class="cta" data-act="qk-start">${t("qk_start")} →</button></div>${sw}</div>`;
    if (qk.i >= qk.list.length) {
      const n = (k) => qk.res.filter((x) => x === k).length;
      return `<div class="quick"><div class="qz-end"><b>${t("qk_done")}</b><p>${t("qk_score", { a: n("fast"), b: n("slow"), c: n("stuck") })}</p>${n("stuck") ? `<p class="hint">${t("qk_noted")}</p>` : ""}
        <button class="btn" data-act="qk-start">${t("qk_more")}</button></div></div>`;
    }
    const q = qk.list[qk.i], gone = (Date.now() - qk.at) / 1000;
    const answer = esc(q.a).replace(new RegExp(`(^|[^\\p{L}])(${q.form})(?![\\p{L}])`, "iu"), "$1<mark>$2</mark>");
    return `<div class="quick"><div class="qz-top"><span>${esc(q.inf)}</span><span>${qk.i + 1} / ${qk.list.length}</span></div>
      <p class="qk-q" lang="es">${esc(q.q)}</p>
      ${qk.said ? `<div class="qk-a"><small>${t("qk_example")} · ${esc(tenseName(q.tk))}</small><p lang="es">${answer}</p></div>
        <p class="qk-how">${t("qk_how")}</p><div class="qk-rate"><button class="btn" data-act="qk-rate" data-r="fast">${t("qk_fast")}</button><button class="btn" data-act="qk-rate" data-r="slow">${t("qk_slow")}</button><button class="btn" data-act="qk-rate" data-r="stuck">${t("qk_stuck")}</button></div>`
      : `${noTimer ? "" : `<div class="qk-bar"><i style="animation-duration:${QK_SECS}s;animation-delay:-${gone.toFixed(2)}s"></i></div>`}
        <button class="cta qk-said" data-act="qk-said">${t("qk_said")}</button><p class="hint center"><a data-act="qk-say">${t("qk_hear")}</a></p>${sw}`}</div>`;
  }
  function qkMove(act, el) {
    if (act === "qk-timer") { localStorage.getItem(QK_OFF) ? localStorage.removeItem(QK_OFF) : localStorage.setItem(QK_OFF, "1"); if (qk) qk.at = Date.now(); }
    else if (act === "qk-start") { const n = getDay().quick || 0; qk = { sig: qkSig(), list: qkQuestions(n), i: 0, said: false, at: Date.now(), res: [] }; }
    else if (!qk || qk.i >= qk.list.length) return;
    else if (act === "qk-say") { window.EstudioVoice.say(qk.list[qk.i].q, S.settings.voice); return; }
    else if (act === "qk-said") qk.said = true;
    else if (act === "qk-rate") {
      const q = qk.list[qk.i], r = el.dataset.r;
      if (!q.again) qk.res.push(r);
      if (r === "stuck" && !q.again) {
        qk.list.push({ ...q, again: true }); // you get one more try at the end
        S.struggles.push({ t: Date.now(), kind: "verb", inf: q.inf, tense: q.tk, person: q.p, form: q.form });
      }
      qk.i++; qk.said = false; qk.at = Date.now();
      if (qk.i >= qk.list.length) setField(dayKey(), "quick", (getDay().quick || 0) + 1);
      save();
    }
    $$(".quick").forEach((d) => { d.outerHTML = quick(); }); // only this card, so nothing else jumps
  }

  // ----- Fill in the blanks: type the verb form. Round 1 goes verb by verb (the tense is named), then any
  // misses come back once; a mixed round makes you work out the tense from the sentence. A form you miss
  // twice becomes a flashcard. Progress is saved with the day, so it carries over between your devices. -----
  const QZ_KEY = "estudio.vquiz";
  const QZ_CUES = {
    pres: ["Todos los días,", "Casi siempre,", "Los lunes,"], pret: ["Ayer", "Anoche", "El sábado pasado,"],
    imp: ["Antes, siempre", "En aquel entonces, siempre"], fut: ["Dentro de diez años,", "Algún día", "El próximo año,"],
    cond: ["En otra vida,", "Con más tiempo,"], subj: ["Ojalá que", "Es importante que", "Es posible que"],
  };
  const QZ_VOC = [["Memo,", "Sofía,", "Oye,"], ["Señora,", "Don Javier,"], ["Todos juntos:", "Ándale,"], ["Niños,", "Chicos,"]];
  const capFirst = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const plainEs = (x) => norm(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function qzQuestion(v, tk, r) {
    const pick = (a) => a[Math.floor(r() * a.length)];
    const ctxFor = (plural) => (Array.isArray(v.ctx) ? v.ctx[plural ? 1 : 0] : v.ctx);
    if (tk === "cmd" || tk === "neg") {
      const p = Math.floor(r() * 4), ans = v[tk][p];
      return { inf: v.inf, tk, p, ans, before: `${pick(QZ_VOC[p])} ¡${tk === "neg" ? "No " : ""}`, after: ` ${ctxFor(p >= 2)}!`, who: window.VERBS.CMD_PERSONS[p] };
    }
    const p = Math.floor(r() * 5), who = ["yo", "tú", pick(THIRD), "nosotros", pick(THIRD_PL)][p];
    return { inf: v.inf, tk, p, ans: v.forms[tk][p], before: capFirst(`${pick(QZ_CUES[tk])} ${who} `), after: ` ${ctxFor(p >= 3)}.`, who: window.VERBS.PERSONS[p] };
  }
  function qzTenses(v) { return ["pres", "pret", "imp", "fut", "cond", "subj", ...(v.noCmd ? [] : ["cmd", "neg"])]; }
  function qzBuild(verbs, seed, mixed) {
    const r = rng(seed), out = [];
    if (!mixed) for (const v of verbs) {
      const pool = qzTenses(v).sort(() => r() - 0.5).slice(0, 3);
      for (const tk of pool) out.push(qzQuestion(v, tk, r));
    } else for (let i = 0; i < 8; i++) { const v = verbs[Math.floor(r() * verbs.length)]; const pool = qzTenses(v); out.push(qzQuestion(v, pool[Math.floor(r() * pool.length)], r)); }
    return out;
  }
  function qzState() {
    const verbs = (getDay().verbs || []).filter(Boolean).map((x) => window.VERBS.find(x)).filter(Boolean);
    const sig = dayKey() + "|" + verbs.map((v) => v.inf).join(",");
    let st = getDay().vquiz || null;
    if (!st) { try { st = JSON.parse(localStorage.getItem(QZ_KEY) || "null"); } catch (e) { st = null; } } // saved by the first version, on this device only
    if (!st || st.sig !== sig) {
      if (!verbs.length) return { verbs, st: null };
      const seed = hashStr(sig) + ((st && st.sig === sig && st.seed) || 0);
      st = { sig, seed: 0, phase: "r1", qs: qzBuild(verbs, seed, false), i: 0, res: [], first: { right: 0, total: 0 }, miss: {} };
      qzSave(st);
    }
    return { verbs, st };
  }
  const qzSave = (st) => { setField(dayKey(), "vquiz", JSON.parse(JSON.stringify(st))); save(); localStorage.removeItem(QZ_KEY); };
  const qzLabel = (q) => `${q.tk === "cmd" ? t("cmd_do") : q.tk === "neg" ? t("cmd_dont") : tenseName(q.tk)} · ${q.who}`;
  function quiz() {
    const { verbs, st } = qzState();
    if (!verbs.length) return `<div class="quiz"><p class="hint">${t("qz_none")}</p></div>`;
    const mixed = st.phase === "mix" || st.phase === "mixx", retry = st.phase === "r1x" || st.phase === "mixx";
    const title = { r1: t("qz_r1"), r1x: t("qz_retry"), mix: t("qz_mix"), mixx: t("qz_retry") }[st.phase];
    if (st.phase === "done") return `<div class="quiz"><div class="qz-end"><b>${t("qz_done")}</b><p>${t("qz_done_score", st.first)}</p>
      <button class="btn" data-act="qz-new">${t("qz_new")}</button></div></div>`;
    if (st.i >= st.qs.length) {
      // end of a round: the score, then the next part
      const right = st.res.filter((x) => x !== "no").length, misses = st.qs.filter((_, i) => st.res[i] === "no").length;
      const next = misses && !retry ? ["qz-retry", t("qz_try_again", { n: misses })] : st.phase === "r1" || st.phase === "r1x" ? ["qz-mix", t("qz_go_mix")] : ["qz-finish", t("qz_finish")];
      return `<div class="quiz"><div class="qz-end"><b>${title}</b><p class="qz-score">${t("qz_score", { n: right, m: st.qs.length })}</p>
        ${retry && misses ? `<p class="hint">${t("qz_to_cards")}</p>` : ""}<button class="cta" data-act="${next[0]}">${next[1]} →</button></div></div>`;
    }
    const q = st.qs[st.i], done = st.res[st.i], shown = !mixed || done;
    const fb = !done ? "" : done === "ok" ? `<p class="qz-fb ok">${t("qz_right")}</p>` : done === "accent" ? `<p class="qz-fb almost">${t("qz_accent", { a: esc(q.ans) })}</p>`
      : `<p class="qz-fb no">${t("qz_wrong", { a: esc(q.ans) })}</p>`;
    return `<div class="quiz"><div class="qz-top"><span>${title}</span><span>${st.i + 1} / ${st.qs.length}</span></div>
      <div class="qz-bar"><i style="width:${Math.round((st.i / st.qs.length) * 100)}%"></i></div>
      <p class="qz-tag">${shown ? esc(qzLabel(q)) : t("qz_which")}</p>
      <form class="qz-q" data-form="qz"><p class="qz-s">${esc(q.before)}<input name="a" class="qz-in ${done || ""}" value="${done ? esc(st.typed || "") : ""}" ${done ? "disabled" : ""} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="${t("qz_aria")}"> <span class="qz-inf">(${esc(q.inf)})</span>${esc(q.after)}</p>
      ${fb}<div class="row">${done ? `<button type="button" class="cta" data-act="qz-next">${t("qz_next")} →</button>` : `<button class="cta">${t("qz_check")}</button>`}</div></form>
      <p class="hint">${t("qz_tip")}</p></div>`;
  }
  function qzRedraw(focus) {
    $$(".quiz").forEach((d) => { d.outerHTML = quiz(); });
    if (focus) { const el = $(".quiz .qz-in:not([disabled])") || $(".quiz [data-act=qz-next], .quiz .qz-end button"); if (el) el.focus({ preventScroll: true }); }
  }
  function qzCheck(typed) {
    const { st } = qzState(); if (!st || st.i >= st.qs.length || st.res[st.i]) return;
    const q = st.qs[st.i];
    let a = norm(typed).replace(/[¡!.,]/g, "").trim(); if (q.tk === "neg") a = a.replace(/^no\s+/, "");
    if (!a) return;
    const ok = [q.ans, ...(q.inf === "ir" && q.tk === "cmd" && q.p === 2 ? ["vayamos"] : [])];
    const res = ok.some((x) => norm(x) === a) ? "ok" : ok.some((x) => plainEs(x) === plainEs(a)) ? "accent" : "no";
    st.res[st.i] = res; st.typed = typed;
    if (st.phase === "r1" || st.phase === "mix") { st.first.total++; if (res !== "no") st.first.right++; }
    if (res === "no") {
      const k = `${q.inf}|${q.tk}|${q.p}`; st.miss[k] = (st.miss[k] || 0) + 1;
      if (st.miss[k] === 2) {
        // missed twice: it goes to the flashcards
        const en = `${q.inf} · ${q.who} · ${q.tk === "cmd" ? t("cmd_do") : q.tk === "neg" ? t("cmd_dont") : tenseName(q.tk)}`;
        const added = addCard({ en, es: q.tk === "neg" ? "no " + q.ans : q.ans, ex: `${q.before}${q.ans}${q.after}`, tag: "verbos" });
        if (q.tk !== "cmd" && q.tk !== "neg") S.struggles.push({ t: Date.now(), kind: "verb", inf: q.inf, tense: q.tk, person: q.p, form: q.ans });
        save(); if (added === "ok") toast(t("qz_carded", { a: esc(q.ans) }));
      }
    }
    qzSave(st); qzRedraw(true);
  }
  function qzMove(act) {
    const { verbs, st } = qzState(); if (!st) return;
    if (act === "qz-next") { st.i++; st.typed = ""; }
    else if (act === "qz-retry") { st.qs = st.qs.filter((_, i) => st.res[i] === "no"); st.phase = st.phase === "r1" ? "r1x" : "mixx"; st.i = 0; st.res = []; }
    else if (act === "qz-mix") { st.phase = "mix"; st.qs = qzBuild(verbs, st.seed * 7919 + hashStr(st.sig) + 1, true); st.i = 0; st.res = []; }
    else if (act === "qz-finish") st.phase = "done";
    else if (act === "qz-new") { st.seed = (st.seed || 0) + 1; st.phase = "r1"; st.qs = qzBuild(verbs, hashStr(st.sig) + st.seed * 104729, false); st.i = 0; st.res = []; st.first = { right: 0, total: 0 }; }
    qzSave(st); qzRedraw(true);
  }

  // Monday starts with three sentences to try before the cheat sheet: a real attempt makes the explanation stick.
  function tryFirst(id) {
    const T3 = PLAN.topics[id].tries, d = getDay().try || {}, a = d.id === id ? d.a || [] : [], shown = d.id === id && d.shown;
    const sheet = `<a class="${shown ? "cta" : "pill"} try-sheet" href="#sheets/${id}">${t("open_sheet")}</a>`;
    return `<p class="vhow">${t("try_how")}</p><ol class="try3">${T3.map(([en, es], i) => `<li><span>${esc(en)}</span>
      ${shown ? `${a[i] ? `<em>${t("try_you")} ${esc(a[i])}</em>` : ""}<b lang="es">${esc(es)}</b>` : `<input data-try="${i}" data-id="${id}" lang="es" value="${esc(a[i] || "")}" aria-label="${esc(en)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">`}</li>`).join("")}</ol>
      ${shown ? `<p class="hint">${t("try_after")}</p>${sheet}` : `<button class="btn" data-act="try-show">${t("try_show")}</button>`}`;
  }
  // Tuesday: tell the same story three times, with less time each round.
  function storyRounds() {
    const done = getDay().rounds || [];
    return `<p class="vhow">${t("rounds_hint")}</p><div class="rounds">${[4, 3, 2].map((m, i) => { const on = roundState && roundState.n === i;
      return `<button class="roundbtn ${done.includes(i) ? "done" : ""} ${on ? "on" : ""}" data-act="round" data-n="${i}" data-m="${m}"><b>${on ? "<span data-round></span>" : `${m}:00`}</b><small>${on ? t("round_stop") : done.includes(i) ? "✓" : t("round_n", { n: i + 1 })}</small></button>`; }).join("")}</div>
      <p class="hint">${done.length >= 3 ? t("rounds_done") : t("rounds_tip")}</p>`;
  }
  function paperNote(txt) { return txt ? `<p class="paper"><b>${t("by_hand")}</b> ${txt}</p>` : ""; }
  function stepPanel(id, fi) {
    const day = getDay();
    if (id === "cards") {
      const c = queueCounts();
      return `<p class="big">${c.due + c.new > 0 ? t("cards_counts", c) : t("cards_none")}</p>${paperNote(t("paper_cards"))}
        <p class="hint"><a href="#cards">${t("my_cards_link")}</a> · <a href="#settings">${t("settings_link")}</a></p>`;
    }
    if (id === "reading") return readingBits() + paperNote(t("paper_reading"));
    if (id === "verbs") {
      const vs = day.verbs || [];
      return `<div class="vsecs">
        <section class="vsec"><h3><span>1</span>${t("vs_pick")}</h3>
          <form class="verbs3" data-form="verbs">${[0, 1, 2, 3, 4].map((i) => `<div class="vin"><input name="v${i}" list="verb-list" value="${esc(vs[i] || "")}" placeholder="${t("verb_n", { n: i + 1 })}" autocomplete="off" autocapitalize="off">${verbNote(vs[i])}</div>`).join("")}</form>
          <datalist id="verb-list">${window.VERBS.list.map((v) => `<option value="${v.inf}">${esc(v.en)}</option>`).join("")}</datalist>
          <div class="vacts"><button class="pill" data-act="choose-verbs">${t("choose_for_me")}</button><a class="pill" href="#sheets/verbs${vs[0] ? "/" + encodeURIComponent(vs[0]) : ""}">${t("open_charts")}</a></div></section>
        <section class="vsec"><h3><span>2</span>${t("vs_practice")}</h3><p class="vhow">${t("verbs_how")}</p>${quick()}</section>
        <section class="vsec"><h3><span>3</span>${t("qz_title")}</h3><p class="vhow">${t("qz_how")}</p>${quiz()}</section>
        <section class="vsec"><h3><span>4</span>${t("struggle_label")}</h3>${struggleBox()}${paperNote(t("paper_verbs"))}</section>
      </div>`;
    }
    // focus
    const dow = fi.dow;
    let tool = "";
    const C = window.CONTENT, wk = weekNumber(), pw = planWeek(), old = olderTopics().map(shortEs), topic = topicEs(pw.id) + (old.length ? `. Also mixes in earlier topics: ${old.join("; ")}` : "");
    let talk = "";
    if (dow === 1) tool = window.Coach.writeTool("sentences", { topic });
    if (dow === 2) {
      // Write a story, read it out loud to Claude, then just talk about it. A summary of what to work on comes at the end.
      const idea = C.stories[(wk + (new Date().getMonth() * 3)) % C.stories.length], story = day.story || "";
      tool = `<textarea class="storybox" data-field="story" rows="10" lang="es" spellcheck="true" placeholder="${t("story_ph")}">${esc(story)}</textarea>
        <p class="hint" data-sc>${storyCount(story)}</p>
        <div class="chips">${window.CONTENT.connectors.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}</div>`;
      talk = window.Coach.talkTool("story", { intro: t("story_talk_intro"), start: t("story_talk_start"),
        prompt: `She wrote a story (today's idea was "${idea}", but she may have picked her own topic), told it out loud three times to practise, and will now tell it to you from memory as her first turn. Open by warmly asking her to tell you her story. Then react to it and talk about it like a friend: details, feelings, what happened next, her opinions. Never correct her during the chat.` });
    } else if (dow === 3) {
      tool = window.Coach.writeTool("writing", { prompt: C.writing[wk % C.writing.length], ph: t("write_ph") });
    } else if (dow === 4) {
      const n = day.count || 0;
      tool = `<button class="counter" data-act="count"><b>${n}</b><small>${t("count_of", { n: 15 })}</small></button><p class="hint">${t("count_hint")} · <a data-act="count-reset">${t("reset")}</a></p>`;
      talk = window.Coach.talkTool("grammar", { topic });
    } else if (dow === 5) {
      talk = window.Coach.talkTool("retell", {});
      tool = struggleBox();
    }
    const swapped = !fi.free && day.focusDay && day.focusDay !== new Date().getDay();
    // Same layout as My 3 verbs: one card for the task, one for the practice tool, one for the notebook.
    let n = 0;
    const sec = (title, inner) => `<section class="vsec"><h3><span>${++n}</span>${title}</h3>${inner}</section>`;
    return `<div class="vsecs fsecs">
        ${sec(t("fs_task"), `<p class="assign">${fi.desc}</p>${fi.sheet && dow !== 1 ? `<div class="vacts"><a class="pill" href="#sheets/${fi.sheet}">${t("open_sheet")}</a></div>` : ""}`)}
        ${dow === 1 ? sec(t("try_title"), tryFirst(pw.id)) : ""}
        ${dow === 5 && talk ? sec(t("fs_talk"), talk) : ""}
        ${tool ? sec(dow === 5 ? t("struggle_label") : dow === 2 ? t("fs_story") : dow === 1 || dow === 3 ? t("fs_type") : t("fs_do"), tool) : ""}
        ${dow === 2 ? sec(t("rounds_title"), storyRounds()) : ""}
        ${dow === 5 ? window.Mistakes.weekSection((x) => sec(x.title, x.html)) : ""}
        ${dow !== 5 && talk ? sec(dow === 2 ? t("fs_story_talk") : t("fs_talk"), talk) : ""}
        ${fi.paper ? sec(t("fs_hand"), `<p class="ptxt">${fi.paper}</p>`) : ""}
      </div>
      <p class="hint flinks">${swapped ? `<a data-act="unswap">${t("unswap")}</a> · ` : ""}<a href="#${fi.free ? "practice" : "week"}">${t(fi.free ? "practice_other" : "other_day")}</a></p>`;
  }
  // ----- the Spanish voice: pick from the ones this device has -----
  function voiceLabel() { const v = window.EstudioVoice.best(S.settings.voice); return v ? v.name + (window.EstudioVoice.quality(v) === "basic" ? " · " + t("voice_basic") : "") : t("voice_none"); }
  function voiceSample(uri) {
    if (!window.speechSynthesis) return;
    const v = uri ? window.EstudioVoice.list().find((x) => x.voiceURI === uri) : window.EstudioVoice.best(S.settings.voice); if (!v) return;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t("voice_sample")); u.voice = v; u.lang = v.lang; u.rate = 0.95; speechSynthesis.speak(u);
  }
  function voiceModal() {
    const vs = window.EstudioVoice.list(), cur = window.EstudioVoice.best(S.settings.voice), q = { great: t("voice_great"), good: t("voice_good"), basic: t("voice_basic") };
    const anyGood = vs.some((v) => window.EstudioVoice.quality(v) !== "basic");
    openModal(`<h3>${t("voice_title")}</h3><p class="sub">${t("voice_sub")}</p>
      ${vs.length ? `<div class="voicelist">${vs.map((v) => `<div class="vrow ${cur && v.voiceURI === cur.voiceURI ? "on" : ""}"><button class="vname" data-act="voice-pick" data-uri="${esc(v.voiceURI)}"><b>${esc(v.name)}</b><small>${esc(v.lang)} · ${q[window.EstudioVoice.quality(v)]}</small></button><button class="pill" data-act="voice-play" data-uri="${esc(v.voiceURI)}">${t("voice_play")}</button></div>`).join("")}</div>` : `<p>${t("voice_none")}</p>`}
      ${anyGood ? "" : `<p class="hint">${t("voice_get_more")}</p>`}
      <div class="row"><button class="btn" data-close>${t("close")}</button></div>`);
  }
  // Sentences in a story, counted roughly: pieces ending in . ! ? with at least two words.
  function storyCount(txt) {
    const n = String(txt || "").split(/[.!?…]+/).filter((x) => x.trim().split(/\s+/).filter(Boolean).length >= 2).length;
    return n < 5 ? t("story_n_low", { n }) : n <= 8 ? t("story_n_ok", { n }) : t("story_n_high", { n });
  }
  function readingBits() {
    const day = getDay(), n = day.chunks || 0, need = Math.max(0, MIN_WORDS - n);
    const ids = new Set(day.words || []), words = todaysWords().filter((c) => c.tag === "lectura" || ids.has(c.id));
    const sub = need ? (need === 1 ? t("bloom_need1") : t("bloom_need", { n: need })) : n === MIN_WORDS ? t("bloom_enough") : t("bloom_extra", { n: n - MIN_WORDS });
    return `<div class="bloombox"><div class="txt"><b>${n === 1 ? t("flower_open") : t("flowers_open", { n })}</b><small>${sub}</small>
        <div class="blooms">${Array.from({ length: Math.max(MIN_WORDS, n) }, (_, i) => `<i class="${i < n ? "on" : ""} ${i >= MIN_WORDS ? "extra" : ""}"></i>`).join("")}</div></div>
        <button class="ghostbtn rosa" data-act="save-word">+ ${t("save_word")}</button></div>
      ${words.length ? `<div class="wordchips">${words.map((c) => `<span>${esc(c.es)}</span>`).join("")}</div>` : ""}`;
  }
  function verbNote(inf) {
    if (!inf) return "";
    const v = window.VERBS.find(inf);
    if (!v) return `<small class="vnote">${t("verb_unknown")}</small>`;
    const h = verbHistory(v.inf);
    const bits = [esc(v.en)];
    if (h.times) bits.push(t("verb_times", { n: h.times, last: esc(fmtDate(fromKey(h.last), { month: "short", day: "numeric" })) }));
    else bits.push(t("verb_first"));
    if (h.struggles.length) bits.push(t("verb_struggled", { forms: esc([...new Set(h.struggles.map((s) => s.form))].slice(0, 3).join(", ")) }));
    return `<small class="vnote ${h.struggles.length ? "warn" : ""}">${bits.join(" · ")}</small>`;
  }

  // ----- overlays: focus mode, break, modal -----
  // A clean, single-purpose timer screen (inspired by simple pomodoro timers):
  // the four steps across the top, a big timer, one big button. Nothing else unless it helps the step.
  const ICON = {
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 9.5-4.9M18 11v5l1.5 2h-15"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="M4 4l16 16"/></svg>',
    skip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5l9 7-9 7z" fill="currentColor"/><path d="M18 5v14"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    minimize: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>',
    playIc: '<svg class="ic" viewBox="0 0 10 12" aria-hidden="true"><path d="M1 1l8 5-8 5z" fill="currentColor"/></svg>',
    pauseIc: '<svg class="ic" viewBox="0 0 10 12" aria-hidden="true"><path d="M1.5 1h2.4v10H1.5zM6.1 1h2.4v10H6.1z" fill="currentColor"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
  };
  function muteBtn(cls = "") {
    const m = !!S.settings.mute;
    return `<button class="iconbtn ${cls}" data-act="mute" aria-pressed="${m}" title="${t(m ? "unmute" : "mute")}">${m ? ICON.mute : ICON.bell}<span>${t(m ? "muted" : "sound_on")}</span></button>`;
  }
  // The timer while you work on a step's own page: a card at the top left on a computer,
  // a slim bar pinned to the top on a phone. "Hide timer" tucks it into a small button.
  function workCard(id) {
    const day = getDay(), tm = timer(id), el = elapsedOf(tm), running = !!tm.since, dur = blockDur(id), done = !!day.blocks[id] && !(id === "cards" && day.cardsRound);
    const name = id === "focus" ? focusInfo(todaysFocusDow()).title : stepName(id);
    const col = { cards: "blue", reading: "rosa", verbs: "gold", focus: "jade" }[id];
    let status, go = "";
    if (done) { status = id === "cards" ? t("cards_done_today") : t("wk_done"); }
    else if (running) { status = t("wk_working"); go = `<button class="wk-go" data-act="pause" data-id="${id}">${ICON.pauseIc}${t("pause")}</button>`; }
    else if (el >= dur) { status = t("wk_up"); if (id !== "cards") go = `<button class="wk-go" data-act="done" data-id="${id}">${t("mark_done")}</button>`; }
    else if (el > 0) { status = t("wk_paused"); go = `<button class="wk-go" data-act="${id === "cards" ? "resume-cards" : "resume"}" data-id="${id}">${ICON.playIc}${t("resume")}</button>`; }
    else status = t("cards_timer_hint");
    const time = done ? "✓" : running ? `<span data-timer="${id}">${fmtTime(remaining(id))}</span>` : fmtTime(Math.max(0, dur - el));
    let sub = running ? t("wk_working_short") : status;
    if (id === "cards" && !done) { const c = queueCounts(); sub = t("wk_cards_left", { n: c.due + c.new }); }
    const snd = `<button class="iconbtn" data-act="sound" title="${t("sound")}">${ICON.note}<span>${t("snd_" + S.settings.sound)}</span></button>`;
    return `<div class="wk ${S.settings.timerMin ? "min" : ""} ${running ? "on" : ""}" style="--c:var(--${col})">
      <button class="wk-show" data-act="timer-max">${ICON.clock}<span>${t("wk_show")}</span>${running ? `<i class="wk-dot"></i>` : ""}</button>
      <div class="wk-full">
        <div class="wk-head"><small>${esc(status)}</small><b>${esc(name)}</b></div>
        <div class="mini wk-plant" data-plant="${id}"></div>
        <div class="wk-timebox"><div class="wk-time">${time}</div><small class="wk-sub">${esc(sub)}</small></div>
        <div class="wk-of">${done ? "" : t("of_minutes", { n: minsOf(id) })}${id === "cards" && !done ? `<br>${esc(sub)}` : ""}</div>
        ${go ? `<div class="wk-gorow">${go}</div>` : ""}
        <div class="wk-btns">${snd}${muteBtn()}</div>
        ${done ? "" : `<a class="wk-plus" data-act="plus" data-id="${id}">${t("wk_plus")}</a>`}
        <p class="wk-leave">${t(AUTO.includes(id) ? "wk_auto" : "wk_leave")}</p>
        <button class="wk-hide" data-act="timer-min" title="${t("wk_hide")}" aria-label="${t("wk_hide")}">${ICON.minimize}</button>
      </div></div>`;
  }
  function stepTabs(cur) {
    const d = getDay();
    return `<div class="fx-tabs">${STEPS.map((s, i) => `<span class="${s === cur ? "on" : ""} ${d.blocks[s] ? "done" : ""}">${d.blocks[s] ? "✓ " : ""}${esc(stepName(s))}</span>`).join("")}</div>`;
  }
  function sessionStep() { return runningStep() || lastSession; }
  // Leaving focus mode shows the page of the step you were working on.
  function exitFocus() {
    const s = sessionStep(), run = runningStep();
    if (run) { pauseTimer(run); window.Sound.pause(); }
    focusOn = false; showTask = false; window.Sound.stopBg();
    const own = s && s !== "cards" ? "#today/" + (STEPS.indexOf(s) + 1) : null;
    if (own && location.hash !== own) location.hash = own; else render();
  }
  let lastSession = null;
  function renderOverlays() {
    const f = $("#focus"), b = $("#break");
    const run = runningStep();
    if (run && run !== "cards") lastSession = run;
    const id = focusOn ? sessionStep() : null;
    const showFocus = !!id && id !== "cards" && !breakState && !getDay().blocks[id];
    f.classList.toggle("on", showFocus);
    document.body.classList.toggle("locked", showFocus || !!breakState || partyOn);
    document.body.classList.toggle("session", showFocus || !!breakState || !!run);
    const tint = (sid) => `--c:var(--${{ cards: "blue", reading: "rosa", verbs: "gold", focus: "jade" }[sid] || "terra"})`;
    if (showFocus) {
      const fi = focusInfo(todaysFocusDow()), running = !!timer(id).since;
      const label = id === "focus" ? fi.title : stepName(id);
      let action = "";
      if (id === "reading") action = `<button class="fx-extra" data-act="save-word">+ ${t("save_word")}</button>`;
      if (id === "verbs") action = `<button class="fx-extra" data-act="struggle-modal">+ ${t("struggled_btn")}</button>`;
      if (id === "focus") action = `<button class="fx-extra" data-act="toggle-task">${showTask ? t("hide_task") : t("show_task")}</button>`;
      const sub = id === "reading" ? t("saved_n", { n: getDay().chunks || 0, m: MIN_WORDS }) : id === "verbs" ? esc((getDay().verbs || []).filter(Boolean).join(" · ")) : "";
      f.setAttribute("style", tint(id));
      f.classList.toggle("fx-verbs", id === "verbs");
      f.innerHTML = `<div class="fx-top"><button class="iconbtn fx-back" data-act="exit-focus" aria-label="${t("exit_focus")}" title="${t("exit_focus")}">${ICON.back}</button>
          <div class="fx-right"><button class="iconbtn" data-act="sound" title="${t("sound")}">${ICON.note}<span>${t("snd_" + S.settings.sound)}</span></button>${muteBtn()}</div></div>
        <div class="fx-body"><div class="fx-main-col"><div class="fx-card">
          <div class="stage" data-plant="${id}"></div>
          <div class="timer" data-timer="${id}">${fmtTime(remaining(id))}</div>
          <div class="fx-ctl"><span class="fx-side"></span>
            <button class="fx-main ${running ? "down" : ""}" data-act="${running ? "pause" : "resume"}" data-id="${id}">${running ? t("pause") : t("resume")}</button>
            <span class="fx-side"></span></div>
        </div>
        <div class="fx-what"><b>${esc(label)}</b>${sub ? `<span>${sub}</span>` : ""}${running ? "" : `<span class="paused">${t("paused")}</span>`}</div>
        ${action}
        ${id === "focus" && showTask ? `<div class="task">${fi.desc}</div>` : ""}</div>
        ${id === "verbs" ? `<div class="fx-drill">${quick()}</div>` : ""}</div>`;
    } else if (f.innerHTML) { f.innerHTML = ""; f.removeAttribute("style"); }

    b.classList.toggle("on", !!breakState);
    if (breakState) {
      const fi = focusInfo(todaysFocusDow());
      const nextName = breakState.next === "focus" ? fi.title : stepName(breakState.next);
      b.setAttribute("style", tint("break"));
      b.innerHTML = `<div class="fx-top"><span></span><div class="fx-right">${muteBtn()}</div></div>
        <div class="fx-card">
          <div class="fx-tabs"><span class="on">${t(breakState.over ? "break_over" : "break_title")}</span></div>
          <div class="timer" data-break>${fmtTime(breakState.until - Date.now())}</div>
          <div class="fx-ctl"><span class="fx-side"></span><button class="fx-main" data-act="begin" data-id="${breakState.next}">${t("start_next", { name: esc(nextName) })}</button><span class="fx-side"></span></div>
        </div>
        <p class="fx-lede">${breakState.over ? t("break_over_lede") : esc(T().break_ideas[breakState.idea % T().break_ideas.length])}</p>
        <p class="hint"><a data-act="skip-break">${t("later")}</a></p>`;
    } else { b.innerHTML = ""; b.removeAttribute("style"); }
  }

  function openModal(html, mount, cls = "") {
    const m = $("#modal");
    m.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true"><button class="x" data-close aria-label="${t("close")}">×</button>${html}</div>`;
    m.classList.add("on");
    if (mount) mount(m);
    const first = m.querySelector("input, textarea"); if (first) setTimeout(() => first.focus(), 50);
  }
  function closeModal() { const m = $("#modal"); m.classList.remove("on"); m.innerHTML = ""; }
  function saveWordModal() {
    openModal(`<h3>${t("save_word")}</h3><p class="sub">${t("save_word_help")}</p>
      <form class="stack" data-form="word"><input name="es" placeholder="${t("f_es")}" autocomplete="off" required><input name="en" placeholder="${t("f_en")}" autocomplete="off" required>
      <input name="ex" placeholder="${t("f_ex")}" autocomplete="off"><div class="row"><button class="cta">${t("save")}</button><span class="hint">${t("saved_n", { n: getDay().chunks || 0, m: MIN_WORDS })}</span></div></form>`);
  }
  function timesModal() {
    const cur = { ...(getDay().mins || S.settings.mins) };
    const body = () => `<h3>${t("times_title")}</h3><p class="sub">${t("times_help")}</p>
      <div class="presets">${Object.keys(PRESETS).map((p) => `<button class="pill ${STEPS.every((s) => PRESETS[p][s] === cur[s]) ? "on" : ""}" data-preset="${p}">${p} ${t("min")}</button>`).join("")}</div>
      <div class="tlist">${STEPS.map((s) => `<div class="trow"><span>${esc(s === "focus" ? focusInfo(todaysFocusDow()).title : stepName(s))}</span><span class="stepper"><button data-adj="${s}" data-d="-5">−</button><b>${cur[s]}</b><button data-adj="${s}" data-d="5">+</button></span></div>`).join("")}</div>
      <p class="total">${t("minutes_today", { n: STEPS.reduce((n, s) => n + cur[s], 0) })}</p>
      <label class="check"><input type="checkbox" id="make-usual"> ${t("make_usual")}</label>
      <div class="row"><button class="cta" data-save-times>${t("save")}</button></div>`;
    openModal(body(), function mount(m) {
      m.onclick = (e) => {
        const p = e.target.closest("[data-preset]"), a = e.target.closest("[data-adj]"), sv = e.target.closest("[data-save-times]");
        if (p) Object.assign(cur, PRESETS[p.dataset.preset]);
        if (a) cur[a.dataset.adj] = Math.max(5, Math.min(120, cur[a.dataset.adj] + Number(a.dataset.d)));
        if (sv) {
          setField(dayKey(), "mins", { ...cur });
          if ($("#make-usual").checked) { S.settings.mins = { ...cur }; S.settings.at = Date.now(); }
          save(); closeModal(); render(); return;
        }
        if (p || a) { const usual = $("#make-usual").checked; m.querySelector(".sheet").innerHTML = `<button class="x" data-close>×</button>` + body(); $("#make-usual").checked = usual; }
        if (e.target.closest("[data-close]") || e.target === m) closeModal();
      };
    });
  }
  function struggleModal() {
    openModal(`<h3>${t("struggled_btn")}</h3>${struggleBox()}`);
  }
  function chartModal(inf) {
    const v = window.VERBS.find(inf); if (!v) return;
    openModal(verbChart(v));
  }

  // ----- Flashcards -----
  // About 1 in 4 cards you already know asks you to type the answer. New cards are always spoken.
  const TYPE_ODDS = 0.25;
  let typeIt = false, typedDraft = "", typedRes = null, plan = null;
  const canType = (c) => (c.state === "review" || practice) && c.state !== "new" && String(c.es || "").length <= 60;
  // When each button brings the card back, worked out once per card so the label and the real date always match.
  function planFor(c) { if (!plan || plan.id !== c.id || plan.state !== c.state) { plan = { id: c.id, state: c.state }; for (const g of [1, 2, 3, 4]) plan[g] = schedule(c, g); } return plan; }
  function comesBack(r) {
    if (r.state === "learning") return t("in_min", { n: Math.max(1, Math.round((r.due - Date.now()) / MIN)) });
    const n = Math.max(1, Math.round((r.due - startOfDay()) / DAY));
    return n === 1 ? t("in_day") : n < 14 ? t("in_days", { n }) : n < 60 ? t("in_weeks", { n: Math.round(n / 7) }) : t("in_months", { n: Math.round(n / 30) });
  }
  // What to read out loud: without notes in brackets or trailing dots.
  const sayable = (s) => String(s || "").replace(/\([^)]*\)/g, " ").replace(/…|\.\.\./g, " ").replace(/\s*\/\s*/g, ", ").trim();
  let current = null, flipped = false, lastId = null, shownExample = "", practice = false, cardShownAt = 0;
  function renderReview() {
    if (getDay().blocks.cards && !getDay().cardsRound) practice = false;
    if (!current || !S.cards[current.id]) { current = nextCard(lastId); flipped = false; pickExample(); }
    const tm = timer("cards"), timeUp = elapsedOf(tm) >= blockDur("cards");
    const backBtn = `<div class="pageback"><a class="iconbtn" href="${esc(reviewFrom || "#today/1")}" aria-label="${t("back_plain")}" title="${t("back_plain")}">${ICON.back}</a></div>`;
    const head = backBtn + workCard("cards");
    if (!current && (!getDay().blocks.cards || getDay().cardsRound) && Object.keys(S.cards).length) {
      // Out of cards before the timer is up: keep going with extra practice (no credit until the time is up).
      practice = true; current = nextCard(lastId); flipped = false; pickExample();
    }
    if (!current) {
      app().innerHTML = `<section class="page center narrow">${head}<h1>${t("review_done_title")}</h1><p class="lede">${t("review_done_body")}</p>
        <div class="controls">${getDay().blocks.cards && timeUp ? `<button class="cta" data-act="cards-more">${t("cards_more", { n: minsOf("cards") })}</button><a class="ghostbtn" href="#today">${t("back_today")}</a>` : `<a class="cta" href="#today">${t("back_today")}</a>`}</div></section>`;
      return;
    }
    const c = current;
    app().innerHTML = `<section class="page narrow">${head}
      ${getDay().blocks.cards && timeUp ? `<div class="banner more"><p>${t("review_more", { n: minsOf("cards") })}</p><button class="cta" data-act="cards-more">${t("cards_more", { n: minsOf("cards") })}</button></div>`
        : timeUp ? `<p class="banner">${t("review_timer_up")}</p>` : practice ? `<p class="banner">${t("practice_banner")}</p>` : ""}
      <div class="flash ${flipped ? "flipped" : typeIt ? "typing" : ""}" ${flipped || typeIt ? "" : `data-act="flip"`}>
        <p class="tag">${esc(c.from ? window.Coach.fromLabel(c.from) || topicName(c.tag) : topicName(c.tag))}${c.state === "new" ? ` · <span class="new">${t("st_new")}</span>` : ""}</p>
        <p class="front">${esc(c.en)}</p>
        ${flipped ? `<div class="back">${typedRes ? `<p class="typed ${typedRes.st}">${typedRes.st === "ok" ? t("type_ok") : typedRes.st === "accent" ? t("qz_accent", { a: esc(c.es) }) : t("type_no", { w: esc(typedRes.a) })}</p>` : ""}<p class="es" lang="es">${esc(c.es)} ${listen("word")}</p>${shownExample ? `<p class="example" lang="es">${esc(shownExample)} ${listen("ex")}</p>` : ""}${c.note || c.where ? `<p class="hint">${esc([c.note, c.where].filter(Boolean).join(" · "))}</p>` : ""}</div>` : `<p class="hint">${t(typeIt ? "type_hint" : "say_it")}</p>`}
      </div>
      ${flipped ? `<div class="grades">${["forgot", "hard", "gotit", "easy"].map((k, i) => `<button class="g g${i + 1}" data-act="grade" data-g="${i + 1}">${t(k)}${practice ? "" : `<small>${comesBack(planFor(c)[i + 1])}</small>`}</button>`).join("")}</div>`
                : typeIt ? `<form class="typeform" data-form="typecard"><input name="a" lang="es" value="${esc(typedDraft)}" placeholder="${t("type_ph")}" aria-label="${t("type_hint")}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"><button class="cta">${t("type_check")}</button>
                  <p class="hint center"><a data-act="type-say">${t("type_say")}</a> · <a data-act="flip">${t("show_answer")}</a></p></form>`
                : `<div class="controls"><button class="cta wide" data-act="flip">${t("show_answer")}</button></div>`}
      <div class="row between foot"><span class="hint hide-mobile">${t("keys_hint")}</span><span class="hint"><a data-act="edit-current">${t("edit")}</a> · <a href="#cards">${t("my_cards_link")}</a> · <a href="#settings">${t("settings_link")}</a></span></div>
    </section>`;
  }
  const listen = (what) => `<button class="listen" data-act="listen" data-w="${what}" aria-label="${t("listen_" + what)}">${ICON.speaker}</button>`;
  function pickExample() {
    cardShownAt = Date.now(); typedDraft = ""; typedRes = null; plan = null;
    typeIt = !!current && canType(current) && Math.random() < TYPE_ODDS;
    if (!current) { shownExample = ""; return; }
    const ex = current.examples || [];
    shownExample = ex.length ? ex[Math.floor(Math.random() * ex.length)] : "";
  }
  function flip() {
    const tm = timer("cards");
    cardActive(); resumeCards();
    flipped = true; render();
  }
  // Flashcards done for today? Start another timed round. The finished time is kept in the day's total.
  function moreCards() {
    const tm = timer("cards");
    setField(dayKey(), "extraMs", (getDay().extraMs || 0) + Math.min(elapsedOf(tm), blockDur("cards")));
    tm.elapsed = 0; tm.since = null; tm.at = Date.now();
    setField(dayKey(), "cardsRound", true);
    cardActive(); startTimer("cards"); render();
  }
  function resumeCards() {
    const tm = timer("cards");
    if (!tm.since && elapsedOf(tm) < blockDur("cards") && (!getDay().blocks.cards || getDay().cardsRound)) startTimer("cards");
  }
  function doGrade(g) {
    if (!current || !flipped) return;
    cardActive(); resumeCards();
    if (!practice) grade(current, g);
    // Cards after the 20 minutes are up still count as study time.
    if (getDay().blocks.cards && !getDay().cardsRound) setField(dayKey(), "extraMs", (getDay().extraMs || 0) + Math.min(Date.now() - (cardShownAt || Date.now()), 2 * MIN));
    window.EstudioVoice.hush();
    lastId = current.id; current = null; flipped = false;
    render();
  }

  // ----- My cards -----
  let cardSearch = "";
  function renderCards() {
    const all = Object.values(S.cards);
    const q = norm(cardSearch);
    const list = all.filter((c) => !q || norm(c.en + " " + c.es + " " + c.examples.join(" ")).includes(q))
      .sort((a, b) => (b.starter ? 0 : b.created) - (a.starter ? 0 : a.created) || a.order - b.order);
    const shown = list.slice(0, 200);
    const status = (c) => c.state === "new" ? t("st_new") : c.state === "learning" ? t("st_learning") : t("due_in", { d: fmtDate(new Date(c.due), { month: "short", day: "numeric" }) });
    app().innerHTML = `<section class="page narrow">
      <div class="center"><h1>${t("cards_title")}</h1><p class="lede">${t("total_cards", { n: all.length })}</p><p class="hint"><a href="#settings">${t("settings_link")}</a></p></div>
      <div class="card addcard"><a class="x" href="${esc(cardsFrom || "#review")}" aria-label="${t("close")}" title="${t("close")}">×</a><h3>${t("add_card")}</h3>
        <form class="stack" data-form="add">
          <input name="en" placeholder="${t("f_en")}" required autocomplete="off"><input name="es" placeholder="${t("f_es")}" required autocomplete="off"><input name="ex" placeholder="${t("f_ex")}" autocomplete="off">
          <select name="tag">${["mine", "conectores", "expresiones", "casa", "familia", "opiniones", "historias", "diario", "lectura", "verbos"].map((k) => `<option value="${k}">${esc(topicName(k))}</option>`).join("")}</select>
          <div><button class="cta">${t("add")}</button></div></form></div>
      <details class="card more"><summary><h3>${t("import_title")}</h3></summary><p class="sub">${t("import_help")}</p>
        <input type="file" id="csv-file" accept=".csv,.tsv,.txt,text/csv"><textarea id="csv-text" rows="4" placeholder="${t("import_paste")}"></textarea>
        <div><button class="btn" data-act="import-csv">${t("import_btn")}</button> <button class="btn" data-act="export-csv">${t("export_csv")}</button></div></details>
      <details class="card more"><summary><h3>${t("rev_title")}</h3></summary><p class="sub">${t("rev_help")}</p>
        <div><label class="btn">${t("rev_pick")}<input type="file" id="review-file" accept=".json,application/json" hidden></label></div></details>
      <div class="card"><input id="search" type="search" placeholder="${t("search")}" value="${esc(cardSearch)}">
        <ul class="cardlist">${shown.map((c) => `<li><div class="grow"><b>${esc(c.es)}</b><span>${esc(c.en)}</span>${c.examples[0] ? `<em>${esc(c.examples[0])}</em>` : ""}</div>
          <div class="meta"><small>${esc(topicName(c.tag))}</small><small>${status(c)}</small><a data-act="edit" data-id="${c.id}">${t("edit")}</a></div></li>`).join("")}</ul>
        ${list.length > shown.length ? `<p class="hint">+ ${list.length - shown.length}…</p>` : ""}</div>
    </section>`;
    $("#review-file").addEventListener("change", (e) => { const file = e.target.files[0]; e.target.value = ""; if (file) file.text().then(openReview); });
    const search = $("#search");
    search.addEventListener("input", () => { cardSearch = search.value; const pos = search.selectionStart; renderCards(); const s2 = $("#search"); s2.focus(); s2.setSelectionRange(pos, pos); });
  }
  // ----- A review file: changes to your cards worked out in a chat with Claude. You see the list before anything changes. -----
  let review = null;
  function openReview(text) {
    let r; try { r = JSON.parse(text); } catch (e) { r = null; }
    if (!r || r.kind !== "estudio-review" || !r.at) { toast(t("rev_bad")); return; }
    review = r;
    // Try it on a copy first, to count what would really change on this device.
    const copy = JSON.parse(JSON.stringify(S)); window.Tidy.run(copy, cardKey, { ...r, dry: true });
    const n = Object.keys(S.cards).length - Object.keys(copy.cards).length;
    const m = Object.values(copy.cards).filter((c) => JSON.stringify(c) !== JSON.stringify(S.cards[c.id])).length;
    if (!n && !m) { review = null; openModal(`<h3>${t("rev_title")}</h3><p>${t("rev_none")}</p><button class="cta" data-close>${t("close")}</button>`); return; }
    const list = (h, rows) => rows.length ? `<details class="rev-l"><summary>${h} (${rows.length})</summary><ul>${rows.map((x) => `<li>${x}</li>`).join("")}</ul></details>` : "";
    openModal(`<h3>${t("rev_title")}</h3><p>${t("rev_sum", { m, n })}</p>
      ${list(t("rev_fold"), (r.fold || []).map((f) => `<b>${esc(f.es || f.keep)}</b> ← ${esc(f.fold.join(", "))}`))}
      ${list(t("rev_label"), (r.label || []).map((x) => `<b>${esc(x[3] || x[0])}</b>: ${esc(x[2])}`))}
      ${list(t("rev_ex"), (r.example || []).map((x) => `<b>${esc(x[0])}</b>: ${esc(x[2])}`))}
      <div class="row"><button class="cta" data-act="review-go">${t("rev_go")}</button><button class="ghostbtn" data-close>${t("rev_no")}</button></div>`);
  }
  async function applyReview() {
    const r = review; if (!r) return; review = null;
    const b = $('[data-act="review-go"]'); if (b) b.disabled = true;
    // Bring in the newest cards from your other devices first.
    if (window.EstudioSync && window.EstudioSync.syncNow) try { await Promise.race([window.EstudioSync.syncNow(), new Promise((ok) => setTimeout(ok, 8000))]); } catch (e) { /* offline: carry on with this device's cards */ }
    window.Tidy.run(S, cardKey, r); save(); closeModal(); toast(t("rev_done")); render();
  }
  // ----- Settings -----
  function renderSettings() {
    app().innerHTML = `<section class="page narrow settings">
      <div class="pageback"><a class="iconbtn" href="${esc(settingsFrom || "#home")}" aria-label="${t("back_plain")}" title="${t("back_plain")}">${ICON.back}</a></div>
      <div class="center"><h1>${t("settings_page")}</h1></div>
      <div class="card"><h3>${t("settings_title")}</h3><p class="sub">${t("settings_help")}</p>
        <div class="tlist">${STEPS.map((s) => `<div class="trow"><span>${esc(stepName(s))}</span><span class="stepper"><button data-act="usual" data-id="${s}" data-d="-5">−</button><b>${S.settings.mins[s]}</b><button data-act="usual" data-id="${s}" data-d="5">+</button></span></div>`).join("")}</div>
        <div class="trow"><span>${t("your_name")}</span><a data-act="set-name">${esc(S.settings.name || t("add_name"))}</a></div>
        <div class="trow"><span>${t("voice_row")}</span><a data-act="voice">${esc(voiceLabel())}</a></div>
        <div class="trow"><span>${t("sound_default")}</span><select id="snd">${window.Sound.KINDS.map((k) => `<option value="${k}" ${S.settings.sound === k ? "selected" : ""}>${t("snd_" + k)}</option>`).join("")}</select></div>
</div>
      <div class="card" id="sync-box"></div>
      <div class="card"><h3>${t("backup_title")}</h3><p class="sub">${t("backup_help")}</p>
        <div class="row wrap"><button class="btn" data-act="export-json">${t("export_json")}</button>
        <label class="btn">${t("import_json")}<input type="file" id="json-file" accept=".json,application/json" hidden></label></div></div>
    </section>`;
    if (window.EstudioSync) window.EstudioSync.renderBox();
    $("#snd").addEventListener("change", (e) => { S.settings.sound = e.target.value; S.settings.at = Date.now(); save(); });
    $("#json-file").addEventListener("change", (e) => {
      const file = e.target.files[0]; if (!file) return;
      file.text().then((txt) => {
        try { const data = JSON.parse(txt); if (!data.cards || !confirm(t("restore_confirm"))) return; S = upgrade(data); save(); toast(t("restored")); render(); }
        catch (err) { toast("✗ " + err.message); }
      });
    });
  }
  function openEditor(c) {
    openModal(`<h3>${t("edit")}</h3><form class="stack" data-form="edit" data-id="${c.id}">
      <label>${t("f_en")}<input name="en" value="${esc(c.en)}" required></label>
      <label>${t("f_es")}<input name="es" value="${esc(c.es)}" required></label>
      <label>${t("f_ex")}<textarea name="ex" rows="3">${esc(c.examples.join("\n"))}</textarea></label>
      <div class="row between"><button type="button" class="btn danger" data-act="delete-card" data-id="${c.id}">${t("delete")}</button><button class="cta">${t("save")}</button></div></form>`);
  }

  // ----- CSV -----
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, "");
    const first = text.split(/\r?\n/).find((l) => l.trim()) || "";
    const delim = [["\t", (first.match(/\t/g) || []).length], [";", (first.match(/;/g) || []).length], [",", (first.match(/,/g) || []).length]].sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], field = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (ch === '"') q = false; else field += ch; }
      else if (ch === '"' && field === "") q = true;
      else if (ch === delim) { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(field); rows.push(row); row = []; field = ""; }
      else field += ch;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((f) => f.trim()) && !String(r[0]).startsWith("#"));
  }
  function importCSV(text) {
    const rows = parseCSV(text); let n = 0, s = 0;
    if (rows.length && /^(english|ingl[eé]s|front|frente)$/i.test(String(rows[0][0]).trim())) rows.shift();
    for (const r of rows) {
      const strip = (x) => String(x || "").replace(/<[^>]+>/g, "").trim();
      const res = addCard({ en: strip(r[0]), es: strip(r[1]), ex: strip(r[2]), tag: strip(r[3]) || "mine" });
      if (res === "ok") n++; else s++;
    }
    toast(t("imported", { n, s })); renderCards();
  }
  function download(name, content, type) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  const csvField = (s) => /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;

  // ----- Cheat sheets -----
  function verbChart(v) {
    const P = window.VERBS.PERSONS;
    return `<div class="chart"><h3>${esc(v.inf)} <span class="dim">${esc(v.en)}</span></h3>
      <div class="tablewrap"><table><thead><tr><th></th>${window.VERBS.TENSES.map((tn) => `<th>${esc(tenseName(tn))}</th>`).join("")}</tr></thead>
      <tbody>${P.map((p, i) => `<tr><th>${esc(p)}</th>${window.VERBS.TENSES.map((tn) => `<td>${esc(v.forms[tn][i])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <h4 class="cmdh">${t("chart_cmds")}</h4>${v.noCmd ? `<p class="hint">${t("cmd_odd")}</p>` : ""}
      <div class="tablewrap"><table class="cmdtable"><thead><tr><th></th><th>${t("cmd_do")}</th><th>${t("cmd_dont")}</th></tr></thead>
      <tbody>${window.VERBS.CMD_PERSONS.map((p, i) => `<tr><th>${esc(p)}</th><td>¡${esc(v.cmd[i])}!</td><td>¡No ${esc(v.neg[i])}!</td></tr>`).join("")}</tbody></table></div></div>`;
  }
  // Opening a cheat sheet from another page (a study step, the level test...) remembers where you came from,
  // so the sheet can show a "Back to ..." button at the top.
  let sheetFrom = null, reviewFrom = null, cardsFrom = null, settingsFrom = null;
  function backName(hash) {
    const [page, a] = hash.replace("#", "").split("/");
    if (page === "today" && a && STEPS[Number(a) - 1]) { const s = STEPS[Number(a) - 1]; return s === "focus" ? focusInfo(todaysFocusDow()).title : stepName(s); }
    if (page === "test") return "La Brújula";
    if (page === "practice") return a && freeName(a) ? freeName(a) : t("nav_practice");
    const k = { home: "nav_home", today: "nav_today", review: "nav_review", progress: "nav_progress", patio: "nav_patio", week: "nav_today" }[page];
    return k ? t(k) : "";
  }
  function renderSheets(which = "verbs", verb) {
    const sheets = window.SHEETS;
    // This week's topic, the ones being mixed in and the everyday sheets come first; the rest fold away.
    const pill = (s) => `<a class="pill ${which === s.id ? "on" : ""}" href="#sheets/${s.id}">${esc(S.lang === "es" ? s.es : s.en)}</a>`;
    const topIds = [planWeek().id, ...olderTopics(), "connectors", "mex"]; if (which !== "verbs" && !topIds.includes(which)) topIds.unshift(which);
    const top = [...new Set(topIds)].map((id) => sheets.find((x) => x.id === id)).filter(Boolean), rest = sheets.filter((x) => !top.includes(x));
    const tabs = `<div class="pills"><a class="pill ${which === "verbs" ? "on" : ""}" href="#sheets/verbs">${t("sheet_verbs")}</a>${top.map(pill).join("")}</div>
      <details class="moresheets"><summary>${t("more_sheets", { n: rest.length })}</summary><div class="pills">${rest.map(pill).join("")}</div></details>`;
    let body;
    if (which === "verbs") {
      const v = window.VERBS.find(decodeURIComponent(verb || "")) || window.VERBS.find((getDay().verbs || [])[0]) || window.VERBS.list[0];
      const abc = [...window.VERBS.list].sort((x, y) => x.inf.localeCompare(y.inf, "es")); // A to Z, so verbs are easy to find
      body = `<div class="card"><input id="verb-search" type="search" list="verb-list2" placeholder="${t("verb_search")}" autocomplete="off" autocapitalize="off">
        <datalist id="verb-list2">${abc.map((x) => `<option value="${x.inf}">${esc(x.en)}</option>`).join("")}</datalist>
        <div class="vgrid">${abc.map((x) => `<a class="${x.inf === v.inf ? "on" : ""}" href="#sheets/verbs/${encodeURIComponent(x.inf)}">${esc(x.inf)}</a>`).join("")}</div></div>
        <div class="card">${verbChart(v)}<p class="hint">${t("chart_note")}</p></div>`;
    } else {
      const s = sheets.find((x) => x.id === which) || sheets[0];
      body = s.sections.map((sec) => `<div class="card"><h3>${esc(S.lang === "es" ? sec.es : sec.en)}</h3><ul class="sheetlist ${sec.bad ? "bad" : ""}">${sec.rows.map(([ex, en, es, sample]) => sec.bad ? `<li><b lang="es">${esc(ex)}</b><span lang="es"><s>${esc(en)}</s></span></li>` : `<li><b>${esc(ex)}</b><span>${esc(S.lang === "es" ? es : en)}</span>${sample ? `<em lang="es">${esc(sample)}</em>` : ""}</li>`).join("")}</ul></div>`).join("");
    }
    const nm = sheetFrom ? backName(sheetFrom) : "";
    const back = sheetFrom ? `<a class="backlink" href="${esc(sheetFrom)}">← ${nm ? t("back_to", { x: esc(nm) }) : t("back_plain")}</a>` : "";
    const run = runningStep(), wk = run && run !== "reading" ? workCard(run) : "";
    app().innerHTML = `<section class="page ${wk ? "has-wk" : ""}"><div class="wrap">${back}${wk}<div class="center"><h1>${t("sheets_title")}</h1><p class="lede">${t("sheets_lede")}</p></div>${tabs}${body}${back ? `<div class="center">${back}</div>` : ""}</div></section>`;
    const vs = $("#verb-search");
    if (vs) vs.addEventListener("change", () => { const v = window.VERBS.find(vs.value); if (v) location.hash = `#sheets/verbs/${encodeURIComponent(v.inf)}`; });
  }

  // ----- Practice: a menu of every activity, open any day. On weekdays, today's own four steps open as steps (so
  // they get checked off); anything else opens here as extra practice. Extra practice never changes the plan or streak. -----
  const FREE = { 1: "sentences", 2: "story", 3: "writing", 4: "speaking", 5: "retell" };
  const FREE_KEYS = ["reading", "verbs", ...Object.values(FREE)];
  const freeName = (a) => FREE_KEYS.includes(a) ? t("pr_" + a) : "";
  const PRACTICE = [
    ["pr_g_speak", "jade", ["story", "speaking", "retell"]], ["pr_g_write", "rosa", ["sentences", "writing", "diario"]],
    ["pr_g_words", "gold", ["cards", "verbs", "reading"]], ["pr_g_check", "blue", ["mistakes", "sheets", "test"]]];
  function practiceHref(a) {
    const own = { cards: "#review", diario: "#diario", mistakes: "#mistakes", sheets: "#sheets", test: "#test" }[a]; if (own) return own;
    const step = isWeekend(new Date()) ? 0 : a === "reading" ? 2 : a === "verbs" ? 3 : FREE[todaysFocusDow()] === a ? 4 : 0;
    return step ? "#today/" + step : "#practice/" + a;
  }
  function renderPractice(a) {
    if (FREE_KEYS.includes(a)) {
      const dow = Number(Object.keys(FREE).find((d) => FREE[d] === a)) || 0, id = dow ? "focus" : a;
      app().innerHTML = `<section class="page center today working">
        <div class="pageback"><a class="iconbtn" href="#practice" aria-label="${t("back_plain")}" title="${t("back_plain")}">${ICON.back}</a></div>
        <h1><span class="h-${id}">${esc(freeName(a))}.</span></h1>
        <p class="lede">${t(a === "reading" ? "practice_read" : "practice_counts")}</p>
        ${a === "reading" ? `<div class="controls"><button class="cta" data-act="log-time">${t("practice_log")}</button></div>` : ""}
        <div class="panel">${stepPanel(id, dow ? { ...focusInfo(dow), free: true } : null)}</div></section>`;
      return;
    }
    app().innerHTML = `<section class="page"><div class="wrap"><div class="center"><h1>${t("practice_title")}</h1><p class="lede">${t("practice_lede")}</p></div>
      <div class="prgrid">${PRACTICE.map(([g, col, items]) => `<section style="--c:var(--${col})"><h2>${t(g)}</h2>${items.map((x) => { const h = practiceHref(x);
        return `<a class="card pritem" href="${h}"><div><b>${t("pr_" + x)}${/^#today/.test(h) ? ` <i>${t("practice_today")}</i>` : ""}</b><span>${t("pr_" + x + "_d")}</span></div><em aria-hidden="true">→</em></a>`; }).join("")}</section>`).join("")}</div></div></section>`;
  }
  // Extra practice counts as study time while you're on the page: the time between one tap (or key) and the next, or a
  // running story timer. More than 5 quiet minutes counts as being away. Reading has its own "log" button instead.
  let freeAt = 0, freeMs = 0;
  const onFree = () => { const r = route(); return r.page === "practice" && FREE_KEYS.includes(r.a) && r.a !== "reading"; };
  function freeSave() { if (freeMs < 1000) return; const ms = freeMs; freeMs = 0; setField(dayKey(), "extraMs", (getDay().extraMs || 0) + ms); save(); }
  function freeActive() {
    if (!onFree()) return;
    const now = Date.now(), gap = now - freeAt; if (freeAt && gap > 0 && gap <= 5 * MIN) freeMs += gap;
    freeAt = now; if (freeMs >= 20000) freeSave();
  }
  function freeStop() { freeSave(); freeAt = 0; }
  for (const ev of ["pointerdown", "keydown", "input", "touchmove"]) document.addEventListener(ev, freeActive, { capture: true, passive: true });

  // ----- Week -----
  function planList() {
    const cur = planWeek(), start = planStart(), from = addWeeks(start, Math.floor(Math.max(0, cur.n) / PLAN.weeks.length) * PLAN.weeks.length);
    return `<details class="card plan" id="plan"><summary><h3>${t("plan_title")}</h3></summary><p class="sub">${t("plan_sub")}</p><ol>${PLAN.weeks.map((_, i) => {
      const w = planWeek(addWeeks(from, i)), now = w.n === cur.n, tp = PLAN.topics[w.id];
      return `<li class="${now ? "now" : w.n < cur.n ? "past" : ""}"><small>${esc(fmtDate(w.monday, { month: "short", day: "numeric" }))}</small><a href="#sheets/${w.id}"><b lang="es">${w.review ? `${t("plan_review")}: ` : ""}${esc(tp.es)}</b>${S.lang === "es" ? "" : `<span>${esc(tp.en)}</span>`}</a></li>`; }).join("")}</ol></details>`;
  }
  function renderWeek() {
    const today = dayKey();
    app().innerHTML = `<section class="page"><div class="wrap"><div class="center"><h1>${t("week_title")}</h1><p class="lede">${t("week_lede")}</p></div>
      <div class="weekgrid">${weekDays().map((d) => {
        const k = dayKey(d), fi = focusInfo(d.getDay(), d), st = dayStatus(k), isToday = k === today;
        const usingToday = todaysFocusDow() === d.getDay();
        return `<div class="card wday ${isToday ? "today" : ""}"><small>${esc(fmtDate(d, { weekday: "long", month: "short", day: "numeric" }))}${st === "full" ? " · ✓" : ""}</small>
          <h3>${esc(fi.title)}</h3><p class="assign">${fi.desc}</p>${paperNote(fi.paper)}
          ${!isWeekend(new Date()) ? (usingToday ? `<p class="hint">${t("doing_today")}</p>` : `<button class="btn" data-act="swap" data-dow="${d.getDay()}">${t("do_today")}</button>`) : `<a class="btn" href="#practice/${FREE[d.getDay()]}">${t("practice_this")}</a>`}</div>`;
      }).join("")}</div>
      <p class="hint center">${t("week_note")}</p>${planList()}</div></section>`;
  }

  // ----- Progress -----
  function renderProgress(month) {
    const { cur, best } = streaks();
    const cards = Object.values(S.cards);
    const learned = cards.filter((c) => c.state === "review").length;
    const wk = Date.now() - 7 * DAY;
    const newThisWeek = S.log.filter((l) => l.t >= wk && l.nw).length;
    const rate = (from, to) => { const r = S.log.filter((l) => l.rev && l.t >= from && l.t < to); return r.length ? Math.round(r.filter((l) => l.g > 1).length / r.length * 100) : null; };
    const thisRate = rate(Date.now() - 7 * DAY, Infinity), lastRate = rate(Date.now() - 14 * DAY, Date.now() - 7 * DAY);
    const rateTrend = thisRate == null ? t("no_reviews_yet") : lastRate == null ? t("this_week") : thisRate >= lastRate ? t("up_from", { n: lastRate }) : t("down_from", { n: lastRate });

    // calendar month, starting December 2026
    const now = new Date();
    let ym = month && /^\d{4}-\d{2}$/.test(month) ? month : `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    if (ym < CAL_START) ym = CAL_START;
    const [y, m] = ym.split("-").map(Number);
    const prev = m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`, next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
    const thisYm = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    let cal = [...T().wd_short.slice(1), T().wd_short[0]].map((d) => `<div class="h">${d}</div>`).join("");
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    cal += `<div class="d blank"></div>`.repeat(lead);
    const dim = new Date(y, m, 0).getDate();
    for (let dd = 1; dd <= dim; dd++) {
      const d = new Date(y, m - 1, dd), k = dayKey(d), ms = studyMs(k);
      // Weekends never break a streak: they show as studied, today, or a rest day.
      const st = !isWeekend(d) ? dayStatus(k) : ms >= MIN ? "wkd" : k === dayKey() ? "today" : "off";
      cal += `<div class="d ${st}" title="${esc(t("legend_" + st))}${ms ? " · " + fmtHM(ms) : ""}">${dd}</div>`;
    }

    // where to focus
    const since = Date.now() - 30 * DAY, tally = {};
    for (const s of S.struggles.filter((x) => x.t >= since)) {
      const key = s.kind === "verb" ? `${s.inf}|${s.tense}` : `w|${s.text}`;
      tally[key] = tally[key] || { n: 0, s, forms: new Set() }; tally[key].n++; if (s.form) tally[key].forms.add(s.form);
    }
    const weak = Object.values(tally).map((x) => ({ n: x.n, html: x.s.kind === "verb" ? `${esc(tenseName(x.s.tense))} · <b>${esc(x.s.inf)}</b> <span>(${esc([...x.forms].slice(0, 3).join(", "))})</span>` : `<b>${esc(x.s.text)}</b>` }))
      .concat(window.LevelTest.focusRows())
      .concat(window.Mistakes.focusRows())
      .concat(cards.filter((c) => c.lapses >= 2).map((c) => ({ n: c.lapses, html: `<b>${esc(c.es)}</b> <span>(${t("flashcard")})</span>` })))
      .sort((a, b) => b.n - a.n).slice(0, 7);
    const maxN = Math.max(1, ...weak.map((w) => w.n));

    // verbs practiced
    const vc = {};
    for (const d of Object.values(S.days)) for (const v of d.verbs || []) if (v) vc[norm(v)] = (vc[norm(v)] || 0) + 1;
    const verbs = Object.entries(vc).sort((a, b) => b[1] - a[1]);

    const days = weekDays();
    app().innerHTML = `<section class="page"><div class="wrap">
      <div class="center"><h1>${t("progress_title")}</h1><p class="lede">${t("progress_lede")}</p></div>
      ${statTiles()}
      ${window.LevelTest.progressCard()}
      ${window.Mistakes.progressCard()}
      <div class="cards2">
        <div class="card"><div class="calhead"><h3>${esc(T().months[m - 1])} ${y}</h3><span>${ym > CAL_START ? `<a href="#progress/${prev}">‹</a>` : ""}${ym < thisYm ? `<a href="#progress/${next}">›</a>` : ""}</span></div>
          <p class="sub">${t("cal_sub")}</p><div class="cal">${cal}</div>
          <div class="legend"><span><i class="full"></i>${t("legend_full")}</span><span><i class="cards"></i>${t("legend_cards")}</span><span><i class="missed"></i>${t("legend_missed")}</span><span><i class="wkd"></i>${t("legend_wkd")}</span></div></div>
        <div class="card weak"><h3>${t("where_focus")}</h3><p class="sub">${t("where_focus_sub")}</p>
          ${weak.length ? weak.map((w) => `<div class="row"><div>${w.html}</div><div class="bar"><i style="width:${Math.round(w.n / maxN * 100)}%"></i></div></div>`).join("") : `<p class="hint">${t("where_focus_none")}</p>`}</div>
      </div>
      <div class="cards2">
        <div class="card studytime"><h3>${t("st_title")}</h3><p class="sub">${t("st_sub")}</p>
          <div class="row"><span>${t("st_today")}</span><b>${fmtHM(studyMs(dayKey()))}</b></div>
          <div class="row"><span>${t("st_week")}</span><b>${fmtHM(studyBetween(mondayOf().getTime(), mondayOf().getTime() + 7 * DAY))}</b></div>
          <div class="row"><span>${t("st_month")}</span><b>${fmtHM(studyBetween(new Date(now.getFullYear(), now.getMonth(), 1).getTime(), new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime()))}</b></div>
          <div class="row"><span>${t("st_best")}</span><b>${best}</b></div>
          <div class="row"><span>${t("cards_learned")}</span><b>${learned} <small>· ${t("new_this_week", { n: newThisWeek })}</small></b></div>
          <div class="row"><span>${t("remembered")}</span><b>${thisRate == null ? "–" : thisRate + "%"} <small>· ${rateTrend}</small></b></div>
          <div><button class="btn" data-act="log-time">${t("log_time")}</button></div></div>
        <div class="card week"><h3>${t("this_week")}</h3><p class="sub">${t("this_week_sub")}</p>
          ${days.map((d) => { const k = dayKey(d), st = dayStatus(k), fi = focusInfo(k === dayKey() ? todaysFocusDow(k) : (S.days[k] && S.days[k].focusDay) || d.getDay(), d);
            return `<a class="row ${k === dayKey() ? "t" : ""}" href="${k === dayKey() ? "#today" : "#week"}"><b>${esc(T().weekday[d.getDay()])}</b><span>${esc(fi.title)}${st === "full" ? " ✓" : k === dayKey() ? " · " + t("today_word") : ""}</span></a>`; }).join("")}</div>
        <div class="card"><h3>${t("verbs_practiced")}</h3><p class="sub">${t("verbs_practiced_sub")}</p>
          ${verbs.length ? `<div class="chips">${verbs.map(([v, n]) => `<a class="chip" href="#sheets/verbs/${encodeURIComponent(v)}">${esc(v)}<em>×${n}</em></a>`).join("")}</div>` : `<p class="hint">${t("verbs_none")}</p>`}</div>
      </div></div></section>`;
  }

  // ----- Start today over: clears today's timers, steps and answers (cards and words you added stay) -----
  // Clears today's progress (timers, finished steps, today's flashcard answers, plants earned today).
  // There's no button for it any more; it ran once, on request, on December 19, 2026 (see oneTimeReset).
  function resetToday() {
    const k = dayKey(), from = startOfDay(), now = Date.now(), d = getDay(), before = d.before || {};
    const todays = S.log.filter((l) => l.t >= from);
    for (const id of new Set(todays.map((l) => l.id))) {
      const c = S.cards[id]; if (!c) continue;
      if (before[id]) Object.assign(c, before[id]);
      else if (todays.some((l) => l.id === id && l.nw)) Object.assign(c, { state: "new", due: 0, ivl: 0, reps: 0 });
      else { c.due = c.state === "learning" ? now : Math.min(c.due, from); c.reps = Math.max(0, c.reps - todays.filter((l) => l.id === id).length); }
      c.updated = now;
    }
    S.log = S.log.filter((l) => l.t < from);
    S.struggles = S.struggles.filter((x) => x.t < from);
    S.plantsGone = S.plantsGone || {};
    for (const [id, day] of Object.entries(S.garden)) if (day === k) { delete S.garden[id]; S.plantsGone[id] = now; }
    (S.resets = S.resets || []).push({ day: k, from, to: now });
    delete S.days[k]; getDay().resetAt = now;
    breakState = null; roundState = null; focusOn = false; lastSession = null; practice = false; current = null; flipped = false;
    window.Sound.alarmStop(); window.Sound.stopBg();
    save(); toast(t("reset_done"));
    if (location.hash !== "#today") location.hash = "#today"; else render();
  }

  // A one-time fresh start for December 19, 2026, asked for when the "Start today over" button was removed.
  // It runs a few seconds after the page opens (after syncing), and only if nothing was done today after
  // this version was published and no other device has already done it.
  const RESET_DAY = "2026-12-19", RESET_PUBLISHED = 1797689383000;
  function oneTimeReset() {
    if (dayKey() !== RESET_DAY) return;
    if ((S.resets || []).some((r) => r.day === RESET_DAY && r.to >= RESET_PUBLISHED)) return;
    const d = S.days[RESET_DAY]; if (!d) return;
    const after = (ts) => (ts || 0) >= RESET_PUBLISHED;
    const busy = S.log.some((l) => after(l.t)) || after(d.bupd) || after(d.resetAt)
      || Object.values(d.upd || {}).some(after) || Object.values(d.timers || {}).some((x) => x && (after(x.at) || after(x.since)));
    if (busy) return;
    resetToday();
  }

  // Cards that taught the same thing become one (see js/tidy.js).
  const tidyCards = () => window.Tidy.run(S, cardKey);
  // At opening, wait for a fresh sync first, so an old copy on this device can't overwrite newer progress.
  function tidyAfterSync() {
    const last = Number(localStorage.getItem("estudio.lastSync") || 0);
    if (last && Date.now() - last > 60 * 1000) return;
    if (tidyCards()) { save(); if (!document.activeElement || !document.activeElement.matches("input, textarea")) render(); }
  }

  // ----- Welcome: the first page of the day -----
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  function firstOpenStep() { const d = getDay(); return STEPS.find((s) => !d.blocks[s]) || null; }
  function stepLabel(s) { return s === "focus" ? focusInfo(todaysFocusDow()).title : stepName(s); }
  const flagsW = () => Math.max(1440, window.innerWidth);
  window.addEventListener("resize", () => {
    const f = $(".land .flags"), box = `0 0 ${flagsW()} 230`; if (!f || f.getAttribute("viewBox") === box) return;
    f.setAttribute("viewBox", box); f.innerHTML = window.EstudioScene.flagsSVG(flagsW());
  });
  function renderWelcome() {
    const SC = window.EstudioScene, now = new Date(), k = SC.sceneFor(now.getHours()), P = SC.SCENES[k];
    const { cur } = streaks(), f = SC.frase(), weekend = isWeekend(now), next = weekend ? null : firstOpenStep();
    const eyebrow = cap(fmtDate(now, { weekday: "long", month: "long", day: "numeric" })) + (cur ? " · " + t("streak_eyebrow", { n: cur }) : "");
    const hint = weekend ? t("weekend_hint") : !next ? t("all_done_hint") : "";
    app().innerHTML = `<section class="page welcome-page"><div class="land" style="--sky:${P.sky}">
      <svg class="flags" viewBox="0 0 ${flagsW()} 230" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${SC.flagsSVG(flagsW())}</svg>
      <svg class="lscene" viewBox="0 0 1440 900" preserveAspectRatio="${innerWidth <= 760 ? "xMaxYMax" : "xMidYMax"} slice" aria-hidden="true">${SC.sceneSVG(k)}</svg>
      <div class="top"><a class="word" href="#welcome"><img class="dalia" src="icons/dahlia.svg?v=20261226f" alt="">estudio</a><a href="#home">${t("nav_home")}</a><a href="#today">${t("nav_today")}</a><a href="#review">${t("nav_review")}</a><a href="#sheets">${t("nav_sheets")}</a><a href="#patio">${t("nav_patio")}</a><a class="qa-link" data-act="quick-add">+ ${t("quick_add")}</a></div>
      <div class="copy">
        <div class="eyebrow">${esc(eyebrow)}</div>
        <h1 class="hi">${P.hi}</h1>
        ${askName() ? `<form class="frase namebox" data-form="welcome-name"><label class="lab" for="wname">${t("welcome_name_q")}</label><input id="wname" name="name" autocomplete="given-name" autocapitalize="words" maxlength="40" placeholder="${t("welcome_name_ph")}"><p class="nb-hint">${t("welcome_name_hint")}</p></form>` : `<div class="frase"><span class="lab">${t("frase_label")}</span><div class="es">${esc(f.es)}</div><div class="en">${esc(f.en)}</div>${f.ex ? `<div class="note"><i>${esc(f.ex)}</i><br>${esc(f.exen)}</div>` : ""}<div class="note"><a data-act="save-frase">${t("save_it")}</a></div></div>`}
        <div class="go"><button class="vamos" data-act="vamos">${t("vamonos")} <i>→</i></button>${hint ? `<p class="hint">${hint}</p>` : ""}${needsSignIn() ? `<a class="signin-link" data-act="signin">${t("signin_link")}</a>` : ""}</div>
      </div></div></section>`;
  }
  // Sign in / create an account: a pop-up with the account box (on the Settings page, it scrolls to the box there).
  function signInModal() {
    const here = route().page === "settings" && $("#sync-box");
    if (here) { closeModal(); here.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    openModal(`<div id="sync-box" class="acct"></div>`, () => window.EstudioSync.renderBox());
  }
  const needsSignIn = () => !!(window.EstudioSync && window.EstudioSync.needsSignIn && window.EstudioSync.needsSignIn());
  // First visit, not signed in: one friendly message about making an account. It never comes back.
  function askAccount() {
    if (S.settings.accountAsked || !needsSignIn() || route().page === "welcome" || $("#modal").classList.contains("on") || runningStep()) return;
    S.settings.accountAsked = true; save();
    openModal(`<h3>${t("ask_title")}</h3><p class="sub">${t("ask_body")}</p>
      <div class="row wrap"><button class="cta" data-act="signin">${t("create_or_sign")}</button><button class="btn" data-close>${t("ask_later")}</button></div>
      <p class="hint">${t("ask_hint")}</p>`);
  }
  // First visit: the welcome page asks for your name (you can skip it). Asked only once.
  const askName = () => !(S.settings.name || "").trim() && !S.settings.nameAsked;
  function vamos() {
    const box = $("#wname");
    if (box && askName()) {
      const n = box.value.trim().slice(0, 40); box.blur();
      if (n) S.settings.name = n;
      S.settings.nameAsked = true; S.settings.at = Date.now(); save();
    }
    const land = $(".land"); if (land) land.classList.add("leaving");
    setTimeout(() => { location.hash = "#home"; }, 550);
  }
  function saveFrase() {
    const f = window.EstudioScene.frase(), es = f.es.replace(/\n/g, " ");
    const res = addCard({ en: f.en, es, ex: f.ex || "", tag: "frases" });
    const c = Object.values(S.cards).find((x) => norm(x.es) === norm(es));
    if (c && res === "ok") { c.note = f.note; save(); }
    toast(res === "ok" ? t("qa_added", { w: esc(es) }) : t("qa_have", { w: esc(es) }));
  }
  addEventListener("resize", () => { const sc = $(".lscene"); if (sc) sc.setAttribute("preserveAspectRatio", (innerWidth <= 760 ? "xMaxYMax" : "xMidYMax") + " slice"); });

  // ----- Home: the master overview -----
  // A different hello each time you open Home (only ones that fit the time of day).
  const GREETINGS = [
    ["¡Hola{n}!", "Hi!"], ["¡Qué onda{n}!", "What's up!"], ["¡Quiubo{n}!", "Hey, how's it going!"], ["¿Qué tal{n}?", "How are you doing?"],
    ["¿Cómo amaneciste{n}?", "How did you wake up today?", "m"], ["¡Buenos días{n}!", "Good morning!", "m"], ["¡Buenas tardes{n}!", "Good afternoon!", "a"], ["¡Buenas noches{n}!", "Good evening!", "n"],
    ["¡Qué gusto verte{n}!", "So good to see you!"], ["¡Ánimo{n}!", "You've got this!"], ["¡Échale ganas{n}!", "Give it your all!"], ["¡A darle{n}!", "Let's do this!"],
    ["¡Vamos con todo{n}!", "Let's go all in!"], ["¡Paso a paso{n}!", "One step at a time!"], ["¡Tú puedes{n}!", "You can do it!"], ["¡Arriba{n}!", "Let's go!"],
    ["¡Qué bueno que viniste{n}!", "So glad you're here!"], ["¡Poco a poco se anda lejos{n}!", "Little by little, you go far!"],
    ["¡Ya merito es fin de semana{n}!", "The weekend's almost here!", "thu-fri"], ["¡Feliz fin de semana{n}!", "Happy weekend!", "weekend"],
  ];
  let greetPick = null;
  function greeting(name) {
    const now = new Date(), h = now.getHours(), dow = now.getDay(), wk = isWeekend(now);
    const fits = (g) => !g[2] || (g[2] === "m" && h >= 5 && h < 12) || (g[2] === "a" && h >= 12 && h < 19) || (g[2] === "n" && (h >= 19 || h < 5))
      || (g[2] === "thu-fri" && (dow === 4 || dow === 5)) || (g[2] === "weekend" && wk);
    if (!greetPick || !fits(greetPick)) { const ok = GREETINGS.filter(fits); greetPick = ok[Math.floor(Math.random() * ok.length)]; }
    return { es: greetPick[0].replace("{n}", name ? ", " + name : ""), en: greetPick[1] };
  }
  function renderHome() {
    const now = new Date(), day = getDay(), weekend = isWeekend(now);
    const SC = window.EstudioScene, hi = SC.SCENES[SC.sceneFor(now.getHours())].hi.replace(/<\/?em>/g, "").replace(".", "");
    const counts = queueCounts();
    const plants = weekend ? [] : dayPlants();
    const first = weekend ? -1 : STEPS.findIndex((s) => !day.blocks[s]);
    const fi = focusInfo(todaysFocusDow());
    const name = (S.settings.name || "").trim();
    const doc = (s, i) => {
      let sub = "";
      if (s === "cards") sub = counts.due + counts.new ? t("doc_cards", { due: counts.due, new: counts.new }) : t("doc_cards_none");
      else if (s === "reading") sub = t("doc_reading");
      else if (s === "verbs") { const vs = (day.verbs || []).filter(Boolean); sub = t("doc_verbs") + (vs.length ? " " + t("doc_verbs_set", { verbs: esc(vs.join(", ")) }) : ""); }
      else sub = esc(fi.desc.replace(/<[^>]+>/g, "").split(/(?<=[.!?])\s(?=[A-ZÁÉÍÓÚÑ¿¡])/)[0]);
      const g = Math.max(growth(s), 0.12), done = !!day.blocks[s];
      const going = !done && elapsedOf(timer(s)) > 0;
      return `<${done ? "div" : "button"} class="doc ${done ? "done" : ""}" ${done ? "" : `data-act="begin" data-id="${s}"`} style="--c:var(--${["blue", "rosa", "gold", "jade"][i]})">
        <div class="ico">${plants[i] ? varietySvg(plants[i], g, bloomsFor(s)) : ""}</div>
        <div class="txt"><b><em>${i + 1}.</em> ${esc(stepLabel(s))}${done ? " ✓" : ""}</b><small>${sub}</small>${s === "focus" && fi.paper ? `<span class="pen">${esc(fi.paper.replace(/<[^>]+>/g, ""))}</span>` : ""}
        <span class="min">${minsOf(s)} ${t("min")}${done ? "" : going ? ` · ${fmtTime(remaining(s))} ${t("left_word")}` : ""}</span></div></${done ? "div" : "button"}>`;
    };
    const left = STEPS.filter((s) => !day.blocks[s]);
    const leftMs = left.reduce((n, s) => n + Math.max(0, blockDur(s) - elapsedOf(timer(s))), 0) + Math.max(0, left.length - 1) * BREAK_MS;
    const doneAt = new Date(Date.now() + leftMs).toLocaleTimeString(S.lang === "es" ? "es-MX" : "en-US", { hour: "numeric", minute: "2-digit" });
    const startBtn = first < 0 ? `<a class="cta" href="#today">${t("all_done_btn")}</a>`
      : `<button class="cta" data-act="begin" data-id="${STEPS[first]}">${t(elapsedOf(timer(STEPS[first])) > 0 || first > 0 ? "continue_step" : "start_step", { n: first + 1, name: esc(stepLabel(STEPS[first])) })}</button>`;
    const f = SC.frase();
    app().innerHTML = `<section class="page"><div class="wrap">
      <div class="eyebrow">${esc(cap(fmtDate(now, { weekday: "long", month: "long", day: "numeric" })))}</div>
      ${(() => { const g = greeting(name); return `<h1 class="hello plan" title="${esc(g.en)}">${esc(g.es)}</h1><p class="greet-en">${esc(g.en)}</p>`; })()}
      <p class="lede plan-lede">${weekend ? t("plan_h_weekend_noname") : t("plan_h_noname")}.${name ? "" : ` <a data-act="set-name">${t("add_name")}</a>`}</p>
      ${weekend ? `<div class="hpanel plan"><h2>${t("weekend_title")}</h2><p class="sub">${t("weekend_body")}</p><div class="begin"><span>${t("weekends_off")}</span><a class="cta" href="#practice">${t("practice_btn")}</a></div></div>`
      : `<div class="hpanel plan"><h2>${t("todays_study")}</h2><p class="sub">${t("study_sub", { day: esc(cap(T().weekday[now.getDay()])), n: totalMins() })}. ${first < 0 ? "" : t("pick_step_hint")}</p>
        <div class="begin top"><span>${first < 0 ? t("all_done_hint") : t("done_around", { time: esc(doneAt) })}<br>${t("weekends_off")}</span>${startBtn}</div>
        <div class="docs">${STEPS.map(doc).join("")}</div></div>`}
      ${weekend ? "" : `<a class="card dcard" href="#practice"><div><b>${t("practice_title")}</b><span>${t("practice_card")}</span></div><em aria-hidden="true">→</em></a>`}
      ${window.Coach.homeCard()}
      ${statTiles()}
      ${window.LevelTest.homeCard()}
      <div class="quote wide"><small class="lab">${t("frase_label")}</small><b>${esc(f.es)}</b><small>${esc(f.en)}</small>${f.ex ? `<p class="fex"><i>${esc(f.ex)}</i><small>${esc(f.exen)}</small></p>` : ""}<a data-act="save-frase">${t("save_it")}</a></div>
      <div class="themepick"><span>${t("theme_label")}</span>${THEMES.map((k) => `<button class="pill ${themePick() === k ? "on" : ""}" data-act="theme" data-k="${k}">${t("theme_" + k)}</button>`).join("")}</div>
      </div></section>`;
  }

  // ----- Patio (the garden) -----
  function renderGarden() {
    const V = window.PLANT_VARIETIES, weekend = isWeekend(new Date());
    const day = getDay(), plants = weekend ? [] : dayPlants();
    const firstOpen = STEPS.findIndex((s) => !day.blocks[s]);
    const colors = ["blue", "rosa", "gold", "jade"];
    const big = (v) => v.es, small = (v) => (S.lang === "es" ? "" : v.en);
    const shelf = weekend ? `<p class="lede center" style="margin-top:30px">${t("garden_weekend")}</p>` : `<div class="patio-scene">
      <div class="wall"><div class="arch"></div><div class="shelf">${STEPS.map((s) => `<div class="pot" data-plant="${s}"></div>`).join("")}</div></div>
      <div class="ledge"></div><div class="floor"></div></div>
      <div class="plabels">${STEPS.map((s, i) => { const done = day.blocks[s], g = growth(s), v = plants[i];
        let st = done ? t("pl_grown") : g > 0 ? t("pl_growing") : i === firstOpen ? t("pl_next") : t("pl_later");
        if (s === "reading" && (day.chunks || 0) > 0) st = t("pl_words_n", { n: day.chunks });
        const later = !done && g === 0 && i !== firstOpen;
        return `<div><b>${esc(big(v))}</b><span>${small(v) ? esc(small(v)) + " · " : ""}${esc(stepLabel(s))}</span><em class="${later ? "later" : ""}" style="background:var(--${colors[i]})">${esc(st)}</em></div>`; }).join("")}</div>`;
    const have = V.filter((v) => S.garden[v.id]).length;
    app().innerHTML = `<section class="page"><div class="wrap">
      <div class="center"><h1>${t("patio_title")}</h1><p class="lede">${t("patio_lede")}</p></div>
      ${shelf}
      <div class="ghhead"><h2>${t("greenhouse")}</h2><span>${t("varieties", { n: have, m: V.length })}</span></div>
      <div class="ghgrid">${V.map((v) => { const when = S.garden[v.id];
        return `<div class="gh ${when ? "" : "locked"}"><div class="art">${window.drawVariety(v, 1)}</div><b>${when ? esc(v.es) : "?"}</b><small>${when ? (S.lang === "es" ? "" : esc(v.en) + " · ") + t("grown_on", { d: esc(fmtDate(fromKey(when), { month: "short", day: "numeric" })) }) : t("not_found")}</small></div>`; }).join("")}</div>
    </div></section>`;
  }

  // ----- Quick add: a word or phrase from anywhere, checked and defined by Claude -----
  let qa = { reading: false, cur: null, token: 0 };
  function quickAdd(opts = {}) {
    // Words added with the + button count toward reading too, while you're on the reading step.
    const onReading = runningStep() === "reading" || (route().page === "today" && !isWeekend(new Date()) && firstOpenStep() === "reading");
    qa = { reading: !!opts.reading || onReading, cur: null, token: 0 };
    openModal(`<h3 class="qa-title">${t(qa.reading ? "save_word" : "quick_add")}</h3><p>${t("qa_help")}</p>
      <form class="qa-form" data-form="qa"><input id="qa-in" name="q" placeholder="${t("qa_ph")}" autocomplete="off" autocapitalize="off" spellcheck="false" required><button>${t("qa_go")}</button></form>
      <div id="qa-res"></div><div class="qa-recent" id="qa-recent"></div>`, null, "qa-card");
    qaRecent();
  }
  function qaRecent() {
    const el = $("#qa-recent"); if (!el) return;
    const words = todaysWords().filter((c) => c.tag !== "verbos").slice(-8).reverse();
    const n = getDay().chunks || 0;
    el.innerHTML = (qa.reading ? `<small>${t("saved_n", { n, m: MIN_WORDS })}</small>` : "") + (words.length ? `<small>${t("qa_today")}</small>${words.map((c) => `<span>${esc(c.es)}</span>`).join("")}` : "");
  }
  async function qaLookup(raw, picked) {
    const typed = String(raw || "").trim(); if (!typed) return;
    const my = ++qa.token, res = $("#qa-res"); if (!res) return;
    res.innerHTML = `<div class="qa-wait">${t("qa_looking", { w: esc(typed) })}<span class="dots"></span></div>`;
    const out = window.EstudioSync && window.EstudioSync.lookup ? await window.EstudioSync.lookup(typed) : { status: "offline" };
    if (my !== qa.token || !$("#qa-res")) return; // a newer lookup started, or the window closed
    if (out.status !== "ok") return qaManual(typed, out.code === "not_allowed" ? "qa_paid" : out.status === "signin" ? "qa_signin" : out.status === "offline" ? "qa_offline" : "qa_error");
    const d = out.data;
    const alts = (d.alternatives || []).filter((a) => a && norm(a) !== norm(typed)).slice(0, 3);
    if (d.not_spanish) {
      $("#qa-res").innerHTML = `<div class="qa-sug"><span class="ic">?</span><div>${t("qa_notes", { lang: esc(d.not_spanish) })}<small><a data-act="qa-keep" data-w="${esc(typed)}">${t("qa_keep")}</a></small></div></div>`;
      return;
    }
    if (d.unsure && alts.length && !picked) {
      $("#qa-res").innerHTML = `<div class="qa-sug"><div>${alts.map((a) => t("qa_didyou", { w: esc(a) })).join(` <small style="display:inline">${t("qa_or")}</small> `)}
        <small>${t("qa_typed", { w: esc(typed) })} <a data-act="qa-keep" data-w="${esc(typed)}">${t("qa_keep")}</a></small></div></div>`;
      return;
    }
    const word = d.corrected || typed;
    qa.cur = { es: word, en: d.meaning_en || "", ex: d.example_es || "", note: d.note || "" };
    const meta = [d.kind === "phrase" ? t("qa_phrase") : d.pos, d.register].filter(Boolean).join(" · ");
    $("#qa-res").innerHTML = `${d.changed && norm(word) !== norm(typed) ? `<div class="qa-fix">✓ ${t("qa_fixed", { a: esc(typed), b: esc(word) })}</div>` : ""}
      <div class="qa-word"><b>${esc(word)}</b><span>${esc(meta)}</span></div>
      <div class="qa-en">${esc(d.meaning_en)}</div>
      ${d.example_es ? `<div class="qa-ex"><i>${esc(d.example_es)}</i><small>${esc(d.example_en || "")}</small></div>` : ""}
      ${d.note ? `<div class="qa-note-txt">${esc(d.note)}</div>` : ""}
      ${d.unsure ? `<div class="qa-note-txt">${t("qa_unsure")}</div>` : ""}
      <input class="qa-in" id="qa-where" placeholder="${t("qa_where")}" autocomplete="off">
      <button class="cta qa-add" data-act="qa-add">${t("qa_add")}</button>`;
  }
  function qaManual(word, msgKey) {
    qa.cur = { es: String(word).trim(), manual: true };
    const res = $("#qa-res"); if (!res) return;
    res.innerHTML = `${msgKey ? `<div class="qa-off">${t(msgKey)}</div>` : ""}
      <div class="qa-word"><b>${esc(qa.cur.es)}</b><span>${t("qa_yours")}</span></div>
      <input class="qa-in" id="qa-mean" placeholder="${t("qa_mean_ph")}" autocomplete="off">
      <input class="qa-in" id="qa-ex" placeholder="${t("qa_ex_ph")}" autocomplete="off">
      <input class="qa-in" id="qa-where" placeholder="${t("qa_where")}" autocomplete="off">
      <button class="cta qa-add" data-act="qa-add">${t("qa_add")}</button>`;
    const m = $("#qa-mean"); if (m) m.focus();
  }
  function qaAdd() {
    const c = qa.cur; if (!c) return;
    const v = (id) => { const el = $("#" + id); return el ? el.value.trim() : ""; };
    if (c.manual) { c.en = v("qa-mean"); c.ex = v("qa-ex"); }
    c.where = v("qa-where");
    if (!c.en) { const m = $("#qa-mean"); if (m) m.focus(); return; }
    checkSimilar(c, $("#qa-res"), (used) => qaSave(c, used));
  }
  function qaSave(c, used) {
    const where = c.where;
    const res = used ? "used" : addCard({ en: c.en, es: c.es, ex: c.ex, tag: qa.reading ? "lectura" : "calle" });
    if (res === "need_fields") { toast(t(res)); return; }
    const card = used || Object.values(S.cards).find((x) => norm(x.es) === norm(c.es));
    if (card && res === "ok") { if (c.note) card.note = c.note; if (where) card.where = where; card.updated = Date.now(); }
    const d = getDay();
    if (card) d.words = [...new Set([...(d.words || []), card.id])];
    let msg = used ? t("sim_done", { w: esc(used.es) }) : res === "exists" ? t("qa_have", { w: esc(c.es) }) : t("qa_added", { w: esc(c.es) });
    if (qa.reading) {
      // A word you already have still counts: you found it in your book.
      d.chunks = (d.chunks || 0) + 1;
      if (d.chunks >= MIN_WORDS && !d.blocks.reading && elapsedOf(timer("reading")) >= blockDur("reading")) { setBlock("reading", true); setTimeout(() => finishLive("reading"), 60); }
      msg = t("qa_added_reading", { w: esc(c.es), n: d.chunks });
    }
    save(); toast(msg);
    qa.cur = null; $("#qa-res").innerHTML = ""; const inp = $("#qa-in"); if (inp) { inp.value = ""; inp.focus(); }
    qaRecent();
    if ($("#focus").classList.contains("on")) { renderOverlays(); updatePlants(); } else render();
  }

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    const el = $("#toast"); el.innerHTML = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target.id === "modal") { closeModal(); return; }
    const el = e.target.closest("[data-act]"); if (!el) return;
    const act = el.dataset.act, id = el.dataset.id;
    if (act === "begin") beginStep(id);
    else if (act === "log-time") openLog();
    else if (act === "unlog") { setField(dayKey(), "logs", (getDay().logs || []).filter((l) => l.id !== id)); save(); closeModal(); openLog(); render(); }
    else if (act === "voice") voiceModal();
    else if (act === "voice-pick") { S.settings.voice = el.dataset.uri; S.settings.at = Date.now(); save(); voiceSample(); voiceModal(); }
    else if (act === "voice-play") voiceSample(el.dataset.uri);
    else if (act === "set-name") openModal(`<h3>${t("name_q")}</h3><form class="stack" data-form="name"><input name="name" value="${esc(S.settings.name || "")}" autocomplete="given-name" required><div><button class="cta">${t("name_save")}</button></div></form>`);
    else if (act === "enter-focus") { focusOn = true; render(); }
    else if (act === "exit-focus") exitFocus();
    else if (act.startsWith("qk-")) qkMove(act, el);
    else if (act === "try-show") { setField(dayKey(), "try", { a: [], ...((getDay().try || {}).id === planWeek().id ? getDay().try : {}), id: planWeek().id, shown: true }); save(); render(); }
    else if (["qz-next", "qz-retry", "qz-mix", "qz-finish", "qz-new"].includes(act)) qzMove(act);
    else if (act === "pause") { pauseTimer(id); window.Sound.pause(); render(); }
    else if (act === "resume") { startTimer(id); focusOn = id === "reading"; render(); }
    else if (act === "timer-min" || act === "timer-max") {
      S.settings.timerMin = act === "timer-min"; S.settings.at = Date.now(); save();
      $$(".wk").forEach((w) => w.classList.toggle("min", S.settings.timerMin));
    }
    else if (act === "mute") { S.settings.mute = !S.settings.mute; S.settings.at = Date.now(); window.Sound.unlock(); window.Sound.setMuted(S.settings.mute); if (!S.settings.mute) window.Sound.pause(); save(); renderOverlays(); if (!$("#focus").classList.contains("on") && !breakState) render(); }
    else if (act === "theme") { S.settings.theme = el.dataset.k; S.settings.at = Date.now(); save(); render(); }
    else if (act === "stop-alarm") { window.Sound.alarmStop(); renderOverlays(); }
    else if (act === "cards-more") moreCards();
    else if (act === "resume-cards") { cardActive(); startTimer("cards"); render(); }
    else if (act === "minus" || act === "plus") { setMins(id, minsOf(id) + (act === "plus" ? 5 : -5)); save(); checkTimers(false); render(); }
    else if (act === "done") { if (elapsedOf(timer(id)) < blockDur(id)) return; setBlock(id, true); pauseTimer(id); save(); finishLive(id); }
    else if (act === "party-close") { partyOn = false; renderParty(); renderOverlays(); if (el.tagName !== "A") render(); }
    else if (act === "undo") { setBlock(id, false); save(); render(); }
    else if (act === "skip-break") { breakState = null; window.Sound.alarmStop(); render(); }
    else if (act === "times") timesModal();
    else if (act === "save-word") quickAdd({ reading: true });
    else if (act === "quick-add") quickAdd({ reading: runningStep() === "reading" });
    else if (act === "qa-pick") { const inp = $("#qa-in"); if (inp) inp.value = el.dataset.w; qaLookup(el.dataset.w, true); }
    else if (act === "qa-keep") qaManual(el.dataset.w);
    else if (act === "qa-add") qaAdd();
    else if (act === "vamos") vamos();
    else if (act === "signin") signInModal();
    else if (act === "save-frase") saveFrase();
    else if (act === "struggle-modal") struggleModal();
    else if (act === "toggle-task") { showTask = !showTask; renderOverlays(); updatePlants(); }
    else if (act === "sound") {
      const K = window.Sound.KINDS; S.settings.sound = K[(K.indexOf(S.settings.sound) + 1) % K.length]; S.settings.at = Date.now(); save();
      if (runningStep()) window.Sound.setBg(S.settings.sound); else window.Sound.stopBg();
      if ($("#focus").classList.contains("on")) { renderOverlays(); updatePlants(); } else render();
    }
    else if (act === "choose-verbs") { setField(dayKey(), "verbs", pickVerbs()); save(); render(); }
    else if (act === "chart") chartModal(el.dataset.v);
    else if (act === "round" && roundState && roundState.n === Number(el.dataset.n)) { const n = roundState.n, long = Date.now() - roundState.since > 20 * 1000; roundState = null; if (long && !(getDay().rounds || []).includes(n)) { setField(dayKey(), "rounds", [...(getDay().rounds || []), n]); save(); } render(); }
    else if (act === "round") { roundState = { n: Number(el.dataset.n), len: Number(el.dataset.m) * MIN, since: Date.now() }; window.Sound.unlock(); window.Sound.start(); ensureTick(); render(); }
    else if (act === "count") { setField(dayKey(), "count", (getDay().count || 0) + 1); save(); render(); }
    else if (act === "count-reset") { setField(dayKey(), "count", 0); save(); render(); }
    else if (act === "swap") { setField(dayKey(), "focusDay", Number(el.dataset.dow)); save(); location.hash = "#today/4"; }
    else if (act === "unswap") { setField(dayKey(), "focusDay", 0); save(); render(); }
    else if (act === "usual") { S.settings.mins[id] = Math.max(5, Math.min(120, S.settings.mins[id] + Number(el.dataset.d))); S.settings.at = Date.now(); save(); render(); }
    else if (act === "flip") flip();
    else if (act === "type-say") { typeIt = false; render(); }
    else if (act === "listen") { if (current && !window.EstudioVoice.say(sayable(el.dataset.w === "ex" ? shownExample : current.es), S.settings.voice)) toast(t("voice_none")); }
    else if (act === "grade") doGrade(Number(el.dataset.g));
    else if (act === "edit-current") { if (current) openEditor(current); }
    else if (act === "edit") openEditor(S.cards[id]);
    else if (act === "delete-card") {
      if (!confirm(t("delete_confirm"))) return;
      delete S.cards[id]; (S.deleted = S.deleted || {})[id] = Date.now(); if (current && current.id === id) current = null; save(); closeModal(); render();
    }
    else if (act === "sim-use") simChoose(Number(el.dataset.i));
    else if (act === "sim-new") simChoose(null);
    else if (act === "review-go") applyReview();
    else if (act === "import-csv") { const file = $("#csv-file").files[0], pasted = $("#csv-text").value; if (file) file.text().then(importCSV); else if (pasted.trim()) importCSV(pasted); }
    else if (act === "export-csv") download(`estudio-cards-${dayKey()}.csv`, ["english,spanish,example,topic", ...Object.values(S.cards).map((c) => [c.en, c.es, c.examples[0] || "", c.tag].map(csvField).join(","))].join("\n"), "text/csv");
    else if (act === "export-json") download(`estudio-backup-${dayKey()}.json`, JSON.stringify(S), "application/json");
  });

  document.addEventListener("submit", (e) => {
    const f = e.target.closest("[data-form]"); if (!f) return;
    e.preventDefault();
    const fd = new FormData(f), kind = f.dataset.form;
    if (kind === "qa") { qaLookup(fd.get("q")); return; }
    if (kind === "typecard") {
      const a = String(fd.get("a") || "").trim(); if (!a || !current) return;
      typedRes = { a, st: window.Mistakes.compare(a, current.es) || "no" }; if (document.activeElement) document.activeElement.blur(); flip(); return;
    }
    if (kind === "qz") { qzCheck(String(fd.get("a") || "")); return; }
    if (kind === "log") {
      const mins = Math.round(Number(fd.get("mins"))); if (!(mins > 0 && mins <= 600)) return;
      setField(dayKey(), "logs", [...(getDay().logs || []), { id: uid(), at: Date.now(), mins, what: fd.get("what") || "other" }]);
      save(); closeModal(); toast(t("logged", { n: mins })); render(); return;
    }
    if (kind === "welcome-name") { vamos(); return; }
    if (kind === "name") { S.settings.name = String(fd.get("name") || "").trim().slice(0, 40); S.settings.at = Date.now(); save(); closeModal(); render(); return; }
    if (kind === "word") checkSimilar({ en: fd.get("en"), es: fd.get("es"), ex: fd.get("ex") }, null, (used) => {
      const res = used ? "exists" : addCard({ en: fd.get("en"), es: fd.get("es"), ex: fd.get("ex"), tag: "lectura" });
      // A word you already have still counts: you found it in your book.
      if (res === "ok" || res === "merged" || res === "exists") {
        const d = getDay(); d.chunks = (d.chunks || 0) + 1;
        const card = used || Object.values(S.cards).find((c) => norm(c.es) === norm(fd.get("es")));
        if (card) d.words = [...new Set([...(d.words || []), card.id])];
        if (d.chunks >= MIN_WORDS && !d.blocks.reading && elapsedOf(timer("reading")) >= blockDur("reading")) { setBlock("reading", true); setTimeout(() => finishLive("reading"), 60); }
        save(); toast(t(res === "exists" ? "added_word_known" : "added_word", { n: d.chunks })); if (!f.isConnected) closeModal(); else { f.reset(); f.querySelector("input").focus(); }
        const hint = f.querySelector(".hint"); if (hint) hint.textContent = t("saved_n", { n: d.chunks, m: MIN_WORDS });
        if (!$("#focus").classList.contains("on")) { closeModal(); render(); } else { renderOverlays(); updatePlants(); }
        if (d.blocks.reading && !breakState) render();
      } else toast(t(res));
    });
    else if (kind === "struggle") {
      const text = fd.get("text"), mean = f.querySelector('[name="meaning"]');
      const res = addStruggle(text, mean.hidden ? "" : fd.get("meaning"));
      const msg = f.parentElement.querySelector("[data-struggle-msg]");
      if (res.needMeaning) { mean.hidden = false; mean.required = true; mean.focus(); msg.innerHTML = t("need_meaning"); return; }
      if (res.ok) { msg.innerHTML = res.msg; toast(res.msg); f.reset(); mean.hidden = true; mean.required = false;
        if (!$("#modal").classList.contains("on")) render(); }
    } else if (kind === "verbs") {
      // saved on change below
    } else if (kind === "recall") {
      setField(dayKey(), "recall", String(fd.get("recall") || "")); setField(dayKey(), "recallDone", true); save(); render(); window.scrollTo(0, 0);
    } else if (kind === "add") {
      checkSimilar({ en: fd.get("en"), es: fd.get("es"), ex: fd.get("ex") }, null, (used) => {
        const res = used ? "used" : addCard({ en: fd.get("en"), es: fd.get("es"), ex: fd.get("ex"), tag: fd.get("tag") });
        if (!f.closest("#modal")) closeModal();
        toast(used ? t("sim_done", { w: esc(used.es) }) : t(res === "ok" || res === "merged" ? "added" : res));
        if (used || res === "ok" || res === "merged") renderCards();
      });
    } else if (kind === "edit") {
      const c = S.cards[f.dataset.id]; if (!c) return;
      c.en = String(fd.get("en")).trim(); c.es = String(fd.get("es")).trim();
      c.examples = String(fd.get("ex")).split("\n").map((s) => s.trim()).filter(Boolean);
      c.updated = Date.now(); save(); closeModal(); if (current && current.id === c.id) pickExample(); render();
    }
  });

  document.addEventListener("input", (e) => { if (e.target.closest('[data-form="typecard"]')) typedDraft = e.target.value; });
  // Monday's "Try it first" boxes save as you type.
  document.addEventListener("input", (e) => {
    if (!e.target.dataset || !e.target.dataset.try) return;
    const d = getDay().try || {}, id = e.target.dataset.id, a = d.id === id ? [...(d.a || [])] : []; a[Number(e.target.dataset.try)] = e.target.value;
    setField(dayKey(), "try", { id, a: [0, 1, 2].map((i) => a[i] || ""), shown: false }); save();
  });
  let typing = null;
  document.addEventListener("input", (e) => {
    const fld = e.target.dataset && e.target.dataset.field;
    if (fld) {
      const val = e.target.value;
      clearTimeout(typing); typing = setTimeout(() => { setField(dayKey(), fld, val); save(); }, 600);
      const wc = $("[data-wc]"); if (wc && fld === "writing") wc.textContent = t("word_count", { n: val.trim().split(/\s+/).filter(Boolean).length });
      const sc = $("[data-sc]"); if (sc && fld === "story") sc.textContent = storyCount(val);
    }
  });
  document.addEventListener("change", (e) => {
    const f = e.target.closest('[data-form="verbs"]');
    if (f) {
      const vals = [0, 1, 2, 3, 4].map((i) => norm(f.querySelector(`[name="v${i}"]`).value));
      setField(dayKey(), "verbs", vals); save();
      const box = e.target.parentElement; const old = box.querySelector(".vnote"); if (old) old.remove();
      box.insertAdjacentHTML("beforeend", verbNote(norm(e.target.value)));
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && route().page === "welcome" && !$("#modal").classList.contains("on") && !e.target.matches("input, textarea, button, a")) { vamos(); return; }
    if (e.key === "Escape") { if ($("#modal").classList.contains("on")) closeModal(); else if (focusOn) exitFocus(); return; }
    if (route().page !== "review" || e.target.matches("input, textarea, select") || $("#modal").classList.contains("on")) return;
    if ((e.key === " " || e.key === "Enter") && !flipped && current) { e.preventDefault(); flip(); }
    else if (flipped && ["1", "2", "3", "4"].includes(e.key)) doGrade(Number(e.key));
  });
  // On a phone, tapping "estudio." opens a menu of all the pages.
  const narrow = () => window.matchMedia("(max-width: 760px)").matches;
  function menu(open) { const m = $("#mnav"); m.hidden = !open; document.body.classList.toggle("menu-open", open); }
  $(".nav .word").addEventListener("click", (e) => { if (!narrow()) return; e.preventDefault(); menu($("#mnav").hidden); });
  document.addEventListener("click", (e) => { if (!$("#mnav").hidden && !e.target.closest(".nav .word, #mnav")) menu(false); }, true);
  $("#mnav").addEventListener("click", (e) => { if (e.target.closest("a")) menu(false); });
  $("#lang").addEventListener("click", () => { S.lang = S.lang === "en" ? "es" : "en"; S.langAt = Date.now(); save(); render(); });
  window.addEventListener("hashchange", (e) => {
    freeStop();
    const old = "#" + ((e.oldURL || "").split("#")[1] || ""), now = route().page;
    if (now !== "sheets") sheetFrom = null;
    else if (!/^#sheets(\/|$)/.test(old) && old !== "#") sheetFrom = old;
    // the Flashcards page's back button returns to where you came from (Today's step 1 if unknown)
    if (now === "review" && old !== "#review" && old !== "#" && !/^#sheets/.test(old)) reviewFrom = old;
    // My cards: the × goes back to where you came from (Flashcards if unknown)
    if (now === "cards" && !["#cards", "#settings", "#"].includes(old)) cardsFrom = old;
    if (now === "settings" && !["#settings", "#cards", "#"].includes(old)) settingsFrom = old;
    window.EstudioVoice.hush();
    const run = runningStep();
    if (run && !onWorkPage(run)) { pauseTimer(run); awayPaused = run; focusOn = false; window.Sound.pause(); }
    window.scrollTo(0, 0); closeModal(); render();
  });
  // My 5 verbs and the focus of the day: working on the page (tapping, typing) starts the timer, or starts it again.
  // After a pause that came from leaving, just scrolling is enough. Buttons that aren't practice don't count.
  const NOT_WORK = ["pause", "resume", "begin", "done", "undo", "minus", "plus", "timer-min", "timer-max", "mute", "sound", "stop-alarm", "skip-break", "party-close", "times", "unswap"]
    .map((a) => `[data-act="${a}"]`).join(",") + ', a[href]:not([href^="#sheets"]), [data-close]';
  function autoStart(e) {
    if (document.hidden || breakState || partyOn || focusOn || runningStep()) return;
    const el = e.target && e.target.closest ? e.target : null;
    if (!el || !(el.closest("#app, #modal") || !el.isConnected) || el.closest(NOT_WORK)) return;
    const id = workStep(); if (!id || getDay().blocks[id] || elapsedOf(timer(id)) >= blockDur(id)) return;
    if ((e.type === "touchmove" || e.type === "wheel") && awayPaused !== id) return;
    awayPaused = null; startTimer(id); showTimer(id); keepAwake();
  }
  for (const ev of ["click", "input", "touchmove", "wheel"]) document.addEventListener(ev, autoStart, { passive: true });
  // Any tap or key on the Flashcards page counts as working the cards (editing a card, too).
  for (const ev of ["pointerdown", "keydown", "input"]) document.addEventListener(ev, () => { if (route().page === "review") cardActive(); }, true);
  // Leaving the screen (another app or tab, phone locked) pauses the timer. Reading keeps going, since the book
  // may be in another app.
  const leaveScreen = () => {
    freeActive(); freeStop();
    const run = runningStep(); if (!run || run === "reading") return;
    pauseTimer(run); window.Sound.pause();
    if (AUTO.includes(run)) { awayPaused = run; showTimer(run); }
  };
  window.addEventListener("pagehide", leaveScreen);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { leaveScreen(); return; }
    if (document.activeElement && document.activeElement.matches("input, textarea")) return;
    S = load(); checkTimers(false); render(); keepAwake();
  });
  window.addEventListener("storage", (e) => { if (e.key === KEY) { S = load(); render(); } });
  setInterval(setTheme, 60 * 1000);

  // Time spent working on the level test counts as study time for the day it happened.
  window.Coach.init({ S: () => S, save, esc, toast, render, getDay: () => getDay(), dayKey: () => dayKey(), setField: (f, v) => setField(dayKey(), f, v),
    hasCard, addFixCard, fmtKey: (k) => cap(fmtDate(fromKey(k), { weekday: "long", month: "long", day: "numeric" })) });
  window.Mistakes.init({ S: () => S, save, esc, render, dayKey: () => dayKey() });
  window.LevelTest.init({ S: () => S, save, esc, toast, render, addStudy: (ms) => setField(dayKey(), "testMs", (getDay().testMs || 0) + ms) });
  // Names used to default to Amanda (the site was built for her). Her devices, which already have study history,
  // keep it as their saved name; anyone new gets asked on the welcome page. Runs once per device.
  if (!S.settings.nameDone) {
    if (!(S.settings.name || "").trim() && (S.log || []).length) { S.settings.name = "Amanda"; S.settings.at = Date.now(); }
    S.settings.nameDone = true; save();
  }
  checkTimers(true);
  if (healBlocks()) save();
  render();
  setTimeout(oneTimeReset, 5000);
  setTimeout(tidyAfterSync, 7000);
  scheduleExamples(9000); // after the first sync, so cards from your other devices are included
  window.__estudio = {
    get state() { return S; },
    setState(s) { S = upgrade(s); const tidied = tidyCards(); if (healBlocks() || tidied) window.EstudioSync && window.EstudioSync.changed(); localStorage.setItem(KEY, JSON.stringify(S)); if (current) current = S.cards[current.id] || null; if (!document.activeElement || !document.activeElement.matches("input, textarea")) render(); },
    render, t, schedule, parseCSV, closeModal, toast,
  };
})();
