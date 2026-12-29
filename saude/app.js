import { ADESIVOS } from './adesivos.js';
import * as P from './plano.js';
const $ = i => document.getElementById(i), h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), it = s => h(s).replace(/\*([^*]+)\*/g, '<i>$1</i>');
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, mais = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const doDia = s => new Date(s + 'T12:00'), fmt = (d, o) => new Intl.DateTimeFormat('pt-BR', o).format(d), hm = d => fmt(d, { hour: '2-digit', minute: '2-digit' }), hj = () => iso(new Date()), seg = d => mais(d, -((d.getDay() + 6) % 7));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), pl = (n, a, b) => n === 1 ? '1 ' + a : n + ' ' + b;
const ls = { g: k => { try { return localStorage.getItem(k); } catch { } }, s: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };
const quando = d => { const n = Math.round((doDia(d) - doDia(hj())) / 864e5); return n < 0 ? `passou há ${pl(-n, 'dia', 'dias')}` : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n < 15 ? `em ${n} dias` : fmt(doDia(d), { day: 'numeric', month: 'short' }); };

const par = (s, c = '|') => { const i = s.lastIndexOf(c); return [s.slice(0, i), s.slice(i + 1)]; };

/* ---------- salvamento: um documento por item ---------- */
let D = {}, col = null, pronto = false, sample = null;
const fila = {}, pend = {}, lista = k => Object.entries(D).filter(([, d]) => d.kind === k).map(([id, d]) => ({ id, ...d })).sort((a, b) => (a.at || 0) - (b.at || 0));
const cfg = () => ({ nome: 'gabi', cor: '#1f7a4d', ini: '2027-01-04', copos: 8, nao: ['feijão'], ...D.cfg });
function salvar(id, dados) { if (!pronto) { diz('ainda abrindo seus dados, tenta de novo em um instante'); return Promise.reject(); } const { id: _, ...doc } = dados; D[id] = JSON.parse(JSON.stringify(doc)); desenha(); return grava(id); }
function apagar(id) { delete D[id]; desenha(); return grava(id); }
function grava(id) { // uma gravação por vez em cada item; enquanto grava, vale o que está na tela
  if (!col) { ls.s('saude', JSON.stringify(D)); return Promise.resolve(true); }
  pend[id] = (pend[id] || 0) + 1;
  return fila[id] = (fila[id] || Promise.resolve()).then(() => D[id] ? col.doc(id).set(D[id]) : col.doc(id).delete()).then(() => true, () => { diz('não consegui salvar agora. sua mudança ainda está na tela, tenta de novo'); return false; }).finally(() => { if (!--pend[id]) delete pend[id]; });
}
let some; function diz(t, fixo, b = '') { const s = $('st'); s.innerHTML = h(t) + b; s.hidden = !t; try { if (s.matches(':popover-open')) s.hidePopover(); if (t) s.showPopover(); } catch { } clearTimeout(some); if (t && !fixo) some = setTimeout(() => s.hidden = true, 5000); }
let ocupado = null;
async function ia(msg, prompt) {
  if (!sample) return diz('a IA só funciona com a página aberta dentro do Claude'); if (ocupado) return diz('já tem um pedido em andamento');
  ocupado = new AbortController(); const s = ocupado.signal; diz(msg, true, '<button data-a="parar">parar</button>');
  try { const r = await sample(prompt, { signal: s }); diz(''); return r.text; } catch (e) { diz(s.aborted ? 'parei.' : e.code === 'rate_limited' ? 'muitos pedidos seguidos. espera um pouquinho' : 'não deu certo dessa vez. tenta de novo'); } finally { ocupado = null; }
}


