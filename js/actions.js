// ボタンの動作（ACT）と、自動でなぞる動き（tick で毎フレーム進める）
import { F, hueObj, lerp } from './config.js';
import { ST } from './state.js';
import { imgOf } from './optics.js';
import { GUIDE } from './scenes.js';

// ステップ3：点光源の位置と像の位置を記録
export function recPoint(s) {
  const I = imgOf(s, 1 / F);
  if (I.inf || Math.abs(I.x) > 200) return;
  const l = ST.rec[ST.rec.length - 1];
  if (l && Math.hypot(l.sx - s.x, l.sy - s.y) < 0.3) return;
  ST.rec.push({ sx: s.x, sy: s.y, ix: I.x, iy: I.y, real: I.real, hue: hueObj(s.y) });
  if (ST.rec.length > 600) ST.rec.shift();
}

// ステップ3の「なぞる」：矢印 A・B（scenes.js の GUIDE）の根もとから先端へ、t = 0〜1 での点光源の位置
const SWEEPS = {
  swA: { dur: 1.6, f: t => ({ x: GUIDE[0].x, y: lerp(0, GUIDE[0].h, t) }) },
  swB: { dur: 1.6, f: t => ({ x: GUIDE[1].x, y: lerp(0, GUIDE[1].h, t) }) }
};

export const ACT = {
  swA() { ST.sweep = { k: 'swA', t: 0 }; },
  swB() { ST.sweep = { k: 'swB', t: 0 }; },
  clrRec() { ST.rec = []; },
  addData() { const I = imgOf({ x: -ST.a, y: ST.h }, 1 / F); if (!I.inf) ST.data.push({ a: ST.a, b: I.x, h: ST.h, hp: Math.abs(I.y) }); },
  clrData() { ST.data = []; },
  swConc() { ST.trk = []; ST.sweep = { k: 'conc', t: 0 }; },
  clrTrk() { ST.trk = []; }
};

// なぞる動きを進める。なぞり終わったフレームで true を返す（光のアニメーションを始める合図）
export function tick(dt) {
  const sw = ST.sweep; if (!sw) return false;
  if (sw.k === 'conc') {   // ステップ9：物体を 19 cm から 1.2 cm まで4秒で近づけ、像の位置を記録
    sw.t += dt / 4; const t = Math.min(1, sw.t); ST.a = lerp(19, 1.2, t);
    const s = { x: -ST.a, y: ST.h }, I = imgOf(s, +ST.pw), l = ST.trk[ST.trk.length - 1];
    if (!I.inf && Math.abs(I.x) < 200 && (!l || Math.abs(l.ox - s.x) > 0.6)) ST.trk.push({ ox: s.x, oy: s.y, ix: I.x, iy: I.y, real: I.real, hue: t * 270 });
    if (t >= 1) { ST.sweep = null; return true; }
    return false;
  }
  const d = SWEEPS[sw.k]; sw.t += dt / d.dur; const t = Math.min(1, sw.t);
  ST.src = d.f(t); recPoint(ST.src);
  if (t >= 1) { ST.sweep = null; return true; }
  return false;
}
