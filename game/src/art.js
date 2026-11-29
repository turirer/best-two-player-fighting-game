// art.js — all of Rooftop Rumble is drawn with canvas paths: a neon
// rooftop at night (kept dark so the fighters own the light), and two
// articulated fighters posed from their state — idle bounce, walk
// cycle, punches and kicks that extend through their active frames,
// a guard you can read, a recoil when hit, and a flat fall for the KO.

import { VIEW_W, VIEW_H, FLOOR_Y } from './settings.js';

// A tiny seeded generator so the skyline is the same every visit.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const rng = seeded(20261129);
const STARS = Array.from({ length: 90 }, () => ({
  x: rng() * VIEW_W, y: rng() * 240, r: 0.6 + rng() * 1.4, tw: rng() * Math.PI * 2,
}));
const BUILDINGS = [];
{
  let x = -20;
  while (x < VIEW_W + 20) {
    const w = 46 + rng() * 80;
    const h = 90 + rng() * 170;
    const windows = [];
    for (let wy = 12; wy < h - 10; wy += 16) {
      for (let wx = 8; wx < w - 8; wx += 13) {
        if (rng() < 0.42) windows.push({ x: wx, y: wy, warm: rng() < 0.7 });
      }
    }
    BUILDINGS.push({ x, w, h, windows });
    x += w + 4 + rng() * 14;
  }
}

