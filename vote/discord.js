/* Discord login (trial). Worker URL يُضبط بعد نشر Cloudflare Worker؛ فارغ = غير مفعّل. */
window.GL_DISCORD_WORKER = "https://glendale-vote-discord.salvadorsalvador738.workers.dev";
(function () {
  const box = document.getElementById("discordBox");
  if (!box) return;
  const btn = document.getElementById("discordBtn");
  const note = document.getElementById("discordNote");
  const worker = window.GL_DISCORD_WORKER;
  // استقبال التوكن من Worker عبر fragment + التحقق من state
  if (location.hash.includes("discord_token=")) {
    const p = new URLSearchParams(location.hash.slice(1));
    const saved = sessionStorage.getItem("glv_state") || "";
    if (p.get("state") && p.get("state") === saved) {
      sessionStorage.setItem("glv_discord_jwt", p.get("discord_token") || "");
      note.textContent = "تم تسجيل الدخول بـDiscord. يمكنك التصويت الآن.";
    } else note.textContent = "تعذّر التحقق من تسجيل الدخول. حاول مجدداً.";
    history.replaceState(null, "", location.pathname + location.search);
  }
  if (location.hash.includes("discord=too_new")) {
    note.textContent = "حساب Discord عمره أقل من 30 يوماً، فلا يمكنه التصويت.";
    history.replaceState(null, "", location.pathname + location.search);
  }
  if (!worker) { btn.disabled = true; btn.textContent = "تسجيل الدخول بـDiscord (قيد التجهيز)"; return; }
  if (sessionStorage.getItem("glv_discord_jwt")) btn.textContent = "مسجّل الدخول بـDiscord ✓";
  btn.onclick = () => {
    const state = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, "0")).join("");
    sessionStorage.setItem("glv_state", state);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    location.href = worker + "/auth/start?state=" + state + "&tz=" + encodeURIComponent(tz);
  };
  window.glDiscord = {
    required: () => !!worker,
    loggedIn: () => !!sessionStorage.getItem("glv_discord_jwt"),
    async idToken(apiKey) {
      const jwt = sessionStorage.getItem("glv_discord_jwt");
      if (!jwt) return "";
      const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=" + apiKey,
        { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: jwt, returnSecureToken: true }) });
      if (!r.ok) return "";
      const j = await r.json();
      sessionStorage.setItem("glv_uid", j.localId || "");
      return j.idToken || "";
    }
  };
})();
