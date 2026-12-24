// Le décor : ciel, îlots flottants, végétation, objets et dalles du chemin.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { COLORS } from './materials.js';

// Bruit déterministe : le même décor à chaque visite.
export function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

// ---------- Ciel
export function createSky(kit) {
  const group = new THREE.Group();

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x0a2a5c) },
        uMid: { value: new THREE.Color(0x2484e2) },
        uHorizon: { value: new THREE.Color(0xa5dcff) },
        uLow: { value: new THREE.Color(0x1763bd) },
        uMoon: { value: new THREE.Vector3(-0.8, 0.075, -0.55).normalize() },
      },
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uLow;
        uniform vec3 uMoon;
        varying vec3 vDirection;
        void main() {
          vec3 direction = normalize(vDirection);
          float height = direction.y;
          vec3 color = mix(uHorizon, uMid, smoothstep(0.0, 0.3, height));
          color = mix(color, uTop, smoothstep(0.25, 0.85, height));
          vec3 below = mix(uHorizon, uMid, smoothstep(0.0, -0.16, height));
          below = mix(below, uLow, smoothstep(-0.12, -0.6, height));
          color = mix(color, below, step(height, 0.0));

          // Lune stylisée et son halo.
          float facing = max(dot(direction, uMoon), 0.0);
          color += vec3(0.6, 0.82, 1.0) * pow(facing, 40.0) * 0.35;
          float disc = smoothstep(0.9981, 0.9985, facing);
          color = mix(color, vec3(0.95, 0.985, 1.0), disc * 0.85);

          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  dome.material.userData.outlineParameters = { visible: false };
  dome.renderOrder = -2;
  group.add(dome);

  // Étoiles, seulement dans le haut du ciel.
  const random = createRandom(7);
  const count = 260;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(0.28 + random() * 0.72);
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * 170;
    positions[i * 3 + 1] = Math.cos(phi) * 170;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * 170;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const stars = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 2.4,
      sizeAttenuation: false,
      map: kit.glowTexture,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      fog: false,
    }),
  );
  stars.renderOrder = -1;
  group.add(stars);

  return { group, stars };
}

// ---------- Îlot flottant
export function createIsland(kit, radius, { depth = 1.25, seed = 1 } = {}) {
  const { toon, mesh } = kit;
  const root = new THREE.Group();

  // Plateau aux bords arrondis.
  const profile = [
    [0, -0.38],
    [radius * 0.93, -0.38],
    [radius * 0.985, -0.3],
    [radius, -0.14],
    [radius * 0.975, -0.04],
    [radius * 0.9, 0],
    [0, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const top = mesh(new THREE.LatheGeometry(profile, 48), toon(COLORS.ice), {
    cast: false,
    receive: true,
  });
  root.add(top);

  // Place dessinée sur le plateau : un disque et un anneau.
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.5, 40),
    kit.glow(COLORS.frost, 0.45),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.006;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.66, radius * 0.7, 56),
    kit.glow(COLORS.brandLight, 0.6),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.006;
  root.add(plaza, ring);

  // Liseré lumineux sous le plateau.
  const band = mesh(
    new THREE.TorusGeometry(radius * 0.94, 0.07, 10, 56),
    toon(COLORS.brand, { emissive: COLORS.brand, emissiveIntensity: 0.35 }),
    { cast: false },
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = -0.42;
  root.add(band);

  // Roche à facettes, sombre vers la pointe.
  const height = radius * depth;
  let rock = new THREE.ConeGeometry(radius * 0.92, height, 16, 5);
  rock.rotateX(Math.PI);
  const position = rock.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const angle = Math.atan2(z, x);
    const level = (y + height / 2) / height;
    const noise =
      Math.sin(angle * 3 + seed) * 0.5 +
      Math.sin(angle * 7 + seed * 2.3 + level * 5) * 0.3 +
      Math.sin(level * 11 + seed) * 0.2;
    const bulge = 1 + noise * 0.14 * (0.35 + level);
    position.setXYZ(
      i,
      x * bulge,
      y + Math.sin(angle * 5 + seed) * 0.08 * (1 - level),
      z * bulge,
    );
  }
  rock = rock.toNonIndexed();
  rock.computeVertexNormals();

  const high = new THREE.Color(COLORS.brandDark);
  const low = new THREE.Color(COLORS.night);
  const shade = new THREE.Color();
  const facets = rock.attributes.position;
  const colors = new Float32Array(facets.count * 3);
  for (let i = 0; i < facets.count; i += 1) {
    const level = (facets.getY(i) + height / 2) / height;
    shade.copy(low).lerp(high, Math.min(1, Math.max(0, level)));
    colors.set([shade.r, shade.g, shade.b], i * 3);
  }
  rock.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const stone = mesh(
    rock,
    toon(COLORS.white, { vertexColors: true, outline: false, rim: 0.18 }),
    { cast: false },
  );
  stone.position.y = -0.4 - height / 2;
  root.add(stone);

  return root;
}

