// world.js — the fight itself: two fighters, their states, strikes,
// blocks, projectiles, rounds and the timer. Pure simulation at a fixed
// 60 Hz step; art.js draws whatever this file decides. stepMatch returns
// a list of event names ('hit-heavy', 'block', 'ko', ...) for the sound.

import {
  VIEW_W, FLOOR_Y, STAGE_LEFT, STAGE_RIGHT, GRAVITY, JUMP_VY, AIR_DRIFT,
  ROUND_SECONDS, ROUNDS_TO_WIN, INTRO_ROUND, INTRO_FIGHT, KO_HOLD, TIMEUP_HOLD,
  HITSTOP_LIGHT, HITSTOP_HEAVY, SHAKE_HEAVY, SHAKE_KO,
  BODY_W, BODY_H, CROUCH_H, PUSH_GAP,
  CHIP_SPECIAL, BLOCKSTUN, HITSTUN_LIGHT, HITSTUN_HEAVY,
  KNOCKBACK_LIGHT, KNOCKBACK_HEAVY,
  SPECIAL_COOLDOWN, PROJECTILE_SPEED, PROJECTILE_LIFE,
} from './settings.js';
import { fighterById } from './fighters.js';

function makeFighter(def, x, facing) {
  return {
    def,
    x, y: FLOOR_Y, vx: 0, vy: 0,
    facing,
    hp: def.health, maxHp: def.health,
    ghostHp: def.health,       // the white "recent damage" bar chases hp
    state: 'idle',             // idle|walk|crouch|attack|hit|block|ko|win
    stateT: 0,                 // seconds in the current state
    attack: null,              // { move, frame, hasHit } while striking
    stun: 0,                   // seconds of hit/block stun left
    specialCd: 0,
    crouching: false,
    blocking: false,
    wins: 0,
    walkPhase: 0,              // leg-swing clock for the artist
  };
}

export function createMatch(p1Id, p2Id) {
  const match = {
    fighters: [
      makeFighter(fighterById(p1Id), VIEW_W * 0.32, 1),
      makeFighter(fighterById(p2Id), VIEW_W * 0.68, -1),
    ],
    projectiles: [],
    particles: [],
    phase: 'intro',            // intro|fight|roundEnd|matchEnd
    phaseT: 0,
    round: 1,
    timer: ROUND_SECONDS,
    roundWinner: null,
    matchWinner: null,
    endReason: null,           // 'ko' | 'time'
    hitstop: 0,
    shake: 0,
    events: [],
  };
  return match;
}

function resetRound(match) {
  const [a, b] = match.fighters;
  for (const [f, x, facing] of [[a, VIEW_W * 0.32, 1], [b, VIEW_W * 0.68, -1]]) {
    f.x = x; f.y = FLOOR_Y; f.vx = 0; f.vy = 0; f.facing = facing;
    f.hp = f.maxHp; f.ghostHp = f.maxHp;
    f.state = 'idle'; f.stateT = 0; f.attack = null; f.stun = 0;
    f.specialCd = 0; f.crouching = false; f.blocking = false;
  }
  match.projectiles.length = 0;
  match.timer = ROUND_SECONDS;
  match.roundWinner = null;
  match.endReason = null;
  match.phase = 'intro';
  match.phaseT = 0;
}

function burst(match, x, y, colour, count, speed, size) {
  for (let i = 0; i < count; i += 1) {
    const ang = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    match.particles.push({
      x, y,
      vx: Math.cos(ang) * v,
      vy: Math.sin(ang) * v - 60,
      life: 0, maxLife: 0.28 + Math.random() * 0.3,
      colour, size: size * (0.6 + Math.random() * 0.9),
    });
  }
}

function dust(match, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    match.particles.push({
      x: x + (Math.random() - 0.5) * 30, y,
      vx: (Math.random() - 0.5) * 120,
      vy: -20 - Math.random() * 50,
      life: 0, maxLife: 0.35 + Math.random() * 0.3,
      colour: 'rgba(200,205,225,0.5)', size: 3 + Math.random() * 4,
    });
  }
}

function startAttack(f, moveKey, events) {
  const move = f.def.moves[moveKey];
  f.attack = { move, moveKey, frame: 0, hasHit: false };
  f.state = 'attack';
  f.stateT = 0;
  if (moveKey === 'special') {
    f.specialCd = SPECIAL_COOLDOWN;
    events.push('special');
  } else {
    events.push('whiff');
  }
}

function bodyHeight(f) {
  return f.crouching ? CROUCH_H : BODY_H;
}

// Does an active strike from `att` reach `def` right now?
function strikeConnects(att, def, move) {
  const dx = (def.x - att.x) * att.facing;      // distance in facing terms
  if (dx < -10 || dx > move.reach + BODY_W / 2) return false;
  const strikeY = att.y - 78;                    // chest height of the striker
  const top = def.y - bodyHeight(def);
  return strikeY > top - 26 && strikeY < def.y + 6;
}

