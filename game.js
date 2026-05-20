import * as THREE from "three";

const text = {
  chooseMode: "\u8acb\u9078\u64c7\u904a\u6232\u6a21\u5f0f",
  singleReady: "\u55ae\u4eba\u6e2c\u8a66\u6a21\u5f0f\uff1a\u9583\u907f bot \u5b50\u5f48\u4e26\u53cd\u64ca",
  multiConnecting: "\u591a\u4eba\u6a21\u5f0f\uff1a\u9023\u7dda\u4e2d...",
  multiReady: "\u5df2\u9023\u7dda\uff0c\u958b\u53e6\u4e00\u500b\u8996\u7a97\u53ef\u591a\u4eba\u6e2c\u8a66",
  multiClosed: "\u9023\u7dda\u4e2d\u65b7\uff0c\u91cd\u65b0\u6574\u7406\u53ef\u518d\u8a66",
  joinedArena: "\u9032\u5165\u6e2c\u8a66\u5834",
  joined: "\u52a0\u5165",
  knocked: "\u64ca\u5012",
  you: "\u4f60",
  player: "\u73a9\u5bb6",
  bot: "BOT",
  slow: "\u6162\u5f48",
  fast: "\u5feb\u5f48",
  exit: "\u5df2\u9000\u51fa\u904a\u6232",
  flyOn: "\u98db\u884c\u958b",
  flyOff: "\u98db\u884c\u95dc",
  heal: "\u88dc\u8840",
  magic: "\u9b54\u6cd5"
};

const statusEl = document.querySelector("#status");
const healthEl = document.querySelector("#health");
const scoreEl = document.querySelector("#score");
const onlineEl = document.querySelector("#online");
const ammoTypeEl = document.querySelector("#ammoType");
const hitFlashEl = document.querySelector("#hitFlash");
const deathOverlay = document.querySelector("#deathOverlay");
const deathCountEl = document.querySelector("#deathCount");
const startButton = document.querySelector("#startButton");
const singleButton = document.querySelector("#singleButton");
const multiButton = document.querySelector("#multiButton");
const exitButton = document.querySelector("#exitButton");
const modeMenu = document.querySelector("#modeMenu");
const feedEl = document.querySelector("#feed");
const movePad = document.querySelector("#movePad");
const moveKnob = movePad.querySelector("span");
const lookPad = document.querySelector("#lookPad");
const lookKnob = lookPad.querySelector("span");
const fireButton = document.querySelector("#fireButton");
const ammoButton = document.querySelector("#ammoButton");
const jumpButton = document.querySelector("#jumpButton");
const descendButton = document.querySelector("#descendButton");
const flyButton = document.querySelector("#flyButton");
const magicButton = document.querySelector("#magicButton");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbdeeff);
scene.fog = new THREE.Fog(0xbdeeff, 34, 96);

const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(0, 1.6, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.querySelector("#game").prepend(renderer.domElement);

const clock = new THREE.Clock();
const players = new Map();
const bullets = new Map();
const healthPickups = [];
const obstacles = [];
const skyActors = [];
const keys = new Set();
const movement = new THREE.Vector2();
const lookDelta = new THREE.Vector2();
const moveDirection = new THREE.Vector3();
const playerPosition = new THREE.Vector3(0, 1.6, 8);
const cameraTarget = new THREE.Vector3();
const cameraIdeal = new THREE.Vector3();
const cameraOffset = new THREE.Vector3();
const shotOrigin = new THREE.Vector3();
const shotDirectionTemp = new THREE.Vector3();
const aimPoint = new THREE.Vector3();
const aimForward = new THREE.Vector3();
const aimEuler = new THREE.Euler(0, 0, 0, "YXZ");
const cameraLookPoint = new THREE.Vector3();
const cameraBack = new THREE.Vector3();
const botMoveTarget = new THREE.Vector3(0, 1.6, -12);
const playerGeometry = new THREE.CapsuleGeometry(0.45, 1.1, 5, 10);
const playerCollisionRadius = 0.62;
const enemyMaterial = new THREE.MeshStandardMaterial({ color: 0xe75c4f, roughness: 0.55 });
const localMaterial = new THREE.MeshStandardMaterial({ color: 0x5fb6ff, roughness: 0.55 });
const botMaterial = new THREE.MeshStandardMaterial({ color: 0xf0cf69, roughness: 0.58 });
const slowBulletMaterial = new THREE.MeshStandardMaterial({ color: 0xffdf63, emissive: 0xcc8f12, emissiveIntensity: 1.8 });
const fastBulletMaterial = new THREE.MeshStandardMaterial({ color: 0xa8f1ff, emissive: 0x48bfff, emissiveIntensity: 2.1 });

let myId = null;
let socket = null;
let mode = "menu";
let ammoType = "slow";
let yaw = 0;
let pitch = 0;
let localHealth = 100;
let localScore = 0;
let sendTimer = 0;
let botShotTimer = 0;
let localShotTimer = 0;
let magicShotTimer = 0;
let verticalVelocity = 0;
let isFlying = false;
let isGrounded = true;
let jumpHeld = false;
let descendHeld = false;
let fireHeld = false;
let shakeTime = 0;
let shakeDuration = 0;
let shakeStrength = 0;
let hitFlashTime = 0;
let isDead = false;
let respawnAt = 0;
let botDead = false;
let botRespawnAt = 0;
let botRespawnSprite = null;
let botMoveTimer = 0;

const bulletSettings = {
  slow: { speed: 18, radius: 0.34, life: 8.5, damage: 34 },
  fast: { speed: 78, radius: 0.13, life: 2.2, damage: 22 },
  comet: { speed: 32, radius: 0.62, life: 7.5, damage: 48, splash: 5.2 }
};

function createGrassMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#65b85f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 1800; i += 1) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const length = 3 + Math.random() * 8;
    ctx.strokeStyle = Math.random() > 0.5 ? "rgba(34, 126, 42, 0.48)" : "rgba(167, 222, 117, 0.34)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.random() * 3 - 1.5, y - length);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(28, 28);
  return new THREE.MeshStandardMaterial({ color: 0x89c96d, map: texture, roughness: 0.96 });
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(150, 150),
  createGrassMaterial()
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(150, 50, 0xf3f6f7, 0x575d62);
grid.position.y = 0.02;

scene.add(new THREE.HemisphereLight(0xddefff, 0x3e463d, 1.8));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(8, 16, 6);
sun.castShadow = true;
scene.add(sun);

const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(5, 32, 16),
  new THREE.MeshBasicMaterial({ color: 0xfff1a6 })
);
sunDisc.position.set(42, 46, -62);
scene.add(sunDisc);

