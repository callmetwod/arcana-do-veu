import assert from 'node:assert/strict';
import { test } from 'node:test';
import { impact, streak, throttle } from '../../src/impact.js';

const device = () => {
  const calls = [];
  return { calls, vibrate: (pattern) => calls.push(pattern) };
};

test('o golpe pesado não é enfraquecido por um leve em seguida', () => {
  const game = {};
  const phone = device();
  impact(game, 'boss', true, phone);
  impact(game, 'hurt', true, phone);
  assert.equal(game.shake, 0.9);
  assert.equal(game.stop, 0.14);
  assert.equal(phone.calls.length, 2);
});

test('com a vibração desligada o celular fica quieto', () => {
  const phone = device();
  impact({}, 'hurt', false, phone);
  assert.deepEqual(phone.calls, []);
});

test('aparelho sem vibração não quebra o jogo', () => {
  impact({}, 'hurt', true, {});
});

test('sons seguidos são limitados e o tom das gemas sobe até o teto', () => {
  let time = 0;
  const can = throttle(70, () => time);
  assert.equal(can(), true);
  time = 30;
  assert.equal(can(), false);
  time = 80;
  assert.equal(can(), true);
  const step = streak(450, 2, () => time);
  assert.deepEqual([step(), step(), step(), step()], [0, 1, 2, 2]);
  time = 1000;
  assert.equal(step(), 0);
});
