/* Simulados CFS/27 · app estático sem dependências. */
(() => {
'use strict';

const K = { banco: 'pcfs.banco', historico: 'pcfs.historico', atual: 'pcfs.atual', vistas: 'pcfs.vistas' };
const LET = ['A', 'B', 'C', 'D'];
const DISC = Object.fromEntries(EDITAL.disciplinas.map(d => [d.id, d]));
const TOTAL = EDITAL.disciplinas.reduce((s, d) => s + d.qtd, 0);
const APP = document.getElementById('app');
const PROVA_DATA = new Date('2027-01-17T08:00:00-03:00');

// ---------- utilidades ----------
const ler = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const gravar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (a, t) => (t ? Math.round((a / t) * 1000) / 10 : 0);
const hms = s => { s = Math.max(0, Math.floor(s)); return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(v => String(v).padStart(2, '0')).join(':'); };
const emb = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const historico = () => ler(K.historico, []);
const vistas = () => new Set(ler(K.vistas, []));
const andamento = () => { const p = ler(K.atual, null); return p && !p.finalizada ? p : null; };
const vazio = msg => { APP.innerHTML = `<section class="card"><p>${esc(msg)}</p></section>`; };
const barras = itens => itens.map(([rot, v, extra = '']) =>
  `<div class="barra-linha"><span>${esc(rot)}</span><div class="barra"><i style="width:${Math.min(100, v)}%"></i></div><b>${v.toFixed(1)}% <small>${esc(extra)}</small></b></div>`).join('');
const DESC = p => p.modo === 'completo' ? 'Simulado completo (60 questões)'
  : p.modo === 'disciplina' ? `Simulado · ${DISC[p.disc].nome}` : 'Treino de questões erradas';
const textoTempo = p => p.duracao ? 'Tempo restante: ' + hms(p.duracao - (Date.now() - p.inicio) / 1000) : 'Sem limite de tempo';

// ---------- banco ----------
let BANCO = [], INVALIDAS = 0;

function validar(lista) {
  return lista.filter(q => {
    const ok = q && q.id && DISC[q.disciplina] && q.assunto && q.enunciado &&
      Array.isArray(q.alternativas) && q.alternativas.length === 4 && LET.includes(q.correta);
    if (!ok) INVALIDAS++;
    return ok;
  });
}

async function carregarBanco() {
  let b = ler(K.banco, null);
  if (b === null) {
    try { const r = await fetch('banco.json', { cache: 'no-store' }); if (r.ok) b = await r.json(); } catch { /* sem banco.json */ }
  }
  INVALIDAS = 0;
  BANCO = validar(Array.isArray(b) ? b : []);
}

// ---------- geração (sem repetição, reforço por erro) ----------
function taxaErroPorAssunto() {
  const m = {};
  for (const p of historico()) for (const q of p.questoes) {
    const r = (m[q.assunto] ||= { t: 0, e: 0 });
    r.t++; if (p.respostas[q.i] !== q.correta) r.e++;
  }
  const out = {};
  for (const k in m) out[k] = m[k].e / m[k].t;
  return out;
}

function gerarQuestoes({ modo, disc, dificeis }) {
  const vistasSet = vistas(), erro = taxaErroPorAssunto();
  const alvo = modo === 'completo' ? EDITAL.disciplinas : [DISC[disc]];
  const escolhidas = [], avisos = [];
  for (const d of alvo) {
    const pool = BANCO.filter(q => q.disciplina === d.id && (!dificeis || q.dificuldade === 'dificil'));
    const grupos = {};
    for (const q of emb(pool.filter(x => !vistasSet.has(x.id)))) (grupos[q.assunto] ||= []).push(q);
    // assuntos com mais erros primeiro, intercalando assuntos para variar o conteúdo
    const ordem = Object.keys(grupos).sort((a, b) => (erro[b] || 0) - (erro[a] || 0));
    const inter = []; let resta = true;
    while (resta) { resta = false; for (const a of ordem) if (grupos[a].length) { inter.push(grupos[a].shift()); resta = true; } }
    let pick = inter.slice(0, d.qtd);
    const falta = d.qtd - pick.length;
    if (falta > 0) {
      const reaproveitar = emb(pool.filter(x => vistasSet.has(x.id))).slice(0, falta);
      if (pick.length + reaproveitar.length < d.qtd)
        return { erro: `${d.nome}: o banco tem ${pool.length} questão(ões) disponível(is) e são necessárias ${d.qtd}. Importe mais questões em "Banco".` };
      avisos.push(`${d.nome}: ${reaproveitar.length} questão(ões) reaproveitada(s), pois não há inéditas suficientes.`);
      pick = pick.concat(reaproveitar.map(x => ({ ...x, reutilizada: true })));
    }
    escolhidas.push(...pick);
  }
  return { questoes: escolhidas, avisos };
}

// embaralha alternativas para evitar memorizar a posição da letra
function montarProva(lista) {
  return lista.map((x, i) => {
    const ordem = x.embaralhar === false ? [0, 1, 2, 3] : emb([0, 1, 2, 3]);
    const original = LET.indexOf(x.correta);
    return {
      i, qid: x.id, disc: x.disciplina, assunto: x.assunto, dif: x.dificuldade || 'medio',
      enunciado: x.enunciado, alternativas: ordem.map(o => x.alternativas[o]),
      correta: LET[ordem.indexOf(original)],
      explicacao: x.explicacao || '', fundamentacao: x.fundamentacao || '', fonte: x.fonte || '',
      comentarioAlternativas: x.comentarioAlternativas || '', dica: x.dica || '', reutilizada: !!x.reutilizada
    };
  });
}

function criarProva({ questoes, modo, disc = null, dificeis = false, cronometrada = true, avisos = [] }) {
  if (andamento()) {
    alert('Já existe uma prova em andamento. Continue-a ou descarte-a antes de iniciar outra.');
    location.hash = '#/prova'; route(); return;
  }
  const n = questoes.length;
  const prova = {
    id: Date.now().toString(36), modo, disc, dificeis, cronometrada, inicio: Date.now(),
    duracao: cronometrada ? Math.round(EDITAL.duracaoMin * 60 * n / TOTAL) : null,
    questoes: montarProva(questoes), respostas: {}, revisao: {}, tempo: {}, atual: 0, finalizada: false, avisos
  };
  gravar(K.atual, prova);
  location.hash = '#/prova'; route();
}

function iniciarDoFormulario(modo) {
  const disc = modo === 'disciplina' ? document.getElementById('f-disc').value : null;
  const dificeis = !!document.getElementById('f-dif')?.checked;
  const cronometrada = document.getElementById('f-cron')?.checked !== false;
  if (andamento()) return criarProva({ questoes: [], modo });
  const r = gerarQuestoes({ modo, disc, dificeis });
  if (r.erro) return APP.insertAdjacentHTML('afterbegin', `<div class="card erro">${esc(r.erro)}</div>`);
  criarProva({ questoes: r.questoes, modo, disc, dificeis, cronometrada, avisos: r.avisos });
}

function erradasUnicas() {
  const map = new Map();
  for (const p of historico()) for (const q of p.questoes) {
    if (p.respostas[q.i] !== q.correta) {
      map.set(q.qid, { id: q.qid, disciplina: q.disc, assunto: q.assunto, dificuldade: q.dif, enunciado: q.enunciado,
        alternativas: q.alternativas, correta: q.correta, explicacao: q.explicacao, fundamentacao: q.fundamentacao,
        fonte: q.fonte, dica: q.dica, comentarioAlternativas: q.comentarioAlternativas });
    } else map.delete(q.qid);
  }
  return [...map.values()];
}

// ---------- prova ----------
let relogio = null;
function iniciarRelogio() {
  clearInterval(relogio);
  relogio = setInterval(() => {
    const p = andamento();
    if (!p || location.hash !== '#/prova') return;
    p.tempo[p.atual] = (p.tempo[p.atual] || 0) + 1;
    const el = document.getElementById('tempo');
    if (el) el.textContent = textoTempo(p);
    gravar(K.atual, p);
    if (p.duracao && (Date.now() - p.inicio) / 1000 >= p.duracao) finalizar(true);
  }, 1000);
}

function corrigir(p) {
  const n = p.questoes.length;
  let acertos = 0, erros = 0, brancos = 0;
  const porDisc = {}, porAssunto = {};
  p.questoes.forEach((q, i) => {
    const r = p.respostas[i];
    const d = (porDisc[q.disc] ||= { t: 0, a: 0 });
    const s = (porAssunto[q.assunto] ||= { t: 0, a: 0 });
    d.t++; s.t++;
    if (!r) brancos++;
    else if (r === q.correta) { acertos++; d.a++; s.a++; }
    else erros++;
  });
  const tempoTotal = Object.values(p.tempo || {}).reduce((x, y) => x + y, 0);
  let nf = null, habilitado = null;
  if (p.modo === 'completo') {
    const P = porDisc.PT?.a || 0, M = porDisc.MAT?.a || 0, C = porDisc.CP?.a || 0;
    habilitado = { PT: P >= 10, MAT: M >= 10, CP: C >= 10 }; // 5 pontos = 10 acertos por matéria
    const bruta = ((P * 0.5) * 3 + (M * 0.5) * 2 + (C * 0.5) * 5) / 10;
    nf = Object.values(habilitado).every(Boolean) ? Math.round(bruta * 100) / 100 : 0;
  }
  return { acertos, erros, brancos, pctAcerto: pct(acertos, n), nf, habilitado, porDisc, porAssunto,
    tempoTotal, tempoMedio: n ? Math.round(tempoTotal / n) : 0 };
}

function finalizar(automatico = false) {
  const p = andamento();
  if (!p) return;
  const respondidas = Object.keys(p.respostas).length;
  if (!automatico && !confirm(`Confirmar a finalização da prova?\n\nRespondidas: ${respondidas} de ${p.questoes.length}.\nApós confirmar, a prova será encerrada definitivamente.`)) return;
  p.finalizada = true;
  const resumo = corrigir(p);
  const h = historico(); h.push({ ...p, resumo }); gravar(K.historico, h);
  gravar(K.vistas, [...new Set([...vistas(), ...p.questoes.map(q => q.qid)])]);
  localStorage.removeItem(K.atual);
  location.hash = '#/resultado/' + p.id; route();
}

// ---------- telas ----------
function viewHome() {
  const h = historico(), a = andamento();
  const dias = Math.max(0, Math.ceil((PROVA_DATA - Date.now()) / 86400000));
  const media = h.length ? (h.reduce((s, p) => s + p.resumo.pctAcerto, 0) / h.length).toFixed(1) + '%' : '—';
  const melhor = h.length ? Math.max(...h.map(p => p.resumo.pctAcerto)).toFixed(1) + '%' : '—';
  APP.innerHTML = `
    <section class="card hero">
      <div><h1>Preparação CFS/27 · PMESP</h1>
      <p>Simulados no estilo Vunesp, com base no Edital DEC-22/24/26. Material de estudo não oficial.</p></div>
      <div class="contagem"><strong>${dias}</strong><span>dias para a prova (17/01/2027)</span></div>
    </section>
    ${TOTAL > BANCO.length ? `<div class="card aviso">Banco atual: ${BANCO.length} questão(ões) válida(s). Um simulado completo exige ${TOTAL}. <a href="#/banco">Importar questões</a></div>` : ''}
    <section class="botoes">
      <a class="btn principal" href="#/novo">Iniciar novo simulado</a>
      ${a ? '<a class="btn principal" href="#/prova">Continuar estudando</a>' : ''}
      <a class="btn" href="#/revisao">Revisar questões erradas</a>
      <a class="btn" href="#/disciplina">Simulado por disciplina</a>
      <a class="btn" href="#/desempenho">Meu desempenho</a>
      <a class="btn" href="#/edital">Conteúdo do edital</a>
      <a class="btn" href="#/historico">Meu histórico</a>
    </section>
    <section class="stats">
      <div class="card"><span>Simulados realizados</span><strong>${h.length}</strong></div>
      <div class="card"><span>Média geral de acertos</span><strong>${media}</strong></div>
      <div class="card"><span>Melhor resultado</span><strong>${melhor}</strong></div>
      <div class="card"><span>Questões no banco</span><strong>${BANCO.length}</strong></div>
    </section>
    ${h.length ? `<section class="card"><h3>Evolução por semana</h3>${barras(evolucaoSemanal())}</section>` : ''}`;
}

function evolucaoSemanal() {
  const g = {};
  for (const p of historico()) {
    const d = new Date(p.inicio); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    (g[d.toLocaleDateString('pt-BR')] ||= []).push(p.resumo.pctAcerto);
  }
  return Object.entries(g).map(([k, v]) => [`Semana de ${k}`, v.reduce((a, b) => a + b, 0) / v.length, `${v.length} simulado(s)`]);
}

function viewConfig(modo) {
  const disc = modo === 'disciplina';
  APP.innerHTML = `
  <section class="card">
    <h2>${disc ? 'Simulado por disciplina' : 'Novo simulado completo'}</h2>
    ${disc
      ? `<label>Disciplina<select id="f-disc">${EDITAL.disciplinas.map(d => `<option value="${d.id}">${esc(d.nome)} (${d.qtd} questões)</option>`).join('')}</select></label>`
      : `<p>60 questões: 20 de Língua Portuguesa (peso 3), 20 de Matemática e Raciocínio Lógico (peso 2) e 20 de Conhecimentos Profissionais (peso 5). Tempo: 3h30.</p>`}
    <label class="check"><input type="checkbox" id="f-dif"> Somente questões difíceis (se houver no banco)</label>
    <label class="check"><input type="checkbox" id="f-cron" checked> Cronometrada</label>
    <button class="principal" data-acao="iniciar" data-modo="${modo}">Gerar e iniciar prova</button>
    <p class="nota">Questões já usadas em simulados anteriores não se repetem enquanto houver inéditas no banco. Banco atual: ${BANCO.length} questão(ões).</p>
  </section>`;
}

function viewProva() {
  const p = andamento();
  if (!p) {
    APP.innerHTML = `<section class="card"><h2>Nenhuma prova em andamento</h2><a class="btn principal" href="#/novo">Iniciar novo simulado</a></section>`;
    return;
  }
  const q = p.questoes[p.atual], n = p.questoes.length;
  const grade = p.questoes.map((x, i) => `<button class="q ${p.respostas[i] !== undefined ? 'resp' : ''} ${p.revisao[i] ? 'rev' : ''} ${i === p.atual ? 'atual' : ''}" data-acao="ir" data-v="${i}" aria-label="Questão ${i + 1}">${i + 1}</button>`).join('');
  APP.innerHTML = `
  <div class="card topo-prova">
    <strong>${esc(DESC(p))}</strong>
    <span id="tempo" class="tempo">${esc(textoTempo(p))}</span>
    <span>Respondidas: ${Object.keys(p.respostas).length}/${n}</span>
    <span><a href="#/">Sair (a prova fica salva)</a> · <button data-acao="descartar">Descartar</button></span>
  </div>
  <div class="prova">
    <aside class="card">
      <div class="grid">${grade}</div>
      <div class="legenda"><span class="q resp"></span>respondida <span class="q"></span>não respondida <span class="q rev"></span>revisão</div>
    </aside>
    <article class="card">
      <div class="meta">Questão ${p.atual + 1} de ${n} · ${esc(DISC[q.disc].nome)} · ${esc(q.assunto)}</div>
      <p class="enunciado">${esc(q.enunciado)}</p>
      <div class="alts">${q.alternativas.map((t, k) => `<button class="alt ${p.respostas[p.atual] === LET[k] ? 'sel' : ''}" data-acao="resp" data-v="${LET[k]}"><b>${LET[k]})</b> ${esc(t)}</button>`).join('')}</div>
      <div class="acoes">
        <button data-acao="nav" data-v="-1">← Anterior</button>
        <button data-acao="limpar">Limpar resposta</button>
        <button data-acao="rev">${p.revisao[p.atual] ? 'Desmarcar revisão' : 'Marcar para revisão'}</button>
        <button data-acao="nav" data-v="1">Próxima →</button>
      </div>
      <button class="perigo" data-acao="finalizar">Finalizar prova</button>
      <p class="nota">Atalhos: teclas A–D para responder, ← e → para navegar. As respostas são salvas automaticamente. O gabarito só aparece após a finalização.</p>
    </article>
  </div>`;
}

function viewResultado(id) {
  const p = historico().find(x => x.id === id);
  if (!p) return vazio('Resultado não encontrado.');
  const r = p.resumo;
  const discItens = Object.entries(r.porDisc).map(([k, v]) => [DISC[k].nome, pct(v.a, v.t), `${v.a}/${v.t}`]);
  const assItens = Object.entries(r.porAssunto).map(([k, v]) => [k, pct(v.a, v.t), `${v.a}/${v.t}`]);
  const comp = historico().slice(-6).map(x => [new Date(x.inicio).toLocaleDateString('pt-BR'), x.resumo.pctAcerto, `${x.resumo.acertos}/${x.questoes.length}`]);
  const nfTxt = r.nf === null ? 'Não se aplica (simulado parcial)' : r.nf.toFixed(2).replace('.', ',');
  const gab = p.questoes.map((q, i) => {
    const resp = p.respostas[i], ok = resp === q.correta;
    return `<article class="card gab ${ok ? 'ok' : resp ? 'nok' : 'branco'}">
      <h3>Questão ${i + 1} · ${esc(DISC[q.disc].nome)} · ${esc(q.assunto)}${q.reutilizada ? ' · reaproveitada' : ''}</h3>
      <p class="enunciado">${esc(q.enunciado)}</p>
      <ul class="alts-r">${q.alternativas.map((t, k) => `<li class="${LET[k] === q.correta ? 'correta' : ''} ${LET[k] === resp && !ok ? 'marcada-errada' : ''}"><b>${LET[k]})</b> ${esc(t)}</li>`).join('')}</ul>
      <p><b>Sua resposta:</b> ${resp || 'não respondida'} · <b>Alternativa correta:</b> ${q.correta} · <b>Tempo:</b> ${p.tempo[i] || 0}s</p>
      <p><b>Explicação:</b> ${esc(q.explicacao) || '—'}</p>
      ${q.fundamentacao ? `<p><b>Fundamentação:</b> ${esc(q.fundamentacao)}</p>` : ''}
      ${q.comentarioAlternativas ? `<p><b>Por que as demais estão erradas:</b> ${esc(q.comentarioAlternativas)}</p>` : ''}
      ${q.fonte ? `<p><b>Fonte oficial:</b> ${esc(q.fonte)}</p>` : ''}
      <p><b>Para não errar de novo:</b> ${esc(q.dica) || 'Releia o enunciado e confronte cada alternativa com o dispositivo legal ou conceito.'}</p>
    </article>`;
  }).join('');
  APP.innerHTML = `
  <section class="card">
    <h2>Resultado · ${esc(DESC(p))}</h2>
    <p>${new Date(p.inicio).toLocaleString('pt-BR')}</p>
    <div class="stats">
      <div class="card"><span>Acertos</span><strong>${r.acertos}</strong></div>
      <div class="card"><span>Erros</span><strong>${r.erros}</strong></div>
      <div class="card"><span>Não respondidas</span><strong>${r.brancos}</strong></div>
      <div class="card"><span>Aproveitamento</span><strong>${r.pctAcerto}%</strong></div>
      <div class="card"><span>Nota final (edital)</span><strong>${nfTxt}</strong>${r.nf === 0 ? '<small>Abaixo de 5 pontos em alguma matéria (eliminatório)</small>' : ''}</div>
      <div class="card"><span>Tempo total</span><strong>${hms(r.tempoTotal)}</strong></div>
      <div class="card"><span>Tempo médio/questão</span><strong>${r.tempoMedio}s</strong></div>
    </div>
    <h3>Desempenho por disciplina</h3>${barras(discItens)}
    <h3>Desempenho por assunto</h3>${barras(assItens)}
    <h3>Comparação com simulados anteriores</h3>${barras(comp)}
  </section>
  <h2>Gabarito comentado</h2>${gab}`;
}

