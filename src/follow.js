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
// Abaixo disso a direção não diz nada: o corpo fica como está, sem tremer.
const FACING = 0.5;

export function createFollower() {
  // A velocidade muda aos poucos: é ela que dá o caminho e a direção, sem solavanco.
  let vx = 0,
    vz = 0,
    walking = false,
    still = 0,
    hold = 0,
    seen = null;
  return {
    reset() {
      vx = vz = still = hold = 0;
      walking = false;
      seen = null;
    },
    // pos é alterado no lugar; devolve se andou, para onde e o quanto vai de lado.
    step(pos, player, dt) {
      const dx = player.x - pos.x,
        dz = player.z - pos.z,
        gap = Math.hypot(dx, dz);
      if (gap > FOLLOW.leap) {
        this.reset();
        pos.x = player.x - 1.2;
        pos.z = player.z + 0.5;
        return { moving: false, side: 0 };
      }
      const stood = seen && Math.hypot(player.x - seen.x, player.z - seen.z) < 0.005;
      still = stood ? still + dt : 0;
      seen = { x: player.x, z: player.z };
      if (gap > FOLLOW.start) walking = true;
      else if (gap < FOLLOW.stop) walking = false;

      let wx = 0,
        wz = 0;
      if (walking) {
        const want = Math.min(FOLLOW.top, 1.5 + (gap - FOLLOW.stop) * 4.5);
        wx = (dx / gap) * want;
        wz = (dz / gap) * want;
      } else if (still >= FOLLOW.rest) {
        // Chega devagar ao lugar de descanso, do lado em que já está.
        const x = player.x + (pos.x > player.x ? SIDE.x : -SIDE.x) - pos.x,
          z = player.z + SIDE.z - pos.z,
          far = Math.hypot(x, z);
        if (far > 0.12) {
          const want = Math.min(2.4, far * 4);
          wx = (x / far) * want;
          wz = (z / far) * want;
        }
      }
      const blend = Math.min(1, dt * 6);
      vx += (wx - vx) * blend;
      vz += (wz - vz) * blend;
      pos.x += vx * dt;
      pos.z += vz * dt;

      // Não entra na personagem.
      const gx = pos.x - player.x,
        gz = pos.z - player.z,
        close = Math.hypot(gx, gz);
      if (close < FOLLOW.near) {
        const push = Math.min(FOLLOW.near - close, 3 * dt);
        pos.x += (close ? gx / close : 1) * push;
        pos.z += (close ? gz / close : 0) * push;
      }
      const speed = Math.hypot(vx, vz);
      // Um passo curto não interrompe o andar: senão quem voa fica subindo e descendo.
      hold = speed > 0.25 ? FOLLOW.linger : Math.max(0, hold - dt);
      return {
        moving: hold > 0,
        heading: speed > FACING ? Math.atan2(vx, vz) : undefined,
        side: vx,
      };
    },
  };
}
