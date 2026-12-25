import "server-only";

type TimingResult = Response & { headers: Headers };

export class ApiTiming {
  private readonly started = performance.now();
  private readonly spans: Array<{ name: string; durationMs: number }> = [];

  constructor(private readonly route: string) {}

  async measure<T>(name: string, operation: () => Promise<T> | T): Promise<T> {
    const started = performance.now();
    try {
      return await operation();
    } finally {
      this.spans.push({ name, durationMs: Math.round(performance.now() - started) });
    }
  }

  finish<T extends TimingResult>(response: T): T {
    const totalMs = Math.round(performance.now() - this.started);
    const serverTiming = [...this.spans.map(({ name, durationMs }) => `${name};dur=${durationMs}`), `total;dur=${totalMs}`].join(", ");
    response.headers.set("Server-Timing", serverTiming);
    console.info("[api-timing]", JSON.stringify({ route: this.route, status: response.status, totalMs, spans: this.spans }));
    return response;
  }
}
