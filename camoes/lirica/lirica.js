(function () {
  "use strict";

  const dados = window.LIRICA_CAMOES;
  if (!dados || !Array.isArray(dados.generos)) return;

  const root = document.documentElement;
  const btnTema = document.getElementById("btn-tema-visual");
  const navGeneros = document.getElementById("generos-nav");
  const inputBusca = document.getElementById("busca-poema");
  const checkGlobal = document.getElementById("busca-global");
  const statusIndice = document.getElementById("status-indice");
  const listaPoemas = document.getElementById("lista-poemas");
  const poemaCaixa = document.getElementById("poema-caixa");
  const poemaSelo = document.getElementById("poema-selo");
  const poemaGenero = document.getElementById("poema-genero");
  const poemaTitulo = document.getElementById("poema-titulo");
  const poemaCorpo = document.getElementById("poema-corpo");
  const btnAnterior = document.getElementById("btn-anterior");
  const btnProximo = document.getElementById("btn-proximo");
  const contadorPoema = document.getElementById("contador-poema");

  const ICONE_LUA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const ICONE_SOL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';

  function atualizarBotaoTema() {
    const escuro = root.dataset.theme === "gabinete";
    btnTema.innerHTML = escuro ? ICONE_SOL : ICONE_LUA;
    btnTema.setAttribute("aria-pressed", String(escuro));
    btnTema.setAttribute("aria-label", escuro ? "Mudar para Pergaminho" : "Mudar para Gabinete Noturno");
    btnTema.title = escuro ? "Pergaminho" : "Gabinete Noturno";
  }

  btnTema.addEventListener("click", () => {
    const proximo = root.dataset.theme === "gabinete" ? "pergaminho" : "gabinete";
    root.dataset.theme = proximo;
    try { localStorage.setItem("lusiadas-tema", proximo); } catch (e) {}
    atualizarBotaoTema();
  });
  atualizarBotaoTema();

  function normalizar(texto) {
    return (texto || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  // Índice plano para busca rápida e navegação por ID
  const mapaPorId = new Map();
  const todosPoemas = [];
  for (const g of dados.generos) {
    g.itens.forEach((item, pos) => {
      const entrada = {
        ...item,
        generoId: g.id,
        generoNome: g.nome,
        generoSubtitulo: g.subtitulo,
        indiceNoGenero: pos,
        chaveBusca: normalizar(`${g.nome} ${item.numero} ${item.titulo} ${item.incipit}`)
      };
      mapaPorId.set(item.id, entrada);
      todosPoemas.push(entrada);
    });
  }

  let generoAtualId = dados.generos[0].id;
  let poemaAtualId = dados.generos[0].itens[0].id;
  let listaFiltrada = [];
  let timerStatus = null;

  function renderizarGeneros() {
    navGeneros.innerHTML = "";
    for (const g of dados.generos) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "genero-btn";
      btn.dataset.genero = g.id;
      btn.setAttribute("aria-pressed", String(g.id === generoAtualId));

      const spanNome = document.createElement("span");
      spanNome.textContent = g.nome;
      const spanQtd = document.createElement("span");
      spanQtd.className = "genero-qtd";
      spanQtd.textContent = `(${g.itens.length})`;

      btn.append(spanNome, spanQtd);
      btn.addEventListener("click", () => {
        generoAtualId = g.id;
        checkGlobal.checked = false;
        const primeiro = g.itens[0];
        if (primeiro) {
          poemaAtualId = primeiro.id;
          atualizarHash(poemaAtualId);
        }
        renderizarGeneros();
        atualizarLista(true);
        renderizarPoema(false);
      });
      navGeneros.appendChild(btn);
    }
  }

  function atualizarStatusDebounced(texto) {
    clearTimeout(timerStatus);
    timerStatus = setTimeout(() => {
      statusIndice.textContent = texto;
    }, 180);
  }

  function atualizarLista(imediato = false) {
    const termo = normalizar(inputBusca.value.trim());
    const global = checkGlobal.checked;
    const base = global
      ? todosPoemas
      : todosPoemas.filter(p => p.generoId === generoAtualId);

    listaFiltrada = termo
      ? base.filter(p => p.chaveBusca.includes(termo))
      : base;

    const textoStatus = termo
      ? `${listaFiltrada.length} ${listaFiltrada.length === 1 ? "composição encontrada" : "composições encontradas"}`
      : `${listaFiltrada.length} ${listaFiltrada.length === 1 ? "composição" : "composições"}`;

    if (imediato) {
      clearTimeout(timerStatus);
      statusIndice.textContent = textoStatus;
    } else {
      atualizarStatusDebounced(textoStatus);
    }

    listaPoemas.innerHTML = "";
    if (listaFiltrada.length === 0) {
      const li = document.createElement("li");
      li.className = "lista-vazia";
      li.textContent = "Nenhuma composição encontrada para esta busca.";
      listaPoemas.appendChild(li);
      atualizarBotoesNavegacao();
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of listaFiltrada) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "poema-item-btn";
      btn.dataset.id = item.id;
      if (item.id === poemaAtualId) {
        btn.setAttribute("aria-current", "true");
      }

      const topo = document.createElement("span");
      topo.className = "item-topo";

      const tit = document.createElement("span");
      tit.className = "item-titulo";
      tit.textContent = item.titulo;

      topo.appendChild(tit);
      if (global) {
        const gen = document.createElement("span");
        gen.className = "item-genero";
        gen.textContent = item.generoNome;
        topo.appendChild(gen);
      }

      const inc = document.createElement("span");
      inc.className = "item-incipit";
      inc.textContent = item.incipit;

      btn.append(topo, inc);
      btn.addEventListener("click", () => {
        selecionarPoema(item.id, true);
      });
      li.appendChild(btn);
      frag.appendChild(li);
    }
    listaPoemas.appendChild(frag);
    atualizarBotoesNavegacao();
  }

  function atualizarBotoesNavegacao() {
    const idx = listaFiltrada.findIndex(p => p.id === poemaAtualId);
    if (idx === -1) {
      btnAnterior.disabled = true;
      btnProximo.disabled = true;
      contadorPoema.textContent = "";
      return;
    }
    btnAnterior.disabled = idx === 0;
    btnProximo.disabled = idx >= listaFiltrada.length - 1;
    contadorPoema.textContent = `${idx + 1} de ${listaFiltrada.length}`;
  }

  function renderizarPoema(rolarParaCaixa) {
    const poema = mapaPorId.get(poemaAtualId);
    if (!poema) return;

    poemaSelo.textContent = `${poema.generoNome} · ${poema.numero}`;
    poemaGenero.textContent = `${poema.generoNome} · ${poema.generoSubtitulo}`;
    if (poema.tituloHtml) {
      poemaTitulo.innerHTML = poema.tituloHtml;
    } else {
      poemaTitulo.textContent = poema.titulo;
    }

    document.title = `${poema.titulo} · Lírica Camoniana · Recte Legere`;

    poemaCorpo.innerHTML = "";
    let primeiraEstrofeMarcada = false;

    for (const bloco of poema.blocos) {
      if (bloco.tipo === "subtitulo") {
        const h3 = document.createElement("h3");
        h3.className = "bloco-subtitulo";
        h3.innerHTML = bloco.html;
        poemaCorpo.appendChild(h3);
      } else if (bloco.tipo === "rubrica") {
        const p = document.createElement("p");
        p.className = "bloco-rubrica";
        p.innerHTML = bloco.html;
        poemaCorpo.appendChild(p);
      } else if (bloco.tipo === "nota") {
        const p = document.createElement("p");
        p.className = "bloco-nota";
        p.innerHTML = bloco.html;
        poemaCorpo.appendChild(p);
      } else if (bloco.tipo === "estrofe") {
        const p = document.createElement("p");
        p.className = "estrofe-bloco";
        if (!primeiraEstrofeMarcada) {
          p.classList.add("estrofe-primeira");
          primeiraEstrofeMarcada = true;
        }
        for (const linha of bloco.linhas) {
          const span = document.createElement("span");
          span.className = linha.recuo ? "verso verso-recuo" : "verso";
          span.innerHTML = linha.html;
          p.appendChild(span);
        }
        poemaCorpo.appendChild(p);
      }
    }

    // Marcar item ativo na lista
    const botoes = listaPoemas.querySelectorAll(".poema-item-btn");
    botoes.forEach(b => {
      if (b.dataset.id === poemaAtualId) {
        b.setAttribute("aria-current", "true");
        b.scrollIntoView({ block: "nearest" });
      } else {
        b.removeAttribute("aria-current");
      }
    });

    atualizarBotoesNavegacao();

    if (rolarParaCaixa) {
      const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      poemaCaixa.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
    }
  }

  function atualizarHash(id) {
    if (window.location.hash !== `#${id}`) {
      history.replaceState(null, "", `#${id}`);
    }
  }

  function selecionarPoema(id, rolar) {
    const entrada = mapaPorId.get(id);
    if (!entrada) return;
    poemaAtualId = entrada.id;
    if (entrada.generoId !== generoAtualId && !checkGlobal.checked) {
      generoAtualId = entrada.generoId;
      renderizarGeneros();
      atualizarLista(true);
    }
    atualizarHash(poemaAtualId);
    renderizarPoema(rolar);
  }

  function irRelativo(delta) {
    const idx = listaFiltrada.findIndex(p => p.id === poemaAtualId);
    if (idx === -1) return;
    const alvo = listaFiltrada[idx + delta];
    if (alvo) selecionarPoema(alvo.id, true);
  }

  btnAnterior.addEventListener("click", () => irRelativo(-1));
  btnProximo.addEventListener("click", () => irRelativo(1));

  inputBusca.addEventListener("input", () => atualizarLista(false));
  checkGlobal.addEventListener("change", () => atualizarLista(true));

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      irRelativo(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      irRelativo(1);
    }
  });

  function aplicarHashInicial() {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash && mapaPorId.has(hash)) {
      const entrada = mapaPorId.get(hash);
      generoAtualId = entrada.generoId;
      poemaAtualId = entrada.id;
    } else if (hash && dados.generos.some(g => g.id === hash)) {
      const g = dados.generos.find(x => x.id === hash);
      generoAtualId = g.id;
      poemaAtualId = g.itens[0].id;
    }
  }

  window.addEventListener("hashchange", () => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash && mapaPorId.has(hash)) {
      selecionarPoema(hash, false);
    }
  });

  aplicarHashInicial();
  renderizarGeneros();
  atualizarLista(true);
  renderizarPoema(false);
})();
