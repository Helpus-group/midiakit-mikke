/* Media Flip Carousel · uso: <div data-cx="media-flip-carousel" data-verso="..."><img data-item ...></div> */
(function () {
  var poucoMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lerItens(el) {
    return [].slice.call(el.querySelectorAll(":scope > [data-item]")).map(function (it) {
      var d = it.dataset, t = it.tagName;
      return { el: it, d: d, img: d.imagem || (t === "IMG" ? it.getAttribute("src") : "") || "", video: d.video || (t === "VIDEO" ? it.getAttribute("src") || (it.querySelector("source") || {}).src : "") || "",
        poster: d.poster || it.getAttribute("poster") || "", titulo: d.titulo || it.getAttribute("alt") || "", texto: d.texto || "", link: d.link || it.getAttribute("href") || "" };
    });
  }
  function midia(m, cls) {
    cls = cls ? ' class="' + cls + '"' : "";
    return m.video ? '<video' + cls + ' src="' + m.video + '"' + (m.poster || m.img ? ' poster="' + (m.poster || m.img) + '"' : "") + ' muted loop playsinline preload="metadata"></video>'
      : '<img' + cls + ' src="' + m.img + '" alt="' + (m.titulo || "").replace(/"/g, "&quot;") + '" draggable="false">';
  }
  function num(v, p) { v = parseFloat(v); return isNaN(v) ? p : v; }
  function motor(el, n, aplicar, op) {
    op = op || {};
    var loop = op.loop !== false, pos = op.inicio || 0, alvo = pos, raf = 0, k = op.suave || .12, visivel = true, sobre = false, tAuto = 0;
    var passo = op.passo || function () { return el.clientWidth / 4; };
    function lim(v) { return loop ? v : Math.max(0, Math.min(n - 1, v)); }
    function rel(i, p) { var d = i - (p === undefined ? pos : p); if (loop) { d = ((d % n) + n) % n; if (d > n / 2) d -= n; } return d; }
    function quadro() { raf = 0; var d = alvo - pos; pos = (Math.abs(d) < .0008 || poucoMov) ? alvo : pos + d * k; aplicar(pos, rel); if (pos !== alvo) raf = requestAnimationFrame(quadro); }
    function mexer() { if (poucoMov) quadro(); else if (!raf) raf = requestAnimationFrame(quadro); }
    function atual() { return ((Math.round(alvo) % n) + n) % n; }
    var ultimo = -1;
    function ir(v) { alvo = lim(v); mexer(); var a = atual(); if (a !== ultimo) { ultimo = a; if (op.mudou) op.mudou(a); el.dispatchEvent(new CustomEvent("cx-slide", { detail: { indice: a } })); } agendar(); }
    var api = { rel: rel, atual: atual, ir: ir, prox: function () { ir(Math.round(alvo) + 1); }, ant: function () { ir(Math.round(alvo) - 1); },
      irPara: function (i) { ir(Math.round(alvo) + rel(i, Math.round(alvo))); }, redesenhar: function () { aplicar(pos, rel); }, get pos() { return pos; } };
    if (op.arrastar !== false) {
      var x0 = 0, a0 = 0, ativo = false, moveu = 0, pid = 0;
      el.style.touchAction = op.vertical ? "pan-x" : "pan-y";
      el.addEventListener("pointerdown", function (e) { if (e.button || e.target.closest("button,a,input,[data-sem-arraste]")) return; ativo = true; moveu = 0; pid = e.pointerId; x0 = op.vertical ? e.clientY : e.clientX; a0 = alvo; });
      el.addEventListener("pointermove", function (e) {
        if (!ativo) return; var dx = (op.vertical ? e.clientY : e.clientX) - x0; moveu = Math.max(moveu, Math.abs(dx));
        if (moveu > 6) { if (!el.classList.contains("is-arrastando")) { el.classList.add("is-arrastando"); try { el.setPointerCapture(pid); } catch (_) {} } alvo = lim(a0 - dx / passo() * (op.forca || 1)); mexer(); }
      });
      var soltar = function () { if (!ativo) return; ativo = false; el.classList.remove("is-arrastando"); if (moveu > 6) ir(Math.round(alvo)); };
      el.addEventListener("pointerup", soltar); el.addEventListener("pointercancel", soltar);
      el.addEventListener("click", function (e) { if (moveu > 6) { e.preventDefault(); e.stopPropagation(); moveu = 0; } }, true);
    }
    if (!el.hasAttribute("tabindex")) el.tabIndex = 0;
    el.addEventListener("keydown", function (e) {
      var a = op.vertical ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
      if (e.key === a[0]) { e.preventDefault(); api.ant(); } else if (e.key === a[1]) { e.preventDefault(); api.prox(); }
    });
    if (op.roda) {
      var acum = 0, trava = 0;
      el.addEventListener("wheel", function (e) {
        var d = op.roda === "horizontal" ? e.deltaX : (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
        if (!d || (op.roda === "horizontal" && Math.abs(e.deltaX) < Math.abs(e.deltaY))) return;
        var proximo = Math.round(alvo) + (d > 0 ? 1 : -1); if (!loop && (proximo < 0 || proximo > n - 1)) return;
        e.preventDefault(); acum += d; var agora = Date.now();
        if (Math.abs(acum) > 30 && agora - trava > 380) { trava = agora; acum = 0; ir(proximo); }
      }, { passive: false });
    }
    function agendar() {
      clearTimeout(tAuto); if (!op.auto || poucoMov || !visivel || sobre || document.hidden) return;
      tAuto = setTimeout(function () { if (!loop && Math.round(alvo) >= n - 1) ir(0); else api.prox(); }, op.auto);
    }
    if (op.auto) {
      if (op.pausar !== false) { el.addEventListener("pointerenter", function () { sobre = true; agendar(); }); el.addEventListener("pointerleave", function () { sobre = false; agendar(); }); }
      document.addEventListener("visibilitychange", agendar);
    }
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; el.classList.toggle("is-visivel", visivel); agendar(); }, { threshold: .2 }).observe(el);
    aplicar(pos, rel); ultimo = atual(); if (op.mudou) op.mudou(ultimo);
    return api;
  }

  function preparar(el) {
    var o = el.dataset, its = lerItens(el), n = its.length, ab = num(o.abertura, 165), pf = num(o.profundidade, 90) / 100, esp = Math.max(0, Math.round(num(o.espessura, 1.2) * 4));
    el.classList.add("cx-mfc"); el.style.setProperty("--cx-mfc-w", num(o.largura, 260) + "px"); el.style.setProperty("--cx-mfc-y", num(o.desnivel, 0) + "px"); el.style.setProperty("--cx-mfc-esp", esp + "px");
    var palco = document.createElement("div"); palco.className = "cx-mfc-palco";
    var verso = o.verso ? '<img src="' + o.verso + '" alt="" draggable="false">' : "<span>" + (o.titulo || "") + "</span>";
    its.forEach(function (m) {
      var c = document.createElement("div"); c.className = "cx-mfc-card"; var lados = "";
      for (var k = 1; k < esp; k += 2) lados += '<i class="cx-mfc-cam" style="transform:translateZ(' + (-k) + 'px)"></i>';
      c.innerHTML = '<div class="cx-mfc-frente">' + midia(m) + "</div>" + lados + '<div class="cx-mfc-verso" style="transform:translateZ(' + (-esp) + 'px) rotateY(180deg)">' + verso + "</div>";
      palco.appendChild(c); m.el.remove();
    });
    el.appendChild(palco);
    var cards = [].slice.call(palco.children), V = cards.map(function (c) { return c.querySelector("video"); });
    var vis = n > 1 ? Math.min(n - 1, 6) : 1;
    var api = motor(palco, n, function (p, rel) {
      var w = cards[0].offsetWidth, st = ab / vis, R = w * 2.2 * pf + w * .6;
      cards.forEach(function (c, i) {
        var d = rel(i, p), a = Math.abs(d), an = d * st;
        c.style.transform = "translate(-50%,-50%) translateZ(" + (-R) + "px) rotateY(" + an.toFixed(2) + "deg) translateZ(" + R + "px) rotateY(" + (an * .6).toFixed(2) + "deg)";
        c.style.zIndex = 100 - Math.round(a * 10); c.style.opacity = Math.abs(an) > 175 ? 0 : 1; c.classList.toggle("is-ativo", a < .5);
      });
    }, { inicio: num(o.inicio, 0), suave: Math.max(.04, Math.min(.3, .1 / num(o.transicao, .8))), auto: num(o.auto, 3) * 1000, roda: o.roda === "sim" ? "qualquer" : false,
      passo: function () { return cards[0].offsetWidth * .6; }, mudou: function (i) { V.forEach(function (v, k) { if (v) { if (k === i && !poucoMov) v.play().catch(function () {}); else v.pause(); } }); } });
    cards.forEach(function (c, i) { c.addEventListener("click", function () { if (api.atual() !== i) api.irPara(i); }); });
    addEventListener("resize", api.redesenhar);
  }
  function iniciar() { document.querySelectorAll('[data-cx="media-flip-carousel"]').forEach(function (el) { if (!el.__cx) { el.__cx = 1; preparar(el); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
