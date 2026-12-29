// Adesivos desenhados em SVG. Servem na página e dentro dos slides (canvas).
const asa = (a, b, c) => `
<g><path d="M60 58C50 20 18 4 7 16c-9 12 4 40 50 46z" fill="${a}"/><path d="M57 62C30 58 14 74 20 90c7 16 32 6 40-24z" fill="${b}"/>
<path d="M58 58C44 36 28 22 14 20M57 60C40 48 24 42 11 34M57 65C44 70 34 78 27 90" fill="none" stroke="${c}" stroke-width="1.6" opacity=".55"/>
<path d="M8 15c8-8 22-2 32 10-10-7-22-11-32-10z" fill="${c}" opacity=".35"/><circle cx="29" cy="84" r="4" fill="${c}" opacity=".6"/></g>`;
const bicho = (a, b, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="200" viewBox="0 0 120 100">${asa(a, b, c)}<g transform="matrix(-1 0 0 1 120 0)">${asa(a, b, c)}</g>
<path d="M60 46c4 8 4 28 0 38-4-10-4-30 0-38z" fill="#4a3035"/><path d="M59 47C56 38 52 34 47 32M61 47c3-9 7-13 12-15" fill="none" stroke="#4a3035" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const raios = Array.from({ length: 14 }, (_, i) => `<path d="M53 26Q60 ${i % 2 ? 10 : 0} 67 26z" transform="rotate(${i * 360 / 14} 60 60)" fill="${i % 2 ? '#c98a1d' : '#e9b53c'}"/>`).join('');
export const ADESIVOS = {
  borboleta: bicho('#f6c3d3', '#f9dbe4', '#c9638a'),
  creme: bicho('#f4ead0', '#f08fae', '#a98a55'),
  mariposa: bicho('#cfcac3', '#b5afa8', '#6d6660'),
  lua: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120"><path d="M86 8C44 2 12 30 12 64c0 32 30 54 66 46 12-3 22-9 28-17-22 6-44-4-50-24-2-7 0-10-5-13 6-3 5-7 7-14C62 24 72 13 86 8z" fill="#e6d978"/><path d="M12 64c0 32 30 54 66 46 12-3 22-9 28-17-34 16-74 2-84-36-3-10-1-22 5-33C17 34 12 48 12 64z" fill="#c4ac45" opacity=".6"/><path d="M41 50q6-5 11-1M43 55q4 3 8 0M46 76q5 3 10 0" fill="none" stroke="#5d4a1a" stroke-width="2" stroke-linecap="round"/><circle cx="36" cy="70" r="6" fill="#e58a6a" opacity=".5"/></svg>`,
  sol: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120">${raios}<circle cx="60" cy="60" r="33" fill="#b97b18"/><circle cx="58" cy="58" r="31" fill="#f0c04a"/><path d="M42 52q6-5 11 0M65 52q6-5 11 0M58 53q-3 11-1 13 3 2 6 0M48 73q11 9 22 0" fill="none" stroke="#6f4508" stroke-width="2.4" stroke-linecap="round"/><circle cx="43" cy="66" r="5" fill="#dc7f3b" opacity=".55"/><circle cx="75" cy="66" r="5" fill="#dc7f3b" opacity=".55"/></svg>`,
  estrela: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120"><path d="M62 5 74 42l40 1-32 24 13 40-34-23-34 26 11-41L6 47l40-3z" fill="#c9d3c4" stroke="#8b9a88" stroke-width="2" stroke-linejoin="round"/><path d="M62 5 61 84l34 23-13-40 32-24-40-1z" fill="#9fae9c" opacity=".5"/><path d="M47 55q5-4 9 0M66 55q5-4 9 0M55 70q6 4 12 0" fill="none" stroke="#4c584b" stroke-width="2" stroke-linecap="round"/><circle cx="48" cy="64" r="4" fill="#d98f86" opacity=".6"/><circle cx="75" cy="64" r="4" fill="#d98f86" opacity=".6"/></svg>`,
  brilho: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120"><path d="M52 14q5 38 42 46-37 8-42 46-5-38-42-46 37-8 42-46z" fill="#f4cf52"/><path d="M96 8q2 15 17 18-15 3-17 18-2-15-17-18 15-3 17-18z" fill="#f7dd84"/></svg>`,
  coracao: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120"><path d="M60 106C18 76 8 54 14 34 21 13 48 12 60 34c12-22 39-21 46 0 6 20-4 42-46 72z" fill="#d9476f"/><path d="M24 40c2-11 12-16 21-12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/></svg>`,
};
const cache = {};
export const imgAdesivo = n => cache[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(ADESIVOS[n]); });
