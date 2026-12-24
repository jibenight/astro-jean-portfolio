// Les trois agents IA. Même silhouette, une couleur et un outil par métier :
// un plan holographique, un faisceau qui pose les dalles, un faisceau qui
// les contrôle.

import * as THREE from 'three';
import { COLORS } from './materials.js';

function createBlueprintTexture(kit) {
  const canvas = kit.createCanvas(256, 168);
  const context = canvas.getContext('2d');

  context.fillStyle = 'rgba(9, 40, 74, 0.55)';
  context.fillRect(0, 0, 256, 168);

  context.strokeStyle = 'rgba(119, 200, 255, 0.35)';
  context.lineWidth = 1;
  for (let x = 16; x < 256; x += 24) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, 168);
    context.stroke();
  }
  for (let y = 12; y < 168; y += 24) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(256, y);
    context.stroke();
  }

  // Le tracé du chemin, en pointillés, et ses étapes.
  context.strokeStyle = '#bfe6ff';
  context.lineWidth = 4;
  context.setLineDash([10, 8]);
  context.beginPath();
  context.moveTo(24, 132);
  context.bezierCurveTo(80, 150, 96, 60, 140, 84);
  context.bezierCurveTo(180, 106, 190, 44, 232, 34);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = '#ffffff';
  for (const [x, y] of [
    [24, 132],
    [140, 84],
    [232, 34],
  ]) {
    context.beginPath();
    context.arc(x, y, 9, 0, Math.PI * 2);
    context.fill();
  }

  context.strokeStyle = 'rgba(191, 230, 255, 0.9)';
  context.lineWidth = 3;
  context.strokeRect(1.5, 1.5, 253, 165);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createRobot(kit, role) {
  const { toon, glow, halo, beam, mesh } = kit;
  const accent = COLORS[role];
  const root = new THREE.Group();
  const shell = toon(COLORS.white, { rim: 0.2 });
  const accentMaterial = toon(accent);

  const body = mesh(new THREE.SphereGeometry(0.36, 32, 24), shell);
  body.scale.set(1, 0.94, 1);
  root.add(body);

  // Ceinture de couleur.
  const belt = mesh(
    new THREE.TorusGeometry(0.33, 0.03, 10, 36),
    accentMaterial,
    {
      cast: false,
    },
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.15;
  root.add(belt);

  // Visière sombre et brillante.
  const visor = mesh(
    new THREE.SphereGeometry(0.3, 28, 20),
    toon(COLORS.ink, { rim: 0.3 }),
    { cast: false },
  );
  visor.position.set(0, 0.03, 0.1);
  visor.scale.set(1, 0.66, 0.96);
  root.add(visor);

  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.04, 0.06, 6, 12),
      glow(accent),
    );
    eye.position.set(side * 0.108, 0.045, 0.368);
    eye.rotation.y = side * 0.32;
    eye.scale.z = 0.4;
    root.add(eye);
    eyes.push(eye);

    const pod = mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.07, 18),
      accentMaterial,
    );
    pod.rotation.z = Math.PI / 2;
    pod.position.set(side * 0.36, 0.02, 0);
    root.add(pod);
  }

  const eyeGlow = halo(accent, 0.55, 0.45);
  eyeGlow.position.set(0, 0.05, 0.4);
  root.add(eyeGlow);

  // Mains flottantes, détachées du corps.
  const hands = [-1, 1].map((side) => {
    const hand = mesh(new THREE.SphereGeometry(0.08, 14, 12), shell);
    hand.position.set(side * 0.5, -0.16, 0.1);
    root.add(hand);
    return hand;
  });

  const antenna = mesh(
    new THREE.CylinderGeometry(0.014, 0.018, 0.2, 8),
    toon(COLORS.ink, { rim: 0 }),
  );
  antenna.position.y = 0.42;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 14, 12),
    glow(accent),
  );
  bulb.position.y = 0.55;
  const bulbGlow = halo(accent, 0.5, 0.7);
  bulbGlow.position.y = 0.55;
  root.add(antenna, bulb, bulbGlow);

  // Propulseur : une tuyère, une flamme et son halo.
  const nozzle = mesh(
    new THREE.CylinderGeometry(0.15, 0.11, 0.09, 20),
    toon(COLORS.ink, { rim: 0.4 }),
  );
  nozzle.position.y = -0.37;
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.3, 16),
    glow(accent, 0.85),
  );
  flame.rotation.x = Math.PI;
  flame.position.y = -0.55;
  const flameGlow = halo(accent, 0.9, 0.55);
  flameGlow.position.y = -0.52;
  root.add(nozzle, flame, flameGlow);

  // Outil du métier.
  const tool = new THREE.Group();
  root.add(tool);

  if (role === 'plan') {
    const material = glow(COLORS.white, 0.95, {
      map: createBlueprintTexture(kit),
      side: THREE.DoubleSide,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.64), material);
    sheet.position.set(0, -0.3, 0.72);
    sheet.rotation.x = -0.62;
    const sheetGlow = halo(accent, 1.5, 0.22);
    sheetGlow.position.copy(sheet.position);
    tool.add(sheet, sheetGlow);
  } else {
    const height = role === 'build' ? 1.0 : 0.82;
    const ray = beam(accent, 0.07, role === 'build' ? 0.56 : 0.42, height);
    ray.position.y -= 0.42;
    tool.add(ray);

    if (role === 'check') {
      // Anneau de balayage, qui monte et descend dans le faisceau.
      const scan = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.012, 6, 28),
        glow(accent, 0.9),
      );
      scan.rotation.x = Math.PI / 2;
      scan.name = 'scan';
      tool.add(scan);
    }
  }

  return { root, role, eyes, hands, flame, flameGlow, tool };
}

// Petites animations propres à chaque robot.
export function animateRobot(robot, { time, seed, active, happy, still }) {
  const flicker = still ? 1 : 0.82 + Math.sin(time * 23 + seed) * 0.18;
  robot.flame.scale.set(1, flicker, 1);
  robot.flameGlow.material.opacity = 0.4 + 0.2 * flicker;

  // Clignement décalé d’un robot à l’autre, yeux plissés quand il est content.
  const blink = still ? 1 : (time + seed) % 4.2 < 0.12 ? 0.1 : 1;
  robot.eyes.forEach((eye) => {
    eye.scale.y = blink * (1 - 0.45 * happy);
  });

  if (!still) {
    robot.hands.forEach((hand, index) => {
      hand.position.y =
        -0.16 + Math.sin(time * 2.6 + seed + index * 1.7) * 0.04;
    });
  }

  // L’outil se replie quand le robot ne travaille pas.
  robot.tool.scale.setScalar(Math.max(0.001, active));
  robot.tool.visible = active > 0.02;

  const scan = robot.tool.getObjectByName('scan');
  if (scan) {
    const travel = still ? 0.5 : (Math.sin(time * 3.2) + 1) / 2;
    scan.position.y = -0.55 - travel * 0.62;
    scan.scale.setScalar(0.45 + travel * 0.95);
  }
}
