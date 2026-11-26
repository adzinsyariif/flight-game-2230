// audio.js — synthesized engine hum, ring chime and crash thud via WebAudio.
// One job: sound, no audio files. Starts on first user gesture (browser rule).
let ctx = null, engineOsc = null, engineGain = null;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function engineSound(throttle, speed) {
  if (!ctx || !engineOsc) return;
  engineOsc.frequency.value = 55 + throttle * 95 + speed * 0.4;
  engineGain.gain.value = 0.015 + throttle * 0.05;
}

export function chime() {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = 880;
  g.gain.setValueAtTime(0.12, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + 0.5);
}

export function thud() {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(90, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.4);
  g.gain.setValueAtTime(0.25, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + 0.5);
}
