// copiado do painel do PC (web/index.html) por bolso/montar.py; não edite aqui (quem usa é o efeitos.js)
window.maestroFx = (() => {
let alvoFx = null;
const fxAlvo = () => alvoFx, $ = s => document.querySelector(s);

const FOLHAS_TONS = ["#24561a", "#2f6b1f", "#3f8526", "#519c2e", "#6bb337", "#8fcb4f", "#b2df6e"];

function folhagem(x, y, r, rs, extra = ""){
  // copa achatada (mais larga que alta), escura embaixo e clara em cima, com raminhos claros aparecendo
  let h = `<ellipse cx="${x.toFixed(1)}" cy="${(y + r*.32).toFixed(1)}" rx="${(r*1.15).toFixed(1)}" ry="${(r*.32).toFixed(1)}" fill="#14300f" opacity=".55"/>`;
  for (let q = 0; q < 3; q++) { const a = Math.PI + (rs() - .5) * 2.2;
    h += `<path d="M${x.toFixed(1)} ${(y + r*.2).toFixed(1)}l${(Math.cos(a) * r * .9).toFixed(1)} ${(Math.sin(a) * r * .35 - r*.15).toFixed(1)}" stroke="#c9bda6" stroke-width=".9" stroke-linecap="round" fill="none"/>`; }
  const n = Math.round(10 + r * 1.7), k = Math.max(.55, r / 15);
  for (let q = 0; q < n; q++) {
    const a = rs() * Math.PI * 2, d = Math.sqrt(rs()), lx = x + Math.cos(a) * d * r * 1.2, ly = y + Math.sin(a) * d * r * .5 - r * .08;
    const alto = (y - ly) / (r * .5), tom = Math.max(0, Math.min(6, Math.round(2.6 + alto * 2.2 + (rs() - .5) * 2.4)));
    const rx = (1.9 + rs() * 1.9) * k;
    h += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(rx * .52).toFixed(1)}" transform="rotate(${(rs() * 180).toFixed(0)} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="${FOLHAS_TONS[tom]}"/>`;
  }
  // raminhos claros aparecendo entre as folhas: saem do miolo, bifurcam e passam um pouco da borda
  for (let q = 0; q < 2 + (r > 12 ? 1 : 0); q++) {
    const lado = q % 2 ? 1 : -1, a = (lado > 0 ? 0 : Math.PI) + (rs() - .5) * .7, L = r * (.85 + rs() * .45);
    const x1 = x + Math.cos(a) * L * .55, y1 = y + Math.sin(a) * L * .25 + r * .05, x2 = x + Math.cos(a) * L * 1.12, y2 = y + Math.sin(a) * L * .35 - r * .12;
    const fx = x1 + Math.cos(a - lado * .9) * L * .35, fy = y1 - L * .22;
    const d = `M${x.toFixed(1)} ${(y + r*.18).toFixed(1)}Q${x1.toFixed(1)} ${(y1 + 1).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}M${x1.toFixed(1)} ${y1.toFixed(1)}L${fx.toFixed(1)} ${fy.toFixed(1)}`;
    h += `<path d="${d}" stroke="#3e362d" stroke-width="${(1.5 * k).toFixed(1)}" fill="none" stroke-linecap="round" opacity=".5"/><path d="${d}" stroke="#d9cfbd" stroke-width="${(.85 * k).toFixed(1)}" fill="none" stroke-linecap="round" opacity=".9"/>`;
    for (let f = 0; f < 3; f++) { const t = .55 + f * .2, px = x1 + (x2 - x1) * (t - .5) * 2, py = y1 + (y2 - y1) * (t - .5) * 2, rx = (1.6 + rs()) * k;
      h += `<ellipse cx="${px.toFixed(1)}" cy="${(py - 1).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(rx*.5).toFixed(1)}" transform="rotate(${(rs()*180).toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})" fill="${FOLHAS_TONS[4 + (f % 3)]}"/>`; }
  }
  return `<g ${extra}>${h}</g>`;
}

function fxFaixa(alvo){
  if (!alvo.classList.contains("painel")) return null;
  const r = alvo.getBoundingClientRect(), cab = alvo.querySelector(".pcab"), ent = alvo.querySelector(".pentrada");
  const top = cab ? cab.getBoundingClientRect().bottom - r.top : 0, bottom = ent ? r.bottom - ent.getBoundingClientRect().top : 0;
  return {top, bottom, H: r.height - top - bottom};
}

function fxCaixa(){ const a = fxAlvo(), r = a.getBoundingClientRect(), f = fxFaixa(a); return {W: r.width || 600, H: (f ? f.H : r.height) || 600}; }

function telaRect(){ const {W} = fxCaixa(); const w = Math.min(280, W * .7); return {left: W/2 - w/2, top: 46, width: w, height: 48}; }

const rnd = () => Math.random();

const FX = {
  steampunk(){
    const r = telaRect(), {W, H} = fxCaixa();
    const fogueira = (lado, larg, alt) => {
      const camada = (n, cls, tMin, tVar, dMin, dVar, abre, sobe) => { let p = "";
        for (let i = 0; i < n; i++) { const x = 50 + (rnd() - .5) * abre * 100, d = dMin + rnd()*dVar, t = tMin + rnd()*tVar;
          p += `<span style="left:${x.toFixed(1)}%;--t:${t.toFixed(0)}px;--sx:${((50 - x)/100*larg*.7).toFixed(0)}px;--sobe:${sobe};animation-duration:${d.toFixed(2)}s;animation-delay:-${(rnd()*d).toFixed(2)}s"></span>`; }
        return `<div class="${cls}">${p}</div>`; };
      return `<div class="fogueira ${lado}" style="width:${larg}px;--alt:${alt}px;height:${alt}px">
        ${camada(60, "chamaFora", 34, 34, .9, .8, .9, 1)}${camada(34, "chamaMeio", 26, 20, .7, .5, .55, .7)}${camada(18, "chamaNucleo", 18, 14, .5, .4, .35, .4)}</div>`; };
    let h = `<div class="brasa" style="--sobeF:-${(H*.8).toFixed(0)}px"></div>` + fogueira("e", Math.min(220, W*.3), Math.min(190, H*.3)) + fogueira("d", Math.min(240, W*.32), Math.min(210, H*.33));
    for (let i = 0; i < 26; i++) h += `<span class="faisca" style="left:${(rnd()*100).toFixed(1)}%;--dx:${((rnd() - .5)*120).toFixed(0)}px;--sobeF:-${(H*.85).toFixed(0)}px;animation-duration:${(2.5 + rnd()*2.5).toFixed(2)}s;animation-delay:-${(rnd()*5).toFixed(2)}s"></span>`;
    for (let i = 0; i < 16; i++) { const lado = i % 2 ? 1 : -1;
      h += `<span class="fumoG" style="left:${(r.left + r.width/2 + lado*r.width*(.2 + rnd()*.25)).toFixed(0)}px;top:${(r.top + r.height*.3).toFixed(0)}px;--dx:${(lado*(60 + rnd()*W*.35)).toFixed(0)}px;--dy:${(10 + rnd()*150).toFixed(0)}px;animation-duration:${(2.2 + rnd()*1.8).toFixed(2)}s;animation-delay:-${(rnd()*4).toFixed(2)}s"></span>`; }
    return h;
  },
  abismo(){
    const r = telaRect();
    let h = `<div class="vinhetaAlerta"></div><div class="apagao"></div><div class="giroflex e"></div><div class="giroflex d"></div>
      <svg class="racha" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px" viewBox="0 0 280 48" preserveAspectRatio="none"><path d="M196 0l-9 13 11 7-15 11 5 17M187 13l-24 5-7 12M198 20l20 7 7 15M183 31l-22 11M64 48l7-14-9-8 12-10M71 34l18 3" fill="none" stroke="#e9fffb" stroke-width="1.1" opacity=".9"/></svg>`;
    for (let i = 0; i < 30; i++) h += `<span class="vaza" style="--sobeV:-${(fxCaixa().H + 40).toFixed(0)}px;left:${(rnd()*100).toFixed(1)}%;--s:${(4 + rnd()*12).toFixed(0)}px;animation-duration:${(2 + rnd()*3).toFixed(2)}s;animation-delay:-${(rnd()*5).toFixed(2)}s"></span>`;
    return h;
  },
  sintetizador(){ return `<div class="vhs"></div><div class="vhs b"></div><div class="ruidoTv"></div><div class="bordaNeon"></div>`; },
  zen(){
    // um bonsai de verdade invadindo o chat: tronco retorcido e claro subindo do canto direito (ao lado do termômetro),
    // galhos quase horizontais que se abrem para a esquerda e copas de folhinhas brotando nas pontas
    const {W, H} = fxCaixa(), e = Math.max(.55, Math.min(1.2, Math.min(W, H) / 520));
    let s = 29; const rs = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    let galhos = "", folhas = "";
    const traco = (d, w, ini, dur) => [["#3a3128", w + 3], ["#a59780", w], ["#ddd2bf", w * .28]].map(([c, l], i) =>
      `<path d="${d}" pathLength="1" style="stroke:${c};stroke-width:${l.toFixed(1)};animation-delay:${ini.toFixed(2)}s;animation-duration:${dur.toFixed(2)}s${i === 2 ? ";opacity:.7" : ""}"/>`).join("");
    const copa = (x, y, r, atraso) => { folhas += folhagem(x, y, r, rs, `class="folhaInv" style="animation-delay:${atraso.toFixed(2)}s"`); };
    const galho = (x, y, ang, len, esp, niv, ini) => {
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len, nx = -Math.sin(ang), ny = Math.cos(ang), w = (rs() - .5) * len * .32;
      const c1 = [x + Math.cos(ang)*len*.33 + nx*w, y + Math.sin(ang)*len*.33 + ny*w], c2 = [x + Math.cos(ang)*len*.66 - nx*w*.6, y + Math.sin(ang)*len*.66 - ny*w*.6];
      const dur = 1 + niv * .25;
      galhos += traco(`M${x.toFixed(0)} ${y.toFixed(0)}C${c1.map(v => v.toFixed(0))} ${c2.map(v => v.toFixed(0))} ${x2.toFixed(0)} ${y2.toFixed(0)}`, esp, ini, dur);
      const fim = ini + dur;
      if (niv >= 1) copa(x2, y2 - 4 * e, (16 + esp * 2.2) * e, fim - .35);
      if (niv >= 1 && rs() < .55) copa((x + x2) / 2, (y + y2) / 2 - 6 * e, (11 + esp * 1.5) * e, ini + dur * .7);
      if (niv < 3) {
        galho(x2, y2, ang + (rs() - .5) * .5 - .08, len * .6, esp * .58, niv + 1, fim - .25);
        if (rs() < .75) galho((x + x2) / 2, (y + y2) / 2, ang + (rs() < .5 ? -.55 : .45), len * .45, esp * .5, niv + 1, ini + dur * .55);
      }
    };
    // tronco em segmentos (grosso na base, com curvas fortes), cada um cresce depois do anterior
    const pts = [[W + 14, H + 10], [W * .9, H * .84], [W * .96, H * .7], [W * .82, H * .6], [W * .87, H * .48], [W * .74, H * .4]];
    let ini = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], esp = (30 - i * 4.5) * e, dur = .55;
      const mx = (a[0] + b[0]) / 2 + (i % 2 ? -1 : 1) * 18 * e, my = (a[1] + b[1]) / 2;
      galhos += traco(`M${a[0].toFixed(0)} ${a[1].toFixed(0)}Q${mx.toFixed(0)} ${my.toFixed(0)} ${b[0].toFixed(0)} ${b[1].toFixed(0)}`, esp, ini, dur + .1);
      if (i >= 1) galho(b[0], b[1], Math.PI + .12 - (i % 2) * .22, W * (.26 + rs() * .1), esp * .5, 0, ini + dur);
      ini += dur;
    }
    galho(pts.at(-1)[0], pts.at(-1)[1], Math.PI + .25, W * .34, 9 * e, 0, ini);
    galho(pts.at(-1)[0], pts.at(-1)[1], -Math.PI / 2 - .5, H * .18, 7 * e, 1, ini);
    return `<svg class="invasao" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g class="galhosInv">${galhos}</g>${folhas}</svg>`;
  }};

