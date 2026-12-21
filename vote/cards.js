/* GlendaleVoteCards — بطاقات Canvas لصفحة التصويت (بلا مكتبات، بلا شبكة)
 * 1) فائز   1080x1350  renderWinnerCard(data)
 * 2) صوّتتُ 1080x1350  renderVotedCard(data)
 * 3) OG     1200x630   renderOgCard(data)
 * كل دالة ترجع <canvas> جاهزاً؛ الحفظ: downloadCard(canvas, 'winner.png')
 * data: { name, rank, team, teamAr, category, votes, percent, totalVotes,
 *         photo (URL|HTMLImageElement|ImageBitmap), logo, dateLabel,
 *         siteLabel, urlLabel, demo }
 * الصورة البعيدة تُحمَّل بـ CORS؛ إن فشلت تُستبدل بميدالية أحرف — لا تلوّث للكانفس.
 */
(function (global) {
  'use strict';

  var SIZES = { winner: [1080, 1350], voted: [1080, 1350], og: [1200, 630] };
  var C = {
    navy: '#050B1E', navy2: '#0A1738', panel: 'rgba(16,28,58,.82)',
    gold: '#D4A437', gold2: '#F5C451', goldDim: '#8A7326',
    silver: '#C7D2E0', txt: '#F7F3E8', muted: '#A9B4C8', blue: '#1E6BFF',
    ink: '#141005'
  };
  var FONT = 'system-ui,"Segoe UI","Noto Sans Arabic",Tahoma,Arial,sans-serif';
  var DEFAULT_CATEGORY = 'أفضل رتبة إشراف تعاملاً';
  var DEFAULT_SITE = 'POLICE GLENDALE NAF';

  /* ---------- أدوات ---------- */
  function font(weight, size) { return weight + ' ' + size + 'px ' + FONT; }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function rng(seed) { // مولّد حتمي: نفس البطاقة = نفس القصاصات دائماً
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fitSize(ctx, text, maxW, base, weight, min) {
    var s = base;
    ctx.font = font(weight, s);
    while (s > (min || 24) && ctx.measureText(text).width > maxW) {
      s -= 4; ctx.font = font(weight, s);
    }
    return s;
  }
  function wrap(ctx, text, maxW, weight, size, maxLines) {
    ctx.font = font(weight, size);
    var words = String(text).split(/\s+/), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += '…'; }
    return lines;
  }
  function text(ctx, str, x, y, weight, size, color, align) {
    ctx.font = font(weight, size);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(str), x, y);
  }
  function fmtNum(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return v.toLocaleString('en-US');
    return String(v);
  }
  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      if (typeof src !== 'string') return resolve(src); // عنصر صورة جاهز
      var img = new Image(), done = false;
      var finish = function (v) { if (!done) { done = true; resolve(v); } };
      if (/^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous'; // ضد تلوّث الكانفس
      img.onload = function () { finish(img); };
      img.onerror = function () { finish(null); };
      setTimeout(function () { finish(null); }, 4000);
      img.src = src;
    });
  }
  function makeCanvas(kind, provided) {
    var cv = provided || document.createElement('canvas');
    cv.width = SIZES[kind][0]; cv.height = SIZES[kind][1];
    return cv;
  }
  function ready() {
    if (document.fonts && document.fonts.ready) return document.fonts.ready.catch(function () {});
    return Promise.resolve();
  }

  /* ---------- خلفية وإطار ---------- */
  function background(ctx, w, h, seed) {
    var g = ctx.createLinearGradient(0, 0, w * 0.3, h);
    g.addColorStop(0, C.navy2); g.addColorStop(0.55, C.navy); g.addColorStop(1, '#03060F');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    var glow = ctx.createRadialGradient(w / 2, h * 0.16, 40, w / 2, h * 0.16, w * 0.85);
    glow.addColorStop(0, 'rgba(212,164,55,.30)');
    glow.addColorStop(0.5, 'rgba(30,107,255,.10)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    // حلقات رادار خفيفة خلف المركز
    ctx.strokeStyle = 'rgba(199,210,224,.07)'; ctx.lineWidth = 2;
    [0.24, 0.36, 0.48].forEach(function (f) {
      ctx.beginPath(); ctx.arc(w / 2, h * 0.52, w * f, 0, Math.PI * 2); ctx.stroke();
    });
    // قصاصات احتفالية حتمية
    var rand = rng(seed), cols = [C.gold, C.gold2, C.silver, C.blue];
    for (var i = 0; i < 90; i++) {
      ctx.save();
      ctx.translate(rand() * w, rand() * h);
      ctx.rotate(rand() * Math.PI);
      ctx.globalAlpha = 0.16 + rand() * 0.38;
      ctx.fillStyle = cols[(rand() * cols.length) | 0];
      ctx.fillRect(-7, -2.5, 8 + rand() * 10, 5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // إطار ذهبي مزدوج
    ctx.strokeStyle = C.gold; ctx.lineWidth = 5;
    rr(ctx, 34, 34, w - 68, h - 68, 36); ctx.stroke();
    ctx.strokeStyle = 'rgba(212,164,55,.45)'; ctx.lineWidth = 2;
    rr(ctx, 52, 52, w - 104, h - 104, 28); ctx.stroke();
    // زوايا مزخرفة
    ctx.fillStyle = C.gold2;
    [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]].forEach(function (p) {
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -9, 18, 18); ctx.restore();
    });
  }
  function pill(ctx, cx, y, label, weight, size, fill, fg) {
    ctx.font = font(weight, size);
    var w = ctx.measureText(label).width + size * 1.7, h = size * 1.85;
    ctx.fillStyle = fill; rr(ctx, cx - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    text(ctx, label, cx, y + 2, weight, size, fg);
    return w;
  }
  function kicker(ctx, w, y, siteLabel, logo) {
    var label = siteLabel || DEFAULT_SITE;
    ctx.save();
    try { ctx.letterSpacing = '6px'; } catch (e) { /* متصفح قديم */ }
    text(ctx, label, w / 2, y, 800, 34, C.gold2);
    ctx.restore();
    // خطان جانبيان
    ctx.font = font(800, 34);
    var tw = ctx.measureText(label).width + 6 * label.length;
    ctx.strokeStyle = 'rgba(212,164,55,.6)'; ctx.lineWidth = 2;
    [[w / 2 - tw / 2 - 90, w / 2 - tw / 2 - 24], [w / 2 + tw / 2 + 24, w / 2 + tw / 2 + 90]]
      .forEach(function (s) {
        if (s[0] > 70 && s[1] < w - 70) { ctx.beginPath(); ctx.moveTo(s[0], y); ctx.lineTo(s[1], y); ctx.stroke(); }
      });
    if (logo) drawCircleImage(ctx, logo, w / 2, y - 78, 44, true);
  }
  function footer(ctx, w, h, d) {
    var bits = [];
    if (d.urlLabel) bits.push(d.urlLabel);
    if (d.dateLabel) bits.push(d.dateLabel);
    if (bits.length) text(ctx, bits.join('   •   '), w / 2, h - 92, 700, 30, C.muted);
    if (d.demo) pill(ctx, w / 2, h - 150, 'بيانات تجريبية للمعاينة فقط', 800, 26, 'rgba(212,164,55,.16)', C.gold2);
  }
  function initials(name) {
    var parts = String(name || '؟').trim().split(/\s+/);
    return (parts[0] || '؟').slice(0, 1) + (parts[1] ? parts[1].slice(0, 1) : '');
  }
  function drawCircleImage(ctx, img, cx, cy, r, ringOnly) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (iw && ih) {
      var s = Math.max((r * 2) / iw, (r * 2) / ih);
      ctx.drawImage(img, cx - (iw * s) / 2, cy - (ih * s) / 2, iw * s, ih * s);
    }
    ctx.restore();
    ctx.strokeStyle = C.gold; ctx.lineWidth = ringOnly ? 3 : 7;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    if (!ringOnly) {
      ctx.strokeStyle = 'rgba(245,196,81,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.stroke();
    }
  }
  function medallion(ctx, cx, cy, r, name, photo) {
    if (photo) return drawCircleImage(ctx, photo, cx, cy, r, false);
    var g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.2, cx, cy, r);
    g.addColorStop(0, '#22366B'); g.addColorStop(1, '#0A1738');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = 'rgba(245,196,81,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.stroke();
    text(ctx, initials(name), cx, cy + 4, 900, r * 0.72, C.gold2);
    star(ctx, cx, cy + r * 0.58, r * 0.14, C.gold);
  }
  function star(ctx, cx, cy, r, color) {
    ctx.fillStyle = color; ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  }
  function trophy(ctx, cx, cy, s) { // كأس متجهي ذهبي، s = نصف العرض تقريباً
    var g = ctx.createLinearGradient(cx - s, cy, cx + s, cy);
    g.addColorStop(0, C.goldDim); g.addColorStop(0.5, C.gold2); g.addColorStop(1, C.gold);
    ctx.fillStyle = g; ctx.strokeStyle = g;
    ctx.lineWidth = s * 0.14; ctx.lineCap = 'round';
    // مقابض
    [-1, 1].forEach(function (d) {
      ctx.beginPath();
      if (d > 0) ctx.ellipse(cx + s * 1.02, cy - s * 0.55, s * 0.34, s * 0.46, 0, -1.25, 1.25);
      else ctx.ellipse(cx - s * 1.02, cy - s * 0.55, s * 0.34, s * 0.46, 0, Math.PI - 1.25, Math.PI + 1.25);
      ctx.stroke();
    });
    // جسم الكأس
    ctx.beginPath();
    ctx.moveTo(cx - s, cy - s * 1.15);
    ctx.lineTo(cx + s, cy - s * 1.15);
    ctx.bezierCurveTo(cx + s, cy - s * 0.1, cx + s * 0.45, cy + s * 0.28, cx, cy + s * 0.34);
    ctx.bezierCurveTo(cx - s * 0.45, cy + s * 0.28, cx - s, cy - s * 0.1, cx - s, cy - s * 1.15);
    ctx.closePath(); ctx.fill();
    star(ctx, cx, cy - s * 0.55, s * 0.34, C.navy);
    // ساق وقاعدة
    ctx.fillStyle = g;
    ctx.fillRect(cx - s * 0.13, cy + s * 0.34, s * 0.26, s * 0.42);
    rr(ctx, cx - s * 0.62, cy + s * 0.76, s * 1.24, s * 0.3, s * 0.08); ctx.fill();
  }
  function rankTeam(d) {
    var bits = [];
    if (d.rank) bits.push(d.rank);
    if (d.teamAr || d.team) bits.push(d.teamAr || d.team);
    return bits.join('  •  ');
  }

  /* ---------- 1) بطاقة الفائز 1080x1350 ---------- */
  function renderWinnerCard(data, provided) {
    var d = data || {};
    return Promise.all([ready(), loadImage(d.photo), loadImage(d.logo)]).then(function (r) {
      var cv = makeCanvas('winner', provided), ctx = cv.getContext('2d');
      var w = cv.width, h = cv.height, cx = w / 2;
      background(ctx, w, h, 20261221);
      kicker(ctx, w, r[2] ? 196 : 138, d.siteLabel, r[2]);

      var cat = d.category || DEFAULT_CATEGORY;
      var lines = wrap(ctx, cat, w - 220, 900, 64, 2);
      lines.forEach(function (ln, i) { text(ctx, ln, cx, 232 + i * 78, 900, 64, C.txt); });
      var y = 232 + lines.length * 78 + 26;
      pill(ctx, cx, y, '★  الفائز  ★', 900, 40, C.gold, C.ink);

      var nameY = h - 492, rankY = h - 386;
      var mTop = y + 64, mBot = nameY - 86;
      var mr = Math.min(176, (mBot - mTop) / 2), mcy = (mTop + mBot) / 2;
      trophy(ctx, cx - 312, mcy - 30, 60);
      trophy(ctx, cx + 312, mcy - 30, 60);
      medallion(ctx, cx, mcy, mr, d.name, r[1]);

      var name = d.name || '—';
      var ns = fitSize(ctx, name, w - 200, 92, 900, 44);
      text(ctx, name, cx, nameY, 900, ns, C.gold2);
      var rt = rankTeam(d);
      if (rt) pill(ctx, cx, rankY, rt, 800, 36, 'rgba(199,210,224,.12)', C.silver);

      // إحصائيات: أصوات / نسبة / مجموع
      var stats = [];
      if (fmtNum(d.votes)) stats.push([fmtNum(d.votes), 'صوت']);
      if (d.percent !== null && d.percent !== undefined && d.percent !== '')
        stats.push([(typeof d.percent === 'number' ? d.percent + '٪' : d.percent), 'من الأصوات']);
      if (fmtNum(d.totalVotes)) stats.push([fmtNum(d.totalVotes), 'مجموع الأصوات']);
      if (stats.length) {
        var bw = Math.min(280, (w - 240) / stats.length - 18), bh = 124, sTop = h - 332;
        var totalW = bw * stats.length + 18 * (stats.length - 1);
        stats.forEach(function (s, i) {
          var x = cx - totalW / 2 + i * (bw + 18);
          ctx.fillStyle = C.panel; rr(ctx, x, sTop, bw, bh, 24); ctx.fill();
          ctx.strokeStyle = 'rgba(212,164,55,.55)'; ctx.lineWidth = 2; ctx.stroke();
          var vs = fitSize(ctx, s[0], bw - 28, 58, 900, 30);
          text(ctx, s[0], x + bw / 2, sTop + 46, 900, vs, C.txt);
          text(ctx, s[1], x + bw / 2, sTop + 94, 700, 28, C.muted);
        });
      }
      footer(ctx, w, h, d);
      return cv;
    });
  }

  /* ---------- 2) بطاقة «صوّتتُ» 1080x1350 ---------- */
  function renderVotedCard(data, provided) {
    var d = data || {};
    return Promise.all([ready(), loadImage(d.photo), loadImage(d.logo)]).then(function (r) {
      var cv = makeCanvas('voted', provided), ctx = cv.getContext('2d');
      var w = cv.width, h = cv.height, cx = w / 2;
      background(ctx, w, h, 777001);
      kicker(ctx, w, r[2] ? 196 : 138, d.siteLabel, r[2]);

      // دائرة الصح
      var cy = 378;
      var g = ctx.createRadialGradient(cx - 50, cy - 50, 30, cx, cy, 150);
      g.addColorStop(0, C.gold2); g.addColorStop(1, C.gold);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(245,196,81,.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, 146, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 30; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 62, cy + 4); ctx.lineTo(cx - 18, cy + 50); ctx.lineTo(cx + 68, cy - 54);
      ctx.stroke();

      text(ctx, 'صوّتتُ', cx, 610, 900, 128, C.txt);
      var cat = d.category || DEFAULT_CATEGORY;
      var lines = wrap(ctx, 'في فئة: ' + cat, w - 240, 800, 46, 2);
      lines.forEach(function (ln, i) { text(ctx, ln, cx, 706 + i * 60, 800, 46, C.gold2); });

      if (d.name) {
        var py = 706 + lines.length * 60 + 40, ph = 222;
        ctx.fillStyle = C.panel; rr(ctx, 110, py, w - 220, ph, 32); ctx.fill();
        ctx.strokeStyle = 'rgba(212,164,55,.6)'; ctx.lineWidth = 2; ctx.stroke();
        medallion(ctx, w - 110 - 118, py + ph / 2, 76, d.name, r[1]); // يمين = بداية RTL
        text(ctx, 'اخترتُ', w - 110 - 228, py + 54, 700, 32, C.muted, 'right');
        var ns = fitSize(ctx, d.name, w - 220 - 270, 62, 900, 34);
        text(ctx, d.name, w - 110 - 228, py + 120, 900, ns, C.txt, 'right');
        var rt = rankTeam(d);
        if (rt) text(ctx, rt, w - 110 - 228, py + 182, 700, 32, C.silver, 'right');
      }
      pill(ctx, cx, h - 238, 'صوّت أنت أيضاً — صوتك يصنع الفارق', 900, 38, C.gold, C.ink);
      footer(ctx, w, h, d);
      return cv;
    });
  }

  /* ---------- 3) بطاقة OG ‏1200x630 ---------- */
  function renderOgCard(data, provided) {
    var d = data || {};
    return Promise.all([ready(), loadImage(d.photo), loadImage(d.logo)]).then(function (r) {
      var cv = makeCanvas('og', provided), ctx = cv.getContext('2d');
      var w = cv.width, h = cv.height;
      background(ctx, w, h, 424242);
      // ميدالية/كأس يساراً، نص يميناً (RTL)
      if (d.name && r[1]) medallion(ctx, 240, h / 2 - 6, 160, d.name, r[1]);
      else if (d.name) { medallion(ctx, 240, h / 2 - 6, 160, d.name, null); }
      else trophy(ctx, 228, h / 2 + 26, 104);
      if (r[2]) drawCircleImage(ctx, r[2], 240, 118, 46, true);

      var rx = w - 104; // حافة النص اليمنى
      ctx.save();
      try { ctx.letterSpacing = '5px'; } catch (e) { /* تجاهل */ }
      text(ctx, d.siteLabel || DEFAULT_SITE, rx, 116, 800, 30, C.gold2, 'right');
      ctx.restore();

      if (d.name) {
        pill(ctx, rx - 92, 192, '★ الفائز ★', 900, 34, C.gold, C.ink);
        var ns = fitSize(ctx, d.name, 620, 84, 900, 40);
        text(ctx, d.name, rx, 282, 900, ns, C.txt, 'right');
        var rt = rankTeam(d);
        if (rt) text(ctx, rt, rx, 366, 700, 36, C.silver, 'right');
        var catLines = wrap(ctx, d.category || DEFAULT_CATEGORY, 620, 800, 40, 2);
        catLines.forEach(function (ln, i) { text(ctx, ln, rx, 432 + i * 52, 800, 40, C.gold2, 'right'); });
      } else {
        var hs = fitSize(ctx, 'جوائز Police Glendale', 640, 68, 900, 40);
        text(ctx, 'جوائز Police Glendale', rx, 218, 900, hs, C.txt, 'right');
        text(ctx, 'صوّت الآن', rx, 316, 900, 92, C.gold2, 'right');
        var lines = wrap(ctx, d.category || DEFAULT_CATEGORY, 640, 800, 42, 2);
        lines.forEach(function (ln, i) { text(ctx, ln, rx, 412 + i * 56, 800, 42, C.silver, 'right'); });
      }
      var cta = d.cta || (d.name ? 'شاهد النتائج الكاملة' : 'صوت واحد لكل مفتاح مرور');
      ctx.font = font(800, 32);
      var ctaW = ctx.measureText(cta).width + 64;
      ctx.fillStyle = 'rgba(212,164,55,.16)';
      rr(ctx, rx - ctaW, h - 164, ctaW, 62, 31); ctx.fill();
      ctx.strokeStyle = 'rgba(212,164,55,.65)'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, cta, rx - ctaW / 2, h - 131, 800, 32, C.gold2);
      if (d.demo) text(ctx, 'بيانات تجريبية للمعاينة فقط', rx, h - 70, 700, 24, C.muted, 'right');
      else if (d.urlLabel) text(ctx, d.urlLabel, rx, h - 70, 700, 26, C.muted, 'right');
      return cv;
    });
  }

  /* ---------- حفظ / مشاركة ---------- */
  function cardBlob(canvas) {
    return new Promise(function (resolve, reject) {
      try {
        canvas.toBlob(function (b) { b ? resolve(b) : reject(new Error('toBlob failed')); }, 'image/png');
      } catch (e) { reject(new Error('canvas tainted — صورة بلا CORS: ' + e.message)); }
    });
  }
  function downloadCard(canvas, filename) {
    return cardBlob(canvas).then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename || 'glendale-card.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      return blob;
    });
  }
  function shareCard(canvas, filename, title) { // مشاركة أصلية إن توفرت، وإلا تنزيل
    return cardBlob(canvas).then(function (blob) {
      var file = new File([blob], filename || 'glendale-card.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: title || '' }).then(function () { return 'shared'; });
      }
      return downloadCard(canvas, filename).then(function () { return 'downloaded'; });
    });
  }

  var api = {
    SIZES: SIZES,
    renderWinnerCard: renderWinnerCard,
    renderVotedCard: renderVotedCard,
    renderOgCard: renderOgCard,
    cardBlob: cardBlob,
    downloadCard: downloadCard,
    shareCard: shareCard
  };
  global.GlendaleVoteCards = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
