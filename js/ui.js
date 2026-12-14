// 画面の組み立て：ステップの切り替え、操作パネル、予想と解説、ドラッグ
import { V, ST, app, resetST, startAnim, stopAnim } from './state.js';
import { STEPS } from './steps.js';
import { ACT, recPoint } from './actions.js';

const $ = id => document.getElementById(id);
const cv = $('cv');

/* ---------- 操作パネル ---------- */
function buildCtl() {
  const st = STEPS[app.step];
  let h = '';
  if (st.ctl) {
    h = '<div class="box"><h3>操作</h3>';
    for (const it of st.ctl) {
      if (it.t === 'seg') h += `<div class="item"><div class="lbl">${it.label}</div><div class="seg" role="group" aria-label="${it.label}">${it.opts.map(o => `<button data-k="${it.id}" data-v="${o[0]}" aria-pressed="${String(ST[it.id]) === String(o[0])}">${o[1]}</button>`).join('')}</div></div>`;
      if (it.t === 'chk') h += `<label class="chk item"><input type="checkbox" data-k="${it.id}" ${ST[it.id] ? 'checked' : ''}>${it.label}</label>`;
      if (it.t === 'range') h += `<div class="sl item"><label for="r_${it.id}"><span>${it.label}</span><output id="o_${it.id}">${it.fmt(ST[it.id])}</output></label><input type="range" id="r_${it.id}" data-k="${it.id}" min="${it.min}" max="${it.max}" step="${it.step}" value="${ST[it.id]}"><div class="ends"><span>${it.ends[0]}</span><span>${it.ends[1]}</span></div></div>`;
      if (it.t === 'btns') h += `<div class="btns item">${it.items.map(b => `<button class="btn${b.pri ? ' pri' : ''}" data-a="${b.id}">${b.label}</button>`).join('')}</div>`;
    }
    h += '</div>';
  }
  const box = $('ctl'); box.innerHTML = h;
  // 操作を変えたら光のアニメーションをやり直す。スライダーを動かしている間はすべての線を表示
  box.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.v; ST[b.dataset.k] = isNaN(+v) ? v : +v;
    b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    startAnim();
  }));
  box.querySelectorAll('input[type=checkbox]').forEach(e => e.addEventListener('change', () => { ST[e.dataset.k] = e.checked; startAnim(); }));
  box.querySelectorAll('input[type=range]').forEach(e => {
    e.addEventListener('input', () => {
      const k = e.dataset.k, it = st.ctl.find(x => x.id === k);
      ST[k] = +e.value; $('o_' + k).textContent = it.fmt(ST[k]);
      if (it.after) it.after();
      stopAnim();
    });
    e.addEventListener('change', startAnim);
  });
  box.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => ACT[b.dataset.a]()));
}