Object.assign(FX, {
  claude(){ return `<div class="bordaClaude"></div><svg class="estrelaClaude" viewBox="0 0 24 24"><use href="#i-marca"/></svg>`; },
  padrao(){ return `<div class="bordaErro"></div><div class="barraErro">⚠ Contexto em 95%: a próxima resposta pode compactar a conversa sozinha. Use Compactar para liberar espaço.</div>`; },
  classico(){ return `<div class="holofote"></div><div class="cortinaC e"></div><div class="cortinaC d"></div><div class="sanefa"></div>`; },
  matrix(){ setTimeout(() => { const c = document.querySelector(".fx .chuvaFx"); if (c) chuvaDigital(c, true); }); return `<canvas class="chuvaFx"></canvas><div class="glitchM"></div>`; },
  /* tema-ferro:inicio */ferro(){  // alerta de HUD: vinheta vermelha pulsando, cantos de mira, varredura, alvos travando e a placa de potência crítica
    let h = `<div class="hudVinheta"></div><div class="hudGrade"></div><div class="hudVarre"></div>` + ["a", "b", "c", "d"].map(c => `<i class="hudCanto ${c}"></i>`).join("");
    for (let i = 0; i < 6; i++) h += `<span class="hudAlvo" style="left:${(8 + rnd()*80).toFixed(1)}%;top:${(10 + rnd()*70).toFixed(1)}%;animation-delay:-${(rnd()*3).toFixed(2)}s"></span>`;
    return h + `<div class="hudAviso"><b>⚠ ${TEMAS.ferro.alerta.l1} ${TEMAS.ferro.alerta.l2}</b><span>Reator acima de 90% · ${TEMAS.ferro.alerta.verbo}</span></div>`;
  },
  /* tema-ferro:fim */});

