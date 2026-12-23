// Syncs the whole study state to one private row in Supabase.
// Each sync: download the saved copy, merge it with this device's copy, upload the result.
// Merging is per card / per day, so studying on the phone and the computer never overwrite each other.
(() => {
  "use strict";
  const cfg = window.ESTUDIO_CONFIG || {};
  const configured = !!(cfg.supabaseUrl && cfg.supabaseKey);
  const E = () => window.__estudio;
  const t = (k, v) => E().t(k, v);
  let pwOpen = false, pwMsg = "";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LAST = "estudio.lastSync";

  let ready = false, client = null, user = null, status = configured ? "signedout" : "off";
  let debounce = null, busy = false, again = false, message = "";

  // ---------- merge ----------
  function elapsedOf(tm) { return (tm.elapsed || 0) + (tm.since ? Date.now() - tm.since : 0); }
  // The most recent change to a timer wins (start, pause or finish).
  // Older saved copies have no stamp: there a stopped timer beats a "running" one that
  // hasn't counted more, so a finished step can't come back to life and ring again.
  function pickTimer(ta, tb) {
    const aa = ta.at || 0, ba = tb.at || 0;
    if (aa || ba) return aa >= ba ? ta : tb;
    if (!ta.since !== !tb.since) { const stopped = ta.since ? tb : ta, run = ta.since ? ta : tb; return (stopped.elapsed || 0) >= (run.elapsed || 0) ? stopped : run; }
    return elapsedOf(ta) >= elapsedOf(tb) ? ta : tb;
  }
  function mergeDay(a, b) {
    if (!a) return b; if (!b) return a;
    // "Start today over" on one device: that fresh day replaces the older copy.
    if ((a.resetAt || 0) !== (b.resetAt || 0)) return (a.resetAt || 0) > (b.resetAt || 0) ? a : b;
    const out = { ...a };
    // Each step's check mark is merged on its own: the most recent change to that step wins. (Copies saved before
    // steps had their own times use the day's last change time.) A device left open with older info no longer
    // wipes out a step finished on another device.
    out.blocks = {}; out.bat = {};
    const stamp = (d, id) => ((d.bat || {})[id] || ((d.blocks || {})[id] !== undefined ? d.bupd || 0 : 0));
    for (const id of new Set([...Object.keys(a.blocks || {}), ...Object.keys(b.blocks || {})])) {
      const sa = stamp(a, id), sb = stamp(b, id), va = (a.blocks || {})[id], vb = (b.blocks || {})[id];
      const useA = va !== undefined && (vb === undefined || sa > sb || (sa === sb && !!va));
      out.blocks[id] = useA ? va : vb; out.bat[id] = Math.max(sa, sb);
    }
    out.bupd = Math.max(a.bupd || 0, b.bupd || 0);
    out.timers = {};
    for (const id of new Set([...Object.keys(a.timers || {}), ...Object.keys(b.timers || {})])) {
      const ta = (a.timers || {})[id], tb = (b.timers || {})[id];
      out.timers[id] = !ta ? tb : !tb ? ta : pickTimer(ta, tb);
    }
    out.newSeen = Math.max(a.newSeen || 0, b.newSeen || 0);
    out.extraNew = Math.max(a.extraNew || 0, b.extraNew || 0);
    out.chunks = Math.max(a.chunks || 0, b.chunks || 0);
    out.plants = a.plants || b.plants;
    out.words = [...new Set([...(a.words || []), ...(b.words || [])])];
    out.before = { ...(b.before || {}), ...(a.before || {}) };
    // fields like verbs, writing, recall, minutes: the most recent change wins
    out.upd = { ...(a.upd || {}) };
    for (const [f, ts] of Object.entries(b.upd || {})) if (ts > (out.upd[f] || 0)) { out.upd[f] = ts; out[f] = b[f]; }
    return out;
  }
  function merge(a, b) {
    if (!b || !b.cards) return a;
    if (!a || !a.cards) return b;
    const out = { ...a };
    out.created = a.created < b.created ? a.created : b.created;
    out.lang = (b.langAt || 0) > (a.langAt || 0) ? b.lang : a.lang;
    out.langAt = Math.max(a.langAt || 0, b.langAt || 0);
    out.updated = Math.max(a.updated || 0, b.updated || 0);

    out.deleted = { ...(a.deleted || {}) };
    for (const [id, ts] of Object.entries(b.deleted || {})) out.deleted[id] = Math.max(ts, out.deleted[id] || 0);

    out.cards = {};
    for (const id of new Set([...Object.keys(a.cards), ...Object.keys(b.cards)])) {
      const ca = a.cards[id], cb = b.cards[id];
      const c = !ca ? cb : !cb ? ca : ((cb.updated || 0) > (ca.updated || 0) ? cb : ca);
      if (out.deleted[id] && out.deleted[id] >= (c.updated || 0)) continue;
      out.cards[id] = c;
    }

    const seen = new Set(), log = [];
    for (const l of [...(a.log || []), ...(b.log || [])]) {
      const k = l.t + "|" + l.id; if (seen.has(k)) continue; seen.add(k); log.push(l);
    }
    out.log = log.sort((x, y) => x.t - y.t);

    // Level tests: keep every test; for the same test, the most recently changed copy wins.
    const tests = {};
    for (const x of [...(a.tests || []), ...(b.tests || [])]) if (!tests[x.id] || (x.upd || 0) > (tests[x.id].upd || 0)) tests[x.id] = x;
    out.tests = Object.values(tests).sort((x, y) => x.started - y.started);

    out.settings = ((b.settings || {}).at || 0) > ((a.settings || {}).at || 0) ? b.settings : (a.settings || b.settings);
    out.garden = { ...(b.garden || {}) };
    for (const [id, d] of Object.entries(a.garden || {})) if (!out.garden[id] || d < out.garden[id]) out.garden[id] = d;
    const sk = new Set(), st = [];
    for (const x of [...(a.struggles || []), ...(b.struggles || [])]) { const k = x.t + "|" + (x.form || x.text); if (sk.has(k)) continue; sk.add(k); st.push(x); }
    out.struggles = st.sort((x, y) => x.t - y.t);

    // My mistakes: for each one, the most recent practice wins.
    out.mist = { ...(a.mist || {}) };
    for (const [k, m] of Object.entries(b.mist || {})) if (!out.mist[k] || (m.at || 0) > (out.mist[k].at || 0)) out.mist[k] = m;

    // Resets: forget answers, struggles and plants from the part of a day that was started over.
    const rk = new Set(), resets = [];
    for (const r of [...(a.resets || []), ...(b.resets || [])]) { const k = r.day + "|" + r.to; if (!rk.has(k)) { rk.add(k); resets.push(r); } }
    out.resets = resets;
    const wiped = (ts) => resets.some((r) => ts >= r.from && ts < r.to);
    out.log = out.log.filter((l) => !wiped(l.t));
    out.struggles = out.struggles.filter((x) => !wiped(x.t));
    out.gardenAt = { ...(b.gardenAt || {}) };
    for (const [id, ts] of Object.entries(a.gardenAt || {})) out.gardenAt[id] = Math.max(ts, out.gardenAt[id] || 0);
    out.plantsGone = { ...(b.plantsGone || {}) };
    for (const [id, ts] of Object.entries(a.plantsGone || {})) out.plantsGone[id] = Math.max(ts, out.plantsGone[id] || 0);
    for (const [id, ts] of Object.entries(out.plantsGone)) if (out.garden[id] && (out.gardenAt[id] || 0) < ts) delete out.garden[id];

    out.days = {};
    for (const k of new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})])) out.days[k] = mergeDay((a.days || {})[k], (b.days || {})[k]);
    return out;
  }

  // ---------- network ----------
  async function syncNow() {
    if (!client || !user) return;
    if (busy) { again = true; return; }
    busy = true; setStatus("syncing");
    try {
      const { data, error } = await client.from("study_state").select("data").eq("user_id", user.id).maybeSingle();
      if (error) throw error;
      const local = E().state;
      const merged = data ? merge(local, data.data) : local;
      if (JSON.stringify(merged) !== JSON.stringify(local)) E().setState(merged);
      const { error: e2 } = await client.from("study_state")
        .upsert({ user_id: user.id, data: merged, updated_at: new Date().toISOString() });
      if (e2) throw e2;
      localStorage.setItem(LAST, String(Date.now()));
      setStatus("ok");
    } catch (err) {
      console.error("Sync failed:", err);
      message = err && err.message ? err.message : String(err);
      setStatus("error");
    }
    busy = false;
    if (again) { again = false; syncNow(); }
  }
  function changed() {
    if (!user) return;
    clearTimeout(debounce);
    debounce = setTimeout(syncNow, 2500);
  }

  // ---------- account box (on the Settings page) ----------
  function setStatus(s) {
    status = s;
    const dot = document.getElementById("sync-dot");
    if (dot) { dot.className = "sync-dot " + s; dot.title = t("sync_" + s); dot.hidden = s === "off" || s === "signedout"; }
    const sb = document.getElementById("signin"); if (sb) sb.hidden = s !== "signedout";
    if (document.getElementById("sync-box")) renderBox();
  }
  function lastSyncText() {
    const ts = Number(localStorage.getItem(LAST) || 0);
    if (!ts) return "";
    return new Date(ts).toLocaleString(E().state.lang === "es" ? "es-MX" : "en-US", { weekday: "short", hour: "numeric", minute: "2-digit" });
  }
  function renderBox() {
    const box = document.getElementById("sync-box"); if (!box) return;
    if (!configured) { box.innerHTML = `<h3>${t("sync_title")}</h3><p class="sub">${t("sync_off_help")}</p>`; return; }
    if (!client) { box.innerHTML = `<h3>${t("sync_title")}</h3><p class="sub">${t("sync_error")}</p>`; return; }
    if (user) {
      box.innerHTML = `<h3>${t("sync_title")}</h3>
        <p class="small">${t("sync_signed_in", { email: esc(user.email) })}<br>
        <span class="muted">${status === "error" ? `${t("sync_error")} <small>(${esc(message)})</small>` : status === "syncing" ? t("sync_syncing") : lastSyncText() ? t("sync_last", { when: esc(lastSyncText()) }) : ""}</span></p>
        <div class="row wrap"><button class="btn" data-sync="now">${t("sync_now")}</button><button class="btn" data-sync="pw">${t("change_pw")}</button><button class="btn" data-sync="out">${t("sign_out")}</button></div>
        ${pwOpen ? `<form id="pw-form" class="stack" style="margin-top:14px"><input name="pw" type="password" autocomplete="new-password" placeholder="${t("new_pw")}" minlength="8" required><div class="row wrap"><button class="cta" type="submit">${t("save_pw")}</button></div></form>` : ""}
        ${pwMsg ? `<p class="small">${esc(pwMsg)}</p>` : ""}`;
      const pf = document.getElementById("pw-form");
      if (pf) {
        pf.querySelector("input").focus();
        pf.addEventListener("submit", async (e) => {
          e.preventDefault();
          const { error } = await client.auth.updateUser({ password: String(new FormData(pf).get("pw")) });
          pwMsg = error ? error.message : t("pw_changed"); if (!error) pwOpen = false; renderBox();
        });
      }
      return;
    }
    const pop = !!box.closest("#modal");
    box.innerHTML = `<h3>${t(pop ? "acct_title" : "sync_title")}</h3>
      <p class="sub">${t(pop ? "acct_help" : "sync_help")}</p>
      <form id="auth-form" class="stack">
        <input name="email" type="email" autocomplete="email" placeholder="${t("email")}" required>
        <input name="password" type="password" autocomplete="current-password" placeholder="${t("password")}" minlength="8" required>
        <div class="row wrap"><button class="cta" type="submit" data-mode="in">${t("sign_in")}</button><button type="submit" data-mode="up" class="btn">${t("create_account")}</button></div>
        ${message ? `<p class="small">${esc(message)}</p>` : ""}
        <p class="hint"><a data-sync="forgot">${t("forgot_pw")}</a></p>
      </form>`;
    const form = document.getElementById("auth-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const mode = (e.submitter && e.submitter.dataset.mode) || "in";
      const fd = new FormData(form), email = String(fd.get("email")).trim(), password = String(fd.get("password"));
      message = "…"; renderBox();
      const res = mode === "up"
        ? await client.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname, data: { name: (E().state.settings.name || "").trim() } } })
        : await client.auth.signInWithPassword({ email, password });
      if (res.error) message = res.error.message;
      else if (mode === "up" && !res.data.session) message = t("check_email");
      else message = "";
      // Signed in from the pop-up: close it.
      if (!res.error && res.data && res.data.session && document.querySelector("#modal #sync-box")) { E().closeModal(); E().toast(t("signed_in_toast")); return; }
      renderBox();
    });
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-sync]"); if (!b) return;
    if (b.dataset.sync === "now") syncNow();
    if (b.dataset.sync === "out") { await client.auth.signOut(); }
    if (b.dataset.sync === "pw") { pwOpen = !pwOpen; pwMsg = ""; renderBox(); }
    if (b.dataset.sync === "forgot") {
      const el = document.querySelector('#auth-form [name="email"]'), email = el ? el.value.trim() : "";
      if (!email) { message = t("forgot_need_email"); renderBox(); return; }
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + "#cards" });
      message = error ? error.message : t("reset_sent"); renderBox();
    }
  });

  // ---------- start ----------
  function start() {
    if (!configured) { setStatus("off"); return; }
    if (!window.supabase || !window.supabase.createClient) { setStatus("error"); message = "Could not load the sync library."; return; }
    client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    client.auth.onAuthStateChange((_event, session) => {
      // Arriving from a "reset password" email: open the new-password box on the Settings page.
      if (_event === "PASSWORD_RECOVERY") { pwOpen = true; pwMsg = ""; if (location.hash !== "#settings") location.hash = "#settings"; }
      const was = user && user.id;
      user = session ? session.user : null; ready = true;
      setStatus(user ? "ok" : "signedout");
      if (user && user.id !== was) syncNow();
      E().render();
    });
    // Catch up whenever the app comes back to the screen, and push before it goes away.
    document.addEventListener("visibilitychange", () => { if (user) syncNow(); });
    setInterval(() => { if (user && !document.hidden) syncNow(); }, 5 * 60 * 1000);
  }

  // Quick add: ask the "lookup" function (Claude, running on Supabase) to check spelling and define a word or phrase.
  async function lookup(text) {
    if (!client) return { status: "offline" };
    if (!user) return { status: "signin" };
    try {
      const { data, error } = await client.functions.invoke("lookup", { body: { text } });
      if (error) {
        let code = "";
        try { const j = await error.context.json(); code = j && j.error; } catch (e) { /* no body */ }
        const missing = error.name === "FunctionsFetchError" || code === "not_set_up" || (error.context && error.context.status === 404);
        return { status: missing ? "offline" : "error", code };
      }
      return data && !data.error ? { status: "ok", data } : { status: "error", code: data && data.error };
    } catch (e) { return { status: "error" }; }
  }
  // Level test: Claude grades the writing and speaking parts (the "grade" function on Supabase).
  async function grade(payload) {
    if (!client) return { status: "offline" };
    if (!user) return { status: "signin" };
    try {
      const { data, error } = await client.functions.invoke("grade", { body: payload });
      if (error) {
        let code = "";
        try { const j = await error.context.json(); code = j && j.error; } catch (e) { /* no body */ }
        const missing = error.name === "FunctionsFetchError" || code === "not_set_up" || (error.context && error.context.status === 404);
        return { status: missing ? "offline" : "error", code };
      }
      return data && !data.error ? { status: "ok", data } : { status: "error", code: data && data.error };
    } catch (e) { return { status: "error" }; }
  }
  // Conversation and corrections: the "coach" function on Supabase.
  async function coach(payload) {
    if (!client) return { status: "offline" };
    if (!user) return { status: "signin" };
    try {
      const { data, error } = await client.functions.invoke("coach", { body: payload });
      if (error) {
        let code = "";
        try { const j = await error.context.json(); code = j && j.error; } catch (e) { /* no body */ }
        if (error.context && error.context.status === 404) return { status: "missing" };
        const missing = error.name === "FunctionsFetchError" || code === "not_set_up";
        return { status: missing ? "offline" : "error", code };
      }
      return data && !data.error ? { status: "ok", data } : { status: "error", code: data && data.error };
    } catch (e) { return { status: "error" }; }
  }
  window.EstudioSync = {
    lookup, grade, coach,
    changed, syncNow, merge, renderBox,
    needsSignIn: () => configured && !!client && ready && !user,
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
