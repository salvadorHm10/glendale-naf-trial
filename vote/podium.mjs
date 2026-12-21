// podium.mjs — منصة تتويج احترافية: كشاف، قاعدة معدنية لكل مركز، بطاقة فائز.
// رسم DOM آمن: textContent فقط، بلا innerHTML لأسماء المرشحين. تجريبي، بلا شبكة.
import { podiumSlots } from './vote-states.mjs';

const RANK_AR = { 1: 'المركز الأول', 2: 'المركز الثاني', 3: 'المركز الثالث' };
const RANK_NUM = { 1: '1', 2: '2', 3: '3' };
const arNum = (n) => Number(n).toLocaleString('ar-EG');
const SVG_NS = 'http://www.w3.org/2000/svg';

/** تاج ذهبي SVG للمركز الأول (بلا إيموجي). */
function crown(doc) {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 64 40');
  svg.setAttribute('class', 'podium-crown');
  svg.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M6 34 L2 12 L18 22 L32 6 L46 22 L62 12 L58 34 Z');
  path.setAttribute('fill', 'currentColor');
  const band = doc.createElementNS(SVG_NS, 'rect');
  band.setAttribute('x', '6'); band.setAttribute('y', '34');
  band.setAttribute('width', '52'); band.setAttribute('height', '4');
  band.setAttribute('rx', '2'); band.setAttribute('fill', 'currentColor');
  for (const cx of [2, 32, 62]) {
    const dot = doc.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', String(cx)); dot.setAttribute('cy', cx === 32 ? '4' : '10');
    dot.setAttribute('r', '3'); dot.setAttribute('fill', 'currentColor');
    svg.append(dot);
  }
  svg.append(path, band);
  return svg;
}

/** قرص ميدالية برقم المركز، أو «؟» قبل الكشف. */
function medallion(doc, rank, revealed) {
  const disc = doc.createElement('span');
  disc.className = 'podium-medallion';
  disc.setAttribute('aria-hidden', 'true');
  disc.textContent = revealed ? RANK_NUM[rank] : '؟';
  return disc;
}

/** صورة الفائز إن وُجدت، وإلا حرف أول داخل إطار ذهبي. */
function avatar(doc, entry, revealed) {
  const frame = doc.createElement('span');
  frame.className = 'podium-avatar';
  if (revealed && entry.photo) {
    const img = doc.createElement('img');
    img.src = entry.photo;
    img.alt = '';
    img.loading = 'lazy';
    img.onerror = () => { img.remove(); frame.classList.add('is-initial'); frame.textContent = (entry.name || '؟').trim().charAt(0); };
    frame.append(img);
  } else {
    frame.classList.add('is-initial');
    frame.textContent = revealed ? (entry.name || '؟').trim().charAt(0) : '؟';
  }
  frame.setAttribute('aria-hidden', 'true');
  return frame;
}

/**
 * يرسم المنصة داخل root: مسرح بكشاف، ثلاث قواعد معدنية (2-1-3 بصرياً)،
 * والمراكز غير المكشوفة غامضة «؟» بلا تسريب اسم أو أعداد.
 * @returns {string} نص إعلان لقارئ الشاشة عن آخر مركز مكشوف.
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
  const anyRevealed = revealed.size > 0;
  root.classList.toggle('has-reveal', anyRevealed);
  root.classList.toggle('is-complete', [1, 2, 3].every((r) => revealed.has(r) || !rankResult.ranked.some((e) => e.rank === r)));

  // طبقات المسرح: كشافان جانبيان + توهج أرضي (زخرفة فقط)
  for (const cls of ['podium-beam beam-start', 'podium-beam beam-end', 'podium-floor']) {
    const layer = doc.createElement('span');
    layer.className = cls;
    layer.setAttribute('aria-hidden', 'true');
    root.append(layer);
  }

  let announcement = '';
  for (const slot of podiumSlots(rankResult)) {
    const isRevealed = revealed.has(slot.rank);
    const box = doc.createElement('div');
    box.className = `podium-slot rank-${slot.rank}`;
    box.dataset.rank = String(slot.rank);
    box.classList.toggle('is-revealed', isRevealed);
    box.classList.toggle('is-hidden-rank', !isRevealed);

    const card = doc.createElement('div');
    card.className = 'podium-card';
    if (slot.rank === 1) card.append(crown(doc));
    card.append(medallion(doc, slot.rank, isRevealed));

    const label = doc.createElement('span');
    label.className = 'podium-rank-label';
    label.textContent = RANK_AR[slot.rank] + (slot.entries.length > 1 ? ' (تعادل)' : '');
    card.append(label);

    if (isRevealed) {
      for (const e of slot.entries) {
        card.append(avatar(doc, e, true));
        const name = doc.createElement('b');
        name.className = 'podium-name';
        name.textContent = e.name + (demo ? ' (وهمي)' : '');
        const meta = doc.createElement('span');
        meta.className = 'podium-meta';
        meta.textContent = [e.rankLabel, e.teamAr].filter(Boolean).join(' · ');
        const votes = doc.createElement('span');
        votes.className = 'podium-votes';
        votes.textContent = `${arNum(e.votes)} صوت · ${arNum(e.pct)}٪`;
        card.append(name, meta, votes);
        announcement = `${RANK_AR[slot.rank]}: ${e.name}، ${arNum(e.votes)} صوت.`;
      }
      if (slot.entries.length > 1) {
        announcement = `${RANK_AR[slot.rank]} تعادل بين ${slot.entries.map((e) => e.name).join(' و')}، ${arNum(slot.entries[0].votes)} صوت لكل منهم.`;
      }
    } else {
      card.append(avatar(doc, slot.entries[0] || {}, false));
      const wait = doc.createElement('span');
      wait.className = 'podium-wait';
      wait.textContent = 'يُكشف في المراسم…';
      card.append(wait);
    }

    // القاعدة المعدنية أسفل البطاقة برقم المركز الكبير
    const pedestal = doc.createElement('div');
    pedestal.className = 'podium-pedestal';
    pedestal.setAttribute('aria-hidden', 'true');
    const bigNum = doc.createElement('span');
    bigNum.className = 'podium-big-num';
    bigNum.textContent = RANK_NUM[slot.rank];
    pedestal.append(bigNum);

    box.append(card, pedestal);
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