function createSkyActor(kind, radius, height, speed, phase, scale, color) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.ConeGeometry(0.16 * scale, 0.95 * scale, 8),
    new THREE.MeshBasicMaterial({ color })
  );
  body.rotation.x = Math.PI / 2;
  const wingGeometry = new THREE.ConeGeometry(0.28 * scale, 1.15 * scale, 3);
  const wingMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88 });
  const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
  const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
  leftWing.position.set(-0.42 * scale, 0, 0);
  rightWing.position.set(0.42 * scale, 0, 0);
  leftWing.rotation.z = Math.PI / 2;
  rightWing.rotation.z = -Math.PI / 2;
  group.add(body, leftWing, rightWing);

  if (kind === "pterodactyl") {
    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.12 * scale, 0.55 * scale, 5),
      new THREE.MeshBasicMaterial({ color: 0x87634a })
    );
    crest.position.set(0, 0.04 * scale, 0.48 * scale);
    crest.rotation.x = -Math.PI / 2;
    group.add(crest);
  }

  scene.add(group);
  skyActors.push({ group, leftWing, rightWing, radius, height, speed, phase, scale });
}

function createSkyActors() {
  createSkyActor("bird", 34, 20, 0.34, 0.2, 1.15, 0x223044);
  createSkyActor("bird", 48, 26, -0.22, 1.8, 0.85, 0x2d394a);
  createSkyActor("eagle", 58, 34, 0.18, 3.7, 1.75, 0x5b3d24);
  createSkyActor("pterodactyl", 66, 30, -0.13, 5.1, 2.25, 0x7b6b5f);
  createSkyActor("bird", 42, 23, 0.29, 4.5, 0.95, 0x1f2f3a);
}

const obstacleSpecs = [
  { type: "box", x: 0, z: -74, y: 3.5, w: 150, h: 7, d: 2.6, color: 0x9aa0a6, r: 0 },
  { type: "box", x: 0, z: 74, y: 3.5, w: 150, h: 7, d: 2.6, color: 0x9aa0a6, r: 0 },
  { type: "box", x: -74, z: 0, y: 3.5, w: 2.6, h: 7, d: 150, color: 0x9aa0a6, r: 0 },
  { type: "box", x: 74, z: 0, y: 3.5, w: 2.6, h: 7, d: 150, color: 0x9aa0a6, r: 0 },
  { type: "tree", x: -48, z: -44, radius: 3.4, h: 12, color: 0x2f8d3b },
  { type: "tree", x: -34, z: -24, radius: 2.6, h: 9, color: 0x3ea34b },
  { type: "tree", x: -58, z: 12, radius: 4.2, h: 14, color: 0x1f7a39 },
  { type: "tree", x: -42, z: 38, radius: 3.1, h: 11, color: 0x5bae43 },
  { type: "tree", x: -20, z: 52, radius: 4.8, h: 15, color: 0x2e7f45 },
  { type: "tree", x: -18, z: -8, radius: 2.2, h: 8, color: 0x64b64d },
  { type: "tree", x: -4, z: 24, radius: 3.8, h: 13, color: 0x278c55 },
  { type: "tree", x: 12, z: -36, radius: 3.2, h: 10, color: 0x3e9f3e },
  { type: "tree", x: 22, z: -8, radius: 5.1, h: 16, color: 0x226f38 },
  { type: "tree", x: 30, z: 34, radius: 2.8, h: 10, color: 0x6bbf59 },
  { type: "tree", x: 48, z: -26, radius: 4.4, h: 14, color: 0x2f9344 },
  { type: "tree", x: 56, z: 18, radius: 3.5, h: 12, color: 0x4aa64c },
  { type: "tree", x: 5, z: 56, radius: 2.4, h: 9, color: 0x72bd4f },
  { type: "tree", x: 0, z: 0, radius: 4.6, h: 15, color: 0x287b34 },
  { type: "tree", x: 40, z: 52, radius: 4.7, h: 15, color: 0x267243 },
  { type: "tree", x: -60, z: -12, radius: 2.7, h: 10, color: 0x3f9859 },
  { type: "tree", x: 62, z: -52, radius: 3.3, h: 12, color: 0x2d8d4d },
  { type: "tree", x: -8, z: -58, radius: 4.1, h: 13, color: 0x4aab41 }
];

function createArenaObstacles() {
  for (const spec of obstacleSpecs) {
    const obstacleY = spec.y ?? spec.h / 2;
    const material = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.62 });
    let mesh;
    let radius;
    if (spec.type === "box") {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h, spec.d), material);
      mesh.rotation.y = spec.r || 0;
      radius = Math.hypot(spec.w, spec.d) / 2;
    } else if (spec.type === "tree") {
      mesh = new THREE.Group();
      const trunkHeight = spec.h * 0.48;
      const trunkRadius = Math.max(0.28, spec.radius * 0.18);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkRadius * 0.8, trunkRadius, trunkHeight, 9),
        new THREE.MeshStandardMaterial({ color: 0x7b4b2a, roughness: 0.9 })
      );
      trunk.position.y = trunkHeight / 2;
      const crownMaterial = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.82 });
      const crownA = new THREE.Mesh(new THREE.SphereGeometry(spec.radius, 18, 12), crownMaterial);
      crownA.scale.set(1, 0.72, 1);
      crownA.position.set(0, trunkHeight + spec.radius * 0.45, 0);
      const crownB = new THREE.Mesh(new THREE.SphereGeometry(spec.radius * 0.72, 16, 10), crownMaterial);
      crownB.position.set(-spec.radius * 0.45, trunkHeight + spec.radius * 0.9, spec.radius * 0.18);
      const crownC = new THREE.Mesh(new THREE.SphereGeometry(spec.radius * 0.62, 16, 10), crownMaterial);
      crownC.position.set(spec.radius * 0.5, trunkHeight + spec.radius * 0.82, -spec.radius * 0.24);
      mesh.add(trunk, crownA, crownB, crownC);
      radius = spec.radius;
    } else if (spec.type === "cylinder") {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(spec.radius, spec.radius, spec.h, 28), material);
      radius = spec.radius;
    } else {
      mesh = new THREE.Mesh(new THREE.ConeGeometry(spec.radius, spec.h, 3), material);
      mesh.rotation.y = Math.PI / 6;
      radius = spec.radius;
    }
    mesh.position.set(spec.x, spec.type === "tree" ? 0 : obstacleY, spec.z);
    mesh.traverse((part) => {
      if (!part.isMesh) return;
      part.castShadow = true;
      part.receiveShadow = true;
    });
    scene.add(mesh);
    obstacles.push({ ...spec, y: obstacleY, mesh, radius });
  }
}

