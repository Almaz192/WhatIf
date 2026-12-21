// What If 14: quick stills: one bundle (webpack cache), one browser, a contact sheet.
//   node scripts/rewStills.mjs <out.jpg> <comp> <spec> [spec...]   spec = frame | frame:px,py,pz:lx,ly,lz:fov   env: DPR=0.5 SSAA= SCALE=0.33 COLS=6 NOBUNDLE=1
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const [, , out, comp, ...specs] = process.argv, E = process.env;
const tmp = `${E.STUDIO_TMP}/rewind-stills${process.env.T ?? ""}`, outDir = `${E.STUDIO_TMP}/rewind-bundle${E.B ?? ""}`;
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
let t = Date.now(); const lap = (m) => { console.log(m, ((Date.now() - t) / 1000).toFixed(1) + "s"); t = Date.now(); };
if (!E.NOBUNDLE) await bundle({ entryPoint: path.resolve(E.ENTRY ?? "src/entryRewind.tsx"), outDir, enableCaching: true, symlinkPublicDir: false });
lap("bundle");
const chromiumOptions = { gl: "angle" }, b = await openBrowser("chrome", { chromiumOptions });
const scale = Number(E.SCALE ?? 0.33), files = [];
for (const [i, s] of specs.entries()) {
  const [fr, p, l, fov] = s.split(":"), v = (x) => x.split(",").map(Number);
  const inputProps = { post: { dpr: Number(E.DPR ?? 0.5), ...(E.SSAA ? { ssaa: Number(E.SSAA) } : {}) }, ...(p ? { cam: { pos: v(p), look: v(l), fov: Number(fov ?? 45) } } : {}) };
  const composition = await selectComposition({ serveUrl: outDir, id: comp, inputProps, puppeteerInstance: b, chromiumOptions, timeoutInMilliseconds: 120000 });
  const f = `${tmp}/${String(i).padStart(3, "0")}.jpg`;
  await renderStill({ serveUrl: outDir, composition, frame: Number(fr), output: f, scale, imageFormat: "jpeg", jpegQuality: 88, inputProps, puppeteerInstance: b, chromiumOptions, timeoutInMilliseconds: 120000,
    onBrowserLog: (m) => { if (m.type === "error") console.log("ERR", fr, m.text.slice(0, 400)); } });
  files.push(f);
}
await b.close({ silent: true }); lap(`${specs.length} stills`);
const cols = Math.min(Number(E.COLS ?? 6), files.length), rows = Math.ceil(files.length / cols);
execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "1", "-i", `${tmp}/%03d.jpg`, "-vf", `tile=${cols}x${rows}:padding=6:color=white`, "-frames:v", "1", "-q:v", "3", out]);
process.exit(0);
