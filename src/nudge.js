// "Faltou pouco": o objetivo mais perto de ser cumprido, mostrado no fim da partida.
import { GOALS, progressOf, isDone } from './goals.js';
import { SKINS, skinOpen, skinProgress, skinTask } from './skins.js';
import { infiniteOpen } from './save.js';

const NEAR = 0.6;
const left = {
  runs: (n) => (n === 1 ? 'Falta 1 partida' : `Faltam ${n} partidas`),
  kills: (n) => `Faltam ${n} espíritos`,
  inf: (n) => `Faltam ${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')} no infinito`,
  goal: (n) => `Faltam ${n}`,
};

export function nextAim(save, char) {
  const infinite = infiniteOpen(save);
  const skins = SKINS.filter((s) => !skinOpen(s, save, char.id))
    .filter((s) => s.stat !== 'inf' || infinite)
    .map((s) => {
      const got = skinProgress(s, save, char.id);
      return {
        name: s.n,
        task: skinTask(s, char.n),
        got,
        target: s.target,
        left: left[s.stat](s.target - got),
        skin: s.id,
      };
    });
  const goals = GOALS.filter((g) => !isDone(g, save) && (g.id !== 'infinito' || infinite)).map(
    (g) => ({
      name: g.n,
      task: g.d,
      got: progressOf(g, save),
      target: g.target,
      left: left.goal(g.target - progressOf(g, save)),
    }),
  );
  // Só vale o que já começou; em caso de empate, a skin da cartomante usada.
  const best = [...skins, ...goals]
    .filter((a) => a.got > 0)
    .sort((a, b) => b.got / b.target - a.got / a.target)[0];
  return best ? { ...best, near: best.got / best.target >= NEAR } : null;
}
