// main.js — Emberwing Sky Trials game loop: input, cameras (chase + cockpit),
// screens (start / pause / end), screenshot staging (?shot=play|rings|cockpit).
// One job: wire world, plane, flight, missions, HUD and audio together.
import * as THREE from 'three';
import { buildWorld, terrainHeight } from './world.js';
import { buildPlane, buildContrail } from './plane.js';
import { newFlightState, stepFlight } from './flight.js';
import { buildRings, newMission, stepMission, formatTime } from './missions.js';
import { showHud, hideHud, updateHud, banner } from './hud.js';
import { initAudio, engineSound, chime, thud } from './audio.js';

const canvas = document.getElementById('sky');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.5, 12000);
const { sun } = buildWorld(scene);
const rings = buildRings(scene);
const plane = buildPlane();
scene.add(plane.group);
const trail = buildContrail();
scene.add(trail.points);

let state = newFlightState();
let mission = newMission('rings');
let mode = 'menu'; // menu | fly | pause | end
let cameraMode = 'chase';
const keys = {};
const mouse = { x: 0, y: 0, active: false };
const clock = new THREE.Clock();
const camPos = new THREE.Vector3(0, 40, 960);
let endShown = false;

function resetFlight(kind) {
  state = newFlightState();
  mission = newMission(kind);
  endShown = false;
  plane.group.position.copy(state.pos);
  plane.group.quaternion.copy(state.quat);
}

function startMission(kind) {
  initAudio();
  resetFlight(kind);
  document.getElementById('screen-start').classList.add('hidden');
  document.getElementById('screen-end').classList.add('hidden');
  showHud();
  mode = 'fly';
  banner(kind === 'rings' ? 'RING TRIAL — GO!' : kind === 'cargo' ? 'ISLAND HOPPER — GO!' : 'FREE FLIGHT');
}

function endFlight(title, detail) {
  mode = 'end';
  document.getElementById('end-title').textContent = title;
  document.getElementById('end-detail').textContent = detail;
  document.getElementById('end-stats').innerHTML =
    `Score ${mission.score} &nbsp;·&nbsp; Time ${formatTime(mission.time)}<br>` +
    `Fuel ${Math.round(state.fuel)}% &nbsp;·&nbsp; Hull ${Math.round(state.hull)}%`;
  document.getElementById('screen-end').classList.remove('hidden');
  hideHud();
}

function readInput() {
  const input = { pitch: 0, roll: 0, yaw: 0, throttle: 0 };
  if (keys.KeyW || keys.ArrowUp) input.pitch += 1;
  if (keys.KeyS || keys.ArrowDown) input.pitch -= 1;
  if (keys.KeyA || keys.ArrowLeft) input.roll -= 1;
  if (keys.KeyD || keys.ArrowRight) input.roll += 1;
  if (keys.KeyQ) input.yaw += 1;
  if (keys.KeyE) input.yaw -= 1;
  if (keys.ShiftLeft || keys.ShiftRight) input.throttle += 1;
  if (keys.ControlLeft || keys.ControlRight) input.throttle -= 1;
  if (mouse.active) { input.roll += mouse.x * 0.9; input.pitch += -mouse.y * 0.7; }
  return input;
}

