"use strict";
/* Sistema: telas, navegação, bloqueio, início, central de controle, notificações, menus. */

const UI = { locked: true, pin: null, sheets: [], banner: [], cc: false, nc: false, edit: false, search: false, folder: null, typing: {}, cm: {}, persona: {}, call: null, boot: "wait", anim: "", ob: null, q: {}, torch: false, lib: "" };
const APPS = {}, V = {}, A = {}, I = {}, P = {}, W = {};
const def = (n, f, o = {}) => { V[n] = { f, ...o }; };
const regApp = (id, n, root, o = {}) => { APPS[id] = { id, n, root, ...o }; };

/* ---------- Navegação ---------- */
const curStack = () => S?.nav.app ? S.nav.stacks[S.nav.app] : null;
const curView = () => curStack()?.at(-1);
function keepScroll() { const v = curView(); if (!v) return; const o = {}; $$("#app [data-scroll]").forEach(e => { if (e.scrollTop > 0 || e.scrollLeft > 0) o[e.dataset.scroll] = [e.scrollTop, e.scrollLeft]; }); v.s = o; }
let restore = null;
function navDone(anim) { UI.anim = anim; restore = curView()?.s || {}; save(); R(); }
function openApp(id, route) {
  const a = APPS[id]; if (!a) return; keepScroll(); UI.sheets = []; UI.search = false; UI.folder = null; UI.cc = UI.nc = false; UI.edit = false;
  const N = S.nav; if (!N.stacks[id]?.length || N.stacks[id].some(e => !V[e.v])) N.stacks[id] = [{ v: a.root, p: {} }];
  /* Quem chegou por uma notificação encontra a tela inicial do app na próxima vez que tocar no ícone; o Direct sempre tem o feed atrás */
  const via = N.via ||= {}; if (!route && N.app !== id && (via[id] || N.stacks[id][0].v === "ig.dm")) N.stacks[id] = [{ v: a.root, p: {} }]; via[id] = !!route;
  if (route) N.stacks[id] = [{ v: route[1], p: {} }, ...(route[2] ? [{ v: route[2], p: { id: route[3], tid: route[3] } }] : [])];
  if (N.stacks[id][0].v === "ig.dm") N.stacks[id].unshift({ v: a.root, p: {} });
  const same = N.app === id; N.app = id; S.notifs.list.forEach(n => { if (n.app === id) n.read = true; }); a.open?.(); navDone(same ? "" : "open");
}
function go(v, p = {}) { keepScroll(); if (S.nav.via) S.nav.via[S.nav.app] = false; UI.sheets = []; curStack().push({ v, p }); navDone("push"); }
function swap(v, p = {}, anim = "") { keepScroll(); const s = curStack(); s[s.length - 1] = { v, p }; navDone(anim); }
function tab(v, p = {}) { keepScroll(); const st = curStack(), root = V[v]; const id = S.nav.app; (S.nav.tabs ||= {})[id + v] ||= null; st.splice(0, st.length, { v, p }); navDone(""); if (root?.tab) root.tab(); }
function back() { const s = curStack(); if (!s) return; if (s.length === 1 && s[0].v === "ig.dm") { s[0] = { v: "ig.home", p: {} }; return navDone("pop"); } if (s.length > 1) { s.pop(); navDone("pop"); } else goHome(); }
function goHome() {
  if (UI.locked) return; keepScroll(); UI.sheets = []; UI.search = false; UI.folder = null; UI.cc = UI.nc = false; closeKb();
  if (UI.edit) { UI.edit = false; save(); return R(); }
  if (S.nav.app) { S.nav.app = null; save(); } else { const p = $("#pages"); p?.scrollTo({ left: 0, behavior: "smooth" }); }
  if (UI.lockCam) { UI.lockCam = false; lock(); } R();
}
const closeKb = () => document.activeElement?.blur?.();
const patch = p => { const v = curView(); if (v) { Object.assign(v.p, p); save(); R(); } };

