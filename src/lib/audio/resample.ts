const HALF_WIDTH = 12;

/**
 * Streaming mono resampler with a windowed-sinc low-pass filter. State carries
 * across chunks so there are no clicks at chunk boundaries.
 */
export class StreamResampler {
  private pending = new Float32Array(HALF_WIDTH);
  private position = HALF_WIDTH;
  private readonly step: number;
  private readonly cutoff: number;

  constructor(fromRate: number, toRate: number) {
    this.step = fromRate / toRate;
    this.cutoff = Math.min(1, toRate / fromRate) * 0.95;
  }

  process(samples: Int16Array): Int16Array {
    const input = new Float32Array(this.pending.length + samples.length);
    input.set(this.pending);
    for (let i = 0; i < samples.length; i++) input[this.pending.length + i] = samples[i];

    const output: number[] = [];
    while (this.position + HALF_WIDTH < input.length) {
      const first = Math.ceil(this.position - HALF_WIDTH);
      const last = Math.floor(this.position + HALF_WIDTH);
      let sum = 0;
      let weight = 0;
      for (let i = Math.max(0, first); i <= last; i++) {
        const x = i - this.position;
        const angle = Math.PI * x * this.cutoff;
        const gain = (angle === 0 ? 1 : Math.sin(angle) / angle) * (0.5 + 0.5 * Math.cos((Math.PI * x) / HALF_WIDTH));
        sum += input[i] * gain;
        weight += gain;
      }
      output.push(Math.max(-32768, Math.min(32767, Math.round(sum / weight))));
      this.position += this.step;
    }

    const keepFrom = Math.max(0, Math.floor(this.position) - HALF_WIDTH);
    this.pending = input.slice(keepFrom);
    this.position -= keepFrom;
    return Int16Array.from(output);
  }
}
