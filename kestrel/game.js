import * as THREE from "three";

const canvas = document.getElementById("view");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start");
const blurb = document.getElementById("blurb");
const statusEl = document.getElementById("status");
const veilFill = document.querySelector("#veil > span");
const hullFill = document.querySelector("#hull > span");
const ammoCount = document.getElementById("ammo-count");
const hurtEl = document.getElementById("hurt");
const crosshair = document.getElementById("crosshair");
const veilNum = document.getElementById("veil-num");
const hullNum = document.getElementById("hull-num");

const EYE = 1.55;
const RADIUS = 0.42;
const HEIGHT = 1.72;
const GRAVITY = 22;
const JUMP = 7.4;
const WALK = 6.2;
const SPRINT = 9.1;
const MAG = 24;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#9ec4c8");
scene.fog = new THREE.Fog("#d7c2a4", 34, 108);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 160);
camera.rotation.order = "YXZ";
scene.add(camera);

const hemi = new THREE.HemisphereLight("#e7f4f1", "#c4a06a", 1.7);
scene.add(hemi);
const sun = new THREE.DirectionalLight("#ffe7c4", 1.45);
sun.position.set(-16, 26, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 4;
sun.shadow.camera.far = 80;
sun.shadow.camera.left = -42;
sun.shadow.camera.right = 42;
sun.shadow.camera.top = 42;
sun.shadow.camera.bottom = -42;
sun.shadow.bias = -0.0008;
scene.add(sun);
const fill = new THREE.DirectionalLight("#d5e4ea", 0.55);
fill.position.set(18, 10, -12);
scene.add(fill);

const colliders = [];
const shotSolids = [];
const floors = [];
const ramps = [];
const teleports = [];
const enemies = [];
const pickups = [];
const spawnQueue = [];
const SPAWN_GATE = { x: 0, z: -29 };
const FLOOR_Y = 3.4;
const bolts = [];
const sparks = [];
const keys = new Set();

function canvasTexture(size, paint, repeat = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d"), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 4;
  return texture;
}

function speckles(ctx, size, count, colors) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.18 + (i % 5) * 0.05;
    ctx.fillRect((i * 47) % size, (i * 91) % size, 1 + (i % 3), 1 + (i % 2));
  }
  ctx.globalAlpha = 1;
}

const sandMap = canvasTexture(256, (ctx, size) => {
  ctx.fillStyle = "#c9a56e";
  ctx.fillRect(0, 0, size, size);
  speckles(ctx, size, 900, ["#b08958", "#ddb984", "#a67848", "#e7c896"]);
}, 12);
const rockMap = canvasTexture(256, (ctx, size) => {
  ctx.fillStyle = "#8d5a3e";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(109, 61, 40, 0.35)" : "rgba(181, 116, 76, 0.28)";
    ctx.beginPath();
    ctx.ellipse((i * 37) % size, (i * 53) % size, 10 + (i % 9), 6 + (i % 5), i, 0, Math.PI * 2);
    ctx.fill();
  }
  speckles(ctx, size, 500, ["#6d3d28", "#b5744c", "#5c3424", "#c48962"]);
}, 3);
const crateMap = canvasTexture(128, (ctx, size) => {
  ctx.fillStyle = "#a56b3c";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#7a4a28";
  ctx.lineWidth = 4;
  for (let y = 16; y < size; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "#d7b07a";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, size - 12, size - 12);
}, 2);
const wallMap = rockMap.clone();
wallMap.repeat.set(6, 2);
wallMap.needsUpdate = true;
const ceramicMap = canvasTexture(128, (ctx, size) => {
  ctx.fillStyle = "#efe6d6";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(150, 130, 104, 0.35)";
  ctx.lineWidth = 2;
  for (let y = 20; y < size; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
}, 2);

const shared = {
  sand: new THREE.MeshLambertMaterial({ map: sandMap, color: "#f0d7ae" }),
  rock: new THREE.MeshLambertMaterial({ map: rockMap, color: "#f0c2a0" }),
  wall: new THREE.MeshLambertMaterial({ map: wallMap, color: "#f0c2a0" }),
  slate: new THREE.MeshLambertMaterial({ map: rockMap, color: "#c8b8a4" }),
  crate: new THREE.MeshLambertMaterial({ map: crateMap, color: "#f0d2ae" }),
  ceramic: new THREE.MeshLambertMaterial({ map: ceramicMap, color: "#fff8ee" }),
  amber: new THREE.MeshLambertMaterial({ color: "#e7a15a", emissive: "#7a3d12" }),
  metal: new THREE.MeshLambertMaterial({ color: "#3e4448" }),
  copper: new THREE.MeshLambertMaterial({ color: "#c4844a", emissive: "#4a2810" }),
  shard: new THREE.MeshLambertMaterial({ color: "#8d78b0", emissive: "#2a2040" }),
  core: new THREE.MeshLambertMaterial({ color: "#f0dcff", emissive: "#8a55c4" }),
  bulwark: new THREE.MeshLambertMaterial({ color: "#6d7a74", emissive: "#1c2420" }),
  eye: new THREE.MeshLambertMaterial({ color: "#f0c27a", emissive: "#a86420" }),
  bolt: new THREE.MeshBasicMaterial({ color: "#ffd7a1" }),
  foeBolt: new THREE.MeshBasicMaterial({ color: "#d7c4ff" }),
  spark: new THREE.MeshBasicMaterial({ color: "#fff1d2" }),
  flash: new THREE.MeshBasicMaterial({ color: "#ffe7b0", transparent: true, opacity: 0.9 }),
  bush: new THREE.MeshLambertMaterial({ color: "#6d7a45" }),
  health: new THREE.MeshLambertMaterial({ color: "#f4fff8", emissive: "#2f9d62" }),
};

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const boltGeo = new THREE.CapsuleGeometry(0.045, 0.28, 3, 6);
const sparkGeo = new THREE.SphereGeometry(0.05, 6, 6);

const player = {
  x: 0,
  y: 0,
  z: 22,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0,
  pitch: 0,
  grounded: true,
  veil: 60,
  hull: 100,
  veilDelay: 0,
  mag: MAG,
  reserve: 96,
  cooldown: 0,
  reload: 0,
  hurt: 0,
};

const state = {
  mode: "menu",
  wave: 1,
  locked: false,
  time: 0,
};

let audioCtx = null;
let gun = null;
let muzzle = 0;
let recoil = 0;
let grace = 0;
let spawnWait = 0;
let spawnedFromGate = 0;
let hitMark = 0;
let portalCool = 0;
let portalLock = false;
const boltAxis = new THREE.Vector3(0, 1, 0);
const boltDir = new THREE.Vector3();

function addBox(x, y, z, w, h, d, material) {
  const mesh = new THREE.Mesh(boxGeo, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  colliders.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: y - h / 2,
    maxY: y + h / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    stand: true,
  });
  return mesh;
}

