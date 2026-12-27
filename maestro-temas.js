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

function engrenagem(cx, cy, r, n, h){  // contorno de engrenagem com n dentes trapezoidais
  const passo = 2 * Math.PI / n, pt = (a, rr) => `${(cx + rr * Math.sin(a)).toFixed(1)},${(cy - rr * Math.cos(a)).toFixed(1)}`;
  let d = "";
  for (let i = 0; i < n; i++) { const a = i * passo;
    d += (i ? "L" : "M") + pt(a - passo * .27, r) + "L" + pt(a - passo * .15, r + h) + "L" + pt(a + passo * .15, r + h) + "L" + pt(a + passo * .27, r); }
  return d + "Z";
}

const MASCOTES = {
  claude: {nome: "Tico", desenho: cor => { const c = cor || "#e8793a", l = 'stroke="#5a2408" stroke-width="1.3" stroke-linejoin="round"'; return `<g class="msPerna a"><path d="M-7.500 -10h5v6.500h2V0h-8.500v-3.500h1.500z" fill="#6b5a50" ${l}/></g><g class="msPerna b"><path d="M2 -10h5v6.500h2.500V0H1v-3.500h1z" fill="#8a7568" ${l}/></g>
    <g class="msCorpo"><g class="msAntena"><path d="M1 -40V-47" stroke="#5a2408" stroke-width="1.800"/><circle cx="1" cy="-49" r="3.200" fill="#ffe3b8" ${l}/><circle class="rqLuz" cx="1" cy="-49" r="1.500" fill="#ff9a4d"/></g>
      <path d="M-9 -23H10L8.500 -9Q8 -7 6 -7H-5Q-7 -7 -7.500 -9Z" fill="${c}" ${l}/><rect x="-3.500" y="-19" width="9.500" height="7.500" rx="2" fill="#ffe9d2" stroke="#5a2408" stroke-width=".9"/><path d="M-1.500 -14h2M-1.500 -16.500h5.500" stroke="#c4551c" stroke-width="1.200" stroke-linecap="round"/><circle class="rqLuz" cx="3.500" cy="-14" r="1.200" fill="#5fbf8a"/>
      <rect x="-15.500" y="-35" width="4.500" height="8" rx="2" fill="#8a7568" ${l}/><rect x="-12.500" y="-41" width="28" height="18.500" rx="7" fill="${c}" ${l}/><path d="M-8 -38.500Q-4 -39.700 1 -39.500" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".55"/><rect x="-6.500" y="-37" width="21" height="11" rx="4.500" fill="#2b1710" stroke="#5a2408" stroke-width=".9"/>
      <g class="msAbertos" fill="#ffd9a8"><circle cx="0" cy="-32.300" r="2.300"/><circle cx="8.500" cy="-32.300" r="2.300"/></g><path class="msFechados" d="M-2.300 -32q2.300 2 4.600 0M6.200 -32q2.300 2 4.600 0" fill="none" stroke="#ffd9a8" stroke-width="1.500" stroke-linecap="round"/><path d="M2.700 -28.800q1.600 1.200 3.200 0" fill="none" stroke="#ffd9a8" stroke-width="1.200" stroke-linecap="round"/></g>
    <g class="msBraco"><path d="M-10 -21q-5.500 3 -4.500 8" fill="none" stroke="#8a7568" stroke-width="3.200" stroke-linecap="round"/><path d="M-17 -9.500q-.5 -4 2.500 -4t2.500 4" fill="none" stroke="${c}" stroke-width="2.300" stroke-linecap="round"/><circle cx="-10" cy="-20.500" r="2.500" fill="${c}" stroke="#5a2408" stroke-width="1"/></g>`; }},
  steampunk: {nome: "Corda", desenho: cor => `<path class="msAntena" d="M-15 -8Q-27 -6 -25 -17Q-24 -22 -29 -23" fill="none" stroke="#b8703f" stroke-width="2" stroke-linecap="round"/>
    <g class="msPerna a"><circle cx="-7" cy="-4" r="4" fill="#6e4519" stroke="#f6e2ab" stroke-width="1.2"/><path d="M-7 -7.500V-.500M-10.5 -4H-3.5" stroke="#f6e2ab" stroke-width=".9"/></g><g class="msPerna b"><circle cx="7" cy="-4" r="4" fill="#6e4519" stroke="#f6e2ab" stroke-width="1.2"/><path d="M7 -7.500V-.500M3.5 -4H10.5" stroke="#f6e2ab" stroke-width=".9"/></g>
    <g class="msCorpo"><g class="msChave"><path d="M-6 -23V-31" stroke="#8a5d23" stroke-width="2.2"/><circle cx="-9.5" cy="-33" r="3.2" fill="none" stroke="#f0c878" stroke-width="2.2"/><circle cx="-2.5" cy="-33" r="3.2" fill="none" stroke="#f0c878" stroke-width="2.2"/></g>
      <path d="M-17 -6C-18 -22 -4 -27 6 -22C13 -20 20 -13 22 -8Q22 -5 18 -5H-14Q-17 -5 -17 -6Z" fill="${cor || "#d6a95a"}" stroke="#3a2510" stroke-width="1.4"/><path d="M-3 -24.500Q-7 -14 -3 -5" fill="none" stroke="#3a2510" stroke-width="1" opacity=".6"/>
      <g fill="#3a2510"><circle cx="-12" cy="-10" r="1"/><circle cx="-10" cy="-18" r="1"/><circle cx="0" cy="-9" r="1"/></g><circle cx="5" cy="-25" r="6" fill="#b8703f" stroke="#3a2510" stroke-width="1.4"/><circle cx="5" cy="-25" r="3" fill="#f1c9a0"/>
      <g class="msAbertos"><circle cx="12" cy="-14" r="2.6" fill="#fff3cf" stroke="#3a2510"/><circle cx="12.7" cy="-14" r="1.2" fill="#1a0f06"/></g><path class="msFechados" d="M9.5 -14q2.5 2 5 0" fill="none" stroke="#3a2510" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="22" cy="-8" r="2.2" fill="#8c2f2a"/><path d="M17 -8l-6 -2M17 -7l-6 1.5" stroke="#3a2510" stroke-width=".7"/></g><path class="msBraco" d="M2 -9q5 1 6 -3" fill="none" stroke="#8a5d23" stroke-width="3" stroke-linecap="round"/>`},
  reator: {nome: "Faísca", desenho: cor => `<g class="msPerna a"><path d="M-9 -9h7v6l1 3h-9z" fill="#1d3345" stroke="#5ff3ff" stroke-width=".9"/></g><g class="msPerna b"><path d="M2 -9h7v6l2 3h-10z" fill="#2a475d" stroke="#5ff3ff" stroke-width=".9"/></g>
    <g class="msCorpo"><path class="msAntena" d="M-9 -20Q-19 -23 -25 -17Q-20 -16 -26 -11Q-16 -12 -9 -16Z" fill="#c4161c" stroke="#6e0a0e" stroke-width="1"/>
      <rect x="-11" y="-20" width="22" height="13" rx="5" fill="#34566e" stroke="#0a1a26" stroke-width="1.4"/><path d="M-6 -11h12" stroke="#f2c14e" stroke-width="2" stroke-linecap="round"/>
      <path d="M-13 -22V-29Q-13 -39 0 -39Q14 -39 14 -28V-22Q14 -19 10 -19H-9Q-13 -19 -13 -22Z" fill="${cor || "#4b7592"}" stroke="#0a1a26" stroke-width="1.4"/><rect x="-3" y="-32" width="17.5" height="8" rx="4" fill="#04141f"/>
      <g class="msAbertos" fill="#5ff3ff"><rect x="1" y="-30" width="3" height="4" rx="1.5"/><rect x="8" y="-30" width="3" height="4" rx="1.5"/></g><path class="msFechados" d="M0 -28h4M7 -28h4" stroke="#5ff3ff" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M-4 -39L-7 -46" stroke="#0a1a26" stroke-width="1.8"/><path d="M-7 -52l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.500z" fill="#f2c14e"/></g><path class="msBraco" d="M-9 -17q-6 2 -5 8" fill="none" stroke="#2a475d" stroke-width="4" stroke-linecap="round"/>`},
};

