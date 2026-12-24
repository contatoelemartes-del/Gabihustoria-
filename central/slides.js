// Desenho dos slides: a mesma função pinta a miniatura, o editor e o PNG final (1080 x 1350).
import { ADESIVOS, imgAdesivo } from './adesivos.js';
export const L = 1080, A = 1350;
export const FONTES = { forte: ['800', '"Schibsted Grotesk"'], simples: ['500', '"Schibsted Grotesk"'], italica: ['italic 400', '"Instrument Serif"'] };
const fonte = (f, t) => `${FONTES[f]?.[0] || '800'} ${t}px ${FONTES[f]?.[1] || FONTES.forte[1]}, sans-serif`;
const fotos = {};
const imgFoto = id => fotos[id] ||= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = id.startsWith('blob:') || id.startsWith('data:') ? id : '/_blob/' + id; });

// Palavras entre *asteriscos* saem na letra itálica.
function linhas(g, el) {
  const out = []; let it = false;
  for (const par of String(el.txt || '').split('\n')) {
    let lin = [], larg = 0;
    for (const bruto of par.split(' ')) {
      let p = bruto; const abre = p.startsWith('*'); if (abre) { it = true; p = p.slice(1); }
      const m = p.match(/^(.*?)\*([.,!?:;…]*)$/); const fecha = !!m; if (m) p = m[1] + m[2];
      const est = it ? 'italica' : el.fonte, tam = it && el.fonte !== 'italica' ? el.tam * 1.12 : el.tam;
      g.font = fonte(est, tam); const w = g.measureText(p).width, esp = el.tam * .24;
      if (lin.length && larg + w > el.w) { out.push({ lin, larg: larg - esp }); lin = []; larg = 0; }
      lin.push({ p, est, tam, x: larg, it }); larg += w + esp;
      if (fecha) it = false;
    }
    out.push({ lin, larg: larg - el.tam * .24 });
  }
  return out;
}
export function caixa(g, el) {
  if (el.t === 'adesivo') return { x: el.x, y: el.y, w: el.tam, h: el.tam };
  const ls = linhas(g, el); return { x: el.x, y: el.y, w: el.w, h: ls.length * el.tam * 1.08 };
}
export async function pintar(cv, s, cor, sel = -1) {
  await Promise.all(Object.values(FONTES).map(([p, f]) => document.fonts.load(`${p} 40px ${f}`).catch(() => 0)));
  const foto = s.fundo === 'foto' && s.foto ? await imgFoto(s.foto) : null;
  const ad = {}; for (const e of s.els) if (e.t === 'adesivo' && ADESIVOS[e.nome]) ad[e.nome] = await imgAdesivo(e.nome);
  const g = cv.getContext('2d'); g.setTransform(cv.width / L, 0, 0, cv.width / L, 0, 0); g.clearRect(0, 0, L, A);
  if (foto) {
    const k = Math.max(L / foto.width, A / foto.height), w = foto.width * k, h = foto.height * k; g.drawImage(foto, (L - w) / 2, (A - h) / 2, w, h);
    const d = g.createLinearGradient(0, A * .25, 0, A); d.addColorStop(0, '#0000'); d.addColorStop(1, '#000b'); g.fillStyle = d; g.fillRect(0, 0, L, A);
  } else if (s.fundo === 'listras') { g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, L, A); g.fillStyle = cor; g.globalAlpha = .42; for (let x = 0; x < L; x += 180) g.fillRect(x, 0, 90, A); g.globalAlpha = 1; }
  else if (s.fundo === 'papel') { g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, L, A); g.fillStyle = cor; g.globalAlpha = .3; for (let y = 30; y < A; y += 54) for (let x = 30; x < L; x += 54) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } g.globalAlpha = 1; }
  else if (s.fundo === 'cor') { g.fillStyle = cor; g.fillRect(0, 0, L, A); }
  else { const d = g.createLinearGradient(0, 0, L, A); d.addColorStop(0, '#3a0d4f'); d.addColorStop(1, '#16061f'); g.fillStyle = d; g.fillRect(0, 0, L, A); }
  s.els.forEach((el, i) => {
    const b = caixa(g, el);
    if (el.t === 'adesivo') { const m = ad[el.nome]; if (m) { const r = m.height / m.width; g.drawImage(m, el.x, el.y + el.tam * (1 - r) / 2, el.tam, el.tam * r); } }
    else {
      const ls = linhas(g, el);
      if (el.papel) { g.save(); g.shadowColor = '#0003'; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(b.x - 46, b.y - 40); g.lineTo(b.x + b.w + 40, b.y - 52); g.lineTo(b.x + b.w + 52, b.y + b.h + 38); g.lineTo(b.x - 38, b.y + b.h + 50); g.fill(); g.restore(); }
      ls.forEach((l, n) => { const dx = el.al === 'centro' ? (el.w - l.larg) / 2 : 0; for (const w of l.lin) { g.font = fonte(w.est, w.tam); g.fillStyle = w.it && el.cor2 ? el.cor2 : el.cor; g.textBaseline = 'alphabetic'; g.fillText(w.p, el.x + dx + w.x, el.y + el.tam * .86 + n * el.tam * 1.08); } });
    }
    if (i === sel) { g.strokeStyle = '#8b5cf6'; g.lineWidth = 5; g.strokeRect(b.x - 12, b.y - 12, b.w + 24, b.h + 24); g.fillStyle = '#fff'; for (const [x, y] of [[-12, -12], [b.w + 12, -12], [-12, b.h + 12], [b.w + 12, b.h + 12]]) { g.beginPath(); g.arc(b.x + x, b.y + y, 12, 0, 7); g.fill(); g.stroke(); } }
  });
}
// Transforma o texto que a IA escreveu num slide editável.
const ADS = ['borboleta', 'lua', 'brilho', 'estrela', 'sol', 'creme', 'mariposa', 'coracao'];
export function montar(sl, i, total, { foto, arroba, cor, semente = 0 }) {
  const capa = i === 0, fim = i === total - 1;
  const fundo = foto ? 'foto' : capa ? 'noite' : ['listras', 'papel', 'noite'][(i + semente) % 3];
  const claro = fundo === 'listras' || fundo === 'papel', tinta = claro ? '#2b1420' : '#fffaf0', dest = claro ? `color-mix(in srgb, ${cor} 75%, #300018)` : '#f8bcd5';
  const hex = claro ? escurecer(cor) : dest, els = [];
  if (arroba) els.push({ t: 'texto', txt: '@' + arroba, x: 90, y: 80, w: 660, tam: 36, fonte: 'simples', cor: tinta, al: 'esq' });
  const tam = capa ? 150 : 116, n = (sl.titulo || '').length, tt = n > 60 ? tam * .74 : n > 36 ? tam * .86 : tam;
  const yT = capa ? (foto ? 640 : 420) : 300;
  els.push({ t: 'texto', txt: sl.titulo || '', x: 110, y: yT, w: 860, tam: Math.round(tt), fonte: 'forte', cor: tinta, cor2: hex, al: 'esq', papel: fundo === 'listras' });
  const g = document.createElement('canvas').getContext('2d'), h = caixa(g, els.at(-1)).h;
  if (sl.texto) els.push({ t: 'texto', txt: sl.texto, x: 110, y: Math.min(yT + h + (fundo === 'listras' ? 130 : 50), 1130), w: 860, tam: capa ? 48 : sl.texto.length > 220 ? 46 : 58, fonte: 'simples', cor: tinta, cor2: hex, al: 'esq', papel: fundo === 'listras' });
  els.push({ t: 'adesivo', nome: ADS[(i + semente) % ADS.length], x: 800, y: capa ? 130 : 50, tam: capa ? 220 : 180 });
  if (fim) els.push({ t: 'adesivo', nome: 'coracao', x: 100, y: 1130, tam: 130 });
  return { fundo, foto: foto || '', els };
}
export const escurecer = c => { const n = parseInt(c.slice(1), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * .68).toString(16).padStart(2, '0')).join(''); };
