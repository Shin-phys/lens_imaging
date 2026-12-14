// ステップごとの実験画面の描画
// 光線は ray()／lnR() で描くと、操作を止めたときに「点から光が出ていく」アニメーションになる（app.R）
import { A, F, FONT, P, hsl, hueObj, f1, lerp } from './config.js';
import { V, X, Y, ST, app } from './state.js';
import { imgOf, yAt, eyeRange, hs, refract } from './optics.js';
import { ln, lnR, head, tag, msg, lens, ray, dot, arrowObj, drawEye, imgMark, srcMark, offMsg, arrived, popRing } from './draw.js';

/* ステップ0：プリズムを分割していくとレンズになる（屈折率1.5、両面の屈折を計算） */
export function drawPrism(c) {
  const n = 1.5, Fp = 12, Ap = 6, cc = ST.cc, tc = cc ? 0.6 : 3.4, N = +ST.N;  // N = 0 はなめらかなレンズ
  const prof = h => cc ? tc + h * h / (2 * (n - 1) * Fp) : tc - h * h / (2 * (n - 1) * Fp);  // 厚さ
  const dprof = h => (cc ? 1 : -1) * h / ((n - 1) * Fp);
  const seg = h => N ? Math.max(0, Math.min(N - 1, Math.floor((h + Ap) / (2 * Ap / N)))) : -1;
  const hc = i => -Ap + (i + .5) * 2 * Ap / N;
  const T = (i, h) => i < 0 ? prof(h) : prof(hc(i)) + dprof(hc(i)) * (h - hc(i));  // i 番目のプリズムの厚さ
  const dT = (i, h) => i < 0 ? dprof(h) : dprof(hc(i));

  c.fillStyle = P.glass; c.strokeStyle = P.glassEdge; c.lineWidth = 1.5;
  if (!N) {
    c.beginPath(); const M = 80;
    for (let k = 0; k <= M; k++) { const h = -Ap + 2 * Ap * k / M; k ? c.lineTo(X(-prof(h) / 2), Y(h)) : c.moveTo(X(-prof(h) / 2), Y(h)); }
    for (let k = M; k >= 0; k--) { const h = -Ap + 2 * Ap * k / M; c.lineTo(X(prof(h) / 2), Y(h)); }
    c.closePath(); c.fill(); c.stroke();
  } else for (let i = 0; i < N; i++) {
    const h0 = -Ap + i * 2 * Ap / N, h1 = h0 + 2 * Ap / N;
    c.beginPath(); c.moveTo(X(-T(i, h0) / 2), Y(h0)); c.lineTo(X(T(i, h0) / 2), Y(h0)); c.lineTo(X(T(i, h1) / 2), Y(h1)); c.lineTo(X(-T(i, h1) / 2), Y(h1));
    c.closePath(); c.fill(); c.stroke();
  }

  for (const y0 of hs(10, 0.9).map(h => h * Ap / A)) {
    const i = seg(y0), q1 = { x: -T(i, y0) / 2, y: y0 }, d2 = refract({ x: 1, y: 0 }, 1, dT(i, y0) / 2, 1, n);
    if (!d2) continue;
    let y = q1.y, x = 0;
    for (let k = 0; k < 8; k++) { x = T(i, y) / 2; y = q1.y + d2.y / d2.x * (x - q1.x); }   // 後ろの面との交点
    const q2 = { x, y }, d3 = refract(d2, 1, -dT(i, y) / 2, n, 1);
    if (!d3) continue;
    const xe = V.x1 + 2, ye = q2.y + d3.y / d3.x * (xe - q2.x);
    c.strokeStyle = P.ray; c.lineWidth = 1.8;
    // 光が進んだ道のりの分だけ、3つの区間を順に描く
    let R = app.R;
    const segs = [[V.x0, y0, q1.x, q1.y], [q1.x, q1.y, q2.x, q2.y], [q2.x, q2.y, xe, ye]];
    for (const [a1, b1, a2, b2] of segs) { if (!lnR(c, a1, b1, a2, b2, R)) break; R -= Math.hypot(a2 - a1, b2 - b1); }
    if (app.R > q1.x - V.x0) head(c, V.x0, y0, q1.x, q1.y, P.ray);
    if (ST.normals) {
      c.strokeStyle = P.mute; c.lineWidth = 1; c.setLineDash([3, 3]);
      for (const [q, g] of [[q1, dT(i, y0) / 2], [q2, -dT(i, y) / 2]]) { const l = Math.hypot(1, g), L = 1.3; ln(c, q.x - L / l, q.y - L * g / l, q.x + L / l, q.y + L * g / l); }
      c.setLineDash([]);
    }
  }
  const label = N > 1 ? `プリズム ${N} 個` : N === 1 ? '平行なガラス板' : cc ? '凹レンズ' : '凸レンズ';
  tag(c, X(0), Y(Ap) - 16, label, P.glassEdge);
}

