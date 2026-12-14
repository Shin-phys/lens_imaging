// 描画の部品（背景・レンズ・光線・矢印・目・ラベルなど）
import { A, EP, FONT, P } from './config.js';
import { V, X, Y, app } from './state.js';
import { outSlope } from './optics.js';

export function ln(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(X(x1), Y(y1)); c.lineTo(X(x2), Y(y2)); c.stroke(); }

// 線分の中央に向きを示す三角形
export function head(c, x1, y1, x2, y2, col, sz = 7) {
  const a = Math.atan2(Y(y2) - Y(y1), X(x2) - X(x1)), mx = (X(x1) + X(x2)) / 2, my = (Y(y1) + Y(y2)) / 2;
  c.fillStyle = col; c.beginPath(); c.moveTo(mx + Math.cos(a) * sz, my + Math.sin(a) * sz);
  c.lineTo(mx + Math.cos(a + 2.5) * sz, my + Math.sin(a + 2.5) * sz);
  c.lineTo(mx + Math.cos(a - 2.5) * sz, my + Math.sin(a - 2.5) * sz); c.fill();
}

// 背景付きの小さなラベル（座標は px）
export function tag(c, x, y, s, col, al = 'center') {
  c.font = `13px ${FONT}`; const w = c.measureText(s).width + 10;
  let lx = al === 'center' ? x - w / 2 : al === 'left' ? x : x - w;
  lx = Math.max(2, Math.min(V.W - w - 2, lx));
  c.fillStyle = P.pill; c.fillRect(lx, y - 10, w, 20);
  c.fillStyle = col || P.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s, lx + 5, y);
}

// 画面左上のメッセージ
export function msg(c, s) {
  if (!s) return;
  c.font = `14px ${FONT}`; const w = c.measureText(s).width + 16;
  c.fillStyle = P.pill; c.fillRect(8, 8, Math.min(w, V.W - 16), 26);
  c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s, 16, 21);
}

// 方眼と光軸
export function bg(c) {
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.fillStyle = P.stage; c.fillRect(0, 0, V.W, V.H);
  const g = V.K >= 9 ? 1 : 2, ym = V.H / 2 / V.K;
  c.strokeStyle = P.grid; c.lineWidth = 1; c.beginPath();
  for (let x = Math.ceil(V.x0 / g) * g; x <= V.x1; x += g) { c.moveTo(X(x), 0); c.lineTo(X(x), V.H); }
  for (let y = -Math.ceil(ym / g) * g; y <= ym; y += g) { c.moveTo(0, Y(y)); c.lineTo(V.W, Y(y)); }
  c.stroke();
  c.strokeStyle = P.axis; c.lineWidth = 1; ln(c, V.x0, 0, V.x1, 0);
  c.font = `12px ${FONT}`; c.fillStyle = P.mute; c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText('光軸', V.W - 6, Y(0) - 3);
}

// 薄いレンズの絵（Pw の符号で凸・凹・ガラス板）と焦点 F。o.ext でレンズの中心線を上下にのばす
export function lens(c, Pw, o = {}) {
  const x0 = X(0), t = Y(A), b = Y(-A), ym = (t + b) / 2, s = Math.min(1, Math.abs(Pw) * 8), bw = 3 + 8 * s;
  c.beginPath();
  if (Pw > 0.0025) { c.moveTo(x0, t); c.quadraticCurveTo(x0 + 2 * bw, ym, x0, b); c.quadraticCurveTo(x0 - 2 * bw, ym, x0, t); }
  else if (Pw < -0.0025) { const e = bw; c.moveTo(x0 - e, t); c.lineTo(x0 + e, t); c.quadraticCurveTo(x0 + 3 - e, ym, x0 + e, b); c.lineTo(x0 - e, b); c.quadraticCurveTo(x0 - 3 + e, ym, x0 - e, t); }
  else c.rect(x0 - 3, t, 6, b - t);
  c.fillStyle = P.glass; c.fill(); c.strokeStyle = P.glassEdge; c.lineWidth = 1.5; c.stroke();
  c.setLineDash([3, 4]); c.strokeStyle = P.glassEdge; c.lineWidth = 1;
  if (o.ext) ln(c, 0, -V.H / V.K, 0, V.H / V.K); else ln(c, 0, A, 0, -A);
  c.setLineDash([]);
  if (Math.abs(Pw) > 0.0025) {
    const f = Math.abs(1 / Pw);
    for (const x of [-f, f]) {
      if (x < V.x0 || x > V.x1) continue;
      c.fillStyle = P.ink; c.beginPath(); c.arc(X(x), Y(0), 3.5, 0, Math.PI * 2); c.fill();
      c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText('F', X(x), Y(0) + 6);
    }
  }
}

// (x1,y1) から (x2,y2) へ向かう線を、光が進んだ道のり R の分だけ描く。描き切ったら true
export function lnR(c, x1, y1, x2, y2, R = app.R) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (R >= d) { ln(c, x1, y1, x2, y2); return true; }
  if (R > 0) { const t = R / d; ln(c, x1, y1, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t); }
  return false;
}

