// Scène 3D de la version immersive.
// Un personnage cartoon avance sur un chemin que trois robots préparent :
// le premier trace le plan, le deuxième pose les dalles, le troisième les
// contrôle. Le défilement de la page fait avancer le personnage.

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
  createRock,
  createSky,
  createTiles,
  createTree,
} from './world.js';

const TILE_COUNT = 34;
const PATH_START = 0.075;
const PATH_END = 0.9;

export function startUnivers({ canvas, labelsRoot, root, labels }) {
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
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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

  // ---------- Îlot de départ : le bureau
  const startIsland = createIsland(kit, 2.7, { seed: 2 });
  startIsland.position.copy(curve.getPointAt(0));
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

  // ---------- Îlot « À propos »
  const aboutIsland = createIsland(kit, 4.4, { depth: 1.1, seed: 5 });
  aboutIsland.position.copy(curve.getPointAt(1));
  scene.add(aboutIsland);

  // Le décor reste du côté opposé à la caméra, jamais devant le personnage.
  const board = createBoard(kit);
  board.root.position.set(-3.35, 0, -1.5);
  board.root.rotation.y = Math.PI / 2 - 0.3;
  aboutIsland.add(board.root);

  for (const [x, z, s, tint] of [
    [-2.2, 3.1, 1.25, COLORS.leaf],
    [-1.6, -3.5, 0.95, COLORS.frost],
    [-3.7, 0.6, 0.8, COLORS.leaf],
  ]) {
    const tree = createTree(kit, s, tint);
    tree.position.set(x, 0, z);
    aboutIsland.add(tree);
  }

  for (const [x, z, size] of [
    [-3.4, -0.9, 0.3],
    [0.4, -3.6, 0.24],
    [-0.6, 3.7, 0.2],
  ]) {
    const crystal = createCrystal(kit, size);
    crystal.position.set(x, 0, z);
    aboutIsland.add(crystal);
  }

  for (const [x, z] of [
    [-2.6, 1.6],
    [-0.2, -2.9],
  ]) {
    const lamp = createLamp(kit);
    lamp.position.set(x, 0, z);
    aboutIsland.add(lamp);
  }

  [
    [-1.2, 2.6, 0.3, 11],
    [-3.2, -3.0, 0.42, 12],
    [1.4, -3.2, 0.22, 13],
  ].forEach(([x, z, size, seed]) => {
    const rock = createRock(kit, size, seed);
    rock.position.set(x, size * 0.4, z);
    aboutIsland.add(rock);
  });

  // Arche à l’entrée de l’îlot, en travers du chemin.
  const arch = createArch(kit);
  const archU = 0.915;
  const archTangent = curve.getTangentAt(archU);
  arch.position.copy(curve.getPointAt(archU));
  arch.rotation.y = Math.atan2(archTangent.x, archTangent.z);
  scene.add(arch);

  // ---------- Îlots lointains : les trois étapes à venir
  const distantIslands = [
    { key: 'portfolio', position: [-15, 2.2, -21], radius: 3.2 },
    { key: 'skills', position: [-24, 5, -7], radius: 2.8 },
    { key: 'contact', position: [-21, -0.5, -37], radius: 3.0 },
  ].map(({ key, position, radius }, index) => {
    const island = createIsland(kit, radius, { seed: 20 + index * 3 });
    island.position.set(...position);
    const landmark = createLandmark(kit, key);
    landmark.rotation.y = Math.PI / 2;
    const tree = createTree(kit, 1.1, index === 1 ? COLORS.frost : COLORS.leaf);
    tree.position.set(-radius * 0.45, 0, -radius * 0.5);
    const crystal = createCrystal(kit, 0.3);
    crystal.position.set(-radius * 0.3, 0, radius * 0.55);
    island.add(landmark, tree, crystal);
    scene.add(island);
    return { key, island, landmark, baseY: position[1] };
  });

  // Petits rochers qui flottent entre les îlots.
  const debris = [
    [-6, -1.5, -8, 0.5, 31],
    [-9, 3.5, -17, 0.7, 32],
    [-5, -2.5, -24, 0.45, 33],
    [-12, 0.5, -30, 0.6, 34],
    [-17, 6, -14, 0.55, 35],
  ].map(([x, y, z, size, seed]) => {
    const rock = createRock(kit, size, seed);
    rock.position.set(x, y, z);
    scene.add(rock);
    return { rock, baseY: y, seed };
  });

  const clouds = [
    [-14, 8.5, -12, 1.5],
    [-24, 5, -30, 2.2],
    [-12, -6, -30, 1.8],
    [-32, 10, -18, 2.6],
    [-8, 10.5, -44, 2.0],
    [16, 9.5, -40, 1.7],
    [12, -7, -12, 1.9],
    [-38, -2, -6, 3.0],
    [-36, 1, -46, 3.2],
  ].map(([x, y, z, s], index) => {
    const cloud = createCloud(kit, s);
    cloud.position.set(x, y, z);
    scene.add(cloud);
    return { cloud, baseX: x, speed: 0.1 + (index % 4) * 0.035 };
  });

  // ---------- Dalles, personnage, robots
  const tiles = createTiles(kit, curve, TILE_COUNT, PATH_START, PATH_END);
  tiles.forEach((tile) => scene.add(tile.anchor));

  const hero = createCharacter(kit);
  scene.add(hero.root);

  const robotConfigs = [
    {
      robot: createRobot(kit, 'plan'),
      offsetU: 0.17,
      side: -0.35,
      height: 1.95,
      seed: 0.4,
      formation: [1.15, -0.3, 2.3],
    },
    {
      robot: createRobot(kit, 'build'),
      offsetU: 0.073,
      side: 0,
      height: 1.45,
      seed: 2.1,
      formation: [-1.35, -0.5, 1.95],
    },
    {
      robot: createRobot(kit, 'check'),
      offsetU: -0.05,
      side: -0.12,
      height: 1.25,
      seed: 4.3,
      formation: [1.6, 0.4, 0.62],
    },
  ];
  robotConfigs.forEach((config) => {
    config.position = new THREE.Vector3();
    config.ready = false;
    scene.add(config.robot.root);
  });

  const fireflies = createFireflies(kit);
  scene.add(fireflies);

  // ---------- Étiquettes HTML accrochées aux objets 3D
  const tags = [];
  const addTag = (text, object, offsetY, className = '') => {
    const element = document.createElement('span');
    element.className = `univers-tag ${className}`.trim();
    element.textContent = text;
    labelsRoot.append(element);
    tags.push({ element, object, offsetY });
  };

  robotConfigs.forEach(({ robot }) => {
    addTag(labels[robot.role], robot.root, 0.76, `is-${robot.role}`);
  });
  addTag(labels.about, board.panel, 0, 'is-board');
  distantIslands.forEach(({ key, island }) => {
    addTag(labels[key], island, 3.6, 'is-island');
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

  function updateRobot(config, heroU, arrival, time, delta, buildFront, walk) {
    const { robot } = config;

    // Sa place : devant ou derrière le personnage sur le chemin, puis en
    // formation autour de lui à l’arrivée.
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

    // Il suit sa place avec un léger retard : c’est ce qui le rend vivant.
    if (!config.ready || reducedMotion) {
      config.position.copy(robotGoal);
      config.ready = true;
    } else {
      config.position.lerp(robotGoal, 1 - Math.exp(-delta * 7));
    }

    robot.root.position.copy(config.position);
    if (!reducedMotion) {
      robot.root.position.y += Math.sin(time * 2.2 + config.seed) * 0.09;
    }

    // Le robot bâtisseur descend « tamponner » la dalle qu’il pose.
    if (robot.role === 'build' && !reducedMotion) {
      const stamp = Math.abs(Math.sin(buildFront * Math.PI));
      robot.root.position.y -= stamp * 0.3 * walk * (1 - arrival);
    }

    // Tous regardent le personnage : c’est lui qui décide. Ils se tournent
    // en partie vers la caméra pour que leur visage reste lisible.
    const towardCamera = lerp(0.45, 0.8, arrival);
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
      active: 1 - arrival,
      happy: arrival,
      still: reducedMotion,
    });
  }

  function update(time, delta) {
    const follow = reducedMotion ? 1 : 1 - Math.exp(-delta * 4.5);
    state.progress += (state.target - state.progress) * follow;
    const p = state.progress;

    // Position du personnage sur la courbe.
    const u = lerp(0.045, 0.955, smooth(p));
    curve.getPointAt(u, heroPosition);
    curve.getTangentAt(u, tangent);

    // Direction générale du chemin, lissée : sert à la caméra.
    curve.getPointAt(Math.min(1, u + 0.07), ahead);
    curve.getPointAt(Math.max(0, u - 0.05), behind);
    forward.subVectors(ahead, behind).setY(0).normalize();
    right.set(-forward.z, 0, forward.x);

    const travelled =
      state.lastU === null ? 0 : (u - state.lastU) * curve.getLength();
    state.lastU = u;
    const moving = Math.abs(travelled) > 0.0008;
    state.walk += ((moving ? 1 : 0) - state.walk) * (1 - Math.exp(-delta * 9));
    state.phase += travelled * 6.2;
    state.idle = moving ? 0 : state.idle + delta;

    const arrival = smooth(clamp01((p - 0.9) / 0.1));
    const walk = state.walk;

    hero.root.position.copy(heroPosition);

    // Face au chemin pendant la marche, face à la caméra à l’arrivée.
    const pathAngle = Math.atan2(tangent.x, tangent.z);
    const cameraAngle = Math.atan2(
      camera.position.x - heroPosition.x,
      camera.position.z - heroPosition.z,
    );
    let turn = cameraAngle - pathAngle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    hero.root.rotation.y = pathAngle + turn * arrival;

    poseCharacter(hero, {
      phase: state.phase,
      walk,
      directing: smooth(clamp01((state.idle - 0.5) / 0.45)),
      arrival,
      time,
      reducedMotion,
    });

    // Avancement des trois métiers, exprimé en numéro de dalle.
    const heroIndex =
      ((u - PATH_START) / (PATH_END - PATH_START)) * (TILE_COUNT - 1);
    const buildFront = heroIndex + 3.2;
    const planFront = heroIndex + 8.5;
    const checkFront = heroIndex - 1.4;

    tiles.forEach((tile, index) => {
      const built = clamp01((buildFront - index) / 1.4);
      const planned = clamp01(planFront - index);
      const checked = clamp01((checkFront - index) / 0.8);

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
      updateRobot(config, u, arrival, time, delta, buildFront, walk);
    });

    // Décor vivant.
    if (!reducedMotion) {
      distantIslands.forEach(({ island, landmark, baseY }, index) => {
        island.position.y = baseY + Math.sin(time * 0.6 + index * 1.7) * 0.35;
        const gear = landmark.getObjectByName('gear');
        if (gear) gear.rotation.z = time * 0.5;
      });
      startIsland.position.y = Math.sin(time * 0.7) * 0.06;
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
    sky.group.position.copy(camera.position);

    // Décale le cadrage pour laisser la place aux textes : sujet à droite
    // sur un écran large, plus bas ou plus haut sur un téléphone.
    const intro = 1 - smooth(clamp01(p / 0.08));
    const shiftX = state.portrait ? 0 : 0.17 * intro + 0.17 * arrival;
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
      heroPosition.x + 7,
      heroPosition.y + 14,
      heroPosition.z + 6,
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