function chuvaDigital(cv, intensa){
  const ctx = cv.getContext("2d"), tam = intensa ? 15 : 17, glifos = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎ0123456789";
  let cols = [], w = 0, h = 0, ult = 0;
  const medir = () => { w = cv.width = cv.clientWidth; h = cv.height = cv.clientHeight; cols = Array.from({length: Math.ceil(w / tam)}, () => Math.random() * -h / tam); };
  medir();
  const passo = t => {
    if (!cv.isConnected) return;
    requestAnimationFrame(passo);
    if (t - ult < (intensa ? 45 : 70)) return; ult = t;
    if (cv.clientWidth !== w || cv.clientHeight !== h) medir();
    ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0,.1)"; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over"; ctx.font = `${tam}px "MS Gothic","Yu Gothic",monospace`;
    cols.forEach((y, i) => { ctx.fillStyle = Math.random() < .06 ? "#e8ffe8" : "#00ff41";
      ctx.fillText(glifos[Math.random() * glifos.length | 0], i * tam, y * tam);
      cols[i] = y * tam > h && Math.random() > .97 ? 0 : y + 1; });
  };
  requestAnimationFrame(passo);
}

const ALIVIO = {  // cada tema encerra a sobrecarga com a ação do próprio botão (TEMAS[*].alerta.acao)
  steampunk:    {txt: "Caldeira resfriada"},
  abismo:       {txt: "Pressão equalizada"},
  sintetizador: {txt: "Fita rebobinada"},
  zen:          {txt: "Jardim podado"},
  claude:       {txt: "Contexto compactado"},
  padrao:       {txt: "✓ Contexto compactado"},
  classico:     {txt: "Diminuendo"},
  matrix:       {txt: "Desconectado"},
  /* tema-ferro:inicio */ferro:        {txt: "Reator estabilizado"},/* tema-ferro:fim */
};