/* ---------- Render ---------- */
let rq = 0, mounted = "";
function R() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(); }); }
const GRADS = ["linear-gradient(160deg,#0b1026,#3a1c71 55%,#d76d77)", "linear-gradient(165deg,#000428,#004e92)", "linear-gradient(160deg,#1a0b2e,#8e2de2 60%,#ff6fd8)", "linear-gradient(160deg,#0f2027,#2c5364)", "linear-gradient(160deg,#200122,#6f0000)", "linear-gradient(170deg,#134e5e,#71b280)", "linear-gradient(160deg,#f7797d,#fbd786 60%,#c6ffdd)", "linear-gradient(160deg,#232526,#5b5f66)"];
function wallCss(w) { if (!w) return "background:#000"; if (w.t === "g") return "background:" + GRADS[+w.v] || GRADS[0]; if (w.t === "c") return "background:" + (/^#[0-9a-f]{3,8}$/i.test(w.v) ? w.v : "#000"); const u = Photos.get(w.v); return u ? `background:#000 url("${u}") center/cover` : "background:#000"; }
function render() {
  if (!G || !S) { layer("#lock", lockV()); layer("#status", statusV()); return; }
  const c = S.core, ph = $("#screen");
  ph.style.setProperty("--lbl", c.fonts.labelColor); ph.style.setProperty("--lbs", c.fonts.labelSize + "px");
  ph.dataset.lf = c.fonts.label; ph.dataset.cf = c.fonts.clock;
  $("#wall").style.cssText = wallCss(UI.locked ? c.wall.lock : c.wall.home);
  $("#dim").style.opacity = (100 - c.cc.bright) / 100 * .72;
  $("#home").inert = UI.locked || !!S.nav.app; $("#app").inert = UI.locked;
  ph.classList.toggle("inapp", !!S.nav.app && !UI.locked); ph.classList.toggle("locked", UI.locked); ph.classList.toggle("editing", UI.edit && !UI.locked && !S.nav.app);
  if (c.done) layer("#home", homeV());
  const v = curView(), app = $("#app");
  if (v && !UI.locked) {
    const key = S.nav.app + ":" + curStack().length + ":" + v.v + ":" + (v.p.id || v.p.tid || v.p.w || "");
    let body; try { body = V[v.v].f(v.p); } catch (e) { console.error("tela", v.v, e); body = h`<div class="page"><div class="nav"><button data-a="back" class="nb">${ic("back")}</button><b>Ops</b></div><div class="empty">Esta tela não encontrou o que ia mostrar.<button class="btn" data-a="back">Voltar</button></div></div>`; }
    layer(app, h`<div class="view ${UI.anim}" data-k="${key}" data-app="${S.nav.app}">${body}</div>`);
    if (mounted !== key) { mounted = key; if (restore) { const r = restore; $$("[data-scroll]", app).forEach(e => { const o = r[e.dataset.scroll]; if (o) { e.scrollTop = o[0]; e.scrollLeft = o[1]; } }); restore = null; } V[v.v].mount?.(app.firstElementChild, v.p); }
    V[v.v].after?.(app.firstElementChild, v.p);
  } else { layer(app, ""); mounted = ""; }
  layer("#sheets", UI.sheets.map(s => h`<div class="shw ${s.cls || ""}" data-k="${s.id}" data-a="shbg" data-id="${s.id}">${s.f(s)}</div>`));
  UI.sheets.forEach(s => s.after?.($(`#sheets [data-k="${s.id}"]`)));
  layer("#lock", UI.locked || UI.ob ? lockV() : ""); layer("#call", UI.call ? callV() : ""); layer("#cc", UI.cc ? ccV() : ""); layer("#nc", UI.nc ? ncV() : "");
  layer("#banner", UI.banner.slice(0, 1).map(bannerV)); layer("#status", statusV()); layer("#torch", UI.torch ? h`<button class="torchon" data-a="torch" aria-label="Apagar lanterna"><span>Toque para apagar a lanterna</span></button>` : "");
}
function statusV() {
  const cc = S?.core.cc || { wifi: true, cell: true }, cam = S?.core.city;
  return h`<button class="st-l" data-a="nc" aria-label="Central de Notificações">${UI.locked && !UI.pin ? "" : hm(Date.now())}</button><button class="st-r" data-a="cc" aria-label="Central de Controle">${cc.dnd ? ic("moon", 13, { f: 1, w: 0 }) : ""}${cc.air ? ic("plane", 15, { f: 1, w: 0 }) : h`<svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect y="8" width="3" height="4" rx=".8"/><rect x="5" y="5.5" width="3" height="6.5" rx=".8"/><rect x="10" y="3" width="3" height="9" rx=".8"/><rect x="15" width="3" height="12" rx=".8"/></svg>`}${cc.wifi && !cc.air ? h`<svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor"><path d="M8.5 2.500c2.3 0 4.4.9 6 2.400l1.1-1.200a10.3 10.3 0 0 0-14.2 0l1.1 1.200a8.7 8.7 0 0 1 6-2.400zm0 3.700c1.3 0 2.5.5 3.4 1.300L13 6.300a6.6 6.6 0 0 0-9 0l1.1 1.200c.9-.8 2.1-1.3 3.4-1.300zm0 3.500L6.7 8.800a2.7 2.7 0 0 1 3.6 0z" transform="translate(0 .4) scale(1 1.080)"/></svg>` : ""}<span class="bat"><i style="width:${Bat.p}%" class="${Bat.ch ? "ch" : Bat.p <= 20 ? "lo" : ""}"></i></span></button>`;
}
const Bat = { p: 87, ch: false, real: false }; navigator.getBattery?.().then(b => { const u = () => { Bat.p = Math.round(b.level * 100); Bat.ch = b.charging; Bat.real = true; R(); }; u(); b.onlevelchange = b.onchargingchange = u; }).catch(() => { });

/* ---------- Bloqueio, código e primeira entrada ---------- */
async function hashPin(p, salt) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + p)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
function lock() { if (UI.ob) return; closeKb(); keepScroll(); UI.locked = true; UI.pin = null; UI.cc = UI.nc = false; UI.sheets = []; UI.search = false; if (S.core.done) Snd.play("Tecla"); Store.flush(); R(); }
function startUnlock() {
  if (UI.pin) return; Snd.init();
  if (!G || (!G.pass && UI.boot === "wait")) UI.pin = { m: "wait", b: "" }; else UI.pin = G.pass ? { m: "enter", b: "", n: G.pass.n, bad: 0 } : { m: "new", b: "", n: 6 }; R();
}
async function pinKey(k) {
  const p = UI.pin; if (!p || p.busy) return; Snd.key(); if (k === "del") p.b = p.b.slice(0, -1); else if (p.b.length < p.n) p.b += k; p.err = ""; R(); if (p.b.length < p.n) return;
  p.busy = true; await sleep(140); const b = p.b; p.b = ""; p.busy = false;
  if (p.m === "new") { p.first = b; p.m = "again"; }
  else if (p.m === "again") { if (b === p.first) { const salt = uid(); G.pass = { n: p.n, salt, h: await hashPin(b, salt) }; save(); if (p.set) { UI.pin = null; UI.sheets = []; toast("Código alterado"); } else unlocked(); } else { p.m = "new"; p.first = ""; p.err = "Os códigos não são iguais. Crie de novo."; shake(); } }
  else if (await hashPin(b, G.pass.salt) === G.pass.h) { if (p.set) UI.pin = { m: "new", b: "", n: G.pass.n, set: true }; else unlocked(); } else { p.bad++; p.err = "Código incorreto"; shake(); } R();
}
const shake = () => { const d = $(".pin-dots"); if (d) { d.classList.remove("shake"); void d.offsetWidth; d.classList.add("shake"); } navigator.vibrate?.(120); };
function unlocked() {
  UI.pin = null; UI.locked = false; UI.anim = ""; mounted = ""; restore = curView()?.s || null;
  if (!S.core.done) UI.ob = { step: 0, name: "", city: "", universe: "", fame: "" }; else { wake(); if (UI.after) { const r = UI.after; UI.after = null; openRoute(r); } } R();
}
function wake() { tick(); refreshWeather(); S.chats.list.forEach(t => { if ((t.pend || t.wait) && !UI.typing[t.id]) { t.wait = true; askReply(t, 1500); } }); pulse(); }
function lockV() {
  const c = S?.core, pin = UI.pin;
  if (UI.ob) return onboardV();
  if (pin) return h`<div class="pinv" data-k="pin">
    ${pin.m === "wait" ? h`<div class="pin-w"><div class="spin"></div><p>${UI.boot === "erro" ? "Não consegui abrir seus dados salvos na conta." : "Abrindo seus dados salvos…"}</p>${UI.boot === "erro" || UI.slow ? h`<button class="pill" data-a="retryCloud">Tentar de novo</button><button class="pill" data-a="localOnly">Começar neste aparelho</button>` : ""}</div>` : h`
    <div class="pin-t">${ic("lock", 22)}<p>${{ enter: pin.set ? "Digite o código atual" : "Digite o Código", new: pin.set ? "Digite o novo código" : "Crie um código de " + pin.n + " dígitos", again: "Confirme digitando de novo" }[pin.m]}</p><div class="pin-dots">${Array.from({ length: pin.n }, (_, i) => h`<i class="${i < pin.b.length ? "on" : ""}"></i>`)}</div><small>${pin.err || ""}</small></div>
    <div class="keys">${"123456789".split("").map((d, i) => h`<button data-a="pin" data-d="${d}"><b>${d}</b><i>${["", "ABC", "DEF", "GHI", "JKL", "MNO", "PQRS", "TUV", "WXYZ"][i]}</i></button>`)}<span></span><button data-a="pin" data-d="0"><b>0</b></button><span></span></div>
    <div class="pin-f"><button data-a="pinopt">${pin.m === "new" ? "Usar " + (pin.n === 6 ? 4 : 6) + " dígitos" : pin.m === "enter" && pin.bad > 2 && !pin.set ? "Esqueci o código" : ""}</button><button data-a="${pin.b ? "pin" : "pinx"}" data-d="del">${pin.b ? "Apagar" : "Cancelar"}</button></div>`}</div>`;
  const groups = {}; (S?.notifs.list || []).filter(n => !n.read && !n.hide).slice(-60).reverse().forEach(n => (groups[n.app] ||= []).push(n));
  return h`<div class="lockv" data-k="lk"><div class="lk-top">${ic("lock", 20, { w: 2 })}<div class="lk-date">${longDate(Date.now())}</div><div class="lk-clock" style="color:${c?.fonts.clockColor || "#fff"}">${hm(Date.now())}</div>${c?.weather ? h`<div class="lk-w">${wIcon(c.weather.d)} ${c.weather.t}° ${c.loc.city}</div>` : ""}</div>
    <div class="lk-n" data-scroll="lk">${Object.values(groups).map(notifGroup)}</div>
    <div class="lk-b"><button data-a="torch" aria-label="Lanterna">${ic("torch", 24)}</button><button class="lk-h" data-a="unlock">Deslize para cima para desbloquear</button><button data-a="lockcam" aria-label="Câmera">${ic("camera", 24)}</button></div></div>`;
}
function notifGroup(l) {
  const open = UI["ng" + l[0].app], sh = open ? l.slice(0, 12) : l.slice(0, 1);
  return h`<div class="ng ${!open && l.length > 1 ? "stack" : ""}" data-k="ng${l[0].app}">${open ? h`<div class="ng-h"><b>${APPS[l[0].app]?.n || ""}</b><button data-a="ngrp" data-app="${l[0].app}">Mostrar menos</button><button data-a="nclear" data-app="${l[0].app}" aria-label="Limpar">${ic("x", 14, { w: 2.6 })}</button></div>` : ""}${sh.map(n => notifCard(n, !open && l.length > 1 ? l.length : 0))}</div>`;
}
const appIc = id => APPS[id]?.photo ? media(APPS[id].photo) : S?.home.icons?.[id] ? (S.home.icons[id].ph ? media(S.home.icons[id].ph, "appsvg cov") : h`<span class="tint" style="--t:${S.home.icons[id].c}">${APPIC[id]}</span>`) : APPIC[id];
const notifCard = (n, count) => h`<button class="nt" data-k="${n.id}" data-a="${count ? "ngrp" : "nopen"}" data-id="${n.id}" data-app="${n.app}"><span class="nt-i">${Photos.get(n.ph) ? h`${ava(n.ph, 38)}<em>${appIc(n.app)}</em>` : h`<span class="nt-a">${appIc(n.app)}</span>`}</span><span class="nt-b"><b>${n.title}</b>${n.title2 ? h`<u>${n.title2}</u>` : ""}<span>${n.body}</span>${count ? h`<u>mais ${count - 1} notificaç${count > 2 ? "ões" : "ão"}</u>` : ""}</span><time>${rel(n.t)}</time></button>`;
A.pin = d => pinKey(d.d); A.pinx = () => { const set = UI.pin.set; UI.pin = null; if (set) UI.locked = false; R(); }; A.unlock = startUnlock;
A.pinopt = async () => { const p = UI.pin; if (p.m === "new") { p.n = p.n === 6 ? 4 : 6; p.b = ""; R(); } else if (p.m === "enter" && p.bad > 2) { UI.pin = null; if (await ask("Criar um código novo?", "Seus dados continuam todos salvos. Só o código de desbloqueio muda.", "Criar código")) { UI.pin = { m: "new", b: "", n: 6 }; } R(); } };
A.lockcam = () => { if (!S?.core.done) return startUnlock(); UI.locked = false; UI.lockCam = true; openApp("camera"); };
A.torch = () => { UI.torch = !UI.torch; R(); };
A.retryCloud = () => { UI.boot = "wait"; UI.slow = false; R(); bootCloud(); }; A.localOnly = async () => { await freshStart(); UI.boot = "ok"; UI.pin = { m: "new", b: "", n: 6 }; R(); };

function onboardV() {
  const o = UI.ob, B = (dis, t = "Continuar") => h`<button class="ob-go" data-a="obnext" ${raw(dis ? "disabled" : "")}>${t}</button>`;
  const st = [
    () => h`<div class="ob-c"><button class="ob-ph" data-a="obphoto">${o.ph ? media(o.ph) : ic("camera", 30)}</button><small>${o.ph ? "Tocar para trocar" : "Foto de perfil (opcional)"}</small><h1>Como você se chama na sua DR?</h1><input id="ob-name" data-i="ob" data-f="name" data-enter="obnext" value="${o.name}" placeholder="Nome e sobrenome" maxlength="40" autocomplete="off"></div>${B(!o.name.trim())}`,
    () => h`<div class="ob-c"><h1>Onde você mora na DR?</h1><p>O horário e o clima do telefone vão ser os desta cidade.</p><input id="ob-city" data-i="ob" data-f="city" data-enter="obnext" value="${o.city}" placeholder="Los Angeles" maxlength="60" autocomplete="off"></div>${B(!o.city.trim())}`,
    () => h`<div class="ob-c"><h1>Como é o universo da sua DR?</h1><p>Conte a obra ou a história, a época, quem existe nela e qual é o seu lugar ali. Quanto mais detalhe, mais certo tudo sai.</p><textarea id="ob-uni" data-i="ob" data-f="universe" rows="7" data-v="${o.universe}" placeholder="Ex.: Hogwarts nos dias de hoje, com celular. Sou da Sonserina, melhor amiga do Draco…"></textarea></div>${B(!o.universe.trim())}`,
    () => h`<div class="ob-c"><h1>Qual é o seu nível de fama?</h1><div class="ob-f">${FAME.map(f => h`<button data-a="obfame" data-v="${f.k}" class="${o.fame === f.k ? "on" : ""}"><b>${f.t}</b><small>cerca de ${nf(f.f)} seguidores</small></button>`)}</div></div>${B(!o.fame, "Criar minhas contas")}`,
    () => h`<div class="ob-c"><h1>${o.busy ? "Criando suas contas" : "Suas contas estão ligadas"}</h1><p>${o.busy ? "Buscando o fuso da cidade, sua bio e as pessoas do seu universo. Leva até um minuto. Se o Claude pedir permissão, toque em permitir." : S.core.setupErr ? "As contas foram criadas, mas a parte da inteligência falhou: " + S.core.setupErr + " Dá para completar depois em Ajustes › Conta da DR." : "Tudo isso pode ser mudado quando você quiser."}</p>${o.busy ? h`<div class="spin big"></div>` : h`<div class="ob-l">${[["instagram", "@" + S.ig.me.user], ["tiktok", "@" + S.tt.me.user], ["x", "@" + S.x.me.user], ["whatsapp", S.core.phone], ["google", S.core.name], ["gmail", S.mail.addr], ["nubank", "Pix: " + S.bank.key]].map(([a, t]) => h`<div><span>${APPIC[a]}</span><b>${APPS[a].n}</b><small>${t}</small></div>`)}</div>`}</div>${o.busy ? "" : B(false, "Começar")}`];
  return h`<div class="obv" data-k="ob${o.step}">${o.step > 0 && o.step < 4 ? h`<button class="ob-bk" data-a="obback">${ic("back")}</button>` : ""}${st[o.step]()}</div>`;
}
I.ob = (v, d) => { UI.ob[d.f] = v; const b = $(".ob-go"); if (b) b.disabled = !v.trim(); }; A.obback = () => { UI.ob.step--; R(); }; A.obfame = d => { UI.ob.fame = d.v; R(); }; A.obphoto = async () => { const id = await pickPhoto({ title: "Foto de perfil" }); if (id) { UI.ob.ph = id; R(); } };
A.obnext = async () => { const o = UI.ob; if (o.step < 3) { if (!o[["name", "city", "universe"][o.step]].trim()) return; o.step++; closeKb(); return R(); } if (o.step === 3) { if (!o.fame) return; o.step = 4; o.busy = true; S.core.avatar = o.ph || null; setAccounts({ name: o.name.trim(), city: o.city.trim(), universe: o.universe.trim(), fame: o.fame }); G.realities.find(r => r.id === G.active).name = o.name.trim() + " · " + o.city.trim(); R(); await setupReality(); o.busy = false; return R(); } UI.ob = null; S.nav.app = null; save(); R(); };

/* ---------- Tela inicial ---------- */
const SPAN = { s: [2, 2], m: [4, 2], l: [4, 4] };
function fits(items) { const g = Array(24).fill(0); for (const it of items) { const [w, hh] = it.t === "w" ? SPAN[it.s] : [1, 1]; let ok = false; for (let r = 0; r + hh <= 6 && !ok; r++) for (let c = 0; c + w <= 4 && !ok; c++) { let f = true; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (g[(r + y) * 4 + c + x]) f = false; if (f) { ok = true; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) g[(r + y) * 4 + c + x] = 1; } } if (!ok) return false; } return true; }
function tidyHome() { const P = S.home.pages; for (let i = 0; i < P.length; i++) { const over = []; while (!fits(P[i])) over.unshift(P[i].pop()); if (over.length) { (P[i + 1] ||= []).unshift(...over); } } S.home.pages = P.filter((p, i) => p.length || (UI.edit && i === P.length - 1) || i === 0); }
function badge(a) { if (a === "whatsapp" || a === "mensagens") { const k = a === "whatsapp" ? "wa" : "sms"; return S.chats.list.filter(t => t.app === k && !t.arch).reduce((x, t) => x + t.un, 0); } if (a === "gmail") return S.mail.items.filter(m => !m.read && m.box === "inbox").length; return S.notifs.list.filter(n => n.app === a && !n.read && !n.hide).length; }
const bdg = n => n > 0 ? h`<i class="badge">${n > 99 ? "99+" : n}</i>` : "";
function item(it, where) {
  const ed = UI.edit;
  if (it.t === "w") return h`<div class="hi w ${it.s} ${ed ? "jig" : ""}" data-k="${it.id}" data-id="${it.id}" data-lp="edit"><button class="wg" data-a="${ed ? "wmenu" : "wopen"}" data-id="${it.id}">${W[it.w].f(it.s, it)}</button>${ed ? h`<button class="rm" data-a="hrm" data-id="${it.id}" aria-label="Remover">${ic("minus", 14, { w: 3 })}</button>` : ""}</div>`;
  if (it.t === "f") return h`<div class="hi ${ed ? "jig" : ""}" data-k="${it.id}" data-id="${it.id}" data-lp="edit"><button class="ico" data-a="folder" data-id="${it.id}"><span class="fold">${it.items.slice(0, 9).map(x => h`<i>${appIc(x.a)}</i>`)}</span>${bdg(it.items.reduce((a, x) => a + badge(x.a), 0))}</button><span class="lb">${it.n}</span></div>`;
  return h`<div class="hi ${ed ? "jig" : ""}" data-k="${it.id}" data-id="${it.id}" data-lp="edit"><button class="ico" data-a="${ed ? "iconmenu" : "app"}" data-app="${it.a}" data-id="${it.id}"><span class="sq">${appIc(it.a)}</span>${bdg(badge(it.a))}</button><span class="lb">${APPS[it.a]?.n}</span>${ed && S.home.installed.includes(it.a) ? h`<button class="rm" data-a="hrm" data-id="${it.id}" aria-label="Remover">${ic("minus", 14, { w: 3 })}</button>` : ""}</div>`;
}
const LIBG = [["Sugestões", ["instagram", "whatsapp", "spotify", "tiktok"]], ["Redes", ["instagram", "tiktok", "whatsapp", "x", "mensagens", "telefone"]], ["Sua DR", ["manifestar", "portais", "closet", "carteira", "mapas", "realidades", "pinterest"]], ["Criatividade", ["fotos", "camera", "notas"]], ["Dia a dia", ["ifood", "nubank", "gmail", "google", "safari", "spotify"]], ["Utilidades", ["ajustes", "relogio", "clima", "calendario", "calculadora", "lembretes", "appstore"]], ["Jogos", ["g2048", "cobrinha", "memoria", "velha"]]];
const hasApp = a => APPS[a] && (!APPS[a].store || S.home.installed.includes(a));
function homeV() {
  const H = S.home, n = H.pages.length, ed = UI.edit, q = norm(UI.lib);
  return h`<div class="hm ${ed ? "ed" : ""}" data-k="hm">${ed ? h`<div class="hm-ed"><button data-a="wadd">${ic("plus", 20, { w: 2.4 })}</button><button data-a="donehome">OK</button></div>` : ""}
  <div id="pages" class="pages" data-scroll="pages">${H.pages.map((p, i) => h`<div class="pg" data-k="pg${i}" data-pg="${i}"><div class="grid">${p.map(it => item(it))}</div></div>`)}
  <div class="pg lib" data-k="lib"><div class="lib-s">${ic("search", 18)}<input id="libq" data-i="lib" placeholder="Biblioteca de Apps" autocomplete="off"></div><div class="lib-b" data-scroll="lib">${q ? h`<div class="lib-l">${Object.values(APPS).filter(a => hasApp(a.id) && norm(a.n).includes(q)).map(a => h`<button data-a="app" data-app="${a.id}"><span>${appIc(a.id)}</span>${a.n}</button>`)}</div>` : h`<div class="lib-g">${LIBG.map(([t, l]) => [t, l.filter(hasApp)]).filter(x => x[1].length).map(([t, l]) => h`<div><div class="lib-x">${l.slice(0, l.length > 4 ? 3 : 4).map(a => h`<button data-a="app" data-app="${a}" aria-label="${APPS[a].n}">${appIc(a)}</button>`)}${l.length > 4 ? h`<button class="mini" data-a="libmore" data-t="${t}" aria-label="Ver todos de ${t}">${l.slice(3, 7).map(a => h`<i>${appIc(a)}</i>`)}</button>` : ""}</div><small>${t}</small></div>`)}</div>`}</div></div></div>
  <div class="hm-f"><button class="srch" data-a="search">${H.page >= n ? "" : h`${ic("search", 13, { w: 2.4 })} Buscar`}</button><div class="dots">${Array.from({ length: n + 1 }, (_, i) => h`<button data-a="page" data-i="${i}" class="${i === H.page ? "on" : ""}" aria-label="Página ${i + 1}"></button>`)}</div></div>
  <div class="dock">${H.dock.map(a => h`<button class="ico" data-k="dk${a}" data-a="app" data-app="${a}" aria-label="${APPS[a].n}"><span class="sq">${appIc(a)}</span>${bdg(badge(a))}</button>`)}</div></div>
  ${UI.folder ? folderV() : ""}${UI.search ? searchV() : ""}`;
}
const findItem = id => { for (const [pi, p] of S.home.pages.entries()) { const i = p.findIndex(x => x.id === id); if (i >= 0) return { p, i, it: p[i], pi }; } return null; };
function folderV() { const f = findItem(UI.folder)?.it; if (!f) return ""; return h`<div class="fov" data-k="fo" data-a="fclose"><input id="fname" class="fo-n" data-i="fname" value="${f.n}" maxlength="24" aria-label="Nome da pasta"><div class="fo-b" data-a="noop">${f.items.map(it => h`<div class="hi ${UI.edit ? "jig" : ""}" data-k="${it.id}"><button class="ico" data-a="${UI.edit ? "fout" : "app"}" data-app="${it.a}" data-id="${it.id}"><span class="sq">${appIc(it.a)}</span>${bdg(badge(it.a))}</button><span class="lb">${APPS[it.a]?.n}</span></div>`)}<button class="fo-add" data-a="fadd">${ic("plus", 22)}</button></div><p>${UI.edit ? "Toque em um app para tirar da pasta" : "Toque no nome para renomear"}</p></div>`; }
I.fname = v => { const f = findItem(UI.folder)?.it; if (f) { f.n = v || "Pasta"; save(); } }; A.fclose = () => { UI.folder = null; R(); }; A.noop = () => { };
A.fout = d => { const f = findItem(UI.folder), i = f.it.items.findIndex(x => x.id === d.id), [x] = f.it.items.splice(i, 1); f.p.splice(f.i + 1, 0, x); if (!f.it.items.length) { f.p.splice(f.p.indexOf(f.it), 1); UI.folder = null; } tidyHome(); save(); R(); };
A.fadd = () => { const f = findItem(UI.folder), av = S.home.pages.flat().filter(x => x.t === "a"); if (!av.length) return toast("Todos os apps já estão em pastas."); menu("Colocar na pasta", av.map(x => ({ t: APPS[x.a].n, fn: () => { const o = findItem(x.id); o.p.splice(o.i, 1); f.it.items.push(x); save(); R(); } }))); };
A.app = d => openApp(d.app); A.folder = d => { UI.folder = d.id; R(); }; A.donehome = () => { UI.edit = false; tidyHome(); save(); R(); }; A.page = d => { const p = $("#pages"); p.scrollTo({ left: d.i * p.clientWidth, behavior: "smooth" }); };
A.libmore = d => { const l = LIBG.find(x => x[0] === d.t)[1].filter(hasApp); menu(d.t, l.map(a => ({ t: APPS[a].n, fn: () => openApp(a) }))); }; I.lib = v => { UI.lib = v; R(); };
A.hrm = async d => { const f = findItem(d.id); if (f.it.t === "w") { f.p.splice(f.i, 1); } else { if (!await ask(`Apagar "${APPS[f.it.a].n}"?`, "O app sai da tela inicial. Você pode instalar de novo na App Store.", "Apagar", true)) return; f.p.splice(f.i, 1); S.home.installed = S.home.installed.filter(a => a !== f.it.a); } tidyHome(); save(); R(); };
A.iconmenu = d => { const a = d.app, set = v => { (S.home.icons ||= {})[a] = v; if (!v) delete S.home.icons[a]; save(); R(); }; menu(APPS[a].n, [{ t: "Mudar a cor do ícone", fn: async () => { const r = await form({ title: "Cor do ícone", f: [{ k: "c", l: "Cor", t: "color", v: S.home.icons?.[a]?.c || "#ff5fa2" }] }); if (r) set({ c: r.c }); } }, { t: "Usar uma foto como ícone", fn: async () => { const ph = await pickPhoto({ title: "Ícone" }); if (ph) set({ ph }); } }, S.home.icons?.[a] && { t: "Voltar ao ícone original", fn: () => set(null) }, { t: "Mover para outra página", fn: () => { const f = findItem(d.id); menu("Mover para", [...S.home.pages.map((_, i) => ({ t: "Página " + (i + 1), fn: () => { f.p.splice(f.i, 1); S.home.pages[i].push(f.it); tidyHome(); save(); R(); } })), { t: "Nova página", fn: () => { f.p.splice(f.i, 1); S.home.pages.push([f.it]); tidyHome(); save(); R(); } }]); } }, { t: "Criar pasta com este app", fn: () => { const f = findItem(d.id); f.p[f.i] = { id: uid(), t: "f", n: "Pasta", items: [f.it] }; UI.folder = f.p[f.i].id; save(); R(); } }]); };

