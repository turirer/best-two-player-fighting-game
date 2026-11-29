// shots.js — staged scenes for the entry's screenshots. Each ?shot=
// value builds a frozen, readable moment of the real game (the same
// match state, fighters and HUD the player sees) so the cover shows a
// fight mid-action, then character select, then a KO. main.js renders
// one frame of the scene and raises window.__shotReady for the driver.

import { createMatch } from './world.js';

function sparkBurst(match, x, y) {
  const colours = ['#ffd94d', '#fff3b0', '#ffb03a'];
  for (let i = 0; i < 26; i += 1) {
    const ang = (i / 26) * Math.PI * 2 + (i % 3) * 0.09;
    const vx = Math.cos(ang) * 300;
    const vy = Math.sin(ang) * 300 - 60;
    // Pre-spread along each spark's path at varied distances: the shot
    // is one frozen frame, so the burst must already look burst.
    const travelled = 0.04 + ((i * 37) % 10) / 10 * 0.11;
    match.particles.push({
      x: x + vx * travelled, y: y + vy * travelled,
      vx, vy,
      life: 0.04, maxLife: 0.5,
      colour: colours[i % colours.length],
      size: 3.4 + ((i * 13) % 5) * 0.7,
    });
  }
}

export function makeShotScene(name) {
  if (name === 'title') {
    return { screen: 'title', ui: { menuIndex: 0, mode: 'cpu', pick1: null, pick2: null, cursor1: 0, cursor2: 1, turn: 1, endIndex: 0 }, match: null };
  }
  if (name === 'select') {
    return {
      screen: 'select',
      ui: { menuIndex: 0, mode: 'cpu', pick1: 0, pick2: null, cursor1: 0, cursor2: 1, turn: 2, endIndex: 0 },
      match: null,
    };
  }
  if (name === 'ko') {
    const match = createMatch('kairo', 'bruna');
    const [a, b] = match.fighters;
    match.phase = 'roundEnd';
    match.endReason = 'ko';
    match.roundWinner = a;
    match.round = 3;
    match.timer = 18;
    a.wins = 2;
    b.wins = 1;
    a.x = 430; a.state = 'win'; a.hp = 34; a.ghostHp = 34;
    b.x = 560; b.state = 'ko'; b.hp = 0; b.ghostHp = 0;
    sparkBurst(match, 520, 400);
    return { screen: 'fight', ui: { menuIndex: 0, mode: 'cpu', pick1: 0, pick2: 1, cursor1: 0, cursor2: 1, turn: 2, endIndex: 0 }, match };
  }
  // Default: 'fight' — Kairo's kick lands on Bruna in round 2.
  const match = createMatch('kairo', 'bruna');
  const [a, b] = match.fighters;
  match.phase = 'fight';
  match.round = 2;
  match.timer = 37;
  a.wins = 1;
  a.x = 402;
  a.hp = 68; a.ghostHp = 74;
  a.attack = { move: a.def.moves.heavy, moveKey: 'heavy', frame: a.def.moves.heavy.startup + 2, hasHit: true };
  a.state = 'attack';
  b.x = 492;
  b.hp = 57; b.ghostHp = 71;
  b.state = 'hit';
  b.stun = 0.2;
  sparkBurst(match, 468, 372);
  return { screen: 'fight', ui: { menuIndex: 0, mode: 'cpu', pick1: 0, pick2: 1, cursor1: 0, cursor2: 1, turn: 2, endIndex: 0 }, match };
}