// ---------- Végétation et objets
export function createTree(kit, scale = 1, tint = COLORS.leaf) {
  const { toon, mesh } = kit;
  const root = new THREE.Group();

  const trunk = mesh(
    new THREE.CylinderGeometry(0.07, 0.12, 0.8, 10),
    toon(COLORS.trunk),
  );
  trunk.position.y = 0.4;
  root.add(trunk);

  const light = toon(tint);
  const dark = toon(tint === COLORS.leaf ? COLORS.leafDark : COLORS.brandLight);
  for (const [x, y, z, r, material] of [
    [0, 1.12, 0, 0.5, light],
    [0.34, 0.9, 0.1, 0.34, dark],
    [-0.32, 0.94, -0.08, 0.36, dark],
    [0.05, 0.86, -0.3, 0.3, light],
  ]) {
    const puff = mesh(new THREE.IcosahedronGeometry(r, 2), material);
    puff.position.set(x, y, z);
    root.add(puff);
  }

  root.scale.setScalar(scale);
  return root;
}

export function createRock(kit, size, seed = 1) {
  const random = createRandom(seed);
  const rock = kit.mesh(
    new THREE.IcosahedronGeometry(size, 0),
    kit.toon(COLORS.frost, { outline: false, rim: 0.2 }),
    { receive: true },
  );
  rock.scale.set(1 + random() * 0.5, 0.6 + random() * 0.4, 1 + random() * 0.4);
  rock.rotation.set(random(), random() * 6, random());
  return rock;
}

export function createCrystal(kit, size = 0.3, color = COLORS.brandLight) {
  const root = new THREE.Group();
  const material = kit.toon(color, {
    emissive: color,
    emissiveIntensity: 0.55,
    rim: 0.6,
  });
  for (const [x, z, s, tilt] of [
    [0, 0, 1, 0],
    [size * 0.75, size * 0.2, 0.62, 0.32],
    [-size * 0.6, -size * 0.3, 0.5, -0.4],
  ]) {
    const shard = kit.mesh(new THREE.OctahedronGeometry(size * s, 0), material);
    shard.scale.y = 1.9;
    shard.position.set(x, size * s * 1.5, z);
    shard.rotation.set(tilt * 0.4, x * 3, tilt);
    root.add(shard);
  }
  const light = kit.halo(color, size * 5, 0.4);
  light.position.y = size * 1.4;
  root.add(light);
  return root;
}

export function createLamp(kit) {
  const root = new THREE.Group();
  const post = kit.mesh(
    new THREE.CylinderGeometry(0.035, 0.05, 1.3, 8),
    kit.toon(COLORS.ink, { rim: 0.4 }),
  );
  post.position.y = 0.65;
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 12),
    kit.glow(COLORS.warm),
  );
  globe.position.y = 1.4;
  const light = kit.halo(COLORS.warm, 1.5, 0.6);
  light.position.y = 1.4;
  root.add(post, globe, light);
  return root;
}

// Bureau de départ : là où commence la journée.
export function createDesk(kit) {
  const { toon, glow, halo, mesh } = kit;
  const root = new THREE.Group();

  const top = mesh(
    new RoundedBoxGeometry(1.5, 0.08, 0.75, 3, 0.03),
    toon(COLORS.trunk),
  );
  top.position.y = 0.72;
  root.add(top);
  for (const x of [-0.62, 0.62]) {
    const leg = mesh(
      new RoundedBoxGeometry(0.08, 0.72, 0.6, 2, 0.03),
      toon(COLORS.ink, { rim: 0.4 }),
    );
    leg.position.set(x, 0.36, 0);
    root.add(leg);
  }

  const base = mesh(
    new RoundedBoxGeometry(0.52, 0.03, 0.36, 2, 0.012),
    toon(0xcfd8e3),
  );
  base.position.set(0, 0.775, 0.05);
  const screen = mesh(
    new RoundedBoxGeometry(0.52, 0.36, 0.03, 2, 0.012),
    toon(0xcfd8e3),
  );
  screen.position.set(0, 0.95, -0.15);
  screen.rotation.x = -0.22;
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.3),
    glow(COLORS.brandLight),
  );
  display.position.set(0, 0.952, -0.132);
  display.rotation.x = -0.22;
  const light = halo(COLORS.brandLight, 1.1, 0.45);
  light.position.set(0, 0.98, -0.05);
  root.add(base, screen, display, light);

  const mug = mesh(
    new THREE.CylinderGeometry(0.055, 0.05, 0.11, 14),
    toon(COLORS.brand),
  );
  mug.position.set(0.5, 0.815, 0.12);
  root.add(mug);

  return root;
}

