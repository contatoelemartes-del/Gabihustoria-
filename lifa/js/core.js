"use strict";
/* Núcleo: utilidades, renderização, estado, salvamento, fotos e sons. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clone = o => JSON.parse(JSON.stringify(o));
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const MIN = 60e3, HOUR = 36e5, DAY = 864e5;
/* No Claude existe window.claude.use; no site próprio a IA vem do servidor. */
const SITE = !(window.claude && typeof window.claude.use === "function");

/* ---------- HTML seguro: tudo que entra em h`` é escapado, menos outro h`` ---------- */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Raw(s);
const val = v => v == null || v === false || v === true ? "" : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join("") : esc(v);
function h(st, ...v) { let o = st[0]; for (let i = 0; i < v.length; i++) o += val(v[i]) + st[i + 1]; return new Raw(o); }

/* ---------- Atualização do DOM sem recriar o que não mudou ---------- */
function morph(from, to) {
  const oldVal = from.getAttribute("value");
  for (const a of [...from.attributes]) if (!to.hasAttribute(a.name) && a.name !== "data-on") from.removeAttribute(a.name);
  for (const a of to.attributes) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
  if (from.tagName === "INPUT") {
    if (/checkbox|radio/.test(from.type)) from.checked = to.hasAttribute("checked");
    else if (from.type !== "file" && to.hasAttribute("value") && oldVal !== to.getAttribute("value") && from !== document.activeElement) from.value = to.getAttribute("value");
    return;
  }
  if (from.tagName === "TEXTAREA") {
    if (from.dataset.v !== undefined && from._v !== to.dataset.v) { from._v = to.dataset.v; if (from !== document.activeElement) from.value = to.dataset.v; }
    return;
  }
  if (from.hasAttribute("data-keep")) return;
  morphKids(from, to);
}
function morphKids(from, to) {
  const keyed = new Map();
  for (const c of from.children) if (c.dataset && c.dataset.k) keyed.set(c.dataset.k, c);
  let cur = from.firstChild;
  for (const n of [...to.childNodes]) {
    const k = n.nodeType === 1 && n.dataset ? n.dataset.k : null;
    let m = null;
    if (k) { m = keyed.get(k); if (m && (m.tagName !== n.tagName || m.parentNode !== from)) m = null; }
    else if (cur && cur.nodeType === n.nodeType && cur.nodeName === n.nodeName && !(cur.dataset && cur.dataset.k)) m = cur;
    if (m) {
      if (m === cur) cur = cur.nextSibling; else from.insertBefore(m, cur);
      if (n.nodeType === 1) morph(m, n); else if (m.data !== n.data) m.data = n.data;
    } else { from.insertBefore(n, cur); if (n.nodeType === 1) initNew(n); }
  }
  while (cur) { const x = cur.nextSibling; cur.remove(); cur = x; }
}
function initNew(n) { for (const t of n.matches("textarea") ? [n] : n.querySelectorAll("textarea")) if (t.dataset.v !== undefined) { t.value = t.dataset.v; t._v = t.dataset.v; } }
function layer(el, html) {
  if (typeof el === "string") el = $(el);
  const s = val(html);
  if (el._h === s) return el;
  el._h = s;
  const t = document.createElement("template"); t.innerHTML = s;
  morphKids(el, t.content);
  return el;
}

