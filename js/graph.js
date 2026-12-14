// ステップ6のグラフ
//   gmode 0：a と b      … 解説を開くと、理論の曲線と漸近線 a = f、b = f
//   gmode 1：1/a と 1/b  … 解説を開くと、理論の直線と2つの切片（どちらも 1/f）
//   gmode 2：b/a と h′/h … 2問目の解説を開くと、傾き1の直線
import { F, FONT, P, minus } from './config.js';
import { V, ST, app } from './state.js';

const MODES = [
  { xr: [0, 32], yr: [-40, 60], xs: 4, ys: 20, dec: 0, xl: '物体の位置 a（cm）', yl: '像の位置 b（cm）', pt: d => [d.a, d.b] },
  { xr: [0, 0.5], yr: [-0.4, 0.2], xs: 0.1, ys: 0.1, dec: 1, xl: '1/a（1/cm）', yl: '1/b（1/cm）', pt: d => [1 / d.a, 1 / d.b] },
  { xr: [0, 4], yr: [0, 4], xs: 1, ys: 1, dec: 0, xl: '|b|/a', yl: '倍率 h′/h', pt: d => [Math.abs(d.b) / d.a, d.hp / d.h] }
];

export function drawGraph(c) {
  const { GW, GH } = V, g = +ST.gmode, M = MODES[g];
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.fillStyle = P.stage; c.fillRect(0, 0, GW, GH);
  const L = 54, R = GW - 14, T = 16, B = GH - 40, { xr, yr } = M;
  const GX = x => L + (x - xr[0]) / (xr[1] - xr[0]) * (R - L), GY = y => B - (y - yr[0]) / (yr[1] - yr[0]) * (B - T);
  const lab = v => { v = Math.abs(v) < 1e-9 ? 0 : v; return minus(v.toFixed(M.dec)); };

  // 方眼・軸・目盛り
  c.strokeStyle = P.grid; c.lineWidth = 1; c.beginPath();
  for (let x = xr[0]; x <= xr[1] + 1e-9; x += M.xs) { c.moveTo(GX(x), T); c.lineTo(GX(x), B); }
  for (let y = yr[0]; y <= yr[1] + 1e-9; y += M.ys) { c.moveTo(L, GY(y)); c.lineTo(R, GY(y)); }
  c.stroke();
  c.strokeStyle = P.axis; c.beginPath(); c.moveTo(L, GY(0)); c.lineTo(R, GY(0)); c.moveTo(GX(0), T); c.lineTo(GX(0), B); c.stroke();
  c.font = `12px ${FONT}`; c.fillStyle = P.mute; c.textAlign = 'center'; c.textBaseline = 'top';
  for (let x = xr[0]; x <= xr[1] + 1e-9; x += M.xs) c.fillText(lab(x), GX(x), B + 4);
  c.textAlign = 'right'; c.textBaseline = 'middle';
  for (let y = yr[0]; y <= yr[1] + 1e-9; y += M.ys) c.fillText(lab(y), L - 6, GY(y));
  c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText(M.xl, (L + R) / 2, GH - 2);
  c.save(); c.translate(13, (T + B) / 2); c.rotate(-Math.PI / 2); c.textBaseline = 'middle'; c.fillText(M.yl, 0, 0); c.restore();

  c.save(); c.beginPath(); c.rect(L, T, R - L, B - T); c.clip();
  const show = g === 2 ? app.sub.revealed : app.revealed;
  if (show) theory(c, g, GX, GY, M, L, T, B, R);
  // 記録した点（● 実像、○ 虚像）
  for (const d of ST.data) {
    const [x, y] = M.pt(d);
    c.beginPath(); c.arc(GX(x), GY(y), 5, 0, Math.PI * 2);
    if (d.b > 0) { c.fillStyle = P.img; c.fill(); }
    else { c.strokeStyle = P.img; c.lineWidth = 2; c.fillStyle = P.stage; c.fill(); c.stroke(); }
  }
  c.restore();
  c.fillStyle = P.ink; c.textAlign = 'right'; c.textBaseline = 'top'; c.font = `13px ${FONT}`;
  c.fillText(`記録 ${ST.data.length} 点（● 実像　○ 虚像）`, R - 4, T + 2);
}

// 理論の線と、切片・漸近線の注記
function theory(c, g, GX, GY, M, L, T, B, R) {
  const f = F, inv = 1 / F;
  c.strokeStyle = P.ann; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath();
  if (g === 1) { c.moveTo(GX(0), GY(inv)); c.lineTo(GX(0.5), GY(inv - 0.5)); }
  else if (g === 2) { c.moveTo(GX(0), GY(0)); c.lineTo(GX(4), GY(4)); }
  else {
    let pen = false;
    for (let a = 0.3; a <= 32; a += 0.05) {
      const b = 1 / (1 / f - 1 / a);
      if (Math.abs(a - f) < 0.06 || b < M.yr[0] - 50 || b > M.yr[1] + 50) { pen = false; continue; }
      pen ? c.lineTo(GX(a), GY(b)) : c.moveTo(GX(a), GY(b)); pen = true;
    }
  }
  c.stroke();
  c.fillStyle = P.ann; c.font = `13px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'bottom';
  if (g === 0) {
    // 漸近線 a = f（物体が焦点の上 → 像は無限遠）、b = f（物体が無限遠 → 像は焦点）
    c.lineWidth = 1.2; c.setLineDash([3, 4]); c.beginPath();
    c.moveTo(GX(f), T); c.lineTo(GX(f), B); c.moveTo(L, GY(f)); c.lineTo(R, GY(f)); c.stroke(); c.setLineDash([]);
    c.fillText('a = f', GX(f) + 4, B - 4); c.fillText('b = f', R - 40, GY(f) - 2);
    c.fillText('b = 1/(1/f − 1/a)', L + 8, T + 18);
  } else if (g === 1) {
    // 2つの切片：どちらも 1/f
    c.setLineDash([]);
    for (const [x, y] of [[0, inv], [inv, 0]]) { c.beginPath(); c.arc(GX(x), GY(y), 6, 0, Math.PI * 2); c.lineWidth = 2.5; c.stroke(); }
    c.fillText(`切片 1/f = ${inv.toFixed(3)}（物体が無限遠）`, GX(0) + 10, GY(inv) - 4);
    c.textBaseline = 'top'; c.fillText(`切片 1/f = ${inv.toFixed(3)}（物体が焦点）`, GX(inv) + 10, GY(0) + 6);
    c.textBaseline = 'bottom'; c.fillText('1/a + 1/b = 1/f', GX(0.3), GY(inv - 0.3) - 8);
  } else {
    c.setLineDash([]); c.fillText('h′/h = |b|/a', GX(2.6), GY(2.6) - 10);
  }
  c.setLineDash([]);
}
