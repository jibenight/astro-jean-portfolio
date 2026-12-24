// Scène 3D de la version immersive (prototype).
// Un personnage cartoon avance sur un chemin que trois robots préparent :
// le premier trace le plan, le deuxième pose les dalles, le troisième les
// contrôle. Le défilement de la page fait avancer le personnage.

import * as THREE from 'three';
import { OutlineEffect } from 'three/examples/jsm/effects/OutlineEffect.js';

const COLORS = {
  skin: 0xe9b98f,
  sweater: 0x161d2b,
  trousers: 0x3a4a63,
  shoe: 0xf8fafc,
  ink: 0x0b1524,
  white: 0xffffff,
  ice: 0xeaf6ff,
  brand: 0x1da5fe,
  brandDark: 0x0d8ae8,
  brandDeep: 0x075f9f,
  plan: 0x1da5fe,
  build: 0xffb020,
  check: 0x34d399,
  leaf: 0x5eead4,
  trunk: 0x8a5a3c,
  fog: 0x6dbdf7,
};

const TILE_COUNT = 34;
const PATH_START = 0.07;
const PATH_END = 0.9;

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
// Dépasse légèrement puis revient : donne le rebond « cartoon ».
const backOut = (t) => {
  const c = 1.70158;
  const x = t - 1;
  return 1 + (c + 1) * x * x * x + c * x * x;
};

function createToonFactory() {
  const steps = new Uint8Array([120, 195, 255]);
  const gradientMap = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;

  return (color, options = {}) =>
    new THREE.MeshToonMaterial({ color, gradientMap, ...options });
}

// Matière lumineuse, sans ombre ni contour (yeux des robots, halos).
function glow(color, opacity = 1) {
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
  });
  material.userData.outlineParameters = { visible: false };
  return material;
}

function mesh(geometry, material, { cast = true, receive = false } = {}) {
  const object = new THREE.Mesh(geometry, material);
  object.castShadow = cast;
  object.receiveShadow = receive;
  return object;
}

function createCharacter(toon) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = toon(COLORS.skin);
  const sweater = toon(COLORS.sweater);
  const trousers = toon(COLORS.trousers);
  const ink = toon(COLORS.ink);

  const torso = mesh(new THREE.CapsuleGeometry(0.2, 0.3, 6, 16), sweater);
  torso.position.y = 0.8;
  torso.scale.set(1, 1, 0.86);
  body.add(torso);

  // Col roulé.
  const collar = mesh(
    new THREE.CylinderGeometry(0.115, 0.13, 0.13, 16),
    sweater,
  );
  collar.position.y = 1.1;
  body.add(collar);

  const head = new THREE.Group();
  head.position.y = 1.42;
  body.add(head);

  const skull = mesh(new THREE.SphereGeometry(0.3, 24, 18), skin);
  skull.scale.set(1, 1.06, 1);
  head.add(skull);

  const eyes = [];
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.06, 12, 10), skin);
    ear.position.set(side * 0.3, -0.03, 0);
    head.add(ear);

    const eye = mesh(new THREE.SphereGeometry(0.036, 12, 10), ink, {
      cast: false,
    });
    eye.position.set(side * 0.11, 0.01, 0.275);
    eye.scale.set(1, 1.35, 0.5);
    head.add(eye);
    eyes.push(eye);

    const brow = mesh(new THREE.BoxGeometry(0.1, 0.022, 0.02), ink, {
      cast: false,
    });
    brow.position.set(side * 0.11, 0.115, 0.27);
    brow.rotation.z = side * -0.12;
    head.add(brow);
  }

  const nose = mesh(new THREE.SphereGeometry(0.045, 12, 10), skin, {
    cast: false,
  });
  nose.position.set(0, -0.035, 0.3);
  nose.scale.set(0.9, 0.8, 1.1);
  head.add(nose);

  const smile = mesh(
    new THREE.TorusGeometry(0.075, 0.013, 8, 18, Math.PI),
    ink,
    {
      cast: false,
    },
  );
  smile.position.set(0, -0.09, 0.275);
  smile.rotation.z = Math.PI;
  head.add(smile);

  const limb = (material, radius, length) => {
    const pivot = new THREE.Group();
    const part = mesh(
      new THREE.CapsuleGeometry(radius, length, 5, 12),
      material,
    );
    part.position.y = -(length / 2 + radius * 0.6);
    pivot.add(part);
    return pivot;
  };

  const arms = [];
  for (const side of [-1, 1]) {
    const arm = limb(sweater, 0.065, 0.3);
    arm.position.set(side * 0.25, 1.02, 0);
    const hand = mesh(new THREE.SphereGeometry(0.075, 12, 10), skin);
    hand.position.y = -0.43;
    arm.add(hand);
    body.add(arm);
    arms.push(arm);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = limb(trousers, 0.09, 0.3);
    leg.position.set(side * 0.11, 0.52, 0);
    const shoe = mesh(
      new THREE.SphereGeometry(0.11, 12, 10),
      toon(COLORS.shoe),
    );
    shoe.position.set(0, -0.44, 0.05);
    shoe.scale.set(1, 0.62, 1.5);
    leg.add(shoe);
    body.add(leg);
    legs.push(leg);
  }

  return { root, body, head, eyes, arms, legs };
}

