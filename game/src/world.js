// World simulation: procedural island terrain (Gaussian island peaks + ridges + noise, flattened
// for the runway), chase-plane flight model with bank/climb/stall, crosswind gusts, ring / cargo /
// photo objectives, fuel and hull, pickups, props (trees, houses, lighthouses, turbines, balloons),
// particles, crates under parachutes, and the runway-landing finale judged on speed/centre/descent.
import { SORTIES } from './config.js';
import { makeRng, clamp, hash2 } from './random.js';

export function makeCampaign() {
  return { sortie: 0, score: 0, upgrades: {}, achievements: new Set(), best: +(localStorage.getItem('skybound-best') || 0) };
}

export function makeSortie(campaign, seed = 1) {
  const def = SORTIES[campaign.sortie], rng = makeRng(seed * 7919 + campaign.sortie * 104729 + 13);
  const up = campaign.upgrades;
  const courseLen = 1400 + def.plan.length * 620 + (def.landing ? 1500 : 600);
  const islands = [];
  for (let z = 500, i = 0; z < courseLen + 1200; z += 1150 + rng() * 500, i++) {
    islands.push({ x: (i % 2 ? 1 : -1) * (160 + rng() * 300), z, r: 400 + rng() * 220, peak: 62 + rng() * 58, name: def.island });
  }
  islands.push({ x: -680, z: 900, r: 620, peak: 150 }, { x: 700, z: 2400, r: 660, peak: 165 },
               { x: -720, z: 4200, r: 680, peak: 158 }, { x: 690, z: 6000, r: 660, peak: 150 });
  const runway = def.landing ? { x: 0, z: courseLen - 900, len: 900, wid: 46 } : null;
  if (runway) islands.push({ x: 0, z: runway.z + 450, r: 620, peak: 46 });
  const objectives = def.plan.map((type, i) => {
    const z = 1300 + i * 620 + rng() * 120;
    const x = Math.sin(i * 1.35 + campaign.sortie) * 260 + (rng() - 0.5) * 120;
    const y = type === 'cargo' ? 0 : 168 + Math.sin(i * 0.9) * 42 + rng() * 34;
    return { type, x, y, z, done: false, missed: false, r: def.ringR };
  });
  const pickups = [];
  for (let i = 0; i < def.plan.length; i++)
    pickups.push({ kind: i % 3 === 2 ? 'wrench' : 'fuel', x: Math.sin(i * 2.1) * 300, y: 155 + rng() * 80, z: 1650 + i * 620, taken: false });
  const props = [];
  const world0 = { islands, runway };
  for (let z = 200; z < courseLen + 800; z += 55 + rng() * 70) {
    const x = (rng() - 0.5) * 1500, h = terrainHeight(world0, x, z);
    if (h > 6 && h < 95) props.push({ kind: rng() < 0.72 ? 'tree' : 'house', x, z, s: 0.8 + rng() * 0.9, rot: rng() * 6.28, hue: rng() });
    else if (h <= 2 && rng() < 0.10) props.push({ kind: 'boat', x, z, s: 1, rot: rng() * 6.28, hue: rng() });
  }
  islands.slice(0, 6).forEach((isl, i) => { if (i % 2 === 0)
    props.push({ kind: 'lighthouse', x: isl.x + isl.r * 0.45, z: isl.z + 120, s: 1, rot: 0, hue: rng() }); });
  for (let i = 0; i < 5; i++) props.push({ kind: 'turbine', x: (i % 2 ? 1 : -1) * (420 + rng() * 200), z: 1200 + i * 1300, s: 1, rot: rng() * 6.28, hue: 0 });
  const clouds = [], balloons = [], birds = [];
  for (let i = 0; i < 46; i++) clouds.push({ x: (rng() - 0.5) * 2400, y: 300 + rng() * 190, z: rng() * (courseLen + 1500), s: 42 + rng() * 78, dark: def.phase === 'storm' && rng() < 0.55 });
  for (let i = 0; i < 4; i++) balloons.push({ x: (rng() - 0.5) * 1100, y: 190 + rng() * 110, z: 900 + i * 1500 + rng() * 500, hue: rng() });
  for (let i = 0; i < 14; i++) birds.push({ x: (rng() - 0.5) * 900, y: 150 + rng() * 120, z: rng() * courseLen, ph: rng() * 6.28 });
  const maxFuel = 100 * (up.tank ? 1.45 : 1), maxHull = 100 + (up.hull ? 40 : 0);
  return {
    def, sortieIdx: campaign.sortie, islands, runway, objectives, pickups, props, clouds, balloons, birds,
    courseLen, time: 0, windPhase: rng() * 6.28, gust: 0, windX: 0,
    plane: { x: 0, y: 185, z: 0, vx: 0, vy: 0, speed: 82, bank: 0, pitch: 0, heading: 0 },
    fuel: maxFuel, maxFuel, hull: maxHull, maxHull, combo: 0, bestCombo: 0, crates: [], particles: [],
    floaters: [], toasts: [], shake: 0, flash: 0, doneCount: 0, landed: null, over: null, warnT: 0,
    stats: { rings: 0, cargo: 0, photos: 0 }, cargoReady: 0,
  };
}