/* ---------- Números e datas (sempre no fuso da DR) ---------- */
function nf(n) {
  n = Math.floor(Number(n) || 0);
  const one = (x, u) => { const v = x < 100 ? Math.floor(x * 10) / 10 : Math.floor(x); return String(v).replace(".", ",") + " " + u; };
  if (n < 1000) return String(n);
  if (n < 1e6) return one(n / 1e3, "mil");
  if (n < 1e9) return one(n / 1e6, "mi");
  return one(n / 1e9, "bi");
}
/* Aceita "5 mil", "1,2 mi", "50000" */
function parseN(s) {
  s = String(s ?? "").toLowerCase().trim();
  const m = s.match(/([\d.,]+)\s*(mil|k|mi|m|bi|b)?/); if (!m) return 0;
  let t = m[1];
  if (m[2]) t = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  else t = t.replace(/[.,]/g, "");
  const u = { mil: 1e3, k: 1e3, mi: 1e6, m: 1e6, bi: 1e9, b: 1e9 }[m[2]] || 1;
  return Math.max(0, Math.round((parseFloat(t) || 0) * u));
}
const brl = n => { const v = Math.abs(Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return (n < 0 ? "-" : "") + "R$ " + v; };
function parseMoney(s) {
  s = String(s ?? "").replace(/[^\d.,-]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return Math.round((parseFloat(s) || 0) * 100) / 100;
}
const FM = {};
function fmt(t, o) {
  let z = S && S.core.loc.tz || undefined; const k = z + JSON.stringify(o);
  if (!FM[k]) { try { FM[k] = new Intl.DateTimeFormat("pt-BR", { ...o, timeZone: z }); } catch { FM[k] = new Intl.DateTimeFormat("pt-BR", o); } }
  return FM[k].format(t);
}
const hm = t => fmt(t, { hour: "2-digit", minute: "2-digit", hour12: false });
const ymd = t => { const p = fmt(t, { year: "numeric", month: "2-digit", day: "2-digit" }).split("/"); return p[2] + "-" + p[1] + "-" + p[0]; };
const drHour = () => Number(fmt(Date.now(), { hour: "2-digit", hour12: false }).replace(/\D/g, "")) % 24;
const longDate = t => fmt(t, { weekday: "long", day: "numeric", month: "long" });
const dm = t => fmt(t, { day: "numeric", month: "short" }).replace(".", "");
function rel(t) {
  const d = Date.now() - t;
  if (d < MIN) return "agora"; if (d < HOUR) return Math.floor(d / MIN) + " min"; if (d < DAY) return Math.floor(d / HOUR) + " h";
  if (d < 7 * DAY) return Math.floor(d / DAY) + " d"; return Math.floor(d / (7 * DAY)) + " sem";
}
function chatTime(t) {
  const a = ymd(t), b = ymd(Date.now());
  if (a === b) return hm(t); if (a === ymd(Date.now() - DAY)) return "Ontem";
  if (Date.now() - t < 6 * DAY) return fmt(t, { weekday: "long" }); return fmt(t, { day: "2-digit", month: "2-digit", year: "numeric" });
}
const dayLabel = t => { const a = ymd(t); return a === ymd(Date.now()) ? "Hoje" : a === ymd(Date.now() - DAY) ? "Ontem" : longDate(t); };

/* ---------- Estado: G é global, S é a realidade ativa ---------- */
const SECTIONS = ["core", "home", "chars", "people", "chats", "notifs", "ig", "tt", "x", "bank", "mail", "google", "food", "music", "notes", "closet", "photos", "manif", "misc", "events", "queue", "nav"];
const FAME = [
  { k: "comum", t: "Pessoa comum", f: 320 }, { k: "cidade", t: "Conhecida na cidade", f: 4800 }, { k: "influ", t: "Influenciadora", f: 86000 },
  { k: "famosa", t: "Famosa", f: 1.2e6 }, { k: "estrela", t: "Superestrela mundial", f: 38e6 }];
let G = null, S = null;
const app1 = a => ({ id: uid(), t: "a", a });
function blank() {
  const t = Date.now();
  return {
    core: { done: false, name: "", pron: "ela", universe: "", fame: "comum", avatar: null, phone: "", loc: { city: "", country: "", tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lat: null, lon: null }, weather: null,
      wall: { lock: { t: "g", v: "0" }, home: { t: "g", v: "0" } }, fonts: { clock: "sf", clockColor: "#ffffff", label: "sf", labelColor: "#ffffff", labelSize: 12 },
      cc: { wifi: true, bt: true, air: false, cell: true, bright: 100, vol: 70, dnd: false, silent: false }, wifiName: "Casa", btDev: [{ n: "AirPods", on: false }],
      sounds: { text: "Nota", ring: "Abertura", mail: "Vidro", social: "Bambu", send: true, keys: true }, notif: {}, activity: "normal", readAloud: false },
    home: { pages: [
      [{ id: uid(), t: "w", w: "clockweather", s: "m" }, ...["instagram", "tiktok", "whatsapp", "x", "spotify", "ifood", "gmail", "google", "nubank", "fotos", "camera", "appstore", "manifestar", "notas", "pinterest", "ajustes"].map(app1)],
      ["portais", "closet", "carteira", "mapas", "realidades"].map(app1)], dock: ["telefone", "safari", "mensagens", "spotify"], page: 0, installed: [] },
    chars: { list: [], sug: [] }, people: { list: [], used: [] }, chats: { list: [] }, notifs: { list: [] },
    ig: { me: { user: "", name: "", bio: "", fol: 0, t0: t, ing: 0, music: null, link: "" }, posts: [], stories: [], highs: [], acts: [], note: null, notes: [], seenActs: 0, follow: [], saved: [] },
    tt: { me: { user: "", name: "", bio: "", fol: 0, t0: t, likes: 0 }, posts: [], acts: [], follow: [], seenActs: 0 },
    x: { me: { user: "", name: "", bio: "", fol: 0, t0: t, ver: false }, posts: [], acts: [], follow: [], seenActs: 0 },
    bank: { bal: 0, tx: [], card: { limit: 5000, used: 0, num: String(Math.floor(rnd(1000, 9999))), cvv: String(Math.floor(rnd(100, 999))), exp: "12/32", locked: false }, key: "" },
    mail: { items: [], addr: "" }, google: { me: { job: "", bio: "", feats: [], birth: "" }, news: [], hist: [], cache: {} },
    food: { addr: "", stores: [], cart: null, orders: [], last: [], coupons: [] },
    music: { tracks: [], lists: [{ id: "liked", name: "Músicas curtidas", ids: [] }], cur: null, queue: [], pos: 0, recent: [] },
    notes: { folders: [{ id: "script", n: "Script da DR" }, { id: "notas", n: "Notas" }], items: [] },
    closet: { boards: [], pins: [] }, photos: { reg: {}, items: [], albums: [] }, manif: { items: [] },
    misc: { portals: [], cards: [], places: [], cal: [], rem: [], alarms: [], calls: [], games: {} }, events: { list: [] }, queue: { items: [] }, nav: { app: null, stacks: {} }
  };
}
function fill(def, o) { // completa campos que faltarem em dados de versões antigas
  for (const k in def) if (o[k] === undefined) o[k] = def[k];
    else if (def[k] && typeof def[k] === "object" && !Array.isArray(def[k]) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) fill(def[k], o[k]);
  return o;
}

/* ---------- Banco do aparelho (IndexedDB) ---------- */
const IDB = (() => {
  let p = null; const mem = { kv: new Map(), blobs: new Map() }; let dead = false;
  const open = () => p ||= new Promise((res, rej) => { const r = indexedDB.open("lifa", 1); r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("blobs"); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); setTimeout(() => rej(new Error("idb")), 6000); });
  const run = async (st, mode, fn, alt) => {
    if (dead) return alt(mem[st]);
    try { const db = await open(); return await new Promise((res, rej) => { const t = db.transaction(st, mode); const q = fn(t.objectStore(st)); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }); }
    catch (e) { console.warn("idb", e); if (mode === "readonly" || !p) dead = true; return alt(mem[st]); }
  };
  return {
    get: (st, k) => run(st, "readonly", s => s.get(k), m => m.get(k)),
    put: (st, k, v) => run(st, "readwrite", s => s.put(v, k), m => { m.set(k, v); }),
    del: (st, k) => run(st, "readwrite", s => s.delete(k), m => { m.delete(k); }),
    keys: st => run(st, "readonly", s => s.getAllKeys(), m => [...m.keys()])
  };
})();

/* ---------- Salvamento: aparelho na hora, conta logo depois ---------- */
const Store = {
  last: {}, idx: {}, dirty: new Set(), timer: 0, cloud: null, pushing: false, state: "local", pushT: 0,
  key: (sec, rid) => (rid || G.active) + "/" + sec,
  async writeKey(k, j, t = Date.now()) { this.last[k] = j; this.idx[k] = t; this.dirty.add(k); await IDB.put("kv", k, { t, j }); await IDB.put("kv", "IDX", this.idx); this.later(); },
  hold: false, base: null,
  /* skip: partes que a conta tem mais novas e que não podem ser cobertas pela cópia antiga da tela */
  async flush(skip) {
    clearTimeout(this.timer); this.timer = 0;
    if (!G) return;
    if (this.hold && !skip) { this.timer = setTimeout(() => this.flush(), 400); return; }
    const jobs = [], g = JSON.stringify(G); skip ||= new Set();
    if (g !== this.last.G && !skip.has("G")) jobs.push(this.writeKey("G", g));
    if (S) for (const s of SECTIONS) { const k = this.key(s), j = JSON.stringify(S[s]); if (j !== this.last[k] && !skip.has(k)) jobs.push(this.writeKey(k, j)); }
    await Promise.all(jobs);
  },
  async loadLocal() {
    this.idx = await IDB.get("kv", "IDX") || {};
    const g = await IDB.get("kv", "G"); if (!g) return false;
    G = JSON.parse(g.j); this.last.G = g.j; this.base = { ...this.idx }; await this.loadReality(G.active); return true;
  },
  async loadReality(rid) {
    const o = {}, b = blank();
    for (const s of SECTIONS) { const r = await IDB.get("kv", rid + "/" + s); if (r) { o[s] = JSON.parse(r.j); this.last[rid + "/" + s] = r.j; } }
    if (o.chars && !o.nav) o.nav = b.nav;
    S = fill(b, o);
    for (const s of SECTIONS) if (!o[s]) this.last[rid + "/" + s] = JSON.stringify(S[s]); // parte que não veio nunca é gravada em branco por cima da conta
    healNets(); if (S.core.done) Faces.all();
  },
  later() { if (this.cloud) { clearTimeout(this.pushT); this.pushT = setTimeout(() => this.push(), 5000); } },
  ref(id) { return this.cloud.db.doc(this.cloud.base + "/" + id); },
  did: (k, i, s) => k.replace("/", "~") + "~" + i + (s ? "~b" : ""),
  async initCloud() {
    if (SITE) return;
    let db, user, id;
    try { [db, user] = await Promise.all([claude.use("db"), claude.use("user")]); id = user && await user.id(); } catch { }
    if (!db || !id) return;
    this.cloud = { db, base: "data/users/" + id, meta: null };
    try { const ch = await this.pull(); this.state = "cloud"; this.later(); return ch; } catch (e) { console.warn("cloud", e); this.state = "erro"; throw e; }
  },
  /* Lê uma parte inteira. Se pegar uma gravação pela metade, tenta de novo; nunca devolve vazio calado. */
  async readPart(k, e) {
    for (let n = 0; ; n++) {
      const parts = await Promise.all(Array.from({ length: e.n }, (_, i) => this.ref(this.did(k, i, e.s)).get())), all = parts.every(p => p.exists), j = all ? parts.map(p => p.data().d).join("") : "";
      if (all && parts.every(p => p.data().t === e.t)) return { t: e.t, j };
      if (n >= 3) { if (all) try { JSON.parse(j); return { t: e.t, j }; } catch { } throw new Error("Parte incompleta na conta: " + k); }
      await sleep(600); const m = await this.ref("meta").get(), x = m.exists && m.data().idx[k]; if (x && !x.del) e = x;
    }
  },
  /* Baixa da conta só o que for mais novo que o do aparelho. Devolve true se algo mudou; nesse caso hold fica ligado até a tela trocar para os dados novos (applyCloud). */
  async pull() {
    const base = this.base || { ...this.idx }, sn = await this.ref("meta").get(), m = sn.exists ? clone(sn.data()) : { idx: {} };
    const news = Object.entries(m.idx).filter(([k, e]) => (base[k] || 0) < e.t), got = await Promise.all(news.filter(([, e]) => !e.del).map(async ([k, e]) => [k, await this.readPart(k, e)]));
    this.hold = true;
    try {
      if (S) await this.flush(new Set(got.map(g => g[0])));
      for (const [k, e] of news) if (e.del) { await IDB.del("kv", k); delete this.idx[k]; delete this.last[k]; this.dirty.delete(k); }
      for (const [k, r] of got) { await IDB.put("kv", k, r); this.idx[k] = r.t; this.last[k] = r.j; this.dirty.delete(k); }
      if (news.length) await IDB.put("kv", "IDX", this.idx);
    } catch (e) { this.hold = false; throw e; }
    this.cloud.meta = m; this.base = null;
    for (const k in this.idx) if (!m.idx[k] || m.idx[k].t < this.idx[k]) this.dirty.add(k);
    if (!got.length) this.hold = false; return got.length > 0;
  },
  /* Grava cada parte em um lugar reserva e só depois troca o índice: se a página fechar no meio, a cópia anterior continua inteira. */
  async push() {
    if (!this.cloud || !this.cloud.meta || this.pushing || this.hold || !this.dirty.size) return;
    this.pushing = true; const batch = [...this.dirty]; this.dirty.clear();
    try {
      const sn = await this.ref("meta").get(), m = sn.exists ? clone(sn.data()) : { idx: {} };
      await Promise.all(batch.map(async k => {
        const r = await IDB.get("kv", k); if (!r) return;
        const cur = m.idx[k]; if (cur && cur.t > r.t) return; // a conta tem uma versão mais nova, de outro aparelho
        const C = 80000, n = Math.max(1, Math.ceil(r.j.length / C)), s = cur && !cur.del && !cur.s ? 1 : 0;
        await Promise.all(Array.from({ length: n }, (_, i) => this.ref(this.did(k, i, s)).set({ t: r.t, d: r.j.slice(i * C, (i + 1) * C) })));
        for (let i = n; i < (cur?.o || 0); i++) await this.ref(this.did(k, i, s)).delete().catch(() => { });
        m.idx[k] = { t: r.t, n, s, o: cur?.n || 0 };
      }));
      await this.ref("meta").set(m); this.cloud.meta = m; this.state = "cloud";
    } catch (e) { console.warn("push", e); batch.forEach(k => this.dirty.add(k)); this.state = "erro"; if (e && e.code !== "quota_exceeded" && e.code !== "revoked") setTimeout(() => this.later(), 25000); }
    this.pushing = false; if (this.dirty.size && this.state === "cloud") this.later();
  },
  async dropReality(rid) {
    for (const s of SECTIONS) { const k = rid + "/" + s; await IDB.del("kv", k); delete this.idx[k]; delete this.last[k]; this.dirty.delete(k); if (this.cloud?.meta?.idx[k]) { const e = this.cloud.meta.idx[k]; for (let i = 0; i < Math.max(e.n || 0, e.o || 0); i++) for (const s of [0, 1]) this.ref(this.did(k, i, s)).delete().catch(() => { }); this.cloud.meta.idx[k] = { t: Date.now(), del: 1 }; } }
    await IDB.put("kv", "IDX", this.idx); if (this.cloud?.meta) this.ref("meta").set(this.cloud.meta).catch(() => { });
  }
};
function save() { if (!Store.timer) Store.timer = setTimeout(() => Store.flush(), 400); }
addEventListener("pagehide", () => { Store.flush(); Store.push(); });
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) { await Store.flush(); Store.push(); }
  else if (Store.cloud && !Store.pushing && !Store.hold && UI.boot === "ok") { try { if (await Store.pull()) await applyCloud(); else Store.later(); } catch (e) { console.warn("pull", e); } }
});

