// announce.js — دمج مكونات vote-announce-2026-12-21 في صفحة vote التجريبية:
// جائزة السيارة (prize) + حالات/مراسم المنصة (states) + بطاقات Canvas (cards)
// + قوالب ديسكورد (discord). إضافي فقط: لا يمس منطق التصويت القائم ولا يغيّر
// أي قيمة مسجلة. كل بيانات النتيجة هنا وهمية موسومة؛ لا نتيجة حقيقية تُعرض.
import { deriveVoteState, rankResults, createCeremony } from './vote-states.mjs';
import { createCoronation, loadResults } from './coronation.js?v=coro2';

const $ = (s) => document.querySelector(s);
const arNum = (n) => Number(n).toLocaleString('ar-EG');
const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===== حالة التصويت الحالية من آلة الحالات (عرض فقط، لا تعطيل ولا تغيير منطق) ===== */
const END_AT = Date.parse('2026-12-28T23:59:59+01:00'); // نفس موعد العدّاد القائم
let localVotes = {};
try { localVotes = JSON.parse(localStorage.getItem('glVoteExact') || '{}').votes || {}; } catch { localVotes = {}; }
const votedCount = Object.keys(localVotes).length;
const derived = deriveVoteState({
  now: Date.now(),
  startAt: 0, // الصفحة منشورة ومفتوحة أصلاً؛ العرض يعتمد موعد الإغلاق المعلن فقط
  endAt: END_AT,
  revealAt: END_AT + 7 * 864e5,
  hasVoted: votedCount >= 3,
  resultsReady: false, // لا فرز منشور في التجريبي — «بانتظار النتيجة» لا منصة مختلقة
});
const stateBadge = $('#voteStateBadge');
if (stateBadge) {
  stateBadge.textContent = 'حالة التصويت: ' + derived.labelAr;
  stateBadge.className = 'badge' + (derived.state === 'open' || derived.state === 'voted' ? ' ok' : ' warn');
}

/* ===== جائزة السيارة — يملؤها المالك بالقيم الفعلية؛ null = «بانتظار» بلا أرقام مخترعة ===== */
const PRIZE = {
  carName: 'ALBRECHT REPTILE ROADSTER', // اسم السيارة كما في اللعبة (لقطة المالك)
  imageUrl: 'prize-car-cut.webp', // سيارة المالك مقصوصة الخلفية شفافة بلا قص أجزاء
  subtitle: 'صوّت لأفضل رتبة إشراف تعاملاً، والفائز يحصل على هذه السيارة داخل اللعبة.',
  note: 'المواصفات كما هي داخل اللعبة من لقطة المالك، دون أي تعديل أو مبالغة. طول الشريط نسبي لأعلى قيمة معروضة (الفرامل 822) للعرض فقط، لأن المواصفات بمقاييس مختلفة.',
  specs: [
    { label: 'السرعة القصوى', value: 282, unit: '', percent: null },
    { label: 'العزم', value: 325, unit: '', percent: null },
    { label: 'معدل التسارع', value: 608, unit: '', percent: null },
    { label: 'الثبات والتحكم', value: 699, unit: '', percent: null },
    { label: 'الفرامل', value: 822, unit: '', percent: null },
    { label: 'استهلاك الوقود', value: 10, unit: '', percent: null },
  ],
};
if (PRIZE.carName) $('#carName').textContent = PRIZE.carName;
if (PRIZE.subtitle) $('#prizeSub').textContent = PRIZE.subtitle;
if (PRIZE.note) $('#prizeNote').textContent = PRIZE.note;
if (PRIZE.imageUrl) {
  const img = $('#carPhoto');
  img.src = PRIZE.imageUrl;
  img.alt = PRIZE.carName ? 'صورة سيارة الجائزة: ' + PRIZE.carName : 'صورة سيارة الجائزة';
  img.onload = () => $('#prizeStage').classList.add('has-photo');
  // فشل التحميل يبقي الرسم التخطيطي الموسوم — لا صورة بديلة مزيفة
}
const specsBox = $('#specs');
for (const s of PRIZE.specs) {
  const ready = s.value != null;
  const pct = ready ? Math.max(2, Math.min(100, Math.round(s.value / 822 * 100))) : 0; // نسبي لأعلى قيمة معروضة
  const row = document.createElement('div');
  const head = document.createElement('div'); head.className = 'spec-head';
  const lab = document.createElement('span'); lab.className = 'spec-label'; lab.textContent = s.label;
  const val = document.createElement('span');
  val.className = 'spec-value' + (ready ? '' : ' pending');
  val.textContent = ready ? `${s.value} ${s.unit}` : 'بانتظار المواصفات';
  head.append(lab, val);
  const bar = document.createElement('div');
  bar.className = 'spec-bar' + (ready ? '' : ' pending');
  bar.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('i'); fill.dataset.pct = String(pct);
  bar.append(fill); row.append(head, bar); specsBox.append(row);
}
const fillBar = (el) => { el.style.width = el.dataset.pct + '%'; };
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { fillBar(e.target); io.unobserve(e.target); }
  }), { threshold: .4 });
  specsBox.querySelectorAll('.spec-bar>i').forEach((el,ix) => { el.style.transitionDelay = (ix*120)+'ms'; io.observe(el); });
} else specsBox.querySelectorAll('.spec-bar>i').forEach(fillBar);

