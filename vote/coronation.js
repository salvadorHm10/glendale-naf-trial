// coronation.js — مراسم تتويج مستقلة لكل فئة (تصميم المالك coronation.html مكيّفاً).
// مصدر النتائج: results.json يُجلب فقط بعد revealAt؛ قبل ذلك لا جلب ولا أسماء فائزين
// في الكود إطلاقاً. البروفة (?rehearsal=1 أو ?ceremony=demo) بيانات وهمية موسومة.
// الصورة: شخصية رتبة الفائز الإشرافية من خريطة المالك (assets/supervision/model-*c.webp)
// كاملة بلا قص/مط؛ مسار الصورة مقيد بقائمة بيضاء، وكل النصوص textContent.
const PLACES = [
  { label: 'المركز الأول', color: '#f6c945', h: 46 },
  { label: 'المركز الثاني', color: '#cfd8ea', h: 32 },
  { label: 'المركز الثالث', color: '#d9925a', h: 23 },
];
const PHOTO_OK = /^\.\.\/assets\/supervision\/model-(?:\d{2}|generic)c\.webp$/;
const fmt = (x, d = 0) => Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

function el(doc, tag, cls, text) {
  const n = doc.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function photoBox(doc, w, cls) {
  const box = el(doc, 'div', cls);
  if (w.photo && PHOTO_OK.test(w.photo)) {
    const img = doc.createElement('img');
    img.src = w.photo; img.alt = w.name || ''; img.loading = 'eager'; img.decoding = 'async';
    img.onerror = () => { img.remove(); box.textContent = (w.name || '؟').trim().charAt(0); };
    box.append(img);
  } else box.textContent = (w.name || '؟').trim().charAt(0);
  return box;
}

// data: { categories: [{ title, total, winners: [{name, rankLabel, unit, photo, votes}] }] }
// winners مرتبون من الأول إلى الثالث؛ الكشف 3 ثم 2 ثم 1.
export function createCoronation(root, { data, demo = false, reduced = false, onDone = null } = {}) {
  const doc = root.ownerDocument;
  const cats = (data?.categories || []).filter((c) => Array.isArray(c.winners) && c.winners.length);
  root.replaceChildren();
  if (!cats.length) { root.append(el(doc, 'p', 'a-note', 'النتائج لم تُعلن بعد.')); return null; }

  const tabs = el(doc, 'div', 'a-row');
  tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'فئات المراسم');
  const stage = el(doc, 'div', 'coro');
  const beam1 = el(doc, 'div', 'coro-beam b1'); beam1.setAttribute('aria-hidden', 'true');
  const beam2 = el(doc, 'div', 'coro-beam b2'); beam2.setAttribute('aria-hidden', 'true');
  const title = el(doc, 'div', 'coro-title'); title.setAttribute('aria-live', 'polite');
  const hero = el(doc, 'div', 'coro-hero');
  const pod = el(doc, 'div', 'coro-pod');
  const cd = el(doc, 'div', 'coro-cd'); cd.setAttribute('aria-hidden', 'true');
  const fx = doc.createElement('canvas'); fx.className = 'fx'; fx.setAttribute('aria-hidden', 'true');
  const bar = el(doc, 'div', 'coro-bar');
  const goBtn = el(doc, 'button', '', 'ابدأ المراسم'); goBtn.type = 'button';
  const sndBtn = el(doc, 'button', 'alt', 'الصوت: يعمل'); sndBtn.type = 'button';
  sndBtn.setAttribute('aria-pressed', 'false');
  bar.append(goBtn, sndBtn);
  stage.append(beam1, beam2, title, hero, pod, cd, fx, bar);
  root.append(tabs, stage);

  let catIdx = 0, run = 0, ac = null, mute = false, playing = false;
  const tabBtns = cats.map((c, i) => {
    const b = el(doc, 'button', 'a-btn' + (i === 0 ? ' gold' : ''), c.title);
    b.type = 'button'; b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    b.addEventListener('click', () => select(i));
    tabs.append(b); return b;
  });

  const cat = () => cats[catIdx];
  const winners = () => cat().winners.slice(0, 3);
  const pctOf = (w) => (cat().total > 0 ? (w.votes / cat().total) * 100 : 0);

  function buildPodium() {
    pod.replaceChildren();
    const W = winners();
    [2, 0, 1].forEach((i) => {
      if (!W[i]) return;
      const col = el(doc, 'div', 'coro-col'); col.id = 'coro-c' + i;
      col.style.setProperty('--c', PLACES[i].color);
      const who = el(doc, 'div', 'coro-who'); // فارغة حتى لحظة الكشف: لا اسم/صورة في DOM قبلها
      const bl = el(doc, 'div', 'coro-bl', fmt(i + 1)); bl.style.height = PLACES[i].h + '%';
      col.append(who, bl); pod.append(col);
    });
  }
  function reset() {
    hero.classList.remove('on'); hero.replaceChildren();
    stage.className = 'coro'; cd.textContent = ''; cd.className = 'coro-cd';
    buildPodium();
    title.textContent = cat().title + (demo ? ' — بروفة وهمية' : '');
    goBtn.textContent = 'ابدأ المراسم'; playing = false;
  }
  function select(i) {
    run++; catIdx = i; buzzStop();
    tabBtns.forEach((b, k) => {
      b.className = 'a-btn' + (k === i ? ' gold' : '');
      b.setAttribute('aria-selected', k === i ? 'true' : 'false');
    });
    reset();
  }

  const wait = (ms, id) => new Promise((ok, no) => setTimeout(() => (id === run ? ok() : no('stop')), reduced ? Math.min(ms, 60) : ms));
  function tone(f, d, type = 'triangle', at = 0, vol = 0.12) {
    if (mute || !ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  }
  const roll = (s) => { for (let t = 0; t < s; t += 0.09) tone(90, 0.08, 'square', t, 0.02 + 0.08 * t / s); };
  // اهتزاز هاتف حقيقي مع صوت كل كشف، متدرج: الثالث قصير، الثاني نبضتان، الأول أقوى.
  // يحترم كتم الصوت وreduced motion؛ التخطي/الكتم/تبديل الفئة يوقف أي اهتزاز جارٍ.
  const BUZZ = [[120, 60, 120, 60, 220], [70, 40, 70], [50]];
  function buzz(i) {
    if (mute || reduced) return;
    try { navigator.vibrate?.(BUZZ[i]); } catch { /* جهاز بلا اهتزاز */ }
  }
  function buzzStop() { try { navigator.vibrate?.(0); } catch { /* تجاهل */ } }

  // قصاصات هادئة قليلة تنساب ببطء (بلا دوّار يثير الغثيان)
  const x = fx.getContext('2d'); let P = [], drawing = false;
  function burst(px, py, n) {
    if (reduced) return;
    fx.width = fx.clientWidth; fx.height = fx.clientHeight;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, s = 1 + Math.random() * 4;
      P.push({ x: px * fx.width, y: py * fx.height, a: Math.cos(a) * s, b: Math.sin(a) * s - 2.4,
        l: 110, c: ['#f6c945', '#fff', '#3b72ff', '#ffe9a8'][i % 4] });
    }
    if (!drawing) { drawing = true; draw(); }
  }
  function draw() {
    x.clearRect(0, 0, fx.width, fx.height);
    P = P.filter((p) => --p.l > 0);
    for (const p of P) {
      p.b += 0.07; p.a *= 0.985; p.b *= 0.985; p.x += p.a; p.y += p.b;
      x.fillStyle = p.c; x.globalAlpha = Math.min(1, p.l / 40);
      x.fillRect(p.x, p.y, 6, 4);
    }
    if (P.length) requestAnimationFrame(draw); else drawing = false;
  }

  async function reveal(i, id) {
    const w = winners()[i], place = PLACES[i], pct = pctOf(w);
    title.textContent = i ? place.label : 'ومن هو البطل؟';
    stage.className = 'coro ' + (i ? 'lock' : 'dark');
    roll(i ? 1.1 : 2.4); await wait(i ? 1100 : 2400, id);
    stage.className = 'coro lock';
    hero.style.setProperty('--c', place.color);
    hero.replaceChildren(
      el(doc, 'div', 'coro-place', place.label),
      photoBox(doc, w, 'coro-photo'),
      el(doc, 'div', 'coro-name', w.name),
      el(doc, 'div', 'coro-unit', [w.rankLabel, w.unit].filter(Boolean).join(' — ')),
    );
    const pctEl = el(doc, 'div', 'coro-pct', '0.0%'); pctEl.dir = 'ltr';
    const votesEl = el(doc, 'div', 'coro-votes', '0 صوت');
    const track = el(doc, 'div', 'coro-track'); track.setAttribute('aria-hidden', 'true');
    const fill = el(doc, 'i', 'coro-fill'); track.append(fill);
    const scale = el(doc, 'div', 'coro-scale');
    const s0 = el(doc, 'span', '', '0%'); s0.dir = 'ltr';
    const s1 = el(doc, 'span', '', '100%'); s1.dir = 'ltr';
    scale.append(s0, s1);
    hero.append(pctEl, votesEl, track, scale);
    hero.classList.add('on');
    buzz(i);
    [523, 659, 784].forEach((f, k) => tone(f, 0.6, 'triangle', k * 0.12));
    burst(0.5, 0.38, i ? 40 : 120);
    if (!i) {
      [784, 988, 1175, 1568].forEach((f, k) => tone(f, 1.3, 'triangle', 0.4 + k * 0.18, 0.09));
      title.textContent = 'بطل الفئة';
    }
    const steps = reduced ? 1 : 30;
    for (let k = 1; k <= steps; k++) {
      await wait(45, id);
      pctEl.textContent = fmt(pct * k / steps, 1) + '%';
      votesEl.textContent = fmt(Math.round(w.votes * k / steps)) + ' صوت';
      fill.style.width = (pct * k / steps) + '%';
      if (k % 3 === 0) tone(1200, 0.03, 'sine', 0, 0.03);
    }
    if (!i && !reduced) for (let k = 0; k < 4; k++) { await wait(500, id); burst(0.2 + Math.random() * 0.6, 0.15 + Math.random() * 0.25, 50); }
    await wait(1600, id);
    hero.classList.remove('on');
    fillWho(i);
    const col = pod.querySelector('#coro-c' + i);
    if (col) col.classList.add('in');
    await wait(650, id);
  }

  function fillWho(i) {
    const col = pod.querySelector('#coro-c' + i);
    if (!col || col.dataset.filled) return;
    const w = winners()[i]; if (!w) return;
    col.dataset.filled = '1';
    col.querySelector('.coro-who').append(photoBox(doc, w, 'ph'),
      el(doc, 'span', 'nm', w.name), el(doc, 'span', 'pc', fmt(pctOf(w), 1) + '%'));
  }
  function finish() {
    run++; playing = false; buzzStop();
    hero.classList.remove('on'); stage.className = 'coro lock'; cd.textContent = '';
    [2, 1, 0].forEach(fillWho);
    pod.querySelectorAll('.coro-col').forEach((c) => c.classList.add('in'));
    const first = pod.querySelector('#coro-c0');
    if (first) first.classList.add('win');
    title.textContent = 'مبروك للفائزين — ' + cat().title;
    goBtn.textContent = 'إعادة المراسم';
    burst(0.5, 0.3, 110);
    if (onDone) onDone(catIdx);
  }
  async function start() {
    const id = ++run; reset(); playing = true; goBtn.textContent = 'تخطَّ';
    stage.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    try {
      for (let k = 3; k; k--) {
        cd.textContent = fmt(k); cd.className = 'coro-cd pop'; tone(330, 0.3);
        await wait(850, id); cd.className = 'coro-cd'; void cd.offsetWidth;
      }
      cd.textContent = '';
      for (const i of [2, 1, 0]) if (winners()[i]) await reveal(i, id);
      finish();
    } catch { /* تخطي/تبديل فئة */ }
  }
  goBtn.addEventListener('click', () => {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    if (playing) finish(); else start();
  });
  sndBtn.addEventListener('click', () => {
    mute = !mute;
    if (mute) buzzStop();
    sndBtn.textContent = mute ? 'الصوت: متوقف' : 'الصوت: يعمل';
    sndBtn.setAttribute('aria-pressed', mute ? 'true' : 'false');
  });
  reset();
  return { select, finish, start, destroy: () => { run++; } };
}

// جلب النتائج بعد موعد الكشف فقط؛ قبله لا يُطلب الملف أصلاً.
export async function loadResults({ revealAt, now = Date.now(), url = 'results.json', fetchFn = fetch } = {}) {
  if (!revealAt || now < revealAt) return null;
  const r = await fetchFn(url, { cache: 'no-store' });
  if (!r.ok) return null;
  const data = await r.json();
  if (!data || !Array.isArray(data.categories)) return null;
  return data;
}
