// audio.js — all sound is synthesized with WebAudio: no audio files, works offline.
// A soft night-forest pad loops under short card/enemy blips. M toggles mute.

let ctx = null;
let master = null;
let muted = false;
let padTimer = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startPad();
  } catch { /* audio is optional */ }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol = 0.12, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// Gentle two-note night pad, very quiet, re-triggered on a slow cycle.
function startPad() {
  const chords = [[220, 330], [196, 294], [174.6, 261.6], [164.8, 246.9]];
  let i = 0;
  const play = () => {
    if (!muted) for (const f of chords[i % chords.length]) tone(f, 3.6, 'triangle', 0.028);
    i += 1;
    padTimer = setTimeout(play, 3400);
  };
  play();
}

export const sfx = {
  draw:    () => noiseBurst(0.08, 0.05),
  play:    () => tone(520, 0.14, 'triangle', 0.14, 760),
  attack:  () => { noiseBurst(0.12, 0.16); tone(180, 0.16, 'sawtooth', 0.07, 70); },
  block:   () => tone(300, 0.18, 'square', 0.06, 210),
  hurt:    () => tone(240, 0.22, 'sawtooth', 0.1, 110),
  poison:  () => tone(660, 0.25, 'sine', 0.08, 330),
  power:   () => { tone(440, 0.3, 'triangle', 0.12); tone(660, 0.4, 'triangle', 0.1, null, 0.09); },
  heal:    () => { tone(523, 0.25, 'sine', 0.1); tone(784, 0.35, 'sine', 0.1, null, 0.1); },
  coin:    () => { tone(988, 0.1, 'square', 0.05); tone(1319, 0.22, 'square', 0.05, null, 0.07); },
  die:     () => tone(392, 0.5, 'triangle', 0.12, 98),
  win:     () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, 'triangle', 0.12, null, i * 0.13)),
  bell:    () => { tone(1047, 1.4, 'sine', 0.16); tone(1568, 1.1, 'sine', 0.07); },
  click:   () => tone(700, 0.06, 'triangle', 0.07),
  endTurn: () => tone(392, 0.16, 'triangle', 0.1, 294),
};
