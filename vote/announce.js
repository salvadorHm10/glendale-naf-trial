// announce.js — دمج مكونات vote-announce-2026-12-21 في صفحة vote التجريبية:
// جائزة السيارة (prize) + حالات/مراسم المنصة (states) + بطاقات Canvas (cards)
// + قوالب ديسكورد (discord). إضافي فقط: لا يمس منطق التصويت القائم ولا يغيّر
// أي قيمة مسجلة. كل بيانات النتيجة هنا وهمية موسومة؛ لا نتيجة حقيقية تُعرض.
import { deriveVoteState, rankResults, createCeremony } from './vote-states.mjs';
import { renderPodium, renderFullResults } from './podium.mjs';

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
  carName: null,   // اسم السيارة كما في اللعبة
  imageUrl: null,  // صورة السيارة الفعلية؛ null يبقي الرسم التخطيطي الموسوم
  subtitle: null,
  note: null,
  specs: [
    { label: 'السرعة القصوى', value: null, unit: 'كم/س', percent: null },
    { label: 'التسارع', value: null, unit: 'ث', percent: null },
    { label: 'التحكم', value: null, unit: 'من 10', percent: null },
    { label: 'الفرامل', value: null, unit: 'من 10', percent: null },
    { label: 'المتانة', value: null, unit: 'من 10', percent: null },
    { label: 'عدد المقاعد', value: null, unit: '', percent: null },
  ],
};
if (params.get('prizeDemo') === '1') { // معاينة توضيحية موسومة فقط
  $('#prizeDemoBadge').hidden = false;
  PRIZE.carName = 'اسم السيارة (توضيحي)';
  [[240, 'كم/س', 82], [4.2, 'ث', 76], [8.5, 'من 10', 85], [8, 'من 10', 80], [7.5, 'من 10', 75], [4, '', 50]]
    .forEach((d, i) => { [PRIZE.specs[i].value, PRIZE.specs[i].unit, PRIZE.specs[i].percent] = d; });
}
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
  const ready = s.value != null && s.percent != null;
  const pct = ready ? Math.max(0, Math.min(100, Number(s.percent) || 0)) : 0;
  const row = document.createElement('div');
  const head = document.createElement('div'); head.className = 'spec-head';
  const lab = document.createElement('span'); lab.className = 'spec-label'; lab.textContent = s.label;
  const val = document.createElement('span');
  val.className = 'spec-value' + (ready ? '' : ' pending');
  val.textContent = ready ? `${s.value} ${s.unit}` : 'بانتظار المواصفات';
  head.append(lab, val);
  const bar = document.createElement('div');
  bar.className = 'spec-bar' + (ready ? '' : ' pending');
  bar.setAttribute('role', 'meter'); bar.setAttribute('aria-label', s.label);
  bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-valuenow', String(pct));
  const fill = document.createElement('i'); fill.dataset.pct = String(pct);
  bar.append(fill); row.append(head, bar); specsBox.append(row);
}
const fillBar = (el) => { el.style.width = el.dataset.pct + '%'; };
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { fillBar(e.target); io.unobserve(e.target); }
  }), { threshold: .4 });
  specsBox.querySelectorAll('.spec-bar>i').forEach((el) => io.observe(el));
} else specsBox.querySelectorAll('.spec-bar>i').forEach(fillBar);

/* ===== مراسم المنصة — بيانات وهمية موسومة للمعاينة فقط ===== */
const DEMO = [
  { cid: 'demo-01', name: 'مرشح وهمي ١', rankLabel: 'CMA', teamAr: 'الفرقة الاستخبارتية', votes: 412 },
  { cid: 'demo-02', name: 'مرشح وهمي ٢', rankLabel: 'H.SOF', teamAr: 'القوات الخاصة', votes: 305 },
  { cid: 'demo-03', name: 'مرشح وهمي ٣', rankLabel: 'H.SWAT', teamAr: 'التدخل السريع', votes: 187 },
  { cid: 'demo-04', name: 'مرشح وهمي ٤', rankLabel: 'H.FTO', teamAr: 'التدريب الميداني', votes: 140 },
  { cid: 'demo-05', name: 'مرشح وهمي ٥', rankLabel: 'H.PPU', teamAr: 'حاملين الشارة', votes: 96 },
  { cid: 'demo-06', name: 'مرشح وهمي ٦', rankLabel: 'MEDIA', teamAr: 'الاعلام', votes: 54 },
];
const ranked = rankResults(DEMO);
$('#ceremonyNote').textContent =
  `معاينة مراسم الإعلان بمرشحين وأصوات وهميين (المجموع الوهمي ${arNum(ranked.totalVotes)}). ` +
  'النتيجة الحقيقية تُعلن بعد إغلاق التصويت واكتمال الفرز — لا أعداد حية قبلها.';
