// Every sound is synthesized with WebAudio — no audio files, no network:
// cannon booms, splashes, coins, a creaking sea and a short shanty loop
// written for this game alone.
let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

// A short original shanty in A minor, played as a low whistle over a drone.
const SHANTY = [
  [0, 0.5], [2, 0.5], [3, 0.5], [5, 1], [3, 0.5], [2, 0.5], [0, 1],
  [0, 0.5], [2, 0.5], [3, 0.5], [7, 1], [5, 0.5], [3, 0.5], [2, 1],
  [0, 0.5], [2, 0.5], [3, 0.5], [5, 1], [7, 0.5], [5, 0.5], [3, 1],
  [2, 0.5], [0, 0.5], [-2, 1], [0, 2],
];
const SCALE = [220, 246.94, 261.63, 293.66, 329.63, 349.23, 392, 440];

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function noiseBuffer(duration) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function playNoise(duration, filterFreq, gainValue, decay) {
  if (!ctx || muted) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(duration);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + decay);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

function playTone(freq, duration, type, gainValue, when = 0) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  const start = ctx.currentTime + when;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export function playCannon() {
  playNoise(0.5, 320, 0.9, 0.5);
  playTone(68, 0.5, 'sine', 0.7);
}

export function playSplash() {
  playNoise(0.3, 900, 0.25, 0.3);
}

export function playCoin() {
  playTone(987, 0.12, 'triangle', 0.25);
  playTone(1318, 0.25, 'triangle', 0.22, 0.09);
}

export function playHit() {
  playNoise(0.25, 500, 0.5, 0.25);
  playTone(110, 0.2, 'square', 0.2);
}

export function playDig() {
  playNoise(0.12, 1400, 0.2, 0.12);
}

export function playSail() {
  playNoise(0.8, 500, 0.08, 0.8);
}

/** The shanty loop: one note every step, a low drone underneath. */
export function startMusic() {
  if (!ctx || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const [degree, length] = SHANTY[musicStep % SHANTY.length];
    const freq = SCALE[((degree % SCALE.length) + SCALE.length) % SCALE.length] * (degree < 0 ? 0.5 : 1);
    playTone(freq, length * 0.42, 'triangle', 0.11);
    if (musicStep % 8 === 0) playTone(110, 1.8, 'sine', 0.05);
    musicStep += 1;
  }, 430);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
