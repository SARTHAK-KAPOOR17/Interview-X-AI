import test from "node:test";
import assert from "node:assert/strict";
import { createDirectLookup } from "../src/lib/net/direct-dns.ts";

const system = (_host, options, callback) => callback(null, options.all ? [{ address: "9.9.9.9", family: 4 }] : "9.9.9.9", 4);
const run = (lookup, host, options) => new Promise((resolve, reject) => lookup(host, options, (error, address) => (error ? reject(error) : resolve(address))));

test("public names are answered by the DNS server, not the system lookup", async () => {
  const lookup = createDirectLookup(() => assert.fail("system lookup used"), (_host, callback) => callback(null, ["1.2.3.4", "5.6.7.8"]));
  assert.equal(await run(lookup, "example.com", {}), "1.2.3.4");
  assert.deepEqual(await run(lookup, "example.com", { all: true }), [{ address: "1.2.3.4", family: 4 }, { address: "5.6.7.8", family: 4 }]);
  assert.equal(await new Promise((resolve) => lookup("example.com", (_error, address) => resolve(address))), "1.2.3.4");
});

test("a failed direct query falls back to the system lookup", async () => {
  const lookup = createDirectLookup(system, (_host, callback) => callback(new Error("ETIMEOUT"), []));
  assert.equal(await run(lookup, "example.com", {}), "9.9.9.9");
  assert.deepEqual(await run(lookup, "example.com", { all: true }), [{ address: "9.9.9.9", family: 4 }]);
});

test("local names, IP addresses and IPv6 requests stay with the system lookup", async () => {
  const lookup = createDirectLookup(system, () => assert.fail("direct query used"));
  for (const host of ["localhost", "127.0.0.1", "printer.local"]) assert.equal(await run(lookup, host, {}), "9.9.9.9");
  assert.equal(await run(lookup, "example.com", { family: 6 }), "9.9.9.9");
});
