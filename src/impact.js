// O peso dos golpes: parada de um instante, tremor, vibração e som. Pouco nos golpes comuns,
// mais nos raros, para o que é grande parecer grande.
export const IMPACT = {
  hurt: { shake: 0.45, stop: 0.04, buzz: 35 },
  elite: { shake: 0.3, stop: 0.05, buzz: 20 },
  boss: { shake: 0.9, stop: 0.14, buzz: [40, 60, 90] },
  level: { buzz: 15 },
};

export function impact(game, kind, buzz = true, device = globalThis.navigator) {
  const feel = IMPACT[kind];
  if (feel.shake) game.shake = Math.max(game.shake || 0, feel.shake);
  if (feel.stop) game.stop = Math.max(game.stop || 0, feel.stop);
  if (buzz && feel.buzz) device?.vibrate?.(feel.buzz);
}

// Deixa passar um aviso a cada `gap` ms, para uma horda não virar chiado.
export function throttle(gap, now = () => performance.now()) {
  let last = -Infinity;
  return () => {
    const time = now();
    if (time - last < gap) return false;
    last = time;
    return true;
  };
}

// Pegar várias gemas em seguida sobe o tom, um degrau por gema, até um teto.
export function streak(window = 450, top = 12, now = () => performance.now()) {
  let last = -Infinity,
    step = 0;
  return () => {
    const time = now();
    step = time - last < window ? Math.min(top, step + 1) : 0;
    last = time;
    return step;
  };
}
