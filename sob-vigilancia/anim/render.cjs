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
  // [arquivo, início em segundos, volume]
  const W = t => ["sfx-whoosh.mp3", t - .3, .55], P = t => ["sfx-pop.mp3", t, .6];
  const clips = [
    ["musica.mp3", 0, .22],
    ["abertura.mp3", .15, 1.15], ["n1.mp3", 5.4, 1.15], ["n2.mp3", 9.7, 1.15], ["n3.mp3", 13.8, 1.15],
    ["n4.mp3", 21.3, 1.15], ["n5.mp3", 27.6, 1.15], ["promessa.mp3", 30.8, 1.2], ["n6.mp3", 34.4, 1.15], ["chamada.mp3", 41.2, 1.15],
    W(9.0), W(13.4), W(18.2), W(20.4), W(33.6),
    ["sfx-splash.mp3", 10.15, .7], ["sfx-soco.mp3", 15.78, .9],
    ["sfx-camera.mp3", 26.1, .7], ["sfx-impacto.mp3", 40.0, .9],
    P(5.4), P(9.7), P(13.8), P(21.46), P(23.06), P(24.26), P(29.2), P(34.2), P(35.4), P(42.0),
  ];
  const afilter = clips.map(([f, t, v], i) => `[${i + 1}:a]adelay=${Math.round(t * 1000)}|${Math.round(t * 1000)},volume=${v}[a${i}]`).join(";") +
    ";" + clips.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${clips.length}:normalize=0,afade=t=out:st=45.3:d=1.2,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,apad[aout]`;
  const DUR = 46.5;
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