/* ステップ1：平行光線と焦点面 */
export function drawPar(c) {
  const Pw = 1 / F, m = Math.tan(ST.theta * Math.PI / 180), fp = ST.fplane || app.revealed;
  lens(c, Pw);
  if (fp) { c.strokeStyle = P.ann; c.lineWidth = 1.5; c.setLineDash([6, 5]); ln(c, F, -V.H / V.K, F, V.H / V.K); c.setLineDash([]); tag(c, X(F), Y(0) - V.H * 0.38, '焦点面', P.ann); }
  for (const h of hs(9, 0.9)) {
    const s = { x: V.x0, y: h + m * V.x0 }, ctr = Math.abs(h) < 1e-9 && app.revealed;
    ray(c, s, h, Pw, { col: ctr ? P.princ : P.ray, w: ctr ? 2.6 : 1.6, arrow: 1 });
  }
  const s0 = { x: V.x0, y: m * V.x0 }, ov = app.R - (Math.hypot(s0.x, s0.y) + Math.hypot(F, F * m));
  if (ov >= 0) { popRing(c, F, F * m, P.ann, ov); dot(c, F, F * m, P.ann, false, 4.5); }
  if (app.revealed) tag(c, X(V.x0 * 0.6), Y(V.x0 * 0.6 * m) - 16, '中心を通る光（直進）', P.princ);
}

/* 点光源から出る光（ステップ2・3で共通） */
function drawPoint(c, s, Pw, o) {
  const I = imgOf(s, Pw);
  if (o.allDir) {   // レンズに当たらない光
    c.strokeStyle = P.faint; c.lineWidth = 1;
    for (let k = 0; k < 48; k++) {
      const a = (k + .5) / 48 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
      if (dx > 0 && Math.abs(s.y + dy / dx * (-s.x)) < A) continue;
      lnR(c, s.x, s.y, s.x + dx * 200, s.y + dy * 200);
    }
  }
  const back = (!I.inf && !I.real) ? I.x : null;
  for (const h of hs(o.nr)) ray(c, s, h, Pw, { col: o.col || P.ray, w: 1.5, al: o.al ?? .9, arrow: o.nr <= 9, back });
  if (o.princ) for (const h of principalHeights(s, Pw)) ray(c, s, h, Pw, { col: P.princ, w: 2.6, arrow: 1, back });
  return I;
}
// 主要光線がレンズを通る高さ：①光軸に平行 ②レンズの中心 ③手前の焦点を通る
function principalHeights(s, Pw) {
  const f = 1 / Pw, list = [s.y, 0], mF = (0 - s.y) / (-f - s.x);
  if (isFinite(mF) && Math.abs(s.x + f) > .05) list.push(s.y - mF * s.x);
  return list;
}

/* ステップ2：1点から出た光のゆくえ */
export function drawPointStep(c) {
  const Pw = 1 / F, s = ST.src; lens(c, Pw, { ext: ST.princ });
  const I = drawPoint(c, s, Pw, { nr: +ST.nr, allDir: ST.allDir, princ: ST.princ });
  imgMark(c, s, I, P.img); srcMark(c, s);
  msg(c, offMsg(I) || (app.drag ? '' : '点光源をドラッグ（またはクリックした場所に置く）'));
}