/* Widgets */
const wday = () => { const [y, m, d] = ymd(Date.now()).split("-").map(Number); return { y, m, d }; };
function clockFace(sz = 100) { const t = fmt(Date.now(), { hour: "2-digit", minute: "2-digit", hour12: false }).split(":").map(Number); return h`<svg viewBox="0 0 100 100" class="cf"><circle cx="50" cy="50" r="48" fill="#fff"/>${Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return h`<text x="${(50 + 38 * Math.sin(a)).toFixed(1)}" y="${(53.8 - 38 * Math.cos(a)).toFixed(1)}" font-size="11" font-weight="600" text-anchor="middle" fill="#111">${i + 1}</text>`; })}<line x1="50" y1="50" x2="50" y2="26" stroke="#111" stroke-width="4" stroke-linecap="round" transform="rotate(${(t[0] % 12) * 30 + t[1] / 2} 50 50)"/><line x1="50" y1="50" x2="50" y2="14" stroke="#111" stroke-width="3" stroke-linecap="round" transform="rotate(${t[1] * 6} 50 50)"/><circle cx="50" cy="50" r="3" fill="#ff9500"/></svg>`; }
const wt = () => S.core.weather;
const wxLine = n => h`<div class="wx-h">${(wt()?.hours || []).slice(0, n).map(x => h`<span><small>${x.h}</small>${wIcon(x.d)}<b>${x.t}°</b></span>`)}</div>`;
W.clockweather = { n: "Relógio e Clima", app: "clima", f: s => h`<div class="wcw ${s}"><div><b class="wcw-t">${hm(Date.now())}</b><small>${longDate(Date.now())}</small></div><div class="wcw-r"><span>${S.core.loc.city || "Sua cidade"}</span><b>${wt() ? wIcon(wt().d) + " " + wt().t + "°" : "--°"}</b><small>${wt() ? wt().d : "Toque para ver o clima"}</small>${wt()?.hi != null ? h`<small>Máx. ${wt().hi}° Mín. ${wt().lo}°</small>` : ""}</div>${s === "l" ? wxLine(6) : ""}</div>` };
W.clock = { n: "Relógio", app: "relogio", f: s => h`<div class="wck ${s}">${clockFace()}${s !== "s" ? h`<div><b>${hm(Date.now())}</b><small>${S.core.loc.city || ""}</small></div>` : ""}</div>` };
W.weather = { n: "Clima", app: "clima", f: s => h`<div class="wwx"><span>${S.core.loc.city || "Sua cidade"}</span><b>${wt() ? wt().t + "°" : "--°"}</b><i>${wt() ? wIcon(wt().d) : ""}</i><small>${wt()?.d || "Toque para atualizar"}</small>${s !== "s" ? wxLine(6) : ""}${s === "l" ? h`<div class="wx-d">${(wt()?.days || []).slice(0, 4).map(d => h`<span>${new Date(d.d + "T12:00").toLocaleDateString("pt-BR", { weekday: "short" })}<i>${wIcon(d.x)}</i><b>${d.lo}° ${d.hi}°</b></span>`)}</div>` : ""}</div>` };
W.cal = { n: "Calendário", app: "calendario", f: s => { const t = wday(), ev = S.misc.cal.filter(e => e.t > Date.now() - HOUR).sort((a, b) => a.t - b.t); return h`<div class="wcl ${s}"><div class="wcl-a"><em>${fmt(Date.now(), { weekday: "long" })}</em><b>${t.d}</b>${s !== "l" ? (ev.length ? ev.slice(0, 2).map(e => h`<small>${dm(e.t)}, ${hm(e.t)} ${e.x}</small>`) : h`<small>Sem eventos</small>`) : ""}</div>${s !== "s" ? monthGrid(t.y, t.m) : ""}${s === "l" ? h`<div class="wcl-e">${ev.length ? ev.slice(0, 3).map(e => h`<small>${dm(e.t)}, ${hm(e.t)} · ${e.x}</small>`) : h`<small>Sem eventos</small>`}</div>` : ""}</div>`; } };
W.photos = { n: "Fotos", app: "fotos", f: (s, it) => { const l = S.photos.items.filter(p => !isVid(p.id)), id = it?.ph || (l.find(p => p.fav) || l.at(-1))?.id; return id ? h`<div class="wph">${media(id)}</div>` : h`<div class="wph no">${ic("image", 26)}<small>Suas fotos aparecem aqui</small></div>`; } };
W.music = { n: "Música", app: "spotify", f: s => { const t = Player.track(); return h`<div class="wms ${s}">${t ? cover(t) : h`<span class="cov nopic"></span>`}<div><small>${t ? (Player.on ? "Tocando" : "Pausada") : "Spotify"}</small><b>${t ? t.n : "Nada tocando"}</b><span>${t ? t.a : "Toque para ouvir"}</span></div></div>`; } };
W.battery = { n: "Bateria", app: "ajustes", route: ["ajustes", "set.home", "set.battery"], f: s => h`<div class="wbt ${s}">${[["iPhone", Bat.p, "phone"], ...(s !== "s" ? S.core.btDev.filter(d => d.on).slice(0, 2).map(d => [d.n, 100, "bt"]) : [])].map(([n, p, i]) => h`<div><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="#3a3a3c" stroke-width="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="#30d158" stroke-width="5" stroke-linecap="round" stroke-dasharray="${p * 1.131} 200" transform="rotate(-90 22 22)"/></svg><b>${p}%</b><small>${n}</small></div>`)}</div>` };
function monthGrid(y, m, ev) { const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), t = wday(); return h`<div class="mg">${["D", "S", "T", "Q", "Q", "S", "S"].map(x => h`<i>${x}</i>`)}${Array.from({ length: first }, () => h`<span></span>`)}${Array.from({ length: n }, (_, i) => { const on = t.y === y && t.m === m && t.d === i + 1, key = `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`; return ev ? h`<button data-a="calday" data-d="${key}" class="${on ? "on" : ""} ${ev.sel === key ? "sel" : ""} ${ev.days.has(key) ? "ev" : ""}">${i + 1}</button>` : h`<span class="${on ? "on" : ""}">${i + 1}</span>`; })}</div>`; }
A.wopen = d => { const w = W[findItem(d.id).it.w]; openApp(w.app, w.route); };
A.wmenu = d => { const f = findItem(d.id), sz = s => () => { f.it.s = s; tidyHome(); save(); R(); }; menu(W[f.it.w].n, [{ t: "Pequeno", fn: sz("s") }, { t: "Médio", fn: sz("m") }, { t: "Grande", fn: sz("l") }, f.it.w === "photos" && { t: "Escolher a foto", fn: async () => { const p = await pickPhoto({ title: "Foto do widget" }); if (p) { f.it.ph = p; save(); R(); } } }, { t: "Mover para outra página", fn: () => A.iconmove(d.id) }, { t: "Remover widget", red: true, fn: () => { f.p.splice(f.i, 1); tidyHome(); save(); R(); } }]); };
A.iconmove = id => { const f = findItem(id); menu("Mover para", [...S.home.pages.map((_, i) => ({ t: "Página " + (i + 1), fn: () => { f.p.splice(f.i, 1); S.home.pages[i].unshift(f.it); tidyHome(); save(); R(); } })), { t: "Nova página", fn: () => { f.p.splice(f.i, 1); S.home.pages.push([f.it]); tidyHome(); save(); R(); } }]); };
A.wadd = () => sheet(s => h`<div class="sh tall"><div class="sh-h"><b>Widgets</b><button class="xb" data-a="shx">${ic("x", 18, { w: 2.4 })}</button></div><div class="sh-b" data-scroll="wg">${Object.entries(W).map(([k, w]) => h`<h4>${w.n}</h4><div class="wga">${["s", "m", "l"].map(z => h`<button data-a="wput" data-w="${k}" data-s="${z}"><span class="wg ${z}">${w.f(z)}</span><small>${{ s: "Pequeno", m: "Médio", l: "Grande" }[z]}</small></button>`)}</div>`)}</div></div>`);
A.wput = d => { const i = clamp(S.home.page, 0, S.home.pages.length - 1); S.home.pages[i].unshift({ id: uid(), t: "w", w: d.w, s: d.s }); tidyHome(); UI.sheets = []; save(); R(); };

