// prints the shots of What If 20: name [from, to) length
import { createRequire } from "node:module"; const A = new URL("../../app/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"); const req = createRequire(A + "x.js"); const esb = req("esbuild");
const r = await esb.build({ entryPoints: [A + "src/videos/copy/timeline.ts"], bundle: true, write: false, format: "esm", loader: { ".json": "json" } });
const m = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].contents).toString("base64"));
const e = Object.entries(m.CUT); e.slice(0, -1).forEach(([k, v], i) => { const n = e[i + 1][1] - v; console.log(k.padEnd(4), `[${v}, ${e[i + 1][1]})`, n, n < 30 ? "  <-- SHORT" : ""); }); console.log("TOTAL", m.TOTAL);
