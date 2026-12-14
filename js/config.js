// 定数・配色・書式のユーティリティ
export const A = 7;     // レンズの半径（cm）。縦の長さは 2A = 14 cm（ステップ0のプリズムは別に設定）
export const F = 8;     // 焦点距離（cm）※ステップ1〜8
export const EP = 0.7;  // 瞳の半径（cm）
export const FONT = "'BIZ UDPGothic',system-ui,sans-serif";

// 配色（ライト／ダーク）。オブジェクトを書き換えるので import 先からも最新の値が見える
export const P = {};
const LIGHT = {
  dark: 0, stage: '#fbfaf6', grid: 'rgba(20,36,58,.07)', axis: 'rgba(20,36,58,.38)', ink: '#18212b', mute: '#56616d',
  ray: '#d9480f', src: '#e8590c', ann: '#a8420a', princ: '#1d3b8f', img: '#0b6e4f',
  glass: 'rgba(110,170,215,.25)', glassEdge: '#3f739c', mask: '#8b8f96', screen: '#5c6670',
  pill: 'rgba(251,250,246,.9)', eye: '#1d3b8f', faint: 'rgba(217,72,15,.2)'
};
const DARK = {
  dark: 1, stage: '#151a20', grid: 'rgba(255,255,255,.06)', axis: 'rgba(255,255,255,.3)', ink: '#e6ebf0', mute: '#9aa6b2',
  ray: '#ffa94d', src: '#ff7a33', ann: '#ffd166', princ: '#7aa2ff', img: '#5fd3a6',
  glass: 'rgba(120,190,240,.22)', glassEdge: '#7fb6e0', mask: '#6b7079', screen: '#8a929c',
  pill: 'rgba(21,26,32,.88)', eye: '#7aa2ff', faint: 'rgba(255,169,77,.22)'
};
const mql = matchMedia('(prefers-color-scheme: dark)');
export function setPal() { Object.assign(P, mql.matches ? DARK : LIGHT); }
setPal();
mql.addEventListener('change', setPal);

// 色
export const hsl = (h, a = 1) => `hsla(${h},80%,${P.dark ? 62 : 44}%,${a})`;
export const hueObj = y => Math.max(0, Math.min(1, 1 - y / 4)) * 230;        // 物体の点：先端が赤、根もとが青

// 数値の書式（負号は「−」）
export const minus = s => String(s).replaceAll('-', '−');
export const f1 = v => minus((Math.abs(v) < 0.05 ? 0 : v).toFixed(1));
export const lerp = (a, b, t) => a + (b - a) * t;
