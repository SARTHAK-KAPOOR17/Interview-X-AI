export class BusyError extends Error { constructor() { super("The server is busy. Try again in a few seconds."); this.name = "BusyError"; } }

/** Runs a limited number of jobs at once. Others wait in a short line, and are turned away when it is full or slow. */
export class Bulkhead {
  private running = 0;
  private readonly line: Array<() => void> = [];
  private readonly slots: number;
  private readonly maxWaiting: number;
  private readonly maxWaitMs: number;
  constructor(slots: number, maxWaiting: number, maxWaitMs: number) { this.slots = slots; this.maxWaiting = maxWaiting; this.maxWaitMs = maxWaitMs; }

  get load() { return { running: this.running, waiting: this.line.length }; }

  async run<T>(job: () => Promise<T>): Promise<T> {
    if (this.running < this.slots) this.running++;
    else await this.wait();
    try { return await job(); }
    finally {
      // Hand the slot to the next in line, or free it.
      const next = this.line.shift();
      if (next) next(); else this.running--;
    }
  }

  private wait(): Promise<void> {
    if (this.line.length >= this.maxWaiting) return Promise.reject(new BusyError());
    return new Promise((resolve, reject) => {
      const enter = () => { clearTimeout(timer); resolve(); };
      const timer = setTimeout(() => { this.line.splice(this.line.indexOf(enter), 1); reject(new BusyError()); }, this.maxWaitMs);
      this.line.push(enter);
    });
  }
}
