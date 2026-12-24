/* Escena 3D: cámara, luz, piel y tinta. No sabe nada de la interfaz. */
import * as T from './lib/three.min.js';
import { cargarCuerpo, normales, envolver, marco } from './cuerpo.js';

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
  luz('#fff', 2.5, -130, 120, 20); luz('#e9e4ff', .5, 120, 10, 60); luz('#8d6bff', 1.9, 150, 40, -240);

  // Piel
  const P = new Float32Array(malla.N * 3), N = new Float32Array(malla.N * 3), geo = new T.BufferGeometry();
  const at = (n, a, d) => { const b = new T.BufferAttribute(a, d); b.setUsage(T.DynamicDrawUsage); geo.setAttribute(n, b); return b; };
  const aP = at('position', P, 3), aN = at('normal', N, 3), aO = at('oclusion', new Float32Array(malla.N), 1), aR = at('ropa', new Float32Array(malla.N), 1), aZ = at('zona', new Float32Array(malla.N), 1);
  geo.setIndex(new T.BufferAttribute(malla.I, 1)); geo.boundingSphere = new T.Sphere(V(0, 90, 0), 150);
  const U = { brillo: { value: 0 } };
  const RUIDO = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float ru(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const piel = new T.MeshStandardMaterial({ color: '#d29f78', roughness: .56 });
  piel.onBeforeCompile = s => {
    s.uniforms.brillo = U.brillo;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float oclusion,ropa,zona;varying float vO,vR,vZ;varying vec3 vL;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vO=oclusion;vR=ropa;vZ=zona;vL=position;transformed+=objectNormal*.3*smoothstep(.42,.6,ropa);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vO,vR,vZ;varying vec3 vL;uniform float brillo;${RUIDO}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float tela=smoothstep(.5-fwidth(vR),.5+fwidth(vR),vR);
      float manchas=ru(vL*.35)*.6+ru(vL*1.1)*.4,poro=ru(vL*9.);
      diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2))),diffuseColor.rgb,.84);diffuseColor.rgb*=.95+.1*manchas;diffuseColor.rgb*=.97+.05*poro;
      diffuseColor.rgb*=pow(vec3(clamp(vO,0.,1.)),vec3(.72,.86,.92));            // la sombra de contacto tira a cálido, como en la piel
      float borde=smoothstep(.5,.51,vR)*(1.-smoothstep(.62,.64,vR));
      vec3 pano=mix(vec3(.022,.02,.028),vec3(.06,.052,.078),borde)*(.4+.6*vO);
      diffuseColor.rgb=mix(diffuseColor.rgb,pano,tela);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor+.12*(poro-.5),.92,tela);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float zs=smoothstep(.35,.65,vZ)*(1.-tela),orilla=smoothstep(.2,.5,vZ)*(1.-smoothstep(.5,.8,vZ))*(1.-tela);
      totalEmissiveRadiance+=vec3(.82,.42,.05)*(zs*.16+orilla*.5)*brillo;`);
  };
  const cuerpo = new T.Mesh(geo, piel); escena.add(cuerpo);
  // Suelo: sombra de contacto
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#000d'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const s = new T.Mesh(new T.PlaneGeometry(130, 80), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = -.2; escena.add(s); }

  // Tinta
  const tintas = new Map(), texturas = new Map(); let lista = [], elegido = null;
  function textura(d) {
    if (!texturas.has(d.id)) { const t = new T.CanvasTexture(d.lienzo); t.colorSpace = T.SRGBColorSpace; t.anisotropy = render.capabilities.getMaxAnisotropy(); texturas.set(d.id, t); }
    return texturas.get(d.id);
  }
  function materialTinta() {
    const m = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .55, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 });
    m.userData.u = { marca: { value: 0 }, lado: { value: new T.Vector2(1, 1) } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, m.userData.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ropa;varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=ropa;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;uniform float marca;uniform vec2 lado;')
        .replace('#include <map_fragment>', `if(vR>.5||vMapUv.x<0.||vMapUv.x>1.||vMapUv.y<0.||vMapUv.y>1.)discard;
          vec4 tx=texture2D(map,vMapUv);diffuseColor=vec4(tx.rgb,tx.a*.93);`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          vec2 e=min(vMapUv,1.-vMapUv)*lado;float m1=min(e.x,e.y),gr=max(fwidth(m1),.0001);
          float largo=e.x<e.y?vMapUv.y*lado.y:vMapUv.x*lado.x;
          float ln=(1.-smoothstep(gr*1.5,gr*2.5,m1))*step(.45,fract(largo/1.1))*marca;
          gl_FragColor=mix(gl_FragColor,vec4(1.,.71,.17,1.),ln);`);
    }; return m;
  }
  const medidas = t => t.d.asp >= 1 ? [t.cm, t.cm / t.d.asp] : [t.cm * t.d.asp, t.cm];
  function envolverUno(t, i) {
    let m = tintas.get(t.id);
    if (!m) { m = new T.Mesh(new T.BufferGeometry(), materialTinta()); m.frustumCulled = false; m.userData.id = t.id; tintas.set(t.id, m); escena.add(m); }
    const [w, h] = medidas(t), r = envolver(malla, P, N, t, w, h), n = r.src.length, p = new Float32Array(n * 3), q = new Float32Array(n * 3), ro = new Float32Array(n);
    r.src.forEach((v, j) => { for (let c = 0; c < 3; c++) { p[j * 3 + c] = P[v * 3 + c]; q[j * 3 + c] = N[v * 3 + c]; } ro[j] = aR.array[v]; if (t.esp) r.uv[j * 2] = 1 - r.uv[j * 2]; });
    m.geometry.dispose(); const g = m.geometry = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('uv', new T.BufferAttribute(r.uv, 2)); g.setAttribute('ropa', new T.BufferAttribute(ro, 1)); g.setIndex(r.idx);
    const tx = textura(t.d); if (m.material.map !== tx) { m.material.map = tx; m.material.needsUpdate = true; }
    m.renderOrder = i + 1; m.material.userData.u.lado.value.set(w, h); m.material.userData.u.marca.value = t.id === elegido ? 1 : 0;
  }
  function tatuajes(l, sel) {
    lista = l; elegido = sel; const vivos = new Set(l.map(t => t.id));
    for (const [id, m] of tintas) if (!vivos.has(id)) { escena.remove(m); m.geometry.dispose(); m.material.dispose(); tintas.delete(id); }
    l.forEach(envolverUno); pedir();
  }

  // Cuerpo: carga y transición
  let turno = 0, alto = 170;
  async function ponerCuerpo(id, sexo, animar = true) {
    const mio = ++turno, c = await cargarCuerpo(malla, id); if (mio !== turno) return false;
    aO.array.set(c.ao); aO.needsUpdate = true; aR.array.set(malla.ropa[sexo]); aR.needsUpdate = true; alto = malla.info.alturas[id];
    const de = P.slice(), paso = k => { for (let i = 0; i < P.length; i++) P[i] = de[i] + (c.P[i] - de[i]) * k; normales(malla, P, N); aP.needsUpdate = aN.needsUpdate = true; lista.forEach(envolverUno); pedir(); };
    if (!animar || quieto.matches) { paso(1); return true; }
    const t0 = performance.now();
    return new Promise(fin => { (function f() { if (mio !== turno) return fin(false); const k = Math.min(1, (performance.now() - t0) / 380); paso(k * k * (3 - 2 * k)); k < 1 ? requestAnimationFrame(f) : fin(true); })(); });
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
  function golpe(x, y) {
    rayo.setFromCamera(aNdc(x, y), cam); const h = rayo.intersectObject(cuerpo, false)[0]; if (!h) return null;
    const t = h.faceIndex, [A, B, C] = [0, 1, 2].map(q => V().fromArray(P, malla.I[t * 3 + q] * 3)), e1 = B.sub(A), e2 = C.sub(A), q = h.point.clone().sub(A);
    const a = e1.dot(e1), b = e1.dot(e2), c = e2.dot(e2), r = q.dot(e1), s = q.dot(e2), d = a * c - b * b || 1, fija = x => Math.min(1, Math.max(0, x));
    return { t, u: fija((c * r - b * s) / d), v: fija((a * s - b * r) / d), dist: h.distance, tela: aR.array[malla.I[t * 3]] > .5 };
  }
  function tintaEn(x, y, dist) {
    rayo.setFromCamera(aNdc(x, y), cam);
    const h = rayo.intersectObjects([...tintas.values()], false).filter(h => h.uv.x > 0 && h.uv.x < 1 && h.uv.y > 0 && h.uv.y < 1 && h.distance < dist + 1.5);
    return (h.find(q => q.object.userData.id === elegido) || h.sort((a, b) => b.object.renderOrder - a.object.renderOrder)[0])?.object.userData.id ?? null;
  }
  const pantalla = p => { const v = V(...p).project(cam), r = lienzo.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top]; };
  lienzo.addEventListener('pointerdown', e => {
    dedos.set(e.pointerId, 1); vuelo = null;
    if (dedos.size > 1) { if (gesto?.mueve) avisos.alSoltar(); gesto = null; control.enabled = true; return; }
    if (e.button) return;
    gesto = { x: e.clientX, y: e.clientY, id: e.pointerId };
    const g = elegido != null && golpe(e.clientX, e.clientY);
    if (g && tintaEn(e.clientX, e.clientY, g.dist) === elegido) {
      const [x, y] = pantalla(marco(malla, P, N, lista.find(t => t.id === elegido)).p);
      gesto.tinta = true; gesto.dx = x - e.clientX; gesto.dy = y - e.clientY; control.enabled = false; lienzo.setPointerCapture(e.pointerId);
    }
  });
  lienzo.addEventListener('pointermove', e => {
    if (!gesto) { if (e.pointerType === 'mouse' && !e.buttons) { const g = elegido != null && golpe(e.clientX, e.clientY); lienzo.style.cursor = g && tintaEn(e.clientX, e.clientY, g.dist) === elegido ? 'move' : ''; } return; }
    if (e.pointerId !== gesto.id) return;
    if (!gesto.mueve && Math.hypot(e.clientX - gesto.x, e.clientY - gesto.y) > 7) gesto.mueve = true;
    if (gesto.mueve && gesto.tinta) { const g = golpe(e.clientX + gesto.dx, e.clientY + gesto.dy); if (g && !g.tela) avisos.alArrastrar(g); }
  });
  const suelta = e => {
    dedos.delete(e.pointerId); if (!gesto || e.pointerId !== gesto.id) return; const g = gesto; gesto = null; control.enabled = true;
    if (g.mueve) { if (g.tinta) avisos.alSoltar(); return; }
    if (e.type === 'pointercancel') return;
    const h = golpe(e.clientX, e.clientY); avisos.alTocar(h, h && tintaEn(e.clientX, e.clientY, h.dist));
  };
  lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);

  // Cámara
  const control = new T.OrbitControls(cam, lienzo); let vuelo = null;
  Object.assign(control, { enableDamping: !quieto.matches, dampingFactor: .09, minDistance: 38, maxDistance: 620, minPolarAngle: .35, maxPolarAngle: 2.2, zoomSpeed: .9, screenSpacePanning: true });
  control.addEventListener('change', () => { const t = control.target; t.x = Math.max(-60, Math.min(60, t.x)); t.y = Math.max(0, Math.min(alto, t.y)); t.z = Math.max(-20, Math.min(20, t.z)); pedir(); });
  const encaja = (w, h, asp = cam.aspect) => Math.max(h / 2 / TAN, w / 2 / TAN / asp);
  function volar(blanco, dir, dist) {
    const o0 = control.target.clone(), r0 = cam.position.clone().sub(o0), esf = v => [v.length(), Math.atan2(v.x, v.z), Math.asin(Math.max(-1, Math.min(1, v.y / v.length())))];
    const a = esf(r0), b = esf(V(...dir)); b[0] = dist; let g = b[1] - a[1]; g = Math.atan2(Math.sin(g), Math.cos(g));
    vuelo = { t0: performance.now(), f: k => { const d = a[0] + (b[0] - a[0]) * k, y = a[1] + g * k, x = a[2] + (b[2] - a[2]) * k; control.target.lerpVectors(o0, blanco, k); cam.position.set(d * Math.cos(x) * Math.sin(y), d * Math.sin(x), d * Math.cos(x) * Math.cos(y)).add(control.target); } };
    if (quieto.matches) { vuelo.f(1); vuelo = null; } pedir();
  }
  const completo = asp => encaja(Math.max(100, alto * .62), alto * 1.27, asp);
  const VISTAS = { frente: [0, .02, 1], espalda: [0, .02, -1], izquierda: [1, .02, 0], derecha: [-1, .02, 0] };
  const base = z => z.replace(/-(izq|der)$/, '');
  const api = {
    malla, P, N, pantalla, golpe, ponerCuerpo, resaltar, tatuajes, medidas,
    ponerTono(c) { piel.color.set(c); pedir(); },
    vista(n) { volar(V(0, alto * .48, 0), VISTAS[n], completo()); },
    girarVista(n) { volar(control.target.clone(), VISTAS[n], cam.position.distanceTo(control.target)); },
    acercar(k) { const r = cam.position.clone().sub(control.target); volar(control.target.clone(), r.toArray(), Math.max(42, Math.min(completo() * 1.1, r.length() * k))); },
    enfocar(k, zona) {                                   // mira de frente el punto elegido
      const o = marco(malla, P, N, k), v = malla.info.zonas[zona].vista, d = o.n.map((x, i) => x * .75 + v[i] * .25); d[1] = Math.max(-.35, Math.min(.6, d[1]));
      volar(V(...o.p), d, DIST[base(zona)] * Math.max(1, .8 / cam.aspect));
    },
    asa(t) {                                             // esquina para agrandar y girar
      const o = marco(malla, P, N, t), [w, h] = medidas(t), hacia = V(...o.p).sub(cam.position).normalize(), c = pantalla(o.p);
      const e = pantalla(o.p.map((q, i) => q + (o.x[i] * w - o.y[i] * h) * .54)); let dx = e[0] - c[0], dy = e[1] - c[1]; const l = Math.hypot(dx, dy) || 1, m = Math.max(46, l) / l;
      return { c, e: [c[0] + dx * m, c[1] + dy * m], ve: hacia.dot(V(...o.n)) < -.12 };
    },
    foto(w, h, que, t) {                                 // imagen para la ficha
      const p0 = cam.position.clone(), o0 = control.target.clone(), a0 = cam.aspect, s = render.getSize(new T.Vector2()), pr = render.getPixelRatio(), sel = elegido, b0 = U.brillo.value; let d, o;
      if (que === 'cuerpo') { o = V(0, alto / 2, 0); const m = t ? marco(malla, P, N, t).n : [0, 0, 1]; d = V(m[0] * .6, .03, m[2] >= -.2 ? 1 : -1).normalize().multiplyScalar(completo(w / h)); }
      else { const m = marco(malla, P, N, t), [tw, th] = medidas(t), l = Math.hypot(tw, th) + 8; o = V(...m.p); d = V(...m.n); if (que === 'angulo') d.applyAxisAngle(V(0, 1, 0), m.n[0] > 0 ? -.75 : .75); d.y = Math.max(-.5, Math.min(.7, d.y)); d.normalize().multiplyScalar(encaja(l, l, w / h) + 6); }
      for (const m of tintas.values()) m.material.userData.u.marca.value = 0; U.brillo.value = 0;
      render.setPixelRatio(1); render.setSize(w, h, false); cam.aspect = w / h; cam.position.copy(o).add(d); cam.lookAt(o); cam.updateProjectionMatrix(); render.render(escena, cam);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(lienzo, 0, 0);
      cam.position.copy(p0); cam.lookAt(o0); cam.aspect = a0; cam.updateProjectionMatrix(); U.brillo.value = b0;
      if (sel != null && tintas.has(sel)) tintas.get(sel).material.userData.u.marca.value = 1;
      render.setPixelRatio(pr); render.setSize(s.x, s.y, false); render.render(escena, cam); return c;
    }
  };
  // Solo se dibuja cuando algo cambia
  let pendiente = false;
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(cuadro); } }
  let lento = 0, escala = Math.min(devicePixelRatio || 1, 2), previo = 0;
  function cuadro(ahora) {
    pendiente = false;
    if (vuelo) { const k = Math.min(1, (performance.now() - vuelo.t0) / 650); vuelo.f(1 - (1 - k) ** 3); if (k === 1) vuelo = null; pedir(); }
    if (control.update()) pedir();
    render.render(escena, cam); avisos.alPintar();
    // Si el equipo no llega, se baja la resolución antes que la fluidez
    const dt = ahora - previo; previo = ahora; if (dt > 45 && dt < 400) { if (++lento > 14 && escala > .8) { escala = Math.max(.8, escala * .75); lento = 0; render.setPixelRatio(escala); } } else if (dt < 30) lento = Math.max(0, lento - 1);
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
