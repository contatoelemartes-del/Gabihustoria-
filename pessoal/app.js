import { ADESIVOS } from './adesivos.js';
const $ = i => document.getElementById(i), h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), it = s => h(s).replace(/\*([^*]+)\*/g, '<i>$1</i>');
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, mais = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const doDia = s => new Date(s + 'T12:00'), fmt = (d, o) => new Intl.DateTimeFormat('pt-BR', o).format(d), hm = d => fmt(d, { hour: '2-digit', minute: '2-digit' }), hj = () => iso(new Date()), seg = d => mais(d, -((d.getDay() + 6) % 7));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), rs = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), pl = (n, a, b) => n === 1 ? '1 ' + a : n + ' ' + b;
const cent = s => { let t = String(s).replace(/[^\d.,]/g, ''); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); const n = Math.round(parseFloat(t) * 100); return n > 0 ? n : 0; };
const ls = { g: k => { try { return localStorage.getItem(k); } catch { } }, s: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };
const quando = d => { const n = Math.round((doDia(d) - doDia(hj())) / 864e5); return n < 0 ? `passou há ${pl(-n, 'dia', 'dias')}` : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n < 15 ? `em ${n} dias` : fmt(doDia(d), { day: 'numeric', month: 'short' }); };

/* ---------- salvamento: um documento por item, privado de quem abre ---------- */
let D = {}, col = null, pronto = false, sample = null, mcp = null;
const fila = {}, pend = {}, lista = k => Object.entries(D).filter(([, d]) => d.kind === k).map(([id, d]) => ({ id, ...d })).sort((a, b) => (a.at || 0) - (b.at || 0));
const cfg = () => ({ nome: 'você', cor: '#9159d9', copos: 8, ...D.cfg });
function salvar(id, dados) { if (!pronto) { diz('ainda abrindo seus dados, tenta de novo em um instante'); return Promise.reject(); } const { id: _, ...doc } = dados; D[id] = JSON.parse(JSON.stringify(doc)); desenha(); return grava(id); }
function apagar(id) { delete D[id]; desenha(); return grava(id); }
function grava(id) { // uma gravação por vez em cada item; enquanto grava, vale o que está na tela
  if (!col) { ls.s('cantinho', JSON.stringify(D)); return Promise.resolve(true); }
  pend[id] = (pend[id] || 0) + 1;
  return fila[id] = (fila[id] || Promise.resolve()).then(() => D[id] ? col.doc(id).set(D[id]) : col.doc(id).delete()).then(() => true, () => { diz('não consegui salvar agora. sua mudança ainda está na tela, tenta de novo'); return false; }).finally(() => { if (!--pend[id]) delete pend[id]; });
}
let some; function diz(t, fixo, b = '') { const s = $('st'); s.hidden = !t; s.innerHTML = h(t) + b; clearTimeout(some); if (t && !fixo) some = setTimeout(() => s.hidden = true, 5000); }
let ocupado = null;
async function ia(msg, prompt) {
  if (!sample) return diz('a IA só funciona com o cantinho aberto dentro do Claude'); if (ocupado) return diz('já tem um pedido em andamento');
  ocupado = new AbortController(); const s = ocupado.signal; diz(msg, true, '<button data-a="parar">parar</button>');
  try { const r = await sample(prompt, { signal: s }); diz(''); return r.text; } catch (e) { diz(s.aborted ? 'parei.' : e.code === 'rate_limited' ? 'muitos pedidos seguidos. espera um pouquinho' : 'não deu certo dessa vez. tenta de novo'); } finally { ocupado = null; }
}