function createHealthPickups() {
  [
    [-24, 1, -28],
    [22, 1, 18],
    [48, 1, -34],
    [-48, 1, 32],
    [4, 1, 48]
  ].forEach(([x, y, z]) => {
    const group = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 0.18, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x224422, emissiveIntensity: 0.25 })
    );
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.36), new THREE.MeshStandardMaterial({ color: 0x31e981, emissive: 0x0f7f42, emissiveIntensity: 0.8 }));
    const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 1.35), crossA.material);
    group.add(base, crossA, crossB);
    group.position.set(x, y, z);
    scene.add(group);
    healthPickups.push({ group, baseY: y, active: true, respawnAt: 0 });
  });
}

createArenaObstacles();
createHealthPickups();
createSkyActors();

function addFeed(message) {
  const item = document.createElement("li");
  item.textContent = message;
  feedEl.prepend(item);
  while (feedEl.children.length > 5) feedEl.lastChild.remove();
  setTimeout(() => item.remove(), 4800);
}

function makeNameTag(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 28px Segoe UI";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 32);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sprite.scale.set(2.3, 0.58, 1);
  sprite.position.y = 1.45;
  return sprite;
}

function spawnPoint() {
  for (let i = 0; i < 60; i += 1) {
    const point = {
      x: Math.round((Math.random() * 108 - 54) * 10) / 10,
      y: 1.6,
      z: Math.round((Math.random() * 108 - 54) * 10) / 10
    };
    if (!pointHitsObstacle(point, 3)) return point;
  }
  return { x: 0, y: 1.6, z: 58 };
}

function upsertPlayer(player) {
  let entry = players.get(player.id);
  if (!entry) {
    const isLocal = player.id === myId;
    const material = isLocal ? localMaterial : player.id === "bot" ? botMaterial : enemyMaterial;
    const mesh = new THREE.Mesh(playerGeometry, material);
    mesh.castShadow = true;
    mesh.visible = true;
    const tag = makeNameTag(isLocal ? text.you : player.name);
    tag.visible = !isLocal;
    mesh.add(tag);
    scene.add(mesh);
    entry = { ...player, mesh, targetPosition: new THREE.Vector3() };
    players.set(player.id, entry);
  }

  entry.name = player.name;
  entry.health = player.health;
  entry.score = player.score;
  entry.rotationY = player.rotationY || 0;
  entry.position = player.position;
  entry.targetPosition.set(player.position.x, player.position.y - 0.8, player.position.z);
  entry.mesh.position.copy(entry.targetPosition);
  entry.mesh.rotation.y = entry.rotationY;

  if (player.id === myId) {
    const wasDead = isDead;
    localHealth = player.health;
    localScore = player.score;
    if (localHealth > 0) {
      isDead = false;
      deathOverlay.hidden = true;
      playerPosition.set(player.position.x, player.position.y, player.position.z);
      entry.mesh.visible = true;
    } else if (!wasDead) {
      startPlayerDeath(false);
    }
    healthEl.textContent = localHealth;
    scoreEl.textContent = localScore;
  }
  onlineEl.textContent = players.size;
}

function removeAllPlayers() {
  for (const entry of players.values()) scene.remove(entry.mesh);
  players.clear();
  onlineEl.textContent = "0";
}

function syncWorld(playerList) {
  const seen = new Set();
  playerList.forEach((player) => {
    seen.add(player.id);
    upsertPlayer(player);
  });
  for (const [id, entry] of players) {
    if (seen.has(id)) continue;
    scene.remove(entry.mesh);
    players.delete(id);
  }
  onlineEl.textContent = players.size;
}

function removeAllBullets() {
  for (const bullet of bullets.values()) {
    scene.remove(bullet.mesh);
    if (bullet.trail) scene.remove(bullet.trail);
  }
  bullets.clear();
}

function createBullet(data) {
  const existing = bullets.get(data.id);
  if (existing) {
    if (!data.predicted) {
      existing.predicted = false;
      existing.previousPosition.copy(existing.position);
      existing.position.set(data.position.x, data.position.y, data.position.z);
      existing.direction.set(data.direction.x, data.direction.y, data.direction.z).normalize();
      updateBulletVisual(existing);
    }
    return existing;
  }

  const settings = bulletSettings[data.kind] || bulletSettings.slow;
  const geometry = new THREE.SphereGeometry(settings.radius, data.kind === "comet" ? 24 : 16, 12);
  const material = data.kind === "fast" ? fastBulletMaterial : data.kind === "comet"
    ? new THREE.MeshStandardMaterial({ color: 0x7a5cff, emissive: 0xff8a2d, emissiveIntensity: 2.4, roughness: 0.35 })
    : slowBulletMaterial;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(data.position.x, data.position.y, data.position.z);
  scene.add(mesh);

  let trail = null;
  if (data.kind === "fast" || data.kind === "comet") {
    trail = new THREE.Group();
    const trailLength = data.kind === "comet" ? 10.5 : 7.5;
    const glowScale = data.kind === "comet" ? 1.9 : 1;
    const trailColor = data.kind === "comet" ? 0xff9b35 : 0x4bd7ff;
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055 * glowScale, 0.18 * glowScale, trailLength, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: data.kind === "comet" ? 0xfff0a8 : 0xcaf8ff, transparent: true, opacity: 0.78, depthWrite: false })
    );
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * glowScale, 0.42 * glowScale, trailLength + 1.3, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: trailColor, transparent: true, opacity: data.kind === "comet" ? 0.34 : 0.23, depthWrite: false })
    );
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([mesh.position.clone(), mesh.position.clone()]),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
    );
    trail.add(core, glow, line);
    scene.add(trail);
  }

  const bullet = {
    id: data.id,
    ownerId: data.ownerId,
    kind: data.kind,
    position: mesh.position.clone(),
    previousPosition: mesh.position.clone(),
    direction: new THREE.Vector3(data.direction.x, data.direction.y, data.direction.z).normalize(),
    speed: settings.speed,
    life: settings.life,
    radius: settings.radius,
    damage: settings.damage,
    splash: settings.splash || 0,
    predicted: Boolean(data.predicted),
    predictedUntil: performance.now() + 450,
    mesh,
    trail
  };
  bullets.set(bullet.id, bullet);
  return bullet;
}

