// Send mono input to the game in the same-sized chunks used for recording.
class VoiceProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.chunk = new Float32Array(2048);
    this.offset = 0;
  }

  process(inputs) {
    const channel = inputs[0]?.[0];
    if (!channel) return true;

    let read = 0;
    while (read < channel.length) {
      const count = Math.min(channel.length - read, this.chunk.length - this.offset);
      this.chunk.set(channel.subarray(read, read + count), this.offset);
      this.offset += count;
      read += count;
      if (this.offset === this.chunk.length) {
        this.port.postMessage(this.chunk, [this.chunk.buffer]);
        this.chunk = new Float32Array(2048);
        this.offset = 0;
      }
    }

    return true;
  }
}

registerProcessor('darchein-voice', VoiceProcessor);