/* Busca do sistema */
A.search = () => { UI.search = true; UI.q.s = ""; R(); setTimeout(() => $("#sq")?.focus(), 60); }; I.sq = v => { UI.q.s = v; R(); }; A.searchx = () => { UI.search = false; closeKb(); R(); };
function searchV() {
  const q = norm(UI.q.s), m = s => norm(s).includes(q), hit = (t, l) => l.length ? h`<h4>${t}</h4>${l}` : "", row = (i, a, b, act) => h`<button class="srow" ${act}>${i}<span><b>${a}</b><small>${b}</small></span></button>`;
  return h`<div class="sqv" data-k="sq"><div class="sqb">${ic("search", 18)}<input id="sq" data-i="sq" placeholder="Buscar" autocomplete="off"><button data-a="searchx">Cancelar</button></div><div class="sql" data-scroll="sq">${!q ? h`<h4>Sugestões da Siri</h4><div class="sqa">${["instagram", "whatsapp", "tiktok", "spotify", "ifood", "notas", "manifestar", "fotos"].map(a => h`<button class="hi" data-a="app" data-app="${a}"><span class="ico"><span class="sq">${appIc(a)}</span></span><span class="lb">${APPS[a].n}</span></button>`)}</div>` : h`
  ${hit("Apps", Object.values(APPS).filter(a => hasApp(a.id) && m(a.n)).slice(0, 6).map(a => row(h`<span class="sqi">${appIc(a.id)}</span>`, a.n, "Aplicativo", raw(`data-a="app" data-app="${a.id}"`))))}
  ${hit("Pessoas", S.chars.list.filter(c => m(c.name) || m(c.user)).slice(0, 6).map(c => row(ava(c.photo, 40), c.name, "@" + c.user, raw(`data-a="charopen" data-id="${c.id}"`))))}
  ${hit("Notas", S.notes.items.filter(n => m(n.title) || m(n.body)).slice(0, 5).map(n => row(h`<span class="sqi">${APPIC.notas}</span>`, n.title || "Nova nota", n.body.slice(0, 50), raw(`data-a="route" data-r="notas,notes.home,notes.edit,${n.id}"`))))}
  ${hit("Mensagens", S.chats.list.filter(t => t.msgs.some(x => m(x.x || ""))).slice(0, 6).map(t => { const x = [...t.msgs].reverse().find(x => m(x.x || "")); return row(ava(tPhoto(t), 40), tName(t), x.x, raw(`data-a="route" data-r="${esc(threadRoute(t).join(","))}"`)); }))}
  ${row(h`<span class="sqi">${APPIC.google}</span>`, "Buscar no Google", UI.q.s, raw(`data-a="gsearch"`))}`}</div></div>`;
}
A.route = d => openRoute(d.r.split(",")); A.gsearch = () => { const q = UI.q.s; openApp("google", ["google", "goo.home"]); googleGo(q); };
function openRoute(r) { if (!APPS[r[0]]) return; const [app, root, view, id] = r; openApp(app, [app, root, view, id]); }