/* ステップ3：点光源と像の点を記録。なぞる目安として矢印 A（遠い）・B（近い）を薄く描く */
export const GUIDE = [{ x: -20, h: 4, name: 'A' }, { x: -13, h: 4, name: 'B' }];
export function drawRec(c) {
  const Pw = 1 / F, s = ST.src; lens(c, Pw);
  for (const g of GUIDE) {
    c.globalAlpha = .3; arrowObj(c, g.x, g.h, P.mute, false); c.globalAlpha = 1;
    tag(c, X(g.x), Y(g.h) - 16, `矢印${g.name}`, P.mute);
  }
  for (const r of ST.rec) { dot(c, r.sx, r.sy, hsl(r.hue), false, 3.5); dot(c, r.ix, r.iy, hsl(r.hue), !r.real, 3.5); }
  const col = hsl(hueObj(s.y)), I = drawPoint(c, s, Pw, { nr: 7, al: .55, col });
  const ov = arrived(s, I);
  if (ov >= 0) { popRing(c, I.x, I.y, col, ov); dot(c, I.x, I.y, col, !I.real, 6); }
  srcMark(c, s, col);
  msg(c, ST.sweep ? 'なぞっています…' : offMsg(I) || '点光源をドラッグ（クリックでも置ける）：点と像の点が同じ色で記録される');
}