// 点 s からレンズの高さ h を通る光（app.R の分だけ描く＝アニメーション）
// o: col 色, w 太さ, al 透明度, arrow 向きの矢印, stop 止める x, back 逆向きに延長する先の x（虚像）
export function ray(c, s, h, Pw, o) {
  const R = app.R, m2 = outSlope(s, h, Pw), xe = o.stop ?? V.x1 + 5;
  c.strokeStyle = o.col; c.lineWidth = o.w || 1.5; c.globalAlpha = o.al ?? 1;
  if (!lnR(c, s.x, s.y, 0, h, R)) { c.globalAlpha = 1; return; }
  if (o.arrow) head(c, s.x, s.y, 0, h, o.col, o.w > 2 ? 8 : 6);
  const r2 = R - Math.hypot(s.x, h - s.y), k = Math.sqrt(1 + m2 * m2);   // レンズを出てから進んだ道のり
  const xf = Math.min(xe, r2 / k);
  ln(c, 0, h, xf, h + m2 * xf);
  if (o.back != null && o.back < 0) {
    const xb = Math.max(o.back, -r2 / k);
    c.setLineDash([5, 5]); c.lineWidth = Math.max(1, (o.w || 1.5) - .4);
    ln(c, 0, h, xb, h + m2 * xb); c.setLineDash([]);
  }
  c.globalAlpha = 1;
}

// 点 s から出た光が像 I まで届いたか（レンズの中心を通る光で判定）。届いてからの道のりを返す（未到達は負）
export function arrived(s, I) {
  if (I.inf) return -1;
  return app.R - (Math.hypot(s.x, s.y) + Math.hypot(I.x, I.y));
}
// 光が届いた瞬間に広がる輪
export function popRing(c, x, y, col, over) {
  if (over < 0 || over > 12) return;
  c.strokeStyle = col; c.lineWidth = 2.5; c.globalAlpha = 1 - over / 12;
  c.beginPath(); c.arc(X(x), Y(y), 6 + over * 2.5, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
}

export function dot(c, x, y, col, hollow, r = 5) {
  c.beginPath(); c.arc(X(x), Y(y), r, 0, Math.PI * 2);
  if (hollow) { c.strokeStyle = col; c.lineWidth = 2; c.fillStyle = P.stage; c.fill(); c.stroke(); }
  else { c.fillStyle = col; c.fill(); }
}

// 光軸から立つ矢印（物体・像）。dash で点線（虚像）
export function arrowObj(c, x, y, col, dash) {
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 3.5; if (dash) c.setLineDash([6, 4]);
  ln(c, x, 0, x, y); c.setLineDash([]);
  if (Math.abs(y) * V.K < 4) return;
  const d = Math.sign(y);
  c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x) - 6, Y(y) + d * 11); c.lineTo(X(x) + 6, Y(y) + d * 11); c.closePath();
  if (dash) { c.lineWidth = 2; c.fillStyle = P.stage; c.fill(); c.stroke(); } else c.fill();
}

// 左（レンズ側）を向いた目
export function drawEye(c, e) {
  const x = X(e.x), y = Y(e.y), r = EP * V.K, ww = Math.max(26, r * 2.4), hh = Math.max(14, r * 1.5);
  c.fillStyle = P.dark ? '#e9eef3' : '#ffffff'; c.strokeStyle = P.eye; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x - 2, y); c.quadraticCurveTo(x + ww * .5, y - hh * 1.2, x + ww, y); c.quadraticCurveTo(x + ww * .5, y + hh * 1.2, x - 2, y); c.fill(); c.stroke();
  c.fillStyle = P.eye; c.beginPath(); c.arc(x + ww * .32, y, hh * .42, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#000'; c.beginPath(); c.arc(x + ww * .3, y, hh * .2, 0, Math.PI * 2); c.fill();
  c.font = `13px ${FONT}`; c.fillStyle = P.eye; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText('目', x + ww * .5, y + hh + 4);
}

// 像の点（実像は塗りつぶし、虚像は中空）。点 s から出た光が届いてから表示する
export function imgMark(c, s, I, col) {
  if (I.inf || I.x < V.x0 || I.x > V.x1 || Math.abs(I.y) > V.H / 2 / V.K) return;
  const ov = arrived(s, I); if (ov < 0) return;
  popRing(c, I.x, I.y, col, ov);
  if (I.real) { c.globalAlpha = .25; dot(c, I.x, I.y, col, false, 11); c.globalAlpha = 1; dot(c, I.x, I.y, col, false, 5); tag(c, X(I.x), Y(I.y) - 20, '像', col); }
  else { dot(c, I.x, I.y, col, true, 5); tag(c, X(I.x), Y(I.y) - 20, '虚像', col); }
}

export function srcMark(c, s, col) {
  c.globalAlpha = .25; dot(c, s.x, s.y, col || P.src, false, 13); c.globalAlpha = 1; dot(c, s.x, s.y, col || P.src, false, 6.5);
}

// 像が画面の外・無限遠のときのメッセージ
export function offMsg(I) {
  if (I.inf) return '光は平行に進み、像はできない（点光源が焦点の上）';
  if (I.x < V.x0 || I.x > V.x1 || Math.abs(I.y) > V.H / 2 / V.K) return '像の点は画面の外にある';
  return '';
}
