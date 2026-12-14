// 実験画面の下に出す数値の説明文（steps.js の th から呼ぶ）
import { F, f1, minus } from './config.js';
import { ST } from './state.js';
import { imgOf, eyeRange } from './optics.js';

// 曲げる強さ 1/f のスライダー表示
export function pwTxt(v) {
  v = +v;
  if (Math.abs(v) < 0.0025) return 'ガラス板（f = ∞）';
  return minus(`${v.toFixed(3)} /cm（f = ${(1 / v).toFixed(1)} cm、${v > 0 ? '凸' : '凹'}レンズ）`);
}

// noMag：倍率を出さない（ステップ6で、生徒が自分で h′/h を求めるため）
function imgTxt(I, a, noMag) {
  if (I.inf) return '像はできない（光が平行に進む）';
  const m = Math.abs(I.x / a);
  return `${I.real ? '実像' : '虚像'}：レンズの${I.x > 0 ? '右' : '左'} ${f1(Math.abs(I.x))} cm、${I.real ? '倒立' : '正立'}${noMag ? '' : `、倍率 ${m.toFixed(2)} 倍`}`;
}

export function pointTh(s, Pw) {
  const I = imgOf(s, Pw);
  const img = I.inf ? 'できない（光が平行に進む）' : `${I.real ? '実像' : '虚像'}、レンズの${I.x > 0 ? '右' : '左'} ${f1(Math.abs(I.x))} cm、高さ ${f1(I.y)} cm`;
  return `点光源：レンズの左 ${f1(-s.x)} cm、高さ ${f1(s.y)} cm<br>像の点：${img}`;
}

export function objTh(Pw, revealed, subRevealed) {
  const s = { x: -ST.a, y: ST.h }, I = imgOf(s, Pw);
  let t = `a = ${f1(ST.a)} cm　b = ${I.inf ? '∞' : f1(I.x) + ' cm'}　物体の大きさ h = ${f1(ST.h)} cm　像の大きさ h′ = ${I.inf ? '—' : f1(Math.abs(I.y)) + ' cm'}<br>${imgTxt(I, ST.a, !subRevealed)}`;
  if (subRevealed && !I.inf) t += `<br>h′/h = ${(Math.abs(I.y) / ST.h).toFixed(2)}　|b|/a = ${(Math.abs(I.x) / ST.a).toFixed(2)}`;
  if (revealed && !I.inf) t += minus(`<br>1/a + 1/b = ${(1 / ST.a).toFixed(3)} + (${(1 / I.x).toFixed(3)}) = ${(1 / ST.a + 1 / I.x).toFixed(3)}　1/f = ${(1 / F).toFixed(3)}`);
  return t;
}

export function eyeTh(Pw) {
  const s = { x: -ST.a, y: ST.h }, I = imgOf(s, Pw), R = eyeRange(s, Pw, ST.eye);
  const img = Math.abs(Pw) < 0.0025 ? 'ガラス板なので光は曲がらない（物体そのものが見える）' : imgTxt(I, ST.a);
  return `物体：レンズの左 ${f1(ST.a)} cm　${img}<br>${R ? '目に光が入っている：目には像が見える' : '目に光が入っていない：この位置からは像が見えない'}`;
}
