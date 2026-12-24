// Le personnage : une figurine cartoon articulée (épaules, coudes, hanches,
// genoux), crâne rasé et col roulé noir.

import * as THREE from 'three';
import { COLORS } from './materials.js';

// Un membre : un pivot en haut, la matière qui descend vers le bas.
function createSegment(kit, material, radius, length) {
  const pivot = new THREE.Group();
  const part = kit.mesh(
    new THREE.CapsuleGeometry(radius, length, 6, 14),
    material,
  );
  part.position.y = -length / 2;
  pivot.add(part);
  return pivot;
}

export function createCharacter(kit) {
  const { toon, glow, mesh } = kit;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = toon(COLORS.skin, { rim: 0.22 });
  const sweater = toon(COLORS.sweater, { rim: 0.5 });
  const trousers = toon(COLORS.trousers, { rim: 0.35 });
  const ink = toon(COLORS.ink, { rim: 0 });

  // ---------- Buste, épaules marquées et taille plus fine
  const profile = [
    [0, 0.55],
    [0.15, 0.55],
    [0.185, 0.6],
    [0.195, 0.72],
    [0.205, 0.86],
    [0.225, 0.98],
    [0.205, 1.06],
    [0.14, 1.105],
    [0.12, 1.13],
    [0, 1.13],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const torso = mesh(new THREE.LatheGeometry(profile, 24), sweater);
  torso.scale.z = 0.8;
  body.add(torso);

  // Col roulé : un cylindre et son bourrelet.
  const collar = mesh(
    new THREE.CylinderGeometry(0.116, 0.128, 0.12, 20),
    sweater,
  );
  collar.position.y = 1.17;
  const collarRoll = mesh(
    new THREE.TorusGeometry(0.112, 0.036, 10, 24),
    sweater,
  );
  collarRoll.rotation.x = Math.PI / 2;
  collarRoll.position.y = 1.225;
  body.add(collar, collarRoll);

  // ---------- Tête
  const head = new THREE.Group();
  head.position.y = 1.52;
  body.add(head);

  const skull = mesh(new THREE.SphereGeometry(0.33, 32, 24), skin);
  skull.scale.set(1, 1.05, 0.98);
  head.add(skull);

  const nose = mesh(new THREE.SphereGeometry(0.046, 14, 12), skin, {
    cast: false,
  });
  nose.position.set(0, -0.035, 0.325);
  nose.scale.set(0.9, 0.8, 1.05);
  head.add(nose);

  const smile = mesh(
    new THREE.TorusGeometry(0.088, 0.014, 8, 22, Math.PI * 0.8),
    ink,
    { cast: false },
  );
  smile.position.set(0, -0.105, 0.297);
  smile.rotation.set(0.2, 0, Math.PI * 1.1);
  head.add(smile);

  const eyes = [];
  const brows = [];
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.066, 14, 12), skin);
    ear.position.set(side * 0.325, -0.01, 0);
    ear.scale.set(0.6, 1, 0.8);
    head.add(ear);

    // Œil : blanc, pupille et reflet, regroupés pour le clignement.
    const eye = new THREE.Group();
    eye.position.set(side * 0.118, 0.035, 0.285);
    const white = mesh(
      new THREE.SphereGeometry(0.064, 16, 12),
      toon(COLORS.white, { rim: 0 }),
      { cast: false },
    );
    white.scale.set(1, 1.2, 0.45);
    const pupil = mesh(new THREE.SphereGeometry(0.037, 14, 12), ink, {
      cast: false,
    });
    pupil.position.z = 0.026;
    pupil.scale.set(1, 1.2, 0.5);
    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 8, 8),
      glow(COLORS.white),
    );
    glint.position.set(0.014, 0.02, 0.046);
    eye.add(white, pupil, glint);
    head.add(eye);
    eyes.push(eye);

    const brow = mesh(new THREE.CapsuleGeometry(0.015, 0.075, 4, 8), ink, {
      cast: false,
    });
    brow.position.set(side * 0.12, 0.145, 0.292);
    brow.rotation.z = Math.PI / 2 - side * 0.1;
    head.add(brow);
    brows.push(brow);

    const cheek = new THREE.Mesh(
      new THREE.CircleGeometry(0.046, 16),
      glow(COLORS.blush, 0.32),
    );
    cheek.position.set(side * 0.205, -0.075, 0.262);
    cheek.rotation.y = side * 0.66;
    head.add(cheek);
  }

  // ---------- Bras : épaule, coude, main
  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = createSegment(kit, sweater, 0.07, 0.2);
    shoulder.position.set(side * 0.258, 1.035, 0);
    const elbow = createSegment(kit, sweater, 0.063, 0.19);
    elbow.position.y = -0.2;
    const hand = mesh(new THREE.SphereGeometry(0.08, 14, 12), skin);
    hand.position.y = -0.23;
    hand.scale.set(0.9, 1, 1);
    const thumb = mesh(new THREE.SphereGeometry(0.032, 10, 8), skin);
    thumb.position.set(-side * 0.02, -0.2, 0.07);
    elbow.add(hand, thumb);
    shoulder.add(elbow);
    body.add(shoulder);
    arms.push({ shoulder, elbow });
  }

  // ---------- Jambes : hanche, genou, chaussure
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = createSegment(kit, trousers, 0.088, 0.25);
    hip.position.set(side * 0.105, 0.62, 0);
    const knee = createSegment(kit, trousers, 0.078, 0.24);
    knee.position.y = -0.26;

    const shoe = mesh(
      new THREE.SphereGeometry(1, 16, 12),
      toon(COLORS.shoe, { rim: 0.2 }),
    );
    shoe.scale.set(0.105, 0.078, 0.17);
    shoe.position.set(0, -0.28, 0.055);
    const sole = mesh(new THREE.SphereGeometry(1, 16, 10), toon(COLORS.brand));
    sole.scale.set(0.112, 0.03, 0.18);
    sole.position.set(0, -0.335, 0.055);
    knee.add(shoe, sole);

    hip.add(knee);
    body.add(hip);
    legs.push({ hip, knee });
  }

  return { root, body, head, eyes, brows, arms, legs, smile };
}