/* ---------- 予想と解説 ---------- */
const qOf = st => st.from ? STEPS.find(s => s.id === st.from) : st;
function buildQ() {
  const st = STEPS[app.step], q = qOf(st), { picked, revealed, pred } = app;
  if (!q.q) { $('qa').innerHTML = ''; return; }
  const locked = st.from && pred[st.from] != null;
  let h = `<h3>${st.ask ? '予想しよう（考えるだけのステップ）' : st.from ? 'さっきの予想を確かめよう' : '予想しよう'}</h3><p style="margin:0">${q.q}</p><div class="choices">`;
  q.ch.forEach((s, i) => {
    let cl = 'choice';
    if (revealed && i === q.ans) cl += ' right'; else if (revealed && i === picked) cl += ' wrong';
    const img = q.chImg ? q.chImg[i] : '';
    if (img) cl += ' img';
    h += `<button class="${cl}" data-i="${i}" aria-pressed="${i === picked}" ${revealed || locked ? 'disabled' : ''}>${img}<span>${revealed && i === q.ans ? '✓ ' : ''}${s}</span></button>`;
  });
  h += '</div>';
  if (locked) h += `<p class="mine">あなたの予想：<b>${q.ch[pred[st.from]]}</b></p>`;
  if (st.ask) h += picked === null ? '<p class="hint">予想を1つ選ぶと、次のステップに進めます。</p>' : '<p class="hint">選んだら「次のステップ」へ。実際に確かめます。理由も考えておこう。</p>';
  else if (!revealed) h += `<button class="btn" id="b_rev" ${picked === null ? 'disabled' : ''} style="width:100%;margin-top:6px">確かめたら → 解説を見る</button>${picked === null ? '<p class="hint">まず選択肢を1つ選ぼう</p>' : ''}`;
  else h += `<p class="exp">${st.exp}</p>`;
  if (st.formula && revealed) h += `<div class="formula">${st.formula}</div>`;
  if (st.sub && revealed) h += subBlock(st.sub);
  $('qa').innerHTML = h;
  $('qa').querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
    if (app.revealed || locked) return;
    app.picked = +b.dataset.i; if (st.ask) app.pred[st.id] = app.picked;
    buildQ(); updNav();
  }));
  if ($('b_rev')) $('b_rev').addEventListener('click', () => { app.revealed = true; buildQ(); });
  // 2問目
  $('qa').querySelectorAll('.choice2').forEach(b => b.addEventListener('click', () => {
    if (app.sub.revealed) return; app.sub.picked = +b.dataset.i; buildQ();
  }));
  if ($('b_rev2')) $('b_rev2').addEventListener('click', () => { app.sub.revealed = true; startAnim(); buildQ(); });
}
// 1問目の解説のあとに続く2問目（steps.js の sub）
function subBlock(q) {
  const { picked, revealed } = app.sub;
  let h = `<div class="sub"><h3>つづけて考えよう</h3>${q.lead ? `<p class="hint" style="margin:0 0 6px">${q.lead}</p>` : ''}<p style="margin:0">${q.q}</p><div class="choices">`;
  q.ch.forEach((s, i) => {
    let cl = 'choice choice2';
    if (revealed && i === q.ans) cl += ' right'; else if (revealed && i === picked) cl += ' wrong';
    h += `<button class="${cl}" data-i="${i}" aria-pressed="${i === picked}" ${revealed ? 'disabled' : ''}><span>${revealed && i === q.ans ? '✓ ' : ''}${s}</span></button>`;
  });
  h += '</div>';
  if (!revealed) h += `<button class="btn" id="b_rev2" ${picked === null ? 'disabled' : ''} style="width:100%;margin-top:6px">確かめたら → 解説を見る</button>${picked === null ? '<p class="hint">まず選択肢を1つ選ぼう</p>' : ''}`;
  else h += `<p class="exp">${q.exp}</p>${q.formula ? `<div class="formula">${q.formula}</div>` : ''}`;
  return h + '</div>';
}
function updNav() {
  const st = STEPS[app.step];
  $('prev').disabled = app.step === 0;
  $('next').disabled = app.step === STEPS.length - 1 || (st.ask && app.picked === null);
}

/* ---------- 画面の下の数値 ---------- */
let lastTh = '';
export function readouts() {
  const st = STEPS[app.step], h = st.th ? st.th(app.revealed, app.sub.revealed) : '';
  if (h !== lastTh) { $('rTh').innerHTML = h; lastTh = h; }
}

/* ---------- ステップの切り替え ---------- */
export function go(i, fit) {
  app.step = Math.max(0, Math.min(STEPS.length - 1, i));
  const st = STEPS[app.step];
  try { history.replaceState(null, '', '#s' + app.step); } catch (e) { /* file:// など */ }
  resetST(); st.setup(); [V.x0, V.x1] = st.view;
  if (ST.selY == null) ST.selY = ST.h;
  startAnim();
  document.body.classList.toggle('askstep', !!st.ask);
  $('stTitle').textContent = st.title; $('stLead').textContent = st.lead;
  for (const b of $('nav').children) b.setAttribute('aria-current', +b.dataset.i === app.step);
  $('gbox').style.display = st.graph ? '' : 'none';
  cv.style.touchAction = st.drag ? 'none' : 'auto';
  const { pred } = app;
  app.picked = st.ask && pred[st.id] != null ? pred[st.id] : st.from && pred[st.from] != null ? pred[st.from] : null;
  app.revealed = false; app.sub = { picked: null, revealed: false }; lastTh = ''; $('rTh').innerHTML = '';
  buildCtl(); buildQ(); updNav();
  if (fit) requestAnimationFrame(fit);
}

