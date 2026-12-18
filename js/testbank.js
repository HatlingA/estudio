// The level test: questions for grammar, reading and listening (graded on the page),
// and the writing and speaking tasks (graded by Claude). Levels follow the CEFR: A1, A2, B1, B2, C1.
// In every option list the FIRST option is the right one; the page shuffles them.
window.TEST_BANK = {
  levels: ["A1", "A2", "B1", "B2", "C1"],

  // Grammar topics, with the cheat sheet that explains each one (when there is one).
  topics: {
    serestar: { en: "Ser vs. estar", es: "Ser y estar", sheet: "serestar" },
    pres: { en: "Present tense and everyday verbs", es: "Presente y verbos de todos los días" },
    gustar: { en: "Gustar and verbs like it", es: "Gustar y verbos parecidos", sheet: "gustar" },
    future: { en: "Talking about plans (ir a + verb)", es: "Planes (ir a + verbo)" },
    pretimp: { en: "Preterite vs. imperfect", es: "Pretérito e imperfecto", sheet: "pretimp" },
    porpara: { en: "Por vs. para", es: "Por y para", sheet: "porpara" },
    pron: { en: "Object pronouns (lo, la, le, se lo)", es: "Pronombres (lo, la, le, se lo)", sheet: "pron" },
    subj: { en: "The subjunctive", es: "El subjuntivo", sheet: "subj" },
    si: { en: "If sentences (si…)", es: "Oraciones con «si»", sheet: "subj" },
    se: { en: "Se for accidents and unplanned events", es: "«Se» accidental", sheet: "se" },
    expr: { en: "Expressions and idioms", es: "Expresiones y modismos", sheet: "mex" },
    connectors: { en: "Connectors (aunque, sin embargo…)", es: "Conectores (aunque, sin embargo…)", sheet: "connectors" },
  },

  grammar: [
    // A1
    { id: "g1", level: 0, topic: "serestar", q: "Yo ___ de Estados Unidos, pero vivo en Guadalajara.", opts: ["soy", "estoy", "tengo", "hay"], why: "Where you're from uses ser: soy de…" },
    { id: "g2", level: 0, topic: "pres", q: "¿Cuántos años ___ tu hermano?", opts: ["tiene", "es", "está", "hace"], why: "Age uses tener: ¿cuántos años tiene?" },
    { id: "g3", level: 0, topic: "gustar", q: "Me ___ mucho los tacos de birria.", opts: ["gustan", "gusta", "gusto", "gustas"], why: "Los tacos is plural, so gustan." },
    { id: "g4", level: 0, topic: "future", q: "Mañana ___ a ir al mercado.", opts: ["voy", "soy", "estoy", "tengo"], why: "Plans: ir a + verb → voy a ir." },
    // A2
    { id: "g5", level: 1, topic: "pretimp", q: "Ayer ___ al cine con unos amigos.", opts: ["fui", "iba", "voy", "he ido"], why: "One finished event yesterday: preterite, fui." },
    { id: "g6", level: 1, topic: "pretimp", q: "Cuando tenía diez años, ___ en un pueblo pequeño.", opts: ["vivía", "viví", "vivo", "viviré"], why: "Background in the past (what life was like): imperfect, vivía." },
    { id: "g7", level: 1, topic: "porpara", q: "Compré este regalo ___ mi mamá; mañana es su cumpleaños.", opts: ["para", "por", "en", "con"], why: "Who something is for: para." },
    { id: "g8", level: 1, topic: "pron", q: "¿Las llaves? No sé dónde ___ dejé.", opts: ["las", "les", "los", "la"], why: "Las llaves is feminine plural: las." },
    // B1
    { id: "g9", level: 2, topic: "subj", q: "Espero que mañana no ___.", opts: ["llueva", "llueve", "llovió", "lloverá"], why: "Esperar que + subjunctive: llueva." },
    { id: "g10", level: 2, topic: "pretimp", q: "Mientras yo ___ la cena, sonó el teléfono.", opts: ["preparaba", "preparé", "prepararé", "preparo"], why: "An action in progress when something happened: imperfect." },
    { id: "g11", level: 2, topic: "si", q: "Si tengo tiempo el sábado, te ___.", opts: ["llamo", "llamaría", "llamara", "llamé"], why: "Si + present → present or future: te llamo." },
    { id: "g12", level: 2, topic: "porpara", q: "Gracias ___ tu ayuda con la mudanza.", opts: ["por", "para", "de", "a"], why: "Gracias por…: the reason for thanks." },
    // B2
    { id: "g13", level: 3, topic: "si", q: "Si ___ más dinero, viajaría por todo México.", opts: ["tuviera", "tendría", "tengo", "tenga"], why: "Imagined situation: si + imperfect subjunctive (tuviera) + conditional." },
    { id: "g14", level: 3, topic: "subj", q: "Busco un departamento que ___ cerca del trabajo.", opts: ["esté", "está", "estaba", "estará"], why: "You haven't found it yet, so the subjunctive: esté." },
    { id: "g15", level: 3, topic: "subj", q: "Cuando ___ a casa, avísame.", opts: ["llegues", "llegas", "llegarás", "llegaste"], why: "Cuando + a future moment takes the subjunctive: llegues." },
    { id: "g16", level: 3, topic: "se", q: "Se me ___ las llaves en el taxi.", opts: ["olvidaron", "olvidó", "olvidé", "olvidaba"], why: "Accidental se: the verb agrees with las llaves (plural)." },
    // C1
    { id: "g17", level: 4, topic: "subj", q: "Me molestó que no me ___ antes de cancelar la fiesta.", opts: ["avisaran", "avisaron", "avisen", "avisarían"], why: "Past feeling + que → imperfect subjunctive: avisaran." },
    { id: "g18", level: 4, topic: "si", q: "Si me ___ dicho la verdad, no me habría enojado tanto.", opts: ["hubieras", "habías", "habrías", "hayas"], why: "Regret about the past: si + hubiera(s) + participle." },
    { id: "g19", level: 4, topic: "subj", q: "No es que no me ___ el pozole, es que ya comí.", opts: ["guste", "gusta", "gustó", "gustaría"], why: "No es que… takes the subjunctive: guste." },
    { id: "g20", level: 4, topic: "expr", q: "Si alguien te dice «no le busques tres pies al gato», te está diciendo que…", opts: ["no compliques las cosas", "no tengas miedo", "no gastes tanto dinero", "no llegues tarde"], why: "Buscarle tres pies al gato = to overcomplicate things." },
  ],

  reading: [
    { id: "r1", level: 0, title: "Un mensaje",
      text: "Hola, Mariana:\nHoy no puedo ir al gimnasio. Tengo que trabajar hasta las ocho de la noche. ¿Vamos mañana a las siete de la mañana?\nUn abrazo,\nLuis",
      qs: [
        { q: "¿Por qué no puede ir Luis al gimnasio hoy?", opts: ["Tiene que trabajar.", "Está enfermo.", "El gimnasio está cerrado.", "No tiene dinero."] },
        { q: "¿Cuándo quiere ir Luis?", opts: ["Mañana a las siete de la mañana.", "Hoy a las ocho de la noche.", "Mañana a las ocho de la noche.", "El sábado."] },
        { q: "¿Hasta qué hora trabaja Luis hoy?", opts: ["Hasta las ocho.", "Hasta las siete.", "Hasta las seis.", "Hasta las nueve."] },
      ] },
    { id: "r2", level: 1, title: "Fonda Doña Lupe",
      text: "FONDA DOÑA LUPE\nComida corrida de lunes a viernes, de 1 a 5 de la tarde: sopa, guisado, agua fresca y postre por $120.\nLos sábados tenemos pozole.\nCerramos los domingos. Solo efectivo, no aceptamos tarjeta.",
      qs: [
        { q: "¿Qué día está cerrada la fonda?", opts: ["El domingo.", "El sábado.", "El lunes.", "El viernes."] },
        { q: "¿Cómo se paga en la fonda?", opts: ["En efectivo.", "Con tarjeta.", "Con transferencia.", "Con tarjeta o en efectivo."] },
        { q: "¿Qué incluye la comida corrida?", opts: ["Sopa, guisado, agua y postre.", "Solo pozole.", "Tacos y refresco.", "Café y pan dulce."] },
      ] },
    { id: "r3", level: 2, title: "Un viaje a Tequila",
      text: "El sábado pasado, Sofía y su novio fueron a Tequila en tren. Habían comprado los boletos con dos meses de anticipación, porque siempre se agotan muy rápido. Cuando llegaron a la estación, Sofía se dio cuenta de que había dejado su identificación en casa. Por suerte, el empleado les dijo que una foto del documento en el celular era suficiente. Al final, el viaje fue lo mejor del mes, aunque regresaron muy cansados.",
      qs: [
        { q: "¿Por qué compraron los boletos con tanta anticipación?", opts: ["Porque los boletos se acaban pronto.", "Porque así eran más baratos.", "Porque era un fin de semana largo.", "Porque el tren era nuevo."] },
        { q: "¿Qué problema tuvieron en la estación?", opts: ["Sofía no traía su identificación.", "Perdieron el tren.", "Llegaron tarde.", "Cancelaron el tren."] },
        { q: "¿Cómo les fue al final?", opts: ["Muy bien, aunque terminaron cansados.", "Mal, porque no pudieron subir al tren.", "Regresaron sin conocer Tequila.", "Tuvieron que pagar una multa."] },
      ] },
    { id: "r4", level: 3, title: "En bici al trabajo",
      text: "Cada vez más tapatíos usan la bicicleta para ir al trabajo. Según los ciclistas, no solo ahorran dinero, sino que llegan de mejor humor. Sin embargo, muchos se quejan de que las ciclovías no están conectadas entre sí y de que algunos conductores no respetan su espacio. Las autoridades aseguran que el próximo año se construirán nuevos tramos, aunque los colectivos de ciclistas dudan que esto se cumpla a tiempo, ya que promesas parecidas se han hecho antes.",
      qs: [
        { q: "¿Qué piensan los colectivos de ciclistas de los nuevos tramos?", opts: ["Dudan que se terminen a tiempo.", "Creen que no hacen falta.", "Están seguros de que se harán pronto.", "Prefieren más calles para coches."] },
        { q: "¿Cuál es una de las quejas de los ciclistas?", opts: ["Las ciclovías no forman una red continua.", "La bicicleta es muy cara.", "Tardan más que en coche.", "No pueden llevar la bici en el camión."] },
        { q: "En el texto, la palabra «tramos» se refiere a…", opts: ["partes nuevas de ciclovía.", "grupos de ciclistas.", "horarios del transporte.", "multas para los conductores."] },
      ] },
    { id: "r5", level: 4, title: "Lo que no se dice",
      text: "Quien aprende un idioma de adulto suele obsesionarse con la gramática, como si dominar las reglas bastara para sentirse en casa. Pero la verdadera barrera rara vez es el subjuntivo: es el humor, la ironía, ese «sí, ahorita» que en México puede significar cualquier cosa menos «ahora mismo». Entender lo que no se dice exige algo que ningún libro de texto enseña: convivir, equivocarse y, sobre todo, perderle el miedo al ridículo. Paradójicamente, los estudiantes que más avanzan no son los que cometen menos errores, sino los que se permiten cometer más.",
      qs: [
        { q: "Según el autor, ¿qué es lo más difícil para un adulto que aprende un idioma?", opts: ["Entender lo implícito: el humor y la ironía.", "Aprender el subjuntivo.", "Memorizar vocabulario técnico.", "Mejorar la pronunciación."] },
        { q: "¿Qué quiere decir la última frase?", opts: ["Atreverse a equivocarse ayuda a avanzar.", "Los mejores estudiantes casi no se equivocan.", "Hay que corregir todos los errores.", "Equivocarse es señal de poco estudio."] },
        { q: "¿Cuál es la intención principal del texto?", opts: ["Reflexionar sobre cómo se aprende de verdad un idioma.", "Vender un curso de español.", "Explicar cuándo se usa el subjuntivo.", "Criticar la forma de hablar en México."] },
      ] },
  ],

  // Read aloud by the browser's Spanish voice. Two plays each, like a real exam.
  listening: [
    { id: "l1", level: 0, rate: 0.85,
      text: "Buenos días. El camión a Tlaquepaque sale a las diez y media. El boleto cuesta quince pesos.",
      qs: [
        { q: "¿A qué hora sale el camión?", opts: ["A las diez y media.", "A las diez y cuarto.", "A las doce y media.", "A las dos y diez."] },
        { q: "¿Cuánto cuesta el boleto?", opts: ["Quince pesos.", "Cincuenta pesos.", "Cinco pesos.", "Veinticinco pesos."] },
        { q: "¿Adónde va el camión?", opts: ["A Tlaquepaque.", "A Tonalá.", "A Zapopan.", "Al aeropuerto."] },
      ] },
    { id: "l2", level: 1, rate: 0.9,
      text: "Hola, habla Carla. Oye, ya no nos vemos en el café. Mejor en mi casa, porque va a llover. Trae algo de tomar; yo hago la comida. Te espero a las dos.",
      qs: [
        { q: "¿Dónde se van a ver?", opts: ["En la casa de Carla.", "En el café.", "En un restaurante.", "En el parque."] },
        { q: "¿Por qué cambió el plan?", opts: ["Porque va a llover.", "Porque el café está cerrado.", "Porque Carla está enferma.", "Porque es muy tarde."] },
        { q: "¿Qué tienes que llevar?", opts: ["Algo de tomar.", "La comida.", "Un paraguas.", "Un postre."] },
      ] },
    { id: "l3", level: 2, rate: 0.95,
      text: "Atención, pasajeros. Por trabajos de mantenimiento, la estación Plaza Universidad de la línea tres estará cerrada este fin de semana. Les recomendamos bajar en la estación anterior y seguir caminando, o tomar las rutas de camión alternas. El servicio normal regresa el lunes a las cinco de la mañana.",
      qs: [
        { q: "¿Por qué cierra la estación?", opts: ["Por mantenimiento.", "Por una manifestación.", "Por la lluvia.", "Por un accidente."] },
        { q: "¿Cuándo vuelve el servicio normal?", opts: ["El lunes temprano.", "El domingo en la noche.", "En una semana.", "Hoy a las cinco de la tarde."] },
        { q: "¿Qué les recomiendan a los pasajeros?", opts: ["Bajar en la estación anterior.", "Esperar dentro de la estación.", "Tomar un taxi.", "No viajar el lunes."] },
      ] },
    { id: "l4", level: 3, rate: 1,
      text: "Según un estudio, muchos jóvenes pasan más de seis horas al día frente a una pantalla. Los investigadores aclaran que el problema no es tanto el tiempo, sino el tipo de uso: mientras que las videollamadas con la familia pueden fortalecer los vínculos, ver videos cortos sin parar se relaciona con más ansiedad. Por eso, en lugar de prohibir los celulares, proponen enseñar a usarlos de manera más consciente.",
      qs: [
        { q: "Según los investigadores, ¿qué es lo más importante?", opts: ["Cómo se usa la pantalla.", "Cuántas horas se usa.", "La edad de los jóvenes.", "El precio de los celulares."] },
        { q: "¿Qué proponen?", opts: ["Enseñar a usar el celular de forma consciente.", "Prohibir los celulares.", "Limitar las pantallas a dos horas.", "Hacer más videollamadas."] },
        { q: "Según el audio, las videollamadas con la familia…", opts: ["pueden fortalecer las relaciones.", "causan ansiedad.", "deberían prohibirse.", "ocupan seis horas al día."] },
      ] },
    { id: "l5", level: 4, rate: 1,
      text: "Hay quienes sostienen que el mariachi, al convertirse en símbolo nacional, perdió parte de su carácter regional. Otros, en cambio, opinan que precisamente esa proyección le permitió sobrevivir y renovarse, incorporando instrumentos y repertorios que antes le eran ajenos. Lo cierto es que, lejos de ser una pieza de museo, sigue siendo una tradición viva que se reinventa cada vez que alguien la toca en una boda, en una plaza o en una cantina.",
      qs: [
        { q: "¿Qué critican algunas personas?", opts: ["Que perdió parte de su carácter regional.", "Que se toque en las cantinas.", "Que use instrumentos antiguos.", "Que no se conozca fuera de Jalisco."] },
        { q: "Para otros, ¿qué logró su proyección nacional?", opts: ["Que sobreviviera y se renovara.", "Que se volviera más regional.", "Que dejara de cambiar.", "Que se tocara solo en museos."] },
        { q: "¿Qué concluye el audio?", opts: ["Es una tradición viva que sigue cambiando.", "Debería volver a ser solo regional.", "Ya es una pieza de museo.", "Solo se escucha en bodas."] },
      ] },
  ],

  writing: {
    es: "Escríbele un correo a un amigo o amiga de México que no ves desde hace tiempo. Cuéntale:\n1. cómo es tu vida ahora,\n2. algo interesante o chistoso que te pasó hace poco,\n3. qué planes o deseos tienes para el próximo año, y por qué.",
    en: "Write an email to a Mexican friend you haven't seen in a while. Tell them: 1) what your life is like now, 2) something interesting or funny that happened to you recently, 3) your plans or wishes for next year, and why.",
  },

  speaking: [
    { es: "Preséntate. ¿Quién eres, a qué te dedicas y cómo es un día normal para ti?", en: "Introduce yourself. Who are you, what do you do, and what's a normal day like for you?" },
    { es: "Cuéntame algo que te pasó hace poco. ¿Qué pasó, dónde estabas y cómo te sentiste?", en: "Tell me about something that happened to you recently. What happened, where were you, and how did you feel?" },
    { es: "Si pudieras cambiar una cosa de la ciudad donde vives, ¿qué cambiarías y por qué?", en: "If you could change one thing about the city where you live, what would it be and why?" },
  ],
};
