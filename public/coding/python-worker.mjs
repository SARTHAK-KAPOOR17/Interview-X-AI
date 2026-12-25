// Runs Python solutions. This file is served as it is, not bundled: Pyodide only loads in a real
// module worker, and Next.js turns bundled workers into classic ones.
import { loadPyodide } from "/pyodide/pyodide.mjs";

let python = null;
function load(runtime) {
  python ??= (async () => {
    const py = await loadPyodide({ indexURL: `${self.location.origin}/pyodide/` });
    py.runPython(runtime);
    return py;
  })();
  return python;
}

self.onmessage = async ({ data }) => {
  const { id } = data;
  let py;
  try { py = await load(data.runtime); }
  catch (error) {
    console.error("Python could not load:", error);
    self.postMessage({ id, type: "broken", error: "Python could not load. Check your connection and run again." });
    return;
  }
  if (data.warm) { self.postMessage({ id, type: "done" }); return; }
  self.postMessage({ id, type: "ready" });
  const problem = py.globals.get("_prepare")(data.code, data.names);
  if (problem) { self.postMessage({ id, type: "fatal", error: problem }); return; }
  const run = py.globals.get("_run");
  data.cases.forEach((args, index) => {
    const started = performance.now();
    const output = JSON.parse(run(JSON.stringify(args), data.kinds, data.result));
    self.postMessage({ id, type: "case", index, output: { ...output, ms: performance.now() - started } });
  });
  self.postMessage({ id, type: "done" });
};