function viewHistorico() {
  const h = historico();
  APP.innerHTML = `<section class="card"><h2>Meu histórico</h2>${h.length ? `
    <table><thead><tr><th>Data</th><th>Simulado</th><th>Acertos</th><th>%</th><th>NF</th><th>Tempo</th><th></th></tr></thead>
    <tbody>${[...h].reverse().map(p => `<tr><td>${new Date(p.inicio).toLocaleString('pt-BR')}</td><td>${esc(DESC(p))}</td>
      <td>${p.resumo.acertos}/${p.questoes.length}</td><td>${p.resumo.pctAcerto}%</td><td>${p.resumo.nf ?? '—'}</td>
      <td>${hms(p.resumo.tempoTotal)}</td><td><a href="#/resultado/${p.id}">Ver gabarito</a></td></tr>`).join('')}</tbody></table>`
    : '<p>Nenhum simulado concluído ainda.</p>'}</section>`;
}

function viewRevisao() {
  const lista = erradasUnicas();
  APP.innerHTML = `<section class="card"><h2>Revisar questões erradas</h2>
    <p>${lista.length} questão(ões) errada(s) no histórico (a mais recente tentativa de cada uma).</p>
    ${lista.length ? '<button class="principal" data-acao="treinar-erradas">Treinar estas questões</button>' : ''}</section>
    ${lista.map(q => `<article class="card"><b>${esc(DISC[q.disciplina].nome)} · ${esc(q.assunto)}</b>
      <p class="enunciado">${esc(q.enunciado)}</p>
      <p><b>Correta:</b> ${q.correta}) ${esc(q.alternativas[LET.indexOf(q.correta)])}</p>
      <p>${esc(q.explicacao)}</p></article>`).join('')}`;
}