function addSky() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#5f97ad");
  gradient.addColorStop(0.42, "#b7d5d4");
  gradient.addColorStop(0.7, "#f0d3a6");
  gradient.addColorStop(1, "#d2ae82");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(140, 24, 16),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);
}

function addDetail(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function addBeam(group, ax, ay, az, bx, by, bz, radius, material) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz) || 0.001;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), material);
  mesh.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(dx / len, dy / len, dz / len),
  );
  mesh.castShadow = true;
  group.add(mesh);
}

function addCirclePortal(x, y, z, yaw) {
  const group = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.14, 12, 36),
    new THREE.MeshLambertMaterial({ color: "#1b4f9c", emissive: "#0d3a86" }),
  );
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(1.22, 36),
    new THREE.MeshBasicMaterial({
      color: "#3d8cff",
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  frame.position.y = 1.5;
  glow.position.y = 1.5;
  group.add(frame, glow);
  group.position.set(x, y, z);
  group.rotation.y = yaw;
  scene.add(group);
  return group;
}

function addTrianglePortal(x, y, z, yaw, glowColor) {
  const group = new THREE.Group();
  const half = 1.85;
  const height = 3.55;
  addBeam(group, -half, 0.12, 0, half, 0.12, 0, 0.22, shared.metal);
  addBeam(group, -half, 0.12, 0, 0, height, 0, 0.22, shared.copper);
  addBeam(group, half, 0.12, 0, 0, height, 0, 0.22, shared.copper);
  const shape = new THREE.Shape();
  shape.moveTo(-1.45, 0.28);
  shape.lineTo(1.45, 0.28);
  shape.lineTo(0, 3.15);
  shape.closePath();
  const glow = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  group.add(glow);
  group.position.set(x, y, z);
  group.rotation.y = yaw;
  scene.add(group);
  return group;
}

function addRampMesh(minX, maxX, zLow, zHigh, yHigh) {
  const yToe = 0.03;
  const yBase = 0.012;
  const deckBottom = yHigh - 0.4;
  const positions = [];
  const uvs = [];
  const indices = [];
  const face = (corners, flip) => {
    const base = positions.length / 3;
    for (const [x, y, z, u, v] of corners) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }
    if (flip) indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  face([
    [minX, yToe, zLow, 0, 0],
    [maxX, yToe, zLow, 1, 0],
    [maxX, yHigh, zHigh, 1, 1],
    [minX, yHigh, zHigh, 0, 1],
  ], true);
  face([
    [minX, yToe, zLow, 0, 0],
    [minX, yHigh, zHigh, 1, 1],
    [minX, yBase, zHigh, 1, 0],
    [minX, yBase, zLow, 0, 0],
  ], true);
  face([
    [maxX, yToe, zLow, 0, 0],
    [maxX, yBase, zLow, 0, 0],
    [maxX, yBase, zHigh, 1, 0],
    [maxX, yHigh, zHigh, 1, 1],
  ], true);
  face([
    [minX, yToe, zLow, 0, 1],
    [minX, yBase, zLow, 0, 0],
    [maxX, yBase, zLow, 1, 0],
    [maxX, yToe, zLow, 1, 1],
  ], true);
  face([
    [minX, yBase, zHigh, 0, 0],
    [maxX, yBase, zHigh, 1, 0],
    [maxX, deckBottom, zHigh, 1, 1],
    [minX, deckBottom, zHigh, 0, 1],
  ], false);
  face([
    [minX, yBase, zLow, 0, 0],
    [minX, yBase, zHigh, 0, 1],
    [maxX, yBase, zHigh, 1, 1],
    [maxX, yBase, zLow, 1, 0],
  ], true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, shared.slate);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function buildWorld() {
  addSky();

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), shared.sand);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  addBox(0, 4.5, -36, 76, 9, 4, shared.wall);
  addBox(0, 4.5, 36, 76, 9, 4, shared.wall);
  addBox(-36, 4.5, 0, 4, 9, 76, shared.wall);
  addBox(36, 4.5, 0, 4, 9, 76, shared.wall);
  addBox(0, 9.3, -36, 78, 0.7, 4.6, shared.slate);
  addBox(0, 9.3, 36, 78, 0.7, 4.6, shared.slate);
  addBox(-36, 9.3, 0, 4.6, 0.7, 78, shared.slate);
  addBox(36, 9.3, 0, 4.6, 0.7, 78, shared.slate);

  const cover = [
    [-10, 1.1, 8, 3.2, 2.2, 2.4],
    [9, 1.1, 6, 2.6, 2.2, 3.4],
    [-6, 0.8, -8, 2.2, 1.6, 2.2],
    [12, 0.9, -10, 3.6, 1.8, 2],
    [-7, 0.7, 14, 3.2, 1.4, 1.6],
    [-16, 1.3, -4, 2.4, 2.6, 2.4],
    [16, 1.2, 2, 2.2, 2.4, 3.2],
    [-3, 0.6, -16, 5, 1.2, 1.8],
    [8, 0.85, 16, 2.8, 1.7, 2.2],
  ];
  for (const [x, y, z, w, h, d] of cover) addBox(x, y, z, w, h, d, shared.crate);

  const rocks = [
    [-20, 1.6, 14, 4.5, 3.2, 3.2],
    [21, 1.8, -16, 3.8, 3.6, 4.2],
    [-18, 1.4, -18, 5.2, 2.8, 3],
    [14, 1.5, 26, 4, 3, 3.4],
  ];
  for (const [x, y, z, w, h, d] of rocks) {
    addBox(x, y, z, w, h, d, shared.slate);
    const cap = addDetail(new THREE.Mesh(new THREE.DodecahedronGeometry(Math.min(w, d) * 0.38, 0), shared.rock));
    cap.position.set(x + 0.4, y + h * 0.35, z - 0.3);
    cap.rotation.set(0.4, 0.7, 0.2);
  }

  const scrub = [
    [-13, 11], [14, -14], [-24, 2], [25, 8], [-8, 20], [11, 21], [-22, -12], [6, -22],
  ];
  for (const [x, z] of scrub) {
    const bush = addDetail(new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 6), shared.bush));
    bush.position.set(x, 0.55, z);
  }

  const mesas = [
    [-52, 6, -20, 8, 12, 10],
    [54, 5, 16, 10, 10, 8],
    [-18, 7, -54, 14, 14, 9],
    [22, 4.5, 52, 9, 9, 11],
  ];
  for (const [x, y, z, w, h, d] of mesas) {
    const mesa = addDetail(new THREE.Mesh(boxGeo, shared.wall));
    mesa.position.set(x, y, z);
    mesa.scale.set(w, h, d);
  }

  const base = addDetail(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.45, 16), shared.slate));
  base.position.set(0, 0.22, 0);
  const tower = addDetail(new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, 8.2, 16), shared.ceramic));
  tower.position.set(0, 4.3, 0);
  const band = addDetail(new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.08, 8, 24), shared.copper));
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 6.4, 0);
  const dish = addDetail(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.15, 0.28, 16), shared.metal));
  dish.position.set(0, 8.55, 0);
  colliders.push({ minX: -1.7, maxX: 1.7, minY: 0, maxY: 8.5, minZ: -1.7, maxZ: 1.7, stand: true });

  addTrianglePortal(0, 0, -32.4, 0, "#7fe0d6");
  addTrianglePortal(0, 0, 32.4, Math.PI, "#7fe0d6");
  addTrianglePortal(-32.4, 0, 0, Math.PI / 2, "#7fe0d6");
  addTrianglePortal(32.4, 0, 0, -Math.PI / 2, "#7fe0d6");

  const deck = addDetail(new THREE.Mesh(boxGeo, shared.slate));
  deck.position.set(24.5, FLOOR_Y - 0.2, 22.5);
  deck.scale.set(13, 0.4, 13);
  floors.push({ minX: 18, maxX: 31, minZ: 16, maxZ: 29, y: FLOOR_Y });
  shotSolids.push({ minX: 18, maxX: 31, minY: FLOOR_Y - 0.4, maxY: FLOOR_Y, minZ: 16, maxZ: 29 });
  colliders.push({ minX: 17.85, maxX: 18.15, minY: 0, maxY: FLOOR_Y - 0.02, minZ: 16, maxZ: 29, stand: false });
  colliders.push({ minX: 30.85, maxX: 31.15, minY: 0, maxY: FLOOR_Y - 0.02, minZ: 16, maxZ: 29, stand: false });
  colliders.push({ minX: 18, maxX: 31, minY: 0, maxY: FLOOR_Y - 0.02, minZ: 28.85, maxZ: 29.15, stand: false });
  colliders.push({ minX: 18, maxX: 20.9, minY: 0, maxY: FLOOR_Y - 0.02, minZ: 15.85, maxZ: 16.15, stand: false });
  colliders.push({ minX: 27.1, maxX: 31, minY: 0, maxY: FLOOR_Y - 0.02, minZ: 15.85, maxZ: 16.15, stand: false });
  ramps.push({ minX: 21, maxX: 27, minZ: 10, maxZ: 16, zLow: 10, zHigh: 16, yHigh: FLOOR_Y });
  addRampMesh(21, 27, 10, 16, FLOOR_Y);

  teleports.push(
    { x: 6, z: 24, y: 0, dest: 1 },
    { x: 24.5, z: 23, y: FLOOR_Y, dest: 0 },
  );
  for (const pad of teleports) {
    addCirclePortal(pad.x, pad.y, pad.z, pad.y > 0 ? Math.PI : 0);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.06, 8, 24),
      new THREE.MeshBasicMaterial({ color: "#3d8cff" }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(pad.x, pad.y + 0.08, pad.z);
    scene.add(ring);
  }

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), shared.amber);
  lamp.position.set(0, 9.05, 0);
  scene.add(lamp);
  const glow = new THREE.PointLight("#ffbf78", 10, 26, 2);
  glow.position.set(0, 8.8, 0);
  scene.add(glow);

  gun = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.5), shared.metal);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.42, 10), shared.ceramic);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.03, -0.42);
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.22), shared.copper);
  shroud.position.set(0, 0.02, -0.22);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.1), shared.crate);
  grip.position.set(0, -0.15, 0.1);
  grip.rotation.x = 0.25;
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.1), shared.metal);
  mag.position.set(0, -0.14, -0.04);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.2), shared.metal);
  stock.position.set(0, -0.01, 0.32);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.05, 0.08), shared.amber);
  sight.position.set(0, 0.11, -0.06);
  const flash = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), shared.flash);
  flash.rotation.x = -Math.PI / 2;
  flash.position.set(0, 0.03, -0.68);
  flash.visible = false;
  gun.userData.flash = flash;
  gun.add(body, barrel, shroud, grip, mag, stock, sight, flash);
  gun.scale.setScalar(0.78);
  gun.position.set(0.3, -0.26, -0.5);
  camera.add(gun);
}

