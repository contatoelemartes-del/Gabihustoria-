"use strict";
/* IA: personagens, conversas, comentários, movimento das redes e imagens. */

const AI = {
  fn: null, ready: null, img: false, web: false, blockedUntil: 0, off: "",
  init() {
    this.ready = (SITE ? Promise.resolve(siteAI()) : Promise.resolve(claude.use("sample")).catch(() => null)).then(async f => {
      this.fn = f; if (!f) { this.off = "A inteligência dos personagens só funciona com esta página aberta no Claude, na sua conta."; return null; }
      try { const l = await f.limits(); this.img = !!l.images; this.web = !!l.webSearch; } catch { } return f;
    });
  },
  /* Chamadas em segundo plano respeitam o limite de uso; as que você pede sempre tentam. */
  async json(prompt, o = {}) {
    if (net() === false) throw { code: "offline" };
    await this.ready; if (!this.fn) throw { code: "no_ai" };
    if (o.bg && Date.now() < this.blockedUntil) throw { code: "rate_limited" };
    const rid = G.active, opt = { cache: false, modelTier: o.tier || "default" };
    if (o.images?.length && this.img) opt.images = o.images; if (o.web && this.web) opt.webSearch = true;
    try {
      const r = await this.fn.json(prompt, opt);
      if (rid !== G.active) throw { code: "stale" };
      this.off = ""; return r;
    } catch (e) {
      if (e?.code === "rate_limited") this.blockedUntil = Date.now() + 10 * MIN;
      if (["not_granted", "sampling_disabled", "no_key"].includes(e?.code)) this.off = aiErr(e);
      if (e?.code !== "stale") console.warn("ia", e?.code, e?.message || e); throw e;
    }
  }
};
const net = () => !S || (!S.core.cc.air && (S.core.cc.wifi || S.core.cc.cell !== false));
function aiErr(e) {
  return ({
    offline: "Sem conexão. Desligue o Modo Avião ou ligue o Wi-Fi na Central de Controle.", no_ai: AI.off || "IA indisponível nesta tela.",
    not_granted: "A IA não foi liberada para esta página. Libere o uso do Claude nas permissões da página e tente de novo.", rate_limited: "O limite de uso do Claude foi atingido por agora. Tente de novo em alguns minutos.",
    refused: "O Claude não quis escrever isso. Tente dizer de outro jeito.", session_expired: "Sua sessão no Claude expirou. Entre de novo.", no_key: "Coloque a senha do app em Ajustes › Inteligência.",
    bad_password: "A senha do app está errada. Confira em Ajustes › Inteligência.", not_configured: "O site ainda não tem a chave da IA configurada na Cloudflare.", stale: ""
  })[e?.code] ?? "A resposta falhou no caminho. Tente de novo.";
}
/* IA no site próprio: usa /api/claude com a senha do app */
function siteKey(v) { try { if (v !== undefined) localStorage.setItem("gs:appkey", v); return localStorage.getItem("gs:appkey") || ""; } catch { return ""; } }
const b64 = b => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(String(f.result).split(",")[1]); f.onerror = j; f.readAsDataURL(b); });
function siteAI() {
  const f = async (input, o = {}) => {
    if (!siteKey()) throw { code: "no_key" };
    const images = o.images ? await Promise.all(o.images.map(async b => ({ type: b.type, data: await b64(b) }))) : undefined;
    let res; try { res = await fetch("../api/claude", { method: "POST", headers: { "content-type": "application/json", "x-app-key": siteKey() }, body: JSON.stringify({ tier: o.modelTier, messages: [{ role: "user", content: input }], images }) }); } catch { throw { code: "upstream_error" }; }
    if (!res.ok) { let j = {}; try { j = await res.json(); } catch { } throw { code: j.error || "upstream_error" }; }
    const lines = (await res.text()).split("\n").filter(Boolean).map(l => JSON.parse(l)), er = lines.find(l => l.error), d = lines.find(l => l.done);
    if (er) throw { code: er.error }; if (!d) throw { code: "upstream_error" }; return { text: d.text };
  };
  f.json = async (i, o) => { const t = (await f(i + "\n\nResponda só com o JSON.", o)).text, a = t.search(/[\[{]/), z = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]")); try { return JSON.parse(t.slice(a, z + 1)); } catch { throw { code: "invalid_json" }; } };
  f.limits = async () => ({ images: { maxCount: 5 } }); return f;
}

/* ---------- Imagens realistas ---------- */
const ImgGen = {
  mcp: null, SRV: "Elevenlabs MCP", busy: 0,
  async init() { if (SITE) return; try { this.mcp = await claude.use("mcp"); } catch { } R(); },
  ok() { return SITE ? !!siteKey() : !!this.mcp; },
  style(p, draw) { return draw ? p : `Realistic candid photo taken with an iPhone, natural light, true-to-life skin texture and colors, slight grain, no illustration, no drawing, no text overlay, no watermark. Everyone fully clothed, wholesome, not resembling any real celebrity. Scene: ${p}`; },
  paid: false,
  async make(prompt, o = {}) {
    const rid = G.active; this.paid = false;
    if (!net()) throw new Error(aiErr({ code: "offline" })); if (!this.ok()) throw new Error("O gerador de imagens não está conectado. Veja Ajustes › Imagens.");
    const full = this.style(prompt, o.draw), ratio = o.ratio || "4:5"; this.busy++; R();
    try {
      let blob;
      if (SITE) {
        const r = await fetch("../api/image", { method: "POST", headers: { "content-type": "application/json", "x-app-key": siteKey() }, body: JSON.stringify({ prompt: full, ratio }) });
        if (!r.ok) throw new Error("O gerador de imagens do site respondeu com erro. Tente de novo."); blob = await r.blob();
      } else {
        const call = async (t, i) => { const r = await this.mcp.callTool(this.SRV, t, i, { cache: false }); return r; };
        const a = (await call("creative_generate_image", { prompt: full, model_id: "gemini-3.1-flash-lite-image", model_parameters: { aspect_ratio: ratio } })).payload;
        if (!a?.flow_id || !a.session_ids?.length) throw new Error("O gerador não aceitou o pedido."); this.paid = true;
        let gid = null;
        for (let i = 0; i < 20 && !gid; i++) { await sleep(6500); const s = (await call("creative_get_flow_run_status", { flow_id: a.flow_id, session_ids: a.session_ids })).payload; if (s?.has_failures) throw new Error("O gerador recusou essa imagem. Descreva de outro jeito."); if (s?.all_completed) gid = s.generations?.[0]?.id; }
        if (!gid) throw new Error("A imagem demorou demais. Ela pode aparecer na sua conta da ElevenLabs.");
        const im = (await call("creative_get_generations", { flow_id: a.flow_id, generation_ids: [gid] })).content.find(c => c.type === "image");
        if (!im) throw new Error("A imagem ficou pronta, mas não chegou até o telefone.");
        blob = new Blob([Uint8Array.from(atob(im.data), c => c.charCodeAt(0))], { type: im.mimeType || "image/jpeg" });
      }
      this.paid = true; if (G.active !== rid) throw new Error("Você trocou de realidade antes de a foto ficar pronta.");
      return await Photos.add(blob, { src: o.src || "gen", cap: o.cap || prompt.slice(0, 90), gallery: o.gallery });
    } catch (e) {
      console.warn("img", e);
      throw new Error(e instanceof Error && !e.code ? e.message : ({ server_not_connected: "Conecte a ElevenLabs nos conectores do Claude para criar imagens.", needs_reauth: "Reconecte a ElevenLabs nos conectores do Claude.", not_in_manifest: "Você não liberou a ElevenLabs para esta página.", approval_required: "A criação da imagem precisa da sua aprovação." })[e?.code] || "Não deu para criar a imagem agora. " + (e?.message || ""));
    } finally { this.busy--; R(); }
  }
};

/* ---------- Fotos de perfil ---------- */
const Faces = {
  cast: "stefansalvatore damonsalvatore elenagilbert bonniebennett carolineforbes klausmikaelson elijahmikaelson rebekahmikaelson kolmikaelson hayleymarshall mattdonovan tylerlockwood alaricsaltzman freyamikaelson hopemikaelson davinaclaire marcelgerard camilleoconnell jeremygilbert jennasommers".split(" "),
  pool: { f: 16, m: 16, s: 4, h: 4, n: 8 },
  men: new Set("liam tobias lucas jordan caleb declan mateo ethan owen travis wesley andre rafael rafa dante hugo noah tomas tomaz walt marcos caio mateus tito theo gabriel pedro joao enzo heitor davi jake tyler mason logan dylan aiden miles leo tavares bruno felipe gustavo thiago tiago diego daniel david james john jack ryan kevin chris mark paul luke adam alex sam ben max henry oliver oscar victor vitor andrew michael nick josh matt peter carlos jose luis miguel antonio francisco andres igor renan vinicius arthur bernardo samuel nathan eli isaac jonas kai marcus omar ravi yusuf wei kenji".split(" ")),
  women: new Set("tessa hannah lily molly aaliyah phoebe zoe imani jess becca stella helena hazel jade ruby lari dani nina bia duda manu isa grace harper chloe paige brooke yasmin leticia raquel beatriz alice agnes iris ines megan lauren rachel nicole claire jane kate anne marie sophie charlotte scarlett madison abigail heather jennifer elizabeth violet ivy quinn robin mei yuki".split(" ")),
  key: n => norm(n).replace(/[^a-z0-9]/g, ""),
  of(name) { const k = this.key(name); return this.cast.includes(k) ? "~" + k : null; },
  kind(name, bio) {
    const old = /^(dona|sr|seu|vov|dr)\b/i.test(name) || /\b(av[óô]|aposentad|bisav)/i.test(bio || ""), w = norm(name).split(/[^a-z]+/).filter(x => !["dona", "sr", "seu", "dr", "dra", "vo"].includes(x))[0] || "";
    const g = /^dona\b/i.test(name) ? "f" : this.men.has(w) ? "m" : this.women.has(w) || /(a|elle|ette|ine|lyn|issa)$/.test(w) ? "f" : /(o|os|son|ton|ck|rd)$/.test(w) ? "m" : "n";
    return old ? { f: "s", m: "h", n: "n" }[g] : g;
  },
  /* Escolhe a menos usada, para o mesmo rosto demorar a se repetir */
  pick(p) {
    let k = this.kind(p.name, p.bio); if ((k === "f" || k === "m") && Math.random() < .14) k = "n";
    const n = {}; S.people.list.forEach(x => { if (x.photo?.[0] === "~") n[x.photo] = (n[x.photo] || 0) + 1; });
    const l = Array.from({ length: this.pool[k] }, (_, i) => "~" + k + (i + 1)), min = Math.min(...l.map(x => n[x] || 0)); return pick(l.filter(x => (n[x] || 0) === min));
  },
  person(p) { if (p.photo || p.ph0) return; p.ph0 = 1; const c = S.chars.list.find(c => norm(c.name) === norm(p.name)); p.photo = c?.photo || this.of(p.name) || this.pick(p); },
  char(c) { if (c.photo || c.ph0) return; const f = this.of(c.name); if (f) { c.ph0 = 1; c.photo = f; } },
  all() {
    S.chars.list.forEach(c => this.char(c)); S.chars.sug.forEach(s => s.photo ||= this.of(s.name));
    for (const p of S.people.list) { if (p.user === S.ig.me.user || norm(p.name) === norm(S.core.name)) { const o = who(localPerson()); p.name = o.name + " "; p.user = o.user + "_"; p.name = p.name.trim(); p.photo = null; p.ph0 = 0; } this.person(p); } save();
  },
  /* Personagem que não tem foto pronta ganha uma criada pela descrição, uma única vez */
  next: 0, busy: false,
  async make() {
    if (this.busy || !S?.core.done || !G.pass || !Auto.max() || !ImgGen.ok() || !net() || Date.now() < Math.max(this.next, Auto.pause)) return;
    const c = S.chars.list.find(c => !c.photo && !c.ph0 && c.got); if (!c) return; this.busy = true; const rid = G.active;
    const job = Auto.chain.then(async () => {
      if (G.active !== rid || c.photo) return;
      try { const id = await ImgGen.make(`Social media profile picture, head and shoulders, face centered, everyday place that suits the person. The person: ${looks(c)}`, { src: "c:" + c.id, cap: c.name, gallery: false, ratio: "1:1" }); c.ph0 = 1; if (!c.photo) c.photo = id; }
      catch (e) { console.warn("rosto", e); if (ImgGen.paid) c.ph0 = 1; this.next = Date.now() + 10 * MIN; }
    });
    Auto.chain = job.catch(() => null); await job.catch(() => null); this.busy = false; save(); R();
  }
};

/* ---------- Pessoas ---------- */
const char = id => S.chars.list.find(c => c.id === id);
function who(w) {
  if (w === "me") return { id: "me", name: S.core.name || "Eu", user: S.ig.me.user, photo: S.core.avatar, me: true, ver: S.x.me.ver };
  if (w?.startsWith("c:")) { const c = char(w.slice(2)); if (c) return { id: w, name: c.name, user: c.user, photo: c.photo, ver: c.ver, bio: c.bio, char: c }; }
  if (w?.startsWith("p:")) { const p = S.people.list.find(x => x.id === w.slice(2)); if (p) return { id: w, name: p.name, user: p.user, photo: p.photo, ver: p.ver, bio: p.bio, person: p }; }
  return { id: w, name: "Conta removida", user: "conta_removida" };
}
const slug = s => norm(s).replace(/ /g, "") || "user" + Math.floor(rnd(100, 999));
function mkPerson(name, user, o = {}) {
  user = String(user || slug(name)).replace(/^@/, "").replace(/[^\w.]/g, "").toLowerCase().slice(0, 30) || slug(name);
  let p = S.people.list.find(x => x.user === user);
  if (!p) { p = { id: uid(), name: String(name || user).slice(0, 40), user, bio: o.bio || "", photo: null, fol: Math.floor(Math.pow(10, rnd(1.6, 3.8))), ver: !!o.ver }; Faces.person(p); S.people.list.push(p); if (S.people.list.length > 500) trimPeople(); }
  return "p:" + p.id;
}
function trimPeople() { const used = JSON.stringify([S.ig, S.tt, S.x, S.chats, S.notifs.list]); S.people.list = S.people.list.filter((p, i, a) => i > a.length - 200 || used.includes(p.id)); }
/* Nomes comuns da região, para o movimento que não depende da IA */
const NAMES = {
  br: ["Ana,Júlia,Bruna,Camila,Lara,Sofia,Bia,Duda,Manu,Rafa,Isa,Gabriel,Lucas,Pedro,João,Caio,Theo,Vitória,Yasmin,Letícia,Marina,Enzo,Heitor,Clara,Luiza,Nina,Davi,Mateus".split(","), "Souza,Lima,Rocha,Alves,Prado,Martins,Costa,Ferraz,Nunes,Teixeira,Moura,Dias,Barros,Pires,Cunha,Freitas".split(",")],
  en: ["Emma,Olivia,Ava,Chloe,Maya,Zoe,Harper,Lily,Ella,Grace,Noah,Liam,Ethan,Jake,Tyler,Mason,Owen,Kayla,Brooke,Jade,Hazel,Ruby,Logan,Dylan,Aiden,Paige,Tessa,Miles".split(","), "Miller,Parker,Reed,Brooks,Hayes,Cole,Bennett,Foster,Ward,Price,Turner,Lane,Hart,Wells,Quinn,Shaw".split(",")]
};
function localPerson() {
  const br = /bras|portug/i.test(S.core.loc.country || ""), [f, l] = NAMES[br || Math.random() < .15 ? "br" : "en"], a = pick(f), b = pick(l), x = norm(a).replace(/ /g, ""), y = norm(b).replace(/ /g, "");
  return mkPerson(a + " " + b, pick([x + "." + y, x + y + Math.floor(rnd(1, 99)), "its" + x, x + "_" + y.slice(0, 3), y + "." + x, x + x.slice(-1) + Math.floor(rnd(1, 9)), "eu" + x + y.slice(0, 2), x + ".jpg", "_" + x + y.slice(0, 1) + "_"]));
}
const randomFan = () => { const l = S.people.list; return l.length > 25 && Math.random() < .75 ? "p:" + pick(l).id : localPerson(); };
function newChar(o) {
  const c = { id: uid(), name: "", age: "", desc: "", photo: null, user: "", bio: "", phone: "", rel: "", p: {}, got: false, mem: [], album: [], nets: { wa: false, ig: false, tt: false, x: false, sms: false }, ver: false, fol: 0, ing: 0, music: null, ...o };
  if (!c.user) c.user = slug(c.name); if (!c.phone) c.phone = newPhone(); if (!c.fol) c.fol = Math.floor(rnd(300, 2400));
  if (!c.ph0) Faces.char(c); S.chars.list.push(c); save(); return c;
}
function newPhone() {
  const c = norm(S.core.loc.country); const d = n => Array.from({ length: n }, () => Math.floor(rnd(0, 10))).join("");
  if (/bras/.test(c)) return `+55 ${Math.floor(rnd(11, 89))} 9${d(4)}-${d(4)}`; if (/reino|ingl|esco|united k/.test(c)) return `+44 7${d(3)} ${d(6)}`; if (/portug/.test(c)) return `+351 9${d(2)} ${d(3)} ${d(3)}`; if (/fran/.test(c)) return `+33 6 ${d(2)} ${d(2)} ${d(2)} ${d(2)}`; if (/cor/.test(c)) return `+82 10-${d(4)}-${d(4)}`;
  return `+1 (${Math.floor(rnd(201, 989))}) 555-${d(4)}`;
}

/* ---------- Contexto que todo personagem enxerga ---------- */
const PFIELDS = [["jeito", "Como é e age de verdade"], ["fala", "Como fala e escreve"], ["humor", "Humor e brincadeiras"], ["provoca", "Como provoca"], ["reage", "Como reage (feliz, bravo, com ciúme)"], ["gosta", "Do que gosta e não gosta"], ["frases", "Expressões e manias"], ["aparencia", "Aparência (usada nas fotos)"], ["vida", "Vida, família e rotina"]];
function meText() {
  const s = S.notes.items.filter(n => n.folder === "script" || n.script).map(n => n.title + "\n" + n.body).join("\n\n").slice(0, 5000);
  return `USUÁRIA (dona do celular): ${S.core.name}, pronome ${S.core.pron}. Mora em ${S.core.loc.city || "?"}${S.core.loc.country ? ", " + S.core.loc.country : ""}. Fama: ${FAME.find(f => f.k === S.core.fame).t}. @${S.ig.me.user}, bio: "${S.ig.me.bio}".
UNIVERSO DESTA REALIDADE: ${S.core.universe || "vida real contemporânea"}
${s ? "SCRIPT ESCRITO POR ELA (é verdade nesta realidade):\n" + s : ""}
AGORA: ${longDate(Date.now())}, ${hm(Date.now())} em ${S.core.loc.city || "casa"}${S.core.weather ? `, ${S.core.weather.t}°, ${S.core.weather.d}` : ""}.
${S.events.list.length ? "ACONTECIMENTOS RECENTES:\n" + S.events.list.slice(-12).map(e => "- " + rel(e.t) + ": " + e.x).join("\n") : ""}`;
}
const charText = (c, mem = 60) => `[${c.id}] ${c.name}${c.age ? ", " + c.age + " anos" : ""} (@${c.user})
Descrição: ${c.desc || "-"}
Relação com ${S.core.name}: ${c.rel || "ainda não definida; deduza da conversa e da descrição"}
${PFIELDS.filter(([k]) => c.p[k]).map(([k, l]) => l + ": " + c.p[k]).join("\n")}
${c.mem.length ? "Memória dele(a), vale em todos os apps:\n" + c.mem.slice(-mem).map(m => "- " + m.x).join("\n") : ""}`;
const HUMAN = `REGRAS DE ESCRITA
- Cada pessoa é gente de verdade, não assistente. Fala como alguém da idade, do lugar e da personalidade dela digita no celular: frases curtas, minúsculas quando combinar, gíria natural, às vezes responde só com uma palavra, discorda, provoca, muda de assunto, faz pergunta só quando quer saber.
- Português do Brasil (com uma ou outra expressão da língua da pessoa, se fizer sentido).
- Nada de frase pronta, de elogio genérico, de repetir o que já foi dito, de narração entre asteriscos, nem de enfeitar com emoji: no máximo um emoji de vez em quando.
- Conteúdo adequado para qualquer idade: romance pode, conteúdo sexual nunca.
- Ninguém sabe que é personagem nem que existe um aplicativo.`;
function eventLog(x) { S.events.list.push({ t: Date.now(), x }); if (S.events.list.length > 120) S.events.list.splice(0, 40); save(); }

/* ---------- Personalidade real, coletada antes da primeira fala ---------- */
async function collectPersona(c, force) {
  if (c.got && !force) return c; if (c._busy) return c._busy;
  const job = (async () => {
    UI.persona[c.id] = true; R();
    try {
      const known = `Personagem: ${c.name}. Descrição dada: ${c.desc || "nenhuma"}. Idade: ${c.age || "não informada"}.`;
      const r = await AI.json(`Monte o retrato fiel de uma pessoa para um jogo de interpretação em português.
${known}
Universo: ${S.core.universe.slice(0, 800) || "vida real contemporânea"}
Se for personagem conhecido de filme, série ou livro, use exatamente como ele(a) é na versão indicada (ex.: o Peter Parker do Tom Holland, não um genérico): como age, fala, brinca, provoca e reage de verdade nas cenas. Se não for conhecido, desenvolva a partir da descrição, sem contradizê-la.
Seja concreto: exemplos de comportamento, ritmo de fala, gírias, o que faz quando está sem graça. Nada de adjetivos vagos.
A aparência deve descrever só traços físicos e roupa, sem citar nome de ator ou famoso.
JSON: {"jeito":"","fala":"","humor":"","provoca":"","reage":"","gosta":"","frases":"","aparencia":"","vida":"","user":"arroba crível de rede social, sem @","bio":"bio curta de rede social como ele(a) escreveria","seguidores":numero,"verificado":true|false}`, { web: true });
      for (const [k] of PFIELDS) if (r[k] && (!c.p[k] || force)) c.p[k] = String(r[k]);
      if (r.user && (!c.user || c.user === slug(c.name))) c.user = String(r.user).replace(/[^\w.]/g, "").toLowerCase() || c.user;
      if (r.bio && !c.bio) c.bio = String(r.bio); if (Number(r.seguidores) && !c.folSet) c.fol = Number(r.seguidores); if (!c.folSet) c.ver = !!r.verificado;
      c.got = true; save();
    } finally { delete UI.persona[c.id]; Object.defineProperty(c, "_busy", { value: null, configurable: true, enumerable: false, writable: true }); R(); }
    return c;
  })();
  Object.defineProperty(c, "_busy", { value: job, configurable: true, enumerable: false, writable: true }); return job;
}
const looks = c => `${c.age ? c.age + " years old, " : ""}${c.p.aparencia || c.desc || c.name}`;
/* Foto de personagem: gera uma nova ou usa o álbum que você montou para ele(a) */
async function charPhoto(c, descr, cap, o = {}) {
  if (ImgGen.ok() && !o.album) { try { const id = await ImgGen.make(`${descr}. The person in the photo, if visible: ${looks(c)}`, { src: "c:" + c.id, cap: c.name + (cap ? ": " + cap : ""), ...o }); return id; } catch (e) { if (!c.album.length) throw e; } }
  if (c.album.length) { const fresh = c.album.filter(i => !(c.sentPh || []).includes(i)), id = pick(fresh.length ? fresh : c.album); (c.sentPh ||= []).push(id); if (!S.photos.items.some(i => i.id === id)) S.photos.items.push({ id, t: Date.now(), cap: c.name, src: "c:" + c.id, fav: false, al: [] }); return id; }
  throw new Error(`Para ${c.name} mandar fotos, conecte o gerador em Ajustes › Imagens ou coloque fotos no álbum dele(a), no perfil.`);
}

/* Fotos que as redes publicam sozinhas: uma de cada vez e com limite por dia, porque cada uma gasta créditos */
const Auto = {
  chain: Promise.resolve(), pause: 0, err: "", told: false,
  max: () => G.imgMax ?? 6,
  used: () => G.imgDay?.d === new Date().toDateString() ? G.imgDay.n : 0,
  left() { return ImgGen.ok() && Date.now() > this.pause ? Math.max(0, this.max() - this.used()) : 0; },
  count(k) { G.imgDay = { d: new Date().toDateString(), n: Math.max(0, this.used() + k) }; save(); },
  photo(w, descr, cap, ratio) {
    const rid = G.active, c = who(w).char, job = this.chain.then(async () => {
      if (G.active !== rid) return null;
      if (!this.left()) return c?.album.length ? charPhoto(c, descr, cap, { album: true }) : null;
      this.count(1); this.err = "";
      try { return c ? await ImgGen.make(`${descr}. The person in the photo, if visible: ${looks(c)}`, { src: w, cap: c.name + ": " + (cap || ""), gallery: false, ratio }) : await ImgGen.make(descr, { src: w, gallery: false, ratio }); }
      catch (e) { this.err = e.message; if (!ImgGen.paid) { this.count(-1); this.pause = Date.now() + 10 * MIN; } if (!this.told) { this.told = true; toast("As fotos das redes não saíram: " + e.message); } return null; }
    });
    this.chain = job.catch(() => null); return job;
  }
};

/* ---------- Conversas ---------- */
const APPN = { wa: "WhatsApp", ig: "Instagram", sms: "Mensagens", tt: "TikTok", x: "X" };
const thread = id => S.chats.list.find(t => t.id === id);
const direct = (app, w) => S.chats.list.find(t => t.app === app && !t.g && t.m[0] === w);
function openThread(app, w, box) { let t = direct(app, w); if (!t) { t = { id: uid(), app, g: false, name: "", photo: null, m: [w], msgs: [], un: 0, box: box || "principal", arch: false, mute: false, wall: null, t: Date.now() }; S.chats.list.push(t); save(); } return t; }
const tName = t => t.g ? t.name || t.m.map(w => who(w).name.split(" ")[0]).join(", ") : t.app === "ig" ? who(t.m[0]).name : who(t.m[0]).name;
const tPhoto = t => t.g ? t.photo : who(t.m[0]).photo;
const lastMsg = t => t.msgs[t.msgs.length - 1];
const msgLine = m => m.sys ? "(" + m.x + ")" : `${m.f === "me" ? S.core.name : who(m.f).name}: ${m.ph ? "[" + (isVid(m.ph) ? "vídeo" : "foto") + (m.d ? ": " + m.d : "") + "] " : ""}${m.au ? "[áudio] " : ""}${m.pix ? "[Pix de " + brl(m.pix) + "] " : ""}${m.post ? "[compartilhou um post] " : ""}${m.x || ""}`;
function pushMsg(t, m) {
  m = { id: uid(), t: Date.now(), ...m }; t.msgs.push(m); t.t = m.t;
  if (m.f !== "me" && !m.sys && !viewing(t)) { t.un++; notify({ app: { wa: "whatsapp", ig: "instagram", sms: "mensagens", tt: "tiktok", x: "x" }[t.app], title: t.g ? tName(t) : who(m.f).name, body: (t.g ? who(m.f).name + ": " : "") + (m.x || (m.ph ? "📷 Foto" : m.au ? "🎤 Mensagem de voz" : "Mensagem")), ph: who(m.f).photo, go: threadRoute(t), key: "t" + t.id, mute: t.mute, t: m.t, title2: t.box === "pedidos" ? "Pedido de mensagem" : "" }); }
  save(); R(); scrollChat(t.id); return m;
}
const threadRoute = t => ({ wa: ["whatsapp", "wa.home", "wa.chat"], ig: ["instagram", "ig.dm", "ig.chat"], sms: ["mensagens", "sms.home", "sms.chat"], tt: ["tiktok", "tt.inbox", "tt.chat"], x: ["x", "x.dm", "x.chat"] }[t.app].concat(t.id));
function viewing(t) { const v = curView(); return !UI.locked && !document.hidden && !UI.call && v?.p?.tid === t.id; }
const replyT = {};
function sendMsg(t, m) {
  const x = pushMsg(t, { f: "me", st: net() ? "sent" : "wait", ...m }); Snd.send(); if (t.box === "pedidos") t.box = "principal"; t.wait = true; askReply(t, 2400); return x;
}
function askReply(t, ms = 300) { clearTimeout(replyT[t.id]); replyT[t.id] = setTimeout(() => runReply(t), ms); }
async function runReply(t) {
  if (UI.typing[t.id]) { t.wait = true; return; }
  if (!net() || !t.wait) return;
  const rid = G.active, S0 = S, chars = t.m.map(who).filter(w => w.char || w.person); if (!chars.length) { t.wait = false; return; }
  t.wait = false; t.pend = true; t.err = ""; t.msgs.forEach(m => { if (m.st === "wait") m.st = "sent"; }); save();
  await sleep(rnd(500, 1500)); if (S !== S0) return;
  t.msgs.forEach(m => { if (m.f === "me") m.st = "read"; }); UI.typing[t.id] = chars[0].id; R(); scrollChat(t.id);
  try {
    for (const c of chars) if (c.char && !c.char.got) await collectPersona(c.char).catch(e => { if (e?.code) throw e; });
    const hist = t.msgs.slice(-45), sent = hist.filter(m => m.f === "me" && m.ph && !m.d && !isVid(m.ph)).slice(-2), images = AI.img ? (await Promise.all(sent.map(m => Photos.blob(m.ph)))).filter(Boolean) : [];
    const other = S.chats.list.filter(o => o !== t && o.msgs.length && o.m.some(w => t.m.includes(w))).sort((a, b) => b.t - a.t).slice(0, 4).map(o => `(${APPN[o.app]}${o.g ? ", grupo " + tName(o) : ""})\n` + o.msgs.slice(-8).map(msgLine).join("\n")).join("\n\n");
    const r = await AI.json(`Você escreve as mensagens de ${chars.map(c => c.name).join(", ")} no ${APPN[t.app]}${t.g ? `, no grupo "${tName(t)}"` : ""}. É um celular de ficção em que tudo acontece como na vida real.

${meText()}

QUEM ESCREVE
${chars.map(c => c.char ? charText(c.char) : `[${c.id}] ${c.name} (@${c.user}), pessoa comum desta realidade. ${c.bio || ""} ${S.core.fame !== "comum" ? "Pode ser fã de " + S.core.name + "." : ""}`).join("\n\n")}
${other ? "\nCONVERSAS COM AS MESMAS PESSOAS EM OUTROS APPS (elas lembram):\n" + other : ""}
OUTRAS PESSOAS QUE EXISTEM: ${S.chars.list.filter(c => !t.m.includes("c:" + c.id)).map(c => `[${c.id}] ${c.name}`).join("; ") || "-"}

CONVERSA ATÉ AGORA (${t.g ? "grupo" : "privada"}):
${hist.map(m => `${hm(m.t)} ${msgLine(m)}`).join("\n")}
${images.length ? "\nA(s) imagem(ns) anexa(s) são a(s) última(s) foto(s) que ela mandou: comente o que aparece de verdade nelas." : sent.length ? "\nEla mandou uma foto que você não consegue ver: reaja com naturalidade sem inventar o conteúdo." : ""}

${HUMAN}
- Responda à última mensagem dela, em 1 a 4 mensagens curtas${t.g ? ", de uma ou mais pessoas do grupo, que também falam entre si" : ""}.
- Se ela pedir foto, a pessoa manda (campo "foto"): selfie, o lugar onde está ou o que está fazendo, coerente com a hora. Se ela pedir Pix ou dinheiro, a pessoa manda (campo "pix") o valor pedido ou um que combine. Se ela pedir para criar um grupo, a pessoa cria (campo "grupo"), com participantes da lista. Se ela pedir para ligar, ou se fizer muito sentido, use "ligar". Fora isso não use esses campos à toa.

JSON: {"mensagens":[{"de":"id entre colchetes","texto":"","foto":{"cena":"descrição visual em inglês, sem nomes de famosos","legenda":""},"pix":{"valor":0,"msg":""},"grupo":{"nome":"","ids":[]},"ligar":"voz|video","reacao":"um emoji sobre a última mensagem dela, raro"}],"fotos_dela":["o que aparece em cada imagem anexa"],"memoria":["fatos novos e duradouros que valem lembrar depois, frases completas; vazio se não houver"]}
Inclua só os campos que usar.`, { images });
    (r.fotos_dela || []).forEach((d, i) => { if (sent[i]) sent[i].d = String(d); });
    remember(chars, r.memoria);
    for (const m of (r.mensagens || []).slice(0, 7)) {
      if (G.active !== rid) return;
      const w = chars.find(c => c.id === "c:" + m.de || c.id === m.de || c.id === "p:" + m.de) || chars.find(c => norm(c.name) === norm(m.de)) || chars[0], txt = String(m.texto || "").trim();
      UI.typing[t.id] = w.id; R(); scrollChat(t.id); await sleep(clamp(500 + txt.length * 38, 700, 5200)); if (G.active !== rid) return;
      if (m.reacao) { const l = [...t.msgs].reverse().find(x => x.f === "me"); if (l) l.re = String(m.reacao).slice(0, 4); }
      if (txt) pushMsg(t, { f: w.id, x: txt });
      if (m.foto?.cena && w.char) charPhoto(w.char, m.foto.cena, m.foto.legenda).then(id => { if (G.active === rid) pushMsg(t, { f: w.id, ph: id, x: m.foto.legenda || "", d: m.foto.cena }); }).catch(e => { if (G.active === rid) pushMsg(t, { sys: true, x: e.message, fix: !e.code }); });
      if (Number(m.pix?.valor) > 0) { const v = Math.round(Number(m.pix.valor) * 100) / 100; pixIn(w, v, m.pix.msg); pushMsg(t, { f: w.id, pix: v, x: m.pix.msg || "" }); }
      if (m.grupo?.nome) { const ids = [w.id, ...(m.grupo.ids || []).map(i => "c:" + String(i).replace(/^c:/, "")).filter(i => char(i.slice(2)))].filter((x, i, a) => a.indexOf(x) === i); const g = { id: uid(), app: t.app === "ig" ? "ig" : "wa", g: true, name: String(m.grupo.nome), photo: null, m: ids, msgs: [], un: 0, box: "principal", arch: false, mute: false, t: Date.now(), by: w.id }; S.chats.list.push(g); pushMsg(g, { sys: true, x: `${w.name} criou o grupo "${g.name}"` }); pushMsg(g, { sys: true, x: `${w.name} adicionou você` }); g.un = 1; notify({ app: g.app === "ig" ? "instagram" : "whatsapp", title: g.name, body: `${w.name} adicionou você`, go: threadRoute(g) }); enqueue("groupstart", { tid: g.id }, 9000); }
      if (m.ligar) enqueue("call", { w: w.id, video: m.ligar === "video", app: t.app }, 4500);
    }
  } catch (e) { if (e?.code !== "stale") { t.err = aiErr(e); t.wait = e?.code === "offline"; } }
  if (S !== S0) return;
  t.pend = false; delete UI.typing[t.id]; save(); R(); scrollChat(t.id);
  if (t.wait && net() && !t.err) askReply(t, 900);
}
function remember(chars, list) {
  for (const x of (list || []).slice(0, 5)) for (const c of chars) if (c.char && !c.char.mem.some(m => norm(m.x) === norm(x))) c.char.mem.push({ t: Date.now(), x: String(x).slice(0, 300) });
  for (const c of chars) if (c.char && c.char.mem.length > 140 && !c.char._cm) condense(c.char);
}
async function condense(c) { // junta memórias antigas sem perder fatos
  const old = c.mem.slice(0, 90); try { const r = await AI.json(`Condense estas memórias de ${c.name} em até 30 frases, sem perder nenhum fato, nome, data ou promessa:\n${old.map(m => "- " + m.x).join("\n")}\nJSON: ["..."]`, { bg: true }); if (Array.isArray(r) && r.length > 5) { c.mem = [...r.map(x => ({ t: old[0].t, x: String(x) })), ...c.mem.slice(90)]; save(); } } catch { }
}
/* Personagem puxa assunto sozinho */
async function charStarts(t) { t.wait = true; return runReply(t); }

/* ---------- Comentários únicos sobre o post certo ---------- */
function freshText(x) { const n = norm(x); if (!n && !/\p{Emoji}/u.test(x)) return false; const k = n || x; if (S.people.used.includes(k)) return false; S.people.used.push(k); if (S.people.used.length > 1500) S.people.used.splice(0, 500); return true; }
const NETN = { ig: "Instagram", tt: "TikTok", x: "X (Twitter)" };
const onNet = n => S.chars.list.filter(c => c.nets[n]);
function resolveWho(q, n) {
  if (typeof q === "string") { const c = char(q.replace(/^c:/, "").replace(/[\[\]]/g, "")) || S.chars.list.find(c => norm(c.name) === norm(q) || c.user === q.replace("@", "")); return c ? "c:" + c.id : /^(?=.*\d)[a-z0-9]{9,}$/.test(q.replace(/^[cp]:/, "")) || !q.trim() ? localPerson() : mkPerson(q, q); }
  if (q?.id && char(String(q.id).replace(/^c:/, ""))) return "c:" + String(q.id).replace(/^c:/, "");
  const nm = norm(q?.nome || ""), us = String(q?.user || "").replace("@", "").toLowerCase(), k = S.chars.list.find(c => (nm && norm(c.name) === nm) || (us && c.user === us)); if (k) return "c:" + k.id;
  if ((nm && nm === norm(S.core.name)) || (us && us === S.ig.me.user)) return localPerson(); // ninguém se passa por você
  return q?.nome || q?.user ? mkPerson(q.nome || q.user, q.user, q) : localPerson();
}
const flat = cs => cs.flatMap(c => [c, ...(c.r || [])]);
async function makeComments(n, post, count = 14, spread = 4 * MIN, bg) {
  if (UI.cm[post.id]) return; UI.cm[post.id] = true; R();
  try {
    const mine = post.w === "me", blob = post.ph && !isVid(post.ph) && !post.d && AI.img ? await Photos.blob(post.ph) : null, cast = onNet(n).filter(c => "c:" + c.id !== post.w);
    const r = await AI.json(`Escreva ${count} comentários do ${NETN[n]} em uma publicação.
${meText()}

PUBLICAÇÃO de ${who(post.w).name} (@${who(post.w).user})${mine ? ", a dona do celular" : ""}: "${post.x || ""}"${post.music ? ` | música: ${post.music}` : ""}${post.d ? ` | a imagem mostra: ${post.d}` : blob ? " | a imagem está anexa: comente o que aparece nela de verdade" : post.ph ? " | (é um vídeo ou foto que você não vê: não invente o que aparece)" : ""}
PERSONAGENS QUE PODEM COMENTAR (só quem combinaria; no máximo um terço do total):
${cast.slice(0, 12).map(c => charText(c, 12)).join("\n\n") || "nenhum"}
JÁ COMENTARAM (não repita nem parafraseie): ${flat(post.c).slice(-40).map(c => `"${c.x}"`).join(" ") || "ninguém"}

${HUMAN}
- O resto são pessoas aleatórias desta realidade${S.core.fame === "comum" ? " (colegas, vizinhos, gente que descobriu o perfil)" : " (fãs, curiosos, gente comum que acabou de descobrir o perfil)"}, com nomes e @ variados e críveis, cada uma com um jeito diferente: uma faz piada específica, outra pergunta algo, outra implica, outra só reage.
- Todo comentário fala desta publicação específica. Tamanhos variados. Alguns têm respostas de outras pessoas.
JSON: {"imagem":"descrição curta do que aparece na imagem anexa, se houver","comentarios":[{"quem":"id do personagem" ou {"nome":"","user":""},"texto":"","curtidas":0-100,"respostas":[{"quem":...,"texto":""}]}]}`, { images: blob ? [blob] : null, bg });
    if (r.imagem && !post.d) post.d = String(r.imagem);
    const reach = Math.max(3, post.lg || 30); let i = 0; const list = (r.comentarios || []).filter(c => c?.texto && freshText(c.texto));
    for (const c of list) {
      const o = { id: uid(), w: resolveWho(c.quem, n), x: String(c.texto), lg: Math.round(reach * Math.pow(Math.random(), 4) * .06 * (1 + (Number(c.curtidas) || 0) / 40)), r: (c.respostas || []).filter(a => a?.texto && freshText(a.texto)).slice(0, 4).map(a => ({ id: uid(), w: resolveWho(a.quem, n), x: String(a.texto), t: 0, lg: Math.round(rnd(0, reach * .004)) })) };
      enqueue("comment", { n, pid: post.id, c: o }, spread ? (i++ / list.length) ** 1.6 * spread + rnd(500, 4000) : 0);
    }
    if (!spread) tick();
  } catch (e) { if (!bg && e?.code !== "stale") toast(aiErr(e)); } finally { delete UI.cm[post.id]; R(); }
}
const NET = { ig: () => S.ig, tt: () => S.tt, x: () => S.x };
function findPost(n, id) { return NET[n]().posts.find(p => p.id === id) || (n === "ig" ? S.ig.stories.find(p => p.id === id) : null); }
/* Alguém responde a um comentário ou resposta que você escreveu */
async function replyToMe(n, post, parent, mineC) {
  const w = who(parent && parent.w !== "me" ? parent.w : post.w !== "me" ? post.w : randomFan()); if (w.me) return;
  try {
    if (w.char && !w.char.got) await collectPersona(w.char);
    const r = await AI.json(`Escreva a resposta de ${w.name} (@${w.user}) no ${NETN[n]}.
${meText()}
${w.char ? charText(w.char) : "Pessoa comum desta realidade."}
Publicação de ${who(post.w).name}: "${post.x || ""}" ${post.d ? "(imagem: " + post.d + ")" : ""}
${parent ? `Comentário de ${who(parent.w).name}: "${parent.x}"` : ""}
${S.core.name} acabou de escrever: "${mineC.x}"
${HUMAN}
JSON: {"texto":"resposta curta, no assunto","curte":true|false,"memoria":["fato novo que valha lembrar, se houver"]}`, { bg: true });
    if (w.char) remember([w], r.memoria);
    enqueue("reply", { n, pid: post.id, cid: (parent || mineC).id, to: mineC.id, w: w.id, x: String(r.texto || ""), like: !!r.curte }, rnd(4000, 16000));
  } catch { }
}

/* ---------- Pulso: tudo que acontece nas redes, pedido quando você usa o telefone ---------- */
let pulsing = false;
async function pulse(focus, force) {
  const gap = { alta: 4, normal: 10, eco: 40, off: 1e9 }[S.core.activity] * MIN;
  if (pulsing || !S.core.done || (!force && Date.now() - (S.core.lastPulse || 0) < gap)) return false;
  if (!force && S.queue.items.length > 60) return false;
  pulsing = true; if (!force) S.core.lastPulse = Date.now();
  const famous = !["comum", "cidade"].includes(S.core.fame);
  try {
    const ig = S.ig.posts.filter(p => p.w === "me").slice(-3), tt = S.tt.posts.filter(p => p.w === "me").slice(-2), x = S.x.posts.filter(p => p.w === "me").slice(-3), cast = S.chars.list;
    for (const c of cast.filter(c => !c.got).slice(0, 1)) await collectPersona(c).catch(() => { });
    const want = { x: "6 a 8 posts do X", ig: "3 posts do Instagram", tt: "4 vídeos do TikTok" }[focus] || "4 posts do X, 2 vídeos do TikTok, 1 post do Instagram";
    const r = await AI.json(`Você movimenta as redes sociais de uma realidade fictícia, como na vida real. Gere acontecimentos novos para a próxima meia hora.
${meText()}

PERSONAGENS (id entre colchetes):
${cast.slice(0, 14).map(c => charText(c, 10) + `\nEstá em: ${Object.keys(c.nets).filter(k => c.nets[k]).map(k => APPN[k]).join(", ") || "nenhuma rede"}; segue de volta: ${S.ig.follow.includes("c:" + c.id) ? "ela o(a) segue no Instagram" : "ela não segue"}`).join("\n\n") || "Nenhum. Use só pessoas comuns."}

ELA SEGUE NO INSTAGRAM (só estes aparecem no feed dela; use o id): ${S.ig.follow.slice(-20).map(w => `${w.startsWith("c:") ? "[" + w.slice(2) + "] " : ""}${who(w).name} (@${who(w).user})`).join("; ") || "ninguém ainda"}
PUBLICAÇÕES RECENTES DELA: ${[...ig.map(p => ["ig", p]), ...tt.map(p => ["tt", p]), ...x.map(p => ["x", p])].map(([n, p]) => `[${p.id}] ${NETN[n]} ${rel(p.t)}: "${p.x}" ${p.d ? "(" + p.d + ")" : ""}`).join("\n") || "nenhuma"}
POSTS RECENTES DOS OUTROS (não repita temas): ${[...S.x.posts, ...S.tt.posts].filter(p => p.w !== "me").slice(-14).map(p => `"${(p.x || "").slice(0, 80)}"`).join(" ")}

${HUMAN}
- Misture o elenco com MUITA gente comum e aleatória daquela realidade, nomes e @ variados. Assuntos do dia a dia, do universo, da cidade${famous ? ", e de vez em quando sobre ela" : ""}.
- Prioridade agora: ${want}.
- No Instagram, pelo menos 2 de cada 3 posts são de quem ela segue. "cena" descreve a foto em inglês: lugar, luz, o que a pessoa faz, roupa do dia a dia, sem citar nome de famoso.
- "dms": 0 a 2 mensagens que alguém manda para ela por vontade própria. Pessoa desconhecida vira pedido de mensagem no Instagram.
- "emails": 0 a 1, só se nascer de um acontecimento real acima (convite, compra, notícia, personagem).
- "noticias": ${famous ? "0 a 1 matéria sobre ela, com base no que aconteceu" : "lista vazia"}.
- "enquete" e "thread" são opcionais, em um post do X no máximo.
JSON: {"x":[{"quem":"id" ou {"nome":"","user":"","ver":false},"texto":"","enquete":["opção","opção"],"thread":["continuação"],"cena":"só em 1 post: foto em inglês, realista; nos outros vazio","alcance":1-100}],
"tt":[{"quem":...,"legenda":"legenda com hashtags","cena":"o que aparece, em inglês, realista","texto_na_tela":"frase curta que aparece no vídeo","alcance":1-100}],
"ig":[{"quem":...,"legenda":"","cena":"foto em inglês, realista"}],
"stories":[{"quem":"id de personagem","texto":"frase curta","cena":"foto em inglês, realista"}],
"notas":[{"quem":"id de personagem","texto":"até 40 letras"}],
"comentarios":[{"post":"id da publicação dela","quem":...,"texto":"sobre aquela publicação"}],
"dms":[{"quem":...,"app":"wa|ig","texto":""}],
"emails":[{"de":"","email":"","assunto":"","corpo":"","cat":"principal|atualizacoes|promocoes"}],
"noticias":[{"titulo":"","fonte":"","corpo":"3 parágrafos"}]}`, { bg: !force });
    const span = force ? 4000 : { alta: 5, normal: 11, eco: 30 }[S.core.activity || "normal"] * MIN || 10 * MIN, when = () => force ? rnd(0, span) : rnd(3000, span), base = FAME.find(f => f.k === S.core.fame).f;
    const reach = a => Math.round(Math.pow(10, 1.2 + (clamp(Number(a) || 20, 1, 100) / 100) * 4.4) * rnd(.7, 1.4));
    let xi = 0, ti = 0; // no máximo uma imagem por rodada no X e uma no TikTok, para sobrar para o Instagram
    for (const p of r.x || []) if (p?.texto && freshText(p.texto)) { const w = resolveWho(p.quem, "x"), g = who(w).char ? Math.max(20, who(w).char.fol * rnd(.02, .12)) : reach(p.alcance); enqueue("post", { n: "x", p: { w, x: String(p.texto), lg: Math.round(g), poll: p.enquete?.length > 1 ? p.enquete.slice(0, 4).map(o => ({ t: String(o), v: Math.round(rnd(20, 900) * (1 + g / 3000)) })) : null, th: (p.thread || []).slice(0, 5).map(String) }, img: p.cena && !xi++ ? String(p.cena) : "" }, when()); }
    for (const p of r.tt || []) if (p?.legenda && freshText(p.legenda)) { const w = resolveWho(p.quem, "tt"); enqueue("post", { n: "tt", p: { w, x: String(p.legenda), scr: String(p.texto_na_tela || ""), d: String(p.cena || ""), lg: reach(p.alcance) * 2, hue: Math.floor(rnd(0, 6)) }, img: p.cena && !ti++ ? String(p.cena) : "" }, when()); }
    for (const p of r.ig || []) if (p?.legenda) { const w = resolveWho(p.quem, "ig"), c = who(w).char; if (c?.album.length || Auto.left()) enqueue("igphoto", { w, x: String(p.legenda), d: String(p.cena || "") }, when()); }
    for (const s of r.stories || []) { const w = resolveWho(s.quem, "ig"); if (who(w).char && s.texto) enqueue("story", { w, x: String(s.texto), d: String(s.cena || "") }, when()); }
    for (const s of r.notas || []) { const w = resolveWho(s.quem, "ig"); if (who(w).char && s.texto) { S.ig.notes = [{ w, x: String(s.texto).slice(0, 60), t: Date.now() }, ...S.ig.notes.filter(n => n.w !== w)].slice(0, 12); } }
    for (const c of r.comentarios || []) { const id = String(c.post || "").replace(/[\[\]]/g, ""), n = ["ig", "tt", "x"].find(k => NET[k]().posts.some(p => p.id === id)); if (n && c.texto && freshText(c.texto)) enqueue("comment", { n, pid: id, c: { id: uid(), w: resolveWho(c.quem, n), x: String(c.texto), lg: Math.round(rnd(0, 1 + base * .0004)), r: [] } }, when()); }
    for (const d of (r.dms || []).slice(0, 2)) if (d?.texto) { const w = resolveWho(d.quem, "ig"), c = who(w).char, app = c ? (d.app === "wa" && c.nets.wa ? "wa" : c.nets.ig ? "ig" : c.nets.wa ? "wa" : null) : "ig"; if (app) enqueue("dm", { app, w, x: String(d.texto) }, when()); }
    for (const m of (r.emails || []).slice(0, 2)) if (m?.assunto) enqueue("mail", { m }, when());
    for (const m of (r.noticias || []).slice(0, 2)) if (m?.titulo) enqueue("news", { m }, when());
    save(); return true;
  } catch (e) { if (force) toast(aiErr(e)); return false; } finally { pulsing = false; R(); }
}

/* ---------- Fila do que está para acontecer (vale mesmo com o app fechado) ---------- */
function enqueue(k, d, ms = 0) { S.queue.items.push({ id: uid(), at: Date.now() + ms, k, d }); save(); }
const Q = {
  comment(d, t) { const p = findPost(d.n, d.pid); if (!p) return; d.c.t = t; d.c.r.forEach((r, i) => r.t = Math.min(Date.now(), t + (i + 1) * 40e3)); p.c.push(d.c); if (p.w === "me") act(d.n, { k: "com", w: d.c.w, pid: p.id, x: d.c.x, t }); },
  reply(d, t) { const p = findPost(d.n, d.pid), c = p?.c.find(c => c.id === d.cid || c.r?.some(r => r.id === d.cid)); if (!c) return; const m = [c, ...c.r].find(x => x.id === d.to); if (m && d.like) { m.lg = (m.lg || 0) + 1; act(d.n, { k: "likec", w: d.w, pid: p.id, x: m.x, t }); } if (d.x) { c.r.push({ id: uid(), w: d.w, x: d.x, t, lg: 0, at: who("me").user }); act(d.n, { k: "rep", w: d.w, pid: p.id, x: d.x, t }); } },
  async post(d, t) { const rid = G.active; if (d.img && Auto.left() > 1) { const ph = await Auto.photo(d.p.w, d.img, d.p.x, d.n === "tt" ? "9:16" : "4:3").catch(() => null); if (G.active !== rid) return; if (ph) { d.p.ph = ph; d.p.d = d.img; } } const n = NET[d.n](); addPost(d.n, { ...d.p, t }); const keep = n.posts.filter(p => p.w === "me" || p.keep), rest = n.posts.filter(p => p.w !== "me" && !p.keep).slice(-70); n.posts = [...keep, ...rest].sort((a, b) => a.t - b.t); if (d.p.w.startsWith("c:") && n.follow.includes(d.p.w) && Math.random() < .5) notify({ app: d.n === "x" ? "x" : "tiktok", title: who(d.p.w).name, body: d.p.x, ph: who(d.p.w).photo, go: d.n === "x" ? ["x", "x.home", "x.post", S.x.posts.at(-1).id] : ["tiktok", "tt.home"], t }); },
  async igphoto(d, t) { const rid = G.active, c = who(d.w).char, ph = await Auto.photo(d.w, d.d, d.x, "4:5").catch(() => null); if (!ph || G.active !== rid) return; addPost("ig", { w: d.w, x: d.x, ph, d: d.d, lg: Math.round((c?.fol || 500) * rnd(.05, .15)), t }); if (S.ig.follow.includes(d.w)) notify({ app: "instagram", title: "Instagram", body: `${who(d.w).user} publicou uma foto.`, ph: who(d.w).photo, go: ["instagram", "ig.home", "ig.post", S.ig.posts.at(-1).id], t }); save(); R(); },
  async story(d, t) { if (!S.ig.follow.includes(d.w)) return; const rid = G.active; if (d.d && !d.ph && (Auto.left() || who(d.w).char?.album.length)) d.ph = await Auto.photo(d.w, d.d, d.x, "9:16").catch(() => null); if (G.active !== rid) return; S.ig.stories.push({ id: uid(), w: d.w, x: d.x, ph: d.ph || null, bg: Math.floor(rnd(0, 6)), t, seen: false }); save(); R(); },
  dm(d, t) { const old = direct(d.app, d.w), c = who(d.w).char, th = openThread(d.app, d.w, d.app === "ig" && !S.ig.follow.includes(d.w) && !old ? "pedidos" : "principal"); pushMsg(th, { f: d.w, x: d.x, t }); },
  mail(d, t) { addMail({ from: d.m.de, addr: d.m.email, subject: d.m.assunto, body: d.m.corpo, cat: d.m.cat, t }); },
  news(d, t) { addNews(d.m, t); },
  pix(d, t) { pixIn(who(d.w), d.v, d.x, t); },
  call(d, t) { if (Date.now() - t < 2 * MIN && !UI.call) incomingCall(d); else missedCall(d, t); },
  note(d, t) { notify({ app: d.app || "manifestar", title: d.title, body: d.body, go: d.go, t }); },
  groupstart(d) { const t = thread(d.tid); if (t) { t.wait = true; runReply(t); } },
  order(d, t) { const o = S.food.orders.find(o => o.id === d.id); if (!o || o.st === "cancelado") return; o.st = d.st; o.log.push({ s: d.st, t }); notify({ app: "ifood", title: "iFood", body: d.x, go: ["ifood", "if.home", "if.order", o.id], t }); if (d.st === "entregue") { eventLog(`Recebeu um pedido do iFood de ${o.store}.`); } },
  start(d) { const t = openThread(d.app, d.w); if (!t.msgs.length) charStarts(t); },
  cal(d, t) { S.misc.cal.push({ id: uid(), t: d.at, x: d.x }); notify({ app: "calendario", title: "Calendário", body: d.x, go: ["calendario", "cal.home"], t }); },
  manif(d, t) { const m = S.manif.items.find(m => m.id === d.id); if (!m || m.paused) { if (m) (m.held ||= []).push(d.step); return; } m.log.push({ t, x: d.step.resumo || "Aconteceu" }); if (!S.queue.items.some(q => q.k === "manif" && q.d.id === d.id)) m.st = "feito"; runStep(d.step, t); },
  alarm(d, t) { notify({ app: "relogio", title: d.title || "Relógio", body: d.x, go: ["relogio", "clock.home"], t }); if (Date.now() - t < MIN) Snd.play("Radar"); }
};
function tick() {
  if (!S || !S.core.done) return; const now = Date.now(), off = !net(), due = S.queue.items.filter(q => q.at <= now && !(off && !["cal", "alarm"].includes(q.k))).sort((a, b) => a.at - b.at);
  if (due.length) { S.queue.items = S.queue.items.filter(q => !due.includes(q)); for (const q of due) { try { Q[q.k]?.(q.d, q.at); } catch (e) { console.error("fila", q.k, e); } } save(); R(); }
}
/* Movimento que não depende da IA: curtidas e seguidores chegando */
let ambT = 0;
function ambient() {
  if (!S?.core.done || !net() || S.core.activity === "off" || Date.now() < ambT) return;
  const f = FAME.findIndex(x => x.k === S.core.fame), n = pick(["ig", "ig", "tt", "x"]), N = NET[n](), mine = N.posts.filter(p => p.w === "me" && !p.arch); ambT = Date.now() + rnd(35, 110) * 1000 / (1 + f * .5);
  if (mine.length && Math.random() < .65) act(n, { k: "like", w: randomFan(), pid: pick(mine.slice(-5)).id, n: Math.round(likes(mine.at(-1)) * rnd(.01, .06)) }); else act(n, { k: "fol", w: randomFan(), n: f > 1 ? Math.round(rnd(3, 40) * f * f) : 0 });
}
function act(n, a) {
  const N = NET[n](); a = { id: uid(), t: Date.now(), ...a }; N.acts.push(a); if (N.acts.length > 150) N.acts.splice(0, 50);
  const w = who(a.w), more = a.n > 1 ? ` e mais ${nf(a.n)} pessoas` : "", app = { ig: "instagram", tt: "tiktok", x: "x" }[n], go = a.k === "fol" ? [app, n + ".home", n + ".acts"] : [app, n + ".home", n === "tt" ? "tt.one" : n + ".post", a.pid];
  notify({ app, title: { ig: "Instagram", tt: "TikTok", x: "X" }[n], body: { like: `${w.user}${more} curti${more ? "ram" : "u"} sua publicação.`, fol: `${w.user}${more} começ${more ? "aram" : "ou"} a seguir você.`, com: `${w.user} comentou: ${a.x}`, rep: `${w.user} respondeu: ${a.x}`, likec: `${w.user} curtiu seu comentário: ${a.x}`, rt: `${w.user}${more} republic${more ? "aram" : "ou"} seu post.` }[a.k], ph: w.photo, go, t: a.t, key: n + a.k, soft: a.k === "like" || a.k === "fol" }); save();
}

/* ---------- Contadores que sobem sozinhos ---------- */
const grown = (goal, t0, tau) => Math.floor((goal || 0) * (1 - Math.exp(-Math.max(0, Date.now() - t0) / tau)));
const likes = p => (p.lb || 0) + grown(p.lg, p.t, p.tau || 40 * MIN) + (p.liked ? 1 : 0);
const cLikes = c => (c.lb || 0) + grown(c.lg, c.t || Date.now(), 25 * MIN) + (c.liked ? 1 : 0);
const cReal = p => p.c.reduce((a, c) => a + 1 + (c.r?.length || 0), 0);
const cCount = p => p.cset != null ? Math.max(p.cset, cReal(p)) : Math.max(cReal(p), grown((p.lg || 0) * .035, p.t, 50 * MIN));
const views = p => p.vset != null ? p.vset : Math.max(cReal(p), grown((p.lg || 0) * 14, p.t, 60 * MIN));
const reposts = p => (p.rb || 0) + grown((p.lg || 0) * .16, p.t, 50 * MIN) + (p.rt ? 1 : 0);
function folN(n) { const m = NET[n]().me, f = FAME.findIndex(x => x.k === S.core.fame); return Math.floor(m.fol + m.fol * [.004, .008, .012, .01, .006][f] * (Date.now() - m.t0) / DAY); }
function myReach(n) { const f = Math.max(12, folN(n)); return Math.round(f * rnd(.06, .16) * (f < 2000 ? 1.8 : 1)); }
function addPost(n, o) { const p = { id: uid(), w: "me", x: "", ph: null, t: Date.now(), c: [], lg: 30, ...o }; NET[n]().posts.push(p); save(); return p; }

/* ---------- Onboarding: contas, lugar e pessoas da realidade ---------- */
const CITIES = { "los angeles": ["America/Los_Angeles", 34.05, -118.24, "Estados Unidos"], "nova york": ["America/New_York", 40.71, -74, "Estados Unidos"], "new york": ["America/New_York", 40.71, -74, "Estados Unidos"], "miami": ["America/New_York", 25.76, -80.19, "Estados Unidos"], "londres": ["Europe/London", 51.5, -.12, "Reino Unido"], "london": ["Europe/London", 51.5, -.12, "Reino Unido"], "hogwarts": ["Europe/London", 57.1, -4.7, "Reino Unido"], "paris": ["Europe/Paris", 48.85, 2.35, "França"], "seul": ["Asia/Seoul", 37.56, 126.97, "Coreia do Sul"], "seoul": ["Asia/Seoul", 37.56, 126.97, "Coreia do Sul"], "toquio": ["Asia/Tokyo", 35.68, 139.69, "Japão"], "sao paulo": ["America/Sao_Paulo", -23.55, -46.63, "Brasil"], "rio de janeiro": ["America/Sao_Paulo", -22.9, -43.2, "Brasil"], "lisboa": ["Europe/Lisbon", 38.72, -9.14, "Portugal"], "madri": ["Europe/Madrid", 40.41, -3.7, "Espanha"], "barcelona": ["Europe/Madrid", 41.38, 2.17, "Espanha"], "roma": ["Europe/Rome", 41.9, 12.49, "Itália"], "milao": ["Europe/Rome", 45.46, 9.19, "Itália"], "berlim": ["Europe/Berlin", 52.52, 13.4, "Alemanha"], "chicago": ["America/Chicago", 41.88, -87.63, "Estados Unidos"], "atlanta": ["America/New_York", 33.75, -84.39, "Estados Unidos"], "toronto": ["America/Toronto", 43.65, -79.38, "Canadá"], "vancouver": ["America/Vancouver", 49.28, -123.12, "Canadá"], "sydney": ["Australia/Sydney", -33.87, 151.2, "Austrália"], "dubai": ["Asia/Dubai", 25.2, 55.27, "Emirados Árabes"] };
function localPlace(city) { const n = norm(city), k = Object.keys(CITIES).find(k => n.includes(k)); if (k) { const [tz, lat, lon, country] = CITIES[k]; return { city, country, tz, lat, lon }; } const z = (Intl.supportedValuesOf?.("timeZone") || []).find(z => n.length > 2 && norm(z.split("/").pop()) === n); return { city, country: "", tz: z || Intl.DateTimeFormat().resolvedOptions().timeZone, lat: null, lon: null }; }
const goodTz = z => { try { new Intl.DateTimeFormat("pt-BR", { timeZone: z }); return true; } catch { return false; } };
function setAccounts(f) { // funciona mesmo sem IA
  const c = S.core, base = FAME.find(x => x.k === f.fame).f, u = slug(f.name), t = Date.now(), j = () => rnd(.85, 1.15);
  Object.assign(c, { name: f.name, universe: f.universe, fame: f.fame, loc: localPlace(f.city), done: true }); c.phone = newPhone();
  Object.assign(S.ig.me, { user: u, name: f.name, bio: "", fol: Math.round(base * j()), t0: t }); Object.assign(S.tt.me, { user: u, name: f.name, bio: "", fol: Math.round(base * 1.25 * j()), likes: Math.round(base * 9 * j()), t0: t });
  Object.assign(S.x.me, { user: u, name: f.name, bio: "", fol: Math.round(base * .55 * j()), ver: ["influ", "famosa", "estrela"].includes(f.fame), t0: t });
  S.mail.addr = u + "@gmail.com"; S.bank.key = S.mail.addr; S.food.addr = f.city; save();
}
async function setupReality() {
  const c = S.core;
  try {
    const r = await AI.json(`Prepare os dados de uma realidade fictícia para um celular.
Pessoa: ${c.name} (${c.pron}). Cidade: ${c.loc.city}. Fama: ${FAME.find(f => f.k === c.fame).t}. Universo: ${c.universe}
JSON: {"pais":"país em português (se o lugar for fictício, o país onde ficaria)","tz":"fuso IANA","lat":0,"lon":0,"clima":{"t":temperatura típica agora em °C para esta data (${longDate(Date.now())}),"d":"ex.: Céu limpo"},
"user":"arroba crível dela, sem @","bio":"bio curta e natural que combine com ela","profissao":"","bio_google":"${["comum", "cidade"].includes(c.fame) ? "uma frase simples sobre quem é" : "parágrafo de enciclopédia sobre ela nesta realidade"}","feitos":["${["comum", "cidade"].includes(c.fame) ? "lista vazia" : "3 a 5 feitos"}"],
"pessoas":[30 pessoas comuns e aleatórias que viveriam nesta realidade, nenhuma famosa, nomes e @ variados e críveis: {"nome":"","user":"","bio":"curta"}],
"sugestoes":[10 personagens centrais do universo descrito, para ela seguir; se o universo citar uma obra, use os personagens reais da obra, ex. Harry Potter: Draco Malfoy, Mattheo Riddle: {"nome":"","user":"","bio":"como ele(a) escreveria","quem":"quem é na história e a versão, uma frase"}]}`);
    if (r.pais) c.loc.country = String(r.pais); if (r.tz && goodTz(r.tz)) c.loc.tz = r.tz; if (Number.isFinite(r.lat)) { c.loc.lat = r.lat; c.loc.lon = r.lon; }
    if (r.clima && Number.isFinite(Number(r.clima.t))) c.weather = { t: Math.round(r.clima.t), d: String(r.clima.d || ""), at: Date.now(), src: "estimado" };
    c.phone = newPhone(); const m = S.google.me; if (!m.job) m.job = String(r.profissao || ""); if (!m.bio) m.bio = String(r.bio_google || ""); if (!m.feats.length && Array.isArray(r.feitos)) m.feats = r.feitos.map(String).slice(0, 6);
    if (r.user) { const u = String(r.user).replace(/[^\w.]/g, "").toLowerCase(); if (u && S.ig.me.user === slug(c.name)) { S.ig.me.user = S.tt.me.user = S.x.me.user = u; S.mail.addr = S.bank.key = u + "@gmail.com"; } }
    for (const n of ["ig", "tt", "x"]) if (r.bio && !NET[n]().me.bio) NET[n]().me.bio = String(r.bio);
    (r.pessoas || []).forEach(p => p?.nome && mkPerson(p.nome, p.user, { bio: p.bio })); addSug(r.sugestoes); save(); R();
  } catch (e) { S.core.setupErr = aiErr(e); save(); R(); }
  refreshWeather();
}
function addSug(l) { for (const s of l || []) if (s?.nome && ![...S.chars.sug, ...S.chars.list].some(x => norm(x.name) === norm(s.nome))) S.chars.sug.push({ id: uid(), name: String(s.nome), user: String(s.user || slug(s.nome)).replace(/[^\w.]/g, "").toLowerCase(), bio: String(s.bio || ""), desc: String(s.quem || ""), photo: Faces.of(s.nome) }); }
async function moreSug() { const r = await AI.json(`${meText()}\nSugira 10 pessoas/personagens deste universo para ela seguir, fiéis à obra citada, diferentes destes: ${[...S.chars.sug, ...S.chars.list].map(c => c.name).join(", ")}.\nJSON: [{"nome":"","user":"sem @","bio":"","quem":"quem é e qual versão, uma frase"}]`); addSug(r); save(); R(); }
function takeSug(id, net) { const s = S.chars.sug.find(x => x.id === id); if (!s) return null; S.chars.sug = S.chars.sug.filter(x => x !== s); const c = newChar({ name: s.name, user: s.user, bio: s.bio, desc: s.desc, photo: s.photo }); if (net) c.nets[net] = true; save(); return c; }

/* ---------- Clima da cidade da DR ---------- */
const WMO = { 0: "Céu limpo", 1: "Quase limpo", 2: "Parcialmente nublado", 3: "Nublado", 45: "Neblina", 48: "Neblina", 51: "Garoa", 53: "Garoa", 55: "Garoa", 61: "Chuva fraca", 63: "Chuva", 65: "Chuva forte", 71: "Neve fraca", 73: "Neve", 75: "Neve forte", 80: "Pancadas de chuva", 81: "Pancadas de chuva", 82: "Temporal", 95: "Tempestade", 96: "Tempestade", 99: "Tempestade" };
let wBusy = false;
async function refreshWeather(force) {
  const c = S.core, w = c.weather; if (wBusy || !c.loc.city || !net() || w?.src === "manual" || (!force && w?.src !== "estimado" && w && Date.now() - w.at < 3 * HOUR)) return;
  wBusy = true;
  try {
    if (SITE && c.loc.lat != null) {
      const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.loc.lat}&longitude=${c.loc.lon}&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=7`)).json();
      const h0 = j.hourly.time.findIndex(t => t.slice(0, 13) === j.current.time.slice(0, 13));
      c.weather = { t: Math.round(j.current.temperature_2m), d: WMO[j.current.weather_code] || "Céu limpo", hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]), at: Date.now(), src: "ao vivo", hours: Array.from({ length: 12 }, (_, i) => ({ h: j.hourly.time[h0 + i].slice(11, 13), t: Math.round(j.hourly.temperature_2m[h0 + i]), d: WMO[j.hourly.weather_code[h0 + i]] || "" })), days: j.daily.time.map((d, i) => ({ d, hi: Math.round(j.daily.temperature_2m_max[i]), lo: Math.round(j.daily.temperature_2m_min[i]), x: WMO[j.daily.weather_code[i]] || "" })) };
    } else {
      await AI.ready; const web = AI.web;
      const r = await AI.json(`${web ? "Pesquise a previsão do tempo de agora" : "Estime o tempo típico para esta época e hora"} em ${c.loc.city}${c.loc.country ? ", " + c.loc.country : ""}. Agora lá é ${longDate(Date.now())}, ${hm(Date.now())}. Se o lugar for fictício, use o clima da região onde ficaria.
JSON: {"t":°C agora,"d":"condição em até 3 palavras","hi":máxima,"lo":mínima,"horas":[12 itens a partir de agora {"t":0,"d":""}],"dias":[7 itens a partir de hoje {"hi":0,"lo":0,"d":""}]}`, { bg: true, web: true });
      if (Number.isFinite(Number(r.t))) c.weather = { t: Math.round(r.t), d: String(r.d || ""), hi: Math.round(r.hi ?? r.t), lo: Math.round(r.lo ?? r.t), at: Date.now(), src: web ? "pesquisado" : "típico da época", hours: (r.horas || []).slice(0, 12).map((x, i) => ({ h: fmt(Date.now() + i * HOUR, { hour: "2-digit", hour12: false }).slice(0, 2), t: Math.round(x.t), d: String(x.d || "") })), days: (r.dias || []).slice(0, 7).map((x, i) => ({ d: ymd(Date.now() + i * DAY), hi: Math.round(x.hi), lo: Math.round(x.lo), x: String(x.d || "") })) };
    }
    save(); R();
  } catch { if (c.weather) c.weather.at = Date.now() - 2 * HOUR; } finally { wBusy = false; }
}
const wIcon = (d = "") => { const n = norm(d), night = drHour() < 6 || drHour() > 18; return /tempest|trovo|tempor/.test(n) ? "⛈️" : /neve/.test(n) ? "🌨️" : /chuv|garoa|pancad/.test(n) ? "🌧️" : /nebl/.test(n) ? "🌫️" : /parcial|quase|poucas/.test(n) ? (night ? "☁️" : "🌤️") : /nubl|encob/.test(n) ? "☁️" : night ? "🌙" : "☀️"; };