const I = { hoje: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', habitos: 'M4 12l5 5L20 6', diario: 'M6 3h12v18H6zM6 3v18M10 8h5M10 12h5', faculdade: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6', dinheiro: 'M3 7h18v12H3zM3 7l12-4v4M16 13h2', listas: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1', sonhos: 'M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z', estante: 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 2 15-4 1z', sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1', treino: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', biblia: 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14', pendencias: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.8.400-1 .8-1 1.700M12 17v.1', idiomas: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5', cnh: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3 11h7M14 11h7M12 14v7', desejos: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-5 0-5-4-3-4s3 4 3 4 1-4 3-4 2 4-3 4z', todas: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', cor: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z' };
const CORES = ['#9159d9', '#d6568c', '#d9404a', '#ef7f2d', '#d9a21b', '#3f9d5d', '#2a9d9a', '#3b7ddd', '#5a5bd6', '#8a5a44', '#3b3540'];
function campos(t, rot, cs, fn, extra) { // janela com vários campos: [id, rótulo, valor, tipo, exemplo]
  const d = jan(`<form id="jf"><h2 style="font-size:24px;margin-bottom:14px">${h(t)}</h2>${cs.map(([id, l, v, tp, ph], n) => `<label>${h(l)}${tp === 'area' ? `<textarea class="f" rows="5" id="j-${id}" placeholder="${h(ph)}">${h(v)}</textarea>` : `<input class="f" id="j-${id}" ${tp === 'date' ? 'type="date"' : ''} value="${h(v)}" placeholder="${h(ph)}" ${n ? '' : 'required'}>`}</label>`).join('')}<div class="l"><button class="b p">${rot}</button><button type="button" class="b" data-a="fecha">cancelar</button>${extra ? '<button type="button" class="b" id="jx" style="margin-left:auto">apagar</button>' : ''}</div></form>`);
  $('jf').onsubmit = e => { e.preventDefault(); const o = {}; cs.forEach(([id]) => o[id] = $('j-' + id).value.trim()); if (!o[cs[0][0]] && cs[0][3] !== 'livre') return diz('falta preencher o primeiro campo'); if (fn(o) !== false) d.close(); }; if (extra) $('jx').onclick = () => { d.close(); extra(); };
}
const jan = c => { const d = $('dlg'); d.innerHTML = c; if (!d.open) d.showModal(); return d; };
function pede(t, rot, fn, o = {}) { const d = jan(`<form id="jf"><h2 style="font-size:24px;margin-bottom:12px">${h(t)}</h2>${o.area ? `<textarea class="f" id="jv" rows="10" aria-label="${h(t)}">${h(o.v)}</textarea>` : `<input class="f" id="jv" aria-label="${h(t)}" placeholder="${h(o.ph)}" ${o.din ? 'inputmode="decimal"' : ''} required>`}<div class="l" style="margin-top:14px"><button class="b p">${rot}</button><button type="button" class="b" data-a="fecha">cancelar</button></div></form>`); $('jf').onsubmit = e => { e.preventDefault(); if (fn($('jv').value.trim()) !== false) d.close(); }; $('jv').focus(); }
function certeza(t, fn) { jan(`<h2 style="font-size:22px;margin-bottom:16px">${h(t)}</h2><div class="l"><button class="b p" id="sim">apagar</button><button class="b" data-a="fecha">deixa</button></div>`); $('sim').onclick = () => { $('dlg').close(); fn(); }; }
const mq = matchMedia('(prefers-color-scheme:dark)');
function tema() { const r = document.documentElement, p = ls.g('tema-n') || r.dataset.theme || (mq.matches ? 'dark' : 'light'); r.dataset.t = p === 'dark' ? 'noite' : 'dia'; r.style.setProperty('--c', cfg().cor); }
mq.addEventListener('change', () => tema()); new MutationObserver(() => tema()).observe(document.documentElement, { attributeFilter: ['data-theme'] });

/* ---------- o plano no calendário ---------- */
const dif = (a, b) => Math.round((doDia(a) - doDia(b)) / 864e5), nDia = d => dif(d, cfg().ini), semDe = d => Math.floor(nDia(d) / 7) + 1, dataDe = (s, n) => iso(mais(doDia(cfg().ini), (s - 1) * 7 + n));
const oque = d => { const n = nDia(d); return n < 0 || n >= P.SEMANAS * 7 ? null : P.SEMANA[n % 7]; };
const semAgora = () => Math.min(Math.max(semDe(hj()), 1), P.SEMANAS), dia = d => ({ kind: 'dia', t: '', r: {}, agua: 0, corpo: '', ...D['dia-' + d] }), mudaDia = (d, o) => salvar('dia-' + d, { ...dia(d), ...o }).catch(() => 0);
const dose = (k, s) => { const e = P.EX[k], [n, q, o] = e.dose[P.fase(s)]; return { n, q, o, t: `${n} vezes de ${q} ${e.seg ? 'segundos' : 'repetições'}${e.lados ? ' de cada lado' : ''}` }; };
function etapas(t, s) { // treino vira uma fila: aquecer, séries com pausa no meio, alongar
  const l = [{ q: 'tempo', n: 'aquecer', txt: P.AQUECE, seg: 180 }];
  P.TREINOS[t].ex.forEach(k => { const d = dose(k, s), e = P.EX[k]; for (let i = 1; i <= d.n; i++) { (e.seg && e.lados ? ['um lado', 'outro lado'] : ['']).forEach(lado => l.push({ q: 'ex', k, i, de: d.n, d, lado, seg: e.seg ? d.q : 0 })); l.push({ q: 'pausa', seg: 60 }); } });
  l.pop(); return [...l, { q: 'tempo', n: 'alongar', txt: P.ALONGA, seg: 120 }];
}
const minutos = (t, s) => Math.round(etapas(t, s).reduce((m, e) => m + (e.seg || (P.EX[e.k]?.lados ? 2 : 1) * e.d.q * 4) + (e.q === 'ex' ? 5 : 0), 0) / 60);
const ref = (s, n) => { const o = {}, c = P.QUAL(s); P.REF.forEach(([k], i) => o[k] = D[`troca-${c}-${n}-${k}`]?.txt || P.CARDAPIO[c][n][i]); return o; };
const curto = q => ({ anda: 'andar', desc: 'folga' }[q] || 'treino ' + q), nDS = d => (doDia(d).getDay() + 6) % 7, DS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

/* ---------- telas ---------- */
Object.assign(I, { plano: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14l2 2 5-4', exercicios: I.treino, comida: 'M7 3v7a2 2 0 0 1-4 0V3M5 12v9M17 3c-3 2-3 7 0 9v9M17 3v9', mercado: 'M3 4h3l2 11h10l2-8H7M9 19a1 1 0 1 0 .1 0M17 19a1 1 0 1 0 .1 0', evolucao: 'M4 20V10M10 20V4M16 20v-8M21 20H3' });
const V = { hoje: ['hoje', 'sol', 'borboleta'], plano: ['plano', 'estrela', 'creme', 'meu *plano*', '8 semanas, sem equipamento'], exercicios: ['exercícios', 'brilho', 'mariposa', 'como *fazer*', 'com desenho e sem pressa'], comida: ['comida', 'sol', 'borboleta', 'minha *comida*', 'arroz e carne ficam. o resto vem aos poucos'], mercado: ['mercado', 'estrela', 'creme', 'lista de *mercado*', 'pronta pra levar'], evolucao: ['evolução', 'coracao', 'borboleta', 'minha *evolução*', 'força, constância e cuidado'] };
const MENU = Object.keys(V), NOCEL = 5, ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const risca = f => f ? 'style="text-decoration:line-through;opacity:.65"' : '', ck = (a, id, on, t) => `<button class="b i" data-a="${a}" data-x="${id}" aria-pressed="${!!on}" aria-label="Marcar ${h(t)}">${on ? '✓' : ''}</button>`, xis = (id, t) => `<button class="b i" data-a="apagar" data-x="${id}" aria-label="Apagar ${h(t)}">✕</button>`;
let tela = 'hoje', vc = null, T = null, tic = null;
$('rail').innerHTML = MENU.map((k, n) => `<button ${n >= NOCEL ? 'class="pc"' : ''} data-ir="${k}" title="${V[k][0]}" aria-label="${V[k][0]}">${ic(k)}</button>`).join('') + `<button id="mtodas" class="cel" data-a="todas" title="todas as telas" aria-label="todas as telas">${ic('todas')}</button><button class="fim pc" data-a="tema" title="claro ou escuro" aria-label="claro ou escuro">${ic('sol')}</button><button class="pc" data-a="cara" title="ajustes" aria-label="ajustes">${ic('cor')}</button>`;
function ir(v) { location.hash === '#' + v ? rota() : location.hash = v; }
function rota() { const v = location.hash.slice(1); tela = V[v] ? v : 'hoje'; document.querySelectorAll('[data-v]').forEach(s => s.hidden = s.dataset.v !== tela); scrollTo(0, 0); faixa(); desenha(); }
function faixa() {
  const v = V[tela], H = new Date().getHours(), ola = H < 5 || H >= 18 ? 'boa noite' : H < 12 ? 'bom dia' : 'boa tarde', n = nDia(hj()), s = semDe(hj());
  const tt = n < -1 ? `faltam <i>${-n} dias</i>` : n === -1 ? 'começa <i>amanhã</i>' : s > P.SEMANAS ? 'você <i>terminou!</i>' : `semana <i>${s} de ${P.SEMANAS}</i>`;
  $('faixa').innerHTML = `<div class="rasgo"><div><small>${h(tela === 'hoje' ? `${ola}, ${cfg().nome}` : v[4])}</small><h1>${tela === 'hoje' ? tt : it(v[3])}</h1></div><span class="ad a">${ADESIVOS[v[1]]}</span><span class="ad b2">${ADESIVOS[v[2]]}</span></div>`;
  document.querySelectorAll('#rail [data-ir]').forEach(b => b.dataset.ir === tela ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); $('mtodas').className = 'cel' + (MENU.indexOf(tela) >= NOCEL ? ' oncel' : '');
}
const listaEx = (t, s) => P.TREINOS[t].ex.map(k => { const d = dose(k, s); return `<div class="item"><div><b>${P.EX[k].n}</b><span class="m">${d.t}${d.o ? ' · ' + h(d.o) : ''}</span></div><button class="b" data-a="ver" data-x="${k}|${s}">ver</button></div>`; }).join('');
function corpoDia(d) { // o que fazer num dia do plano
  const q = oque(d), s = semDe(d), ok = dia(d).t, fut = d > hj(), feito = ok ? `<p class="tag" style="align-self:flex-start">feito ✓</p><button class="b" style="align-self:flex-start" data-a="desfaz" data-x="${d}">desmarcar</button>` : '';
  if (q === 'desc') return `<h2>dia de <i>folga</i></h2><p>O músculo fica forte descansando. ${nDS(d) === 6 ? 'Bom dia pra fazer o mercado e adiantar o frango e os legumes da semana.' : 'Se quiser, alonga uns 5 minutos.'}</p>`;
  if (q === 'anda') return `<h2>caminhada de <i>${P.ANDA[s - 1]} minutos</i></h2><p>Num ritmo em que você consegue conversar, mas não cantar. Se chover, vale marchar no lugar ou dançar em casa.</p>${feito || (fut ? '' : `<button class="b p" data-a="andei" data-x="${d}">fiz a caminhada</button>`)}`;
  return `<h2>treino ${q}: ${it(P.TREINOS[q].n)}</h2><p class="m">uns ${minutos(q, s)} minutos, com aquecimento e pausas</p><div>${listaEx(q, s)}</div>${feito || (fut ? '' : `<button class="b p" data-a="treinar" data-x="${q}|${s}|${d}">começar treino</button><button class="b" style="align-self:flex-start" data-a="fiz" data-x="${q}|${d}">já fiz, só marcar</button>`)}`;
}
const TELAS = {
  hoje() {
    const n = nDia(hj()), s = semAgora(), d = dia(hj());
    $('hojet').innerHTML = n < 0 ? `<h2>até ${DS[nDS(cfg().ini)]}, dia <i>${fmt(doDia(cfg().ini), { day: 'numeric', month: 'long' })}</i></h2><p class="m">só pra deixar tudo pronto:</p><div>${P.PREPARO.map((t, i) => `<div class="item">${ck('prep', i, D.prep?.f?.[i], t)}<div><b ${risca(D.prep?.f?.[i])}>${t}</b></div></div>`).join('')}</div>` : n >= P.SEMANAS * 7 ? `<h2>8 semanas <i>completas!</i></h2><p>Refaz os testes de força na evolução e compara. Pra continuar, dá pra recomeçar o plano ou repetir a semana 8.</p><button class="b p" data-a="inicio">escolher um novo começo</button>` : corpoDia(hj());
    const [t, x] = P.PASSOS[s - 1], ok = D['passo-' + s]?.f; $('passo').innerHTML = `<b>passo da semana ${s}</b><h2>${t}</h2><p>${x}</p><button class="b" data-a="passo" data-x="${s}">${ok ? 'consegui ✓' : 'consegui essa semana'}</button>`;
    const r = ref(s, nDS(hj())); $('hojec').innerHTML = (n < 0 ? '<p class="m">ideia do cardápio, se já quiser ir provando</p>' : '') + P.REF.map(([k, q]) => `<div class="rfe">${ck('comi', k, d.r[k], q)}<button class="edt" data-a="troca" data-x="${P.QUAL(s)}-${nDS(hj())}-${k}"><span class="m">${q}</span><b>${h(r[k])}</b></button></div>`).join('');
    const c = Math.max(cfg().copos, d.agua); $('agt').textContent = `${d.agua} de ${cfg().copos} copos`; $('copos').innerHTML = Array.from({ length: c }, (_, i) => `<button data-a="agua" data-x="${i + 1}" aria-label="${pl(i + 1, 'copo', 'copos')}" aria-pressed="${i < d.agua}"><svg viewBox="0 0 30 40"><path d="M4 4h22l-3 32H7z" fill="${i < d.agua ? '#8ec9ee' : 'var(--creme)'}" stroke="${i < d.agua ? '#4d93c4' : 'var(--mut)'}" stroke-width="2" stroke-linejoin="round"/></svg></button>`).join('');
    $('corpo').innerHTML = ['bem', 'cansada', 'dolorida', 'dor forte'].map(q => `<button class="b" data-a="corpo" data-x="${q}" aria-pressed="${d.corpo === q}">${q}</button>`).join('');
    $('corpot').textContent = { cansada: 'Hoje pode fazer só uma série de cada. Conta igual.', dolorida: 'Dor muscular leve é normal. Uma caminhada curta costuma ajudar. Se ainda doer pra se mexer, troca o treino por folga.', 'dor forte': 'Hoje não treina. Se a dor for na junta, piorar ou não passar em uns dias, procura atendimento.' }[d.corpo] || '';
  },
  plano() {
    let o = '<i class="v"></i>' + DS.map(q => `<span>${q.slice(0, 3)}</span>`).join('');
    for (let s = 1; s <= P.SEMANAS; s++) o += `<b>semana ${s}</b>` + DS.map((_, n) => { const d = dataDe(s, n), q = oque(d), ok = dia(d).t; return `<button class="${ok ? 'ok' : { anda: 'a', desc: '' }[q] ?? 't'} ${d === hj() ? 'hj' : ''}" data-a="dia" data-x="${d}" aria-label="${fmt(doDia(d), { day: 'numeric', month: 'long' })}: ${curto(q)}${ok ? ', feito' : ''}">${ok ? '✓' : { anda: P.ANDA[s - 1] + "'", desc: '–' }[q] || q}<small>${fmt(doDia(d), { day: 'numeric', month: 'numeric' })}</small></button>`; }).join('');
    $('sems').innerHTML = o; const at = P.fase(semAgora());
    $('fases').innerHTML = P.NFASE.map((n, f) => { const s = f * 2 + 1; return `<div class="card"><span class="tag">semanas ${s} e ${s + 1}${nDia(hj()) >= 0 && f === at ? ' · agora' : ''}</span><h2 style="font-size:24px;margin:8px 0">${it('*' + n + '*')}</h2><p>3 treinos de uns ${Math.min(...'ABC'.split('').map(t => minutos(t, s)))} a ${Math.max(...'ABC'.split('').map(t => minutos(t, s)))} minutos</p><p>2 caminhadas, até ${P.ANDA[s]} minutos</p><p class="m" style="margin-top:6px">agachamento: ${dose('agacha', s).t}</p></div>`; }).join('');
  },
  exercicios() { const s = semAgora(); $('exs').innerHTML = Object.keys(P.EX).map(k => `<div class="card"><header><h2>${P.EX[k].n}</h2></header><p class="m">${P.EX[k].onde} · treino ${Object.keys(P.TREINOS).filter(t => P.TREINOS[t].ex.includes(k)).join(' e ')}</p>${fig(k)}<p><b>na semana ${s}:</b> ${dose(k, s).t}</p><button class="b" style="margin-top:10px" data-a="ver" data-x="${k}|${s}">como fazer</button></div>`).join(''); },
  comida() {
    const c = vc ?? P.QUAL(semAgora()), s = [1, 3, 6][c], g = semAgora(); $('passos').innerHTML = P.PASSOS.map(([t, x], i) => `<div class="item" ${i + 1 === g ? 'style="outline:2px solid var(--c)"' : ''}>${ck('passo', i + 1, D['passo-' + (i + 1)]?.f, t)}<div><b>${i + 1}. ${t}</b><span class="m">${x}</span></div></div>`).join('');
    abas('cards', c); $('card7').innerHTML = DS.map((n, i) => { const r = ref(s, i); return `<div class="card"><header><h2>${n}</h2></header>${P.REF.map(([k, q]) => `<button class="edt" data-a="troca" data-x="${c}-${i}-${k}" style="padding:5px 0"><span class="m">${q}${D[`troca-${c}-${i}-${k}`] ? ' · trocado' : ''}</span><b style="display:block;font-weight:500;overflow-wrap:anywhere">${h(r[k])}</b></button>`).join('')}</div>`; }).join('');
    $('nao').innerHTML = cfg().nao.map((n, i) => `<button class="b r" data-a="tiranao" data-x="${i}" aria-label="Tirar ${h(n)}">${h(n)} ✕</button>`).join('') || '<span class="m">nada na lista</span>';
    $('recs').innerHTML = P.RECEITAS.map(([t, x]) => `<div class="card"><h2 style="margin-bottom:8px">${it(t)}</h2><p>${x}</p></div>`).join('');
  },
  mercado() {
    const c = vc ?? P.QUAL(semAgora()), f = D['feira-' + c]?.f || {}, l = itens(c); abas('mcards', c); $('mcont').textContent = `${l.filter(q => f[q.n]).length} de ${l.length}`;
    const g = {}; l.forEach(q => (g[q.s] ||= []).push(q)); $('mlista').innerHTML = Object.entries(g).map(([s, v]) => `<div class="card"><header><h2>${s}</h2></header>${v.map(q => `<div class="item">${ck('pega', q.n, f[q.n], q.n)}<div><b ${risca(f[q.n])}>${h(q.n)}</b></div>${q.id ? xis(q.id, q.n) : ''}</div>`).join('')}</div>`).join('');
  },
  evolucao() {
    const ds = lista('dia'), tr = ds.filter(q => 'ABC'.includes(q.t) && q.t).length, an = ds.filter(q => q.t === 'anda').length, com = {}; ds.filter(q => q.t).forEach(q => { const s = semDe(q.id.slice(4)); com[s] = (com[s] || 0) + 1; });
    $('nums').innerHTML = [['am', 'treinos feitos', tr, 'de 24 no plano'], ['lil', 'caminhadas', an, 'de 16 no plano'], ['am', 'semanas com 3 dias ou mais', Object.values(com).filter(n => n >= 3).length, 'de 8 semanas']].map(([k, a, n, b]) => `<div class="num ${k}"><span>${a}</span><b>${p2(n)}</b><span>${b}</span></div>`).join('');
    $('testes').innerHTML = P.TESTES.map(([k, n, u]) => { const l = lista('teste').filter(q => q.t === k).sort((a, b) => a.d.localeCompare(b.d)), z = l.at(-1), p = l[0]; return `<div class="item"><div><b>${n}</b><span class="m">${z ? `${z.v} ${u} em ${fmt(doDia(z.d), { day: 'numeric', month: 'short' })}${l.length > 1 ? ` · no começo eram ${p.v}` : ''}` : 'ainda não fez'}</span></div><button class="b" data-a="testa" data-x="${k}">anotar</button></div>`; }).join('');
    const ps = lista('peso').sort((a, b) => b.d.localeCompare(a.d)), kg = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1 }) + ' kg';
    $('pesos').innerHTML = ps.slice(0, 10).map((q, i) => { const a = ps[i + 1], z = a && Math.round((q.v - a.v) * 10) / 10; return `<div class="item"><div><b>${kg(q.v)}</b><span class="m">${q.ini ? 'mais ou menos, antes de começar' : fmt(doDia(q.d), { day: 'numeric', month: 'long' })}${a ? ` · ${z ? (z > 0 ? '+' : '') + kg(z) : 'igual'}` : ''}</span></div>${xis(q.id, 'peso')}</div>`; }).join('') || '<p class="m">nada anotado ainda</p>';
  }
};
const fig = k => `<div class="fig">${[0, 1].map(i => `<figure>${P.figura(k, i)}${P.EX[k].cap[i]}</figure>`).join('')}</div>`, itens = c => [...Object.entries(P.MERCADO[c]).flatMap(([s, v]) => v.map(n => ({ n, s }))), ...lista('extra').map(q => ({ n: q.n, s: 'também quero', id: q.id }))];
const abas = (id, c) => $(id).innerHTML = P.NCARD.map((n, i) => `<button class="b" data-a="card" data-x="${i}" aria-pressed="${i === c}">${n}</button>`).join('');
function desenha() { TELAS[tela](); }

/* ---------- treino guiado ---------- */
const mmss = s => s >= 60 ? `${Math.floor(s / 60)}:${p2(s % 60)}` : String(s), resta = () => T.fim ? Math.max(0, Math.ceil((T.fim - Date.now()) / 1000)) : T.l[T.i].seg;
function toca() {
  clearInterval(tic); const e = T.l[T.i], prox = T.l.slice(T.i + 1).find(q => q.q !== 'pausa'); let c = '';
  if (e.q === 'ex') c = `<h2>${P.EX[e.k].n}</h2><p class="m">série ${e.i} de ${e.de}${e.lado ? ' · ' + e.lado : ''}</p>${fig(e.k)}${e.seg ? '<div class="gde" id="rel2"></div>' : `<div class="gde">${e.d.q}</div><p>repetições${P.EX[e.k].lados ? ' de cada lado' : ''}</p>`}${e.d.o ? `<p><b>${h(e.d.o)}</b></p>` : ''}<details><summary style="justify-content:center">como fazer</summary><ol class="pas">${P.EX[e.k].como.map(q => `<li>${q}</li>`).join('')}</ol></details>`;
  else c = `<h2>${e.q === 'pausa' ? 'descansa' : e.n}</h2><div class="gde" id="rel2"></div><p>${e.txt || (prox ? 'depois: ' + (prox.k ? P.EX[prox.k].n : prox.n) : '')}</p>`;
  const fim = T.i === T.l.length - 1, liga = e.seg && e.q !== 'pausa';
  jan(`<div class="play"><div class="barra" role="img" aria-label="etapa ${T.i + 1} de ${T.l.length}"><s style="width:${Math.round(T.i / T.l.length * 100)}%"></s></div>${c}<div class="l">${T.i ? '<button class="b" data-a="tvolta">voltar</button>' : ''}${liga ? '<button class="b p" data-a="tliga" id="tl">iniciar tempo</button>' : ''}<button class="b ${liga ? '' : 'p'}" data-a="tvai">${fim ? 'terminar treino' : e.q === 'pausa' ? 'já descansei' : e.q === 'ex' && !e.seg ? 'fiz' : 'próximo'}</button></div><div class="l"><button class="b r" data-a="fecha">sair</button></div></div>`);
  $('dlg').scrollTop = 0; if (e.q === 'pausa' && !T.fim) T.fim = Date.now() + e.seg * 1000; mostra(); if (T.fim) tic = setInterval(mostra, 250);
}
function mostra() {
  if (!T || !$('dlg').open) return clearInterval(tic); const r = resta(), e = T.l[T.i]; if ($('rel2')) $('rel2').textContent = mmss(r); if ($('tl')) $('tl').hidden = !!T.fim;
  if (T.fim && !r) { clearInterval(tic); try { navigator.vibrate?.(300); } catch { } if (e.q === 'pausa') passa(1); else if ($('rel2')) $('rel2').textContent = 'foi!'; }
}
function passa(n) { T.fim = 0; T.i = Math.max(0, T.i + n); toca(); }
$('dlg').addEventListener('close', () => { clearInterval(tic); tema(); });

const ACT = {
  fecha() { $('dlg').close(); }, parar() { ocupado?.abort(); }, tema() { ls.s('tema-n', document.documentElement.dataset.t === 'noite' ? 'light' : 'dark'); tema(); },
  todas() { jan(`<h2 style="font-size:26px;margin-bottom:14px">todas as <i>telas</i></h2><div class="menu">${MENU.map(k => `<button class="b" data-ir="${k}" ${k === tela ? 'aria-current="page"' : ''}>${ic(k)}${V[k][0]}</button>`).join('')}<button class="b" data-a="tema">${ic('sol')}claro ou escuro</button><button class="b" data-a="cara">${ic('cor')}ajustes</button></div><button class="b" data-a="fecha" style="margin-top:14px">fechar</button>`); },
  cara() { const c = cfg(); let cor = c.cor; const d = jan(`<h2 style="font-size:28px;margin-bottom:14px">meus <i>ajustes</i></h2><div class="sw">${['#1f7a4d', ...CORES].map(q => `<button data-c="${q}" style="background:${q}" aria-label="Cor ${q}" aria-pressed="${q === cor}"></button>`).join('')}</div><label>como te chamo<input class="f" id="cn" value="${h(c.nome)}"></label><label>copos de água por dia<input class="f" id="cc" type="number" min="1" max="20" value="${c.copos}"></label><div class="l"><button class="b p" id="cok">salvar</button><button class="b" data-a="fecha">cancelar</button></div>`);
    d.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cor = b.dataset.c; document.documentElement.style.setProperty('--c', cor); d.querySelectorAll('[data-c]').forEach(k => k.setAttribute('aria-pressed', k === b)); }); $('cok').onclick = () => { salvar('cfg', { ...c, kind: 'cfg', cor, nome: $('cn').value.trim() || c.nome, copos: Math.min(20, Math.max(1, Math.round(+$('cc').value) || c.copos)) }).catch(() => 0); d.close(); faixa(); }; },
  inicio() { campos('quando começa?', 'salvar', [['d', 'escolhe um dia (o plano sempre abre numa segunda)', cfg().ini, 'date']], o => { const d = doDia(o.d), k = (8 - d.getDay()) % 7; salvar('cfg', { ...cfg(), kind: 'cfg', ini: iso(mais(d, k)) }).catch(() => 0); faixa(); if (k) diz('coloquei na segunda seguinte'); }); },
  dia(d) { jan(`<p class="m">${fmt(doDia(d), { weekday: 'long', day: 'numeric', month: 'long' })}</p><div class="treinao" style="margin-top:6px">${corpoDia(d)}</div><button class="b" data-a="fecha" style="margin-top:14px">fechar</button>`); },
  ver(q) { const [k, s] = par(q), e = P.EX[k], d = dose(k, +s); jan(`<h2 style="font-size:28px">${e.n}</h2><p class="m">${e.onde}</p>${fig(k)}<p style="margin-bottom:10px"><b>${d.t}</b>${d.o ? ' · ' + h(d.o) : ''}</p><ol class="pas">${e.como.map(t => `<li>${t}</li>`).join('')}</ol><p class="av"><b>erro comum:</b> ${e.erro}</p><p class="av"><b>tá difícil?</b> ${e.facil}</p><button class="b" data-a="fecha" style="margin-top:8px">fechar</button>`); },
  treinar(q) { const [t, s, d] = q.split('|'); if (T?.k !== q) T = { k: q, t, d, l: etapas(t, +s), i: 0, fim: 0 }; toca(); },
  tvai() { if (T.i < T.l.length - 1) return passa(1); const { t, d } = T; T = null; $('dlg').close(); mudaDia(d, { t }); diz('treino feito! bebe água e come direitinho'); }, tvolta() { passa(T.l[T.i - 1].q === 'pausa' ? -2 : -1); }, tliga() { T.fim = Date.now() + T.l[T.i].seg * 1000; toca(); },
  fiz(q) { const [t, d] = q.split('|'); $('dlg').close(); mudaDia(d, { t }); }, andei(d) { $('dlg').close(); mudaDia(d, { t: 'anda' }); }, desfaz(d) { $('dlg').close(); mudaDia(d, { t: '' }); },
  prep(i) { const f = { ...D.prep?.f }; f[i] = !f[i]; salvar('prep', { kind: 'prep', f }); }, passo(s) { salvar('passo-' + s, { kind: 'passo', f: !D['passo-' + s]?.f }); },
  comi(k) { const r = { ...dia(hj()).r }; r[k] = !r[k]; mudaDia(hj(), { r }); }, agua(q) { mudaDia(hj(), { agua: dia(hj()).agua === +q ? q - 1 : +q }); }, corpo(q) { mudaDia(hj(), { corpo: dia(hj()).corpo === q ? '' : q }); },
  card(i) { vc = +i; desenha(); }, tiranao(i) { salvar('cfg', { ...cfg(), kind: 'cfg', nao: cfg().nao.filter((_, k) => k !== +i) }); },
  troca(id) {
    const [c, n, k] = id.split('-'), dc = 'troca-' + id, a = ref([1, 3, 6][c], +n)[k], nr = P.REF.find(q => q[0] === k)[1]; jan(`<form id="jf"><h2 style="font-size:24px;margin-bottom:14px">${nr} de ${DS[n]}</h2><input class="f" id="jv" maxlength="160" aria-label="Refeição" value="${h(a)}" required><div class="l" style="margin-top:14px"><button class="b p">salvar</button><button type="button" class="b" id="jia">me dá uma ideia</button>${D[dc] ? '<button type="button" class="b" id="jo">voltar a original</button>' : ''}<button type="button" class="b" data-a="fecha">fechar</button></div></form>`);
    $('jf').onsubmit = e => { e.preventDefault(); const t = $('jv').value.trim(); if (t && t !== a) salvar(dc, { kind: 'troca', txt: t }).catch(() => 0); $('dlg').close(); }; if ($('jo')) $('jo').onclick = () => { apagar(dc); $('dlg').close(); };
    $('jia').onclick = async () => { const atual = $('jv').value, r = await ia('pensando numa troca...', `Sugira UMA opção de ${nr} para trocar por: "${atual}". Pessoa brasileira, iniciante, acostumada a comer só arroz e carne, quer comer melhor aos poucos, comida simples e barata. ${k === 'a' || k === 'j' ? 'Mantenha arroz e uma proteína, com um legume ou verdura fácil.' : ''} Nunca use: ${['feijão', ...cfg().nao].join(', ')}. Responda só com a refeição, em português, minúsculas, até 90 caracteres, sem explicação.`); if (r && $('jv')) $('jv').value = r.trim().split('\n')[0].slice(0, 160); };
  },
  pega(n) { const c = vc ?? P.QUAL(semAgora()), f = { ...D['feira-' + c]?.f }; f[n] ? delete f[n] : f[n] = 1; salvar('feira-' + c, { kind: 'feira', f }); }, zera() { const c = vc ?? P.QUAL(semAgora()); salvar('feira-' + c, { kind: 'feira', f: {} }); },
  async copialista() { const c = vc ?? P.QUAL(semAgora()), f = D['feira-' + c]?.f || {}; try { await navigator.clipboard.writeText(itens(c).filter(q => !f[q.n]).map(q => '- ' + q.n).join('\n')); diz('lista copiada'); } catch { diz('não consegui copiar daqui'); } },
  testa(k) { const [, n, u] = P.TESTES.find(q => q[0] === k); campos(n, 'anotar', [['v', `quantas ${u}`.replace('quantas segundos', 'quantos segundos'), '', '', '10']], o => { const v = Math.round(+o.v.replace(',', '.')); if (!(v > 0 && v < 1000)) { diz('coloca um número'); return false; } salvar('teste-' + uid(), { kind: 'teste', at: Date.now(), t: k, d: hj(), v }).catch(() => 0); }); },
  apagar(id) { certeza('apagar isso?', () => apagar(id)); }
};
const FORM = {
  nao() { const n = $('nc-n').value.trim().toLowerCase(); if (!n) return false; if (!cfg().nao.includes(n)) salvar('cfg', { ...cfg(), kind: 'cfg', nao: [...cfg().nao, n] }).catch(() => 0); },
  extra() { const n = $('mx-n').value.trim(); if (!n) return false; salvar('extra-' + uid(), { kind: 'extra', at: Date.now(), n }).catch(() => 0); },
  peso() { const v = Math.round(parseFloat($('ps-v').value.replace(',', '.')) * 10) / 10; if (!(v >= 25 && v <= 300)) { diz('coloca o peso em quilos, tipo 54,2'); return false; } salvar('peso-' + uid(), { kind: 'peso', at: Date.now(), v, d: $('ps-d').value || hj() }).catch(() => 0); }
};
addEventListener('click', e => { const b = e.target.closest('[data-a],[data-ir]'); if (!b) return; if (b.dataset.ir) { if ($('dlg').open) $('dlg').close(); return ir(b.dataset.ir); } Promise.resolve(ACT[b.dataset.a]?.(b.dataset.x)).catch(() => 0); });
addEventListener('submit', e => { const f = e.target, k = f.dataset.f; if (!k) return; e.preventDefault(); if (!pronto) return diz('ainda abrindo seus dados'); if (FORM[k]() !== false) f.reset(); });
addEventListener('hashchange', rota);

/* ---------- começo ---------- */
const usa = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
tema(); rota(); setInterval(() => { if (!document.hidden && tela === 'hoje') { faixa(); desenha(); } }, 60000);
usa('sample').then(s => sample = s);
(async () => {
  const [db, user] = await Promise.all([usa('db'), usa('user')]), id = db && await user?.id();
  if (!id) { try { D = JSON.parse(ls.g('saude') || '{}'); } catch { } pronto = true; faixa(); desenha(); diz('aberto fora do Claude: o que você fizer fica só neste aparelho'); return; }
  col = db.collection('data/users/' + id); const t = setTimeout(() => diz('seus dados estão demorando pra abrir...', true), 10000);
  col.onSnapshot(s => { if (s.metadata.hasPendingWrites) return; const N = {}; s.docs.forEach(d => N[d.id] = d.data()); for (const k in pend) D[k] ? N[k] = D[k] : delete N[k]; const pri = !pronto; D = N; if (pri && !s.metadata.fromCache) { pronto = true; clearTimeout(t); diz(''); } tema(); faixa(); desenha(); }, () => { clearTimeout(t); pronto = false; diz('perdi a conexão com seus dados. recarrega a página', true); });
})();
