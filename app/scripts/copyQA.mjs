// What If 20: picture checks on stills, one bundle and one browser.
//   node scripts/copyQA.mjs coplanar <frame> [frame...]            prints the pairs of coplanar faces of different materials that fight on screen
//   node scripts/copyQA.mjs flicker <step> <frame> [frame...]      4 stills with the camera moved by step-of-a-frame each -> scripts/flicker.py (heat sheets)
//   env: NOBUNDLE=1 B=q T=q
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const E = process.env, [, , mode, ...rest] = process.argv, tmp = `${E.STUDIO_TMP}/whatif20-qa${E.T ?? ""}`, serveUrl = `${E.STUDIO_TMP}/whatif20-bundle${E.B ?? "q"}`;
fs.mkdirSync(tmp, { recursive: true });
if (!E.NOBUNDLE) await bundle({ entryPoint: path.resolve("src/devCopy.tsx"), outDir: serveUrl, enableCaching: true, symlinkPublicDir: false });
const chromiumOptions = { gl: "angle" }, b = await openBrowser("chrome", { chromiumOptions }), base = { puppeteerInstance: b, chromiumOptions, timeoutInMilliseconds: 120000 };
const shot = async (frame, inputProps, output, scale, log) => { const composition = await selectComposition({ serveUrl, id: "V", inputProps, ...base }); await renderStill({ serveUrl, composition, frame, output, scale, imageFormat: "png", inputProps, onBrowserLog: (m) => log?.(m.text), ...base }); };
if (mode === "coplanar") for (const f of rest.map(Number)) {
  let last = null; await shot(f, { titles: false, captions: false, voice: false, post: { dpr: 0.25 }, qa: { coplanar: { eps: Number(E.EPS ?? 0.0008) } } }, `${tmp}/cop.png`, 0.2, (t) => { const i = t.indexOf("[coplanar] {"); if (i >= 0) last = t.slice(i + 11); });
  if (!last) { console.log(f, "NO REPORT"); continue; }
  const r = JSON.parse(last), bad = r.found.filter((x) => !x.same && x.areaCm2 > 1.5 && (x.a.color || x.b.color) && !(x.a.name === x.b.name && String(x.a.pos) === String(x.b.pos)));
  console.log(`${f}: ${r.tris} tris, ${bad.length} fights`); for (const x of bad.slice(0, 8)) console.log(`   ${x.areaCm2} cm2 px ${x.px} ${x.dist} m at ${x.at} | A ${x.a.name} ${x.a.color} @${x.a.pos} | B ${x.b.name} ${x.b.color} @${x.b.pos}`);
}
else { const step = Number(rest[0]); for (const f of rest.slice(1).map(Number)) { const d = `${tmp}/f${f}`; fs.mkdirSync(d, { recursive: true });
  for (let k = 0; k < 4; k++) await shot(f, { titles: false, captions: false, voice: false, post: { camSub: k * step } }, `${d}/element-${k}.png`, 0.5);
  console.log(execFileSync("python", ["../../Generations/app/scripts/flicker.py", d, `${tmp}/heat_${f}`]).toString().trim()); } }
await b.close({ silent: true }); process.exit(0);
