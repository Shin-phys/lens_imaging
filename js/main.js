// 起動とアニメーションのループ
import { V, ST, app, SPEED, startAnim } from './state.js';
import { STEPS } from './steps.js';
import { tick } from './actions.js';
import { bg } from './draw.js';
import { drawGraph } from './graph.js';
import { initUI, go, readouts } from './ui.js';

const cv = document.getElementById('cv'), cx = cv.getContext('2d');
const gv = document.getElementById('gv'), gx = gv.getContext('2d');

function fit() {
  V.dpr = Math.min(2, window.devicePixelRatio || 1);
  const r = cv.getBoundingClientRect(); V.W = r.width; V.H = r.height; cv.width = V.W * V.dpr; cv.height = V.H * V.dpr;
  const q = gv.getBoundingClientRect(); V.GW = q.width; V.GH = q.height; gv.width = V.GW * V.dpr; gv.height = V.GH * V.dpr;
}
new ResizeObserver(fit).observe(cv);
new ResizeObserver(fit).observe(gv);

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (V.W > 0) {
    const st = STEPS[app.step];
    V.K = V.W / (V.x1 - V.x0);
    if (tick(dt)) startAnim();
    // 光が進んだ道のり：操作中・なぞり中はすべての線、止めたら 0 から伸ばす
    if (app.drag || ST.sweep) app.R = Infinity;
    else if (app.animStart != null) {
      app.R = (now - app.animStart) / 1000 * SPEED;
      if (app.R > 150) { app.animStart = null; app.R = Infinity; }
    }
    bg(cx); st.draw(cx);
    if (st.graph) drawGraph(gx);
    readouts();
  }
  requestAnimationFrame(frame);
}

initUI(fit);
const m = location.hash.match(/^#s(\d)$/);
go(m ? +m[1] : 0, fit);
fit();
requestAnimationFrame(frame);
