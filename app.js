"use strict";
// Maestro de bolso: lê os projetos (repositórios com o tópico "maestro") e o estado que as sessões gravam na branch
// maestro-estado; os botões abrem o app do Claude já no repositório certo, com a mensagem pronta.
const API = "https://api.github.com";
const $ = s => document.querySelector(s);
const tela = $("#bTela"), modal = $("#bJanela");
const guardado = (k, v) => v === undefined ? localStorage.getItem("bolso." + k) : (v === null ? localStorage.removeItem("bolso." + k) : localStorage.setItem("bolso." + k, v));
const ENTRADA = "projetos-novos";
const PROJETO_PADRAO = "maestro";   // projeto aberto ao iniciar o app (os chats da tela inicial vão para <conta>/maestro)
const SEM_SINAL_MIN = 20;   // "trabalhando" sem atualização há mais que isso vira "sem sinal"

let usuario = "", projetos = [], aberto = null, detalhe = null, carregando = false, relogio = null;

const ICONES = {
  voltar: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  atualizar: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  tema: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor"/>',
  abrir: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  mais: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  falar: '<path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  relogio: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path class="pt" d="M12 13V8.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 13l3 2M9.5 3h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};
const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[n]}</svg>`;

// ------------------------------------------------------------------ GitHub
// "Entrar com GitHub": GitHub App só de leitura; o intermediário (Cloudflare Worker) troca o código pela chave
const LOGIN = {cliente: "Iv23li8Jzgpn97eJxt4V", app: "maestro-de-bolso-gasouma", url: "https://maestro-bolso-login.gasoumagamer.workers.dev"};
const loginPronto = () => !LOGIN.cliente.startsWith("__");
const voltaLogin = () => location.origin + location.pathname.replace(/index\.html$/, "");
// conta dona desta página (<conta>.github.io): é a única que pode usar o "Entrar com GitHub" (o GitHub App é privado)
const DONO_PAGINA = /\.github\.io$/i.test(location.hostname) ? location.hostname.split(".")[0].toLowerCase() : "";
const SO_DONO = "O Entrar com GitHub funciona só para a conta dona deste app. Para a sua conta, use a chave só de leitura logo abaixo (3 passos).";

function entrarComGitHub() {
  const st = crypto.randomUUID(); sessionStorage.setItem("bolso.estadoLogin", st);
  location.href = `https://github.com/login/oauth/authorize?client_id=${LOGIN.cliente}&redirect_uri=${encodeURIComponent(voltaLogin())}&state=${st}`;
}
function guardarChaves(d) {
  if (!d.access_token) throw new Error(d.error_description || d.error || "O GitHub não entregou a chave.");
  guardado("token", d.access_token); guardado("modo", "app");
  if (d.refresh_token) guardado("renovar", d.refresh_token);
  guardado("expira", d.expires_in ? String(Date.now() + d.expires_in * 1000) : null);
}
async function pedirLogin(caminho, corpo) {
  const r = await fetch(LOGIN.url + caminho, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(corpo)});
  return r.json();
}
let renovando = null;
async function renovarChave() {   // a chave do app vale 8 h; o refresh token (6 meses) troca por outra sem pedir nada
  if (guardado("modo") !== "app" || !guardado("renovar")) return false;
  renovando ||= pedirLogin("/renovar", {refresh_token: guardado("renovar")}).then(d => { guardarChaves(d); return true; }).catch(() => false).finally(() => { renovando = null; });
  return renovando;
}
async function concluirLogin() {   // volta do GitHub com ?code=…
  const q = new URLSearchParams(location.search), code = q.get("code");
  if (!code && q.get("error")) {   // o GitHub recusou (ex.: app privado de outra conta) ou a pessoa cancelou
    history.replaceState(null, "", voltaLogin());
    telaChave(q.get("error") === "access_denied" ? "O acesso não foi autorizado. " + SO_DONO : SO_DONO);
    return true;
  }
  if (!code) return false;
  history.replaceState(null, "", voltaLogin());
  const st = sessionStorage.getItem("bolso.estadoLogin"); sessionStorage.removeItem("bolso.estadoLogin");
  if (!q.get("installation_id") && (!st || st !== q.get("state"))) { telaChave("O login foi interrompido. Toque em Entrar com GitHub de novo."); return true; }
  tela.innerHTML = `<div class="bCard bVazio"><p class="bTexto">Entrando…</p></div>`;
  try {
    guardarChaves(await pedirLogin("/token", {code}));
    // login e instalação num fluxo só: sem o app instalado nos repositórios, segue direto para a instalação;
    // ao confirmar, o GitHub volta para cá com outro código e o login termina sozinho
    const inst = await gh("/user/installations").catch(() => ({total_count: 1}));
    if (inst.total_count === 0 && DONO_PAGINA) {
      const eu = await gh("/user").catch(() => null);
      if (eu && eu.login.toLowerCase() !== DONO_PAGINA) {   // o app é privado: outra conta não consegue instalar
        ["token", "renovar", "expira", "modo"].forEach(k => guardado(k, null));
        telaChave(`Você entrou como ${eu.login}. ` + SO_DONO);
        return true;
      }
    }
    if (inst.total_count === 0 && !q.get("installation_id")) {
      tela.innerHTML = `<div class="bCard bVazio"><p class="bTexto">Falta dar acesso aos projetos. Abrindo a instalação no GitHub: escolha <b>All repositories</b> e toque em <b>Install</b>.</p></div>`;
      location.href = `https://github.com/apps/${LOGIN.app}/installations/new`;
      return true;
    }
    const u = await gh("/user"); usuario = u.login; guardado("usuario", usuario);
    carregarLista(true).then(agendar); modalGuia(true);
  } catch (e) { guardado("token", null); telaChave("Não deu para entrar: " + e.message); }
  return true;
}

