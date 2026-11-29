// screens.js — everything that is not the fight itself: the title menu,
// character select, the health-bar HUD, round banners, pause and the
// match-end screen. Layout constants are exported so main.js can turn
// mouse clicks into the same choices the keyboard makes.

import { VIEW_W, VIEW_H, FLOOR_Y, INTRO_ROUND, ROUNDS_TO_WIN } from './settings.js';
import { FIGHTERS } from './fighters.js';
import { drawFighter, drawStage } from './art.js';

export const TITLE_MENU = [
  { id: 'cpu', label: 'VS CPU', y: 330 },
  { id: 'friend', label: 'VS FRIEND', y: 378 },
  { id: 'help', label: 'HOW TO PLAY', y: 426 },
];

export const END_MENU = [
  { id: 'rematch', label: 'REMATCH', y: 356 },
  { id: 'title', label: 'TITLE SCREEN', y: 402 },
];

export const SELECT_CARDS = FIGHTERS.map((f, i) => ({
  fighter: f,
  x: 150 + i * 360,
  y: 124,
  w: 300,
  h: 356,
}));

function bigText(ctx, text, x, y, size, fill, strokeWidth = 8) {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = 'rgba(5,8,20,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function smallText(ctx, text, x, y, size, fill, align = 'center', weight = 600) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// --- HUD -------------------------------------------------------------------

function healthBar(ctx, f, x, y, w, mirrored, label) {
  const frac = Math.max(0, f.hp / f.maxHp);
  const ghost = Math.max(0, f.ghostHp / f.maxHp);
  ctx.fillStyle = 'rgba(8,10,22,0.82)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  ctx.fillStyle = '#3a0f1e';
  ctx.fillRect(x, y, w, 20);
  const gw = w * ghost;
  ctx.fillStyle = '#f4f6ff';
  ctx.fillRect(mirrored ? x + w - gw : x, y, gw, 20);
  const bw = w * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, frac > 0.3 ? '#37e08b' : '#ff5d5d');
  grad.addColorStop(1, frac > 0.3 ? '#b8f53d' : '#ffb03a');
  ctx.fillStyle = grad;
  ctx.fillRect(mirrored ? x + w - bw : x, y, bw, 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i += 1) {
    const tx = x + (w / 10) * i;
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx, y + 20);
    ctx.stroke();
  }
  // Round pips under the bar.
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    const px = mirrored ? x + w - 10 - i * 20 : x + 10 + i * 20;
    ctx.beginPath();
    ctx.arc(px, y + 34, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < f.wins ? '#ffd94d' : 'rgba(255,255,255,0.22)';
    ctx.fill();
  }
  // Special-move charge: a small lightning pip that lights when ready.
  const ready = f.specialCd <= 0;
  const sx = mirrored ? x + w - 62 : x + 62;
  ctx.fillStyle = ready ? '#7df2ff' : 'rgba(255,255,255,0.25)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ready ? '⚡ SPECIAL' : '· · ·', sx, y + 35);
  smallText(ctx, label, mirrored ? x + w : x, y - 14, 15, '#eaf2ff', mirrored ? 'right' : 'left', 800);
}

export function drawHud(ctx, match, modeLabel) {
  const [a, b] = match.fighters;
  healthBar(ctx, a, 36, 34, 356, false, `P1 · ${a.def.name}`);
  healthBar(ctx, b, VIEW_W - 36 - 356, 34, 356, true, `${modeLabel} · ${b.def.name}`);

  // Timer in the middle.
  const t = Math.ceil(match.timer);
  ctx.fillStyle = 'rgba(8,10,22,0.85)';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 48, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = t <= 10 ? '#ff5d5d' : '#ffd94d';
  ctx.lineWidth = 3;
  ctx.stroke();
  bigText(ctx, String(t), VIEW_W / 2, 50, 26, t <= 10 ? '#ff8a8a' : '#ffffff', 4);
  smallText(ctx, `ROUND ${match.round}`, VIEW_W / 2, 90, 13, 'rgba(220,232,255,0.8)', 'center', 700);
}

