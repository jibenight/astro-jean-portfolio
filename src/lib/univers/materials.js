// Matières et couleurs de la version immersive : rendu « dessin animé »
// (aplats en paliers, liseré de lumière sur les bords) et halos lumineux.

import * as THREE from 'three';

export const COLORS = {
  skin: 0xedbf96,
  skinShade: 0xd99f78,
  blush: 0xff8f8f,
  lip: 0xb8614c,
  sweater: 0x1a2233,
  trousers: 0x40516d,
  shoe: 0xf8fafc,
  ink: 0x0b1524,
  white: 0xffffff,
  ice: 0xf1f9ff,
  brand: 0x1da5fe,
  brandLight: 0x77c8ff,
  brandDark: 0x0d8ae8,
  brandDeep: 0x075f9f,
  night: 0x0b2f55,
  plan: 0x35b5ff,
  build: 0xffb020,
  check: 0x34d399,
  leaf: 0x5eead4,
  leafDark: 0x2cc5b0,
  frost: 0xa9e4ff,
  trunk: 0x8a5a3c,
  warm: 0xffe2a0,
  fog: 0x6ab8f7,
};

export const clamp01 = (value) => Math.min(1, Math.max(0, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);

// Dépasse légèrement puis revient : le rebond « cartoon ».
export const backOut = (t) => {
  const c = 1.70158;
  const x = t - 1;
  return 1 + (c + 1) * x * x * x + c * x * x;
};

// Rebonds successifs, pour une dalle qui tombe en place.
export const bounceOut = (t) => {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function createGlowTexture() {
  const canvas = createCanvas(64, 64);
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.55)');
  gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.14)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dégradé vertical opaque → transparent, pour les faisceaux des robots.
function createBeamTexture() {
  const canvas = createCanvas(4, 64);
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, 64);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createKit() {
  const steps = new Uint8Array([96, 168, 232, 255]);
  const gradientMap = new THREE.DataTexture(steps, 4, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;

  const rimColor = new THREE.Color(0xcdeaff);
  const glowTexture = createGlowTexture();
  const beamTexture = createBeamTexture();

  // Aplat en paliers, avec un liseré clair sur les bords tournés vers le
  // ciel : c’est ce qui détache les volumes du fond.
  const toon = (color, { rim = 0.3, outline = true, ...options } = {}) => {
    const material = new THREE.MeshToonMaterial({
      color,
      gradientMap,
      ...options,
    });

    if (rim > 0) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uRimColor = { value: rimColor };
        shader.uniforms.uRimStrength = { value: rim };
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform vec3 uRimColor;\nuniform float uRimStrength;',
          )
          .replace(
            '#include <opaque_fragment>',
            [
              'float rimTerm = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);',
              'outgoingLight += uRimColor * smoothstep(0.62, 0.8, rimTerm) * uRimStrength;',
              '#include <opaque_fragment>',
            ].join('\n'),
          );
      };
      material.customProgramCacheKey = () => 'univers-toon-rim';
    }

    if (!outline) material.userData.outlineParameters = { visible: false };
    return material;
  };

  // Matière lumineuse, sans ombre ni contour.
  const glow = (color, opacity = 1, options = {}) => {
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity >= 1,
      ...options,
    });
    material.userData.outlineParameters = { visible: false };
    return material;
  };

  // Halo doux, toujours face à la caméra.
  const halo = (color, size, opacity = 0.6) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.scale.setScalar(size);
    return sprite;
  };

  // Faisceau conique qui descend d’un robot vers une dalle.
  const beam = (color, topRadius, bottomRadius, height) => {
    const material = new THREE.MeshBasicMaterial({
      color,
      map: beamTexture,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    material.userData.outlineParameters = { visible: false };
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(topRadius, bottomRadius, height, 24, 1, true),
      material,
    );
    cone.position.y = -height / 2;
    return cone;
  };

  const mesh = (geometry, material, { cast = true, receive = false } = {}) => {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = cast;
    object.receiveShadow = receive;
    return object;
  };

  return { toon, glow, halo, beam, mesh, glowTexture, createCanvas };
}