function tone(freq, duration, type, gainValue) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = gainValue;
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function ensureAudio() {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function overlaps(x, y, z, radius, height, box) {
  if (y >= box.maxY || y + height <= box.minY) return false;
  const nearestX = Math.max(box.minX, Math.min(x, box.maxX));
  const nearestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - nearestX;
  const dz = z - nearestZ;
  return dx * dx + dz * dz < radius * radius;
}

function onFootprint(x, z, radius, minX, maxX, minZ, maxZ) {
  if (radius <= 0) return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
  const nearestX = Math.max(minX, Math.min(x, maxX));
  const nearestZ = Math.max(minZ, Math.min(z, maxZ));
  const dx = x - nearestX;
  const dz = z - nearestZ;
  return dx * dx + dz * dz <= radius * radius;
}

function rampHeight(ramp, z) {
  const span = ramp.zLow - ramp.zHigh || 1;
  const t = Math.max(0, Math.min(1, (ramp.zLow - z) / span));
  return ramp.yHigh * t;
}

function supportHeight(x, z, feetY, radius = 0) {
  let best = 0;
  for (const floor of floors) {
    if (!onFootprint(x, z, radius, floor.minX, floor.maxX, floor.minZ, floor.maxZ)) continue;
    if (feetY >= floor.y - 0.55) best = Math.max(best, floor.y);
  }
  for (const ramp of ramps) {
    if (!onFootprint(x, z, radius, ramp.minX, ramp.maxX, ramp.minZ, ramp.maxZ)) continue;
    const y = rampHeight(ramp, z);
    if (feetY >= y - 0.55) best = Math.max(best, y);
  }
  for (const box of colliders) {
    if (box.stand === false) continue;
    if (!onFootprint(x, z, radius, box.minX, box.maxX, box.minZ, box.maxZ)) continue;
    if (feetY >= box.maxY - 0.55) best = Math.max(best, box.maxY);
  }
  return best;
}

function separate(entity, radius, height) {
  for (let iter = 0; iter < 4; iter++) {
    let pushed = false;
    for (const box of colliders) {
      if (entity.y >= box.maxY || entity.y + height <= box.minY) continue;
      const nearestX = Math.max(box.minX, Math.min(entity.x, box.maxX));
      const nearestZ = Math.max(box.minZ, Math.min(entity.z, box.maxZ));
      let dx = entity.x - nearestX;
      let dz = entity.z - nearestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq >= radius * radius) continue;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist + 0.002;
        entity.x += (dx / dist) * push;
        entity.z += (dz / dist) * push;
      } else {
        const left = entity.x - box.minX;
        const right = box.maxX - entity.x;
        const back = entity.z - box.minZ;
        const front = box.maxZ - entity.z;
        const nearest = Math.min(left, right, back, front);
        if (nearest === left) entity.x = box.minX - radius - 0.002;
        else if (nearest === right) entity.x = box.maxX + radius + 0.002;
        else if (nearest === back) entity.z = box.minZ - radius - 0.002;
        else entity.z = box.maxZ + radius + 0.002;
      }
      pushed = true;
    }
    if (!pushed) break;
  }
}