export function drawBanner(ctx, match) {
  const cx = VIEW_W / 2;
  const cy = 210;
  if (match.phase === 'intro') {
    if (match.phaseT < INTRO_ROUND) {
      const s = 1 + Math.max(0, 0.25 - match.phaseT) * 1.2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      bigText(ctx, `ROUND ${match.round}`, 0, 0, 64, '#ffffff');
      ctx.restore();
    } else {
      bigText(ctx, 'FIGHT!', cx, cy, 84, '#ffd94d', 10);
    }
  } else if (match.phase === 'roundEnd') {
    if (match.endReason === 'ko') {
      bigText(ctx, 'K.O.', cx, cy, 110, '#ff5d5d', 12);
    } else {
      bigText(ctx, 'TIME UP', cx, cy, 72, '#ffffff');
    }
    if (match.roundWinner) {
      bigText(ctx, `${match.roundWinner.def.name} TAKES THE ROUND`, cx, cy + 74, 26, '#ffe9a8', 6);
    } else {
      bigText(ctx, 'DRAW', cx, cy + 74, 26, '#ffe9a8', 6);
    }
  }
}

// --- Title -----------------------------------------------------------------

export function drawTitle(ctx, ui, time) {
  drawStage(ctx, time);
  ctx.fillStyle = 'rgba(6,8,20,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Two silhouettes facing off behind the logo.
  const pose = (def, x, facing) => ({
    def, x, y: FLOOR_Y, facing, state: 'idle', attack: null, stun: 0,
    crouching: false, blocking: false, walkPhase: 0, stateT: 0, specialCd: 0,
  });
  drawFighter(ctx, pose(FIGHTERS[0], 300, 1), time);
  drawFighter(ctx, pose(FIGHTERS[1], 660, -1), time);

  bigText(ctx, 'ROOFTOP', VIEW_W / 2, 108, 76, '#7df2ff', 10);
  bigText(ctx, 'RUMBLE', VIEW_W / 2, 178, 92, '#ffd94d', 12);
  smallText(ctx, 'a two-player fighting game · one keyboard, two tempers', VIEW_W / 2, 238, 17, '#dbe7ff');

  for (const item of TITLE_MENU) {
    const active = ui.menuIndex === TITLE_MENU.indexOf(item);
    if (active) {
      ctx.fillStyle = 'rgba(255,217,77,0.16)';
      ctx.fillRect(VIEW_W / 2 - 170, item.y - 22, 340, 44);
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2;
      ctx.strokeRect(VIEW_W / 2 - 170, item.y - 22, 340, 44);
    }
    bigText(ctx, item.label, VIEW_W / 2, item.y, 30, active ? '#ffffff' : 'rgba(219,231,255,0.75)', 5);
  }

  smallText(ctx, 'P1  A/D move · W jump · S crouch · F jab · G kick · H special', VIEW_W / 2, 478, 15, 'rgba(219,231,255,0.85)');
  smallText(ctx, 'P2  ←/→ move · ↑ jump · ↓ crouch · , jab · . kick · / special    ·    hold away to block', VIEW_W / 2, 502, 15, 'rgba(219,231,255,0.85)');
  smallText(ctx, 'P pause · M mute · R restart', VIEW_W / 2, 524, 13, 'rgba(219,231,255,0.6)');
}

// --- Character select --------------------------------------------------------

function statBar(ctx, x, y, w, label, frac) {
  smallText(ctx, label, x, y, 12, 'rgba(219,231,255,0.85)', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 62, y - 5, w, 10);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(x + 62, y - 5, w * Math.max(0.05, Math.min(1, frac)), 10);
}