const ROSQUINHAS = {
  claude: {c5: "#d97757", cs: "#e8c9ae", ca: "#7fb069", trilho: "#ffffff1c", miolo: "#262421", texto: "#faf9f5", base: () => `<circle cx="150" cy="158" r="114" fill="#30302e"/>`},
  steampunk: {c5: "#e08a4a", cs: "#9cc3d6", ca: "#5fbf8a", trilho: "#00000088", miolo: "#120b05", texto: "#f6e2ab", base: () => `<path d="${engrenagem(150, 158, 112, 40, 5)}" fill="url(#gLatao)" stroke="#2a1a08"/>
    <circle cx="150" cy="158" r="107" fill="#1a1007"/><circle cx="150" cy="158" r="64.5" fill="none" stroke="url(#gLatao)" stroke-width="3"/>`},
  // aro de armadura (chapas vermelhas, filetes dourados e parafusos acesos), mira de visor por fora e as 10 bobinas do reator no centro
  reator: {c5: "#5ff3ff", cs: "#b9d7ea", ca: "#ff5a4a", trilho: "#5ff3ff1c", miolo: "#04121c", texto: "#e8feff", gomos: true, num: 26, linhas: [153, 168, 183], est: 7.6,
    base: () => { const em = (r, g) => { const a = g * Math.PI / 180; return [(150 + r * Math.sin(a)).toFixed(1), (158 - r * Math.cos(a)).toFixed(1)]; };
      const chapa = (g0, g1, r0, r1) => `M${em(r0, g0)}L${em(r1, g0 + 1.5)}A${r1} ${r1} 0 0 1 ${em(r1, g1 - 1.5)}L${em(r0, g1)}A${r0} ${r0} 0 0 0 ${em(r0, g0)}Z`;
      return `<defs><linearGradient id="rqChapa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5b4d"/><stop offset=".35" stop-color="#b3141b"/><stop offset=".7" stop-color="#6d080d"/><stop offset="1" stop-color="#c92a26"/></linearGradient>
        <linearGradient id="rqOuro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".4" stop-color="#e0a93a"/><stop offset=".75" stop-color="#8a5a14"/><stop offset="1" stop-color="#ffd977"/></linearGradient></defs>
      <g class="rqMira" fill="none" stroke="#5ff3ff"><circle cx="150" cy="158" r="131" stroke-width="1" opacity=".35" stroke-dasharray="2 5"/><path d="M${em(136, 18)}A136 136 0 0 1 ${em(136, 62)}M${em(136, 198)}A136 136 0 0 1 ${em(136, 242)}" stroke-width="2.2" opacity=".75"/>
        <path d="M${em(136, 108)}A136 136 0 0 1 ${em(136, 126)}M${em(136, 288)}A136 136 0 0 1 ${em(136, 306)}" stroke="#ff5a4a" stroke-width="2.2" opacity=".8"/></g>
      <circle cx="150" cy="158" r="123" fill="#05080c" stroke="url(#rqOuro)" stroke-width="2.5"/>
      ${[...Array(8)].map((_, i) => `<path d="${chapa(i * 45 + 2, i * 45 + 43, 108.5, 121)}" fill="url(#rqChapa)" stroke="#2a0406" stroke-width=".8"/><path d="${chapa(i * 45 + 16, i * 45 + 29, 111.5, 118)}" fill="url(#rqOuro)" stroke="#3a2406" stroke-width=".6"/>`).join("")}
      ${[...Array(8)].map((_, i) => { const [x, y] = em(114.7, i * 45); return `<circle cx="${x}" cy="${y}" r="3.6" fill="#0b2a38" stroke="url(#rqOuro)" stroke-width="1.3"/><circle class="rqLuz" cx="${x}" cy="${y}" r="1.7" fill="#bff9ff"/>`; }).join("")}
      <circle cx="150" cy="158" r="107" fill="#061722" stroke="url(#rqOuro)" stroke-width="1.4"/>
      ${[...Array(60)].map((_, i) => `<path d="M${em(88, i * 6)}L${em(i % 5 ? 86.6 : 85, i * 6)}" stroke="#5ff3ff" stroke-width=".8" opacity="${i % 5 ? .4 : .9}"/>`).join("")}`; },
    centro: estado => { const em = (r, g) => { const a = g * Math.PI / 180; return [(150 + r * Math.sin(a)).toFixed(1), (158 - r * Math.cos(a)).toFixed(1)]; };
      return `<circle cx="150" cy="158" r="62" fill="none" stroke="url(#rqOuro)" stroke-width="2"/><g class="rqBobinas ${estado}">${[...Array(10)].map((_, i) => { const g = i * 36;
        return `<path d="M${em(60, g - 13)}A60 60 0 0 1 ${em(60, g + 13)}L${em(51.5, g + 10)}A51.5 51.5 0 0 0 ${em(51.5, g - 10)}Z" fill="#8ff3ff" opacity=".85"/><path d="M${em(60.5, g - 5)}L${em(51, g - 4)}M${em(60.5, g)}L${em(51, g)}M${em(60.5, g + 5)}L${em(51, g + 4)}" stroke="#8a5a14" stroke-width="2"/>`; }).join("")}</g>
      <circle cx="150" cy="158" r="50" fill="#041019" stroke="#bff9ff" stroke-width="1.6" class="rqNucleo"/><path d="M${em(49, 0)}L${em(49, 120)}L${em(49, 240)}Z" fill="none" stroke="#5ff3ff" stroke-width="1" opacity=".16"/>`; }},
};