function removeBullet(id) {
  const bullet = bullets.get(id);
  if (!bullet) return;
  scene.remove(bullet.mesh);
  if (bullet.trail) scene.remove(bullet.trail);
  bullets.delete(id);
}

function updateBulletVisual(bullet) {
  bullet.mesh.position.copy(bullet.position);
  if (!bullet.trail) return;
  const back = bullet.position.clone().addScaledVector(bullet.direction, bullet.kind === "comet" ? -11.5 : -8.5);
  const middle = bullet.position.clone().add(back).multiplyScalar(0.5);
  bullet.trail.position.copy(middle);
  bullet.trail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bullet.direction);
  const line = bullet.trail.children[2];
  line.geometry.dispose();
  line.geometry = new THREE.BufferGeometry().setFromPoints([
    bullet.trail.worldToLocal(back.clone()),
    bullet.trail.worldToLocal(bullet.position.clone())
  ]);
}

function pointHitsObstacle(point, extraRadius = 0) {
  return obstacles.some((obstacle) => {
    const dy = Math.abs(point.y - obstacle.y);
    if (dy > obstacle.h / 2 + extraRadius) return false;
    const dx = point.x - obstacle.x;
    const dz = point.z - obstacle.z;
    if (obstacle.type === "box") {
      return Math.abs(dx) < obstacle.w / 2 + extraRadius && Math.abs(dz) < obstacle.d / 2 + extraRadius;
    }
    return Math.hypot(dx, dz) < obstacle.radius + extraRadius;
  });
}

function showCometBlast(position) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 5.2, 48),
    new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(position);
  ring.position.y = Math.max(0.08, position.y - 0.8);
  scene.add(ring);
  const started = performance.now();
  const animateRing = () => {
    const age = (performance.now() - started) / 520;
    if (age >= 1) {
      scene.remove(ring);
      ring.geometry.dispose();
      ring.material.dispose();
      return;
    }
    ring.scale.setScalar(1 + age * 1.5);
    ring.material.opacity = 0.72 * (1 - age);
    requestAnimationFrame(animateRing);
  };
  animateRing();
}

function takeDamage(amount, attackerId) {
  if (isDead) return;
  localHealth = Math.max(0, localHealth - amount);
  healthEl.textContent = localHealth;
  triggerHitFlash();
  if (localHealth <= 0) {
    const attacker = players.get(attackerId)?.name || text.player;
    addFeed(`${attacker} ${text.knocked} ${text.you}`);
    startPlayerDeath();
  }
}

function startPlayerDeath(localRespawn = true) {
  isDead = true;
  respawnAt = localRespawn ? performance.now() + 10000 : 0;
  fireHeld = false;
  jumpHeld = false;
  descendHeld = false;
  localHealth = 0;
  healthEl.textContent = localHealth;
  deathOverlay.hidden = false;
  deathCountEl.textContent = localRespawn ? "10" : "...";
  const local = players.get(myId);
  if (local) local.mesh.visible = false;
}

function respawnPlayer() {
  const spawn = spawnPoint();
  isDead = false;
  deathOverlay.hidden = true;
  localHealth = 100;
  healthEl.textContent = localHealth;
  playerPosition.set(spawn.x, spawn.y, spawn.z);
  verticalVelocity = 0;
  isFlying = false;
  isGrounded = true;
  const local = players.get(myId);
  if (local) {
    local.health = 100;
    local.position = spawn;
    local.mesh.visible = true;
    local.mesh.position.set(spawn.x, spawn.y - 0.8, spawn.z);
  }
}

function makeBotRespawnSprite(seconds) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sprite.scale.set(4.2, 4.2, 1);
  sprite.userData.canvas = canvas;
  sprite.userData.texture = texture;
  updateBotRespawnSprite(sprite, seconds);
  return sprite;
}

function updateBotRespawnSprite(sprite, seconds) {
  const canvas = sprite.userData.canvas;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255, 126, 38, 0.22)";
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ff9a2f";
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(128, 128, 96, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (seconds / 10));
  ctx.stroke();
  ctx.fillStyle = "#fff3d7";
  ctx.font = "900 88px Segoe UI";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(seconds), 128, 118);
  ctx.font = "700 28px Segoe UI";
  ctx.fillText("BOT", 128, 182);
  sprite.userData.texture.needsUpdate = true;
}

function startBotDeath(bot) {
  if (botDead) return;
  botDead = true;
  botRespawnAt = performance.now() + 10000;
  bot.health = 0;
  bot.mesh.visible = false;
  removeBotRespawnSprite();
  botRespawnSprite = makeBotRespawnSprite(10);
  botRespawnSprite.position.set(bot.position.x, 2.7, bot.position.z);
  scene.add(botRespawnSprite);
}

function removeBotRespawnSprite() {
  if (!botRespawnSprite) return;
  scene.remove(botRespawnSprite);
  botRespawnSprite.material.map?.dispose();
  botRespawnSprite.material.dispose();
  botRespawnSprite = null;
}

function respawnBot() {
  const bot = players.get("bot");
  if (!bot) {
    removeBotRespawnSprite();
    botDead = false;
    return;
  }
  const spawn = spawnPoint();
  botDead = false;
  bot.health = 100;
  bot.position = spawn;
  bot.mesh.visible = true;
  bot.mesh.position.set(spawn.x, spawn.y - 0.8, spawn.z);
  botMoveTarget.copy(new THREE.Vector3(spawn.x, spawn.y, spawn.z));
  botMoveTimer = 0;
  removeBotRespawnSprite();
}

