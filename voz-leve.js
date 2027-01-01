/* Voz leve do Maestro: transcreve a fala neste aparelho, sem placa de vídeo, com o TinyASR (Telegram, licença GPL-3.0,
   https://github.com/dkaraush/tinyasr). Usado pelo painel do PC (web/index.html) e pelo Maestro de bolso.

   Nada do TinyASR vai junto com o Maestro: este arquivo é código nosso e só guarda os endereços oficiais, com a revisão
   fixa (commit) e o sha256 de cada arquivo. Os arquivos só são baixados quando a pessoa pede, são conferidos antes de
   qualquer uso, ficam guardados no aparelho (Cache API, cache próprio) e o motor roda num Worker separado, que só conversa
   por mensagens. Um núcleo: não precisa de COOP/COEP.

   API (tudo em window.VozLeve):
     suportado()              -> {ok, motivo, relaxed}
     situacao()               -> Promise<{suportado, motivo, baixado, baixando, pct, texto, carregado, erro, mb}>
     baixar(aoProgresso?)     -> Promise; baixa, confere e guarda (só uma vez por vez). Erros: ErroVozLeve com .codigo
     cancelar()               -> interrompe o download
     remover()                -> apaga o que foi guardado e libera a memória
     carregar()               -> Promise; confere o que está guardado e liga o motor
     transcrever(pcm, "pt")   -> Promise<string>; pcm = Float32Array mono 16 kHz em [-1, 1]
     liberar()                -> desliga o motor (some da memória); acontece sozinho 2 min depois do último uso
     aoMudar(fn)              -> avisa a cada mudança de estado (download, carga, remoção)                        */