/* Arrastar ícones no modo de edição */
let drag = null;
function dragStart(el, x, y) { const f = findItem(el.dataset.id); if (!f) return; const b = el.getBoundingClientRect(), g = el.cloneNode(true); g.className = "hi ghost " + (f.it.t === "w" ? "w" : ""); g.style.cssText = `width:${b.width}px;height:${b.height}px;left:${b.left}px;top:${b.top}px`; document.body.append(g); el.classList.add("lift"); drag = { id: el.dataset.id, g, dx: x - b.left, dy: y - b.top, over: null, t: 0, edge: 0 }; }
function dragMove(x, y) {
  const d = drag; d.g.style.left = x - d.dx + "px"; d.g.style.top = y - d.dy + "px"; const pg = $("#pages"), pb = pg.getBoundingClientRect();
  const dir = x < pb.left + 22 ? -1 : x > pb.right - 22 ? 1 : 0; if (dir !== d.edge) { clearTimeout(d.et); d.edge = dir; if (dir) d.et = setTimeout(() => { const i = Math.round(pg.scrollLeft / pg.clientWidth) + dir; if (i >= S.home.pages.length && dir > 0) { S.home.pages.push([]); render(); } if (i >= 0 && i < S.home.pages.length) pg.scrollTo({ left: i * pg.clientWidth, behavior: "smooth" }); d.edge = 0; }, 550); }
  const t = document.elementsFromPoint(x, y).map(e => e.closest?.(".pages .hi")).find(e => e && e.dataset.id !== d.id); $$(".hi.drop").forEach(e => e !== t && e.classList.remove("drop"));
  if (t) { const b = t.getBoundingClientRect(), mid = Math.abs(x - b.left - b.width / 2) < b.width * .27 && Math.abs(y - b.top - b.height / 2) < b.height * .3, me = findItem(d.id)?.it, ot = findItem(t.dataset.id)?.it; d.over = { id: t.dataset.id, mid: mid && me?.t === "a" && ot?.t !== "w", after: x > b.left + b.width / 2 }; t.classList.toggle("drop", d.over.mid); } else d.over = null;
}
function dragEnd() {
  const d = drag; drag = null; clearTimeout(d.et); d.g.remove(); $$(".hi.lift,.hi.drop").forEach(e => e.classList.remove("lift", "drop")); const f = findItem(d.id); if (!f) return; const pg = $("#pages"), pi = clamp(Math.round(pg.scrollLeft / pg.clientWidth), 0, S.home.pages.length - 1);
  if (d.over) { const o = findItem(d.over.id); f.p.splice(f.i, 1); const o2 = findItem(d.over.id); if (d.over.mid) { if (o2.it.t === "f") o2.it.items.push(f.it); else { const fo = { id: uid(), t: "f", n: "Pasta", items: [o2.it, f.it] }; o2.p[o2.i] = fo; UI.folder = fo.id; } } else o2.p.splice(o2.i + (d.over.after ? 1 : 0), 0, f.it); } else { f.p.splice(f.i, 1); S.home.pages[pi].push(f.it); }
  tidyHome(); save(); R();
}

