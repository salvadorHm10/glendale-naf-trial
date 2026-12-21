/* promo.js — إعلان تصويت احترافي خفيف على الرئيسية.
   يقرأ vote/vote-config.json (شبكة أولاً)، فشل الجلب أو enabled:false يخفيه صامتاً.
   لا Firestore ولا اتصال بمشروع التصويت. إخفاء ✕ لمدة 24 ساعة محلياً. */
(function () {
  "use strict";
  try {
    if (/\/vote(\/|$)/.test(location.pathname)) return;
    var until = +localStorage.getItem("glVotePromoHide") || 0;
    if (Date.now() < until) return;
    fetch("vote/vote-config.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (c) {
        if (!c || c.enabled === false) return;
        var now = Date.now(), s = Date.parse(c.startAt), e = Date.parse(c.endAt), v = Date.parse(c.revealAt);
        if (!isFinite(s + e + v) || now > v + 14 * 864e5) return;
        var label, target, cta;
        if (now < s) { label = "يبدأ التصويت بعد"; target = s; cta = "استعد"; }
        else if (now < e) { label = "يُغلق التصويت بعد"; target = e; cta = "صوّت الآن"; }
        else if (now < v) { label = "تُعلن النتيجة بعد"; target = v; cta = "التفاصيل"; }
        else { label = "أُعلنت النتيجة"; target = 0; cta = "اعرف الفائزين"; }

        var style = document.createElement("style");
        style.textContent =
          "#glVotePromo{position:relative;z-index:40;display:flex;align-items:center;gap:10px;min-height:58px;" +
          "padding:7px 12px;overflow:hidden;color:#f6ecd2;direction:rtl;" +
          "font:600 14px/1.35 system-ui,-apple-system,'Segoe UI',sans-serif;" +
          "background:radial-gradient(ellipse 60% 160% at 88% 50%,rgba(242,214,124,.30),transparent 65%)," +
          "radial-gradient(ellipse 55% 160% at 8% 50%,rgba(47,107,255,.38),transparent 65%)," +
          "linear-gradient(90deg,#050f28,#0a1f45 45%,#123a70 78%,#0a1f45);" +
          "border-bottom:2px solid #d4af37;box-shadow:0 8px 24px rgba(0,0,0,.35)}" +
          "#glVotePromo::after{content:'';position:absolute;inset:0;pointer-events:none;" +
          "background:linear-gradient(115deg,transparent 32%,rgba(255,233,163,.20) 48%,transparent 62%);" +
          "transform:translateX(130%)}" +
          "#glVotePromo.gl-shine::after{transition:transform 1.5s ease;transform:translateX(-130%)}" +
          "#glVotePromo .gl-medal{flex:0 0 auto;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;" +
          "color:#241a00;background:radial-gradient(circle at 32% 28%,#fff3c4,#e9c85a 55%,#a87e1c);" +
          "border:2px solid #ffe9a3;box-shadow:0 5px 14px rgba(0,0,0,.45),0 0 18px rgba(212,175,55,.45)}" +
          "#glVotePromo .gl-medal svg{width:24px;height:24px;display:block}" +
          "#glVotePromo a.gl-main{flex:1 1 auto;min-width:0;color:inherit;text-decoration:none;display:flex;" +
          "align-items:center;gap:12px;padding:4px 0}" +
          "#glVotePromo .gl-text{min-width:0}" +
          "#glVotePromo .gl-kicker{display:block;font-size:11px;font-weight:800;letter-spacing:.05em;color:#f2d67c}" +
          "#glVotePromo .gl-title{display:block;font-size:15.5px;font-weight:900;color:#fff;white-space:nowrap;" +
          "overflow:hidden;text-overflow:ellipsis}" +
          "#glVotePromo .gl-count{flex:0 0 auto;display:flex;align-items:center;gap:5px}" +
          "#glVotePromo .gl-cell{min-width:40px;text-align:center;padding:3px 4px;border-radius:9px;" +
          "background:rgba(5,15,40,.72);border:1px solid rgba(242,214,124,.55)}" +
          "#glVotePromo .gl-num{display:block;font-size:16px;font-weight:900;color:#ffe9a3;" +
          "font-variant-numeric:tabular-nums;line-height:1.15}" +
          "#glVotePromo .gl-unit{display:block;font-size:10px;font-weight:700;color:#c9d6f2;line-height:1.2}" +
          "#glVotePromo .gl-cta{flex:0 0 auto;padding:9px 18px;border-radius:999px;font-weight:900;font-size:14px;" +
          "color:#241a00;background:linear-gradient(180deg,#ffe9a3,#e9c85a 55%,#b98f22);" +
          "border:1px solid #ffe9a3;box-shadow:0 6px 16px rgba(0,0,0,.4)}" +
          "#glVotePromo .gl-close{flex:0 0 auto;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);" +
          "color:#f6ecd2;border-radius:50%;width:34px;height:34px;min-width:34px;cursor:pointer;font-size:14px;line-height:1}" +
          "#glVotePromo a.gl-main:focus-visible,#glVotePromo .gl-close:focus-visible{outline:3px solid #ffe9a3;outline-offset:2px}" +
          "@media(max-width:640px){#glVotePromo{gap:8px;padding:8px 9px;flex-wrap:wrap}" +
          "#glVotePromo a.gl-main{flex-wrap:wrap;row-gap:7px}#glVotePromo .gl-text{flex:1 1 60%}" +
          "#glVotePromo .gl-count{order:3}#glVotePromo .gl-cta{order:4;margin-inline-start:auto}" +
          "#glVotePromo{padding-inline-end:48px}#glVotePromo .gl-close{position:absolute;top:8px;inset-inline-end:9px}" +
          "#glVotePromo .gl-kicker{display:none}#glVotePromo .gl-title{font-size:12.5px;white-space:normal;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}" +
          "#glVotePromo .gl-cell{min-width:30px;padding:3px 2px}#glVotePromo .gl-num{font-size:14px}" +
          "#glVotePromo .gl-cta{padding:8px 12px;font-size:13px}#glVotePromo .gl-medal{width:36px;height:36px}}" +
          "@media(max-width:359px){#glVotePromo .gl-count{display:none}}";
        document.head.appendChild(style);

        var bar = document.createElement("div");
        bar.id = "glVotePromo";
        bar.setAttribute("role", "region");
        bar.setAttribute("aria-label", "إعلان التصويت");

        var medal = document.createElement("span");
        medal.className = "gl-medal";
        medal.setAttribute("aria-hidden", "true");
        medal.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/>' +
          '<path d="M7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1"/></svg>';

        var a = document.createElement("a");
        a.className = "gl-main";
        a.href = c.href || "vote/";

        var text = document.createElement("span");
        text.className = "gl-text";
        var kicker = document.createElement("span");
        kicker.className = "gl-kicker";
        kicker.textContent = "جوائز Police Glendale 2026";
        var title = document.createElement("span");
        title.className = "gl-title";
        title.textContent = c.title || "صوّت الآن";
        text.appendChild(kicker);
        text.appendChild(title);

        var count = document.createElement("span");
        count.className = "gl-count";
        count.setAttribute("aria-hidden", "true");
        var cells = {};
        [["d", "يوم"], ["h", "ساعة"], ["m", "دقيقة"]].forEach(function (pair) {
          var cell = document.createElement("span");
          cell.className = "gl-cell";
          var num = document.createElement("span");
          num.className = "gl-num";
          num.textContent = "–";
          var unit = document.createElement("span");
          unit.className = "gl-unit";
          unit.textContent = pair[1];
          cell.appendChild(num);
          cell.appendChild(unit);
          count.appendChild(cell);
          cells[pair[0]] = num;
        });

        var ctaEl = document.createElement("span");
        ctaEl.className = "gl-cta";
        ctaEl.textContent = cta;

        a.appendChild(text);
        if (target) a.appendChild(count);
        a.appendChild(ctaEl);

        var x = document.createElement("button");
        x.type = "button";
        x.className = "gl-close";
        x.textContent = "✕";
        x.setAttribute("aria-label", "إخفاء إعلان التصويت 24 ساعة");
        x.onclick = function () {
          try { localStorage.setItem("glVotePromoHide", String(Date.now() + 864e5)); } catch (_) {}
          bar.remove();
        };

        bar.appendChild(medal);
        bar.appendChild(a);
        bar.appendChild(x);

        var head = document.querySelector("header.top-header,header");
        if (head && head.parentNode) head.parentNode.insertBefore(bar, head.nextSibling);
        else document.body.insertBefore(bar, document.body.firstChild);

        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () { bar.classList.add("gl-shine"); });
          });
        }

        function pad(n) { return (n < 10 ? "0" : "") + n; }
        function tick() {
          if (!target) {
            a.setAttribute("aria-label", (c.title || "التصويت") + " — " + label);
            return;
          }
          var d = Math.max(0, target - Date.now());
          var dd = Math.floor(d / 864e5), hh = Math.floor(d % 864e5 / 36e5), mm = Math.floor(d % 36e5 / 6e4);
          cells.d.textContent = pad(dd);
          cells.h.textContent = pad(hh);
          cells.m.textContent = pad(mm);
          a.setAttribute("aria-label",
            (c.title || "صوّت الآن") + " — " + label + " " + dd + " يوم و" + hh + " ساعة و" + mm + " دقيقة");
        }
        tick();
        if (target) setInterval(tick, 30000);
      })
      .catch(function () {});
  } catch (_) {}
})();
