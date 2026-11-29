// input.js — keyboard state for both players plus the on-screen pad.
// Player 1: A/D walk, W jump, S crouch, F light, G heavy, H special.
// Player 2: arrows walk/jump/crouch, comma light, period heavy, slash
// special. Menus answer to Enter, Escape and the mouse (main.js wires
// the clicks). `pressed` edges are consumed once per simulation step.

const held = new Set();
const pressed = new Set();
const padHeld = new Set();
const padPressed = new Set();

const GAME_KEYS = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'Comma', 'Period', 'Slash',
  'Enter', 'Escape', 'KeyP', 'KeyM', 'KeyR',
]);

export function installInput(onAnyKey) {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressed.add(e.code);
      if (onAnyKey) onAnyKey(e.code);
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); padHeld.clear(); });

  const pad = document.getElementById('touch');
  if (pad) {
    for (const btn of pad.querySelectorAll('button')) {
      const name = btn.dataset.k;
      const down = (e) => { e.preventDefault(); padHeld.add(name); padPressed.add(name); };
      const up = (e) => { e.preventDefault(); padHeld.delete(name); };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointerleave', up);
      btn.addEventListener('pointercancel', up);
    }
  }
}

export function showPad(show) {
  const pad = document.getElementById('touch');
  if (pad) pad.classList.toggle('show', Boolean(show));
}

// One player's current intent, in game terms. `facing` (+1 right, -1 left)
// turns "walk away" into a block, the way fighting games read it.
export function readPlayer(player, facing) {
  const left = player === 1
    ? held.has('KeyA') || padHeld.has('p1left')
    : held.has('ArrowLeft');
  const right = player === 1
    ? held.has('KeyD') || padHeld.has('p1right')
    : held.has('ArrowRight');
  const up = player === 1
    ? pressed.has('KeyW') || padPressed.has('p1up')
    : pressed.has('ArrowUp');
  const down = player === 1
    ? held.has('KeyS') || padHeld.has('p1down')
    : held.has('ArrowDown');
  const light = player === 1
    ? pressed.has('KeyF') || padPressed.has('p1light')
    : pressed.has('Comma');
  const heavy = player === 1
    ? pressed.has('KeyG') || padPressed.has('p1heavy')
    : pressed.has('Period');
  const special = player === 1
    ? pressed.has('KeyH') || padPressed.has('p1special')
    : pressed.has('Slash');

  const move = (right ? 1 : 0) - (left ? 1 : 0);
  return {
    move,
    jump: up,
    crouch: down,
    block: move !== 0 && move === -facing,
    light,
    heavy,
    special,
  };
}

export function wasPressed(code) {
  return pressed.has(code);
}

export function clearPressed() {
  pressed.clear();
  padPressed.clear();
}

// Menu navigation helpers (title and select screens).
export function menuKeys() {
  return {
    up: pressed.has('KeyW') || pressed.has('ArrowUp'),
    down: pressed.has('KeyS') || pressed.has('ArrowDown'),
    left: pressed.has('KeyA') || pressed.has('ArrowLeft'),
    right: pressed.has('KeyD') || pressed.has('ArrowRight'),
    confirm: pressed.has('Enter') || pressed.has('KeyF') || pressed.has('Comma') || padPressed.has('p1light'),
    back: pressed.has('Escape'),
  };
}
