// Gera os 4 slides do carrossel em PNG 1080x1350 (4:5).
// Uso: node render.mjs "Nome da Loja" "@perfil"
const { chromium } = require("playwright");
const { pathToFileURL } = require("url");
const path = require("path");
const fs = require("fs");

const dir = __dirname;
const [loja = "NOME DA LOJA", arroba = "@perfil"] = process.argv.slice(2);
const out = path.join(dir, "slides");
fs.mkdirSync(out, { recursive: true });

(async () => {
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1500 }, deviceScaleFactor: 1 });
await page.addInitScript(cfg => { window.CONFIG = cfg; }, { loja, arroba, depois: "depois-mesa-ceia.jpg" });
await page.goto(pathToFileURL(path.join(dir, "carrossel.html")).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
const nomes = ["01-capa", "02-antes", "03-depois", "04-visite-a-loja"];
for (let i = 0; i < 4; i++) {
  await page.locator(`#s${i + 1}`).screenshot({ path: path.join(out, `${nomes[i]}.png`) });
}
await browser.close();
console.log("ok:", out);
})();
