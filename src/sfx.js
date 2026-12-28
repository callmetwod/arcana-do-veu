// Os sons dos golpes, montados com o sintetizador de audio.js.
import { beep, noise } from './audio.js';
import { streak, throttle } from './impact.js';
import { rand } from './utils.js';

const canHit = throttle(70),
  canKill = throttle(55),
  canCrack = throttle(110),
  gems = streak();

export const sfx = {
  hit() {
    if (canHit()) noise(0.035, 0.035, 2600);
  },
  kill() {
    if (!canKill()) return;
    noise(0.09, 0.05, 900);
    beep(260 + rand(0, 90), 0.08, 'triangle', 0.035, -120);
  },
  heavy() {
    noise(0.3, 0.16, 420);
    beep(110, 0.34, 'sine', 0.16, -70);
  },
  hurt() {
    noise(0.12, 0.09, 700);
    beep(150, 0.18, 'sawtooth', 0.06, -90);
  },
  // Pedra rachando: o estalo seco, o desmoronar e o baque grave.
  crack() {
    if (!canCrack()) return;
    noise(0.05, 0.1, 3200);
    noise(0.34, 0.12, 520);
    beep(85, 0.22, 'sine', 0.1, -35);
  },
  prayer() {
    beep(660, 0.35, 'sine', 0.035, 200);
    beep(990, 0.45, 'sine', 0.02, 60);
  },
  gem() {
    beep(740 * 1.06 ** gems(), 0.05, 'sine', 0.025, 260);
  },
};
