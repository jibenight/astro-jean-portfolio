// Scène 3D de la version immersive.
// Un personnage cartoon avance sur un chemin que trois robots préparent :
// le premier trace le plan, le deuxième pose les dalles, le troisième les
// contrôle. Le chemin relie quatre îlots, un par rubrique du site, et le
// défilement de la page fait avancer le personnage.

import * as THREE from 'three';
import { OutlineEffect } from 'three/examples/jsm/effects/OutlineEffect.js';
import {
  COLORS,
  backOut,
  bounceOut,
  clamp01,
  createKit,
  lerp,
  smooth,
} from './materials.js';
import { createCharacter, poseCharacter } from './character.js';
import { animateRobot, createRobot } from './robots.js';
import {
  createArch,
  createBoard,
  createCloud,
  createCrystal,
  createDesk,
  createFireflies,
  createIsland,
  createLamp,
  createLandmark,
  createPedestal,
  createRandom,
  createRock,
  createSky,
  createTiles,
  createTree,
} from './world.js';

// Points de passage du chemin. Les îlots sont posés sur les points de
// STOP_POINTS ; leurs voisins sont à la même hauteur pour que le chemin
// reste à plat sur l’îlot.
const POINTS = [
  [0, 0, 0],
  [2.6, 0.2, -5],
  [-1.8, 0.6, -10],
  [-3.4, 1.0, -15],
  [0.8, 1.4, -20],
  [4.8, 1.6, -25],
  [6, 1.6, -29.5],
  [6.6, 1.6, -34.5],
  [3.5, 2.1, -40],
  [-1.5, 2.6, -45],
  [-3, 3.0, -50],
  [-1, 3.2, -55],
  [0, 3.2, -59.5],
  [1.2, 3.2, -64.5],
  [4.5, 3.7, -70],
  [7, 4.2, -75],
  [5, 4.6, -80],
  [1.5, 4.8, -85],
  [0.5, 4.8, -89.5],
  [-0.2, 4.8, -94.5],
  [-3, 5.3, -100],
  [-5.5, 5.8, -105],
  [-3, 6.2, -110],
  [0.5, 6.4, -115],
  [1.5, 6.4, -119.5],
];
const STOP_KEYS = ['about', 'portfolio', 'skills', 'contact'];
const STOP_POINTS = [6, 12, 18, 24];
// Il salue à la première et à la dernière étape, il présente le repère
// du bras aux deux autres.
const STOP_GESTURES = ['wave', 'present', 'present', 'wave'];
const SAMPLES_PER_POINT = 50;

const ISLAND_RADIUS = 4.4;
const ISLAND_MARGIN = 3.4; // les dalles s’arrêtent à cette distance du centre
const HERO_START = 1.5;
const HERO_STOP = 1.2; // le personnage s’arrête un peu avant le centre
const TILE_SPACING = 0.86;

// Part du défilement consacrée à chaque marche, puis à chaque halte.
const WALK_SHARE = 0.17;
const HOLD_SHARE = 0.08;
const SPAN = WALK_SHARE + HOLD_SHARE;

// Position de défilement (de 0 à 1) qui montre une étape.
export function progressForStop(index) {
  return index * SPAN + WALK_SHARE + HOLD_SHARE / 2;
}