/* ---------- Central de Controle e de Notificações ---------- */
A.cc = () => { if (!S) return; UI.cc = !UI.cc; UI.nc = false; R(); }; A.nc = () => { if (!S?.core.done || UI.locked) return; UI.nc = !UI.nc; UI.cc = false; R(); };
function ccV() {
  const c = S.core.cc, t = Player.track(), B = (k, i, n, on, col) => h`<button class="cb ${on ? "on" : ""}" style="--c:${col || "#0a84ff"}" data-a="cct" data-k2="${k}" aria-label="${n}">${ic(i, 24, { f: ["plane"].includes(i), w: i === "plane" ? 0 : 1.9 })}</button>`;
  return h`<div class="ccv" data-k="cc" data-a="ccx"><div class="ccg" data-a="noop"><div class="cq">${B("air", "plane", "Modo Avião", c.air, "#ff9f0a")}${B("cell", "cell", "Dados celulares", c.cell !== false && !c.air, "#30d158")}${B("wifi", "wifi", "Wi-Fi", c.wifi && !c.air)}${B("bt", "bt", "Bluetooth", c.bt)}</div>
  <div class="cq cm">${t ? h`<b>${t.n}</b><small>${t.a}</small>` : h`<b>Nada tocando</b><small>Spotify</small>`}<div><button data-a="pprev" aria-label="Anterior">${ic("prev", 22, { f: 1 })}</button><button data-a="ptoggle" aria-label="Tocar ou pausar">${ic(Player.on ? "pause" : "play", 28, { f: !Player.on, w: Player.on ? 4 : 1 })}</button><button data-a="pnext" aria-label="Próxima">${ic("next", 22, { f: 1 })}</button></div></div>
  <div class="cs"><button class="ct ${c.dnd ? "on" : ""}" data-a="cct" data-k2="dnd">${ic("moon", 22, { f: 1, w: 0 })}<span>Não Perturbe</span></button><div class="cr">${B("silent", c.silent ? "volx" : "bell", "Silencioso", c.silent, "#ff453a")}${B("lock", "lock", "Bloquear tela", false)}</div></div>
  <div class="csl"><label style="--v:${c.bright}%"><input type="range" min="15" max="100" value="${c.bright}" data-i="ccr" data-f="bright" aria-label="Brilho">${ic("sun", 24, { f: 1 })}</label><label style="--v:${c.vol}%"><input type="range" min="0" max="100" value="${c.vol}" data-i="ccr" data-f="vol" aria-label="Volume">${ic(c.vol ? "vol" : "volx", 24)}</label></div>
  <div class="cx">${[["torch", "torch", "Lanterna", UI.torch], ["relogio", "clock", "Relógio"], ["calculadora", "grid", "Calculadora"], ["camera", "camera", "Câmera"]].map(([k, i, n, on]) => h`<button class="cb ${on ? "on" : ""}" style="--c:#fff" data-a="cct" data-k2="${k}" aria-label="${n}">${ic(i, 25)}</button>`)}</div></div></div>`;
}
A.ccx = () => { UI.cc = false; R(); };
A.cct = d => { const c = S.core.cc, k = d.k2; if (k === "torch") { UI.cc = false; return A.torch(); } if (["relogio", "calculadora", "camera"].includes(k)) { if (UI.locked) { UI.cc = false; if (k === "camera") return A.lockcam(); UI.after = [k, APPS[k].root]; return startUnlock(); } return openApp(k); } if (k === "lock") return lock(); if (k === "cell") c.cell = c.cell === false; else c[k] = !c[k]; if (c.air && ["wifi", "cell"].includes(k) && c[k] !== false) c.air = false; Snd.key(); save(); netChange(); R(); };
function netChange() { if (net()) { tick(); S.chats.list.forEach(t => { if (t.wait) { t.err = ""; askReply(t, 800); } }); } }
I.ccr = (v, d, el) => { S.core.cc[d.f] = +v; if (d.f === "vol") Player.volume(); save(); R(); };
function ncV() { const g = {}; [...S.notifs.list].filter(n => !n.hide).slice(-80).reverse().forEach(n => (g[n.app] ||= []).push(n)); const l = Object.values(g); return h`<div class="ncv" data-k="nc"><div class="lk-top"><div class="lk-date">${longDate(Date.now())}</div><div class="lk-clock" style="color:${S.core.fonts.clockColor}">${hm(Date.now())}</div></div><div class="lk-n" data-scroll="nc">${l.length ? h`<div class="nc-h"><b>Central de Notificações</b><button data-a="nclear" aria-label="Limpar tudo">${ic("x", 14, { w: 2.6 })}</button></div>${l.map(notifGroup)}` : h`<p class="nc-e">Nenhuma notificação antiga</p>`}</div><button class="nc-c" data-a="nc">Fechar</button></div>`; }
A.ngrp = d => { UI["ng" + d.app] = !UI["ng" + d.app]; R(); }; A.nclear = d => { S.notifs.list.forEach(n => { if (!d.app || n.app === d.app) { n.hide = true; n.read = true; } }); S.notifs.list = S.notifs.list.filter(n => !n.hide); save(); R(); };
A.nopen = d => { const n = S.notifs.list.find(x => x.id === d.id); if (!n) return; n.read = true; UI.banner = []; UI.nc = false; const r = n.go || [n.app, APPS[n.app]?.root]; if (UI.locked) { UI.after = r; return startUnlock(); } openRoute(r); };
let lastSnd = 0;
function notify(n) {
  if (!S || S.core.notif[n.app] === false) return; n = { id: uid(), t: Date.now(), read: false, ...n }; const L = S.notifs.list;
  if (n.soft) { const i = L.findIndex(x => x.key === n.key && !x.read && n.t - x.t < 4 * MIN); if (i >= 0) L.splice(i, 1); }
  if (!UI.locked && S.nav.app === n.app && !["ifood", "nubank"].includes(n.app)) n.read = true;
  L.push(n); if (L.length > 160) L.splice(0, 40); save();
  if (Date.now() - n.t < 20e3 && !n.mute && !S.core.cc.dnd && !document.hidden && !UI.ob) {
    const m = ["whatsapp", "mensagens"].includes(n.app) ? "text" : n.app === "gmail" ? "mail" : "social";
    if (Date.now() - lastSnd > (n.soft ? 25e3 : 1500)) { lastSnd = Date.now(); Snd.play(S.core.sounds[m]); }
    if (!UI.locked && !UI.call) { UI.banner = UI.banner.filter(b => b.key !== n.key || !n.key); UI.banner.push(n); if (UI.banner.length > 3) UI.banner.shift(); clearTimeout(UI.bt); const next = () => { UI.banner.shift(); R(); if (UI.banner.length) UI.bt = setTimeout(next, 3800); }; UI.bt = setTimeout(next, 4600); }
  } R();
}
const bannerV = n => h`<div class="bn" data-k="${n.id}">${notifCard(n)}</div>`;

