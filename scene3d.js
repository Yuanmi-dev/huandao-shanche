// 換道閃車 — Sculta 建模＋動物森友會風格 3D 渲染層（Three.js）。
// 只讀遊戲狀態（window.__HD_STATE__），不改物理、判定、存檔。
import * as THREE from "three";
import { GLTFLoader } from "./vendor/GLTFLoader.js";

const LANE = 3.0;           // 1 道 = 3 世界單位（公尺）
const canvas = document.getElementById("c");
const loading = document.getElementById("loading");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); window.__renderer = renderer;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene(); window.__scene = scene;
scene.background = new THREE.Color("#bfe3f2");
scene.fog = new THREE.Fog("#c9e7f3", 55, 150);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);

scene.add(new THREE.HemisphereLight("#fff6e0", "#9ccf7a", 1.25));
const sun = new THREE.DirectionalLight("#fff0cf", 2.3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -22; sun.shadow.camera.right = 22;
sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -22;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
sun.shadow.radius = 4;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight("#d8ecff", 0.35);
fill.position.set(-6, 4, 5);
scene.add(fill);

const std = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
const COL = {
  grass: "#9fd36b", grassPatch: "#aada76",
  road: "#66503f",          // 較深的暖可可色路面，和粉彩車形成明暗對比
  shoulder: "#efdcb0", curb: "#fbf1d8",
  dash: "#fbf1d6", edge: "#f6e9c8",
  finishA: "#fff6de", finishB: "#6b4a36"
};

// ---------- 地面與道路（跟著主角捲動） ----------
const ROAD_LEN = 420, ROAD_BACK = 60;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, ROAD_LEN), std(COL.grass, 0.95));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const patchGeo = new THREE.CircleGeometry(1, 28);
const patchMat = std(COL.grassPatch, 0.95);
const patches = [];
for (let i = 0; i < 40; i++) {
  const p = new THREE.Mesh(patchGeo, patchMat);
  p.rotation.x = -Math.PI / 2; p.scale.set(1.6 + (i % 3) * 0.5, 1.1 + (i % 2) * 0.4, 1);
  p.position.y = 0.004; p.receiveShadow = true; scene.add(p); patches.push(p);
}
const road = new THREE.Mesh(new THREE.PlaneGeometry(1, ROAD_LEN), std(COL.road, 0.92));
road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; scene.add(road);
const shoulderMat = std(COL.shoulder, 0.95), curbMat = std(COL.curb, 0.9);
const shoulders = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, ROAD_LEN), shoulderMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.receiveShadow = true; scene.add(m); return m; });
const curbs = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, ROAD_LEN), curbMat); m.position.y = 0.06; m.receiveShadow = true; m.castShadow = true; scene.add(m); return m; });
const dashMat = std(COL.dash, 0.85), edgeMat = std(COL.edge, 0.85);
const dashGeo = new THREE.PlaneGeometry(0.16, 2.6);
const _dm = new THREE.Matrix4();
const dashMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 2.6).rotateX(-Math.PI / 2), dashMat, 400);
dashMesh.receiveShadow = true; dashMesh.frustumCulled = false; dashMesh.count = 0; scene.add(dashMesh);
const edges = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.18, ROAD_LEN), edgeMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.026; scene.add(m); return m; });
// 終點線
const finish = new THREE.Group(); scene.add(finish);
const finA = std(COL.finishA, 0.8), finB = std(COL.finishB, 0.8);
let finishLanes = -1;
function buildFinish(N) {
  if (finishLanes === N) return;
  finishLanes = N;
  finish.clear();
  const w = LANE / 4;
  for (let i = 0; i < N * 4; i++) for (let j = 0; j < 2; j++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), (i + j) % 2 ? finB : finA);
    m.rotation.x = -Math.PI / 2; m.position.set(i * w + w / 2, 0.03, -(j * w + w / 2));
    finish.add(m);
  }
}

