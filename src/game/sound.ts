/**
 * Every sound in the game is made here with Web Audio, so there are no sound files to load.
 * iPhone only lets a page play sound after a tap, so the context starts on the first touch.
 */
type Mood = 'happy' | 'sad' | 'angry' | 'ask';

const storageKey = 'darchein:sound:v1';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let musicTimer = 0;
let enabled = loadEnabled();

function loadEnabled() {
  try {
    return localStorage.getItem(storageKey) !== 'off';
  } catch {
    return true;
  }
}

export function soundOn() {
  return enabled;
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(storageKey, on ? 'on' : 'off');
  } catch {
    // the choice lasts for this visit
  }
  if (master && ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.05);
  if (on) startMusic(); else stopMusic();
}

/** Call from a tap: creates or resumes the audio context and starts the music. */
export function unlockSound() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = enabled ? 1 : 0;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  if (enabled) startMusic();
}

export function audioContext() {
  return ctx;
}

export function audioOut() {
  return master;
}

function ready() {
  return ctx && master && enabled ? { ctx, out: master } : null;
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * seconds), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function envelope(c: AudioContext, peak: number, attack: number, hold: number, release: number, at = c.currentTime) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.setValueAtTime(peak, at + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
  return g;
}

/** A kitten meow: a buzzy voice swept in pitch through two vowel-like filters. */
export function meow(mood: Mood = 'happy') {
  const s = ready();
  if (!s) return;
  const { ctx: c, out } = s;
  const t = c.currentTime;
  const shapes: Record<Mood, [number, number, number, number]> = {
    // start, peak, end pitch (Hz), length (s)
    happy: [560, 900, 700, 0.42],
    ask: [520, 640, 980, 0.38],
    sad: [760, 680, 430, 0.6],
    angry: [420, 520, 360, 0.34],
  };
  const [start, peak, end, length] = shapes[mood];
  const voice = c.createOscillator();
  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(start, t);
  voice.frequency.exponentialRampToValueAtTime(peak, t + length * 0.35);
  voice.frequency.exponentialRampToValueAtTime(end, t + length);
  const mouth = c.createBiquadFilter();
  mouth.type = 'bandpass';
  mouth.Q.value = 3;
  mouth.frequency.setValueAtTime(700, t);
  mouth.frequency.linearRampToValueAtTime(1500, t + length * 0.4);
  mouth.frequency.linearRampToValueAtTime(900, t + length);
  const second = c.createBiquadFilter();
  second.type = 'bandpass';
  second.Q.value = 5;
  second.frequency.value = 2600;
  const env = envelope(c, 0.22, 0.04, length * 0.5, length * 0.46, t);
  voice.connect(mouth).connect(env);
  voice.connect(second).connect(env);
  env.connect(out);
  voice.start(t);
  voice.stop(t + length + 0.05);
  if (mood === 'angry') hiss(0.05);
}

/** An angry hiss: bright breathy noise. */
export function hiss(delay = 0) {
  const s = ready();
  if (!s) return;
  const { ctx: c, out } = s;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 0.6);
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 3200;
  const env = envelope(c, 0.16, 0.03, 0.25, 0.25, t);
  src.connect(hp).connect(env).connect(out);
  src.start(t);
}

/** A soft rumbling purr for petting. */
export function purr(seconds = 2.2) {
  const s = ready();
  if (!s) return;
  const { ctx: c, out } = s;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, seconds + 0.2);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 260;
  const flutter = c.createGain();
  flutter.gain.value = 0.5;
  const lfo = c.createOscillator();
  lfo.frequency.value = 24;
  const depth = c.createGain();
  depth.gain.value = 0.5;
  lfo.connect(depth).connect(flutter.gain);
  const env = envelope(c, 0.5, 0.3, seconds - 0.7, 0.4, t);
  src.connect(lp).connect(flutter).connect(env).connect(out);
  src.start(t);
  lfo.start(t);
  src.stop(t + seconds + 0.1);
  lfo.stop(t + seconds + 0.1);
}

function tone(freq: number, at: number, length: number, peak: number, type: OscillatorType = 'sine') {
  const s = ready();
  if (!s) return;
  const { ctx: c, out } = s;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const env = envelope(c, peak, 0.008, 0.01, length, c.currentTime + at);
  o.connect(env).connect(out);
  o.start(c.currentTime + at);
  o.stop(c.currentTime + at + length + 0.05);
}

