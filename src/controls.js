// Arraste em qualquer lugar da tela, ou use WASD e as setas.
import { $ } from './utils.js';

export const keys = {};
export const stick = { x: 0, y: 0 };

let pid = null,
  ox = 0,
  oy = 0;
const joy = $('joy'),
  knob = $('knob');
export function endStick() {
  pid = null;
  stick.x = stick.y = 0;
  joy.hidden = true;
}
export function initControls({ canPlay, onPause }) {
  $('three').addEventListener('pointerdown', (e) => {
    if (!canPlay() || pid !== null) return;
    pid = e.pointerId;
    const r = $('app').getBoundingClientRect();
    ox = e.clientX - r.left;
    oy = e.clientY - r.top;
    joy.hidden = false;
    joy.style.left = ox + 'px';
    joy.style.top = oy + 'px';
    knob.style.transform = '';
    try {
      $('three').setPointerCapture(pid);
    } catch {
      // Alguns navegadores recusam a captura; o arraste funciona sem ela.
    }
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const r = $('app').getBoundingClientRect();
    let x = (e.clientX - r.left - ox) / 44,
      y = (e.clientY - r.top - oy) / 44;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    stick.x = x;
    stick.y = y;
    knob.style.transform = `translate(${x * 36}px,${y * 36}px)`;
  });
  addEventListener('pointerup', (e) => {
    if (e.pointerId === pid) endStick();
  });
  addEventListener('pointercancel', (e) => {
    if (e.pointerId === pid) endStick();
  });
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Escape') onPause();
  });
  addEventListener('keyup', (e) => (keys[e.code] = false));
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    endStick();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onPause();
  });
  addEventListener('arcana:hold', (e) => {
    if (e.detail) onPause();
  });
  $('pause').onclick = onPause;
}