function blocked(x, y, z, radius, height) {
  for (const box of colliders) {
    if (overlaps(x, y, z, radius, height, box)) return true;
  }
  for (const ramp of ramps) {
    if (x < ramp.minX || x > ramp.maxX || z < ramp.minZ || z > ramp.maxZ) continue;
    if (y < rampHeight(ramp, z) - 0.45) return true;
  }
  return Math.abs(x) > 33.2 || Math.abs(z) > 33.2;
}

function slide(entity, dx, dz, radius, height) {
  const nextX = entity.x + dx;
  if (!blocked(nextX, entity.y, entity.z, radius, height)) entity.x = nextX;
  const nextZ = entity.z + dz;
  if (!blocked(entity.x, entity.y, nextZ, radius, height)) entity.z = nextZ;
}

function rayAabb(origin, dir, box, maxDist) {
  let tMin = 0;
  let tMax = maxDist;
  const axes = [
    ["x", "minX", "maxX"],
    ["y", "minY", "maxY"],
    ["z", "minZ", "maxZ"],
  ];
  for (const [axis, minKey, maxKey] of axes) {
    const o = origin[axis];
    const d = dir[axis];
    if (Math.abs(d) < 1e-8) {
      if (o < box[minKey] || o > box[maxKey]) return null;
      continue;
    }
    let t1 = (box[minKey] - o) / d;
    let t2 = (box[maxKey] - o) / d;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  return tMin;
}

function raySphere(origin, dir, center, radius, maxDist) {
  const ox = origin.x - center.x;
  const oy = origin.y - center.y;
  const oz = origin.z - center.z;
  const b = ox * dir.x + oy * dir.y + oz * dir.z;
  const c = ox * ox + oy * oy + oz * oz - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  if (t < 0 || t > maxDist) return null;
  return t;
}

function worldHit(origin, dir, maxDist) {
  let best = maxDist;
  let hit = false;
  for (const box of colliders) {
    const t = rayAabb(origin, dir, box, best);
    if (t !== null && t < best) {
      best = t;
      hit = true;
    }
  }
  for (const box of shotSolids) {
    const t = rayAabb(origin, dir, box, best);
    if (t !== null && t < best) {
      best = t;
      hit = true;
    }
  }
  return hit ? best : null;
}

function spawnSpark(x, y, z) {
  const mesh = new THREE.Mesh(sparkGeo, shared.spark);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  sparks.push({ mesh, life: 0.18 });
}

function makeHealthBar(width) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 14;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  }));
  sprite.scale.set(width, width * 0.16, 1);
  sprite.renderOrder = 4;
  return { canvas, ctx: canvas.getContext("2d"), texture, sprite };
}

function drawHealthBar(enemy) {
  const { ctx, canvas, texture } = enemy.bar;
  const pct = Math.max(0, enemy.hp / enemy.maxHp);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(18, 12, 8, 0.78)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = pct > 0.5 ? "#7fe0d6" : pct > 0.25 ? "#e7a15a" : "#e15b45";
  ctx.fillRect(2, 2, (canvas.width - 4) * pct, canvas.height - 4);
  texture.needsUpdate = true;
}

