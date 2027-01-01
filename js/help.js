// The round "?" in the corner: directions for the page you're on, out of the way until you want them.
// Each page has a few short lines: [bold start, the rest].
(() => {
  const H = {
    en: {
      open: "Directions", got: "Got it",
      cards: ["Flashcards", [
        ["Say it first.", "Read the English, say the Spanish out loud, then turn the card. Some cards ask you to type it."],
        ["Forgot, Hard, Good, Easy.", "Tap how well you knew it. The easier it was, the longer until you see it again."],
        ["The timer", "starts when you turn your first card. It pauses if you leave the page or stop for 2 minutes."],
        ["On a computer:", "space turns the card, and 1 2 3 4 rate it."]]],
      reading: ["Reading", [
        ["Read your book", "and save at least {m} words or chunks as you go. More is welcome."],
        ["By hand:", "copy each one into your notebook, with its sentence from the book."],
        ["Words you save", "become flashcards."],
        ["The timer", "pauses when you leave the page."]]],
      verbs: ["My 5 verbs", [
        ["Pick five verbs,", "or tap Choose for me."],
        ["Fill in the blanks.", "Under each one you'll see the verb, the person and the tense. Some sentences need two verbs."],
        ["If you miss one,", "you get an extra sentence with that verb, and it goes into {mm}."],
        ["The timer", "runs while you work. It pauses when you leave and starts again when you tap or type."]]],
      translate: ["Translate sentences", [
        ["12 sentences:", "most go into Spanish and a few into English. Check the label above each one."],
        ["Mostly this week's topic,", "with a few from earlier weeks so you don't forget them."],
        ["Claude checks each one", "as you go. There's often more than one right answer."],
        ["What you miss", "goes into {mm} by itself."],
        ["The timer", "runs while you work. It pauses when you leave and starts again when you tap or type."]]],
      diario: ["Diario", [
        ["First, by hand.", "Write 3 to 5 sentences in your notebook, about your day or anything you like."],
        ["Then type it here", "and Claude corrects it. You get to try each fix yourself first."],
        ["It saves by itself", "as you type. Starting tomorrow you'll find it under Earlier entries, with its corrections."]]],
      talk: ["Talk with Claude", [
        ["One conversation a week:", "tell a story, or talk about your week. A new one opens every Monday."],
        ["Claude starts.", "Answer out loud, like you're talking to a friend. You can type too."],
        ["When you're ready,", "tap \u201cI'm done\u201d to see your corrections. The button shows up after two answers."]]],
      mistakes: ["My Mistakes", [
        ["It fills itself in", "with what you miss in your verbs, your translations and your writing."],
        ["You only see the right way", "to say it, never the wrong one."],
        ["Get each one right on two different days.", "It comes back about a week later, and again after a month, to make sure it sticks."]]],
      progress: ["Progress", [
        ["A study day", "is any day with 5 minutes of study, whatever you do. Weekends count."],
        ["Your week:", "the goal is {g} days."],
        ["Your month:", "the goal is {g} days out of every 7. Your first month counts from the day you started."],
        ["Study time", "adds up your timers, extra flashcards and any time you log."]]],
    },
    es: {
      open: "Instrucciones", got: "Entendido",
      cards: ["Tarjetas", [
        ["Dilo primero.", "Lee el inglés, di el español en voz alta y luego voltea la tarjeta. Algunas te piden escribirlo."],
        ["La olvidé, Difícil, Bien, Fácil.", "Toca qué tan bien la sabías. Mientras más fácil, más tarda en volver."],
        ["El temporizador", "empieza al voltear la primera tarjeta. Se pausa si sales de la página o si paras 2 minutos."],
        ["En la computadora:", "espacio voltea la tarjeta y 1 2 3 4 la califican."]]],
      reading: ["Lectura", [
        ["Lee tu libro", "y guarda al menos {m} palabras o frases. Si son más, mejor."],
        ["A mano:", "copia cada una en tu cuaderno, con su oración del libro."],
        ["Lo que guardas", "se convierte en tarjetas."],
        ["El temporizador", "se pausa cuando sales de la página."]]],
      verbs: ["Mis 5 verbos", [
        ["Escoge cinco verbos,", "o toca Escoge por mí."],
        ["Llena los espacios.", "Debajo de cada uno ves el verbo, la persona y el tiempo. Algunas oraciones llevan dos verbos."],
        ["Si fallas una,", "te toca una oración extra con ese verbo, y se guarda en {mm}."],
        ["El temporizador", "corre mientras trabajas. Se pausa si sales y sigue cuando tocas o escribes."]]],
      translate: ["Traducir oraciones", [
        ["12 oraciones:", "la mayoría al español y unas cuantas al inglés. Fíjate en la etiqueta de arriba."],
        ["Casi todas son del tema de la semana,", "con algunas de semanas anteriores para que no se te olviden."],
        ["Claude revisa cada una", "sobre la marcha. Muchas veces hay más de una respuesta correcta."],
        ["Lo que fallas", "se guarda solo en {mm}."],
        ["El temporizador", "corre mientras trabajas. Se pausa si sales y sigue cuando tocas o escribes."]]],
      diario: ["Diario", [
        ["Primero, a mano.", "Escribe de 3 a 5 oraciones en tu cuaderno, sobre tu día o lo que quieras."],
        ["Luego pásalo aquí", "y Claude lo corrige. Primero intentas cada corrección por tu cuenta."],
        ["Se guarda solo", "mientras escribes. A partir de mañana lo encuentras en Entradas anteriores, con sus correcciones."]]],
      talk: ["Platicar con Claude", [
        ["Una plática por semana:", "cuenta una historia o platica de tu semana. Cada lunes se abre una nueva."],
        ["Claude empieza.", "Contesta en voz alta, como si hablaras con un amigo. También puedes escribir."],
        ["Cuando quieras,", "toca \u201cYa terminé\u201d para ver tus correcciones. El botón aparece después de dos respuestas."]]],
      mistakes: ["Mis errores", [
        ["Se llena solo", "con lo que fallas en tus verbos, tus traducciones y tu escritura."],
        ["Solo ves la forma correcta,", "nunca la equivocada."],
        ["Contesta bien cada una en dos días distintos.", "Vuelve como una semana después, y otra vez al mes, para que de verdad se te quede."]]],
      progress: ["Progreso", [
        ["Un día de estudio", "es cualquier día con 5 minutos de estudio, hagas lo que hagas. Los fines de semana cuentan."],
        ["Tu semana:", "la meta son {g} días."],
        ["Tu mes:", "la meta es {g} de cada 7 días. Tu primer mes cuenta desde el día en que empezaste."],
        ["El tiempo de estudio", "suma tus temporizadores, las tarjetas extra y el tiempo que registras."]]],
    },
  };
  const L = (lang) => H[lang] || H.en;
  window.Help = {
    has: (k) => !!H.en[k],
    label: (lang) => L(lang).open,
    html(k, lang, vars) {
      const [title, lines] = L(lang)[k], fill = (s) => s.replace(/\{(\w+)\}/g, (_, v) => v === "mm" ? `<a class="mi-link" href="#mistakes" data-close>${L(lang).mistakes[0]}</a>` : vars[v]);
      return `<h2>${title}</h2><ul class="help-list">${lines.map(([b, x]) => `<li><b>${b}</b> ${fill(x)}</li>`).join("")}</ul><button class="cta help-ok" data-close>${L(lang).got}</button>`;
    },
  };
})();