function viewDesempenho() {
  const h = historico();
  if (!h.length) return vazio('Ainda não há simulados concluídos para analisar.');
  const porDisc = {}, porAss = {}, tempos = [];
  let tTotal = 0, qTotal = 0;
  for (const p of h) for (const q of p.questoes) {
    const ok = p.respostas[q.i] === q.correta, t = p.tempo[q.i] || 0;
    const d = (porDisc[q.disc] ||= { t: 0, a: 0 }); d.t++; if (ok) d.a++;
    const s = (porAss[q.assunto] ||= { t: 0, a: 0 }); s.t++; if (ok) s.a++;
    tempos.push({ enunciado: String(q.enunciado).slice(0, 110), assunto: q.assunto, t });
    tTotal += t; qTotal++;
  }
  const dispDisc = Object.entries(porDisc).map(([k, v]) => [DISC[k].nome, pct(v.a, v.t), `${v.a}/${v.t}`]);
  const fracos = Object.entries(porAss).filter(([, v]) => v.t >= 2 && v.a / v.t < 0.5)
    .map(([k, v]) => [k, pct(v.a, v.t), `${v.a}/${v.t}`]).sort((x, y) => x[1] - y[1]).slice(0, 8);
  const dominadas = dispDisc.filter(x => x[1] >= 70).map(x => x[0]);
  const atencao = dispDisc.filter(x => x[1] < 50).map(x => x[0]);
  const lentas = tempos.sort((a, b) => b.t - a.t).slice(0, 5);
  APP.innerHTML = `
  <section class="card"><h2>Meu desempenho</h2>
    <p>Tempo médio por questão: <b>${qTotal ? Math.round(tTotal / qTotal) : 0}s</b></p>
    <h3>Por disciplina</h3>${barras(dispDisc)}
    <h3>Evolução por semana</h3>${barras(evolucaoSemanal())}
    <h3>Assuntos com dificuldade recorrente (menos de 50%)</h3>
    ${fracos.length ? barras(fracos) : '<p class="nota">Nenhum assunto com dificuldade recorrente até agora.</p>'}
    <h3>Disciplinas dominadas (70% ou mais)</h3><p>${dominadas.length ? dominadas.map(esc).join(', ') : '—'}</p>
    <h3>Disciplinas que precisam de atenção (menos de 50%)</h3><p>${atencao.length ? atencao.map(esc).join(', ') : '—'}</p>
    <h3>Questões que você mais demorou para responder</h3>
    <ol>${lentas.map(x => `<li>${esc(x.assunto)} · ${x.t}s · <span class="nota">${esc(x.enunciado)}…</span></li>`).join('')}</ol>
    <p class="nota">Os assuntos com mais erros entram com prioridade nos próximos simulados, sem excluir os demais conteúdos.</p>
  </section>`;
}