function updateRespawns() {
  const now = performance.now();
  if (isDead) {
    if (respawnAt > 0) {
      const seconds = Math.max(0, Math.ceil((respawnAt - now) / 1000));
      deathCountEl.textContent = String(seconds);
      if (now >= respawnAt) respawnPlayer();
    }
  }
  if (botDead && botRespawnSprite) {
    const seconds = Math.max(0, Math.ceil((botRespawnAt - now) / 1000));
    updateBotRespawnSprite(botRespawnSprite, seconds);
    botRespawnSprite.position.y = 2.7 + Math.sin(now * 0.006) * 0.35;
    if (now >= botRespawnAt) respawnBot();
  } else if (botDead && now >= botRespawnAt) {
    respawnBot();
  }
}

function addCameraShake(strength = 0.16, duration = 0.18) {
  shakeStrength = Math.max(shakeStrength, strength);
  shakeDuration = Math.max(shakeDuration, duration);
  shakeTime = Math.max(shakeTime, duration);
}

function triggerHitFlash() {
  hitFlashTime = 0.24;
  hitFlashEl.style.opacity = "1";
}

function localShoot(ownerId = myId, forcedKind = ammoType, originOverride = null, targetOverride = null) {
  if (ownerId === myId && isDead) return;
  if (mode === "menu" || !ownerId) return;
  const now = performance.now();
  if (ownerId === myId && forcedKind === "comet" && now - magicShotTimer < 1300) return;
  if (ownerId === myId && forcedKind !== "comet" && now - localShotTimer < 220) return;

  const origin = originOverride || shotOrigin.copy(playerPosition).add(new THREE.Vector3(0, 0.82, 0));
  let shotDirection;
  if (targetOverride) {
    shotDirection = targetOverride.clone().sub(origin).normalize();
  } else {
    getAimDirection(aimForward);
    aimPoint.copy(origin).addScaledVector(aimForward, 80);
    shotDirection = shotDirectionTemp.copy(aimPoint).sub(origin).normalize().clone();
    origin.addScaledVector(shotDirection, 0.85);
  }

  const bulletId = `${ownerId}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const bulletPayload = {
    id: bulletId,
    ownerId,
    kind: forcedKind,
    position: { x: origin.x, y: origin.y, z: origin.z },
    direction: { x: shotDirection.x, y: shotDirection.y, z: shotDirection.z }
  };

  if (mode === "multi") {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    if (ownerId === myId && forcedKind === "comet") magicShotTimer = now;
    if (ownerId === myId && forcedKind !== "comet") localShotTimer = now;
    createBullet({ ...bulletPayload, predicted: true });
    addCameraShake(forcedKind === "comet" ? 0.34 : 0.13, forcedKind === "comet" ? 0.28 : 0.14);
    socket.send(JSON.stringify({
      type: "shoot",
      clientShotId: bulletId,
      kind: forcedKind,
      origin: bulletPayload.position,
      direction: bulletPayload.direction
    }));
    return;
  }

  if (ownerId === myId && forcedKind === "comet") magicShotTimer = now;
  if (ownerId === myId && forcedKind !== "comet") localShotTimer = now;
  createBullet(bulletPayload);
  if (ownerId === myId) addCameraShake(forcedKind === "comet" ? 0.34 : 0.13, forcedKind === "comet" ? 0.28 : 0.14);
}

function castMagic() {
  localShoot(myId, "comet");
}

function toggleAmmo() {
  ammoType = ammoType === "slow" ? "fast" : "slow";
  ammoTypeEl.textContent = ammoType === "slow" ? text.slow : text.fast;
  ammoButton.textContent = ammoType === "slow" ? text.slow : text.fast;
}

function toggleFly() {
  if (mode === "menu") return;
  isFlying = !isFlying;
  flyButton.textContent = isFlying ? text.flyOn : text.flyOff;
  addFeed(isFlying ? text.flyOn : text.flyOff);
}

function updateCamera() {
  pitch = THREE.MathUtils.clamp(pitch, -1.15, 0.85);
}

function getAimDirection(target) {
  aimEuler.set(pitch, yaw, 0);
  return target.set(0, 0, -1).applyEuler(aimEuler).normalize();
}

function sendState() {
  if (mode !== "multi" || !socket || socket.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({
    type: "state",
    position: { x: playerPosition.x, y: playerPosition.y, z: playerPosition.z },
    rotationY: yaw
  }));
}

function startSingleMode() {
  mode = "single";
  myId = "local";
  socket?.close();
  socket = null;
  removeAllPlayers();
  removeAllBullets();
  modeMenu.hidden = true;
  startButton.hidden = false;
  exitButton.hidden = false;
  statusEl.textContent = text.singleReady;
  playerPosition.set(0, 1.6, 8);
  verticalVelocity = 0;
  isFlying = false;
  isGrounded = true;
  isDead = false;
  botDead = false;
  deathOverlay.hidden = true;
  if (botRespawnSprite) {
    removeBotRespawnSprite();
  }
  flyButton.textContent = text.flyOff;
  localHealth = 100;
  localScore = 0;
  healthEl.textContent = localHealth;
  scoreEl.textContent = localScore;
  upsertPlayer({ id: myId, name: text.you, position: { x: 0, y: 1.6, z: 8 }, rotationY: 0, health: 100, score: 0 });
  upsertPlayer({ id: "bot", name: text.bot, position: { x: 0, y: 1.6, z: -12 }, rotationY: 0, health: 100, score: 0 });
  botMoveTarget.set(0, 1.6, -12);
  botMoveTimer = 0;
  addFeed(text.joinedArena);
}

function startMultiMode() {
  mode = "multi";
  myId = null;
  removeAllPlayers();
  removeAllBullets();
  modeMenu.hidden = true;
  startButton.hidden = false;
  exitButton.hidden = false;
  statusEl.textContent = text.multiConnecting;
  playerPosition.set(0, 1.6, 8);
  verticalVelocity = 0;
  isFlying = false;
  isGrounded = true;
  keys.clear();
  touchMove.set(0, 0);
  lookDelta.set(0, 0);
  flyButton.textContent = text.flyOff;
  connect();
}

function exitGame() {
  socket?.close();
  socket = null;
  if (document.pointerLockElement) document.exitPointerLock();
  mode = "menu";
  myId = null;
  removeAllPlayers();
  removeAllBullets();
  modeMenu.hidden = false;
  startButton.hidden = true;
  exitButton.hidden = true;
  statusEl.textContent = text.exit;
  localHealth = 100;
  localScore = 0;
  verticalVelocity = 0;
  isFlying = false;
  isGrounded = true;
  isDead = false;
  botDead = false;
  deathOverlay.hidden = true;
  if (botRespawnSprite) {
    removeBotRespawnSprite();
  }
  ammoType = "slow";
  playerPosition.set(0, 1.6, 8);
  healthEl.textContent = localHealth;
  scoreEl.textContent = localScore;
  onlineEl.textContent = "0";
  ammoTypeEl.textContent = text.slow;
  ammoButton.textContent = text.slow;
  flyButton.textContent = text.flyOff;
}

function connect() {
  socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`);
  socket.addEventListener("open", () => {
    statusEl.textContent = text.multiReady;
  });
  socket.addEventListener("close", () => {
    if (mode === "multi") statusEl.textContent = text.multiClosed;
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "welcome") {
      myId = message.id;
      syncWorld(message.players);
      const local = players.get(myId);
      if (local?.targetPosition) {
        playerPosition.set(local.position.x, local.position.y, local.position.z);
        sendState();
      }
      addFeed(text.joinedArena);
    }
    if (message.type === "joined") {
      upsertPlayer(message.player);
      addFeed(`${message.player.name} ${text.joined}`);
    }
    if (message.type === "left") {
      const entry = players.get(message.id);
      if (entry) {
        scene.remove(entry.mesh);
        players.delete(message.id);
        onlineEl.textContent = players.size;
      }
    }
    if (message.type === "state") upsertPlayer(message.player);
    if (message.type === "world") syncWorld(message.players);
    if (message.type === "bulletSpawn") createBullet(message.bullet);
    if (message.type === "bulletMove") {
      const bullet = bullets.get(message.id);
      if (bullet) {
        bullet.predicted = false;
        bullet.previousPosition.copy(bullet.position);
        bullet.position.set(message.position.x, message.position.y, message.position.z);
        updateBulletVisual(bullet);
      }
    }
    if (message.type === "bulletRemove") removeBullet(message.id);
    if (message.type === "cometBlast") showCometBlast(new THREE.Vector3(message.position.x, message.position.y, message.position.z));
    if (message.type === "damage" && message.targetId === myId) {
      localHealth = message.health;
      healthEl.textContent = localHealth;
      triggerHitFlash();
      if (localHealth <= 0) startPlayerDeath(false);
    } else if (message.type === "damage") {
      const target = players.get(message.targetId);
      if (target) target.health = message.health;
    }
    if (message.type === "score") {
      syncWorld(message.players);
      const killer = players.get(message.killerId)?.name || text.player;
      const victim = message.victimId === myId ? text.you : players.get(message.victimId)?.name || text.player;
      addFeed(`${killer} ${text.knocked} ${victim}`);
      const localAfterScore = players.get(myId);
      if (localAfterScore?.health <= 0) startPlayerDeath(false);
    }
  });
}

