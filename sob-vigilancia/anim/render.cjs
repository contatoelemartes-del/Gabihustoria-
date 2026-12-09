// Renderiza a animação em vídeo: node render.cjs [saida.mp4] [--preview t1,t2,...]
// Sem --preview, grava todos os quadros (30 fps) e junta com a narração via ffmpeg.
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const path = require("path");

const FPS = 30;
const args = process.argv.slice(2);
const previewIdx = args.indexOf("--preview");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto("file://" + path.join(__dirname, "index.html") + "?t=0");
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

  const out = args[0] || path.join(__dirname, "..", "sob-vigilancia-tiktok.mp4");
  const dir = path.join(__dirname, "..", "audio");
  const starts = [1000, 7500, 15500, 23500, 31500, 37000];
  const afilter = starts.map((s, i) => `[${i + 1}:a]adelay=${s}|${s}[a${i}]`).join(";") +
    ";" + starts.map((_, i) => `[a${i}]`).join("") + "amix=inputs=6:normalize=0,apad[aout]";
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    ...[1, 2, 3, 4, 5, 6].flatMap(i => ["-i", path.join(dir, `n${i}.mp3`)]),
    "-filter_complex", afilter, "-map", "0:v", "-map", "[aout]", "-t", "45",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });

  const total = 45 * FPS;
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