export function startUnivers({
  canvas,
  labelsRoot,
  root,
  labels,
  onStage,
  onStep,
}) {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  const smallScreen = window.matchMedia('(max-width: 768px)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    root.dataset.webgl = 'off';
    return null;
  }

  renderer.shadowMap.enabled = true;

  const effect = new OutlineEffect(renderer, {
    defaultThickness: 0.0042,
    defaultColor: [0.03, 0.08, 0.16],
  });

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(COLORS.fog, 34, 120);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  const kit = createKit();

  // ---------- Lumières : un soleil chaud, un ciel bleu en contre-jour
  scene.add(new THREE.HemisphereLight(0xe6f4ff, 0x2f78c4, 1.2));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(smallScreen ? 1024 : 2048);
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 45;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const sky = createSky(kit);
  scene.add(sky.group);

  // ---------- Chemin, mesuré en distance parcourue depuis le départ
  const curve = new THREE.CatmullRomCurve3(
    POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.5,
  );
  curve.arcLengthDivisions = (POINTS.length - 1) * SAMPLES_PER_POINT;
  const lengths = curve.getLengths();
  const pathLength = lengths[lengths.length - 1];
  const pointAt = (distance, target) =>
    curve.getPointAt(clamp01(distance / pathLength), target);
  const tangentAt = (distance, target) =>
    curve.getTangentAt(clamp01(distance / pathLength), target);

  const heroPosition = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const behind = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const cameraGoal = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const scratch = new THREE.Vector3();
  const robotGoal = new THREE.Vector3();
  const heroShift = new THREE.Vector3();
  const lastHero = new THREE.Vector3();
  const cameraAnchor = new THREE.Vector3();
  const cameraOffset = new THREE.Vector3();
  const lookOffset = new THREE.Vector3();

  // ---------- Étiquettes HTML accrochées aux objets 3D
  const tags = [];
  // « portraitY » : hauteur de l’étiquette sur un écran en hauteur, quand le
  // haut de l’écran est pris par la barre du site.
  const addTag = (
    text,
    object,
    offsetY,
    className = '',
    portraitY = offsetY,
  ) => {
    const element = document.createElement('span');
    element.className = `univers-tag ${className}`.trim();
    element.textContent = text;
    labelsRoot.append(element);
    tags.push({ element, object, offsetY, portraitY });
  };

  // ---------- Îlot de départ : le bureau
  const startIsland = createIsland(kit, 2.7, { seed: 2 });
  pointAt(0, startIsland.position);
  scene.add(startIsland);

  const desk = createDesk(kit);
  desk.position.set(-1.0, 0, 1.1);
  desk.rotation.y = 1.9;
  const startTree = createTree(kit, 1.05);
  startTree.position.set(-2.1, 0, 0.5);
  const startCrystal = createCrystal(kit, 0.22);
  startCrystal.position.set(-1.3, 0, -2.0);
  const startRock = createRock(kit, 0.3, 4);
  startRock.position.set(1.7, 0.12, -1.1);
  startIsland.add(desk, startTree, startCrystal, startRock);

  // ---------- Les quatre îlots d’étape
  // Chaque îlot est orienté dans le sens du chemin : son axe z suit la
  // marche, et la caméra se trouve toujours du côté des x négatifs. Le décor
  // est donc posé du côté des x positifs, jamais devant le personnage.
  const LANDMARKS = {
    portfolio: { scale: 1.2, lift: 1.0, tag: 3.4 },
    skills: { scale: 0.95, lift: 0.6, tag: 3.3 },
    contact: { scale: 1.25, lift: 0.7, tag: 3.25 },
  };
  const TREE_TINTS = [
    [COLORS.leaf, COLORS.frost, COLORS.leaf],
    [COLORS.frost, COLORS.leaf, COLORS.frost],
    [COLORS.leaf, COLORS.leaf, COLORS.frost],
    [COLORS.frost, COLORS.leaf, COLORS.leaf],
  ];

  const stops = STOP_KEYS.map((key, index) => {
    const centre = lengths[STOP_POINTS[index] * SAMPLES_PER_POINT];
    const island = createIsland(kit, ISLAND_RADIUS, {
      depth: 1.1,
      seed: 5 + index * 4,
    });
    pointAt(centre, island.position);
    pointAt(centre + 2, ahead);
    pointAt(centre - 2, behind);
    island.rotation.y = Math.atan2(ahead.x - behind.x, ahead.z - behind.z);
    scene.add(island);

    // Le repère de l’étape, tourné vers la caméra.
    const spot = new THREE.Group();
    spot.position.set(3.6, 0, 1.5);
    spot.rotation.y = -Math.PI / 2 - 0.3;
    island.add(spot);

    let piece = null;
    if (key === 'about') {
      const board = createBoard(kit);
      spot.add(board.root);
      addTag(labels[key], board.panel, 0, 'is-board');
    } else {
      const { scale, lift, tag } = LANDMARKS[key];
      piece = createLandmark(kit, key);
      piece.scale.setScalar(scale);
      piece.position.y = lift;
      piece.userData.lift = lift;
      spot.add(createPedestal(kit), piece);
      addTag(labels[key], spot, tag, 'is-place', 2.55);
    }

    const tints = TREE_TINTS[index];
    [
      [1.4, -3.6, 1.2],
      [2.4, 3.2, 0.95],
      [3.6, -1.7, 0.8],
    ].forEach(([x, z, scale], treeIndex) => {
      const tree = createTree(kit, scale, tints[treeIndex]);
      tree.position.set(x, 0, z);
      island.add(tree);
    });

    for (const [x, z, size] of [
      [1.7, 3.6, 0.24],
      [-1.8, -3.3, 0.2],
      [3.95, -0.5, 0.28],
    ]) {
      const crystal = createCrystal(kit, size);
      crystal.position.set(x, 0, z);
      island.add(crystal);
    }

    const lamp = createLamp(kit);
    lamp.position.set(1.3, 0, 2.6);
    island.add(lamp);

    [
      [-2.3, -2.7, 0.3],
      [3.3, 2.5, 0.4],
      [-2.6, 2.3, 0.22],
    ].forEach(([x, z, size], rockIndex) => {
      const rock = createRock(kit, size, 11 + index * 5 + rockIndex);
      rock.position.set(x, size * 0.4, z);
      island.add(rock);
    });

    // Arche à l’entrée de l’îlot, en travers du chemin.
    const arch = createArch(kit);
    pointAt(centre - 3.3, arch.position);
    arch.position.y = island.position.y;
    tangentAt(centre - 3.3, scratch);
    arch.rotation.y = Math.atan2(scratch.x, scratch.z);
    scene.add(arch);

    return { key, centre, hero: centre - HERO_STOP, island, arch, piece };
  });

  // ---------- Arrière-plan : îlots lointains, rochers et nuages
  const random = createRandom(11);
  const farIslands = [
    [-15, 2.2, -21, 3.2],
    [-24, 5, -7, 2.8],
    [-19, 7, -50, 2.6],
    [-16, 3, -78, 3.0],
    [-21, 10, -102, 2.6],
    [-15, 8.5, -131, 3.0],
  ].map(([x, y, z, radius], index) => {
    const island = createIsland(kit, radius, { seed: 20 + index * 3 });
    island.position.set(x, y, z);
    const tree = createTree(kit, 1.1, index % 2 ? COLORS.frost : COLORS.leaf);
    tree.position.set(-radius * 0.45, 0, -radius * 0.5);
    const crystal = createCrystal(kit, 0.3);
    crystal.position.set(radius * 0.3, 0, radius * 0.4);
    island.add(tree, crystal);
    scene.add(island);
    return { island, baseY: y };
  });

  // Point du chemin le plus proche d’une profondeur donnée (approximation).
  const pathNear = (z) => pointAt((-z / 119.5) * pathLength, scratch);

  const debris = [];
  for (let z = -6; z > -128; z -= 11) {
    const near = pathNear(z);
    const size = 0.4 + random() * 0.35;
    const rock = createRock(kit, size, Math.round(random() * 90) + 1);
    const baseY = near.y - 3 + random() * 8;
    rock.position.set(near.x - 6.5 - random() * 8, baseY, z + random() * 4);
    scene.add(rock);
    debris.push({ rock, baseY, seed: random() * 6 });
  }

  const clouds = [];
  for (let z = 4; z > -140; z -= 7.5) {
    const near = pathNear(Math.max(-119.5, Math.min(0, z)));
    const scale = 1.5 + random() * 1.6;
    const high = random() < 0.7;
    const cloud = createCloud(kit, scale);
    const baseX = near.x - 13 - scale * 2.4 - random() * 20;
    cloud.position.set(
      baseX,
      near.y + (high ? 6 + random() * 5 : -11 - random() * 5),
      z + random() * 5,
    );
    scene.add(cloud);
    clouds.push({ cloud, baseX, speed: 0.1 + random() * 0.12 });
  }

  // ---------- Dalles : un tronçon entre deux îlots
  const tiles = [];
  stops.forEach((stop, index) => {
    const from = index === 0 ? 2.55 : stops[index - 1].centre + ISLAND_MARGIN;
    const to = stop.centre - ISLAND_MARGIN;
    const count = Math.round((to - from) / TILE_SPACING) + 1;
    createTiles(kit, curve, count, from / pathLength, to / pathLength).forEach(
      (tile) => {
        tile.distance = tile.u * pathLength;
        scene.add(tile.anchor);
        tiles.push(tile);
      },
    );
  });

  // ---------- Personnage et robots
  const hero = createCharacter(kit, { outfit: 'col' });
  scene.add(hero.root);

  // « lead » : avance (ou retard) du robot sur le personnage, en distance.
  // « arc » : détour (côté caméra, hauteur) pour rejoindre sa place autour
  // du personnage sans le traverser.
  const robotConfigs = [
    {
      robot: createRobot(kit, 'plan'),
      lead: 5.8,
      side: -0.35,
      height: 1.95,
      seed: 0.4,
      formation: [0.9, -0.4, 2.4],
      arc: [0, 0.4],
    },
    {
      robot: createRobot(kit, 'build'),
      lead: 2.5,
      side: 0,
      height: 1.45,
      seed: 2.1,
      formation: [-1.35, -0.5, 1.95],
      arc: [-0.9, 1.0],
    },
    {
      robot: createRobot(kit, 'check'),
      lead: -1.7,
      side: -0.12,
      height: 1.25,
      seed: 4.3,
      formation: [1.6, 0.4, 0.62],
      arc: [1.5, 0.2],
    },
  ];
  robotConfigs.forEach((config) => {
    config.position = new THREE.Vector3();
    config.ready = false;
    scene.add(config.robot.root);
    addTag(
      labels[config.robot.role],
      config.robot.root,
      0.76,
      `is-${config.robot.role}`,
    );
  });

  const fireflies = createFireflies(kit, smallScreen ? 260 : 420, 128);
  scene.add(fireflies);

  // ---------- État
  const state = {
    target: 0,
    progress: 0,
    phase: 0,
    walk: 0,
    idle: 0,
    lastDistance: null,
    speed: 0,
    width: 0,
    height: 0,
    portrait: false,
    stage: '',
    step: '',
  };
  let cameraReady = false;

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

  // Après un saut dans la page : tout se replace d’un coup, sans course.
  function snap() {
    state.progress = state.target;
    state.lastDistance = null;
    state.walk = 0;
    state.idle = 0;
    cameraReady = false;
    robotConfigs.forEach((config) => {
      config.ready = false;
    });
  }

  // Traduit le défilement en position sur le chemin.
  // « settle » vaut 1 quand le personnage est posé sur une étape.
  function locate(p) {
    const segment = Math.min(STOP_KEYS.length - 1, Math.floor(p / SPAN));
    const walk = clamp01((p - segment * SPAN) / WALK_SHARE);
    const from = segment === 0 ? HERO_START : stops[segment - 1].hero;
    const distance = lerp(from, stops[segment].hero, smooth(walk));

    let settle = smooth(clamp01((walk - 0.78) / 0.14));
    let settled = segment;
    if (segment > 0) {
      const leaving = 1 - smooth(clamp01(walk / 0.1));
      if (leaving > settle) {
        settle = leaving;
        settled = segment - 1;
      }
    }

    let stage = 'walk';
    if (p < 0.012) stage = 'intro';
    else if (walk >= 0.9) stage = STOP_KEYS[segment];
    else if (segment > 0 && walk < 0.035) stage = STOP_KEYS[segment - 1];

    return { segment, walk, distance, settle, settled, stage };
  }

  function updateRobot(config, where, time, delta) {
    const { robot } = config;
    const { distance, settle } = where;

    // Sa place : devant ou derrière le personnage sur le chemin, puis en
    // formation autour de lui sur une étape.
    const own = Math.min(
      pathLength - 0.2,
      Math.max(0.2, distance + config.lead),
    );
    pointAt(own, robotGoal);
    tangentAt(own, scratch);
    robotGoal.x += -scratch.z * config.side;
    robotGoal.z += scratch.x * config.side;
    robotGoal.y += config.height;

    scratch
      .copy(heroPosition)
      .addScaledVector(forward, config.formation[0])
      .addScaledVector(right, config.formation[1]);
    scratch.y += config.formation[2];
    robotGoal.lerp(scratch, settle);
    const detour = Math.sin(settle * Math.PI);
    robotGoal.addScaledVector(right, config.arc[0] * detour);
    robotGoal.y += config.arc[1] * detour;

    // Il se déplace avec le personnage, et rejoint sa place avec un léger
    // retard : c’est ce qui le rend vivant.
    if (!config.ready || reducedMotion) {
      config.position.copy(robotGoal);
      config.ready = true;
    } else {
      config.position.add(heroShift).lerp(robotGoal, 1 - Math.exp(-delta * 7));
    }

    robot.root.position.copy(config.position);
    if (!reducedMotion) {
      robot.root.position.y += Math.sin(time * 2.2 + config.seed) * 0.09;
    }

    // Le robot bâtisseur descend « tamponner » la dalle qu’il pose.
    if (robot.role === 'build' && !reducedMotion) {
      const stamp = Math.abs(
        Math.sin(((distance + 2.75) / TILE_SPACING) * Math.PI),
      );
      robot.root.position.y -= stamp * 0.3 * state.walk * (1 - settle);
    }

    // Tous regardent le personnage : c’est lui qui décide. Ils se tournent
    // en partie vers la caméra pour que leur visage reste lisible.
    const towardCamera = lerp(0.45, 0.8, settle);
    const dx =
      lerp(heroPosition.x, camera.position.x, towardCamera) -
      robot.root.position.x;
    const dz =
      lerp(heroPosition.z, camera.position.z, towardCamera) -
      robot.root.position.z;
    const wobble = reducedMotion
      ? 0
      : Math.sin(time * 1.6 + config.seed * 2) * 0.08;
    robot.root.rotation.set(0, Math.atan2(dx, dz), wobble);

    animateRobot(robot, {
      time,
      seed: config.seed,
      active: 1 - settle,
      happy: settle,
      still: reducedMotion,
    });
  }

  function update(time, delta) {
    // Un grand saut (pastille, touche Fin, retour sur la page) : on se
    // replace directement au lieu de courir.
    if (Math.abs(state.target - state.progress) > 0.16) snap();

    const follow = reducedMotion ? 1 : 1 - Math.exp(-delta * 4.5);
    state.progress += (state.target - state.progress) * follow;
    const where = locate(state.progress);
    const { distance, settle } = where;

    pointAt(distance, heroPosition);
    tangentAt(distance, tangent);

    // Direction générale du chemin, lissée : sert à la caméra.
    pointAt(distance + 2.4, ahead);
    pointAt(distance - 1.7, behind);
    forward.subVectors(ahead, behind).setY(0).normalize();
    right.set(-forward.z, 0, forward.x);

    const travelled =
      state.lastDistance === null ? 0 : distance - state.lastDistance;
    state.lastDistance = distance;
    const moving = Math.abs(travelled) > 0.0008;
    state.walk += ((moving ? 1 : 0) - state.walk) * (1 - Math.exp(-delta * 9));
    // Au-delà d’une certaine allure, les jambes ne vont pas plus vite.
    state.phase +=
      Math.sign(travelled) * Math.min(Math.abs(travelled) * 6.2, delta * 16);
    const speed = delta > 0 ? Math.abs(travelled) / delta : 0;
    state.speed += (speed - state.speed) * (1 - Math.exp(-delta * 5));

    // Déplacement du personnage depuis l’image précédente.
    if (travelled === 0) heroShift.set(0, 0, 0);
    else heroShift.subVectors(heroPosition, lastHero);
    lastHero.copy(heroPosition);
    state.idle = moving ? 0 : state.idle + delta;

    hero.root.position.copy(heroPosition);

    // Face au chemin pendant la marche, face à la caméra sur une étape.
    const pathAngle = Math.atan2(tangent.x, tangent.z);
    const cameraAngle = Math.atan2(
      camera.position.x - heroPosition.x,
      camera.position.z - heroPosition.z,
    );
    let turn = cameraAngle - pathAngle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    hero.root.rotation.y = pathAngle + turn * settle;

    poseCharacter(hero, {
      phase: state.phase,
      walk: state.walk,
      directing: smooth(clamp01((state.idle - 0.5) / 0.45)),
      arrival: settle,
      gesture: STOP_GESTURES[where.settled],
      time,
      reducedMotion,
    });

    // Avancement des trois métiers le long du chemin.
    const buildFront = distance + 2.75;
    const planFront = distance + 7.3;
    const checkFront = distance - 1.2;

    tiles.forEach((tile) => {
      // Les dalles loin du personnage ne sont pas dessinées.
      const offset = tile.distance - distance;
      const near = offset > -30 && offset < 12;
      tile.anchor.visible = near;
      if (!near) return;

      const built = clamp01((buildFront - tile.distance) / 1.2);
      const planned = clamp01((planFront - tile.distance) / TILE_SPACING);
      const checked = clamp01((checkFront - tile.distance) / 0.7);

      // La dalle tombe du robot et rebondit en place.
      tile.solid.visible = built > 0;
      tile.solid.position.y = (1 - bounceOut(built)) * 1.35;
      tile.solid.scale.setScalar(
        Math.max(0.0001, backOut(clamp01(built * 2.2))),
      );

      const ghost = planned * (1 - clamp01(built * 3));
      tile.ghost.visible = ghost > 0.01;
      tile.lineMaterial.opacity = ghost;
      tile.fillMaterial.opacity = ghost * 0.14;

      tile.check.scale.setScalar(checked <= 0 ? 0 : backOut(checked));
      tile.flash.material.opacity =
        checked > 0 && checked < 1 ? Math.sin(checked * Math.PI) * 0.7 : 0;
    });

    robotConfigs.forEach((config) => {
      updateRobot(config, where, time, delta);
    });

    // Les îlots trop loin ne sont pas dessinés.
    startIsland.visible = distance < 80;
    stops.forEach((stop, index) => {
      const visible = Math.abs(stop.centre - distance) < 80;
      stop.island.visible = visible;
      stop.arch.visible = visible;
      if (!stop.piece || !visible) return;
      if (!reducedMotion) {
        stop.piece.position.y =
          stop.piece.userData.lift + Math.sin(time * 1.1 + index) * 0.08;
        const gear = stop.piece.getObjectByName('gear');
        if (gear) gear.rotation.z = time * 0.5;
      }
    });

    // Décor vivant.
    if (!reducedMotion) {
      farIslands.forEach(({ island, baseY }, index) => {
        island.position.y = baseY + Math.sin(time * 0.6 + index * 1.7) * 0.35;
      });
      debris.forEach(({ rock, baseY, seed }) => {
        rock.position.y = baseY + Math.sin(time * 0.8 + seed) * 0.3;
        rock.rotation.y += delta * 0.15;
      });
      clouds.forEach(({ cloud, baseX, speed }, index) => {
        cloud.position.x = baseX + Math.sin(time * speed + index) * 2.4;
      });
      fireflies.position.y = Math.sin(time * 0.5) * 0.25;
      fireflies.material.opacity = 0.65 + Math.sin(time * 1.7) * 0.2;
      sky.stars.material.opacity = 0.75 + Math.sin(time * 1.3) * 0.15;
    }

    // Caméra : sur la droite du personnage, légèrement de face. Il avance
    // ainsi vers la droite de l’écran, visage visible. Elle recule un peu
    // quand il va vite, et reste accrochée à lui pour ne jamais le perdre.
    const zoom =
      (state.portrait ? 1.5 : 1) *
      lerp(1, state.portrait ? 1 : 0.86, settle) *
      (1 + 0.3 * smooth(clamp01(state.speed / 40)));
    cameraGoal
      .set(0, lerp(3.2, 2.0, settle) * zoom, 0)
      .addScaledVector(right, 8 * zoom)
      .addScaledVector(forward, lerp(3.6, 1.0, settle) * zoom);
    cameraTarget
      .set(0, 1.1, 0)
      .addScaledVector(forward, lerp(1.7, 0.5, settle));

    if (!cameraReady || reducedMotion) {
      cameraAnchor.copy(heroPosition);
      cameraOffset.copy(cameraGoal);
      lookOffset.copy(cameraTarget);
      cameraReady = true;
    } else {
      const ease = 1 - Math.exp(-delta * 3.2);
      cameraAnchor.lerp(heroPosition, 1 - Math.exp(-delta * 18));
      cameraOffset.lerp(cameraGoal, ease);
      lookOffset.lerp(cameraTarget, ease);
    }
    camera.position.copy(cameraAnchor).add(cameraOffset);
    lookAt.copy(cameraAnchor).add(lookOffset);
    camera.lookAt(lookAt);
    sky.group.position.copy(camera.position);

    // Décale le cadrage pour laisser la place aux textes : sujet à droite
    // sur un écran large, plus bas ou plus haut sur un téléphone.
    const intro = 1 - smooth(clamp01(state.progress / 0.03));
    const shiftX = state.portrait ? 0 : 0.17 * intro + 0.17 * settle;
    const shiftY = state.portrait ? 0.19 * settle - 0.2 * intro : 0;
    camera.setViewOffset(
      state.width,
      state.height,
      -shiftX * state.width,
      shiftY * state.height,
      state.width,
      state.height,
    );

    sun.position.set(
      heroPosition.x + 7,
      heroPosition.y + 14,
      heroPosition.z + 6,
    );
    sun.target.position.copy(heroPosition);

    // La page lit l’étape affichée (introduction, marche ou rubrique) et la
    // rubrique vers laquelle on marche.
    if (state.stage !== where.stage) {
      state.stage = where.stage;
      root.dataset.stage = where.stage;
      onStage?.(where.stage);
    }
    const step = STOP_KEYS[where.segment];
    if (state.step !== step) {
      state.step = step;
      root.dataset.step = step;
      onStep?.(step);
    }
    root.style.setProperty('--univers-progress', where.walk.toFixed(4));
  }

  function placeTags() {
    tags.forEach(({ element, object, offsetY, portraitY }) => {
      object.getWorldPosition(projected);
      projected.y += state.portrait ? portraitY : offsetY;
      const far = projected.distanceTo(camera.position) > 42;
      projected.project(camera);
      const visible =
        !far &&
        projected.z < 1 &&
        Math.abs(projected.x) < 1.1 &&
        projected.y < 1.1;
      element.style.opacity = visible ? '' : '0';
      if (!visible) return;
      const x = (projected.x * 0.5 + 0.5) * state.width;
      const y = (-projected.y * 0.5 + 0.5) * state.height;
      element.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
  }

  const timer = new THREE.Timer();
  timer.connect(document);
  let frame = 0;

  function tick(timestamp) {
    frame = requestAnimationFrame(tick);
    timer.update(timestamp);
    const delta = Math.min(timer.getDelta(), 0.05);
    update(timer.getElapsed(), delta);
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
      timer.dispose();
      renderer.dispose();
    },
  };
}