/* ===== مراسم التتويج لكل فئة — وهمي موسوم في البروفة، وحقيقي بعد الكشف فقط ===== */
const DEMO_CATS = [
  { title: 'أفضل رتبة إشراف من حيث التعامل', total: 1194, winners: [
    { name: 'مرشح وهمي ١', rankLabel: 'CMA', unit: 'الفرقة الاستخبارتية', photo: '../assets/supervision/model-22c.webp', votes: 412 },
    { name: 'مرشح وهمي ٢', rankLabel: 'H.SOF', unit: 'القوات الخاصة', photo: '../assets/supervision/model-17c.webp', votes: 305 },
    { name: 'مرشح وهمي ٣', rankLabel: 'H.SWAT', unit: 'التدخل السريع', photo: '../assets/supervision/model-16c.webp', votes: 187 } ] },
  { title: 'أفضل قائد فرقة', total: 986, winners: [
    { name: 'مرشح وهمي ٤', rankLabel: 'H.FBI', unit: 'الفرقة الاستخبارتية', photo: '../assets/supervision/model-12c.webp', votes: 358 },
    { name: 'مرشح وهمي ٥', rankLabel: 'H.FTO', unit: 'التدريب الميداني', photo: '../assets/supervision/model-20c.webp', votes: 291 },
    { name: 'مرشح وهمي ٦', rankLabel: 'H.PPU', unit: 'حاملين الشارة', photo: '../assets/supervision/model-03c.webp', votes: 164 } ] },
  { title: 'أفضل نائب', total: 874, winners: [
    { name: 'مرشح وهمي ٧', rankLabel: 'L.CMA', unit: 'الفرقة الاستخبارتية', photo: '../assets/supervision/model-21c.webp', votes: 322 },
    { name: 'مرشح وهمي ٨', rankLabel: 'L.FBI', unit: 'الفرقة الاستخبارتية', photo: '../assets/supervision/model-08c.webp', votes: 256 },
    { name: 'مرشح وهمي ٩', rankLabel: 'L.SWAT', unit: 'التدخل السريع', photo: '../assets/supervision/model-17c.webp', votes: 149 } ] },
];
const REVEAL_AT = Date.parse('2026-12-29T21:00:00+01:00'); // نفس vote-config.json
const rehearsal = params.get('rehearsal') === '1' || params.get('ceremony') === 'demo';
let coro = null;
async function initCoronation() {
  const box = $('#coronationBox');
  if (rehearsal) {
    $('#ceremonyNote').textContent = 'بروفة مراسم بمرشحين وأصوات وهميين موسومين وصور شخصيات إشرافية للمعاينة فقط. النتيجة الحقيقية تُجلب وتُعلن بعد موعد الكشف — لا أسماء فائزين في كود الصفحة قبلها.';
    coro = createCoronation(box, { data: { categories: DEMO_CATS }, demo: true, reduced,
      onDone: () => { const b = $('#btnWinnerCard'); if (b) b.disabled = false; } });
    if (params.get('ceremony') === 'done') coro?.finish();
    return;
  }
  const real = await loadResults({ revealAt: REVEAL_AT }).catch(() => null);
  if (real) {
    $('#ceremonyNote').textContent = 'أُعلنت النتيجة. اختر الفئة وابدأ مراسمها.';
    coro = createCoronation(box, { data: real, demo: false, reduced,
      onDone: () => { const b = $('#btnWinnerCard'); if (b) b.disabled = false; } });
  } else {
    $('#ceremonyNote').textContent = 'المراسم تُفتح بعد إغلاق التصويت وموعد إعلان النتيجة. لا نتائج قبلها.';
    box.replaceChildren();
    const p = document.createElement('p'); p.className = 'a-note';
    p.textContent = 'بانتظار إعلان النتيجة — مراسم كل فئة تُكشف هنا ٣ ثم ٢ ثم ١.';
    box.append(p);
  }
}
if (rehearsal) {
  document.querySelectorAll('.demo-banner').forEach(e => e.hidden = false);
  const dc = $('#discord'); if (dc) dc.hidden = false;
}
if (!rehearsal) {
  document.querySelectorAll('.demo-banner').forEach(e => e.remove());
  const dc = $('#discord'); if (dc) dc.remove();
  const wb = $('#btnWinnerCard'); if (wb) wb.remove();
  const og = $('#btnOgCard'); if (og) og.remove();
}
initCoronation();
addEventListener('pagehide', () => coro?.destroy());