// sem internet o fetch falha com um TypeError em inglês ("Failed to fetch"): vira uma mensagem que orienta
const SEM_REDE = "Sem conexão com o GitHub. Confira a internet e toque em Atualizar.";
const buscar = (url, opc) => fetch(url, opc).catch(() => { const e = new Error(SEM_REDE); e.rede = true; throw e; });
async function gh(caminho, {cru = false, nulo404 = false} = {}, tentou = false) {
  if (guardado("modo") === "app" && Number(guardado("expira") || 0) - Date.now() < 5 * 60e3) await renovarChave();
  const r = await buscar(API + caminho, {cache: "no-store", headers: {
    Authorization: "Bearer " + guardado("token"), "X-GitHub-Api-Version": "2022-11-28",
    Accept: cru ? "application/vnd.github.raw+json" : "application/vnd.github+json"}});
  if (r.status === 404 && nulo404) return null;
  if (r.status === 401 && !tentou && await renovarChave()) return gh(caminho, {cru, nulo404}, true);
  if (r.status === 401) { const e = new Error("O acesso ao GitHub expirou. Entre de novo."); e.chave = true; throw e; }
  if (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0") throw new Error("O GitHub pediu uma pausa (limite de consultas). Tente de novo em alguns minutos.");
  if (!r.ok) throw new Error(`O GitHub respondeu ${r.status} em ${caminho.split("?")[0]}.`);
  return cru ? r.text() : r.json();
}
const estadoDe = async repo => {
  const t = await gh(`/repos/${repo}/contents/.maestro/estado.json?ref=maestro-estado`, {cru: true, nulo404: true});
  try { return t ? JSON.parse(t) : null; } catch { return null; }
};
// GraphQL do GitHub (mesma chave): lista as refs ordenadas por data e lê vários arquivos num pedido só
async function ghql(query, variables = {}, tentou = false) {
  if (guardado("modo") === "app" && Number(guardado("expira") || 0) - Date.now() < 5 * 60e3) await renovarChave();
  const r = await buscar(API + "/graphql", {method: "POST", cache: "no-store", headers: {
    Authorization: "Bearer " + guardado("token"), "Content-Type": "application/json"}, body: JSON.stringify({query, variables})});
  if (r.status === 401 && !tentou && await renovarChave()) return ghql(query, variables, true);
  if (r.status === 401) { const e = new Error("O acesso ao GitHub expirou. Entre de novo."); e.chave = true; throw e; }
  if (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0") throw new Error("O GitHub pediu uma pausa (limite de consultas). Tente de novo em alguns minutos.");
  if (!r.ok) throw new Error(`O GitHub respondeu ${r.status} na consulta.`);
  const j = await r.json();
  if (!j.data) throw new Error(j.errors?.[0]?.message || "Consulta ao GitHub sem resposta.");
  return j.data;
}

// chats de um projeto: cada sessão grava o próprio estado na branch maestro-chat/<sessão> (hook memoria.py);
// as sessões encerradas viram a tag maestro-arquivo/<sessão>, com o mesmo conteúdo
const CHATS = {}, CHATS_MS = 60e3;
const BLOBS = new Map();   // "<repo>@<oid>:<arquivo>" → JSON (o conteúdo de um commit nunca muda: guarda para sempre)
const lerJSON = t => { try { return t ? JSON.parse(t) : null; } catch { return null; } };
const REFS_Q = `query($o:String!,$n:String!){repository(owner:$o,name:$n){
  vivos:refs(refPrefix:"refs/heads/maestro-chat/",first:100,orderBy:{field:TAG_COMMIT_DATE,direction:DESC}){nodes{...R}}
  arquivo:refs(refPrefix:"refs/tags/maestro-arquivo/",first:100,orderBy:{field:TAG_COMMIT_DATE,direction:DESC}){nodes{...R}}
  retornos:object(expression:"HEAD:.maestro/retornos"){...on Tree{entries{name object{...on Blob{text}}}}}}}
fragment R on Ref{name target{...on Commit{oid committedDate} ...on Tag{target{...on Commit{oid committedDate}}}}}`;

async function blobs(full, pedidos) {   // pedidos: [{oid, arq}] → lê de uma vez (em lotes) o que ainda não está guardado
  const faltam = pedidos.filter(x => !BLOBS.has(`${full}@${x.oid}:${x.arq}`));
  const [o, n] = full.split("/");
  for (let i = 0; i < faltam.length; i += 40) {
    const lote = faltam.slice(i, i + 40);
    const campos = lote.map((x, k) => `b${k}:object(expression:${JSON.stringify(x.oid + ":" + x.arq)}){...on Blob{text isTruncated}}`).join(" ");
    const d = await ghql(`query($o:String!,$n:String!){repository(owner:$o,name:$n){${campos}}}`, {o, n});
    await Promise.all(lote.map(async (x, k) => {
      const b = d.repository?.[`b${k}`];
      let t = b?.text ?? null;
      if (b?.isTruncated) t = await gh(`/repos/${full}/contents/${x.arq}?ref=${x.oid}`, {cru: true, nulo404: true}).catch(() => null);
      BLOBS.set(`${full}@${x.oid}:${x.arq}`, lerJSON(t));
    }));
  }
  return pedidos.map(x => BLOBS.get(`${full}@${x.oid}:${x.arq}`) ?? null);
}

async function refsGraphQL(full) {
  const [o, n] = full.split("/");
  const d = (await ghql(REFS_Q, {o, n})).repository;
  if (!d) return {refs: [], retornos: {}};
  const alvo = t => t?.oid ? t : t?.target;
  const refs = [...(d.vivos?.nodes || []).map(x => ({x, tipo: "branch"})), ...(d.arquivo?.nodes || []).map(x => ({x, tipo: "tag"}))]
    .map(({x, tipo}) => ({sessao: x.name, tipo, oid: alvo(x.target)?.oid, data: alvo(x.target)?.committedDate})).filter(r => r.oid);
  const retornos = {};
  for (const e of d.retornos?.entries || []) if (/\.md$/i.test(e.name) && e.object?.text) retornos[slug(e.name.replace(/\.md$/i, ""))] = e.object.text;
  return {refs, retornos};
}
async function refsREST(full) {   // reserva, se a consulta GraphQL falhar: sem datas, só as 30 últimas de cada tipo
  const ler = async (pref, tipo) => ((await gh(`/repos/${full}/git/matching-refs/${pref}`, {nulo404: true}).catch(() => null)) || [])
    .slice(-30).map(r => ({sessao: r.ref.split("/").pop(), tipo, oid: r.object.sha, data: null}));
  const [a, b] = await Promise.all([ler("heads/maestro-chat/", "branch"), ler("tags/maestro-arquivo/", "tag")]);
  const refs = [...a, ...b];
  await Promise.all(refs.map(async r => {
    const k = `${full}@${r.oid}:.maestro/estado.json`;
    if (!BLOBS.has(k)) BLOBS.set(k, lerJSON(await gh(`/repos/${full}/contents/.maestro/estado.json?ref=${r.oid}`, {cru: true, nulo404: true}).catch(() => null)));
  }));
  return {refs, retornos: {}};
}

async function chatsDe(full, forcar = false) {
  const c = CHATS[full];
  if (c && !forcar && Date.now() - c.em < CHATS_MS) return c.lista;
  let r;
  try { r = await refsGraphQL(full); await blobs(full, r.refs.map(x => ({oid: x.oid, arq: ".maestro/estado.json"}))); }
  catch (e) { if (e.chave) throw e; r = await refsREST(full); }
  const porSessao = new Map();
  for (const ref of r.refs) {
    const e = BLOBS.get(`${full}@${ref.oid}:.maestro/estado.json`);
    if (!e?.chat) continue;
    const arquivado = ref.tipo === "tag" || !!e.chat.arquivado;
    const item = {...e, chat: {...e.chat, arquivado}, repo: full, sessao: ref.sessao, ref: ref.tipo, oid: ref.oid,
      atualizado: e.atualizado || ref.data};
    const ja = porSessao.get(item.sessao);   // a mesma sessão como branch e como tag: vale a arquivada
    if (!ja || (arquivado && !ja.chat.arquivado)) porSessao.set(item.sessao, item);
  }
  const lista = [...porSessao.values()].sort((a, b) => new Date(b.atualizado || 0) - new Date(a.atualizado || 0));
  CHATS[full] = {em: Date.now(), lista, retornos: r.retornos};
  return lista;
}

// agrupa as sessões por chat lógico (tipo + frente): a atual e o histórico (renovadas e arquivadas)
const slug = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ehPrincipal = e => e?.chat?.tipo === "principal";
// título para mostrar: sem os marcadores da 1ª mensagem ([Chat especializado: X], [Chat principal], [Renovação de …])
const tituloDe = (e, padrao) => String(e?.chat?.titulo || "").replace(/^(\s*\[(?:chat especializado|chat principal|renova[çc][ãa]o de)[^\]]*\])+\s*/i, "").trim()
  || (ehPrincipal(e) ? "" : e?.chat?.frente) || padrao;
const chaveChat = e => ehPrincipal(e) ? "principal" : "esp:" + slug(e.chat.frente || e.chat.titulo || e.sessao);
function agruparChats(lista) {
  const grupos = new Map();
  for (const e of lista || []) {
    const k = e.repo + "|" + chaveChat(e);
    if (!grupos.has(k)) grupos.set(k, {chave: k, repo: e.repo, principal: ehPrincipal(e), frente: ehPrincipal(e) ? "principal" : (e.chat.frente || ""), sessoes: []});
    grupos.get(k).sessoes.push(e);
  }
  return [...grupos.values()].map(g => {
    const s = g.sessoes.sort((a, b) => new Date(b.atualizado || 0) - new Date(a.atualizado || 0));
    const atual = s.find(e => !e.chat.arquivado) || s[0];
    const renovadas = new Set(s.map(e => e.chat.anterior).filter(Boolean));
    s.forEach(e => { e.marca = e === atual ? (e.chat.arquivado ? "Arquivado" : "") : renovadas.has(e.sessao) ? "Renovado" : e.chat.arquivado ? "Arquivado" : "Anterior"; });
    return {...g, atual, historico: s.filter(e => e !== atual), atualizado: atual.atualizado};
  }).sort((a, b) => (b.principal - a.principal) || new Date(b.atualizado || 0) - new Date(a.atualizado || 0));
}
// o chat principal "de agora": o mais recente não arquivado (senão, o mais recente)
const principalDe = lista => { const ps = (lista || []).filter(ehPrincipal); return ps.find(e => !e.chat.arquivado) || ps[0]; };
const acharSessao = (repo, sessao) => (CHATS[repo]?.lista || []).find(e => e.sessao === sessao);

function itemSessao(e, comProjeto, noGrupo) {
  const st = e.chat.arquivado ? "" : situacao(e).cls, p = comProjeto && projetos.find(x => x.repo.full_name === e.repo);
  const papel = noGrupo ? "" : ehPrincipal(e) ? "Chat principal" : `Especializado: ${e.chat.frente || "sem frente"}`;
  const sub = [papel, p ? nomeBonito(p.repo) : "", e.onde === "nuvem" ? "nuvem" : e.onde ? "PC" : "", quando(e.atualizado)].filter(Boolean).join(" · ");
  return `<button class="bItem bChat" data-acao="conversa" data-repo="${esc(e.repo)}" data-sessao="${esc(e.sessao)}">
    <i class="bPonto ${st}"></i><span>${esc(tituloDe(e, "Chat sem título"))}<small class="bSub">${esc(sub)}${e.chat.link ? "" : " · só no PC"}</small>${seloLimite(limDe(e))}</span>
    ${e.marca ? `<em class="bMarcaSessao">${esc(e.marca)}</em>` : ""}</button>`;
}
function itemGrupo(g, comProjeto) {
  const hist = g.historico.length ? `<details class="bHist" data-id="hist:${esc(g.chave)}"><summary>Histórico (${g.historico.length})</summary>
    ${g.historico.map(e => itemSessao(e, false, true)).join("")}</details>` : "";
  if (!g.principal) return `<div class="bGrupo">${itemSessao(g.atual, comProjeto)}${hist}</div>`;
  const e = g.atual, p = comProjeto && projetos.find(x => x.repo.full_name === e.repo), st = e.chat.arquivado ? "" : situacao(e).cls;
  const sub = [p ? nomeBonito(p.repo) : "", e.onde === "nuvem" ? "nuvem" : e.onde ? "PC" : "", quando(e.atualizado), e.chat.link ? "" : "só no PC"].filter(Boolean).join(" · ");
  return `<div class="bGrupo principal">
    <button class="bChatP" data-acao="conversa" data-repo="${esc(e.repo)}" data-sessao="${esc(e.sessao)}">
      <span class="bChatPTopo"><span class="seloMaestro">Maestro</span><span class="bChatPPapel">Chat principal</span><i class="bPonto ${st}"></i></span>
      <span class="bChatPTit">${esc(tituloDe(e, "Chat principal"))}</span>${seloLimite(limDe(e))}
      <small class="bSub">${esc(sub)}${e.marca ? ` · <b>${esc(e.marca)}</b>` : ""}</small></button>${hist}</div>`;
}

// ------------------------------------------------------------------ conversa de uma sessão
const CONV_MAX = 80;   // mostra as últimas; o resto fica atrás de um botão
let convAberta = null;
async function abrirConversa(repo, sessao, todas = false) {
  const e = acharSessao(repo, sessao) || (await chatsDe(repo).catch(() => []), acharSessao(repo, sessao));
  if (!e) return;
  convAberta = {repo, sessao};
  const g = agruparChats(CHATS[repo]?.lista).find(x => x.chave === repo + "|" + chaveChat(e));
  const p = projetos.find(x => x.repo.full_name === repo);
  const retorno = !ehPrincipal(e) && g?.atual === e && CHATS[repo]?.retornos?.[slug(e.chat.frente)];
  const papel = ehPrincipal(e) ? `<span class="placa">Chat principal</span><span class="seloMaestro">Maestro</span>`
    : `<span class="bChip">Especializado: ${esc(e.chat.frente || "sem frente")}</span>`;
  const sub = [p ? nomeBonito(p.repo) : "", e.onde ? (e.onde === "nuvem" ? "na nuvem" : "no PC") : "", e.chat.inicio ? "começou " + quando(e.chat.inicio) : "",
    "atualizado " + quando(e.atualizado)].filter(Boolean).join(" · ");
  const marca = e.marca ? `<span class="bChip">${esc(e.marca)}${e.chat.arquivado_em ? " " + quando(e.chat.arquivado_em) : ""}</span>` : e.chat.arquivado ? "" : chip(e);
  const irAtual = g && g.atual !== e ? `<button class="btn bBtn sec" data-acao="conversa" data-repo="${esc(repo)}" data-sessao="${esc(g.atual.sessao)}">Ver a sessão atual deste chat</button>` : "";
  abrirModal(`<div class="bConvTopo"><div class="bLinha">${papel}${marca}</div>
      <h2>${esc(tituloDe(e, "Chat sem título"))}</h2><p class="bSub" style="margin:0">${esc(sub)}</p></div>
    ${limDe(e) ? blocoLimite(limiteItem(repo, e)) : ""}
    ${retorno ? `<details class="bRetorno"><summary>Último retorno ao coordenador</summary><div class="md bTexto">${md(retorno)}</div></details>` : ""}
    <div class="bConvMsgs" id="bConv"><p class="bSub">Lendo a conversa…</p></div>
    <div class="bConvPe">${e.chat.link ? `<a class="btn bBtn" href="${esc(e.chat.link)}" target="_blank" rel="noopener">${ico("abrir")} Abrir no app do Claude</a>`
      : `<p class="bSub">Este chat ainda não está ligado ao celular. No Maestro do PC, abra Configuração, Chats no celular, e escolha PC e celular.</p>`}
      ${irAtual}<button class="btn bBtn sec" data-acao="fechar">Fechar</button></div>`, "bConv");
  const [conv] = await blobs(repo, [{oid: e.oid, arq: ".maestro/conversa.json"}]).catch(() => [undefined]);
  const alvo = $("#bConv");
  if (!alvo || convAberta?.sessao !== sessao) return;
  const msgs = conv?.mensagens || [];
  if (conv === undefined) { alvo.innerHTML = `<p class="bSub">Não deu para ler a conversa agora. Tente de novo em instantes.</p>`; return; }
  if (!conv) { alvo.innerHTML = `<p class="bTexto bConvVazia">Este chat é anterior à gravação das conversas, por isso o histórico dele não aparece aqui.</p>`; return; }
  if (!msgs.length) { alvo.innerHTML = `<p class="bTexto bConvVazia">Nenhuma mensagem gravada ainda.</p>`; return; }
  const vis = todas ? msgs : msgs.slice(-CONV_MAX);
  alvo.innerHTML = (vis.length < msgs.length ? `<button class="btn bBtn sec" data-acao="convTodas" data-repo="${esc(repo)}" data-sessao="${esc(sessao)}">Mostrar as ${msgs.length - vis.length} mensagens anteriores</button>` : "")
    + vis.map(m => m.papel === "usuario"
      ? `<div class="m u"><div class="bolha">${esc(m.texto)}</div></div>${m.quando ? `<p class="bQuando u">${esc(quando(m.quando))}</p>` : ""}`
      : `<div class="m a"><div class="bolha md">${md(m.texto || "")}</div></div>${m.quando ? `<p class="bQuando">${esc(quando(m.quando))}</p>` : ""}`).join("");
  if (!todas) { const card = alvo.closest(".bCard"); if (card) card.scrollTop = card.scrollHeight; }
}

const arquivo = (repo, nome) => gh(`/repos/${repo}/contents/${encodeURIComponent(nome)}`, {cru: true, nulo404: true});

// link que abre o app do Claude Code já no repositório, com a mensagem preenchida (é só tocar em enviar)
const linkClaude = (repo, msg) => `https://claude.ai/code/new?repo=${repo}&q=${encodeURIComponent(msg)}`;
const MSG_PRINCIPAL = "Retome este projeto como chat principal (orquestrador): leia o MEMORIA.md e o ESCOPO.md, diga em que pé estamos e qual é o próximo passo.";

// ------------------------------------------------------------------ utilidades
const nomeBonito = r => (r.description || "").replace(/\s*\(.*\)\s*$/, "").trim() || r.name.replace(/-/g, " ").replace(/^./, c => c.toUpperCase());
const ondeTxt = e => e.onde === "nuvem" ? "na nuvem" : "no PC";
function quando(iso) {
  if (!iso) return "";
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 50) return "agora";
  if (s < 3600) return `há ${Math.round(s / 60)} min`;
  if (s < 86400) return `há ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  return d === 1 ? "ontem" : `há ${d} dias`;
}
function situacao(e) {
  if (!e) return {cls: "", txt: "Sem sessão registrada"};
  const parado = (Date.now() - new Date(e.atualizado)) / 60000 > SEM_SINAL_MIN;
  if (e.status === "trabalhando" && !parado) {
    const n = e.ativos || 0;
    return {cls: "trab", txt: n ? `Trabalhando · ${n} agente${n > 1 ? "s" : ""}` : "Trabalhando"};
  }
  if (e.status === "trabalhando") return {cls: "", txt: "Sem sinal"};
  return {cls: "esp", txt: "Aguardando você"};
}
const chip = e => { const l = e?.chat?.arquivado ? null : limiteAtivo(e); if (l) return seloLimite(l); const s = situacao(e); return `<span class="bChip ${s.cls}"><i></i>${esc(s.txt)}</span>`; };
function progresso(etapas) {
  if (!etapas?.length) return "";
  const f = etapas.filter(x => x.status === "feita").length;
  return `<div class="bBarra" title="${f} de ${etapas.length} etapas"><i style="width:${Math.round(100 * f / etapas.length)}%"></i></div>`;
}
function aviso(txt, chave) {
  return `<div class="bCard bAviso"><p class="bTexto" style="margin:0">${esc(txt)}</p>${chave ? '<button class="btn bBtn" data-acao="chave">Cadastrar a chave de novo</button>'
    : '<button class="btn bBtn sec" data-acao="tentar">Tentar de novo</button>'}</div>`;
}

// ------------------------------------------------------------------ telas
const POR_QUE_GITHUB = `<p class="bTexto">No celular não existe o seu PC. Por isso tudo do Maestro mora no <b>GitHub</b>, em repositórios <b>privados</b>:
  cada projeto, a memória dele (MEMORIA.md), o plano e o andamento das sessões. O app do Claude trabalha nesses repositórios
  e o Maestro de bolso lê o que acontece neles. Sem o GitHub, o celular não teria onde encontrar nem guardar os projetos.</p>`;

const ETAPAS_GUIA = [
  ["Conta no GitHub", "É onde ficam os projetos e a memória, sempre em repositórios privados.",
    `<a href="https://github.com/signup" target="_blank" rel="noopener">Criar conta</a> (se ainda não tiver).`],
  ["App do Claude no GitHub, em todos os repositórios", "Sem isso as sessões do Claude no celular não enxergam os projetos privados.",
    `<a href="https://github.com/apps/claude/installations/new" target="_blank" rel="noopener">Instalar o app Claude no GitHub</a> e escolher <b>All repositories</b>.`],
  ["App do Claude no celular, com o Claude Code", "É nele que os chats acontecem; o Maestro de bolso abre o chat certo com a mensagem pronta.",
    `Instale o app do Claude, entre na sua conta e abra a área <b>Code</b> uma vez para ligar ao GitHub.`],
  ["Acesso só de leitura aos seus projetos", "O Maestro de bolso só lê os projetos, sem poder mudar nada. A chave fica só neste aparelho.",
    `Na sua conta: crie a chave do GitHub só de leitura (os 3 passos logo abaixo) e cole aqui. <b>Entrar com GitHub</b> é só para a conta dona deste app${DONO_PAGINA ? ` (<b>${DONO_PAGINA}</b>)` : ""}: na primeira vez ele segue para a instalação no GitHub (escolha <b>All repositories</b> e toque em <b>Install</b>).`],
];

function guiaHtml() {
  return `${POR_QUE_GITHUB}<ol class="bGuia">${ETAPAS_GUIA.map(([t, pq, como]) =>
    `<li><h4>${t}</h4><p class="bSub">Por quê: ${pq}</p>${como ? `<div class="bTexto">${como}</div>` : ""}</li>`).join("")}</ol>`;
}

function telaChave(erro = "") {
  pararRelogio();
  $("#fab").hidden = true;
  tela.innerHTML = `
  <div class="bCard">
    <h2>Configurar o Maestro de bolso</h2>
    ${guiaHtml()}
    <details open style="margin-top:12px"><summary class="bSub">Na sua conta do GitHub: colar uma chave só de leitura</summary>
      <ol class="bLista bTexto"><li>Toque em <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">criar a chave no GitHub</a>.</li>
      <li><b>Repository access</b>: <b>All repositories</b>. <b>Permissions</b> → <b>Contents</b> → <b>Read-only</b>.</li>
      <li><b>Generate token</b>, copie e cole aqui.</li></ol>
      <input class="bCampo" id="campoChave" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…">
      <button class="btn bBtn" id="salvarChave">Conectar com a chave</button></details>
    ${loginPronto() ? `<button class="btn bBtn sec" id="entrarGH" style="margin-top:12px">${ico("abrir")} Entrar com GitHub${DONO_PAGINA ? " (só a conta " + esc(DONO_PAGINA) + ")" : ""}</button>` : ""}
    ${erro ? `<p class="bTexto" style="color:var(--cobre)">${esc(erro)}</p>` : ""}
  </div>`;
  if ($("#entrarGH")) $("#entrarGH").onclick = entrarComGitHub;
  $("#salvarChave").onclick = async () => {
    const v = $("#campoChave").value.trim();
    if (!v) return $("#campoChave").focus();
    ["renovar", "expira"].forEach(k => guardado(k, null)); guardado("modo", "chave"); guardado("token", v);
    try { const u = await gh("/user"); usuario = u.login; guardado("usuario", usuario); carregarLista(true).then(agendar); modalGuia(true); }
    catch (e) { guardado("token", null); telaChave(e.chave ? "Essa chave não foi aceita. Confira se copiou inteira." : e.message); }
  };
}

// verificação: o que dá para conferir daqui (chave, projetos, entrada de projetos novos, andamento publicado)
async function verificar() {
  const itens = [];
  const ok = (bom, txt, dica = "") => itens.push(`<li class="${bom ? "feita" : ""}"><b>${bom ? "✓" : "!"}</b><span class="bTexto">${txt}${!bom && dica ? `<br><span class="bSub">${dica}</span>` : ""}</span></li>`);
  try {
    const app = guardado("modo") === "app";
    const [u, inst] = await Promise.all([gh("/user"), app ? gh("/user/installations").catch(() => ({total_count: 0})) : null, ultimaCarga]);
    ok(true, `Acesso aceito (conta ${esc(u.login)}).`);
    if (app) ok(inst.total_count > 0, "App Maestro de bolso instalado nos seus repositórios.",
      `Sem ele não dá para ler os projetos. <a href="https://github.com/apps/${LOGIN.app}/installations/new">Instalar agora</a> e escolher <b>All repositories</b>.`);
    const lista = projetos.filter(p => p.repo.name !== ENTRADA);
    ok(lista.length > 0, `${lista.length} projeto(s) do Maestro encontrados.`, app ? "Aparecem depois de instalar o app em <b>All repositories</b>." : "Confira na chave o <b>All repositories</b> e a permissão <b>Contents</b>.");
    ok(projetos.some(p => p.repo.name === ENTRADA), "Entrada de projetos novos (projetos-novos) pronta.", "Sem ela o botão Projeto novo não cria o repositório sozinho. No PC: Configuração do Maestro → Instalar o kit do Maestro.");
    const vivos = lista.filter(p => p.estado).length;
    ok(vivos > 0, `${vivos} projeto(s) já mostram o andamento das sessões.`, "Normal no começo: o andamento aparece depois da primeira sessão aberta em cada projeto.");
    if (lista[0]) {
      const r = await gh(`/repos/${lista[0].repo.full_name}/contents/MEMORIA.md`, {cru: true, nulo404: true}).then(() => true, () => false);
      ok(r, "Leitura dos arquivos dos projetos funcionando.", "Falta a permissão <b>Contents (Read-only)</b>.");
    }
  } catch (e) { ok(false, esc(e.message)); }
  return `<ul class="bEtapas">${itens.join("")}</ul>`;
}

async function modalGuia(acabouDeConectar = false) {
  abrirModal(`<h2>${acabouDeConectar ? "Conectado!" : "Como o Maestro funciona"}</h2>
    <h3>Verificação</h3><div id="bVerif"><p class="bSub">Conferindo…</p></div>
    <details ${acabouDeConectar ? "" : "open"}><summary><h3 style="display:inline">Etapas e por quê</h3></summary>${guiaHtml()}</details>
    <button class="btn bBtn" data-acao="fechar">${acabouDeConectar ? "Ver meus projetos" : "Fechar"}</button>`);
  const v = await verificar();
  const alvo = $("#bVerif"); if (alvo) alvo.innerHTML = v;
}

// rosquinha de tokens (a mesma do PC), com o "uso" que o app do PC manda no estado dos projetos
const numero = v => Number.isFinite(v) && v >= 0 && v < 1e15;
function usoMaisRecente() {
  return projetos.map(p => p.estado?.uso).filter(u => u && typeof u.dia === "string" && numero(u.tokens) && numero(u.lido_em))
    .sort((a, b) => b.lido_em - a.lido_em)[0];
}
const agentesAtivos = e => situacao(e).cls !== "trab" ? [] : (e.agentes || []).filter(g => g.ativos > 0 && typeof g.nome === "string");
// `estados` dizem quem trabalha (todos os projetos na lista, um só na tela dele); tokens e janelas são sempre os do PC inteiro
function rosca(estados) {
  const u = usoMaisRecente();
  if (!u) return `<p class="bSub">O uso de tokens ainda não chegou. Ele aparece quando o Maestro do PC está aberto e um chat de um projeto manda novidades.</p>`;
  const doDia = u.dia === new Date().toLocaleDateString("sv-SE");   // sv-SE: AAAA-MM-DD, como o PC grava
  const janelas = ["five_hour", "seven_day"].flatMap(nome => { const j = u.janelas?.[nome];   // vencida: o percentual já não vale
    return j && numero(j.pct) && numero(j.reset) && j.reset * 1000 > Date.now() ? [{nome, pct: j.pct, reset: j.reset}] : []; });
  const recente = e => Date.now() - new Date(e.atualizado) < 12 * 3600e3;   // chat parado há dias não chama ninguém
  const estado = estados.some(e => situacao(e).cls === "trab") ? "trabalhando"
    : estados.some(e => situacao(e).cls === "esp" && recente(e)) ? "esperando" : "parado";
  const ativos = estados.flatMap(agentesAtivos).slice(0, 7).map((g, i) => ({nome: g.nome, cor: corAgente(i)}));
  const tema = temaAtual();
  return `${rosquinha({tema, estado, tokens: doDia ? u.tokens : null, janelas, ativos})}
    <div class="bRoscaUso">${ladoUso(tema, janelas)}</div>
    <p class="bSub">${doDia ? "" : "Ainda sem a contagem de hoje. "}Números gravados no PC ${quando(u.lido_em * 1000)}</p>`;
}

function desenharLista(erro) {
  aberto = null;
  const lista = projetos.filter(p => p.repo.name !== ENTRADA);
  const novos = projetos.find(p => p.repo.name === ENTRADA);
  const ordem = [...lista].sort((a, b) => (situacao(b.estado).cls === "trab") - (situacao(a.estado).cls === "trab")
    || new Date(b.estado?.atualizado || b.repo.pushed_at) - new Date(a.estado?.atualizado || a.repo.pushed_at));
  const instalar = semInstalacao ? `<div class="bCard bAviso"><h2>Falta um passo</h2>
    <p class="bTexto">Você entrou, mas o app <b>Maestro de bolso</b> ainda não foi instalado nos seus repositórios. Sem isso o GitHub não deixa ele ler os projetos.</p>
    <a class="btn bBtn" href="https://github.com/apps/${LOGIN.app}/installations/new">${ico("abrir")} Instalar nos meus repositórios</a>
    <p class="bSub">No GitHub, escolha <b>All repositories</b> e toque em <b>Install</b>. Você volta para cá sozinho.</p></div>` : "";
  tela.innerHTML = faixaLimites() + instalar + (erro ? aviso(erro.message, erro.chave) : "") + (ordem.length ? `<div class="bCard bRosca">${rosca(lista.map(p => p.estado))}</div>` : "") +
    (ordem.length || semInstalacao ? ordem.map(p => `
    <button class="bCard${limitesDe(p.repo.full_name).length ? " comLimite" : ""}" data-abrir="${esc(p.repo.full_name)}">
      <div class="bLinha" style="justify-content:space-between"><h2>${esc(nomeBonito(p.repo))}</h2>${limitesDe(p.repo.full_name)[0] ? seloLimite(limitesDe(p.repo.full_name)[0].l) : chip(p.estado)}</div>
      ${progresso(p.estado?.etapas)}
      <p class="bSub" style="margin:2px 0 0">${limitesDe(p.repo.full_name)[0] ? "Pedido parado: " + esc((limitesDe(p.repo.full_name)[0].pedido || "sem pedido registrado").slice(0, 110)) + (limitesDe(p.repo.full_name).length > 1 ? ` (+${limitesDe(p.repo.full_name).length - 1} chat${limitesDe(p.repo.full_name).length > 2 ? "s" : ""})` : "") : p.estado?.pedido ? "Último pedido: " + esc(p.estado.pedido.slice(0, 110)) : "Ainda sem pedidos registrados."}</p>
      <p class="bSub" style="margin:4px 0 0">${p.estado ? `Atualizado ${quando(p.estado.atualizado)}, ${ondeTxt(p.estado)}` : `Última mudança ${quando(p.repo.pushed_at)}`}${p.estado?.contexto?.pct >= 75 ? ` · <b class="bQuente">contexto ${p.estado.contexto.pct}%</b>` : ""}</p>
    </button>`).join("") : (carregando ? `<div class="bCard bVazio"><p class="bTexto">Lendo seus projetos…</p></div>` : erro ? "" :
      `<div class="bCard bVazio"><p class="bTexto">Nenhum projeto com o Maestro ainda. Comece um pelo botão Projeto novo.</p></div>`));
  $("#fab").hidden = !usuario;
}

let reposEm = 0, semInstalacao = false, ultimaCarga = Promise.resolve();
const REPOS_MS = 10 * 60e3;   // a lista de repositórios (100 KB) muda pouco; o andamento é o que se atualiza

function carregarLista(mostrar = false) {
  if (carregando) return ultimaCarga;
  ultimaCarga = (async () => {
    carregando = true; $("#btAtualizar").classList.add("girando");
    if (mostrar) desenharLista();
    try {
      let repos = projetos.map(p => p.repo);
      if (mostrar || !repos.length || Date.now() - reposEm > REPOS_MS) {
        const [lista, eu] = await Promise.all([gh("/user/repos?per_page=100&sort=pushed&affiliation=owner"), usuario ? null : gh("/user")]);
        if (eu) { usuario = eu.login; guardado("usuario", usuario); }
        repos = lista.filter(r => (r.topics || []).includes("maestro"));
        reposEm = Date.now();
        semInstalacao = !repos.length && guardado("modo") === "app" &&
          (await gh("/user/installations").catch(() => ({total_count: 1}))).total_count === 0;
      }
      const estados = await Promise.all(repos.map(r => estadoDe(r.full_name).catch(() => null)));
      projetos = repos.map((r, i) => ({repo: r, estado: estados[i]}));
      projetos.forEach(p => vigiarRespostas(p.repo.full_name, p.estado));
      guardado("cache", JSON.stringify({usuario, projetos: projetos.map(p => ({repo: {name: p.repo.name, full_name: p.repo.full_name, description: p.repo.description, pushed_at: p.repo.pushed_at, html_url: p.repo.html_url}, estado: p.estado}))}));
      carregando = false;
      if (!aberto) desenharLista();
      carregarChatsTodos(); verificarLimites(); agendarLimites();
    } catch (e) {
      carregando = false;
      if (e.chave) { guardado("token", null); return telaChave(e.message); }
      if (!aberto) desenharLista(e);
    } finally { carregando = false; $("#btAtualizar").classList.remove("girando"); }
  })();
  return ultimaCarga;
}

async function abrirProjeto(full) {
  const p = projetos.find(x => x.repo.full_name === full);
  if (!p) return;
  aberto = full; detalhe = {p, memoria: null, escopo: null, commits: null, chats: CHATS[full]?.lista || null};
  history.pushState({projeto: full}, "", "#" + full.split("/")[1]);
  desenharProjeto(); scrollTo(0, 0);
  const [memoria, escopo, commits, estado, chats] = await Promise.all([
    arquivo(full, "MEMORIA.md").catch(() => null), arquivo(full, "ESCOPO.md").catch(() => null),
    gh(`/repos/${full}/commits?per_page=8`).catch(() => []), estadoDe(full).catch(() => p.estado), chatsDe(full, true).catch(() => [])]);
  if (aberto !== full) return;
  p.estado = estado;
  Object.assign(detalhe, {memoria, escopo, commits, chats});
  desenharProjeto();
}

function rodaDe(e) {
  if (!e?.principal) return "";
  const nomes = [...new Set(agentesAtivos(e).map(g => g.nome))];
  return `<div class="bRosca">${rosca([e])}</div>
    <p class="bSub" style="text-align:center">${nomes.length ? `Trabalhando agora: <b>${esc(nomes.join(", "))}</b>` : situacao(e).cls === "trab" ? "O chat principal está trabalhando." : "Nenhum agente trabalhando agora."}</p>
    <p class="bSub" style="text-align:center;margin:0">${usoMaisRecente() ? "O centro da roda conta todo o Claude Code hoje. " : ""}Só deste projeto: <b>${fmt(usoDe(e).total)} tokens nesta sessão</b>.</p>`;
}

// ------------------------------------------------------------------ contexto (termômetro) e compactar
const pctAnterior = {};   // último % mostrado por projeto: o nível anima dele até o novo
function termometro(e, chave = "") {
  const c = e?.contexto;
  if (!c?.limite) return "";
  const al = TEMAS[temaAtual()]?.alerta || {l1: "Contexto", l2: "alto", acao: "Compactar"};
  const nivel = c.pct >= 75 ? "critico" : "";
  const de = Math.max(2, pctAnterior[chave] ?? 0);
  pctAnterior[chave] = c.pct;
  return `<div class="bCard bTermo ${nivel}"><div class="bLinha" style="justify-content:space-between"><h3>Contexto</h3>
      <b class="bPct" data-de="${Math.round(de)}" data-pct="${c.pct}">${c.pct}%</b></div>
    <div class="bBarra bTubo"><i style="width:${Math.max(2, c.pct)}%;--de:${de}%"></i><span style="left:75%"></span><span class="auto" style="left:92%"></span></div>
    <p class="bSub" style="margin:6px 0 0">${fmt(c.usado)} de ${fmt(c.limite)} tokens até o Claude compactar sozinho.
      ${nivel ? `<b>${esc(al.l1.replace(/-$/, "") + (al.l1.endsWith("-") ? "" : " ") + al.l2)}</b>: hora de ${esc(al.verbo || "compactar")}.` : "Folga boa."}</p>
    <button class="btn bBtn ${nivel ? "" : "sec"}" data-acao="compactar">${esc(nivel ? al.acao : "Compactar")}</button></div>`;
}
// o número sobe contando, junto com o nível (sem movimento se o aparelho pede menos animação)
function contarPct(raiz) {
  const el = raiz?.querySelector(".bPct[data-pct]");
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const de = +el.dataset.de, ate = +el.dataset.pct, t0 = performance.now();
  if (de === ate) return;
  const passo = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(de + (ate - de) * (1 - (1 - k) ** 3)) + "%";
    if (k < 1 && el.isConnected) requestAnimationFrame(passo); else el.textContent = ate + "%"; };
  requestAnimationFrame(passo);
}

// ------------------------------------------------------------------ tokens (projeto e todos os projetos)
const MODELO_NOME = m => String(m || "").replace(/^claude-/, "").replace(/-\d{8}$/, "");
function usoDe(e) {
  const pr = e?.principal ? {nome: "Chat principal", total: e.principal.total || 0, chamadas: e.principal.chamadas || 0, ferramentas: e.principal.ferramentas || 0, modelos: e.principal.modelos || []} : null;
  const ag = (e?.agentes || []).map(g => ({nome: g.nome, total: g.total || 0, chamadas: g.chamadas || 0, ferramentas: g.ferramentas || 0, modelos: g.modelos || [], segundos: g.segundos || 0}));
  const itens = [...(pr ? [pr] : []), ...ag];
  return {itens, total: itens.reduce((s, g) => s + g.total, 0), modelos: [...new Set(itens.flatMap(g => g.modelos).map(MODELO_NOME).filter(Boolean))]};
}
function barrasTokens(itens, total) {
  const max = Math.max(1, ...itens.map(g => g.total));
  return `<ul class="bTokens">${itens.map(g => `<li><div class="bLinha" style="justify-content:space-between"><span class="bTexto">${esc(g.nome)}</span><b>${fmt(g.total)}</b></div>
    <div class="bBarra bTubo bTok"><i style="width:${Math.max(2, Math.round(100 * g.total / max))}%"></i></div>
    <p class="bSub" style="margin:0">${total ? Math.round(100 * g.total / total) : 0}% do total${g.chamadas ? ` · ${g.chamadas} chamada${g.chamadas > 1 ? "s" : ""}` : ""}${g.ferramentas ? ` · ${g.ferramentas} ferramentas` : ""}</p></li>`).join("")}</ul>`;
}
function cartaoTokens(e) {
  const u = usoDe(e);
  if (!u.itens.length) return `<div class="bCard bTokCard"><h3>Tokens</h3><p class="bSub">Ainda sem consumo registrado neste projeto.</p></div>`;
  return `<div class="bCard bTokCard"><div class="bLinha" style="justify-content:space-between"><h3>Tokens</h3><b class="bPct">${fmt(u.total)}</b></div>
    <p class="bSub" style="margin:0 0 6px">Nesta sessão, entre o chat principal e os agentes.${u.modelos.length ? ` Modelos: <b>${esc(u.modelos.join(", "))}</b>.` : ""}</p>
    ${barrasTokens(u.itens, u.total)}</div>`;
}
function menuTokens() {
  const lista = projetos.filter(p => p.repo.name !== ENTRADA && p.estado);
  if (!lista.length) return `<p class="bSub" style="margin:12px 4px">Nenhum projeto com consumo registrado ainda.</p>`;
  const por = lista.map(p => ({p, u: usoDe(p.estado)})).sort((a, b) => b.u.total - a.u.total);
  const geral = por.reduce((s, x) => s + x.u.total, 0);
  const ag = {};
  por.forEach(x => x.u.itens.forEach(g => { const k = g.nome; ag[k] = ag[k] || {nome: k, total: 0, chamadas: 0, ferramentas: 0}; ag[k].total += g.total; ag[k].chamadas += g.chamadas; ag[k].ferramentas += g.ferramentas; }));
  const modelos = [...new Set(por.flatMap(x => x.u.modelos))];
  const itensProj = por.map(x => ({nome: nomeBonito(x.p.repo), total: x.u.total, chamadas: x.u.itens.reduce((s, g) => s + g.chamadas, 0), full: x.p.repo.full_name}));
  return `<div class="bTokTotal"><b>${fmt(geral)}</b><span>tokens nas sessões dos projetos</span></div>
    ${modelos.length ? `<p class="bSub" style="margin:0 4px 6px">Modelos: <b>${esc(modelos.join(", "))}</b></p>` : ""}
    <h3>Por projeto</h3>${tokBotoes(itensProj, geral)}
    <h3>Por agente</h3>${barrasTokens(Object.values(ag).sort((a, b) => b.total - a.total).slice(0, 10), geral)}`;
}
function tokBotoes(itens, total) {
  const max = Math.max(1, ...itens.map(g => g.total));
  return itens.map(g => `<button class="bItem bTokItem" data-abrir="${esc(g.full)}"><span class="bTokTopo"><span>${esc(g.nome)}</span><b>${fmt(g.total)}</b></span>
    <span class="bBarra bTubo bTok"><i style="width:${Math.max(2, Math.round(100 * g.total / max))}%"></i></span></button>`).join("");
}

function modalCompactar() {
  const {p} = detalhe, full = p.repo.full_name, e = p.estado || {};
  const cont = `Continue o trabalho deste projeto numa sessão nova. Leia o MEMORIA.md e o ESCOPO.md (se houver) e retome a partir do último pedido: "${(e.pedido || "").slice(0, 200)}". Antes de seguir, me diga em 3 linhas onde paramos.`;
  abrirModal(`<h2>Compactar o chat</h2>
    <p class="bTexto">O Maestro não consegue mexer na sessão por aqui: quem compacta é o próprio Claude. São dois caminhos:</p>
    <h3>1. Compactar a mesma sessão</h3>
    <ol class="bTexto"><li>Abra o app do Claude → <b>Code</b> → a sessão deste projeto.</li>
      <li>Envie a mensagem <b>/compact</b>. O Claude resume a conversa e continua dali, com o contexto leve.</li></ol>
    <button class="btn bBtn" data-acao="copiarCompact">Copiar /compact</button>
    <h3>2. Recomeçar numa sessão nova</h3>
    <p class="bSub">Melhor quando a conversa ficou longa demais: a sessão nova lê a memória do projeto e segue do último pedido.</p>
    <a class="btn bBtn sec" href="${linkClaude(full, cont)}" target="_blank" rel="noopener">${ico("abrir")} Abrir sessão nova já com o resumo</a>
    <p class="bSub">O Claude também avisa sozinho, dentro da conversa, quando o contexto passa de 75% e de 90%.</p>
    <button class="btn bBtn sec" data-acao="fechar">Fechar</button>`);
}


// ------------------------------------------------------------------ limite de uso (retomada automática)
// O hook grava "limite" no estado do chat quando o Claude avisa que o limite de uso acabou; o campo some quando o chat volta a rodar.
const LIM_TXT = "Continue exatamente de onde você parou";
const LIM_TIPO = {"5h": "Limite de 5 horas", semanal: "Limite semanal", outro: "Limite de uso"};
let limModal = false, relogioLim = null, assinaturaLim = "";
const limiteOk = l => !!(l && l.ate && !isNaN(Date.parse(l.ate)));
const limiteAtivo = e => limiteOk(e?.limite) ? e.limite : null;
const limDe = e => e?.chat?.arquivado ? null : limiteAtivo(e);
const relogioTxt = ms => {
  const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60, d2 = n => String(n).padStart(2, "0");
  return h ? `${h}:${d2(m)}:${d2(s)}` : `${d2(m)}:${d2(s)}`;
};
function voltaEm(ms) {   // "às 21:40", "amanhã às 09:40" ou "sex às 09:40" (hora local do aparelho)
  const d = new Date(ms), h = new Date(), hm = d.toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"});
  const dia = x => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const dif = Math.round((dia(d) - dia(h)) / 864e5);
  return dif <= 0 ? `às ${hm}` : dif === 1 ? `amanhã às ${hm}` : `${d.toLocaleDateString("pt-BR", {weekday: "short"}).replace(".", "")} às ${hm}`;
}
function seloLimite(l) {
  if (!limiteOk(l)) return "";
  const ate = Date.parse(l.ate), falta = ate - Date.now(), lib = falta <= 0;
  return `<span class="bLimite ${lib ? "livre" : "aguarda"}" data-ate="${ate}">${ico("relogio")}<b class="bLimTxt">${lib ? "Limite liberado" : "Aguardando limite"}</b>${lib ? "" : `<time class="bLimRel">${relogioTxt(falta)}</time>`}</span>`;
}
function limiteItem(repo, e, l = limDe(e)) {
  return {repo, sessao: e.sessao, principal: ehPrincipal(e), titulo: tituloDe(e, ehPrincipal(e) ? "Chat principal" : "Chat sem título"), link: e.chat.link || "",
    l, ate: Date.parse(l.ate), pedido: l.pedido || e.pedido || ""};
}
// os chats de um projeto que estão parados no limite (a sessão atual de cada chat), do que volta primeiro ao último
function limitesDe(full) {
  const grupos = agruparChats(CHATS[full]?.lista || []).filter(g => !g.atual.chat.arquivado && limDe(g.atual));
  const itens = grupos.map(g => limiteItem(full, g.atual));
  const p = projetos.find(x => x.repo.full_name === full), le = limiteAtivo(p?.estado);
  if (le && !itens.some(i => i.principal && Math.abs(i.ate - Date.parse(le.ate)) < 120e3)) {   // estado do principal, se o chat ainda não carregou
    const pr = principalDe(CHATS[full]?.lista);
    itens.push({repo: full, sessao: pr?.sessao || "principal", principal: true, titulo: pr ? tituloDe(pr, "Chat principal") : "Chat principal", link: pr?.chat.link || "",
      l: le, ate: Date.parse(le.ate), pedido: le.pedido || p.estado.pedido || ""});
  }
  return itens.sort((a, b) => a.ate - b.ate);
}
const todosLimites = () => projetos.filter(p => p.repo.name !== ENTRADA).flatMap(p => limitesDe(p.repo.full_name)).sort((a, b) => a.ate - b.ate);

// bloco de um chat parado: selo com relógio, barra de espera, pedido e, liberado, o botão grande Continuar
function blocoLimite(it, comProjeto = false) {
  const agora = Date.now(), lib = it.ate <= agora, p = comProjeto && projetos.find(x => x.repo.full_name === it.repo);
  const desde = Date.parse(it.l.desde), pct = lib ? 100 : desde && it.ate > desde ? Math.max(2, Math.min(100, 100 * (agora - desde) / (it.ate - desde))) : 0;
  const barra = `<div class="bBarra bLimBarra" data-desde="${desde || ""}" data-ate="${it.ate}" style="--p:${pct.toFixed(1)}%"><i></i></div>`;
  return `<div class="bLimItem ${lib ? "livre" : "aguarda"}">
    <div class="bLinha" style="justify-content:space-between"><b class="bLimTit">${esc(it.titulo)}</b>${seloLimite(it.l)}</div>
    ${p ? `<p class="bSub" style="margin:2px 0 0">${esc(nomeBonito(p.repo))}</p>` : ""}${barra}
    ${it.pedido ? `<p class="bSub" style="margin:0 0 4px">Pedido parado: ${esc(it.pedido.slice(0, 300))}</p>` : ""}
    <p class="bSub" style="margin:0">${esc(LIM_TIPO[it.l.tipo] || LIM_TIPO.outro)} · ${lib ? "já liberado" : "volta " + esc(voltaEm(it.ate))}</p>
    ${lib ? (it.link ? `<a class="btn bBtn bContinuar" data-acao="continuar" href="${esc(it.link)}" target="_blank" rel="noopener">${ico("play")} Continuar</a>
        <p class="bSub bContNota">Abre o chat e copia “${LIM_TXT}”: é só colar e enviar.</p>`
      : `<p class="bSub bContNota">Este chat está só no PC: o Maestro do PC o continua sozinho.</p>`) : ""}</div>`;
}
function cartaoLimite(full) {
  const its = limitesDe(full);
  if (!its.length) return "";
  return `<div class="bCard bLimCard ${its.some(i => i.ate <= Date.now()) ? "livre" : "aguarda"}"><h3>Limite de uso</h3>${its.map(i => blocoLimite(i)).join("")}</div>`;
}
// uma linha no topo das listas: "N chats aguardando limite · o primeiro volta às HH:MM"
function faixaLimites() {
  const its = todosLimites(), agora = Date.now(), esp = its.filter(i => i.ate > agora), lib = its.length - esp.length;
  if (!its.length) return "";
  const pl = (n, a, b) => `${n} ${n > 1 ? b : a}`;
  const linhas = [];
  if (esp.length) linhas.push(`${pl(esp.length, "chat aguardando", "chats aguardando")} limite · o primeiro volta ${voltaEm(esp[0].ate)}`);
  if (lib) linhas.push(`${pl(lib, "chat com o limite liberado", "chats com o limite liberado")} · toque para continuar`);
  return `<button class="bLimFaixa ${lib ? "livre" : "aguarda"}" data-acao="limites">${ico("relogio")}<span>${linhas.map(esc).join("<br>")}</span></button>`;
}
function modalLimites() {
  const its = todosLimites().sort((a, b) => ((a.ate > Date.now()) - (b.ate > Date.now())) || a.ate - b.ate);
  abrirModal(`<h2>Limite de uso</h2>
    ${its.length ? `<p class="bSub">Estes chats pararam porque o limite de uso do Claude acabou. Quando libera, toque em Continuar: o chat abre e o texto “${LIM_TXT}” já fica copiado.</p>
      ${its.map(i => blocoLimite(i, true)).join("")}` : `<p class="bTexto">Nenhum chat aguardando limite agora.</p>`}
    <button class="btn bBtn sec" data-acao="fechar">Fechar</button>`);
  limModal = true;
}
async function copiar(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  try {   // WebView sem a API de área de transferência
    const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select();
    const ok = document.execCommand("copy"); a.remove(); return ok;
  } catch { return false; }
}
let tostar = null;
function toast(txt) {
  let el = $("#bToast");
  if (!el) { el = document.createElement("div"); el.id = "bToast"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); document.body.append(el); }
  el.textContent = txt; el.classList.add("on"); clearTimeout(tostar); tostar = setTimeout(() => el.classList.remove("on"), 4500);
}

// relógio: a cada segundo atualiza os selos e as barras; quando um vira "liberado", avisa e redesenha uma vez
function tiqueLimites() {
  const agora = Date.now();
  let virou = false;
  document.querySelectorAll(".bLimite.aguarda[data-ate]").forEach(el => {
    const falta = +el.dataset.ate - agora;
    if (falta > 0) { const t = el.querySelector(".bLimRel"); if (t) t.textContent = relogioTxt(falta); return; }
    el.classList.replace("aguarda", "livre"); el.querySelector(".bLimTxt").textContent = "Limite liberado"; el.querySelector(".bLimRel")?.remove(); virou = true;
  });
  document.querySelectorAll(".bLimBarra[data-desde]").forEach(el => {
    const d = +el.dataset.desde, a = +el.dataset.ate;
    if (d && a > d) el.style.setProperty("--p", Math.max(2, Math.min(100, 100 * (agora - d) / (a - d))).toFixed(1) + "%");
  });
  if (virou) limiteVirou();
}
setInterval(tiqueLimites, 1000);
function redesenhar() {
  if (!guardado("token")) return;
  assinaturaLim = todosLimites().map(i => `${i.repo}|${i.sessao}|${i.ate}`).join(",");
  if (aberto && detalhe) desenharProjeto(); else if (!aberto) desenharLista();
  if (!$("#bGaveta").hidden) desenharMenu();
  if (modal.querySelector(".bLimItem")) { if (limModal) modalLimites(); else if (convAberta) abrirConversa(convAberta.repo, convAberta.sessao); }
}
function limiteVirou() { verificarLimites(); redesenhar(); agendarLimites(); }
// em primeiro plano, um setTimeout para o instante em que o próximo limite libera (em segundo plano vale a checagem periódica de `agendar`)
function agendarLimites() {
  clearTimeout(relogioLim);
  const agora = Date.now(), prox = todosLimites().map(i => i.ate).filter(t => t > agora)[0];
  if (prox) relogioLim = setTimeout(limiteVirou, Math.min(prox - agora + 400, 2 ** 31 - 1));
}
async function carregarChatsTodos() {
  if (!guardado("token")) return;
  await Promise.all(projetos.filter(p => p.repo.name !== ENTRADA).map(p => chatsDe(p.repo.full_name).catch(() => [])));
  const ass = todosLimites().map(i => `${i.repo}|${i.sessao}|${i.ate}`).join(",");
  if (ass !== assinaturaLim) redesenhar();
  agendarLimites();
}
// notificação "Limite liberado": uma vez por sessão + horário de liberação (guardado no aparelho)
const chaveLim = i => `${i.repo}|${i.sessao}|${i.ate}`;
let verificando = null;
function verificarLimites() {
  return verificando ||= conferirLimites().finally(() => { verificando = null; });
}
async function conferirLimites() {
  try {
    const cands = projetos.filter(p => p.repo.name !== ENTRADA && (p.estado?.limite || (CHATS[p.repo.full_name]?.lista || []).some(e => e.limite)));
    await Promise.all(cands.map(p => chatsDe(p.repo.full_name).catch(() => [])));
    const agora = Date.now(), ja = new Set(JSON.parse(guardado("limAvisados") || "[]"));
    const novos = todosLimites().filter(i => i.ate <= agora && agora - i.ate < 2 * 3600e3 && !ja.has(chaveLim(i)));
    if (!novos.length || guardado("avisos") !== "sim") return;
    guardado("limAvisados", JSON.stringify([...ja, ...novos.map(chaveLim)].slice(-80)));
    const um = novos.length === 1 ? novos[0] : null, pr = um && projetos.find(x => x.repo.full_name === um.repo);
    const opc = {body: um ? `${pr ? nomeBonito(pr.repo) + " · " : ""}${um.titulo}${um.pedido ? "\nPedido: " + um.pedido.slice(0, 110) : ""}`
        : `${novos.length} chats prontos para continuar: ${[...new Set(novos.map(i => { const q = projetos.find(x => x.repo.full_name === i.repo); return q ? nomeBonito(q.repo) : i.repo; }))].join(", ")}`,
      tag: "limite-liberado", icon: "icone-192.png", badge: "icone-192.png", data: {limite: true, projeto: um?.repo || "", sessao: um?.sessao || ""}};
    const T = "Limite liberado: toque para continuar";
    (navigator.serviceWorker?.ready || Promise.reject()).then(r => r.showNotification(T, opc)).catch(() => { try { new Notification(T, opc); } catch {} });
  } catch (e) { console.warn("limites", e); }
}

// ------------------------------------------------------------------ notificações de respostas
const ultimoStatus = {};
function vigiarRespostas(full, e) {
  const antes = ultimoStatus[full], agora = situacao(e).cls === "trab" ? "trab" : "parado";
  ultimoStatus[full] = agora;
  if (antes !== "trab" || agora !== "parado" || guardado("avisos") !== "sim") return;
  if (!document.hidden && aberto === full) return;
  const p = projetos.find(x => x.repo.full_name === full), nome = p ? nomeBonito(p.repo) : full.split("/")[1];
  const corpo = (e?.pedido ? `Pedido: ${e.pedido.slice(0, 110)}\n` : "") + "A resposta está pronta. Toque para ver.";
  const opc = {body: corpo, tag: "resp-" + full, icon: "icone-192.png", badge: "icone-192.png", data: {projeto: full}};
  (navigator.serviceWorker?.ready || Promise.reject()).then(r => r.showNotification(`${nome} respondeu`, opc))
    .catch(() => { try { new Notification(`${nome} respondeu`, opc); } catch {} });
}
async function ligarAvisos() {
  if (!("Notification" in window)) return alert("Este aparelho não aceita notificações pelo app.");
  const r = await Notification.requestPermission();
  guardado("avisos", r === "granted" ? "sim" : null);
  modalTemas();
}

function pontosDe(memoria) {
  if (!memoria) return [];
  return memoria.split("\n").filter(l => /^\s*[-*] /.test(l)).map(l => l.replace(/^\s*[-*] /, "")).slice(-12).reverse();
}

let ultimoHtml = "";
function desenharProjeto() {
  const {p, memoria, escopo, commits} = detalhe, e = p.estado, full = p.repo.full_name;
  const grupos = agruparChats(detalhe.chats);
  const etapas = e?.etapas || [];
  const marcas = {feita: "✓", andando: "•", pendente: ""};
  if (!tela.querySelector(".bTermo")) delete pctAnterior[full];   // tela nova: o nível enche do zero
  $("#fab").hidden = true;
  const html = `
  <button class="bVoltar" data-acao="voltar">${ico("voltar")} Projetos</button>
  <div class="bCard">
    <div class="bLinha" style="justify-content:space-between"><h2>${esc(nomeBonito(p.repo))}</h2>${chip(e)}</div>
    ${e?.pedido ? `<p class="bTexto" style="margin:8px 0 0">Último pedido: ${esc(e.pedido)}</p>` : ""}
    <p class="bSub" style="margin:6px 0 0">${e ? `Atualizado ${quando(e.atualizado)}, ${ondeTxt(e)}` : "Este projeto ainda não registrou nenhuma sessão."}</p>
    ${botaoPrincipal(full, detalhe.chats)}
    <button class="btn bBtn sec" data-acao="pedir">${ico("falar")} Pedir algo a este projeto</button>
    ${escopo && !etapas.some(x => x.status === "feita") ? `<a class="btn bBtn sec" href="${linkClaude(full, "Execute o plano")}" target="_blank" rel="noopener">${ico("play")} Executar o plano</a>` : ""}
  </div>
  ${cartaoLimite(full)}
  ${termometro(e, full)}
  ${cartaoTokens(e)}
  ${grupos.length ? `<div class="bCard bChats"><h3>Chats do projeto</h3>${grupos.map(g => itemGrupo(g, false)).join("")}</div>` : ""}
  ${e?.principal ? `<div class="bCard"><h3>Orquestra</h3>${rodaDe(e)}</div>` : ""}
  ${etapas.length ? `<div class="bCard"><h3>Plano</h3>${progresso(etapas)}<ul class="bEtapas">${etapas.map(x =>
    `<li class="${esc(x.status)}"><b>${marcas[x.status] ?? ""}</b><span class="bTexto">${esc(x.nome)}</span></li>`).join("")}</ul></div>` : ""}
  ${escopo ? `<details class="bCard" data-id="escopo"><summary><h3 style="display:inline">Escopo</h3></summary><div class="md bTexto">${md(escopo)}</div></details>` : ""}
  <div class="bCard"><h3>Memória</h3>${memoria === null ? `<p class="bSub">Lendo…</p>` : pontosDe(memoria).length ?
    `<ul class="bLista bTexto">${pontosDe(memoria).map(l => `<li>${md(l).replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ul>` : `<p class="bSub">Nenhum ponto registrado ainda.</p>`}</div>
  <div class="bCard"><h3>Histórico</h3>${commits === null ? `<p class="bSub">Lendo…</p>` : commits.length ?
    `<ul class="bLista bTexto">${commits.map(c => `<li>${esc(c.commit.message.split("\n")[0])} <span class="bSub">· ${quando(c.commit.author.date)}</span></li>`).join("")}</ul>` : `<p class="bSub">Sem commits.</p>`}
    <a class="btn bBtn sec" href="${esc(p.repo.html_url || "https://github.com/" + full)}" target="_blank" rel="noopener">Ver no GitHub</a></div>`;
  // só redesenha se algo mudou (não interrompe os efeitos nem fecha o que estava aberto)
  const semDe = h => h.replace(/ data-de="\d+"/g, "").replace(/--de:[\d.]+%/g, "").replace(/--p:[\d.]+%/g, "").replace(/<time class="bLimRel">[^<]*<\/time>/g, "").replace(/animation-delay:-[\d.]+s/g, "");
  if (semDe(html) !== semDe(ultimoHtml) || !tela.querySelector(".bVoltar")) { ultimoHtml = html; trocarHtml(tela, html); }
  contarPct(tela);
  efeitosContexto(full, e?.contexto, tela.querySelector(".bTermo"));
}
// troca o conteúdo mantendo abertos os <details data-id> que estavam abertos
function trocarHtml(alvo, html) {
  const abertos = new Set([...alvo.querySelectorAll("details[data-id][open]")].map(d => d.dataset.id));
  alvo.innerHTML = html;
  alvo.querySelectorAll("details[data-id]").forEach(d => { if (abertos.has(d.dataset.id)) d.open = true; });
}

// animações do contexto (efeitos.js, se existir): compactou (queda de 20 pontos ou contexto.compactada) e sobrecarga (≥ 75%)
const ultimoCtx = {};
function efeitosContexto(chave, c, el) {
  if (!c || typeof c.pct !== "number") return;
  const antes = ultimoCtx[chave], sobre = c.pct >= 75, fx = window.efeitosBolso;
  ultimoCtx[chave] = {pct: c.pct, comp: !!c.compactada, sobre, el};
  if (!fx || !el) return;
  try {
    if (antes?.sobre && antes.el && antes.el !== el) fx.sobrecarga?.(antes.el, false);   // o cartão antigo saiu da tela
    if (antes && (antes.pct - c.pct >= 20 || (c.compactada && !antes.comp))) fx.aoCompactar?.(el);
    if (sobre && (!antes?.sobre || antes.el !== el)) fx.sobrecarga?.(el, true);
    else if (!sobre && antes?.sobre && antes.el === el) fx.sobrecarga?.(el, false);
  } catch (err) { console.warn("efeitos", err); }
}

// ------------------------------------------------------------------ voz: falar em vez de digitar (voz-leve.js: TinyASR neste celular)
// A transcrição roda no aparelho (o áudio não sai dele). Os ~35 MB só são baixados se a pessoa aceitar, e ficam guardados.
const VOZ_LIMITE_S = 120;
let gravandoVoz = null;   // {parar(usar)} enquanto o microfone está aberto
const htmlMic = id => `<div class="bVozLinha"><button type="button" class="btn bBtn sec bMic" id="${id}" aria-pressed="false">${ico("mic")}<span>Falar</span></button></div><div class="bSub bVozMsg" id="${id}Msg" role="status" aria-live="polite"></div>`;
const erroMic = e => e?.name === "NotAllowedError" || e?.name === "SecurityError" ? "O microfone está bloqueado. Libere o microfone para este site nas configurações do navegador e toque em Falar de novo."
  : e?.name === "NotFoundError" || e?.name === "OverconstrainedError" ? "Este aparelho não tem microfone disponível."
  : e?.name === "NotReadableError" ? "Outro aplicativo está usando o microfone. Feche-o e tente de novo."
  : "Não consegui abrir o microfone: " + (e?.message || e);
// reduz para 16 kHz (média simples por janela) quando o navegador não aceita gravar nessa taxa
function para16k(partes, taxa) {
  const n = partes.reduce((t, p) => t + p.length, 0), tudo = new Float32Array(n); let k = 0;
  for (const p of partes) { tudo.set(p, k); k += p.length; }
  if (taxa === 16000) return tudo;
  const razao = taxa / 16000, saida = new Float32Array(Math.floor(n / razao));
  for (let i = 0; i < saida.length; i++) {
    const a = Math.floor(i * razao), b = Math.min(n, Math.max(a + 1, Math.floor((i + 1) * razao)));
    let t = 0; for (let j = a; j < b; j++) t += tudo[j];
    saida[i] = t / (b - a);
  }
  return saida;
}
function ligarVoz(idBotao, idCampo) {
  const botao = $("#" + idBotao), campo = $("#" + idCampo), msg = $("#" + idBotao + "Msg"), rotulo = botao.querySelector("span");
  const dizer = (txt, html = false) => { if (html) msg.innerHTML = txt; else msg.textContent = txt; };
  const estado = (e, txt) => {   // "" | "gravando" | "transcrevendo" | "baixando"
    botao.classList.toggle("gravando", e === "gravando"); botao.setAttribute("aria-pressed", String(e === "gravando"));
    botao.disabled = e === "transcrevendo" || e === "baixando"; rotulo.textContent = txt || "Falar";
  };
  const V = () => window.VozLeve;
  let iniciando = false;
  async function perguntarBaixar() {
    return new Promise(ok => {
      dizer(`<p class="bTexto">Para falar em vez de digitar, o Maestro baixa uma vez a voz leve: cerca de <b>35 MB</b>, melhor no Wi-Fi. A transcrição acontece neste celular e <b>o áudio não sai dele</b>. Vem do projeto <a href="https://github.com/dkaraush/tinyasr" target="_blank" rel="noopener">TinyASR</a>, do Telegram (licença GPL-3.0), e cada arquivo é conferido antes do uso.</p>
        <button type="button" class="btn bBtn" data-voz="sim">Baixar a voz leve</button><button type="button" class="btn bBtn sec" data-voz="nao">Agora não</button>`, true);
      msg.querySelectorAll("[data-voz]").forEach(b => b.onclick = () => { dizer(""); ok(b.dataset.voz === "sim"); });
    });
  }
  async function baixar() {
    estado("baixando", "Baixando");
    dizer(`<p class="bTexto" id="${idBotao}Pct">Baixando a voz leve: 0%</p><button type="button" class="btn bBtn sec" data-voz="cancelar">Cancelar o download</button>`, true);
    msg.querySelector("[data-voz=cancelar]").onclick = () => V().cancelar();
    try {
      await V().baixar(p => { const el = $("#" + idBotao + "Pct"); if (el) el.textContent = `Baixando a voz leve: ${p.pct}% (${(p.recebido / 1e6).toFixed(0)} de ${(p.total / 1e6).toFixed(0)} MB)`; });
      estado(""); dizer("Voz leve pronta. Toque em Falar e fale o pedido."); return true;
    } catch (e) { estado(""); dizer(e.codigo === "cancelado" ? "Download cancelado. Nada foi guardado." : e.message); return false; }
  }
  async function gravar() {
    if (!navigator.mediaDevices?.getUserMedia) return dizer("Este navegador não deixa gravar áudio aqui. Abra o Maestro de bolso pelo endereço https e use um navegador atual.");
    let fluxo, ctx;
    const soltar = () => { fluxo?.getTracks().forEach(t => t.stop()); if (ctx && ctx.state !== "closed") ctx.close().catch(() => {}); };
    try {
      fluxo = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true}});
      const AC = window.AudioContext || window.webkitAudioContext;
      try { ctx = new AC({sampleRate: 16000}); } catch { ctx = new AC(); }
      await ctx.resume();
    } catch (e) { soltar(); return dizer(erroMic(e)); }
    const partes = [], taxa = ctx.sampleRate, fonte = ctx.createMediaStreamSource(fluxo), t0 = Date.now(), fundos = [];
    let falou = 0, quieto = 0, mudoInicial = 0, fim = false, usar = true, relogio = 0;
    const parar = (vale = true) => { if (fim) return; fim = true; usar = vale; clearInterval(relogio); };
    gravandoVoz = {parar};
    estado("gravando", "Parar"); dizer("Ouvindo. Fale o pedido; eu paro quando você terminar (ou toque em Parar).");
    const ouvir = bloco => {
      if (fim) return;
      partes.push(bloco);
      let q = 0; for (const x of bloco) q += x * x;
      const forca = Math.sqrt(q / bloco.length), dur = bloco.length / taxa;
      fundos.push(forca); if (fundos.length > 60) fundos.shift();
      const fundo = Math.min(.03, [...fundos].sort((a, b) => a - b)[Math.floor(fundos.length * .1)]);
      if (forca > Math.max(.008, fundo * 2.6)) { falou += dur; quieto = 0; } else { quieto += dur; if (!falou) mudoInicial += dur; }
      if (falou < .3 && partes.length > 40) { partes.splice(0, partes.length - 40); }   // antes da fala: guarda só um pouco
      if ((falou >= .3 && quieto >= 2) || (falou < .3 && mudoInicial >= 8)) parar(true);
    };
    let no;
    if (ctx.audioWorklet) {
      const url = URL.createObjectURL(new Blob([`registerProcessor("capta", class extends AudioWorkletProcessor { constructor(){ super(); this.b = new Float32Array(2048); this.n = 0; }
        process(e){ const c = e[0][0]; if (c) for (const x of c) { this.b[this.n++] = x; if (this.n === 2048) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; } });`], {type: "text/javascript"}));
      try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
      no = new AudioWorkletNode(ctx, "capta"); no.port.onmessage = e => ouvir(e.data);
      fonte.connect(no);
    } else {   // navegador antigo, sem AudioWorklet
      no = ctx.createScriptProcessor(4096, 1, 1); no.onaudioprocess = e => ouvir(new Float32Array(e.inputBuffer.getChannelData(0)));
      fonte.connect(no); no.connect(ctx.destination);
    }
    relogio = setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      if (!campo.isConnected) return parar(false);
      if (document.hidden) return parar(true);
      if (s >= VOZ_LIMITE_S) { dizer("Limite de 2 minutos: parei de gravar."); parar(true); }
      else if (!fim) rotulo.textContent = `Parar (${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")})`;
    }, 250);
    await new Promise(ok => { const t = setInterval(() => { if (fim) { clearInterval(t); ok(); } }, 100); });
    fonte.disconnect(); no.disconnect?.(); soltar(); gravandoVoz = null;
    if (!usar || !campo.isConnected) return estado("");
    if (falou < .3) { estado(""); return dizer("Não ouvi nenhuma fala. Toque em Falar e tente de novo."); }
    estado("transcrevendo", "Transcrevendo"); dizer("Transcrevendo o que você falou.");
    try {
      const texto = (await V().transcrever(para16k(partes, taxa), "pt")).trim();
      if (!campo.isConnected) return;
      estado("");
      if (!texto) return dizer("Não entendi a fala. Tente de novo, mais perto do microfone.");
      campo.value = campo.value && !/\s$/.test(campo.value) ? campo.value + " " + texto : campo.value + texto;
      campo.scrollTop = campo.scrollHeight; campo.dispatchEvent(new Event("input", {bubbles: true}));
      dizer("Pronto. Confira o texto e envie.");
    } catch (e) { if (campo.isConnected) { estado(""); dizer(e.message || "A transcrição falhou."); } }
  }
  botao.onclick = async () => {
    if (gravandoVoz) return gravandoVoz.parar(true);
    if (!V()) return dizer("Esta versão do Maestro de bolso não tem a voz leve. Atualize o app e tente de novo.");
    const sit = await V().situacao();
    if (!sit.suportado) return dizer(sit.motivo);
    if (sit.baixando) return dizer(`A voz leve está sendo baixada (${sit.pct}%). Aguarde terminar.`);
    if (!sit.baixado) {
      if (navigator.onLine === false) return dizer("Sem internet. Para usar a voz pela primeira vez, conecte-se (de preferência no Wi-Fi) e toque em Falar.");
      if (await perguntarBaixar()) await baixar();
      return;
    }
    if (iniciando) return;
    iniciando = true; estado("gravando", "Preparando");
    try { await gravar(); } catch (e) { gravandoVoz = null; estado(""); dizer(e.message || "Não consegui gravar."); }
    finally { iniciando = false; }
  };
}
// opções: o arquivo baixado só aparece (e só pode ser removido) se existir
async function vozBaixadaVisivel() {
  const bt = $("#btRemoverVoz"); if (!bt || !window.VozLeve) return;
  const sit = await window.VozLeve.situacao();
  if (bt.isConnected) bt.hidden = !sit.baixado;
}
async function removerVozBaixada() {
  await window.VozLeve?.remover();
  toast("Voz baixada removida. Dá para baixar de novo quando quiser."); vozBaixadaVisivel();
}

