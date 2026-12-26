// La Brújula, the level test: five parts (grammar, reading, listening, writing, speaking).
// Grammar, reading and listening are graded right here. Writing and speaking go to Claude
// (the "grade" function on Supabase). Results are saved in S.tests and sync like everything else.
window.LevelTest = (() => {
  "use strict";
  const B = window.TEST_BANK, LV = B.levels;
  const SECS = ["grammar", "reading", "listening", "writing", "speaking"];
  const COLORS = { grammar: "blue", reading: "rosa", listening: "gold", writing: "jade", speaking: "terra" };
  let api = null;
  const S = () => api.S();
  const esc = (s) => api.esc(s);

  // ---------- words on the page ----------
  const W = {
    en: {
      title: "La Brújula", tagline: "Your Spanish level check", title_new: "First, let's find your level",
      lede: "Five sections, about 45 minutes in all. Stop whenever you like and pick up right where you left off.",
      lede_new: "Before you start studying, take the La Brújula exam so we know where to begin. There are five sections, about 45 minutes total. You can pause and come back any time.", later: "Maybe later",
      rules_h: "Before you start",
      rule1: "No dictionary or translator. This is to see where you are, not to get a perfect score.",
      rule2: "If you don't know an answer, tap <b>No sé</b> instead of guessing. It makes your level more accurate.",
      rule3: "Turn your sound on for listening, and find a quiet spot with a microphone for speaking.",
      start: "Start La Brújula", cont: "Continue: {part}", again: "Take the whole test again", see_results: "See your results",
      part_n: "Part {n} of 5", min_n: "about {n} min", done_tick: "Done", in_progress: "Started", not_started: "Not started",
      s_grammar: "Grammar", s_reading: "Reading", s_listening: "Listening", s_writing: "Writing", s_speaking: "Speaking",
      d_grammar: "20 quick fill-in-the-blank questions, from easy to hard.",
      d_reading: "5 short texts, from a text message to an opinion piece. 3 questions each.",
      d_listening: "5 short audios read by a Spanish voice. You can play each one twice.",
      d_writing: "One email to a friend. Write as much and as well as you can.",
      d_speaking: "3 questions. Answer out loud; the microphone writes down what you say.",
      begin_part: "Start {part}", next: "Next", back: "Back", finish_part: "Finish this part", nose: "No sé",
      q_of: "Question {n} of {m}", text_of: "Text {n} of {m}", audio_of: "Audio {n} of {m}", task_of: "Question {n} of {m}",
      part_done: "{part} done. Nice work.", stopped_early: "We stopped {part} a little early so it wouldn't get frustrating. That's normal, and it still counts.",
      play: "Play the audio", play_again: "Play it again", plays_left: "{n} plays left", play_left: "1 play left", no_plays: "No plays left",
      playing: "Playing…", no_voice: "Your browser doesn't have a Spanish voice, so here's the text to read instead:",
      choose_all: "Answer every question to go on (No sé is fine).",
      w_help: "Aim for 80 to 200 words. Write in Spanish, without a translator.", words: "{n} words",
      w_short: "Write a little more first (at least 20 words).", w_send: "Save and go on",
      sp_help: "Take a moment to think. Then tap the button and answer out loud, 1 to 2 minutes.",
      sp_start: "Start talking", sp_stop: "I'm done", sp_redo: "Record again", sp_listening: "Listening…",
      sp_heard: "What the microphone heard:", sp_fix: "If the microphone got a word wrong, you can fix it. Please don't improve your Spanish.",
      sp_type: "Your browser can't listen, so type what you would say instead:",
      sp_type_link: "Type my answer instead", sp_need: "Answer first (record or type) to go on.",
      sp_blocked: "The microphone is blocked. Allow it in your browser settings, or type your answer.",
      sp_empty: "The microphone didn't catch anything. Try again a little closer, or type your answer.",
      res_title: "Your level", res_sub: "Taken {date}.", res_skills: "Your five skills",
      res_overall_note: "Your level is the average of your five skills.",
      res_partial: "This level is from grammar, reading and listening only. Writing and speaking are still waiting for Claude.",
      grading: "Claude is grading your writing and speaking. This takes about a minute…",
      grade_now: "Grade my writing and speaking", grade_retry: "Try again",
      grade_offline: "Claude grading isn't set up yet. Your answers are saved, so you can grade them later.",
      grade_signin: "Estudio's AI corrections are for paid users only. Everything else is free to try! Already a paid user? Sign in at the top, then grade your writing and speaking.", grade_paid: "Estudio's AI corrections are for paid users only. Everything else is free to try!",
      grade_error: "Something went wrong while grading. Your answers are saved.",
      strengths: "What you do well", practice: "What to practice next", fixes_w: "Your writing: small fixes", fixes_s: "Your speaking: small fixes",
      you_wrote: "You wrote", you_said: "You said", better: "Better",
      review_h: "Questions you missed", review_sub: "The right answer and why.", your_answer: "Your answer", right_answer: "Right answer",
      topic_link: "Open the cheat sheet", lowest: "Your lowest skill right now is {skill}.",
      tip_grammar: "Spend Monday and Thursday's grammar focus on the topics below.",
      tip_reading: "Keep reading every day, and save the words you don't know.",
      tip_listening: "Listen to Spanish every day: a podcast, a show, or your partner talking. Try it without subtitles.",
      tip_writing: "On Wednesdays, write a little more each week, and reread it out loud.",
      tip_speaking: "Talk out loud every day, even alone. Tuesday's storytelling is perfect for this.",
      home: "Back to Home", history: "Earlier results", none_yet: "No test yet.",
      lv_pre: "Just starting: you know some words and phrases.",
      lv_A1: "Beginner: simple, familiar phrases, introducing yourself, basic questions.",
      lv_A2: "Elementary: you get by in everyday situations like shopping, plans and simple chats.",
      lv_B1: "Intermediate: you handle most everyday situations and can talk about experiences and plans.",
      lv_B2: "Upper intermediate: you talk with native speakers with ease and can explain your point of view.",
      lv_C1: "Advanced: you express yourself fluently and flexibly, even about complex topics.",
      lv_C2: "Mastery: you understand almost everything and express yourself precisely.",
      card_h: "Your level", card_res: "La Brújula: your level is {lvl}", sc_h: "Your scores in detail", sc_sub: "Your level is the big picture. These numbers show smaller steps.", of100: "out of 100", n_right: "{c} of {n} correct.", no_score: "Level only",
      chg_up: "Up {d} points from {p}", chg_down: "Down {d} points from {p}", chg_same: "About the same as last time ({p})", tot_part: "From {parts}.",
      cr_range: "Range", cr_accuracy: "Accuracy", cr_flow: "Flow", cr_task: "Task",
      rep_1: "1 of these questions was also in an earlier test, so this score may be a little high.", rep_n: "{n} of these questions were also in an earlier test, so this score may be a little high.",
      re_sub: "Claude graded this test before scores were added. Your level and feedback will stay the same.", re_btn: "Get writing and speaking scores", re_busy: "Claude is scoring your answers…", re_old: "The scores aren't set up in Supabase yet.",
      how_h: "How to read your scores", how1: "This isn't a school grade. Questions go from A1 to C1, so about 60 to 70 is B1.", how2: "Grammar, reading and listening are the percent you got right. If a part stopped early, the questions you didn't reach count as not correct.", how3: "Claude gives writing and speaking up to 25 points each for range (vocabulary and structures), accuracy, flow, and task (answering everything asked).", how4: "A change of less than 10 points in one part, or less than 5 in your average, can be luck. Look at the trend over several tests.",
      hist_note: "The number after your level is your average score out of 100.", hist_star: "* Not all five parts have a score.",
      retake_btn: "Retake", retake_any: "Retake one part or the whole test", cancel: "Cancel this test",
      cancel_q: "Cancel this test?\n\nYour answers in the test you just started won't count. Your earlier results stay as they are.", cancel_q1: "Cancel this test?\n\nYour answers so far won't count. You can start again any time.", cancelled: "Test canceled.",
      fb_h: "Claude's feedback on your writing and speaking", fb_note: "The other three parts are multiple choice, so the site scores them. See “Your five skills” and “What to practice next” above.",
      retake_h: "Retake one part", retake_sub: "Your other four parts stay as they are. You get an updated level, with new questions.", retake_of: "{part} retake", kept_from: "Kept from {date}", retake_note: "{part} retaken on {date}. Your other parts are kept from earlier results.", retake_busy: "You have a test you haven't finished. Finish or cancel it, then you can retake one part.", card_take: "Take La Brújula", card_take_sub: "About 45 minutes. See your level (A1 to C1) and what to practice.",
      card_cont: "Continue La Brújula", card_cont_sub: "You're on part {n} of 5. Pick up where you left off.",
      card_skills: "Grammar {g} · Reading {r} · Listening {l} · Writing {w} · Speaking {s}",
      pending: "waiting", from_test: "La Brújula",
      leave_q: "Leave La Brújula? Your answers are saved.",
      so_far_h: "Your results so far", so_far_sub: "{n} of 5 parts done.", see_so_far: "See results so far",
      so_far_level: "This level is only from the parts you've finished so far.",
      so_far_note: "Finish all five parts to get your full level. Claude grades your writing and speaking at the end.",
      pause: "Pause", paused_h: "Paused", paused_p: "Your clock is stopped at {t}. Your answers are saved.",
      resume: "Resume", save_leave: "Save and come back later", saved_toast: "Saved. Pick up where you left off any time.",
      clock_title: "Time spent working (stops when you pause or leave)",
      time_spent: "Time spent working: {t}", t_min: "{n} min", t_hr: "{h} hr {m} min", t_lt1: "less than a minute",
    },
    es: {
      title: "La Brújula", tagline: "Tu examen de nivel de español", title_new: "Primero, vamos a ver tu nivel",
      lede: "Cinco secciones, unos 45 minutos en total. Para cuando quieras y sigue justo donde te quedaste.",
      lede_new: "Antes de empezar a estudiar, haz el examen La Brújula para saber por dónde empezar. Son cinco secciones, unos 45 minutos en total. Puedes pausar y volver cuando quieras.", later: "Quizás después",
      rules_h: "Antes de empezar",
      rule1: "Sin diccionario ni traductor. Es para ver dónde estás, no para sacar todo perfecto.",
      rule2: "Si no sabes una respuesta, toca <b>No sé</b> en lugar de adivinar. Así tu nivel sale más exacto.",
      rule3: "Sube el volumen para la parte de escuchar y busca un lugar tranquilo con micrófono para la de hablar.",
      start: "Empezar La Brújula", cont: "Seguir: {part}", again: "Hacer toda la prueba otra vez", see_results: "Ver tus resultados",
      part_n: "Parte {n} de 5", min_n: "unos {n} min", done_tick: "Listo", in_progress: "Empezada", not_started: "Sin empezar",
      s_grammar: "Gramática", s_reading: "Lectura", s_listening: "Comprensión auditiva", s_writing: "Escritura", s_speaking: "Expresión oral",
      d_grammar: "20 preguntas rápidas para completar, de fáciles a difíciles.",
      d_reading: "5 textos cortos, desde un mensaje hasta un texto de opinión. 3 preguntas cada uno.",
      d_listening: "5 audios cortos con voz en español. Puedes oír cada uno dos veces.",
      d_writing: "Un correo a un amigo o amiga. Escribe todo lo que puedas, lo mejor que puedas.",
      d_speaking: "3 preguntas. Contesta en voz alta; el micrófono escribe lo que dices.",
      begin_part: "Empezar: {part}", next: "Siguiente", back: "Atrás", finish_part: "Terminar esta parte", nose: "No sé",
      q_of: "Pregunta {n} de {m}", text_of: "Texto {n} de {m}", audio_of: "Audio {n} de {m}", task_of: "Pregunta {n} de {m}",
      part_done: "{part}: lista. ¡Bien hecho!", stopped_early: "Terminamos {part} un poco antes para que no se volviera frustrante. Es normal y cuenta igual.",
      play: "Escuchar el audio", play_again: "Escucharlo otra vez", plays_left: "Te quedan {n}", play_left: "Te queda 1", no_plays: "Ya no quedan reproducciones",
      playing: "Reproduciendo…", no_voice: "Tu navegador no tiene voz en español, así que aquí está el texto para leer:",
      choose_all: "Contesta todas las preguntas para seguir (No sé también vale).",
      w_help: "Entre 80 y 200 palabras. En español y sin traductor.", words: "{n} palabras",
      w_short: "Escribe un poco más primero (por lo menos 20 palabras).", w_send: "Guardar y seguir",
      sp_help: "Piénsalo un momento. Luego toca el botón y contesta en voz alta, de 1 a 2 minutos.",
      sp_start: "Empezar a hablar", sp_stop: "Ya terminé", sp_redo: "Grabar otra vez", sp_listening: "Escuchando…",
      sp_heard: "Lo que oyó el micrófono:", sp_fix: "Si el micrófono se equivocó en una palabra, puedes corregirla. Por favor no mejores tu español.",
      sp_type: "Tu navegador no puede escuchar, así que escribe lo que dirías:",
      sp_type_link: "Mejor escribir mi respuesta", sp_need: "Contesta primero (grabando o escribiendo) para seguir.",
      sp_blocked: "El micrófono está bloqueado. Permítelo en tu navegador o escribe tu respuesta.",
      sp_empty: "El micrófono no oyó nada. Intenta otra vez más cerca o escribe tu respuesta.",
      res_title: "Tu nivel", res_sub: "Del {date}.", res_skills: "Tus cinco habilidades",
      res_overall_note: "Tu nivel es el promedio de tus cinco habilidades.",
      res_partial: "Este nivel sale solo de gramática, lectura y comprensión auditiva. La escritura y la expresión oral esperan a Claude.",
      grading: "Claude está calificando tu escritura y tu expresión oral. Tarda como un minuto…",
      grade_now: "Calificar escritura y expresión oral", grade_retry: "Intentar otra vez",
      grade_offline: "La calificación con Claude todavía no está lista. Tus respuestas están guardadas para calificarlas después.",
      grade_signin: "Las correcciones con IA de estudio son solo para usuarios de pago. ¡Todo lo demás es gratis para probar! ¿Ya tienes cuenta de pago? Inicia sesión arriba y califica tu escritura y tu expresión oral.", grade_paid: "Las correcciones con IA de estudio son solo para usuarios de pago. ¡Todo lo demás es gratis para probar!",
      grade_error: "Algo salió mal al calificar. Tus respuestas están guardadas.",
      strengths: "Lo que haces bien", practice: "Qué practicar ahora", fixes_w: "Tu escritura: pequeñas correcciones", fixes_s: "Tu expresión oral: pequeñas correcciones",
      you_wrote: "Escribiste", you_said: "Dijiste", better: "Mejor",
      review_h: "Preguntas que fallaste", review_sub: "La respuesta correcta y por qué.", your_answer: "Tu respuesta", right_answer: "Respuesta correcta",
      topic_link: "Abrir el acordeón", lowest: "Tu habilidad más baja ahora es {skill}.",
      tip_grammar: "Usa el enfoque de gramática del lunes y del jueves para los temas de abajo.",
      tip_reading: "Sigue leyendo todos los días y guarda las palabras que no conoces.",
      tip_listening: "Escucha español todos los días: un pódcast, una serie o a tu pareja. Intenta sin subtítulos.",
      tip_writing: "Los miércoles, escribe un poco más cada semana y léelo en voz alta.",
      tip_speaking: "Habla en voz alta todos los días, aunque sea a solas. El cuento del martes es perfecto para esto.",
      home: "Volver al inicio", history: "Resultados anteriores", none_yet: "Todavía no hay resultados.",
      lv_pre: "Empezando: conoces algunas palabras y frases.",
      lv_A1: "Principiante: frases sencillas y conocidas, presentarte, preguntas básicas.",
      lv_A2: "Básico: te defiendes en situaciones de todos los días, como compras, planes y pláticas sencillas.",
      lv_B1: "Intermedio: te manejas en casi todas las situaciones diarias y hablas de experiencias y planes.",
      lv_B2: "Intermedio alto: platicas con nativos con soltura y explicas tu punto de vista.",
      lv_C1: "Avanzado: te expresas con fluidez y flexibilidad, incluso sobre temas complejos.",
      lv_C2: "Maestría: entiendes casi todo y te expresas con precisión.",
      card_h: "Tu nivel", card_res: "La Brújula: tu nivel es {lvl}", sc_h: "Tus puntajes en detalle", sc_sub: "Tu nivel es el panorama general. Estos números muestran avances más pequeños.", of100: "de 100", n_right: "{c} de {n} correctas.", no_score: "Solo nivel",
      chg_up: "Subiste {d} puntos (antes {p})", chg_down: "Bajaste {d} puntos (antes {p})", chg_same: "Casi igual que la vez pasada ({p})", tot_part: "De {parts}.",
      cr_range: "Variedad", cr_accuracy: "Precisión", cr_flow: "Fluidez", cr_task: "Tarea",
      rep_1: "1 de estas preguntas ya había salido en otra prueba, así que este puntaje puede estar un poco alto.", rep_n: "{n} de estas preguntas ya habían salido en otra prueba, así que este puntaje puede estar un poco alto.",
      re_sub: "Claude calificó esta prueba antes de que hubiera puntajes. Tu nivel y tus comentarios se quedan igual.", re_btn: "Obtener puntajes de escritura y expresión oral", re_busy: "Claude está calificando tus respuestas…", re_old: "Los puntajes todavía no están configurados en Supabase.",
      how_h: "Cómo leer tus puntajes", how1: "No es una calificación escolar. Las preguntas van de A1 a C1, así que entre 60 y 70 es más o menos B1.", how2: "Gramática, lectura y comprensión auditiva son el porcentaje de aciertos. Si una parte terminó antes, las preguntas que no viste cuentan como no correctas.", how3: "Claude da hasta 25 puntos en escritura y en expresión oral por cada cosa: variedad (vocabulario y estructuras), precisión, fluidez y tarea (contestar todo lo que se pide).", how4: "Un cambio de menos de 10 puntos en una parte, o de menos de 5 en tu promedio, puede ser suerte. Fíjate en la tendencia de varias pruebas.",
      hist_note: "El número después de tu nivel es tu puntaje promedio de 100.", hist_star: "* No todas las partes tienen puntaje.",
      retake_btn: "Repetir", retake_any: "Repetir una parte o toda la prueba", cancel: "Cancelar esta prueba",
      cancel_q: "¿Cancelar esta prueba?\n\nLas respuestas de la prueba que empezaste no contarán. Tus resultados anteriores se quedan igual.", cancel_q1: "¿Cancelar esta prueba?\n\nTus respuestas no contarán. Puedes empezar de nuevo cuando quieras.", cancelled: "Prueba cancelada.",
      fb_h: "Comentarios de Claude sobre tu escritura y tu expresión oral", fb_note: "Las otras tres partes son de opción múltiple y las califica el sitio. Mira «Tus cinco habilidades» y «Qué practicar ahora» arriba.",
      retake_h: "Repetir una parte", retake_sub: "Las otras cuatro partes se quedan igual. Obtienes un nivel actualizado, con preguntas nuevas.", retake_of: "{part} (repetida)", kept_from: "Del {date}", retake_note: "{part} repetida el {date}. Las otras partes vienen de resultados anteriores.", retake_busy: "Tienes una prueba sin terminar. Termínala o cancélala y luego puedes repetir una parte.", card_take: "Haz La Brújula", card_take_sub: "Unos 45 minutos. Descubre tu nivel (A1 a C1) y qué practicar.",
      card_cont: "Sigue con La Brújula", card_cont_sub: "Vas en la parte {n} de 5. Sigue donde te quedaste.",
      card_skills: "Gramática {g} · Lectura {r} · Escuchar {l} · Escritura {w} · Hablar {s}",
      pending: "pendiente", from_test: "La Brújula",
      leave_q: "¿Salir de La Brújula? Tus respuestas están guardadas.",
      so_far_h: "Tus resultados hasta ahora", so_far_sub: "{n} de 5 partes listas.", see_so_far: "Ver resultados hasta ahora",
      so_far_level: "Este nivel sale solo de las partes que ya terminaste.",
      so_far_note: "Termina las cinco partes para ver tu nivel completo. Claude califica tu escritura y expresión oral al final.",
      pause: "Pausa", paused_h: "En pausa", paused_p: "Tu reloj está detenido en {t}. Tus respuestas están guardadas.",
      resume: "Seguir", save_leave: "Guardar y seguir después", saved_toast: "Guardado. Sigue donde te quedaste cuando quieras.",
      clock_title: "Tiempo trabajando (se detiene cuando pausas o sales)",
      time_spent: "Tiempo trabajando: {t}", t_min: "{n} min", t_hr: "{h} h {m} min", t_lt1: "menos de un minuto",
    },
  };
  const tr = (k, v) => {
    let s = (W[S().lang] || W.en)[k] ?? W.en[k] ?? k;
    if (v) for (const x in v) s = s.replaceAll(`{${x}}`, v[x]);
    return s;
  };
  const secName = (s) => tr("s_" + s);
  const MINS = { grammar: 8, reading: 10, listening: 8, writing: 15, speaking: 6 };

  // ---------- saved tests ----------
  const tests = () => (S().tests = S().tests || []);
  const draft = () => tests().find((x) => !x.done && !x.gone);
  const finished = () => tests().filter((x) => x.done && !x.gone).sort((a, b) => a.done - b.done);
  const latest = () => { const f = finished(); return f[f.length - 1] || null; };
  const byId = (id) => tests().find((x) => x.id === id);
  function touch(x) { x.upd = Date.now(); api.save(); }

  // ---------- which questions a test uses ----------
  // Each test draws its own set: 4 grammar questions per level, one reading and one listening
  // passage per level, one writing task and one set of speaking questions. It prefers what you
  // haven't seen yet, then what you saw longest ago. Tests from before the bank grew used the first set.
  const WRITES = () => (Array.isArray(B.writing) ? B.writing : [B.writing]);
  const SPEAKS = () => (Array.isArray(B.speaking[0]) ? B.speaking : [B.speaking]);
  const ORIG = {
    grammar: Array.from({ length: 20 }, (_, i) => "g" + (i + 1)),
    reading: ["r1", "r2", "r3", "r4", "r5"], listening: ["l1", "l2", "l3", "l4", "l5"], writing: 0, speaking: 0,
  };
  const setOf = (x) => (x && x.pick) || ORIG;
  const qG = (x) => setOf(x).grammar.map((id) => B.grammar.find((g) => g.id === id)).filter(Boolean);
  const qP = (x, sec) => setOf(x)[sec].map((id) => B[sec].find((p) => p.id === id)).filter(Boolean);
  const wTask = (x) => WRITES()[setOf(x).writing] || WRITES()[0];
  const spSet = (x) => SPEAKS()[setOf(x).speaking] || SPEAKS()[0];
  function pickSet() {
    const last = {};
    for (const t of tests().filter((t) => !t.gone).sort((a, b) => a.started - b.started)) {
      const st = setOf(t);
      for (const k of ["grammar", "reading", "listening"]) for (const id of st[k]) last[id] = t.started;
      last["w" + st.writing] = t.started; last["s" + st.speaking] = t.started;
    }
    const fresh = (arr, key) => arr.map((v) => ({ v, at: last[key(v)] || 0, r: Math.random() })).sort((a, b) => a.at - b.at || a.r - b.r);
    const per = (bank, n) => LV.flatMap((_, lv) => fresh(bank.filter((q) => q.level === lv), (q) => q.id).slice(0, n).map((o) => o.v.id));
    return {
      grammar: per(B.grammar, 4), reading: per(B.reading, 1), listening: per(B.listening, 1),
      writing: fresh(WRITES().map((_, i) => i), (i) => "w" + i)[0].v,
      speaking: fresh(SPEAKS().map((_, i) => i), (i) => "s" + i)[0].v,
    };
  }

  // A whole new test, or (only = one part) a retake of that part that keeps your other four
  // parts from your latest result.
  function newTest(only) {
    const x = { id: "t" + Date.now().toString(36), started: Date.now(), upd: Date.now(), done: 0, g: {}, r: {}, l: {}, plays: {}, w: { text: "", secs: 0 }, s: [], fin: {}, stop: {}, dayLogged: true, pick: pickSet() };
    const b = only ? latest() : null;
    if (b) {
      x.only = only; x.base = b.id; x.from = {};
      const bs = setOf(b), keep = {};
      for (const s of SECS) {
        if (s === only) continue;
        x.fin[s] = b.fin[s] || b.done; x.from[s] = (b.from && b.from[s]) || b.done;
        if (b.stop && b.stop[s] != null) x.stop[s] = b.stop[s];
        if (s === "grammar") { x.pick.grammar = bs.grammar.slice(); x.g = { ...b.g }; }
        if (s === "reading") { x.pick.reading = bs.reading.slice(); x.r = { ...b.r }; }
        if (s === "listening") { x.pick.listening = bs.listening.slice(); x.l = { ...b.l }; x.plays = { ...b.plays }; if (b.noVoice) x.noVoice = { ...b.noVoice }; }
        if (s === "writing") { x.pick.writing = bs.writing; x.w = { ...b.w }; if (b.ai && b.ai.writing) keep.writing = b.ai.writing; }
        if (s === "speaking") { x.pick.speaking = bs.speaking; x.s = (b.s || []).map((a) => ({ ...a })); if (b.ai && b.ai.speaking) keep.speaking = b.ai.speaking; }
      }
      if (b.secBy) x.keptSecs = SECS.filter((s) => s !== only).reduce((a, s) => a + (b.secBy[s] || 0), 0);
      // Grammar, reading or listening retake: Claude's writing and speaking grades carry over as they are.
      if (keep.writing && keep.speaking) x.ai = { ...b.ai };
      else if (keep.writing || keep.speaking) x.aiKeep = keep;
    }
    tests().push(x); touch(x); return x;
  }
  const nextSec = (x) => SECS.find((s) => !x.fin[s]);

  // ---------- the clock: counts only while you're on a question, not paused, and the page is open ----------
  // Time is kept in x.secs (whole test) and x.secBy[part], and saved every 30 seconds and whenever it stops.
  let run = null, paused = false, clockTick = null;
  const SCREEN = /^#test\/(grammar|reading|listening|writing|speaking)\/\d+/;
  const secsNow = (x) => (x.secs || 0) + (run && run.id === x.id ? Math.floor((Date.now() - run.t0) / 1000) : 0);
  const clockTxt = (t) => { const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, ss = String(t % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`; };
  function dur(t) {
    const m = Math.round((t || 0) / 60);
    if (m < 1) return tr("t_lt1");
    return m < 60 ? tr("t_min", { n: m }) : tr("t_hr", { h: Math.floor(m / 60), m: m % 60 });
  }
  function bank() {
    if (!run) return;
    const x = byId(run.id), t = Math.floor((Date.now() - run.t0) / 1000);
    if (!t) return;
    run.t0 += t * 1000;
    if (x) { x.secs = (x.secs || 0) + t; x.secBy = x.secBy || {}; x.secBy[run.sec] = (x.secBy[run.sec] || 0) + t; logOld(); api.addStudy(t * 1000); touch(x); }
  }
  function clockStop() { bank(); run = null; clearInterval(clockTick); }
  // Tests timed before study time counted them: add that time to today once.
  function logOld() {
    for (const x of tests()) if (!x.dayLogged) { x.dayLogged = true; if (x.secs) { api.addStudy(x.secs * 1000); touch(x); } }
  }
  function clockStart(x, sec) {
    if (paused || document.hidden || !x) return;
    if (run && run.id === x.id && run.sec === sec) return;
    clockStop();
    run = { id: x.id, sec, t0: Date.now(), saved: Date.now() };
    clockTick = setInterval(() => {
      if (!run) { clearInterval(clockTick); return; }
      const y = byId(run.id), el = document.getElementById("lt-clock");
      if (el && y) el.textContent = clockTxt(secsNow(y));
      if (Date.now() - run.saved >= 30000) { run.saved = Date.now(); bank(); }
    }, 1000);
  }
  // Put whatever is typed in a box into the test right away (before pausing or leaving).
  function keepTyping(x) {
    clearTimeout(typing);
    const w = document.getElementById("lt-w"); if (w) x.w.text = w.value;
    const sp = document.getElementById("lt-s");
    if (sp) { const n = Number(sp.dataset.n); x.s[n] = { ...(x.s[n] || { secs: 0 }), text: sp.value, typed: !!sp.dataset.typed || !!(x.s[n] && x.s[n].typed) }; }
    touch(x);
  }
  function clockFromHash() {
    const m = location.hash.match(SCREEN), x = draft();
    if (m && x && !x.fin[m[1]]) clockStart(x, m[1]); else { clockStop(); paused = false; }
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) clockStop(); else if (api) clockFromHash(); });
  addEventListener("pagehide", () => { if (api) clockStop(); });

  // Options are shown in a mixed order that stays the same for this test.
  function order(x, key, n) {
    let h = 2166136261; for (const ch of x.id + key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ---------- scoring ----------
  // Every objective item, by section: { key, level, right }
  function items(x, sec) {
    if (sec === "grammar") return qG(x).map((g) => ({ key: g.id, level: g.level, ans: x.g[g.id], topic: g.topic, g }));
    const bank = qP(x, sec), store = sec === "reading" ? x.r : x.l;
    return bank.flatMap((p) => p.qs.map((q, i) => ({ key: `${p.id}.${i}`, level: p.level, ans: store[`${p.id}.${i}`], p, q })));
  }
  function byLevel(x, sec) {
    const out = LV.map(() => [0, 0]);
    for (const it of items(x, sec)) { out[it.level][1]++; if (it.ans === 0) out[it.level][0]++; }
    return out;
  }
  // Every right answer counts, at any level. Each level adds up to 1 point (A1 to C1, so 0 to 5),
  // after taking away what random guessing would score (1 in 4). The total rounds down to a half
  // level: 2.5 is A2+, 3 is B1. One or two slips on easy questions can no longer sink a whole skill.
  function skillNum(x, sec) {
    const guess = 0.25;
    const pts = byLevel(x, sec).reduce((sum, [c, n]) => sum + (n ? Math.max(0, (c / n - guess) / (1 - guess)) : 0), 0);
    return Math.floor((pts + 1e-9) * 2) / 2;
  }
  const AI_LV = { "Pre-A1": 0, A1: 1, "A1+": 1.5, A2: 2, "A2+": 2.5, B1: 3, "B1+": 3.5, B2: 4, "B2+": 4.5, C1: 5, "C1+": 5.5, C2: 6 };
  function label(n) {
    if (n == null) return "–";
    if (n >= 6) return "C2";
    if (n < 1) return "Pre-A1";
    return LV[Math.floor(n) - 1] + (n % 1 ? "+" : "");
  }
  function skills(x) {
    const ai = x.ai || {};
    return {
      grammar: x.fin.grammar ? skillNum(x, "grammar") : null,
      reading: x.fin.reading ? skillNum(x, "reading") : null,
      listening: x.fin.listening ? skillNum(x, "listening") : null,
      writing: ai.writing && ai.writing.level in AI_LV ? AI_LV[ai.writing.level] : null,
      speaking: ai.speaking && ai.speaking.level in AI_LV ? AI_LV[ai.speaking.level] : null,
    };
  }
  function overall(x) {
    const v = Object.values(skills(x)).filter((n) => n != null);
    if (!v.length) return null;
    return Math.floor((v.reduce((a, b) => a + b, 0) / v.length) * 2) / 2;
  }
  // ---------- scores: percent correct, or Claude's score out of 100 ----------
  // Every test has the same number of questions per level, so percentages compare from test to test.
  // Questions you didn't reach (a part that stopped early) count as not correct.
  const CRIT = ["range", "accuracy", "flow", "task"], AIS = ["writing", "speaking"], SAME = 10, SAME_ALL = 5;
  function score(x, sec) {
    if (AIS.includes(sec)) {
      const sc = x.ai && x.ai[sec] && x.ai[sec].scores; if (!sc) return null;
      const parts = CRIT.map((k) => Math.max(0, Math.min(25, Math.round(Number(sc[k]) || 0))));
      return { pct: parts.reduce((a, b) => a + b, 0), parts };
    }
    if (!x.fin[sec]) return null;
    const by = byLevel(x, sec), c = by.reduce((a, b) => a + b[0], 0), n = by.reduce((a, b) => a + b[1], 0);
    return n ? { pct: Math.round((c / n) * 100), c, n, by } : null;
  }
  // The average of the parts that have a score. Two tests are compared on the parts that both have.
  function total(x, only) {
    const v = (only || SECS).map((s) => [s, score(x, s)]).filter(([, r]) => r);
    return v.length ? { pct: Math.round(v.reduce((a, [, r]) => a + r.pct, 0) / v.length), secs: v.map(([s]) => s) } : null;
  }
  const kept = (x, s) => !!(x.from && x.from[s]);
  // The last time you really took this part before this test (not a copy kept by a retake of another part).
  const prevTake = (x, s) => finished().filter((y) => y.id !== x.id && y.done < (x.done || Infinity) && !kept(y, s) && score(y, s)).pop() || null;
  function change(now, before, same = SAME) {
    const d = now - before, cls = Math.abs(d) < same ? "same" : d > 0 ? "up" : "down";
    return `<span class="lt-chg ${cls}">${tr("chg_" + cls, { d: Math.abs(d), p: before })}</span>`;
  }
  // How many of a part's questions were also in an earlier test: a repeat is easier the second time.
  function repeats(x, s) {
    const seen = new Set(finished().filter((y) => y.id !== x.id && y.started < x.started && !kept(y, s)).flatMap((y) => items(y, s).filter((i) => i.ans != null).map((i) => i.key)));
    return items(x, s).filter((i) => i.ans != null && seen.has(i.key)).length;
  }
  function scoreCard(x) {
    const row = (s) => {
      const r = score(x, s), p = r && !kept(x, s) ? prevTake(x, s) : null, ai = AIS.includes(s);
      if (!r) return `<div class="lt-sc" style="--c:var(--${COLORS[s]})"><div class="lt-sch"><b>${secName(s)}</b><em><small>${tr(ai && x.ai && x.ai[s] ? "no_score" : "pending")}</small></em></div></div>`;
      const rep = !ai && !kept(x, s) ? repeats(x, s) : 0;
      return `<div class="lt-sc" style="--c:var(--${COLORS[s]})"><div class="lt-sch"><b>${secName(s)}</b><em>${r.pct}${ai ? `<small> ${tr("of100")}</small>` : "%"}</em></div>
        <p>${ai ? "" : tr("n_right", { c: r.c, n: r.n }) + " "}${kept(x, s) ? `<span class="lt-chg same">${esc(tr("kept_from", { date: fmt(x.from[s]) }))}</span>` : p ? change(r.pct, score(p, s).pct) : ""}</p>
        <div class="lt-lv">${ai ? r.parts.map((v, i) => `<span><small>${tr("cr_" + CRIT[i])}</small><b>${v}<i>/25</i></b><u><i style="width:${v * 4}%"></i></u></span>`).join("")
          : r.by.map(([c, n], i) => `<span><small>${LV[i]}</small><b>${c}<i>/${n}</i></b><u><i style="width:${n ? (c / n) * 100 : 0}%"></i></u></span>`).join("")}</div>
        ${rep ? `<p class="hint">${tr(rep === 1 ? "rep_1" : "rep_n", { n: rep })}</p>` : ""}</div>`;
    };
    const need = x.done && AIS.some((s) => x.ai && x.ai[s] && !x.ai[s].scores);
    return `<div class="card lt-scores"><h3>${tr("sc_h")}</h3><p class="hint">${tr("sc_sub")}</p>${SECS.map(row).join("")}
      ${need ? `<div class="lt-re100"><p class="hint">${tr("re_sub")}</p>${grading[x.id] ? `<p><span class="spin"></span>${tr("re_busy")}</p>` : `<button class="btn" data-lt="rescore" data-id="${x.id}">${tr("re_btn")}</button>`}</div>` : ""}
      <details class="lt-how"><summary>${tr("how_h")}</summary><ul><li>${tr("how1")}</li><li>${tr("how2")}</li><li>${tr("how3")}</li><li>${tr("how4")}</li></ul></details></div>`;
  }
  // The line under your level: the average score, and how it compares with the test before.
  function totalLine(x) {
    const a = total(x); if (!a) return "";
    const y = finished().filter((z) => z.id !== x.id && z.done < (x.done || Infinity)).pop(), both = y ? a.secs.filter((s) => score(y, s)) : [];
    const cmp = both.length ? change(total(x, both).pct, total(y, both).pct, SAME_ALL) : "";
    return `<p class="lt-total"><b>${a.pct}</b> ${tr("of100")} ${cmp}${a.secs.length < 5 ? `<small>${tr("tot_part", { parts: a.secs.map((s) => secName(s).toLowerCase()).join(", ") })}</small>` : ""}</p>`;
  }
  const descFor = (n) => n == null ? "" : n < 1 ? tr("lv_pre") : tr("lv_" + (n >= 6 ? "C2" : LV[Math.floor(n) - 1]));

  // Grammar topics missed at or below one level above your own: what to work on.
  const missedBefore = (ts) => weakTopics(finished().filter((x) => x.done < ts).pop() || null);
  function weakTopics(x) {
    if (!x || !x.fin.grammar) return [];
    const lvl = Math.max(1, Math.floor(skillNum(x, "grammar")));
    const tally = {};
    for (const it of items(x, "grammar")) if (it.ans !== 0 && it.level <= lvl) tally[it.topic] = (tally[it.topic] || 0) + 1;
    return Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([topic, n]) => ({ topic, n, ...B.topics[topic] }));
  }

  // ---------- pages ----------
  let root = null;
  function render(el, a, b) {
    root = el;
    logOld();
    if (!(SECS.includes(a) && b !== undefined)) { clockStop(); paused = false; }
    if (a === "results") return renderResults(b);
    if (SECS.includes(a)) {
      const x = draft(); if (!x) { location.hash = "#test"; return; }
      return b === undefined ? renderSectionIntro(x, a) : renderScreen(x, a, Number(b) || 0);
    }
    renderIntro();
  }

  function sectionStatus(x, s) {
    if (!x) return finished().length ? "" : `<em>${tr("not_started")}</em>`;
    if (x.from && x.from[s]) return `<em class="ok">${esc(tr("kept_from", { date: fmt(x.from[s]) }))}</em>`;
    if (x.fin[s]) return `<em class="ok">✓ ${tr("done_tick")}</em>`;
    const started = s === "writing" ? !!x.w.text : s === "speaking" ? x.s.length > 0 : items(x, s).some((it) => it.ans != null);
    return `<em class="${started ? "go" : ""}">${tr(started ? "in_progress" : "not_started")}</em>`;
  }
  function renderIntro(gate = false) {
    const x = draft(), last = latest(), fresh = gate || isNew();
    const go = x ? nextSec(x) : null;
    root.innerHTML = `<section class="page lt"><div class="wrap">
      <div class="center"><div class="eyebrow">${tr("tagline")}</div><h1>${tr(fresh ? "title_new" : "title")}</h1><p class="lede">${tr(fresh ? "lede_new" : "lede")}</p></div>
      ${last && !x ? resultStrip(last) : ""}
      ${x && Object.keys(x.fin).length ? soFarStrip(x) : ""}
      ${last && !x ? `<div class="center lt-reh"><h3>${tr("retake_h")}</h3><p class="hint">${tr("retake_sub")}</p></div>` : ""}
      <div class="lt-parts">${SECS.map((s, i) => `<${x ? "a" : "div"} class="lt-part" ${x ? `href="#test/${s}"` : ""} style="--c:var(--${COLORS[s]})">
        <span class="n">${i + 1}</span><div><b>${secName(s)}</b><small>${tr("d_" + s)}</small></div><span class="m">${tr("min_n", { n: MINS[s] })}${sectionStatus(x, s)}${last && !x ? `<button class="pill lt-re" data-lt="retake" data-sec="${s}" aria-label="${tr("retake_btn")}: ${secName(s)}">${tr("retake_btn")}</button>` : ""}</span></${x ? "a" : "div"}>`).join("")}</div>
      <div class="card lt-rules"><h3>${tr("rules_h")}</h3><ul><li>${tr("rule1")}</li><li>${tr("rule2")}</li><li>${tr("rule3")}</li></ul></div>
      <div class="center lt-go">${x ? `<a class="cta" href="#test/${go}">${tr("cont", { part: secName(go) })}</a>${cancelLink()}` : `<button class="cta" data-lt="new">${tr(last ? "again" : "start")}</button>${fresh ? `<p class="lt-later"><a data-lt="later">${tr("later")}</a></p>` : ""}`}</div>
      ${finished().length ? historyList() : ""}
    </div></section>`;
  }
  const cancelLink = () => `<p class="lt-later"><a data-lt="cancel" role="button" tabindex="0">${tr("cancel")}</a></p>`;
  function resultStrip(x) {
    const n = overall(x);
    return `<a class="card lt-strip" href="#test/results/${x.id}"><span class="lvl">${label(n)}</span><div><b>${tr("res_title")}</b><small>${esc(tr("res_sub", { date: fmt(x.done) }))}</small></div><span class="arrow">${tr("see_results")} →</span></a>`;
  }
  function soFarStrip(x) {
    const n = overall(x);
    return `<a class="card lt-strip" href="#test/results/${x.id}"><span class="lvl">${label(n)}</span><div><b>${tr("so_far_h")}</b><small>${esc(tr("so_far_sub", { n: Object.keys(x.fin).length }))}</small></div><span class="arrow">${tr("see_so_far")} →</span></a>`;
  }
  function historyList() {
    return `<div class="card lt-hist"><h3>${tr("history")}</h3>${finished().slice().reverse().map((x) => `<a class="row" href="#test/results/${x.id}"><span>${esc(fmt(x.done))}${x.only ? ` · <small>${esc(tr("retake_of", { part: secName(x.only) }))}</small>` : ""}</span><b>${label(overall(x))}${total(x) ? `<small> · ${total(x).pct}${total(x).secs.length < 5 ? "*" : ""}</small>` : ""}</b></a>`).join("")}${finished().some((x) => total(x)) ? `<p class="hint">${tr("hist_note")}${finished().some((x) => (total(x) || { secs: SECS }).secs.length < 5) ? " " + tr("hist_star") : ""}</p>` : ""}</div>`;
  }
  const fmt = (ts) => new Date(ts).toLocaleDateString(S().lang === "es" ? "es-MX" : "en-US", { month: "long", day: "numeric", year: "numeric" });

  function head(x, sec, sub, live) {
    const i = SECS.indexOf(sec);
    const clock = live ? `<div class="lt-clockrow"><span class="lt-clock" title="${esc(tr("clock_title"))}"><b id="lt-clock">${clockTxt(secsNow(x))}</b></span>
      ${paused ? "" : `<button class="btn lt-pause" data-lt="pause">${tr("pause")}</button>`}</div>` : "";
    return `<div class="lt-head" style="--c:var(--${COLORS[sec]})"><div class="lt-top"><a class="lt-exit" href="#test">← ${tr("title")}</a>${clock}</div>
      <div class="lt-steps">${SECS.map((s, j) => `<i class="${x.fin[s] ? "done" : j === i ? "on" : ""}"></i>`).join("")}</div>
      <div class="lt-where"><b>${tr("part_n", { n: i + 1 })} · ${secName(sec)}</b>${sub ? `<span>${sub}</span>` : ""}</div></div>`;
  }
  function renderSectionIntro(x, sec) {
    const i = SECS.indexOf(sec), prev = SECS[i - 1];
    const note = prev && x.fin[prev] && !(x.from && x.from[prev]) ? (x.stop[prev] != null ? tr("stopped_early", { part: secName(prev) }) : tr("part_done", { part: secName(prev) })) : "";
    if (x.fin[sec]) { root.innerHTML = `<section class="page lt narrow">${head(x, sec)}<div class="card center"><p>✓ ${tr("part_done", { part: secName(sec) })}</p><a class="cta" href="#test/${nextSec(x) || "results/" + x.id}">${tr("next")}</a></div></section>`; return; }
    root.innerHTML = `<section class="page lt narrow">${head(x, sec)}
      ${note ? `<p class="lt-note">${note}</p>` : ""}
      <div class="lt-intro" style="--c:var(--${COLORS[sec]})"><span class="n">${i + 1}</span><h2>${secName(sec)}</h2><p>${tr("d_" + sec)}</p><p class="hint">${tr("min_n", { n: MINS[sec] })}</p>
      <a class="cta" href="#test/${sec}/${resumeAt(x, sec)}">${tr("begin_part", { part: secName(sec) })}</a>${x.only ? cancelLink() : ""}</div></section>`;
  }
  // First screen without an answer, so you continue where you stopped.
  function resumeAt(x, sec) {
    if (sec === "grammar") { const i = qG(x).findIndex((g) => x.g[g.id] == null); return Math.max(0, i); }
    if (sec === "reading" || sec === "listening") {
      const bank = qP(x, sec), st = sec === "reading" ? x.r : x.l;
      const i = bank.findIndex((p) => p.qs.some((_, k) => st[`${p.id}.${k}`] == null)); return Math.max(0, i);
    }
    if (sec === "speaking") return Math.min(x.s.length, spSet(x).length - 1);
    return 0;
  }

  function optList(x, key, opts, chosen, name) {
    const ord = order(x, key, opts.length);
    return `<div class="lt-opts" role="radiogroup">${ord.map((k) => `<button type="button" class="lt-opt ${chosen === k ? "on" : ""}" data-lt="pick" data-key="${esc(key)}" data-v="${k}" data-store="${name}">${esc(opts[k])}</button>`).join("")}
      <button type="button" class="lt-opt nose ${chosen === -1 ? "on" : ""}" data-lt="pick" data-key="${esc(key)}" data-v="-1" data-store="${name}">${tr("nose")}</button></div>`;
  }
  function renderScreen(x, sec, n) {
    if (x.fin[sec]) { location.hash = `#test/${sec}`; return; }
    if (paused) {
      root.innerHTML = `<section class="page lt narrow">${head(x, sec, "", true)}
        <div class="card lt-paused"><h2>${tr("paused_h")}</h2><p>${tr("paused_p", { t: clockTxt(secsNow(x)) })}</p>
        <div class="row"><button class="cta" data-lt="resume">${tr("resume")}</button><button class="btn" data-lt="save-leave">${tr("save_leave")}</button></div></div></section>`;
      return;
    }
    clockStart(x, sec);
    if (sec === "grammar") return screenGrammar(x, n);
    if (sec === "reading" || sec === "listening") return screenPassage(x, sec, n);
    if (sec === "writing") return screenWriting(x);
    return screenSpeaking(x, n);
  }
  function navRow(sec, n, ready, last) {
    return `<div class="lt-nav">${n > 0 ? `<a class="btn" href="#test/${sec}/${n - 1}">← ${tr("back")}</a>` : "<span></span>"}
      <button class="cta" data-lt="next" data-sec="${sec}" data-n="${n}" ${ready ? "" : "disabled"}>${last ? tr("finish_part") : tr("next")}</button></div>`;
  }
  function screenGrammar(x, n) {
    const G = qG(x), g = G[n]; if (!g) { location.hash = "#test/grammar"; return; }
    const q = esc(g.q).replace("___", `<span class="blank">${x.g[g.id] >= 0 ? esc(g.opts[x.g[g.id]]) : "_____"}</span>`);
    root.innerHTML = `<section class="page lt narrow">${head(x, "grammar", tr("q_of", { n: n + 1, m: G.length }), true)}
      <div class="card lt-q"><p class="lt-big">${q}</p>${optList(x, g.id, g.opts, x.g[g.id], "g")}</div>
      ${navRow("grammar", n, x.g[g.id] != null, n === G.length - 1)}</section>`;
  }
  function screenPassage(x, sec, n) {
    const bank = qP(x, sec), st = sec === "reading" ? x.r : x.l, p = bank[n];
    if (!p) { location.hash = `#test/${sec}`; return; }
    const ready = p.qs.every((_, k) => st[`${p.id}.${k}`] != null);
    const name = sec === "reading" ? "r" : "l";
    let body;
    if (sec === "reading") body = `<div class="lt-text"><h3>${esc(p.title)}</h3>${esc(p.text).split("\n").map((l) => `<p>${l}</p>`).join("")}</div>`;
    else {
      const used = x.plays[p.id] || 0, left = Math.max(0, 2 - used), fallback = x.noVoice && x.noVoice[p.id];
      body = fallback ? `<div class="lt-text"><p class="hint">${tr("no_voice")}</p><p>${esc(p.text)}</p></div>`
        : `<div class="lt-audio"><button class="lt-play" data-lt="play" data-id="${p.id}" ${left ? "" : "disabled"}><svg class="ic" viewBox="0 0 10 12" aria-hidden="true"><path d="M1 1l8 5-8 5z" fill="currentColor"/></svg>${tr(used ? "play_again" : "play")}</button>
          <span class="hint" id="lt-plays">${left ? tr(left === 1 ? "play_left" : "plays_left", { n: left }) : tr("no_plays")}</span></div>`;
    }
    root.innerHTML = `<section class="page lt narrow">${head(x, sec, tr(sec === "reading" ? "text_of" : "audio_of", { n: n + 1, m: bank.length }), true)}
      <div class="card lt-q">${body}
      ${p.qs.map((q, k) => `<div class="lt-sub"><p class="lt-qq"><b>${k + 1}.</b> ${esc(q.q)}</p>${optList(x, `${p.id}.${k}`, q.opts, st[`${p.id}.${k}`], name)}</div>`).join("")}</div>
      ${ready ? "" : `<p class="hint center">${tr("choose_all")}</p>`}
      ${navRow(sec, n, ready, n === bank.length - 1)}</section>`;
  }
  const wc = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;
  let wStart = 0;
  function screenWriting(x) {
    wStart = Date.now();
    root.innerHTML = `<section class="page lt narrow">${head(x, "writing", "", true)}
      <div class="card lt-q"><p class="lt-prompt">${esc(wTask(x).es).replace(/\n/g, "<br>")}</p><p class="hint">${esc(wTask(x).en)}</p>
      <p class="hint">${tr("w_help")}</p>
      <textarea id="lt-w" rows="12" lang="es" spellcheck="false" autocapitalize="sentences" placeholder="Hola, …">${esc(x.w.text)}</textarea>
      <p class="hint" id="lt-wc">${tr("words", { n: wc(x.w.text) })}</p></div>
      <div class="lt-nav"><span></span><button class="cta" data-lt="next" data-sec="writing" data-n="0">${tr("w_send")}</button></div></section>`;
  }

  // ---------- speaking: the browser writes down what you say ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recOn = false, recText = "", recInterim = "", recStart = 0, recTick = null, recErr = "", typeMode = false;
  function screenSpeaking(x, n) {
    const SP = spSet(x), q = SP[n]; if (!q) { location.hash = "#test/speaking"; return; }
    const a = x.s[n], canTalk = !!SR && !typeMode && !(a && a.typed);
    let box;
    if (recOn) box = `<div class="lt-rec on"><button class="lt-mic on" data-lt="rec-stop"><span class="dot"></span>${tr("sp_stop")}</button><span class="hint" id="lt-rt">0:00 · ${tr("sp_listening")}</span>
        <p class="lt-live" id="lt-live">${esc(recText)} <i>${esc(recInterim)}</i></p></div>`;
    else if (canTalk) box = `<div class="lt-rec"><button class="lt-mic" data-lt="rec-start">${tr(a && a.text ? "sp_redo" : "sp_start")}</button>
        ${recErr ? `<p class="lt-warn">${tr(recErr)}</p>` : ""}
        ${a && a.text ? `<p class="hint">${tr("sp_heard")}</p><textarea id="lt-s" rows="6" lang="es" data-n="${n}">${esc(a.text)}</textarea><p class="hint">${tr("sp_fix")}</p>` : ""}
        <p class="hint"><a data-lt="type">${tr("sp_type_link")}</a></p></div>`;
    else box = `<div class="lt-rec"><p class="hint">${tr("sp_type")}</p><textarea id="lt-s" rows="7" lang="es" data-n="${n}" data-typed="1">${esc(a ? a.text : "")}</textarea></div>`;
    root.innerHTML = `<section class="page lt narrow">${head(x, "speaking", tr("task_of", { n: n + 1, m: SP.length }), true)}
      <div class="card lt-q"><p class="lt-prompt">${esc(q.es)}</p><p class="hint">${esc(q.en)}</p><p class="hint">${tr("sp_help")}</p>${box}</div>
      ${navRow("speaking", n, !recOn && !!(a && a.text && a.text.trim()), n === SP.length - 1)}
      ${!recOn && !(a && a.text) ? `<p class="hint center">${tr("sp_need")}</p>` : ""}</section>`;
  }
  function recStartFn(x, n) {
    recErr = ""; recText = ""; recInterim = ""; recOn = true; recStart = Date.now();
    rec = new SR(); rec.lang = "es-MX"; rec.continuous = true; rec.interimResults = true;
    let base = "";
    rec.onresult = (e) => {
      let fin = "", mid = "";
      for (let i = 0; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += r[0].transcript + " "; else mid += r[0].transcript; }
      recText = (base + fin).replace(/\s+/g, " ").trim(); recInterim = mid;
      const live = document.getElementById("lt-live"); if (live) live.innerHTML = `${esc(recText)} <i>${esc(recInterim)}</i>`;
    };
    rec.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { recErr = "sp_blocked"; recOn = false; render(root, "speaking", String(n)); } };
    // Phones stop listening after a pause; keep going until you tap "I'm done".
    rec.onend = () => { if (recOn) { base = recText + " "; try { rec.start(); } catch (e) { /* already running */ } } };
    try { rec.start(); } catch (e) { recErr = "sp_blocked"; recOn = false; }
    clearInterval(recTick);
    recTick = setInterval(() => {
      const el = document.getElementById("lt-rt"); if (!recOn) { clearInterval(recTick); return; }
      const s = Math.floor((Date.now() - recStart) / 1000);
      if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · ${tr("sp_listening")}`;
      if (s >= 180) recStopFn(x, n);
    }, 500);
    render(root, "speaking", String(n));
  }
  function recStopFn(x, n) {
    if (!recOn) return;
    recOn = false; clearInterval(recTick);
    try { rec.stop(); } catch (e) { /* ignore */ }
    const text = (recText + " " + recInterim).replace(/\s+/g, " ").trim();
    if (!text) recErr = "sp_empty";
    else { x.s[n] = { text, secs: Math.round((Date.now() - recStart) / 1000), typed: false }; touch(x); }
    render(root, "speaking", String(n));
  }

  // ---------- listening: the browser's Spanish voice ----------
  function spanishVoice() { return window.EstudioVoice.best(S().settings.voice); }
  if (window.speechSynthesis) speechSynthesis.getVoices();
  let playingId = null;
  function stopAudio() { if (window.speechSynthesis) speechSynthesis.cancel(); if (recOn) { recOn = false; clearInterval(recTick); try { rec.stop(); } catch (e) { /* ignore */ } } }
  function play(x, id) {
    const p = B.listening.find((c) => c.id === id); if (!p) return;
    const voice = spanishVoice();
    if (!voice) { x.noVoice = { ...(x.noVoice || {}), [id]: true }; touch(x); api.render(); return; }
    if ((x.plays[id] || 0) >= 2) return;
    x.plays[id] = (x.plays[id] || 0) + 1; touch(x);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(p.text); u.voice = voice; u.lang = voice.lang; u.rate = p.rate || 1;
    playingId = id;
    const btn = root.querySelector(".lt-play");
    if (btn) { btn.disabled = true; btn.innerHTML = `${tr("playing")}`; }
    u.onend = u.onerror = () => { playingId = null; if (location.hash.startsWith("#test/listening")) api.render(); };
    speechSynthesis.speak(u);
  }

  // ---------- moving through the test ----------
  function next(x, sec, n) {
    if (sec === "writing") {
      const ta = document.getElementById("lt-w"), text = ta ? ta.value : x.w.text;
      if (wc(text) < 20) { api.toast(tr("w_short")); return; }
      x.w.text = text; x.w.secs = (x.w.secs || 0) + Math.round((Date.now() - wStart) / 1000);
      return finishSec(x, sec);
    }
    if (sec === "speaking") {
      const ta = document.getElementById("lt-s");
      if (ta && ta.value.trim()) x.s[n] = { ...(x.s[n] || { secs: 0 }), text: ta.value.trim(), typed: !!ta.dataset.typed || !!(x.s[n] && x.s[n].typed) };
      touch(x); recErr = ""; typeMode = false;
      if (n + 1 < spSet(x).length) { location.hash = `#test/speaking/${n + 1}`; return; }
      return finishSec(x, sec);
    }
    // grammar, reading, listening: after each level, stop early if this level and the one before were mostly wrong
    const isEnd = sec === "grammar" ? (n + 1) % 4 === 0 : true;
    const list = sec === "grammar" ? qG(x) : qP(x, sec);
    const level = list[n].level, total = list.length;
    if (isEnd && level >= 1) {
      const by = byLevel(x, sec).map(([c, m]) => c / m);
      if (by[level] < 0.5 && by[level - 1] < 0.5 && n + 1 < total) { x.stop[sec] = level; return finishSec(x, sec); }
    }
    if (n + 1 < total) { location.hash = `#test/${sec}/${n + 1}`; return; }
    finishSec(x, sec);
  }
  function finishSec(x, sec) {
    x.fin[sec] = Date.now();
    const nx = nextSec(x);
    if (!nx) { x.done = Date.now(); touch(x); location.hash = `#test/results/${x.id}`; return; }
    touch(x); location.hash = `#test/${nx}`;
  }

  // ---------- results ----------
  const grading = {};
  function renderResults(id) {
    const x = id ? byId(id) : latest();
    if (!x || (!x.done && !Object.keys(x.fin).length)) { location.hash = "#test"; return; }
    const sk = skills(x), n = overall(x), aiDone = !!(x.ai && x.ai.writing && x.ai.speaking);
    if (x.done && !aiDone && !grading[x.id] && !x.aiErr) grade(x);
    const bar = (s) => { const v = sk[s]; const pct = v == null ? 0 : Math.min(100, (v / 5) * 100);
      return `<div class="lt-bar" style="--c:var(--${COLORS[s]})"><span>${secName(s)}</span><div class="track">${LV.map(() => "<i></i>").join("")}<b style="width:${pct}%"></b></div><em>${v == null ? `<small>${tr("pending")}</small>` : label(v)}</em></div>`; };
    const vals = Object.entries(sk).filter(([, v]) => v != null), low = vals.length ? vals.sort((a, b) => a[1] - b[1])[0][0] : null;
    const weak = weakTopics(x), ai = x.ai || {};
    const list = (arr) => (arr || []).filter(Boolean).map((s) => `<li>${esc(s)}</li>`).join("");
    // With the coach module loaded, each correction gets a "Save as flashcard" button.
    const saveable = (f, k, wrote) => window.Coach ? window.Coach.fixRows(f, `test-${x.id}-${k}`, "test", wrote) + window.Coach.saveAllBtn(f, `test-${x.id}-${k}`) : fixes(f, tr(wrote ? "you_wrote" : "you_said"));
    const fixes = (f, label1) => (f || []).length ? `<div class="lt-fixes">${f.map((r) => `<div class="fx"><span class="was"><small>${label1}</small><s>${esc(r.wrong)}</s></span><span class="now"><small>${tr("better")}</small>${esc(r.right)}</span><p>${esc(r.why)}</p></div>`).join("")}</div>` : "";
    const missed = items(x, "grammar").filter((it) => it.ans !== 0 && it.ans != null)
      .concat(items(x, "reading").filter((it) => it.ans !== 0 && it.ans != null), items(x, "listening").filter((it) => it.ans !== 0 && it.ans != null));
    let status = "";
    if (!x.done) status = `<div class="card lt-wait"><p>${tr("so_far_note")}</p><a class="cta" href="#test/${nextSec(x)}">${tr("cont", { part: secName(nextSec(x)) })}</a></div>`;
    else if (!aiDone) {
      if (grading[x.id]) status = `<div class="card lt-wait"><span class="spin"></span>${tr("grading")}</div>`;
      else if (x.aiErr) status = `<div class="card lt-wait"><p>${tr(x.aiErr === "offline" ? "grade_offline" : x.aiErr === "signin" ? "grade_signin" : x.aiErr === "paid" ? "grade_paid" : "grade_error")}</p>${x.aiErr === "paid" ? "" : `<button class="btn" data-lt="grade" data-id="${x.id}">${tr(x.aiErr === "error" ? "grade_retry" : "grade_now")}</button>`}</div>`;
    }
    root.innerHTML = `<section class="page lt"><div class="wrap">
      <div class="center"><div class="eyebrow">${esc(x.done ? tr("res_sub", { date: fmt(x.done) }) : tr("so_far_h"))}</div><h1 class="lt-level">${label(n)}</h1>
        <p class="lede">${esc(descFor(n))}</p><p class="hint">${tr(!x.done ? "so_far_level" : aiDone ? "res_overall_note" : "res_partial")}</p>
        ${totalLine(x)}
        ${x.secs ? `<p class="lt-time">${esc(tr("time_spent", { t: dur(x.secs) }))}</p>` : ""}</div>
      ${status}
      ${scoreCard(x)}
      <div class="cards2">
        <div class="card"><h3>${tr("res_skills")}</h3><div class="lt-scale"><span></span>${LV.map((l) => `<span>${l}</span>`).join("")}</div>${SECS.map(bar).join("")}
          ${low && vals.length > 1 ? `<p class="hint">${tr("lowest", { skill: secName(low).toLowerCase() })} ${tr("tip_" + low)}</p>` : ""}
          ${x.only && x.done ? `<p class="hint">${esc(tr("retake_note", { part: secName(x.only), date: fmt(x.done) }))}</p>` : ""}
          ${x.done && latest() === x ? (draft() ? `<p class="hint lt-retake">${tr("retake_busy")} <a href="#test">La Brújula →</a></p>` : `<div class="lt-retake"><h3>${tr("retake_h")}</h3><p class="hint">${tr("retake_sub")}</p>
            <div class="pills">${SECS.map((s) => `<button class="pill" data-lt="retake" data-sec="${s}" style="--c:var(--${COLORS[s]})">${secName(s)}</button>`).join("")}</div></div>`) : ""}</div>
        <div class="card"><h3>${tr("practice")}</h3>
          ${weak.length ? `<ul class="lt-topics">${weak.map((w) => `<li><b>${esc(S().lang === "es" ? w.es : w.en)}</b>${w.sheet ? ` <a href="#sheets/${w.sheet}">${tr("topic_link")} →</a>` : ""}</li>`).join("")}</ul>` : ""}
          ${aiDone ? `<ul>${list([...(ai.writing.practice || []), ...(ai.speaking.practice || [])].slice(0, 6))}</ul>` : ""}
          ${!weak.length && !aiDone ? `<p class="hint">${tr("tip_" + (low || "reading"))}</p>` : ""}</div>
      </div>
      ${aiDone ? `<div class="cards2">
        <div class="card"><h3>${tr("strengths")}</h3>${ai.summary ? `<p>${esc(ai.summary)}</p>` : ""}<ul>${list([...(ai.writing.strengths || []), ...(ai.speaking.strengths || [])].slice(0, 6))}</ul></div>
        <div class="card lt-fb"><h3>${tr("fb_h")}</h3><p class="hint">${tr("fb_note")}</p><h4>${secName("writing")} · ${esc(ai.writing.level)}</h4><p>${esc(ai.writing.summary)}</p><h4>${secName("speaking")} · ${esc(ai.speaking.level)}</h4><p>${esc(ai.speaking.summary)}</p></div>
      </div>
      ${(ai.writing.fixes || []).length ? `<div class="card"><h3>${tr("fixes_w")}</h3>${saveable(ai.writing.fixes, "w", true)}</div>` : ""}
      ${(ai.speaking.fixes || []).length ? `<div class="card"><h3>${tr("fixes_s")}</h3>${saveable(ai.speaking.fixes, "s", false)}</div>` : ""}` : ""}
      ${missed.length ? `<details class="card lt-review"><summary><h3>${tr("review_h")} (${missed.length})</h3><p class="sub">${tr("review_sub")}</p></summary>
        ${missed.map((it) => { const q = it.g || it.q, opts = q.opts;
          return `<div class="rv"><p>${esc(it.g ? it.g.q : (it.p.title ? it.p.title + " · " : "") + it.q.q)}</p><span class="was">${tr("your_answer")}: ${it.ans === -1 ? tr("nose") : esc(opts[it.ans])}</span><span class="now">${tr("right_answer")}: <b>${esc(opts[0])}</b></span>${it.g ? `<small>${esc(it.g.why)}</small>` : ""}</div>`; }).join("")}</details>` : ""}
      <div class="center lt-go"><a class="cta" href="#home">${tr("home")}</a></div>
      ${finished().length > 1 ? historyList() : ""}
    </div></section>`;
  }

  const payloadFor = (x) => ({
    lang: S().lang,
    writing: { prompt: wTask(x).es, text: x.w.text, minutes: Math.round(((x.secBy && x.secBy.writing) || x.w.secs || 0) / 60) },
    speaking: spSet(x).map((q, i) => ({ prompt: q.es, transcript: (x.s[i] || {}).text || "", seconds: (x.s[i] || {}).secs || 0, typed: !!(x.s[i] || {}).typed })),
  });
  async function grade(x) {
    if (!window.EstudioSync || !window.EstudioSync.grade) { x.aiErr = "offline"; return; }
    grading[x.id] = true; delete x.aiErr;
    const res = await window.EstudioSync.grade(payloadFor(x));
    delete grading[x.id];
    const cur = byId(x.id) || x;
    // A writing or speaking retake keeps Claude's grade for the other one from your earlier result.
    if (res.status === "ok") { cur.ai = { ...res.data, ...(cur.aiKeep || {}) }; delete cur.aiErr; }
    else cur.aiErr = res.code === "not_allowed" ? "paid" : res.status === "offline" ? "offline" : res.status === "signin" ? "signin" : "error";
    touch(cur);
    if (location.hash.startsWith("#test/results")) api.render();
  }

  // Scores for a test Claude graded before scores existed. The level and the feedback stay as they were.
  // A retake of one part keeps the other answers, so several tests can hold the same writing or speaking.
  // They all get the same scores: one set of answers is only ever scored once.
  function shareScores(x, s, scores) {
    const when = (y) => (y.from && y.from[s]) || y.done;
    for (const y of tests()) {
      if (y.gone || when(y) !== when(x)) continue;
      let hit = false;
      for (const ai of [y.ai, y.aiKeep]) if (ai && ai[s] && !ai[s].scores) { ai[s] = { ...ai[s], scores }; hit = true; }
      if (hit) touch(y);
    }
  }
  async function rescore(x) {
    if (grading[x.id]) return;
    if (!window.EstudioSync || !window.EstudioSync.grade) { api.toast(tr("grade_offline")); return; }
    grading[x.id] = true; api.render();
    const lv = (s) => (x.ai && x.ai[s] ? x.ai[s].level : undefined);
    const res = await window.EstudioSync.grade({ ...payloadFor(x), keep: { writing: lv("writing"), speaking: lv("speaking") } });
    delete grading[x.id];
    const cur = byId(x.id) || x, ok = res.status === "ok" && AIS.some((s) => res.data[s] && res.data[s].scores);
    if (ok) { for (const s of AIS) if (cur.ai[s] && !cur.ai[s].scores && res.data[s] && res.data[s].scores) shareScores(cur, s, res.data[s].scores); }
    else api.toast(tr(res.status === "ok" ? "re_old" : res.code === "not_allowed" ? "grade_paid" : res.status === "offline" ? "grade_offline" : res.status === "signin" ? "grade_signin" : "grade_error"));
    if (location.hash.startsWith("#test/results")) api.render();
  }

  // ---------- for other pages ----------
  // A brand-new account (nothing studied yet) starts with the test.
  function isNew() {
    const s = S();
    if (finished().length) return false;
    if ((s.log || []).length) return false;
    if (Object.values(s.cards || {}).some((c) => !c.starter)) return false;
    return !Object.values(s.days || {}).some((d) => d.blocks && Object.values(d.blocks).some(Boolean));
  }
  function homeCard() {
    const x = draft(), last = latest();
    if (x) { const i = SECS.indexOf(nextSec(x)) + 1; return `<a class="hpanel lt-card" href="#test/${nextSec(x)}"><b>${tr("card_cont")}</b><span>${tr("card_cont_sub", { n: i })}</span><em>→</em></a>`; }
    if (!last) return `<a class="hpanel lt-card" href="#test"><b>${tr("card_take")}</b><span>${tr("card_take_sub")}</span><em>→</em></a>`;
    return `<a class="hpanel lt-card" href="#test/results/${last.id}"><b>${tr("card_res", { lvl: label(overall(last)) })}</b><span>${esc(tr("res_sub", { date: fmt(last.done) }))} ${tr("see_results")}.</span><em>→</em></a>`;
  }
  function progressCard() {
    const last = latest(), x = draft();
    if (!last) return `<div class="card lt-pcard"><h3>${tr("card_h")}</h3><p class="sub">${tr("card_take_sub")}</p><a class="btn" href="#test">${tr(x ? "card_cont" : "card_take")} →</a></div>`;
    const sk = skills(last), L = (k) => sk[k] == null ? "–" : label(sk[k]);
    return `<div class="card lt-pcard"><h3>${tr("card_h")}</h3><a class="lt-pl" href="#test/results/${last.id}"><span class="lvl">${label(overall(last))}</span><span><b>${esc(descFor(overall(last)))}</b><small>${esc(tr("res_sub", { date: fmt(last.done) }))}</small></span></a>
      <p class="hint">${tr("card_skills", { g: L("grammar"), r: L("reading"), l: L("listening"), w: L("writing"), s: L("speaking") })}</p>
      ${finished().length > 1 ? `<p class="hint">${finished().map((t) => `${esc(new Date(t.done).toLocaleDateString(S().lang === "es" ? "es-MX" : "en-US", { month: "short", day: "numeric" }))}: <b>${label(overall(t))}</b>`).join(" → ")}</p>` : ""}
      <a class="btn" href="#test">${tr(x ? "card_cont" : "retake_any")} →</a></div>`;
  }
  // For "Where to focus": the grammar topics you missed on your latest test.
  function focusRows() {
    return weakTopics(latest()).map((w) => ({ n: w.n, html: `<b>${esc(S().lang === "es" ? w.es : w.en)}</b> <span>(${tr("from_test")})</span>` }));
  }

  // ---------- clicks and typing ----------
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-lt]"); if (!el || !api) return;
    const act = el.dataset.lt;
    if (act === "new") { newTest(); location.hash = "#test/grammar"; return; }
    // "Maybe later": go straight to the daily study. La Brújula stays on Home to take any time.
    if (act === "later") { S().settings.testLater = true; api.save(); if (location.hash.startsWith("#test")) location.hash = "#home"; else api.render(); return; }
    if (act === "retake") { if (draft() || !latest()) return; const y = newTest(el.dataset.sec); location.hash = `#test/${y.only}`; return; }
    if (act === "rescore") { const x = byId(el.dataset.id); if (x) rescore(x); return; }
    if (act === "grade") { const x = byId(el.dataset.id); if (x) { delete x.aiErr; grade(x); api.render(); } return; }
    const x = draft(); if (!x) return;
    const r = location.hash.replace("#", "").split("/");
    // Cancel a test you didn't mean to start: it's hidden everywhere, and your earlier results count again.
    if (act === "cancel") {
      if (!confirm(tr(latest() ? "cancel_q" : "cancel_q1"))) return;
      clockStop(); paused = false; x.gone = true; touch(x); api.toast(tr("cancelled"));
      if (location.hash === "#test") api.render(); else location.hash = "#test"; return;
    }
    if (act === "pause") {
      keepTyping(x);
      if (recOn) recStopFn(x, Number(r[2]) || 0);
      if (playingId) { const id = playingId; playingId = null; x.plays[id] = Math.max(0, (x.plays[id] || 1) - 1); touch(x); }
      if (window.speechSynthesis) speechSynthesis.cancel();
      clockStop(); paused = true; api.render(); return;
    }
    if (act === "resume") { paused = false; api.render(); return; }
    if (act === "save-leave") { keepTyping(x); clockStop(); paused = false; api.toast(tr("saved_toast")); location.hash = "#test"; return; }
    if (act === "pick") {
      const store = x[el.dataset.store]; store[el.dataset.key] = Number(el.dataset.v); touch(x); api.render();
    } else if (act === "next") next(x, el.dataset.sec, Number(el.dataset.n));
    else if (act === "play") play(x, el.dataset.id);
    else if (act === "rec-start") recStartFn(x, Number(r[2]) || 0);
    else if (act === "rec-stop") recStopFn(x, Number(r[2]) || 0);
    else if (act === "type") { typeMode = true; api.render(); }
  });
  let typing = null;
  document.addEventListener("input", (e) => {
    const x = draft(); if (!x) return;
    if (e.target.id === "lt-w") {
      const c = document.getElementById("lt-wc"); if (c) c.textContent = tr("words", { n: wc(e.target.value) });
      clearTimeout(typing); const v = e.target.value; typing = setTimeout(() => { x.w.text = v; touch(x); }, 500);
    } else if (e.target.id === "lt-s") {
      const n = Number(e.target.dataset.n), v = e.target.value;
      const btn = root && root.querySelector('[data-lt="next"]'); if (btn) btn.disabled = !v.trim();
      clearTimeout(typing); typing = setTimeout(() => { x.s[n] = { ...(x.s[n] || { secs: 0 }), text: v, typed: !!e.target.dataset.typed || !!(x.s[n] && x.s[n].typed) }; touch(x); }, 500);
    }
  });
  // Leaving a screen stops any audio or recording.
  addEventListener("hashchange", () => { stopAudio(); playingId = null; recErr = ""; typeMode = false; if (!SCREEN.test(location.hash)) { clockStop(); paused = false; } });

  return {
    init(a) { api = a; logOld(); },
    render, isNew, gated: () => isNew() && !S().settings.testLater, homeCard, progressCard, focusRows, missedBefore,
    renderGate(el) { root = el; renderIntro(true); },
    _internals: { skills, overall, label, weakTopics },
  };
})();
