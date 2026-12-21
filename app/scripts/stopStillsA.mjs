// What If 15 (agent A): the two frames of the teenager's recording -> public/stoptime/rec211.jpg, rec212.jpg (16:9, 1280x720, cut out of a tall frame). node scripts/stopStillsA.mjs [NOBUNDLE=1]
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const E = process.env, outDir = `${E.STUDIO_TMP}/wi12-bundlestopA`, tmp = `${E.STUDIO_TMP}/stopRecA`;
fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync("public/stoptime", { recursive: true });
if (!E.NOBUNDLE) await bundle({ entryPoint: path.resolve("src/devStop.tsx"), outDir, enableCaching: true, symlinkPublicDir: false });
const chromiumOptions = { gl: "angle" }, b = await openBrowser("chrome", { chromiumOptions });
// QA=0,62,... : list the z-fighting faces (videos/midnight/coplanarQA.ts) of these frames instead
if (E.QA) for (const f of E.QA.split(",").map(Number)) {
  const inputProps = { captions: false, titles: false, voice: false, qa: { coplanar: true }, post: { dpr: 0.5 } };
  const composition = await selectComposition({ serveUrl: outDir, id: "V", inputProps, puppeteerInstance: b, chromiumOptions, timeoutInMilliseconds: 120000 }); let rep = "";
  await renderStill({ serveUrl: outDir, composition, frame: f, output: `${tmp}/qa.png`, scale: 0.25, inputProps, puppeteerInstance: b, chromiumOptions, timeoutInMilliseconds: 120000, onBrowserLog: (m) => { if (m.text.includes("[coplanar]")) rep = m.text; } });
  try { const r = JSON.parse(rep.slice(rep.indexOf("{"))), own = (x) => String(x.a.pos) === String(x.b.pos) && String(x.a.pos) !== "0,0,0", seen = new Set(), bad = r.found.filter((x) => !x.same && !own(x) && !seen.has(String(x.at)) && seen.add(String(x.at)));   /* own = the paint layers of one part */ console.log(f, r.tris, "tris, fights:", bad.length); for (const x of bad.slice(0, 8)) console.log("  ", x.areaCm2, "cm2 px", x.px, "at", x.at, "|", x.a.name, x.a.color, x.a.pos, "|", x.b.name, x.b.color, x.b.pos); } catch { console.log(f, "no report", rep.slice(0, 200)); }
}
else for (const rec of [211, 212]) {
  const inputProps = { rec, captions: false, titles: false, voice: false, post: { dpr: 1.2 }, cam: { pos: [20.4, 1.5, -7.0], look: [11.3, 0.62, -2.95], fov: Number(E.FOV ?? 86) } };
  const composition = await selectComposition({ serveUrl: outDir, id: "V", inputProps, puppeteerInstance: b, chromiumOptions, timeoutInMilliseconds: 120000 });
  await renderStill({ serveUrl: outDir, composition, frame: 1184, output: `${tmp}/${rec}.png`, scale: 1280 / 1080, inputProps, puppeteerInstance: b, chromiumOptions, timeoutInMilliseconds: 120000, onBrowserLog: (m) => { if (m.type === "error") console.log("ERR", m.text.slice(0, 400)); } });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${tmp}/${rec}.png`, "-vf", "crop=1280:720:(iw-1280)/2:(ih-720)/2", "-q:v", "2", `public/stoptime/rec${rec}.jpg`]);
}
await b.close({ silent: true }); process.exit(0);
