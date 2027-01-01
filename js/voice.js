// The Spanish voice that reads Claude's turns, flashcards and La Brújula's listening.
// Phones and computers come with a basic voice that sounds robotic; most also offer free, much more natural ones
// ("Enhanced" or "Premium") that you can download in your device's settings. This picks the best one you have,
// unless you chose one yourself in Settings.
(() => {
  "use strict";
  const spanish = () => ((window.speechSynthesis && speechSynthesis.getVoices()) || []).filter((v) => /^es\b|^es[-_]/i.test(v.lang));
  function score(v) {
    const n = v.name.toLowerCase(), lang = v.lang.replace("_", "-").toLowerCase();
    let s = 0;
    if (/premium|prémium/.test(n)) s += 60;
    else if (/enhanced|mejorad|neural|natural|siri/.test(n)) s += 45;
    else if (/google/.test(n)) s += 30; // Chrome's online voice is fairly natural
    if (/eloquence|compact|grandma|grandpa|rocko|shelley|flo|reed|sandy|eddy/.test(n)) s -= 40; // novelty or low-quality voices
    if (lang === "es-mx") s += 12; else if (lang === "es-us") s += 9; else if (/^es-(419|co|ar|cl|pe)/.test(lang)) s += 5;
    return s;
  }
  function list() { return spanish().sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name)); }
  function best(saved) {
    const vs = list();
    return (saved && vs.find((v) => v.voiceURI === saved)) || vs[0] || null;
  }
  const quality = (v) => (score(v) >= 45 ? "great" : score(v) >= 30 ? "good" : "basic");
  if (window.speechSynthesis) speechSynthesis.getVoices();
  // Say something in Spanish. Returns false when this device has no Spanish voice.
  let speaking = null; // kept here so the browser doesn't drop it halfway through
  function say(text, saved) {
    const v = window.speechSynthesis && best(saved); if (!v) return false;
    const busy = speechSynthesis.speaking || speechSynthesis.pending; if (busy) speechSynthesis.cancel();
    speaking = new SpeechSynthesisUtterance(text); speaking.voice = v; speaking.lang = v.lang; speaking.rate = 0.95;
    const go = () => { speechSynthesis.resume(); speechSynthesis.speak(speaking); };
    if (busy) setTimeout(go, 80); else go(); // some browsers drop a sentence that starts right after another is cut off
    return true;
  }
  const hush = () => { if (window.speechSynthesis) speechSynthesis.cancel(); };
  window.EstudioVoice = { list, best, quality, say, hush };
})();