function applyHit(match, att, def, move, isSpecial, events) {
  const blocked = def.blocking && def.y >= FLOOR_Y - 1 && def.state !== 'attack';
  const hitX = def.x - att.facing * (BODY_W / 2);
  const hitY = def.y - bodyHeight(def) * 0.62;
  if (blocked) {
    const chip = isSpecial ? CHIP_SPECIAL : 0;
    def.hp = Math.max(1, def.hp - chip);         // chip never kills
    def.stun = BLOCKSTUN;
    def.state = 'block';
    def.stateT = 0;
    def.vx = att.facing * KNOCKBACK_LIGHT * 0.7;
    burst(match, hitX, hitY, '#9fe8ff', 7, 260, 3);
    match.hitstop = Math.max(match.hitstop, HITSTOP_LIGHT);
    events.push('block');
    return;
  }
  const heavy = move.damage >= 11;
  def.hp = Math.max(0, def.hp - move.damage);
  def.stun = heavy ? HITSTUN_HEAVY : HITSTUN_LIGHT;
  def.state = 'hit';
  def.stateT = 0;
  def.attack = null;
  def.vx = att.facing * (heavy ? KNOCKBACK_HEAVY : KNOCKBACK_LIGHT);
  if (def.y < FLOOR_Y - 1) def.vy = Math.min(def.vy, -180); // juggle pop
  burst(match, hitX, hitY, heavy ? '#ffd94d' : '#fff3b0', heavy ? 16 : 10, heavy ? 420 : 320, heavy ? 4 : 3);
  match.hitstop = Math.max(match.hitstop, heavy ? HITSTOP_HEAVY : HITSTOP_LIGHT);
  if (heavy) match.shake = Math.max(match.shake, SHAKE_HEAVY);
  events.push(heavy ? 'hit-heavy' : 'hit-light');
}

function endRound(match, winner, reason, events) {
  match.phase = 'roundEnd';
  match.phaseT = 0;
  match.roundWinner = winner;
  match.endReason = reason;
  const [a, b] = match.fighters;
  if (winner === null) { a.wins += 1; b.wins += 1; }  // a draw honours both
  else winner.wins += 1;
  const loser = winner === a ? b : a;
  if (reason === 'ko') {
    loser.state = 'ko';
    loser.stateT = 0;
    loser.vx = (winner ? winner.facing : 1) * 240;
    loser.vy = -260;
    match.shake = Math.max(match.shake, SHAKE_KO);
    events.push('ko');
  } else {
    events.push('timeup');
  }
  if (winner) { winner.state = 'win'; winner.stateT = 0; winner.attack = null; }
}

function stepFighter(match, f, foe, input, dt, events) {
  f.stateT += dt;
  f.specialCd = Math.max(0, f.specialCd - dt);
  f.ghostHp = Math.max(f.hp, f.ghostHp - dt * 14);

  const grounded = f.y >= FLOOR_Y - 1;
  f.blocking = Boolean(input.block) && grounded && f.stun <= 0 && !f.attack;

  if (f.state === 'ko') {
    // The fallen keep sliding and settling.
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR_Y) { f.y = FLOOR_Y; f.vy = 0; }
    f.x += f.vx * dt;
    f.vx *= Math.pow(0.02, dt);
    f.x = clampStage(f.x);
    return;
  }

  // --- an attack in flight -------------------------------------------------
  if (f.attack) {
    const atk = f.attack;
    atk.frame += 1;
    const m = atk.move;
    if (m.kind === 'rush' && atk.frame > m.startup && atk.frame <= m.startup + m.active) {
      f.x += f.facing * m.rushSpeed * dt;
      dust(match, f.x - f.facing * 16, FLOOR_Y - 2, 1);
    }
    if (m.kind === 'projectile' && atk.frame === m.startup + 1 && !atk.hasHit) {
      atk.hasHit = true;
      match.projectiles.push({
        x: f.x + f.facing * 34, y: f.y - 82,
        vx: f.facing * PROJECTILE_SPEED,
        owner: f, damage: m.damage, life: PROJECTILE_LIFE,
      });
    }
    const activeNow = atk.frame > m.startup && atk.frame <= m.startup + m.active;
    if (activeNow && !atk.hasHit && m.kind !== 'projectile' && strikeConnects(f, foe, m)) {
      atk.hasHit = true;
      applyHit(match, f, foe, m, atk.moveKey === 'special', events);
    }
    if (atk.frame >= m.startup + m.active + m.recovery) {
      f.attack = null;
      f.state = grounded ? 'idle' : 'air';
      f.stateT = 0;
    }
  }

  // --- stun ----------------------------------------------------------------
  if (f.stun > 0) {
    f.stun -= dt;
    if (f.stun <= 0 && f.state !== 'ko') { f.state = 'idle'; f.stateT = 0; }
  } else if (!f.attack && match.phase === 'fight') {
    // --- fresh inputs -------------------------------------------------------
    if (grounded) {
      f.crouching = Boolean(input.crouch);
      if (input.jump && !f.crouching) {
        f.vy = JUMP_VY;
        f.vx = input.move * f.def.walkSpeed * AIR_DRIFT;
        f.state = 'air';
        f.stateT = 0;
        dust(match, f.x, FLOOR_Y - 2, 5);
        events.push('jump');
      } else if (input.special && f.specialCd <= 0) {
        startAttack(f, 'special', events);
      } else if (input.heavy) {
        startAttack(f, 'heavy', events);
      } else if (input.light) {
        startAttack(f, 'light', events);
      } else if (f.crouching) {
        f.state = 'crouch';
        f.vx = 0;
      } else if (input.move !== 0) {
        f.state = 'walk';
        f.vx = input.move * f.def.walkSpeed;
        f.walkPhase += dt * 9;
      } else {
        f.state = 'idle';
        f.vx = 0;
      }
    } else {
      // Airborne: drift with the stick, one air strike allowed.
      f.vx += (input.move * f.def.walkSpeed * AIR_DRIFT - f.vx) * Math.min(1, dt * 3);
      if (input.heavy) startAttack(f, 'heavy', events);
      else if (input.light) startAttack(f, 'light', events);
    }
  }

  // --- physics ---------------------------------------------------------------
  if (!grounded || f.vy < 0) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      f.vy = 0;
      if (f.state === 'air') { f.state = 'idle'; f.stateT = 0; }
      dust(match, f.x, FLOOR_Y - 2, 4);
      events.push('land');
    }
  }
  f.x += f.vx * dt;
  if (f.stun > 0) f.vx *= Math.pow(0.001, dt);   // knockback bleeds off
  f.x = clampStage(f.x);

  // Face the opponent whenever free to turn.
  if (grounded && !f.attack && f.stun <= 0 && f.state !== 'ko') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
}