const aleat = (a, b) => (a + Math.random() * (b - a));

const AL_TERMO = `<svg class="alEmb alTermoFrio" viewBox="0 0 60 150"><defs><linearGradient id="atVidro" x1="0" x2="1"><stop offset="0" stop-color="#ffffff40"/><stop offset=".5" stop-color="#ffffff10"/><stop offset="1" stop-color="#ffffff30"/></linearGradient>
  <linearGradient id="atLatao" x1="0" x2="1"><stop offset="0" stop-color="#6a4512"/><stop offset=".45" stop-color="#f0c06a"/><stop offset="1" stop-color="#6a4512"/></linearGradient></defs>
  <rect x="8" y="4" width="44" height="118" rx="8" fill="url(#atLatao)" stroke="#2a1a08" stroke-width="1.5"/>
  ${[0,1,2,3,4,5,6,7].map(k => `<line x1="12" x2="${k % 2 ? 17 : 21}" y1="${16 + k*12}" y2="${16 + k*12}" stroke="#2a1a08" stroke-width="1.4"/>`).join("")}
  <rect x="24" y="10" width="12" height="104" rx="6" fill="#140c04" stroke="#2a1a08"/>
  <rect class="alMerc" x="26" y="12" width="8" height="104" rx="4"/>
  <circle cx="30" cy="128" r="17" fill="url(#atLatao)" stroke="#2a1a08" stroke-width="1.5"/><circle class="alMercB" cx="30" cy="128" r="11"/>
  <rect x="24" y="10" width="12" height="104" rx="6" fill="url(#atVidro)"/></svg>`;

