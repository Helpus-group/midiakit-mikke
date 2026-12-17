/* Video Slide Show · uso: <div data-cx="video-slide-show"><video data-item src poster></video></div> */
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
  function setas(el, api, cls) {
    var w = document.createElement("div"); w.className = cls || "cx-setas";
    w.innerHTML = '<button type="button" aria-label="Anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" aria-label="Próximo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>';
    w.children[0].onclick = api.ant; w.children[1].onclick = api.prox; el.appendChild(w); return w;
  }
  function pontos(el, n, api, cls) {
    var w = document.createElement("div"); w.className = cls || "cx-pontos";
    for (var i = 0; i < n; i++) (function (i) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Ir para " + (i + 1)); b.onclick = function () { api.irPara(i); }; w.appendChild(b); })(i);
    el.appendChild(w); return function (a) { [].forEach.call(w.children, function (b, i) { b.classList.toggle("is-ativo", i === a); b.setAttribute("aria-current", i === a ? "true" : "false"); }); };
  }

  var SOM = '<path d="M4 10v4h4l5 4V6L8 10z"/><path class="cx-vss-onda" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/><path class="cx-vss-x" d="M16 9l5 6M21 9l-5 6"/>';
  function preparar(el) {
    var o = el.dataset, its = lerItens(el), n = its.length, prof = num(o.profundidade, 260), bl = num(o.desfoque, 10), g = num(o.espaco, 60), mudo = o.som !== "sim", visto = false, atual = 0;
    el.classList.add("cx-vss"); el.style.setProperty("--cx-vss-w", num(o.largura, 420) + "px"); if (o.formato) el.style.setProperty("--cx-vss-ar", o.formato);
    var palco = document.createElement("div"); palco.className = "cx-vss-palco";
    its.forEach(function (m) { if (!m.titulo) m.titulo = m.el.getAttribute("title") || ""; var c = document.createElement("div"); c.className = "cx-vss-card"; c.innerHTML = '<div class="cx-vss-in">' + midia(m) + (m.titulo ? '<span class="cx-vss-tit">' + m.titulo + "</span>" : "") + "</div>"; palco.appendChild(c); m.el.remove(); });
    el.appendChild(palco);
    var cards = [].slice.call(palco.children), vids = cards.map(function (c) { return c.querySelector("video"); });
    function tocar() { vids.forEach(function (v, i) { if (!v) return; v.muted = mudo; if (i === atual && visto && !poucoMov) { var r = v.play(); if (r) r.catch(function () {}); } else v.pause(); }); }
    var larg = function () { return cards[0].offsetWidth * .7 + g; };
    var api = motor(palco, n, function (p, rel) {
      var w = larg();
      cards.forEach(function (c, i) {
        var d = rel(i, p), a = Math.abs(d);
        c.style.transform = "translateX(" + (d * w).toFixed(1) + "px) translateZ(" + (-a * prof).toFixed(1) + "px) rotateY(" + (Math.max(-1, Math.min(1, d)) * -16).toFixed(2) + "deg)";
        c.style.filter = a > .04 ? "blur(" + Math.min(bl, a * bl).toFixed(1) + "px) brightness(" + (1 - Math.min(.5, a * .3)).toFixed(2) + ")" : "none";
        c.style.zIndex = 100 - Math.round(a * 10); c.style.opacity = a > 2.6 ? 0 : 1; c.classList.toggle("is-ativo", a < .5);
      });
    }, { passo: larg, auto: num(o.auto, 5) * 1000, mudou: function (a) { atual = a; tocar(); } });
    cards.forEach(function (c, i) { c.addEventListener("click", function () { if (api.atual() !== i) api.irPara(i); }); });
    var barra = document.createElement("div"); barra.className = "cx-vss-barra"; el.appendChild(barra);
    setas(barra, api, "cx-vss-setas");
    if (vids.some(Boolean)) {
      var b = document.createElement("button"); b.type = "button"; b.className = "cx-vss-som"; b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + SOM + "</svg>";
      var marcar = function () { b.setAttribute("aria-pressed", String(!mudo)); b.setAttribute("aria-label", mudo ? "Ligar som" : "Desligar som"); };
      b.onclick = function () { mudo = !mudo; marcar(); tocar(); }; marcar(); barra.appendChild(b);
    }
    new IntersectionObserver(function (e) { visto = e[0].isIntersecting; tocar(); }, { threshold: .3 }).observe(el);
    addEventListener("resize", api.redesenhar);
  }
  function iniciar() { document.querySelectorAll('[data-cx="video-slide-show"]').forEach(function (el) { if (!el.__cx) { el.__cx = 1; preparar(el); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
