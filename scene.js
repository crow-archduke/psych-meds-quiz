// The 3D part: an endless kitchen counter with one medicine box per section.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Color, HemisphereLight, DirectionalLight, Mesh, Group,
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

// Three box blurs approximate a Gaussian. Done by hand because Safari lacks canvas filters.
function blurInto(ctx, source, sigma) {
  const { width: w, height: h } = source;
  if (sigma < .3) return ctx.putImageData(source, 0, 0);
  let a = new Float32Array(source.data), b = new Float32Array(a.length);
  const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2)), n = 2 * r + 1;
  const run = (count, length, step, stride) => {
    for (let line = 0; line < count; line++) for (let c = 0; c < 3; c++) {
      const o = line * stride + c, at = i => a[o + Math.min(length - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < length; i++) { b[o + i * step] = sum / n; sum += at(i + r + 1) - at(i - r); }
    }
    [a, b] = [b, a];
  };
  for (let pass = 0; pass < 3; pass++) { run(h, w, 4, w * 4); run(w, h, w * 4, 4); }
  const out = new ImageData(w, h);
  for (let i = 0; i < a.length; i++) out.data[i] = i % 4 === 3 ? 255 : a[i];
  ctx.putImageData(out, 0, 0);
}

function makeBox(image, x) {
  const c = document.createElement('canvas'); c.width = image.naturalWidth; c.height = image.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0);
  const source = ctx.getImageData(0, 0, c.width, c.height);
  const edge = (x0, y0, w, h) => {
    const d = ctx.getImageData(x0, y0, w, h).data, s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k];
    return mat(new Color().setRGB(...s.map(v => v / (d.length / 4) / 255), SRGBColorSpace));
  };
  const sides = [edge(c.width - 14, 10, 8, c.height - 20), edge(6, 10, 8, c.height - 20), edge(10, 6, c.width - 20, 8), edge(10, c.height - 14, c.width - 20, 8)];
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const front = new MeshStandardMaterial({ map, roughness: .55 });
  const k = Math.min(.27 / c.width, .18 / c.height), w = c.width * k, h = c.height * k;
  const mesh = new Mesh(new BoxGeometry(w, h, .055), [...sides, front, sides[0]]);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.set(x, TOP + h / 2 + .001, BOX_Z);
  mesh.rotation.set(-.07, (Math.random() - .5) * .24, 0);
  // Blur is measured against the real size of the box, so tall and wide covers are equally hard.
  const box = { mesh, sigma: 0, target: 0,
    paint(share) { this.sigma = share; blurInto(ctx, source, share * .27 / k); map.needsUpdate = true; },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); map.dispose(); [...sides, front].forEach(m => m.dispose()); } };
  return box;
}

export async function createStage(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;

  const scene = new Scene(); scene.background = new Color('#dfe3da');
  scene.add(new HemisphereLight('#e4eef5', '#b39a80', 1.7));
  const sun = new DirectionalLight('#ffe0b0', 3.2);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .004;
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

  const camera = new PerspectiveCamera(40, 1, .05, 12);
  let camX = SPOT, pan = null, box = null, old = null, size = '', last = 0, t = 0;

  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (size === w + 'x' + h || !w || !h) return;
    size = w + 'x' + h; renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    fit();
    if (pan) {
      pan.t = Math.min(1, pan.t + dt / pan.seconds);
      camX = pan.from + (pan.to - pan.from) * ease(pan.t);
      if (pan.t === 1) { const done = pan.done; pan = null; old?.dispose(); old = null; done(); }
    }
    if (box && box.sigma !== box.target) {
      const next = box.sigma + (box.target - box.sigma) * .3;
      box.paint(Math.abs(next - box.target) < .0006 ? box.target : next);
    }
    const here = Math.round((camX - SPOT) / PITCH);
    units.forEach((u, n) => { u.position.x = (here + n - 2) * PITCH; });
    wall.position.x = Math.round(camX / .15) * .15;
    // Far enough back for the box to fit on narrow screens.
    const reach = Math.max(.55, .185 / (Math.tan(Math.PI / 9) * camera.aspect));
    const sway = still ? 0 : 1;
    camera.position.set(camX + Math.sin(t * .7) * .006 * sway, 1.22 + reach * .2 + Math.sin(t * 1.1) * .005 * sway, BOX_Z + reach);
    camera.lookAt(camX, camera.aspect < 1 ? .87 : .925, BOX_Z - .04);
    camera.rotation.z += Math.sin(t * .5) * .004 * sway;
    sun.position.set(camX - 1.3, 2.5, 1.9); sun.target.position.set(camX, .9, .3);
    renderer.render(scene, camera);
  }
  dress(0); dress(1);
  requestAnimationFrame(frame);

  return {
    // Put a box on section i, already blurred, before the camera gets there.
    place(i, image, blur) {
      if (old) old.dispose();
      old = box;
      box = makeBox(image, i * PITCH + SPOT); box.target = blur; box.paint(blur); scene.add(box.mesh);
      dress(i); dress(i + 1);
      for (const [k, g] of still_lifes) if (k < i - 1 || k > i + 1) { scene.remove(g); still_lifes.delete(k); }
    },
    blur(share) { if (box) box.target = share; },
    panTo(i) {
      return new Promise(done => { pan = { from: camX, to: i * PITCH + SPOT, t: 0, seconds: still ? .01 : 1, done }; });
    },
    clear() { box?.dispose(); old?.dispose(); box = old = null; },
  };
}
