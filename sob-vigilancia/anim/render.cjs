// Renderiza uma animação em vídeo (30 fps, 1080x1920) e mixa a trilha definida na própria página.
//   node render.cjs [pagina.html] [saida.mp4]
//   node render.cjs [pagina.html] --preview t1,t2,... pasta
// A página define window.render(t), window.DURATION e window.AUDIO = { out, fadeAt, clips: [[arquivo, início, volume], ...] }.
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const path = require("path");

const FPS = 30;
let args = process.argv.slice(2);
const pageFile = args[0] && args[0].endsWith(".html") ? args.shift() : "index.html";
const previewIdx = args.indexOf("--preview");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto("file://" + path.join(__dirname, pageFile) + "?t=0");
  await page.evaluate(() => document.fonts.ready);

  if (previewIdx >= 0) {
    const times = args[previewIdx + 1].split(",").map(Number);
    for (const t of times) {
      await page.evaluate(t => render(t), t);
      await page.screenshot({ path: path.join(args[previewIdx + 2] || ".", `p_${t}.png`) });
    }
    await browser.close();
    return;
  }

  const { DUR, audio } = await page.evaluate(() => ({ DUR: window.DURATION, audio: window.AUDIO }));
  const out = args[0] || path.join(__dirname, "..", audio.out);
  const dir = path.join(__dirname, "..", "audio");
  const clips = audio.clips;
  const afilter = clips.map(([f, t, v], i) => `[${i + 1}:a]adelay=${Math.round(t * 1000)}|${Math.round(t * 1000)},volume=${v}[a${i}]`).join(";") +
    ";" + clips.map((_, i) => `[a${i}]`).join("") +
    `amix=inputs=${clips.length}:normalize=0,afade=t=out:st=${audio.fadeAt}:d=${(DUR - audio.fadeAt).toFixed(2)},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,apad[aout]`;
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    ...clips.flatMap(([f]) => ["-i", path.join(dir, f)]),
    "-filter_complex", afilter, "-map", "0:v", "-map", "[aout]", "-t", String(DUR),
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });

  const total = Math.round(DUR * FPS);
  for (let f = 0; f < total; f++) {
    await page.evaluate(t => render(t), f / FPS);
    const buf = await page.screenshot({ type: "jpeg", quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
    if (f % 150 === 0) console.log(`quadro ${f}/${total}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on("close", r));
  await browser.close();
  console.log("Pronto:", out);
})();