/** A soft tap for buttons. */
export function click() {
  tone(660, 0, 0.06, 0.06, 'triangle');
}

/** Two bright notes for coins. */
export function coin() {
  tone(1319, 0, 0.12, 0.08, 'triangle');
  tone(1760, 0.08, 0.22, 0.08, 'triangle');
}

/** A little rising chime for badges, tasks and right guesses. */
export function chime() {
  [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.35, 0.06, 'sine'));
}

/** A gentle falling pair for misses. */
export function miss() {
  tone(523, 0, 0.18, 0.06, 'triangle');
  tone(392, 0.12, 0.3, 0.06, 'triangle');
}

/** Little crunches while the kitten eats. */
export function chomp(times = 3) {
  const s = ready();
  if (!s) return;
  const { ctx: c, out } = s;
  for (let i = 0; i < times; i++) {
    const t = c.currentTime + i * 0.22;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.08);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 600;
    const env = envelope(c, 0.18, 0.004, 0.01, 0.06, t);
    src.connect(bp).connect(env).connect(out);
    src.start(t);
  }
}

/** Water: a few bubbly plops. */
export function splash() {
  for (let i = 0; i < 4; i++) {
    const at = i * 0.12 + Math.random() * 0.05;
    const s = ready();
    if (!s) return;
    const { ctx: c, out } = s;
    const o = c.createOscillator();
    o.type = 'sine';
    const t = c.currentTime + at;
    o.frequency.setValueAtTime(380 + Math.random() * 200, t);
    o.frequency.exponentialRampToValueAtTime(900 + Math.random() * 300, t + 0.08);
    const env = envelope(c, 0.09, 0.005, 0.02, 0.08, t);
    o.connect(env).connect(out);
    o.start(t);
    o.stop(t + 0.15);
  }
}

/** A camera shutter for photos. */
export function shutter() {
  const s = ready();
  if (!s) return;
  const { ctx: c, out } = s;
  [0, 0.09].forEach((at) => {
    const t = c.currentTime + at;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.06);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3000;
    const env = envelope(c, 0.2, 0.002, 0.01, 0.04, t);
    src.connect(bp).connect(env).connect(out);
    src.start(t);
  });
}

// A slow music-box lullaby in a pentatonic scale, played quietly under everything.
const melody = [0, 2, 4, 7, 4, 2, 4, 9, 7, 4, 2, 0, 2, 4, 2, -3];
const root = 523.25;
function startMusic() {
  if (!ctx || !master || musicTimer) return;
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.035;
  musicGain.connect(master);
  let step = 0;
  const beat = 0.62;
  let next = ctx.currentTime + 0.3;
  const schedule = () => {
    if (!ctx || !musicGain) return;
    while (next < ctx.currentTime + 1.2) {
      const semis = melody[step % melody.length] ?? 0;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = root * 2 ** (semis / 12);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, next);
      env.gain.exponentialRampToValueAtTime(1, next + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, next + beat * 1.8);
      o.connect(env).connect(musicGain);
      o.start(next);
      o.stop(next + beat * 2);
      if (step % 4 === 0) {
        const bass = ctx.createOscillator();
        bass.type = 'triangle';
        bass.frequency.value = (root / 2) * 2 ** ((melody[step % melody.length] ?? 0) % 12 / 12) / 2;
        const benv = ctx.createGain();
        benv.gain.setValueAtTime(0.0001, next);
        benv.gain.exponentialRampToValueAtTime(0.6, next + 0.05);
        benv.gain.exponentialRampToValueAtTime(0.0001, next + beat * 3.5);
        bass.connect(benv).connect(musicGain);
        bass.start(next);
        bass.stop(next + beat * 4);
      }
      next += beat;
      step += 1;
    }
  };
  schedule();
  musicTimer = window.setInterval(schedule, 400);
}

function stopMusic() {
  window.clearInterval(musicTimer);
  musicTimer = 0;
  musicGain?.disconnect();
  musicGain = null;
}

/** The page went to the background: pause everything so iPhone does not keep playing. */
export function pauseSound(paused: boolean) {
  if (!ctx) return;
  if (paused) void ctx.suspend(); else if (enabled) void ctx.resume();
}
