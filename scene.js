// The 3D part: an endless kitchen counter with one medicine box per section.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Color, HemisphereLight, DirectionalLight, PointLight, AdditiveBlending, Mesh, Group,
  PlaneGeometry, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, ConeGeometry, LatheGeometry, Vector2,
  MeshStandardMaterial, CanvasTexture, SRGBColorSpace, RepeatWrapping, ACESFilmicToneMapping,
  BufferGeometry, BufferAttribute, GLTFLoader,
} from './vendor/three.bundle.js';

const KITCHEN = 'assets/low-poly-kitchenette-pack/source/kitchennette.glb';
const PITCH = 2.4;      // width of one kitchen unit without its fridge
const SPOT = 0.8;       // free worktop inside a unit
const TOP = 0.9;        // counter height
const BOX_Z = 0.36;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const mat = (color, roughness = 0.6) => new MeshStandardMaterial({ color, roughness });
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

// Keep only the triangles left of the fridge, so units can be chained into one long counter.
function withoutFridge(mesh) {
  const source = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld).toNonIndexed();
  const pos = source.attributes.position, keep = [];
  for (let i = 0; i < pos.count; i += 3)
    if ((pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3 < PITCH / 2 - .001) keep.push(i, i + 1, i + 2);
  const out = new BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = source.attributes[name], data = new Float32Array(keep.length * a.itemSize);
    keep.forEach((v, n) => { for (let k = 0; k < a.itemSize; k++) data[n * a.itemSize + k] = a.getComponent(v, k); });
    out.setAttribute(name, new BufferAttribute(data, a.itemSize));
  }
  return out;
}

function tiles() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d5dcd6'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#eef1ea'; g.fillRect(2, 2, 124, 124);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8;
  return t;
}

const add = (group, geometry, material, x, y, z) => {
  const m = new Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m;
};
// Small still lifes so that every section of the counter looks a little different.
const PROPS = [
  g => { // mug
    const m = mat('#d9603b'); add(g, new CylinderGeometry(.042, .038, .095, 24), m, 0, .0475, 0);
    add(g, new CylinderGeometry(.036, .036, .002, 24), mat('#3a2216'), 0, .0955, 0);
    add(g, new TorusGeometry(.026, .007, 8, 20), m, .048, .05, 0);
  },
  g => { // potted plant
    add(g, new CylinderGeometry(.055, .042, .09, 20), mat('#b8663f'), 0, .045, 0);
    for (let i = 0; i < 9; i++) { const l = add(g, new ConeGeometry(.018, .17, 5), mat(i % 2 ? '#4d7f4b' : '#699a56'), Math.cos(i * 2.4) * .03, .16, Math.sin(i * 2.4) * .03); l.rotation.set(Math.sin(i * 2.4) * .5, 0, -Math.cos(i * 2.4) * .5); }
  },
  g => { // bowl of oranges
    add(g, new LatheGeometry([[0, 0], [.04, 0], [.085, .055], [.08, .055], [.038, .008]].map(p => new Vector2(...p)), 28), mat('#3f6d84'), 0, 0, 0).material.side = 2;
    for (const [x, y, z] of [[-.032, .055, .01], [.034, .055, .014], [0, .055, -.036], [0, .098, 0]]) add(g, new SphereGeometry(.034, 18, 14), mat('#ffa630', .45), x, y, z);
  },
  g => { // storage jar
    add(g, new CylinderGeometry(.05, .05, .15, 24), mat('#e9e1cf'), 0, .075, 0);
    add(g, new CylinderGeometry(.053, .053, .022, 24), mat('#9a6a41'), 0, .161, 0);
  },
  g => { // glass of water
    const m = mat('#bfe0ea', .1); m.transparent = true; m.opacity = .5;
    add(g, new CylinderGeometry(.036, .03, .12, 24), m, 0, .06, 0).castShadow = false;
  },
];

// Extra blur on the front of the box: strongest on the title, fading outwards to a level that still hides
// small print but keeps colours and shapes. Each point averages 40 samples spread like a Gaussian.
const titleBlur = { value: 0 };
function blurAround(material, title, w, h) {
  const [x, y, tw, th] = title, side = Math.max(w, h);
  const spread = Math.min(side * .05, Math.max(side * .016, Math.min(tw * w, th * h) * .4));
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      uBlur: titleBlur, uSpread: { value: spread }, uSize: { value: new Vector2(w, h) },
      uMid: { value: new Vector2(x + tw / 2, 1 - y - th / 2) }, uHalf: { value: new Vector2(tw / 2, th / 2) },
    });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
