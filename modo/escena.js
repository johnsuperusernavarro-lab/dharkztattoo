/* Escena 3D: cámara, luz, piel y tinta. No sabe nada de la interfaz. */
import * as T from './lib/three.min.js';
import { cargarCuerpo, cargarRopa, cargarHuesos, cargarPelo, peinar, normales, envolver, marco } from './cuerpo.js';
import { crearReposo, NH } from './reposo.js';

const V = (...a) => new T.Vector3(...a), quieto = matchMedia('(prefers-reduced-motion: reduce)');
const DIST = { cabeza: 85, cuello: 75, pecho: 105, abdomen: 110, espalda: 120, 'espalda-baja': 110, costado: 105, hombro: 80, brazo: 80, antebrazo: 80, mano: 62, muslo: 115, espinilla: 105, pantorrilla: 105, pie: 65 };
const FOV = 30, TAN = Math.tan(FOV / 2 * Math.PI / 180);

export function crearEscena(lienzo, malla, avisos) {
  const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.toneMapping = T.NeutralToneMapping; render.toneMappingExposure = 1.18;
  const escena = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 5, 1500);
  const pm = new T.PMREMGenerator(render); escena.environment = pm.fromScene(new T.RoomEnvironment(), .06).texture; escena.environmentIntensity = .3; pm.dispose();
  const luz = (c, i, x, y, z) => { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); cam.add(l); cam.add(l.target); l.target.position.set(0, 0, -100); return l; };
  escena.add(cam);                                       // las luces siguen a la cámara: ninguna vista queda a oscuras
  luz('#fff', 2.5, -130, 120, 20); luz('#e9e4ff', .5, 120, 10, 60); luz('#ff2bd6', 1.1, 150, 40, -240); luz('#00e5ff', 1, -150, 50, -240);   // contornos neón: rozan el borde y no cambian el tono de piel de frente

  // Piel
  const P = new Float32Array(malla.N * 3), N = new Float32Array(malla.N * 3), geo = new T.BufferGeometry();
  const at = (n, a, d) => { const b = new T.BufferAttribute(a, d); b.setUsage(T.DynamicDrawUsage); geo.setAttribute(n, b); return b; };
  const aP = at('position', P, 3), aN = at('normal', N, 3), aO = at('oclusion', new Float32Array(malla.N), 1), aR = at('cubre', new Float32Array(malla.N), 1), aPar = at('parpado', new Float32Array(malla.N * 3), 3), aH = at('hueso', new Uint8Array(malla.N * 4), 4), aW = at('peso', new Float32Array(malla.N * 4), 4), aZ = at('zona', new Float32Array(malla.N), 1);
  geo.setIndex(new T.BufferAttribute(malla.I, 1)); geo.boundingSphere = new T.Sphere(V(0, 90, 0), 150);
  const reposo = crearReposo(), U = { brillo: { value: 0 }, H: { value: reposo.H }, cierre: { value: .2 }, sonrisa: { value: 0 }, boca: { value: new T.Vector3(2.4, 1e4, 0) } };
  /* Todas las mallas (piel, tinta, tela, pelo, ojos) se doblan con los mismos huesos */
  function conHuesos(s) {
    s.uniforms.H = U.H;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 hueso,peso;uniform mat4 H[${NH}];`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      mat4 hB=H[int(hueso.x)]*peso.x+H[int(hueso.y)]*peso.y+H[int(hueso.z)]*peso.z+H[int(hueso.w)]*peso.w;objectNormal=mat3(hB)*objectNormal;`)
      .replace('#include <project_vertex>', `transformed=(hB*vec4(transformed,1.)).xyz;
      #include <project_vertex>`);
  }
  const RUIDO = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float ru(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const piel = new T.MeshStandardMaterial({ color: '#d29f78', roughness: .56 });
  piel.onBeforeCompile = s => {
    s.uniforms.brillo = U.brillo; s.uniforms.cierre = U.cierre; s.uniforms.sonrisa = U.sonrisa; s.uniforms.boca = U.boca; conHuesos(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float oclusion,cubre,zona;attribute vec3 parpado;uniform float cierre,sonrisa;uniform vec3 boca;varying float vO,vR,vZ;varying vec3 vL;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vO=oclusion;vR=cubre;vZ=zona;vL=position;transformed+=parpado*cierre;
      if(sonrisa>.001&&position.z>boca.z){                                 // sonrisa: suben las comisuras y un poco las mejillas
        vec2 dc=vec2(abs(position.x)-boca.x,position.y-boca.y),dm=dc-vec2(1.3,2.);float la=sign(position.x),co=exp(-dot(dc,dc)/1.5),me=exp(-dot(dm,dm)/2.2);
        transformed+=sonrisa*(vec3(la*.3,.5,-.12)*co+vec3(la*.05,.16,.2)*me);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vO,vR,vZ;varying vec3 vL;uniform float brillo;${RUIDO}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if(vR>.5)discard;                                                    // piel que nunca se ve, bajo la prenda
      float manchas=ru(vL*.35)*.6+ru(vL*1.1)*.4,poro=ru(vL*9.);
      diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2))),diffuseColor.rgb,.84);diffuseColor.rgb*=.95+.1*manchas;diffuseColor.rgb*=.97+.05*poro;
      diffuseColor.rgb*=pow(vec3(clamp(vO,0.,1.)),vec3(.72,.86,.92));            // la sombra de contacto tira a cálido, como en la piel`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor+=.12*(poro-.5);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float zs=smoothstep(.35,.65,vZ),orilla=smoothstep(.2,.5,vZ)*(1.-smoothstep(.5,.8,vZ));
      totalEmissiveRadiance+=vec3(.82,.42,.05)*(zs*.16+orilla*.5)*brillo;`);
  };
  const cuerpo = new T.Mesh(geo, piel); cuerpo.frustumCulled = false; escena.add(cuerpo);
  // Suelo: sombra de contacto
  const sombra = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#000d'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const s = new T.Mesh(new T.PlaneGeometry(130, 80), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = -.2; s.renderOrder = -7; escena.add(s); return s; })();

  // El estudio: una pared curva con hojas de flash y un suelo de concreto. Solo se ve la mitad del fondo, nunca tapa al cuerpo
  const lugar = new T.Group(); lugar.visible = false; escena.add(lugar);
  const foto1 = async n => { const i = new Image(); i.src = new URL('fondo/' + n, import.meta.url); await i.decode(); const t = new T.CanvasTexture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  async function decorar() {
    const chico = Math.min(innerWidth, innerHeight) * (devicePixelRatio || 1) < 1000 || render.capabilities.maxTextureSize < 4096, [pared, suelo] = await Promise.all([foto1(chico ? 'pared-m.webp' : 'pared.webp'), foto1('suelo.webp')]);
    pared.wrapS = T.RepeatWrapping; pared.repeat.x = -2; pared.offset.x = .12;
    const m = new T.MeshBasicMaterial({ map: pared, side: T.BackSide, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), s = new T.MeshBasicMaterial({ map: suelo, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const a = new T.Mesh(new T.CylinderGeometry(262, 262, 410, 72, 1, true), m), b = new T.Mesh(new T.CircleGeometry(262, 64), s); a.position.y = 204; b.rotation.x = -Math.PI / 2; b.position.y = -.6; a.renderOrder = -9; b.renderOrder = -8; lugar.add(a, b); lugar.visible = true;
    pasa(700, k => { m.opacity = s.opacity = k; });
  }

  // Prenda: malla propia con costuras y franja
  const tela = new T.MeshStandardMaterial({ color: '#4a2bd0', roughness: .84, side: T.DoubleSide }), prenda = new T.Mesh(new T.BufferGeometry(), tela); prenda.frustumCulled = false; escena.add(prenda);
  const uT = { hombre: { value: 1 } };
  tela.onBeforeCompile = s => {
    conHuesos(s); s.uniforms.hombre = uT.hombre;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 costura;attribute float oclusion;varying vec3 vC,vL;varying float vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=costura;vO=oclusion;vL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC,vL;varying float vO;uniform float hombre;' + RUIDO)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 hueso_=vec3(.83,.79,.87);float w1=fwidth(vC.x)+.001,w2=fwidth(vC.y)+.001,w3=fwidth(vC.z)+.001;
      float franja=hombre*(1.-smoothstep(1.1-w3,1.1+w3,vC.z)),cinto=hombre*(1.-smoothstep(3.2-w2,3.2+w2,vC.y));
      float ribete=(1.-hombre)*(1.-smoothstep(.4-w1,.4+w1,vC.x));
      diffuseColor.rgb=mix(diffuseColor.rgb,hueso_,max(franja*(1.-cinto),ribete));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.62*(.85+.3*step(.5,fract(atan(vL.z,vL.x)*26.))),cinto);   // cintura elástica
      float puntada=hombre*(1.-smoothstep(.06,.06+w1,abs(vC.x-1.5)))*step(.4,fract((vL.x+vL.z)*1.6))*(1.-cinto);
      diffuseColor.rgb=mix(diffuseColor.rgb,hueso_,puntada*.55);
      diffuseColor.rgb*=(.93+.1*ru(vL*7.))*(.28+.72*vO);
      if(!gl_FrontFacing)diffuseColor.rgb*=.3;`);
  };
  // Ojos
  const ojos = [0, 1].map(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#b9aca6'; x.fillRect(0, 0, 256, 128);
    const cx = 64, cy = 64; for (const [r, k] of [[17.5, '#120b08'], [15.6, '#3f2716'], [10.5, '#5c3a20'], [7.4, '#030202']]) { x.fillStyle = k; x.beginPath(); x.ellipse(cx, cy, r, r, 0, 0, 7); x.fill(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - 4, cy - 5, 2.2, 0, 7); x.fill();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const g = new T.SphereGeometry(1, 28, 20), n = g.attributes.position.count; g.setAttribute('hueso', new T.BufferAttribute(new Uint8Array(n * 4).fill(6), 4)); g.setAttribute('peso', new T.BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 ? 0 : 1), 4));
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: .18 })); m.material.onBeforeCompile = conHuesos; m.frustumCulled = false; m.userData.b = g.attributes.position.array.slice(); escena.add(m); return m;
  });
  // Pelo y cejas
  const colorPelo = new T.Color('#2b1a12'), melena = {};
  function materialPelo(img) {
    const t = new T.CanvasTexture(img); t.anisotropy = 4; const m = new T.MeshStandardMaterial({ map: t, color: colorPelo, roughness: .5, side: T.DoubleSide, alphaTest: .32, alphaToCoverage: true });
    m.onBeforeCompile = s => { conHuesos(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 pl=texture2D(map,vMapUv);diffuseColor.rgb*=.38+1.35*pl.r;diffuseColor.a=pl.a;'); };
    return m;
  }
  async function ponerPelo(sitio, n) {
    const v = melena[sitio] ||= { turno: 0 }, mio = ++v.turno, h = n ? await cargarPelo(n) : null; if (mio !== v.turno) return; if (v.m) { escena.remove(v.m); v.m.geometry.dispose(); v.m.material.map.dispose(); v.m.material.dispose(); v.m = null; }
    v.h = h; if (h) { const g = new T.BufferGeometry(), a = new T.BufferAttribute(new Float32Array(h.n * 3), 3); g.setAttribute('position', a); g.setAttribute('uv', new T.BufferAttribute(h.uv, 2)); g.setIndex(new T.BufferAttribute(h.I, 1)); g.setAttribute('hueso', new T.BufferAttribute(new Uint8Array(h.n * 4), 4)); g.setAttribute('peso', new T.BufferAttribute(new Float32Array(h.n * 4), 4)); v.m = new T.Mesh(g, materialPelo(h.img)); v.m.frustumCulled = false; v.m.visible = sitio !== 'pelo' || !apartado; escena.add(v.m); acomodar(v); }
    pedir();
  }
  function acomodar(v) {
    if (!v.m || !J) return; const g = v.m.geometry, p = g.attributes.position, h = g.attributes.hueso.array, w = g.attributes.peso.array, cuello = J[4][1]; peinar(v.h, P, p.array);
    for (let i = 0; i < v.h.n; i++) { const k = Math.min(1, Math.max(0, (p.array[i * 3 + 1] - cuello + 7) / 9)); h[i * 4] = 6; h[i * 4 + 1] = 5; w[i * 4] = .35 + .65 * k; w[i * 4 + 1] = .65 * (1 - k); }
    p.needsUpdate = g.attributes.hueso.needsUpdate = g.attributes.peso.needsUpdate = true; g.computeVertexNormals();
  }
  let apartado = false, J = null;
  function apartar(si) { apartado = si; if (melena.pelo?.m) melena.pelo.m.visible = !si; pedir(); }

  // Tinta
  const tintas = new Map(), texturas = new Map(); let lista = [], elegido = null;
  function textura(d) {
    if (!texturas.has(d.id)) { const t = new T.CanvasTexture(d.lienzo); t.colorSpace = T.SRGBColorSpace; t.anisotropy = render.capabilities.getMaxAnisotropy(); texturas.set(d.id, t); }
    return texturas.get(d.id);
  }
  function materialTinta() {
    const m = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .55, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 });
    m.userData.u = { marca: { value: 0 }, sello: { value: 1 }, lado: { value: new T.Vector2(1, 1) } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, m.userData.u); conHuesos(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cubre;varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=cubre;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;uniform float marca,sello;uniform vec2 lado;')
        .replace('#include <map_fragment>', `if(vR>.5||vMapUv.x<0.||vMapUv.x>1.||vMapUv.y<0.||vMapUv.y>1.)discard;
          vec4 tx=texture2D(map,vMapUv);diffuseColor=vec4(tx.rgb,tx.a*.93);
          float lj=length(vMapUv-.5)*1.42;diffuseColor.a*=1.-smoothstep(sello*2.2-.12,sello*2.2+.02,lj);   // el stencil violeta se extiende y luego se vuelve tinta
          diffuseColor.rgb=mix(vec3(.16,.05,.72),diffuseColor.rgb,smoothstep(.55,1.,sello));`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          vec2 e=min(vMapUv,1.-vMapUv)*lado;float m1=min(e.x,e.y),gr=max(fwidth(m1),.0001);
          float largo=e.x<e.y?vMapUv.y*lado.y:vMapUv.x*lado.x;
          float ln=(1.-smoothstep(gr*1.5,gr*2.5,m1))*step(.45,fract(largo/1.1))*marca;
          gl_FragColor=mix(gl_FragColor,vec4(.97,.86,.01,1.),ln);`);
    }; return m;
  }
  const medidas = t => t.d.asp >= 1 ? [t.cm, t.cm / t.d.asp] : [t.cm * t.d.asp, t.cm];
  function envolverUno(t, i) {
    let m = tintas.get(t.id);
    if (!m) { m = new T.Mesh(new T.BufferGeometry(), materialTinta()); m.frustumCulled = false; m.userData.id = t.id; tintas.set(t.id, m); escena.add(m); }
    const [w, h] = medidas(t), r = envolver(malla, P, N, t, w, h), n = r.src.length, p = new Float32Array(n * 3), q = new Float32Array(n * 3), ro = new Float32Array(n), hu = new Uint8Array(n * 4), pe = new Float32Array(n * 4);
    r.src.forEach((v, j) => { for (let c = 0; c < 3; c++) { p[j * 3 + c] = P[v * 3 + c]; q[j * 3 + c] = N[v * 3 + c]; } ro[j] = aR.array[v]; for (let c = 0; c < 4; c++) { hu[j * 4 + c] = aH.array[v * 4 + c]; pe[j * 4 + c] = aW.array[v * 4 + c]; } if (t.esp) r.uv[j * 2] = 1 - r.uv[j * 2]; });
    m.geometry.dispose(); const g = m.geometry = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('uv', new T.BufferAttribute(r.uv, 2)); g.setAttribute('cubre', new T.BufferAttribute(ro, 1)); g.setAttribute('hueso', new T.BufferAttribute(hu, 4)); g.setAttribute('peso', new T.BufferAttribute(pe, 4)); g.setIndex(r.idx);
    const tx = textura(t.d); if (m.material.map !== tx) { m.material.map = tx; m.material.needsUpdate = true; }
    m.renderOrder = i + 1; m.material.userData.u.lado.value.set(w, h); m.material.userData.u.marca.value = t.id === elegido && !vivo() ? 1 : 0;
  }
  /* Animaciones cortas: f recibe 0..1 */
  const pasos = new Set();
  function pasa(ms, f, espera = 0) { if (quieto.matches) { f(1); pedir(); return Promise.resolve(); } return new Promise(fin => { pasos.add({ t0: performance.now() + espera, ms, f, fin }); f(0); pedir(); }); }
  function sellar(m, espera) { const u = m.material.userData.u.sello, n = m.userData.pase = (m.userData.pase || 0) + 1; pasa(950, k => { if (m.userData.pase === n) u.value = k; }, espera); }
  function tatuajes(l, sel) {
    if (acto?.t && !l.includes(acto.t)) corta(false); if (sel != null) despertar(); lista = l; elegido = sel; const vivos = new Set(l.map(t => t.id));
    for (const [id, m] of tintas) if (!vivos.has(id)) { tintas.delete(id); m.material.userData.u.marca.value = 0; m.userData.pase = -1; pasa(260, k => { m.material.userData.u.sello.value = .5 * (1 - k); }).then(() => { escena.remove(m); m.geometry.dispose(); m.material.dispose(); }); }
    l.forEach((t, i) => { const m = tintas.get(t.id), otro = m && m.userData.d !== t.d.id; envolverUno(t, i); const n = tintas.get(t.id); n.userData.d = t.d.id; if (!m) sellar(n, 330); else if (otro) sellar(n, 120); }); pedir();
  }

  // Cuerpo: carga y transición
  let turno = 0, alto = 170;
  async function ponerCuerpo(id, sexo, animar = true) {
    const mio = ++turno, [c, ropa] = await Promise.all([cargarCuerpo(malla, id), cargarRopa(malla, id[0])]); if (mio !== turno) return false;
    aO.array.set(c.ao); aO.needsUpdate = true; aR.array.set(malla.cubre[sexo]); aR.needsUpdate = true; alto = malla.info.alturas[id];
    const de = P.slice(), g = prenda.geometry, misma = prenda.userData.s === id[0], n = ropa.cerca.length, Jd = J, Jn = malla.info.huesos[id];
    if (!misma) {                                        // otra prenda: otra malla
      g.dispose(); const h = prenda.geometry = new T.BufferGeometry(); prenda.userData.s = id[0]; uT.hombre.value = id[0] === 'm' ? 1 : 0; tela.side = T.DoubleSide;
      h.setAttribute('position', new T.BufferAttribute(c.G.slice(), 3)); h.setIndex(new T.BufferAttribute(ropa.I, 1)); h.setAttribute('costura', new T.BufferAttribute(ropa.M, 3)); h.setAttribute('oclusion', new T.BufferAttribute(new Float32Array(n), 1));
      h.setAttribute('hueso', new T.BufferAttribute(new Uint8Array(n * 4), 4)); h.setAttribute('peso', new T.BufferAttribute(new Float32Array(n * 4), 4)); prenda.userData.cerca = ropa.cerca; pesosPrenda();
    }
    const G = prenda.geometry, aG = G.attributes.position, deG = misma ? aG.array.slice() : null; G.attributes.oclusion.array.set(c.aoG); G.attributes.oclusion.needsUpdate = true;
    const paso = k => {
      for (let i = 0; i < P.length; i++) P[i] = de[i] + (c.P[i] - de[i]) * k; normales(malla, P, N); aP.needsUpdate = aN.needsUpdate = true;
      // si cambia de prenda, la nueva viaja pegada a la piel mientras el cuerpo se transforma
      if (deG) for (let i = 0; i < n * 3; i++) aG.array[i] = deG[i] + (c.G[i] - deG[i]) * k; else for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const v = ropa.cerca[i] * 3 + q; aG.array[i * 3 + q] = c.G[i * 3 + q] + P[v] - c.P[v]; }
      aG.needsUpdate = true; G.computeVertexNormals(); J = Jd ? Jn.map((a, i) => Array.isArray(a) ? a.map((x, q) => Jd[i][q] + (x - Jd[i][q]) * k) : Jd[i] + (a - Jd[i]) * k) : Jn; reposo.articulaciones(J); U.boca.value.set(J[9][0] * .86, J[9][1] - J[9][0] * 2.3, J[9][2] - 4);
      ojos.forEach((m, i) => { const o = J[9 + i], r = J[11] * .99, p = m.geometry.attributes.position; for (let q = 0; q < p.array.length; q++) p.array[q] = m.userData.b[q] * r + o[q % 3]; p.needsUpdate = true; });
      Object.values(melena).forEach(acomodar); lista.forEach(envolverUno); pedir();
    };
    if (!animar || quieto.matches) { paso(1); return true; }
    const t0 = performance.now();
    return new Promise(fin => { (function f() { if (mio !== turno) return fin(false); const k = Math.min(1, (performance.now() - t0) / 380); paso(k * k * (3 - 2 * k)); k < 1 ? requestAnimationFrame(f) : fin(true); })(); });
  }

  function pesosPrenda() { const g = prenda.geometry, c = prenda.userData.cerca; if (!c) return; const h = g.attributes.hueso, w = g.attributes.peso; c.forEach((v, i) => { for (let k = 0; k < 4; k++) { h.array[i * 4 + k] = aH.array[v * 4 + k]; w.array[i * 4 + k] = aW.array[v * 4 + k]; } }); h.needsUpdate = w.needsUpdate = true; }
  // Hasta que llegan los huesos, todo cuelga del hueso fijo
  for (let i = 0; i < malla.N; i++) aW.array[i * 4] = 1;
  let conPesos = false;
  cargarHuesos(malla).then(h => { aH.array.set(h.I); aW.array.set(h.K); aPar.array.set(h.parpado); aH.needsUpdate = aW.needsUpdate = aPar.needsUpdate = true; pesosPrenda(); lista.forEach(envolverUno); conPesos = true; pedir(); }).catch(() => { });

  // Reposo: se anima solo cuando nadie está trabajando sobre el cuerpo
  const ESPERA = 5000; let actividad = performance.now(), prueba = null, acto = null;
  const vivo = () => reposo.fuerza > .03;
  function despertar() { actividad = performance.now(); pedir(); }
  function quietoYa() { U.sonrisa.value = 0; reposo.fuerza = 0; reposo.poner(0); U.cierre.value = .2; }
  function animar(ahora, dt) {
    const libre = conPesos && !quieto.matches && !document.hidden && !pausa, toca = !gesto && !arrastreAsa && (elegido == null ? ahora - actividad > 900 : ahora - actividad > ESPERA), antes = vivo();
    const lejos = Math.min(1, Math.max(.35, cam.position.distanceTo(control.target) / 260)), enActo = libre && acto?.en, meta = prueba ?? (enActo ? 1 : libre && toca ? lejos : 0), f = reposo.fuerza;
    reposo.fuerza = meta > f ? Math.min(meta, f + dt * (enActo ? 3.2 : .9)) : Math.max(meta, f - dt * 5); reposo.poner(ahora / 1000); U.sonrisa.value = reposo.sonrisa; sombra.material.opacity = 1 - Math.min(.65, (reposo.alto || 0) / 110); U.cierre.value = Math.max(.2 + .16 * reposo.sonrisa, reposo.cierre);   // párpado relajado
    if (antes !== vivo()) for (const [id, m] of tintas) m.material.userData.u.marca.value = id === elegido && !vivo() ? 1 : 0;
    return libre || reposo.fuerza > 0;
  }
  let arrastreAsa = false, pausa = false;

  /* Reacción: la cámara se abre para ver cara y tatuaje, el personaje asiente y la cámara vuelve.
     Cualquier toque la corta: nunca hace esperar a quien quiere seguir ajustando. */
  let propio = false;
  const vuela = f => { propio = true; f(); propio = false; };
  function reacciona(n, { t = null, espera = 0, camara = false, truco = false } = {}) {
    corta(false); if (acto || quieto.matches || !conPesos) return false;
    const a = acto = { t, n, camara, truco, en: false, nace: performance.now() };
    a.reloj = setTimeout(() => {
      if (acto !== a || t && !lista.includes(t) || pausa || document.hidden || gesto || arrastreAsa) { if (acto === a) acto = null; return; }
      a.en = true; if (truco) vuela(() => volar(V(0, alto * (n === 'mortal' ? .66 : .53), 0), n === 'mortal' ? [.8, .05, .6] : [.12, .04, .99], completo() * (n === 'mortal' ? 1.52 : 1.12), 650)); else if (camara) vuela(() => encuadra(t)); reposo.pide(n, true); pedir();
      if (t && melena.pelo?.m && !/^(cabeza|cuello)/.test(malla.zonaDe(t.t))) melena.pelo.m.visible = true;
      a.reloj = setTimeout(() => { if (acto === a) corta(true, 900, true); }, reposo.dura(n) + 60);
    }, espera); return true;
  }
  function corta(volver, ms = 620, ya = false) {         // una voltereta no se deja a medias
    const a = acto; if (!a || a.en && a.n === 'mortal' && !ya) return false; acto = null; clearTimeout(a.reloj); if (!a.en) return false;
    reposo.corta(); if (melena.pelo?.m) melena.pelo.m.visible = !apartado; despertar();
    if (volver && a.truco) vuela(() => volar(V(0, alto * .48, 0), VISTAS.frente, completo(), ms));
    if (volver && a.camara && lista.includes(a.t)) vuela(() => enfoca(a.t, malla.zonaDe(a.t.t), ms));
    return a.camara;
  }
  function encuadra(t) {                                 // de la cabeza al tatuaje, en tres cuartos
    const o = marco(malla, P, N, t), [x, y] = o.p, atras = o.n[2] < -.45, techo = alto + 15, suelo = Math.min(y - medidas(t)[1] / 2 - 22, techo - 82), brazo = /brazo|mano/.test(malla.zonaDe(t.t));
    volar(V(x * .22, (techo + suelo) / 2, 0), atras ? [.62, .06, -.78] : [(Math.sign(x) || 1) * (Math.abs(x) > 6 ? .34 : .2), .04, .94], encaja(brazo ? 92 : 64, techo - suelo), 760);
  }

  // Zona resaltada
  let pulso = 0;
  function resaltar(zona) {
    aZ.array.fill(0);
    if (zona) { const z = malla.info.zonas[zona].i; for (let i = 0; i < malla.Q.length; i++) if (malla.zona[i >> 4] === z) aZ.array[malla.Q[i]] = 1; }
    aZ.needsUpdate = true; cancelAnimationFrame(pulso); if (!zona) { U.brillo.value = 0; return pedir(); }
    const t0 = performance.now(); (function f() { const t = (performance.now() - t0) / 1000; U.brillo.value = quieto.matches ? 1 : 1 + 1.4 * Math.exp(-t * 3) * Math.cos(t * 9); pedir(); if (t < 1.6 && !quieto.matches) pulso = requestAnimationFrame(f); })();
  }

  // Punteros antes que los controles: decidimos si se mueve la tinta o la cámara
  const rayo = new T.Raycaster(), dedos = new Map(); let gesto = null;
  const aNdc = (x, y) => { const r = lienzo.getBoundingClientRect(); return new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); };
  const geoRayo = new T.BufferGeometry(), aRayo = new T.BufferAttribute(new Float32Array(malla.N * 3), 3); geoRayo.setAttribute('position', aRayo); geoRayo.setIndex(geo.index); geoRayo.boundingSphere = geo.boundingSphere; const doblado = new T.Mesh(geoRayo, piel);
  function golpe(x, y) {
    rayo.setFromCamera(aNdc(x, y), cam); let m = cuerpo, B = P;
    if (reposo.fuerza > 0) {                             // el cuerpo está en pleno gesto: se busca sobre la postura real
      m = doblado; B = aRayo.array; const H = reposo.H.map(h => h.elements), I = aH.array, W = aW.array;
      for (let i = 0; i < malla.N; i++) { const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const w = W[k]; if (!w) continue; const h = H[I[k]]; X += w * (h[0] * a + h[4] * b + h[8] * c + h[12]); Y += w * (h[1] * a + h[5] * b + h[9] * c + h[13]); Z += w * (h[2] * a + h[6] * b + h[10] * c + h[14]); } B[i * 3] = X; B[i * 3 + 1] = Y; B[i * 3 + 2] = Z; }
    }
    const h = rayo.intersectObject(m, false)[0]; if (!h) return null; const ropa = rayo.intersectObject(prenda, false)[0];
    const t = h.faceIndex, [A, B1, C] = [0, 1, 2].map(q => V().fromArray(B, malla.I[t * 3 + q] * 3)), e1 = B1.sub(A), e2 = C.sub(A), q = h.point.clone().sub(A);
    const a = e1.dot(e1), b = e1.dot(e2), c = e2.dot(e2), r = q.dot(e1), s = q.dot(e2), d = a * c - b * b || 1, fija = x => Math.min(1, Math.max(0, x));
    return { t, u: fija((c * r - b * s) / d), v: fija((a * s - b * r) / d), tela: !!ropa && ropa.distance < h.distance + .3 || aR.array[malla.I[t * 3]] > .5 };
  }
  function tintaEn(k) {                                  // qué tatuaje cubre ese punto de la piel
    const o = marco(malla, P, N, { ...k, a: 1, b: 0 }), n = V(...o.n); rayo.set(V(...o.p).addScaledVector(n, 1.2), n.negate());
    const h = rayo.intersectObjects([...tintas.values()], false).filter(h => h.uv.x > 0 && h.uv.x < 1 && h.uv.y > 0 && h.uv.y < 1 && h.distance < 2.4);
    return (h.find(q => q.object.userData.id === elegido) || h.sort((a, b) => b.object.renderOrder - a.object.renderOrder)[0])?.object.userData.id ?? null;
  }
  const pantalla = p => { const v = V(...p).project(cam), r = lienzo.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top]; };
  lienzo.addEventListener('pointerdown', e => {
    if (acto && !acto.truco && corta(true, 380)) { dedos.set(e.pointerId, 1); e.stopImmediatePropagation(); return; }   // el toque solo cierra la reacción
    dedos.set(e.pointerId, 1); vuelo = null; if (elegido != null) despertar();
    if (dedos.size > 1) { if (gesto?.mueve) avisos.alSoltar(); gesto = null; control.enabled = true; return; }
    if (e.button) return;
    gesto = { x: e.clientX, y: e.clientY, id: e.pointerId };
    const g = elegido != null && golpe(e.clientX, e.clientY);
    if (g && !g.tela && tintaEn(g) === elegido) {
      const [x, y] = pantalla(marco(malla, P, N, lista.find(t => t.id === elegido)).p);
      despertar(); gesto.tinta = true; gesto.dx = x - e.clientX; gesto.dy = y - e.clientY; control.enabled = false; lienzo.setPointerCapture(e.pointerId);
    }
  });
  lienzo.addEventListener('pointermove', e => {
    if (elegido != null) despertar();
    if (!gesto) { if (e.pointerType === 'mouse' && !e.buttons) { const g = elegido != null && golpe(e.clientX, e.clientY); lienzo.style.cursor = g && !g.tela && tintaEn(g) === elegido ? 'move' : ''; } return; }
    if (e.pointerId !== gesto.id) return;
    if (!gesto.mueve && Math.hypot(e.clientX - gesto.x, e.clientY - gesto.y) > 7) gesto.mueve = true;
    if (gesto.mueve && gesto.tinta) { const g = golpe(e.clientX + gesto.dx, e.clientY + gesto.dy); if (g && !g.tela) avisos.alArrastrar(g); }
  });
  const suelta = e => {
    dedos.delete(e.pointerId); if (!gesto || e.pointerId !== gesto.id) return; const g = gesto; gesto = null; control.enabled = true;
    if (g.mueve) { if (g.tinta) avisos.alSoltar(); return; }
    if (e.type === 'pointercancel') return;
    const h = golpe(e.clientX, e.clientY); avisos.alTocar(h, h && !h.tela ? tintaEn(h) : null);
  };
  lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);

  // Cámara
  const control = new T.OrbitControls(cam, lienzo); let vuelo = null;
  Object.assign(control, { enableDamping: !quieto.matches, dampingFactor: .09, minDistance: 38, maxDistance: 620, minPolarAngle: .35, maxPolarAngle: 2.2, zoomSpeed: .9, screenSpacePanning: true });
  control.addEventListener('change', () => { const t = control.target; t.x = Math.max(-60, Math.min(60, t.x)); t.y = Math.max(0, Math.min(alto, t.y)); t.z = Math.max(-20, Math.min(20, t.z)); pedir(); });
  const encaja = (w, h, asp = cam.aspect) => Math.max(h / 2 / TAN, w / 2 / TAN / asp);
  function volar(blanco, dir, dist, ms = 650) {
    if (!propio && !acto?.truco) corta(false);
    const o0 = control.target.clone(), r0 = cam.position.clone().sub(o0), esf = v => [v.length(), Math.atan2(v.x, v.z), Math.asin(Math.max(-1, Math.min(1, v.y / v.length())))];
    const a = esf(r0), b = esf(V(...dir)); b[0] = dist; let g = b[1] - a[1]; g = Math.atan2(Math.sin(g), Math.cos(g));
    vuelo = { ms, t0: performance.now(), f: k => { const d = a[0] + (b[0] - a[0]) * k, y = a[1] + g * k, x = a[2] + (b[2] - a[2]) * k; control.target.lerpVectors(o0, blanco, k); cam.position.set(d * Math.cos(x) * Math.sin(y), d * Math.sin(x), d * Math.cos(x) * Math.cos(y)).add(control.target); } };
    if (quieto.matches) { vuelo.f(1); vuelo = null; } pedir();
  }
  const completo = asp => encaja(Math.max(100, alto * .62), alto * 1.27, asp);
  const VISTAS = { frente: [0, .02, 1], espalda: [0, .02, -1], izquierda: [1, .02, 0], derecha: [-1, .02, 0] };
  const base = z => z.replace(/-(izq|der)$/, '');
  function enfoca(k, zona, ms) {                         // mira de frente el punto elegido
    if (!propio) corta(false);
    const o = marco(malla, P, N, k), v = malla.info.zonas[zona].vista, d = o.n.map((x, i) => x * .75 + v[i] * .25); d[1] = Math.max(-.35, Math.min(.6, d[1]));
    volar(V(...o.p), d, DIST[base(zona)] * Math.max(1, .8 / cam.aspect), ms);
  }
  const tapaPelo = t => /^(cabeza|cuello|espalda$|hombro|pecho)/.test(malla.zonaDe(t.t));
  document.addEventListener('visibilitychange', () => pedir());
  const api = {
    decorar, pide(n) { reposo.pide(n); }, set pausa(v) { if (v) corta(true, 0, true); pausa = v; despertar(); },
    entrada() { const c = completo(); if (quieto.matches) return; control.target.set(0, alto * .55, 0); cam.position.set(-c * 1.15, alto * .75, c * .7); volar(V(0, alto * .48, 0), [.28, .03, .96], c, 1300); reacciona('saluda', { espera: 1100 }); },
    giro(w, h, a, paño) { sombra.visible = false; tela.color.set(paño); reposo.fuerza = 1; reposo.poner(.6); U.cierre.value = .2; return api.foto(w, h, a); },
    tapaPelo,
    malla, P, N, pantalla, golpe, despertar, apartar, ponerPelo, asaEnUso(v) { if (v) corta(false); arrastreAsa = v; despertar(); }, get vivo() { return vivo(); },
    colorPelo(c) { colorPelo.set(c); for (const v of Object.values(melena)) v.m?.material.color.set(c); pedir(); }, probar(f, t) { prueba = f; if (t != null) { reposo.fuerza = f; } pedir(); }, ponerCuerpo, resaltar, tatuajes, medidas,
    ponerTono(c) { piel.color.set(c); pedir(); },
    vista(n) { volar(V(0, alto * .48, 0), VISTAS[n], completo()); },
    girarVista(n) { volar(control.target.clone(), VISTAS[n], cam.position.distanceTo(control.target)); },
    acercar(k) { const r = cam.position.clone().sub(control.target); volar(control.target.clone(), r.toArray(), Math.max(42, Math.min(completo() * 1.1, r.length() * k))); },
    enfocar: (k, zona) => enfoca(k, zona),
    /* Estrena tatuaje: espera a que la tinta termine de asentarse */
    estrena(t, n) { if (!reposo.gustos.includes(n)) reposo.gustos.push(n); reacciona(n, { t, espera: 1380, camara: true }); },
    /* Estrena peinado: asiente donde esté; si la cara no se ve, la cámara la busca y se queda */
    peina() {
      const r = lienzo.getBoundingClientRect(), [x, y] = pantalla([0, J[9][1], J[9][2]]); if (!(x > r.left && x < r.right && y > r.top && y < r.bottom)) volar(V(0, alto * .86, 0), [.2, .03, .97], encaja(50, alto * .4), 600);
      reacciona('gustaPelo', { espera: 420 });
    },
    /* Lo llama el panel. Se ignora el mismo clic que la provocó */
    /* Trucos secretos: devuelve si empezó. El baile se detiene al pedirlo otra vez */
    truco(n) { if (acto?.truco && acto.n === n) { corta(true); return false; } return reacciona(n, { truco: true }); },
    interrumpe() { if (acto && !acto.truco && performance.now() - acto.nace > 150) corta(true, 380); },
    asa(t) {                                             // esquina para agrandar y girar
      const o = marco(malla, P, N, t), [w, h] = medidas(t), hacia = V(...o.p).sub(cam.position).normalize(), c = pantalla(o.p);
      const e = pantalla(o.p.map((q, i) => q + (o.x[i] * w - o.y[i] * h) * .54)); let dx = e[0] - c[0], dy = e[1] - c[1]; const l = Math.hypot(dx, dy) || 1, m = Math.max(46, l) / l;
      return { c, e: [c[0] + dx * m, c[1] + dy * m], ve: !vivo() && hacia.dot(V(...o.n)) < -.12 };
    },
    foto(w, h, que, t) {                                 // imagen para la ficha
      const p0 = cam.position.clone(), o0 = control.target.clone(), a0 = cam.aspect, s = render.getSize(new T.Vector2()), pr = render.getPixelRatio(), sel = elegido, b0 = U.brillo.value, pv = melena.pelo?.m?.visible; let d, o; const sitio = lugar.visible; lugar.visible = false; if (typeof que !== 'number') quietoYa();
      for (const m of tintas.values()) { m.userData.pase = -1; m.material.userData.u.sello.value = 1; }
      if (typeof que === 'number') { o = V(0, alto * .497, 0); d = V(Math.sin(que), .06, Math.cos(que)).normalize().multiplyScalar(alto * .55 / TAN); }
      else if (que === 'cuerpo') { o = V(0, alto / 2, 0); const m = t ? marco(malla, P, N, t).n : [0, 0, 1]; d = V(m[0] * .6, .03, m[2] >= -.2 ? 1 : -1).normalize().multiplyScalar(completo(w / h)); }
      else { const m = marco(malla, P, N, t), [tw, th] = medidas(t), l = Math.hypot(tw, th) + 8; o = V(...m.p); d = V(...m.n); if (que === 'angulo') d.applyAxisAngle(V(0, 1, 0), m.n[0] > 0 ? -.75 : .75); d.y = Math.max(-.5, Math.min(.7, d.y)); d.normalize().multiplyScalar(encaja(l, l, w / h) + 6); }
      if (melena.pelo?.m) melena.pelo.m.visible = que !== 'cerca' && que !== 'angulo' || !tapaPelo(t);
      for (const m of tintas.values()) m.material.userData.u.marca.value = 0; U.brillo.value = 0;
      render.setPixelRatio(1); render.setSize(w, h, false); cam.aspect = w / h; cam.position.copy(o).add(d); cam.lookAt(o); cam.updateProjectionMatrix(); render.render(escena, cam);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(lienzo, 0, 0);
      lugar.visible = sitio; cam.position.copy(p0); cam.lookAt(o0); cam.aspect = a0; cam.updateProjectionMatrix(); U.brillo.value = b0;
      if (melena.pelo?.m) melena.pelo.m.visible = pv;
      if (sel != null && tintas.has(sel)) tintas.get(sel).material.userData.u.marca.value = 1;
      render.setPixelRatio(pr); render.setSize(s.x, s.y, false); render.render(escena, cam); return c;
    }
  };
  // Solo se dibuja cuando algo cambia
  let pendiente = false, sucio = true, mueve = false;
  const agenda = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(cuadro); } };
  function pedir() { sucio = true; agenda(); }
  let reloj = performance.now(), lento = 0, escala = Math.min(devicePixelRatio || 1, 2), previo = 0;
  function cuadro(ahora) {
    pendiente = false; if (!vuelo && !gesto && !acto?.en && !arrastreAsa && !mueve && !pasos.size && ahora - reloj < 30) return agenda();   // en reposo bastan 30 cuadros por segundo
    const lapso = Math.min(.1, (ahora - reloj) / 1000), sigue = animar(ahora, lapso), toca = sucio || reposo.fuerza > 0; reloj = ahora; sucio = false; if (sigue) agenda();
    for (const p of pasos) { const k = Math.min(1, Math.max(0, (performance.now() - p.t0) / p.ms)); p.f(k); if (k === 1) { pasos.delete(p); p.fin(); } } if (pasos.size) pedir();
    if (vuelo) { const k = Math.min(1, (performance.now() - vuelo.t0) / vuelo.ms); vuelo.f(1 - (1 - k) ** 3); if (k === 1) vuelo = null; pedir(); }
    mueve = control.update(); if (mueve) pedir();
    if (!toca && !sucio) return;                         // nada cambió: no se gasta batería
    render.render(escena, cam); avisos.alPintar();
    // Si el equipo no llega, se baja la resolución antes que la fluidez
    const dt = ahora - previo; previo = ahora; if (dt > 45 && dt < 400) { if (++lento > 14 && escala > .8) { escala = Math.max(.8, escala * .75); lento = 0; render.setPixelRatio(escala); } } else if (dt < 36) lento = Math.max(0, lento - 1);
  }
  let primera = true;
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = lienzo.parentElement; if (!w || !h) return;
    render.setPixelRatio(escala); render.setSize(w, h, false); const antes = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix();
    if (primera) { primera = false; control.target.set(0, alto * .48, 0); cam.position.set(completo() * .28, alto * .48 + 8, completo() * .96); }
    else if (Math.abs(antes - cam.aspect) > .01) { const r = cam.position.clone().sub(control.target); cam.position.copy(control.target).add(r.multiplyScalar(Math.max(1, .8 / cam.aspect) / Math.max(1, .8 / antes))); }
    render.render(escena, cam); pedir();
  }).observe(lienzo.parentElement);
  return api;
}
