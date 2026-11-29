// ai.js — the CPU opponent. A small decision clock: every fraction of a
// second it picks an intent (close in, strike, guard, hop, back off)
// from the distance and what the player is doing, then holds that
// intent until the next decision. It reads the same input shape the
// keyboard produces, so the world cannot tell them apart.

import { emptyInput } from './world.js';

export function createCpu() {
  return {
    thinkIn: 0,          // seconds until the next decision
    intent: emptyInput(),
    aggression: 0.62,    // how often it presses instead of waiting
  };
}

function toward(me, foe) {
  return foe.x >= me.x ? 1 : -1;
}

export function cpuInput(cpu, me, foe, dt) {
  cpu.thinkIn -= dt;
  if (cpu.thinkIn > 0) return cpu.intent;
  cpu.thinkIn = 0.14 + Math.random() * 0.16;

  const input = emptyInput();
  const dir = toward(me, foe);
  const dist = Math.abs(foe.x - me.x);
  const foeAttacking = Boolean(foe.attack) && foe.attack.frame <= foe.attack.move.startup + foe.attack.move.active;
  const roll = Math.random();

  if (foeAttacking && dist < 130 && roll < 0.55) {
    // Guard: walk away from the blow (which the world reads as a block).
    input.move = -dir;
  } else if (dist > 190) {
    input.move = dir;
    if (roll < 0.16) input.jump = true;
    if (roll > 0.82 && me.specialCd <= 0 && me.def.moves.special.kind === 'projectile') {
      input.special = true;
    }
  } else if (dist > 92) {
    input.move = dir;
    if (roll < 0.3) input.light = true;            // poke while closing
    else if (roll > 0.86 && me.specialCd <= 0) input.special = true;
    else if (roll > 0.78) input.jump = true;
  } else {
    // In striking range: mix the buttons, sometimes just guard or hop.
    if (roll < 0.34) input.light = true;
    else if (roll < 0.55) input.heavy = true;
    else if (roll < 0.66 && me.specialCd <= 0) input.special = true;
    else if (roll < 0.8) input.move = -dir;        // guard / bait
    else if (roll < 0.9) { input.crouch = true; input.light = roll < 0.85; }
    else input.jump = true;
  }

  // A hurt CPU backs off a touch more often; a winning one presses.
  if (me.hp < foe.hp - 25 && roll > cpu.aggression) {
    input.move = -dir;
    input.light = false;
    input.heavy = false;
  }

  cpu.intent = input;
  return input;
}
