/* MIKKE · cilindro de texto → túnel → vídeo (efeito do Foliohub)
   Fases da rolagem (p de 0 a 1 dentro de .reel):
   0.00–0.34  cilindro deitado girando no próprio eixo (linhas sobem), verso espelhado ao fundo
   0.34–0.56  o cilindro vira de frente para a câmera e vira túnel
   0.56–0.80  a câmera entra no túnel; as palavras passam pelas bordas e o centro fica preto
   0.80–0.88  "AO VIVO" aparece
   0.88–1.00  as duas palavras se afastam e o vídeo abre do centro */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const sec = document.querySelector(".reel");
const canvas = document.querySelector(".reel-canvas");
const titulo = document.querySelector(".reel-tit");
const tA = document.querySelector(".reel-a"), tB = document.querySelector(".reel-b");
const caixaVideo = document.querySelector(".reel-video");
const vid = document.querySelector(".reel-v"), vidFundo = document.querySelector(".reel-fundo");
const somBt = document.querySelector(".reel-som");
const dica = document.querySelector(".reel-dica");
const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;

const palavras = [...document.querySelectorAll("#palavras li")].map(li => li.textContent.trim().toUpperCase());
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const fase = (p, a, b) => clamp((p - a) / (b - a));
const suave = t => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- textura: linhas de texto em volta do cilindro ---------- */
function textura() {
  const linhas = [];
  for (let i = 0; i < 27; i++) linhas.push(palavras[i % palavras.length]);
  const passo = 150;                       // altura de cada linha (em volta)
  const A = linhas.length * passo;         // circunferência em px
  const L = 2048;                          // comprimento do eixo em px
  const c = document.createElement("canvas");
  c.width = A; c.height = L;
  const g = c.getContext("2d");
  g.clearRect(0, 0, A, L);
  g.textAlign = "center"; g.textBaseline = "middle";
  linhas.forEach((t, i) => {
    g.save();
    g.translate(i * passo + passo / 2, L / 2);
    g.rotate(Math.PI / 2);                 // o texto corre ao longo do eixo
    let tam = passo * 1.06;
    g.font = `400 ${tam}px "Bebas Neue"`;
    const w = g.measureText(t).width;
    if (w > L * .94) { tam *= (L * .94) / w; g.font = `400 ${tam}px "Bebas Neue"`; }
    g.fillStyle = "#f2f0ee";
    g.fillText(t, 0, passo * .04);
    g.restore();
  });
  return { c, A, L };
}

/* se o navegador derrubar o WebGL, some com o canvas (senão vira um quadro branco) */
canvas.addEventListener("webglcontextlost", () => { canvas.style.visibility = "hidden"; });
canvas.addEventListener("webglcontextrestored", () => { canvas.style.visibility = ""; });

let renderer, scene, cam, grupo, externo, interno, fantasma, matFrente, ok = false;
const R = 1;
let comp = 1;

