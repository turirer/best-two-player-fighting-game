// fighters.js — the roster: two original fighters, their stats, their
// moves (reach, speed, damage) and the colours the artist draws them in.
// A move is described by startup/active/recovery frames at 60 fps, the
// reach of its strike box in px from the body centre, and its damage.

export const FIGHTERS = [
  {
    id: 'kairo',
    name: 'KAIRO',
    title: 'The Rooftop Ronin',
    blurb: 'Balanced striker. Fast hands, a wave that crosses the roof.',
    walkSpeed: 255,
    health: 100,
    build: 1.0,          // shoulder width multiplier for the drawing
    colours: {
      skin: '#e8b48c',
      hair: '#20242e',
      top: '#1597a5',    // teal jacket
      trim: '#eaf6f8',
      pants: '#2b3040',
      accent: '#ffd94d', // headband tails
      glove: '#f2f2f2',
    },
    moves: {
      light: { label: 'Snap Jab', startup: 4, active: 3, recovery: 8, reach: 52, damage: 5, height: 'mid' },
      heavy: { label: 'Rising Kick', startup: 9, active: 4, recovery: 16, reach: 70, damage: 11, height: 'mid' },
      special: { label: 'Phantom Wave', startup: 12, active: 2, recovery: 20, reach: 0, damage: 9, height: 'mid', kind: 'projectile' },
    },
  },
  {
    id: 'bruna',
    name: 'BRUNA',
    title: 'The Dockside Mauler',
    blurb: 'Slow feet, heavy hands. Her rush crosses half the roof.',
    walkSpeed: 205,
    health: 112,
    build: 1.28,
    colours: {
      skin: '#b97a52',
      hair: '#5a2d16',
      top: '#c73e7d',    // magenta top
      trim: '#ffb03a',
      pants: '#3a2b3f',
      accent: '#ffb03a', // gloves
      glove: '#ffb03a',
    },
    moves: {
      light: { label: 'Hook', startup: 5, active: 3, recovery: 10, reach: 54, damage: 6, height: 'mid' },
      heavy: { label: 'Boot', startup: 11, active: 4, recovery: 19, reach: 74, damage: 13, height: 'mid' },
      special: { label: 'Seismic Rush', startup: 8, active: 14, recovery: 18, reach: 58, damage: 13, height: 'mid', kind: 'rush', rushSpeed: 560 },
    },
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) ?? FIGHTERS[0];
}