const AL_VOLANTE = `<svg class="alEmb alVolante" viewBox="0 0 120 120"><defs><radialGradient id="avCobre" cx=".35" cy=".3"><stop offset="0" stop-color="#c9fff5"/><stop offset=".5" stop-color="#2a8f86"/><stop offset="1" stop-color="#06303a"/></radialGradient></defs>
  <circle cx="60" cy="60" r="56" fill="#03141acc" stroke="#4fe0d2" stroke-width="2" stroke-dasharray="4 5"/>
  <g class="alRoda"><circle cx="60" cy="60" r="40" fill="none" stroke="url(#avCobre)" stroke-width="9"/>
  ${[0,60,120,180,240,300].map(a => `<line x1="60" y1="60" x2="${(60 + 40*Math.sin(a*Math.PI/180)).toFixed(1)}" y2="${(60 - 40*Math.cos(a*Math.PI/180)).toFixed(1)}" stroke="url(#avCobre)" stroke-width="6" stroke-linecap="round"/>
    <circle cx="${(60 + 47*Math.sin(a*Math.PI/180)).toFixed(1)}" cy="${(60 - 47*Math.cos(a*Math.PI/180)).toFixed(1)}" r="5" fill="#9ff3e6"/>`).join("")}
  <circle cx="60" cy="60" r="11" fill="url(#avCobre)" stroke="#c9fff5" stroke-width="1.5"/></g></svg>`;

const AL_FITA = `<svg class="alEmb alFita" viewBox="0 0 160 104"><rect x="3" y="3" width="154" height="98" rx="9" fill="#1a0b2e" stroke="#ff2fb9" stroke-width="2.5"/>
  <rect x="16" y="14" width="128" height="22" rx="3" fill="#2de2e622" stroke="#2de2e6"/><text x="80" y="30" text-anchor="middle" font-size="11" font-family="Bahnschrift" fill="#2de2e6" letter-spacing="2">CONTEXTO · LADO A</text>
  <rect x="30" y="44" width="100" height="34" rx="17" fill="#0a0414" stroke="#9d4dff"/>
  ${[52,108].map(x => `<g class="alCarretel" style="transform-origin:${x}px 61px"><circle cx="${x}" cy="61" r="13" fill="#f9c80e22" stroke="#f9c80e" stroke-width="2"/>
    ${[0,60,120].map(a => `<line x1="${x}" y1="61" x2="${(x + 11*Math.sin(a*Math.PI/180)).toFixed(1)}" y2="${(61 - 11*Math.cos(a*Math.PI/180)).toFixed(1)}" stroke="#f9c80e" stroke-width="2.5"/>`).join("")}</g>`).join("")}
  <path d="M40 92h80" stroke="#ff2fb9" stroke-width="2"/></svg>`;

const AL_TESOURA = `<svg class="alEmb alTesoura" viewBox="0 0 120 120"><g fill="none" stroke-linecap="round">
  <g class="alLamina a"><path d="M60 62L104 20" stroke="#d9dde0" stroke-width="7"/><path d="M60 62L104 20" stroke="#8b949a" stroke-width="2"/><ellipse cx="38" cy="86" rx="15" ry="11" stroke="#8a3b2e" stroke-width="7" transform="rotate(-40 38 86)"/></g>
  <g class="alLamina b"><path d="M60 62L104 104" stroke="#d9dde0" stroke-width="7"/><path d="M60 62L104 104" stroke="#8b949a" stroke-width="2"/><ellipse cx="38" cy="38" rx="15" ry="11" stroke="#8a3b2e" stroke-width="7" transform="rotate(40 38 38)"/></g>
  <circle cx="60" cy="62" r="4.5" fill="#d8c48a" stroke="#3a2a14" stroke-width="1.5"/></g></svg>`;

