// copiado do painel do PC (web/index.html) por bolso/montar.py; não edite aqui
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const fmt = n => n >= 1e9 ? (n/1e9).toFixed(2)+"B" : n >= 1e6 ? (n/1e6).toFixed(1)+"M" : n >= 1e3 ? (n/1e3).toFixed(1)+"k" : String(n|0);

function md(src){
  const blocos = [];
  let s = String(src ?? "").replace(/```(\w*)\n?([\s\S]*?)```/g, (_, l, c) => { blocos.push(`<pre><code>${esc(c)}</code></pre>`); return `\u0000${blocos.length-1}\u0000`; });
  s = esc(s);
  const inline = t => t.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<code title="$2">$1</code>');
  const L = s.split("\n"), out = []; let i = 0;
  while (i < L.length){
    const l = L[i];
    if (/^\u0000\d+\u0000$/.test(l.trim())) { out.push(l.trim()); i++; continue; }
    const h = l.match(/^(#{1,4})\s+(.*)/); if (h){ out.push(`<h3>${inline(h[2])}</h3>`); i++; continue; }
    if (/^\s*\|.*\|\s*$/.test(l) && i+1 < L.length && /^\s*\|[\s:|-]+\|\s*$/.test(L[i+1])){
      const cel = r => r.trim().replace(/^\||\|$/g,"").split("|").map(c => inline(c.trim()));
      let t = "<table><tr>" + cel(l).map(c=>`<th>${c}</th>`).join("") + "</tr>"; i += 2;
      while (i < L.length && /^\s*\|.*\|\s*$/.test(L[i])) { t += "<tr>" + cel(L[i]).map(c=>`<td>${c}</td>`).join("") + "</tr>"; i++; }
      out.push(t + "</table>"); continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)){
      const ord = /^\s*\d+\./.test(l); let t = ord ? "<ol>" : "<ul>";
      while (i < L.length && /^\s*([-*]|\d+\.)\s+/.test(L[i])) { t += `<li>${inline(L[i].replace(/^\s*([-*]|\d+\.)\s+/,""))}</li>`; i++; }
      out.push(t + (ord ? "</ol>" : "</ul>")); continue;
    }
    if (!l.trim()) { i++; continue; }
    const p = [l]; i++;
    while (i < L.length && L[i].trim() && !/^(#{1,4}\s|\s*([-*]|\d+\.)\s|\s*\|)/.test(L[i]) && !/^\u0000/.test(L[i].trim())) { p.push(L[i]); i++; }
    out.push(`<p>${inline(p.join("<br>"))}</p>`);
  }
  return out.join("").replace(/\u0000(\d+)\u0000/g, (_, n) => blocos[+n]);
}

const TEMAS = {
  padrao: {nome:"Padrão", desc:"As cores do Maestro sem enfeites: verde de veludo, latão e marfim. Leve e fácil de ler.", term:"Terminal",
    alerta:{l1:"Contexto", l2:"alto", acao:"Compactar", verbo:"compactar", tela:"Contexto quase cheio"},
    amostra:"linear-gradient(135deg,#f6e2ab,#d6a95a 35%,#1b362a 36%,#0f1c17 70%,#5fbf8a 71%)", cor:"#0f1c17",
    marca:`<path d="M4 19L8 5.5L12 15.5L16 5.5L20 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4" cy="19" r="2.7" fill="currentColor"/>`},
  steampunk: {nome:"Steampunk", desc:"Latão rebitado, engrenagens, veludo verde e lâmpadas de filamento.", term:"Telégrafo",
    alerta:{l1:"Super-", l2:"aquecido", acao:"Resfriar", verbo:"resfriar", tela:"Caldeira no limite"},
    amostra:"linear-gradient(135deg,#f6e2ab,#a87834 35%,#13281f 36%,#0e1d17 70%,#2a1806 71%)", cor:"#13281f",
    marca:`<circle cx="12" cy="12" r="8.7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-dasharray="2.75 1.8"/><circle cx="12" cy="12" r="5.4" fill="none" stroke="currentColor" stroke-width="3.2"/>`},
  abismo: {nome:"Abismo", desc:"Submarino nas profundezas: casco de cobre esverdeado, plâncton brilhante e bolhas ao enviar.", term:"Sonar",
    alerta:{l1:"Pressão", l2:"alta", acao:"Despressurizar", verbo:"despressurizar", tela:"Casco cedendo"},
    amostra:"linear-gradient(135deg,#c9fff5,#2a8f86 35%,#06303a 36%,#03141a 70%,#4fe0d2 71%)", cor:"#03141a",
    marca:`<path d="M13.4 12.6a1.4 1.4 0 1 1-1.9-1.3 2.9 2.9 0 0 1 3.4 3.2 4.6 4.6 0 0 1-5.6 3.6 6.4 6.4 0 0 1-4.6-7.4 8.2 8.2 0 0 1 9.4-6.3 9.6 9.6 0 0 1 6.6 5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>`},
  sintetizador: {nome:"Sintetizador", desc:"Neon retrô dos anos 80: sol listrado, grade em movimento e linhas de tubo de TV.", term:"Console",
    alerta:{l1:"Sobre-", l2:"carga", acao:"Rebobinar", verbo:"rebobinar", tela:"Sinal perdido"},
    amostra:"linear-gradient(135deg,#f9c80e,#ff2fb9 35%,#1a0636 36%,#0d0221 70%,#2de2e6 71%)", cor:"#0d0221",
    marca:`<path d="M3 12.5a9 9 0 0 1 18 0z" fill="currentColor"/><path d="M4 15h16M5.5 17.6h13M7.6 20.2h8.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`},
  zen: {nome:"Jardim zen", desc:"Musgo, ondas seigaiha, laca vermelha e pétalas de sakura que caem ao enviar.", term:"Tinteiro",
    alerta:{l1:"Copa", l2:"cheia", acao:"Podar", verbo:"podar", tela:"Lago turvo"},
    amostra:"linear-gradient(135deg,#f2a7b8,#c8473a 35%,#18221a 36%,#0f150f 70%,#d8c48a 71%)", cor:"#0f150f",
    marca:`<path d="M19.6 9.2A8.2 8.2 0 1 0 17.3 18.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`},
  claude: {nome:"Claude", desc:"O visual do app do Claude Code: grafite quente, terracota e a estrela girando.", term:"Terminal",
    alerta:{l1:"Contexto", l2:"no fim", acao:"/compact", verbo:"compactar", tela:"Auto-compact iminente"},
    amostra:"linear-gradient(135deg,#faf9f5,#d97757 35%,#262624 36%,#1f1e1d 70%,#e8a87c 71%)", cor:"#262624",
    marca:`<g stroke="currentColor" stroke-width="2.3" stroke-linecap="round">${[0,30,60,90,120,150].map((a, i) => `<line x1="12" y1="${i % 2 ? 4.5 : 2.5}" x2="12" y2="${i % 2 ? 19.5 : 21.5}" transform="rotate(${a} 12 12)"/>`).join("")}</g>`},
  programador: {nome:"Programador", desc:"Editor de código comum: cinza escuro, azul, letras normais e sem enfeites.", term:"Terminal",
    alerta:{l1:"Contexto", l2:"alto", acao:"Compactar", verbo:"compactar", tela:"Buffer quase cheio"},
    amostra:"linear-gradient(135deg,#4fc1ff,#007acc 35%,#252526 36%,#1e1e1e 70%,#ce9178 71%)", cor:"#1e1e1e",
    marca:`<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`},
  classico: {nome:"Clássico", desc:"Sala de concerto: veludo bordô, folha de ouro, partitura e metrônomo.", term:"Partitura",
    alerta:{l1:"Fortís-", l2:"simo", acao:"Diminuendo", verbo:"fazer um diminuendo", tela:"Crescendo final"},
    amostra:"linear-gradient(135deg,#fff3cf,#b8913a 35%,#4a0f14 36%,#24060a 70%,#f5ecd7 71%)", cor:"#24060a",
    marca:`<g fill="currentColor"><ellipse cx="6.6" cy="18.3" rx="3.25" ry="2.35" transform="rotate(-20 6.6 18.3)"/><ellipse cx="17.4" cy="16.3" rx="3.25" ry="2.35" transform="rotate(-20 17.4 16.3)"/><path d="M8.45 17.9V6.5h1.5v11.4zM19.25 15.9V4.5h1.5v11.4z"/><path d="M8.45 6.5L20.75 4.5v3L8.45 9.5z"/></g>`},
  matrix: {nome:"Matrix", desc:"Chuva digital verde sobre o preto, letreiros de fósforo e falhas no sistema.", term:"Operador",
    alerta:{l1:"Déjà", l2:"vu", acao:"Desconectar", verbo:"desconectar", tela:"System failure"},
    amostra:"linear-gradient(135deg,#b6ffc7,#00ff41 35%,#020d05 36%,#000 70%,#00b82e 71%)", cor:"#000000",
    marca:`<g stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 3v4M5 10v3M5 16v5" /><path d="M12 3v2M12 8v6M12 17v4"/><path d="M19 3v6M19 12v2M19 17v4"/></g>`},
  reator: {nome:"Reator", desc:"Armadura vermelha e dourada, visor ciano e um reator que acende uma bobina para cada agente trabalhando.", /* tema-ferro:inicio */nome:"Homem de Ferro", desc:"Armadura vermelha e dourada, visor ciano e o reator que acende com os agentes. Eles ganham nomes de armaduras; os chats falam como o J.A.R.V.I.S.",/* tema-ferro:fim */ term:"Oficina",
    alerta:{l1:"Potência", l2:"crítica", acao:"Desviar energia", verbo:"desviar energia", tela:"Reator em sobrecarga"},
    amostra:"linear-gradient(135deg,#ffe7a3,#f2c14e 30%,#c4161c 31%,#7a0f12 66%,#5ff3ff 67%,#0b3a4a)", cor:"#05080d",
    marca:`<circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="1.8"/><g stroke="currentColor" stroke-width="2.4">${[0,36,72,108,144,180,216,252,288,324].map(a => `<line x1="12" y1="4.4" x2="12" y2="7" transform="rotate(${a} 12 12)"/>`).join("")}</g><circle cx="12" cy="12" r="3.4" fill="currentColor"/>`},
  };

const temaAtual = () => TEMAS[document.body.dataset.tema] ? document.body.dataset.tema : "padrao";

const CORES_TEMA = {
  steampunk: ["#ffc861", "#e0a35a", "#c9773f", "#8fd1b0", "#ea7a68", "#a9c6e0", "#e8dcb8", "#b88dd6"],
  abismo: ["#5ff0e0", "#ff8a6b", "#9fd8ff", "#f6e27a", "#7fe3a5", "#c49bff", "#ffb3c8", "#e8fffb"],
  sintetizador: ["#ff2fb9", "#2de2e6", "#f9c80e", "#9d4dff", "#ff6b3d", "#7bff7b", "#ffffff", "#ff9de6"],
  zen: ["#f2a7b8", "#d65a4c", "#d8c48a", "#8fb98a", "#e8dcc8", "#7fa3c4", "#b48ab8", "#e0a36b"],
  claude: ["#d97757", "#e8a87c", "#6a9bcc", "#f0c9a8", "#b9b4a6", "#c96442", "#faf9f5", "#8fb98a"],
  padrao: ["#d6a95a", "#5fbf8a", "#f1e5c8", "#e07a52", "#8fc0d0", "#c9a0c0", "#b7c26a", "#f0cf8a"],
  programador: ["#4fc1ff", "#dcdcaa", "#c586c0", "#4ec9b0", "#ce9178", "#9cdcfe", "#b5cea8", "#f44747"],
  classico: ["#e6c97a", "#c0392b", "#f5ecd7", "#b8913a", "#c9a0a0", "#8fb0c4", "#f0dc9c", "#a8742a"],
  matrix: ["#00ff41", "#7dff9e", "#00e5ff", "#39ff14", "#b6ffc7", "#00b82e", "#ffffff", "#00c832"],
  reator: ["#ff4a3d", "#f2c14e", "#5ff3ff", "#ff8a3d", "#bff9ff", "#e0342f", "#ffe7a3", "#2ad4ff"],};

const corAgente = k => { const p = CORES_TEMA[temaAtual()] || CORES_TEMA.steampunk; return p[k % p.length]; };

const APELIDOS = {/* tema-ferro:inicio */
  reator: {"planejador": "Mark I", "programador-python": "Mark III", "pesquisador": "Mark XLII", "especialista": "Hulkbuster",
    "buscador": "Mark V", "automacao-windows": "War Machine", "analista-dados": "Mark VII", "redator": "Rescue",
    "revisor-texto": "Iron Patriot", "documentador": "Mark XLVI", "gerente-projetos": "Mark L", "editor-video": "Mark LXXXV"},
/* tema-ferro:fim */};

const nomeAg = n => APELIDOS[temaAtual()]?.[n] || n;

const titAg = n => nomeAg(n) === n ? n : `${nomeAg(n)} (${n})`;

const POS_ATIVOS = {};

function posAtivo(chave, rMin, rMax){ return POS_ATIVOS[chave] ||= {a: Math.random() * 2 * Math.PI, r: rMin + Math.random() * (rMax - rMin)}; }

function engrenagem(cx, cy, r, n, h){  // contorno de engrenagem com n dentes trapezoidais
  const passo = 2 * Math.PI / n, pt = (a, rr) => `${(cx + rr * Math.sin(a)).toFixed(1)},${(cy - rr * Math.cos(a)).toFixed(1)}`;
  let d = "";
  for (let i = 0; i < n; i++) { const a = i * passo;
    d += (i ? "L" : "M") + pt(a - passo * .27, r) + "L" + pt(a - passo * .15, r + h) + "L" + pt(a + passo * .15, r + h) + "L" + pt(a + passo * .27, r); }
  return d + "Z";
}

function instAtivos(itens, c){
  const L = [];
  itens.forEach((g, k) => { const n = g.principal ? (c?.estado === "trabalhando" ? 1 : 0) : (g.ativos || 0);
    for (let i = 0; i < Math.min(n, 4); i++) L.push({nome: g.nome, k, i, cor: corAgente(k), chave: g.nome + "#" + i}); });
  return L.slice(0, 8);
}

function astrolabio(itens, total, ativos = []){
  const C0 = 150, tema = temaAtual(), pol = (r, a) => `${(C0 + r*Math.sin(a)).toFixed(1)},${(C0 - r*Math.cos(a)).toFixed(1)}`;
  const xy = (r, a) => [C0 + r * Math.sin(a), C0 - r * Math.cos(a)];
  // nos temas com cenário (engrenagem, sonar, jardim, vinil) os anéis ficam numa faixa externa e o miolo fica livre para a mecânica
  const faixa = ["steampunk", "abismo", "zen", "classico"].includes(tema);
  const R0 = faixa ? 110 : 104, PASSO = faixa ? 7 : 11, LARG = faixa ? 4 : 6;
  let escala = "", fundo = "", frente = "", mec = "";
  Object.keys(POS_ATIVOS).forEach(k => { if (!ativos.some(a => a.chave === k)) delete POS_ATIVOS[k]; });

  if (tema === "steampunk") {  // engrenagem de latão: coroa dentada, aros e raios; cada agente trabalhando é uma engrenagem pequena girando no miolo
    fundo = `<g class="engGira"><path d="${engrenagem(150, 150, 130, 32, 13)}" fill="url(#gLatao)" stroke="#2a1a08" stroke-width="1.5"/>
      <circle cx="150" cy="150" r="130" fill="none" stroke="#00000055" stroke-width="3"/>
      <circle cx="150" cy="150" r="121" fill="#140c04" stroke="#3a2510" stroke-width="2"/>
      ${[0, 72, 144, 216, 288].map(a => `<path d="M150 150L${pol(121, (a - 4) * Math.PI/180)}L${pol(121, (a + 4) * Math.PI/180)}Z" fill="url(#gLatao)" opacity=".55" stroke="#2a1a08"/>`).join("")}
      <circle cx="150" cy="150" r="121" fill="none" stroke="url(#gLatao)" stroke-width="4" opacity=".7"/>
      ${[...Array(24)].map((_, i) => { const [x, y] = xy(125.5, i * Math.PI / 12); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="#2a1a08"/>`; }).join("")}</g>`;
    const n = ativos.length, rr = n > 4 ? 44 : 41;
    mec = ativos.map((a, i) => { const ang = i * 2 * Math.PI / Math.max(n, 1) - Math.PI / 2, [x, y] = xy(n === 1 ? 0 : rr, ang + Math.PI/2);
      const R = n === 1 ? 0 : 14; return `<g class="engAtiva" style="--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px"><title>${esc(titAg(a.nome))} trabalhando</title>
        <g class="${i % 2 ? "engN" : "engP"}" style="transform-origin:${x.toFixed(1)}px ${y.toFixed(1)}px"><path d="${engrenagem(x, y, n === 1 ? 26 : R, n === 1 ? 18 : 10, 5)}" fill="url(#gLatao)" stroke="#2a1a08"/>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${n === 1 ? 14 : 6}" fill="none" stroke="${a.cor}" stroke-width="2.5"/><line x1="${x.toFixed(1)}" y1="${(y - (n === 1 ? 14 : 6)).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + (n === 1 ? 14 : 6)).toFixed(1)}" stroke="#2a1a08" stroke-width="1.5"/></g></g>`; }).join("");
  } else if (tema === "abismo") {  // sonar: grade, varredura com rastro e um eco para cada agente encontrado
    fundo = `<defs><radialGradient id="gSonarF"><stop offset="0" stop-color="#05302a"/><stop offset="1" stop-color="#010d0b"/></radialGradient>
        <linearGradient id="gRastro" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5ff0e0" stop-opacity="0"/><stop offset="1" stop-color="#5ff0e0" stop-opacity=".45"/></linearGradient></defs>
      <circle cx="150" cy="150" r="146" fill="url(#gSonarF)" stroke="#4fe0d2" stroke-width="2.5"/>
      ${[35, 70, 105, 140].map(r => `<circle cx="150" cy="150" r="${r}" fill="none" stroke="#4fe0d2" stroke-opacity=".35" stroke-width="1"/>`).join("")}
      ${[...Array(12)].map((_, i) => `<line x1="150" y1="150" x2="${pol(140, i * Math.PI / 6).split(",").join('" y2="')}" stroke="#4fe0d2" stroke-opacity=".18"/>`).join("")}
      <g class="sonarVarre"><path d="M150 150L150 10A140 140 0 0 1 249 51Z" fill="url(#gRastro)"/><path d="M150 150L150 10A140 140 0 0 1 199.8 19.2Z" fill="#5ff0e0" opacity=".12"/>
        <line x1="150" y1="150" x2="249" y2="51" stroke="#c9fff5" stroke-width="1.6"/></g>`;
    for (let i = 0; i < 72; i++) { const a = i * 5 * Math.PI / 180, longo = i % 6 === 0, [x1, y1] = pol(146, a).split(","), [x2, y2] = pol(longo ? 138 : 142, a).split(",");
      escala += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#4fe0d2" stroke-opacity=".6" stroke-width="${longo ? 1.4 : .7}"/>`; }
    mec = ativos.map(a => { const p = posAtivo(a.chave, 48, 132), [x, y] = xy(p.r, p.a);
      const grau = ((p.a * 180 / Math.PI) - 45 + 720) % 360, atraso = (grau / 360 * 4).toFixed(2);
      return `<g class="eco" style="animation-delay:${atraso}s"><title>${esc(titAg(a.nome))} localizado pelo sonar</title>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${a.cor}" style="filter:drop-shadow(0 0 6px ${a.cor})"/>
        <circle class="ecoOnda" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="none" stroke="${a.cor}" style="animation-delay:${atraso}s;transform-origin:${x.toFixed(1)}px ${y.toFixed(1)}px"/>
        <text x="${(x + 8).toFixed(1)}" y="${(y + 3).toFixed(1)}" font-size="8" font-family="Bahnschrift" fill="#c9fff5">${esc(nomeAg(a.nome))}</text></g>`; }).join("");
  } else if (tema === "zen") {  // jardim de pedras: areia rastelada em círculos, borda de madeira; cada agente trabalhando é uma pedra com ondas na areia
    fundo = `<defs><radialGradient id="gAreia" cx=".45" cy=".4"><stop offset="0" stop-color="#e2d6bc"/><stop offset="1" stop-color="#b9a983"/></radialGradient>
        <radialGradient id="gPedra" cx=".35" cy=".3"><stop offset="0" stop-color="#9a958c"/><stop offset=".6" stop-color="#5f5b54"/><stop offset="1" stop-color="#2f2c28"/></radialGradient></defs>
      <circle cx="150" cy="150" r="146" fill="url(#gAreia)" stroke="#4a3220" stroke-width="7"/>
      <circle cx="150" cy="150" r="141" fill="none" stroke="#7a5a3a" stroke-width="1.5"/>
      ${[...Array(30)].map((_, i) => `<circle cx="150" cy="150" r="${34 + i * 3.6}" fill="none" stroke="#8a7a5a" stroke-opacity="${i % 2 ? .25 : .45}" stroke-width=".8"/>`).join("")}
      <g opacity=".95"><ellipse cx="238" cy="88" rx="13" ry="9" fill="url(#gPedra)"/><path d="M228 84q6-6 16-2" fill="none" stroke="#7fa36a" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="74" cy="226" rx="10" ry="7" fill="url(#gPedra)"/><ellipse cx="86" cy="232" rx="6" ry="4" fill="url(#gPedra)"/></g>`;
    mec = ativos.map(a => { const p = posAtivo(a.chave, 66, 126), [x, y] = xy(p.r, p.a);
      return `<g><title>${esc(titAg(a.nome))} trabalhando</title>${[0, 1, 2].map(k => `<ellipse class="ondaZen" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="12" ry="9" fill="none" stroke="#6a5a3a" stroke-width="1" style="animation-delay:${k * .9}s;transform-origin:${x.toFixed(1)}px ${y.toFixed(1)}px"/>`).join("")}
        <ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="10" ry="7.5" fill="url(#gPedra)"/><ellipse cx="${(x - 2).toFixed(1)}" cy="${(y - 2.5).toFixed(1)}" rx="4" ry="2" fill="#ffffff22"/>
        <circle cx="${(x + 7).toFixed(1)}" cy="${(y - 6).toFixed(1)}" r="2.6" fill="${a.cor}"/></g>`; }).join("");
  } else if (tema === "padrao") {  // o palco: cada agente trabalhando é uma batuta que rege
    for (let i = 0; i < 48; i++) { const a = i * 7.5 * Math.PI / 180, longo = i % 12 === 0, [x1, y1] = pol(139, a).split(","), [x2, y2] = pol(longo ? 129 : 135, a).split(",");
      escala += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#d6a95a" stroke-opacity="${longo ? .9 : .4}" stroke-width="${longo ? 1.8 : 1}" stroke-linecap="round"/>`; }
    fundo = `<circle cx="150" cy="150" r="146" fill="url(#gDisco)" stroke="#d6a95a" stroke-width="1.5"/>`;
  } else if (tema === "programador") {
    fundo = `<circle cx="150" cy="150" r="140" fill="#1e1e1e" stroke="#3c3c3c" stroke-width="1"/>`;
  } else if (tema === "claude") {
    for (let i = 0; i < 36; i++) { const [x, y] = pol(138, i * Math.PI / 18).split(",");
      escala += `<circle cx="${x}" cy="${y}" r="${i % 9 ? 1 : 2.4}" style="fill:${i % 9 ? "#b9b4a6" : "#d97757"}"/>`; }
    fundo = `<circle cx="150" cy="150" r="146" fill="url(#gDisco)" stroke="#d9775755" stroke-width="1.5"/>`;
    frente = `<g class="estrelaAstro">${[0,30,60,90,120,150].map(a => `<line x1="${pol(124, a*Math.PI/180).split(",").join('" y1="')}" x2="${pol(124, (a+180)*Math.PI/180).split(",").join('" y2="')}" stroke="#d9775722" stroke-width="1"/>`).join("")}</g>`;
  } else if (tema === "classico") {
    fundo = `<circle cx="150" cy="150" r="147" fill="#0d0907" stroke="url(#gLatao)" stroke-width="4"/>
      ${[...Array(14)].map((_, i) => `<circle cx="150" cy="150" r="${140 - i*2.6}" fill="none" stroke="#ffffff" stroke-opacity="${i % 2 ? .05 : .09}" stroke-width=".8"/>`).join("")}`;
    frente = `<g class="vinilBrilho ${ativos.length ? "rapido" : ""}"><path d="M150 150L64 38A140 140 0 0 1 112 15Z" fill="#ffffff" opacity=".05"/><path d="M150 150L236 262A140 140 0 0 1 188 285Z" fill="#ffffff" opacity=".05"/></g>
      <g class="bracoAstro ${ativos.length ? "tocando" : ""}"><circle cx="272" cy="28" r="9" fill="url(#gLatao)" stroke="#3a2a10"/><path d="M272 28L236 92L226 112" fill="none" stroke="#e6c97a" stroke-width="3" stroke-linecap="round"/><rect x="219" y="108" width="12" height="8" rx="2" fill="#b8913a" transform="rotate(30 225 112)"/></g>`;
  } else if (tema === "matrix") {
    for (let i = 0; i < 48; i++) { const a = i * 7.5 * Math.PI / 180, [x, y] = pol(136, a).split(",");
      escala += `<text class="glifoAstro" x="${x}" y="${(+y + 3).toFixed(1)}" text-anchor="middle" font-size="${i % 6 ? 7 : 9}" font-family="monospace" style="fill:#00ff41;opacity:${i % 6 ? .45 : .9};animation-delay:${(i * 97 % 2000)}ms" transform="rotate(${i*7.5} ${x} ${(+y).toFixed(1)})">${"01ｱｲｳｴｵｶｷ"[i % 9]}</text>`; }
    fundo = `<circle cx="150" cy="150" r="147" fill="#000" stroke="#00ff41" stroke-width="1.2" stroke-opacity=".6"/>
      <circle cx="150" cy="150" r="126" fill="none" stroke="#00ff41" stroke-opacity=".25" stroke-dasharray="1 4"/>`;
  } else if (tema === "reator") {  // o reator: carcaça de metal, 10 bobinas de cobre; cada agente trabalhando acende as dele e manda energia ao núcleo
    const n = ativos.length, g = Math.PI / 180;
    const bobina = i => { const m = i * 36 * g, a1 = m - 13.5 * g, a2 = m + 13.5 * g, a3 = m + 11 * g, a4 = m - 11 * g, ag = n ? ativos[i % n] : null, cor = ag ? ag.cor : "#2ad4ff";
      const corpo = `M${pol(141, a1)}A141 141 0 0 1 ${pol(141, a2)}L${pol(117, a3)}A117 117 0 0 0 ${pol(117, a4)}Z`;
      return `<g class="bobina ${ag ? "viva" : ""}" style="animation-delay:-${((i * 7 % 10) * .16).toFixed(2)}s">${ag ? `<title>${esc(titAg(ag.nome))} trabalhando</title>` : ""}
        <path d="${corpo}" fill="${ag ? "#a5f3ff" : "#2ad4ff"}" fill-opacity="${ag ? .95 : .2}" stroke="${ag ? "#f2feff" : "#2ad4ff"}" stroke-opacity="${ag ? .95 : .45}" stroke-width="1.2" stroke-linejoin="round" color="#2ad4ff"/>
        ${[-7.5, -2.5, 2.5, 7.5].map(d => `<line x1="${pol(142.5, m + d * 1.15 * g).split(",").join('" y1="')}" x2="${pol(115.5, m + d * .95 * g).split(",").join('" y2="')}" stroke="#b8672e" stroke-width="2.6"/><line x1="${pol(142.5, m + (d - .5) * 1.15 * g).split(",").join('" y1="')}" x2="${pol(115.5, m + (d - .5) * .95 * g).split(",").join('" y2="')}" stroke="#ffc48a" stroke-opacity=".7" stroke-width=".7"/>`).join("")}
        ${ag ? `<path d="M${pol(145, a1)}A145 145 0 0 1 ${pol(145, a2)}" fill="none" stroke="${cor}" stroke-width="3.4" stroke-linecap="round"/>` : ""}</g>`; };
    fundo = `<defs><radialGradient id="gHudF"><stop offset="0" stop-color="#0d3346"/><stop offset=".6" stop-color="#06141f"/><stop offset="1" stop-color="#03070c"/></radialGradient>
        <radialGradient id="gReator"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#d8fcff"/><stop offset=".62" stop-color="#2ad4ff"/><stop offset="1" stop-color="#0b3a4a" stop-opacity="0"/></radialGradient>
        <linearGradient id="gCarcaca" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b97a1"/><stop offset=".35" stop-color="#3a444d"/><stop offset=".6" stop-color="#1b2127"/><stop offset="1" stop-color="#6d7780"/></linearGradient></defs>
      <circle cx="150" cy="150" r="148" fill="url(#gCarcaca)" stroke="#f2c14e" stroke-width="1.6"/>
      <circle cx="150" cy="150" r="143" fill="#070d13" stroke="#0a0f14" stroke-width="1"/>
      ${[...Array(10)].map((_, i) => { const [x, y] = pol(129, (i * 36 + 18) * g).split(","); return `<rect x="${x - 3.2}" y="${y - 13}" width="6.4" height="26" rx="1.5" fill="url(#gCarcaca)" stroke="#0a0f14" stroke-width=".6" transform="rotate(${i * 36 + 18} ${x} ${y})"/>`; }).join("")}
      ${[...Array(10)].map((_, i) => bobina(i)).join("")}
      <circle cx="150" cy="150" r="113" fill="url(#gHudF)" stroke="url(#gCarcaca)" stroke-width="4"/>
      <circle cx="150" cy="150" r="110" fill="none" stroke="#2ad4ff" stroke-opacity=".5" stroke-width="1"/>`;
  } else {  // sintetizador (e qualquer tema novo): escala de neon
    for (let i = 0; i < 72; i++) { const a = i * 5 * Math.PI / 180, longo = i % 6 === 0, r2 = longo ? 131 : 136;
      const [x1, y1] = pol(141, a).split(","), [x2, y2] = pol(r2, a).split(",");
      escala += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:var(--anel2)" stroke-width="${longo ? 1.6 : .8}"/>`; }
    fundo = `<circle cx="150" cy="150" r="147" fill="url(#gDisco)" stroke="url(#gLatao)" stroke-width="5"/>
      <circle cx="150" cy="150" r="128" fill="none" style="stroke:var(--linhaCor)" stroke-width="1"/>
      <g opacity=".35">${[...Array(9)].map((_, i) => `<line x1="20" y1="${60 + i*22}" x2="280" y2="${60 + i*22}" stroke="#9d4dff" stroke-width=".6"/>`).join("")}</g>`;
  }

  // no radar só aparece quem está trabalhando de fato; o chat principal fica como anel de referência,
  // com o marcador só quando ele trabalha. A cor de cada agente continua a mesma (pelo índice original).
  const vivos = new Set(ativos.map(a => a.k));
  const vis = itens.map((g, k) => ({g, k})).filter(({g, k}) => g.principal || vivos.has(k));
  const ordemVis = new Map(vis.map((v, i) => [v.k, i]));
  const raio = k => R0 - (ordemVis.get(k) ?? k) * PASSO;
  const aneis = vis.map(({g, k}) => {
    const r = raio(k), circ = 2 * Math.PI * r, share = g.total / total, len = Math.max(share * circ, 2), cor = corAgente(k);
    const ang = share * 2 * Math.PI, px = C0 + r * Math.sin(ang), py = C0 - r * Math.cos(ang);
    return `<g class="anel"><title>${esc(titAg(g.nome))}: ${fmt(g.total)} tokens (${(share*100).toFixed(1)}%)</title>
      <circle cx="${C0}" cy="${C0}" r="${r}" fill="none" stroke="${tema === "zen" ? "#00000014" : "#ffffff0d"}" stroke-width="${LARG}"/>
      <circle class="arco" data-k="${k}" cx="${C0}" cy="${C0}" r="${r}" stroke="${cor}" color="${cor}" stroke-width="${LARG}" stroke-dasharray="${len.toFixed(1)} ${circ.toFixed(1)}" style="--c:${len.toFixed(1)};stroke-dashoffset:0;animation-delay:${k*120}ms" transform="rotate(-90 ${C0} ${C0})"/>
      ${vivos.has(k) ? `<circle class="astroPlaneta" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${faixa ? 3.2 : 4.5}" fill="${tema === "steampunk" ? "url(#gOrbe)" : cor}" style="stroke:var(--placaTxt);animation-delay:${900 + k*120}ms;transform-origin:${px.toFixed(1)}px ${py.toFixed(1)}px" stroke-width="1"/>` : ""}</g>`;
  }).join("");

  // mecânicas dos temas sem cenário: o que gira ou anda mostra quem está trabalhando
  if (tema === "claude") mec = ativos.map((a, i) => { const r = raio(a.k);
    return `<g class="orbitaAst" style="animation-duration:${5 + i}s"><title>${esc(titAg(a.nome))} trabalhando</title><text class="astGira" x="150" y="${(150 - r + 5).toFixed(1)}" text-anchor="middle" font-size="15" fill="${a.cor}" style="transform-origin:150px ${(150 - r).toFixed(1)}px">✳</text></g>`; }).join("");
  if (tema === "padrao") mec = ativos.map((a, i) => { const r = raio(a.k);
    return `<g class="orbitaAst" style="animation-duration:${6 + (i % 3) * 1.6}s;animation-delay:-${(i * 1.9).toFixed(1)}s"><title>${esc(titAg(a.nome))} trabalhando</title>
      <line x1="150" y1="118" x2="150" y2="${150 - r}" stroke="#f1e5c8" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/><circle class="batutaPonta" cx="150" cy="${150 - r}" r="5.5" fill="${a.cor}" color="${a.cor}" stroke="#0f1c17" stroke-width="1.5"/></g>`; }).join("");
  if (tema === "programador") mec = ativos.map(a => { const r = raio(a.k), circ = 2 * Math.PI * r;
    return `<circle class="girador" cx="150" cy="150" r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="${LARG + 1}" stroke-dasharray="${(circ * .12).toFixed(1)} ${circ.toFixed(1)}"><title>${esc(titAg(a.nome))} trabalhando</title></circle>`; }).join("");
  if (tema === "classico") mec = ativos.map((a, i) => { const r = raio(a.k);
    return `<g class="notaDisco" style="animation-delay:${-i * 1.7}s"><title>${esc(titAg(a.nome))} trabalhando</title><text x="150" y="${(150 - r + 5).toFixed(1)}" text-anchor="middle" font-size="15" font-family="Georgia,serif" fill="${a.cor}" style="filter:drop-shadow(0 0 4px ${a.cor})">${"♪♫♩♬"[i % 4]}</text></g>`; }).join("");
  if (tema === "matrix") mec = `<defs><clipPath id="cMatrix"><circle cx="150" cy="150" r="120"/></clipPath></defs><g clip-path="url(#cMatrix)">` + ativos.map((a, i) => { const x = 60 + ((i * 47 + a.nome.length * 13) % 180);
    return `<g class="fluxo" style="animation-duration:${1.6 + (i % 3) * .5}s;animation-delay:${-i * .4}s"><title>${esc(titAg(a.nome))} trabalhando</title>${[...Array(9)].map((_, j) => `<text x="${x}" y="${30 + j * 13}" text-anchor="middle" font-size="11" font-family="monospace" fill="${j === 8 ? "#e8ffe8" : a.cor}" opacity="${(.25 + j * .09).toFixed(2)}">${"01ｱｲｳｴｵｶｷ"[(i + j * 5) % 9]}</text>`).join("")}</g>`; }).join("") + `</g>`;

  if (tema === "reator") mec = ativos.length ? [...Array(10)].map((_, i) => { const a = ativos[i % ativos.length], m = i * Math.PI / 5, [x1, y1] = pol(110, m).split(","), [x2, y2] = pol(42, m).split(",");
    return `<line class="reatorFluxo" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${a.cor}" stroke-width="2.2" stroke-linecap="round" style="animation-delay:-${((i * 3 % 10) * .11).toFixed(2)}s"/>`; }).join("") : "";
  if (tema === "sintetizador") mec = ativos.length ? `<g class="eqAstro">${ativos.map((a, i) => { const w = 9, gap = 4, x0 = 150 - (ativos.length * (w + gap) - gap) / 2;
    return `<rect class="eqBarra" x="${(x0 + i * (w + gap)).toFixed(1)}" y="208" width="${w}" height="34" rx="1.5" fill="${a.cor}" style="animation-duration:${(.45 + (i % 4) * .13).toFixed(2)}s;filter:drop-shadow(0 0 5px ${a.cor})"><title>${esc(titAg(a.nome))} trabalhando</title></rect>`; }).join("")}</g>` : "";

  const centro = tema === "sintetizador"
    ? `<defs><mask id="mSolAstro"><rect x="110" y="110" width="80" height="80" fill="#fff"/>${[0,1,2,3].map(i => `<rect x="110" y="${156 + i*6}" width="80" height="${1.2 + i*.8}" fill="#000"/>`).join("")}</mask></defs>
       <circle cx="150" cy="150" r="27" fill="url(#gOrbe)" mask="url(#mSolAstro)" style="filter:drop-shadow(0 0 8px #ff2fb9)"/>`
    : tema === "claude" ? `<circle cx="150" cy="150" r="27" fill="url(#gOrbe)" stroke="#d97757" stroke-width="1.5"/><text class="estrelaGira" x="150" y="30" text-anchor="middle" font-size="15" fill="#d97757">✳</text>`
    : tema === "padrao" ? `<circle cx="150" cy="150" r="30" fill="#d6a95a"/><circle cx="150" cy="150" r="26" fill="none" stroke="#1a140a" stroke-opacity=".35"/>`
    : tema === "programador" ? `<circle cx="150" cy="150" r="27" fill="#252526" stroke="#3c3c3c"/>`
    : tema === "classico" ? `<circle cx="150" cy="150" r="30" fill="#7a1f1a" stroke="#e6c97a" stroke-width="1.5"/><circle cx="150" cy="150" r="24" fill="none" stroke="#e6c97a" stroke-width=".6"/><circle cx="150" cy="170" r="2.2" fill="#0d0907"/>`
    : tema === "matrix" ? `<circle cx="150" cy="150" r="27" fill="#000" stroke="#00ff41" stroke-width="1.2"/>`
    : tema === "zen" ? `<ellipse cx="150" cy="152" rx="31" ry="25" fill="url(#gPedra)"/><path d="M128 140q10-9 26-6" fill="none" stroke="#7fa36a" stroke-width="4" stroke-linecap="round" opacity=".9"/>`
    : tema === "abismo" ? `<circle cx="150" cy="150" r="24" fill="#021a16" stroke="#5ff0e0" stroke-width="1.5"/>`
    : tema === "reator" ? `<circle class="reatorHalo ${ativos.length ? "vivo" : ""}" cx="150" cy="150" r="58" fill="url(#gReator)" opacity=".5"/>
       <circle cx="150" cy="150" r="40" fill="#050c12" stroke="url(#gCarcaca)" stroke-width="4.5"/><circle cx="150" cy="150" r="37" fill="none" stroke="#f2c14e" stroke-width="1"/>
       ${[0, 120, 240].map(r => `<rect x="146" y="108.5" width="8" height="6" rx="1.2" fill="#f2c14e" stroke="#6b4512" stroke-width=".6" transform="rotate(${r + 60} 150 150)"/>`).join("")}
       <path class="reatorNucleo" d="M124.5 134.5Q122.5 131 126.5 131L173.5 131Q177.5 131 175.5 134.5L152 175.5Q150 179 148 175.5Z" fill="#0d4a60" stroke="#d8fcff" stroke-width="3" stroke-linejoin="round" style="filter:drop-shadow(0 0 7px #2ad4ff)"/>`
    : `<circle cx="150" cy="150" r="27" fill="url(#gOrbe)" style="stroke:var(--linhaCor)" stroke-width="2"/>`;
  // no steampunk com uma só engrenagem ativa, o número sai do eixo e vai para baixo
  const umaEng = tema === "steampunk" && ativos.length === 1;
  const txtCor = tema === "reator" ? "#ffffff" : tema === "zen" ? "#f2ece0" : tema === "classico" ? "#f5e6b8" : tema === "abismo" ? "#c9fff5" : tema === "sintetizador" ? "#ffffff" : "var(--placaTxt)";
  const txtSombra = tema === "reator" ? `stroke="#03121c" stroke-width="3.5" paint-order="stroke" ` : tema === "sintetizador" ? `stroke="#1a0b2e" stroke-width="3" paint-order="stroke" ` : "";
  const ty = umaEng ? 228 : tema === "reator" ? 146 : 150;
  const placaNum = umaEng ? `<rect x="118" y="${ty - 14}" width="64" height="30" rx="6" fill="#140c04" stroke="url(#gLatao)" stroke-width="1.5"/>` : "";
  const fonte = tema === "sintetizador" ? `font-family="Consolas,monospace" letter-spacing=".5"` : `font-family="Bahnschrift"`;
  return `<svg class="astro tema-${tema}" viewBox="0 0 300 300" role="img" aria-label="Uso de tokens por agente${ativos.length ? `; ${ativos.length} trabalhando agora` : ""}">
    ${fundo}${escala}${aneis}${frente}${centro}${mec}${placaNum}
    <text x="150" y="${ty}" text-anchor="middle" font-size="${tema === "sintetizador" ? 14 : 13}" font-weight="700" ${fonte} ${txtSombra}style="fill:${txtCor}">${fmt(total)}</text>
    <text x="150" y="${tema === "sintetizador" ? 194 : ty + 12}" text-anchor="middle" font-size="7.5" ${fonte} ${txtSombra}style="fill:${tema === "reator" ? "#9ff4ff" : tema === "sintetizador" ? "#2de2e6" : txtCor}" letter-spacing="1">TOKENS HOJE</text></svg>`;
}

// degradês da roda (latão, orbe, disco)
document.addEventListener('DOMContentLoaded', () => document.body.insertAdjacentHTML('afterbegin', "<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\"><defs>\n    <radialGradient id=\"gOrbe\" cx=\"38%\" cy=\"32%\" r=\"70%\"><stop offset=\"0\" style=\"stop-color:var(--orbe1)\"/><stop offset=\".35\" style=\"stop-color:var(--orbe2)\"/><stop offset=\".75\" style=\"stop-color:var(--orbe3)\"/><stop offset=\"1\" style=\"stop-color:var(--orbe4)\"/></radialGradient>\n    <radialGradient id=\"gDisco\" cx=\"50%\" cy=\"50%\" r=\"50%\"><stop offset=\".55\" style=\"stop-color:var(--disco1)\"/><stop offset=\".97\" style=\"stop-color:var(--disco2)\"/><stop offset=\"1\" stop-color=\"#000\"/></radialGradient>\n    <linearGradient id=\"gLatao\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--latao1)\"/><stop offset=\".3\" style=\"stop-color:var(--latao2)\"/><stop offset=\".55\" style=\"stop-color:var(--latao4)\"/><stop offset=\".8\" style=\"stop-color:var(--latao2)\"/><stop offset=\"1\" style=\"stop-color:var(--latao4)\"/></linearGradient>\n  </defs></svg>"));
