# Emberwing Sky Trials

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/adzinsyariif/flight-game-2230/rank.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/adzinsyariif/flight-game-2230/reward.svg)](https://make.fun/c/best-flight-game-20261126-0057)

A complete, original 3D flight game that runs offline in a desktop browser from its own files (Three.js vendored locally, no network). You fly the Emberwing K-7 prop plane over the Caldera Isles — a volcanic archipelago with three lit airstrips, pine forests, snow-capped peaks and open sea.

## Missions

- **Ring Trial** — thread 8 ember rings in order against the clock; each ring pays 250, finishing fast pays a time bonus.
- **Island Hopper** — touch down and stop on all 3 strips (Ember Field, Gull Strip, Caldera Rim).
- **Free Flight** — no clock, just sky; score grows with time and altitude.

Fuel burns with throttle, stalls bite below ~60 km/h, and hard arrivals on terrain or water end the sortie. Land gently on a strip to refuel and repair.

## Controls

- **W / S** pitch · **A / D** roll · **Q / E** rudder · **Mouse** steers too
- **Shift / Ctrl** throttle up/down · **C** chase/cockpit camera · **P** pause · **R** restart
- Takeoff: hold Shift, roll down the runway, rotate at 90 km/h.

## Run it

Serve `game/` with any static server (e.g. `node serve.ts`, then open http://localhost:8080). The make.fun hand-in program is `main.ts`: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes `game/`, `screenshots/` and `dossier.json` to the output directory.

## Build log

- v1: terrain/water/sky world, primitive-built K-7, arcade flight model with stall + fuel, 3 missions, DOM HUD with ALT/SPD/HDG/V-S, synthesized engine audio.
- v2 (screenshot playtest): fixed split three.js build (vendored single-file r160 min build), unlit round clouds, lighter sea, bigger rings with beacon beams, tail cone, lighter menu backdrop.
- v3 (screenshot playtest): shrunk contrail points, re-aimed the staged flight shot at ring 2, cockpit camera hides the canopy glass so the nose and prop stay in frame.
