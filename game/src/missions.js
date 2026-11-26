// missions.js — the three sorties: Ring Trial (8 ember rings against the clock),
// Island Hopper (touch down on all 3 strips), Free Flight. One job: goals + scoring.
import * as THREE from 'three';
import { RUNWAYS, terrainHeight } from './world.js';

export const RING_COURSE = [
  [0, 120, -300], [-500, 170, -1100], [-1300, 230, -1700], [-2100, 190, -900],
  [-1600, 280, 300], [-600, 210, 1100], [600, 260, 1500], [1500, 180, 700],
];

export function buildRings(scene) {
  const rings = [];
  const geo = new THREE.TorusGeometry(30, 3, 10, 36);
  const beamGeo = new THREE.CylinderGeometry(2.5, 2.5, 700, 8, 1, true);
  for (let i = 0; i < RING_COURSE.length; i++) {
    const [x, y, z] = RING_COURSE[i];
    const mat = new THREE.MeshBasicMaterial({ color: 0xff8c2f });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.set(x, y, z);
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffc93f, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(x, y + 320, z);
    scene.add(beam);
    const next = RING_COURSE[(i + 1) % RING_COURSE.length];
    ring.lookAt(next[0], next[1], next[2]);
    scene.add(ring);
    rings.push(ring);
  }
  return rings;
}

export function newMission(kind) {
  return {
    kind, nextRing: 0, stripsDone: new Set(), time: 0, score: 0,
    finished: false, result: '',
  };
}

export function missionLabel(m) {
  if (m.kind === 'rings') return { name: 'RING TRIAL', state: `Ring ${Math.min(m.nextRing + 1, 8)} / 8` };
  if (m.kind === 'cargo') return { name: 'ISLAND HOPPER', state: `Strips ${m.stripsDone.size} / 3` };
  return { name: 'FREE FLIGHT', state: 'Explore the isles' };
}

// Returns event strings: 'ring', 'strip', 'finish'.
export function stepMission(m, s, rings, dt) {
  const events = [];
  if (m.finished) return events;
  m.time += dt;
  if (m.kind === 'rings') {
    rings.forEach((r, i) => {
      r.material.color.setHex(i === m.nextRing ? 0xffc93f : i < m.nextRing ? 0x2fd48a : 0xff8c2f);
      r.rotation.z += dt * (i === m.nextRing ? 0.6 : 0.08);
    });
    const target = rings[m.nextRing];
    if (target && s.pos.distanceTo(target.position) < 27) {
      m.nextRing++; m.score += 250; events.push('ring');
      if (m.nextRing >= rings.length) {
        m.finished = true;
        m.score += Math.max(0, Math.round(3000 - m.time * 12));
        m.result = `All 8 rings in ${formatTime(m.time)}`;
        events.push('finish');
      }
    }
  } else if (m.kind === 'cargo') {
    if (s.onGround && s.speed < 5) {
      for (const r of RUNWAYS) {
        if (Math.hypot(s.pos.x - r.x, s.pos.z - r.z) < r.length / 2 && !m.stripsDone.has(r.name)) {
          if (m.stripsDone.size > 0 || r.name !== 'Ember Field') {
            m.stripsDone.add(r.name); m.score += 400; events.push('strip');
          }
        }
      }
      if (m.stripsDone.size >= 3) {
        m.finished = true;
        m.score += Math.max(0, Math.round(2400 - m.time * 8));
        m.result = `All 3 strips in ${formatTime(m.time)}`;
        events.push('finish');
      }
    }
  } else {
    m.score = Math.floor(m.time * 10) + Math.floor(Math.max(0, s.pos.y) / 10);
  }
  return events;
}

export function formatTime(t) {
  const m = Math.floor(t / 60), sec = t - m * 60;
  return `${m}:${sec.toFixed(1).padStart(4, '0')}`;
}

export function nearestStripHint(s) {
  let best = null, bd = 1e9;
  for (const r of RUNWAYS) {
    const d = Math.hypot(s.pos.x - r.x, s.pos.z - r.z);
    if (d < bd) { bd = d; best = r; }
  }
  return { name: best.name, dist: Math.round(bd), ground: Math.round(terrainHeight(s.pos.x, s.pos.z)) };
}
