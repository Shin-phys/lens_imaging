// 薄いレンズの計算（描画とは独立）
// レンズは x = 0、Pw = 1/f（凸で正、凹で負、0 でガラス板）。長さの単位は cm
import { A, EP } from './config.js';

// 点 s から出てレンズの高さ h を通った光：レンズを出たあとの直線 y = h + m2・x の傾き m2
export function outSlope(s, h, Pw) { return (h - s.y) / (-s.x) - h * Pw; }

// 点 s の像。b = 1/(1/f − 1/a)、像の高さ = −(b/a)・y。b > 0 で実像、b < 0 で虚像
export function imgOf(s, Pw) {
  const a = -s.x, den = Pw - 1 / a;
  if (Math.abs(den) < 1e-4) return { inf: true };
  const b = 1 / den;
  return { x: b, y: -b / a * s.y, real: b > 0, inf: false };
}

// 点 s からレンズの高さ h を通った光が、位置 x で通る高さ
export function yAt(s, h, Pw, x) { return h + outSlope(s, h, Pw) * x; }

// 目（瞳の半径 EP）に入る光が通るレンズ上の高さの範囲 [lo, hi]。入らなければ null
export function eyeRange(s, Pw, e) {
  const a = -s.x, k = 1 + e.x / a - Pw * e.x, c0 = -s.y * e.x / a;
  if (Math.abs(k) < 1e-6) return Math.abs(e.y - c0) <= EP ? [-A, A] : null;
  const h1 = (e.y - EP - c0) / k, h2 = (e.y + EP - c0) / k;
  const lo = Math.max(Math.min(h1, h2), -A), hi = Math.min(Math.max(h1, h2), A);
  return lo < hi ? [lo, hi] : null;
}

// レンズ上に等間隔に並べた n 本の光線の高さ（r はレンズの端から少し内側に入れる割合）
export function hs(n, r = 0.96) {
  return Array.from({ length: n }, (_, k) => n === 1 ? 0 : -A * r + 2 * A * r * k / (n - 1));
}

// ベクトル形式のスネルの法則。d：入射方向、(nx,ny)：面の法線、n1→n2。全反射なら null
export function refract(d, nx, ny, n1, n2) {
  const l = Math.hypot(nx, ny); nx /= l; ny /= l;
  let ci = -(d.x * nx + d.y * ny);
  if (ci < 0) { nx = -nx; ny = -ny; ci = -ci; }
  const e = n1 / n2, k = 1 - e * e * (1 - ci * ci);
  if (k < 0) return null;
  const q = e * ci - Math.sqrt(k);
  return { x: e * d.x + q * nx, y: e * d.y + q * ny };
}
