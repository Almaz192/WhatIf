// What If 18: see an18QA.sh. coplanar <frames> = fighting faces; flicker <frame:pos:look:fov> = heat sheets; time <views> = seconds per full-size frame of a held view.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderFrames, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const E = process.env, [, , mode, ...rest] = process.argv, tmp = `${E.STUDIO_TMP}/an18-qa${E.T}`, serveUrl = `${E.STUDIO_TMP}/wi12-bundle${E.B}`;
fs.mkdirSync(tmp, { recursive: true });
if (!E.NOBUNDLE) await bundle({ entryPoint: path.resolve(E.ENTRY), outDir: serveUrl, enableCaching: true, symlinkPublicDir: false });
const chromiumOptions = { gl: "angle" }, b = await openBrowser("chrome", { chromiumOptions }), base = { puppeteerInstance: b, chromiumOptions, timeoutInMilliseconds: 120000 };
if (mode === "coplanar") for (const f of rest.map(Number)) {
  const inputProps = { post: { dpr: 0.25 }, qa: { coplanar: { maxTris: 6e6 } } }; let last = null;
  const composition = await selectComposition({ serveUrl, id: "V", inputProps, ...base });
  await renderStill({ serveUrl, composition, frame: f, output: `${tmp}/cop.png`, scale: 0.2, imageFormat: "png", inputProps, onBrowserLog: (m) => { const i = m.text.indexOf("[coplanar] {"); if (i >= 0) last = m.text.slice(i + 11); }, ...base });
  if (!last) { console.log(f, "NO REPORT"); continue; }
  const r = JSON.parse(last), bad = r.found.filter((x) => !x.same && x.areaCm2 > 1.5 && !(x.a.name === x.b.name && String(x.a.pos) === String(x.b.pos)));
  console.log(`${f}: ${r.tris} tris, skipped ${JSON.stringify(r.skipped)}, ${bad.length} fights`); for (const x of bad.slice(0, 14)) console.log(`   ${x.areaCm2} cm2 px ${x.px} ${x.dist} m at ${x.at} | A ${x.a.name} ${x.a.color} @${x.a.pos} | B ${x.b.name} ${x.b.color} @${x.b.pos}`);
}
else if (mode === "flicker") for (const [i, q] of rest.entries()) {   // spec frame:px,py,pz:lx,ly,lz:fov ; the camera creeps 4 mm along x and y per picture
  const [fr, p, l, fov] = q.split(":"), v = (x) => x.split(",").map(Number), d = `${tmp}/f${i}`; fs.mkdirSync(d, { recursive: true });
  for (let k = 0; k < 4; k++) { const e = k * 0.004, a = v(p), c = v(l), inputProps = { cam: { pos: [a[0] + e, a[1] + e / 2, a[2]], look: [c[0] + e, c[1] + e / 2, c[2]], fov: Number(fov) } }, composition = await selectComposition({ serveUrl, id: "V", inputProps, ...base }); await renderStill({ serveUrl, composition, frame: Number(fr), output: `${d}/element-${k}.png`, scale: 0.5, imageFormat: "png", inputProps, ...base }); }
  console.log(q, execFileSync("python", ["../../Generations/app/scripts/flicker.py", d, `${tmp}/heat_${i}`]).toString().trim());
}
else for (const hold of rest.map(Number)) {
  const inputProps = { hold }, composition = await selectComposition({ serveUrl, id: "V", inputProps, ...base }), t = [];
  await renderFrames({ serveUrl, composition, inputProps, frameRange: [0, 11], concurrency: 1, imageFormat: "jpeg", outputDir: `${tmp}/time`, onStart: () => {}, onFrameUpdate: () => t.push(Date.now()), ...base });
  console.log(`view ${hold}: ${((t.at(-1) - t[3]) / (t.length - 4) / 1000).toFixed(2)} s/frame`);
}
await b.close({ silent: true }); process.exit(0);