/* ---------- Folhas, alertas, menus e formulários ---------- */
function sheet(f, o = {}) { const s = { id: uid(), f, ...o }; UI.sheets.push(s); s.x = v => { UI.sheets = UI.sheets.filter(q => q !== s); closeKb(); s.done?.(v); R(); }; R(); return s; }
const topSheet = () => UI.sheets.at(-1); A.shx = () => topSheet()?.x(null); A.shbg = (d, el, e) => { if (e.target === el && !UI.sheets.find(s => s.id === d.id)?.modal) UI.sheets.find(s => s.id === d.id)?.x(null); };
const ask = (t, m, ok = "OK", red, no = "Cancelar") => new Promise(r => sheet(s => h`<div class="al"><b>${t}</b>${m && h`<p>${m}</p>`}<div>${no && h`<button data-a="alb" data-v="0">${no}</button>`}<button data-a="alb" data-v="1" class="${red ? "red" : "bold"}">${ok}</button></div></div>`, { cls: "mid", modal: true, done: v => r(!!v) }));
const inform = (t, m) => ask(t, m, "OK", false, ""); A.alb = d => topSheet().x(d.v === "1");
function menu(title, items) { items = items.filter(Boolean); sheet(s => h`<div class="as"><div>${title && h`<small>${title}</small>`}${items.map((i, n) => h`<button data-a="asb" data-n="${n}" class="${i.red ? "red" : ""}">${i.t}${i.on ? ic("check", 18) : ""}</button>`)}</div><button data-a="shx" class="bold">Cancelar</button></div>`, { cls: "bot", items }); }
A.asb = d => { const s = topSheet(), i = s.items[+d.n]; s.x(); i.fn?.(); };
/* Campos: text, area, num (aceita 5 mil), money, photo, select, toggle, color, dt */
function form(o) {
  const v = {}; o.f = o.f.filter(Boolean); o.f.forEach(f => v[f.k] = f.v ?? (f.t === "toggle" ? false : ""));
  return new Promise(r => sheet(s => h`<div class="sh ${o.f.length > 4 || o.tall ? "tall" : ""}"><div class="sh-h"><button data-a="shx">Cancelar</button><b>${o.title}</b><button class="bold" data-a="fok">${o.ok || "Salvar"}</button></div><div class="sh-b fm" data-scroll="fm">${o.note && h`<p class="fnote">${o.note}</p>`}${o.f.map(f => { const x = v[f.k], id = "fm-" + s.id + f.k;
    if (f.t === "photo") return h`<div class="ff ph"><button data-a="fph" data-f="${f.k}" class="${f.wide ? "wide" : ""}">${x ? media(x) : ic("camera", 26)}</button><small>${f.l}</small>${x ? h`<button class="lnk" data-a="fphx" data-f="${f.k}">Remover</button>` : ""}</div>`;
    if (f.t === "toggle") return h`<label class="ff row"><span>${f.l}${f.s && h`<small>${f.s}</small>`}</span><input type="checkbox" class="sw" data-i="fm" data-f="${f.k}" ${raw(x ? "checked" : "")}></label>`;
    if (f.t === "select") return h`<label class="ff"><small>${f.l}</small><select id="${id}" data-i="fm" data-f="${f.k}">${f.o.map(([a, b]) => h`<option value="${a}" ${raw(String(a) === String(x) ? "selected" : "")}>${b}</option>`)}</select></label>`;
    if (f.t === "area") return h`<label class="ff"><small>${f.l}</small><textarea id="${id}" data-i="fm" data-f="${f.k}" rows="${f.rows || 4}" data-v="${f.v ?? ""}" placeholder="${f.ph || ""}"></textarea></label>`;
    return h`<label class="ff"><small>${f.l}</small><input id="${id}" type="${{ color: "color", dt: "datetime-local", date: "date", time: "time" }[f.t] || "text"}" ${raw(["num", "money"].includes(f.t) ? 'inputmode="decimal"' : "")} data-i="fm" data-f="${f.k}" value="${f.v ?? ""}" placeholder="${f.ph || ""}" autocomplete="off"></label>`; })}${o.extra ? o.extra(v) : ""}</div></div>`, { v, form: o, done: x => r(x) }));
}
I.fm = (x, d, el) => { const s = topSheet(); s.v[d.f] = el.type === "checkbox" ? el.checked : x; if (el.type === "checkbox" || el.tagName === "SELECT") R(); };
A.fok = () => { const s = topSheet(), o = s.form, out = { ...s.v }; for (const f of o.f) { if (f.t === "num") out[f.k] = parseN(out[f.k]); if (f.t === "money") out[f.k] = parseMoney(out[f.k]); if (typeof out[f.k] === "string" && f.t !== "area") out[f.k] = out[f.k].trim(); if (f.req && !out[f.k]) return toast(`Preencha "${f.l}".`); } s.x(out); };
A.fph = async d => { const s = topSheet(), id = await pickPhoto({ title: s.form.f.find(f => f.k === d.f).l }); if (id) { s.v[d.f] = id; R(); } }; A.fphx = d => { topSheet().v[d.f] = null; R(); };
let toT = 0; function toast(t) { if (!t) return; const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toT); toT = setTimeout(() => e.classList.remove("on"), 2600 + t.length * 28); }

/* Escolher foto: galeria do telefone, aparelho real, câmera ou criar */
function pickPhoto(o = {}) {
  return new Promise(res => {
    let done = false; const end = id => { if (!done) { done = true; res(id); } };
    const s = sheet(() => h`<div class="sh tall"><div class="sh-h"><button data-a="shx">Cancelar</button><b>${o.title || "Escolher foto"}</b><span></span></div><div class="pk"><button data-a="pkfile">${ic("dl", 22)}<span>Do meu aparelho</span></button><button data-a="pkcam">${ic("camera", 22)}<span>Câmera</span></button><button data-a="pkgen">${ic("spark", 22)}<span>Criar imagem</span></button></div>${UI.pkb ? h`<div class="pkw"><div class="spin"></div>${UI.pkb}</div>` : ""}<div class="sh-b" data-scroll="pk"><div class="pgrid">${S.photos.items.filter(p => o.video || !isVid(p.id)).slice().reverse().map(p => h`<button data-k="${p.id}" data-a="pkid" data-id="${p.id}">${media(p.id)}${isVid(p.id) ? h`<i>${ic("video", 16)}</i>` : ""}</button>`)}</div>${S.photos.items.length ? "" : h`<div class="empty">Sua galeria está vazia. Traga uma foto do seu aparelho ou crie uma.</div>`}</div></div>`, { pk: o, done: end });
    s.pick = id => { if (id) s.x(id); };
  });
}
A.pkid = d => topSheet().pick(d.id); A.pkfile = async () => { const s = topSheet(), f = await chooseFile(s.pk.video ? "image/*,video/*" : "image/*"); if (f) { UI.pkb = "Abrindo…"; R(); const id = await importFile(f, { al: s.pk.al }); UI.pkb = ""; s.pick(id); R(); } }; A.pkcam = async () => { const s = topSheet(), f = await chooseFile("image/*", "environment"); if (f) s.pick(await importFile(f, { src: "cam" })); };
A.pkgen = async () => { const s = topSheet(), id = await createImage({ ratio: s.pk.ratio }); if (id) s.pick(id); };
async function createImage(o = {}) {
  if (!ImgGen.ok()) { await inform("Gerador de imagens desligado", SITE ? "Coloque a senha do app em Ajustes › Inteligência." : "Para criar imagens realistas, conecte a ElevenLabs nos conectores do Claude e libere o uso nesta página. Enquanto isso, dá para usar qualquer foto do seu aparelho."); return null; }
  const r = await form({ title: "Criar imagem", ok: "Criar", note: SITE ? "" : "Usa os créditos da sua conta ElevenLabs (cerca de 200 por imagem).", f: [{ k: "p", l: "O que aparece na foto?", t: "area", req: true, v: o.prompt || "", ph: "Ex.: praia de Malibu no fim da tarde, vista de dentro do carro" }, { k: "me", l: "Quem aparece, se aparecer alguém (aparência)", v: "" }, { k: "r", l: "Formato", t: "select", v: o.ratio || "4:5", o: [["4:5", "Retrato (post)"], ["1:1", "Quadrado"], ["9:16", "Tela cheia (story, papel de parede)"], ["16:9", "Paisagem"]] }, { k: "draw", l: "Quero desenho ou ilustração", t: "toggle", v: false }] });
  if (!r) return null; UI.pkb = "Criando sua imagem, leva até um minuto…"; toast("Criando sua imagem…"); R();
  try { const id = await ImgGen.make(r.p + (r.me ? `. Person: ${r.me}` : ""), { ratio: r.r, draw: r.draw, cap: r.p }); toast("Imagem pronta e salva na galeria"); return id; } catch (e) { await inform("A imagem não saiu", e.message); return null; } finally { UI.pkb = ""; R(); }
}
function viewPhoto(id, extra) { const it = S.photos.items.find(p => p.id === id); sheet(() => h`<div class="pv"><div class="pv-h"><button data-a="shx">${ic("back")}</button><b>${it ? dm(it.t) + ", " + hm(it.t) : ""}</b><button data-a="pvsave" data-id="${id}">${it ? "" : "Salvar"}</button></div><div class="pv-i">${media(id, "", isVid(id) ? "controls autoplay" : "")}</div>${extra ? h`<p>${extra}</p>` : ""}</div>`, { cls: "full" }); }
A.pv = d => viewPhoto(d.id, d.x); A.pvsave = d => { if (!S.photos.items.some(p => p.id === d.id)) { S.photos.items.push({ id: d.id, t: Date.now(), cap: "", src: "save", fav: false, al: [] }); save(); toast("Salva em Fotos"); R(); } };

