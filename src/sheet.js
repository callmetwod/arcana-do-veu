// Os atributos da partida em números, para a tela de pausa.
import { weaponSpec } from './rules.js';

// Passo base da personagem, em casas por segundo, e alcance base para recolher itens.
export const STEP = 4.3;
export const PICKUP = 2.3;

// `healing` é o quanto a cura vale agora (presságio e pressão da partida).
export function sheet(s, weapon, { hp = s.hp, healing = 1, locale = 'pt-BR' } = {}) {
  const spec = weaponSpec(weapon, s);
  const n = (v, digits = 1) => v.toLocaleString(locale, { maximumFractionDigits: digits });
  const pct = (v) => `${n(v * 100, 0)}%`;
  const rows = [
    ['Vida', `${n(Math.ceil(hp), 0)} / ${n(s.hp, 0)}`],
    ['Cura por segundo', n(s.regen * healing)],
    ['Dano por golpe', n(spec.damage)],
    // Cartas em órbita não disparam: o que conta é o intervalo entre cortes no mesmo alvo.
    weapon === 'orbita'
      ? ['Intervalo entre cortes', `${n(spec.cooldown, 2)} s`]
      : ['Ataques por segundo', n(1 / spec.cooldown, 2)],
    ['Projéteis por vez', n(spec.amount, 0)],
    ['Chance de crítico', pct(s.crit)],
    ['Velocidade', n(STEP * (1 + s.speed))],
    ['Armadura', pct(s.armor)],
    ['Esquiva', pct(s.dodge)],
    ['Alcance de coleta', n(PICKUP * (1 + s.magnet))],
    ['Bônus de experiência', `+${pct(s.xp)}`],
  ];
  return rows;
}