function clampStage(x) {
  return Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, x));
}

function stepProjectiles(match, dt, events) {
  const [a, b] = match.fighters;
  for (const p of match.projectiles) {
    p.x += p.vx * dt;
    p.life -= dt;
    const target = p.owner === a ? b : a;
    const dx = Math.abs(p.x - target.x);
    const top = target.y - bodyHeight(target);
    if (p.life > 0 && dx < BODY_W / 2 + 14 && p.y > top - 8 && p.y < target.y) {
      p.life = 0;
      applyHit(match, p.owner, target, { damage: p.damage }, true, events);
    }
    if (p.x < 8 || p.x > VIEW_W - 8) p.life = 0;
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0);
}

function stepParticles(match, dt) {
  for (const p of match.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
  }
  match.particles = match.particles.filter((p) => p.life < p.maxLife);
}

export function stepMatch(match, in1, in2, dt) {
  const events = [];
  match.events = events;
  match.shake = Math.max(0, match.shake - dt * 26);

  if (match.hitstop > 0) {
    match.hitstop -= dt;
    stepParticles(match, dt * 0.25);
    return events;   // the world holds its breath on a landed hit
  }

  match.phaseT += dt;
  const [a, b] = match.fighters;

  if (match.phase === 'intro') {
    if (match.phaseT >= INTRO_ROUND + INTRO_FIGHT) {
      match.phase = 'fight';
      match.phaseT = 0;
      events.push('fight');
    }
  } else if (match.phase === 'fight') {
    match.timer = Math.max(0, match.timer - dt);
    stepFighter(match, a, b, in1, dt, events);
    stepFighter(match, b, a, in2, dt, events);
    stepProjectiles(match, dt, events);

    // Bodies never overlap: shove apart, respecting the walls.
    const gap = b.x - a.x;
    if (Math.abs(gap) < PUSH_GAP && Math.abs(a.y - b.y) < BODY_H) {
      const push = (PUSH_GAP - Math.abs(gap)) / 2 * Math.sign(gap || 1);
      a.x = clampStage(a.x - push);
      b.x = clampStage(b.x + push);
    }

    if (a.hp <= 0 || b.hp <= 0) {
      endRound(match, a.hp <= 0 ? b : a, 'ko', events);
    } else if (match.timer <= 0) {
      endRound(match, a.hp === b.hp ? null : (a.hp > b.hp ? a : b), 'time', events);
    }
  } else if (match.phase === 'roundEnd') {
    // Let the loser settle; the winner holds the pose.
    stepFighter(match, a, b, emptyInput(), dt, events);
    stepFighter(match, b, a, emptyInput(), dt, events);
    const hold = match.endReason === 'ko' ? KO_HOLD : TIMEUP_HOLD;
    if (match.phaseT >= hold) {
      if (a.wins >= ROUNDS_TO_WIN || b.wins >= ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseT = 0;
        match.matchWinner = a.wins > b.wins ? a : b;
        events.push('match-end');
      } else {
        match.round += 1;
        resetRound(match);
        events.push('round');
      }
    }
  }

  stepParticles(match, dt);
  return events;
}

export function emptyInput() {
  return { move: 0, jump: false, crouch: false, block: false, light: false, heavy: false, special: false };
}
