// world.js — the Caldera Isles: terrain heightfield, water, sky, clouds, runways.
// One job: build and expose the static world the plane flies through.
import * as THREE from 'three';

export const WORLD_SIZE = 9000; // metres, square
export const RUNWAYS = [
  { name: 'Ember Field', x: 0, z: 600, heading: 0, length: 700, width: 46 },
  { name: 'Gull Strip', x: -2100, z: -1500, heading: Math.PI / 3, length: 520, width: 40 },
  { name: 'Caldera Rim', x: 2300, z: -2200, heading: -Math.PI / 5, length: 560, width: 42 },
];

// Smooth island heightfield: a few gaussian volcanoes over a noise swell, flattened
// near each runway so strips sit on level ground. Deterministic — same isles every load.
export function terrainHeight(x, z) {
  const peaks = [
    [0, -2600, 620, 1500], [-2400, 400, 430, 1200], [2600, 900, 380, 1100],
    [-900, 2600, 300, 900], [1500, -600, 240, 800], [-3200, -2600, 350, 1000],
    [3300, 2800, 300, 950], [400, 1500, 150, 700],
  ];
  let h = -26; // seabed
  for (const [px, pz, ph, pr] of peaks) {
    const d2 = ((x - px) ** 2 + (z - pz) ** 2) / (pr * pr);
    h += ph * Math.exp(-d2 * 2.2);
  }
  h += 14 * Math.sin(x * 0.0016) * Math.cos(z * 0.0013) + 6 * Math.sin(x * 0.006 + z * 0.004);
  for (const r of RUNWAYS) {
    const d = Math.hypot(x - r.x, z - r.z);
    const t = THREE.MathUtils.smoothstep(1 - d / 760, 0, 1);
    h = THREE.MathUtils.lerp(h, 14, t);
  }
  return h;
}

function buildTerrain() {
  const seg = 150;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color(0xd9c28a), grass = new THREE.Color(0x4d9a4f);
  const rock = new THREE.Color(0x7a6a5c), snow = new THREE.Color(0xf4f8ff), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = terrainHeight(x, z);
    pos.setY(i, h);
    if (h < 3) c.copy(sand); else if (h < 130) c.copy(grass).lerp(rock, h / 260);
    else if (h < 330) c.copy(rock); else c.copy(snow);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true;
  return mesh;
}

function buildWater() {
  const geo = new THREE.PlaneGeometry(WORLD_SIZE * 1.6, WORLD_SIZE * 1.6);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshPhongMaterial({ color: 0x2a86b8, shininess: 160, specular: 0x99ddff, transparent: true, opacity: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0;
  return mesh;
}

function buildRunway(r) {
  const g = new THREE.Group();
  const y = terrainHeight(r.x, r.z) + 0.4;
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(r.width, 0.8, r.length),
    new THREE.MeshLambertMaterial({ color: 0x3c4148 }),
  );
  strip.position.y = 0.4; strip.receiveShadow = true; g.add(strip);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf5f2e4 });
  for (let d = -r.length / 2 + 30; d < r.length / 2 - 20; d += 46) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 22), dashMat);
    dash.position.set(0, 0.9, d); g.add(dash);
  }
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffb05c });
  for (const sx of [-r.width / 2 + 1.5, r.width / 2 - 1.5]) {
    for (let d = -r.length / 2 + 12; d < r.length / 2; d += 42) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), edgeMat);
      lamp.position.set(sx, 1.4, d); g.add(lamp);
    }
  }
  g.position.set(r.x, y, r.z);
  g.rotation.y = r.heading;
  return g;
}

function buildClouds() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xf4faff, transparent: true, opacity: 0.88, fog: true });
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 46; i++) {
    const puff = new THREE.Group();
    const n = 3 + Math.floor(rand() * 4);
    for (let j = 0; j < n; j++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(26 + rand() * 38, 10, 8), mat);
      s.position.set(j * 34 - n * 16, rand() * 10, rand() * 26 - 13);
      s.scale.y = 0.62; puff.add(s);
    }
    puff.position.set(rand() * 8000 - 4000, 420 + rand() * 320, rand() * 8000 - 4000);
    g.add(puff);
  }
  return g;
}

function buildTrees() {
  const geo = new THREE.ConeGeometry(5, 15, 6);
  const mat = new THREE.MeshLambertMaterial({ color: 0x2e6b34 });
  const inst = new THREE.InstancedMesh(geo, mat, 700);
  const m = new THREE.Matrix4(); let placed = 0, seed = 13;
  const rand = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  while (placed < 700) {
    const x = rand() * 8400 - 4200, z = rand() * 8400 - 4200, h = terrainHeight(x, z);
    if (h < 6 || h > 240) continue;
    m.makeTranslation(x, h + 7, z);
    inst.setMatrixAt(placed++, m);
  }
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x87c5e8);
  scene.fog = new THREE.Fog(0xa8d4ee, 1400, 7800);
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.6);
  sun.position.set(2600, 3400, 1400);
  sun.castShadow = true;
  sun.shadow.camera.left = -900; sun.shadow.camera.right = 900;
  sun.shadow.camera.top = 900; sun.shadow.camera.bottom = -900;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x3d6b4a, 0.9));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(160, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false }));
  sunBall.position.set(5200, 6800, 2800); scene.add(sunBall);
  scene.add(buildTerrain());
  scene.add(buildWater());
  for (const r of RUNWAYS) scene.add(buildRunway(r));
  scene.add(buildClouds());
  scene.add(buildTrees());
  return { sun };
}