function viewEdital() {
  const cont = {};
  for (const q of BANCO) cont[q.assunto] = (cont[q.assunto] || 0) + 1;
  APP.innerHTML = `
  <section class="card"><h2>${esc(EDITAL.concurso)}</h2>
    <p><b>Edital:</b> ${esc(EDITAL.edital)} · <b>Banca:</b> ${esc(EDITAL.banca)} · <b>Questões:</b> ${EDITAL.questoes} (${EDITAL.alternativas} alternativas) · <b>Tempo:</b> 3h30</p>
    <p><b>Nota final:</b> NF = [(P×0,5)×3 + (M×0,5)×2 + (C×0,5)×5] / 10, com mínimo de 5 pontos em cada matéria.</p>
    <h3>Calendário</h3><table>${EDITAL.calendario.map(([d, t]) => `<tr><td>${esc(d)}</td><td>${esc(t)}</td></tr>`).join('')}</table>
    <p class="aviso card">Os pesos e as quantidades são do edital. A distribuição por assunto é uma sugestão do app.</p>
  </section>
  ${EDITAL.disciplinas.map(d => {
    const cob = d.topicos.filter(t => cont[t]).length;
    return `<section class="card"><h3>${esc(d.nome)} · ${d.qtd} questões · peso ${d.peso}</h3>
      <p>Cobertura do banco: ${cob}/${d.topicos.length} tópicos (${pct(cob, d.topicos.length)}%)</p>
      <ul>${d.topicos.map(t => `<li>${esc(t)} <span class="chip">${cont[t] || 0} questão(ões)</span></li>`).join('')}</ul></section>`;
  }).join('')}`;
}

