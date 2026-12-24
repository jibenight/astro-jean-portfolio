// Le personnage : une figurine cartoon aux proportions d’adulte, articulée
// (épaules, coudes, hanches, genoux). Crâne rasé, sourire, et au choix un
// tee-shirt clair ou un col roulé noir.

import * as THREE from 'three';
import { COLORS } from './materials.js';

const OUTFITS = {
  tee: { top: 0xf3ede2, sleeves: 'short' },
  col: { top: COLORS.sweater, sleeves: 'long' },
};

// Profil lissé : la silhouette tournée autour de l’axe vertical reste ronde.
const profile = (list, samples = 30) =>
  new THREE.SplineCurve(
    list.map(([x, y]) => new THREE.Vector2(x, y)),
  ).getPoints(samples);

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

export function createCharacter(kit, { outfit = 'tee' } = {}) {
  const { toon, glow, mesh } = kit;
  const look = OUTFITS[outfit] ?? OUTFITS.tee;
  const dark = look.top === COLORS.sweater;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = toon(COLORS.skin, { rim: 0.22 });
  const top = toon(look.top, { rim: dark ? 0.5 : 0.18 });
  const trousers = toon(COLORS.trousers, { rim: 0.35 });
  const ink = toon(COLORS.ink, { rim: 0 });

  // ---------- Buste : épaules larges, taille plus fine
  const torso = mesh(
    new THREE.LatheGeometry(
      profile([
        [0, 0.84],
        [0.165, 0.84],
        [0.195, 0.9],
        [0.195, 1.02],
        [0.21, 1.16],
        [0.245, 1.3],
        [0.235, 1.385],
        [0.17, 1.445],
        [0.09, 1.475],
        [0, 1.475],
      ]),
      28,
    ),
    top,
  );
  torso.scale.z = 0.7;
  body.add(torso);

  const pelvis = mesh(new THREE.SphereGeometry(0.19, 20, 14), trousers);
  pelvis.position.y = 0.85;
  pelvis.scale.set(1, 0.62, 0.74);
  body.add(pelvis);

  const neck = mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.14, 16), skin);
  neck.position.y = 1.52;
  body.add(neck);

  if (look.sleeves === 'long') {
    // Col roulé : un cylindre et son bourrelet.
    const collar = mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.1, 18), top);
    collar.position.y = 1.5;
    const roll = mesh(new THREE.TorusGeometry(0.086, 0.03, 10, 24), top);
    roll.rotation.x = Math.PI / 2;
    roll.position.y = 1.55;
    body.add(collar, roll);
  } else {
    // Encolure ronde du tee-shirt.
    const collar = mesh(new THREE.TorusGeometry(0.094, 0.024, 10, 24), top);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.47;
    collar.scale.y = 0.8;
    body.add(collar);
  }

  // ---------- Tête : un ovale, plus large au crâne qu’au menton
  const head = new THREE.Group();
  head.position.y = 1.8;
  head.scale.setScalar(1.1);
  body.add(head);

  const skull = mesh(
    new THREE.LatheGeometry(
      profile([
        [0, -0.275],
        [0.09, -0.268],
        [0.155, -0.225],
        [0.2, -0.14],
        [0.228, -0.04],
        [0.238, 0.05],
        [0.228, 0.14],
        [0.19, 0.22],
        [0.12, 0.275],
        [0, 0.298],
      ]),
      36,
    ),
    skin,
  );
  skull.scale.z = 0.96;
  head.add(skull);

  const nose = mesh(new THREE.SphereGeometry(0.034, 14, 12), skin, {
    cast: false,
  });
  nose.position.set(0, -0.045, 0.222);
  nose.scale.set(1.05, 0.8, 0.9);
  head.add(nose);

  // Sourire large, bouche fermée : un trait fin, dans un ton chaud plutôt
  // qu’en noir, et sans contour.
  const smile = mesh(
    new THREE.TorusGeometry(0.074, 0.0085, 8, 24, Math.PI * 0.7),
    toon(COLORS.lip, { rim: 0, outline: false }),
    { cast: false },
  );
  smile.position.set(0, -0.07, 0.209);
  smile.rotation.set(0.15, 0, Math.PI * 1.15);
  head.add(smile);

  const eyes = [];
  const brows = [];
  const browY = 0.1;
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.064, 14, 12), skin);
    ear.position.set(side * 0.238, -0.01, -0.012);
    ear.scale.set(0.5, 1, 0.72);
    head.add(ear);

    // Œil en amande, sombre, avec un petit reflet.
    const eye = new THREE.Group();
    eye.position.set(side * 0.088, 0.018, 0.203);
    eye.rotation.y = side * 0.36;
    const iris = mesh(new THREE.SphereGeometry(0.034, 16, 12), ink, {
      cast: false,
    });
    iris.scale.set(1.1, 0.95, 0.45);
    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.0095, 8, 8),
      glow(COLORS.white),
    );
    glint.position.set(0.01, 0.012, 0.015);
    eye.add(iris, glint);
    head.add(eye);
    eyes.push(eye);

    const brow = mesh(new THREE.CapsuleGeometry(0.0105, 0.062, 4, 8), ink, {
      cast: false,
    });
    brow.position.set(side * 0.092, browY, 0.202);
    brow.rotation.set(0, side * 0.36, Math.PI / 2 - side * 0.04);
    head.add(brow);
    brows.push(brow);

    const cheek = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 16),
      glow(COLORS.blush, 0.2),
    );
    cheek.position.set(side * 0.152, -0.072, 0.158);
    cheek.rotation.y = side * 0.78;
    head.add(cheek);
  }

  // ---------- Bras : épaule, coude, main
  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = createSegment(kit, top, 0.064, 0.25);
    shoulder.position.set(side * 0.272, 1.375, 0);
    const forearm = look.sleeves === 'long' ? top : skin;
    const elbow = createSegment(kit, forearm, 0.054, 0.23);
    elbow.position.y = -0.25;
    const hand = mesh(new THREE.SphereGeometry(0.068, 14, 12), skin);
    hand.position.y = -0.275;
    hand.scale.set(0.88, 1.05, 1);
    const thumb = mesh(new THREE.SphereGeometry(0.027, 10, 8), skin);
    thumb.position.set(-side * 0.018, -0.25, 0.06);
    elbow.add(hand, thumb);
    shoulder.add(elbow);
    body.add(shoulder);
    arms.push({ shoulder, elbow });
  }

  // ---------- Jambes : hanche, genou, chaussure
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = createSegment(kit, trousers, 0.086, 0.36);
    hip.position.set(side * 0.1, 0.88, 0);
    const knee = createSegment(kit, trousers, 0.073, 0.36);
    knee.position.y = -0.36;

    const shoe = mesh(
      new THREE.SphereGeometry(1, 16, 12),
      toon(COLORS.shoe, { rim: 0.2 }),
    );
    shoe.scale.set(0.1, 0.075, 0.165);
    shoe.position.set(0, -0.44, 0.05);
    const sole = mesh(new THREE.SphereGeometry(1, 16, 10), toon(COLORS.brand));
    sole.scale.set(0.106, 0.03, 0.175);
    sole.position.set(0, -0.492, 0.05);
    knee.add(shoe, sole);

    hip.add(knee);
    body.add(hip);
    legs.push({ hip, knee });
  }

  return { root, body, head, eyes, brows, browY, arms, legs, smile };
}