export function terrainHeight(world, x, z) {
  let h = -14;
  for (const isl of world.islands) {
    const dx = x - isl.x, dz = (z - isl.z) * 0.82, d2 = (dx * dx + dz * dz) / (isl.r * isl.r);
    if (d2 < 4) h += isl.peak * Math.exp(-d2 * 1.6);
  }
  if (h > 2) h += Math.sin(x * 0.021 + z * 0.013) * 5 + Math.sin(x * 0.007 - z * 0.019) * 7;
  const rw = world.runway;
  if (rw && Math.abs(x - rw.x) < 190 && z > rw.z - 560 && z < rw.z + rw.len + 160) {
    const t = clamp(1 - Math.max(0, Math.abs(x - rw.x) - 70) / 120, 0, 1);
    h = h * (1 - t) + 10 * t;
  }
  return h;
}

export const nextObjective = s => s.objectives.find(o => !o.done && !o.missed) || null;
export const altitudeFt = s => Math.max(0, Math.round((s.plane.y - Math.max(0, terrainHeight(s, s.plane.x, s.plane.z))) * 6));
export const speedKt = s => Math.round(s.plane.speed * 1.65);
export const headingDeg = s => Math.round(((s.plane.heading * 57.3) % 360 + 360) % 360);

function burst(s, x, y, z, color, n = 22, spread = 26) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (0.3 + Math.random()) * spread;
    s.particles.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 8, vz: (Math.random() - 0.5) * 20, life: 0.9, color, size: 2 + Math.random() * 3 }); }
}
function floater(s, x, y, z, text, color = '#ffe27a') { s.floaters.push({ x, y, z, text, color, life: 1.6 }); }
export function toast(s, title, desc) { s.toasts.push({ title, desc, life: 3.6 }); }

function award(campaign, s, id, events) {
  if (campaign.achievements.has(id)) return; campaign.achievements.add(id); events.push({ type: 'achievement', id });
}