// ---------- 接地陰影（柔邊圓影，保證每台車都有清楚的接地陰影） ----------
function blobTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  grd.addColorStop(0, "rgba(40,24,14,0.62)"); grd.addColorStop(0.55, "rgba(40,24,14,0.40)"); grd.addColorStop(1, "rgba(40,24,14,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const blobMat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false });
const blobGeo = new THREE.PlaneGeometry(1, 1);
function blob(w, l) { const m = new THREE.Mesh(blobGeo, blobMat); m.rotation.x = -Math.PI / 2; m.scale.set(w, l, 1); m.position.y = 0.035; m.renderOrder = 1; return m; }

// ---------- 模型 ----------
const loader = new GLTFLoader();
const load = (n) => new Promise((res, rej) => loader.load("./assets/models/" + n, (g) => res(g.scene), undefined, rej));
const M = {};
const modelsReady = Promise.all([
  load("ac-car.glb"), load("ac-tree.glb"), load("ac-house.glb"), load("ac-props.glb"),
  load("hd-truck.glb"), load("hd-bus.glb"), load("hd-roadside.glb")
]).then(([car, tree, house, props, truck, bus, roadside]) => {
  M.car = car; M.tree = tree; M.house = house; M.truck = truck; M.bus = bus;
  const pick = (root, pre) => { const g = new THREE.Group(); root.children.slice().forEach((c) => { if (c.name.startsWith(pre)) g.add(c); }); return g; };
  M.lamp = pick(props, "lamp_"); M.bench = pick(props, "bench_") ; M.bench.add(...props.children.filter((c) => /^(seat|back|arms|arm_posts)$/.test(c.name)));
  M.mailbox = pick(props, "mb_");
  M.cone = pick(roadside, "cone_"); M.flower = pick(roadside, "flower_"); M.fence = pick(roadside, "fence_");
  M.coin = pick(roadside, "coin_"); M.goal = pick(roadside, "goal_");
  // 把每個道具移回原點
  for (const k of ["lamp", "bench", "mailbox", "cone", "flower", "fence", "coin", "goal"]) centerXZ(M[k]);
  for (const k of ["car", "truck", "bus"]) M[k + "M"] = mergedObject(M[k]);
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
});
function centerXZ(g) {
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g);
  const c = b.getCenter(new THREE.Vector3());
  const inner = new THREE.Group();
  while (g.children.length) inner.add(g.children[0]);
  // 直接烘進子物件位置，這樣旋轉外層 group 時不會繞著原點公轉
  inner.children.forEach((ch) => { if (ch.isMesh) { ch.geometry = ch.geometry.clone(); ch.geometry.translate(-c.x, -b.min.y, -c.z); } else { ch.position.x -= c.x; ch.position.y -= b.min.y; ch.position.z -= c.z; } });
  g.add(inner);
  return g;
}

// ---------- 效能：同材質網格合併＋路邊佈景用 InstancedMesh（降低 draw call） ----------
function mergeGeos(list) {
  let vc = 0, ic = 0;
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of geos) vc += g.attributes.position.count;
  const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3);
  let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array.subarray(0, g.attributes.position.count * 3), o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array.subarray(0, g.attributes.position.count * 3), o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}