// ------------------------------------------------------------------ janelas (pedir, projeto novo, temas)
function abrirModal(html, cls = "") {
  gravandoVoz?.parar(false);
  if (cls !== "bConv") convAberta = null;
  limModal = false;
  modal.innerHTML = `<div class="bModal" data-acao="fechar"><div class="bCard ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  modal.querySelector("input,textarea")?.focus();
}
const fecharModal = () => { gravandoVoz?.parar(false); modal.innerHTML = ""; convAberta = null; limModal = false; };

function botaoPrincipal(full, chats) {
  if (chats === null) return `<button class="btn bBtn" disabled>${ico("abrir")} Procurando o chat principal…</button>`;
  const pr = principalDe(chats);
  if (pr?.chat.link) return `<a class="btn bBtn" href="${esc(pr.chat.link)}" target="_blank" rel="noopener">${ico("abrir")} Voltar ao chat principal</a>`;
  if (pr) return `<button class="btn bBtn" data-acao="principalPC">${ico("abrir")} Chat principal (no PC)</button>`;
  return `<a class="btn bBtn" href="${linkClaude(full, MSG_PRINCIPAL)}" target="_blank" rel="noopener">${ico("abrir")} Abrir chat principal</a>`;
}
function modalPrincipalPC() {
  const full = detalhe.p.repo.full_name, pr = principalDe(detalhe.chats);
  abrirModal(`<h2>O chat principal está no PC</h2>
    <p class="bTexto">O chat principal deste projeto (“${esc(tituloDe(pr, "Chat principal"))}”, ${quando(pr.atualizado)}) ainda não está ligado ao celular.</p>
    <p class="bTexto">No Maestro do PC, abra <b>Configuração</b>, vá em <b>Chats no celular</b> e escolha <b>PC e celular</b>. Deixe o Maestro aberto: em instantes o botão de voltar aparece aqui.</p>
    <a class="btn bBtn sec" href="${linkClaude(full, MSG_PRINCIPAL)}" target="_blank" rel="noopener">${ico("abrir")} Começar outro chat principal aqui</a>
    <p class="bSub">Use só se não der para esperar: o do PC continua existindo, e os dois passam a coordenar o projeto.</p>
    <button class="btn bBtn sec" data-acao="fechar">Fechar</button>`);
}

function modalPedir() {
  const full = detalhe.p.repo.full_name;
  const link = principalDe(detalhe.chats)?.chat.link;
  abrirModal(`<h2>Pedir algo</h2><p class="bSub">${link
      ? "Vai para o chat principal que já está aberto (ele repassa a tarefa ao chat certo). O pedido é copiado: lá, é só colar e enviar."
      : "Abre o chat principal do projeto no app do Claude com o pedido escrito. É só tocar em enviar."}</p>
    <textarea class="bCampo" id="campoPedido" placeholder="O que você quer que seja feito?"></textarea>${htmlMic("micPedido")}
    <a class="btn bBtn" id="irPedido" href="#" target="_blank" rel="noopener">${ico("abrir")} ${link ? "Copiar e ir ao chat principal" : "Abrir no app do Claude"}</a><button class="btn bBtn sec" data-acao="fechar">Cancelar</button>`);
  const ir = $("#irPedido");
  $("#campoPedido").oninput = () => { ir.href = link || linkClaude(full, $("#campoPedido").value.trim()); };
  $("#campoPedido").oninput();
  ligarVoz("micPedido", "campoPedido");
  ir.onclick = ev => {
    const t = $("#campoPedido").value.trim();
    if (!t) { ev.preventDefault(); return $("#campoPedido").focus(); }
    if (link) navigator.clipboard?.writeText(t).catch(() => {});
    setTimeout(fecharModal, 100);
  };
}

function modalNovo() {
  const repo = `${usuario}/${ENTRADA}`;
  abrirModal(`<h2>Projeto novo</h2><p class="bSub">O Maestro monta o escopo, o plano e a tabela de agentes e espera a sua aprovação. Aprovado, o repositório é criado sozinho e você recebe o link do chat principal.</p>
    <input class="bCampo" id="campoNome" placeholder="Nome do projeto" autocapitalize="words">
    <textarea class="bCampo" id="campoEscopo" placeholder="O que você quer fazer? Pode ser curto."></textarea>${htmlMic("micEscopo")}
    <button class="btn bBtn" id="irNovo">${ico("abrir")} Começar no app do Claude</button><button class="btn bBtn sec" data-acao="fechar">Cancelar</button>`);
  ligarVoz("micEscopo", "campoEscopo");
  $("#irNovo").onclick = () => {
    const n = $("#campoNome").value.trim(), d = $("#campoEscopo").value.trim();
    if (!n) return $("#campoNome").focus();
    window.open(linkClaude(repo, `Vou começar um projeto novo: ${n}.${d ? " " + d : ""}`), "_blank", "noopener"); fecharModal();
  };
}

// ------------------------------------------------------------------ versão das telas e do app Android
// versao.json (montar.py) diz o que está publicado. As telas são trocadas aqui mesmo; o APK, o Android baixa e instala.
const VERSAO = {telas: "42264189f0", data: "01/01/2027"};
// o app Android abre com ?app=<código>; até a 1.0.1 ele não dizia a versão (vale 0)
{ const cod = new URLSearchParams(location.search).get("app");
  if (/^\d+$/.test(cod || "")) sessionStorage.setItem("bolso.app", cod);
  else if (/^android-app:\/\/io\.github\.[\w.]+\.maestro\b/.test(document.referrer) && !sessionStorage.getItem("bolso.app")) sessionStorage.setItem("bolso.app", "0"); }
const appInstalado = () => { const v = sessionStorage.getItem("bolso.app"); return v === null ? null : Number(v); };
let publicada = null, conferindo = false, erroVersao = "", conferidaEm = 0;
const telasNovas = () => !!publicada && publicada.telas !== VERSAO.telas;
const androidNovo = () => !!publicada?.android && appInstalado() !== null && publicada.android.codigo > appInstalado();
async function conferirVersao(aPedido = false) {
  if (conferindo || (!aPedido && Date.now() - conferidaEm < 15 * 60e3)) return;
  conferindo = true; erroVersao = ""; desenharVersao();
  try {
    const r = await fetch("versao.json?t=" + Date.now(), {cache: "no-store"});
    if (!r.ok) throw new Error(r.status);
    publicada = await r.json(); conferidaEm = Date.now();
  } catch { if (aPedido) erroVersao = "Não deu para procurar agora. Confira a internet e tente de novo."; }
  conferindo = false; desenharVersao();
}
async function atualizarTelas() {
  document.querySelectorAll('[data-acao="atualizarTelas"]').forEach(b => { b.disabled = true; b.textContent = "Atualizando"; });
  sessionStorage.setItem("bolso.recarregou", "1");   // o service worker novo não precisa recarregar outra vez
  try {
    await fetch("versao.json?t=" + Date.now(), {cache: "no-store"});   // sem internet, a cópia guardada fica como está
    await Promise.all((await caches.keys()).filter(k => k.startsWith("bolso-")).map(k => caches.delete(k)));
    await (await navigator.serviceWorker?.getRegistration())?.update();
  } catch { if (!navigator.onLine) { erroVersao = "Sem internet. Tente de novo quando a conexão voltar."; return desenharVersao(); } }
  location.reload();
}
function botoesVersao() {
  return `${telasNovas() ? `<button class="btn bBtn" data-acao="atualizarTelas">Atualizar agora</button>` : ""}
    ${androidNovo() ? `<a class="btn bBtn" href="https://github.com/${esc(DONO_PAGINA || usuario)}/maestro-bolso/releases/latest/download/Maestro-de-bolso.apk">Baixar o app Android ${esc(publicada.android.versao)}</a>` : ""}
    ${androidNovo() ? `<p class="bSub" style="margin-top:8px">Quando baixar, toque no arquivo e em Atualizar. Não precisa desinstalar.</p>` : ""}`;
}
function desenharVersao() {
  const faixa = $("#bNova"), nova = telasNovas() || androidNovo();
  faixa.hidden = !nova;
  if (nova) faixa.innerHTML = `<p class="bTexto">${telasNovas() ? "Há uma versão nova do Maestro de bolso." : "Há uma versão nova do app Android."}</p>${botoesVersao()}`;
  const b = $("#bVersao"); if (!b) return;
  const inst = appInstalado(), app = inst === null ? "" : inst && inst === publicada?.android?.codigo ? ` App Android: <b>${esc(publicada.android.versao)}</b>.` : androidNovo() ? " App Android: versão antiga." : "";
  b.innerHTML = `<p class="bTexto">Telas de <b>${VERSAO.data}</b>.${app} ${nova ? "Há uma versão nova." : publicada && !erroVersao ? "É a mais recente." : ""}</p>
    ${erroVersao ? `<p class="bTexto">${erroVersao}</p>` : ""}${botoesVersao()}
    <button class="btn bBtn sec" data-acao="procurarVersao" ${conferindo ? "disabled" : ""}>${conferindo ? "Procurando" : "Procurar atualização"}</button>`;
}
function modalVersao() {
  abrirModal(`<h2>Atualização</h2><div id="bVersao"></div><button class="btn bBtn sec" data-acao="fechar">Fechar</button>`);
  desenharVersao(); conferirVersao(true);
}

function modalTemas() {
  const atual = temaAtual();
  abrirModal(`<h2>Tema</h2><div class="bTemas">${Object.entries(TEMAS).map(([k, t]) =>
    `<button class="bTema ${k === atual ? "on" : ""}" data-tema="${k}" style="background:${t.amostra}">${esc(t.nome)}</button>`).join("")}</div>
    ${usuario && /Android/i.test(navigator.userAgent) && !document.referrer.startsWith("android-app://") ? `<a class="btn bBtn sec" href="https://github.com/${esc(DONO_PAGINA || usuario)}/maestro-bolso/releases/latest/download/Maestro-de-bolso.apk">Baixar o app para Android</a>` : ""}
    ${guardado("token") && "Notification" in window ? (guardado("avisos") === "sim" && Notification.permission === "granted"
      ? `<button class="btn bBtn sec" data-acao="desligarAvisos">Desligar avisos de respostas</button>`
      : `<button class="btn bBtn sec" data-acao="avisos">Avisar quando um chat responder</button>`) : ""}
    ${guardado("token") ? `<button class="btn bBtn sec" data-acao="guia">Guia e verificação</button><button class="btn bBtn sec" data-acao="sair">Desligar do GitHub neste aparelho</button>` : ""}
    <button class="btn bBtn sec" id="btRemoverVoz" data-acao="removerVoz" hidden>Remover a voz baixada (35 MB)</button>
    <button class="btn bBtn sec" data-acao="versao">Procurar atualização</button>
    <button class="btn bBtn sec" data-acao="fechar">Fechar</button>`);
  vozBaixadaVisivel();
}

// ------------------------------------------------------------------ menu lateral (gaveta à esquerda)
function desenharMenu() {
  const lista = projetos.filter(p => p.repo.name !== ENTRADA);
  const logado = !!guardado("token");
  const avisos = guardado("avisos") === "sim" && "Notification" in window && Notification.permission === "granted";
  const android = usuario && /Android/i.test(navigator.userAgent) && !document.referrer.startsWith("android-app://");
  trocarHtml($(".bMenu"), `
    <div class="bMenuTopo"><span class="bMarca">${$("#marca").innerHTML}</span><span class="placa">Maestro</span>
      <button class="bIb bMenuFecha" data-acao="fecharMenu" aria-label="Fechar o menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>
    ${usuario ? `<p class="bSub bConta">Conectado como <b>${esc(usuario)}</b></p>` : ""}
    ${logado ? `<div class="bAbas" role="tablist"><button role="tab" aria-selected="${abaMenu === "projetos"}" class="${abaMenu === "projetos" ? "on" : ""}" data-acao="abaProjetos">Projetos</button><button role="tab" aria-selected="${abaMenu === "chats"}" class="${abaMenu === "chats" ? "on" : ""}" data-acao="abaChats">Chats</button><button role="tab" aria-selected="${abaMenu === "tokens"}" class="${abaMenu === "tokens" ? "on" : ""}" data-acao="abaTokens">Tokens</button></div>` : ""}
    ${logado && abaMenu !== "tokens" ? faixaLimites() : ""}
    ${logado && abaMenu === "tokens" ? menuTokens() : ""}
    ${logado && abaMenu === "chats" ? menuChats() : ""}
    ${logado && abaMenu === "projetos" ? `<h3>Projetos</h3>
      <button class="bItem ${!aberto ? "on" : ""}" data-acao="menuLista">${ico("voltar")}<span>Todos os projetos</span></button>
      ${lista.map(p => { const st = situacao(p.estado).cls;
        return `<button class="bItem ${aberto === p.repo.full_name ? "on" : ""}" data-abrir="${esc(p.repo.full_name)}"><i class="bPonto ${st}"></i><span>${esc(nomeBonito(p.repo))}</span>${p.estado?.contexto?.pct >= 75 ? `<b class="bQuente">${p.estado.contexto.pct}%</b>` : ""}</button>`; }).join("")}
      <button class="bItem" data-acao="menuNovo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>Projeto novo</span></button>` : ""}
    <h3>Ajustes</h3>
    <button class="bItem" data-acao="menuTema"><span class="bAmostra" style="background:${TEMAS[temaAtual()].amostra}"></span><span>Tema: ${esc(TEMAS[temaAtual()].nome)}</span></button>
    ${logado && "Notification" in window ? `<button class="bItem" data-acao="${avisos ? "desligarAvisos" : "avisos"}"><i class="bPonto ${avisos ? "esp" : ""}"></i><span>${avisos ? "Avisos de respostas ligados" : "Avisar quando um chat responder"}</span></button>` : ""}
    <button class="bItem" data-acao="versao">${ico("atualizar")}<span>${telasNovas() || androidNovo() ? "Atualizar: há versão nova" : "Procurar atualização"}</span></button>
    ${logado ? `<button class="bItem" data-acao="guia">${ico("abrir")}<span>Guia e verificação</span></button>` : ""}
    ${android ? `<a class="bItem" href="https://github.com/${esc(DONO_PAGINA || usuario)}/maestro-bolso/releases/latest/download/Maestro-de-bolso.apk">${ico("abrir")}<span>Baixar o app para Android</span></a>` : ""}
    ${logado ? `<button class="bItem bSair" data-acao="sair"><span>Desligar do GitHub neste aparelho</span></button>` : ""}`);
}
let abaMenu = "projetos", todosChats = null;
function menuChats() {
  if (!todosChats) {
    Promise.all(projetos.map(p => chatsDe(p.repo.full_name).catch(() => []))).then(ls => {
      todosChats = ls.flatMap(agruparChats);
      if (!$("#bGaveta").hidden && abaMenu === "chats") desenharMenu();
      setTimeout(() => { todosChats = null; }, 60e3);
    });
    return `<p class="bSub" style="margin:12px 4px">Procurando os chats…</p>`;
  }
  if (!todosChats.length) return `<p class="bSub" style="margin:12px 4px">Nenhum chat registrado ainda. Os chats aparecem aqui depois da primeira mensagem em cada um.</p>`;
  // o principal de cada projeto vem antes; depois, do mais recente ao mais antigo
  const ordem = l => [...l].sort((a, b) => (b.principal - a.principal) || new Date(b.atualizado || 0) - new Date(a.atualizado || 0));
  const trab = g => !g.atual.chat.arquivado && situacao(g.atual).cls === "trab";
  const vivos = ordem(todosChats.filter(trab)), resto = ordem(todosChats.filter(g => !trab(g)));
  return (vivos.length ? `<h3>Trabalhando agora</h3>${vivos.map(g => itemGrupo(g, true)).join("")}` : "")
    + (resto.length ? `<h3>Recentes</h3>${resto.map(g => itemGrupo(g, true)).join("")}` : "");
}
function abrirMenu() {
  desenharMenu();
  const g = $("#bGaveta"); g.hidden = false; requestAnimationFrame(() => g.classList.add("aberta"));
  $("#btMenu").setAttribute("aria-expanded", "true");
  setTimeout(() => $(".bMenu .bItem.on, .bMenu .bItem")?.focus({preventScroll: true}), 250);
}
function fecharMenu() {
  const g = $("#bGaveta"); if (g.hidden) return;
  g.classList.remove("aberta"); $("#btMenu").setAttribute("aria-expanded", "false");
  setTimeout(() => { g.hidden = true; }, 220);
}
document.addEventListener("keydown", e => { if (e.key === "Escape") fecharMenu(); });
// arrastar da gaveta para a esquerda fecha
{ let x0 = null; document.addEventListener("touchstart", e => { if (e.target.closest(".bMenu")) x0 = e.touches[0].clientX; }, {passive: true});
  document.addEventListener("touchend", e => { if (x0 !== null && x0 - e.changedTouches[0].clientX > 60) fecharMenu(); x0 = null; }, {passive: true}); }

function aplicarTema(t) {
  if (!TEMAS[t]) t = "padrao";
  document.body.dataset.tema = t; guardado("tema", t);
  $("#marca").innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${TEMAS[t].marca}</svg>`;
  document.querySelector('meta[name="theme-color"]').content = TEMAS[t].cor || "#13281f";
  if (aberto && detalhe) desenharProjeto(); else if (guardado("token")) desenharLista();
}