function shade(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeShardling(x, z) {
  const group = new THREE.Group();
  const body = shade(new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), shared.shard));
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), shared.core);
  const wingL = shade(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.22), shared.shard));
  const wingR = wingL.clone();
  wingL.position.set(-0.48, 0.02, 0);
  wingR.position.set(0.48, 0.02, 0);
  wingL.rotation.z = 0.35;
  wingR.rotation.z = -0.35;
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), shared.eye);
  eye.position.set(0, 0.08, 0.34);
  const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 8), shared.core);
  thruster.rotation.x = Math.PI;
  thruster.position.set(0, -0.28, -0.12);
  const bar = makeHealthBar(1.15);
  bar.sprite.position.set(0, 0.85, 0);
  group.add(body, core, wingL, wingR, eye, thruster, bar.sprite);
  group.position.set(x, 1.15, z);
  scene.add(group);
  const enemy = {
    kind: "shardling",
    group,
    bar,
    x,
    y: 0,
    z,
    hp: 36,
    maxHp: 36,
    flash: 0,
    radius: 1.05,
    height: 1.5,
    drawY: 1.15,
    speed: 3.4,
    cooldown: 0.6 + Math.random(),
    strafe: Math.random() < 0.5 ? 1 : -1,
  };
  drawHealthBar(enemy);
  return enemy;
}

function makeBulwark(x, z) {
  const group = new THREE.Group();
  const legL = shade(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.7, 0.32), shared.metal));
  const legR = legL.clone();
  legL.position.set(-0.28, 0.35, 0);
  legR.position.set(0.28, 0.35, 0);
  const body = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 1.15, 8), shared.bulwark));
  body.position.y = 1.15;
  const shoulderL = shade(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.5), shared.slate));
  const shoulderR = shoulderL.clone();
  shoulderL.position.set(-0.62, 1.45, 0);
  shoulderR.position.set(0.62, 1.45, 0);
  const head = shade(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.42), shared.metal));
  head.position.set(0, 1.82, 0.04);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), shared.eye);
  eye.position.set(0, 1.84, 0.24);
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), shared.copper);
  vent.position.set(0, 1.2, -0.62);
  const bar = makeHealthBar(1.55);
  bar.sprite.position.set(0, 2.35, 0);
  group.add(legL, legR, body, shoulderL, shoulderR, head, eye, vent, bar.sprite);
  group.position.set(x, 0, z);
  scene.add(group);
  const enemy = {
    kind: "bulwark",
    group,
    bar,
    x,
    y: 0,
    z,
    hp: 130,
    maxHp: 130,
    flash: 0,
    radius: 1.2,
    height: 2.15,
    speed: 2.1,
    cooldown: 1.1,
    strafe: Math.random() < 0.5 ? 1 : -1,
  };
  drawHealthBar(enemy);
  return enemy;
}

function clearEnemies() {
  for (const enemy of enemies) {
    scene.remove(enemy.group);
    enemy.bar.texture.dispose();
    enemy.bar.sprite.material.dispose();
  }
  enemies.length = 0;
}

let healthSpawnWait = 0;

function clearPickups() {
  for (const pickup of pickups) scene.remove(pickup.group);
  pickups.length = 0;
}

function spawnPickups() {
  clearPickups();
  healthSpawnWait = 4 + Math.random() * 3;
}

function randomHealthSpot() {
  for (let i = 0; i < 40; i++) {
    const x = (Math.random() * 2 - 1) * 27;
    const z = (Math.random() * 2 - 1) * 27;
    if (blocked(x, 0, z, 0.9, 1.8)) continue;
    if (Math.hypot(x - player.x, z - player.z) < 5) continue;
    if (Math.hypot(x - SPAWN_GATE.x, z - SPAWN_GATE.z) < 5) continue;
    if (pickups.some((pickup) => Math.hypot(pickup.x - x, pickup.z - z) < 4)) continue;
    return [x, z];
  }
  return null;
}

function addHealthPickup(x, z) {
  const group = new THREE.Group();
  const across = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.24), shared.health);
  const up = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.24), shared.health);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 20), shared.health);
  ring.rotation.x = Math.PI / 2;
  group.add(across, up, ring);
  group.position.set(x, 1.35, z);
  scene.add(group);
  pickups.push({ group, x, z, phase: Math.random() * 6 });
}

function restoreHealth(amount) {
  const hullRoom = 100 - player.hull;
  const toHull = Math.min(hullRoom, amount);
  player.hull += toHull;
  player.veil = Math.min(60, player.veil + (amount - toHull));
}

function updatePickups(dt) {
  if (state.mode === "play") {
    healthSpawnWait -= dt;
    if (healthSpawnWait <= 0 && pickups.length < 3) {
      const spot = randomHealthSpot();
      if (spot) addHealthPickup(spot[0], spot[1]);
      healthSpawnWait = 5 + Math.random() * 6;
    }
  }
  for (let i = pickups.length - 1; i >= 0; i--) {
    const pickup = pickups[i];
    pickup.group.position.y = 1.35 + Math.sin(state.time * 2.4 + pickup.phase) * 0.22;
    pickup.group.rotation.y += dt * 1.5;
    if (state.mode !== "play") continue;
    const dx = player.x - pickup.x;
    const dz = player.z - pickup.z;
    const full = player.veil >= 60 && player.hull >= 100;
    if (!full && dx * dx + dz * dz < 1.45 * 1.45) {
      restoreHealth(30);
      scene.remove(pickup.group);
      pickups.splice(i, 1);
      tone(520, 0.12, "triangle", 0.04);
    }
  }
}

function findOpenSpawn(x, z, radius, height) {
  if (!blocked(x, 0, z, radius, height)) return [x, z];
  for (let ring = 1; ring <= 10; ring++) {
    for (let step = 0; step < 16; step++) {
      const angle = (step / 16) * Math.PI * 2;
      const nx = x + Math.cos(angle) * ring * 0.7;
      const nz = z + Math.sin(angle) * ring * 0.7;
      if (!blocked(nx, 0, nz, radius, height)) return [nx, nz];
    }
  }
  return [0, 24];
}