/* ステップ4・5：レンズを隠す・スクリーンを動かす（ask = 問いかけのみの静止画面） */
const OBJ5 = { a: 16, h: 4 };   // 物体（縦の矢印）の位置と高さ
const SCR = 9;                  // スクリーンの上下の大きさ（±cm）。小窓もこの範囲を写す
export function maskScene(c, ask) {
  const Pw = 1 / F, a = OBJ5.a, Kp = 7, pts = Array.from({ length: Kp }, (_, j) => ({ x: -a, y: OBJ5.h * j / (Kp - 1) }));
  lens(c, Pw);
  const bx = -9 / V.K, open = ST.mask === 1 ? [-A, 0] : ST.mask === 2 ? [0, A] : [-A, A];
  const blocked = h => (ST.mask === 1 && h > 0) || (ST.mask === 2 && h < 0);

  // 光線：ask では先端から、ステップ5ではスライダーで選んだ点（またはすべての点）から
  const show = ask ? [pts[Kp - 1]] : ST.rayAll ? pts : [{ x: -a, y: +ST.emitY }];
  for (const p of show) {
    const col = hsl(hueObj(p.y));
    for (const h of hs(9)) {
      c.strokeStyle = col; c.lineWidth = 1.5;
      if (ask || blocked(h)) {   // レンズ（または紙）の手前まで
        const xe = blocked(h) ? bx : 0, ye = p.y + (h - p.y) * (xe - p.x) / (-p.x);
        c.globalAlpha = .85; if (lnR(c, p.x, p.y, xe, ye) && ask) head(c, p.x, p.y, 0, h, col, 6); c.globalAlpha = 1;
        continue;
      }
      ray(c, p, h, Pw, { col, w: 1.5, al: ST.rayAll ? .45 : .85, arrow: !ST.rayAll, stop: ST.scrOn ? ST.scrX : null });
    }
  }
  // 紙
  if (ST.mask) {
    const y0 = ST.mask === 1 ? A + .3 : 0, y1 = ST.mask === 1 ? 0 : -A - .3;
    c.fillStyle = P.mask; c.fillRect(X(0) - 10, Y(y0), 6, Y(y1) - Y(y0)); tag(c, X(0) - 26, Y((y0 + y1) / 2), '紙', P.mute, 'right');
  }
  // 物体（縦の矢印、点ごとに色分け）と、光を出している点
  for (let j = 0; j < Kp - 1; j++) { c.strokeStyle = hsl(hueObj(pts[j].y)); c.lineWidth = 4; ln(c, -a, pts[j].y, -a, pts[j + 1].y); }
  c.fillStyle = hsl(0); c.beginPath(); c.moveTo(X(-a), Y(OBJ5.h) - 4); c.lineTo(X(-a) - 7, Y(OBJ5.h) + 9); c.lineTo(X(-a) + 7, Y(OBJ5.h) + 9); c.fill();
  if (!ask && !ST.rayAll) { const y = +ST.emitY; c.globalAlpha = .3; dot(c, -a, y, hsl(hueObj(y)), false, 12); c.globalAlpha = 1; dot(c, -a, y, hsl(hueObj(y)), false, 5.5); }
  tag(c, X(-a), Y(0) + 16, '物体', P.ink);

  // スクリーン上の明るさ：物体を細かい点（41点）に分け、それぞれの光が当たる範囲と明るさを求める
  const bands = [];
  const lit = app.R >= a + ST.scrX;   // 光がスクリーンに届いたか
  if (ST.scrOn) {
    const M = 41, dy = OBJ5.h / (M - 1), mg = ST.scrX / a, fr = (open[1] - open[0]) / (2 * A);
    for (let j = 0; j < M; j++) {
      const p = { x: -a, y: j * dy }, y1 = yAt(p, open[0], Pw, ST.scrX), y2 = yAt(p, open[1], Pw, ST.scrX);
      const lo = Math.min(y1, y2), hi = Math.max(y1, y2), w = Math.max(hi - lo, dy * Math.max(mg, .3), .02);
      bands.push({ lo: (lo + hi) / 2 - w / 2, hi: (lo + hi) / 2 + w / 2, al: .95 * fr * dy / w, hue: hueObj(p.y) });
    }
    c.fillStyle = P.screen; c.fillRect(X(ST.scrX), Y(SCR), 5, 2 * SCR * V.K);
    if (!ask && lit) {
      c.save(); c.globalCompositeOperation = P.dark ? 'lighter' : 'source-over';
      for (const b of bands) { c.fillStyle = hsl(b.hue, Math.min(1, b.al)); c.fillRect(X(ST.scrX) - 3, Y(b.hi), 11, Math.max(1.5, (b.hi - b.lo) * V.K)); }
      c.restore();
    }
    tag(c, X(ST.scrX), Y(-SCR) + 14, 'スクリーン', P.mute);
  }
  screenWindow(c, ask, lit ? bands : []);

  if (ask) msg(c, 'レンズの上半分を紙で隠した。スクリーンの像は？');
  else msg(c, !ST.scrOn ? 'スクリーンなし：光は像の位置で集まり、また広がる'
    : Math.abs(ST.scrX - 16) < .3 ? 'スクリーンは像の位置にある（ピントが合っている）' : 'スクリーンが像の位置からずれている');
}
// 右上の小窓：暗い部屋でスクリーンを正面から見たようす
function screenWindow(c, ask, bands) {
  const iw = Math.min(96, V.W * .2), ih = Math.min(V.H - 24, 220), ix = V.W - iw - 10, iy = 12, R = SCR;
  const IY = y => iy + ih / 2 - y / R * ih / 2;
  c.fillStyle = '#07090c'; c.fillRect(ix, iy, iw, ih); c.strokeStyle = P.axis; c.lineWidth = 1; c.strokeRect(ix, iy, iw, ih);
  c.font = `12px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#aab4bf';
  c.fillText('スクリーン', ix + iw / 2, iy + 4); c.fillText('（正面から）', ix + iw / 2, iy + 19);
  if (ask) { c.font = `700 40px ${FONT}`; c.fillStyle = '#e6ebf0'; c.textBaseline = 'middle'; c.fillText('?', ix + iw / 2, iy + ih / 2 + 10); return; }
  if (!ST.scrOn) { c.textBaseline = 'middle'; c.fillText('なし', ix + iw / 2, iy + ih / 2); return; }
  c.save(); c.beginPath(); c.rect(ix, iy, iw, ih); c.clip(); c.globalCompositeOperation = 'lighter';
  for (const b of bands) { c.fillStyle = `hsla(${b.hue},90%,58%,${Math.min(1, b.al)})`; const y1 = IY(b.hi), y2 = IY(b.lo); c.fillRect(ix + iw * .3, y1, iw * .4, Math.max(1.5, y2 - y1)); }
  c.restore();
  c.fillStyle = '#aab4bf'; c.font = `12px ${FONT}`; c.textBaseline = 'bottom'; c.fillText(`光の量 ${ST.mask ? 50 : 100}%`, ix + iw / 2, iy + ih - 4);
}

/* 物体（矢印）とレンズの共通シーン（ステップ6〜9）
   光は矢印の上の選んだ点（ST.selY、クリックで選ぶ）から出す
   o: princ 主要光線, dims a・b の寸法, backAll すべての光の逆延長, eye 目, par 平行光線, trk 記録, ask 問いかけのみ */
function objScene(c, Pw, o) {
  const tip = { x: -ST.a, y: ST.h }, s = { x: -ST.a, y: ST.selY ?? ST.h };
  const I = imgOf(tip, Pw), Is = imgOf(s, Pw), back = (!Is.inf && !Is.real) ? Is.x : null;
  lens(c, Pw, { ext: o.princ });
  if (o.par && Math.abs(Pw) > 0.0025) for (const h of [-0.8, -0.4, 0.4, 0.8].map(k => k * A)) ray(c, { x: V.x0, y: h }, h, Pw, { col: P.princ, w: 1.4, al: .7, arrow: 1, back: Pw < 0 && ST.back ? 1 / Pw : null });
  for (const h of hs(7)) ray(c, s, h, Pw, { col: P.ray, w: 1.2, al: o.eye ? .22 : .4, back: (o.backAll && ST.back) ? back : null });
  if (o.princ) for (const h of principalHeights(s, Pw)) ray(c, s, h, Pw, { col: P.princ, w: 2.4, arrow: 1, back });

  let R = null;
  if (o.eye) {
    R = eyeRange(s, Pw, ST.eye);
    if (R && !o.ask) for (let k = 0; k < 5; k++) {
      const h = lerp(R[0], R[1], (k + .5) / 5);
      ray(c, s, h, Pw, { col: P.ray, w: 2.6, arrow: k === 2, stop: ST.eye.x, back: ST.back ? back : null });
    }
  }
  if (o.trk) for (const r of ST.trk) { dot(c, r.ox, r.oy, hsl(r.hue), false, 3.2); dot(c, r.ix, r.iy, hsl(r.hue), !r.real, 3.2); }

  // 像：選んだ点の光が届いてから表示
  const ov = arrived(s, Is);
  if (!I.inf && !o.ask && ov >= 0) {
    const vis = o.eye ? (I.real || (R && ST.back) || ST.scrImg) : 1;
    if (vis) {
      arrowObj(c, I.x, I.y, P.img, !I.real); tag(c, X(I.x), Y(0) + (I.y >= 0 ? 16 : -16), I.real ? '実像' : '虚像', P.img);   // ラベルは光軸側に
      popRing(c, Is.x, Is.y, P.img, ov); dot(c, Is.x, Is.y, P.img, !Is.real, 4.5);
    }
  }
  if (o.eye && ST.scrImg && !I.inf && !I.real && !o.ask) {
    c.fillStyle = P.screen; c.fillRect(X(I.x) - 12, Y(8), 5, 16 * V.K); tag(c, X(I.x) - 10, Y(-8) + 14, '光は来ていない', P.mute);
  }
  // 物体と、光を出している点
  arrowObj(c, tip.x, tip.y, P.src, false);
  c.globalAlpha = .25; dot(c, s.x, s.y, P.src, false, 12); c.globalAlpha = 1; dot(c, s.x, s.y, P.src, false, 5);
  tag(c, X(s.x), Y(0) + 16, '物体', P.src);
  if (o.dims && !I.inf) {
    const dim = (x1, x2, y, t, col) => {
      c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(x1), y); c.lineTo(X(x2), y);
      c.moveTo(X(x1), y - 5); c.lineTo(X(x1), y + 5); c.moveTo(X(x2), y - 5); c.lineTo(X(x2), y + 5); c.stroke();
      tag(c, (X(x1) + X(x2)) / 2, y, t, col);
    };
    dim(s.x, 0, Y(0) + 38, `a = ${f1(ST.a)}`, P.src);
    dim(0, Math.max(V.x0, Math.min(V.x1, I.x)), Y(0) + 60, `b = ${f1(I.x)}`, P.img);
  }
  if (o.eye) drawEye(c, ST.eye);
  return { I, R };
}

/* ステップ6：写像公式と倍率 */
export function drawFormula(c) {
  // 2問目の解説を開いたら、相似な2つの直角三角形（レンズの中心を通る光でつくる）に色をつける
  const It = imgOf({ x: -ST.a, y: ST.h }, 1 / F);
  if (app.sub.revealed && !It.inf) {
    const tri = (pts, col) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.closePath(); c.fillStyle = col; c.fill(); };
    tri([[-ST.a, 0], [-ST.a, ST.h], [0, 0]], 'rgba(232,89,12,.16)');
    tri([[It.x, 0], [It.x, It.y], [0, 0]], 'rgba(11,110,79,.18)');
    c.strokeStyle = P.ann; c.lineWidth = 2.5; ln(c, -ST.a, ST.h, It.x, It.y);
  }
  const { I } = objScene(c, 1 / F, { princ: 1, dims: 1, backAll: 1 });
  if (!I.inf) {   // 大きさのラベル
    tag(c, X(-ST.a) - 8, Y(ST.h / 2), `h = ${f1(ST.h)}`, P.src, 'right');
    if (I.x > V.x0 && I.x < V.x1 && app.R >= Math.hypot(ST.a, ST.selY ?? ST.h) + Math.abs(I.x)) tag(c, X(I.x) + 8, Y(I.y / 2), `h′ = ${f1(Math.abs(I.y))}`, P.img, 'left');
  }
  msg(c, I.inf ? '物体が焦点の上：光は平行に進み、像はできない' : offMsg(I) || (app.drag ? '' : '矢印をドラッグで左右に動かす／矢印の上をクリックで光を出す点を選ぶ'));
}

/* ステップ7：目で見る像・虚像 */
export function drawEyeStep(c) {
  const { I, R } = objScene(c, 1 / F, { eye: 1 });
  msg(c, !R ? '目に光が入っていない：この位置からは像が見えない'
    : ST.scrImg && I.real ? 'いまは実像です（スクリーンは虚像のときだけ置けます）' : app.drag ? '' : '目や物体をドラッグ／矢印の上をクリックで光を出す点を選ぶ');
}

/* ステップ8：凹レンズの予想（問いかけのみ） */
export function drawAskConcave(c) {
  objScene(c, -1 / F, { eye: 1, ask: 1 });
  const s = { x: -ST.a, y: ST.h };
  for (const h of hs(7)) ray(c, s, h, -1 / F, { col: P.ray, w: 1.6, al: .8, arrow: 1, stop: ST.eye.x - 1 });
  tag(c, X(ST.eye.x) + 20, Y(ST.eye.y) - 34, 'どう見える？', P.ann);
  msg(c, '凹レンズを通して物体を見ると…');
}

/* ステップ9：凹レンズと曲げる強さ */
export function drawConcave(c) {
  const Pw = +ST.pw, { R } = objScene(c, Pw, { eye: 1, par: ST.par, trk: 1 });
  msg(c, ST.sweep ? '物体を遠くから近づけています（像の位置を記録中）'
    : !R ? '目に光が入っていない：この位置からは像が見えない' : Math.abs(Pw) < 0.0025 ? 'ガラス板：光は曲がらない' : '');
}
