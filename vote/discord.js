/* Discord إلزامي عند تأكيد التصويت (تجريبي): بلا زر تسجيل دخول ظاهر.
   عند التأكيد بلا جلسة: حفظ الصوت المعلّق ثم تحويل مباشر لإذن Discord identify،
   وبعد الرجوع يُكمل الصوت تلقائياً. من هو مسجّل في Discord يعطي الإذن فقط. */
window.GL_DISCORD_WORKER = "https://glendale-vote-discord.salvadorsalvador738.workers.dev";
(function () {
  const note = document.getElementById("discordNote");
  const worker = window.GL_DISCORD_WORKER;
  const setNote = (t) => { if (note) note.textContent = t; };
  let resumePending = null;
  // استقبال التوكن من Worker عبر fragment + التحقق من state
  if (location.hash.includes("discord_token=")) {
    const p = new URLSearchParams(location.hash.slice(1));
    const saved = sessionStorage.getItem("glv_state") || "";
    if (p.get("state") && p.get("state") === saved) {
      sessionStorage.setItem("glv_discord_jwt", p.get("discord_token") || "");
      try { resumePending = JSON.parse(sessionStorage.getItem("glv_pending_vote") || "null"); } catch (e) { resumePending = null; }
      setNote(resumePending ? "تم إذن Discord، جارٍ إكمال صوتك…" : "تم إذن Discord. يمكنك التصويت الآن.");
    } else {
      sessionStorage.removeItem("glv_pending_vote");
      setNote("تعذّر التحقق من إذن Discord. أكّد التصويت مجدداً.");
    }
    sessionStorage.removeItem("glv_state");
    history.replaceState(null, "", location.pathname + location.search);
  }
  if (location.hash.includes("discord=too_new")) {
    sessionStorage.removeItem("glv_pending_vote");
    setNote("حساب Discord عمره أقل من 30 يوماً، فلا يمكنه التصويت.");
    history.replaceState(null, "", location.pathname + location.search);
  }
  window.glDiscord = {
    required: () => !!worker,
    loggedIn: () => !!sessionStorage.getItem("glv_discord_jwt"),
    start(pending) {
      if (!worker) return;
      try { sessionStorage.setItem("glv_pending_vote", JSON.stringify(pending || null)); } catch (e) {}
      const state = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, "0")).join("");
      sessionStorage.setItem("glv_state", state);
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      location.href = worker + "/auth/start?state=" + state + "&tz=" + encodeURIComponent(tz);
    },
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
  if (resumePending && window.glResumeVote) {
    sessionStorage.removeItem("glv_pending_vote");
    window.glResumeVote(resumePending);
  }
})();