export function drawSelect(ctx, ui, time) {
  drawStage(ctx, time);
  ctx.fillStyle = 'rgba(6,8,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(ctx, 'CHOOSE YOUR FIGHTER', VIEW_W / 2, 64, 42, '#ffffff', 8);
  smallText(ctx, ui.mode === 'cpu' ? 'P1 picks first, then the CPU answers' : 'P1 picks first, then P2', VIEW_W / 2, 100, 16, '#dbe7ff');

  SELECT_CARDS.forEach((card, i) => {
    const f = card.fighter;
    const pickedByP1 = ui.pick1 === i;
    const pickedByP2 = ui.pick2 === i;
    const hovered = (ui.turn === 1 && ui.cursor1 === i) || (ui.turn === 2 && ui.cursor2 === i);
    ctx.fillStyle = 'rgba(10,14,32,0.88)';
    ctx.fillRect(card.x, card.y, card.w, card.h);
    ctx.strokeStyle = pickedByP1 ? '#7df2ff' : pickedByP2 ? '#ff8ac2' : hovered ? '#ffd94d' : 'rgba(160,190,255,0.4)';
    ctx.lineWidth = hovered || pickedByP1 || pickedByP2 ? 4 : 2;
    ctx.strokeRect(card.x, card.y, card.w, card.h);

    const pose = {
      def: f, x: card.x + card.w / 2, y: card.y + 208, groundY: card.y + 208, facing: 1,
      state: 'idle', attack: null, stun: 0, crouching: false, blocking: false,
      walkPhase: 0, stateT: 0, specialCd: 0,
    };
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.scale(1.35, 1.35);
    ctx.translate(-pose.x, -pose.y);
    drawFighter(ctx, pose, time + i * 1.7);
    ctx.restore();

    bigText(ctx, f.name, card.x + card.w / 2, card.y + 238, 30, '#ffffff', 5);
    smallText(ctx, f.title, card.x + card.w / 2, card.y + 262, 14, '#ffd94d');
    statBar(ctx, card.x + 26, card.y + 284, 120, 'SPEED', f.walkSpeed / 300);
    statBar(ctx, card.x + 26, card.y + 302, 120, 'POWER', f.moves.heavy.damage / 16);
    statBar(ctx, card.x + 26, card.y + 320, 120, 'HEALTH', f.health / 130);
    smallText(ctx, `${f.moves.light.label} · ${f.moves.heavy.label} · ${f.moves.special.label}`, card.x + card.w / 2, card.y + card.h - 14, 12.5, 'rgba(219,231,255,0.85)');

    if (pickedByP1) bigText(ctx, 'P1', card.x + 34, card.y + 26, 22, '#7df2ff', 4);
    if (pickedByP2) bigText(ctx, ui.mode === 'cpu' ? 'CPU' : 'P2', card.x + card.w - 40, card.y + 26, 22, '#ff8ac2', 4);
  });

  smallText(ctx, 'A/D or ←/→ choose · Enter or F confirm · Esc back', VIEW_W / 2, 506, 15, 'rgba(219,231,255,0.85)');
}

// --- Help, pause, match end --------------------------------------------------

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(6,8,20,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(ctx, 'HOW TO PLAY', VIEW_W / 2, 86, 44, '#ffffff', 8);
  const lines = [
    ['Goal', 'Win two rounds. Drain the other bar, or lead when time runs out.'],
    ['P1', 'A / D walk · W jump · S crouch · F jab · G kick · H special'],
    ['P2', '← / → walk · ↑ jump · ↓ crouch · , jab · . kick · / special'],
    ['Block', 'Hold away from your opponent. Blocked specials still chip 1.'],
    ['Jab', 'Fast, short reach. Interrupts slower moves.'],
    ['Kick', 'Slow, long reach, big damage and knockback.'],
    ['Special', 'Kairo fires a wave; Bruna rushes. Watch the ⚡ charge pip.'],
    ['Air', 'Jump, then jab or kick in the air.'],
    ['System', 'P pause · M mute · R restart · Esc back'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 150 + i * 38;
    smallText(ctx, head, 250, y, 17, '#ffd94d', 'right', 800);
    smallText(ctx, body, 272, y, 17, '#eaf2ff', 'left', 500);
  });
  smallText(ctx, 'Enter or Esc to go back', VIEW_W / 2, 512, 15, 'rgba(219,231,255,0.8)');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6,8,20,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(ctx, 'PAUSED', VIEW_W / 2, 240, 56, '#ffffff', 8);
  smallText(ctx, 'P or Esc resume · R restart match · Q quit to title', VIEW_W / 2, 300, 17, '#dbe7ff');
}

export function drawMatchEnd(ctx, match, ui, modeLabel) {
  ctx.fillStyle = 'rgba(6,8,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const winner = match.matchWinner;
  bigText(ctx, `${winner.def.name} WINS`, VIEW_W / 2, 196, 66, '#ffd94d', 10);
  smallText(ctx, `${winner.def.title} · ${match.fighters[0].wins} – ${match.fighters[1].wins}`, VIEW_W / 2, 248, 20, '#eaf2ff');
  smallText(ctx, modeLabel === 'CPU' && winner === match.fighters[1] ? 'The CPU keeps the roof tonight.' : 'The roof is yours.', VIEW_W / 2, 282, 16, 'rgba(219,231,255,0.85)');
  for (const item of END_MENU) {
    const active = ui.endIndex === END_MENU.indexOf(item);
    if (active) {
      ctx.fillStyle = 'rgba(255,217,77,0.16)';
      ctx.fillRect(VIEW_W / 2 - 170, item.y - 22, 340, 44);
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2;
      ctx.strokeRect(VIEW_W / 2 - 170, item.y - 22, 340, 44);
    }
    bigText(ctx, item.label, VIEW_W / 2, item.y, 28, active ? '#ffffff' : 'rgba(219,231,255,0.75)', 5);
  }
}