/* ---------- telas ---------- */
const I = { hoje: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', habitos: 'M4 12l5 5L20 6', diario: 'M6 3h12v18H6zM6 3v18M10 8h5M10 12h5', faculdade: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6', dinheiro: 'M3 7h18v12H3zM3 7l12-4v4M16 13h2', listas: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1', sonhos: 'M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z', estante: 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 2 15-4 1z', sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1', cor: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z' };
const V = { hoje: ['hoje', 'lua', 'borboleta'], habitos: ['hábitos', 'sol', 'creme', 'meus *hábitos*', 'um pouquinho por dia'], diario: ['diário', 'mariposa', 'borboleta', 'querido *diário*', 'só você lê'], faculdade: ['faculdade', 'brilho', 'creme', 'minha *faculdade*', 'matérias, provas e foco'], dinheiro: ['dinheiro', 'estrela', 'borboleta', 'meu *dinheiro*', 'o que entra e o que sai'], listas: ['listas', 'coracao', 'mariposa', 'minhas *listas*', 'pra não esquecer de nada'], sonhos: ['sonhos', 'lua', 'creme', 'meus *sonhos*', 'um passo de cada vez'], estante: ['estante', 'estrela', 'mariposa', 'minha *estante*', 'livros, filmes e séries'] };
const HUM = [['péssimo', '#8fa3c9'], ['mal', '#a9b8dd'], ['normal', '#f3dc9a'], ['bem', '#f6b9cf'], ['ótimo', '#c6a3f2']], boca = ['M15 32q7-8 14 0', 'M16 31q6-4 12 0', 'M16 30h12', 'M16 28q6 6 12 0', 'M14 27q8 11 16 0z'];
const rosto = i => `<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="${HUM[i][1]}"/><path d="M14 18v3M30 18v3${boca[i]}" fill="${i === 4 ? '#3b2333' : 'none'}" stroke="#3b2333" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const flor = on => `<svg viewBox="0 0 40 40" aria-hidden="true">${on ? [0, 72, 144, 216, 288].map(a => `<ellipse cx="20" cy="11" rx="7" ry="9" fill="var(--c)" transform="rotate(${a} 20 20)"/>`).join('') + '<circle cx="20" cy="20" r="5.500" fill="#f4cf52"/>' : '<circle cx="20" cy="20" r="15" fill="var(--creme)" stroke="var(--lin)" stroke-width="2"/>'}</svg>`;
const nada = (a, b = '') => `<p><i style="font-size:21px">${a}</i></p><p class="m">${b}</p>`, ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`, x = (id, t = 'Apagar') => `<button class="b i" data-a="apagar" data-x="${id}" aria-label="${t}">✕</button>`;
let tela = 'hoje', sem = seg(new Date()), dd = hj(), mes = hj().slice(0, 7), tipo = 'tudo', comeca = null, plano = null;
$('rail').innerHTML = Object.entries(V).map(([k, v]) => `<button data-ir="${k}" title="${v[0]}" aria-label="${v[0]}">${ic(k)}</button>`).join('') + `<button class="fim" data-a="tema" title="claro ou escuro" aria-label="claro ou escuro">${ic('sol')}</button><button data-a="cara" title="cara do cantinho" aria-label="cara do cantinho">${ic('cor')}</button>`;
function ir(v) { location.hash === '#' + v ? rota() : location.hash = v; }
function rota() { fechaDiario(); const v = location.hash.slice(1); tela = V[v] ? v : 'hoje'; document.querySelectorAll('[data-v]').forEach(s => s.hidden = s.dataset.v !== tela); scrollTo(0, 0); faixa(); desenha(); }
function faixa() {
  const v = V[tela], n = new Date(), H = n.getHours(), ola = H < 5 || H >= 18 ? 'boa noite' : H < 12 ? 'bom dia' : 'boa tarde', nav = (a, t) => `<div class="l"><button class="b i" data-a="${a}" data-x="-1" aria-label="Anterior">‹</button><span class="b" id="navt">${t}</span><button class="b i" data-a="${a}" data-x="1" aria-label="Próximo">›</button></div>`;
  const ex = tela === 'habitos' ? nav('sem', `${sem.getDate()} a ${fmt(mais(sem, 6), { day: 'numeric', month: 'short' })}`) : tela === 'dinheiro' ? nav('mes', fmt(doDia(mes + '-15'), { month: 'long', year: 'numeric' })) : '';
  $('faixa').innerHTML = `<div class="rasgo"><div><small>${h(tela === 'hoje' ? fmt(n, { weekday: 'long', day: 'numeric', month: 'long' }) : v[4])}</small><h1>${it(tela === 'hoje' ? `${ola}, *${cfg().nome}*` : v[3])}</h1></div><span class="ad a">${ADESIVOS[v[1]]}</span><span class="ad b2">${ADESIVOS[v[2]]}</span></div>${ex}`;
  document.querySelectorAll('#rail [data-ir]').forEach(b => b.dataset.ir === tela ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
const mq = matchMedia('(prefers-color-scheme:dark)');
function tema() { const r = document.documentElement, p = ls.g('tema-c') || r.dataset.theme || (mq.matches ? 'dark' : 'light'); r.dataset.t = p === 'dark' ? 'noite' : 'dia'; r.style.setProperty('--c', cfg().cor); }
mq.addEventListener('change', () => tema()); new MutationObserver(() => tema()).observe(document.documentElement, { attributeFilter: ['data-theme'] });

/* ---------- agenda ---------- */
let ev = null, evErro = '', evSai = null, evDe = '';
const falha = e => /reauth|not_connected/.test(e?.code) ? 'reconecta o google agenda nas configurações do Claude' : /consent|approval/.test(e?.code) ? 'falta você permitir o acesso' : 'o google agenda não respondeu agora';
const dados = r => { let p = r?.payload; if (typeof p === 'string') try { p = JSON.parse(p); } catch { } return p; };
function agenda(forca) {
  if (!mcp) return; const de = hj(); if (evDe === de && !forca) return; evDe = de; evSai?.();
  evSai = mcp.watchTool('Google Calendar', 'list_events', { startTime: de + 'T00:00:00', endTime: iso(mais(new Date(), 8)) + 'T00:00:00', orderBy: 'startTime', pageSize: 100 }, e => {
    if (e.type === 'error') { evErro = falha(e.error); if (!e.error.retryable) ev = null; } else { evErro = ''; ev = (dados(e.result)?.events || []).filter(q => q.status !== 'cancelled').map(q => ({ t: q.summary || 'sem título', dia: q.start.date || iso(new Date(q.start.dateTime)), ate: q.end?.date || '', i: q.start.dateTime && new Date(q.start.dateTime), f: q.end?.dateTime && new Date(q.end.dateTime) })); } desenha();
  }, { refetchInterval: 600000, cache: { staleTime: 300000 } });
}
const evDia = d => (ev || []).filter(e => e.i ? e.dia === d : d >= e.dia && d < (e.ate || iso(mais(doDia(e.dia), 1))));

/* ---------- contas ---------- */
const dia = d => ({ kind: 'dia', humor: null, agua: 0, sono: null, txt: '', ...D['dia-' + d] }), mudaDia = (d, o) => salvar('dia-' + d, { ...dia(d), ...o }).catch(() => 0);
const abertas = () => lista('tarefa').filter(t => !t.feito).sort((a, b) => (a.dia || '9').localeCompare(b.dia || '9')), provas = () => lista('prova').filter(p => !p.feito).sort((a, b) => a.dia.localeCompare(b.dia));
const naSem = (H, s) => [0, 1, 2, 3, 4, 5, 6].filter(i => H.dias?.[iso(mais(s, i))]).length;
const seguidas = H => { let n = 0, s = seg(new Date()); if (naSem(H, s) >= H.vezes) n++; for (s = mais(s, -7); naSem(H, s) >= H.vezes && n < 500; s = mais(s, -7)) n++; return n; };
const doMes = m => lista('grana').filter(g => g.dia.slice(0, 7) === m || g.fixo && g.dia.slice(0, 7) < m && (!g.ate || m <= g.ate)), soma = (l, t) => l.filter(g => g.t === t).reduce((a, g) => a + g.v, 0);
const itemT = t => `<div class="item" ${t.feito ? 'style="opacity:.6"' : ''}><button class="b i" data-a="feito" data-x="${t.id}" aria-label="${t.feito ? 'Reabrir' : 'Concluir'} ${h(t.txt)}">${t.feito ? '✓' : ''}</button><div><b ${t.feito ? 'style="text-decoration:line-through"' : ''}>${h(t.txt)}</b><span class="m">${[D[t.mat]?.nome, t.dia && (t.feito ? '' : quando(t.dia))].filter(Boolean).map(h).join(' · ')}</span></div>${x(t.id)}</div>`;
const DES = {
  hoje() {
    const d = hj(), H = lista('habito'), T = abertas(), P = provas(), E = evDia(d), ag = new Date(), di = dia(d), falta = E.filter(e => e.i && e.f > ag), feitos = H.filter(q => q.dias?.[d]).length, urg = T.filter(t => t.dia && t.dia <= d);
    $('hum').innerHTML = HUM.map((q, i) => `<button data-a="humor" data-x="${i}" aria-pressed="${di.humor === i}">${rosto(i)}${q[0]}</button>`).join('');
    const fr = []; if (ev) fr.push(falta.length ? `${pl(falta.length, 'compromisso', 'compromissos')} ainda hoje: ${falta[0].t} às ${hm(falta[0].i)}.` : E.length ? 'os compromissos de hoje já passaram.' : 'hoje a agenda tá livre.');
    if (urg.length) fr.push(`${pl(urg.length, 'coisa pra resolver', 'coisas pra resolver')} hoje.`); if (P[0]) fr.push(`${P[0].txt}: ${quando(P[0].dia)}.`); if (!urg.length && !P[0]) fr.push('nada urgente. aproveita pra respirar.'); $('resumo').textContent = fr.join(' ');
    $('n1').textContent = p2(T.length + P.length); $('n1t').textContent = P.length ? pl(P.length, 'prova ou trabalho', 'provas e trabalhos') : 'nenhuma prova marcada'; $('n2').textContent = p2(feitos); $('n2t').textContent = H.length ? `de ${H.length}` : 'criar o primeiro';
    $('agm').textContent = ev ? E.length ? E.length + ' hoje' : 'dia livre' : evErro || (mcp ? 'lendo o google agenda...' : 'abre no Claude pra ver sua agenda');
    const pc = q => Math.max(0, Math.min(100, (q.getHours() + q.getMinutes() / 60 - 8) / 14 * 100));
    $('linha').innerHTML = [8, 10, 12, 14, 16, 18, 20].map((q, i) => `<span style="left:${i * 100 / 7 + 1}%">${q}h</span>`).join('') + E.filter(e => e.i && e.f).slice(0, 8).map((e, i) => { const a = Math.min(pc(e.i), 88), b = iso(e.f) === d ? pc(e.f) : 100; return `<div title="${h(e.t)}" style="left:${a}%;width:${Math.max(12, b - a)}%;top:${6 + i % 4 * 28}px">${h(e.t)}</div>`; }).join('') + (ag.getHours() >= 8 && ag.getHours() < 22 ? `<u style="left:${pc(ag)}%"></u>` : '');
    $('tars').innerHTML = [...T, ...lista('tarefa').filter(t => t.feito).slice(-5)].map(itemT).join('') || nada('nada pendente.', 'anota a primeira aqui em cima.');
    const n = Math.max(cfg().copos, di.agua); $('agt').textContent = `${di.agua} de ${cfg().copos} copos`; $('copos').innerHTML = Array.from({ length: Math.min(n, 20) }, (_, i) => `<button data-a="agua" data-x="${i + 1}" aria-label="${i + 1} ${i ? 'copos' : 'copo'}" aria-pressed="${i < di.agua}"><svg viewBox="0 0 30 40"><path d="M4 4h22l-3 32H7z" fill="${i < di.agua ? '#8ec9ee' : 'var(--creme)'}" stroke="${i < di.agua ? '#4d93c4' : 'var(--mut)'}" stroke-width="2" stroke-linejoin="round"/>${i < di.agua ? '<path d="M9 10l1 14" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>' : ''}</svg></button>`).join('');
    $('sono').textContent = di.sono == null ? 'quantas horas?' : di.sono.toLocaleString('pt-BR') + ' h'; $('sono').style.fontSize = di.sono == null ? '15px' : '';
    $('prox').innerHTML = [1, 2, 3, 4, 5, 6, 7].flatMap(i => { const k = iso(mais(new Date(), i)); return [...evDia(k).map(e => [k, e.t, e.i && hm(e.i)]), ...P.filter(p => p.dia === k).map(p => [k, p.txt, '']), ...T.filter(p => p.dia === k).map(p => [k, p.txt, ''])]; }).slice(0, 6).map(([k, t, q]) => `<p style="margin-bottom:8px;line-height:1.3"><b>${h(t)}</b><br><span class="m">${k === iso(mais(new Date(), 1)) ? 'amanhã' : fmt(doDia(k), { weekday: 'short', day: 'numeric' })}${q ? ', ' + q : ''}</span></p>`).join('') || '<p class="m">nada marcado pros próximos dias.</p>';
    $('planoc').hidden = !plano; if (plano) $('planoc').innerHTML = `<header><h2>sugestão pro seu <i>dia</i></h2><button class="b i" data-a="tiraplano" aria-label="Fechar">✕</button></header><p style="white-space:pre-wrap">${h(plano)}</p>`;
  },
  habitos() {
    const H = lista('habito'), ds = [0, 1, 2, 3, 4, 5, 6].map(i => mais(sem, i)), d = hj();
    $('habs').innerHTML = H.length ? `<div class="hab t"><b></b>${ds.map(q => `<span ${iso(q) === d ? 'style="color:var(--cd);font-weight:700"' : ''}>${fmt(q, { weekday: 'short' }).slice(0, 3)}<br>${q.getDate()}</span>`).join('')}<span></span></div>` + H.map(q => { const n = naSem(q, sem), s = seguidas(q); return `<div class="hab"><b>${h(q.nome)}<span class="m" style="display:block;font-weight:400">${n}/${q.vezes}${s > 1 ? ` · ${s} semanas seguidas` : ''}</span></b>${ds.map(e => { const k = iso(e), on = !!q.dias?.[k]; return `<button data-a="hab" data-x="${q.id}|${k}" aria-pressed="${on}" ${k > d ? 'disabled style="opacity:.35"' : ''} aria-label="${h(q.nome)}, ${fmt(e, { weekday: 'long', day: 'numeric' })}">${flor(on)}</button>`; }).join('')}${x(q.id)}</div>`; }).join('') : nada('planta o primeiro.', 'cria um hábito aqui embaixo. cada dia feito vira uma florzinha.');
  },
  diario() {
    const d = dia(dd); $('di-tit').innerHTML = `${h(fmt(doDia(dd), { weekday: 'long' }))}, <i>${h(fmt(doDia(dd), { day: 'numeric', month: 'long' }))}</i>`;
    const ta = $('di-txt'), ras = ls.g('di-' + dd); if (pronto && ta.dataset.d !== dd) { ta.dataset.d = dd; ta.value = ras ?? d.txt; if (ras != null && ras !== d.txt) guarda(); } else if (pronto && ras == null && document.activeElement !== ta && ta.value !== d.txt) ta.value = d.txt;
    ta.placeholder = comeca || 'querido diário...'; ta.disabled = !pronto;
    $('mapa').innerHTML = Array.from({ length: 60 }, (_, i) => { const q = mais(new Date(), i - 59), k = iso(q), m = dia(k).humor; return `<button data-a="abredia" data-x="${k}" ${m != null ? `data-h style="background:${HUM[m][1]}"` : ''} aria-label="${fmt(q, { day: 'numeric', month: 'long' })}${m != null ? ', ' + HUM[m][0] : ''}">${q.getDate()}</button>`; }).join('');
    const b = $('di-b').value.trim().toLowerCase(); $('pags').innerHTML = Object.entries(D).filter(([, q]) => q.kind === 'dia' && q.txt && q.txt.toLowerCase().includes(b)).sort((p, q) => q[0].localeCompare(p[0])).slice(0, 40).map(([id, q]) => { const k = id.slice(4), i = b ? Math.max(0, q.txt.toLowerCase().indexOf(b) - 30) : 0; return `<button class="item" style="width:100%;border:0;text-align:left" data-a="abredia" data-x="${k}"><div><b>${fmt(doDia(k), { day: 'numeric', month: 'long' })}</b><span class="m">${h(q.txt.slice(i, i + 90))}</span></div></button>`; }).join('') || nada(b ? 'não achei.' : 'nenhuma página ainda.');
  },
  faculdade() {
    const M = lista('materia'), P = provas(), s = $('pv-m').value; $('pv-m').innerHTML = '<option value="">sem matéria</option>' + M.map(m => `<option value="${m.id}">${h(m.nome)}</option>`).join(''); $('pv-m').value = D[s] ? s : '';
    $('provas').innerHTML = [...P, ...lista('prova').filter(p => p.feito).slice(-4)].map(itemT).join('') || nada('nenhuma prova marcada.', 'quando sair o calendário, coloca aqui.');
    $('mats').innerHTML = M.map(m => `<div class="item" style="display:block;margin:0"><div class="l" style="margin-bottom:8px"><b style="flex:1">${h(m.nome)}</b>${x(m.id)}</div><p class="m" style="white-space:pre-wrap;margin-bottom:10px">${h((m.nota || '').slice(0, 200)) || 'notas, professora, sala, o que estudar...'}</p><button class="b" data-a="nota" data-x="${m.id}">${m.nota ? 'ver e editar' : 'anotar'}</button></div>`).join('') || nada('nenhuma matéria ainda.');
    const f = D.foco?.dias || {}, w = [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + (f[iso(mais(seg(new Date()), i))] || 0), 0); $('fm').textContent = `${f[hj()] || 0} min de foco hoje, ${w} min nesta semana`; relogio();
  },
  dinheiro() {
    const l = doMes(mes).sort((a, b) => b.dia.slice(8).localeCompare(a.dia.slice(8))), e = soma(l, 'e'), s = soma(l, 's'), C = {}; l.filter(g => g.t === 's').forEach(g => C[g.c] = (C[g.c] || 0) + g.v); const o = Object.entries(C).sort((a, b) => b[1] - a[1]);
    $('din').innerHTML = `<div class="tres">${[['entrou', e], ['saiu', s], [e - s < 0 ? 'faltou' : 'sobrou', Math.abs(e - s)]].map(([t, v]) => `<div><span class="m">${t}</span><div class="val">${rs(v)}</div></div>`).join('')}</div>`;
    $('cats').innerHTML = o.map(([c, v]) => `<div style="margin-bottom:12px"><div class="l"><b style="flex:1">${h(c)}</b><span>${rs(v)}</span></div><div class="barra"><s style="width:${v / s * 100}%"></s></div></div>`).join('') || nada('nenhum gasto nesse mês.');
    $('movs').innerHTML = l.map(g => `<div class="item"><div><b>${h(g.n)}</b><span class="m">dia ${+g.dia.slice(8)}${g.t === 's' ? ' · ' + h(g.c) : ''}${g.fixo ? ' · todo mês' : ''}</span></div><b>${g.t === 's' ? '−' : '+'} ${rs(g.v)}</b>${x(g.id)}</div>`).join('') || nada('nada anotado nesse mês.');
  },
  listas() {
    const at = document.activeElement, foc = at?.dataset?.li, tx = {}; document.querySelectorAll('[data-li]').forEach(i => tx[i.dataset.li] = i.value);
    $('lis').innerHTML = lista('lista').map(l => `<div class="card"><header><h2>${h(l.nome)}</h2>${l.it.some(i => i.f) ? `<button class="b" data-a="limpa" data-x="${l.id}">tirar marcados</button>` : ''}${x(l.id)}</header>${l.it.map((i, n) => `<div class="item" ${i.f ? 'style="opacity:.6"' : ''}><button class="b i" data-a="marca" data-x="${l.id}|${n}" aria-label="Marcar ${h(i.t)}">${i.f ? '✓' : ''}</button><div><b ${i.f ? 'style="text-decoration:line-through"' : ''}>${h(i.t)}</b></div></div>`).join('')}<form data-f="itemli" data-x="${l.id}" class="l"><input class="f" data-li="${l.id}" aria-label="Item de ${h(l.nome)}" placeholder="mais um item" required><button class="b p">+</button></form></div>`).join('') || `<div class="card">${nada('nenhuma lista ainda.', 'mercado, mala de viagem, presentes de natal...')}</div>`;
    document.querySelectorAll('[data-li]').forEach(i => { i.value = tx[i.dataset.li] || ''; if (foc === i.dataset.li) i.focus(); });
  },
  sonhos() {
    $('sos').innerHTML = lista('sonho').map(s => { const p = s.v ? Math.min(100, s.g / s.v * 100) : s.ps.length ? s.ps.filter(q => q.f).length / s.ps.length * 100 : 0; return `<div class="card"><header><h2><i>${h(s.nome)}</i></h2>${x(s.id)}</header>${s.v ? `<div class="val">${rs(s.g)}</div><span class="m">de ${rs(s.v)}</span>` : `<span class="m">${s.ps.length ? `${s.ps.filter(q => q.f).length} de ${pl(s.ps.length, 'passo', 'passos')}` : 'qual é o primeiro passo?'}</span>`}<div class="barra"><s style="width:${p}%"></s></div>${s.ps.map((q, n) => `<div class="item"><button class="b i" data-a="passo" data-x="${s.id}|${n}" aria-label="Marcar passo">${q.f ? '✓' : ''}</button><div><b ${q.f ? 'style="text-decoration:line-through"' : ''}>${h(q.t)}</b></div></div>`).join('')}<div class="l"><button class="b" data-a="maispasso" data-x="${s.id}">mais um passo</button>${s.v ? `<button class="b p" data-a="guardei" data-x="${s.id}">guardei dinheiro</button>` : ''}</div></div>`; }).join('') || `<div class="card">${nada('qual é o primeiro sonho?', 'se custa dinheiro, coloca o valor e vai vendo encher.')}</div>`;
  },
  estante() {
    $('obf').innerHTML = ['tudo', 'série', 'filme', 'livro', 'podcast'].map(t => `<button class="b" data-a="tipo" data-x="${t}" aria-pressed="${tipo === t}">${t}</button>`).join('');
    const C = ['#8b5fbf', '#c75b86', '#4d86b8', '#b5603f', '#4f8f78', '#5b5aa8'], E = ['quero', 'vendo ou lendo', 'terminei'];
    $('obs').innerHTML = lista('obra').filter(o => tipo === 'tudo' || o.tipo === tipo).sort((a, b) => [1, 0, 2].indexOf(a.e) - [1, 0, 2].indexOf(b.e)).map(o => `<div class="liv" style="background:${C[[...o.nome].reduce((a, c) => a + c.charCodeAt(), 0) % C.length]}"><span>${h(o.tipo)}</span><b>${h(o.nome)}</b><div><button class="b" style="flex:1;padding:4px;font-size:13px" data-a="estado" data-x="${o.id}">${E[o.e]}</button>${x(o.id)}</div></div>`).join('') || nada('estante vazia.', 'coloca aquela série que você quer ver.');
  },
};
let esp; function desenha() { clearTimeout(esp); esp = setTimeout(() => { tema(); DES[tela](); }, 15); }

/* ---------- diário: salva sozinho, com rascunho no aparelho ---------- */
let dt; const dst = t => $('di-st').textContent = t;
function guarda() { clearTimeout(dt); const ta = $('di-txt'), d = ta.dataset.d; if (!d || !pronto) return; const v = ta.value; if (v === dia(d).txt) { ls.s('di-' + d, null); return; } dst('salvando...'); mudaDia(d, { txt: v }).then(ok => { if (ok) { if (ls.g('di-' + d) === v) ls.s('di-' + d, null); dst('salvo'); } else dst('ainda não salvou'); }); }
function fechaDiario() { if (tela === 'diario') guarda(); }
$('di-txt').addEventListener('input', e => { ls.s('di-' + e.target.dataset.d, e.target.value); dst('escrevendo...'); clearTimeout(dt); dt = setTimeout(guarda, 1200); });
document.addEventListener('visibilitychange', () => document.hidden && fechaDiario()); $('di-b').addEventListener('input', () => desenha());

/* ---------- foco ---------- */
let min = 25; const fim = () => { const [a, b] = (ls.g('foco') || '').split('|').map(Number); return a ? { a, b } : null; };
function relogio() { const f = fim(), r = f ? Math.max(0, f.a - Date.now()) : min * 6e4, s = Math.ceil(r / 1000); $('rel').textContent = `${p2(Math.floor(s / 60))}:${p2(s % 60)}`; $('fbt').textContent = f ? 'parar' : 'começar'; if (f && !r && pronto) { ls.s('foco', null); if (f.b > 5) somaFoco(f.b); diz(f.b > 5 ? `${f.b} minutos de foco! hora de uma pausa` : 'fim da pausa', true, '<button data-a="ok">ok</button>'); } }
const somaFoco = m => { const o = { kind: 'foco', dias: {}, ...D.foco }; salvar('foco', { ...o, dias: { ...o.dias, [hj()]: (o.dias[hj()] || 0) + m } }); };
setInterval(relogio, 500);

/* ---------- ações ---------- */
const jan = c => { const d = $('dlg'); d.innerHTML = c; if (!d.open) d.showModal(); return d; };
function pede(t, rot, fn, o = {}) { const d = jan(`<form id="jf"><h2 style="font-size:24px;margin-bottom:12px">${h(t)}</h2>${o.area ? `<textarea class="f" id="jv" rows="10" aria-label="${h(t)}">${h(o.v)}</textarea>` : `<input class="f" id="jv" aria-label="${h(t)}" placeholder="${h(o.ph)}" ${o.din ? 'inputmode="decimal"' : ''} required>`}<div class="l" style="margin-top:14px"><button class="b p">${rot}</button><button type="button" class="b" data-a="fecha">cancelar</button></div></form>`); $('jf').onsubmit = e => { e.preventDefault(); if (fn($('jv').value.trim()) !== false) d.close(); }; $('jv').focus(); }
function certeza(t, fn) { jan(`<h2 style="font-size:22px;margin-bottom:16px">${h(t)}</h2><div class="l"><button class="b p" id="sim">apagar</button><button class="b" data-a="fecha">deixa</button></div>`); $('sim').onclick = () => { $('dlg').close(); fn(); }; }
const CORES = ['#9159d9', '#d6568c', '#d9404a', '#ef7f2d', '#d9a21b', '#3f9d5d', '#2a9d9a', '#3b7ddd', '#5a5bd6', '#8a5a44', '#3b3540'], par = s => { const i = s.lastIndexOf('|'); return [s.slice(0, i), s.slice(i + 1)]; };
const PERG = ['o que me fez sorrir hoje foi...', 'uma coisa que aprendi sobre mim...', 'hoje eu queria agradecer por...', 'o que tá ocupando a minha cabeça é...', 'se hoje fosse uma música, seria...', 'uma coisa pequena que deu certo...', 'eu do futuro, não esquece que...', 'o que eu preciso deixar ir é...', 'alguém que foi importante hoje...', 'amanhã eu quero...'];
const ACT = {
  parar() { ocupado?.abort(); }, ok() { diz(''); }, fecha() { $('dlg').close(); }, tema() { ls.s('tema-c', document.documentElement.dataset.t === 'noite' ? 'light' : 'dark'); tema(); },
  humor(q) { const n = +q; mudaDia(hj(), { humor: dia(hj()).humor === n ? null : n }); }, agua(q) { const n = +q; mudaDia(hj(), { agua: dia(hj()).agua === n ? n - 1 : n }); }, sono(q) { const s = dia(hj()).sono; mudaDia(hj(), { sono: s == null ? 8 : Math.max(0, Math.min(16, s + +q)) }); },
  feito(q) { salvar(q, { ...D[q], feito: !D[q].feito }); }, hab(q) { const [id, k] = par(q), o = JSON.parse(JSON.stringify(D[id])); o.dias ||= {}; o.dias[k] ? delete o.dias[k] : o.dias[k] = 1; salvar(id, o); },
  apagar(q) { const o = D[q], n = o.nome || o.txt || o.n; if (o.kind === 'grana' && o.fixo && o.dia.slice(0, 7) < mes) { const ant = iso(mais(doDia(mes + '-01'), -1)).slice(0, 7); return certeza(`tirar “${n}” a partir deste mês? os meses anteriores ficam.`, () => salvar(q, { ...o, ate: ant })); } certeza(`apagar “${n}”?`, () => apagar(q)); },
  sem(q) { sem = mais(sem, 7 * q); faixa(); desenha(); }, mes(q) { const d = doDia(mes + '-15'); d.setMonth(d.getMonth() + +q); mes = iso(d).slice(0, 7); faixa(); desenha(); },
  did(q) { const n = iso(mais(doDia(dd), +q)); if (n > hj()) return; guarda(); dd = n; dst(''); desenha(); }, abredia(q) { guarda(); dd = q; dst(''); desenha(); $('di-txt').scrollIntoView({ block: 'center' }); }, pergunta() { let n; do n = PERG[Math.floor(Math.random() * PERG.length)]; while (n === comeca); comeca = n; const t = $('di-txt'); if (!t.value) { desenha(); t.focus(); } else { t.value += '\n\n' + n + ' '; t.dispatchEvent(new Event('input')); t.focus(); } },
  foco() { ls.s('foco', fim() ? null : `${Date.now() + min * 6e4}|${min}`); relogio(); }, tempo(q) { if (fim()) return diz('para o tempo atual primeiro'); min = +q; document.querySelectorAll('[data-a=tempo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.x === q)); relogio(); },
  nota(q) { pede(D[q].nome, 'salvar', v => { salvar(q, { ...D[q], nota: v }); }, { area: 1, v: D[q].nota }); },
  marca(q) { const [id, n] = par(q), o = JSON.parse(JSON.stringify(D[id])); o.it[n].f = !o.it[n].f; salvar(id, o); }, limpa(q) { salvar(q, { ...D[q], it: D[q].it.filter(i => !i.f) }); },
  passo(q) { const [id, n] = par(q), o = JSON.parse(JSON.stringify(D[id])); o.ps[n].f = !o.ps[n].f; salvar(id, o); }, maispasso(q) { pede('qual é o próximo passo?', 'colocar', v => { salvar(q, { ...D[q], ps: [...D[q].ps, { t: v }] }); }, { ph: 'pesquisar preço, me inscrever...' }); },
  guardei(q) { pede('quanto você guardou?', 'guardar', v => { const c = cent(v); if (!c) { diz('coloca um valor, tipo 50,00'); return false; } salvar(q, { ...D[q], g: D[q].g + c }); }, { ph: 'R$ 0,00', din: 1 }); },
  tipo(q) { tipo = q; desenha(); }, estado(q) { salvar(q, { ...D[q], e: (D[q].e + 1) % 3 }); }, tiraplano() { plano = null; desenha(); },
  async plano() { const E = evDia(hj()), r = await ia('organizando o seu dia...', `Ajude ${cfg().nome}, em português do Brasil, com tom leve e em minúsculas. Agora são ${hm(new Date())} de ${fmt(new Date(), { dateStyle: 'full' })}.\nAgenda de hoje: ${ev ? E.map(e => (e.i ? hm(e.i) + (e.f ? '-' + hm(e.f) : '') : 'dia todo') + ' ' + e.t).join('; ') || 'livre' : 'não disponível'}\nTarefas: ${abertas().map(t => t.txt + (t.dia ? ` (${quando(t.dia)})` : '')).join('; ') || 'nenhuma'}\nProvas e trabalhos: ${provas().map(p => `${p.txt} (${quando(p.dia)})`).join('; ') || 'nenhum'}\nHábitos que faltam hoje: ${lista('habito').filter(q => !q.dias?.[hj()]).map(q => q.nome).join('; ') || 'nenhum'}\nSugira um plano realista só pro que resta do dia: até 6 linhas "horário: o que fazer", com pausa e sem marcar por cima da agenda. Se já for tarde, sugira só descansar e o que deixar pra amanhã. Não invente compromissos. Texto simples, sem markdown.`); if (r) { plano = r; desenha(); } },
  cara() { const c = cfg(); let cor = c.cor; const d = jan(`<h2 style="font-size:28px;margin-bottom:14px">cara do <i>cantinho</i></h2><div class="sw">${CORES.map(q => `<button data-c="${q}" style="background:${q}" aria-label="Cor ${q}" aria-pressed="${q === cor}"></button>`).join('')}</div><label>como te chamo<input class="f" id="cn" value="${h(c.nome)}"></label><label>copos de água por dia<input class="f" id="cc" type="number" min="1" max="20" value="${c.copos}"></label><div class="l"><button class="b p" id="cok">salvar</button><button class="b" data-a="fecha">cancelar</button></div>`); d.onclose = () => tema(); d.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cor = b.dataset.c; d.querySelectorAll('[data-c]').forEach(q => q.setAttribute('aria-pressed', q === b)); document.documentElement.style.setProperty('--c', cor); }); $('cok').onclick = () => { salvar('cfg', { ...D.cfg, kind: 'cfg', cor, nome: $('cn').value.trim() || 'você', copos: Math.max(1, Math.min(20, +$('cc').value || 8)) }); d.close(); faixa(); }; },
};
addEventListener('click', e => { const b = e.target.closest('[data-a],[data-ir]'); if (!b) return; if (b.dataset.ir) return ir(b.dataset.ir); Promise.resolve(ACT[b.dataset.a]?.(b.dataset.x)).catch(() => 0); });
const val = i => $(i).value.trim(), novo = (k, o) => { salvar(k + '-' + uid(), { kind: k, at: Date.now(), ...o }); };
const FORM = {
  tarefa() { novo('tarefa', { txt: val('tar-txt'), dia: val('tar-dia') }); }, habito() { novo('habito', { nome: val('hab-n'), vezes: +val('hab-v'), dias: {} }); }, materia() { novo('materia', { nome: val('mt-n'), nota: '' }); }, prova() { novo('prova', { txt: val('pv-t'), mat: val('pv-m'), dia: val('pv-d') }); },
  grana() { const v = cent(val('gr-v')), d = val('gr-d') || hj(); if (!v) { diz('coloca um valor, tipo 12,50'); return false; } novo('grana', { t: val('gr-t'), v, n: val('gr-n'), c: val('gr-c'), dia: d, fixo: $('gr-f').checked }); if (d.slice(0, 7) !== mes) { mes = d.slice(0, 7); faixa(); } },
  lista() { novo('lista', { nome: val('li-n'), it: [] }); }, itemli(f) { const i = f.querySelector('input'), t = i.value.trim(), id = f.dataset.x; i.value = ''; if (t) salvar(id, { ...D[id], it: [...D[id].it, { t }] }); return false; },
  sonho() { novo('sonho', { nome: val('so-n'), v: cent(val('so-v')), g: 0, ps: [] }); }, obra() { novo('obra', { nome: val('ob-n'), tipo: val('ob-t'), e: 0 }); },
  evento(f) {
    if (!mcp) { diz('a agenda só funciona com o cantinho aberto dentro do Claude'); return false; } const t = val('ev-t'), d = val('ev-d'), i = val('ev-i'); let e = val('ev-f'); if (!i && e) { diz('falta o horário de começar'); return false; } if (i && e && e <= i) { diz('o fim precisa ser depois do começo'); return false; }
    const a = i ? new Date(`${d}T${i}`) : null, b = a && (e ? new Date(`${d}T${e}`) : new Date(+a + 36e5)), loc = q => `${iso(q)}T${p2(q.getHours())}:${p2(q.getMinutes())}:00`, bt = f.querySelector('button'); bt.disabled = true; diz('marcando...', true);
    mcp.callTool('Google Calendar', 'create_event', a ? { summary: t, startTime: loc(a), endTime: loc(b) } : { summary: t, allDay: true, startTime: d + 'T00:00:00', endTime: iso(mais(doDia(d), 1)) + 'T00:00:00' }).then(async () => { f.reset(); diz('marcado na sua agenda'); try { await mcp.invalidate?.('Google Calendar', 'list_events'); } catch { } }, q => diz(/consent|approval|reauth|not_connected/.test(q?.code) ? falha(q) : 'não tive confirmação. confere no google agenda antes de marcar de novo', true, '<button data-a="ok">ok</button>')).finally(() => bt.disabled = false); return false;
  },
};
addEventListener('submit', e => { e.preventDefault(); const f = e.target, k = f.dataset.f; if (!k) return; if (!pronto) return diz('ainda abrindo seus dados'); if (FORM[k](f) !== false) f.reset(); });
addEventListener('hashchange', rota);

/* ---------- começo ---------- */
const usa = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
tema(); rota(); let ult = hj(), hora = new Date().getHours();
setInterval(() => { const n = hj(); if (n !== ult) { if (dd === ult && tela !== 'diario') dd = n; sem = seg(new Date()); ult = n; plano = null; agenda(); } if (new Date().getHours() !== hora) { hora = new Date().getHours(); faixa(); } if (tela === 'hoje' && !document.hidden) desenha(); }, 60000);
usa('sample').then(s => sample = s); usa('mcp').then(m => { mcp = m; agenda(); desenha(); });
(async () => {
  const [db, user] = await Promise.all([usa('db'), usa('user')]), id = db && await user?.id();
  if (!id) { try { D = JSON.parse(ls.g('cantinho') || '{}'); } catch { } pronto = true; faixa(); desenha(); diz('aberto fora do Claude: o que você fizer fica só neste aparelho'); return; }
  col = db.collection('data/users/' + id); const t = setTimeout(() => diz('seus dados estão demorando pra abrir...', true), 10000);
  col.onSnapshot(s => { if (s.metadata.hasPendingWrites) return; const N = {}; s.docs.forEach(d => N[d.id] = d.data()); for (const k in pend) D[k] ? N[k] = D[k] : delete N[k]; const pri = !pronto; D = N; if (pri && !s.metadata.fromCache) { pronto = true; clearTimeout(t); diz(''); } if (pri) faixa(); desenha(); }, () => { clearTimeout(t); pronto = false; diz('perdi a conexão com seus dados. recarrega a página', true); });
})();