function viewBanco() {
  const porDisc = {};
  for (const q of BANCO) porDisc[q.disciplina] = (porDisc[q.disciplina] || 0) + 1;
  const schema = `{
  "id": "PT-0001",
  "disciplina": "PT" | "MAT" | "CP",
  "assunto": "Crase",                      // deve ser igual a um tópico de edital.js
  "dificuldade": "facil" | "medio" | "dificil",
  "enunciado": "…",
  "alternativas": ["…", "…", "…", "…"],   // exatamente 4
  "correta": "B",
  "explicacao": "…",
  "fundamentacao": "Art. 5º, LXI, CF/88",
  "fonte": "Texto vigente de … (indicar a versão consultada)",
  "comentarioAlternativas": "…",
  "dica": "…",
  "embaralhar": true                        // false se a alternativa citar letras
}`;
  APP.innerHTML = `<section class="card"><h2>Banco de questões</h2>
    <p>Questões válidas: <b>${BANCO.length}</b> · Ignoradas por formato inválido: <b>${INVALIDAS}</b></p>
    ${EDITAL.disciplinas.map(d => `<p>${esc(d.nome)}: ${porDisc[d.id] || 0} (mínimo para um simulado: ${d.qtd})</p>`).join('')}
    <label>Importar questões (lista JSON)<textarea id="json" rows="10" placeholder='[ { ... }, { ... } ]'></textarea></label>
    <button class="principal" data-acao="importar">Importar</button>
    <button class="perigo" data-acao="limpar-banco">Remover banco importado</button>
    <h3>Formato de cada questão</h3><pre>${esc(schema)}</pre>
    <p class="nota">Também é possível publicar um arquivo <code>banco.json</code> junto ao site. Ele é usado quando não há banco importado.</p>
  </section>`;
}

