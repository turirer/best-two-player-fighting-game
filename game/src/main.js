// main.js — Rooftop Rumble's conductor: canvas sizing, the fixed-step
// loop, screen flow (title → select → fight → match end), mouse clicks
// mapped onto the same menus the keyboard drives, and the staged
// ?shot= scenes the screenshot driver captures.

import { VIEW_W, VIEW_H, STEP } from './settings.js';
import { installInput, readPlayer, menuKeys, wasPressed, clearPressed, showPad } from './input.js';
import { createMatch, stepMatch, emptyInput } from './world.js';
import { createCpu, cpuInput } from './ai.js';
import { drawStage, drawFighter, drawProjectile, drawParticles } from './art.js';
import { drawHud, drawBanner, drawTitle, drawSelect, drawHelp, drawPause, drawMatchEnd, TITLE_MENU, END_MENU, SELECT_CARDS } from './screens.js';
import { wakeAudio, playEvent, toggleMute, startMusic, stopMusic } from './audio.js';
import { makeShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  offsetX = (canvas.width - VIEW_W * scale) / 2;
  offsetY = (canvas.height - VIEW_H * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = (clientX - rect.left) * (canvas.width / rect.width);
  const py = (clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}

// --- game state --------------------------------------------------------------

const ui = {
  menuIndex: 0,
  mode: 'cpu',          // 'cpu' | 'friend'
  pick1: null,
  pick2: null,
  cursor1: 0,
  cursor2: 1,
  turn: 1,
  endIndex: 0,
  cpuPickIn: 0,
};

let screen = 'title';   // title|help|select|fight
let paused = false;
let match = null;
let cpu = createCpu();
let time = 0;
let announced = '';

function announce(text) {
  if (text !== announced) {
    announced = text;
    statusEl.textContent = text;
  }
}

function startMatch() {
  match = createMatch(
    SELECT_CARDS[ui.pick1].fighter.id,
    SELECT_CARDS[ui.pick2].fighter.id,
  );
  cpu = createCpu();
  screen = 'fight';
  paused = false;
  ui.endIndex = 0;
  showPad(true);
  startMusic();
  playEvent('round');
  announce(`Round 1. ${match.fighters[0].def.name} versus ${match.fighters[1].def.name}. Fight!`);
}

function toTitle() {
  screen = 'title';
  match = null;
  paused = false;
  ui.pick1 = null;
  ui.pick2 = null;
  ui.turn = 1;
  showPad(false);
  stopMusic();
  announce('Rooftop Rumble title screen. Choose versus CPU or versus friend.');
}

function chooseMode(id) {
  playEvent('confirm');
  if (id === 'help') {
    screen = 'help';
    return;
  }
  ui.mode = id;
  ui.pick1 = null;
  ui.pick2 = null;
  ui.cursor1 = 0;
  ui.cursor2 = 1;
  ui.turn = 1;
  screen = 'select';
  announce('Choose your fighter.');
}

function confirmPick(index) {
  playEvent('confirm');
  if (ui.turn === 1) {
    ui.pick1 = index;
    ui.turn = 2;
    if (ui.mode === 'cpu') {
      ui.cpuPickIn = 0.7;   // a beat, then the CPU answers with the other
    }
  } else {
    ui.pick2 = index;
    startMatch();
  }
}

// --- per-screen updates ------------------------------------------------------

function updateTitle() {
  const keys = menuKeys();
  if (keys.up) { ui.menuIndex = (ui.menuIndex + TITLE_MENU.length - 1) % TITLE_MENU.length; playEvent('menu'); }
  if (keys.down) { ui.menuIndex = (ui.menuIndex + 1) % TITLE_MENU.length; playEvent('menu'); }
  if (keys.confirm) chooseMode(TITLE_MENU[ui.menuIndex].id);
}

function updateHelp() {
  const keys = menuKeys();
  if (keys.confirm || keys.back) screen = 'title';
}

function updateSelect(dt) {
  const keys = menuKeys();
  if (keys.back) { toTitle(); return; }
  if (ui.turn === 1) {
    if (keys.left || keys.right) { ui.cursor1 = 1 - ui.cursor1; playEvent('menu'); }
    if (keys.confirm) confirmPick(ui.cursor1);
  } else if (ui.mode === 'friend') {
    if (keys.left || keys.right) { ui.cursor2 = 1 - ui.cursor2; playEvent('menu'); }
    if (keys.confirm) confirmPick(ui.cursor2);
  } else {
    ui.cpuPickIn -= dt;
    if (ui.cpuPickIn <= 0) confirmPick(1 - ui.pick1);
  }
}

function updateFight(dt) {
  if (wasPressed('KeyP') || wasPressed('Escape')) {
    paused = !paused;
    playEvent('menu');
    return;
  }
  if (paused) {
    if (wasPressed('KeyR')) { startMatch(); return; }
    if (wasPressed('KeyQ')) { toTitle(); return; }
    return;
  }
  if (wasPressed('KeyR') && match.phase !== 'matchEnd') { startMatch(); return; }

  const [a, b] = match.fighters;
  const in1 = readPlayer(1, a.facing);
  const in2 = ui.mode === 'cpu'
    ? cpuInput(cpu, b, a, dt)
    : readPlayer(2, b.facing);
  const events = stepMatch(match, in1, in2, dt);
  for (const e of events) {
    playEvent(e);
    if (e === 'ko') announce(`Knockout! ${match.roundWinner.def.name} takes the round.`);
    if (e === 'match-end') announce(`${match.matchWinner.def.name} wins the match.`);
    if (e === 'round') announce(`Round ${match.round}. Fight!`);
  }

  if (match.phase === 'matchEnd') {
    const keys = menuKeys();
    if (keys.up || keys.down) { ui.endIndex = 1 - ui.endIndex; playEvent('menu'); }
    if (keys.confirm) {
      if (END_MENU[ui.endIndex].id === 'rematch') startMatch();
      else toTitle();
    }
  }
}

// --- drawing -----------------------------------------------------------------

function drawFight() {
  const shakeX = match.shake > 0 ? (Math.random() - 0.5) * match.shake : 0;
  const shakeY = match.shake > 0 ? (Math.random() - 0.5) * match.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawStage(ctx, time);
  const [a, b] = match.fighters;
  // Draw the fallen first so the standing fighter overlaps cleanly.
  const order = a.state === 'ko' ? [a, b] : [b, a];
  for (const f of order) drawFighter(ctx, f, time);
  for (const p of match.projectiles) drawProjectile(ctx, p, time);
  drawParticles(ctx, match.particles);
  ctx.restore();
  drawHud(ctx, match, ui.mode === 'cpu' ? 'CPU' : 'P2');
  drawBanner(ctx, match);
  if (match.phase === 'matchEnd') drawMatchEnd(ctx, match, ui, ui.mode === 'cpu' ? 'CPU' : 'P2');
  if (paused) drawPause(ctx);
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0e1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  if (screen === 'title') drawTitle(ctx, ui, time);
  else if (screen === 'help') { drawStage(ctx, time); drawHelp(ctx); }
  else if (screen === 'select') drawSelect(ctx, ui, time);
  else if (screen === 'fight' && match) drawFight();
}

// --- mouse -------------------------------------------------------------------

canvas.addEventListener('pointerdown', (e) => {
  wakeAudio();
  const { x, y } = toGameCoords(e.clientX, e.clientY);
  const inRect = (cx, cy, w, h) => Math.abs(x - cx) <= w / 2 && Math.abs(y - cy) <= h / 2;
  if (screen === 'title') {
    for (const item of TITLE_MENU) {
      if (inRect(VIEW_W / 2, item.y, 340, 44)) { ui.menuIndex = TITLE_MENU.indexOf(item); chooseMode(item.id); return; }
    }
  } else if (screen === 'select') {
    SELECT_CARDS.forEach((card, i) => {
      if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
        if (ui.turn === 1) { ui.cursor1 = i; confirmPick(i); }
        else if (ui.mode === 'friend') { ui.cursor2 = i; confirmPick(i); }
      }
    });
  } else if (screen === 'fight' && match && match.phase === 'matchEnd') {
    for (const item of END_MENU) {
      if (inRect(VIEW_W / 2, item.y, 340, 44)) {
        ui.endIndex = END_MENU.indexOf(item);
        if (item.id === 'rematch') startMatch();
        else toTitle();
        return;
      }
    }
  } else if (screen === 'help') {
    screen = 'title';
  }
});

// --- boot --------------------------------------------------------------------

installInput(() => wakeAudio());

// Debug hook for the screenshot / play-check driver.
window.__rumble = {
  state() {
    if (!match) return { screen, phase: null };
    const [a, b] = match.fighters;
    return {
      screen,
      phase: match.phase,
      round: match.round,
      timer: Math.round(match.timer),
      p1: { name: a.def.name, hp: a.hp, x: Math.round(a.x), state: a.state, wins: a.wins },
      p2: { name: b.def.name, hp: b.hp, x: Math.round(b.x), state: b.state, wins: b.wins },
      winner: match.matchWinner ? match.matchWinner.def.name : null,
    };
  },
  // Test-only helpers for the play-check driver: set a fighter's health
  // so a round can be finished on demand instead of waiting out the clock.
  test: {
    setHp(i, v) { if (match) match.fighters[i].hp = v; },
    screen: () => screen,
  },
};

const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  const scene = makeShotScene(shotName);
  screen = scene.screen;
  match = scene.match;
  Object.assign(ui, scene.ui);
  time = 2.4;
  draw();
  requestAnimationFrame(() => {
    draw();
    window.__shotReady = true;
  });
} else {
  announce('Rooftop Rumble title screen. Choose versus CPU or versus friend.');
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      time += STEP;
      if (screen === 'title') updateTitle();
      else if (screen === 'help') updateHelp();
      else if (screen === 'select') updateSelect(STEP);
      else if (screen === 'fight' && match) updateFight(STEP);
      if (wasPressed('KeyM')) toggleMute();
      clearPressed();
      acc -= STEP;
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