function montar() {
  const { c, A, L } = textura();
  comp = (2 * Math.PI * R) * (L / A);     // comprimento que mantém a proporção das letras

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 1);
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 6, 40);
  cam = new THREE.PerspectiveCamera(35, 1, .01, 100);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.wrapS = THREE.RepeatWrapping;
  const texInv = tex.clone(); texInv.needsUpdate = true; texInv.wrapS = THREE.RepeatWrapping; texInv.repeat.x = -1;

  const geo = new THREE.CylinderGeometry(R, R, comp, 160, 1, true);
  geo.rotateZ(Math.PI / 2);                // eixo do cilindro na horizontal (X)

  // frente: só as linhas viradas para a câmera ficam com opacidade total
  const texFrente = tex.clone(); texFrente.needsUpdate = true; texFrente.colorSpace = THREE.NoColorSpace; texFrente.wrapS = THREE.RepeatWrapping;
  matFrente = new THREE.ShaderMaterial({
    uniforms: { map: { value: texFrente }, uOp: { value: 1 }, uMin: { value: .18 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float uOp; uniform float uMin; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vec4 c = texture2D(map, vUv); float f = max(dot(normalize(vN), normalize(vV)), 0.0);
        float a = c.a * mix(uMin, 1.0, smoothstep(.62, .93, f)) * uOp; if (a < .004) discard; gl_FragColor = vec4(c.rgb, a); }`,
    transparent: true, depthWrite: false, side: THREE.FrontSide
  });
  externo = new THREE.Mesh(geo, matFrente);
  interno = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texInv, transparent: true, side: THREE.BackSide, depthWrite: false, opacity: 0 }));
  interno.renderOrder = 1; externo.renderOrder = 2;

  grupo = new THREE.Group();
  grupo.add(interno, externo);
  scene.add(grupo);

  // atrás: o mesmo texto, maior e espelhado (verso do cilindro), com pouca opacidade
  fantasma = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0x9a9a9a, transparent: true, side: THREE.BackSide, depthWrite: false, opacity: .3, fog: false }));
  fantasma.scale.set(3.6, 2.6, 2.6);   // atrás: bem mais largo e maior
  fantasma.renderOrder = 0;
  scene.add(fantasma);

  tamanho();
  ok = true;
}

let largura = 0, altura = 0;
function tamanho() {
  largura = canvas.clientWidth; altura = canvas.clientHeight;
  renderer.setSize(largura, altura, false);
  cam.aspect = largura / altura; cam.updateProjectionMatrix();
  desenhar(true);
}

/* distância para o cilindro deitado ocupar ~62% da largura (mais no celular) */
function distanciaFrente(fov) {
  const ocupa = cam.aspect < .8 ? 1.3 : .78;
  const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * cam.aspect;
  const dW = (comp / 2) / (tanH * ocupa) + R;
  const tanV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const dH = R / (tanV * .8) + R;
  return Math.max(dW, dH);
}

let alvo = 0, atual = 0, rodando = false, videoLigado = false;
function progresso() {
  const r = sec.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
}

function desenhar(forcar) {
  if (!ok) return;
  const p = atual;
  const f1 = fase(p, 0, .34), f2 = suave(fase(p, .34, .56)), f3 = fase(p, .56, .8);
  const f4 = suave(fase(p, .8, .88)), f5 = suave(fase(p, .88, 1));

  // giro contínuo no próprio eixo
  const giro = p * Math.PI * 3.2;
  externo.rotation.x = giro; interno.rotation.x = giro;
  fantasma.rotation.x = giro;

  // vira de frente: eixo X → eixo Z (para a câmera)
  grupo.rotation.y = -f2 * Math.PI / 2;
  // frente comprimida enquanto deitado; volta ao normal quando vira túnel
  externo.scale.set(lerp(.62, 1, f2), 1, 1);
  grupo.rotation.z = f2 * .25 * (1 - f3);

  // câmera: de fora → entrada do túnel → dentro
  const fov = lerp(35, 74, suave(fase(p, .4, .75)));
  cam.fov = fov; cam.updateProjectionMatrix();
  const dFora = distanciaFrente(35);
  const entrada = comp / 2 + .2;
  let z;
  if (p < .56) z = lerp(dFora, entrada + 1.4, f2);
  else z = lerp(entrada + 1.4, -comp / 2 + .9, suave(f3));
  cam.position.set(0, 0, z);
  cam.lookAt(0, 0, z - 10);
  cam.rotation.z = f3 * .6;

  // verso e reflexo: aparecem com o cilindro deitado, somem no túnel
  interno.material.opacity = suave(fase(p, .4, .56));
  matFrente.uniforms.uOp.value = 1 - suave(fase(p, .46, .58));
  matFrente.uniforms.uMin.value = lerp(.18, 1, f2);
  externo.visible = matFrente.uniforms.uOp.value > .01;
  fantasma.material.opacity = .3 * (1 - suave(fase(p, .3, .46)));
  fantasma.visible = fantasma.material.opacity > .005;

  // fundo do túnel fica preto (névoa fecha)
  scene.fog.near = lerp(6, .4, f2 * .4 + f3 * .6);
  scene.fog.far = lerp(40, 4.2, f2 * .5 + f3 * .5);

  // texto some, título entra, vídeo abre
  canvas.style.opacity = (1 - suave(fase(p, .76, .84))).toFixed(3);
  titulo.style.opacity = (f4 * (1 - suave(fase(p, .93, 1)))).toFixed(3);
  const afasta = f5 * Math.max(largura * .42, 260);
  tA.style.transform = `translateX(${(-afasta).toFixed(1)}px) scale(${(1 + (1 - f4) * .25).toFixed(3)})`;
  tB.style.transform = `translateX(${afasta.toFixed(1)}px) scale(${(1 + (1 - f4) * .25).toFixed(3)})`;
  const abre = 50 * (1 - f5);
  caixaVideo.style.clipPath = `inset(${abre.toFixed(2)}% ${abre.toFixed(2)}% ${abre.toFixed(2)}% ${abre.toFixed(2)}%)`;
  dica.style.opacity = p > .02 ? 0 : 1;

  // vídeo só toca quando está aberto
  const deveTocar = f5 > .05;
  if (deveTocar && !videoLigado) {
    videoLigado = true;
    [vid, vidFundo].forEach(v => { v.preload = "auto"; const pr = v.play(); if (pr) pr.catch(() => {}); });
  } else if (!deveTocar && videoLigado) {
    videoLigado = false; vid.pause(); vidFundo.pause();
  }

  if (canvas.style.opacity !== "0.000" || forcar) renderer.render(scene, cam);
}

function laco() {
  atual += (alvo - atual) * (reduz ? 1 : .14);
  desenhar();
  if (Math.abs(alvo - atual) > .0004) requestAnimationFrame(laco); else rodando = false;
}
function aoRolar() {
  alvo = progresso();
  if (!rodando) { rodando = true; requestAnimationFrame(laco); }
}

somBt.addEventListener("click", () => {
  vid.muted = !vid.muted;
  somBt.setAttribute("aria-pressed", String(!vid.muted));
  somBt.firstChild.textContent = vid.muted ? "Ouvir com som " : "Tirar o som ";
  if (!vid.muted) { const pr = vid.play(); if (pr) pr.catch(() => {}); }
});
// saiu da seção: volta ao mudo
new IntersectionObserver(es => {
  if (!es[0].isIntersecting && !vid.muted) { vid.muted = true; somBt.setAttribute("aria-pressed", "false"); somBt.firstChild.textContent = "Ouvir com som "; }
}).observe(sec);

(async () => {
  try { await document.fonts.load('400 200px "Bebas Neue"'); } catch (e) {}
  try { montar(); } catch (e) { console.warn("túnel sem WebGL", e); sec.classList.add("sem-3d"); return; }
  addEventListener("scroll", aoRolar, { passive: true });
  addEventListener("resize", () => { clearTimeout(tamanho.t); tamanho.t = setTimeout(tamanho, 120); });
  alvo = atual = progresso(); desenhar(true);
})();
