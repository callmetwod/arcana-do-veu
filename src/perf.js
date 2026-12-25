// Modo leve: menos pixels, partículas e inimigos em celulares modestos.
import { loadSave } from './save.js';

export const decideLite = (quality, memory, wasSlow) =>
  quality === 'leve' || (quality === 'auto' && (wasSlow || memory <= 4));

function initial() {
  try {
    const save = loadSave(window.localStorage);
    return decideLite(save.quality, navigator.deviceMemory || 8, save.slow);
  } catch {
    return false;
  }
}
export const perf = { lite: typeof window !== 'undefined' && initial() };

// Avisa quando o jogo fica abaixo de 40 quadros por segundo por duas janelas seguidas.
export function createMonitor(windowSeconds = 3, minFps = 40) {
  let time = 0;
  let frames = 0;
  let bad = 0;
  return (dt) => {
    time += dt;
    frames++;
    if (time < windowSeconds) return false;
    bad = frames / time < minFps ? bad + 1 : 0;
    time = 0;
    frames = 0;
    return bad === 2;
  };
}
