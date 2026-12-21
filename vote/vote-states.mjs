// vote-states.mjs — آلة حالات التصويت + منطق مراسم المنصة (نقي، بلا DOM وبلا شبكة).
// تجريبي فقط: لا Firebase، لا إنتاج، لا بيانات حقيقية. يُستورد في المتصفح وNode معاً.
//
// دورة الحياة (حدود دقيقة، نصف مفتوحة):
//   now < startAt                → before           (لم يبدأ)
//   startAt <= now < endAt       → open | voted     (مفتوح / صوّتَ ومقفل)
//   endAt   <= now < revealAt    → closed           (أُغلق، بانتظار الإعلان)
//   revealAt <= now, نتائج جاهزة → results          (مراسم منصة ثم نتيجة)
//   revealAt <= now, لا نتائج    → awaiting-results (لا منصة وهمية أبداً)
// حالات عابرة فوق "open" فقط: inapp (متصفح داخل تطبيق) / busy / error.
// جدول زمني فاسد أو غير مرتب → error بسبب invalid-schedule، لا تخمين.

export const VOTE_STATES = Object.freeze([
  'before', 'open', 'voted', 'closed', 'awaiting-results', 'results',
  'inapp', 'busy', 'error',
]);

const OVERLAYS = new Set(['inapp', 'busy', 'error']);

const LABELS_AR = Object.freeze({
  before: 'لم يبدأ التصويت بعد',
  open: 'التصويت مفتوح',
  voted: 'سُجِّل صوتك — لا يمكن تغييره',
  closed: 'أُغلق التصويت — تُعلن النتيجة بعد انتهاء العدّاد',
  'awaiting-results': 'حان وقت الإعلان — النتيجة لم تُنشر بعد',
  results: 'أُعلنت النتيجة',
  inapp: 'افتح الرابط في متصفح الجهاز للتصويت',
  busy: 'ازدحام مؤقت — صوتك لم يُسجَّل بعد، أعد المحاولة',
  error: 'تعذّر التحقق من حالة التصويت — لم يُسجَّل أي صوت',
});

function toMs(v) {
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'string') return Date.parse(v);
  return typeof v === 'number' ? v : NaN;
}

/**
 * اشتقاق الحالة من الوقت والحالة المحلية فقط. لا يقرأ شبكة ولا تخزيناً.
 * @param {{now:number|Date|string, startAt:*, endAt:*, revealAt:*,
 *          hasVoted?:boolean, resultsReady?:boolean,
 *          overlay?:('inapp'|'busy'|'error'|null)}} input
 * @returns {{state:string, baseState:string, canVote:boolean, showResults:boolean,
 *            countdownTarget:(number|null), countdownLabelAr:string,
 *            labelAr:string, reason:(string|null)}}
 */
export function deriveVoteState(input = {}) {
  const now = toMs(input.now ?? Date.now());
  const startAt = toMs(input.startAt);
  const endAt = toMs(input.endAt);
  const revealAt = toMs(input.revealAt);
  const hasVoted = input.hasVoted === true;
  const resultsReady = input.resultsReady === true;
  const overlay = OVERLAYS.has(input.overlay) ? input.overlay : null;

  const scheduleOk = [now, startAt, endAt, revealAt].every(Number.isFinite)
    && startAt < endAt && endAt <= revealAt;
  if (!scheduleOk) {
    return {
      state: 'error', baseState: 'error', canVote: false, showResults: false,
      countdownTarget: null, countdownLabelAr: '', labelAr: LABELS_AR.error,
      reason: 'invalid-schedule',
    };
  }

  let baseState;
  let countdownTarget = null;
  let countdownLabelAr = '';
  if (now < startAt) {
    baseState = 'before'; countdownTarget = startAt; countdownLabelAr = 'يبدأ التصويت بعد';
  } else if (now < endAt) {
    baseState = hasVoted ? 'voted' : 'open';
    countdownTarget = endAt; countdownLabelAr = 'متبقٍ على إغلاق التصويت';
  } else if (now < revealAt) {
    baseState = 'closed'; countdownTarget = revealAt; countdownLabelAr = 'تُعلن النتيجة بعد';
  } else if (resultsReady) {
    baseState = 'results'; countdownLabelAr = 'أُعلنت النتيجة';
  } else {
    // وقت الإعلان مرّ والفرز غير منشور: حالة صادقة، لا أصفار ولا منصة مختلقة.
    baseState = 'awaiting-results'; countdownLabelAr = 'بانتظار نشر النتيجة';
  }

  // الحالات العابرة تخص محاولة التصويت فقط: لا تحجب نتيجة معلنة،
  // ولا تظهر لمن صوّت أصلاً (لا حاجة لمفتاح مرور ثانية)، ولا قبل البدء/بعد الإغلاق.
  const overlayApplies = overlay !== null && baseState === 'open';
  const state = overlayApplies ? overlay : baseState;

  return {
    state,
    baseState,
    canVote: state === 'open',
    showResults: baseState === 'results',
    countdownTarget,
    countdownLabelAr,
    labelAr: LABELS_AR[state],
    reason: overlayApplies ? overlay : null,
  };
}