// ------------------------------------------------------------------ atualização automática
function pararRelogio() { clearTimeout(relogio); relogio = null; }
function agendar() {
  pararRelogio();
  if (!guardado("token") || (document.hidden && guardado("avisos") !== "sim")) return;
  const trab = aberto ? situacao(detalhe?.p.estado).cls === "trab" : projetos.some(p => situacao(p.estado).cls === "trab");
  relogio = setTimeout(async () => {
    if (aberto && detalhe && !document.hidden) {
      const full = aberto, [e, chats] = await Promise.all([estadoDe(full).catch(() => null), chatsDe(full).catch(() => null)]);
      if (e) vigiarRespostas(full, e);
      if (aberto === full && (e || chats)) { if (e) detalhe.p.estado = e; if (chats) detalhe.chats = chats; desenharProjeto(); }
    } else await carregarLista();
    verificarLimites(); agendarLimites();
    agendar();
  }, document.hidden ? 60000 : trab ? 8000 : 30000);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { aberto ? abrirProjeto(aberto) : carregarLista(); conferirVersao(); } agendar(); });

// ------------------------------------------------------------------ cliques
document.addEventListener("click", ev => {
  const alvo = ev.target.closest("[data-abrir],[data-acao],[data-tema].bTema");
  if (!alvo) return;
  if (alvo.matches(".bModal") && ev.target !== alvo) return;
  if (alvo.closest(".bMenu") && !["fecharMenu", "abaProjetos", "abaChats", "abaTokens"].includes(alvo.dataset.acao)) fecharMenu();
  if (alvo.dataset.abrir) return abrirProjeto(alvo.dataset.abrir).then(agendar);
  if (alvo.classList.contains("bTema")) return aplicarTema(alvo.dataset.tema), modalTemas();
  ({
    voltar: () => history.back(),
    pedir: modalPedir,
    fecharMenu,
    menuLista: () => { if (aberto) history.back(); else { desenharLista(); carregarLista(); } },
    menuNovo: () => { if (aberto) history.back(); setTimeout(modalNovo, aberto ? 80 : 0); },
    menuTema: modalTemas,
    abaProjetos: () => { abaMenu = "projetos"; desenharMenu(); },
    abaChats: () => { abaMenu = "chats"; desenharMenu(); },
    abaTokens: () => { abaMenu = "tokens"; desenharMenu(); },
    principalPC: modalPrincipalPC,
    conversa: () => abrirConversa(alvo.dataset.repo, alvo.dataset.sessao),
    convTodas: () => abrirConversa(alvo.dataset.repo, alvo.dataset.sessao, true),
    compactar: modalCompactar,
    limites: modalLimites,
    continuar: () => { copiar(LIM_TXT).then(ok => toast(ok ? "Copiado: é só colar no chat e enviar." : "Não deu para copiar. Escreva no chat: " + LIM_TXT)); if (modal.firstChild) setTimeout(fecharModal, 400); },
    copiarCompact: () => navigator.clipboard?.writeText("/compact").then(() => { alvo.textContent = "Copiado!"; }),
    avisos: ligarAvisos,
    desligarAvisos: () => { guardado("avisos", null); modalTemas(); },
    guia: () => modalGuia(),
    removerVoz: removerVozBaixada,
    versao: modalVersao,
    procurarVersao: () => conferirVersao(true),
    atualizarTelas,
    fechar: fecharModal,
    chave: () => { guardado("token", null); telaChave(); },
    tentar: () => carregarLista(true),
    sair: () => { ["token", "usuario", "cache", "renovar", "expira", "modo"].forEach(k => guardado(k, null)); usuario = ""; projetos = []; fecharModal(); telaChave(); },
  })[alvo.dataset.acao]?.();
});
window.addEventListener("popstate", () => { if (aberto) { aberto = null; desenharLista(); carregarLista(); agendar(); } });
$("#btAtualizar").onclick = () => { aberto ? abrirProjeto(aberto) : carregarLista(true); };  // força também a lista de repositórios
$("#btTema").onclick = modalTemas;
$("#btMenu").onclick = abrirMenu;
$("#fab").onclick = modalNovo;