// Panneau de l’étape, sur deux pieds.
export function createBoard(kit) {
  const { toon, mesh } = kit;
  const root = new THREE.Group();
  for (const x of [-0.85, 0.85]) {
    const post = mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 2.1, 10),
      toon(COLORS.trunk),
    );
    post.position.set(x, 1.05, -0.02);
    root.add(post);
  }
  const frame = mesh(
    new RoundedBoxGeometry(2.6, 1.05, 0.12, 4, 0.12),
    toon(COLORS.white),
  );
  frame.position.y = 2.3;
  const panel = mesh(
    new RoundedBoxGeometry(2.38, 0.83, 0.14, 4, 0.09),
    toon(COLORS.brand, { emissive: COLORS.brand, emissiveIntensity: 0.25 }),
    { cast: false },
  );
  panel.position.y = 2.3;
  root.add(frame, panel);
  return { root, panel };
}

// Arche lumineuse : on entre dans une étape.
export function createArch(kit) {
  const root = new THREE.Group();
  const pillar = 1.3;
  const arch = kit.mesh(
    new THREE.TorusGeometry(1.25, 0.11, 12, 40, Math.PI),
    kit.toon(COLORS.white),
  );
  arch.position.y = pillar;
  const strip = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.045, 8, 40, Math.PI),
    kit.glow(COLORS.brandLight),
  );
  strip.position.set(0, pillar, 0.09);
  const light = kit.halo(COLORS.brand, 4.2, 0.12);
  light.position.y = pillar + 0.8;
  root.add(arch, strip, light);
  for (const x of [-1.25, 1.25]) {
    const post = kit.mesh(
      new THREE.CylinderGeometry(0.11, 0.11, pillar, 12),
      kit.toon(COLORS.white),
    );
    post.position.set(x, pillar / 2, 0);
    const foot = kit.mesh(
      new THREE.CylinderGeometry(0.19, 0.24, 0.2, 14),
      kit.toon(COLORS.brand),
    );
    foot.position.set(x, 0.1, 0);
    root.add(post, foot);
  }
  return root;
}

// Socle lumineux sous le repère d’une étape.
export function createPedestal(kit) {
  const root = new THREE.Group();
  const base = kit.mesh(
    new THREE.CylinderGeometry(0.95, 1.08, 0.22, 28),
    kit.toon(COLORS.white),
    { receive: true },
  );
  base.position.y = 0.11;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.04, 8, 36),
    kit.glow(COLORS.brandLight),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.235;
  const light = kit.halo(COLORS.brand, 3.2, 0.3);
  light.position.y = 0.6;
  root.add(base, ring, light);
  return root;
}

// Repères des étapes, lisibles de loin.
export function createLandmark(kit, key) {
  const { toon, mesh } = kit;
  const root = new THREE.Group();

  if (key === 'portfolio') {
    // Trois cadres : des projets.
    for (const [x, y, rotation, color] of [
      [-0.9, 1.0, 0.18, COLORS.brand],
      [0, 1.25, 0, COLORS.build],
      [0.9, 1.0, -0.18, COLORS.check],
    ]) {
      const frame = mesh(
        new RoundedBoxGeometry(0.85, 1.1, 0.1, 3, 0.07),
        toon(COLORS.white),
      );
      const picture = mesh(
        new RoundedBoxGeometry(0.66, 0.9, 0.12, 3, 0.05),
        toon(color),
        { cast: false },
      );
      frame.add(picture);
      frame.position.set(x, y, 0);
      frame.rotation.y = rotation;
      root.add(frame);
    }
  } else if (key === 'skills') {
    // Un engrenage : le savoir-faire.
    const gear = new THREE.Group();
    gear.add(
      mesh(new THREE.TorusGeometry(0.75, 0.2, 10, 28), toon(COLORS.brandLight)),
    );
    for (let i = 0; i < 8; i += 1) {
      const tooth = mesh(
        new RoundedBoxGeometry(0.3, 0.34, 0.36, 2, 0.05),
        toon(COLORS.brandLight),
      );
      const angle = (i / 8) * Math.PI * 2;
      tooth.position.set(Math.cos(angle) * 1.02, Math.sin(angle) * 1.02, 0);
      tooth.rotation.z = angle + Math.PI / 2;
      gear.add(tooth);
    }
    gear.position.y = 1.5;
    gear.name = 'gear';
    root.add(gear);
  } else {
    // Une enveloppe : le contact.
    const envelope = mesh(
      new RoundedBoxGeometry(1.7, 1.1, 0.16, 3, 0.08),
      toon(COLORS.white),
    );
    const flap = mesh(
      new THREE.ConeGeometry(0.86, 0.6, 3),
      toon(COLORS.brand),
      { cast: false },
    );
    flap.rotation.z = Math.PI;
    flap.scale.z = 0.12;
    flap.position.set(0, 0.26, 0.09);
    envelope.add(flap);
    envelope.position.y = 1.3;
    envelope.rotation.set(0.1, 0, -0.1);
    root.add(envelope);
  }

  return root;
}

