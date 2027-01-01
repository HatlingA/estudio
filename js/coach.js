// Coach: one conversation a week with Claude in Spanish (Friday's Step 4), the Diario with its corrections
// (Tuesday's and Thursday's Step 4), and saving any correction as a flashcard.
// Claude runs in the "coach" function on Supabase (see supabase/functions/coach).
window.Coach = (() => {
  "use strict";
  let api = null;
  const S = () => api.S(), esc = (s) => api.esc(s);

  const TXT = {
    en: {
      
      talk_start: "Start talking with Claude",
      claude: "Claude", you: "You",
      play: "Play", no_voice: "This device doesn't have a Spanish voice yet. You can add one in your device's settings.", show_en: "Show English", hide_en: "Hide English",
      mic_tap: "Tap and speak", mic_on: "Listening… tap when you're done", type_link: "Type instead", speak_link: "Speak instead",
      dict_ph: "Tap Talk and speak, or type here…", mic_talk: "Talk", mic_pause: "Stop mic",
      dict_hint: "Tap Talk and speak. Your words appear in the box, and you can tap in to fix or type anything. Nothing sends until you tap Send.",
      dict_on: "Listening… fix any word in the box while you talk. Tap Send when your answer is ready.",
      dict_kbd: "Tip: your keyboard's microphone button lets you dictate into the box too.",
      type_ph: "Escribe tu respuesta…", send: "Send", heard_nothing: "I didn't catch anything. Try again, a little closer to the mic.",
      mic_blocked: "The microphone is blocked. Allow it in your browser's settings, or type instead.",
      finish: "I'm done, show my corrections", reading_talk: "Claude is reading your conversation…",
      need_more: "Say a little more first: at least two answers.",
      nice: "Nice work.", fixes_n: "{n} things to fix", fixes_1: "1 thing to fix", no_fixes: "No mistakes worth fixing. ¡Excelente!", did_well: "What you did well", areas_h: "What to work on", areas_btn: "Show what to work on", areas_none: "That didn't come through. Try again in a moment.",
      you_said: "You said", you_wrote: "You wrote", better: "Better",
      save: "+ Save as flashcard", saved: "✓ Saved to your flashcards", save_all: "Save all {n} as flashcards", all_saved: "✓ All saved to your flashcards",
      toast_saved: "Saved to your flashcards", toast_have: "Already in your flashcards", toast_all: "Saved {n} flashcards",
      correct_diario: "Correct my diario", correct_again: "Correct again",
      correcting: "Claude is correcting…", corrected_h: "Your corrections", why_h: "Why",
      try_h: "Your turn to fix it", try_how: "The marked words need a change. Try each one, then see the full corrected text. It may include a few extra small fixes.", try_skip: "Skip this and show me all the answers", try_done: "See my corrected text", try_score: "You fixed {n} of {m} yourself.",
      words: "{n} words", empty_text: "Write something first.",
      err_offline: "Claude isn't reachable right now. Check your internet connection. (Or the \"coach\" function isn't set up in Supabase yet.)",
      err_missing: "Almost there: the \"coach\" function still needs to be added in Supabase. Your work is saved.",
      err_signin: "Estudio's AI corrections are for paid users only. Everything else is free to try! Already a paid user? Sign in at the top.", err_paid: "Estudio's AI corrections are for paid users only. Everything else is free to try!",
      err_error: "Something went wrong. Try again.",
      wk_pick: "What do you feel like today?", pick_story: "Tell a story", pick_story_d: "Something that happened to you, or one you make up.", pick_retell: "Talk about my week", pick_retell_d: "What you did, who you saw, how it went.", pick_other: "Choose the other one",
      wk_done: "You already talked with Claude this week ({d}). The next conversation opens on Monday.", wk_next: "That's this week's conversation. The next one opens on Monday.",
      d_hand: "Write it by hand", d_type: "Type it here", 
      d_title: "Diario", 
      d_ph: "Hoy…", d_earlier: "Earlier entries", d_ideas: "Ideas",
      d_prompts: ["¿Qué hiciste hoy?", "¿Qué comiste?", "¿Con quién hablaste?", "¿Qué te hizo reír?", "¿Qué te costó trabajo?", "¿Qué planes tienes para mañana?"],
      from: { story: "From your Tuesday story", grammar: "From your Thursday conversation", retell: "From your Friday chat", sentences: "From your Monday sentences", writing: "From your Wednesday writing", diario: "From your diario", test: "From La Brújula" },
    },
    es: {
      
      talk_start: "Empezar a hablar con Claude",
      claude: "Claude", you: "Tú",
      play: "Escuchar", no_voice: "Este dispositivo todavía no tiene voz en español. Puedes agregarla en su configuración.", show_en: "Ver en inglés", hide_en: "Ocultar inglés",
      mic_tap: "Toca y habla", mic_on: "Escuchando… toca cuando termines", type_link: "Mejor escribir", speak_link: "Mejor hablar",
      dict_ph: "Toca Hablar y habla, o escribe aquí…", mic_talk: "Hablar", mic_pause: "Parar mic",
      dict_hint: "Toca Hablar y habla. Tus palabras aparecen en el cuadro y puedes tocarlo para corregir o escribir lo que quieras. No se envía nada hasta que toques Enviar.",
      dict_on: "Escuchando… corrige cualquier palabra en el cuadro mientras hablas. Toca Enviar cuando tu respuesta esté lista.",
      dict_kbd: "Tip: el botón de micrófono de tu teclado también te deja dictar en el cuadro.",
      type_ph: "Escribe tu respuesta…", send: "Enviar", heard_nothing: "No escuché nada. Intenta otra vez, un poco más cerca del micrófono.",
      mic_blocked: "El micrófono está bloqueado. Permítelo en la configuración del navegador, o escribe.",
      finish: "Ya terminé, ver mis correcciones", reading_talk: "Claude está leyendo tu conversación…",
      need_more: "Habla un poco más primero: al menos dos respuestas.",
      nice: "Muy bien.", fixes_n: "{n} cosas que corregir", fixes_1: "1 cosa que corregir", no_fixes: "Nada importante que corregir. ¡Excelente!", did_well: "Lo que hiciste bien", areas_h: "En qué trabajar", areas_btn: "Ver en qué trabajar", areas_none: "No llegó la lista. Inténtalo otra vez en un momento.",
      you_said: "Dijiste", you_wrote: "Escribiste", better: "Mejor",
      save: "+ Guardar como tarjeta", saved: "✓ Guardada en tus tarjetas", save_all: "Guardar las {n} como tarjetas", all_saved: "✓ Todas guardadas en tus tarjetas",
      toast_saved: "Guardada en tus tarjetas", toast_have: "Ya está en tus tarjetas", toast_all: "{n} tarjetas guardadas",
      correct_diario: "Corregir mi diario", correct_again: "Corregir otra vez",
      correcting: "Claude está corrigiendo…", corrected_h: "Tus correcciones", why_h: "Por qué",
      try_h: "Te toca corregirlo", try_how: "Las palabras marcadas necesitan un cambio. Intenta corregir cada una y luego mira el texto corregido. Puede incluir otras correcciones pequeñas.", try_skip: "Saltar esto y ver todas las respuestas", try_done: "Ver mi texto corregido", try_score: "Corregiste {n} de {m} por tu cuenta.",
      words: "{n} palabras", empty_text: "Primero escribe algo.",
      err_offline: "No se puede contactar a Claude ahorita. Revisa tu internet. (O la función \"coach\" todavía no está en Supabase.)",
      err_missing: "Ya casi: falta agregar la función \"coach\" en Supabase. Tu trabajo está guardado.",
      err_signin: "Las correcciones con IA de estudio son solo para usuarios de pago. ¡Todo lo demás es gratis para probar! ¿Ya tienes cuenta de pago? Inicia sesión arriba.", err_paid: "Las correcciones con IA de estudio son solo para usuarios de pago. ¡Todo lo demás es gratis para probar!",
      err_error: "Algo salió mal. Intenta otra vez.",
      wk_pick: "¿Qué se te antoja hoy?", pick_story: "Contar una historia", pick_story_d: "Algo que te pasó o una que inventes.", pick_retell: "Platicar de mi semana", pick_retell_d: "Qué hiciste, a quién viste, cómo te fue.", pick_other: "Escoger la otra",
      wk_done: "Ya platicaste con Claude esta semana ({d}). La próxima plática se abre el lunes.", wk_next: "Esa fue la plática de esta semana. La próxima se abre el lunes.",
      d_hand: "Escríbelo a mano", d_type: "Pásalo aquí", 
      d_title: "Diario", 
      d_ph: "Hoy…", d_earlier: "Entradas anteriores", d_ideas: "Ideas",
      d_prompts: ["¿Qué hiciste hoy?", "¿Qué comiste?", "¿Con quién hablaste?", "¿Qué te hizo reír?", "¿Qué te costó trabajo?", "¿Qué planes tienes para mañana?"],
      from: { story: "De tu historia del martes", grammar: "De tu conversación del jueves", retell: "De tu plática del viernes", sentences: "De tus oraciones del lunes", writing: "De tu texto del miércoles", diario: "De tu diario", test: "De La Brújula" },
    },
  };
  const L = () => TXT[S().lang === "es" ? "es" : "en"];
  const tr = (k, v = {}) => String(L()[k] ?? TXT.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
  const fromLabel = (from) => (L().from[from] || "");

  const ICON = {
    mic: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
    spk: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  };

  // ---------- calling Claude ----------
  let busy = null; // "talk" | "finish" | a correction field, while waiting for Claude
  const errs = {};   // area -> error message key
  async function call(payload) {
    if (!window.EstudioSync || !window.EstudioSync.coach) return { status: "offline" };
    const res = await window.EstudioSync.coach({ lang: S().lang, ...payload });
    if (res.data) delete res.data.usage;
    return res;
  }
  const errKey = (res) => (res.code === "not_allowed" ? "err_paid" : { offline: "err_offline", missing: "err_missing", signin: "err_signin" }[res.status] || "err_error");
  const errBox = (area) => errs[area] ? `<p class="lt-warn co-err">${tr(errs[area])}</p>` : "";

  // ---------- voice ----------
  if (window.speechSynthesis) speechSynthesis.getVoices();
  // Only when you tap Play, so it works even when the site's sounds are muted.
  function speak(text) {
    if (recOn) recStop(true);
    if (!window.EstudioVoice.say(text, S().settings.voice)) api.toast(tr("no_voice"));
  }

  // ---------- listening: the browser writes down what you say ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recOn = false, recInterim = "";
  // Dictation goes into the answer box as you speak. You can tap into the box and fix or type words at any
  // time, even while the mic is still listening; new words are added at the end. Nothing is sent until you tap Send.
  let draft = "", dictated = false;
  function box() { return document.getElementById("co-input"); }
  function addWords(words) {
    words = String(words || "").trim(); if (!words) return;
    const el = box(); if (el) draft = el.value;
    draft = (draft.replace(/\s+$/, "") + (draft.trim() ? " " : "") + words).replace(/^\s+/, "");
    dictated = true;
    if (el) { const atEnd = document.activeElement !== el || el.selectionStart >= el.value.length; el.value = draft; if (atEnd) el.scrollTop = el.scrollHeight; }
  }
  function showInterim() { const el = document.getElementById("co-interim"); if (el) el.textContent = recInterim; }
  function recStart() {
    delete errs.talk;
    if (window.speechSynthesis) speechSynthesis.cancel();
    recInterim = ""; recOn = true;
    rec = new SR(); rec.lang = "es-MX"; rec.continuous = true; rec.interimResults = true;
    let done = 0; // results already added to the box (counted again from 0 when the phone restarts listening)
    rec.onresult = (e) => {
      let mid = "";
      for (let i = done; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal && i === done) { addWords(r[0].transcript); done = i + 1; } else if (!r.isFinal) mid += r[0].transcript;
      }
      recInterim = mid; showInterim();
    };
    rec.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { errs.talk = "mic_blocked"; recOn = false; api.render(); } };
    // Phones stop listening after a pause; keep going until you tap the button again.
    rec.onend = () => { if (recOn) { done = 0; addWords(recInterim); recInterim = ""; showInterim(); try { rec.start(); } catch (e) { /* already running */ } } };
    try { rec.start(); } catch (e) { errs.talk = "mic_blocked"; recOn = false; }
    api.render();
  }
  function recStop() {
    if (!recOn) return;
    recOn = false;
    try { rec.stop(); } catch (e) { /* ignore */ }
    addWords(recInterim); recInterim = "";
  }
  function sendDraft() {
    const el = box(); if (el) draft = el.value;
    if (recOn) { recStop(); const e2 = box(); if (e2) draft = e2.value; }
    const v = draft.replace(/\s+/g, " ").trim();
    if (!v) { errs.talk = "heard_nothing"; api.render(); return; }
    const wasDictated = dictated; draft = ""; dictated = false;
    sendTurn(v, !wasDictated);
  }
  function stopAll() { if (window.speechSynthesis) speechSynthesis.cancel(); recStop(false); }
  addEventListener("hashchange", stopAll);

  // ---------- the conversation (Step 4) ----------
  // The latest conversation of the day is in "talk"; the day's other kinds are kept in "talks", so none is lost.
  const talkOf = (kind) => { const d = api.getDay(), t = d.talk; return t && t.kind === kind ? t : (d.talks || {})[kind] || { kind, msgs: [] }; };
  let task = null; // { kind, prompt, topic } of the conversation on screen
  const showEn = new Set();
  function putTalk(t) {
    const d = api.getDay(), was = d.talk;
    if (was && was.kind !== t.kind && (was.msgs || []).length) api.setField("talks", { ...(d.talks || {}), [was.kind]: was });
    api.setField("talk", t); api.save();
  }

  const now = () => task;
  async function claudeTurn() {
    const task = now(); // the one you were in, even if you open another activity while Claude answers
    const t = talkOf(task.kind);
    busy = "talk"; delete errs.talk; api.render();
    const res = await call({ mode: "chat", task, history: t.msgs.map((m) => ({ role: m.r, text: m.es })) });
    busy = null;
    if (res.status !== "ok") { errs.talk = errKey(res); api.render(); return; }
    const t2 = talkOf(task.kind);
    t2.msgs = [...t2.msgs, { r: "cl", es: res.data.es, en: res.data.en }];
    putTalk(t2); api.render();
  }
  function sendTurn(text, typed) {
    const t = talkOf(task.kind);
    t.msgs = [...t.msgs, { r: "me", es: text, typed }];
    putTalk(t); claudeTurn();
  }
  // The review also lists the areas to work on. It comes back inside "summary" (one line each), so the function in
  // Supabase doesn't need to change; splitAreas() takes it apart.
  const REVIEW = 'The chat is over: review ALL her turns. "fixes": 5 to 8. "summary": one warm sentence, then a new line for each area she most needs to work on, 3 to 6, biggest first, counting mistakes you left out of "fixes" too. Each line: "- Area: short tip, with one correct example from her topic". Name areas precisely: gender agreement, prepositions (por/para), preterite vs. imperfect, a specific verb form, ser/estar, word order, vocabulary. Never quote the wrong version there.';
  function splitAreas(fb) {
    const lines = String(fb.summary || "").split(/\n+|\s+(?=[-•] \p{Lu}[^:\n]{2,60}: )/u).map((x) => x.trim()).filter(Boolean), areas = [], rest = [];
    for (const l of lines) { const m = l.match(/^(?:[-•*]|\d+[.)])\s*(.+)$/); if (!m) { rest.push(l); continue; } const x = m[1].replace(/\*\*/g, ""), i = x.indexOf(":"); areas.push(i > 0 && i < 70 ? { a: x.slice(0, i).trim(), tip: x.slice(i + 1).trim() } : { a: "", tip: x }); }
    return { ...fb, summary: rest.join(" "), areas: areas.slice(0, 6) };
  }
  // A conversation reviewed before this existed (or whose list didn't come through) can ask for it. Its corrections stay as they are.
  async function moreAreas() {
    const task = now(), t = talkOf(task.kind); if (busy || !t.fb) return;
    busy = "areas"; delete errs.areas; api.render();
    const res = await call({ mode: "feedback", task: { kind: task.kind, prompt: REVIEW }, history: t.msgs.map((m) => ({ role: m.r, text: m.es })) });
    busy = null;
    const areas = res.status === "ok" ? splitAreas(res.data).areas : [];
    if (areas.length) { const t2 = talkOf(task.kind); t2.fb = { ...t2.fb, areas }; putTalk(t2); } else errs.areas = res.status === "ok" ? "areas_none" : errKey(res);
    api.render();
  }
  async function finishTalk() {
    const task = now(); // the one you were in, even if you open another activity while Claude answers
    const t = talkOf(task.kind);
    if (t.msgs.filter((m) => m.r === "me").length < 2) { errs.talk = "need_more"; api.render(); return; }
    stopAll();
    busy = "finish"; delete errs.talk; api.render();
    const res = await call({ mode: "feedback", task: { kind: task.kind, prompt: REVIEW }, history: t.msgs.map((m) => ({ role: m.r, text: m.es })) });
    busy = null;
    if (res.status !== "ok") { errs.talk = errKey(res); api.render(); return; }
    const t2 = talkOf(task.kind); t2.fb = splitAreas(res.data); putTalk(t2); api.render();
  }

  function talkTool(kind, opts = {}) {
    task = { kind, prompt: opts.prompt || "", topic: opts.topic || "" };
    const startLbl = opts.start || tr("talk_start");
    const t = talkOf(kind), msgs = t.msgs;
    if (!msgs.length && busy !== "talk") {
      return `<div class="co-talk">
        <button class="cta co-start" data-co="start">${startLbl}</button>${errBox("talk")}</div>`;
    }
    let last = "";
    const bubbles = msgs.map((m, i) => {
      const who = m.r !== last ? `<div class="who ${m.r === "me" ? "r" : ""}">${tr(m.r === "me" ? "you" : "claude")}</div>` : "";
      last = m.r;
      if (m.r === "me") return `${who}<div class="msg me">${esc(m.es)}</div>`;
      return `${who}<div class="msg cl"><p lang="es">${esc(m.es)}</p>${showEn.has(i) ? `<p class="en">${esc(m.en)}</p>` : ""}
        <div class="meta"><a data-co="play" data-i="${i}">${ICON.spk}${tr("play")}</a><a data-co="en" data-i="${i}">${tr(showEn.has(i) ? "hide_en" : "show_en")}</a></div></div>`;
    }).join("");
    const live = "";
    const dots = busy === "talk" ? `${last !== "cl" ? `<div class="who">${tr("claude")}</div>` : ""}<div class="msg cl co-dots"><span></span><span></span><span></span></div>` : "";
    let below;
    if (t.fb) below = feedbackCard(t.fb, kind, true);
    else {
      // One answer box: speak into it, type into it, fix words in it, then Send.
      const controls = busy ? "" : `<div class="co-type co-dict"><textarea id="co-input" rows="4" lang="es" placeholder="${tr(SR ? "dict_ph" : "type_ph")}">${esc(draft)}</textarea>
          <p class="co-interim" id="co-interim">${esc(recInterim)}</p>
          <div class="co-type-row">${SR ? `<button class="micbtn ${recOn ? "on" : ""}" data-co="mic" aria-label="${tr(recOn ? "mic_on" : "mic_tap")}">${recOn ? ICON.stop : ICON.mic}<span>${tr(recOn ? "mic_pause" : "mic_talk")}</span></button>` : ""}
            <button class="cta" data-co="send">${tr("send")}</button></div>
          <p class="hint">${tr(SR ? (recOn ? "dict_on" : "dict_hint") : "dict_kbd")}</p></div>`;
      const meTurns = msgs.filter((m) => m.r === "me").length;
      below = `${controls}${errBox("talk")}
        ${busy === "finish" ? `<p class="hint center co-wait">${tr("reading_talk")}</p>` : meTurns >= 2 && !recOn && busy !== "talk" ? `<button class="done-btn" data-co="finish">${tr("finish")}</button>` : ""}`;
    }
    return `<div class="co-talk"><div class="chat">${bubbles}${live}${dots}</div>${below}</div>`;
  }

  // ---------- corrections: shared by every tool ----------
  // Fixes on screen, by source, so a click can find the one to save.
  const REG = {};
  function fixRows(fixes, src, from, wrote) {
    REG[src] = { fixes, from, wrote };
    return `<div class="lt-fixes">${fixes.map((f, i) => {
      const ok = api.hasCard(f.right);
      return `<div class="fx"><span class="was"><small>${tr(wrote ? "you_wrote" : "you_said")}</small><s>${esc(f.wrong)}</s></span><span class="now"><small>${tr("better")}</small>${esc(f.right)}</span>${f.why ? `<p>${esc(f.why)}</p>` : ""}
        <button class="save ${ok ? "ok" : ""}" data-co="save" data-src="${esc(src)}" data-i="${i}" ${ok ? "disabled" : ""}>${tr(ok ? "saved" : "save")}</button></div>`;
    }).join("")}</div>`;
  }
  function saveAllBtn(fixes, src) {
    if (fixes.length < 2) return "";
    const all = fixes.every((f) => api.hasCard(f.right));
    return `<button class="done-btn co-saveall ${all ? "ok" : ""}" data-co="saveall" data-src="${esc(src)}" ${all ? "disabled" : ""}>${all ? tr("all_saved") : tr("save_all", { n: fixes.length })}</button>`;
  }
  function saveFix(src, i) {
    const r = REG[src]; if (!r || !r.fixes[i]) return "none";
    const f = r.fixes[i];
    return api.addFixCard({
      en: f.en || window.Mistakes.hideAnswer(f.why, f) || f.right, es: f.right, from: r.from, note: window.Mistakes.cleanWhy(f.why, f.wrong, f.right),
    });
  }
  const fixesTitle = (n) => n === 1 ? tr("fixes_1") : tr("fixes_n", { n });

  function feedbackCard(fb, kind, live) {
    const fixes = fb.fixes || [], areas = fb.areas || [];
    const work = areas.length ? `<h4>${tr("areas_h")}</h4><ul class="co-areas">${areas.map((x) => `<li>${x.a ? `<b>${esc(x.a)}</b>` : ""}<span>${esc(x.tip.charAt(0).toUpperCase() + x.tip.slice(1))}</span></li>`).join("")}</ul>`
      : live ? `<p class="co-more">${busy === "areas" ? `<span class="hint co-wait">${tr("reading_talk")}</span>` : `<button class="btn" data-co="areas">${tr("areas_btn")}</button>`}</p>${errBox("areas")}` : "";
    return `<div class="co-fb"><h3>${tr("nice")}</h3><p>${esc(fb.summary || "")}</p>${work}
      <h4>${fixes.length ? fixesTitle(fixes.length) : tr("no_fixes")}</h4>
      ${fixes.length ? fixRows(fixes, "talk", kind, false) + saveAllBtn(fixes, "talk") : ""}
      ${(fb.strengths || []).length ? `<h4>${tr("did_well")}</h4><ul class="co-well">${fb.strengths.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}</div>`;
  }

  // A word-by-word comparison of your text and the corrected text.
  function diff(a, b) {
    const tok = (s) => String(s || "").replace(/\r/g, "").replace(/\n/g, " \n ").split(/[ \t]+/).filter(Boolean);
    const A = tok(a), B = tok(b), n = A.length, m = B.length;
    if (n * m > 400000) return esc(b).replace(/\n/g, "<br>");
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const out = []; let i = 0, j = 0, del = [], ins = [];
    const word = (w) => w === "\n" ? "<br>" : esc(w);
    const flush = () => {
      if (del.length) out.push(`<del>${del.filter((w) => w !== "\n").map(esc).join(" ")}</del>`);
      if (ins.length) out.push(`<ins>${ins.filter((w) => w !== "\n").map(esc).join(" ")}</ins>`);
      if (ins.includes("\n")) out.push("<br>");
      del = []; ins = [];
    };
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === B[j]) { flush(); out.push(word(A[i])); i++; j++; }
      else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) ins.push(B[j++]);
      else del.push(A[i++]);
    }
    flush();
    return out.join(" ").replace(/ ?<br> ?/g, "<br>");
  }

  // ---------- written work: the Diario ----------
  const FIELDS = { diario: ["diario", "fixD"] };
  const count = (kind, text) => {
    const s = String(text || "").trim();
    return tr("words", { n: s ? s.split(/\s+/).length : 0 });
  };
  async function correct(kind, opts) {
    const [field, out] = FIELDS[kind];
    for (const k of Object.keys(tryDraft)) if (k.startsWith(out + "|")) delete tryDraft[k];
    const box = document.querySelector(`textarea[data-field="${field}"]`);
    const text = (box ? box.value : api.getDay()[field] || "").trim();
    if (box) { api.setField(field, box.value); api.save(); }
    if (!text) { errs[out] = "empty_text"; api.render(); return; }
    busy = out; delete errs[out]; api.render();
    const res = await call({ mode: "correct", kind, prompt: opts.prompt || "", topic: opts.topic || "", text });
    busy = null;
    if (res.status !== "ok") { errs[out] = errKey(res); api.render(); return; }
    // own: you fix the mistakes yourself first; the corrected text appears once you've tried (or asked to see it).
    api.setField(out, { text, res: res.data, at: Date.now(), ...((res.data.fixes || []).length ? { own: true, tries: {} } : {}) }); api.save(); api.render();
  }
  const writeOpts = {};
  // ---------- fix it yourself first ----------
  const tryDraft = {}; // half-typed fixes, so a redraw never loses them
  const isLetter = (c) => !!c && /[\p{L}\p{N}]/u.test(c);
  // Your text with each mistake marked and numbered. A phrase that can't be found word for word is just listed below.
  function marked(text, fixes) {
    const low = text.toLowerCase(), spots = [];
    fixes.forEach((f, i) => {
      const w = String(f.wrong || "").trim().toLowerCase(); if (!w || low.length !== text.length) return;
      for (let p = low.indexOf(w); p >= 0; p = low.indexOf(w, p + 1)) {
        const end = p + w.length;
        if ((isLetter(low[p - 1]) && isLetter(w[0])) || (isLetter(low[end]) && isLetter(w[w.length - 1])) || spots.some((s) => p < s.end && end > s.p)) continue;
        spots.push({ p, end, i }); break;
      }
    });
    spots.sort((a, b) => a.p - b.p);
    let out = "", at = 0;
    for (const s of spots) { out += esc(text.slice(at, s.p)) + `<mark>${esc(text.slice(s.p, s.end))}<sup>${s.i + 1}</sup></mark>`; at = s.end; }
    return (out + esc(text.slice(at))).replace(/\r?\n/g, "<br>");
  }
  const solved = (x) => !!x && x.st !== "no";
  function tryCard(kind, r) {
    const fixes = r.res.fixes, src = FIELDS[kind][1], tries = r.tries || {}, left = fixes.filter((_, i) => !solved(tries[i])).length;
    return `<div class="co-fb co-result co-try"><h3>${tr("try_h")}</h3>${r.res.praise ? `<p>${esc(r.res.praise)}</p>` : ""}
      <p class="try-how">${tr("try_how")}</p>
      <p class="diff" lang="es">${marked(r.text, fixes)}</p>
      <div class="tries">${fixes.map((f, i) => { const x = tries[i] || {};
        return window.Mistakes.tryRow(f, { num: i + 1, state: x.st || "", typed: tryDraft[src + "|" + i] ?? x.a ?? "", id: `try-${src}-${i}`, form: `data-co-try="${kind}" data-i="${i}"`, see: `data-co="trysee" data-kind="${kind}" data-i="${i}"` }); }).join("")}</div>
      ${left ? `<p class="hint center"><a data-co="tryall" data-kind="${kind}">${tr("try_skip")}</a></p>` : `<button class="cta try-done" data-co="tryall" data-kind="${kind}">${tr("try_done")} →</button>`}</div>`;
  }
  function setTry(kind, i, val) {
    const out = FIELDS[kind][1], r = api.getDay()[out]; if (!r) return;
    api.setField(out, { ...r, tries: { ...(r.tries || {}), [i]: val } }); api.save(); api.render();
  }
  function checkTry(form) {
    const kind = form.dataset.coTry, i = Number(form.dataset.i), out = FIELDS[kind][1], r = api.getDay()[out], el = form.querySelector("input");
    const f = r && r.res.fixes[i]; if (!f) return;
    const st = window.Mistakes.checkFix(el.value, f); if (!st) return;
    const id = el.id, before = (r.tries || {})[i];
    tryDraft[out + "|" + i] = el.value; el.blur();
    setTry(kind, i, { st, a: el.value, miss: !!(before && before.miss) || st === "no" });
    if (st === "no") { const again = document.getElementById(id); if (again) again.focus({ preventScroll: true }); }
  }
  function resultCard(kind, r) {
    const fixes = r.res.fixes || [], src = FIELDS[kind][1];
    if (r.own && !r.shown) return tryCard(kind, r);
    const own = r.own ? fixes.filter((_, i) => solved((r.tries || {})[i]) && r.tries[i].st !== "shown").length : 0;
    return `<div class="co-fb co-result"><h3>${tr("corrected_h")}</h3>${own ? `<p class="try-score">${tr("try_score", { n: own, m: fixes.length })}</p>` : ""}${r.res.praise ? `<p>${esc(r.res.praise)}</p>` : ""}
      <p class="diff" lang="es">${diff(r.text, r.res.corrected)}</p>
      ${fixes.length ? `<h4>${tr("why_h")}</h4>${fixRows(fixes, src, kind, true)}${saveAllBtn(fixes, src)}<p class="hint center"><a href="#mistakes">${window.Mistakes.goLabel()}</a></p>` : `<h4>${tr("no_fixes")}</h4>`}</div>`;
  }
  function writeTool(kind, opts = {}) {
    writeOpts[kind] = opts;
    const [field, out] = FIELDS[kind], day = api.getDay(), text = day[field] || "", r = day[out];
    const label = r ? tr("correct_again") : tr("correct_" + kind);
    const stale = !r || r.text.trim() !== text.trim();
    return `<textarea class="write ${kind === "diario" ? "dtxt" : ""}" data-field="${field}" data-co-count="${kind}" rows="9" lang="es"
        placeholder="${tr("d_ph")}">${esc(text)}</textarea>
      <div class="co-row"><span class="hint" data-co-wc>${count(kind, text)}</span>
        ${busy === out ? `<span class="hint co-wait">${tr("correcting")}</span>` : `<button class="${kind === "diario" ? "cta" : "btn"} co-correct ${!stale ? "quiet" : ""}" data-co="correct" data-kind="${kind}">${label}</button>`}</div>
      ${errBox(out)}${r ? resultCard(kind, r) : ""}`;
  }

  // ---------- the week's one conversation ----------
  // One a week, on any day: tell a story or talk about your week. The next one opens on Monday.
  let pick = "";
  const TALKS = ["story", "retell"];
  function talkWeek() {
    const days = S().days || {}, today = api.dayKey(), of = (d) => [d.talk, ...Object.values(d.talks || {})].filter((x) => x && (x.msgs || []).length);
    const mine = of(api.getDay())[0];
    if (!mine) {
      const real = (x) => x.fb || x.msgs.filter((m) => m.r === "me").length >= 2;
      const k = api.week7().find((d) => d !== today && days[d] && of(days[d]).some(real));
      if (k) { const x = of(days[k]).find(real); return `<p class="assign">${tr("wk_done", { d: esc(api.fmtKey(k)) })}</p>${x.fb ? feedbackCard(x.fb, x.kind) : ""}`; }
      if (!pick) return `<p class="assign">${tr("wk_pick")}</p><div class="talkpick">${TALKS.map((x) => `<button class="card" data-co="pick" data-kind="${x}"><b>${tr("pick_" + x)}</b><span>${tr("pick_" + x + "_d")}</span></button>`).join("")}</div>`;
    }
    const kind = mine ? mine.kind : pick, story = kind === "story";
    const change = mine ? "" : `<p class="hint center"><a data-co="pick" data-kind="">${tr("pick_other")}</a></p>`;
    return talkTool(kind, { prompt: story ? "She will tell you a story out loud: something that really happened to her, or one she makes up. Open by warmly asking her to tell it." : "" }) + change + (mine && mine.fb ? `<p class="hint center">${tr("wk_next")}</p>` : "");
  }

  // ---------- the Diario ----------
  // By hand first, then typed here for Claude to correct.
  function diarioSteps(sec) {
    return sec(1, tr("d_hand"), `<div class="dprompt"><small>${tr("d_ideas")}</small>${L().d_prompts.map((p) => `<span lang="es">${esc(p)}</span>`).join("")}</div>`)
      + sec(2, tr("d_type"), `${writeTool("diario")}`);
  }
  function renderDiario(el, back) {
    const days = S().days || {}, today = api.dayKey();
    const earlier = Object.keys(days).filter((k) => k < today && String(days[k].diario || "").trim()).sort().reverse();
    const fmt = (k) => api.fmtKey(k);
    el.innerHTML = `<section class="page narrow co-diario">
      <div class="pageback"><a class="iconbtn" href="${esc(back)}" aria-label="Back" title="Back">${ICON.back}</a></div>
      <div class="eyebrow">${esc(fmt(today))}</div>
      <h1>${tr("d_title")}.</h1>
      ${location.hash === "#diario/earlier" ? "" : `<div class="vsecs fsecs">${diarioSteps((n, title, inner) => `<section class="vsec"><h3><span>${n}</span>${title}</h3>${inner}</section>`)}</div>`}
      ${earlier.length ? `<h2 class="co-earlier">${tr("d_earlier")}</h2>${earlier.map((k) => {
        const d = days[k], r = d.fixD;
        return `<details class="card co-entry" data-k="${k}" ${openD.has(k) ? "open" : ""}><summary><b>${esc(fmt(k))}</b><span>${esc(String(d.diario).trim().slice(0, 80))}${String(d.diario).trim().length > 80 ? "…" : ""}</span></summary>
          <p class="diff" lang="es">${r ? diff(r.text, r.res.corrected) : esc(d.diario).replace(/\n/g, "<br>")}</p>
          ${r && (r.res.fixes || []).length ? `<h4 class="co-why">${tr("why_h")}</h4>${fixRows(r.res.fixes, "fixD-" + k, "diario", true)}` : ""}</details>`;
      }).join("")}` : ""}
    </section>`;
  }

  // Past entries you opened stay open when the page redraws (for example after saving a card).
  const openD = new Set();
  document.addEventListener("toggle", (e) => { const d = e.target; if (d.classList && d.classList.contains("co-entry")) d.open ? openD.add(d.dataset.k) : openD.delete(d.dataset.k); }, true);

  // ---------- clicks and typing ----------
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-co]"); if (!b || !api) return;
    const act = b.dataset.co, i = Number(b.dataset.i);
    if (act === "start") { if (task) claudeTurn(); }
    else if (act === "mic") { const el = box(); if (el) draft = el.value; if (recOn) { recStop(); api.render(); } else recStart(); }
    else if (act === "send") { if (task) sendDraft(); }
    else if (act === "areas") { if (task) moreAreas(); }
    else if (act === "play") { const m = talkOf(task.kind).msgs[i]; if (m) speak(m.es); }
    else if (act === "en") { showEn.has(i) ? showEn.delete(i) : showEn.add(i); api.render(); }
    else if (act === "finish") finishTalk();
    else if (act === "pick") { pick = b.dataset.kind; api.render(); }
    else if (act === "correct") correct(b.dataset.kind, writeOpts[b.dataset.kind] || {});
    else if (act === "trysee") setTry(b.dataset.kind, i, { st: "shown", miss: true });
    else if (act === "tryall") { const out = FIELDS[b.dataset.kind][1], r = api.getDay()[out]; if (r) { api.setField(out, { ...r, shown: true }); api.save(); api.render(); const c = document.querySelector(".co-result"); if (c) c.scrollIntoView({ block: "start" }); } }
    else if (act === "save") {
      const res = saveFix(b.dataset.src, i);
      if (res === "ok" || res === "exists") { api.toast(tr(res === "ok" ? "toast_saved" : "toast_have")); api.render(); }
    }
    else if (act === "saveall") {
      const r = REG[b.dataset.src]; if (!r) return;
      const n = r.fixes.map((_, k) => saveFix(b.dataset.src, k)).filter((x) => x === "ok").length;
      api.toast(n ? tr("toast_all", { n }) : tr("toast_have")); api.render();
    }
  });
  document.addEventListener("submit", (e) => { if (e.target.dataset.coTry) { e.preventDefault(); checkTry(e.target); } });
  document.addEventListener("input", (e) => { const m = /^try-(\w+)-(\d+)$/.exec(e.target.id || ""); if (m) tryDraft[m[1] + "|" + m[2]] = e.target.value; });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && e.target.id === "co-input" && !("ontouchstart" in window)) { e.preventDefault(); if (task) sendDraft(); }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "co-input") draft = e.target.value; });
  document.addEventListener("input", (e) => {
    const kind = e.target.dataset && e.target.dataset.coCount; if (!kind) return;
    const wc = e.target.parentElement.querySelector("[data-co-wc]"); if (wc) wc.textContent = count(kind, e.target.value);
  });

  return {
    init(a) { api = a; },
    talkWeek, diarioSteps, renderDiario, fixRows, saveAllBtn, fromLabel, stopAll,
    tr,
  };
})();
