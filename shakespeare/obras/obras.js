(function () {
  "use strict";

  const indice = window.SHAKESPEARE_INDICE;
  if (!indice || !Array.isArray(indice.generos)) return;

  const root = document.documentElement;
  const btnTema = document.getElementById("btn-tema-visual");
  const navGeneros = document.getElementById("generos-nav");
  const inputBusca = document.getElementById("busca-obra");
  const checkGlobal = document.getElementById("busca-global");
  const statusIndice = document.getElementById("status-indice");
  const listaObras = document.getElementById("lista-obras");
  const avisoCaderno = document.getElementById("aviso-caderno");
  const seletorSecao = document.getElementById("seletor-secao");
  const obraCaixa = document.getElementById("obra-caixa");
  const obraSelo = document.getElementById("obra-selo");
  const obraGenero = document.getElementById("obra-genero");
  const obraTitulo = document.getElementById("obra-titulo");
  const secaoTitulo = document.getElementById("secao-titulo");
  const obraCorpo = document.getElementById("obra-corpo");
  const btnAnterior = document.getElementById("btn-anterior");
  const btnProximo = document.getElementById("btn-proximo");
  const contadorSecao = document.getElementById("contador-secao");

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

  // Cache e carregador sob demanda (compatível com HTTPS e file:// via <script>)
  const cacheObras = new Map();
  const pendentes = new Map();

  window.__SHAKESPEARE_LOAD = function (id, payload) {
    cacheObras.set(id, payload);
    const resolvers = pendentes.get(id);
    if (resolvers) {
      pendentes.delete(id);
      resolvers.forEach(fn => fn(payload));
    }
  };

  function carregarObra(meta) {
    if (cacheObras.has(meta.id)) {
      return Promise.resolve(cacheObras.get(meta.id));
    }
    return new Promise((resolve, reject) => {
      if (pendentes.has(meta.id)) {
        pendentes.get(meta.id).push(resolve);
        return;
      }
      pendentes.set(meta.id, [resolve]);
      const sc = document.createElement("script");
      sc.src = meta.arquivo;
      sc.async = true;
      sc.onerror = () => {
        pendentes.delete(meta.id);
        reject(new Error(`Não foi possível carregar ${meta.titulo}.`));
      };
      document.head.appendChild(sc);
    });
  }

  // Mapas de acesso rápido
  const mapaObras = new Map();
  const todasObras = [];
  for (const g of indice.generos) {
    for (const o of g.obras) {
      const entrada = {
        ...o,
        generoNome: g.nome,
        chaveBusca: normalizar(`${o.titulo} ${o.tituloOriginal} ${o.subtitulo} ${g.nome}`)
      };
      mapaObras.set(o.id, entrada);
      todasObras.push(entrada);
    }
  }

  let generoAtualId = indice.generos[0].id;
  let obraAtualId = indice.generos[0].obras[0].id;
  let obraAtualDados = null;
  let secaoAtualIdx = 0;
  let timerStatus = null;
  let requisicaoSeq = 0;

  function formatarContagemSecoes(meta) {
    if (meta.id === "chap01") return `${meta.qtdSecoes} sonetos`;
    if (meta.genero === "poesia") {
      return meta.qtdSecoes === 1 ? "poema integral" : `${meta.qtdSecoes} partes`;
    }
    return `${meta.qtdSecoes} seções`;
  }

  function renderizarGeneros() {
    navGeneros.innerHTML = "";
    for (const g of indice.generos) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "genero-btn";
      btn.dataset.genero = g.id;
      btn.setAttribute("aria-pressed", String(g.id === generoAtualId));

      const spanNome = document.createElement("span");
      spanNome.textContent = g.nome;
      const spanQtd = document.createElement("span");
      spanQtd.className = "genero-qtd";
      spanQtd.textContent = `(${g.obras.length})`;

      btn.append(spanNome, spanQtd);
      btn.addEventListener("click", () => {
        generoAtualId = g.id;
        checkGlobal.checked = false;
        renderizarGeneros();
        atualizarLista(true);
        const primeira = g.obras[0];
        if (primeira) {
          abrirObra(primeira.id, 0, false);
        }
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
      ? todasObras
      : todasObras.filter(o => o.genero === generoAtualId);

    const filtradas = termo
      ? base.filter(o => o.chaveBusca.includes(termo))
      : base;

    const textoStatus = termo
      ? `${filtradas.length} ${filtradas.length === 1 ? "obra encontrada" : "obras encontradas"}`
      : `${filtradas.length} ${filtradas.length === 1 ? "obra" : "obras"}`;

    if (imediato) {
      clearTimeout(timerStatus);
      statusIndice.textContent = textoStatus;
    } else {
      atualizarStatusDebounced(textoStatus);
    }

    listaObras.innerHTML = "";
    if (filtradas.length === 0) {
      const li = document.createElement("li");
      li.className = "lista-vazia";
      li.textContent = "Nenhuma obra encontrada para esta busca.";
      listaObras.appendChild(li);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of filtradas) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "obra-item-btn";
      btn.dataset.id = item.id;
      if (item.id === obraAtualId) {
        btn.setAttribute("aria-current", "true");
      }

      const topo = document.createElement("span");
      topo.className = "item-topo";

      const tit = document.createElement("span");
      tit.className = "item-titulo";
      tit.lang = "en";
      tit.textContent = item.titulo;
      topo.appendChild(tit);

      const meta = document.createElement("span");
      meta.className = "item-meta";
      meta.textContent = global
        ? `${item.generoNome} · ${formatarContagemSecoes(item)}`
        : `${item.subtitulo} · ${formatarContagemSecoes(item)}`;

      btn.append(topo, meta);
      btn.addEventListener("click", () => {
        abrirObra(item.id, 0, true);
      });
      li.appendChild(btn);
      frag.appendChild(li);
    }
    listaObras.appendChild(frag);
  }

  function atualizarHash(obraId, secaoId) {
    const alvo = secaoId ? `#${obraId}/${secaoId}` : `#${obraId}`;
    if (window.location.hash !== alvo) {
      history.replaceState(null, "", alvo);
    }
  }

  function renderizarSecao(rolar) {
    if (!obraAtualDados) return;
    const secoes = obraAtualDados.secoes;
    const idx = Math.max(0, Math.min(secaoAtualIdx, secoes.length - 1));
    secaoAtualIdx = idx;
    const secao = secoes[idx];
    const meta = mapaObras.get(obraAtualDados.id);

    seletorSecao.value = String(idx);
    obraSelo.textContent = `${obraAtualDados.titulo} · ${idx + 1}/${secoes.length}`;
    obraGenero.textContent = `${meta ? meta.generoNome : ""} · ${obraAtualDados.subtitulo}`;
    obraTitulo.textContent = obraAtualDados.titulo;
    secaoTitulo.textContent = secao.titulo !== obraAtualDados.titulo ? secao.titulo : "";
    obraCorpo.innerHTML = secao.html;

    avisoCaderno.hidden = !obraAtualDados.cadernoUrl;

    btnAnterior.disabled = idx === 0;
    btnProximo.disabled = idx >= secoes.length - 1;
    contadorSecao.textContent = `${idx + 1} de ${secoes.length}`;

    document.title = `${obraAtualDados.titulo} (${secao.titulo}) · Shakespeare · Recte Legere`;
    atualizarHash(obraAtualDados.id, secao.id);

    if (rolar) {
      const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      obraCaixa.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
    }
  }

  async function abrirObra(id, secaoRef, rolar) {
    const meta = mapaObras.get(id);
    if (!meta) return;

    obraAtualId = meta.id;
    if (meta.genero !== generoAtualId && !checkGlobal.checked) {
      generoAtualId = meta.genero;
      renderizarGeneros();
      atualizarLista(true);
    } else {
      const botoes = listaObras.querySelectorAll(".obra-item-btn");
      botoes.forEach(b => {
        if (b.dataset.id === obraAtualId) {
          b.setAttribute("aria-current", "true");
          b.scrollIntoView({ block: "nearest" });
        } else {
          b.removeAttribute("aria-current");
        }
      });
    }

    const seq = ++requisicaoSeq;
    obraSelo.textContent = meta.titulo;
    obraGenero.textContent = `${meta.generoNome} · ${meta.subtitulo}`;
    obraTitulo.textContent = meta.titulo;
    secaoTitulo.textContent = "";
    obraCorpo.innerHTML = '<p class="carregando-msg">Carregando texto…</p>';
    seletorSecao.disabled = true;
    btnAnterior.disabled = true;
    btnProximo.disabled = true;

    try {
      const dados = await carregarObra(meta);
      if (seq !== requisicaoSeq) return;

      obraAtualDados = dados;
      seletorSecao.innerHTML = "";
      dados.secoes.forEach((s, i) => {
        const opt = document.createElement("option");
        opt.value = String(i);
        opt.textContent = s.rotulo;
        seletorSecao.appendChild(opt);
      });
      seletorSecao.disabled = dados.secoes.length <= 1;

      if (typeof secaoRef === "string" && secaoRef) {
        const found = dados.secoes.findIndex(s => s.id === secaoRef);
        secaoAtualIdx = found >= 0 ? found : 0;
      } else {
        secaoAtualIdx = typeof secaoRef === "number" ? secaoRef : 0;
      }

      renderizarSecao(rolar);
    } catch (err) {
      if (seq !== requisicaoSeq) return;
      obraCorpo.innerHTML = `<p class="carregando-msg">${err.message}</p>`;
    }
  }

  seletorSecao.addEventListener("change", () => {
    secaoAtualIdx = Number(seletorSecao.value) || 0;
    renderizarSecao(true);
  });

  btnAnterior.addEventListener("click", () => {
    if (secaoAtualIdx > 0) {
      secaoAtualIdx -= 1;
      renderizarSecao(true);
    }
  });

  btnProximo.addEventListener("click", () => {
    if (obraAtualDados && secaoAtualIdx < obraAtualDados.secoes.length - 1) {
      secaoAtualIdx += 1;
      renderizarSecao(true);
    }
  });

  inputBusca.addEventListener("input", () => atualizarLista(false));
  checkGlobal.addEventListener("change", () => atualizarLista(true));

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowLeft" && secaoAtualIdx > 0) {
      e.preventDefault();
      secaoAtualIdx -= 1;
      renderizarSecao(true);
    } else if (e.key === "ArrowRight" && obraAtualDados && secaoAtualIdx < obraAtualDados.secoes.length - 1) {
      e.preventDefault();
      secaoAtualIdx += 1;
      renderizarSecao(true);
    }
  });

  function resolverHash() {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return { id: obraAtualId, secao: 0 };
    const [parteObra, parteSecao] = hash.split("/");
    if (mapaObras.has(parteObra)) {
      return { id: parteObra, secao: parteSecao || 0 };
    }
    const gen = indice.generos.find(g => g.id === parteObra);
    if (gen && gen.obras[0]) {
      return { id: gen.obras[0].id, secao: 0 };
    }
    return { id: obraAtualId, secao: 0 };
  }

  window.addEventListener("hashchange", () => {
    const alvo = resolverHash();
    if (alvo.id !== obraAtualId) {
      abrirObra(alvo.id, alvo.secao, false);
    } else if (obraAtualDados && typeof alvo.secao === "string") {
      const idx = obraAtualDados.secoes.findIndex(s => s.id === alvo.secao);
      if (idx >= 0 && idx !== secaoAtualIdx) {
        secaoAtualIdx = idx;
        renderizarSecao(false);
      }
    }
  });

  const inicial = resolverHash();
  const metaInicial = mapaObras.get(inicial.id);
  if (metaInicial) {
    generoAtualId = metaInicial.genero;
    obraAtualId = metaInicial.id;
  }

  renderizarGeneros();
  atualizarLista(true);
  abrirObra(obraAtualId, inicial.secao, false);
})();