const AL_DIMIN = `<svg class="alEmb alDimin" viewBox="0 0 232 90"><path class="alGrampo" d="M12 18L170 44L12 70" fill="none" stroke="#e6c97a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/>
  <text class="alPP" x="184" y="56" font-size="34" font-style="italic" font-weight="700" font-family="Georgia,serif" fill="#f5ecd7">pp</text></svg>`;

function animarAlivio(alvo){
  if (!alvo || !alvo.isConnected) return;
  const t = temaAtual(), cfg = ALIVIO[t] || ALIVIO.padrao, f = fxFaixa(alvo);
  const a = document.createElement("div"); a.className = "alivioChat tema-" + t;
  if (f) { a.style.top = f.top + "px"; a.style.bottom = f.bottom + "px"; }
  let h = `<div class="alOnda"></div>`;
  const parts = (n, fn) => { for (let i = 0; i < n; i++) h += fn(i); };
  if (t === "steampunk") {  // brasa apagando, gelo nas bordas e o chiado de vapor do metal resfriado
    h += `<div class="alBrasa"></div><div class="alGelo"></div>` + AL_TERMO;
    parts(12, () => `<span class="alP vapor" style="left:${aleat(40, 60).toFixed(1)}%;bottom:auto;top:40%;--dx:${aleat(-120, 120).toFixed(0)}px;--s:${aleat(.6, 1.3).toFixed(2)};animation-delay:${aleat(.5, 1.4).toFixed(2)}s;animation-duration:${aleat(1.6, 2.4).toFixed(2)}s"></span>`);
    parts(16, i => { const borda = i % 4, x = borda < 2 ? aleat(2, 98) : borda === 2 ? aleat(1, 8) : aleat(92, 99), y = borda === 0 ? aleat(1, 8) : borda === 1 ? aleat(90, 98) : aleat(5, 95);
      return `<span class="alCristal" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${aleat(.6, 1.4).toFixed(2)};animation-delay:${aleat(.3, 1).toFixed(2)}s">✻</span>`; });
  } else if (t === "abismo") {  // o volante gira, a profundidade cai e um jato de bolhas escapa
    h += `<div class="alAnel"></div><div class="alAnel b"></div>` + AL_VOLANTE + `<div class="alProf">−4.000 m</div>`;
    parts(26, () => `<span class="alP bolha" style="left:${aleat(44, 56).toFixed(1)}%;bottom:auto;top:46%;--dx:${aleat(-140, 140).toFixed(0)}px;--s:${aleat(.5, 1.5).toFixed(2)};animation-delay:${aleat(.7, 1.6).toFixed(2)}s;animation-duration:${aleat(1.2, 2).toFixed(2)}s"></span>`);
    parts(10, () => `<span class="alP bolha" style="left:${aleat(4, 96).toFixed(1)}%;--dx:${aleat(-30, 30).toFixed(0)}px;--s:${aleat(.4, .9).toFixed(2)};animation-delay:${aleat(0, 1.2).toFixed(2)}s;animation-duration:${aleat(1.8, 2.6).toFixed(2)}s"></span>`);
  } else if (t === "sintetizador") {  // rebobinando: faixa de tracking do VHS, ◀◀ na tela e a fita girando
    h += `<div class="alVhs"></div><div class="alOsd">◀◀ REW</div>` + AL_FITA;
  } else if (t === "zen") {  // a tesoura poda, folhas e pétalas caem e o lago se acalma em ondas
    h += AL_TESOURA + `<div class="alLago"><i></i><i></i><i></i></div>`;
    parts(18, i => `<span class="alP petala ${i % 3 ? "" : "folha"}" style="left:${aleat(30, 70).toFixed(1)}%;top:${aleat(30, 42).toFixed(1)}%;--dx:${aleat(-110, 110).toFixed(0)}px;--r:${aleat(-400, 400).toFixed(0)}deg;--s:${aleat(.7, 1.4).toFixed(2)};animation-delay:${aleat(.55, 1.3).toFixed(2)}s;animation-duration:${aleat(1.6, 2.4).toFixed(2)}s"></span>`);
  } else if (t === "claude" || t === "padrao") {  // as linhas da conversa se dobram numa só (o resumo)
    h += (t === "claude" ? `<div class="alEmb alAsterisco">✳</div>` : `<div class="alProg"><i></i></div>`)
      + `<div class="alLinhas">${[92, 74, 86, 60, 80, 68].map((w, k) => `<i style="width:${w}%;animation-delay:${.25 + k*.08}s"></i>`).join("")}<b></b></div>`;
  } else if (t === "classico") {  // só as cortinas do teatro: fecham e reabrem
    h = `<div class="alCortina e"></div><div class="alCortina d"></div><div class="alBambinela"></div>`;
  } else if (t === "matrix") {  // a chuva de código volta para cima, a tela falha e apaga em branco
    h += `<div class="alGlitch"></div><div class="alFlash"></div>`;
    parts(26, () => `<span class="alP glifo sobe" style="left:${aleat(2, 98).toFixed(1)}%;--dx:0px;--s:${aleat(.6, 1.2).toFixed(2)};animation-delay:${aleat(0, .9).toFixed(2)}s;animation-duration:${aleat(1, 1.8).toFixed(2)}s">${"01ｱｲｳｴｵｶｷ"[Math.random()*9|0]}</span>`);
  } /* tema-ferro:inicio */else if (t === "ferro") {  // o reator estabiliza: as bobinas acendem uma a uma, o núcleo volta ao ciano e a potência desce
    h += `<div class="alAnel"></div><div class="alAnel b"></div><div class="alHud"></div>
      <svg class="alEmb alReator" viewBox="0 0 120 120"><defs><radialGradient id="arNuc"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#d8fcff"/><stop offset=".75" stop-color="#2ad4ff"/><stop offset="1" stop-color="#0b3a4a"/></radialGradient></defs>
        <circle cx="60" cy="60" r="56" fill="#061019e6" stroke="#f2c14e" stroke-width="3"/><circle cx="60" cy="60" r="51" fill="none" stroke="#c4161c" stroke-width="2"/>
        ${[...Array(10)].map((_, i) => `<rect class="alBobina" x="54" y="14" width="12" height="15" rx="2" transform="rotate(${i * 36} 60 60)" style="animation-delay:${(.35 + i * .09).toFixed(2)}s"/>`).join("")}
        <circle class="alNucleo" cx="60" cy="60" r="22" fill="url(#arNuc)"/><circle cx="60" cy="60" r="22" fill="none" stroke="#bff9ff" stroke-width="1.5"/></svg><div class="alPot">95%</div>`;
    parts(12, i => `<span class="alFaixa" style="--a:${i * 30}deg;animation-delay:${(.9 + (i % 4) * .06).toFixed(2)}s"></span>`);
  } /* tema-ferro:fim */
  if (t !== "classico") h += `<div class="alTxt placa">${esc(cfg.txt)}</div>`;
  a.innerHTML = h; alvo.appendChild(a);
  if (t === "abismo") {  // a profundidade sobe até a superfície
    const el = a.querySelector(".alProf"), t0 = performance.now();
    const passo = agora => { const k = Math.min(1, Math.max(0, (agora - t0 - 500) / 1300)), m = Math.round(4000 * (1 - (1 - Math.pow(1 - k, 3))));
      if (el.isConnected) { el.textContent = m ? `−${m.toLocaleString("pt-BR")} m` : "superfície"; if (k < 1) requestAnimationFrame(passo); } };
    requestAnimationFrame(passo);
  }
  /* tema-ferro:inicio */if (t === "ferro") {  // a potência do reator desce de 95% para a faixa segura
    const el = a.querySelector(".alPot"), t0 = performance.now();
    const passo = agora => { const k = Math.min(1, Math.max(0, (agora - t0 - 400) / 1400)), v = Math.round(95 - 55 * (1 - Math.pow(1 - k, 3)));
      if (el.isConnected) { el.textContent = `${v}%`; el.classList.toggle("ok", k >= 1); if (k < 1) requestAnimationFrame(passo); } };
    requestAnimationFrame(passo);
  }
  /* tema-ferro:fim */
  const termo = $(".termoCol .termometro");  // o termômetro reage junto
  if (termo) { termo.classList.remove("aliviando"); void termo.offsetWidth; termo.classList.add("aliviando"); setTimeout(() => termo.classList.remove("aliviando"), 2000); }
  setTimeout(() => a.parentNode?.removeChild(a), 3400);
}

return {FX, ALIVIO, animarAlivio, chuvaDigital, usar(el){ alvoFx = el; }};
})();