// Applique la pose de l’instant : marche, geste de direction, salut ou
// présentation.
export function poseCharacter(hero, pose) {
  const { phase, walk, directing, arrival, gesture, time, reducedMotion } =
    pose;
  const still = 1 - walk;
  const breathe = reducedMotion ? 0 : Math.sin(time * 1.8) * 0.03;
  const wave = reducedMotion ? 0 : Math.sin(time * 8);

  hero.body.rotation.x = 0.08 * walk;
  hero.body.scale.y = 1 + breathe * 0.35 * still;
  hero.body.position.y = Math.abs(Math.cos(phase)) * 0.055 * walk;

  hero.legs.forEach((leg, index) => {
    const swing = Math.sin(phase + index * Math.PI);
    const lift = Math.max(0, Math.cos(phase + index * Math.PI));
    leg.hip.rotation.x = -swing * 0.6 * walk;
    leg.knee.rotation.x = lift * 0.85 * walk;
  });

  // Bras gauche : simple balancier.
  const left = hero.arms[0];
  const leftSwing = Math.sin(phase);
  left.shoulder.rotation.x = leftSwing * 0.5 * walk;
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
  right.shoulder.rotation.x = rightSwing * 0.5 * walk - 1.42 * point;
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
    brow.position.y = hero.browY + 0.016 * settled + 0.008 * point;
  });
}