// Advance the simulation. `input` = {bank, climb, boost, brake, drop, photo}. Returns event list
// for sound / toasts: ring, miss, cargo-hit, cargo-miss, photo, pickup, crash, warn, landed, over...
export function step(s, campaign, input, dt) {
  const events = [], p = s.plane, up = campaign.upgrades;
  s.time += dt; s.cargoReady = Math.max(0, s.cargoReady - dt);
  s.flash = Math.max(0, s.flash - dt * 2.2); s.shake = Math.max(0, s.shake - dt * 2.4);
  // crosswind: steady push plus slow gusts, strongest in the storm sortie
  s.gust = Math.sin(s.time * 0.55 + s.windPhase) * 0.6 + Math.sin(s.time * 1.7 + s.windPhase * 2) * 0.4;
  s.windX = s.def.wind * (0.55 + 0.75 * s.gust) * (s.sortieIdx % 2 ? -1 : 1);
  const maxSpeed = 128 * (up.engine ? 1.18 : 1), minSpeed = 45;
  const target = input.boost ? maxSpeed : input.brake ? minSpeed : 84 * (up.engine ? 1.1 : 1);
  p.speed += clamp(target - p.speed, -34 * dt, 22 * dt) - input.climb * 7 * dt;
  p.speed = clamp(p.speed, 30, maxSpeed + 12);
  const stall = p.speed < 43;
  p.bank += (input.bank * 1.05 - p.bank) * Math.min(1, dt * 4.2);
  p.pitch += (input.climb * 0.62 - p.pitch) * Math.min(1, dt * 3.6);
  p.vx = Math.sin(p.bank) * p.speed * 0.62 + s.windX;
  p.vy = p.pitch * p.speed * 0.52 - (stall ? 26 : 0) + (s.def.phase === 'storm' ? Math.sin(s.time * 3.1) * 7 : 0);
  const prevZ = p.z;
  p.x = clamp(p.x + p.vx * dt, -780, 780);
  p.y = clamp(p.y + p.vy * dt, 8, 430);
  p.z += p.speed * dt;
  p.heading = Math.atan2(p.vx, p.speed);
  s.fuel -= dt * (input.boost ? 1.9 : 1.02);
  if (s.fuel <= 0) { s.fuel = 0; p.speed = Math.max(34, p.speed - 14 * dt); }
  // contrail / spray particles
  if (Math.random() < 0.75) s.particles.push({ x: p.x - Math.sin(p.bank) * 14, y: p.y - 3, z: p.z - 6,
    vx: -p.vx * 0.1, vy: -3, vz: -14, life: 0.8, color: 'rgba(255,255,255,0.75)', size: 2.4 });
  // terrain collision
  const ground = terrainHeight(s, p.x, p.z);
  const onRunway = s.runway && Math.abs(p.x - s.runway.x) < s.runway.wid / 2 + 8 && p.z > s.runway.z && p.z < s.runway.z + s.runway.len;
  if (p.y < ground + 7) {
    if (onRunway && !nextObjective(s)) { // touchdown judged on speed, centring and descent
      const gentle = p.vy > -16, slow = p.speed < 74, centred = Math.abs(p.x - s.runway.x) < 20;
      const grade = gentle && slow && centred ? 'greased' : (p.vy > -30 && p.speed < 92 ? 'firm' : 'crash');
      s.landed = grade;
      if (grade === 'crash') { s.hull -= 55; s.shake = 1; events.push({ type: 'crash' }); }
      else { const pts = grade === 'greased' ? 1500 : 700; campaign.score += pts;
        floater(s, p.x, p.y + 30, p.z + 60, (grade === 'greased' ? 'GREASED IT! +' : 'TOUCHDOWN +') + pts, '#8dff9a');
        if (grade === 'greased') award(campaign, s, 'greased', events); events.push({ type: 'landed', grade }); }
      s.over = s.hull <= 0 ? 'wrecked' : 'complete';
    } else {
      p.y = ground + 9; p.vy = Math.abs(p.vy) * 0.4 + 14; s.hull -= 16; s.shake = 0.9; s.flash = 0.7; s.combo = 0;
      burst(s, p.x, p.y, p.z, '#ffb35c', 26, 34); events.push({ type: 'crash' });
      floater(s, p.x, p.y + 26, p.z + 40, 'TERRAIN STRIKE −16 HULL', '#ff8a7a');
    }
  }
  // objectives
  const obj = nextObjective(s);
  if (obj) {
    if (obj.type === 'ring' && prevZ < obj.z && p.z >= obj.z) {
      const d = Math.hypot(p.x - obj.x, p.y - obj.y), rr = obj.r * (up.rings ? 1.3 : 1);
      if (d < rr) { obj.done = true; s.doneCount++; s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo); s.stats.rings++;
        const pts = 200 + s.combo * 50 + (d < rr * 0.35 ? 100 : 0); campaign.score += pts;
        burst(s, obj.x, obj.y, obj.z, '#ffd94d', 30, 32); floater(s, obj.x, obj.y + obj.r + 12, obj.z, `+${pts}${d < rr * 0.35 ? ' CENTRE!' : ''}`);
        events.push({ type: 'ring', combo: s.combo });
        award(campaign, s, 'first-ring', events); if (s.combo >= 5) award(campaign, s, 'combo5', events);
      } else { obj.missed = true; s.combo = 0; floater(s, obj.x, obj.y + obj.r + 12, obj.z, 'RING MISSED', '#ff9a8a'); events.push({ type: 'miss' }); }
    }
    if (obj.type !== 'ring' && p.z > obj.z + 260 && !s.crates.some(c => !c.landed)) {
      obj.missed = true; s.combo = 0; floater(s, obj.x, 90, obj.z, 'TARGET MISSED', '#ff9a8a'); events.push({ type: 'miss' });
    }
    if (input.drop && obj.type === 'cargo' && s.cargoReady <= 0) {
      s.cargoReady = 1.2;
      s.crates.push({ x: p.x, y: p.y - 6, z: p.z + 4, vx: p.vx * 0.85, vy: 0, vz: p.speed * 0.82, landed: false, target: obj, spin: 0 });
      events.push({ type: 'drop' });
    }
    if (input.photo && obj.type === 'photo') {
      const range = up.lens ? 640 : 340, dz = obj.z - p.z;
      if (dz > 30 && dz < range && Math.abs(p.x - obj.x) < 150) {
        obj.done = true; s.doneCount++; s.stats.photos++; s.flash = 0.9;
        const pts = dz < 200 ? 450 : 300; campaign.score += pts;
        floater(s, obj.x, obj.y + 46, obj.z, `📷 +${pts}`, '#aee6ff'); events.push({ type: 'photo' });
        award(campaign, s, 'shutter', events);
      } else events.push({ type: 'photo-fail' });
    }
  }
  // crates fall (slower with parachute upgrade), judged against their target circle
  for (const c of s.crates) {
    if (c.landed) continue;
    c.vy -= (up.chute ? 26 : 52) * dt; c.vx *= (1 - dt * (up.chute ? 0.9 : 0.25)); c.vz *= (1 - dt * (up.chute ? 1.1 : 0.3));
    c.x += (c.vx + s.windX * 0.5) * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.spin += dt * 2;
    const g = Math.max(0, terrainHeight(s, c.x, c.z));
    if (c.y <= g + 3) { c.landed = true; c.y = g + 3;
      const d = Math.hypot(c.x - c.target.x, c.z - c.target.z);
      if (!c.target.done && !c.target.missed && d < 95) { c.target.done = true; s.doneCount++; s.stats.cargo++;
        const bull = d < 34, pts = (bull ? 600 : 350) * (up.chute ? 2 : 1); campaign.score += pts;
        burst(s, c.x, c.y + 8, c.z, '#8dff9a', 26, 26); floater(s, c.x, c.y + 42, c.z, `${bull ? 'BULLSEYE! ' : 'DELIVERED '}+${pts}`, '#8dff9a');
        events.push({ type: 'cargo-hit', bull }); if (bull) award(campaign, s, 'bullseye', events);
      } else { if (!c.target.done) c.target.missed = true;
        floater(s, c.x, c.y + 42, c.z, 'CRATE LOST', '#ff9a8a'); events.push({ type: 'cargo-miss' }); }
    }
  }
  // pickups: fuel cans and repair wrenches floating on the course
  for (const pk of s.pickups) {
    if (pk.taken || Math.abs(pk.z - p.z) > 26) continue;
    if (Math.hypot(pk.x - p.x, pk.y - p.y) < 34) { pk.taken = true;
      if (pk.kind === 'fuel') { s.fuel = Math.min(s.maxFuel, s.fuel + 42); floater(s, pk.x, pk.y + 24, pk.z, '⛽ +FUEL', '#8dff9a'); }
      else { s.hull = Math.min(s.maxHull, s.hull + 30); floater(s, pk.x, pk.y + 24, pk.z, '🔧 +HULL', '#aee6ff'); }
      burst(s, pk.x, pk.y, pk.z, '#8dff9a', 18, 22); events.push({ type: 'pickup' }); }
  }
  // storm-cloud turbulence and warnings
  if (s.def.phase === 'storm') for (const cl of s.clouds)
    if (cl.dark && Math.abs(cl.z - p.z) < 60 && Math.hypot(cl.x - p.x, cl.y - p.y) < cl.s * 0.8) { s.shake = Math.max(s.shake, 0.35); s.hull -= dt * 2.2; }
  s.warnT -= dt;
  const warn = stall ? 'STALL' : s.fuel < 18 ? 'LOW FUEL' : (p.y - ground < 34 && p.vy < -8) ? 'TERRAIN' : null;
  s.warning = warn;
  if (warn && s.warnT <= 0) { s.warnT = 0.9; events.push({ type: 'warn' }); }
  // particles, floaters, toasts decay
  for (const pt of s.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt; pt.life -= dt; }
  s.particles = s.particles.filter(pt => pt.life > 0);
  for (const f of s.floaters) { f.y += dt * 14; f.life -= dt; }
  s.floaters = s.floaters.filter(f => f.life > 0);
  for (const t of s.toasts) t.life -= dt;
  s.toasts = s.toasts.filter(t => t.life > 0);
  for (const b of s.birds) { b.x += Math.sin(s.time + b.ph) * dt * 12; b.y += Math.cos(s.time * 1.3 + b.ph) * dt * 5; }
  // sortie end: all objectives resolved (finale also needs the landing), or wrecked / ditched
  const resolved = s.objectives.every(o => o.done || o.missed);
  if (!s.over && resolved && !s.runway) s.over = 'complete';
  if (!s.over && resolved && s.runway && p.z > s.runway.z + s.runway.len + 500) s.over = 'complete';
  if (s.hull <= 0) s.over = 'wrecked';
  if (s.fuel <= 0 && p.y < ground + 16) s.over = 'ditched';
  if (s.over === 'complete') {
    if (s.sortieIdx === 3) award(campaign, s, 'storm', events);
    if (s.sortieIdx === 4) award(campaign, s, 'night', events);
    if (s.sortieIdx === 5) award(campaign, s, 'ace', events);
  }
  return events;
}
export { hash2 };