const PT = (r, g) => { const a = g * Math.PI / 180; return `${(150 + r * Math.sin(a)).toFixed(1)} ${(158 - r * Math.cos(a)).toFixed(1)}`; };

const PX = (r, g) => PT(r, g).split(" ");

const volta = (n, f) => [...Array(n)].map((_, i) => f(i * 360 / n, i)).join("");

const olhos = (x1, x2, y, r, cor) => `<g class="msAbertos" fill="${cor}"><circle cx="${x1}" cy="${y}" r="${r}"/><circle cx="${x2}" cy="${y}" r="${r}"/></g><path class="msFechados" d="M${x1 - 2} ${y}q2 2 4 0M${x2 - 2} ${y}q2 2 4 0" fill="none" stroke="${cor}" stroke-width="1.4" stroke-linecap="round"/>`;

Object.assign(MASCOTES, {
  padrao: {nome: "Allegro", desenho: cor => `<g class="msPerna a"><path d="M-7 -11h6v8l3 3h-9z" fill="#0c100d" stroke="#d6a95a" stroke-width=".7"/></g><g class="msPerna b"><path d="M1 -11h6v8l3 3h-9z" fill="#1c241f" stroke="#d6a95a" stroke-width=".7"/></g>
    <g class="msCorpo"><path d="M-8 -26Q0 -30 9 -26L10 -9H4L0 -13 -5 -8 -15 -3Q-11 -14 -8 -26Z" fill="${cor || "#2f7a58"}" stroke="#0c1a13" stroke-width="1.3"/><path d="M1 -27L8 -26 7 -13 4 -12Z" fill="#fbf3df"/><path d="M4 -26l-4 -2.500v5zM4 -26l4 -2.500v5z" fill="#c0392b"/>
      <circle cx="2" cy="-36" r="8.600" fill="#f0c9a0" stroke="#0c1a13" stroke-width="1.2"/><path class="msAntena" d="M-5 -30Q-13 -31 -11 -36Q-15 -41 -9 -43Q-9 -49 -3 -47Q1 -52 6 -47Q11 -48 10 -42Q4 -45 0 -40Q-1 -34 -5 -30Z" fill="#fbf6ea" stroke="#0c1a13" stroke-width=".9"/>
      ${olhos(4, 9, -37, 1.4, "#1a140a")}<path d="M3 -31.500q2 -2 3.500 -.500q1.500 -1.500 3.500 .500" fill="none" stroke="#fbf6ea" stroke-width="2" stroke-linecap="round"/></g>
    <g class="msBraco msBate"><path d="M4 -23Q9 -17 14 -22" fill="none" stroke="${cor || "#3d9670"}" stroke-width="4.200" stroke-linecap="round"/><path d="M14 -22L25 -35" stroke="#f6e2ab" stroke-width="1.700" stroke-linecap="round"/><circle cx="14.500" cy="-22.500" r="2.400" fill="#f0c9a0"/></g>`},
  abismo: {nome: "Lume", voa: true, desenho: cor => `<g class="msCorpo"><path class="msRabo" d="M-13 -20L-26 -31Q-21 -20 -26 -9Z" fill="${cor || "#2a8f86"}" stroke="#021614" stroke-width="1.3" stroke-linejoin="round"/><path d="M-6 -31L-2 -39 5 -34Z" fill="#124a48" stroke="#021614"/>
      <path d="M-15 -20C-12 -35 9 -39 18 -25C21 -20 20 -14 16 -11C7 -3 -11 -6 -15 -20Z" fill="${cor || "#1d7f78"}" stroke="#021614" stroke-width="1.400"/><path d="M-8 -12C-2 -5 9 -6 15 -11C12 -9 -2 -8 -8 -12Z" fill="#c9fff5" opacity=".45"/>
      <path d="M19 -18Q11 -11 4 -15L6 -11Q12 -7 17 -12Z" fill="#021614"/><path d="M8 -13.500l1.500 3 1.500-3.500 1.600 3 1.500-4" fill="none" stroke="#f3fffb" stroke-width="1.200" stroke-linejoin="round"/>
      <g class="msAbertos"><circle cx="9" cy="-24" r="4.200" fill="#f3fffb" stroke="#021614"/><circle cx="10.500" cy="-24" r="2" fill="#021614"/></g><path class="msFechados" d="M5 -24q4 3.500 8 0" fill="none" stroke="#021614" stroke-width="1.700" stroke-linecap="round"/>
      <g fill="#7fe3d5" opacity=".8"><circle cx="-6" cy="-22" r="1.200"/><circle cx="-2" cy="-26" r="1"/><circle cx="-9" cy="-18" r=".9"/></g>
      <g class="msAntena"><path d="M4 -35Q9 -50 20 -44" fill="none" stroke="#5fd4c4" stroke-width="1.800" stroke-linecap="round"/><circle cx="21" cy="-42" r="7" fill="#fff6b0" opacity=".22"/><circle class="rqLuz" cx="21" cy="-42" r="3.400" fill="#fff6b0"/></g></g><path class="msBraco" d="M-3 -17Q-10 -12 -7 -6Q0 -8 1 -15Z" fill="#5fd4c4" stroke="#021614"/>`},
  sintetizador: {nome: "Neon", desenho: cor => { const c = cor || "#ff2fb9"; return `<path class="msAntena" d="M-13 -9Q-25 -11 -21 -23Q-19 -29 -24 -31" fill="none" stroke="#2de2e6" stroke-width="2.600" stroke-linecap="round"/>
    <g class="msPerna a"><path d="M-11 -8h5v8h-5z" fill="#1a0636" stroke="${c}" stroke-width="1.300"/></g><g class="msPerna b"><path d="M4 -8h5v8h-5z" fill="#1a0636" stroke="${c}" stroke-width="1.300"/></g>
    <g class="msCorpo"><path d="M-15 -6V-12Q-14 -21 -4 -21H8Q12 -19 12 -6Z" fill="#2a0f5a" stroke="${c}" stroke-width="1.600"/><path d="M-10 -9H7M-11 -12.500H8M-10 -16H7" stroke="#2de2e6" stroke-width=".9" opacity=".65"/>
      <path d="M-1 -20V-42L6 -35H14L21 -42V-23Q18 -15 10 -15Q2 -15 -1 -20Z" fill="#1a0636" stroke="${c}" stroke-width="1.700" stroke-linejoin="round"/><path d="M1.500 -37l3 3M18.500 -37l-3 3" stroke="#f9c80e" stroke-width="1.300"/>
      <g class="msAbertos"><path d="M0 -31H20.500V-27Q18 -23 14 -24L10.500 -28 7 -24Q2 -23 0 -27Z" fill="#2de2e6"/><path d="M3 -29.500l3 4M14 -29.500l3 4" stroke="#fff" stroke-width="1.300"/></g><path class="msFechados" d="M3 -27q2.500 2.500 5 0M13 -27q2.500 2.500 5 0" fill="none" stroke="#2de2e6" stroke-width="1.600" stroke-linecap="round"/>
      <path d="M9 -20.500h3l-1.500 1.700z" fill="#f9c80e"/></g><path class="msBraco" d="M-3 -14q-5 3 -4 8" fill="none" stroke="${c}" stroke-width="3.200" stroke-linecap="round"/>`; }},
  zen: {nome: "Koi", voa: true, desenho: cor => { const c = cor || "#d6452f"; return `<g class="msCorpo"><path class="msRabo" d="M-13 -20Q-19 -32 -29 -31Q-23 -20 -29 -9Q-19 -9 -13 -20Z" fill="${c}" stroke="#4a1a12" stroke-width="1"/><path d="M-4 -28Q1 -37 9 -34L8 -27Z" fill="${c}" stroke="#4a1a12" stroke-width="1"/>
      <path d="M-16 -20C-7 -33 13 -33 22 -21C13 -9 -7 -9 -16 -20Z" fill="#fff6ea" stroke="#4a1a12" stroke-width="1.300"/><path d="M-9 -26Q-1 -33 6 -30Q6 -23 -1 -22Q-7 -21 -9 -26ZM9 -29Q15 -28 18 -24Q13 -22 10 -25ZM-8 -16Q-2 -19 2 -15Q-2 -11 -8 -16Z" fill="${c}"/>
      <path d="M1 -14q3 -3 6 0M6 -17q3 -3 6 0M1 -19.500q3 -3 6 0" fill="none" stroke="#c9a98a" stroke-width=".9"/><path d="M19 -17Q24 -15 25 -11M17 -16Q19 -12 18 -9" fill="none" stroke="#4a1a12" stroke-width="1" stroke-linecap="round"/>
      <circle class="msAbertos" cx="15.500" cy="-22" r="2" fill="#1d1410"/><path class="msFechados" d="M13 -22q2.500 2.300 5 0" fill="none" stroke="#1d1410" stroke-width="1.500" stroke-linecap="round"/></g><path class="msBraco" d="M3 -14Q-4 -9 -2 -3Q6 -5 7 -13Z" fill="${c}" stroke="#4a1a12" stroke-width=".9" opacity=".92"/>`; }},
  programador: {nome: "Quack", desenho: cor => { const c = cor || "#f7cf3c"; return `<g class="msPerna a"><path d="M-6 -5v3l5 2h-8z" fill="#e07a1f"/></g><g class="msPerna b"><path d="M4 -5v3l5 2h-8z" fill="#f08a2c"/></g>
    <g class="msCorpo"><path d="M-18 -13Q-22 -20 -20 -26Q-14 -20 -6 -20H5Q15 -18 13 -10Q11 -3 -2 -3Q-14 -3 -18 -13Z" fill="${c}" stroke="#5a430a" stroke-width="1.300"/><path class="msAntena" d="M4 -38Q1 -44 6 -46Q5 -42 9 -44Q8 -40 8 -38Z" fill="${c}" stroke="#5a430a" stroke-width="1"/>
      <circle cx="6" cy="-29" r="10" fill="${c}" stroke="#5a430a" stroke-width="1.300"/><path d="M14 -30Q23 -30 23 -26.500Q19 -23.500 13 -25Z" fill="#f08a2c" stroke="#7a3d08" stroke-width="1"/><path d="M15 -27H21.500" stroke="#7a3d08" stroke-width=".8"/>
      <circle cx="10" cy="-32" r="4" fill="none" stroke="#1e1e1e" stroke-width="1.300"/><path d="M6 -32H-3" stroke="#1e1e1e" stroke-width="1.300"/><circle class="msAbertos" cx="10.500" cy="-32" r="1.700" fill="#1e1e1e"/><path class="msFechados" d="M8 -32q2 2 4 0" fill="none" stroke="#1e1e1e" stroke-width="1.400"/></g>
    <path class="msBraco" d="M-6 -16Q-13 -14 -12 -8Q-4 -6 0 -12Z" fill="${c}" stroke="#5a430a" stroke-width="1.200"/>`; }},
  classico: {nome: "Vivace", desenho: cor => { const c = cor || "#8c1f2e"; return `<g class="msPerna a"><path d="M-5 -10L-13 -15 -9 0H-4" fill="none" stroke="#5f7a2c" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/></g><g class="msPerna b"><path d="M4 -10V0H9" fill="none" stroke="#7d9a3e" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/></g>
    <g class="msCorpo"><path d="M-5 -25Q-20 -16 -16 -2Q-6 -7 -1 -22Z" fill="#dfe9b4" stroke="#5f7a2c" opacity=".9"/><path d="M-7 -8Q-10 -24 1 -27Q11 -24 9 -8Q1 -4 -7 -8Z" fill="${c}" stroke="#2a0a0e" stroke-width="1.300"/><path d="M3 -26L8 -23 7 -9 4 -9Z" fill="#f5ecd7"/><path d="M4 -26l-4 -2.500v5zM4 -26l4 -2.500v5z" fill="#e6c97a" stroke="#5e4416" stroke-width=".6"/>
      <g class="msAntena" fill="none" stroke="#5f7a2c" stroke-width="1.400" stroke-linecap="round"><path d="M1 -41Q-3 -52 -12 -51"/><path d="M6 -42Q8 -53 16 -53"/></g><ellipse cx="3" cy="-35" rx="9.500" ry="8.500" fill="#9dbb55" stroke="#3b4d18" stroke-width="1.300"/>
      ${olhos(4, 10, -36, 2, "#1d2608")}<path d="M5 -31q2.500 2 5 0" fill="none" stroke="#3b4d18" stroke-width="1.200" stroke-linecap="round"/>
      <path d="M8 -22Q11 -26 14 -22Q17 -21 17 -17Q18 -12 14 -11Q9 -11 9 -15Q6 -18 8 -22Z" fill="#a8602a" stroke="#3a1a08" stroke-width="1"/><path d="M14 -22L20 -31" stroke="#3a1a08" stroke-width="2" stroke-linecap="round"/><path d="M12.500 -13L20 -30" stroke="#f5ecd7" stroke-width=".6"/></g>
    <g class="msBraco msBate"><path d="M3 -20Q6 -13 10 -13" fill="none" stroke="#7d9a3e" stroke-width="2.600" stroke-linecap="round"/><path d="M7 -9L25 -21" stroke="#f0dc9c" stroke-width="1.500" stroke-linecap="round"/></g>`; }},
  matrix: {nome: "Bit", desenho: cor => { const c = cor || "#eafff0"; return `<circle cx="-14" cy="-10" r="4.500" fill="#fff" stroke="#00b82e" stroke-width="1"/><g class="msPerna a"><path d="M-9 -7h6l2 7h-9z" fill="#b6ffc7" stroke="#007a1f" stroke-width="1"/></g><g class="msPerna b"><path d="M3 -7h6l3 7h-9z" fill="#dfffe8" stroke="#007a1f" stroke-width="1"/></g>
    <g class="msCorpo"><path d="M-14 -5Q-16 -19 -3 -21H5Q12 -17 11 -5Z" fill="${c}" stroke="#007a1f" stroke-width="1.300"/><text x="-8" y="-9" font-family="Consolas,monospace" font-size="8" font-weight="700" fill="#007a1f">01</text>
      <g class="msAntena"><path d="M2 -33Q-8 -50 -2 -53Q5 -52 6 -34Z" fill="${c}" stroke="#007a1f" stroke-width="1.300"/><path d="M2.500 -36Q-3 -47 -1 -49Q2 -48 4 -36Z" fill="#00ff41" opacity=".55"/><path d="M7 -34Q7 -52 13 -53Q18 -50 11 -33Z" fill="${c}" stroke="#007a1f" stroke-width="1.300"/><path d="M9 -36Q10 -48 13 -49Q14 -46 10.500 -36Z" fill="#00ff41" opacity=".55"/></g>
      <ellipse cx="7" cy="-27" rx="10.500" ry="9" fill="${c}" stroke="#007a1f" stroke-width="1.300"/><g class="msAbertos"><rect x="2" y="-31" width="7" height="4.600" rx="1.500" fill="#021006"/><rect x="11" y="-31" width="6.500" height="4.600" rx="1.500" fill="#021006"/><path d="M9 -29.500h2M2 -29.500H-3" stroke="#021006" stroke-width="1.200"/><path d="M3.500 -30l1.500 2.500M12.500 -30l1.500 2.500" stroke="#00ff41" stroke-width="1"/></g>
      <path class="msFechados" d="M3 -28q2.300 2.300 4.600 0M12 -28q2.200 2.300 4.400 0" fill="none" stroke="#021006" stroke-width="1.500" stroke-linecap="round"/><path d="M9.500 -24h3l-1.500 1.800z" fill="#ff8fa8"/></g><path class="msBraco" d="M-2 -15q-4 4 -2 8" fill="none" stroke="#7de39a" stroke-width="4" stroke-linecap="round"/>`; }},
});

