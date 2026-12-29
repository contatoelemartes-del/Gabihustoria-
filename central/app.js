import { ADESIVOS } from './adesivos.js';
import { L, A, pintar, caixa, montar } from './slides.js';
const $ = i => document.getElementById(i), h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const mais = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; }, url = u => /^https:\/\//.test(u || '') ? u : '';
const fmt = (d, o) => new Intl.DateTimeFormat('pt-BR', o).format(d), num = n => Math.round(+n || 0).toLocaleString('pt-BR');
const doDia = s => new Date(s + 'T12:00'), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const seg = d => mais(d, -((d.getDay() + 6) % 7));
const it = s => h(s).replace(/\*([^*]+)\*/g, '<i>$1</i>');
const ls = { g: k => { try { return localStorage.getItem(k); } catch { } }, s: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

/* ---------- estado e salvamento: um documento por item, privado de quem abre ---------- */
let D = {}, col = null, pronto = false, sample = null, mcp = null, assets = null, down = null, busca = false;
const fila = {}, pend = {};
const lista = k => Object.entries(D).filter(([, d]) => d.kind === k).map(([id, d]) => ({ id, ...d })).sort((a, b) => (b.at || 0) - (a.at || 0));
const cfg = () => ({ nome: 'você', arroba: M.perfil?.username || '', nicho: '', tom: '', cidade: '', cor: '#d6568c', ...D.cfg });
function salvar(id, dados) {
  if (!pronto) { diz('ainda abrindo seus dados, tenta de novo em um instante'); return Promise.reject(); }
  const { id: _, ...doc } = dados; D[id] = JSON.parse(JSON.stringify(doc)); desenha();
  return grava(id);
}
function apagar(id) { delete D[id]; desenha(); return grava(id); }
function grava(id) { // uma gravação por vez em cada item
  if (!col) { ls.s('central', JSON.stringify(D)); return Promise.resolve(); }
  pend[id] = (pend[id] || 0) + 1; // enquanto grava, o que está na tela vale mais que a cópia do servidor
  return fila[id] = (fila[id] || Promise.resolve()).then(() => D[id] ? col.doc(id).set(D[id]) : col.doc(id).delete()).catch(e => { diz(e.code === 'quota_exceeded' ? 'o espaço da central encheu: apague posts antigos' : 'não consegui salvar agora. sua mudança ainda está na tela, tente de novo'); }).finally(() => { if (!--pend[id]) delete pend[id]; });
}
let some; function diz(t, fixo, botao = '') { const s = $('st'); s.hidden = !t; s.innerHTML = h(t) + botao; clearTimeout(some); if (t && !fixo) some = setTimeout(() => s.hidden = true, 5000); }

/* ---------- IA ---------- */
let ocupado = null;
const quem = () => { const c = cfg(); return `Você trabalha na central de conteúdo de ${c.nome}${c.arroba ? ' (@' + c.arroba + ')' : ''}. Nicho: ${c.nicho || 'ainda não informado'}. Jeito de escrever: ${c.tom || 'português do Brasil, leve, em minúsculas, direto e acolhedor'}. Hoje é ${fmt(new Date(), { dateStyle: 'full' })}. Regras: não invente dados, estudos, citações nem experiências pessoais; se o tema for saúde mental, informe sem diagnosticar e sem prometer cura, e lembre de procurar um profissional quando couber.`; };
async function ia(msg, fn) {
  if (!sample) { diz('a IA só funciona com a central aberta dentro do Claude'); return; }
  if (ocupado) { diz('já tem um pedido em andamento', true, '<button data-a="parar">parar</button>'); return; }
  ocupado = new AbortController(); const sinal = ocupado.signal; diz(msg, true, '<button data-a="parar">parar</button>');
  try { const r = await fn(sinal); diz(''); return r; }
  catch (e) { diz(sinal.aborted ? 'parei.' : e.code === 'rate_limited' ? 'muitos pedidos seguidos. espera um pouquinho e tenta de novo' : e.code === 'not_granted' ? 'a central precisa da sua permissão pra usar a IA' : 'não deu certo dessa vez. tenta de novo'); console.warn(e); }
  finally { ocupado = null; }
}

/* ---------- navegação ---------- */
const I = { casa: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', estrela: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z', alvo: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8', luz: 'M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z', lapis: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', pasta: 'M3 6h6l2 3h10v10H3z', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', bar: 'M5 20v-7M10 20V5M15 20v-10M20 20v-4M3 20h18', mala: 'M3 8h18v11H3zM9 8V5h6v3M3 13h18', cor: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z', sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1' };
const V = { inicio: ['casa', 'início', 'lua', 'borboleta'], pauta: ['alvo', 'pauta', 'lua', 'creme', 'pauta *de hoje*', 'o que tá em alta no seu nicho'], banco: ['luz', 'banco de ideias', 'brilho', 'mariposa', 'banco *de ideias*', 'joga aqui do jeito que vier'], post: ['lapis', 'novo post', 'mariposa', 'borboleta', 'novo *post*', 'agente de conteúdo'], pastas: ['pasta', 'pastas', 'coracao', 'creme', 'minhas *pastas*', 'é daqui que sai a sua cara'], posts: ['cam', 'meus posts', 'estrela', 'borboleta', 'meus *posts*', 'tudo o que você já criou'], semana: ['cal', 'semana', 'sol', 'borboleta', 'sua *semana*', 'posts junto com a sua agenda'], metricas: ['bar', 'métricas', 'lua', 'creme', 'minhas *métricas*', 'instagram, números oficiais'], agentes: ['estrela', 'agentes', 'estrela', 'borboleta', 'seus *agentes*', 'um time pra cada tarefa'], projetos: ['mala', 'projetos', 'sol', 'mariposa', 'meus *projetos*', 'faculdade, conteúdo e vida'] };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`, ad = (n, c) => `<span class="ad ${c}">${ADESIVOS[n]}</span>`;
let tela = 'inicio', semana = seg(new Date()), formato = 'carrossel', pasta = 'fotos', aberto = null, aba = 'carrossel', agente = 'geral', saida = {}, periodo = '90';
function ir(v) { if (location.hash !== '#' + v) location.hash = v; else rota(); }
function rota() { const v = location.hash.slice(1); tela = V[v] ? v : 'inicio'; document.querySelectorAll('[data-v]').forEach(s => s.hidden = s.dataset.v !== tela); scrollTo(0, 0); faixa(); desenha(); if (tela === 'metricas') metricas(); if (tela === 'semana') agenda(); }
function faixa() {
  const v = V[tela], n = new Date(), H = n.getHours(), ola = H < 5 || H >= 18 ? 'boa noite' : H < 12 ? 'bom dia' : 'boa tarde';
  const t = tela === 'inicio' ? `${ola}, *${cfg().nome}*` : v[4], sub = tela === 'inicio' ? fmt(n, { weekday: 'long', day: 'numeric', month: 'long' }) : v[5];
  const ex = { pauta: `<form data-f="pauta" class="l"><input class="f" id="foco" aria-label="Foco" placeholder="foco (opcional)" style="background:var(--card)"><button class="b p">novas ideias</button></form>`, semana: `<div class="l"><button class="b i" data-a="sem" data-x="-7" aria-label="Semana anterior">‹</button><span class="b" id="semt"></span><button class="b i" data-a="sem" data-x="7" aria-label="Próxima semana">›</button><button class="b" data-a="sem" data-x="0">hoje</button></div>`, metricas: `<button class="b" data-a="met">atualizar</button>` }[tela] || '';
  $('faixa').innerHTML = `<div class="rasgo"><div><small>${h(sub)}</small><h1>${it(t)}</h1></div>${ad(v[2], 'a')}${ad(v[3], 'b2')}</div>${ex}`;
  document.querySelectorAll('#rail [data-ir]').forEach(b => b.dataset.ir === tela ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
$('rail').innerHTML = Object.entries(V).map(([k, v]) => `<button data-ir="${k}" title="${v[1]}" aria-label="${v[1]}">${ic(v[0])}</button>`).join('') + `<button class="fim" data-a="tema" title="claro ou escuro" aria-label="claro ou escuro">${ic('sol')}</button><button data-a="cara" title="cara da central" aria-label="cara da central">${ic('cor')}</button>`;
const mq = matchMedia('(prefers-color-scheme:dark)');
function tema() { const r = document.documentElement, p = ls.g('tema') || r.dataset.theme || (mq.matches ? 'dark' : 'light'); r.dataset.t = p === 'dark' ? 'noite' : 'dia'; r.style.setProperty('--c', cfg().cor); }
mq.addEventListener('change', () => tema()); new MutationObserver(() => tema()).observe(document.documentElement, { attributeFilter: ['data-theme'] });

/* ---------- conectores ---------- */
let ev = null, evErro = '', evSai = null, evDe = '', mails = [], M = { perfil: null, posts: null, erro: '' };
const dados = r => { let p = r?.payload; if (typeof p === 'string') try { p = JSON.parse(p); } catch { } return p; };
const falha = e => e?.code === 'needs_reauth' || e?.code === 'server_not_connected' ? 'reconecta nas configurações do Claude' : e?.code === 'consent_required' || e?.code === 'approval_required' ? 'falta você permitir o acesso' : 'não respondeu agora';
function agenda() {
  if (!mcp) return; const a = new Date(Math.min(seg(new Date()), semana)), de = iso(a), b = iso(mais(Math.max(seg(new Date()), semana), 7)); if (evDe === de + b) return; evDe = de + b; evSai?.();
  evSai = mcp.watchTool('Google Calendar', 'list_events', { startTime: de + 'T00:00:00', endTime: b + 'T00:00:00', orderBy: 'startTime', pageSize: 250 }, e => {
    if (e.type === 'error') { evErro = falha(e.error); if (!e.error.retryable) ev = null; }
    else { evErro = ''; ev = (dados(e.result)?.events || []).filter(x => x.status !== 'cancelled').map(x => ({ t: x.summary || 'sem título', dia: x.start.date || iso(new Date(x.start.dateTime)), ate: x.end?.date || '', i: x.start.dateTime && new Date(x.start.dateTime), f: x.end?.dateTime && new Date(x.end.dateTime) })); }
    desenha();
  }, { refetchInterval: 600000, cache: { staleTime: 300000 } });
}
const evDia = d => (ev || []).filter(e => e.i ? e.dia === d : d >= e.dia && d < (e.ate || iso(mais(doDia(e.dia), 1))));
function correio() {
  mcp?.watchTool('Gmail', 'search_threads', { query: 'is:unread in:inbox category:primary newer_than:7d', pageSize: 4, view: 'THREAD_VIEW_SUMMARY' }, e => {
    if (e.type === 'data') mails = (dados(e.result)?.threads || []).map(t => ({ s: t.messages?.[0]?.subject || 'sem assunto', de: t.messages?.[0]?.addressDisplayNames?.find(a => a.emailAddress === t.messages[0].sender)?.displayName || t.messages?.[0]?.sender || '', u: t.viewUrl })); else if (!e.error.retryable) mails = []; desenha();
  }, { cache: { staleTime: 300000 } });
}
async function windsor(input) {
  for (let i = 0; i < 8; i++) { const p = dados(await mcp.callTool('Windsor.ai', 'get_data', input, { cache: { staleTime: i ? 0 : 3600000 } })); if (Array.isArray(p?.data)) return p.data; if (p?.status !== 'pending') throw p; await new Promise(r => setTimeout(r, 6000)); }
  throw { code: 'pending' };
}
let buscando = false;
async function metricas(forca) {
  if (!mcp || buscando || (M.posts && !forca)) return; buscando = true; M.erro = ''; desenha();
  try {
    if (forca) try { await mcp.invalidate?.('Windsor.ai', 'get_data'); } catch { };
    const [u, p] = await Promise.all([windsor({ connector: 'instagram', fields: ['username', 'followers_count', 'media_count'], date_preset: 'last_7dT' }), windsor({ connector: 'instagram', fields: ['timestamp', 'media_id', 'media_caption', 'media_type', 'media_permalink', 'media_views', 'media_reach', 'media_like_count', 'media_comments_count', 'media_saved', 'media_shares'], date_preset: 'last_yearT' })]);
    M = { perfil: u[0] || null, posts: p.filter(x => x.media_id).map(x => ({ d: new Date(x.timestamp.replace('+0000', 'Z')), t: x.media_caption || 'sem legenda', u: x.media_permalink, tipo: x.media_type, v: +x.media_views || 0, al: +x.media_reach || 0, c: +x.media_like_count || 0, co: +x.media_comments_count || 0, s: +x.media_saved || 0, e: +x.media_shares || 0 })), erro: '', em: new Date() };
  } catch (e) { M.erro = e?.code === 'pending' ? 'o instagram está demorando. toca em atualizar daqui a pouco' : falha(e); console.warn(e); }
  buscando = false; if (tela === 'inicio' || tela === 'metricas') faixa(); desenha();
}

/* ---------- desenho das telas ---------- */
const nada = (a, b = '') => `<p><i style="font-size:21px">${a}</i></p><p class="m">${b}</p>`;
const naFila = () => lista('post').filter(p => p.slides && p.status !== 'postado');
const abertas = () => lista('tarefa').filter(t => !t.feito).sort((a, b) => (a.dia || '9').localeCompare(b.dia || '9'));
const quando = d => { const n = Math.round((doDia(d) - doDia(iso(new Date()))) / 864e5); return n < 0 ? `atrasada ${-n} dia${n < -1 ? 's' : ''}` : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : fmt(doDia(d), { day: 'numeric', month: 'short' }); };
const DES = {
  inicio() {
    const hoje = iso(new Date()), T = abertas(), F = naFila(), E = evDia(hoje), ag = new Date(), falta = E.filter(e => e.i && e.f > ag), urg = T.filter(t => t.dia && t.dia <= hoje);
    const pl = (n, a, b) => n === 1 ? '1 ' + a : n + ' ' + b, fr = [];
    if (ev) fr.push(falta.length ? `ainda tem ${pl(falta.length, 'compromisso', 'compromissos')} hoje: ${falta[0].t} às ${fmt(falta[0].i, { hour: '2-digit', minute: '2-digit' })}.` : E.length ? 'os compromissos de hoje já passaram.' : 'hoje não tem nada na agenda.');
    fr.push(urg.length ? `${pl(urg.length, 'tarefa vence', 'tarefas vencem')} até hoje.` : T.length ? `${pl(T.length, 'item em aberto', 'itens em aberto')}, nada pra hoje.` : 'nenhuma tarefa pendente.', F.length ? `${pl(F.length, 'post', 'posts')} na fila, começando por ${F.at(-1).titulo}.` : 'a fila de posts está vazia.');
    $('resumo').textContent = fr.join(' ');
    $('precisa').innerHTML = [...urg.slice(0, 3).map(t => `<div class="item"><div><b>${h(t.txt)}</b><span class="m">${quando(t.dia)}</span></div><button class="b p" data-a="feito" data-x="${t.id}">feito</button></div>`), ...mails.slice(0, Math.max(2, 4 - urg.length)).map(m => `<div class="item"><div><b>${h(m.s)}</b><span class="m">${h(m.de)}</span></div>${url(m.u) ? `<a class="b p" href="${h(m.u)}" target="_blank" rel="noopener">abrir</a>` : ''}</div>`)].join('') || nada('tudo em dia.', 'tarefas pra hoje e e-mails não lidos aparecem aqui.');
    $('n1').textContent = p2(T.length); $('n1t').textContent = pl(lista('projeto').length, 'projeto', 'projetos'); $('n2').textContent = p2(F.length); $('n2t').textContent = F.length ? 'próximo: ' + F.at(-1).titulo.slice(0, 24) : 'fila vazia';
    $('agm').textContent = ev ? (E.length ? E.length + ' hoje' : 'dia livre') : evErro || (mcp ? 'lendo o google agenda...' : 'abre no Claude pra ver sua agenda');
    const pc = d => Math.max(0, Math.min(100, (d.getHours() + d.getMinutes() / 60 - 8) / 14 * 100));
    $('linha').innerHTML = [8, 10, 12, 14, 16, 18, 20].map((x, i) => `<span style="left:${i * 100 / 7 + 1}%">${x}h</span>`).join('') + E.filter(e => e.i && e.f).slice(0, 8).map((e, i) => { const a = Math.min(pc(e.i), 88), b = iso(e.f) === hoje ? pc(e.f) : 100; return `<div title="${h(e.t)}" style="left:${a}%;width:${Math.max(12, b - a)}%;top:${6 + i % 4 * 28}px">${h(e.t)}</div>`; }).join('') + (ag.getHours() >= 8 && ag.getHours() < 22 ? `<u style="left:${pc(ag)}%"></u>` : '');
    $('hproj').innerHTML = lista('projeto').slice(0, 4).map(p => { const t = lista('tarefa').filter(x => x.proj === p.id); return `<div class="item"><div><b>${h(p.nome)}</b><span class="m">${h(p.desc)}</span></div><span class="tag">${t.filter(x => x.feito).length}/${t.length}</span></div>`; }).join('') || nada('nenhum projeto ainda.', 'cria um pra faculdade, outro pro conteúdo...');
    $('hradar').innerHTML = (D.radar?.manchetes || []).slice(0, 3).map((m, i) => `<div class="item"><div><b>${h(m.titulo)}</b><span class="m">${h(m.fonte)}</span></div><button class="b r" data-a="vira" data-x="${i}">vira post</button></div>`).join('') || nada('o radar está quieto.', 'pede novas ideias na pauta e as notícias do seu nicho aparecem aqui.');
    $('hag').innerHTML = Object.entries(AG).map(([k, a]) => `<button class="b r" data-a="agente" data-x="${k}">${a.n}</button>`).join('');
    const c = D.clima; $('clima').innerHTML = `${ad('sol', '')}<span>${h(cfg().cidade || 'sua cidade')}</span>${c ? `<b>${h(c.graus)}°</b><span>${h(c.ceu)} · ↑${h(c.max)}° ↓${h(c.min)}°</span><span style="font-size:13px">visto ${fmt(c.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>` : '<b style="font-size:24px">como tá o céu?</b>'}<button class="b" data-a="clima">${cfg().cidade ? 'ver o tempo' : 'escolher cidade'}</button>`;
    $('ver').innerHTML = lista('ver').map(v => `<div class="item"><div><a href="${h(url(v.u))}" target="_blank" rel="noopener"><b>${h(v.t)}</b></a></div><button class="b i" data-a="apagar" data-x="${v.id}" aria-label="Tirar da lista">✕</button></div>`).join('');
  },
  pauta() {
    const r = D.radar || {}, vz = nada('peça as ideias de hoje.', 'eu pesquiso o que tá em alta no seu nicho e trago ideias já com capa.');
    $('fita').innerHTML = (r.manchetes || []).map(m => url(m.url) ? `<a href="${h(m.url)}" target="_blank" rel="noopener">${h(m.titulo)}<span>${h(m.fonte)}</span></a>` : `<a>${h(m.titulo)}<span>${h(m.fonte)}</span></a>`).join('') || '<span class="m">as manchetes do seu nicho aparecem aqui</span>';
    $('radm').textContent = r.at ? `pesquisado ${fmt(r.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${r.semBusca ? ', sem busca na internet' : ''}` : '';
    $('trends').innerHTML = (r.trends || []).map((t, i) => `<div><span class="tag">${h(t.rede)}</span><span class="it">${h(t.titulo)}</span>${h(t.porque)}<p style="margin:8px 0"><b>pra você:</b> ${h(t.como)}</p><button class="b" data-a="trend" data-x="${i}">fazer post</button></div>`).join('') || `<div>${vz}</div>`;
    const ids = (r.ideias || []).map((x, i) => ({ ...x, i })).filter(x => x.formato === formato);
    $('ideias').innerHTML = ids.map(x => `<article><canvas class="capa" width="432" height="540" data-capa="${x.i}" role="img" aria-label="${h(x.capa)}"></canvas><blockquote>“${h(x.gancho)}”</blockquote><p>${h(x.resumo)} ${url(x.url) ? `<a href="${h(x.url)}" target="_blank" rel="noopener">${h(x.fonte || 'fonte')}</a>` : ''}</p><div class="l"><button class="b p" data-a="aprovar" data-x="${x.i}">aprovar</button><button class="b" data-a="fazer" data-x="${x.i}">criar já</button><button class="b i" data-a="descartar" data-x="${x.i}" aria-label="Descartar">✕</button></div></article>`).join('') || nada(r.at ? 'acabaram as ideias desse formato.' : 'nenhuma ideia ainda.', 'toca em novas ideias, lá em cima.');
    const f = lista('foto').filter(x => x.pasta === 'fotos');
    $('ideias').querySelectorAll('canvas').forEach((c, n) => { const x = r.ideias[c.dataset.capa]; pintar(c, montar({ titulo: x.capa, texto: '' }, 0, 9, { foto: f.length ? f[n % f.length].aid : '', arroba: cfg().arroba, cor: cfg().cor, semente: +c.dataset.capa }), cfg().cor); });
    $('minhas').innerHTML = guardadas('ideia') || nada('nada guardado ainda.', 'aprova uma ideia e ela fica aqui até você querer criar o post.');
  },
  banco() { $('anotadas').innerHTML = guardadas('nota') || nada('nada anotado ainda.', 'suas ideias ficam listadas aqui.'); },
  post() {
    const p = D[aberto]; $('conv').innerHTML = (p?.chat || [{ q: 'ia', t: 'me manda uma ideia, um link ou uma notícia. eu escrevo o roteiro, monto o carrossel e faço a legenda.' }]).map(m => `<p class="${m.q === 'eu' ? 'eu' : ''}">${h(m.t)}</p>`).join(''); $('conv').scrollTop = 1e6;
    if (!p?.slides) { $('mesa').innerHTML = `<div class="vazio"><span class="it">manda uma ideia, um link ou uma notícia. eu escrevo o roteiro, monto o carrossel e faço a legenda.</span><p class="m">depois você edita cada slide, troca foto, letra e adesivo, e salva em PNG.</p></div>`; return; }
    const b = (k, t) => `<button class="b" data-a="aba" data-x="${k}" aria-pressed="${aba === k}">${t}</button>`;
    $('mesa').innerHTML = `<header class="l" style="margin-bottom:14px"><h2 style="flex:1 1 180px">${h(p.titulo)}</h2>${down ? '<button class="b p" data-a="pngs">salvar PNGs</button>' : ''}</header><div class="l" style="margin-bottom:14px">${b('roteiro', 'roteiro')}${b('carrossel', p.formato === 'reel' ? 'capa' : 'carrossel')}${b('legenda', 'legenda')}</div>` + (aba === 'roteiro' ? `<pre>${h(p.roteiro)}</pre>` : aba === 'legenda' ? `<h2>instagram</h2><pre>${h(p.legendaIg)}\n\n${h(p.hashtags)}</pre><div class="l"><button class="b" data-a="copiar" data-x="legendaIg">copiar a do instagram</button></div><h2 style="margin-top:20px">tiktok</h2><pre>${h(p.legendaTk)}</pre><div class="l"><button class="b" data-a="copiar" data-x="legendaTk">copiar a do tiktok</button></div>` : `<div class="sls">${p.slides.map((_, i) => `<button data-a="editar" data-x="${i}"><canvas width="432" height="540"></canvas><span class="m">${i + 1} · toca pra editar</span></button>`).join('')}</div>`);
    if (aba === 'carrossel') $('mesa').querySelectorAll('canvas').forEach((c, i) => pintar(c, p.slides[i], cfg().cor));
  },
  pastas() { const F = lista('foto').filter(f => f.pasta === pasta); $('fts').innerHTML = F.map(f => `<figure><img src="/_blob/${h(f.aid)}" alt="" loading="lazy"><button class="b i" data-a="apfoto" data-x="${f.id}" aria-label="Apagar foto">✕</button></figure>`).join('') || nada('pasta vazia.', ''); $('solta').hidden = !assets; },
  posts() {
    const P = lista('post').filter(p => p.slides);
    $('lposts').innerHTML = P.map(p => `<article><button class="capa" style="border:0;padding:0" data-a="abrir" data-x="${p.id}" aria-label="Abrir ${h(p.titulo)}"><canvas width="432" height="540" style="width:100%;display:block"></canvas></button><p style="margin-top:10px"><b>${h(p.titulo)}</b></p><p class="m">${p.status === 'postado' ? 'postado' : p.dia ? 'marcado pra ' + quando(p.dia) : 'pronto, sem dia'}</p><div class="l"><button class="b" data-a="postei" data-x="${p.id}">${p.status === 'postado' ? 'voltar pra fila' : 'já postei'}</button><button class="b i" data-a="apagar" data-x="${p.id}" aria-label="Apagar post">✕</button></div></article>`).join('') || nada('nenhum post ainda.', 'cria o primeiro na tela novo post.');
    $('lposts').querySelectorAll('canvas').forEach((c, i) => pintar(c, P[i].slides[0], cfg().cor));
  },
  semana() {
    const hoje = iso(new Date()), dias = [0, 1, 2, 3, 4, 5, 6].map(i => mais(semana, i)), itens = [...naFila(), ...lista('ideia'), ...lista('nota')], nome = x => x.titulo || (x.capa || x.txt || '').replace(/\*/g, '');
    if ($('semt')) $('semt').textContent = `${dias[0].getDate()} a ${fmt(dias[6], { day: 'numeric', month: 'short' })}`;
    const op = x => `<select class="f" data-dia="${x.id}" aria-label="Dia de ${h(nome(x))}" style="flex:none;width:110px"><option value="">sem dia</option>${dias.map(d => `<option value="${iso(d)}">${fmt(d, { weekday: 'short', day: 'numeric' })}</option>`).join('')}</select>`;
    $('sem').innerHTML = dias.map(d => { const k = iso(d); return `<div class="dia ${k === hoje ? 'h' : k < hoje ? 'o' : ''}" data-solta="${k}"><h3>${fmt(d, { weekday: 'short' }).replace('.', '')}<i>${d.getDate()}</i></h3>${evDia(k).map(e => `<div class="ev">${e.i ? fmt(e.i, { hour: '2-digit', minute: '2-digit' }) + ' ' : ''}${h(e.t)}</div>`).join('')}${lista('tarefa').filter(t => t.dia === k && !t.feito).map(t => `<div class="ev">✓ ${h(t.txt)}</div>`).join('')}${[...lista('post').filter(p => p.slides), ...lista('ideia'), ...lista('nota')].filter(x => x.dia === k).map(x => `<div class="ev po" draggable="true" data-arr="${x.id}">${h(nome(x))}<button class="b" style="min-height:32px;padding:2px 10px;margin-top:5px;font-size:13px" data-a="tiradia" data-x="${x.id}">tirar</button></div>`).join('')}</div>`; }).join('');
    $('enc').innerHTML = itens.filter(x => !x.dia).map(x => `<div class="item" draggable="true" data-arr="${x.id}"><div><b>${h(nome(x))}</b><span class="m">${x.kind === 'post' ? 'post pronto' : 'ideia'}</span></div>${op(x)}</div>`).join('') || nada('nenhuma ideia esperando.', 'aprova umas na pauta e elas aparecem aqui.');
    $('fech').innerHTML = D.fecho ? `<p class="m" style="margin-bottom:8px">feito ${fmt(D.fecho.at, { day: 'numeric', month: 'short' })}</p><p style="white-space:pre-wrap">${h(D.fecho.t)}</p>` : nada('como foi a semana?', 'eu junto o que você fez, seus números e a agenda, e sugiro a próxima.') + (evErro ? `<p class="m">google agenda: ${evErro}</p>` : '');
  },
  metricas() {
    const el = $('met'); if (!M.posts) { el.innerHTML = `<div class="card">${M.erro ? nada('não consegui ler o instagram.', M.erro) : nada(mcp ? 'buscando seus números no instagram...' : 'abre a central no Claude.', mcp ? 'pode levar um minutinho.' : 'os números vêm do seu instagram conectado.')}</div>`; return; }
    const lim = periodo === '365' ? 0 : mais(new Date(), -periodo), P = M.posts.filter(p => p.d >= lim), so = k => P.reduce((a, p) => a + p[k], 0), top = [...P].sort((a, b) => b.v - a.v), cur = (t, n = 70) => t.split('\n')[0].slice(0, n) + (t.split('\n')[0].length > n ? '...' : '');
    const mx = k => [...P].sort((a, b) => b[k] - a[k])[0], cards = P.length ? [['o que mais foi visto', mx('v'), 'v', 'visualizações', 'faz a parte 2'], ['o que mais gerou conversa', mx('co'), 'co', 'comentários', 'responde quem comentou'], ['o que mais salvaram', mx('s'), 's', 'salvamentos', 'vira um passo a passo']].filter(c => c[1][c[2]] > 0) : [];
    const sem = [1, 2, 3, 4, 5, 6, 0].map(d => { const x = P.filter(p => p.d.getDay() === d); return { d: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d], n: x.length, m: x.length ? x.reduce((a, p) => a + p.v, 0) / x.length : 0 }; }), mm = Math.max(1, ...sem.map(x => x.m)), tp = [['REELS', 'reels'], ['CAROUSEL_ALBUM', 'carrossel'], ['IMAGE', 'foto'], ['VIDEO', 'vídeo']].map(([k, n]) => { const x = P.filter(p => p.tipo.startsWith(k.slice(0, 4))); return { n, q: x.length, m: x.length ? x.reduce((a, p) => a + p.v, 0) / x.length : 0 }; }).filter(x => x.q), tm = Math.max(1, ...tp.map(x => x.m));
    el.innerHTML = `<div class="l" style="margin-bottom:14px">${[['30', '30 dias'], ['90', '90 dias'], ['365', '1 ano']].map(([k, t]) => `<button class="b" data-a="per" data-x="${k}" aria-pressed="${periodo === k}">${t}</button>`).join('')}<span class="m">${M.erro ? h(M.erro) : 'lido às ' + fmt(M.em, { hour: '2-digit', minute: '2-digit' })}</span></div>
    <div class="card big" style="margin-bottom:14px"><div><strong>${num(M.perfil?.followers_count)}</strong><h2>pessoas te seguindo <i>no instagram</i></h2><div class="ns">${[[so('v'), 'visualizações'], [so('c'), 'curtidas'], [so('co'), 'comentários'], [P.length, 'posts no período']].map(([a, b]) => `<div><b>${num(a)}</b><span class="m">${b}</span></div>`).join('')}</div></div>${top.length ? `<div class="pol">${top.slice(0, 3).map(p => `<a ${url(p.u) ? `href="${h(p.u)}" target="_blank" rel="noopener"` : ''}><div>${h(cur(p.t, 95))}</div><b>${num(p.v)}</b> visualizações</a>`).join('')}</div>` : `<div>${nada('nenhum post nesse período.', 'escolhe 90 dias ou 1 ano pra ver os mais antigos.')}</div>`}</div>
    ${P.length ? `<div class="fx"><b>${num(so('al'))}</b> <i>contas alcançadas, somando os posts</i><b>${num(so('s'))}</b> <i>salvamentos</i><b>${num(so('e'))}</b> <i>compartilhamentos</i></div>
    <div class="card" style="margin-bottom:14px"><header><h2>cada número vira <i>um post novo</i></h2></header><div class="g h3c" style="margin:0">${cards.map(([a, p, k, n, f]) => `<div class="item" style="display:block;padding:16px;margin:0"><span class="m">${a}</span><b style="font-size:30px;letter-spacing:-.04em">${num(p[k])} ${n}</b><p style="margin:6px 0 12px">“${h(cur(p.t))}”</p><button class="b p" data-a="numpost" data-x="${h(f)}: ${h(p.t.slice(0, 500))}">${f}</button></div>`).join('')}</div></div>
    <div class="g h1"><div class="card"><header><h2>em que dia seus posts <i>rendem mais</i></h2></header>${sem.map(x => `<div class="bar"><span>${x.d}</span><s style="width:${x.m / mm * 100}%"></s><span>${x.n ? num(x.m) : '–'}</span></div>`).join('')}<p class="m">média de visualizações por post, pelo dia em que saiu (${P.length} ${P.length === 1 ? 'post, ainda é pouco pra tirar conclusão' : 'posts'}).</p></div><div class="card"><header><h2>qual formato <i>funciona</i></h2></header>${tp.map(x => `<div class="bar t" style="grid-template-columns:76px 1fr 66px"><span>${x.n}</span><s style="width:${x.m / tm * 100}%"></s><span>${num(x.m)}</span></div>`).join('')}<p class="m">média de visualizações por post.</p></div></div>` : ''}`;
  },
  agentes() {
    const ks = Object.keys(AG), raio = [[41, 40], [28, 25]];
    $('orb').innerHTML = `<svg class="o" viewBox="0 0 100 100" preserveAspectRatio="none">${raio.map(([a, b]) => `<ellipse cx="50" cy="50" rx="${a}" ry="${b}" vector-effect="non-scaling-stroke"/>`).join('')}</svg><div class="sol">${ADESIVOS.sol}</div>` + ks.map((k, i) => { const [rx, ry] = raio[i % 2], g = i / ks.length * 2 * Math.PI + .5; return `<button data-a="agente" data-x="${k}" aria-pressed="${agente === k}" style="left:${50 + rx * Math.cos(g)}%;top:${50 + ry * Math.sin(g)}%"><span style="background:${AG[k].c}">${AG[k].n[0]}</span>${AG[k].n}</button>`; }).join('');
    const a = AG[agente], R = (D.rodadas?.l || []).filter(r => r.k === agente); $('aginfo').innerHTML = `<h2 style="font-size:26px">${a.n}</h2><p style="margin:6px 0 14px">${a.d}</p>`; $('ag-txt').placeholder = a.p;
    $('agsai').innerHTML = (saida[agente] ? `<pre>${h(saida[agente])}</pre><div class="l" style="margin-bottom:16px"><button class="b" data-a="copsai">copiar</button><button class="b" data-a="saipost">vira post</button></div>` : '') + (R.length ? `<h2 style="margin-bottom:8px">últimas rodadas</h2>` + R.slice(0, 6).map(r => `<div class="item"><div>${h(r.t)}<span class="m" style="display:block">${fmt(r.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div><button class="b r" data-a="rever" data-x="${r.at}">ver</button></div>`).join('') : '');
  },
  projetos() {
    const P = lista('projeto'), T = [...abertas(), ...lista('tarefa').filter(t => t.feito).slice(0, 15)], s = $('tar-proj').value;
    $('tar-proj').innerHTML = '<option value="">sem projeto</option>' + P.map(p => `<option value="${p.id}">${h(p.nome)}</option>`).join(''); $('tar-proj').value = D[s] ? s : '';
    $('tars').innerHTML = T.map(t => `<div class="item" ${t.feito ? 'style="opacity:.6"' : ''}><button class="b i" data-a="feito" data-x="${t.id}" aria-label="${t.feito ? 'Reabrir' : 'Concluir'}">${t.feito ? '✓' : ''}</button><div><b ${t.feito ? 'style="text-decoration:line-through"' : ''}>${h(t.txt)}</b><span class="m">${[D[t.proj]?.nome, t.dia && (t.feito ? '' : quando(t.dia))].filter(Boolean).map(h).join(' · ')}</span></div><button class="b i" data-a="apagar" data-x="${t.id}" aria-label="Apagar">✕</button></div>`).join('') || nada('nada pendente.', 'anota a primeira tarefa aqui em cima.');
    $('pros').innerHTML = P.map(p => { const t = lista('tarefa').filter(x => x.proj === p.id); return `<div class="item"><div><b>${h(p.nome)}</b><span class="m">${h(p.desc)}</span></div><span class="tag">${t.filter(x => x.feito).length}/${t.length}</span><button class="b i" data-a="apagar" data-x="${p.id}" aria-label="Apagar projeto">✕</button></div>`; }).join('') || nada('nenhum projeto ainda.');
  },
};
const guardadas = k => lista(k).map(x => `<div class="item" style="background:var(--card);flex-wrap:wrap"><div style="flex-basis:100%"><b>${h((x.capa || x.txt).replace(/\*/g, ''))}</b><span class="m">${h(x.gancho || '')}</span></div><button class="b p" data-a="criar" data-x="${x.id}">criar post</button><button class="b i" data-a="apagar" data-x="${x.id}" aria-label="Apagar">✕</button></div>`).join('');
const AG = {
  geral: { n: 'geral', c: '#4d9be0', d: 'responde qualquer coisa e ajuda a decidir.', p: 'o que você precisa?', s: 'Ajude de forma prática e curta.' },
  roteiro: { n: 'roteirista', c: '#e0709f', d: 'escreve roteiro de reel com gancho, cenas e fala.', p: 'tema do vídeo e duração', s: 'Escreva um roteiro de vídeo curto: gancho nos 3 primeiros segundos, cenas numeradas com fala e texto na tela, e fechamento.' },
  legenda: { n: 'legendas', c: '#8c68e6', d: 'faz legenda e hashtags no seu jeito.', p: 'cola aqui o tema ou o roteiro', s: 'Escreva 2 opções de legenda e até 6 hashtags relevantes.' },
  revisao: { n: 'revisora', c: '#e0709f', d: 'corrige o texto sem tirar a sua voz.', p: 'cola o texto pra revisar', s: 'Revise o texto mantendo a voz. Entregue a versão corrigida e, depois, uma lista curta do que mudou.' },
  estudos: { n: 'estudos', c: '#4d9be0', d: 'explica a matéria, resume e faz perguntas pra treinar.', p: 'matéria, texto da aula ou dúvida', s: 'Aja como monitora da faculdade: explique com clareza e exemplo, resuma, e feche com 3 perguntas de treino com gabarito. Diga quando algo precisa ser conferido na bibliografia.' },
  semana: { n: 'planejar', c: '#8c68e6', d: 'olha sua agenda e encaixa conteúdo e estudo.', p: 'o que precisa caber na semana?', s: 'Monte um plano realista usando os horários livres da agenda informada. Não marque nada por cima de compromissos.', ctx: 1 },
  numeros: { n: 'métricas', c: '#dba02a', d: 'lê seus números e diz o que repetir.', p: 'o que você quer entender?', s: 'Analise só os números informados. Se a amostra for pequena, diga isso. Termine com 3 próximos passos.', ctx: 2 },
  critica: { n: 'crítica', c: '#dba02a', d: 'aponta o que está fraco antes de você postar.', p: 'cola o roteiro ou a ideia', s: 'Seja honesta e gentil: diga o que está fraco no gancho, na clareza e no ritmo, e reescreva o ponto mais fraco.' },
};
const ctxAgenda = () => 'Agenda: ' + ((ev || []).map(e => `${e.dia} ${e.i ? fmt(e.i, { hour: '2-digit', minute: '2-digit' }) + (e.f ? '-' + fmt(e.f, { hour: '2-digit', minute: '2-digit' }) : '') : 'dia todo'} ${e.t}`).join('; ').slice(0, 5000) || 'não disponível') + '\nTarefas: ' + (abertas().map(t => t.txt + (t.dia ? ` (até ${t.dia})` : '')).join('; ') || 'nenhuma');
const ctxNum = () => M.posts ? `Instagram: ${M.perfil?.followers_count} seguidores. Posts do último ano: ` + JSON.stringify(M.posts.slice(0, 40).map(p => ({ dia: iso(p.d), tipo: p.tipo, legenda: p.t.slice(0, 120), views: p.v, alcance: p.al, curtidas: p.c, comentarios: p.co, salvos: p.s, envios: p.e }))) : 'Números do Instagram: não disponíveis';
let espera; function desenha() { clearTimeout(espera); espera = setTimeout(() => { tema(); DES[tela](); }, 15); }

/* ---------- ações ---------- */
async function novasIdeias(foco) {
  if (!cfg().nicho) { diz('me conta seu nicho primeiro'); return cara(); }
  const r = await ia('pesquisando o que tá em alta... pode levar um minutinho', async signal => ({ v: await sample.json(`${quem()}\n${busca ? 'Pesquise na internet notícias recentes do nicho e formatos em alta no TikTok e no Instagram no Brasil.' : 'Você está sem internet: deixe "manchetes" vazia, e em "trends" sugira formatos que costumam funcionar, sem dizer que estão em alta agora.'}${foco ? ' Foco: ' + foco : ''}\nResponda só com JSON: {"manchetes":[{"titulo","fonte","url"}] (até 6, reais, com url https da fonte), "trends":[{"rede":"tiktok|instagram|brasil","titulo","porque","como"}] (4; "como" adapta ao nicho), "ideias":[{"formato":"carrossel|reel","capa","gancho","resumo","fonte","url"}] (6 carrosséis e 3 reels)}. "capa": até 9 palavras, com uma palavra ou expressão entre *asteriscos*. "gancho": uma frase. "resumo": até 25 palavras. Sem fonte real, deixe fonte e url vazias.`, { signal, ...(busca ? { webSearch: true } : {}) }) }));
  if (!r) return; const v = r.v || {}, arr = x => Array.isArray(x) ? x : [];
  salvar('radar', { kind: 'radar', at: Date.now(), semBusca: !busca, manchetes: arr(v.manchetes).slice(0, 8), trends: arr(v.trends).slice(0, 6), ideias: arr(v.ideias).filter(x => x?.capa).slice(0, 14) });
}
async function escrever(txt, novo, formatoP) {
  if (!pronto) return diz('ainda abrindo seus dados'); if (!sample || ocupado) return ia('', () => 0);
  if (novo || !D[aberto]) { aberto = 'post-' + uid(); D[aberto] = { kind: 'post', at: Date.now(), status: 'pronto', titulo: 'novo post', chat: [], formato: formatoP || 'carrossel' }; }
  const id = aberto, P = JSON.parse(JSON.stringify(D[id])), n = +$('post-n').value; P.chat.push({ q: 'eu', t: txt }); D[id] = P; ir('post'); desenha();
  const atual = P.slides ? `Post atual: ${JSON.stringify({ titulo: P.titulo, roteiro: P.roteiro, slides: P.textos, legenda_instagram: P.legendaIg, legenda_tiktok: P.legendaTk, hashtags: P.hashtags })}\nAplique o ajuste pedido e mantenha o resto igual.` : '';
  const r = await ia(P.slides ? 'ajustando o post...' : 'escrevendo o roteiro e montando os slides...', async signal => sample.json(`${quem()}\nFaça um ${P.formato === 'reel' ? 'reel (um único slide, que é a capa)' : `carrossel de ${P.slides ? P.slides.length + ' slides (mude a quantidade só se pedirem)' : n + ' slides'}`}.\n${atual}\nPedido: ${txt}\nResponda só com JSON: {"resposta": recado curto e simpático sobre o que fez e o que ela deve conferir, "titulo": até 5 palavras, "roteiro": texto completo ${P.formato === 'reel' ? 'com cenas, fala e texto na tela' : 'slide a slide'}, "slides":[{"titulo": até 10 palavras com uma expressão entre *asteriscos*, "texto": até 35 palavras, vazio na capa se não precisar}], "legenda_instagram","legenda_tiktok","hashtags"}. O primeiro slide é a capa com gancho; o último fecha com um convite. Se citar um link que você não consegue abrir, avise em "resposta".`, { signal, ...(busca && /https?:\/\/|not[ií]cia|pesquis/i.test(txt) ? { webSearch: true } : {}) }));
  if (!r?.slides?.length) { P.chat.push({ q: 'ia', t: 'não consegui terminar esse. manda de novo?' }); D[id] = P; if (P.slides) salvar(id, P); else desenha(); return; }
  const F = $('post-fotos').value === 'sim' ? lista('foto').filter(f => f.pasta === 'fotos') : [], sm = Math.floor(Math.random() * 8), velho = P.textos;
  const textos = r.slides.slice(0, 10).map(s => ({ titulo: String(s.titulo || ''), texto: String(s.texto || '') }));
  // mantém a arte que ela já editou quando o texto daquele slide não mudou
  P.slides = textos.map((s, i) => velho && velho.length === textos.length && JSON.stringify(velho[i]) === JSON.stringify(s) ? P.slides[i] : montar(s, i, textos.length, { foto: F.length && i % 2 === 0 ? F[(i / 2 + sm) % F.length].aid : '', arroba: cfg().arroba, cor: cfg().cor, semente: sm }));
  P.textos = textos; P.titulo = String(r.titulo || 'novo post').slice(0, 80); P.roteiro = String(r.roteiro || ''); P.legendaIg = String(r.legenda_instagram || ''); P.legendaTk = String(r.legenda_tiktok || ''); P.hashtags = Array.isArray(r.hashtags) ? r.hashtags.join(' ') : String(r.hashtags || '');
  P.chat.push({ q: 'ia', t: String(r.resposta || 'prontinho!') }); P.chat = P.chat.slice(-40); aba = P.formato === 'reel' ? 'roteiro' : 'carrossel'; await salvar(id, P);
}
async function copiar(t) { try { await navigator.clipboard.writeText(t); diz('copiado'); } catch { diz('não consegui copiar. seleciona o texto e copia na mão'); } }
const jan = html => { const d = $('dlg'); d.innerHTML = html; if (!d.open) d.showModal(); return d; };
function certeza(t, fn) { jan(`<h2 style="margin-bottom:16px;font-size:22px">${h(t)}</h2><div class="l"><button class="b p" id="sim">apagar</button><button class="b" data-a="fecha">deixa</button></div>`); $('sim').onclick = () => { $('dlg').close(); fn(); }; }
const CORES = ['#d6568c', '#d9404a', '#ef7f2d', '#d9a21b', '#3f9d5d', '#2a9d9a', '#3b7ddd', '#5a5bd6', '#9159d9', '#8a5a44', '#3b3540'];
function cara() {
  const c = cfg(); let cor = c.cor; const d = jan(`<h2 style="font-size:28px;margin-bottom:14px">cara da <i>central</i></h2><div class="sw">${CORES.map(x => `<button data-c="${x}" style="background:${x}" aria-label="Cor ${x}" aria-pressed="${x === cor}"></button>`).join('')}</div><div class="g h1" style="gap:0 14px;margin:0"><label>como te chamo<input class="f" name="nome" value="${h(c.nome)}"></label><label>seu @<input class="f" name="arroba" value="${h(c.arroba)}"></label><label>seu nicho<input class="f" name="nicho" value="${h(c.nicho)}" placeholder="sobre o que você posta"></label><label>cidade<input class="f" name="cidade" value="${h(c.cidade)}" placeholder="pra previsão do tempo"></label></div><label>seu jeito de escrever<textarea class="f" name="tom" rows="3" placeholder="ex.: minúsculas, próxima, sem palavra difícil">${h(c.tom)}</textarea></label><div class="l"><button class="b p" id="cok">salvar</button><button class="b" data-a="fecha">cancelar</button></div>`);
  d.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cor = b.dataset.c; d.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', x === b)); document.documentElement.style.setProperty('--c', cor); });
  $('cok').onclick = async () => { const o = { ...D.cfg, kind: 'cfg', cor }; d.querySelectorAll('[name]').forEach(e => o[e.name] = e.value.trim().replace(e.name === 'arroba' ? /^@/ : /^$/, '')); if (o.cidade !== c.cidade && D.clima) apagar('clima'); await salvar('cfg', o); d.close(); faixa(); };
}
function editar(i) {
  const id = aberto, S = JSON.parse(JSON.stringify(D[id].slides[i])), F = lista('foto'); let s = S.els.findIndex(e => e.t === 'texto' && e.fonte === 'forte');
  const d = jan(`<div class="ed"><canvas width="1080" height="1350" aria-label="Slide ${i + 1}"></canvas><div><div class="l" style="margin-bottom:14px"><h2 style="flex:1;font-size:24px">slide <i>${i + 1}</i></h2><button class="b" data-a="fecha">cancelar</button><button class="b p" id="eok">salvar</button></div><div id="ep"></div></div></div>`), cv = d.querySelector('canvas');
  let pint = false, dnv = false; const pin = async () => { if (pint) { dnv = true; return; } pint = true; do { dnv = false; await pintar(cv, S, cfg().cor, s); } while (dnv); pint = false; };
  const bt = (g, v, t, on) => `<button class="b" data-g="${g}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
  const painel = () => {
    const e = S.els[s]; $('ep').innerHTML = (e?.t === 'texto' ? `<label>texto<textarea class="f" data-k="txt" rows="3">${h(e.txt)}</textarea></label><p class="m" style="margin:-6px 0 10px">palavra entre *asteriscos* sai na letra itálica</p><label>tamanho<input type="range" data-k="tam" min="24" max="230" value="${e.tam}"></label><label>largura<input type="range" data-k="w" min="200" max="1000" value="${e.w}"></label><div class="l" style="margin-bottom:10px">${bt('fonte', 'forte', 'forte', e.fonte === 'forte')}${bt('fonte', 'simples', 'simples', e.fonte === 'simples')}${bt('fonte', 'italica', 'itálica', e.fonte === 'italica')}</div><div class="l" style="margin-bottom:10px">${bt('al', 'esq', 'esquerda', e.al !== 'centro')}${bt('al', 'centro', 'centro', e.al === 'centro')}${bt('papel', '1', 'papel atrás', !!e.papel)}</div><div class="sw">${['#fffaf0', '#2b1420', ...CORES.slice(0, 9)].map(c => `<button data-g="cor" data-v="${c}" style="background:${c}" aria-label="Cor ${c}" aria-pressed="${e.cor === c}"></button>`).join('')}</div>` : e ? `<label>tamanho do adesivo<input type="range" data-k="tam" min="50" max="700" value="${e.tam}"></label>` : '<p class="m" style="margin-bottom:12px">toca num texto ou adesivo pra mexer nele, e arrasta pra mudar de lugar.</p>')
      + `<div class="l" style="margin-bottom:16px">${e ? '<button class="b" data-g="tira">tirar esse</button>' : ''}<button class="b" data-g="mais">mais um texto</button></div><b>adesivos</b><div class="sw">${Object.keys(ADESIVOS).map(n => `<button class="q" data-g="ades" data-v="${n}" aria-label="${n}">${ADESIVOS[n]}</button>`).join('')}</div><b>fundo</b><div class="l" style="margin:5px 0 12px">${['listras', 'papel', 'noite', 'cor'].map(f => bt('fundo', f, f, S.fundo === f)).join('')}</div>${F.length ? `<b>fotos</b><div class="sw">${F.slice(0, 24).map(f => `<button class="q" data-g="foto" data-v="${h(f.aid)}" aria-label="Usar esta foto" aria-pressed="${S.fundo === 'foto' && S.foto === f.aid}"><img src="/_blob/${h(f.aid)}" alt=""></button>`).join('')}</div>` : '<p class="m">sobe fotos em minhas pastas pra usar de fundo.</p>'}`;
  };
  $('ep').oninput = e => { const k = e.target.dataset.k; if (k && S.els[s]) { S.els[s][k] = k === 'txt' ? e.target.value : +e.target.value; pin(); } };
  $('ep').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const { g, v } = b.dataset, x = S.els[s];
    if (g === 'tira') { S.els.splice(s, 1); s = -1; } else if (g === 'mais') { S.els.push({ t: 'texto', txt: 'seu texto', x: 110, y: 600, w: 860, tam: 80, fonte: 'forte', cor: ['listras', 'papel'].includes(S.fundo) ? '#2b1420' : '#fffaf0', al: 'esq' }); s = S.els.length - 1; }
    else if (g === 'ades') { S.els.push({ t: 'adesivo', nome: v, x: 420, y: 520, tam: 240 }); s = S.els.length - 1; } else if (g === 'fundo') S.fundo = v; else if (g === 'foto') { S.fundo = 'foto'; S.foto = v; } else if (g === 'papel') x.papel = !x.papel; else x[g] = v; painel(); pin(); };
  let pega = null; const pos = e => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / L, r.height / A); return [(e.clientX - r.left - (r.width - L * k) / 2) / k, (e.clientY - r.top - (r.height - A * k) / 2) / k]; };
  cv.onpointerdown = e => { const [x, y] = pos(e), g = cv.getContext('2d'); let n = -1; S.els.forEach((el, j) => { const b = caixa(g, el); if (x > b.x - 15 && x < b.x + b.w + 15 && y > b.y - 15 && y < b.y + b.h + 15) n = j; }); s = n; if (n >= 0) { pega = [x - S.els[n].x, y - S.els[n].y]; cv.setPointerCapture(e.pointerId); } painel(); pin(); };
  cv.onpointermove = e => { if (!pega) return; const [x, y] = pos(e); S.els[s].x = Math.round(x - pega[0]); S.els[s].y = Math.round(y - pega[1]); pin(); }; cv.onpointerup = cv.onpointercancel = () => pega = null;
  $('eok').onclick = () => { const P = JSON.parse(JSON.stringify(D[id])); P.slides[i] = S; salvar(id, P); d.close(); }; painel(); pin();
}
async function subir(files) {
  if (!assets) return diz('fotos só podem ser enviadas com a central aberta no Claude'); let ok = 0; const fs = [...files].filter(f => f.type.startsWith('image/'));
  for (const f of fs) { diz(`enviando foto ${ok + 1} de ${fs.length}...`, true); try { const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); const r = await assets.upload(await new Promise(q => c.toBlob(q, 'image/jpeg', .86)), { type: 'image/jpeg' }); await salvar('foto-' + uid(), { kind: 'foto', pasta, aid: r.id, at: Date.now() }); ok++; } catch (e) { console.warn(e); return diz(e.code === 'quota_or_state' ? 'o espaço das fotos encheu' : 'uma das fotos não subiu. tenta em JPG ou PNG'); } }
  diz(ok === 1 ? 'foto guardada' : ok + ' fotos guardadas');
}
const mudaRadar = fn => { const r = JSON.parse(JSON.stringify(D.radar)); fn(r); return salvar('radar', r); };
const ideiaTxt = x => `${(x.capa || x.txt || '').replace(/\*/g, '')}\n${x.gancho || ''}\n${x.resumo || ''}${url(x.url) ? '\nfonte: ' + x.url : ''}`.trim();
const ACT = {
  parar() { ocupado?.abort(); }, fecha() { $('dlg').close(); }, cara, tema() { ls.s('tema', document.documentElement.dataset.t === 'noite' ? 'light' : 'dark'); tema(); },
  feito(x) { const t = D[x]; salvar(x, { ...t, feito: !t.feito }); },
  apagar(x) { certeza(`apagar “${(D[x].titulo || D[x].nome || D[x].txt || D[x].t || D[x].capa || 'isso').replace(/\*/g, '').slice(0, 60)}”?`, () => { if (aberto === x) aberto = null; apagar(x); }); },
  apfoto(x) { certeza('apagar essa foto? posts que usam ela perdem o fundo.', async () => { const a = D[x].aid; await apagar(x); assets?.delete(a).catch(() => 0); }); },
  fmt(x) { formato = x; marca('fmt', x); desenha(); }, pasta(x) { pasta = x; marca('pasta', x); desenha(); }, aba(x) { aba = x; desenha(); }, per(x) { periodo = x; desenha(); }, met() { metricas(true); },
  sem(x) { semana = +x ? mais(semana, +x) : seg(new Date()); agenda(); desenha(); },
  aprovar(x) { const i = D.radar.ideias[x]; salvar('ideia-' + uid(), { ...i, kind: 'ideia', at: Date.now() }).then(() => mudaRadar(r => r.ideias.splice(x, 1))).catch(() => 0); diz('guardada em minhas ideias'); },
  descartar(x) { mudaRadar(r => r.ideias.splice(x, 1)); }, fazer(x) { const i = D.radar.ideias[x]; escrever(ideiaTxt(i), true, i.formato); },
  trend(x) { const t = D.radar.trends[x]; escrever(`Usa essa tendência: ${t.titulo}. ${t.como}`, true); }, vira(x) { const m = D.radar.manchetes[x]; escrever(`Notícia: ${m.titulo} (${m.fonte}) ${m.url || ''}`, true); },
  criar(x) { const i = D[x]; escrever(ideiaTxt(i), true, i.formato); }, novo() { aberto = null; $('post-txt').value = ''; desenha(); $('post-txt').focus(); }, abrir(x) { aberto = x; aba = 'carrossel'; ir('post'); }, editar(x) { editar(+x); }, numpost(x) { escrever(x, true); },
  copiar(x) { const p = D[aberto]; copiar(p[x] + (x === 'legendaIg' && p.hashtags ? '\n\n' + p.hashtags : '')); }, postei(x) { const p = D[x]; salvar(x, { ...p, status: p.status === 'postado' ? 'pronto' : 'postado' }); }, tiradia(x) { salvar(x, { ...D[x], dia: '' }); },
  async pngs() { const p = D[aberto]; let n = 0; for (const s of p.slides) { diz(`salvando slide ${++n} de ${p.slides.length}...`, true); const c = document.createElement('canvas'); c.width = L; c.height = A; try { await pintar(c, s, cfg().cor); await down.save({ filename: `${p.titulo.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}-${n}.png`, data: await new Promise(q => c.toBlob(q, 'image/png')) }); } catch (e) { console.warn(e); return diz('parei de salvar no slide ' + n); } } diz('slides salvos'); },
  agente(x) { agente = x; if (tela !== 'agentes') ir('agentes'); desenha(); }, copsai() { copiar(saida[agente]); }, saipost() { escrever('Transforma isso num post:\n' + saida[agente].slice(0, 6000), true); }, rever(x) { saida[agente] = D.rodadas.l.find(r => r.at === +x)?.r || ''; desenha(); },
  async fechar() { await metricas(); const de = iso(semana), ate = iso(mais(semana, 6)); const r = await ia('fechando a semana...', signal => sample(`${quem()}\nSemana de ${de} a ${ate}.\n${ctxAgenda()}\nPosts criados ou marcados: ${lista('post').filter(p => p.slides).slice(0, 15).map(p => `${p.titulo} (${p.status}, criado ${iso(new Date(p.at))}${p.dia ? ', dia ' + p.dia : ''})`).join('; ') || 'nenhum'}\n${ctxNum()}\nEscreva o fechamento em até 130 palavras: o que andou, o que os números dizem (só os informados) e 3 passos pra próxima semana. Texto simples, sem markdown.`, { signal })); if (r) salvar('fecho', { kind: 'fecho', t: r.text, at: Date.now() }); },
  async clima() { const c = cfg().cidade; if (!c) return cara(); if (!busca) return diz('a previsão precisa da busca na internet, que não está disponível aqui'); const r = await ia('olhando o céu...', signal => sample.json(`Pesquise o tempo agora em ${c}. Responda só com JSON {"graus":n,"ceu":"até 3 palavras em português","max":n,"min":n}, em Celsius, números inteiros. Se não achar, {"erro":true}.`, { signal, webSearch: true })); if (r?.graus != null) salvar('clima', { kind: 'clima', graus: r.graus, ceu: r.ceu, max: r.max, min: r.min, at: Date.now() }); else if (r) diz('não achei a previsão de ' + c); },
  async musica() { if (!mcp) return diz('abre a central no Claude pra ver seu spotify'); const m = $('musica'); m.textContent = 'olhando...'; try { const r = await mcp.callTool('Spotify', 'get_currently_playing', {}, { cache: false }), p = dados(r), o = p?.item || p?.track || p?.currently_playing || p, a = o?.artists?.map?.(x => x.name || x).join(', ') || o?.artist || ''; m.textContent = o?.name || o?.title ? `${o.name || o.title}${a ? ', ' + a : ''} (tocando no spotify)` : typeof p === 'string' ? p.slice(0, 220) : 'nada tocando agora.'; } catch (e) { m.textContent = 'spotify: ' + falha(e); } },
};
const marca = (a, x) => document.querySelectorAll(`[data-a="${a}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.x === x));
addEventListener('click', e => { const b = e.target.closest('[data-a],[data-ir]'); if (!b) return; if (b.dataset.ir) ir(b.dataset.ir); else Promise.resolve(ACT[b.dataset.a]?.(b.dataset.x)).catch(() => 0); });
const FORM = {
  ver() { let u = $('ver-link').value.trim(); if (!/^https?:/.test(u)) u = 'https://' + u; u = u.replace(/^http:/, 'https:'); let n; try { n = new URL(u).hostname; } catch { return diz('esse link não parece certo'), false; } salvar('ver-' + uid(), { kind: 'ver', u, t: $('ver-nome').value.trim() || n, at: Date.now() }); },
  pauta() { novasIdeias($('foco').value.trim()); return false; }, banco() { salvar('nota-' + uid(), { kind: 'nota', txt: $('banco-txt').value.trim(), at: Date.now() }); diz('guardada'); },
  post() { const t = $('post-txt').value.trim(); if (!t || ocupado || !sample) { ia('', () => 0); return false; } escrever(t); $('post-txt').value = ''; return false; },
  tarefa() { salvar('tar-' + uid(), { kind: 'tarefa', txt: $('tar-txt').value.trim(), proj: $('tar-proj').value, dia: $('tar-dia').value, at: Date.now() }); }, projeto() { salvar('pro-' + uid(), { kind: 'projeto', nome: $('pro-nome').value.trim(), desc: $('pro-desc').value.trim(), at: Date.now() }); },
  agente() { const k = agente, a = AG[k], t = $('ag-txt').value.trim(); (async () => { if (a.ctx === 2) await metricas(); const r = await ia(a.n + ' trabalhando...', signal => sample(`${quem()}\nSeu papel: ${a.s}\n${a.ctx === 1 ? ctxAgenda() : a.ctx === 2 ? ctxNum() : ''}\nPedido: ${t}\nResponda em texto simples, sem markdown.`, { signal, onText: ({ text }) => { saida[k] = text; if (tela === 'agentes' && agente === k) desenha(); } })); if (!r) return; saida[k] = r.text; $('ag-txt').value = ''; salvar('rodadas', { kind: 'rodadas', l: [{ k, t: t.slice(0, 160), r: r.text.slice(0, 7000), at: Date.now() }, ...(D.rodadas?.l || [])].slice(0, 24) }); })(); return false; },
};
addEventListener('submit', e => { e.preventDefault(); const f = e.target, k = f.dataset.f; if (!k) return; if (!pronto) return diz('ainda abrindo seus dados'); if (FORM[k]() !== false) f.reset(); });
addEventListener('change', e => { if (e.target.id === 'up') { subir(e.target.files); e.target.value = ''; } const d = e.target.dataset.dia; if (d) salvar(d, { ...D[d], dia: e.target.value }); });
let arr = null; addEventListener('dragstart', e => { arr = e.target.closest?.('[data-arr]')?.dataset.arr || null; if (arr) e.dataTransfer.setData('text/plain', arr); });
addEventListener('dragover', e => { if (e.target.closest?.('[data-solta],#solta')) e.preventDefault(); });
addEventListener('drop', e => { const s = e.target.closest?.('[data-solta]'); if (s && arr) { e.preventDefault(); salvar(arr, { ...D[arr], dia: s.dataset.solta }); arr = null; } else if (e.target.closest?.('#solta')) { e.preventDefault(); subir(e.dataTransfer.files); } });
addEventListener('hashchange', rota);
const usa = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);

/* ---------- começo ---------- */
tema(); rota(); let hojeE = iso(new Date());
setInterval(() => { if (iso(new Date()) !== hojeE) { hojeE = iso(new Date()); semana = seg(new Date()); agenda(); faixa(); } if (tela === 'inicio' && !document.hidden) desenha(); }, 60000);
usa('sample').then(async s => { sample = s; busca = !!(await s?.limits?.().catch(() => 0))?.webSearch; });
usa('assets').then(a => { assets = a; desenha(); }); usa('downloads').then(d => { down = d; desenha(); });
usa('mcp').then(m => { mcp = m; if (m) { agenda(); correio(); metricas(); } desenha(); });
(async () => {
  const [db, user] = await Promise.all([usa('db'), usa('user')]), id = db && await user?.id();
  if (!id) { try { D = JSON.parse(ls.g('central') || '{}'); } catch { } pronto = true; faixa(); desenha(); diz('aberta fora do Claude: o que você fizer fica só neste aparelho'); return; }
  col = db.collection('data/users/' + id); const t = setTimeout(() => diz('seus dados estão demorando pra abrir...', true), 10000);
  col.onSnapshot(s => { if (s.metadata.hasPendingWrites) return; const N = {}; s.docs.forEach(d => N[d.id] = d.data()); for (const k in pend) D[k] ? N[k] = D[k] : delete N[k]; if (aberto && !N[aberto] && D[aberto] && !D[aberto].slides) N[aberto] = D[aberto]; const pri = !pronto; D = N; if (!s.metadata.fromCache && pri) { pronto = true; clearTimeout(t); diz(''); } if (pri) faixa(); desenha(); }, e => { clearTimeout(t); col = null; diz('perdi a conexão com seus dados. recarrega a página', true); pronto = false; });
})();
