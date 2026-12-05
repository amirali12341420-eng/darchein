/**
 * "Talk to her": records a few seconds from the microphone and plays it back higher and faster, like a kitten.
 * Recording uses a plain Web Audio tap, which works in Safari on iPhone without MediaRecorder.
 */
import { audioContext, unlockSound } from './sound';
import voiceProcessorUrl from './voice-processor.js?url&no-inline';

export const maxSeconds = 4;

export interface Recording {
  /** Ends the recording early; resolves with the sound, trimmed of silence, or null if nothing was said. */
  stop(): Promise<AudioBuffer | null>;
}

let voiceWorklet: Promise<void> | undefined;

async function microphoneStream() {
  let timedOut = false;
  let timer = 0;
  const request = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    .then((stream) => {
      if (timedOut) for (const track of stream.getTracks()) track.stop();
      return stream;
    });
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      timedOut = true;
      reject(new Error('no-answer'));
    }, 20_000);
  });
  try {
    return await Promise.race([request, timeout]);
  } finally {
    window.clearTimeout(timer);
  }
}

/** Asks for the microphone and starts listening. `onLevel` gets the loudness (0–1) while it records. */
export async function startRecording(onLevel: (level: number) => void): Promise<Recording> {
  unlockSound();
  const ctx = audioContext();
  if (!ctx || !navigator.mediaDevices?.getUserMedia) throw new Error('no-audio');
  const stream = await microphoneStream();
  let tap: AudioWorkletNode;
  let source: MediaStreamAudioSourceNode;
  try {
    voiceWorklet ??= ctx.audioWorklet.addModule(voiceProcessorUrl);
    await voiceWorklet;
    source = ctx.createMediaStreamSource(stream);
    tap = new AudioWorkletNode(ctx, 'darchein-voice', { channelCount: 1, channelCountMode: 'explicit' });
    // The processor leaves its output silent so the microphone is never played back live.
    source.connect(tap).connect(ctx.destination);
  } catch (error) {
    voiceWorklet = undefined;
    for (const track of stream.getTracks()) track.stop();
    throw error;
  }
  const chunks: Float32Array[] = [];
  let length = 0;
  tap.port.onmessage = (event: MessageEvent<Float32Array>) => {
    const data = event.data;
    chunks.push(data);
    length += data.length;
    let peak = 0;
    for (let i = 0; i < data.length; i += 16) peak = Math.max(peak, Math.abs(data[i] ?? 0));
    onLevel(Math.min(1, peak * 3));
  };
  let done: Promise<AudioBuffer | null> | null = null;
  const stop = () => {
    done ??= (async () => {
      window.clearTimeout(timer);
      tap.port.onmessage = null;
      tap.port.close();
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
  const timer = window.setTimeout(() => void stop(), maxSeconds * 1000);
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