export function createCloud(kit, scale) {
  const root = new THREE.Group();
  const material = kit.toon(COLORS.white, { outline: false, rim: 0 });
  for (const [x, y, z, r] of [
    [0, 0, 0, 1],
    [1.15, -0.12, 0.1, 0.78],
    [-1.1, -0.16, -0.1, 0.72],
    [0.4, 0.46, -0.2, 0.72],
    [-0.45, 0.3, 0.25, 0.62],
    [2.0, -0.3, 0, 0.5],
    [-1.9, -0.32, 0.1, 0.48],
  ]) {
    const puff = kit.mesh(new THREE.SphereGeometry(r, 18, 14), material, {
      cast: false,
    });
    puff.position.set(x, y, z);
    puff.scale.y = 0.7;
    root.add(puff);
  }
  root.scale.setScalar(scale);
  return root;
}

// Lucioles : des points lumineux qui flottent autour du chemin.
export function createFireflies(kit, count = 150, depth = 36) {
  const random = createRandom(23);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = -16 + random() * 34;
    positions[i * 3 + 1] = -2 + random() * (9 + depth * 0.05);
    positions[i * 3 + 2] = -depth + random() * (depth + 6);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xdff3ff,
      size: 0.2,
      map: kit.glowTexture,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}

// ---------- Dalles du chemin
export function createTiles(kit, curve, count, startU, endU) {
  const { toon, glow, halo, mesh } = kit;

  // Hexagone biseauté.
  const profile = [
    [0, -0.13],
    [0.5, -0.13],
    [0.62, -0.02],
    [0.62, 0.05],
    [0.55, 0.1],
    [0, 0.1],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  let solidGeometry = new THREE.LatheGeometry(profile, 6);
  solidGeometry = solidGeometry.toNonIndexed();
  solidGeometry.computeVertexNormals();

  const materials = [
    toon(COLORS.white, { outline: false, rim: 0.15 }),
    toon(COLORS.brand, { outline: false, rim: 0.3 }),
  ];
  const outlineGeometry = new THREE.EdgesGeometry(
    new THREE.CylinderGeometry(0.62, 0.62, 0.02, 6),
  );
  const fillGeometry = new THREE.CircleGeometry(0.6, 6);
  const underGeometry = new THREE.RingGeometry(0.3, 0.66, 6);
  const checkGeometry = new THREE.RingGeometry(0.17, 0.27, 24);

  const tiles = [];
  for (let i = 0; i < count; i += 1) {
    const u = startU + ((endU - startU) * i) / (count - 1);
    const position = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    const anchor = new THREE.Group();
    anchor.position.copy(position);
    anchor.position.y -= 0.1;
    anchor.rotation.y = Math.atan2(tangent.x, tangent.z) + Math.PI / 6;

    const solid = new THREE.Group();
    const slab = mesh(solidGeometry, materials[i % 2], {
      cast: false,
      receive: true,
    });
    // Lueur sous la dalle : elle flotte.
    const under = new THREE.Mesh(underGeometry, glow(COLORS.brandLight, 0.5));
    under.rotation.x = Math.PI / 2;
    under.position.y = -0.15;
    solid.add(slab, under);

    // Dalle « planifiée » : un contour en pointillés et un voile.
    const ghost = new THREE.Group();
    const lineMaterial = new THREE.LineDashedMaterial({
      color: COLORS.brandLight,
      dashSize: 0.14,
      gapSize: 0.09,
      transparent: true,
      opacity: 0,
    });
    const line = new THREE.LineSegments(outlineGeometry, lineMaterial);
    line.computeLineDistances();
    const fillMaterial = glow(COLORS.plan, 0, { side: THREE.DoubleSide });
    const fill = new THREE.Mesh(fillGeometry, fillMaterial);
    fill.rotation.x = -Math.PI / 2;
    ghost.add(line, fill);

    const check = new THREE.Mesh(checkGeometry, glow(COLORS.check, 0.95));
    check.rotation.x = -Math.PI / 2;
    check.position.y = 0.108;
    check.scale.setScalar(0);
    const flash = halo(COLORS.check, 1.5, 0);
    flash.position.y = 0.2;

    anchor.add(solid, ghost, check, flash);
    tiles.push({
      u,
      anchor,
      solid,
      ghost,
      lineMaterial,
      fillMaterial,
      check,
      flash,
    });
  }

  return tiles;
}
