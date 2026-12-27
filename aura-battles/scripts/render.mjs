// node scripts/render.mjs --still 60,360 [--scale .5] [--dir out/stills]   |   node scripts/render.mjs [--range a-b] [--jobs 3] [--out out/x.mp4]
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const Q = JSON.parse(readFileSync(new URL("../render-quality.json", import.meta.url)));   // shared with remotion.config.ts
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf("--" + k); return i < 0 ? d : A[i + 1]; };
const browserExecutable = opt("browser", "/opt/pw-browsers/chromium_headless_shell"), chromiumOptions = { gl: opt("gl", "swangle"), headless: true };
// headless-shell: full Chrome captures tabs in the background as tiled garbage when several render at once
const serveUrl = await bundle({ entryPoint: "src/index.ts", publicDir: "public" });
const inputProps = { dpr: +opt("dpr", Q.dpr) };   // 2 = 2160×3840 inside, 1080×1920 out; --dpr .3 = fast motion preview
const common = { inputProps, serveUrl, browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000, chromeMode: "headless-shell", onBrowserLog: (l) => { if (l.type === "error") console.log("[page]", l.text.slice(0, 300)); } };
const composition = await selectComposition({ ...common, id: "AuraBattles" });
const still = opt("still");
if (still) {
  const dir = opt("dir", "out/stills"); mkdirSync(dir, { recursive: true });
  const puppeteerInstance = await openBrowser("chrome", { browserExecutable, chromiumOptions, chromeMode: "headless-shell" });
  const q = still.split(",").map(Number), jobs = +opt("jobs", 3);
  await Promise.all(Array.from({ length: jobs }, async () => { while (q.length) { const f = q.shift(), t = Date.now(); await renderStill({ ...common, composition, frame: f, output: `${dir}/${String(f).padStart(4, "0")}.png`, scale: +opt("scale", 1), puppeteerInstance }); console.log(f, Date.now() - t, "ms"); } }));
  await puppeteerInstance.close({ silent: true });
} else {
  mkdirSync("out", { recursive: true }); const r = opt("range"), t0 = Date.now(); let n = 0;
  await renderMedia({ ...common, composition, codec: "h264", scale: +opt("scale", 1), muted: A.includes("--muted"), crf: +opt("crf", Q.crf), encodingMaxRate: Q.maxRate, encodingBufferSize: Q.bufferSize, x264Preset: "slow", colorSpace: "bt709", pixelFormat: Q.pixelFormat, imageFormat: Q.imageFormat, audioCodec: "aac", audioBitrate: "320k", concurrency: +opt("jobs", 3), frameRange: r ? r.split("-").map(Number) : null, outputLocation: opt("out", "out/aura-battles.mp4"), onProgress: ({ renderedFrames }) => { if (renderedFrames >= n + 30) { n = renderedFrames; console.log(renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); } } });
  if (!r) { // master: -14 LUFS, true peak under -1.5 dB; picture untouched
    const o = opt("out", "out/aura-battles.mp4"), t = o.replace(/\.mp4$/, "_raw.mp4"); renameSync(o, t);
    const w = o.replace(/\.mp4$/, "_master.wav"); execFileSync("python3", ["scripts/master.py", t, w]);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", t, "-i", w, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", o]);
  }
  console.log("DONE");
}
process.exit(0);
