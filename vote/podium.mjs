// podium.mjs — رسم منصة التتويج في DOM بأمان: textContent فقط، بلا innerHTML
// لأسماء المرشحين (حقن HTML مستحيل من البيانات). تجريبي، بلا شبكة.
import { podiumSlots } from './vote-states.mjs';

const RANK_AR = { 1: 'المركز الأول', 2: 'المركز الثاني', 3: 'المركز الثالث' };
const MEDAL = { 1: '🏆', 2: '🥈', 3: '🥉' };
const arNum = (n) => Number(n).toLocaleString('ar-EG');

/**
 * يرسم المنصة داخل root. المراكز غير المكشوفة تظهر كخانة غامضة «؟»
 * (لا اسم ولا أعداد تتسرب قبل كشفها في المراسم).
 * @returns {string} نص إعلان لقارئ الشاشة (aria-live) عن آخر مركز مكشوف.
 */
export function renderPodium(root, rankResult, { revealedRanks = [], demo = false } = {}) {
  const doc = root.ownerDocument;
  root.replaceChildren();
  root.classList.add('podium');

  if (!rankResult || !rankResult.hasVotes) {
    const p = doc.createElement('p');
    p.className = 'podium-empty';
    p.textContent = 'لا أصوات مسجلة — لا فائز ولا منصة.';
    root.append(p);
    return 'لا أصوات مسجلة، لا فائز.';
  }

  const revealed = new Set(revealedRanks);
  let announcement = '';
  for (const slot of podiumSlots(rankResult)) {
    const box = doc.createElement('div');
    box.className = `podium-slot rank-${slot.rank}`;
    box.dataset.rank = String(slot.rank);
    const isRevealed = revealed.has(slot.rank);
    box.classList.toggle('is-revealed', isRevealed);
    box.classList.toggle('is-hidden-rank', !isRevealed);

    const medal = doc.createElement('span');
    medal.className = 'podium-medal';
    medal.setAttribute('aria-hidden', 'true');
    medal.textContent = isRevealed ? MEDAL[slot.rank] : '؟';
    box.append(medal);

    const label = doc.createElement('span');
    label.className = 'podium-rank-label';
    label.textContent = RANK_AR[slot.rank] + (slot.entries.length > 1 ? ' (تعادل)' : '');
    box.append(label);

    if (isRevealed) {
      for (const e of slot.entries) {
        const name = doc.createElement('b');
        name.className = 'podium-name';
        name.textContent = e.name + (demo ? ' (وهمي)' : '');
        const meta = doc.createElement('span');
        meta.className = 'podium-meta';
        meta.textContent = [e.rankLabel, e.teamAr].filter(Boolean).join(' · ');
        const votes = doc.createElement('span');
        votes.className = 'podium-votes';
        votes.textContent = `${arNum(e.votes)} صوت · ${arNum(e.pct)}٪`;
        box.append(name, meta, votes);
        announcement = `${RANK_AR[slot.rank]}: ${e.name}، ${arNum(e.votes)} صوت.`;
      }
      if (slot.entries.length > 1) {
        announcement = `${RANK_AR[slot.rank]} تعادل بين ${slot.entries.map((e) => e.name).join(' و')}، ${arNum(slot.entries[0].votes)} صوت لكل منهم.`;
      }
    } else {
      const wait = doc.createElement('span');
      wait.className = 'podium-wait';
      wait.textContent = 'يُكشف في المراسم…';
      box.append(wait);
    }
    root.append(box);
  }
  return announcement;
}

/** جدول النتيجة الكاملة بعد اكتمال المراسم (كل المرشحين، لا أول ثلاثة فقط). */
export function renderFullResults(root, rankResult, { demo = false } = {}) {
  const doc = root.ownerDocument;
  root.replaceChildren();
  const table = doc.createElement('table');
  table.className = 'results-table';
  const head = doc.createElement('tr');
  for (const h of ['المركز', 'المرشح', 'الأصوات', 'النسبة']) {
    const th = doc.createElement('th');
    th.scope = 'col';
    th.textContent = h;
    head.append(th);
  }
  table.append(head);
  for (const e of rankResult?.ranked ?? []) {
    const tr = doc.createElement('tr');
    if (e.rank <= 3 && rankResult.hasVotes) tr.className = 'is-podium-row';
    const cells = [
      arNum(e.rank) + (e.tied ? ' (تعادل)' : ''),
      e.name + (demo ? ' (وهمي)' : ''),
      arNum(e.votes),
      `${arNum(e.pct)}٪`,
    ];
    for (const c of cells) {
      const td = doc.createElement('td');
      td.textContent = c;
      tr.append(td);
    }
    table.append(tr);
  }
  root.append(table);
  return table;
}