export function initUI(fit) {
  $('nav').innerHTML = STEPS.map((s, i) => `<button class="pill${s.ask ? ' ask' : ''}" data-i="${i}">${s.nav}</button>`).join('');
  $('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i, fit); });
  $('prev').addEventListener('click', () => { go(app.step - 1, fit); window.scrollTo({ top: 0 }); });
  $('next').addEventListener('click', () => { go(app.step + 1, fit); window.scrollTo({ top: 0 }); });
  // 広い画面では操作パネルを右列へ、せまい画面では実験画面の下へ
  const mq = matchMedia('(min-width:960px)');
  const place = () => { if (mq.matches) document.querySelector('.panel').prepend($('ctl')); else document.querySelector('.stage').after($('ctl')); };
  mq.addEventListener('change', place); place();
  initDrag();
  initKeys(fit);
}

/* ---------- キーボード：← → / PageUp PageDown で前後のステップ、数字キーでそのステップへ ---------- */
function initKeys(fit) {
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tg = e.target.tagName;
    if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;   // スライダー操作中は矢印キーをスライダーに
    let to = null;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { if (!$('next').disabled) to = app.step + 1; }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { if (!$('prev').disabled) to = app.step - 1; }
    else if (/^[0-9]$/.test(e.key) && +e.key < STEPS.length) to = +e.key;
    if (to === null || to === app.step) return;
    e.preventDefault(); go(to, fit); window.scrollTo({ top: 0 });
  });
}

/* ---------- ドラッグとクリック ----------
   点光源：どこを押してもその場所へ移り、そのままドラッグできる（クリックで「置く」）
   物体の矢印：ドラッグで左右に動く。矢印の上をクリックすると、光を出す点を選ぶ
   目：ドラッグで動く。何もない所をクリックすると、光のアニメーションをもう一度
   ドラッグ中はすべての線を表示し、手を離すと光のアニメーションを始める */
function toW(e) { const r = cv.getBoundingClientRect(); return { x: V.x0 + (e.clientX - r.left) / V.K, y: (V.H / 2 - (e.clientY - r.top)) / V.K }; }
const ymax = () => V.H / 2 / V.K - 0.5;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const HANDLES = {
  src: {   // 点光源
    get: () => ST.src,
    anywhere: p => p.x < -0.5,
    set: p => { ST.src = { x: clamp(p.x, V.x0 + 1, -1), y: clamp(p.y, -ymax(), ymax()) }; if (STEPS[app.step].id === 'rec' && ST.recOn) recPoint(ST.src); }
  },
  obj: {   // 物体の矢印（左右だけ動く）
    get: () => ({ x: -ST.a, y: ST.selY ?? ST.h }),
    near: p => Math.abs(p.x + ST.a) * V.K < 34 && p.y > -1.2 && p.y < ST.h + 1.2,
    tapOnly: true,
    tap: p => { ST.selY = clamp(p.y, 0, ST.h); },
    set: p => { ST.a = clamp(-p.x, 1.2, -V.x0 - 1); }
  },
  eye: {   // 目
    get: () => ({ x: ST.eye.x + 1, y: ST.eye.y }),
    set: p => { ST.eye = { x: clamp(p.x - 1, 1.5, V.x1 - 2), y: clamp(p.y, -ymax(), ymax()) }; }
  }
};
function pick(st, p) {
  let best = null, bd = 40;   // つかめる範囲（px）
  for (const k of st.drag) {
    const H = HANDLES[k], q = H.get(), d = Math.hypot(p.x - q.x, p.y - q.y) * V.K;
    if (d < bd || (H.near && H.near(p) && bd >= 40)) { bd = Math.min(bd, d); best = k; }
  }
  if (!best) for (const k of st.drag) if (HANDLES[k].anywhere && HANDLES[k].anywhere(p)) best = k;
  return best;
}
function initDrag() {
  let press = null;
  cv.addEventListener('pointerdown', e => {
    const st = STEPS[app.step];
    if (!st.drag || ST.sweep) { startAnim(); return; }
    const p = toW(e), k = pick(st, p);
    if (!k) { startAnim(); return; }
    press = { k, x: e.clientX, y: e.clientY, moved: false };
    cv.setPointerCapture(e.pointerId); e.preventDefault();
    if (!HANDLES[k].tapOnly) { app.drag = k; stopAnim(); HANDLES[k].set(p); }
  });
  cv.addEventListener('pointermove', e => {
    if (!press) return;
    if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4) {
      press.moved = true;
      if (HANDLES[press.k].tapOnly) { app.drag = press.k; stopAnim(); }
    }
    if (app.drag) HANDLES[app.drag].set(toW(e));
  });
  const end = e => {
    if (!press) return;
    const H = HANDLES[press.k];
    if (H.tapOnly && !press.moved && e.type === 'pointerup') H.tap(toW(e));
    press = null; app.drag = null; startAnim();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
