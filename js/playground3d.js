import * as THREE from 'three';
import { reduced, coarse, state } from './core.js';

const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

// Procedural studio environment: dark room, softboxes, one orange strip, one acid kicker.
function makeEnv(renderer) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#1b1b1c'); bg.addColorStop(.5, '#2c2d2f'); bg.addColorStop(.52, '#0c0c0c'); bg.addColorStop(1, '#161616');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
  const box = (x, y, w, h, col, blur) => { g.save(); g.shadowColor = col; g.shadowBlur = blur; g.fillStyle = col; g.fillRect(x, y, w, h); g.restore(); };
  box(120, 70, 200, 120, '#ffffff', 40);
  box(560, 40, 260, 90, '#f4f4f0', 50);
  box(900, 90, 70, 200, '#e8e8e8', 30);
  box(330, 215, 40, 150, '#FF5A1F', 40);
  box(740, 230, 16, 120, '#D9FF00', 24);
  box(0, 300, 1024, 6, '#BFC1C3', 10);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromEquirectangular(tex).texture;
  tex.dispose(); pm.dispose();
  return env;
}

// Deformable metal material. Uniforms are shared so one control drives all shapes.
function makeMaterial(kind, U, opts = {}) {
  let m;
  if (kind === 'wire') m = new THREE.MeshBasicMaterial({ color: 0xFF5A1F, wireframe: true });
  else if (kind === 'chalk') m = new THREE.MeshStandardMaterial({ color: 0xF1F0EA, metalness: 0.0, roughness: 0.55, envMapIntensity: 0.9 });
  else m = new THREE.MeshStandardMaterial({ color: opts.color || 0xdfe1e3, metalness: 1, roughness: opts.rough ?? 0.17, envMapIntensity: 1.35 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform vec3 uMouse; uniform float uAmt; uniform float uPulse; uniform float uTwist; uniform float uNoise;
${NOISE}
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}`)
      .replace('#include <beginnormal_vertex>', kind === 'wire' ? '#include <beginnormal_vertex>' : `#include <beginnormal_vertex>
objectNormal = rotY(objectNormal, position.y*uTwist);`)
      .replace('#include <begin_vertex>', `vec3 transformed = rotY(position, position.y*uTwist);
float dm = distance(transformed, uMouse);
float nz = snoise(transformed*0.85 + vec3(0.0,uTime*0.35,uTime*0.2));
float push = exp(-dm*dm*0.45);
float rip = uPulse*sin(dm*5.0-uTime*9.0)*exp(-dm*0.55);
transformed += normal*(nz*uNoise*uAmt + push*uAmt*0.55 + rip*0.35);`);
  };
  return m;
}

function makeRenderer(canvas, maxDpr) {
  try {
    const r = new THREE.WebGLRenderer({ canvas, antialias: !coarse, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.outputColorSpace = THREE.SRGBColorSpace;
    return r;
  } catch (e) { return null; }
}

function visibility(el, cb, margin = '0px') {
  const io = new IntersectionObserver((es) => cb(es[0].isIntersecting), { rootMargin: margin });
  io.observe(el); return io;
}

const mouseWorld = (cam, nx, ny, out) => {
  const v = new THREE.Vector3(nx, ny, 0.5).unproject(cam);
  const dir = v.sub(cam.position).normalize();
  const t = -cam.position.z / dir.z;
  return out.copy(cam.position).addScaledVector(dir, t);
};

/* ------------------------------------------------ HERO SCULPTURE */
export function initHero(canvas) {
  const renderer = makeRenderer(canvas, coarse ? 1.5 : 2);
  if (!renderer) { canvas.style.display = 'none'; return null; }
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60); cam.position.set(0, 0, 11);
  scene.environment = makeEnv(renderer);

  const U = { uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(9, 9, 9) }, uAmt: { value: 1 }, uPulse: { value: 0 }, uTwist: { value: 0 }, uNoise: { value: 0.16 } };
  const Utower = { ...U, uTwist: { value: 0.95 }, uNoise: { value: 0.04 } };
  const hi = coarse ? 0.5 : 1;

  const root = new THREE.Group(); scene.add(root);
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.15, 0.38, Math.round(240 * hi) + 40, Math.round(36 * hi) + 8, 2, 3), makeMaterial('metal', U));
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 4.6, 0.62, 1, 160, 1), makeMaterial('metal', Utower, { color: 0xc9cbcd, rough: 0.12 }));
  tower.rotation.z = 0.5;
  const tower2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.2, 0.34, 1, 120, 1), makeMaterial('metal', { ...Utower, uTwist: { value: -1.7 } }, { color: 0xFF5A1F, rough: 0.28 }));
  tower2.rotation.z = -0.9; tower2.position.set(1.4, -0.4, 0.4);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xF1F0EA, metalness: 1, roughness: 0.1 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.035, 12, 160), ringMat); ring.rotation.x = 1.15;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.05, 12, 140), new THREE.MeshBasicMaterial({ color: 0xD9FF00 })); ring2.rotation.set(0.4, 0.9, 0);
  const shardGeo = new THREE.OctahedronGeometry(0.16, 0);
  const N = coarse ? 10 : 22;
  const shards = new THREE.InstancedMesh(shardGeo, new THREE.MeshStandardMaterial({ color: 0xBFC1C3, metalness: 1, roughness: 0.2 }), N);
  const seeds = Array.from({ length: N }, (_, i) => ({ a: i * 2.399, r: 2.2 + (i % 5) * 0.28, y: ((i * 0.37) % 2) - 1, s: 0.6 + (i % 4) * 0.35, sp: 0.15 + (i % 7) * 0.03 }));
  root.add(knot, tower, tower2, ring, ring2, shards);

  scene.add(new THREE.AmbientLight(0xffffff, 0.15));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 5, 6); scene.add(key);
  const rim = new THREE.PointLight(0xFF5A1F, 90, 18, 2); rim.position.set(-4, -1, 3); scene.add(rim);
  const kick = new THREE.PointLight(0xD9FF00, 40, 14, 2); kick.position.set(3, -3, 2); scene.add(kick);

  let w = 1, h = 1, active = true, tx = 0, ty = 0, rx = 0, ry = 0, reveal = 0;
  const mw = new THREE.Vector3(), tmp = new THREE.Vector3(), dummy = new THREE.Object3D();
  const rotRead = document.getElementById('rotRead'), crsRead = document.getElementById('crsRead');
  let readT = 0;

  function resize() {
    const r = canvas.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false); cam.aspect = w / h;
    const portrait = w / h < 0.9;
    cam.position.z = portrait ? 12.5 : 11;
    root.scale.setScalar(portrait ? 0.66 : (w < 1100 ? 0.9 : 0.96));
    root.position.set(portrait ? 0 : Math.min(3.5, w / 410), portrait ? -1.2 : 0.55, 0);
    cam.updateProjectionMatrix();
    draw(0);
  }
  function draw(t) {
    U.uTime.value = Utower.uTime.value = t;
    shards.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  }
  function frame(time, dt) {
    if (!active) return;
    const t = time;
    const px = coarse ? Math.sin(t * 0.5) * 0.4 : state.pointer.nx, py = coarse ? Math.cos(t * 0.4) * 0.2 : state.pointer.ny;
    tx += (px - tx) * 0.06; ty += (py - ty) * 0.06;
    reveal = Math.min(1, reveal + dt * 0.5);
    const e = 1 - Math.pow(1 - reveal, 3);
    root.rotation.y = t * 0.18 + tx * 0.9; root.rotation.x = -ty * 0.45 + 0.1;
    knot.rotation.set(t * 0.22, t * 0.31, 0); tower.rotation.y = t * 0.12;
    tower2.rotation.y = -t * 0.2;
    ring.rotation.z = t * 0.25; ring2.rotation.y = 0.9 + t * 0.2; ring2.rotation.x = 0.4 + Math.sin(t * 0.3) * 0.3;
    for (let i = 0; i < N; i++) {
      const s = seeds[i], a = s.a + t * s.sp;
      dummy.position.set(Math.cos(a) * s.r, s.y * 1.6 + Math.sin(t * 0.6 + i) * 0.15, Math.sin(a) * s.r);
      dummy.rotation.set(t * s.sp * 3, a, i); dummy.scale.setScalar(s.s * e); dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix);
    }
    root.scale.multiplyScalar(1); // keep resize scale
    knot.scale.setScalar(0.35 + e * 0.65); tower.scale.setScalar(0.2 + e * 0.8); tower2.scale.setScalar(0.2 + e * 0.8);
    // pointer in world space -> each mesh local space
    mouseWorld(cam, px, py, mw);
    if (!coarse) for (const [m, u] of [[knot, U], [tower, Utower]]) { m.updateWorldMatrix(true, false); u.uMouse.value.copy(m.worldToLocal(tmp.copy(mw))); }
    else { U.uMouse.value.set(9, 9, 9); Utower.uMouse.value.set(9, 9, 9); }
    rim.position.x = -4 + tx * 3; kick.position.y = -3 + ty * 3;
    readT += dt;
    if (readT > 0.1 && rotRead) { readT = 0; rotRead.textContent = (((root.rotation.y * 57.2958) % 360 + 360) % 360).toFixed(1).padStart(5, '0') + '°'; crsRead.textContent = (px >= 0 ? '+' : '') + px.toFixed(2) + ' / ' + (py >= 0 ? '+' : '') + py.toFixed(2); }
    draw(t);
  }
  resize();
  window.addEventListener('resize', resize);
  visibility(canvas, (v) => { active = v; });
  if (!reduced) {
    let last = performance.now() / 1000;
    gsap.ticker.add(() => { const n = performance.now() / 1000; frame(n, Math.min(0.05, n - last)); last = n; });
  } else { reveal = 1; knot.scale.setScalar(1); draw(2); }
  // "pulse" on click anywhere in hero
  document.getElementById('hero').addEventListener('pointerdown', () => gsap.fromTo(U.uPulse, { value: 1 }, { value: 0, duration: 1.6, ease: 'power2.out' }));
  return { renderer };
}

/* ------------------------------------------------ PLAYGROUND */
export function initPlayground(canvas, ui) {
  const renderer = makeRenderer(canvas, coarse ? 1.25 : 1.75);
  if (!renderer) { canvas.style.display = 'none'; if (ui.fallback) ui.fallback.hidden = false; return null; }
  renderer.setClearColor(0x0b0b0b, 1);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b0b0b, 0.045);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 80); cam.position.set(0, 0, 9);
  scene.environment = makeEnv(renderer);
  const U = { uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(9, 9, 9) }, uAmt: { value: 0.55 }, uPulse: { value: 0 }, uTwist: { value: 0 }, uNoise: { value: 0.55 } };
  const mats = { metal: makeMaterial('metal', U), wire: makeMaterial('wire', U), chalk: makeMaterial('chalk', U) };
  const order = ['metal', 'wire', 'chalk']; let modeI = 0;
  const lod = coarse ? 0.45 : 1;
  const geos = [
    new THREE.TorusKnotGeometry(1.35, 0.46, Math.round(300 * lod) + 40, Math.round(64 * lod) + 12, 3, 5),
    new THREE.IcosahedronGeometry(1.9, Math.round(26 * lod) + 6),
    new THREE.SphereGeometry(1.75, Math.round(110 * lod) + 20, Math.round(90 * lod) + 16)
  ];
  const holder = new THREE.Group(); scene.add(holder);
  const meshes = geos.map((g) => { const m = new THREE.Mesh(g, mats.metal); holder.add(m); m.visible = false; return m; });
  let cur = 0; meshes[0].visible = true;

  // square "pixel" particle field that flees the pointer
  const PN = coarse ? 900 : 2800;
  const pg = new THREE.BufferGeometry(); const pos = new Float32Array(PN * 3), sd = new Float32Array(PN);
  for (let i = 0; i < PN; i++) {
    const r = 3.4 + Math.random() * 6, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(b) * Math.cos(a) * 1.5; pos[i * 3 + 1] = r * Math.cos(b) * 0.8; pos[i * 3 + 2] = r * Math.sin(b) * Math.sin(a) - 1; sd[i] = Math.random();
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  const PU = { uTime: U.uTime, uMouse: { value: new THREE.Vector3(99, 99, 99) }, uSize: { value: (coarse ? 2.2 : 2.6) * Math.min(window.devicePixelRatio || 1, 1.75) } };
  const pm = new THREE.ShaderMaterial({
    uniforms: PU, transparent: true, depthWrite: false,
    vertexShader: `${NOISE}
uniform float uTime; uniform vec3 uMouse; uniform float uSize; attribute float aSeed; varying float vA; varying float vC;
void main(){
  vec3 p = position;
  p += vec3(snoise(p*0.25+uTime*0.12), snoise(p*0.25+11.0+uTime*0.12), snoise(p*0.25+23.0+uTime*0.12))*0.9;
  vec3 d = p - uMouse; float l = length(d);
  p += normalize(d+0.0001) * exp(-l*l*0.35) * 2.2;
  vec4 mv = modelViewMatrix * vec4(p,1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (1.0+aSeed*2.0) * (14.0 / -mv.z);
  vA = 0.35 + aSeed*0.65; vC = step(0.9, aSeed);
}`,
    fragmentShader: `varying float vA; varying float vC;
void main(){ vec3 c = mix(vec3(0.94,0.94,0.92), vec3(0.85,1.0,0.0), vC); gl_FragColor = vec4(c, vA); }`
  });
  const points = new THREE.Points(pg, pm); scene.add(points);

  scene.add(new THREE.AmbientLight(0xffffff, 0.12));
  const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(3, 4, 5); scene.add(key);
  const mLight = new THREE.PointLight(0xFF5A1F, 70, 16, 2); mLight.position.set(0, 0, 3); scene.add(mLight);
  const acid = new THREE.PointLight(0xD9FF00, 30, 14, 2); acid.position.set(-4, 2, 2); scene.add(acid);

  let w = 1, h = 1, active = false, vx = 0.004, vy = 0, dragging = false, moved = 0, lx = 0, ly = 0;
  const mw = new THREE.Vector3(), tmp = new THREE.Vector3(), pt = { x: 0, y: 0 };
  let fpsT = 0, fpsN = 0, lowT = 0, degraded = false;

  function resize() {
    const r = canvas.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w / h < 0.8 ? 12 : 9; cam.updateProjectionMatrix();
    const pt_ = w / h < 0.8; holder.position.set(pt_ ? 0 : 1.6, pt_ ? -1.5 : -0.3, 0); holder.scale.setScalar(pt_ ? 0.8 : 1);
    renderer.render(scene, cam);
  }
  function local(ev) { const r = canvas.getBoundingClientRect(); pt.x = ((ev.clientX - r.left) / r.width) * 2 - 1; pt.y = -(((ev.clientY - r.top) / r.height) * 2 - 1); }
  canvas.addEventListener('pointermove', (e) => {
    local(e);
    if (dragging) { vx = (e.clientX - lx) * 0.0075; vy = (e.clientY - ly) * 0.0075; holder.rotation.y += vx; holder.rotation.x += vy; moved += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly); lx = e.clientX; ly = e.clientY; }
  });
  canvas.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; local(e); canvas.setPointerCapture(e.pointerId); });
  const up = (e) => { if (!dragging) return; dragging = false; if (moved < 8) pulse(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { dragging = false; });
  canvas.addEventListener('pointerleave', () => { if (!dragging) { pt.x = 9; pt.y = 9; } });
  function pulse() { gsap.fromTo(U.uPulse, { value: 1.4 }, { value: 0, duration: 1.8, ease: 'power3.out' }); }

  function setShape(i) {
    if (i === cur) return; const a = meshes[cur], b = meshes[i]; cur = i; b.visible = true;
    gsap.to(a.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.45, ease: 'power3.in', onComplete: () => { a.visible = false; } });
    gsap.to(a.rotation, { y: '+=2.4', duration: 0.45, ease: 'power3.in' });
    b.scale.setScalar(0.001); b.rotation.y = -2.4;
    gsap.to(b.scale, { x: 1, y: 1, z: 1, duration: 0.9, delay: 0.35, ease: 'elastic.out(1,.6)' });
    gsap.to(b.rotation, { y: 0, duration: 0.9, delay: 0.35, ease: 'power3.out' });
    pulse();
  }
  function setMode() {
    modeI = (modeI + 1) % order.length; const k = order[modeI];
    meshes.forEach((m) => { m.material = mats[k]; });
    return k;
  }
  function frame(t, dt) {
    if (!active) return;
    U.uTime.value = t;
    if (!dragging) { vx += (0.0035 - vx) * 0.03; vy *= 0.94; holder.rotation.y += vx; holder.rotation.x += vy; holder.rotation.x *= 0.995; }
    const px = pt.x, py = pt.y; mouseWorld(cam, px, py, mw);
    meshes[cur].updateWorldMatrix(true, false);
    U.uMouse.value.copy(px > 5 ? tmp.set(99, 99, 99) : meshes[cur].worldToLocal(tmp.copy(mw)));
    PU.uMouse.value.copy(px > 5 ? tmp.set(99, 99, 99) : mw);
    mLight.position.set(mw.x, mw.y, 2.6); if (px > 5) mLight.position.set(3, 1, 3);
    points.rotation.y = t * 0.03;
    renderer.render(scene, cam);
    fpsT += dt; fpsN++;
    if (fpsT > 0.6) {
      const fps = fpsN / fpsT; fpsT = 0; fpsN = 0;
      if (ui.fps) ui.fps.textContent = 'LIVE / ' + Math.round(Math.min(fps, 120)) + ' FPS';
      if (!degraded) { lowT = fps < 28 ? lowT + 1 : 0; if (lowT > 4) { degraded = true; renderer.setPixelRatio(1); PU.uSize.value = 2; resize(); } }
    }
  }
  resize(); window.addEventListener('resize', resize);
  visibility(canvas, (v) => { active = v; });
  let last = performance.now() / 1000;
  if (!reduced) gsap.ticker.add(() => { const n = performance.now() / 1000; frame(n, Math.min(0.05, n - last)); last = n; });
  else { active = true; frame(1, 0.016); active = false; }

  return {
    setShape, setMode, setAmount: (v) => { U.uAmt.value = v; }, pulse,
    redraw: () => { U.uTime.value += 0.0; renderer.render(scene, cam); }
  };
}
