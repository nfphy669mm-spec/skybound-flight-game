// Deterministic screenshot scenes behind ?shot=cover|start|play|landing&seed=N. Each scene builds a
// real sortie from the seed, flies the actual simulation forward with a simple autopilot (steer
// toward the next objective), then poses the plane for the frame — so every screenshot is a genuine
// render of gameplay, and the same seed always gives the same frame.
import { makeSortie, step, nextObjective, toast, terrainHeight } from './world.js';

function autopilot(s) {
  const obj = nextObjective(s), p = s.plane;
  const tx = obj ? obj.x : 0;
  const ty = Math.max(obj && obj.type !== 'cargo' ? obj.y : 185, terrainHeight(s, p.x, p.z + 260) + 95);
  return { bank: Math.max(-1, Math.min(1, (tx - p.x) / 130)),
           climb: Math.max(-1, Math.min(1, (ty - p.y) / 70)), boost: false, brake: false, drop: false, photo: false };
}
function fly(s, campaign, seconds) {
  for (let t = 0; t < seconds; t += 1 / 60) step(s, campaign, autopilot(s), 1 / 60);
}

export function makeShot(name, campaign, seed) {
  if (name === 'start') { // title over the dawn coast, plane already airborne behind the menu
    campaign.sortie = 0; const s = makeSortie(campaign, seed);
    fly(s, campaign, 9); s.plane.bank = 0.34; return { state: s, screen: 'title' };
  }
  if (name === 'play') { // golden-hour cargo run: crate under parachute, target circle ahead
    campaign.sortie = 2; campaign.score = 2450; campaign.upgrades = { engine: 1 };
    const s = makeSortie(campaign, seed); fly(s, campaign, 13);
    const obj = nextObjective(s);
    if (obj && obj.type === 'cargo') { // pose the drop: crate falling toward the painted target
      s.plane.x = obj.x - 185; s.plane.y = 218; s.plane.z = obj.z - 540; s.plane.bank = -0.52; s.plane.pitch = 0.10;
      s.crates.push({ x: obj.x - 42, y: 132, z: obj.z - 215, vx: 6, vy: -18, vz: 40, landed: false, target: obj, spin: 0 });
    }
    s.combo = 3; s.fuel = s.maxFuel * 0.72; s.hull = s.maxHull * 0.86;
    toast(s, 'Bullseye Postie', 'Land a crate near a target centre');
    return { state: s, screen: 'play' };
  }
  if (name === 'landing') { // night final approach: lit runway, PAPI lights, approach strobes
    campaign.sortie = 5; campaign.score = 11850; campaign.upgrades = { engine: 1, tank: 1, chute: 1 };
    const s = makeSortie(campaign, seed);
    s.def = { ...s.def, phase: 'night', name: 'Night Final' };
    s.objectives.forEach(o => { o.done = true; }); s.doneCount = s.objectives.length;
    Object.assign(s.plane, { x: 9, y: 72, z: s.runway.z - 360, speed: 63, bank: 0.10, pitch: -0.16, vy: -9, heading: 0.02 });
    s.fuel = s.maxFuel * 0.38; s.hull = s.maxHull * 0.9; s.time = 42.3;
    return { state: s, screen: 'play' };
  }
  // cover: sunrise finale, banking hard through a gold ring with the island and runway ahead
  campaign.sortie = 5; campaign.score = 9640; campaign.upgrades = { engine: 1, tank: 1 };
  const s = makeSortie(campaign, seed); fly(s, campaign, 6);
  const obj = nextObjective(s);
  if (obj) { obj.x = 34; obj.y = 192; obj.z = s.plane.z + 255;
    s.plane.x = -22; s.plane.y = 180; }
  s.hull = s.maxHull * 0.94;
  Object.assign(s.plane, { bank: 0.62, pitch: 0.16, speed: 104, heading: 0.34 });
  s.combo = 5; s.bestCombo = 5; s.fuel = s.maxFuel * 0.81; s.time = 27.6;
  toast(s, 'On a Roll', 'Chain a x5 ring combo');
  return { state: s, screen: 'play' };
}