/* ===== بطاقات Canvas: صوّتتُ / دعوة OG / الفائز (تجريبي موسوم) ===== */
const CATS_AR = ['أفضل رتبة إشراف تعاملاً', 'أفضل قائد فرقة', 'أفضل نائب'];
const preview = $('#cardPreview');
const cardStatus = $('#cardStatus');
let currentCard = null; // {canvas, filename}
async function showCard(kind) {
  const api = window.GlendaleVoteCards;
  if (!api) { cardStatus.textContent = 'تعذّر تحميل وحدة البطاقات.'; return null; }
  cardStatus.textContent = 'جارٍ رسم البطاقة…';
  const base = { category: CATS_AR[0], logo: '../assets/logo/glendale-naf-logo-512.webp', demo: rehearsal, urlLabel: 'Police Glendale NAF' };
  let canvas, filename;
  if (kind === 'winner') {
    const w = DEMO_CATS[0].winners[0];
    canvas = await api.renderWinnerCard({ ...base, name: w.name + ' (وهمي)', rank: w.rankLabel, teamAr: w.unit, votes: w.votes, percent: w.votes / DEMO_CATS[0].total * 100, totalVotes: DEMO_CATS[0].total }, preview);
    filename = 'glendale-winner.png';
  } else if (kind === 'og') {
    canvas = await api.renderOgCard(base, preview);
    filename = 'glendale-vote-og.png';
  } else {
    const firstIdx = Object.keys(localVotes).sort()[0];
    const data = { ...base };
    if (firstIdx !== undefined) { data.name = localVotes[firstIdx]; data.category = CATS_AR[+firstIdx] || CATS_AR[0]; }
    canvas = await api.renderVotedCard(data, preview);
    filename = 'glendale-voted.png';
  }
  preview.classList.toggle('wide', kind === 'og');
  preview.hidden = false;
  currentCard = { canvas, filename };
  $('#btnShareCard').disabled = false;
  cardStatus.textContent = firstIdxNote(kind);
  return currentCard;
}
function firstIdxNote(kind) {
  if (kind === 'winner') return rehearsal ? 'بطاقة فائز بروفة ببيانات وهمية موسومة.' : 'بطاقة الفائز.';
  if (kind === 'og') return 'بطاقة دعوة للمشاركة (1200×630).';
  return votedCount ? 'بطاقتك من اختيارك المحفوظ على هذا الجهاز.'
    : 'بطاقة عامة — صوّت أولاً لتظهر بطاقتك باسم اختيارك.';
}
$('#btnVotedCard').addEventListener('click', () => showCard('voted'));
$('#btnOgCard')?.addEventListener('click', () => showCard('og'));
$('#btnWinnerCard')?.addEventListener('click', async () => {
  await showCard('winner');
  $('#shareCard').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
});
$('#btnShareCard').addEventListener('click', async () => {
  if (!currentCard) await showCard('voted');
  if (!currentCard) return;
  try {
    const r = await window.GlendaleVoteCards.shareCard(currentCard.canvas, currentCard.filename, 'جوائز Police Glendale 2026');
    cardStatus.textContent = r === 'shared' ? 'تمت المشاركة.' : 'نُزّلت البطاقة على جهازك.';
  } catch { cardStatus.textContent = 'أُلغيت المشاركة أو تعذّرت.'; }
});
showCard(params.get('card') === 'og' ? 'og' : params.get('card') === 'winner' ? 'winner' : 'voted');

/* ===== قوالب ديسكورد: نسخ بضغطة (عناصر نائبة تُستبدل قبل النشر) ===== */
const discordStatus = $('#discordStatus');
document.querySelectorAll('[data-discord]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    try {
      const r = await fetch('discord/' + btn.dataset.discord);
      if (!r.ok) throw new Error(String(r.status));
      await navigator.clipboard.writeText(await r.text());
      discordStatus.textContent = 'نُسخ القالب — استبدل كل {{...}} قبل النشر، ولا تنشر رابط التجريبي في إعلان حقيقي.';
    } catch { discordStatus.textContent = 'تعذّر النسخ من هذا المتصفح — افتح ملف القالب من مجلد discord وانسخه يدوياً.'; }
  });
});
