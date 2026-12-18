/* MIKKE · mídia kit 2027 */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* aviso */
  var aviso = $(".aviso"), tAviso;
  function avisar(t) { aviso.textContent = t; aviso.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(function () { aviso.classList.remove("on"); }, 2400); }

  /* topo e menu */
  var topo = $(".topo"), menu = $(".menu"), mBtn = $(".topo-menu");
  function menuAbre(v) { menu.classList.toggle("aberto", v); mBtn.setAttribute("aria-expanded", v); }
  mBtn.addEventListener("click", function () { menuAbre(!menu.classList.contains("aberto")); });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { menuAbre(false); }); });

  /* copiar release */
  $$("[data-copiar]").forEach(function (b) {
    b.addEventListener("click", function () {
      /* no desktop copia a aba aberta; no celular, o curto inteiro */
      var alvo = matchMedia("(max-width: 900px)").matches ? "#rel-curto" : ".rel-painel.ativo";
      var t = $$(alvo + " p").map(function (p) { return p.textContent.replace(/\s+/g, " ").trim(); }).join("\n\n");
      var ok = function () { avisar("Release copiado"); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, function () { prompt("Copie o release:", t); });
      else prompt("Copie o release:", t);
    });
  });

  /* títulos na largura toda (Foliohub) */
  function encaixar() {
    $$("[data-encaixe]").forEach(function (h) {
      h.style.fontSize = "100px";
      var w = h.parentElement.clientWidth - parseFloat(getComputedStyle(h.parentElement).paddingLeft) - parseFloat(getComputedStyle(h.parentElement).paddingRight);
      if (h.closest(".pista")) w = h.clientWidth - parseFloat(getComputedStyle(h).paddingLeft) * 2;
      var r = document.createRange(); r.selectNodeContents(h);
      var tw = r.getBoundingClientRect().width;
      h.style.fontSize = (100 * w / tw * .995).toFixed(2) + "px";
    });
  }
  encaixar();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(encaixar);
  addEventListener("resize", function () { clearTimeout(encaixar.t); encaixar.t = setTimeout(encaixar, 120); });

  /* rolagem: topo e hero presa até a logo encostar no topo */
  var hero = $(".hero"), heroLogo = $(".hero-logo"), heroFoto = $(".hero-foto"), rod = $(".rodape");
  var vh = innerHeight;
  function topoH() { return topo.offsetHeight || 58; }
  function rolar() {
    var y = scrollY, curso = Math.max(1, hero.offsetHeight - vh);
    var p = reduz ? 0 : clamp(y / curso, 0, 1);
    var dy = (topoH() + 4) - heroLogo.offsetTop;
    heroLogo.style.transform = "translate(-50%, " + (dy * p).toFixed(1) + "px)";
    heroFoto.style.opacity = (1 - .6 * p).toFixed(3); /* escurece enquanto a logo sobe */
    topo.classList.toggle("pos", y >= curso - 2);
    topo.classList.toggle("fundo", y > curso + vh * .3);
    topo.classList.toggle("no-rodape", rod.getBoundingClientRect().top < topoH());
  }
  var pedido = false;
  addEventListener("scroll", function () { if (!pedido) { pedido = true; requestAnimationFrame(function () { pedido = false; rolar(); }); } }, { passive: true });
  addEventListener("resize", function () { vh = innerHeight; rolar(); });

  /* carregamento: palavras em corte rápido → logo com glitch → cortinas branca e roxa */
  var intro = $(".intro"), flash = $(".intro-flash"), flashB = $(".intro-flash b"), conta = $(".intro-conta");
  var heroImg = $(".hero-foto img");
  var fontes = document.fonts ? document.fonts.ready : Promise.resolve();
  var foto = new Promise(function (ok) { if (heroImg.complete) ok(); else { heroImg.onload = ok; heroImg.onerror = ok; } });
  var pronto = Promise.race([Promise.all([fontes, foto]), new Promise(function (ok) { setTimeout(ok, 3000); })]);
  function liberar() {
    document.body.classList.remove("carregando");
    document.body.classList.add("pronto");
    encaixar(); rolar();
  }
  (function abertura() {
    if (reduz) { intro.classList.add("fim"); liberar(); return; }
    var palavras = ["Groove e atitude", "Bass e malemolência", "Minimal no máximo", "O grave é sério", "Pouca pressa", "Muito groove", "Tech House", "Minimal"];
    var cores = ["f-preto", "f-branco", "f-roxo"], passo = 115, i = 0, t0 = performance.now(), total = 2300;
    (function contar(t) { var k = clamp((t - t0) / total, 0, 1); conta.textContent = String(Math.round(k * 100)).padStart(3, "0"); if (k < 1) requestAnimationFrame(contar); })(t0);
    fontes.then(function () {
      (function corte() {
        if (i >= palavras.length) { intro.classList.add("logo"); return seguir(); }
        flash.className = "intro-flash " + cores[i % 3];
        flashB.textContent = palavras[i]; flashB.style.fontSize = "";
        var w = flashB.getBoundingClientRect().width, max = innerWidth * .94;
        if (w > max) flashB.style.fontSize = (parseFloat(getComputedStyle(flashB).fontSize) * max / w).toFixed(1) + "px";
        flashB.style.transform = "translate(" + ((Math.random() - .5) * 18).toFixed(0) + "px," + ((Math.random() - .5) * 10).toFixed(0) + "px) skewX(" + ((Math.random() - .5) * 8).toFixed(1) + "deg)";
        i++; setTimeout(corte, passo);
      })();
    });
    function seguir() {
      Promise.all([pronto, new Promise(function (ok) { setTimeout(ok, 1000); })]).then(function () {
        intro.classList.add("cobre");
        setTimeout(function () {
          intro.classList.add("sai"); liberar();
          setTimeout(function () { intro.classList.add("fim"); }, 900);
        }, 640);
      });
    }
  })();

  /* hero: baixa só o vídeo que serve para a tela; sem movimento, fica o poster */
  var heroV = $(".hero-foto video");
  if (heroV && !reduz) {
    var emPe = matchMedia("(max-aspect-ratio: 4/5)"), heroVis = true;
    var tocarHero = function () { var pr = heroV.play(); if (pr) pr.catch(function () {}); };
    var escolherHero = function () {
      heroV.classList.remove("tocando");
      heroV.src = emPe.matches ? heroV.dataset.celular : heroV.dataset.desktop;
      if (heroVis) tocarHero();
    };
    heroV.addEventListener("playing", function () { heroV.classList.add("tocando"); });
    emPe.addEventListener("change", escolherHero);
    escolherHero();
    new IntersectionObserver(function (es) { heroVis = es[0].isIntersecting; if (heroVis) tocarHero(); else heroV.pause(); }).observe(hero);
  }

  /* contadores */
  var ioN = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return; ioN.unobserve(e.target);
      var el = e.target, ate = +el.dataset.ate, de = ate > 1000 ? ate - 40 : 0, t0 = performance.now(), dur = 1400;
      if (reduz) return;
      (function passo(t) { var k = clamp((t - t0) / dur, 0, 1), v = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(de + (ate - de) * v); if (k < 1) requestAnimationFrame(passo); })(t0);
    });
  }, { threshold: .6 });
  $$(".conta").forEach(function (c) { ioN.observe(c); });

  /* prévias que tocam na tela */
  var ioV = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) { if (v.preload === "none") v.preload = "auto"; var pr = v.play(); if (pr) pr.catch(function () {}); }
      else v.pause();
    });
  }, { threshold: .25 });
  $$("video[data-auto]").forEach(function (v) { ioV.observe(v); });

  /* entrada ao rolar */
  var ioR = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); ioR.unobserve(e.target); } }); }, { threshold: .12 });
  $$(".faixa-card, .num, .clube, .rede, .book-linha, .bio-ficha div").forEach(function (el, i) { el.classList.add("rev-in"); el.style.transitionDelay = (i % 4) * 70 + "ms"; ioR.observe(el); });

  /* clubes: a foto do card vira fundo com filtro no celular */
  $$(".clube[data-imagem]").forEach(function (c) { c.style.setProperty("--img", "url(" + c.dataset.imagem + ")"); });

  /* abas com setas do teclado */
  function setasTab(bts, ir) {
    bts.forEach(function (b, i) {
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
        e.preventDefault(); var n = (i + d + bts.length) % bts.length; ir(n); bts[n].focus();
      });
    });
  }
  function marcarTab(bts, n) { bts.forEach(function (b, i) { b.setAttribute("aria-selected", i === n); b.tabIndex = i === n ? 0 : -1; }); }

  /* release: curto e completo */
  var relTabs = $$(".rel-tabs button"), relPaineis = $$(".rel-painel");
  function abrirRel(n) { marcarTab(relTabs, n); relPaineis.forEach(function (p, i) { p.classList.toggle("ativo", i === n); }); }
  relTabs.forEach(function (b, i) { b.addEventListener("click", function () { abrirRel(i); }); });
  setasTab(relTabs, abrirRel);

  /* biografia: a barra enche no tempo de leitura e passa para o próximo momento */
  (function () {
    var palco = $(".hist-palco"), passos = $$(".hist-passo"), mom = $$(".hist-momento"), fotos = $$(".hist-fotos img");
    var barras = passos.map(function (p) { return $("i b", p); }), btP = $(".hist-pausa");
    var tempos = mom.map(function (m) { return 4000 + m.textContent.split(/\s+/).length * 330; });
    var at = 0, k = 0, ult = 0, vis = false, sobre = false, pausado = reduz;
    function botao() { btP.textContent = pausado ? "▶" : "❚❚"; btP.setAttribute("aria-label", pausado ? "Continuar" : "Pausar"); }
    function pintar() { barras[at].style.transform = "scaleX(" + (reduz ? 1 : k).toFixed(4) + ")"; }
    function ir(n) {
      barras[at].style.transform = "";
      at = (n + mom.length) % mom.length; k = 0; marcarTab(passos, at);
      passos.forEach(function (p, i) { p.classList.toggle("ativo", i === at); p.classList.toggle("feito", i < at); });
      mom.forEach(function (m, i) { m.classList.toggle("ativo", i === at); });
      fotos.forEach(function (f, i) { f.classList.toggle("ativo", i === at); });
      pintar();
    }
    function quadro(t) {
      if (!vis) return;
      var dt = Math.min(100, t - ult); ult = t;
      if (!pausado && !sobre) { k += dt / tempos[at]; if (k >= 1) ir(at + 1); else pintar(); }
      requestAnimationFrame(quadro);
    }
    new IntersectionObserver(function (es) {
      var v = es[es.length - 1].isIntersecting; if (v === vis) return;
      vis = v; if (v) { ult = performance.now(); requestAnimationFrame(quadro); }
    }, { rootMargin: "-25% 0px" }).observe(palco);
    /* as fotos escondidas não carregam sozinhas: busca todas quando a seção se aproxima */
    var ioF = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      ioF.disconnect(); fotos.forEach(function (f) { f.loading = "eager"; });
    }, { rootMargin: "800px 0px" });
    ioF.observe(palco);
    passos.forEach(function (p, i) { p.addEventListener("click", function () { ir(i); }); });
    setasTab(passos, ir);
    $(".hist-ant").addEventListener("click", function () { ir(at - 1); });
    $(".hist-prox").addEventListener("click", function () { ir(at + 1); });
    btP.addEventListener("click", function () { pausado = !pausado; botao(); });
    /* mouse em cima do texto segura a leitura; no celular, deslizar troca o momento */
    var txt = $(".hist-textos"), x0 = null, y0 = 0;
    txt.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") sobre = true; });
    txt.addEventListener("pointerleave", function () { sobre = false; });
    palco.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    palco.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(at + (dx < 0 ? 1 : -1));
    });
    botao(); pintar();
  })();

  /* release no celular: um parágrafo aberto e "Ver mais" */
  var verMais = $(".ver-mais"), rel = $(".release");
  verMais.addEventListener("click", function () {
    var ab = !rel.classList.contains("aberto");
    rel.classList.toggle("aberto", ab); verMais.setAttribute("aria-expanded", ab);
    verMais.firstChild.textContent = ab ? "Ver menos " : "Ver mais ";
    verMais.lastElementChild.textContent = ab ? "−" : "+";
  });

  /* mídia kit 2027: caminho de fotinhas (filtro branco/roxo) atrás do cursor */
  var rastro = $(".rastro"), kit = $(".kit");
  if (rastro && !reduz) {
    var fotos = rastro.dataset.fotos.split(/\s+/), iF = 0, ult = null, nF = 0;
    fotos.forEach(function (f) { var im = new Image(); im.src = f; });
    kit.addEventListener("pointermove", function (e) {
      var r = kit.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (ult && Math.hypot(x - ult[0], y - ult[1]) < (innerWidth < 700 ? 60 : 95)) return;
      ult = [x, y];
      var d = document.createElement("div");
      d.className = "rastro-f " + (nF++ % 2 ? "rf-roxo" : "rf-branco");
      d.innerHTML = '<img src="' + fotos[iF++ % fotos.length] + '" alt="">';
      d.style.left = x + "px"; d.style.top = y + "px";
      d.style.setProperty("--g", ((Math.random() - .5) * 14).toFixed(1) + "deg");
      rastro.appendChild(d);
      setTimeout(function () { d.classList.add("sai"); }, 650);
      setTimeout(function () { d.remove(); }, 1300);
    });
  }

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") menuAbre(false); });

  /* player do Spotify no lugar da capa */
  $$(".faixa-capa").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.querySelector("iframe")) return;
      var f = document.createElement("iframe");
      f.src = b.dataset.embed; f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"; f.loading = "lazy"; f.title = b.getAttribute("aria-label");
      b.appendChild(f);
    });
  });

  /* glitch nos títulos: no hover e, de vez em quando, sozinho */
  var gls = $$(".tit-largo, .tit-sec, .bio-tit, .kit-l2, .faixa-info h3, .book-frase");
  gls.forEach(function (el) { el.classList.add("gl"); });
  if (!reduz) {
    var ioG = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.__vis = e.isIntersecting; }); });
    gls.forEach(function (el) { ioG.observe(el); });
    (function pisca() {
      var vis = gls.filter(function (el) { return el.__vis && !el.closest(".faixa-card"); });
      if (vis.length) {
        var el = vis[Math.floor(Math.random() * vis.length)];
        el.classList.add("gl-on"); setTimeout(function () { el.classList.remove("gl-on"); }, 260 + Math.random() * 200);
      }
      setTimeout(pisca, 3500 + Math.random() * 3500);
    })();
  }

  /* redes: figurinhas flutuando dentro de cada bloco (na faixa de cima, longe do texto) */
  document.addEventListener("DOMContentLoaded", function () {
  var figs = $$(".rede-fig").map(function (img, i) {
    return { img: img, card: img.closest(".rede"), x: Math.random(), y: Math.random(), vx: (i % 2 ? 1 : -1) * (.0011 + Math.random() * .0009), vy: (.0009 + Math.random() * .0008), a: Math.random() * 30 - 15, va: (Math.random() - .5) * .25 };
  });
  var redesVis = false;
  new IntersectionObserver(function (es) { redesVis = es[0].isIntersecting; if (redesVis) requestAnimationFrame(flutuar); }).observe($(".redes-grade"));
  function flutuar() {
    if (!redesVis) return;
    figs.forEach(function (f) {
      var cw = f.card.clientWidth, ch = f.card.clientHeight, w = f.img.offsetWidth, h = f.img.offsetHeight;
      var txt = f.card.querySelector(".cx-ce-conteudo"), limY = Math.max(10, ch - (txt ? txt.offsetHeight : 0) - h - 34);
      if (!reduz) {
        f.x += f.vx; f.y += f.vy * (cw / Math.max(ch, 1)); f.a += f.va;
        if (f.x < 0 || f.x > 1) { f.vx *= -1; f.x = clamp(f.x, 0, 1); f.va *= -1; }
        if (f.y < 0 || f.y > 1) { f.vy *= -1; f.y = clamp(f.y, 0, 1); }
      }
      var px = 14 + f.x * (cw - w - 28), py = 14 + f.y * (limY - 14);
      f.img.style.transform = "translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px) rotate(" + f.a.toFixed(1) + "deg)";
    });
    if (!reduz) requestAnimationFrame(flutuar);
  }
  });

  /* ===== rodapé: stickers caem com a rolagem e podem ser arrastados ===== */
  function iniciarStickers() {
    var M = window.Matter, palco = $(".rod-palco"), imgs = $$(".stickers img");
    if (!M || !palco) return;
    var E = M.Engine.create({ gravity: { y: 1.1 } }), W = M.World, B = M.Bodies, Body = M.Body;
    var paredes = [], corpos = [], larg = 0, alt = 0, soltos = 0;
    function escala() { return Math.min(1, Math.max(.55, palco.clientWidth / 1440)); }
    function montarParedes() {
      larg = palco.clientWidth; alt = palco.clientHeight;
      if (paredes.length) W.remove(E.world, paredes);
      var g = 200;
      paredes = [
        B.rectangle(larg / 2, alt + g / 2, larg * 3, g, { isStatic: true }),
        B.rectangle(-g / 2, alt / 2 - 2000, g, alt + 4000, { isStatic: true }),
        B.rectangle(larg + g / 2, alt / 2 - 2000, g, alt + 4000, { isStatic: true })
      ];
      W.add(E.world, paredes);
    }
    montarParedes();
    function soltar(i) {
      var img = imgs[i]; if (!img || img.dataset.on) return;
      img.dataset.on = 1;
      var nw = img.naturalWidth || 400, nh = img.naturalHeight || 300;
      var w = (+img.dataset.l / 100) * Math.min(larg, 1600) * escala() * (larg < 700 ? 1.75 : .56);
      var h = w * nh / nw;
      img.style.width = w + "px"; img.style.height = h + "px";
      var x = larg * (.12 + .76 * ((i * .618) % 1));
      var corpo = B.rectangle(x, -h - 40 - (i % 3) * 60, w * .92, h * .9, {
        restitution: .25, friction: .6, frictionAir: .012, density: .0015, chamfer: { radius: Math.min(w, h) * .3 }
      });
      Body.setAngle(corpo, (Math.random() - .5) * .9);
      Body.setAngularVelocity(corpo, (Math.random() - .5) * .08);
      corpo.el = img; corpo.w = w; corpo.h = h; corpos.push(corpo); W.add(E.world, corpo);
      img.classList.add("solto");
    }
    /* quantos caem: proporcional ao quanto o rodapé já entrou na tela */
    function porRolagem() {
      var r = palco.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (r.height * .85), 0, 1);
      var n = Math.ceil(p * imgs.length);
      while (soltos < n) soltar(soltos++);
    }
    addEventListener("scroll", porRolagem, { passive: true }); porRolagem();

    /* arrastar e soltar */
    var pega = null;
    function pos(e) { var r = palco.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    imgs.forEach(function (img) {
      img.addEventListener("pointerdown", function (e) {
        var c = corpos.filter(function (k) { return k.el === img; })[0]; if (!c) return;
        e.preventDefault(); img.setPointerCapture(e.pointerId);
        var p = pos(e);
        pega = { c: c, k: M.Constraint.create({ pointA: p, bodyB: c, pointB: { x: p.x - c.position.x, y: p.y - c.position.y }, stiffness: .2, damping: .1, length: 0 }), el: img };
        W.add(E.world, pega.k); img.classList.add("pegando"); img.style.zIndex = 5;
      });
      img.addEventListener("pointermove", function (e) { if (pega && pega.el === img) pega.k.pointA = pos(e); });
      var largar = function () { if (!pega || pega.el !== img) return; W.remove(E.world, pega.k); img.classList.remove("pegando"); img.style.zIndex = ""; pega = null; };
      img.addEventListener("pointerup", largar); img.addEventListener("pointercancel", largar);
    });

    /* laço: só roda com o rodapé na tela */
    var visivel = false, ultimo = 0;
    new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; if (visivel) { ultimo = performance.now(); requestAnimationFrame(quadro); } }).observe(palco);
    function quadro(t) {
      if (!visivel) return;
      var dt = Math.min(32, t - ultimo || 16); ultimo = t;
      M.Engine.update(E, dt);
      for (var i = 0; i < corpos.length; i++) {
        var c = corpos[i];
        if (c.position.y > alt + 400) { Body.setPosition(c, { x: larg / 2, y: -200 }); Body.setVelocity(c, { x: 0, y: 0 }); }
        c.el.style.transform = "translate(" + (c.position.x - c.w / 2).toFixed(1) + "px," + (c.position.y - c.h / 2).toFixed(1) + "px) rotate(" + c.angle.toFixed(3) + "rad)";
      }
      requestAnimationFrame(quadro);
    }
    addEventListener("resize", function () {
      clearTimeout(montarParedes.t);
      montarParedes.t = setTimeout(function () { montarParedes(); corpos.forEach(function (c) { if (c.position.x > larg) Body.setPosition(c, { x: larg - c.w, y: c.position.y }); }); }, 200);
    });
  }
  function quandoPronto() {
    var imgs = $$(".stickers img");
    Promise.all(imgs.map(function (i) { return i.complete ? 1 : new Promise(function (ok) { i.onload = ok; i.onerror = ok; }); })).then(iniciarStickers);
  }
  if (window.Matter) quandoPronto(); else addEventListener("load", quandoPronto);
})();
