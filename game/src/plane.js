// plane.js — the Emberwing K-7, built from primitives: fuselage, wings, tail,
// spinning prop, lit nav lights and a contrail. One job: the aircraft mesh + its parts.
import * as THREE from 'three';

export function buildPlane() {
  const g = new THREE.Group();
  const hull = new THREE.MeshStandardMaterial({ color: 0xe8552a, roughness: 0.45, metalness: 0.25 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf5f2e4, roughness: 0.5, metalness: 0.15 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.6, metalness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.75 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.45, 7.6, 12), hull);
  body.rotation.x = Math.PI / 2; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.6, 12), trim);
  nose.rotation.x = Math.PI / 2; nose.position.z = -4.5; g.add(nose);
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 12), hull);
  tailCone.rotation.x = -Math.PI / 2; tailCone.position.z = 4.4; g.add(tailCone);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 10), glass);
  canopy.scale.set(0.92, 0.66, 1.35); canopy.position.set(0, 0.6, -1.1); g.add(canopy);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.16, 1.7), hull);
  wing.position.set(0, -0.1, 0.3); wing.castShadow = true; g.add(wing);
  const wingTipL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 1.4), trim);
  wingTipL.position.set(-5.7, 0.25, 0.3); g.add(wingTipL);
  const wingTipR = wingTipL.clone(); wingTipR.position.x = 5.7; g.add(wingTipR);

  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.13, 1.1), trim);
  tailWing.position.set(0, 0.35, 3.7); g.add(tailWing);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.7, 1.3), hull);
  fin.position.set(0, 0.95, 3.7); g.add(fin);

  const prop = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 0.08), dark);
  const blade2 = blade.clone(); blade2.rotation.z = Math.PI / 2;
  prop.add(blade, blade2);
  prop.position.z = -5.35; g.add(prop);

  const gearMat = dark;
  for (const [gx, gz] of [[-1.5, 0.4], [1.5, 0.4], [0, 3.4]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6), gearMat);
    leg.position.set(gx, -1.0, gz); g.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 10), gearMat);
    wheel.rotation.z = Math.PI / 2; wheel.position.set(gx, -1.55, gz); g.add(wheel);
  }

  const lightL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
  lightL.position.set(-5.75, 0.1, 0.3); g.add(lightL);
  const lightR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0x2fd48a }));
  lightR.position.set(5.75, 0.1, 0.3); g.add(lightR);

  return { group: g, prop, lightL, lightR, canopy };
}

// Contrail: a fading ribbon of points shed from the wingtips at speed.
export function buildContrail() {
  const N = 260;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.85, transparent: true, opacity: 0.32, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  let head = 0;
  return {
    points,
    shed(p) {
      pos[head * 3] = p.x; pos[head * 3 + 1] = p.y; pos[head * 3 + 2] = p.z;
      head = (head + 1) % N;
      geo.attributes.position.needsUpdate = true;
    },
  };
}