function confetti() {
  const box = $('#confetti'); box.replaceChildren();
  const colors = ['#d4af37', '#2f6bff', '#c7d0e0', '#f2d67c'];
  for (let i = 0; i < 42; i++) {
    const p = document.createElement('i');
    p.style.left = `${(i * 97) % 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${(i % 12) * 90}ms`;
    box.append(p);
  }
  setTimeout(() => box.replaceChildren(), 4200);
}
const paint = (st) => {
  $('#ceremonyLive').textContent = renderPodium($('#podiumBox'), ranked, { revealedRanks: st.revealedRanks, demo: true });
  $('#btnCeremonyStart').disabled = st.phase !== 'idle';
  $('#btnCeremonyNext').disabled = st.phase !== 'revealing';
  $('#btnCeremonySkip').disabled = st.phase === 'done' || st.phase === 'empty';
  $('#btnWinnerCard').disabled = st.phase !== 'done';
  if (st.phase === 'done') {
    renderFullResults($('#fullResults'), ranked, { demo: true });
    $('#ceremonyLive').textContent = 'اكتمل الإعلان التجريبي. النتيجة الكاملة الوهمية معروضة أسفل المنصة.';
    if (!reduced) confetti();
  } else $('#fullResults').replaceChildren();
};
const ceremony = createCeremony({ rankResult: ranked, reducedMotion: reduced, stepMs: 1800, onStep: paint });
paint(ceremony.getState());
if (params.get('ceremony') === 'done') ceremony.skip(); // رابط مباشر للنتيجة النهائية للمعاينة
$('#btnCeremonyStart').addEventListener('click', () => ceremony.start());
$('#btnCeremonyNext').addEventListener('click', () => ceremony.next());
$('#btnCeremonySkip').addEventListener('click', () => ceremony.skip());
$('#btnCeremonyReplay').addEventListener('click', () => ceremony.replay());
addEventListener('pagehide', () => ceremony.destroy());

/* ===== بطاقات Canvas: صوّتتُ / دعوة OG / الفائز (تجريبي موسوم) ===== */
const CATS_AR = ['أفضل رتبة إشراف تعاملاً', 'أفضل قائد فرقة', 'أفضل نائب'];
const preview = $('#cardPreview');
const cardStatus = $('#cardStatus');
let currentCard = null; // {canvas, filename}
async function showCard(kind) {
  const api = window.GlendaleVoteCards;
  if (!api) { cardStatus.textContent = 'تعذّر تحميل وحدة البطاقات.'; return null; }
  cardStatus.textContent = 'جارٍ رسم البطاقة…';
  const base = { category: CATS_AR[0], logo: '../assets/logo/glendale-naf-logo-512.webp', demo: true, urlLabel: 'Police Glendale NAF' };
  let canvas, filename;
  if (kind === 'winner') {
    const w = ranked.ranked[0];
    canvas = await api.renderWinnerCard({ ...base, name: w.name + ' (وهمي)', rank: w.rankLabel, teamAr: w.teamAr, votes: w.votes, percent: w.pct, totalVotes: ranked.totalVotes }, preview);
    filename = 'glendale-winner-demo.png';
  } else if (kind === 'og') {
    canvas = await api.renderOgCard(base, preview);
    filename = 'glendale-vote-og-demo.png';
  } else {
    const firstIdx = Object.keys(localVotes).sort()[0];
    const data = { ...base };
    if (firstIdx !== undefined) { data.name = localVotes[firstIdx]; data.category = CATS_AR[+firstIdx] || CATS_AR[0]; }
    canvas = await api.renderVotedCard(data, preview);
    filename = 'glendale-voted-demo.png';
  }
  preview.classList.toggle('wide', kind === 'og');
  preview.hidden = false;
  currentCard = { canvas, filename };
  $('#btnShareCard').disabled = false;
  cardStatus.textContent = firstIdxNote(kind);
  return currentCard;
}
function firstIdxNote(kind) {
  if (kind === 'winner') return 'بطاقة فائز تجريبية ببيانات وهمية موسومة.';
  if (kind === 'og') return 'بطاقة دعوة OG تجريبية (1200×630).';
  return votedCount ? 'بطاقتك من اختيارك المحفوظ على هذا الجهاز (نسخة تجريبية موسومة).'
    : 'بطاقة عامة — صوّت أولاً لتظهر بطاقتك باسم اختيارك.';
}
$('#btnVotedCard').addEventListener('click', () => showCard('voted'));
$('#btnOgCard').addEventListener('click', () => showCard('og'));
$('#btnWinnerCard').addEventListener('click', async () => {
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