async function importarBanco() {
  const txt = document.getElementById('json').value.trim();
  let arr;
  try { arr = JSON.parse(txt); } catch { return alert('JSON inválido. Verifique vírgulas e aspas.'); }
  if (!Array.isArray(arr)) return alert('O conteúdo deve ser uma lista (array) de questões.');
  gravar(K.banco, arr);
  await carregarBanco();
  alert(`Banco atualizado: ${BANCO.length} válidas, ${INVALIDAS} ignoradas.`);
  route();
}

async function limparBanco() { localStorage.removeItem(K.banco); await carregarBanco(); route(); }

// ---------- roteamento e eventos ----------
const ROTAS = {
  '': viewHome, novo: () => viewConfig('completo'), disciplina: () => viewConfig('disciplina'),
  prova: viewProva, resultado: id => viewResultado(id), historico: viewHistorico,
  revisao: viewRevisao, desempenho: viewDesempenho, edital: viewEdital, banco: viewBanco
};

function route() {
  const partes = (location.hash || '#/').slice(2).split('/');
  (ROTAS[partes[0]] || viewHome)(partes[1]);
  document.querySelectorAll('header nav a').forEach(a => a.classList.toggle('ativo', a.getAttribute('href') === '#/' + partes[0]));
  if (partes[0] === 'prova') iniciarRelogio();
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-acao]');
  if (!el) return;
  const a = el.dataset.acao, v = el.dataset.v;
  const p = andamento();
  switch (a) {
    case 'ir': if (p) p.atual = +v; break;
    case 'nav': if (p) p.atual = Math.min(Math.max(p.atual + +v, 0), p.questoes.length - 1); break;
    case 'resp': if (p) p.respostas[p.atual] = v; break;
    case 'limpar': if (p) delete p.respostas[p.atual]; break;
    case 'rev': if (p) { if (p.revisao[p.atual]) delete p.revisao[p.atual]; else p.revisao[p.atual] = true; } break;
    case 'finalizar': return finalizar(false);
    case 'descartar': if (confirm('Descartar a prova em andamento? Essa ação não pode ser desfeita.')) localStorage.removeItem(K.atual); break;
    case 'iniciar': return iniciarDoFormulario(el.dataset.modo);
    case 'treinar-erradas': {
      const l = erradasUnicas();
      if (!l.length) return alert('Nenhuma questão errada registrada ainda.');
      return criarProva({ questoes: l, modo: 'revisao', cronometrada: false });
    }
    case 'importar': return importarBanco();
    case 'limpar-banco': return limparBanco();
    default: return;
  }
  if (p && ['ir', 'nav', 'resp', 'limpar', 'rev'].includes(a)) gravar(K.atual, p);
  route();
});

document.addEventListener('keydown', e => {
  if (location.hash !== '#/prova' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const p = andamento();
  if (!p) return;
  const k = e.key.toUpperCase();
  if (LET.includes(k)) p.respostas[p.atual] = k;
  else if (e.key === 'ArrowRight') p.atual = Math.min(p.atual + 1, p.questoes.length - 1);
  else if (e.key === 'ArrowLeft') p.atual = Math.max(p.atual - 1, 0);
  else return;
  gravar(K.atual, p); route();
});

window.addEventListener('hashchange', route);
carregarBanco().then(route);
})();