function createRobot(toon, accent) {
  const root = new THREE.Group();
  const shell = toon(COLORS.white);
  const accentMaterial = toon(accent);

  const bodyMesh = mesh(new THREE.SphereGeometry(0.34, 24, 18), shell);
  bodyMesh.scale.set(1, 0.92, 1);
  root.add(bodyMesh);

  const visor = mesh(new THREE.SphereGeometry(0.27, 20, 16), toon(COLORS.ink), {
    cast: false,
  });
  visor.position.set(0, 0.02, 0.13);
  visor.scale.set(1, 0.62, 0.8);
  root.add(visor);

  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 12, 10),
      glow(accent),
    );
    eye.position.set(side * 0.1, 0.03, 0.335);
    eye.scale.set(1, 1.25, 0.45);
    root.add(eye);
    eyes.push(eye);

    const ear = mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14),
      accentMaterial,
    );
    ear.rotation.z = Math.PI / 2;
    ear.position.set(side * 0.34, 0, 0);
    root.add(ear);

    // Mains flottantes, détachées du corps.
    const hand = mesh(new THREE.SphereGeometry(0.075, 12, 10), shell);
    hand.position.set(side * 0.46, -0.18, 0.08);
    root.add(hand);
  }

  const antenna = mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8),
    toon(COLORS.ink),
  );
  antenna.position.y = 0.4;
  root.add(antenna);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    glow(accent),
  );
  bulb.position.y = 0.52;
  root.add(bulb);

  const thruster = mesh(new THREE.ConeGeometry(0.13, 0.16, 16), accentMaterial);
  thruster.position.y = -0.36;
  thruster.rotation.x = Math.PI;
  root.add(thruster);

  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(0.2, 20),
    glow(accent, 0.35),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.5;
  root.add(halo);

  return { root, eyes, halo, bulb };
}

function createIsland(toon, radius, { depth = 1.3 } = {}) {
  const root = new THREE.Group();

  const top = mesh(
    new THREE.CylinderGeometry(radius, radius * 0.94, 0.5, 28),
    toon(COLORS.ice),
    { cast: false, receive: true },
  );
  top.position.y = -0.25;
  root.add(top);

  const rim = mesh(
    new THREE.CylinderGeometry(radius * 0.96, radius * 0.86, 0.3, 28),
    toon(COLORS.brand),
    { cast: false },
  );
  rim.position.y = -0.62;
  root.add(rim);

  const rock = mesh(
    new THREE.ConeGeometry(radius * 0.86, radius * depth, 28),
    toon(COLORS.brandDeep),
    { cast: false },
  );
  rock.rotation.x = Math.PI;
  rock.position.y = -0.77 - (radius * depth) / 2;
  root.add(rock);

  return root;
}

function createTree(toon, scale = 1) {
  const root = new THREE.Group();
  const trunk = mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.7, 10),
    toon(COLORS.trunk),
  );
  trunk.position.y = 0.35;
  root.add(trunk);

  const leaves = toon(COLORS.leaf);
  for (const [x, y, z, r] of [
    [0, 1.0, 0, 0.46],
    [0.3, 0.82, 0.08, 0.3],
    [-0.28, 0.86, -0.06, 0.32],
  ]) {
    const puff = mesh(new THREE.SphereGeometry(r, 16, 12), leaves);
    puff.position.set(x, y, z);
    root.add(puff);
  }

  root.scale.setScalar(scale);
  return root;
}

