/**
 * "Talk to her": records a few seconds from the microphone and plays it back higher and faster, like a kitten.
 * Recording uses a plain Web Audio tap, which works in Safari on iPhone without MediaRecorder.
 */
import { audioContext, unlockSound } from './sound';

export const maxSeconds = 4;

export interface Recording {
  /** Ends the recording early; resolves with the sound, trimmed of silence, or null if nothing was said. */
  stop(): Promise<AudioBuffer | null>;
}

/** Asks for the microphone and starts listening. `onLevel` gets the loudness (0–1) while it records. */
export async function startRecording(onLevel: (level: number) => void): Promise<Recording> {
  unlockSound();
  const ctx = audioContext();
  if (!ctx || !navigator.mediaDevices?.getUserMedia) throw new Error('no-audio');
  // a permission prompt nobody answers must not hold the game forever
  const stream = await Promise.race([
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }),
    new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('no-answer')), 20_000)),
  ]);
  const source = ctx.createMediaStreamSource(stream);
  const tap = ctx.createScriptProcessor(2048, 1, 1);
  const silent = ctx.createGain();
  silent.gain.value = 0;
  const chunks: Float32Array[] = [];
  let length = 0;
  tap.onaudioprocess = (event) => {
    const data = event.inputBuffer.getChannelData(0);
    chunks.push(new Float32Array(data));
    length += data.length;
    let peak = 0;
    for (let i = 0; i < data.length; i += 16) peak = Math.max(peak, Math.abs(data[i] ?? 0));
    onLevel(Math.min(1, peak * 3));
  };
  source.connect(tap).connect(silent).connect(ctx.destination);

  let done: Promise<AudioBuffer | null> | null = null;
  const stop = () => {
    done ??= (async () => {
      tap.onaudioprocess = null;
      source.disconnect();
      tap.disconnect();
      for (const track of stream.getTracks()) track.stop();
      const all = new Float32Array(length);
      let at = 0;
      for (const chunk of chunks) {
        all.set(chunk, at);
        at += chunk.length;
      }
      return trim(ctx, all);
    })();
    return done;
  };
  window.setTimeout(() => void stop(), maxSeconds * 1000);
  return { stop };
}

/** Cuts the quiet before and after the words; null when there were none. */
function trim(ctx: AudioContext, samples: Float32Array): AudioBuffer | null {
  const threshold = 0.03;
  let first = samples.findIndex((v) => Math.abs(v) > threshold);
  if (first < 0) return null;
  let last = samples.length - 1;
  while (last > first && Math.abs(samples[last] ?? 0) <= threshold) last -= 1;
  const pad = Math.round(ctx.sampleRate * 0.05);
  first = Math.max(0, first - pad);
  last = Math.min(samples.length - 1, last + pad);
  if (last - first < ctx.sampleRate * 0.15) return null;
  const buffer = ctx.createBuffer(1, last - first + 1, ctx.sampleRate);
  buffer.getChannelData(0).set(samples.subarray(first, last + 1));
  return buffer;
}

/** Plays the words back as the kitten: faster and higher. `onLevel` drives her mouth. */
export function playAsKitten(buffer: AudioBuffer, onLevel: (level: number) => void): Promise<void> {
  const ctx = audioContext();
  if (!ctx) return Promise.resolve();
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = 1.6;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  const gain = ctx.createGain();
  gain.gain.value = 1.4;
  source.connect(gain).connect(analyser).connect(ctx.destination);
  const data = new Uint8Array(analyser.fftSize);
  const watch = () => {
    analyser.getByteTimeDomainData(data);
    let peak = 0;
    for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
    onLevel(Math.min(1, peak * 2.5));
  };
  return new Promise((resolve) => {
    const timer = window.setInterval(watch, 40);
    source.onended = () => {
      window.clearInterval(timer);
      onLevel(0);
      resolve();
    };
    source.start();
  });
}