/* Se os dados de uma rede se perderam, refaz a conta com o que as outras redes e os personagens guardam */
function healNets() {
  if (!S.core.done) return; const k = { ig: 1, tt: 1.25, x: .55 }, src = Object.keys(k).find(n => S[n].me.user); if (!src) return;
  for (const n in k) if (!S[n].me.user) {
    const o = S[src].me, m = S[n].me; m.user = o.user; m.name = o.name || S.core.name; m.bio ||= o.bio; m.t0 = o.t0; if (!m.fol) m.fol = Math.round(o.fol / k[src] * k[n]);
    for (const c of S.chars.list) if (c["fb" + n] && !S[n].follow.includes("c:" + c.id)) S[n].follow.push("c:" + c.id); save();
  }
}

/* ---------- Fotos e vídeos ---------- */
const Photos = {
  url: {}, loading: {}, assets: null,
  async initAssets() { if (SITE) return; try { this.assets = await claude.use("assets"); } catch { } if (this.assets) this.syncAll(); },
  get(id) {
    if (!id) return ""; if (id[0] === "~") return "fotos/" + id.slice(1) + ".jpg"; // foto de perfil que já vem com o app
    if (this.url[id]) return this.url[id];
    if (!this.loading[id]) this.loading[id] = this.load(id);
    return "";
  },
  async load(id) {
    const b = await IDB.get("blobs", id).catch(() => null);
    if (b) this.url[id] = URL.createObjectURL(b); else { const a = S?.photos.reg[id]?.asset; if (a) this.url[id] = "/_blob/" + a; }
    delete this.loading[id]; if (this.url[id]) R();
  },
  async blob(id) {
    if (id?.[0] === "~") { try { const r = await fetch(this.get(id)); return r.ok ? await r.blob() : null; } catch { return null; } }
    const b = await IDB.get("blobs", id).catch(() => null); if (b) return b;
    const a = S?.photos.reg[id]?.asset; if (a) { try { const r = await fetch("/_blob/" + a); if (r.ok) return await r.blob(); } catch { } } return null;
  },
  async add(blob, o = {}) {
    const id = "f" + uid(); await IDB.put("blobs", id, blob); this.url[id] = URL.createObjectURL(blob);
    S.photos.reg[id] = { k: blob.type.startsWith("video") ? "v" : blob.type.startsWith("audio") ? "a" : "i", t: Date.now() };
    if (o.gallery !== false && S.photos.reg[id].k !== "a") S.photos.items.push({ id, t: Date.now(), cap: o.cap || "", src: o.src || "up", fav: false, al: o.al || [] });
    save(); this.up(id, blob); return id;
  },
  async up(id, blob) {
    if (!this.assets || !blob || blob.type.startsWith("audio")) return;
    const reg = S.photos.reg[id]; if (!reg || reg.asset) return;
    try { const r = await this.assets.upload(blob, { type: blob.type }); reg.asset = r.id; save(); } catch (e) { console.warn("asset", e); }
  },
  async syncAll() { if (!S) return; for (const id in S.photos.reg) { const r = S.photos.reg[id]; if (!r.asset && r.k !== "a") { const b = await IDB.get("blobs", id).catch(() => null); if (b) await this.up(id, b); } } }
};
async function decodeImg(file) {
  const tryURL = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => i.naturalWidth ? res(i) : rej(new Error("vazia")); i.onerror = () => rej(new Error("formato")); i.src = src; });
  const u = URL.createObjectURL(file);
  try { return await tryURL(u); } catch { return await createImageBitmap(file); } finally { setTimeout(() => URL.revokeObjectURL(u), 3000); }
}
async function shrink(file, max = 1440, q = .86) {
  const s = await decodeImg(file), W = s.naturalWidth || s.width, H = s.naturalHeight || s.height, k = Math.min(1, max / Math.max(W, H));
  const c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k); c.getContext("2d").drawImage(s, 0, 0, c.width, c.height);
  return await new Promise((r, j) => c.toBlob(b => b ? r(b) : j(new Error("formato")), "image/jpeg", q));
}
/* Abre o seletor de arquivos do aparelho real. */
function chooseFile(accept, capture) {
  return new Promise(res => {
    const i = document.createElement("input"); i.type = "file"; i.accept = accept; if (capture) i.setAttribute("capture", capture);
    i.style.cssText = "position:fixed;left:-99px;opacity:0"; document.body.append(i);
    i.onchange = () => { res(i.files[0] || null); i.remove(); }; i.oncancel = () => { res(null); i.remove(); }; i.click();
  });
}
async function importFile(file, o = {}) {
  if (!file) return null;
  if (file.type.startsWith("video")) { if (file.size > 32 * 1048576) toast("Vídeo com mais de 32 MB: fica salvo só neste aparelho."); return Photos.add(file, o); }
  if (file.type.startsWith("audio")) return Photos.add(file, o);
  try { return await Photos.add(await shrink(file), o); } catch { toast("Não deu para abrir essa imagem. Tente JPG, PNG ou um print dela."); return null; }
}
const isVid = id => S.photos.reg[id]?.k === "v";
/* Mostra foto ou vídeo salvo. Sem foto: superfície lisa, sem letra nem desenho. */
function media(id, cls = "", extra = "") {
  const u = Photos.get(id);
  if (!u) return h`<div class="${cls} nopic"></div>`;
  return isVid(id) ? h`<video class="${cls}" src="${u}" playsinline loop muted ${raw(extra)}></video>` : h`<img class="${cls}" src="${u}" alt="" draggable="false" ${raw(extra)}>`;
}
const ava = (id, size = 40, cls = "") => { const u = Photos.get(id); return h`<span class="ava ${cls}" style="width:${size}px;height:${size}px">${u && h`<img src="${u}" alt="" draggable="false">`}</span>`; };

