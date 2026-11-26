// flight.js — arcade flight model: throttle, pitch/roll/rudder with speed-scaled
// authority, stall, fuel burn, terrain collision and landing judgement.
// One job: move the aircraft state one step and report what happened.
import * as THREE from 'three';
import { terrainHeight, RUNWAYS } from './world.js';

export const START = { x: 0, z: 830, heading: 0 }; // on Ember Field's south end, facing down the strip (-Z)

export function newFlightState() {
  return {
    pos: new THREE.Vector3(START.x, terrainHeight(START.x, START.z) + 2.2, START.z),
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, START.heading, 0, 'YXZ')),
    speed: 0, throttle: 0, fuel: 100, hull: 100,
    onGround: true, crashed: false, landed: false, stalled: false, vspeed: 0,
  };
}

const _fwd = new THREE.Vector3(), _up = new THREE.Vector3(), _e = new THREE.Euler();
const _q = new THREE.Quaternion();

export function stepFlight(s, input, dt) {
  if (s.crashed) return;
  const events = [];
  // Throttle spools; fuel burns with throttle, harder at full power.
  s.throttle = THREE.MathUtils.clamp(s.throttle + input.throttle * dt * 0.8, 0, 1);
  if (s.fuel <= 0) s.throttle = 0;
  s.fuel = Math.max(0, s.fuel - s.throttle * dt * 0.55);

  const authority = THREE.MathUtils.clamp(s.speed / 46, 0, 1); // surfaces bite with airflow
  const pitchRate = input.pitch * 0.85 * authority;
  const rollRate = input.roll * 1.9 * authority;
  const yawRate = input.yaw * 0.5 * authority;

  _e.setFromQuaternion(s.quat, 'YXZ');
  const bank = _e.z;
  _q.setFromEuler(new THREE.Euler(pitchRate * dt, (yawRate - Math.sin(bank) * 0.55 * authority) * dt, rollRate * dt, 'YXZ'));
  s.quat.multiply(_q).normalize();
  if (!input.roll) { // gentle self-level when hands off the roll axis
    _e.setFromQuaternion(s.quat, 'YXZ');
    _e.z *= Math.pow(0.35, dt);
    s.quat.setFromEuler(_e);
  }

  _fwd.set(0, 0, -1).applyQuaternion(s.quat);
  _up.set(0, 1, 0).applyQuaternion(s.quat);
  const targetSpeed = s.throttle * 88; // m/s ~ 317 km/h flat out
  const climbDrag = _fwd.y * 26; // trading speed for height
  s.speed += ((targetSpeed - s.speed) * 0.65 - climbDrag) * dt;
  s.speed = THREE.MathUtils.clamp(s.speed, 0, 105);
  s.stalled = !s.onGround && s.speed < 17;
  if (s.stalled) { // nose drops, plane sinks until speed returns
    _q.setFromEuler(new THREE.Euler(-0.5 * dt, 0, 0, 'YXZ'));
    s.quat.multiply(_q).normalize();
    events.push('stall');
  }

  const prevY = s.pos.y;
  s.pos.addScaledVector(_fwd, s.speed * dt);
  if (s.stalled) s.pos.y -= 9 * dt;
  s.vspeed = dt > 0 ? (s.pos.y - prevY) / dt : 0;

  // Ground handling: runway = roll + land; terrain/water at speed or steep = crash.
  const groundY = Math.max(terrainHeight(s.pos.x, s.pos.z), 0);
  const clearance = 2.2;
  if (s.pos.y <= groundY + clearance) {
    const onStrip = RUNWAYS.some((r) => {
      const dx = s.pos.x - r.x, dz = s.pos.z - r.z;
      const along = -Math.sin(r.heading) * dx + Math.cos(r.heading) * dz;
      const across = Math.cos(r.heading) * dx + Math.sin(r.heading) * dz;
      return Math.abs(across) < r.width / 2 + 6 && Math.abs(along) < r.length / 2 + 10;
    });
    const gentle = s.vspeed > -8 && Math.abs(_up.y) > 0.68;
    if (onStrip && gentle) {
      s.pos.y = groundY + clearance;
      s.onGround = true; s.landed = true;
      _e.setFromQuaternion(s.quat, 'YXZ');
      _e.x = THREE.MathUtils.clamp(_e.x, -0.05, 0.42); // nose may rotate up for takeoff
      _e.z = 0; s.quat.setFromEuler(_e);
      s.speed = Math.max(0, s.speed - 14 * dt * (s.throttle < 0.15 ? 1 : 0.2));
      if (s.speed < 4) { s.fuel = Math.min(100, s.fuel + 9 * dt); s.hull = Math.min(100, s.hull + 6 * dt); }
      events.push('touchdown');
    } else if (s.speed < 14 && gentle) {
      s.pos.y = groundY + clearance; s.onGround = true; s.speed = Math.max(0, s.speed - 20 * dt); events.push('touchdown');
    } else {
      s.crashed = true; s.hull = 0; events.push('crash');
    }
  } else {
    s.onGround = false; s.landed = false;
  }
  if (s.pos.y > 1500) s.pos.y = 1500;
  return events;
}

export function headingDeg(s) {
  _fwd.set(0, 0, -1).applyQuaternion(s.quat);
  const deg = Math.atan2(_fwd.x, -_fwd.z) * 180 / Math.PI;
  return ((deg % 360) + 360) % 360;
}
