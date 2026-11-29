// audio.js — every sound is synthesized with WebAudio: thumps for hits,
// a metallic tick for blocks, whooshes for jumps and specials, a boom
// for the KO, and a low synth loop under the fight. No audio files.
// Browsers need a user gesture first, so the context wakes on the first
// key or click (main.js calls wakeAudio then).

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq, type = 'lowpass') {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export function playEvent(name) {
  if (!ctx) return;
  switch (name) {
    case 'hit-light':
      noise(0.09, 0.5, 1800);
      tone(190, 0.09, 'sine', 0.5, 70);
      break;
    case 'hit-heavy':
      noise(0.16, 0.8, 1200);
      tone(140, 0.2, 'sine', 0.8, 45);
      break;
    case 'block':
      tone(880, 0.06, 'square', 0.18, 620);
      noise(0.05, 0.25, 3200, 'highpass');
      break;
    case 'whiff':
      noise(0.08, 0.16, 2400, 'bandpass');
      break;
    case 'jump':
      noise(0.14, 0.14, 900, 'bandpass');
      break;
    case 'land':
      noise(0.06, 0.2, 500);
      break;
    case 'special':
      tone(320, 0.28, 'sawtooth', 0.22, 980);
      noise(0.22, 0.2, 1600, 'bandpass');
      break;
    case 'ko':
      noise(0.5, 0.9, 700);
      tone(90, 0.55, 'sine', 0.9, 30);
      tone(660, 0.3, 'square', 0.2, 660);
      break;
    case 'round':
      tone(440, 0.12, 'square', 0.2);
      setTimeout(() => tone(440, 0.12, 'square', 0.2), 140);
      break;
    case 'fight':
      tone(660, 0.1, 'square', 0.25);
      setTimeout(() => tone(990, 0.18, 'square', 0.25), 110);
      break;
    case 'timeup':
      tone(520, 0.35, 'square', 0.22, 300);
      break;
    case 'match-end':
      [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'square', 0.2), i * 130));
      break;
    case 'menu':
      tone(700, 0.05, 'square', 0.12);
      break;
    case 'confirm':
      tone(880, 0.09, 'square', 0.18);
      break;
    default:
      break;
  }
}

// A four-bar bass pulse with hats, quiet enough to sit under the hits.
const BASSLINE = [55, 55, 65.4, 55, 49, 49, 58.3, 73.4];
export function startMusic() {
  if (!ctx || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = BASSLINE[musicStep % BASSLINE.length];
    tone(note, 0.22, 'triangle', 0.16);
    if (musicStep % 2 === 1) noise(0.03, 0.05, 6000, 'highpass');
    musicStep += 1;
  }, 240);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
