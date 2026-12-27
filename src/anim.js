// Movimento dos espíritos: só mexe no tamanho e na posição, então não pesa com muitos na tela.
export const GAITS = {
  brute: 'stomp',
  demanda: 'stomp',
  quebranto: 'stomp',
  diabo: 'stomp',
  crier: 'hop',
  olho: 'hop',
  inveja: 'sway',
  encosto: 'sway',
  encostoMor: 'sway',
};

// y: altura; sy e sx: estica e achata sem mudar o volume; rz: ginga para os lados.
export function mobPose(type, time, phase) {
  const gait = GAITS[type] || 'float';
  const pose = (y, stretch, rz) => ({ y, sy: 1 + stretch, sx: 1 - stretch / 2, rz });
  if (gait === 'stomp') {
    const step = Math.sin(time * 5 + phase);
    return pose(Math.abs(step) * 0.12, (Math.abs(step) - 0.6) * 0.12, step * 0.09);
  }
  if (gait === 'hop') {
    const up = Math.abs(Math.sin(time * 6 + phase));
    return pose(up * 0.35, (up - 0.5) * 0.22, 0);
  }
  if (gait === 'sway') {
    const s = Math.sin(time * 3 + phase);
    return pose(0.02, Math.sin(time * 6 + phase) * 0.04, s * 0.16);
  }
  const wave = Math.sin(time * 4 + phase);
  return pose(0.2 + wave * 0.12, wave * 0.07, Math.sin(time * 2 + phase) * 0.08);
}