/* ---------- Sons (sintetizados na hora) ---------- */
const Snd = {
  ctx: null, gain: null, ringT: 0,
  init() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || webkitAudioContext)(); this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); } catch { } } if (this.ctx?.state === "suspended") this.ctx.resume(); },
  note(f, at, dur, kind = "sine", v = .3) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f; o.type = kind === "mar" || kind === "bell" ? "sine" : kind;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(this.gain); o.start(t); o.stop(t + dur + .02);
    if (kind === "mar" || kind === "bell") { const o2 = c.createOscillator(), g2 = c.createGain(); o2.frequency.value = f * (kind === "mar" ? 4 : 2.76); g2.gain.setValueAtTime(v * .35, t); g2.gain.exponentialRampToValueAtTime(.0001, t + dur * (kind === "mar" ? .25 : .6)); o2.connect(g2).connect(this.gain); o2.start(t); o2.stop(t + dur); }
  },
  play(name, force) {
    if (!S || (S.core.cc.silent && !force)) return;
    this.init(); if (!this.ctx) return; this.gain.gain.value = S.core.cc.vol / 100;
    const seq = TONES[name] || RINGS[name]; if (seq) seq.forEach(n => this.note(...n));
  },
  key() { if (S?.core.sounds.keys && !S.core.cc.silent) { this.init(); if (this.ctx) { this.gain.gain.value = S.core.cc.vol / 100; this.note(1250, 0, .025, "square", .045); this.note(320, 0, .03, "triangle", .12); } } },
  send() { if (S.core.sounds.send && !S.core.cc.silent) { this.init(); if (this.ctx) { this.gain.gain.value = S.core.cc.vol / 100; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(1150, t + .16); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.18, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(this.gain); o.start(t); o.stop(t + .25); } } },
  ring(name) { this.stopRing(); const len = Math.max(...(RINGS[name] || RINGS.Abertura).map(n => n[1] + n[2])) * 1000 + 700; const go = () => this.play(name); go(); this.ringT = setInterval(go, len); },
  stopRing() { clearInterval(this.ringT); this.ringT = 0; }
};
const sq = (fs, gap, dur, kind, v) => fs.map((f, i) => [f, i * gap, dur, kind, v]).filter(n => n[0]);
const TONES = {
  "Nota": sq([1046.5, 1318.5, 1568], .11, .5, "bell"), "Aurora": sq([523.3, 659.3, 784, 987.8, 1174.7], .13, .9, "sine", .22), "Bambu": sq([880, 0, 1108.7, 740], .1, .22, "mar", .4),
  "Acorde": [[523.3, 0, .9, "bell"], [659.3, 0, .9, "bell"], [784, 0, .9, "bell"]], "Círculos": sq([784, 987.8, 784, 1174.7], .09, .3, "sine"), "Vidro": sq([2093, 2637], .07, .7, "bell", .2),
  "Pipoca": sq([660, 880, 1320], .06, .09, "triangle", .35), "Sinal": sq([1568, 0, 1568], .09, .16, "sine"), "Tecla": sq([1760], 0, .12, "mar", .4), "Pulso": sq([440, 440], .16, .3, "triangle"), "Sussurro": sq([698.5, 587.3], .16, .7, "sine", .15), "Trítono": sq([987.8, 1318.5, 1975.5], .14, .35, "triangle")
};
const RINGS = {
  "Abertura": sq([659.3, 987.8, 1318.5, 987.8, 1174.7, 880, 987.8, 0, 659.3, 987.8, 1318.5, 1568, 1318.5, 987.8], .17, .55, "bell", .28),
  "Marimba": sq([784, 0, 784, 1046.5, 784, 1174.7, 0, 784, 698.5, 0, 698.5, 880, 698.5, 1046.5], .14, .3, "mar", .4), "Radar": sq([1046.5, 1046.5, 1046.5, 0, 0, 1046.5, 1046.5, 1046.5], .12, .12, "square", .1),
  "À beira-mar": sq([523.3, 659.3, 784, 1046.5, 784, 659.3, 587.3, 698.5, 880, 1174.7, 880, 698.5], .2, .8, "sine", .25), "Cristais": sq([1568, 1318.5, 1975.5, 1568, 2093, 1568], .18, .8, "bell", .2),
  "Constelação": sq([440, 554.4, 659.3, 880, 1108.7, 880, 659.3, 554.4], .15, .6, "triangle", .22), "Cósmico": sq([329.6, 493.9, 659.3, 830.6, 659.3, 493.9], .22, .9, "sine", .3), "Uplift": sq([587.3, 740, 880, 1174.7, 0, 880, 1174.7, 1480], .13, .4, "mar", .38)
};