/* ---------- Entrada: toques, teclado, gestos ---------- */
let noClick = 0;
document.addEventListener("click", e => {
  if (Date.now() < noClick) { e.stopPropagation(); e.preventDefault(); return; } Snd.init();
  const el = e.target.closest("[data-a]"); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (!f) { console.error("sem ação", el.dataset.a); return; }
  try { const r = f(el.dataset, el, e); r?.catch?.(x => { console.error(el.dataset.a, x); }); } catch (x) { console.error(el.dataset.a, x); }
}, true);
document.addEventListener("input", e => { const t = e.target; if (["text", "search", "textarea", ""].includes(t.type)) Snd.key(); if (t.dataset.i) I[t.dataset.i]?.(t.value, t.dataset, t); if (t.tagName === "TEXTAREA" && t.classList.contains("grow")) { t.style.height = "auto"; t.style.height = Math.min(110, t.scrollHeight) + "px"; } });
document.addEventListener("keydown", e => {
  if (UI.pin && UI.pin.m !== "wait") { if (/^\d$/.test(e.key)) return pinKey(e.key); if (e.key === "Backspace") return pinKey("del"); }
  const t = e.target; if (e.key === "Enter" && !e.shiftKey && t.dataset?.enter) { e.preventDefault(); A[t.dataset.enter]?.(t.dataset, t, e); }
  if (e.key === "Escape") { if (UI.sheets.length) topSheet().x(null); else if (UI.cc || UI.nc) { UI.cc = UI.nc = false; R(); } else if (S?.nav.app && !UI.locked) back(); }
});
let gs = null;
const pt = e => e.touches ? (e.touches[0] || e.changedTouches[0]) : e;
function down(e) {
  if (e.button > 0) return; const { clientX: x, clientY: y } = pt(e), sc = $("#screen").getBoundingClientRect(), t = e.target;
  gs = { x, y, t0: Date.now(), t, mouse: !e.touches, rx: x - sc.left, ry: y - sc.top, w: sc.width, h: sc.height, m: "" };
  if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) { gs.m = "none"; return; }
  const hi = UI.edit && !UI.folder && t.closest?.(".pages .hi"); if (hi && !t.closest(".rm")) { gs.hi = hi; }
  const lp = t.closest?.("[data-lp]"); if (lp && !gs.hi) gs.lt = setTimeout(() => { if (gs && !gs.m) { gs.m = "none"; noClick = Date.now() + 600; navigator.vibrate?.(15); LP[lp.dataset.lp]?.(lp.dataset, lp); } }, 480);
  const pr = t.closest?.("[data-ptr]"); if (pr && pr.scrollTop <= 0) gs.pr = pr;
}
function move(e) {
  if (!gs || gs.m === "none") return; const { clientX: x, clientY: y } = pt(e), dx = x - gs.x, dy = y - gs.y; gs.dx = dx; gs.dy = dy;
  if (!gs.m && Math.hypot(dx, dy) > 9) {
    clearTimeout(gs.lt); const v = Math.abs(dy) > Math.abs(dx);
    if (gs.hi) { gs.m = "drag"; dragStart(gs.hi, gs.x, gs.y); }
    else if (UI.locked && !UI.pin && v && dy < 0 && !(gs.t.closest(".lk-n") && gs.ry < gs.h * .82)) gs.m = "unlock";
    else if (gs.ry < 48 && dy > 0 && v && !UI.pin) gs.m = gs.rx > gs.w / 2 ? "cc" : "nc"; else if (gs.ry > gs.h - 30 && dy < 0 && v) gs.m = "home";
    else if (gs.rx < 26 && dx > 0 && !v && S?.nav.app && !UI.sheets.length) gs.m = "back"; else if (gs.pr && v && dy > 0 && gs.pr.scrollTop <= 0) gs.m = "ptr";
    else if (gs.t.closest?.(".sh-h,.sh-g") && v && dy > 0) gs.m = "sheet"; else if (gs.t.closest?.("#banner") && v && dy < 0) gs.m = "banner"; else if ((UI.cc || UI.nc) && v && dy < 0 && !gs.t.closest("label,.lk-n")) gs.m = "ccx";
    else if (gs.mouse && gs.t.closest?.(".pages") && !v) { gs.m = "pages"; gs.sl = $("#pages").scrollLeft; $("#pages").style.scrollSnapType = "none"; } else gs.m = "none";
  }
  if (gs.m === "none" || !gs.m) return; if (e.cancelable) e.preventDefault();
  if (gs.m === "drag") dragMove(x, y); if (gs.m === "pages") $("#pages").scrollLeft = gs.sl - dx;
  if (gs.m === "ptr") { const p = gs.pr, k = clamp(dy * .5, 0, 80); p.style.setProperty("--ptr", k + "px"); p.classList.add("pull"); }
  if (gs.m === "sheet") { const s = gs.t.closest(".sh"); s.style.transform = `translateY(${Math.max(0, dy)}px)`; s.style.transition = "none"; }
}
function up() {
  if (!gs) return; clearTimeout(gs.lt); const g = gs; gs = null; if (g.m && g.m !== "none") noClick = Date.now() + 80; const { dx = 0, dy = 0 } = g;
  if (g.m === "drag") dragEnd(); if (g.m === "unlock" && dy < -40) startUnlock(); if (g.m === "cc" && dy > 30) { UI.cc = true; UI.nc = false; R(); } if (g.m === "nc" && dy > 30 && !UI.locked && S.core.done) { UI.nc = true; UI.cc = false; R(); }
  if (g.m === "home" && dy < -25) (UI.locked ? startUnlock : goHome)(); if (g.m === "back" && dx > 60) back(); if (g.m === "ccx" && dy < -40) { UI.cc = UI.nc = false; R(); } if (g.m === "banner") { UI.banner.shift(); R(); }
  if (g.m === "sheet") { const s = g.t.closest(".sh"); if (s) { s.style.transform = ""; s.style.transition = ""; } if (dy > 90) topSheet()?.x(null); }
  if (g.m === "pages") { const p = $("#pages"), i = Math.round((p.scrollLeft + (dx < -40 ? p.clientWidth * .35 : dx > 40 ? -p.clientWidth * .35 : 0)) / p.clientWidth); p.scrollTo({ left: i * p.clientWidth, behavior: "smooth" }); setTimeout(() => p.style.scrollSnapType = "", 450); }
  if (g.m === "ptr") { const p = g.pr; if (dy > 110) refreshPtr(p); else { p.classList.remove("pull"); p.style.removeProperty("--ptr"); } }
}
async function refreshPtr(p) { p.style.setProperty("--ptr", "46px"); p.classList.add("pull", "load"); try { await P[p.dataset.ptr]?.(); } finally { p.classList.remove("pull", "load"); p.style.removeProperty("--ptr"); R(); } }
addEventListener("touchstart", down, { passive: true }); addEventListener("touchmove", move, { passive: false }); addEventListener("touchend", up); addEventListener("touchcancel", up);
let touched = 0; addEventListener("touchstart", () => touched = Date.now(), true);
addEventListener("mousedown", e => { if (Date.now() - touched > 800) down(e); }); addEventListener("mousemove", e => { if (gs?.mouse) move(e); }); addEventListener("mouseup", () => { if (gs?.mouse) up(); });
document.addEventListener("contextmenu", e => { if (e.target.closest("[data-lp],.pages")) { e.preventDefault(); } });
document.addEventListener("scroll", e => { const t = e.target; if (t.id === "pages") { const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); if (S && i !== S.home.page) { S.home.page = i; save(); R(); } } else if (t.dataset?.scroll && S && t.closest("#app")) { clearTimeout(UI.sst); UI.sst = setTimeout(() => { keepScroll(); save(); }, 500); if (t.dataset.end && t.scrollTop + t.clientHeight > t.scrollHeight - 160) A[t.dataset.end]?.(t.dataset, t); } }, true);
const LP = { edit: () => { UI.edit = true; R(); } };
A.back = back; A.homebar = () => UI.locked ? startUnlock() : goHome(); A.power = () => { if (!S) return; UI.locked ? startUnlock() : lock(); }; A.go = d => go(d.v, d.id ? { id: d.id } : d.w ? { w: d.w } : {}); A.tab = d => { if (curView()?.v === d.v && curStack().length === 1) { const s = $("#app [data-scroll]"); if (s) { if (s.scrollTop > 5) s.scrollTo({ top: 0, behavior: "smooth" }); else if (s.dataset.ptr) refreshPtr(s); } return; } tab(d.v); };

/* Barra de título padrão estilo iOS */
const bar = (t, r = "", o = {}) => h`<div class="nav ${o.cls || ""}"><button class="nb" data-a="${o.a || "back"}" aria-label="Voltar">${o.x ? ic("x", 24) : ic("back", 24, { w: 2.2 })}${o.l ? h`<span>${o.l}</span>` : ""}</button><b>${t}</b><span class="nr">${r}</span></div>`;
const row = (o) => h`<button class="lr" data-a="${o.a || "noop"}" ${raw(Object.entries(o.d || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" "))}>${o.i || ""}<span class="lr-t"><b class="${o.red ? "red" : o.blue ? "blue" : ""}">${o.t}</b>${o.s ? h`<small>${o.s}</small>` : ""}</span>${o.v != null ? h`<em>${o.v}</em>` : ""}${o.r ?? (o.a && !o.red && !o.blue ? ic("r", 16, { w: 2.2, c: "#5a5a5f" }) : "")}</button>`;
const group = (rows, t, f) => h`${t ? h`<h5>${t}</h5>` : ""}<div class="lg">${rows}</div>${f ? h`<p class="lgf">${f}</p>` : ""}`;
const sw = (on, a, d = {}) => h`<input type="checkbox" class="sw" data-i="${a}" ${raw(Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" "))} ${raw(on ? "checked" : "")}>`;
const swRow = (t, on, a, d, s) => h`<label class="lr"><span class="lr-t"><b>${t}</b>${s ? h`<small>${s}</small>` : ""}</span>${sw(on, a, d)}</label>`;
const empty = (t, b) => h`<div class="empty"><p>${t}</p>${b || ""}</div>`;
const btn = (t, a, d = {}, cls = "") => h`<button class="btn ${cls}" data-a="${a}" ${raw(Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" "))}>${t}</button>`;
const loading = t => h`<div class="ldg"><div class="spin"></div>${t}</div>`;
