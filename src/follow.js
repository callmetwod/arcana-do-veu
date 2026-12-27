// O mascote segue quem joga com vida própria: espera, sai atrás e para a um passo.
export const FOLLOW = {
  start: 2.1,
  stop: 1.4,
  top: 9,
  leap: 9,
  rest: 0.6,
  near: 1.1,
  linger: 0.45,
};
// Onde ele se ajeita quando tudo para: ao lado, para o chapéu não escondê-lo.
const SIDE = { x: 1.4, z: 0.5 };

export function createFollower() {
  const trail = [];
  let walking = false,
    speed = 0,
    still = 0,
    hold = 0,
    seen = null;
  return {
    reset() {
      trail.length = 0;
      walking = false;
      speed = 0;
      still = 0;
      hold = 0;
      seen = null;
    },
    // pos é alterado no lugar; devolve se andou e para onde.
    step(pos, player, dt) {
      const out = this.walk(pos, player, dt);
      // Não entra na personagem.
      const gx = pos.x - player.x,
        gz = pos.z - player.z,
        gap = Math.hypot(gx, gz);
      if (gap < FOLLOW.near) {
        const push = Math.min(FOLLOW.near - gap, 3 * dt);
        pos.x += (gap ? gx / gap : 1) * push;
        pos.z += (gap ? gz / gap : 0) * push;
      }
      // Um passo curto não interrompe o andar: senão quem voa fica subindo e descendo.
      hold = out.moving ? FOLLOW.linger : Math.max(0, hold - dt);
      return { ...out, moving: hold > 0 };
    },
    walk(pos, player, dt) {
      const gap = Math.hypot(player.x - pos.x, player.z - pos.z);
      if (gap > FOLLOW.leap) {
        this.reset();
        pos.x = player.x - 1.2;
        pos.z = player.z + 0.5;
        return { moving: false };
      }
      const stood = seen && Math.hypot(player.x - seen.x, player.z - seen.z) < 0.005;
      still = stood ? still + dt : 0;
      seen = { x: player.x, z: player.z };
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(player.x - last.x, player.z - last.z) > 0.35)
        trail.push({ x: player.x, z: player.z });
      if (trail.length > 30) trail.shift();
      if (gap > FOLLOW.start) walking = true;
      else if (gap < FOLLOW.stop) walking = false;
      const want = walking ? Math.min(FOLLOW.top, 1.5 + (gap - FOLLOW.stop) * 4.5) : 0;
      speed += (want - speed) * Math.min(1, dt * 7);
      if (speed < 0.25) {
        speed = 0;
        if (still < FOLLOW.rest) return { moving: false };
        // Chega devagar ao lugar de descanso, do lado em que já está.
        const x = player.x + (pos.x > player.x ? SIDE.x : -SIDE.x),
          z = player.z + SIDE.z,
          far = Math.hypot(x - pos.x, z - pos.z);
        if (far < 0.12) return { moving: false };
        const hop = Math.min(far, 2.4 * dt);
        pos.x += ((x - pos.x) / far) * hop;
        pos.z += ((z - pos.z) / far) * hop;
        return { moving: true, heading: Math.atan2(x - pos.x, z - pos.z) };
      }
      // Vai pelo caminho que a pessoa fez, descartando o que já passou.
      while (trail.length > 1 && Math.hypot(trail[0].x - pos.x, trail[0].z - pos.z) < 0.45)
        trail.shift();
      const to = gap > FOLLOW.start * 1.8 ? player : trail[0];
      const dx = to.x - pos.x,
        dz = to.z - pos.z,
        d = Math.hypot(dx, dz) || 1,
        move = Math.min(d, speed * dt);
      pos.x += (dx / d) * move;
      pos.z += (dz / d) * move;
      return { moving: true, heading: Math.atan2(dx, dz) };
    },
  };
}