/** عدّاد تنازلي: يقصّ السالب إلى صفر، ولا يعرض قيماً سالبة أبداً. */
export function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor((Number.isFinite(ms) ? ms : 0) / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return {
    days, hours, minutes, seconds,
    text: `${pad(days)}:${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
    textAr: `${days} يوم و${hours} ساعة و${minutes} دقيقة و${seconds} ثانية`,
  };
}

/**
 * ترتيب النتائج بترتيب تنافسي (1,1,3): المتعادلون بنفس المركز،
 * ولا كسر تعادل صامت — ترتيب العرض داخل التعادل أبجدي بالمعرّف للثبات فقط ويُوسم tied.
 * يرمي TypeError عند بيانات فاسدة بدل عرض نتيجة خاطئة.
 */
export function rankResults(entries) {
  if (!Array.isArray(entries)) throw new TypeError('entries must be an array');
  const seen = new Set();
  const clean = entries.map((e) => {
    if (!e || typeof e.cid !== 'string' || !e.cid) throw new TypeError('entry.cid required');
    if (seen.has(e.cid)) throw new TypeError(`duplicate cid: ${e.cid}`);
    seen.add(e.cid);
    if (typeof e.name !== 'string' || !e.name.trim()) throw new TypeError(`entry.name required: ${e.cid}`);
    if (!Number.isInteger(e.votes) || e.votes < 0) throw new TypeError(`entry.votes must be a non-negative integer: ${e.cid}`);
    return { ...e, name: e.name.trim() };
  });
  const totalVotes = clean.reduce((s, e) => s + e.votes, 0);
  const sorted = [...clean].sort((a, b) => (b.votes - a.votes) || a.cid.localeCompare(b.cid));
  let prevVotes = null;
  let prevRank = 0;
  const ranked = sorted.map((e, i) => {
    const rank = e.votes === prevVotes ? prevRank : i + 1;
    prevVotes = e.votes; prevRank = rank;
    return {
      ...e,
      rank,
      share: totalVotes ? e.votes / totalVotes : 0,
      pct: totalVotes ? Math.round((e.votes / totalVotes) * 1000) / 10 : 0,
      tied: sorted.some((o) => o.cid !== e.cid && o.votes === e.votes),
    };
  });
  return { totalVotes, ranked, hasVotes: totalVotes > 0 };
}

/**
 * خانات المنصة بترتيب العرض البصري: الثاني، الأول (الأوسط الأعلى)، الثالث.
 * كل خانة مجموعة مرشحين بنفس المركز (التعادل يوسّع المنصة ولا يُقصي أحداً).
 * صفر أصوات → لا منصة إطلاقاً.
 */
export function podiumSlots(rankResult) {
  if (!rankResult || !rankResult.hasVotes) return [];
  return [2, 1, 3]
    .map((rank) => ({ rank, entries: rankResult.ranked.filter((e) => e.rank === rank) }))
    .filter((slot) => slot.entries.length > 0);
}

/** خطوات المراسم: كشف الثالث ثم الثاني ثم الأول (الموجود منها فقط)، ثم الاكتمال. */
export function ceremonySteps(rankResult) {
  if (!rankResult || !rankResult.hasVotes) return [{ type: 'empty' }];
  const ranksPresent = [...new Set(rankResult.ranked.map((e) => e.rank))]
    .filter((r) => r <= 3)
    .sort((a, b) => b - a); // 3 ← 2 ← 1
  return [...ranksPresent.map((rank) => ({ type: 'reveal', rank })), { type: 'done' }];
}

/**
 * آلة مراسم المنصة. المؤقّتات قابلة للحقن للاختبار؛ تقليل الحركة يكشف الكل فوراً.
 * onStep(state) يُستدعى بعد كل انتقال، وstate لقطة غير قابلة للتعديل من الخارج.
 */
export function createCeremony({
  rankResult,
  reducedMotion = false,
  stepMs = 1600,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout,
  onStep = () => {},
} = {}) {
  const steps = ceremonySteps(rankResult);
  const isEmpty = steps[0].type === 'empty';
  let phase = isEmpty ? 'empty' : 'idle'; // idle | revealing | done | empty
  let stepIndex = -1;
  let revealed = [];
  let timer = null;

  const snapshot = () => Object.freeze({
    phase,
    revealedRanks: Object.freeze([...revealed]),
    currentRank: stepIndex >= 0 && steps[stepIndex]?.type === 'reveal' ? steps[stepIndex].rank : null,
    stepIndex,
    totalSteps: steps.length,
  });
  const emit = () => onStep(snapshot());
  const clearTimer = () => { if (timer !== null) { clearTimeoutFn(timer); timer = null; } };

  function advance() {
    clearTimer();
    if (phase === 'done' || phase === 'empty') return snapshot();
    stepIndex += 1;
    const step = steps[stepIndex];
    if (!step || step.type === 'done') {
      phase = 'done';
      revealed = steps.filter((s) => s.type === 'reveal').map((s) => s.rank);
    } else {
      phase = 'revealing';
      if (!revealed.includes(step.rank)) revealed.push(step.rank);
      if (!reducedMotion && stepMs > 0) timer = setTimeoutFn(advance, stepMs);
    }
    emit();
    return snapshot();
  }

  function skip() {
      clearTimer();
      if (phase === 'empty') { emit(); return snapshot(); }
      stepIndex = steps.length - 1;
      phase = 'done';
      revealed = steps.filter((s) => s.type === 'reveal').map((s) => s.rank);
      emit();
      return snapshot();
  }
  function start() {
    if (phase === 'empty') { emit(); return snapshot(); }
    if (phase !== 'idle') return snapshot();
    if (reducedMotion) return skip();
    return advance();
  }
  function replay() {
    clearTimer();
    if (phase === 'empty') { emit(); return snapshot(); }
    phase = 'idle'; stepIndex = -1; revealed = [];
    emit();
    return start();
  }
  return Object.freeze({
    getState: snapshot, start, next: advance, skip, replay, destroy: clearTimer,
  });
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
