// 選択肢に添える小さなイメージ図（SVG の文字列）。steps.js の chImg で使う

// ステップ4：スクリーンを正面から見た図（像は倒立なので、物体の先端＝赤が下）
// part：[上端y, 高さ]（null は何も映らない）、op：明るさ
function screen(id, part, op = 1) {
  const bar = part
    ? `<rect x="25" y="${part[0]}" width="10" height="${part[1]}" fill="url(#${id})" opacity="${op}"/>`
    : '';
  return `<svg class="cimg" viewBox="0 0 60 60" width="56" height="56" aria-hidden="true">
<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="12" x2="0" y2="48">
<stop offset="0" stop-color="hsl(230,90%,62%)"/><stop offset=".5" stop-color="hsl(115,85%,50%)"/><stop offset="1" stop-color="hsl(0,90%,58%)"/></linearGradient></defs>
<rect x="2" y="2" width="56" height="56" rx="5" fill="#07090c"/>${bar}</svg>`;
}
export const MASK_IMGS = [
  screen('cm0', [30, 18]),        // 像の上半分が消える（下半分だけ残る）
  screen('cm1', [12, 18]),        // 像の下半分が消える（上半分だけ残る）
  screen('cm2', [12, 36], 0.4),   // 像全体が映るが暗い
  screen('cm3', null)             // 像が消える
];

// ステップ8：左が物体（橙）、右が像（緑）。len：像の長さ（負なら倒立）
function arrow(x, y0, len, col, dash) {
  const y1 = y0 - len, d = Math.sign(len);
  return `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1 + d * 5}" stroke="${col}" stroke-width="3" ${dash ? 'stroke-dasharray="4 3"' : ''}/>
<path d="M${x} ${y1} L${x - 5} ${y1 + d * 8} L${x + 5} ${y1 + d * 8} Z" fill="${col}"/>`;
}
function pair(len) {
  return `<svg class="cimg" viewBox="0 0 60 60" width="56" height="56" aria-hidden="true">
<line x1="4" y1="32" x2="56" y2="32" stroke="#8a929c" stroke-width="1"/>
${arrow(16, 32, 20, '#e8590c')}${arrow(42, 32, len, '#2f9e77')}
<text x="16" y="58" font-size="9" text-anchor="middle" fill="#8a929c">物体</text><text x="42" y="58" font-size="9" text-anchor="middle" fill="#8a929c">像</text></svg>`;
}
export const CONCAVE_IMGS = [pair(-20), pair(27), pair(10)];
