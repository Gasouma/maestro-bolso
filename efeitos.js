// Maestro de bolso: efeitos do termômetro de contexto por tema, os mesmos do painel do PC.
// O desenho das animações (FX, ALIVIO, animarAlivio) vem do web/index.html, copiado por montar.py para maestro-efeitos.js;
// aqui só se troca o alvo (no PC é o chat em foco; aqui é o elemento que o app.js passar).
//
//   efeitosBolso.sobrecarga(el, true|false)  liga/desliga o efeito de 90%+ dentro da área de el (fica atrás do conteúdo)
//   efeitosBolso.aoCompactar(el)             alívio do tema atual sobre/ao redor de el (desliga a sobrecarga de el)
//   efeitosBolso.simular("zen")              teste: sobrecarga por 3,5 s e depois o alívio (tema opcional, só durante o teste)
(() => {
  const M = window.maestroFx;
  const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const ligados = new Map();  // el -> {tema, camada, obs, w, h, posto, timer}

  // o efeito do tema Claude usa <use href="#i-marca"> (no PC esse símbolo leva a marca do tema)
  function marcaDoTema(t) {
    let s = document.getElementById("i-marca");
    if (!s) {
      document.body.insertAdjacentHTML("beforeend", '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="i-marca" viewBox="0 0 24 24"></symbol></svg>');
      s = document.getElementById("i-marca");
    }
    s.innerHTML = TEMAS[t]?.marca || "";
  }

  function desenhar(el, info) {
    const t = temaAtual(), r = el.getBoundingClientRect();
    Object.assign(info, {tema: t, w: Math.round(r.width), h: Math.round(r.height)});
    if (!info.camada) {
      info.camada = document.createElement("div");
      info.camada.className = "efFx";
      info.camada.setAttribute("aria-hidden", "true");
    }
    if (info.camada.parentNode !== el) el.prepend(info.camada);
    if (calmo() || !M) { info.camada.innerHTML = ""; return; }
    if (t === "claude") marcaDoTema(t);
    M.usar(el);
    try { info.camada.innerHTML = (M.FX[t] || M.FX.padrao)(); } finally { M.usar(null); }
    // a chuva do matrix: no PC o FX procura ".fx .chuvaFx"; aqui cada camada liga a sua
    info.camada.querySelectorAll(".chuvaFx").forEach(c => M.chuvaDigital(c, true));
  }

  function desligar(el, info) {
    info.obs?.disconnect(); clearTimeout(info.timer);
    info.camada?.remove();
    el.classList.remove("efCritico", "efPosto");
    ligados.delete(el);
  }

  // elementos que saíram da página (o app redesenha a tela) não ficam presos aqui
  function varrer() { for (const [el, info] of ligados) if (!el.isConnected) desligar(el, info); }

  function sobrecarga(el, ligado = true) {
    varrer();
    if (!el) return;
    let info = ligados.get(el);
    if (!ligado) { if (info) desligar(el, info); return; }
    if (info && info.tema === temaAtual() && info.camada?.parentNode === el) return;  // já está ligado
    if (!info) {
      info = {};
      ligados.set(el, info);
      if (getComputedStyle(el).position === "static") el.classList.add("efPosto");
      el.classList.add("efCritico");
      info.obs = new ResizeObserver(() => {
        clearTimeout(info.timer);
        info.timer = setTimeout(() => {
          if (!el.isConnected) return desligar(el, info);
          const r = el.getBoundingClientRect();
          if (Math.abs(r.width - info.w) > 12 || Math.abs(r.height - info.h) > 12) desenhar(el, info);
        }, 250);
      });
      info.obs.observe(el);
    }
    desenhar(el, info);
  }

  // o palco do alívio: um retângulo fixo em volta de el, com espaço para o emblema e a placa, sempre dentro da tela
  function palco(el) {
    const vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight;
    const r = el?.isConnected ? el.getBoundingClientRect() : null;
    const visivel = r && r.width > 0 && r.bottom > 0 && r.top < vh;
    const w = Math.min(vw, Math.max(visivel ? r.width : 0, 340)), h = Math.min(vh, Math.max(visivel ? r.height : 0, 380));
    const cx = visivel ? r.left + r.width / 2 : vw / 2, cy = visivel ? r.top + r.height / 2 : vh / 2;
    const p = document.createElement("div");
    p.className = "efPalco";
    p.setAttribute("aria-hidden", "true");
    p.style.cssText = `left:${Math.max(0, Math.min(vw - w, cx - w / 2)).toFixed(0)}px;top:${Math.max(0, Math.min(vh - h, cy - h / 2)).toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px`;
    document.body.appendChild(p);
    return p;
  }

  function aoCompactar(el) {
    varrer();
    if (el && ligados.has(el)) desligar(el, ligados.get(el));
    const t = temaAtual(), p = palco(el);
    if (el?.isConnected) {  // o termômetro reage junto (.termometro.aliviando no PC)
      el.classList.remove("efAliviando"); void el.offsetWidth; el.classList.add("efAliviando");
      setTimeout(() => el.classList.remove("efAliviando"), 2000);
    }
    if (calmo() || !M) {  // movimento reduzido: só a placa, parada
      p.innerHTML = `<div class="efPlacaCalma placa">${esc((M?.ALIVIO[t] || {txt: "Contexto compactado"}).txt)}</div>`;
      setTimeout(() => p.remove(), 2600);
      return;
    }
    M.animarAlivio(p);
    setTimeout(() => p.remove(), 3600);
  }

  function rotuloAlerta(t) {
    const al = TEMAS[t]?.alerta || {l1: "Contexto", l2: "alto", acao: "Compactar"};
    return `${al.l1.replace(/-$/, "")}${al.l1.endsWith("-") ? "" : " "}${al.l2} · ${al.acao}`;
  }

  async function simular(tema) {
    if (tema && !TEMAS[tema]) throw new Error(`tema desconhecido: ${tema} (use ${Object.keys(TEMAS).join(", ")})`);
    const antes = document.body.dataset.tema;
    if (tema) document.body.dataset.tema = tema;
    const t = temaAtual();
    let el = document.querySelector(".bTermo"), demo = null;
    if (!el) {
      demo = el = document.createElement("div");
      demo.className = "bCard efDemo";
      demo.innerHTML = `<h3>Simulação</h3><p class="bSub">Contexto em 95%: ${esc(rotuloAlerta(t))}</p>`;
      (document.getElementById("bTela") || document.body).prepend(demo);
    }
    el.scrollIntoView?.({block: "center"});
    const placa = document.createElement("div");
    placa.className = "efSimPlaca placa";
    placa.textContent = `Simulação · ${rotuloAlerta(t)}`;
    document.body.appendChild(placa);
    sobrecarga(el, true);
    await espera(3500);
    placa.remove();
    aoCompactar(el);
    await espera(3700);
    demo?.remove();
    if (tema && document.body.dataset.tema === tema) document.body.dataset.tema = antes;
    return t;
  }

  // trocar o tema redesenha as sobrecargas ligadas com o efeito do tema novo
  new MutationObserver(() => {
    varrer();
    for (const [el, info] of ligados) if (info.tema !== temaAtual()) desenhar(el, info);
  }).observe(document.documentElement, {subtree: true, attributes: true, attributeFilter: ["data-tema"]});

  window.efeitosBolso = {aoCompactar, sobrecarga, simular};
})();