function updateSingleBot(dt) {
  const bot = players.get("bot");
  if (!bot || botDead) return;
  botMoveTimer -= dt;
  const current = new THREE.Vector3(bot.position.x, bot.position.y, bot.position.z);
  if (botMoveTimer <= 0 || current.distanceTo(botMoveTarget) < 1.2) {
    const next = spawnPoint();
    botMoveTarget.set(next.x, next.y, next.z);
    botMoveTimer = 3 + Math.random() * 3.5;
  }

  const direction = botMoveTarget.clone().sub(current);
  direction.y = 0;
  if (direction.lengthSq() > 0.01) {
    direction.normalize();
    const nextX = THREE.MathUtils.clamp(current.x + direction.x * 4.2 * dt, -68, 68);
    const nextZ = THREE.MathUtils.clamp(current.z + direction.z * 4.2 * dt, -68, 68);
    if (!pointHitsObstacle({ x: nextX, y: current.y, z: current.z }, playerCollisionRadius)) current.x = nextX;
    if (!pointHitsObstacle({ x: current.x, y: current.y, z: nextZ }, playerCollisionRadius)) current.z = nextZ;
  }

  bot.position = { x: current.x, y: 1.6, z: current.z };
  bot.targetPosition.set(current.x, 0.8, current.z);
  bot.mesh.position.copy(bot.targetPosition);
  bot.mesh.rotation.y = Math.atan2(playerPosition.x - current.x, playerPosition.z - current.z);

  botShotTimer -= dt;
  if (botShotTimer <= 0) {
    botShotTimer = 1.35;
    localShoot("bot", Math.random() > 0.25 ? "slow" : "fast", new THREE.Vector3(current.x, 1.45, current.z), playerPosition.clone());
  }
}

function updateLocalBullets(dt) {
  if (mode !== "single" && mode !== "multi") return;

  for (const bullet of [...bullets.values()]) {
    if (mode === "multi" && !bullet.predicted) continue;
    bullet.life -= dt;
    bullet.previousPosition.copy(bullet.position);
    bullet.position.addScaledVector(bullet.direction, bullet.speed * dt);
    updateBulletVisual(bullet);

    if (mode === "multi") {
      if (performance.now() > bullet.predictedUntil) removeBullet(bullet.id);
      continue;
    }

    if (pointHitsObstacle(bullet.position, bullet.radius)) {
      if (bullet.kind === "comet") applyCometSplash(bullet.position, bullet.ownerId);
      removeBullet(bullet.id);
      continue;
    }

    let hitTarget = null;
    for (const target of players.values()) {
      if (target.id === bullet.ownerId) continue;
      const targetPos = new THREE.Vector3(target.position.x, target.position.y - 0.2, target.position.z);
      if (targetPos.distanceTo(bullet.position) < bullet.radius + 0.62) {
        hitTarget = target;
        break;
      }
    }

    if (hitTarget) {
      if (bullet.kind === "comet") applyCometSplash(bullet.position, bullet.ownerId);
      removeBullet(bullet.id);
      if (bullet.kind === "comet") {
        continue;
      } else if (hitTarget.id === myId) {
        takeDamage(bullet.damage, bullet.ownerId);
      } else {
        hitTarget.health -= bullet.damage;
        if (hitTarget.health <= 0) {
          localScore += 1;
          scoreEl.textContent = localScore;
          addFeed(`${text.you} ${text.knocked} ${hitTarget.name}`);
          if (hitTarget.id === "bot") startBotDeath(hitTarget);
        }
      }
    } else if (bullet.life <= 0) {
      removeBullet(bullet.id);
    }
  }
}