// Applique la pose de l’instant : marche, geste de direction, salut ou
// présentation.
export function poseCharacter(hero, pose) {
  const { phase, walk, directing, arrival, gesture, time, reducedMotion } =
    pose;
  const still = 1 - walk;
  const breathe = reducedMotion ? 0 : Math.sin(time * 1.8) * 0.03;
  const wave = reducedMotion ? 0 : Math.sin(time * 8);

  hero.body.rotation.x = 0.11 * walk;
  hero.body.scale.y = 1 + breathe * 0.35 * still;
  hero.body.position.y = Math.abs(Math.cos(phase)) * 0.055 * walk;

  hero.legs.forEach((leg, index) => {
    const swing = Math.sin(phase + index * Math.PI);
    const lift = Math.max(0, Math.cos(phase + index * Math.PI));
    leg.hip.rotation.x = -swing * 0.68 * walk;
    leg.knee.rotation.x = lift * 0.95 * walk;
  });

  // Bras gauche : simple balancier.
  const left = hero.arms[0];
  const leftSwing = Math.sin(phase);
  left.shoulder.rotation.x = leftSwing * 0.58 * walk;
  left.shoulder.rotation.z = -0.13 - breathe;
  left.elbow.rotation.x = -(0.14 + Math.max(0, -leftSwing) * 0.55 * walk);

  // Bras droit : balancier, puis index tendu à l’arrêt, puis salut.
  const right = hero.arms[1];
  const rightSwing = Math.sin(phase + Math.PI);
  const point = directing * still * (1 - arrival);
  // À l’arrêt sur une étape : il salue, ou il présente le repère du bras.
  const settled = arrival * still;
  const hello = gesture === 'present' ? 0 : settled;
  const present = gesture === 'present' ? settled : 0;
  right.shoulder.rotation.x = rightSwing * 0.58 * walk - 1.42 * point;
  right.shoulder.rotation.z = 0.13 + breathe + 2.15 * hello + 1.25 * present;
  right.elbow.rotation.x =
    -(0.14 + Math.max(0, -rightSwing) * 0.55 * walk) * (1 - point);
  right.elbow.rotation.z = (0.55 + wave * 0.42) * hello + 0.18 * present;

  // La caméra est sur sa droite : il tourne un peu la tête vers elle.
  hero.head.rotation.y =
    -0.4 * (1 - arrival) * (1 - 0.5 * point) + 0.3 * present;
  hero.head.rotation.x = -0.06 * walk + (reducedMotion ? 0 : breathe * 0.6);
  hero.head.rotation.z = wave * 0.05 * hello;

  // Clignement des yeux, sourcils levés à l’arrivée.
  const blink = reducedMotion ? 1 : time % 3.4 < 0.11 ? 0.12 : 1;
  hero.eyes.forEach((eye) => {
    eye.scale.y = blink;
  });
  hero.brows.forEach((brow) => {
    brow.position.y = 0.145 + 0.022 * settled + 0.01 * point;
  });
}
