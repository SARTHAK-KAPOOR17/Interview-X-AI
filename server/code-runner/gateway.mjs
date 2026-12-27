/** The runner has no network of its own. This passes requests from the app to it, and nothing the other way. */
import { lookup } from "node:dns/promises";
import { connect, createServer } from "node:net";

const HOST = process.env.RUNNER_HOST || "code-runner", PORT = Number(process.env.PORT || 2358);
createServer((client) => {
  client.on("error", () => client.destroy());
  lookup(HOST, 4).then(({ address }) => {
    if (client.remoteAddress?.endsWith(address)) { client.destroy(); return; }
    const runner = connect(PORT, address);
    runner.on("error", () => client.destroy()); client.on("close", () => runner.destroy()); runner.on("close", () => client.destroy());
    client.pipe(runner).pipe(client);
  }).catch(() => client.destroy());
}).listen(PORT, () => console.log(`gateway to ${HOST}:${PORT}`));
process.on("SIGTERM", () => process.exit(0));