const _back = new THREE.Vector3(), _look = new THREE.Vector3();
function updateCamera(dt) {
  if (cameraMode === 'cockpit') {
    _look.set(0, 1.55, 1.6).applyQuaternion(state.quat).add(state.pos);
    camera.position.copy(_look);
    _back.set(0, 0.9, -12).applyQuaternion(state.quat).add(state.pos);
    camera.lookAt(_back);
    plane.group.visible = true; // nose, prop and wings stay in frame
    plane.canopy.visible = false; // camera sits where the glass is
  } else {
    plane.group.visible = true;
    plane.canopy.visible = true;
    _back.set(0, 4.2, 15).applyQuaternion(state.quat).add(state.pos);
    camPos.lerp(_back, 1 - Math.pow(0.0015, dt));
    camera.position.copy(camPos);
    _look.set(0, 1.2, -30).applyQuaternion(state.quat).add(state.pos);
    camera.lookAt(_look);
  }
  sun.position.set(state.pos.x + 2600, 3400, state.pos.z + 1400);
  sun.target.position.copy(state.pos);
  sun.target.updateMatrixWorld();
}

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (mode === 'fly') {
    const events = stepFlight(state, readInput(), dt) || [];
    const mEvents = stepMission(mission, state, rings, dt);
    if (mEvents.includes('ring')) { chime(); banner(`RING ${mission.nextRing} / 8`); }
    if (mEvents.includes('strip')) { chime(); banner(`STRIP ${mission.stripsDone.size} / 3`); }
    if (events.includes('crash')) { thud(); endFlight('CRASHED', 'The K-7 met the terrain harder than the terrain met it. Check your sink rate and flare over a strip.'); }
    else if (mEvents.includes('finish')) { endFlight('TRIAL COMPLETE', mission.result + ' — nicely flown, pilot.'); }
    else if (state.fuel <= 0 && state.speed < 2 && state.onGround && mission.kind !== 'free') {
      endFlight('OUT OF FUEL', 'You rolled to a stop with dry tanks. Land on a strip to refuel next time.');
    }
    plane.group.position.copy(state.pos);
    plane.group.quaternion.copy(state.quat);
    plane.prop.rotation.z += dt * (4 + state.throttle * 55);
    if (!state.onGround && state.speed > 30) trail.shed(state.pos);
    engineSound(state.throttle, state.speed);
    updateHud(state, mission);
  }
  if (mode === 'menu') { // slow orbit for the start screen backdrop
    const t = performance.now() * 0.00005;
    camera.position.set(Math.sin(t) * 260, 130, 880 + Math.cos(t) * 260);
    camera.lookAt(0, 60, 300);
    plane.group.position.copy(state.pos);
    plane.group.quaternion.copy(state.quat);
  } else if (mode === 'fly' || mode === 'pause' || mode === 'end') {
    updateCamera(dt);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyC' && mode === 'fly') cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase';
  if (e.code === 'KeyP' && mode === 'fly') { mode = 'pause'; document.getElementById('screen-pause').classList.remove('hidden'); }
  else if (e.code === 'KeyP' && mode === 'pause') { mode = 'fly'; document.getElementById('screen-pause').classList.add('hidden'); }
  if (e.code === 'KeyR' && (mode === 'fly' || mode === 'end')) startMission(mission.kind);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('mousemove', (e) => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = (e.clientY / innerHeight) * 2 - 1;
  mouse.active = Math.abs(mouse.x) > 0.12 || Math.abs(mouse.y) > 0.12;
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

document.querySelectorAll('.mission-btn').forEach((b) =>
  b.addEventListener('click', () => startMission(b.dataset.mission)));
document.getElementById('resume-btn').addEventListener('click', () => {
  mode = 'fly'; document.getElementById('screen-pause').classList.add('hidden');
});
document.getElementById('again-btn').addEventListener('click', () => startMission(mission.kind));
document.getElementById('menu-btn').addEventListener('click', () => {
  document.getElementById('screen-end').classList.add('hidden');
  document.getElementById('screen-start').classList.remove('hidden');
  resetFlight('rings'); mode = 'menu';
});

// Screenshot staging: ?shot=play puts the K-7 mid-flight over the isles with the
// next ring ahead; ?shot=cockpit frames the cockpit view; ?shot=start shows the menu.
resetFlight('rings');
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'play' || shot === 'cockpit' || shot === 'rings') {
  startMission('rings');
  state.pos.set(-260, 215, -420);
  state.quat.setFromEuler(new THREE.Euler(0.02, 0.34, 0.3, 'YXZ'));
  state.speed = 52; state.throttle = 0.78; state.fuel = 82; state.onGround = false;
  mission.nextRing = 1; mission.score = 250; mission.time = 34.5;
  camPos.set(-252, 223, -402);
  if (shot === 'cockpit') cameraMode = 'cockpit';
  plane.group.position.copy(state.pos);
  plane.group.quaternion.copy(state.quat);
  updateHud(state, mission);
}
window.__emberwing = () => ({
  pos: state.pos.toArray().map((v) => Math.round(v * 10) / 10),
  speed: Math.round(state.speed * 10) / 10, throttle: Math.round(state.throttle * 100) / 100,
  onGround: state.onGround, crashed: state.crashed, mode, mission: mission.kind,
});
tick();
