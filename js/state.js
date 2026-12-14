// 共有する状態：画面の座標系（V）、ステップ内の実験状態（ST）、進行状況（app）

// 画面の座標系。x0〜x1（cm）がキャンバスの幅に入る。y=0（光軸）はキャンバスの縦の中央
export const V = { W: 300, H: 200, dpr: 1, K: 10, x0: -30, x1: 40, GW: 300, GH: 200 };
export const X = x => (x - V.x0) * V.K;
export const Y = y => V.H / 2 - y * V.K;

// ステップごとの実験状態。ステップを切り替えるたびに base() の値に戻す
export const ST = {};
function base() {
  return {
    src: { x: -20, y: 3 }, rec: [],                 // 点光源と記録（ステップ2・3）
    a: 16, h: 3, eye: { x: 16, y: 1 },               // 物体の位置・高さ、目の位置
    mask: 1, scrX: 16, scrOn: true, rayAll: 0,       // 紙・スクリーン（ステップ4・5）
    data: [], gmode: 0,                              // 写像公式の記録とグラフ（ステップ6）
    theta: 0, fplane: false,                         // 平行光線（ステップ1）
    N: 2, cc: false, normals: true,                  // プリズム（ステップ0）
    nr: 9, allDir: true, princ: false,               // 光線の表示（ステップ2）
    pw: -0.125, par: false, back: true, trk: [],     // 凹レンズ（ステップ9）
    selY: null,                                      // 物体の矢印のうち、光を出す点の高さ（null なら先端）
    emitY: 4,                                        // ステップ5で光を出す点の高さ
    recOn: true, scrImg: false, sweep: null
  };
}
export function resetST() {
  for (const k of Object.keys(ST)) delete ST[k];
  Object.assign(ST, base());
}

// 進行状況。pred は「問いかけのみ」のステップで選んだ予想（ステップ id → 選択肢番号）
// R：光が点から進んだ道のり（cm）。アニメーション中は 0 から増え、操作中・終了後は Infinity（すべての線を表示）
export const app = { step: 0, picked: null, revealed: false, sub: { picked: null, revealed: false }, drag: null, pred: {}, R: Infinity, animStart: null };

export const SPEED = 20;   // 光が進むアニメーションの速さ（cm/秒）
export function startAnim() { app.animStart = performance.now(); app.R = 0; }
export function stopAnim() { app.animStart = null; app.R = Infinity; }
