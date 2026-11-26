// hud.js — DOM instrument panel: altitude, speed, heading, vertical speed,
// fuel/hull/throttle bars, mission readout, banners and warnings. One job: display.
import { headingDeg } from './flight.js';
import { missionLabel, formatTime } from './missions.js';

const $ = (id) => document.getElementById(id);
let bannerTimer = 0;

export function showHud() { $('hud').classList.remove('hidden'); }
export function hideHud() { $('hud').classList.add('hidden'); }

export function banner(text) {
  const b = $('banner');
  b.textContent = text; b.style.opacity = 1;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { b.style.opacity = 0; }, 1600);
}

export function updateHud(s, m) {
  $('alt').textContent = Math.max(0, Math.round(s.pos.y));
  $('spd').textContent = Math.round(s.speed * 3.6);
  $('hdg').textContent = String(Math.round(headingDeg(s))).padStart(3, '0');
  $('vsi').textContent = s.vspeed.toFixed(1);
  $('fuel-fill').style.width = `${s.fuel}%`;
  $('hull-fill').style.width = `${s.hull}%`;
  $('thr-fill').style.width = `${s.throttle * 100}%`;
  const label = missionLabel(m);
  $('mission-name').textContent = label.name;
  $('mission-state').textContent = label.state;
  $('mission-time').textContent = formatTime(m.time);
  $('score').textContent = m.score;
  const warn = $('warn');
  let w = '';
  if (s.stalled) w = 'STALL — NOSE DOWN, ADD POWER';
  else if (s.fuel < 18 && !s.onGround) w = 'LOW FUEL — LAND ON A STRIP';
  else if (!s.onGround && s.pos.y < 60 && s.vspeed < -4) w = 'SINK RATE — PULL UP';
  warn.textContent = w;
  warn.style.opacity = w ? 1 : 0;
}