function applyCometSplash(position, ownerId) {
  showCometBlast(position);
  if (ownerId === myId) addCameraShake(0.22, 0.22);
  for (const target of players.values()) {
    if (target.id === ownerId) continue;
    const targetPos = new THREE.Vector3(target.position.x, target.position.y, target.position.z);
    if (targetPos.distanceTo(position) > bulletSettings.comet.splash) continue;
    if (target.id === myId) {
      takeDamage(bulletSettings.comet.damage, ownerId);
    } else {
      target.health -= bulletSettings.comet.damage;
      if (target.health <= 0) {
        localScore += 1;
        scoreEl.textContent = localScore;
        addFeed(`${text.you} ${text.knocked} ${target.name}`);
        if (target.id === "bot") startBotDeath(target);
      }
    }
  }
}

function updateHealthPickups() {
  const now = performance.now();
  for (const pickup of healthPickups) {
    if (!pickup.active && now >= pickup.respawnAt) {
      pickup.active = true;
      pickup.group.visible = true;
    }
    pickup.group.rotation.y += 0.025;
    pickup.group.position.y = pickup.baseY + Math.sin(now * 0.004) * 0.18;
    if (!pickup.active || mode === "menu") continue;
    if (pickup.group.position.distanceTo(playerPosition) < 1.8 && localHealth < 100) {
      localHealth = Math.min(100, localHealth + 35);
      healthEl.textContent = localHealth;
      pickup.active = false;
      pickup.group.visible = false;
      pickup.respawnAt = now + 9000;
      addFeed(text.heal);
      if (mode === "multi" && socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "heal", health: localHealth }));
      }
    }
  }
}

function updateHeldActions() {
  if (fireHeld) localShoot();
}

function updateMovement(dt) {
  if (isDead) {
    updateThirdPersonCamera(dt);
    return;
  }
  movement.set(0, 0);
  if (keys.has("KeyW")) movement.y -= 1;
  if (keys.has("KeyS")) movement.y += 1;
  if (keys.has("KeyA")) movement.x -= 1;
  if (keys.has("KeyD")) movement.x += 1;
  movement.add(touchMove);
  if (movement.lengthSq() > 1) movement.normalize();

  moveDirection.set(movement.x, 0, movement.y).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const stepX = moveDirection.x * 9.3 * dt;
  const stepZ = moveDirection.z * 9.3 * dt;
  const nextX = THREE.MathUtils.clamp(playerPosition.x + stepX, -68, 68);
  const nextZ = THREE.MathUtils.clamp(playerPosition.z + stepZ, -68, 68);
  if (!pointHitsObstacle({ x: nextX, y: playerPosition.y, z: playerPosition.z }, playerCollisionRadius)) {
    playerPosition.x = nextX;
  }
  if (!pointHitsObstacle({ x: playerPosition.x, y: playerPosition.y, z: nextZ }, playerCollisionRadius)) {
    playerPosition.z = nextZ;
  }

  if (isFlying) {
    const flyInput = (jumpHeld || keys.has("Space") ? 1 : 0) - (descendHeld || keys.has("ShiftLeft") || keys.has("ShiftRight") ? 1 : 0);
    playerPosition.y = THREE.MathUtils.clamp(playerPosition.y + flyInput * 8.2 * dt, 1.0, 18);
    verticalVelocity = 0;
    isGrounded = false;
  } else {
    if ((jumpHeld || keys.has("Space")) && isGrounded) {
      verticalVelocity = 7.4;
      isGrounded = false;
    }
    verticalVelocity -= 18 * dt;
    playerPosition.y += verticalVelocity * dt;
    if (playerPosition.y <= 1.6) {
      playerPosition.y = 1.6;
      verticalVelocity = 0;
      isGrounded = true;
    }
  }

  yaw -= lookDelta.x * 0.055;
  pitch -= lookDelta.y * 0.055;
  lookDelta.multiplyScalar(0.72);
  pitch = THREE.MathUtils.clamp(pitch, -1.35, 1.35);
  updateCamera();

  const local = players.get(myId);
  if (local) {
    local.position = { x: playerPosition.x, y: playerPosition.y, z: playerPosition.z };
    local.mesh.position.set(playerPosition.x, playerPosition.y - 0.8, playerPosition.z);
    local.mesh.rotation.y = yaw;
  }

  updateThirdPersonCamera(dt);
}