export function drawStage(ctx, time) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#0a0f2b');
  sky.addColorStop(0.55, '#18204a');
  sky.addColorStop(1, '#2a2a55');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);

  // Stars and moon.
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 1.7 + s.tw);
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const moonGlow = ctx.createRadialGradient(828, 74, 8, 828, 74, 90);
  moonGlow.addColorStop(0, 'rgba(240,244,255,0.5)');
  moonGlow.addColorStop(1, 'rgba(240,244,255,0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(730, 0, 200, 180);
  ctx.fillStyle = '#eef1ff';
  ctx.beginPath();
  ctx.arc(828, 74, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18204a';
  ctx.beginPath();
  ctx.arc(816, 66, 22, 0, Math.PI * 2);
  ctx.fill();

  // Skyline silhouette with lit windows.
  for (const b of BUILDINGS) {
    const top = FLOOR_Y - 44 - b.h;
    ctx.fillStyle = '#11162e';
    ctx.fillRect(b.x, top, b.w, b.h + 44);
    for (const w of b.windows) {
      ctx.fillStyle = w.warm ? 'rgba(255,196,96,0.75)' : 'rgba(160,220,255,0.6)';
      ctx.fillRect(b.x + w.x, top + w.y, 5, 7);
    }
  }

  // Rooftop furniture, all silhouette: water tower, vents, a muted sign.
  ctx.fillStyle = '#0d1124';
  ctx.fillRect(38, FLOOR_Y - 168, 74, 66);              // water tower tank
  ctx.beginPath();
  ctx.moveTo(30, FLOOR_Y - 168);
  ctx.lineTo(75, FLOOR_Y - 196);
  ctx.lineTo(120, FLOOR_Y - 168);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(48, FLOOR_Y - 102, 8, 102);
  ctx.fillRect(94, FLOOR_Y - 102, 8, 102);
  ctx.fillRect(150, FLOOR_Y - 46, 64, 46);              // vent box
  ctx.fillRect(756, FLOOR_Y - 34, 52, 34);
  ctx.strokeStyle = 'rgba(255,92,168,0.5)';             // neon sign, kept dim
  ctx.lineWidth = 3;
  ctx.strokeRect(846, FLOOR_Y - 150, 86, 40);
  ctx.fillStyle = 'rgba(255,92,168,0.55)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOTEL', 889, FLOOR_Y - 123);
  ctx.strokeStyle = 'rgba(80,220,255,0.4)';
  ctx.strokeRect(700, FLOOR_Y - 118, 58, 26);
  ctx.fillStyle = 'rgba(80,220,255,0.5)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('RAMEN', 729, FLOOR_Y - 100);

  // The roof itself.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  floor.addColorStop(0, '#3d4258');
  floor.addColorStop(0.12, '#2c3044');
  floor.addColorStop(1, '#191c2c');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = 'rgba(160,200,255,0.35)';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const x = 60 + i * 105;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 3);
    ctx.lineTo(x - 26, VIEW_H);
    ctx.stroke();
  }
  // Puddles catching the neon.
  ctx.fillStyle = 'rgba(120,180,255,0.13)';
  for (const [px, pw] of [[210, 90], [520, 130], [760, 80]]) {
    ctx.beginPath();
    ctx.ellipse(px, FLOOR_Y + 34, pw / 2, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The duel ring: a worn painted circle at centre stage.
  ctx.strokeStyle = 'rgba(255,217,77,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, FLOOR_Y + 26, 300, 20, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function limb(ctx, x1, y1, x2, y2, x3, y3, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

function glove(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// How far a strike is extended right now: out during startup, held
// through the active frames, back during recovery.
function extension(f) {
  if (!f.attack) return 0;
  const m = f.attack.move;
  const frame = f.attack.frame;
  if (frame <= m.startup) return frame / m.startup;
  if (frame <= m.startup + m.active) return 1;
  const left = m.startup + m.active + m.recovery - frame;
  return Math.max(0, left / m.recovery);
}

export function drawFighter(ctx, f, time) {
  const c = f.def.colours;
  const dir = f.facing;
  const build = f.def.build;
  const ground = f.groundY ?? FLOOR_Y;   // poses on menu cards stand on their own line
  const airborne = f.y < ground - 1;

  // Shadow.
  const shadowScale = Math.max(0.4, 1 - (ground - f.y) / 320);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(f.x, ground + 6, 34 * shadowScale * build, 7 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir, 1);

  if (f.state === 'ko') {
    drawFallen(ctx, f, c, time);
    ctx.restore();
    return;
  }

  // Pose basics: hip height, lean, bounce.
  const bounce = f.state === 'idle' ? Math.sin(time * 3.2 + (dir > 0 ? 0 : 2)) * 2.2 : 0;
  const crouchDrop = f.crouching || f.state === 'crouch' ? 26 : 0;
  const hipY = -62 + crouchDrop + bounce;
  const shoulderY = hipY - 44 * build;
  let lean = 0;
  if (f.state === 'walk') lean = 4;
  if (f.state === 'hit') lean = -10;
  if (f.state === 'win') lean = -3;
  const hipX = 0;
  const shX = lean;
  const headX = shX + 3;
  const headY = shoulderY - 20;

  // Legs.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
  const ext = extension(f);
  const kicking = f.attack && f.attack.moveKey === 'heavy';
  let frontFoot = { x: 14 + walkSwing, y: 0 };
  let backFoot = { x: -14 - walkSwing, y: 0 };
  if (airborne) {
    frontFoot = { x: 12, y: -16 };
    backFoot = { x: -10, y: -6 };
  }
  if (f.crouching || f.state === 'crouch') {
    frontFoot = { x: 20, y: 0 };
    backFoot = { x: -8, y: 0 };
  }
  if (kicking) {
    frontFoot = { x: 14 + ext * 52, y: -ext * 34 };
  }
  const frontKnee = { x: (hipX + frontFoot.x) / 2 + 6, y: (hipY + frontFoot.y) / 2 };
  const backKnee = { x: (hipX + backFoot.x) / 2 + 4, y: (hipY + backFoot.y) / 2 };
  limb(ctx, hipX, hipY, backKnee.x, backKnee.y, backFoot.x, backFoot.y, 9 * build, c.pants);
  limb(ctx, hipX, hipY, frontKnee.x, frontKnee.y, frontFoot.x, frontFoot.y, 9 * build, c.pants);
  // Shoes.
  ctx.fillStyle = '#14161f';
  ctx.fillRect(frontFoot.x - 3, frontFoot.y - 4, 15, 5);
  ctx.fillRect(backFoot.x - 3, backFoot.y - 4, 15, 5);

  // Torso.
  ctx.fillStyle = c.top;
  ctx.beginPath();
  ctx.moveTo(hipX - 13 * build, hipY + 4);
  ctx.lineTo(hipX + 13 * build, hipY + 4);
  ctx.lineTo(shX + 15 * build, shoulderY);
  ctx.lineTo(shX - 15 * build, shoulderY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.trim;   // belt stripe
  ctx.fillRect(hipX - 13 * build, hipY - 2, 26 * build, 5);

  // Arms.
  const punching = f.attack && f.attack.moveKey === 'light';
  const special = f.attack && f.attack.moveKey === 'special';
  const guarding = f.blocking || f.state === 'block';
  let frontHand = { x: shX + 20, y: shoulderY + 16 };
  let backHand = { x: shX + 8, y: shoulderY + 24 };
  if (punching) frontHand = { x: shX + 20 + ext * 44, y: shoulderY + 12 };
  if (special && f.def.moves.special.kind === 'projectile') {
    frontHand = { x: shX + 18 + ext * 26, y: shoulderY + 18 };
    backHand = { x: shX + 16 + ext * 26, y: shoulderY + 26 };
  }
  if (special && f.def.moves.special.kind === 'rush') {
    frontHand = { x: shX + 6, y: shoulderY + 22 };
    backHand = { x: shX - 4, y: shoulderY + 28 };
  }
  if (guarding) {
    frontHand = { x: shX + 16, y: shoulderY + 6 };
    backHand = { x: shX + 15, y: shoulderY + 26 };
  }
  if (f.state === 'hit') {
    frontHand = { x: shX - 6, y: shoulderY + 2 };
    backHand = { x: shX - 14, y: shoulderY + 20 };
  }
  if (f.state === 'win') {
    frontHand = { x: shX + 8, y: shoulderY - 34 };
    backHand = { x: shX - 6, y: shoulderY + 26 };
  }
  const frontElbow = { x: (shX + frontHand.x) / 2 + 2, y: (shoulderY + frontHand.y) / 2 + 7 };
  const backElbow = { x: (shX + backHand.x) / 2 - 3, y: (shoulderY + backHand.y) / 2 + 8 };
  limb(ctx, shX - 4, shoulderY + 4, backElbow.x, backElbow.y, backHand.x, backHand.y, 8 * build, c.top);
  limb(ctx, shX + 4, shoulderY + 4, frontElbow.x, frontElbow.y, frontHand.x, frontHand.y, 8 * build, c.top);
  glove(ctx, backHand.x, backHand.y, 7 * build, c.glove);
  glove(ctx, frontHand.x, frontHand.y, 7.5 * build, c.glove);

  // Block flash: a readable guard arc in front of the body.
  if (guarding) {
    ctx.strokeStyle = 'rgba(159,232,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(14, shoulderY + 22, 30, -1.1, 1.1);
    ctx.stroke();
  }

  // Head, hair, headband.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(headX - 1, headY - 3, 11, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.fillRect(headX - 11, headY - 6, 22, 4);
  const tailWave = Math.sin(time * 5 + f.x * 0.02) * 3;
  ctx.beginPath();
  ctx.moveTo(headX - 10, headY - 4);
  ctx.lineTo(headX - 20, headY + 2 + tailWave);
  ctx.lineTo(headX - 10, headY + 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFallen(ctx, f, c, time) {
  // Flat on the roof, one arm out, stars circling the head.
  const build = f.def.build;
  ctx.fillStyle = c.pants;
  ctx.fillRect(-34, -10, 30, 9 * build);
  ctx.fillRect(-30, -4, 26, 8 * build);
  ctx.fillStyle = c.top;
  ctx.fillRect(-6, -14, 34 * build, 13 * build);
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(34 * build, -8, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(34 * build, -11, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  limb(ctx, 8, -10, 18, -4, 26, -2, 7 * build, c.top);
  glove(ctx, 27, -2, 6.5 * build, c.glove);
  ctx.fillStyle = '#ffd94d';
  for (let i = 0; i < 3; i += 1) {
    const a = time * 2.6 + (i * Math.PI * 2) / 3;
    const sx = 34 * build + Math.cos(a) * 16;
    const sy = -26 + Math.sin(a) * 5;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawProjectile(ctx, p, time) {
  const dir = Math.sign(p.vx) || 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(dir, 1);
  const pulse = 1 + Math.sin(time * 18) * 0.12;
  ctx.strokeStyle = '#7df2ff';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#39c6ff';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, 0, 15 * pulse, -1.15, 1.15);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 10 * pulse, -1.0, 1.0);
  ctx.stroke();
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