function spawnWave(wave) {
  clearEnemies();
  spawnQueue.length = 0;
  spawnedFromGate = 0;
  const shardCount = 3 + wave;
  for (let i = 0; i < shardCount; i++) spawnQueue.push("shardling");
  if (wave >= 2) spawnQueue.push("bulwark");
  if (wave >= 3) spawnQueue.push("bulwark", "bulwark");
  spawnWait = 0.15;
  statusEl.textContent = `Wave ${wave} · ${spawnQueue.length} machines`;
}

function updateSpawns(dt) {
  if (spawnQueue.length === 0) return;
  spawnWait -= dt;
  if (spawnWait > 0) return;
  const kind = spawnQueue.shift();
  const side = spawnedFromGate % 2 === 0 ? -1.15 : 1.15;
  const radius = kind === "bulwark" ? 1.2 : 1.05;
  const height = kind === "bulwark" ? 2.15 : 1.5;
  const [x, z] = findOpenSpawn(SPAWN_GATE.x + side, SPAWN_GATE.z, radius, height);
  enemies.push(kind === "bulwark" ? makeBulwark(x, z) : makeShardling(x, z));
  spawnedFromGate += 1;
  spawnWait = 0.7;
}

function resetPlayer() {
  player.x = 0;
  player.y = 0;
  player.z = 22;
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  player.yaw = 0;
  player.pitch = 0;
  player.grounded = true;
  player.veil = 60;
  player.hull = 100;
  player.veilDelay = 0;
  player.mag = MAG;
  player.reserve = 96;
  player.cooldown = 0;
  player.reload = 0;
  player.hurt = 0;
}

function begin() {
  ensureAudio();
  resetPlayer();
  state.wave = 1;
  state.mode = "play";
  state.time = 0;
  grace = 2.8;
  portalCool = 0;
  portalLock = false;
  spawnPickups();
  spawnWave(1);
  overlay.classList.add("hidden");
  canvas.requestPointerLock?.();
  updateHud();
}

function endGame(won) {
  state.mode = won ? "won" : "lost";
  document.exitPointerLock?.();
  overlay.classList.remove("hidden");
  blurb.textContent = won
    ? "The relay is quiet. The machines are down."
    : "The relay went dark. The machines broke through.";
  startButton.textContent = "Hold the canyon again";
}

function damagePlayer(amount) {
  if (state.mode !== "play") return;
  player.hurt = 0.35;
  if (player.veil > 0) {
    const absorbed = Math.min(player.veil, amount);
    player.veil -= absorbed;
    amount -= absorbed;
  }
  player.hull -= amount;
  tone(140, 0.12, "square", 0.04);
  if (player.hull <= 0) {
    player.hull = 0;
    endGame(false);
  }
}

function aimBolt(mesh, dx, dy, dz) {
  boltDir.set(dx, dy, dz).normalize();
  mesh.quaternion.setFromUnitVectors(boltAxis, boltDir);
}

function spawnTracer(from, to) {
  const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({
    color: "#ffe1b0",
    transparent: true,
    opacity: 0.9,
  }));
  scene.add(line);
  sparks.push({ mesh: line, life: 0.07, tracer: true });
}

function fireBolt(fromEnemy, origin, dir, speed, damage) {
  const mesh = new THREE.Mesh(boltGeo, fromEnemy ? shared.foeBolt : shared.bolt);
  mesh.position.copy(origin);
  aimBolt(mesh, dir.x, dir.y, dir.z);
  scene.add(mesh);
  bolts.push({
    mesh,
    x: origin.x,
    y: origin.y,
    z: origin.z,
    dx: dir.x,
    dy: dir.y,
    dz: dir.z,
    speed,
    damage,
    fromEnemy,
    life: 2.2,
  });
}

function shoot() {
  if (state.mode !== "play" || player.reload > 0 || player.cooldown > 0) return;
  if (player.mag <= 0) {
    reload();
    return;
  }
  player.mag -= 1;
  player.cooldown = 0.11;
  recoil = 0.045;
  muzzle = 0.05;
  tone(420, 0.06, "sawtooth", 0.03);

  const origin = new THREE.Vector3();
  const dir = new THREE.Vector3();
  camera.getWorldPosition(origin);
  camera.getWorldDirection(dir);

  let bestEnemy = null;
  let bestT = 80;
  for (const enemy of enemies) {
    const center = {
      x: enemy.x,
      y: enemy.kind === "shardling" ? enemy.drawY : 1.2,
      z: enemy.z,
    };
    const t = raySphere(origin, dir, center, enemy.radius, bestT);
    if (t !== null) {
      const wall = worldHit(origin, dir, t);
      if (wall === null) {
        bestT = t;
        bestEnemy = enemy;
      }
    }
  }

  const hitPoint = new THREE.Vector3();
  if (bestEnemy) {
    bestEnemy.hp -= 18;
    bestEnemy.flash = 0.12;
    drawHealthBar(bestEnemy);
    hitPoint.set(bestEnemy.x, bestEnemy.kind === "shardling" ? bestEnemy.drawY : 1.2, bestEnemy.z);
    spawnSpark(hitPoint.x, hitPoint.y, hitPoint.z);
    hitMark = 0.1;
    tone(680, 0.05, "triangle", 0.03);
    if (bestEnemy.hp <= 0) {
      scene.remove(bestEnemy.group);
      bestEnemy.bar.texture.dispose();
      bestEnemy.bar.sprite.material.dispose();
      enemies.splice(enemies.indexOf(bestEnemy), 1);
      tone(220, 0.16, "square", 0.035);
    }
  } else {
    const wall = worldHit(origin, dir, 80);
    const dist = wall ?? 80;
    hitPoint.set(origin.x + dir.x * dist, origin.y + dir.y * dist, origin.z + dir.z * dist);
    if (wall !== null) spawnSpark(hitPoint.x, hitPoint.y, hitPoint.z);
  }
  const muzzlePoint = new THREE.Vector3();
  gun.userData.flash.getWorldPosition(muzzlePoint);
  spawnTracer(muzzlePoint, hitPoint);
  updateHud();
}

