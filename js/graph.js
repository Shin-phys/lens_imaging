// ステップ6：物体の位置 a と像の位置 b のグラフ（gmode 0：a–b、1：1/a–1/b）
import { F, FONT, P, minus } from './config.js';
import { V, ST, app } from './state.js';

export function drawGraph(c) {
  const { GW, GH } = V;
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.fillStyle = P.stage; c.fillRect(0, 0, GW, GH);
  const g = +ST.gmode, L = 54, R = GW - 14, T = 16, B = GH - 40;
  const xr = g ? [0, 0.5] : [0, 32], yr = g ? [-0.4, 0.2] : [-40, 60], xs = g ? 0.1 : 4, ys = g ? 0.1 : 20;
  const GX = x => L + (x - xr[0]) / (xr[1] - xr[0]) * (R - L), GY = y => B - (y - yr[0]) / (yr[1] - yr[0]) * (B - T);
  const lab = v => { v = Math.abs(v) < 1e-9 ? 0 : v; return minus(g ? v.toFixed(1) : String(Math.round(v))); };

  // 方眼・軸・目盛り
  c.strokeStyle = P.grid; c.lineWidth = 1; c.beginPath();
  for (let x = xr[0]; x <= xr[1] + 1e-9; x += xs) { c.moveTo(GX(x), T); c.lineTo(GX(x), B); }
  for (let y = yr[0]; y <= yr[1] + 1e-9; y += ys) { c.moveTo(L, GY(y)); c.lineTo(R, GY(y)); }
  c.stroke();
  c.strokeStyle = P.axis; c.beginPath(); c.moveTo(L, GY(0)); c.lineTo(R, GY(0)); c.moveTo(GX(0), T); c.lineTo(GX(0), B); c.stroke();
  c.font = `12px ${FONT}`; c.fillStyle = P.mute; c.textAlign = 'center'; c.textBaseline = 'top';
  for (let x = xr[0]; x <= xr[1] + 1e-9; x += xs) c.fillText(lab(x), GX(x), B + 4);
  c.textAlign = 'right'; c.textBaseline = 'middle';
  for (let y = yr[0]; y <= yr[1] + 1e-9; y += ys) c.fillText(lab(y), L - 6, GY(y));
  c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText(g ? '1/a（1/cm）' : '物体の位置 a（cm）', (L + R) / 2, GH - 2);
  c.save(); c.translate(13, (T + B) / 2); c.rotate(-Math.PI / 2); c.textBaseline = 'middle'; c.fillText(g ? '1/b（1/cm）' : '像の位置 b（cm）', 0, 0); c.restore();

  c.save(); c.beginPath(); c.rect(L, T, R - L, B - T); c.clip();
  // 解説を開いたら理論の線
  if (app.revealed) {
    c.strokeStyle = P.ann; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath();
    if (g) { c.moveTo(GX(0), GY(1 / F)); c.lineTo(GX(0.5), GY(1 / F - 0.5)); }
    else {
      let pen = false;
      for (let a = 0.3; a <= 32; a += 0.05) {
        const b = 1 / (1 / F - 1 / a);
        if (Math.abs(a - F) < 0.06 || b < yr[0] - 50 || b > yr[1] + 50) { pen = false; continue; }
        pen ? c.lineTo(GX(a), GY(b)) : c.moveTo(GX(a), GY(b)); pen = true;
      }
    }
    c.stroke(); c.setLineDash([]);
    c.fillStyle = P.ann; c.textAlign = 'left'; c.textBaseline = 'bottom'; c.font = `13px ${FONT}`;
    c.fillText(g ? '1/a + 1/b = 1/f' : 'b = 1/(1/f − 1/a)', L + 8, T + 18);
  }
  // 記録した点（● 実像、○ 虚像）
  for (const d of ST.data) {
    const x = g ? 1 / d.a : d.a, y = g ? 1 / d.b : d.b;
    c.beginPath(); c.arc(GX(x), GY(y), 5, 0, Math.PI * 2);
    if (d.b > 0) { c.fillStyle = P.img; c.fill(); }
    else { c.strokeStyle = P.img; c.lineWidth = 2; c.fillStyle = P.stage; c.fill(); c.stroke(); }
  }
  c.restore();
  c.fillStyle = P.ink; c.textAlign = 'right'; c.textBaseline = 'top'; c.font = `13px ${FONT}`;
  c.fillText(`記録 ${ST.data.length} 点（● 実像　○ 虚像）`, R - 4, T + 2);
}