function createDotTexture() {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.9)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function createCloud(toon, scale) {
  const root = new THREE.Group();
  const material = toon(COLORS.white);
  material.userData.outlineParameters = { visible: false };
  for (const [x, y, z, r] of [
    [0, 0, 0, 1],
    [1.1, -0.1, 0.1, 0.75],
    [-1.05, -0.15, -0.1, 0.7],
    [0.35, 0.45, -0.2, 0.7],
  ]) {
    const puff = mesh(new THREE.SphereGeometry(r, 16, 12), material, {
      cast: false,
    });
    puff.position.set(x, y, z);
    puff.scale.y = 0.72;
    root.add(puff);
  }
  root.scale.setScalar(scale);
  return root;
}

export function startUnivers({ canvas, labelsRoot, root, labels }) {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    root.dataset.webgl = 'off';
    return null;
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const effect = new OutlineEffect(renderer, {
    defaultThickness: 0.0045,
    defaultColor: [0.03, 0.07, 0.13],
  });

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(COLORS.fog, 26, 95);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  const toon = createToonFactory();

  // ---------- Lumières
  scene.add(new THREE.HemisphereLight(0xdff1ff, 0x2a6fb5, 1.25));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0015;
  scene.add(sun, sun.target);

  // ---------- Chemin
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(2.6, 0.2, -5),
      new THREE.Vector3(-1.8, 0.6, -10),
      new THREE.Vector3(-3.4, 1.0, -15),
      new THREE.Vector3(0.8, 1.4, -20),
      new THREE.Vector3(4.8, 1.6, -25),
      new THREE.Vector3(6, 1.6, -29.5),
    ],
    false,
    'catmullrom',
    0.5,
  );

  const startIsland = createIsland(toon, 2.3);
  startIsland.position.copy(curve.getPointAt(0));
  scene.add(startIsland);

  const aboutIsland = createIsland(toon, 4.2, { depth: 1.1 });
  aboutIsland.position.copy(curve.getPointAt(1));
  scene.add(aboutIsland);

  // Décor de l’îlot « À propos » : un panneau, des arbres, un fanion.
  const board = new THREE.Group();
  const post = mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 1.5, 10),
    toon(COLORS.trunk),
  );
  post.position.y = 0.75;
  const panel = mesh(new THREE.BoxGeometry(2.3, 0.9, 0.14), toon(COLORS.brand));
  panel.position.y = 1.75;
  board.add(post, panel);
  board.position.set(-3.0, 0, -2.4);
  board.rotation.y = Math.PI / 2 - 0.25;
  aboutIsland.add(board);

  // Les arbres restent derrière le personnage, jamais devant la caméra.
  for (const [x, z, s] of [
    [-2.1, 3.1, 1.2],
    [-1.3, -2.9, 1.0],
    [-1.7, -3.4, 0.85],
  ]) {
    const tree = createTree(toon, s);
    tree.position.set(x, 0, z);
    aboutIsland.add(tree);
  }

  const startTree = createTree(toon, 0.95);
  startTree.position.set(-1.3, 0, 0.9);
  startIsland.add(startTree);

  // Îlots lointains : les trois étapes à venir.
  const distantIslands = [
    { key: 'portfolio', position: [-15, 2.2, -21], radius: 3 },
    { key: 'skills', position: [-24, 5, -7], radius: 2.6 },
    { key: 'contact', position: [-21, -0.5, -37], radius: 2.8 },
  ].map(({ key, position, radius }) => {
    const island = createIsland(toon, radius);
    island.position.set(...position);
    const tree = createTree(toon, 1.2);
    tree.position.set(radius * 0.3, 0, -radius * 0.2);
    island.add(tree);
    scene.add(island);
    return { key, island, baseY: position[1] };
  });

  const clouds = [
    [-14, 8.5, -12, 1.5],
    [-24, 5, -28, 2.1],
    [-12, -6, -30, 1.7],
    [-30, 10, -18, 2.4],
    [-8, 10.5, -42, 1.9],
    [16, 9.5, -38, 1.6],
    [12, -7, -12, 1.8],
  ].map(([x, y, z, s]) => {
    const cloud = createCloud(toon, s);
    cloud.position.set(x, y, z);
    scene.add(cloud);
    return { cloud, baseX: x, speed: 0.12 + Math.random() * 0.12 };
  });

  // ---------- Dalles
  const tileGeometry = new THREE.CylinderGeometry(0.6, 0.5, 0.2, 6);
  const tileMaterials = [toon(COLORS.white), toon(COLORS.brandDark)];
  const ghostGeometry = new THREE.EdgesGeometry(tileGeometry);
  const checkGeometry = new THREE.RingGeometry(0.16, 0.26, 20);

  const tiles = [];
  for (let i = 0; i < TILE_COUNT; i += 1) {
    const u = lerp(PATH_START, PATH_END, i / (TILE_COUNT - 1));
    const position = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    const anchor = new THREE.Group();
    anchor.position.copy(position);
    anchor.position.y -= 0.1;
    anchor.rotation.y = Math.atan2(tangent.x, tangent.z);

    const solid = mesh(tileGeometry, tileMaterials[i % 2], {
      cast: false,
      receive: true,
    });
    const ghostMaterial = new THREE.LineBasicMaterial({
      color: COLORS.plan,
      transparent: true,
      opacity: 0,
    });
    const ghost = new THREE.LineSegments(ghostGeometry, ghostMaterial);
    const check = new THREE.Mesh(checkGeometry, glow(COLORS.check, 0.95));
    check.rotation.x = -Math.PI / 2;
    check.position.y = 0.115;
    check.scale.setScalar(0);

    anchor.add(solid, ghost, check);
    scene.add(anchor);
    tiles.push({ solid, ghost, ghostMaterial, check });
  }

  // ---------- Personnage et robots
  const hero = createCharacter(toon);
  scene.add(hero.root);

  const robots = {
    plan: createRobot(toon, COLORS.plan),
    build: createRobot(toon, COLORS.build),
    check: createRobot(toon, COLORS.check),
  };
  Object.values(robots).forEach((robot) => scene.add(robot.root));

  // Poussières de lumière, pour donner de la profondeur.
  const dustCount = 140;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    dustPositions[i * 3] = -14 + Math.random() * 26;
    dustPositions[i * 3 + 1] = -2 + Math.random() * 9;
    dustPositions[i * 3 + 2] = -34 + Math.random() * 38;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(dustPositions, 3),
  );
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.14,
      map: createDotTexture(),
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  // ---------- Étiquettes HTML accrochées aux objets 3D
  const tags = [];
  const addTag = (text, object, offsetY, className = '') => {
    const element = document.createElement('span');
    element.className = `univers-tag ${className}`.trim();
    element.textContent = text;
    labelsRoot.append(element);
    tags.push({ element, object, offsetY });
  };

  addTag(labels.plan, robots.plan.root, 0.85, 'is-plan');
  addTag(labels.build, robots.build.root, 0.85, 'is-build');
  addTag(labels.check, robots.check.root, 0.85, 'is-check');
  addTag(labels.about, panel, 0, 'is-board');
  distantIslands.forEach(({ key, island }) => {
    addTag(labels[key], island, 2.6, 'is-island');
  });

  // ---------- État
  const state = {
    target: 0,
    progress: 0,
    phase: 0,
    walk: 0,
    idle: 0,
    lastU: null,
    width: 0,
    height: 0,
    portrait: false,
  };

  const heroPosition = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const cameraGoal = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const scratch = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const behind = new THREE.Vector3();
  const robotGoal = new THREE.Vector3();
  let cameraReady = false;

  // Place un robot à un décalage donné du personnage sur le chemin
  // (offsetU), décalé sur le côté, puis le ramène en formation à l’arrivée.
  function placeRobot(robot, config, heroU, arrival, time) {
    const u = Math.min(0.995, Math.max(0.005, heroU + config.offsetU));
    curve.getPointAt(u, robotGoal);
    curve.getTangentAt(u, scratch);
    robotGoal.x += -scratch.z * config.side;
    robotGoal.z += scratch.x * config.side;
    robotGoal.y += config.height;

    scratch
      .copy(heroPosition)
      .addScaledVector(forward, config.formation[0])
      .addScaledVector(right, config.formation[1]);
    scratch.y += config.formation[2];
    robotGoal.lerp(scratch, arrival);

    const float = reducedMotion ? 0 : Math.sin(time * 2.2 + config.seed) * 0.09;
    robot.root.position.copy(robotGoal);
    robot.root.position.y += float;
    robot.halo.scale.setScalar(
      1 + (reducedMotion ? 0 : Math.sin(time * 6 + config.seed) * 0.18),
    );
  }

  const robotConfigs = [
    {
      robot: robots.plan,
      offsetU: 0.17,
      side: -0.35,
      height: 1.9,
      seed: 0.4,
      formation: [1.15, -0.3, 2.3],
    },
    {
      robot: robots.build,
      offsetU: 0.073,
      side: 0,
      height: 1.35,
      seed: 2.1,
      formation: [-1.35, -0.5, 1.95],
    },
    {
      robot: robots.check,
      offsetU: -0.05,
      side: -0.75,
      height: 1.15,
      seed: 4.3,
      formation: [1.75, -0.5, 0.8],
    },
  ];

  function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    state.target = max > 0 ? clamp01(window.scrollY / max) : 0;
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    state.width = width;
    state.height = height;
    state.portrait = height > width;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    effect.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = state.portrait ? 52 : 40;
    camera.updateProjectionMatrix();
  }

  function update(time, delta) {
    const follow = reducedMotion ? 1 : 1 - Math.exp(-delta * 4.5);
    state.progress += (state.target - state.progress) * follow;
    const p = state.progress;

    // Position du personnage sur la courbe.
    const u = lerp(0.045, 0.955, smooth(p));
    curve.getPointAt(u, heroPosition);
    curve.getTangentAt(u, tangent);

    curve.getPointAt(Math.min(1, u + 0.07), ahead);
    curve.getPointAt(Math.max(0, u - 0.05), behind);
    forward.subVectors(ahead, behind).setY(0).normalize();
    right.set(-forward.z, 0, forward.x);

    const travelled =
      state.lastU === null ? 0 : (u - state.lastU) * curve.getLength();
    state.lastU = u;
    const moving = Math.abs(travelled) > 0.0008;
    state.walk += ((moving ? 1 : 0) - state.walk) * (1 - Math.exp(-delta * 9));
    state.phase += travelled * 6.5;
    state.idle = moving ? 0 : state.idle + delta;

    const arrival = smooth(clamp01((p - 0.9) / 0.1));
    const stride = Math.sin(state.phase);
    const walk = state.walk;

    hero.root.position.copy(heroPosition);
    hero.root.position.y += Math.abs(Math.cos(state.phase)) * 0.05 * walk;

    // Face au chemin pendant la marche, face à la caméra à l’arrivée.
    const pathAngle = Math.atan2(tangent.x, tangent.z);
    const cameraAngle = Math.atan2(
      camera.position.x - heroPosition.x,
      camera.position.z - heroPosition.z,
    );
    let turn = cameraAngle - pathAngle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    hero.root.rotation.y = pathAngle + turn * arrival;

    hero.body.rotation.x = 0.1 * walk;
    hero.legs[0].rotation.x = stride * 0.75 * walk;
    hero.legs[1].rotation.x = -stride * 0.75 * walk;

    // Bras : balancier en marche, geste de direction à l’arrêt, salut à
    // l’arrivée.
    const breathe = reducedMotion ? 0 : Math.sin(time * 1.8) * 0.03;
    const directing = smooth(clamp01((state.idle - 0.6) / 0.5)) * (1 - arrival);
    const wave = reducedMotion ? 0 : Math.sin(time * 7) * 0.35;

    hero.arms[0].rotation.x = -stride * 0.6 * walk;
    hero.arms[0].rotation.z = -0.12 - breathe;
    hero.arms[1].rotation.x =
      stride * 0.6 * walk + -1.35 * directing * (1 - walk);
    hero.arms[1].rotation.z =
      0.12 + breathe + (2.5 + wave) * arrival * (1 - walk);
    hero.head.rotation.y = 0.25 * directing;
    hero.body.scale.y = 1 + breathe * 0.4 * (1 - walk);

    // Clignement des yeux.
    const blink = reducedMotion ? 1 : time % 3.6 < 0.12 ? 0.15 : 1;
    hero.eyes.forEach((eye) => {
      eye.scale.y = 1.35 * blink;
    });

    // Avancement des trois métiers, exprimé en numéro de dalle.
    const heroIndex =
      ((u - PATH_START) / (PATH_END - PATH_START)) * (TILE_COUNT - 1);
    const buildFront = heroIndex + 3.2;
    const planFront = heroIndex + 8.5;
    const checkFront = heroIndex - 1.4;

    tiles.forEach((tile, index) => {
      const built = clamp01(buildFront - index);
      const planned = clamp01(planFront - index);
      const checked = clamp01(checkFront - index);
      const scale = built <= 0 ? 0.0001 : backOut(built);
      tile.solid.visible = built > 0;
      tile.solid.scale.set(scale, scale, scale);
      tile.ghostMaterial.opacity = planned * (1 - built) * 0.9;
      tile.ghost.visible = tile.ghostMaterial.opacity > 0.01;
      tile.check.scale.setScalar(checked <= 0 ? 0 : backOut(checked));
    });

    robotConfigs.forEach((config, index) => {
      const { robot } = config;
      placeRobot(robot, config, u, arrival, time);

      // Le robot bâtisseur « tamponne » la dalle qu’il vient de poser.
      if (robot === robots.build && !reducedMotion) {
        const stamp = Math.abs(Math.sin(buildFront * Math.PI));
        robot.root.position.y -= stamp * 0.35 * walk * (1 - arrival);
      }

      // Les robots regardent le personnage : c’est lui qui décide.
      const dx = heroPosition.x - robot.root.position.x;
      const dz = heroPosition.z - robot.root.position.z;
      const wobble = reducedMotion
        ? 0
        : Math.sin(time * 1.6 + index * 2) * 0.08;
      robot.root.rotation.set(0, Math.atan2(dx, dz), wobble);
    });

    // Décor vivant.
    if (!reducedMotion) {
      distantIslands.forEach(({ island, baseY }, index) => {
        island.position.y = baseY + Math.sin(time * 0.6 + index * 1.7) * 0.35;
      });
      clouds.forEach(({ cloud, baseX, speed }, index) => {
        cloud.position.x = baseX + Math.sin(time * speed + index) * 2.2;
      });
      dust.rotation.y = Math.sin(time * 0.05) * 0.06;
    }

    // Caméra : sur la droite du personnage, légèrement de face. Il avance
    // ainsi vers la droite de l’écran, visage visible.
    const distance =
      (state.portrait ? 1.5 : 1) *
      lerp(1, state.portrait ? 0.8 : 0.66, arrival);
    cameraGoal
      .copy(heroPosition)
      .addScaledVector(right, 8 * distance)
      .addScaledVector(forward, lerp(3.6, 1.0, arrival) * distance);
    cameraGoal.y += lerp(3.2, 2.0, arrival) * distance;
    cameraTarget
      .copy(heroPosition)
      .addScaledVector(forward, lerp(1.7, 0.5, arrival));
    cameraTarget.y += 1.0;

    if (!cameraReady || reducedMotion) {
      camera.position.copy(cameraGoal);
      lookAt.copy(cameraTarget);
      cameraReady = true;
    } else {
      const ease = 1 - Math.exp(-delta * 3.2);
      camera.position.lerp(cameraGoal, ease);
      lookAt.lerp(cameraTarget, ease);
    }
    camera.lookAt(lookAt);

    // Décale le cadrage pour laisser la place aux textes : sujet à droite
    // sur un écran large, plus bas ou plus haut sur un téléphone.
    const intro = 1 - smooth(clamp01(p / 0.08));
    const shiftX = state.portrait ? 0 : 0.13 * intro + 0.17 * arrival;
    const shiftY = state.portrait ? 0.33 * arrival - 0.2 * intro : 0;
    camera.setViewOffset(
      state.width,
      state.height,
      -shiftX * state.width,
      shiftY * state.height,
      state.width,
      state.height,
    );

    sun.position.set(
      heroPosition.x + 6,
      heroPosition.y + 13,
      heroPosition.z + 7,
    );
    sun.target.position.copy(heroPosition);

    // Étapes lues par la page pour afficher l’introduction ou la carte.
    const stage = p < 0.03 ? 'intro' : p > 0.93 ? 'arrive' : 'walk';
    if (root.dataset.stage !== stage) root.dataset.stage = stage;
    root.style.setProperty('--univers-progress', p.toFixed(4));
  }

  function placeTags() {
    tags.forEach(({ element, object, offsetY }) => {
      object.getWorldPosition(projected);
      projected.y += offsetY;
      projected.project(camera);
      const visible =
        projected.z < 1 && Math.abs(projected.x) < 1.1 && projected.y < 1.1;
      element.style.opacity = visible ? '' : '0';
      if (!visible) return;
      const x = (projected.x * 0.5 + 0.5) * state.width;
      const y = (-projected.y * 0.5 + 0.5) * state.height;
      element.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
  }

  const clock = new THREE.Clock();
  let frame = 0;

  function tick() {
    frame = requestAnimationFrame(tick);
    const delta = Math.min(clock.getDelta(), 0.05);
    update(clock.elapsedTime, delta);
    effect.render(scene, camera);
    placeTags();
  }

  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', () => {
    resize();
    readScroll();
  });

  resize();
  readScroll();
  state.progress = state.target;
  root.dataset.webgl = 'on';
  tick();

  return {
    stop() {
      cancelAnimationFrame(frame);
      renderer.dispose();
    },
  };
}