function reload() {
  if (player.reload > 0 || player.mag === MAG || player.reserve <= 0) return;
  player.reload = 1.25;
  tone(180, 0.08, "triangle", 0.03);
}

function losClear(ax, ay, az, bx, by, bz) {
  const dir = new THREE.Vector3(bx - ax, by - ay, bz - az);
  const dist = dir.length();
  if (dist < 0.001) return true;
  dir.multiplyScalar(1 / dist);
  const hit = worldHit({ x: ax, y: ay, z: az }, dir, dist);
  return hit === null;
}

function updateEnemies(dt) {
  for (const enemy of enemies) {
    const dx = player.x - enemy.x;
    const dz = player.z - enemy.z;
    const dist = Math.hypot(dx, dz) || 1;
    const nx = dx / dist;
    const nz = dz / dist;
    const side = enemy.strafe;
    let mx = nx;
    let mz = nz;
    if (dist < 9) {
      mx = -nz * side;
      mz = nx * side;
    } else if (dist < 16) {
      mx = nx * 0.35 - nz * side;
      mz = nz * 0.35 + nx * side;
    }
    const len = Math.hypot(mx, mz) || 1;
    slide(enemy, (mx / len) * enemy.speed * dt, (mz / len) * enemy.speed * dt, enemy.radius, enemy.height);
    enemy.group.position.x = enemy.x;
    enemy.group.position.z = enemy.z;
    enemy.group.rotation.y = Math.atan2(dx, dz);
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.group.scale.setScalar(enemy.flash > 0 ? 1.08 : 1);
    if (enemy.kind === "shardling") {
      enemy.drawY = 1.15 + Math.sin(state.time * 3 + enemy.x) * 0.12;
      enemy.group.position.y = enemy.drawY;
      enemy.group.children[2].rotation.z = 0.35 + Math.sin(state.time * 8 + enemy.x) * 0.18;
      enemy.group.children[3].rotation.z = -0.35 - Math.sin(state.time * 8 + enemy.x) * 0.18;
    }

    enemy.cooldown -= dt;
    const eyeY = enemy.kind === "shardling" ? 1.2 : 1.4;
    if (grace <= 0 && enemy.cooldown <= 0 && dist < 28 && losClear(enemy.x, eyeY, enemy.z, player.x, player.y + EYE, player.z)) {
      const dir = new THREE.Vector3(
        player.x - enemy.x + (Math.random() - 0.5) * 1.6,
        player.y + EYE - eyeY + (Math.random() - 0.5) * 0.5,
        player.z - enemy.z + (Math.random() - 0.5) * 1.6,
      ).normalize();
      fireBolt(true, new THREE.Vector3(enemy.x, eyeY, enemy.z), dir, enemy.kind === "bulwark" ? 16 : 13, enemy.kind === "bulwark" ? 10 : 7);
      enemy.cooldown = enemy.kind === "bulwark" ? 1.8 : 1.35 + Math.random() * 0.5;
      if (Math.random() < 0.3) enemy.strafe *= -1;
    }
  }
}

function updateBolts(dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    const bolt = bolts[i];
    bolt.life -= dt;
    bolt.x += bolt.dx * bolt.speed * dt;
    bolt.y += bolt.dy * bolt.speed * dt;
    bolt.z += bolt.dz * bolt.speed * dt;
    bolt.mesh.position.set(bolt.x, bolt.y, bolt.z);
    const support = supportHeight(bolt.x, bolt.z, bolt.y);
    const inDeck = shotSolids.some((box) => overlaps(bolt.x, bolt.y, bolt.z, 0.08, 0.08, box));
    const wall = blocked(bolt.x, bolt.y, bolt.z, 0.08, 0.08) || inDeck || bolt.y < support + 0.05;
    let hitPlayer = false;
    if (bolt.fromEnemy) {
      const dx = bolt.x - player.x;
      const dz = bolt.z - player.z;
      const insideBody = bolt.y >= player.y - 0.05 && bolt.y <= player.y + 1.95;
      hitPlayer = insideBody && dx * dx + dz * dz < 0.95 * 0.95;
    }
    if (wall || hitPlayer || bolt.life <= 0) {
      if (hitPlayer) damagePlayer(bolt.damage);
      scene.remove(bolt.mesh);
      bolts.splice(i, 1);
    }
  }
}

function updatePlayer(dt) {
  const forward = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
  const strafe = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
  const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? SPRINT : WALK;
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  let wishX = -sin * forward + cos * strafe;
  let wishZ = -cos * forward - sin * strafe;
  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 0) {
    wishX = (wishX / wishLen) * speed;
    wishZ = (wishZ / wishLen) * speed;
  }
  player.vx = wishX;
  player.vz = wishZ;
  separate(player, RADIUS, HEIGHT);
  slide(player, player.vx * dt, player.vz * dt, RADIUS, HEIGHT);
  separate(player, RADIUS, HEIGHT);

  if (keys.has("Space") && player.grounded) {
    player.vy = JUMP;
    player.grounded = false;
  }
  player.vy -= GRAVITY * dt;
  player.y += player.vy * dt;
  const support = supportHeight(player.x, player.z, player.y, RADIUS);
  if (player.grounded && support < player.y - 0.45) player.grounded = false;
  if (player.y <= support && player.vy <= 0.01) {
    player.y = support;
    player.vy = 0;
    player.grounded = true;
  } else if (player.grounded && support > player.y && support - player.y < 0.55) {
    player.y = support;
    player.vy = 0;
  }
  separate(player, RADIUS, HEIGHT);

  portalCool = Math.max(0, portalCool - dt);
  const insidePad = teleports.some((pad) => {
    const dx = player.x - pad.x;
    const dz = player.z - pad.z;
    return Math.abs(player.y - pad.y) < 1.2 && dx * dx + dz * dz < 1.7 * 1.7;
  });
  if (!insidePad) portalLock = false;
  if (state.mode === "play" && !portalLock && portalCool <= 0) {
    for (const pad of teleports) {
      const dx = player.x - pad.x;
      const dz = player.z - pad.z;
      if (Math.abs(player.y - pad.y) < 1.2 && dx * dx + dz * dz < 1.25 * 1.25) {
        const dest = teleports[pad.dest];
        player.x = dest.x;
        player.z = dest.z + (dest.y > 0 ? -1.8 : 1.8);
        player.y = dest.y;
        player.vy = 0;
        player.grounded = true;
        portalCool = 0.4;
        portalLock = true;
        tone(740, 0.14, "sine", 0.04);
        break;
      }
    }
  }

  player.cooldown = Math.max(0, player.cooldown - dt);
  if (player.reload > 0) {
    player.reload -= dt;
    if (player.reload <= 0) {
      const need = MAG - player.mag;
      const take = Math.min(need, player.reserve);
      player.mag += take;
      player.reserve -= take;
      player.reload = 0;
    }
  }
  if (keys.has("Fire")) shoot();

  player.hurt = Math.max(0, player.hurt - dt);

  camera.position.set(player.x, player.y + EYE, player.z);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  recoil = Math.max(0, recoil - dt * 0.25);
  muzzle = Math.max(0, muzzle - dt);
  gun.position.z = -0.5 + recoil;
  gun.rotation.x = recoil * 1.4;
  gun.userData.flash.visible = muzzle > 0;
}