// ------------------------------------------------------------------ início
if ("serviceWorker" in navigator) {
  const tinha = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (tinha && !sessionStorage.getItem("bolso.recarregou")) { sessionStorage.setItem("bolso.recarregou", "1"); location.reload(); } });
}
try { const c = JSON.parse(guardado("cache") || "null"); if (c) { usuario = c.usuario; projetos = c.projetos; } } catch {}
usuario ||= guardado("usuario") || "";
if (guardado("temaV") !== "2") { const n = {padrao: "programador", ferro: "reator"}[guardado("tema")]; if (n) guardado("tema", n); guardado("temaV", "2"); }  // nomes trocados na v0.3.0
aplicarTema(guardado("tema") || "padrao");
const pelaNotificacao = new URLSearchParams(location.search).get("p");
const pelosLimites = new URLSearchParams(location.search).get("limite");
navigator.serviceWorker?.addEventListener("message", m => {
  if (m.data?.limite) carregarChatsTodos().then(modalLimites);
  else if (m.data?.projeto) abrirProjeto(m.data.projeto).then(agendar);
});
conferirVersao();
concluirLogin().then(voltou => {
  if (voltou) return;
  if (!guardado("token")) telaChave();
  else {
    // ao abrir o app, entra direto no projeto padrão (se ele estiver entre os projetos); Voltar leva à lista
    // (se o endereço já indica um projeto, como depois de recarregar a página, abre esse)
    const nome = decodeURIComponent(location.hash.slice(1)) || PROJETO_PADRAO;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    const padrao = () => projetos.find(p => p.repo.name === nome && p.repo.name !== ENTRADA)?.repo.full_name;
    const jaNoCache = !pelaNotificacao && padrao();
    if (jaNoCache) abrirProjeto(jaNoCache);
    carregarLista().then(() => {
      if (pelosLimites) { history.replaceState(null, "", location.pathname); return carregarChatsTodos().then(modalLimites); }
      if (pelaNotificacao) { history.replaceState(null, "", location.pathname); return abrirProjeto(pelaNotificacao); }
      if (!jaNoCache && !aberto && padrao()) return abrirProjeto(padrao());
    }).then(agendar);
  }
});