Object.assign(ROSQUINHAS, {
  // tampo de veludo com aro de latão e a régua do metrônomo
  padrao: {c5: "#5fbf8a", cs: "#f1e5c8", ca: "#8fc0d0", trilho: "#ffffff17", miolo: "#0f1c17", texto: "#f1e5c8", base: () => `<circle cx="150" cy="158" r="118" fill="#d6a95a"/><circle cx="150" cy="158" r="114.500" fill="#152820"/><circle cx="150" cy="158" r="116" fill="none" stroke="#5c4322" stroke-width="1"/>
      ${volta(48, (g, i) => `<path d="M${PT(113.500, g)}L${PT(i % 4 ? 110.500 : 108, g)}" stroke="#f6e2ab" stroke-width="${i % 4 ? .8 : 1.800}" opacity="${i % 4 ? .55 : 1}"/>`)}${volta(4, g => { const [x, y] = PX(121, g + 45); return `<circle cx="${x}" cy="${y}" r="4.500" fill="#d6a95a" stroke="#5c4322"/><circle cx="${x}" cy="${y}" r="1.500" fill="#fff6dc"/>`; })}`,
    centro: () => `<circle cx="150" cy="158" r="62" fill="none" stroke="#d6a95a" stroke-width="1.800"/><g stroke="#f1e5c8" stroke-width=".7" opacity=".16">${[0, 1, 2, 3, 4].map(i => `<path d="M${102 + Math.abs(2 - i)} ${203 + i * 3}H${198 - Math.abs(2 - i)}"/>`).join("")}</g>`},
  // escotilha de submarino: casco parafusado, água, sonar varrendo e bolhas
  abismo: {c5: "#4fe0d2", cs: "#c49bff", ca: "#9fe8ff", trilho: "#5ff0e01c", miolo: "#021a1c", texto: "#dff7f3", base: () => `<defs><linearGradient id="rqCasco" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6fff8"/><stop offset=".3" stop-color="#4fb8ac"/><stop offset=".65" stop-color="#124a48"/><stop offset="1" stop-color="#7fe3d5"/></linearGradient>
        <radialGradient id="rqAgua" cy=".3"><stop offset="0" stop-color="#0b4a55"/><stop offset="1" stop-color="#02141a"/></radialGradient></defs><circle cx="150" cy="158" r="124" fill="url(#rqCasco)" stroke="#021614" stroke-width="1.500"/><circle cx="150" cy="158" r="109" fill="url(#rqAgua)" stroke="#021614" stroke-width="2"/>
      ${volta(12, g => { const [x, y] = PX(116.500, g + 15); return `<circle cx="${x}" cy="${y}" r="4.200" fill="#1d6f69" stroke="#021614" stroke-width="1"/><path d="M${x - 2.200} ${y}h4.400" stroke="#c9fff5" stroke-width="1.100" transform="rotate(${g} ${x} ${y})"/>`; })}
      <g class="rqBolhas" fill="none" stroke="#c9fff5" stroke-width="1.100">${[[72, 215, 3.500], [226, 205, 2.600], [98, 240, 2.200], [205, 236, 4]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" style="animation-delay:-${i * 1.1}s"/>`).join("")}</g>`,
    centro: () => `<g class="rqSonar"><path d="M150 158L${PT(60, 0)}A60 60 0 0 1 ${PT(60, 50)}Z" fill="#4fe0d2" opacity=".16"/><path d="M150 158L${PT(60, 50)}" stroke="#c9fff5" stroke-width="1" opacity=".6"/></g><g fill="none" stroke="#4fe0d2" opacity=".22"><circle cx="150" cy="158" r="24"/><circle cx="150" cy="158" r="42"/></g><circle cx="150" cy="158" r="62" fill="none" stroke="url(#rqCasco)" stroke-width="2"/>`},
  // tubos de neon e o sol listrado sobre a grade
  sintetizador: {c5: "#ff2fb9", cs: "#2de2e6", ca: "#b98aff", trilho: "#ffffff14", miolo: "#12052a", texto: "#ffffff", gomos: true, linhas: [152, 169, 185], base: () => `<circle cx="150" cy="158" r="118" fill="#0d0221" stroke="#2de2e6" stroke-width="2.200" class="rqNeon"/><circle cx="150" cy="158" r="112.500" fill="none" stroke="#ff2fb9" stroke-width="1.800" class="rqNeon"/>
      ${volta(32, (g, i) => `<path class="rqLuz" style="animation-delay:-${(i % 8) * .22}s" d="M${PT(121, g)}L${PT(i % 4 ? 125 : 130, g)}" stroke="${i % 2 ? "#ff2fb9" : "#2de2e6"}" stroke-width="2.600" stroke-linecap="round"/>`)}`,
    centro: () => `<defs><clipPath id="rqSol"><circle cx="150" cy="158" r="60"/></clipPath><linearGradient id="rqSolC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9c80e"/><stop offset="1" stop-color="#ff2fb9"/></linearGradient></defs><g clip-path="url(#rqSol)"><circle cx="150" cy="196" r="34" fill="url(#rqSolC)" opacity=".2"/>
      ${[0, 1, 2, 3].map(i => `<path d="M95 ${188 + i * 7}H205" stroke="#12052a" stroke-width="${1.800 + i * .7}"/>`).join("")}<path d="M90 198H210M90 206H210M150 192V220M130 192L110 220M170 192L190 220" stroke="#b03ad8" stroke-width=".9" opacity=".6"/></g><circle cx="150" cy="158" r="62" fill="none" stroke="#ff2fb9" stroke-width="1.500" class="rqNeon"/>`},
  // jardim de pedras: moldura de madeira, areia rastelada, musgo e um galho de cerejeira
  zen: {c5: "#5f8a4a", cs: "#d8708c", ca: "#4f7ea0", trilho: "#3a2f1a26", miolo: "#3a3732", texto: "#f7f0e2", base: () => `<defs><radialGradient id="rqAreia" cx=".42" cy=".36"><stop offset="0" stop-color="#efe5cd"/><stop offset="1" stop-color="#c6b58d"/></radialGradient></defs><circle cx="150" cy="158" r="121" fill="#4a3220" stroke="#21150c" stroke-width="1.500"/><circle cx="150" cy="158" r="117" fill="none" stroke="#80603f" stroke-width="1.500"/><circle cx="150" cy="158" r="112" fill="url(#rqAreia)" stroke="#2b1c10" stroke-width="1.500"/>
      ${[110, 107.500, 87, 74.500].map(r => `<circle cx="150" cy="158" r="${r}" fill="none" stroke="#8a7650" stroke-width=".8" opacity=".55"/>`).join("")}
      <g><ellipse cx="57" cy="232" rx="17" ry="11" fill="#6d6a62" stroke="#33312c"/><path d="M43 228Q50 219 66 224Q60 230 43 228Z" fill="#7fa35a"/><ellipse cx="76" cy="243" rx="9" ry="6" fill="#89857b" stroke="#33312c"/></g>
      <g fill="none" stroke="#4a2f1c" stroke-linecap="round"><path d="M276 246Q256 238 240 246" stroke-width="4"/><path d="M262 241Q256 228 246 226" stroke-width="2.400"/></g>${[[240, 245], [246, 225], [259, 233], [270, 243], [252, 249]].map(([x, y]) => `<g transform="translate(${x} ${y})" fill="#f7bccb" stroke="#c8708a" stroke-width=".5">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-3.600" rx="2.500" ry="3.600" transform="rotate(${a})"/>`).join("")}<circle r="1.400" fill="#f9e27a" stroke="none"/></g>`).join("")}`,
    centro: () => `<circle cx="150" cy="158" r="61" fill="none" stroke="#1f1d1a" stroke-width="2"/><path d="M104 126Q122 101 152 100Q140 108 128 112Q114 118 104 126Z" fill="#7fa35a" opacity=".85"/>`},
  // editor de código: plano, com réguas e chaves
  programador: {c5: "#3794ff", cs: "#c586c0", ca: "#4ec9b0", trilho: "#ffffff12", miolo: "#1e1e1e", texto: "#d4d4d4", gomos: true, base: () => `<circle cx="150" cy="158" r="115" fill="#252526" stroke="#454545" stroke-width="1.500"/>${volta(60, (g, i) => `<path d="M${PT(112.500, g)}L${PT(i % 5 ? 110.500 : 108, g)}" stroke="${i % 5 ? "#5a5a5a" : "#9cdcfe"}" stroke-width="1"/>`)}
      <g fill="none" stroke="#569cd6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M30 118Q18 118 18 132V146Q18 158 9 158Q18 158 18 170V184Q18 198 30 198"/><path d="M270 118Q282 118 282 132V146Q282 158 291 158Q282 158 282 170V184Q282 198 270 198"/></g>`,
    centro: () => `<circle cx="150" cy="158" r="61.500" fill="none" stroke="#454545" stroke-width="1"/><rect class="rqCursor" x="146" y="203" width="8" height="2.500" fill="#4fc1ff"/>`},
  // disco de vinil com aro de folha de ouro e as luzes do palco
  classico: {c5: "#f5ecd7", cs: "#d08a62", ca: "#8fb0c4", trilho: "#ffffff12", miolo: "#5a1118", texto: "#f5ecd7", base: () => `<defs><linearGradient id="rqFolha" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d8"/><stop offset=".35" stop-color="#e6c97a"/><stop offset=".65" stop-color="#8a6a24"/><stop offset="1" stop-color="#f0dc9c"/></linearGradient></defs><circle cx="150" cy="158" r="122" fill="url(#rqFolha)" stroke="#3d2a0c"/><circle cx="150" cy="158" r="111.500" fill="#0d0907" stroke="#3d2a0c" stroke-width="1.500"/>
      ${[108.500, 86.500, 84.800, 74.700, 73].map(r => `<circle cx="150" cy="158" r="${r}" fill="none" stroke="#fff" stroke-width=".7" opacity=".14"/>`).join("")}<path d="M150 158L${PT(108, 35)}A108 108 0 0 1 ${PT(108, 58)}ZM150 158L${PT(108, 215)}A108 108 0 0 1 ${PT(108, 238)}Z" fill="#fff" opacity=".07"/>
      ${volta(24, (g, i) => { const [x, y] = PX(116.800, g + 7.500); return `<circle class="rqLuz" style="animation-delay:-${(i % 6) * .3}s" cx="${x}" cy="${y}" r="2.300" fill="#fff3cf" stroke="#5e4416" stroke-width=".7"/>`; })}`,
    centro: () => `<circle cx="150" cy="158" r="61.500" fill="none" stroke="url(#rqFolha)" stroke-width="2.500"/><circle cx="150" cy="158" r="56" fill="none" stroke="#e6c97a" stroke-width=".7"/><path d="M127 205Q150 219 173 205M127 111Q150 97 173 111" fill="none" stroke="#e6c97a" stroke-width="1" opacity=".7"/>`},
  // código em volta e chuva digital no miolo
  matrix: {c5: "#00ff41", cs: "#00d9f5", ca: "#b6ffc7", trilho: "#00ff411c", miolo: "#010a03", texto: "#d8ffe2", gomos: true, base: () => `<circle cx="150" cy="158" r="125" fill="#000" stroke="#00ff41" stroke-width="1.200"/><circle cx="150" cy="158" r="109" fill="none" stroke="#00ff41" stroke-width=".8" opacity=".5"/>
      <g class="rqMira" fill="#00ff41" font-family="Consolas,'MS Gothic',monospace" font-size="10" text-anchor="middle">${volta(40, (g, i) => { const [x, y] = PX(117, g); return `<text x="${x}" y="${+y + 3.500}" transform="rotate(${g} ${x} ${y})" opacity="${[1, .45, .7, .3][i % 4]}">${"アイ7ウ0エ1オカ4キクZケ9コ:サシ1ス"[i % 20]}</text>`; })}</g>`,
    centro: () => `<defs><clipPath id="rqChuvaC"><circle cx="150" cy="158" r="60"/></clipPath></defs><g clip-path="url(#rqChuvaC)" fill="#00ff41" font-family="Consolas,'MS Gothic',monospace" font-size="9">${[100, 113, 126, 139, 152, 165, 178, 191].map((x, i) => `<g class="rqChuva" style="animation-duration:${3.200 + i % 3}s;animation-delay:-${i * 1.300 % 4}s" opacity=".2">${[..."01ア7エ0ケ1"].map((c, j) => `<text x="${x}" y="${100 + j * 11}">${c}</text>`).join("")}</g>`).join("")}</g><circle cx="150" cy="158" r="61.500" fill="none" stroke="#00ff41" stroke-width="1.200" opacity=".8"/>`},
});

const FRASE_ROSQ = {trabalhando: "Trabalhando", esperando: "Precisa de você", terminou: "Terminou", parado: "Descansando"};

function rosquinha({tema, estado, tokens, janelas, ativos = [], mascote = true, margem = false}){
  const T = ROSQUINHAS[tema], M = MASCOTES[tema], agora = Date.now() / 1000, pct = n => janelas.find(j => j.nome === n)?.pct;
  const total = tokens == null ? "–" : fmt(tokens);   // null: ainda não há contagem de hoje (Maestro de bolso)
  // atraso negativo pelo relógio: ao redesenhar, a volta continua do mesmo ponto
  const desde = s => `animation-duration:${s}s;animation-delay:-${(agora % s).toFixed(2)}s`;
  const anel = (r, larg, p, cor, gomos) => { const id = "rq" + tema + r, nivel = p >= 90 ? "var(--rqCritico)" : p >= 75 ? "var(--rqAtencao)" : cor;
    return `${gomos ? `<mask id="${id}"><circle cx="150" cy="158" r="${r}" fill="none" stroke="#fff" stroke-width="${larg}" pathLength="120" stroke-dasharray="2.3 .7"/></mask>` : ""}<g${gomos ? ` mask="url(#${id})"` : ""}>
      <circle cx="150" cy="158" r="${r}" fill="none" stroke="${T.trilho}" stroke-width="${larg}"/>${p >= .5 ? `<circle cx="150" cy="158" r="${r}" fill="none" style="stroke:${nivel}" stroke-width="${larg}" stroke-linecap="${gomos ? "butt" : "round"}" pathLength="100" stroke-dasharray="${Math.min(p, 100).toFixed(1)} 101" transform="rotate(-90 150 158)"/>` : ""}</g>`; };
  const boneco = (cor, esc_, ang, titulo) => `<g transform="rotate(${ang} 150 158)"><g transform="translate(150 45) scale(${esc_})"><title>${esc(titulo)}</title><g class="ms ${M.voa ? "voa" : ""} ${estado}">${M.desenho(cor)}</g></g></g>`;
  const outros = ativos.filter(a => !a.principal);
  const turma = mascote ? boneco("", 1.05, 0, M.nome) + outros.map((a, i) => boneco(a.cor, .72, -26 - i * 19, `${titAg(a.nome)} trabalhando`)).join("") : "";
  const sinal = estado === "esperando" ? `<g class="rqBalao"><rect x="172" y="0" width="17" height="21" rx="6" fill="#ffc53d"/><path d="M174 17l-5 7 9-4z" fill="#ffc53d"/><path d="M180.5 5v7.500M180.5 16v.2" stroke="#2b1a00" stroke-width="3" stroke-linecap="round"/></g>`
    : estado === "parado" ? `<g class="rqZs" style="fill:${T.texto}"><text x="172" y="22">z</text><text x="181" y="13">z</text></g>`
    : estado === "terminou" ? `<g class="rqFesta">${[[122, 8, T.c5], [178, 5, T.cs], [112, 24, T.ca], [189, 22, T.c5], [133, 1, T.ca], [167, -4, T.cs]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}"/>`).join("")}</g>` : "";
  return `<svg class="rosq" viewBox="${margem ? "-20 -14 340 344" : "0 -6 300 316"}" role="img" aria-label="${FRASE_ROSQ[estado]}. ${total} tokens hoje. 5 horas: ${pct("five_hour") ?? "sem dados"}%. Semana: ${pct("seven_day") ?? "sem dados"}%.">
    ${T.base(estado)}${anel(97, 17, pct("five_hour") || 0, T.c5, T.gomos)}${anel(80, 9, pct("seven_day") || 0, T.cs)}
    <circle cx="150" cy="158" r="69.5" fill="none" stroke="${T.trilho}" stroke-width="6"/>${estado === "trabalhando" ? `<circle class="rqGira" style="${desde(1.4)}" cx="150" cy="158" r="69.5" fill="none" stroke="${T.ca}" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="30 70"/>`
      : estado !== "parado" ? `<circle cx="150" cy="158" r="69.5" fill="none" stroke="${estado === "esperando" ? "#ffc53d" : "#5fd08a"}" stroke-width="6"/>` : ""}
    <circle cx="150" cy="158" r="61" fill="${T.miolo}"/>${T.centro ? T.centro(estado) : ""}<g text-anchor="middle" style="fill:${T.texto}"><text class="rqNum" x="150" y="${T.linhas?.[0] ?? 160}" ${T.num ? `style="font-size:${T.num}px"` : ""}>${total}</text><text class="rqLeg" x="150" y="${T.linhas?.[1] ?? 177}">TOKENS HOJE</text><text class="rqEst" x="150" y="${T.linhas?.[2] ?? 195}" ${T.est ? `style="font-size:${T.est}px"` : ""}>${FRASE_ROSQ[estado].toUpperCase()}</text></g>
    <g class="${estado === "trabalhando" ? "rqVolta" : ""}" style="${estado === "trabalhando" ? desde(14) : ""}">${turma}</g>${mascote ? sinal : ""}</svg>`;
}

const USO_JANELAS = {five_hour: {curto: "5 horas", longo: "Janela de 5 horas"}, seven_day: {curto: "Semana", longo: "Janela semanal"}};

function quandoRenova(reset){
  const d = new Date(reset * 1000), dia = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const n = Math.round((dia(d) - dia(new Date())) / 864e5), hora = d.toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"});
  return (n === 0 ? "hoje" : n === 1 ? "amanhã" : d.toLocaleDateString("pt-BR", {day: "2-digit", month: "2-digit"})) + " " + hora;
}

const textoRenova = w => w.renovada ? "renovada" : w.reset ? "renova " + quandoRenova(w.reset) : "renovação ainda não informada";

function ladoUso(tema, janelas){
  const T = ROSQUINHAS[tema] || {c5: "var(--brilho)", cs: "var(--latao2)"};
  return ["five_hour", "seven_day"].map(n => { const j = janelas.find(x => x.nome === n), cor = j?.pct >= 90 ? "var(--rqCritico)" : j?.pct >= 75 ? "var(--rqAtencao)" : n === "five_hour" ? T.c5 : T.cs;
    return `<div class="rqUso"><span>${USO_JANELAS[n].curto}</span><b>${j ? Math.round(j.pct) + "%" : "sem dados"}</b><span class="barra"><i style="width:${Math.min(100, j?.pct || 0)}%;background:${cor}"></i></span>${j ? `<small>${textoRenova(j)}</small>` : ""}</div>`; }).join("");
}

MASCOTES.reator = {nome: "Ferrinho", voa: true, desenho: cor => { const v = cor || "#c4161c", o = "#f0bd45", l = 'stroke="#2a0507" stroke-width="1.3" stroke-linejoin="round"';
  const perna = (x, k) => `<g class="msPerna ${k}"><path class="msFogo" d="M${x - 3} 1Q${x} 17 ${x + 3} 1Z" fill="#8ff6ff"/><path class="msFogo" d="M${x - 1.5} 1Q${x} 9 ${x + 1.5} 1Z" fill="#fff"/>
    <path d="M${x - 3.6} -13h7.200l-.6 6h-6z" fill="${o}" ${l}/><path d="M${x - 4} -8h8l1.600 8h-10.400z" fill="${v}" ${l}/><path d="M${x - 3.6} .2h7.800" stroke="#8ff6ff" stroke-width="1.6"/></g>`;
  return `<g transform="scale(.86)">${perna(-5, "a")}${perna(5.5, "b")}
    <g class="msCorpo"><path d="M-13 -29H13L10 -18 8 -11H-8L-10 -18Z" fill="${v}" ${l}/><path d="M-9.500 -19L-4 -17 -5 -11.500H-8Z M9.500 -19L5 -17 6 -11.500H8Z" fill="${o}"/><path d="M-8 -12H8" stroke="${o}" stroke-width="2"/>
      <circle cx="1.500" cy="-22" r="4.300" fill="#0b2a38" stroke="${o}" stroke-width="1"/><circle class="msPeito" cx="1.500" cy="-22" r="2.900" fill="#d8fcff"/>
      <path d="M-12 -40C-13 -53 -5 -57 2 -57C10 -57 16 -52 15.500 -40L14.500 -33 9 -26.500H-5L-11 -32Z" fill="${v}" ${l}/>
      <path d="M-5 -49L0 -51.500 3 -47H8L10.500 -51.500 13.500 -48.500 14.300 -40 13 -33.500 8.500 -28H-.5L-5 -33 -6.500 -40Z" fill="${o}" stroke="#6b4512" stroke-width="1"/>
      <path d="M-4 -34L-1 -31.500H10L12.500 -34M1 -29.500H8.500" fill="none" stroke="#6b4512" stroke-width="1"/>
      <g class="msAbertos"><path d="M-4.500 -42L3 -40V-37.300L-3.500 -38.500Z M13.500 -42L7 -40V-37.300L13 -38.500Z" fill="#e9feff" stroke="#1a5a70" stroke-width=".8"/></g><path class="msFechados" d="M-4 -39.500L3 -38.500M7 -38.500L13 -39.500" stroke="#5a3a10" stroke-width="1.500"/>
      <circle cx="-10.500" cy="-40" r="3.200" fill="${o}" stroke="#2a0507"/><circle cx="-10.500" cy="-40" r="1.200" fill="#6d080d"/><path d="M1 -57L2.500 -51.500 5 -57" fill="#00000030"/>
      <circle cx="13" cy="-26" r="4.200" fill="${v}" ${l}/><path d="M11 -23L15 -22 14.500 -13H11.500Z" fill="${o}" ${l}/></g>
    <g class="msBraco"><path d="M-16 -25L-11.500 -24 -12 -17H-16.500Z" fill="${o}" ${l}/><path d="M-17.500 -18H-11L-11.500 -9H-17Z" fill="${v}" ${l}/><circle class="msPalma" cx="-14.300" cy="-8" r="2.600" fill="#bff9ff" stroke="#2a0507"/><circle cx="-13.500" cy="-26" r="4.200" fill="${v}" ${l}/></g></g>`; }};

// degradês usados pela rosquinha (latão)
document.addEventListener('DOMContentLoaded', () => document.body.insertAdjacentHTML('afterbegin', "<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\"><defs>\n    <radialGradient id=\"gOrbe\" cx=\"38%\" cy=\"32%\" r=\"70%\"><stop offset=\"0\" style=\"stop-color:var(--orbe1)\"/><stop offset=\".35\" style=\"stop-color:var(--orbe2)\"/><stop offset=\".75\" style=\"stop-color:var(--orbe3)\"/><stop offset=\"1\" style=\"stop-color:var(--orbe4)\"/></radialGradient>\n    <radialGradient id=\"gDisco\" cx=\"50%\" cy=\"50%\" r=\"50%\"><stop offset=\".55\" style=\"stop-color:var(--disco1)\"/><stop offset=\".97\" style=\"stop-color:var(--disco2)\"/><stop offset=\"1\" stop-color=\"#000\"/></radialGradient>\n    <linearGradient id=\"gLatao\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--latao1)\"/><stop offset=\".3\" style=\"stop-color:var(--latao2)\"/><stop offset=\".55\" style=\"stop-color:var(--latao4)\"/><stop offset=\".8\" style=\"stop-color:var(--latao2)\"/><stop offset=\"1\" style=\"stop-color:var(--latao4)\"/></linearGradient>\n  </defs></svg>"));