function updateHud() {
  veilFill.style.width = `${(player.veil / 60) * 100}%`;
  hullFill.style.width = `${(player.hull / 100) * 100}%`;
  veilNum.textContent = String(Math.round(player.veil));
  hullNum.textContent = String(Math.round(player.hull));
  ammoCount.textContent = player.reload > 0 ? "Reloading" : `${player.mag} / ${player.reserve}`;
  hurtEl.style.opacity = String(Math.min(1, player.hurt * 2.2));
  hitMark = Math.max(0, hitMark - 0.016);
  crosshair.classList.toggle("hit", hitMark > 0);
  if (state.mode === "play") statusEl.textContent = `Wave ${state.wave} · ${enemies.length + spawnQueue.length} machines`;
}

function updateSparks(dt) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    sparks[i].life -= dt;
    if (!sparks[i].tracer) sparks[i].mesh.scale.setScalar(1 + (0.18 - sparks[i].life) * 6);
    if (sparks[i].life <= 0) {
      scene.remove(sparks[i].mesh);
      if (sparks[i].tracer) {
        sparks[i].mesh.geometry.dispose();
        sparks[i].mesh.material.dispose();
      }
      sparks.splice(i, 1);
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  state.time += dt;

  if (state.mode === "play") {
    grace = Math.max(0, grace - dt);
    if (!state.locked && edgeTurn) look(-edgeTurn * EDGE_TURN_SPEED * dt, 0);
    updatePlayer(dt);
    updateSpawns(dt);
    updateEnemies(dt);
    updateBolts(dt);
    updatePickups(dt);
    if (enemies.length === 0 && spawnQueue.length === 0) {
      if (state.wave >= 3) endGame(true);
      else {
        state.wave += 1;
        spawnWave(state.wave);
        player.reserve += 24;
      }
    }
    updateHud();
  } else {
    camera.position.set(player.x, player.y + EYE, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    updatePickups(dt);
  }

  updateSparks(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

function look(dx, dy) {
  player.yaw -= dx * 0.0022;
  player.pitch -= dy * 0.0022;
  player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch));
}

let edgeTurn = 0;
const EDGE_MARGIN = 12;
const EDGE_TURN_SPEED = 900;

window.addEventListener("keydown", (event) => {
  keys.add(event.code);
  if (event.code === "KeyR") reload();
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
});
window.addEventListener("keyup", (event) => keys.delete(event.code));
window.addEventListener("mousedown", (event) => {
  if (state.mode !== "play" || event.button !== 0) return;
  keys.add("Fire");
  if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
});
window.addEventListener("mouseup", (event) => {
  if (event.button === 0) keys.delete("Fire");
});
window.addEventListener("mousemove", (event) => {
  if (state.mode !== "play") return;
  look(event.movementX, event.movementY);
  if (state.locked) {
    edgeTurn = 0;
    return;
  }
  if (event.clientX <= EDGE_MARGIN) edgeTurn = 1;
  else if (event.clientX >= window.innerWidth - EDGE_MARGIN) edgeTurn = -1;
  else edgeTurn = 0;
});
window.addEventListener("mouseleave", () => {
  edgeTurn = 0;
});
document.addEventListener("pointerlockchange", () => {
  state.locked = document.pointerLockElement === canvas;
  if (state.locked) edgeTurn = 0;
});
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});
startButton.addEventListener("click", begin);

buildWorld();
spawnPickups();
updateHud();
requestAnimationFrame(frame);

window.kestrel = {
  begin,
  snapshot() {
    return {
      mode: state.mode,
      wave: state.wave,
      enemies: enemies.length,
      x: player.x,
      y: player.y,
      z: player.z,
      hull: player.hull,
      veil: player.veil,
      mag: player.mag,
      yaw: player.yaw,
      queued: spawnQueue.length,
      health: enemies.map((enemy) => ({ kind: enemy.kind, hp: enemy.hp, maxHp: enemy.maxHp, x: enemy.x, z: enemy.z })),
      pickups: pickups.map((pickup) => ({ x: pickup.x, z: pickup.z })),
    };
  },
  step(keysDown, frames = 8) {
    if (state.mode !== "play") return this.snapshot();
    for (const code of keysDown) keys.add(code);
    for (let i = 0; i < frames; i++) {
      grace = Math.max(0, grace - 1 / 60);
      updatePlayer(1 / 60);
      updateSpawns(1 / 60);
      updateEnemies(1 / 60);
      updateBolts(1 / 60);
      updatePickups(1 / 60);
    }
    for (const code of keysDown) keys.delete(code);
    updateHud();
    renderer.render(scene, camera);
    return this.snapshot();
  },
  shoot,
};
