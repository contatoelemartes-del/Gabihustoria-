// Funções compartilhadas pelas animações de Sob Vigilância (personagens, cenários, interface, legendas).
// ---------- utilidades ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const ease = p => (p = clamp(p), p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOut = p => 1 - Math.pow(1 - clamp(p), 3);
const backOut = p => { p = clamp(p); const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
const prog = (t, a, b) => clamp((t - a) / (b - a));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const g = (inner, tr = "") => `<g transform="${tr}">${inner}</g>`;

// ---------- paleta ----------
const C = {
  skinBoy: "#b27b52", skinGirl: "#f1c6a4", hair: "#17181b", red: "#d9432b",
  shirt: "#8b9097", denim: "#4b6b90", dress: "#f3efe6", mud: "#7a5a3c", flip: "#2f7de0",
  ink: "#1b1b1d", yellow: "#f5c242", tagRed: "#e0483a"
};

// ---------- rosto ----------
function eyes(o, y, dx, r, col) {
  const lx = o.lookX || 0, ly = o.lookY || 0;
  if (o.closed) return [-dx, dx].map(x => `<path d="M${x - r * 1.3},${y} Q${x},${y - r * 1.6} ${x + r * 1.3},${y}" stroke="${C.ink}" stroke-width="${r * .7}" fill="none" stroke-linecap="round"/>`).join("");
  let s = [-dx, dx].map(x => `<ellipse cx="${x + lx}" cy="${y + ly}" rx="${r * .8}" ry="${r}" fill="${col}"/><circle cx="${x + lx + r * .3}" cy="${y + ly - r * .35}" r="${r * .25}" fill="#fff" opacity=".8"/>`).join("");
  if (o.lids) s += [-dx, dx].map(x => `<rect x="${x - r * 1.2}" y="${y - r * 1.4}" width="${r * 2.4}" height="${r * 1.25}" fill="${o.skin}"/>`).join("");
  return s;
}
function brows(o, y, dx, w, th) {
  const m = o.mood;
  const tilt = m === "angry" || m === "grumpy" ? 9 : m === "soft" ? -6 : m === "deadpan" ? 3 : 0;
  return [-1, 1].map(sd => `<line x1="${sd * (dx + w / 2)}" y1="${y - tilt}" x2="${sd * (dx - w / 2)}" y2="${y + tilt}" stroke="${C.hair}" stroke-width="${th}" stroke-linecap="round"/>`).join("");
}
function mouth(o, y, w) {
  switch (o.mood) {
    case "happy": case "laugh":
      return `<path d="M${-w},${y - 6} Q0,${y + w * 1.3} ${w},${y - 6} Z" fill="#7a2a24"/>
              <rect x="${-w * .62}" y="${y - 6}" width="${w * .5}" height="${w * .32}" fill="#fff"/>
              <rect x="${w * .12}" y="${y - 6}" width="${w * .5}" height="${w * .32}" fill="#fff"/>`;
    case "angry": return `<path d="M${-w * .6},${y + 6} Q0,${y - 8} ${w * .6},${y + 6}" stroke="${C.ink}" stroke-width="${w * .22}" fill="none" stroke-linecap="round"/>`;
    case "soft": return `<path d="M${-w * .5},${y} Q0,${y + 5} ${w * .5},${y}" stroke="${C.ink}" stroke-width="${w * .2}" fill="none" stroke-linecap="round"/>`;
    case "smile": return `<path d="M${-w * .6},${y - 2} Q0,${y + 16} ${w * .6},${y - 2}" stroke="#8a3a30" stroke-width="${w * .2}" fill="none" stroke-linecap="round"/>`;
    default: return `<path d="M${-w * .55},${y + 3} L${w * .55},${y + 1}" stroke="${C.ink}" stroke-width="${w * .22}" stroke-linecap="round"/>`;
  }
}

// ---------- personagens (origem no chão, centro do corpo) ----------
function boyHead(o) {
  const sk = C.skinBoy; o.skin = sk;
  return `<circle cx="-72" cy="-282" r="15" fill="${sk}"/><circle cx="72" cy="-282" r="15" fill="${sk}"/>
  <circle cx="0" cy="-285" r="74" fill="${sk}"/>
  ${o.bruise ? `<ellipse cx="27" cy="-284" rx="25" ry="21" fill="#7b4a9a" opacity=".8"/>` : ""}
  <path d="M-78,-296 Q-84,-372 0,-374 Q84,-372 78,-296 L64,-318 L48,-300 L30,-326 L12,-304 L-6,-330 L-24,-304 L-42,-326 L-58,-300 Z" fill="${C.hair}"/>
  ${eyes(o, -284, 27, 10, C.ink)}${brows(o, -312, 27, 30, 8)}${mouth(o, -244, 20)}`;
}
function boySit(o = {}) {
  return `<ellipse cx="0" cy="6" rx="120" ry="18" fill="#000" opacity=".18"/>
  <rect x="-64" y="-205" width="128" height="170" rx="36" fill="${C.shirt}"/>
  <path d="M-30,-120 l14,10 l-10,8" stroke="#6f747b" stroke-width="5" fill="none"/>
  <rect x="-72" y="-72" width="144" height="62" rx="24" fill="${C.denim}"/>
  <rect x="-62" y="-150" width="46" height="152" rx="22" fill="${C.skinBoy}"/>
  <rect x="16" y="-150" width="46" height="152" rx="22" fill="${C.skinBoy}"/>
  <ellipse cx="39" cy="-140" rx="15" ry="12" fill="#c4473a"/>
  <ellipse cx="-40" cy="6" rx="32" ry="14" fill="${C.skinBoy}"/><ellipse cx="40" cy="6" rx="32" ry="14" fill="${C.skinBoy}"/>
  <rect x="-80" y="-182" width="160" height="34" rx="17" fill="${C.skinBoy}"/>
  <rect x="-16" y="-226" width="32" height="30" fill="${C.skinBoy}"/>
  ${boyHead(o)}`;
}
function boyStand(o = {}) {
  return `<ellipse cx="0" cy="6" rx="110" ry="16" fill="#000" opacity=".18"/>
  <rect x="-50" y="-170" width="40" height="170" rx="18" fill="${C.skinBoy}"/><rect x="10" y="-170" width="40" height="170" rx="18" fill="${C.skinBoy}"/>
  <ellipse cx="-34" cy="2" rx="30" ry="12" fill="${C.skinBoy}"/><ellipse cx="34" cy="2" rx="30" ry="12" fill="${C.skinBoy}"/>
  <rect x="-62" y="-230" width="124" height="82" rx="20" fill="${C.denim}"/>
  ${o.spread ? `<rect x="-210" y="-392" width="160" height="34" rx="17" fill="${C.skinBoy}"/><rect x="50" y="-392" width="160" height="34" rx="17" fill="${C.skinBoy}"/>`
    : `<rect x="-92" y="-380" width="34" height="150" rx="17" fill="${C.skinBoy}"/><rect x="58" y="-380" width="34" height="150" rx="17" fill="${C.skinBoy}"/>`}
  <rect x="-66" y="-395" width="132" height="190" rx="36" fill="${C.shirt}"/>
  <rect x="-16" y="-414" width="32" height="30" fill="${C.skinBoy}"/>
  ${g(boyHead(o), "translate(0,-140)")}`;
}
function girlHead(o) {
  const sk = C.skinGirl; o.skin = sk;
  const fr = [[-34, -208], [-26, -202], [-40, -200], [34, -208], [26, -202], [40, -200]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#c9875e"/>`).join("");
  return `<circle cx="-74" cy="-222" r="30" fill="${C.red}"/><circle cx="-90" cy="-196" r="20" fill="${C.red}"/>
  <circle cx="74" cy="-222" r="30" fill="${C.red}"/><circle cx="92" cy="-198" r="20" fill="${C.red}"/>
  <circle cx="-56" cy="-232" r="8" fill="${C.flip}"/><circle cx="56" cy="-232" r="8" fill="${C.flip}"/>
  <circle cx="0" cy="-225" r="62" fill="${sk}"/>${fr}
  <path d="M-66,-226 Q-70,-296 0,-296 Q70,-296 66,-226 Q52,-262 20,-262 L10,-248 L-2,-264 Q-46,-266 -66,-226 Z" fill="${C.red}"/>
  ${eyes(o, -222, 24, 11, "#3a2418")}${brows(o, -246, 24, 24, 6)}${mouth(o, -186, 18)}`;
}
function dress(w = 96) {
  return `<path d="M-48,-168 L48,-168 L${w},-18 Q0,10 ${-w},-18 Z" fill="${C.dress}"/>
  <path d="M${-w + 6},-26 Q0,2 ${w - 6},-26 L${w},-18 Q0,10 ${-w},-18 Z" fill="${C.mud}" opacity=".85"/>
  <ellipse cx="-30" cy="-100" rx="14" ry="10" fill="${C.mud}"/><ellipse cx="26" cy="-62" rx="18" ry="12" fill="${C.mud}"/>
  <ellipse cx="10" cy="-134" rx="8" ry="6" fill="${C.mud}"/><ellipse cx="-52" cy="-48" rx="10" ry="8" fill="${C.mud}"/>`;
}
function flipflop(x, y, s = 1, rot = 0) {
  return g(`<ellipse cx="0" cy="0" rx="30" ry="14" fill="${C.flip}"/><path d="M-18,-4 L2,-14 L20,-4" stroke="#1d4f99" stroke-width="5" fill="none" stroke-linecap="round"/>`, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function girlSit(o = {}) {
  return `<ellipse cx="0" cy="8" rx="110" ry="16" fill="#000" opacity=".18"/>
  <path d="M-42,-160 Q-84,-110 -92,-50" stroke="${C.skinGirl}" stroke-width="20" fill="none" stroke-linecap="round"/>
  <path d="M42,-160 Q84,-110 92,-50" stroke="${C.skinGirl}" stroke-width="20" fill="none" stroke-linecap="round"/>
  ${dress()}
  <rect x="-48" y="-14" width="28" height="30" rx="12" fill="${C.skinGirl}"/><rect x="20" y="-14" width="28" height="30" rx="12" fill="${C.skinGirl}"/>
  ${o.noFlip ? "" : flipflop(-34, 22, .95)}<ellipse cx="-34" cy="18" rx="22" ry="12" fill="${C.skinGirl}"/>
  <ellipse cx="34" cy="18" rx="22" ry="12" fill="${C.skinGirl}"/><ellipse cx="34" cy="24" rx="24" ry="7" fill="${C.mud}" opacity=".7"/>
  <rect x="-14" y="-180" width="28" height="24" fill="${C.skinGirl}"/>
  ${girlHead(o)}`;
}

// ---------- cenários ----------
function street(extraSky = 0) {
  let s = `<rect x="-200" y="${-extraSky}" width="1480" height="${1320 + extraSky}" fill="#efb57a"/>
  <rect x="-200" y="${-extraSky}" width="1480" height="${extraSky + 320}" fill="#f4cf98"/>
  <rect x="-200" y="320" width="1480" height="260" fill="#f2c189"/>
  <circle cx="780" cy="560" r="96" fill="#fbe6b8"/>`;
  const r = rng(3);
  for (let i = 0; i < 9; i++) {
    const cy = -extraSky + 200 + i * (extraSky + 300) / 9, cx = r() * 1000;
    s += `<g opacity=".9"><ellipse cx="${cx}" cy="${cy}" rx="${110 + r() * 80}" ry="34" fill="#fbe2bf"/><ellipse cx="${cx + 60}" cy="${cy - 20}" rx="70" ry="34" fill="#fbe2bf"/></g>`;
  }
  s += `<path d="M-200,1010 L60,1010 L60,930 L210,930 L210,980 L380,980 L380,900 L520,900 L520,960 L700,960 L700,910 L860,910 L860,990 L1280,990 L1280,1320 L-200,1320 Z" fill="#c98b60" opacity=".55"/>`;
  // casa azul
  s += `<polygon points="0,770 260,600 520,770" fill="#b5563a"/><rect x="20" y="770" width="480" height="560" fill="#4f7fa8"/>
  <rect x="60" y="880" width="140" height="130" fill="#2f4f6e"/><line x1="130" y1="880" x2="130" y2="1010" stroke="#4f7fa8" stroke-width="8"/>
  <line x1="60" y1="945" x2="200" y2="945" stroke="#4f7fa8" stroke-width="8"/>
  <rect x="300" y="960" width="130" height="370" fill="#2f4f6e"/><circle cx="410" cy="1150" r="8" fill="#d6b45a"/>
  <path d="M40,1250 l40,-18 l30,14 l-20,26 Z M440,820 l30,10 l-8,30 l-26,-12 Z" fill="#8fb0cc"/>`;
  // casa amarela, muro descascado
  s += `<polygon points="570,790 820,640 1080,790" fill="#a84f35"/><rect x="590" y="790" width="470" height="540" fill="#e1b54b"/>
  <path d="M640,860 l70,-10 l20,60 l-40,40 l-60,-20 Z M900,1100 l90,10 l10,80 l-70,20 l-40,-50 Z M700,1230 l60,-20 l30,50 l-80,20 Z" fill="#c9a07a"/>
  <path d="M760,800 l-20,60 l30,40 l-25,70 M1000,900 l-30,50 l20,40" stroke="#8a6a3a" stroke-width="5" fill="none"/>
  <rect x="860" y="870" width="130" height="120" fill="#6b5236"/><rect x="660" y="1010" width="120" height="320" fill="#7a5a3c"/>`;
  // postes e fios
  s += `<rect x="528" y="560" width="18" height="770" fill="#5a4636"/><rect x="498" y="590" width="80" height="12" fill="#5a4636"/>
  <path d="M-200,640 Q170,700 500,596 M578,596 Q820,690 1280,630 M-200,700 Q200,760 520,640" stroke="#3b2f27" stroke-width="4" fill="none"/>`;
  // chão de terra e poça
  s += `<rect x="-200" y="1320" width="1480" height="700" fill="#9a7550"/>
  <path d="M-200,1400 Q540,1370 1280,1420 M-200,1820 Q540,1780 1280,1840" stroke="#86643f" stroke-width="10" fill="none"/>
  ${[[90, 1460], [960, 1500], [200, 1870], [880, 1860], [640, 1440]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="16" ry="9" fill="#7d6044"/>`).join("")}
  <ellipse cx="540" cy="1625" rx="360" ry="104" fill="#6e5238"/>
  <ellipse cx="540" cy="1622" rx="330" ry="90" fill="#6d7f8c"/>
  <ellipse cx="470" cy="1600" rx="150" ry="22" fill="#a9bccb" opacity=".45"/>`;
  return s;
}
function boston() {
  let s = `<rect x="-200" y="-800" width="1480" height="2800" fill="#121927"/>
  <circle cx="900" cy="-500" r="60" fill="#dfe6f0" opacity=".85"/>`;
  const r = rng(11);
  const bld = (x0, x1, top, col) => {
    let b = `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${1560 - top}" fill="${col}"/>
    <rect x="${x0 - 10}" y="${top - 26}" width="${x1 - x0 + 20}" height="30" fill="#2b2f38"/>`;
    for (let y = top + 70; y < 1400; y += 250) for (let x = x0 + 40; x < x1 - 100; x += 150) {
      const lit = r() < .3;
      b += `<rect x="${x}" y="${y}" width="100" height="150" fill="${lit ? "#f2b33d" : "#262c36"}"/>
      <rect x="${x - 8}" y="${y + 150}" width="116" height="12" fill="#c8ccd2"/>`;
    }
    return b;
  };
  s += bld(-60, 420, -560, "#6e3328") + bld(440, 1140, -760, "#7d3b2d");
  // janela do 3º andar (Gabrielle)
  s += `<rect x="530" y="550" width="210" height="280" fill="#ffcf7a"/>
  <circle cx="635" cy="690" r="240" fill="#ffcf7a" opacity=".12"/>
  <rect x="520" y="830" width="230" height="16" fill="#c8ccd2"/>
  <path d="M590,830 Q592,720 636,708 Q680,720 682,830 Z" fill="#2d2324"/>
  <circle cx="636" cy="672" r="36" fill="#2d2324"/>
  <path d="M598,700 Q590,640 636,630 Q684,640 676,704 Q690,740 668,760 Q676,700 636,676 Q598,700 604,760 Q582,740 598,700 Z" fill="${C.red}"/>
  <line x1="635" y1="550" x2="635" y2="830" stroke="#e8a94a" stroke-width="6"/>`;
  // rua, calçada com neve, poste de luz
  s += `<rect x="-200" y="1560" width="1480" height="120" fill="#dfe6ee"/><rect x="-200" y="1680" width="1480" height="400" fill="#2a2f37"/>
  <polygon points="140,1010 -60,1600 340,1600" fill="#f6d68a" opacity=".13"/>
  <rect x="130" y="980" width="16" height="600" fill="#1b1e24"/><rect x="100" y="975" width="76" height="22" rx="8" fill="#1b1e24"/>
  <circle cx="138" cy="1004" r="16" fill="#ffe3a0"/>`;
  return s;
}
function car(x, y) {
  return g(`<path d="M0,0 L0,-90 Q10,-110 70,-114 L170,-180 Q200,-196 330,-196 Q430,-196 480,-120 L600,-110 Q640,-104 640,-60 L640,0 Z" fill="#0d0f12"/>
  <path d="M190,-170 L330,-176 L330,-118 L150,-118 Z M350,-176 Q420,-176 456,-120 L350,-118 Z" fill="#2d3846"/>
  <path d="M170,-182 Q200,-200 330,-200 Q430,-200 476,-130" stroke="#eef2f6" stroke-width="12" fill="none" stroke-linecap="round"/>
  <circle cx="130" cy="0" r="46" fill="#1d2025"/><circle cx="130" cy="0" r="20" fill="#5a606a"/>
  <circle cx="510" cy="0" r="46" fill="#1d2025"/><circle cx="510" cy="0" r="20" fill="#5a606a"/>
  <rect x="610" y="-80" width="30" height="16" rx="6" fill="#f2e3b0"/>`, `translate(${x},${y})`);
}
function man(o = {}) {
  const sk = C.skinBoy; o.skin = sk;
  return `<rect x="-46" y="-260" width="38" height="260" fill="#1f2228"/><rect x="8" y="-260" width="38" height="260" fill="#1f2228"/>
  <ellipse cx="-30" cy="0" rx="36" ry="13" fill="#0a0b0d"/><ellipse cx="30" cy="0" rx="36" ry="13" fill="#0a0b0d"/>
  <path d="M-82,-600 L82,-600 L108,-200 L-108,-200 Z" fill="#111317"/>
  <path d="M-34,-600 L34,-600 L22,-340 L-22,-340 Z" fill="#262a31"/>
  <path d="M-20,-600 L20,-600 L0,-540 Z" fill="#f2f2f2"/><path d="M-6,-560 L6,-560 L8,-450 L0,-436 L-8,-450 Z" fill="#1a1c20"/>
  <rect x="-26" y="-352" width="52" height="12" fill="#0a0b0d"/><path d="M12,-356 l14,0 l0,14 l-7,8 l-7,-8 Z" fill="#e3b341"/>
  <rect x="-110" y="-590" width="40" height="300" rx="20" fill="#111317"/><rect x="70" y="-590" width="40" height="300" rx="20" fill="#111317"/>
  <path d="M-82,-600 L-30,-600 L-60,-470 Z M82,-600 L30,-600 L60,-470 Z" fill="#1c1f24"/>
  <rect x="-18" y="-640" width="36" height="44" fill="${sk}"/>
  ${g(`<circle cx="0" cy="-285" r="72" fill="${sk}"/>
  <path d="M-74,-296 Q-80,-372 0,-372 Q80,-372 74,-296 Q70,-330 20,-336 Q-40,-344 -74,-296 Z" fill="${C.hair}"/>
  ${eyes(o, -282, 26, 9, C.ink)}${brows(o, -308, 26, 30, 7)}${mouth(o, -240, 18)}`, "translate(0,-385) rotate(-10,0,-285)")}`;
}

// ---------- elementos de interface ----------
function card(cx, cy, head, title, sub, p, col = "#fbf3dd", headCol = C.yellow) {
  const s = backOut(p); if (p <= 0) return "";
  const w = 520, h = sub ? 210 : 160;
  return g(`<rect x="${-w / 2 + 8}" y="${-h / 2 + 10}" width="${w}" height="${h}" rx="18" fill="#000" opacity=".35"/>
  <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="18" fill="${col}"/>
  <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="52" rx="18" fill="${headCol}"/><rect x="${-w / 2}" y="${-h / 2 + 30}" width="${w}" height="22" fill="${headCol}"/>
  <text x="0" y="${-h / 2 + 38}" class="anton" font-size="30" text-anchor="middle" fill="#3a2a10" letter-spacing="3">${head}</text>
  <text x="0" y="${-h / 2 + 116}" class="anton" font-size="64" text-anchor="middle" fill="#1b1b1d">${title}</text>
  ${sub ? `<text x="0" y="${-h / 2 + 172}" class="anton" font-size="36" text-anchor="middle" fill="#6a5a40">${sub}</text>` : ""}`,
    `translate(${cx},${cy}) rotate(-2) scale(${s})`);
}
function hud(cx, cy, tag, big, p) {
  if (p <= 0) return ""; const s = backOut(p);
  return g(`<rect x="-80" y="-150" width="160" height="44" rx="6" fill="${C.tagRed}"/>
  <text x="0" y="-117" class="anton" font-size="28" text-anchor="middle" fill="#fff" letter-spacing="2">${tag}</text>
  <rect x="-200" y="-96" width="400" height="150" rx="22" fill="#15171b" stroke="#f3f3f3" stroke-width="6"/>
  <text x="0" y="26" class="anton" font-size="112" text-anchor="middle" fill="${C.yellow}">${big}</text>`, `translate(${cx},${cy}) scale(${s})`);
}
function bubble(cx, cy, text, p, tailDir = 1) {
  if (p <= 0) return ""; const s = backOut(p);
  const w = text.length * 42 + 90;
  return g(`<rect x="${-w / 2}" y="-70" width="${w}" height="130" rx="40" fill="#fff" stroke="#1b1b1d" stroke-width="8"/>
  <path d="M${tailDir * 20},56 L${tailDir * 70},120 L${tailDir * 70},52 Z" fill="#fff" stroke="#1b1b1d" stroke-width="8" stroke-linejoin="round"/>
  <rect x="${tailDir > 0 ? 14 : -80}" y="40" width="66" height="16" fill="#fff"/>
  <text x="0" y="28" class="anton" font-size="84" text-anchor="middle" fill="#1b1b1d">${text}</text>`, `translate(${cx},${cy}) scale(${s})`);
}
function snow(t, n = 150, seed = 5) {
  const r = rng(seed); let s = "";
  for (let i = 0; i < n; i++) {
    const x0 = r() * 1080, y0 = r() * 1920, sp = 70 + r() * 120, rad = 3 + r() * 6;
    const y = (y0 + t * sp) % 1980 - 30, x = x0 + Math.sin(t * .9 + i) * 22;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}" fill="#fff" opacity="${(.55 + r() * .45).toFixed(2)}"/>`;
  }
  return s;
}


function captions(t, y = 1200) {
  for (const L of LINES) {
    if (t < L.at || t > L.end) continue;
    const lt = t - L.at; let chunk = null;
    for (let i = 0; i < L.chunks.length; i++) if (lt >= L.chunks[i][0][1]) chunk = L.chunks[i];
    if (!chunk) return "";
    const words = chunk.filter(w => lt >= w[1]);
    const lines = [[]]; let len = 0;
    for (const [w, ws] of words) { if (len + w.length > 15 && lines[lines.length - 1].length) { lines.push([]); len = 0; } lines[lines.length - 1].push([w, ws]); len += w.length + 1; }
    return lines.map((ln, i) => `<text class="cap" x="540" y="${y + i * 110}">${ln.map(([w, ws]) => {
      const clean = w.toUpperCase().replace(/[.,:]/g, ""); const pop = backOut(prog(lt, ws, ws + .18));
      return `<tspan fill="${HL.has(clean.replace(/\./g, "")) ? C.yellow : "#fff"}" font-size="${(96 * (.7 + .3 * pop)).toFixed(1)}">${w.toUpperCase()} </tspan>`;
    }).join("")}</text>`).join("");
  }
  return "";
}


const DEFS = `<defs><filter id="blur"><feGaussianBlur stdDeviation="6"/></filter><filter id="blur2"><feGaussianBlur stdDeviation="14"/></filter>
  <pattern id="scan" width="4" height="6" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000" opacity=".35"/></pattern><filter id="sil"><feColorMatrix type="matrix" values="0 0 0 0 .05  0 0 0 0 .06  0 0 0 0 .08  0 0 0 1 0"/></filter><radialGradient id="vig" cx=".5" cy=".45" r=".7"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>`;

function cam(inner, cx, cy, z) { return g(inner, `translate(540,960) scale(${z}) translate(${-cx},${-cy})`); }
function surveillance(T, label) {
  const blink = Math.floor(T * 2) % 2 === 0;
  const c = (x, y, sx, sy) => `<path d="M${x},${y + sy * 90} L${x},${y} L${x + sx * 90},${y}" stroke="#fff" stroke-width="8" fill="none" opacity=".9"/>`;
  const sec = Math.floor(12 + T) % 60, ss = String(sec).padStart(2, "0");
  return `<rect width="1080" height="1920" fill="url(#scan)" opacity=".5"/>
  ${c(60, 140, 1, 1)}${c(1020, 140, -1, 1)}${c(60, 1780, 1, -1)}${c(1020, 1780, -1, -1)}
  ${blink ? `<circle cx="120" cy="220" r="18" fill="#ff2a2a"/>` : ""}
  <text x="152" y="236" font-family="JetBrains Mono, monospace" font-weight="700" font-size="44" fill="#fff">REC</text>
  <text x="1000" y="236" font-family="JetBrains Mono, monospace" font-weight="700" font-size="34" fill="#fff" text-anchor="end">${label}</text>
  <text x="120" y="1740" font-family="JetBrains Mono, monospace" font-weight="700" font-size="34" fill="#fff">23:47:${ss}</text>`;
}

function titleCard(T, a, sub = `ELA <tspan fill="${C.yellow}">NUNCA</tspan> SOUBE DA PROMESSA.`) {
  const lt = T - a, p = ease(prog(lt, 0, .5)), q = ease(prog(lt, 1.2, 1.8)), k = ease(prog(lt, 2.0, 2.4));
  const pulse = 1 + .05 * Math.sin(lt * 7) * (lt > 2.4 ? 1 : 0);
  const shake = lt < .35 ? (Math.random() - .5) * 26 : 0;
  return `<rect width="1080" height="1920" fill="#0c0d10"/>` + snow(T, 60, 9).replace(/fill="#fff"/g, 'fill="#fff" fill-opacity=".35"') +
    g(`<text x="540" y="860" class="anton" font-size="${150 * (1.6 - .6 * p)}" text-anchor="middle" fill="#fff" opacity="${p}" letter-spacing="4">SOB VIGILÂNCIA</text>
     <rect x="${540 - 300 * p}" y="905" width="${600 * p}" height="8" fill="${C.yellow}"/>
     <text x="540" y="1010" class="anton" font-size="58" text-anchor="middle" fill="#fff" opacity="${q}">${sub}</text>`, `translate(${shake},0)`) +
    (k > 0 ? g(`<rect x="-260" y="-70" width="520" height="140" rx="70" fill="${C.tagRed}"/>
       <text x="0" y="28" class="anton" font-size="76" text-anchor="middle" fill="#fff">LINK NA BIO</text>
       <polygon points="-30,110 30,110 0,150" fill="${C.tagRed}"/>`, `translate(540,1300) scale(${backOut(k) * pulse})`) : "") +
    `<text x="540" y="1520" class="anton" font-size="44" text-anchor="middle" fill="#fff" opacity="${k * .8}">LEIA AGORA</text>`;
}
// ---------- cenas novas: o empurrão e a briga ----------
function bully(o = {}) {
  const sk = "#c98f66", ext = o.arm || 0;
  const fx = lerp(-90, -250, ext), fy = lerp(-250, -430, ext);
  o.skin = sk;
  return `<ellipse cx="0" cy="6" rx="130" ry="18" fill="#000" opacity=".18"/>
  <rect x="-56" y="-200" width="46" height="200" rx="20" fill="${sk}"/><rect x="10" y="-200" width="46" height="200" rx="20" fill="${sk}"/>
  <ellipse cx="-36" cy="2" rx="36" ry="13" fill="#2a2a2a"/><ellipse cx="36" cy="2" rx="36" ry="13" fill="#2a2a2a"/>
  <rect x="-74" y="-272" width="148" height="96" rx="22" fill="#3d3f46"/>
  <rect x="64" y="-462" width="40" height="190" rx="20" fill="${sk}"/>
  <rect x="-82" y="-482" width="164" height="232" rx="42" fill="#9b3b36"/>
  <path d="M-66,-440 L${fx},${fy}" stroke="${sk}" stroke-width="40" stroke-linecap="round"/><circle cx="${fx}" cy="${fy}" r="30" fill="${sk}"/>
  <rect x="-18" y="-502" width="36" height="30" fill="${sk}"/>
  ${g(`<circle cx="0" cy="-285" r="80" fill="${sk}"/>
    <path d="M-82,-300 Q-82,-372 0,-374 Q82,-372 82,-300 Z" fill="#2d3a5a"/><path d="M-82,-300 L-160,-296 Q-160,-282 -82,-286 Z" fill="#22304d"/>
    ${eyes(o, -276, 28, 10, C.ink)}${brows({ mood: "angry" }, -302, 28, 32, 8)}${mouth({ mood: o.laugh ? "happy" : "smile" }, -238, 22)}`, "translate(0,-290)")}`;
}
function girlStand(o = {}) {
  return `<ellipse cx="0" cy="6" rx="80" ry="14" fill="#000" opacity=".18"/>
  <rect x="-34" y="-72" width="26" height="74" rx="12" fill="${C.skinGirl}"/><rect x="8" y="-72" width="26" height="74" rx="12" fill="${C.skinGirl}"/>
  ${flipflop(-21, 4, .8)}<ellipse cx="21" cy="2" rx="18" ry="9" fill="${C.skinGirl}"/>${flipflop(21, 6, .8)}
  <path d="M-42,-222 Q-70,-170 -74,-120" stroke="${C.skinGirl}" stroke-width="18" fill="none" stroke-linecap="round"/>
  <path d="M42,-222 Q70,-170 74,-120" stroke="${C.skinGirl}" stroke-width="18" fill="none" stroke-linecap="round"/>
  ${g(`<path d="M-48,-168 L48,-168 L80,-18 Q0,6 -80,-18 Z" fill="${C.dress}"/><rect x="-14" y="-180" width="28" height="24" fill="${C.skinGirl}"/>${girlHead(o)}`, "translate(0,-60)")}`;
}
function splash(lt, x, y) {
  if (lt < 0 || lt > .7) return "";
  let s = ""; const r = rng(21);
  for (let i = 0; i < 12; i++) {
    const ang = Math.PI * (1.05 + r() * .9), sp = 260 + r() * 260, p = lt / .7;
    const dx = Math.cos(ang) * sp * p, dy = Math.sin(ang) * sp * p + 600 * p * p;
    s += `<circle cx="${x + dx}" cy="${y + dy}" r="${10 + r() * 12}" fill="${i % 3 ? "#6e5238" : "#8fa4b3"}" opacity="${1 - p}"/>`;
  }
  return s;
}