uniform float uBlur, uSpread; uniform vec2 uSize, uMid, uHalf;
vec4 sleepy(vec2 uv) {
  float d = length(max(abs(uv - uMid) - uHalf, 0.) * uSize) / max(uSize.x, uSize.y);
  float s = uBlur * uSpread * mix(.4, 1., exp(-d * d / .03));
  if (s < .35) return texture2D(map, uv);
  vec4 sum = vec4(0.); float lod = log2(max(1., s * .6));
  for (int i = 0; i < 40; i++) {
    float r = s * sqrt(-2. * log(1. - (float(i) + .5) / 40.)), a = float(i) * 2.39996;
    sum += textureLod(map, uv + r * vec2(cos(a), sin(a)) / uSize, lod);
  }
  return sum / 40.;
}`)
      .replace('#include <map_fragment>', 'diffuseColor *= sleepy(vMapUv);');
  };
}

function makeBox(image, title, x) {
  const c = document.createElement('canvas'); c.width = image.naturalWidth; c.height = image.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0);
  const edge = (x0, y0, w, h) => {
    const d = ctx.getImageData(x0, y0, w, h).data, s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k];
    return mat(new Color().setRGB(...s.map(v => v / (d.length / 4) / 255), SRGBColorSpace));
  };
  const sides = [edge(c.width - 14, 10, 8, c.height - 20), edge(6, 10, 8, c.height - 20), edge(10, 6, c.width - 20, 8), edge(10, c.height - 14, c.width - 20, 8)];
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const front = new MeshStandardMaterial({ map, roughness: .55 });
  blurAround(front, title, c.width, c.height);
  const k = Math.min(.27 / c.width, .18 / c.height), w = c.width * k, h = c.height * k;
  const mesh = new Mesh(new BoxGeometry(w, h, .055), [...sides, front, sides[0]]);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.set(x, TOP + h / 2 + .001, BOX_Z);
  mesh.rotation.set(-.07, (Math.random() - .5) * .24, 0);
  return { mesh, top: mesh.position.y + h / 2, rest: mesh.position.y, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); map.dispose(); [...sides, front].forEach(m => m.dispose()); } };
}

// A two-tone capsule with a glow around it. It lies along y and is reused for every flight.
function makePill() {
  const R = .015, L = .026, group = new Group(), body = new Group();
  const cap = up => new LatheGeometry(Array.from({ length: 14 }, (_, i) => {
    const a = i / 12 * Math.PI / 2;
    return i > 12 ? new Vector2(R * up, 0) : new Vector2(R * up * Math.sin(a), L + R * Math.cos(a));
  }), 32);
  const paint = () => new MeshStandardMaterial({ roughness: .2, emissiveIntensity: .85, side: 2, toneMapped: false });
  const color = paint(), white = paint(); white.color.set('#fff'); white.emissive.set('#fff'); white.emissiveIntensity = .7;
  const upper = new Mesh(cap(1.03), color), lower = new Mesh(cap(1), white); lower.rotation.z = Math.PI;
  body.add(upper, lower);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 20; i++) fade.addColorStop(i / 20, `rgb(${Array(3).fill(Math.round(255 * (1 - i / 20) ** 2.6)).join()})`);
  g.fillStyle = fade; g.fillRect(0, 0, 128, 128);
  const glow = new Mesh(new PlaneGeometry(.3, .3), new MeshStandardMaterial({
    color: '#000', metalness: 1, emissiveMap: new CanvasTexture(c), emissiveIntensity: .8, toneMapped: false, blending: AdditiveBlending, transparent: true, depthWrite: false }));
  const light = new PointLight('#fff', 0, 2, 1.6);
  group.add(body, glow, light); body.visible = glow.visible = false;
  return { group, body, glow, light, show(on) { body.visible = glow.visible = on; if (!on) light.intensity = 0; },
    tint(hex) { color.color.set(hex); color.emissive.set(hex); glow.material.emissive.set(hex); light.color.set(hex); } };
}

export async function createStage(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

  const scene = new Scene(); scene.background = new Color('#5d6f8c');
  // A gloomy December morning: little light, all of it blue and coming flat through a window.
  scene.add(new HemisphereLight('#b3c4e0', '#56607a', 1.5));
  const sun = new DirectionalLight('#c0d0ee', 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 9; sun.shadow.bias = -.0004; sun.shadow.normalBias = .004;
  Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 1.2, bottom: -1.2, near: .1, far: 6 });
  scene.add(sun, sun.target);

  const gltf = await new GLTFLoader().loadAsync(KITCHEN);
  gltf.scene.updateMatrixWorld(true);
  const parts = [];
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    o.material.metalness = Math.min(o.material.metalness, .15); // no environment map, so full metal would go black
    parts.push([withoutFridge(o), o.material]);
  });
  const units = Array.from({ length: 5 }, () => {
    const g = new Group();
    for (const [geometry, material] of parts) { const m = new Mesh(geometry, material); m.castShadow = m.receiveShadow = true; g.add(m); }
    scene.add(g); return g;
  });
  const tile = tiles(); tile.repeat.set(200, 8);
  const wall = new Mesh(new PlaneGeometry(30, 1.2), new MeshStandardMaterial({ map: tile, roughness: .35 }));
  wall.position.set(0, 1.5, .005); wall.receiveShadow = true; scene.add(wall);

  const still_lifes = new Map();
  const dress = i => {
    if (still_lifes.has(i)) return;
    const g = new Group();
    [[-.27, .15], [.27, .17]].forEach(([dx, z], side) => {
      const item = new Group(); PROPS[(i * 2 + side + (i >> 1)) % PROPS.length](item);
      item.position.set(dx, TOP, z); item.rotation.y = i * 1.3; g.add(item);
    });
    g.position.x = i * PITCH + SPOT; scene.add(g); still_lifes.set(i, g);
  };

  const pill = makePill(); scene.add(pill.group);
  const camera = new PerspectiveCamera(40, 1, .05, 12);
  let camX = SPOT, pan = null, flight = null, box = null, old = null, size = '', last = 0, t = 0, sway = +!still, swayGoal = sway;

  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (size === w + 'x' + h || !w || !h) return;
    size = w + 'x' + h; renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.25, (now - last) / 1000); last = now; t += dt;
    fit();
    if (pan) {
      pan.t = Math.min(1, pan.t + dt / pan.seconds);
      camX = pan.from + (pan.to - pan.from) * ease(pan.t);
      if (pan.t === 1) { const done = pan.done; pan = null; old?.dispose(); old = null; done(); }
    }
    const here = Math.round((camX - SPOT) / PITCH);
    units.forEach((u, n) => { u.position.x = (here + n - 2) * PITCH; });
    wall.position.x = Math.round(camX / .15) * .15;
    // Far enough back for the box to fit on narrow screens.
    const reach = Math.max(.55, .185 / (Math.tan(Math.PI / 9) * camera.aspect));
    sway += (swayGoal - sway) * (1 - Math.exp(-dt * 3));
    camera.position.set(camX + Math.sin(t * .7) * .006 * sway, 1.22 + reach * .2 + Math.sin(t * 1.1) * .005 * sway, BOX_Z + reach);
    camera.lookAt(camX, camera.aspect < 1 ? .87 : .925, BOX_Z - .04);
    camera.rotation.z += Math.sin(t * .5) * .004 * sway;
    sun.position.set(camX - 1.2, 2, 2.4); sun.target.position.set(camX, .9, .3);
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / .95);
      // Up out of the box, then faster and faster into the player's face.
      const u = flight.t ** 1.25, v = 1 - u, c = camera.position, d = camera.getWorldDirection(c.clone());
      const at = (a, b, e, f) => v ** 3 * a + 3 * v * v * u * b + 3 * v * u * u * e + u ** 3 * f;
      pill.group.position.set(
        at(camX, camX + flight.side, c.x + d.x * .3 + flight.side * .5, c.x + d.x * .02),
        at(box.top - .035, box.top + .12, c.y + d.y * .3, c.y + d.y * .02),
        at(BOX_Z, BOX_Z - .01, c.z + d.z * .3, c.z + d.z * .02));
      pill.body.rotation.set(flight.t * 9, 0, .5 + flight.t * 5);
      pill.glow.quaternion.copy(camera.quaternion);
      pill.glow.position.copy(pill.group.position).sub(c).setLength(.03); // just behind the pill
      pill.light.intensity = .5;
      box.mesh.position.y = box.rest + Math.sin(Math.min(1, flight.t * 3.5) * Math.PI) * .012;
      if (flight.t === 1) { const done = flight.done; flight = null; pill.show(false); done(); }
    }
    renderer.render(scene, camera);
  }
  dress(0); dress(1);
  requestAnimationFrame(frame);

  return {
    // Put a box on section i before the camera gets there.
    place(i, image, title) {
      if (old) old.dispose();
      old = box;
      box = makeBox(image, title, i * PITCH + SPOT); scene.add(box.mesh);
      dress(i); dress(i + 1);
      for (const [k, g] of still_lifes) if (k < i - 1 || k > i + 1) { scene.remove(g); still_lifes.delete(k); }
    },
    // How many screen pixels the widest box covers, so that blur can be scaled to it.
    boxPixels: () => .27 * canvas.clientHeight / (2 * Math.tan(Math.PI / 9) * camera.position.distanceTo(camera.position.clone().set(camX, TOP + .08, BOX_Z))),
    calm(on) { swayGoal = on || still ? 0 : 1; },
    blurTitle(amount) { titleBlur.value = amount; },
    // A shining pill leaves the box and flies at the player. Resolves when it is out of view.
    flyPill(color) {
      if (still) return Promise.resolve();
      pill.tint(color); pill.show(true);
      return new Promise(done => { flight = { t: 0, side: (Math.random() < .5 ? -1 : 1) * .07, done }; });
    },
    panTo(i) {
      return new Promise(done => { pan = { from: camX, to: i * PITCH + SPOT, t: 0, seconds: still ? .01 : 1, done }; });
    },
    clear() { flight?.done(); flight = null; pill.show(false); box?.dispose(); old?.dispose(); box = old = null; },
  };
}
