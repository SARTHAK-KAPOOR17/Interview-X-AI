declare module "@met4citizen/headaudio/dist/headaudio.min.mjs" {
  export class HeadAudio extends AudioWorkletNode {
    constructor(context: BaseAudioContext, options?: Record<string, unknown>);
    onvalue: ((key: string, value: number) => void) | null;
    onstarted: (() => void) | null;
    onended: (() => void) | null;
    loadModel(url: string): Promise<void>;
    update(deltaMs: number): void;
  }
}
