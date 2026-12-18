/* Particle Team Card · uso: <article data-cx="particle-team-card" data-imagem="..." data-nome=".." data-cargo=".."></article> */
(function () {
  var poucoMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function num(v, p) { v = parseFloat(v); return isNaN(v) ? p : v; }
  function preparar(el) {
    var o = el.dataset, st = el.style; el.classList.add("cx-particle-team-card");
    if (o.corCard) st.setProperty("--cx-pt-card", o.corCard); if (o.corTinta) st.setProperty("--cx-pt-tinta", o.corTinta);
    el.innerHTML = '<span class="cx-pt-indice">' + (o.indice || "") + '</span><div class="cx-pt-tela"><canvas aria-hidden="true"></canvas></div><div class="cx-pt-info"><h3>' + (o.nome || "") + "</h3><p>" + (o.cargo || "") + "</p></div>";
    if (o.video) { /* com vídeo no lugar das partículas: mudo, em loop, só quando visível */
      var v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none"; v.setAttribute("aria-hidden", "true");
      if (o.poster) v.poster = o.poster; v.src = o.video; el.classList.add("com-video");
      var tv = el.querySelector(".cx-pt-tela"); tv.innerHTML = ""; tv.appendChild(v);
      if (!poucoMov) new IntersectionObserver(function (e) { if (e[0].isIntersecting) { var pr = v.play(); if (pr) pr.catch(function () {}); } else v.pause(); }, { threshold: .2 }).observe(el);
      return;
    }
    var caixa = el.querySelector(".cx-pt-tela"), cv = el.querySelector("canvas"), cx = cv.getContext("2d"), P = [], W = 0, H = 0, d = 1, mouse = null, tinta = "#161615", rodando = false, visivel = false, img = new Image();
    var SP = num(o.espaco, 6), DS = num(o.ponto, 88) / 100, SC = num(o.espalhar, 25) / 100, RM = num(o.raioMouse, 70);
    img.crossOrigin = "anonymous"; img.onload = montar; img.src = o.imagem || "";
    function montar() {
      W = caixa.clientWidth; H = caixa.clientHeight; if (!W || !H || !img.naturalWidth) return; d = Math.min(2, devicePixelRatio || 1);
      cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
      var cols = Math.floor(W / SP), rows = Math.floor(H / SP), t = document.createElement("canvas"); t.width = cols; t.height = rows; var tc = t.getContext("2d");
      var ri = img.naturalWidth / img.naturalHeight, rc = cols / rows, sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (ri > rc) { sw = sh * rc; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / rc; sy = (img.naturalHeight - sh) / 2; }
      tc.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows); var px; try { px = tc.getImageData(0, 0, cols, rows).data; } catch (e) { return; }
      P = []; tinta = getComputedStyle(el).getPropertyValue("--cx-pt-tinta").trim() || "#161615";
      var bg = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || [255, 255, 255]).map(Number), escuro = (bg[0] * .299 + bg[1] * .587 + bg[2] * .114) / 255 < .5;
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var k = (y * cols + x) * 4, l = (px[k] * .299 + px[k + 1] * .587 + px[k + 2] * .114) / 255, r = (escuro ? l : 1 - l) * SP * .5 * DS; if (r < .35) continue;
        var hx = x * SP + SP / 2, hy = y * SP + SP / 2, a = Math.random() * 6.283, s = poucoMov ? 0 : Math.random() * Math.max(W, H) * SC * 2;
        P.push({ hx: hx, hy: hy, x: hx + Math.cos(a) * s, y: hy + Math.sin(a) * s, vx: 0, vy: 0, r: r });
      }
      desenhar(); ligar();
    }
    function desenhar() { cx.fillStyle = tinta; cx.clearRect(0, 0, W, H); cx.beginPath(); for (var i = 0; i < P.length; i++) { var p = P[i]; cx.moveTo(p.x + p.r, p.y); cx.arc(p.x, p.y, p.r, 0, 6.283); } cx.fill(); }
    function passo() {
      var mexe = false;
      for (var i = 0; i < P.length; i++) {
        var p = P[i], ax = (p.hx - p.x) * .06, ay = (p.hy - p.y) * .06;
        if (mouse) { var dx = p.x - mouse[0], dy = p.y - mouse[1], q = dx * dx + dy * dy; if (q < RM * RM) { var f = (1 - Math.sqrt(q) / RM) * 4.5, n = Math.sqrt(q) || 1; ax += dx / n * f; ay += dy / n * f; } }
        p.vx = (p.vx + ax) * .78; p.vy = (p.vy + ay) * .78; p.x += p.vx; p.y += p.vy; if (Math.abs(p.vx) + Math.abs(p.vy) > .02 || Math.abs(p.hx - p.x) > .3) mexe = true;
      }
      desenhar(); return mexe;
    }
    function laco() { if (!visivel || document.hidden) { rodando = false; return; } if (passo() || mouse) requestAnimationFrame(laco); else rodando = false; }
    function ligar() { if (!rodando && visivel && !poucoMov && P.length) { rodando = true; requestAnimationFrame(laco); } }
    if (!poucoMov) {
      caixa.addEventListener("pointermove", function (e) { var r = caixa.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; ligar(); });
      caixa.addEventListener("pointerleave", function () { mouse = null; ligar(); });
    }
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }).observe(el);
    var tt; new ResizeObserver(function () { clearTimeout(tt); tt = setTimeout(montar, 150); }).observe(caixa);
  }
  function iniciar() { document.querySelectorAll('[data-cx="particle-team-card"]').forEach(function (el) { if (!el.__cx) { el.__cx = 1; preparar(el); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