// 把一個模型（多零件）依材質合併成少數網格；可順便換色
function mergedParts(root, tint) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse((m) => {
    if (!m.isMesh) return;
    let mat = m.material;
    if (tint && tint.names.includes(mat.name)) { mat = mat.clone(); mat.color.set(tint.color); }
    const key = [mat.name, mat.color.getHexString(), mat.roughness, mat.emissive ? mat.emissive.getHexString() : "", mat.transparent, mat.opacity].join("|");
    if (!groups.has(key)) groups.set(key, { mat, geos: [] });
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
    groups.get(key).geos.push(g);
  });
  return [...groups.values()].map(({ mat, geos }) => ({ geo: mergeGeos(geos), mat }));
}
function mergedObject(root, tint) {
  const g = new THREE.Group();
  for (const p of mergedParts(root, tint)) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return g;
}
const INST = {};   // kind -> { parts, mesh:[InstancedMesh], n }
const INST_CAP = 160;
function instInit(kind) {
  if (INST[kind]) return INST[kind];
  const parts = mergedParts(M[kind]);
  const meshes = parts.map((p) => {
    const im = new THREE.InstancedMesh(p.geo, p.mat, INST_CAP);
    im.castShadow = kind !== "flower"; im.receiveShadow = true;
    im.frustumCulled = false; im.count = 0;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(im); return im;
  });
  INST[kind] = { meshes, n: 0 };
  return INST[kind];
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function instAdd(kind, x, z, rotY, sc) {
  const I = instInit(kind);
  if (I.n >= INST_CAP) return;
  _e.set(0, rotY, 0); _q.setFromEuler(_e); _p.set(x, 0, z); _s.set(sc, sc, sc);
  _m4.compose(_p, _q, _s);
  for (const im of I.meshes) im.setMatrixAt(I.n, _m4);
  I.n++;
}
function instReset() { for (const k in INST) INST[k].n = 0; }
function instFlush() { for (const k in INST) { const I = INST[k]; for (const im of I.meshes) { im.count = I.n; im.instanceMatrix.needsUpdate = true; } } }

function shadows(o) { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

// 車輛尺寸：模型長度（含保險桿）
function modelLen(g) { g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); return { len: b.max.x - b.min.x, cx: (b.max.x + b.min.x) / 2, wid: b.max.z - b.min.z }; }

// NPC 粉彩（飽和一點，且都不是主角的奶油黃）
const NPC_COLS = ["#f28c7c", "#6fb7e8", "#86cf7a", "#c39bea", "#f4a3c4", "#6fd0c6"];
const tintCache = {};
function tintedClone(src, tintMats, color) {
  const key = src.uuid + color;
  if (!tintCache[key]) tintCache[key] = mergedObject(src, { names: tintMats, color });
  return tintCache[key].clone();
}

// 車輛包裝：group（位置）→ 轉向 +X 朝 -Z → 模型
function vehicle(kind, color) {
  const root = new THREE.Group();
  let model, len, wid;
  if (kind === "player") { model = M.carM.clone(true); }
  else if (kind === "truck") { model = tintedClone(M.truck, ["truck_cab"], color, true); }
  else if (kind === "bus") { model = tintedClone(M.bus, ["bus_body"], color, true); }
  else { model = tintedClone(M.car, ["car_yellow", "car_cabin"], color, true); }
  shadows(model);
  const d = modelLen(model);
  const holder = new THREE.Group();
  holder.rotation.y = Math.PI / 2;      // 模型車頭 +X → 世界 -Z（前進方向）
  model.position.x = -d.cx;
  holder.add(model);
  root.add(holder);
  root.userData = { modelLen: d.len, modelWid: d.wid, holder, kind };
  const bl = blob(kind === "truck" ? 2.6 : 2.4, kind === "truck" ? 5.6 : 3.8);
  root.add(bl);
  // 方向燈（左右各一顆橘色小球，閃爍時亮）
  if (kind !== "player") {
    const ind = new THREE.MeshStandardMaterial({ color: "#ffb22e", emissive: "#ff9a1a", emissiveIntensity: 1.6, roughness: 0.4 });
    const geo = new THREE.SphereGeometry(0.17, 12, 10);
    const L = new THREE.Mesh(geo, ind), R = new THREE.Mesh(geo, ind);
    L.visible = R.visible = false;
    root.add(L); root.add(R);
    root.userData.indL = L; root.userData.indR = R;
  }
  scene.add(root);
  return root;
}
function fitVehicle(v, targetLen, targetWid) {
  const u = v.userData;
  const s = targetLen / u.modelLen;
  u.holder.scale.setScalar(s);
  v.userData.halfW = u.modelWid * s / 2;
  v.userData.halfL = targetLen / 2;
  const bl = v.children.find((c) => c.material === blobMat);
  if (bl) bl.scale.set(u.modelWid * s + 0.9, targetLen + 0.7, 1);
  if (u.indL) {
    u.indL.position.set(-(u.modelWid * s / 2 + 0.12), 0.95, targetLen / 2 - 0.5);
    u.indR.position.set(u.modelWid * s / 2 + 0.12, 0.95, targetLen / 2 - 0.5);
    // 車尾也放一組
  }
}

// ---------- 物件池 ----------
const npcPool = new Map(); // key -> vehicle
const coinPool = [];
let player = null;
const decor = new THREE.Group(); scene.add(decor);
const decorItems = [];
function prop(kind, scale = 1) {
  const g = new THREE.Group(); const m = M[kind].clone(true); g.add(m); g.scale.setScalar(scale); shadows(g); decor.add(g); return g;
}

// 路邊佈景：以固定間距重複，位置由索引雜湊決定（可重現）
function h1(i, k) { let x = Math.imul(i + 1, 374761393) ^ Math.imul(k + 7, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }
const DECOR_STEP = 7;
function buildDecorPool() {
  for (let i = 0; i < 70; i++) decorItems.push(null);
}

let W = 0, H = 0;
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

// ---------- 視角 ----------
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
let camInit = false;
function wantCamera(view, px, pz, N, aspect) {
  const cx = N * LANE / 2;
  const portrait = aspect < 1;
  if (view === 0) { // 俯視：高處往前下方看，略帶斜角才有 3D 感
    const back = portrait ? 7.5 : 6, hgt = portrait ? 27 : 24;
    return { pos: new THREE.Vector3(px * 0.35 + cx * 0.65, hgt, pz + back), tgt: new THREE.Vector3(cx, 0, pz - (portrait ? 13 : 12)), fov: portrait ? 46 : 42 };
  }
  if (view === 2) { // 駕駛座：主角車內往前看
    return { pos: new THREE.Vector3(px, 2.15, pz + 0.6), tgt: new THREE.Vector3(px, 0.2, pz - 22), fov: portrait ? 62 : 54 };
  }
  // 車後（預設）
  return { pos: new THREE.Vector3(px * 0.55 + cx * 0.45, portrait ? 4.6 : 4.2, pz + (portrait ? 8.6 : 8.0)), tgt: new THREE.Vector3(px * 0.25 + cx * 0.75, 0.7, pz - 12), fov: portrait ? 56 : 46 };
}

// ---------- 主渲染 ----------
const hudArrows = document.getElementById("arrows");
const crashFxEl = document.getElementById("crashfx");
let lastView = -1, lastT = performance.now(), frames = 0;
let menuAngle = 0;

function laneToX(l) { return (l + 0.5) * LANE; }

function updateRoad(S, N) {
  const cz = -S.car.s;
  const mid = cz - (ROAD_LEN / 2 - ROAD_BACK);
  ground.position.z = mid;
  road.scale.x = N * LANE; road.position.set(N * LANE / 2, 0.02, mid);
  shoulders[0].position.set(-0.75 - 0.14, 0.012, mid); shoulders[1].position.set(N * LANE + 0.75 + 0.14, 0.012, mid);
  curbs[0].position.set(-0.14, 0.06, mid); curbs[1].position.set(N * LANE + 0.14, 0.06, mid);
  edges[0].position.set(0.24, 0.026, mid); edges[1].position.set(N * LANE - 0.24, 0.026, mid);
  for (let i = 0; i < patches.length; i++) {
    const side = i % 2 ? 1 : -1;
    const sIdx = Math.floor(S.car.s / 18) + Math.floor(i / 2) - 3;
    const s = sIdx * 18 + h1(sIdx, side) * 10;
    const off = 3.2 + h1(sIdx, side + 5) * 9;
    patches[i].position.set(side < 0 ? -1.6 - off : N * LANE + 1.6 + off, 0.004, -s);
  }
  // 車道虛線
  let di = 0;
  const s0 = Math.floor((S.car.s - ROAD_BACK) / 5.2) * 5.2;
  for (let l = 1; l < N; l++) {
    for (let s = s0; s < S.car.s + ROAD_LEN - ROAD_BACK; s += 5.2) {
      if (di >= 400) break;
      _dm.setPosition(l * LANE, 0.026, -(s + 1.3)); dashMesh.setMatrixAt(di++, _dm);
    }
  }
  dashMesh.count = di; dashMesh.instanceMatrix.needsUpdate = true;
  // 終點
  const fin = S.course.finish;
  if (isFinite(fin)) { buildFinish(N); finish.visible = true; finish.position.set(0, 0, -fin); }
  else finish.visible = false;
}

let decorKey = "";
function updateDecor(S, N) {
  const i0 = Math.floor((S.car.s - 30) / DECOR_STEP);
  const key = i0 + ":" + N + ":" + (isFinite(S.course.finish) ? S.course.finish : "inf");
  if (key === decorKey) return;
  decorKey = key;
  const count = Math.ceil((ROAD_LEN - 20) / DECOR_STEP);
  instReset();
  for (let k = 0; k < count; k++) placeDecor(i0 + k, N, S.course.finish);
  instFlush();
}
function placeDecor(idx, N, fin) {
  const s = idx * DECOR_STEP;
  for (const side of [-1, 1]) {
    const r = h1(idx, side);
    const edge = side < 0 ? -1.7 : N * LANE + 1.7;
    let kind = null, off = 0, sc = 1, rot = 0;
    const m = ((idx % 6) + 6) % 6;
    if (m === 0) { kind = "tree"; off = 3.0 + r * 1.2; sc = 1.25 + r * 0.3; }
    else if (m === 1) { kind = r < 0.5 ? "flower" : "cone"; off = kind === "cone" ? 0.75 : 1.6 + r; sc = kind === "cone" ? 1.1 : 1.6; }
    else if (m === 2) { kind = side < 0 ? "house" : "lamp"; off = kind === "house" ? 5.4 : 1.1; sc = kind === "house" ? 1.35 : 1.0; rot = side < 0 ? Math.PI / 2 : 0; }
    else if (m === 3) { kind = "fence"; off = 2.2; rot = Math.PI / 2; sc = 1.0; }
    else if (m === 4) { kind = r < 0.55 ? "tree" : "flower"; off = kind === "tree" ? 3.4 + r : 1.5; sc = kind === "tree" ? 1.1 + r * 0.3 : 1.7; }
    else { kind = side < 0 ? (r < 0.5 ? "bench" : "mailbox") : "tree"; off = kind === "tree" ? 5.8 : 2.4; sc = kind === "tree" ? 1.3 : 1.0; rot = kind === "tree" ? 0 : (side < 0 ? Math.PI / 2 : -Math.PI / 2); }
    if (kind === "fence" && h1(idx, side + 3) < 0.35) { kind = "flower"; off = 1.6; rot = 0; sc = 1.6; }
    const ps = -s - h1(idx, side + 9) * 3;
    // 終點旗旁邊不放東西，免得擋住旗子
    if (!(isFinite(fin) && Math.abs(ps - (-fin - 0.3)) < 2.2 && off < 1.5)) instAdd(kind, edge + side * off, ps, rot + (kind === "tree" ? r * 6.28 : 0), sc);
    // 遠一點的背景樹
    if (h1(idx, side + 11) < 0.6) instAdd("tree", edge + side * (10 + h1(idx, side + 13) * 8), -s - 3, r * 3, 1.5 + h1(idx, side + 12) * 0.6);
  }
}

const goals = [];
function updateGoals(S, N) {
  const fin = S.course.finish;
  const show = isFinite(fin) && fin - S.car.s < ROAD_LEN - ROAD_BACK - 10;
  while (goals.length < 2) { const g = new THREE.Group(); g.add(mergedObject(M.goal)); g.scale.setScalar(1.5); shadows(g); scene.add(g); goals.push(g); }
  goals[0].visible = goals[1].visible = !!show;
  if (show) {
    goals[0].position.set(-1.2, 0, -fin - 0.3);
    goals[1].position.set(N * LANE + 1.2, 0, -fin - 0.3);
    goals[1].rotation.y = Math.PI;
  }
}

function updateCars(S, dt, time) {
  const C = S.course, car = S.car, N = S.level.lanes;
  if (!player) { player = vehicle("player"); fitVehicle(player, 3.0, 1.6); }
  const px = laneToX(car.x), pz = -(car.s + 1.5);
  player.position.set(px, 0, pz);
  // 換道時微微側傾＋轉向，讓換道看得出來
  const lean = Math.max(-1, Math.min(1, (car.target - car.x) * 1.2));
  player.userData.holder.rotation.z += ((-lean * 0.07) - player.userData.holder.rotation.z) * Math.min(1, dt * 10);
  player.rotation.y += ((-lean * 0.16) - player.rotation.y) * Math.min(1, dt * 10);
  player.visible = S.view !== 2;

  const seen = new Set();
  const rows = C.rows;
  for (let i = Math.max(0, C.lo - 1); i < rows.length; i++) {
    const r = rows[i];
    if (r.d > car.s + 260) break;
    if (r.d + r.len < car.s - 14) continue;
    r.obs.forEach((o, k) => {
      const key = i + ":" + k;
      seen.add(key);
      let v = npcPool.get(key);
      const col = NPC_COLS[o.color % NPC_COLS.length];
      const kind = o.kind === "truck" ? "truck" : ((o.color + i) % 3 === 1 ? "bus" : "car");
      if (!v || v.userData.kind !== kind || v.userData.col !== col) {
        if (v) scene.remove(v);
        v = vehicle(kind, col);
        fitVehicle(v, o.len, 1.62);
        v.userData.col = col;
        npcPool.set(key, v);
      }
      const lane = S.obsLane(o, r);
      v.position.set(laneToX(lane), 0, -(r.d + o.len / 2));
      const u = v.userData;
      const warn = o.blink && (r.d - (car.s + 3.0)) / S.level.v < 0.95 && lane !== o.to;
      const on = warn && Math.floor(time / 160) % 2 === 0;
      if (u.indL) {
        u.indL.visible = on && o.to < o.lane;
        u.indR.visible = on && o.to > o.lane;
      }
      // 換道中的車微微轉向
      const dl = o.blink ? (o.to - lane) : 0;
      v.rotation.y = -Math.max(-1, Math.min(1, dl)) * 0.18;
      v.visible = !(S.view === 2 && r.d + o.len < car.s + 1.2);
    });
    if (r.coin >= 0 && !S.got[i]) {
      seen.add("c" + i);
      let c = coinPool[i % 64];
      // 以 row index 對應
    }
  }
  // 金幣
  updateCoins(S, time);
  for (const [key, v] of npcPool) if (!seen.has(key)) { scene.remove(v); npcPool.delete(key); }
  return { px, pz };
}
const coins = new Map();
function updateCoins(S, time) {
  const C = S.course, car = S.car;
  const seen = new Set();
  for (let i = Math.max(0, C.lo - 1); i < C.rows.length; i++) {
    const r = C.rows[i];
    if (r.d > car.s + 200) break;
    if (r.coin < 0 || S.got[i] || r.d + r.len < car.s - 6) continue;
    seen.add(i);
    let c = coins.get(i);
    if (!c) {
      c = new THREE.Group();
      const m = mergedObject(M.coin); m.scale.setScalar(1.25); c.add(m);
      c.add(blob(1.0, 0.6));
      shadows(c); scene.add(c); coins.set(i, c);
    }
    c.position.set(laneToX(r.coin), 0.35 + Math.sin(time / 300 + i) * 0.12, -(r.d + r.len * 0.5));
    c.rotation.y = time / 600 + i;
  }
  for (const [i, c] of coins) if (!seen.has(i)) { scene.remove(c); coins.delete(i); }
}

function renderMenuScene(time) {
  // 選單背後：停在路邊的奶油黃小車與小村莊
  if (!player) { player = vehicle("player"); fitVehicle(player, 3.0, 1.6); }
  for (const [, v] of npcPool) scene.remove(v);
  npcPool.clear();
  for (const [, c] of coins) scene.remove(c);
  coins.clear();
  const N = 3;
  const fake = { car: { s: 8, x: 1, target: 1 }, level: { lanes: N }, course: { finish: Infinity } };
  updateRoad(fake, N); updateDecor(fake, N);
  goals.forEach((g) => (g.visible = false));
  player.visible = true; player.position.set(laneToX(1), 0, -9.5); player.rotation.y = -0.55; // 斜斜停著，看得到車尾與側面
  menuAngle += 0;
  const a = 0.0;
  camera.fov = W / H < 1 ? 50 : 42; camera.updateProjectionMatrix();
  // 讓小車出現在標題卡與「怎麼玩」卡之間的透明展示區
  const st = document.getElementById("stage");
  const r = st ? st.getBoundingClientRect() : null;
  const fy = r && r.height ? (r.top + r.height / 2) / H : 0.3;
  const pc = new THREE.Vector3(laneToX(1), 0.85, -9.5);
  camera.position.set(pc.x + 7.4, 6.6, pc.z + 13.2);
  const portrait = W / H < 1;
  camera.fov = portrait ? 42 : 38; camera.updateProjectionMatrix();
  const fwd = pc.clone().sub(camera.position).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const dist = camera.position.distanceTo(pc);
  const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tgt = pc.clone().addScaledVector(up, (2 * fy - 1) * th * dist).addScaledVector(right, 0.12 * th * dist * camera.aspect);
  camera.lookAt(tgt);
  sun.position.set(laneToX(1) + 8, 16, -2); sun.target.position.set(laneToX(1), 0, -12);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const S = window.__HD_STATE__ ? window.__HD_STATE__() : null;
  if (!S) return;
  // 首頁被關卡地圖完整蓋住：載入完成後不再重繪 3D，省電也不卡手
  if (S.st === "menu" && window.__ready) return;
  if (S.st === "menu" || !S.course || !S.car) {
    renderMenuScene(now);
  } else {
    const N = S.level.lanes;
    updateRoad(S, N); updateDecor(S, N); updateGoals(S, N);
    const { px, pz } = updateCars(S, dt, now);
    const w = wantCamera(S.view, px, pz, N, W / H);
    if (!camInit || lastView !== S.view || S.t < 0.05) { camPos.copy(w.pos); camTgt.copy(w.tgt); camInit = true; lastView = S.view; }
    const k = 1 - Math.exp(-dt * 7);
    camPos.lerp(w.pos, k); camTgt.lerp(w.tgt, k);
    if (Math.abs(camera.fov - w.fov) > 0.01) { camera.fov += (w.fov - camera.fov) * k; camera.updateProjectionMatrix(); }
    camera.position.copy(camPos); camera.lookAt(camTgt);
    sun.position.set(px + 9, 18, pz + 6); sun.target.position.set(px, 0, pz - 6);
    if (hudArrows) hudArrows.hidden = !(S.st === "play" && S.t < 3 && !S.bot);
  }
  if (crashFxEl) crashFxEl.style.opacity = (S.st === "result" && S.result && !S.result.ok) ? String(Math.max(0, S.crashFx) * 0.45) : "0";
  renderer.render(scene, camera);
  frames++;
  if (!window.__ready && frames >= 2) { window.__ready = true; if (loading) loading.hidden = true; }
}

modelsReady.then(() => { requestAnimationFrame(frame); }).catch((e) => {
  console.error("model load failed", e);
  if (loading) loading.textContent = "載入失敗，請重新整理";
});
