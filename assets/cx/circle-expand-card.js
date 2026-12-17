/* Circle Expand Card · uso: <a data-cx="circle-expand-card" href="#" data-imagem="..."><h3>..</h3><p>..</p></a> */
(function () {
  function preparar(el) {
    var o = el.dataset, st = el.style; el.classList.add("cx-circle-expand-card", "is-" + (o.layout || "baixo-esquerda"));
    if (o.mascara === "nao") el.classList.add("sem-mascara");
    if (o.cor) st.setProperty("--cx-ce-cor", o.cor); if (o.corTexto) st.setProperty("--cx-ce-texto", o.corTexto); if (o.veu) st.setProperty("--cx-ce-veu", o.veu);
    var conteudo = el.innerHTML;
    el.innerHTML = (o.imagem ? '<img class="cx-ce-foto" src="' + o.imagem + '" alt="" loading="lazy">' : "") + '<span class="cx-ce-circulo" aria-hidden="true"></span><div class="cx-ce-conteudo">' + (o.topo ? '<span class="cx-ce-topo">' + o.topo + "</span>" : "") + conteudo + "</div>";
    function origem(e) { var r = el.getBoundingClientRect(); st.setProperty("--x", (e.clientX - r.left) + "px"); st.setProperty("--y", (e.clientY - r.top) + "px"); }
    el.addEventListener("pointerenter", origem); el.addEventListener("pointerleave", origem); el.addEventListener("pointerdown", origem);
  }
  function iniciar() { document.querySelectorAll('[data-cx="circle-expand-card"]').forEach(function (el) { if (!el.__cx) { el.__cx = 1; preparar(el); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