(() => {
  "use strict";
  const COMMIT = "39021c5372df3d311c9968583c60331e03ab097b";                       // github.com/dkaraush/tinyasr
  const REVISAO = "7a22af6ecb5b28aab96afb92be6b528b079a4d7d";                      // huggingface.co/TelegramMessenger/TinyASR
  const GH = `https://raw.githubusercontent.com/dkaraush/tinyasr/${COMMIT}/web/`;
  const HF = `https://huggingface.co/TelegramMessenger/TinyASR/resolve/${REVISAO}/models/`;
  const ARQUIVOS = {
    motorRelaxed: {url: GH + "tinyasr-relaxed.wasm", sha256: "02f5b68c069a71596817992adfdfeb1657e979b39fdb9463c48ecbef7acf1e1d", bytes: 881201},
    motorComum: {url: GH + "tinyasr.wasm", sha256: "feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7", bytes: 885977},
    vad: {url: HF + "silero_vad.onnx.gz", sha256: "4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13", bytes: 1936861},
    modelo: {url: HF + "en-es-it-pt.tzf.gz", sha256: "7f2dcfcf16abd076769291aff538afa48ae08697c1ec69b90c7b9896f28b2e20", bytes: 32201841},
  };
  const CACHE = "maestro-voz-leve-v1";            // o service worker do bolso não pode apagar este cache
  const OCIOSO_MS = 120000;                       // sem uso por 2 min: libera a memória
  const MB = 35;                                  // o que a tela diz ("cerca de 35 MB")
  // módulos mínimos que o navegador precisa entender (SIMD128; e SIMD "relaxed", que deixa o motor ~1,5x mais rápido)
  const SIMD = [0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11];
  const RELAXED = [0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 15, 1, 13, 0, 65, 1, 253, 15, 65, 2, 253, 15, 253, 128, 2, 11];

  class ErroVozLeve extends Error {
    constructor(codigo, mensagem) { super(mensagem); this.name = "ErroVozLeve"; this.codigo = codigo; }
  }

  // ---------------------------------------------------------------- o que o aparelho aguenta
  function suportado() {
    const falta = [];
    if (typeof WebAssembly !== "object" || !WebAssembly.validate(new Uint8Array(SIMD))) falta.push("este navegador é antigo demais (sem WebAssembly SIMD)");
    if (typeof Worker !== "function") falta.push("o navegador não tem Web Workers");
    if (typeof caches !== "object" || !globalThis.crypto?.subtle) falta.push("o navegador só libera isso em páginas seguras (https)");
    if (typeof DecompressionStream !== "function") falta.push("o navegador não descompacta arquivos .gz");
    const relaxed = !falta.length && WebAssembly.validate(new Uint8Array(RELAXED));
    return {ok: !falta.length, motivo: falta.length ? "Não dá para usar a voz leve aqui: " + falta[0] + "." : "", relaxed};
  }
  const nomesDoMotor = () => suportado().relaxed ? "motorRelaxed" : "motorComum";
  const necessarios = () => [nomesDoMotor(), "vad", "modelo"];
  const chave = nome => `/__voz-leve__/${nome}`;

  // ---------------------------------------------------------------- estado e avisos
  const estado = {baixando: false, pct: 0, texto: "", erro: "", carregado: false};
  const ouvintes = new Set();
  const aoMudar = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn); };
  const mudou = () => ouvintes.forEach(f => { try { f(); } catch (e) { console.warn("voz leve:", e); } });

  async function baixado() {
    try {
      if (!(await caches.has(CACHE))) return false;
      const c = await caches.open(CACHE);
      return (await Promise.all(necessarios().map(n => c.match(chave(n))))).every(Boolean);
    } catch { return false; }
  }
  async function situacao() {
    const s = suportado();
    return {suportado: s.ok, motivo: s.motivo, baixado: s.ok && await baixado(), baixando: estado.baixando, pct: estado.pct,
      texto: estado.texto, carregado: estado.carregado, erro: estado.erro, mb: MB};
  }

  // ---------------------------------------------------------------- download com conferência
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  let cancelaDownload = null;

  async function baixarUm(nome, sinal, tamanhoTotal, jaVindo, aviso) {
    const f = ARQUIVOS[nome];
    let r;
    try { r = await fetch(f.url, {signal: sinal, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store"}); }
    catch (e) {
      if (sinal.aborted) throw new ErroVozLeve("cancelado", "Download cancelado.");
      if (navigator.onLine === false) throw new ErroVozLeve("sem_internet", "Sem internet. Conecte-se (de preferência no Wi-Fi) e tente de novo.");
      throw new ErroVozLeve("rede", `Não consegui baixar de ${new URL(f.url).host}. Veja a internet e tente de novo; se continuar, essa fonte pode estar bloqueando este acesso.`);
    }
    if (!r.ok) throw new ErroVozLeve("rede", `O servidor ${new URL(f.url).host} respondeu com erro ${r.status}. Tente de novo mais tarde.`);
    const partes = []; let lido = 0;
    try {
      const leitor = r.body.getReader();
      for (;;) {
        const {done, value} = await leitor.read();
        if (done) break;
        partes.push(value); lido += value.length;
        if (lido > f.bytes + 4096) { leitor.cancel().catch(() => {}); throw new ErroVozLeve("sha", "O arquivo veio maior que o esperado. Nada foi guardado."); }
        aviso(jaVindo + lido, tamanhoTotal);
      }
    } catch (e) {
      if (e instanceof ErroVozLeve) throw e;
      if (sinal.aborted) throw new ErroVozLeve("cancelado", "Download cancelado.");
      throw new ErroVozLeve(navigator.onLine === false ? "sem_internet" : "rede", navigator.onLine === false
        ? "A internet caiu no meio do download. Conecte-se e tente de novo." : "O download foi interrompido. Tente de novo.");
    }
    const bytes = new Uint8Array(lido); let p = 0;
    for (const parte of partes) { bytes.set(parte, p); p += parte.length; }
    if (lido !== f.bytes || hex(await crypto.subtle.digest("SHA-256", bytes)) !== f.sha256)
      throw new ErroVozLeve("sha", "O arquivo baixado não confere com o esperado (sha256 diferente). Por segurança, nada foi guardado.");
    return bytes;
  }

  async function baixar(aoProgresso) {
    const s = suportado();
    if (!s.ok) throw new ErroVozLeve("nao_suportado", s.motivo);
    if (estado.baixando) throw new ErroVozLeve("ocupado", "O download já está em andamento.");
    const ctl = cancelaDownload = new AbortController();
    const nomes = necessarios(), total = nomes.reduce((t, n) => t + ARQUIVOS[n].bytes, 0);
    Object.assign(estado, {baixando: true, pct: 0, texto: "Preparando o download", erro: ""}); mudou();
    const aviso = (feito, tot) => {
      estado.pct = Math.min(99, Math.floor(100 * feito / tot));
      estado.texto = `Baixando a voz leve: ${(feito / 1e6).toFixed(1)} de ${(tot / 1e6).toFixed(1)} MB`;
      try { aoProgresso?.({pct: estado.pct, texto: estado.texto, recebido: feito, total: tot}); } catch {}
      mudou();
    };
    try {
      const prontos = {}; let vindo = 0;
      for (const n of nomes) { prontos[n] = await baixarUm(n, ctl.signal, total, vindo, aviso); vindo += ARQUIVOS[n].bytes; }
      estado.texto = "Guardando no aparelho";
      await caches.delete(CACHE);
      const c = await caches.open(CACHE);
      for (const n of nomes) await c.put(chave(n), new Response(prontos[n], {headers: {"content-type": "application/octet-stream", "x-sha256": ARQUIVOS[n].sha256}}));
      Object.assign(estado, {baixando: false, pct: 100, texto: "", erro: ""});
    } catch (e) {
      await caches.delete(CACHE).catch(() => {});
      const erro = e instanceof ErroVozLeve ? e : new ErroVozLeve(e?.name === "QuotaExceededError" ? "espaco" : "rede",
        e?.name === "QuotaExceededError" ? "Não há espaço no aparelho para guardar a voz leve (35 MB). Libere espaço e tente de novo." : "Não consegui guardar a voz leve: " + (e?.message || e));
      Object.assign(estado, {baixando: false, pct: 0, texto: "", erro: erro.codigo === "cancelado" ? "" : erro.message});
      mudou(); throw erro;
    } finally { cancelaDownload = null; }
    mudou();
  }
  const cancelar = () => cancelaDownload?.abort();

  // ---------------------------------------------------------------- o motor, num Worker separado (só mensagens)
  // Este código roda dentro do Worker (função convertida em texto): sem acesso à página, só ao que recebe.
  function trabalhador() {
    let x = null, modelo = 0;
    const bytes = () => new Uint8Array(x.memory.buffer);
    const copiar = u8 => { const p = x.tinyasr_alloc(u8.length); bytes().set(u8, p); return p; };
    const lerTexto = p => { if (!p) return ""; const m = bytes(); let f = p; while (m[f]) f++; return new TextDecoder().decode(m.subarray(p, f)); };
    const descompactar = async buf => new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const comZero = s => new TextEncoder().encode(s + "\0");
    onmessage = async ev => {
      const m = ev.data;
      try {
        if (m.t === "iniciar") {
          x = (await WebAssembly.instantiate(m.motor, {env: {now: () => performance.now() / 1000}})).instance.exports;
          const pesos = await descompactar(m.modelo), vad = await descompactar(m.vad);
          const a = copiar(pesos), v = copiar(vad), e = x.tinyasr_alloc(256);
          bytes()[e] = 0;
          modelo = x.tinyasr_load(a, pesos.length, v, vad.length, e, 256);
          const motivo = lerTexto(e);
          x.tinyasr_dealloc(a, pesos.length); x.tinyasr_dealloc(v, vad.length); x.tinyasr_dealloc(e, 256);
          if (!modelo) throw new Error(motivo || "o modelo não carregou");
          postMessage({t: "pronto"});
        } else if (m.t === "texto") {
          const lang = comZero(m.idioma), pl = copiar(lang), e = x.tinyasr_alloc(512);
          bytes()[e] = 0;
          const f = x.tinyasr_file_new(modelo, pl, 1, e, 512), motivo = lerTexto(e);
          x.tinyasr_dealloc(pl, lang.length); x.tinyasr_dealloc(e, 512);
          if (!f) throw new Error(motivo || "não consegui começar a transcrição");
          const palavras = [], colher = () => { for (let r; (r = x.tinyasr_file_next(f));) palavras.push(...JSON.parse(lerTexto(r))); };
          try {
            for (let i = 0; i < m.pcm.length; i += 80000) {
              const parte = m.pcm.subarray(i, Math.min(i + 80000, m.pcm.length)), p = x.tinyasr_alloc(parte.length * 4);
              new Float32Array(x.memory.buffer, p, parte.length).set(parte);
              x.tinyasr_file_push(f, p, parte.length); x.tinyasr_dealloc(p, parte.length * 4);
              colher();
            }
            x.tinyasr_file_finish(f); colher();
          } finally { x.tinyasr_file_free(f); }
          postMessage({t: "texto", id: m.id, texto: palavras.map((w, i) => (i && !w.join ? " " : "") + w.text).join("")});
        }
      } catch (err) { postMessage({t: "erro", id: m.id, erro: String(err && err.message || err)}); }
    };
  }

  let trab = null, urlTrab = null, ligando = null, pedidos = new Map(), seq = 0, ocupados = 0, relogio = 0;

  function desligar(motivo) {
    clearTimeout(relogio);
    if (trab) { trab.terminate(); trab = null; }
    if (urlTrab) { URL.revokeObjectURL(urlTrab); urlTrab = null; }
    ligando = null; estado.carregado = false;
    for (const [, p] of pedidos) p.rejeitar(new ErroVozLeve("motor", motivo || "A voz leve foi desligada."));
    pedidos.clear(); mudou();
  }
  const liberar = () => { if (!ocupados) desligar(); };
  const agendarLiberar = () => { clearTimeout(relogio); if (!ocupados) relogio = setTimeout(liberar, OCIOSO_MS); };

  async function lerGuardados() {
    const c = await caches.open(CACHE), saida = {};
    for (const n of necessarios()) {
      const r = await c.match(chave(n));
      if (!r) throw new ErroVozLeve("nao_baixado", "A voz leve ainda não foi baixada.");
      const buf = await r.arrayBuffer();
      if (buf.byteLength !== ARQUIVOS[n].bytes || hex(await crypto.subtle.digest("SHA-256", buf)) !== ARQUIVOS[n].sha256) {
        await caches.delete(CACHE);
        throw new ErroVozLeve("sha", "Os arquivos guardados da voz leve estavam danificados e foram apagados. Baixe de novo.");
      }
      saida[n] = buf;
    }
    return saida;
  }

  function carregar() {
    if (trab && !ligando) return Promise.resolve();
    if (ligando) return ligando;
    const s = suportado();
    if (!s.ok) return Promise.reject(new ErroVozLeve("nao_suportado", s.motivo));
    return ligando = (async () => {
      const g = await lerGuardados();
      urlTrab = URL.createObjectURL(new Blob([`(${trabalhador.toString()})()`], {type: "text/javascript"}));
      const w = trab = new Worker(urlTrab);
      await new Promise((ok, falha) => {
        w.onmessage = e => {
          const d = e.data;
          if (d.t === "pronto") return ok();
          if (d.t === "erro" && d.id === undefined) return falha(new ErroVozLeve("motor", "O motor da voz leve não abriu: " + d.erro));
          const p = pedidos.get(d.id); if (!p) return;
          pedidos.delete(d.id);
          if (d.t === "texto") p.resolver(d.texto); else p.rejeitar(new ErroVozLeve("motor", "A transcrição falhou: " + d.erro));
        };
        w.onerror = e => { e.preventDefault?.(); falha(new ErroVozLeve("motor", "O motor da voz leve parou de funcionar (pouca memória?)")); desligar("O motor da voz leve parou de funcionar."); };
        const motor = g[nomesDoMotor()];
        w.postMessage({t: "iniciar", motor, vad: g.vad, modelo: g.modelo}, [motor, g.vad, g.modelo]);
      });
      estado.carregado = true; mudou(); agendarLiberar();
    })().catch(e => { desligar(); throw e; });
  }

  // termos em inglês que o motor, no modo português, escreve pelo som (vistos nos testes)
  const TERMOS = [[/\b(c)amit(?:o|e)?(s)?\b/gi, "$1ommit$2"], [/\b(p)ula? request(s)?\b/gi, "$1ull request$2"]];
  const corrigir = texto => TERMOS.reduce((t, [de, para]) => t.replace(de, para), texto);

  async function transcrever(pcm, idioma = "pt") {
    if (!(pcm instanceof Float32Array)) throw new TypeError("transcrever espera um Float32Array a 16 kHz");
    if (pcm.length < 4800) return "";          // menos de 0,3 s
    if (!/^[a-z]{2}$/.test(idioma)) throw new ErroVozLeve("idioma", "Idioma inválido: " + idioma);
    clearTimeout(relogio); ocupados++;
    try {
      await carregar();
      const id = ++seq, copia = pcm.slice(), limite = 30000 + (pcm.length / 16000) * 3000;
      return await new Promise((resolver, rejeitar) => {
        const prazo = setTimeout(() => { pedidos.delete(id); desligar("A transcrição demorou demais."); rejeitar(new ErroVozLeve("demora", "A transcrição demorou demais e foi interrompida. Tente um trecho menor.")); }, limite);
        pedidos.set(id, {resolver: t => { clearTimeout(prazo); resolver(corrigir(t)); }, rejeitar: e => { clearTimeout(prazo); rejeitar(e); }});
        trab.postMessage({t: "texto", id, pcm: copia, idioma}, [copia.buffer]);
      });
    } finally { ocupados--; agendarLiberar(); }
  }

  async function remover() {
    cancelar(); ocupados = 0; desligar();
    await caches.delete(CACHE);
    estado.erro = ""; mudou();
  }

  window.VozLeve = {suportado, situacao, baixar, cancelar, remover, carregar, transcrever, liberar: () => desligar(), aoMudar, ErroVozLeve,
    FONTE: {nome: "TinyASR", autor: "Telegram", licenca: "GPL-3.0", url: "https://github.com/dkaraush/tinyasr", mb: MB}};
})();