function updateSkyActors(elapsed) {
  for (const actor of skyActors) {
    const t = elapsed * actor.speed + actor.phase;
    const wave = Math.sin(elapsed * 2.4 + actor.phase) * 3.2;
    actor.group.position.set(Math.cos(t) * actor.radius, actor.height + wave, Math.sin(t) * actor.radius);
    actor.group.rotation.y = -t + (actor.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
    const flap = Math.sin(elapsed * 8 + actor.phase) * 0.55;
    actor.leftWing.rotation.x = flap;
    actor.rightWing.rotation.x = -flap;
  }
}

function updateThirdPersonCamera(dt) {
  getAimDirection(aimForward);
  cameraTarget.set(playerPosition.x, playerPosition.y + 0.95, playerPosition.z);
  cameraBack.set(Math.sin(yaw), 0, Math.cos(yaw));
  cameraOffset.copy(cameraBack).multiplyScalar(6.2);
  cameraOffset.y = 2.15;
  cameraIdeal.copy(cameraTarget).add(cameraOffset);
  camera.position.lerp(cameraIdeal, 1 - Math.pow(0.001, dt));
  cameraLookPoint.copy(cameraTarget).addScaledVector(aimForward, 24);
  camera.lookAt(cameraLookPoint);

  if (shakeTime > 0) {
    const fade = shakeDuration > 0 ? shakeTime / shakeDuration : 0;
    const amount = shakeStrength * fade;
    camera.position.x += (Math.random() - 0.5) * amount;
    camera.position.y += (Math.random() - 0.5) * amount * 0.75;
    camera.position.z += (Math.random() - 0.5) * amount;
    camera.rotation.z += (Math.random() - 0.5) * amount * 0.035;
    shakeTime = Math.max(0, shakeTime - dt);
    if (shakeTime === 0) {
      shakeStrength = 0;
      shakeDuration = 0;
    }
  }
}

function updateHitFlash(dt) {
  if (hitFlashTime <= 0) {
    hitFlashEl.style.opacity = "0";
    return;
  }
  hitFlashTime = Math.max(0, hitFlashTime - dt);
  const progress = hitFlashTime / 0.24;
  hitFlashEl.style.opacity = String(Math.min(1, progress * 1.15));
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  updateSkyActors(clock.elapsedTime);
  if (mode !== "menu") {
    updateMovement(dt);
    updateSingleBot(dt);
    updateLocalBullets(dt);
    updateHealthPickups();
    updateHeldActions();
    updateRespawns();
    updateHitFlash(dt);
    sendTimer += dt;
    if (sendTimer > 0.05) {
      sendTimer = 0;
      sendState();
    }
  }
  if (mode === "menu") updateHitFlash(dt);
  renderer.render(scene, camera);
}

const touchMove = new THREE.Vector2();

function setupPad(pad, knob, onMove, onEnd) {
  let activeId = null;
  const center = new THREE.Vector2();
  const current = new THREE.Vector2();

  pad.addEventListener("pointerdown", (event) => {
    activeId = event.pointerId;
    pad.setPointerCapture(activeId);
    const rect = pad.getBoundingClientRect();
    center.set(rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  pad.addEventListener("pointermove", (event) => {
    if (event.pointerId !== activeId) return;
    current.set(event.clientX - center.x, event.clientY - center.y);
    const max = pad.clientWidth * 0.33;
    const length = Math.min(max, current.length());
    if (current.lengthSq() > 0) current.setLength(length);
    knob.style.transform = `translate(${current.x}px, ${current.y}px)`;
    onMove(current.clone().divideScalar(max));
  });

  const reset = (event) => {
    if (event.pointerId !== activeId) return;
    activeId = null;
    knob.style.transform = "translate(0, 0)";
    onEnd();
  };

  pad.addEventListener("pointerup", reset);
  pad.addEventListener("pointercancel", reset);
}

setupPad(movePad, moveKnob, (value) => touchMove.set(value.x, value.y), () => touchMove.set(0, 0));
setupPad(lookPad, lookKnob, (value) => lookDelta.set(value.x, value.y), () => lookDelta.set(0, 0));

singleButton.addEventListener("click", startSingleMode);
multiButton.addEventListener("click", startMultiMode);
exitButton.addEventListener("click", exitGame);
ammoButton.addEventListener("click", toggleAmmo);
flyButton.addEventListener("click", toggleFly);
magicButton.addEventListener("click", castMagic);
jumpButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  jumpHeld = true;
});
jumpButton.addEventListener("pointerup", () => {
  jumpHeld = false;
});
jumpButton.addEventListener("pointercancel", () => {
  jumpHeld = false;
});
descendButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  descendHeld = true;
});
descendButton.addEventListener("pointerup", () => {
  descendHeld = false;
});
descendButton.addEventListener("pointercancel", () => {
  descendHeld = false;
});
fireButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  fireHeld = true;
  localShoot();
});
fireButton.addEventListener("pointerup", () => {
  fireHeld = false;
});
fireButton.addEventListener("pointercancel", () => {
  fireHeld = false;
});

startButton.addEventListener("click", () => {
  if (renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
  startButton.hidden = true;
});

document.addEventListener("pointerlockchange", () => {
  if (mode !== "menu") startButton.hidden = Boolean(document.pointerLockElement);
});

document.addEventListener("mousemove", (event) => {
  if (!document.pointerLockElement) return;
  yaw -= event.movementX * 0.0022;
  pitch -= event.movementY * 0.0022;
  pitch = THREE.MathUtils.clamp(pitch, -1.35, 1.35);
  updateCamera();
});

document.addEventListener("keydown", (event) => {
  const gameKeyCodes = new Set([
    "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyF", "KeyR",
    "KeyE", "Space", "ShiftLeft", "ShiftRight", "Escape", "Digit1", "Digit2"
  ]);
  if (gameKeyCodes.has(event.code)) event.preventDefault();
  keys.add(event.code);
  if (mode === "menu" && event.code === "Digit1") startSingleMode();
  if (mode === "menu" && event.code === "Digit2") startMultiMode();
  if (event.code === "KeyQ") toggleAmmo();
  if (event.code === "KeyF") toggleFly();
  if (event.code === "KeyR") {
    fireHeld = true;
    localShoot();
  }
  if (event.code === "KeyE") castMagic();
  if (event.code === "Escape" && mode !== "menu") exitGame();
  if (event.code === "Space") event.preventDefault();
});
document.addEventListener("keyup", (event) => {
  keys.delete(event.code);
  if (event.code === "KeyR") fireHeld = false;
});
window.addEventListener("blur", () => {
  keys.clear();
  jumpHeld = false;
  descendHeld = false;
  fireHeld = false;
});
document.addEventListener("mousedown", (event) => {
  if (event.button !== 0 || mode === "menu") return;
  if (!document.pointerLockElement && event.target === renderer.domElement) {
    renderer.domElement.requestPointerLock();
    startButton.hidden = true;
    return;
  }
  if (document.pointerLockElement || event.target === fireButton) {
    fireHeld = true;
    localShoot();
  }
});
document.addEventListener("mouseup", (event) => {
  if (event.button === 0) fireHeld = false;
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

statusEl.textContent = text.chooseMode;
ammoTypeEl.textContent = text.slow;
ammoButton.textContent = text.slow;
flyButton.textContent = text.flyOff;
updateCamera();
animate();
