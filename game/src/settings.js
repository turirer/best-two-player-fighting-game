// settings.js — every number that tunes Rooftop Rumble, in one place.
// The world is a fixed 960x540 stage; the canvas scales it to the window.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const FLOOR_Y = 452;          // y of the rooftop surface
export const STAGE_LEFT = 56;        // fighters stay inside these walls
export const STAGE_RIGHT = VIEW_W - 56;

export const STEP = 1 / 60;          // fixed simulation step (seconds)
export const GRAVITY = 2400;         // px/s^2
export const JUMP_VY = -920;         // px/s
export const AIR_DRIFT = 0.82;       // horizontal speed kept in the air

export const ROUND_SECONDS = 60;     // round timer
export const ROUNDS_TO_WIN = 2;      // best of three
export const INTRO_ROUND = 0.85;     // "ROUND N" banner, seconds
export const INTRO_FIGHT = 0.5;      // "FIGHT!" banner, seconds
export const KO_HOLD = 2.1;          // pause on the KO before the next round
export const TIMEUP_HOLD = 1.6;

export const HITSTOP_LIGHT = 0.05;   // freeze-frame on a landed hit
export const HITSTOP_HEAVY = 0.09;
export const SHAKE_HEAVY = 7;        // screen shake, px
export const SHAKE_KO = 12;

export const BODY_W = 44;            // fighter body box, px
export const BODY_H = 118;
export const CROUCH_H = 84;
export const PUSH_GAP = 40;          // closest two bodies may stand

export const CHIP_SPECIAL = 1;       // damage a blocked special still deals
export const BLOCKSTUN = 0.16;       // seconds stuck after blocking a hit
export const HITSTUN_LIGHT = 0.24;
export const HITSTUN_HEAVY = 0.38;
export const KNOCKBACK_LIGHT = 130;  // px/s shove on the victim
export const KNOCKBACK_HEAVY = 300;

export const SPECIAL_COOLDOWN = 1.15; // seconds between special moves
export const PROJECTILE_SPEED = 520;  // px/s
export const PROJECTILE_LIFE = 1.1;   // seconds before a wave fades
