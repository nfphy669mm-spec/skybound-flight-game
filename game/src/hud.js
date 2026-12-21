// Cockpit HUD and screens: heading compass tape, altitude and airspeed tapes, a lit instrument
// cluster (artificial horizon, altimeter, airspeed dial), objective banner with distance and a
// projected target marker, crosswind readout, fuel/hull bars, combo meter, island minimap with
// course and runway, warnings, achievement toasts — plus title, briefing, upgrade hangar, pause,
// sortie-complete, game-over and victory screens.
import { W, H, SORTIES, UPGRADES, ACHIEVEMENTS, CONTROLS } from './config.js';
import { nextObjective, altitudeFt, speedKt, headingDeg, terrainHeight } from './world.js';
import { camera, project } from './render.js';
import { clamp } from './random.js';

const panel = (ctx, x, y, w, h, r = 12) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(8,20,38,0.62)'; ctx.fill(); ctx.strokeStyle = 'rgba(160,210,255,0.35)'; ctx.lineWidth = 1.2; ctx.stroke(); };
const text = (ctx, t, x, y, size = 16, col = '#eaf4ff', align = 'left', weight = 700) => {
  ctx.font = `${weight} ${size}px system-ui`; ctx.textAlign = align; ctx.fillStyle = col;
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 5; ctx.fillText(t, x, y); ctx.shadowBlur = 0; };

function compass(ctx, s) {
  const cx = W / 2, y = 16, wdt = 430; panel(ctx, cx - wdt / 2, y, wdt, 42, 10);
  const hdg = headingDeg(s), names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx - wdt / 2, y, wdt, 42, 10); ctx.clip();
  for (let deg0 = Math.floor((hdg - 70) / 5) * 5; deg0 <= hdg + 70; deg0 += 5) { const deg = ((deg0 % 360) + 360) % 360, x = cx + (deg0 - hdg) * 3.1;
    if (deg % 45 === 0) text(ctx, names[deg], x, y + 29, 19, deg === 0 ? '#ffd94d' : '#eaf4ff', 'center', 800);
    else if (deg % 30 === 0) text(ctx, String(deg / 10).padStart(2, '0'), x, y + 27, 13, '#9fc4e8', 'center');
    else { ctx.fillStyle = 'rgba(200,225,250,0.6)'; ctx.fillRect(x, y + 30, 1.6, 7); } }
  ctx.restore();
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.moveTo(cx - 7, y + 44); ctx.lineTo(cx + 7, y + 44); ctx.lineTo(cx, y + 54); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(hdg).padStart(3, '0')}°`, cx, y + 76, 15, '#ffe9a0', 'center', 800);
}

function tape(ctx, x, y, h, value, step, fmt, label, col) {
  panel(ctx, x, y, 86, h, 10);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, 86, h, 10); ctx.clip();
  const mid = y + h / 2, pxPer = h / 2 / (step * 2.6);
  for (let v = Math.floor((value - step * 3) / step) * step; v < value + step * 3; v += step) {
    if (v < 0) continue; const yy = mid - (v - value) * pxPer;
    ctx.fillStyle = 'rgba(200,225,250,0.75)'; ctx.fillRect(x + 62, yy, 16, 2);
    text(ctx, fmt(v), x + 56, yy + 5, 14, '#cfe6fb', 'right'); }
  ctx.restore();
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 4, mid - 17, 78, 34, 7); ctx.fill();
  text(ctx, fmt(Math.round(value)), x + 43, mid + 7, 21, '#0b1c30', 'center', 900);
  text(ctx, label, x + 43, y - 8, 13, '#ffe9a0', 'center', 800);
}

function dial(ctx, cx, cy, r, drawFace) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = '#101c2c'; ctx.fill();
  ctx.strokeStyle = '#8fb8dd'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, 7); ctx.clip(); drawFace(); ctx.restore();
  ctx.fillStyle = 'rgba(255,233,160,0.14)'; ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, 7); ctx.fill(); // lit glass
}
function instruments(ctx, s) {
  const y = H - 74, p = s.plane;
  panel(ctx, 318, H - 138, 330, 126, 14);
  text(ctx, '✈ SKYBOUND POST · N-09', 483, H - 116, 13, '#9fc4e8', 'center', 800);
  dial(ctx, 388, y, 40, () => { // artificial horizon
    ctx.save(); ctx.translate(388, y); ctx.rotate(-p.bank); ctx.translate(0, p.pitch * 34);
    ctx.fillStyle = '#3a8ad8'; ctx.fillRect(-60, -70, 120, 70);
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(-60, 0, 120, 70);
    ctx.fillStyle = '#fff'; ctx.fillRect(-60, -1.2, 120, 2.4);
    for (const dy of [-22, -11, 11, 22]) ctx.fillRect(-13, dy, 26, 1.8);
    ctx.restore();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.4; ctx.beginPath();
    ctx.moveTo(388 - 24, y); ctx.lineTo(388 - 8, y); ctx.lineTo(388, y + 6); ctx.lineTo(388 + 8, y); ctx.lineTo(388 + 24, y); ctx.stroke(); });
  dial(ctx, 483, y, 40, () => { // altimeter
    const alt = altitudeFt(s);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571;
      text(ctx, String(i), 483 + Math.cos(a) * 27, y + Math.sin(a) * 27 + 5, 13, '#eaf4ff', 'center', 800); }
    const a = (alt % 1000) / 1000 * 6.283 - 1.571;
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(483, y);
    ctx.lineTo(483 + Math.cos(a) * 30, y + Math.sin(a) * 30); ctx.stroke();
    text(ctx, 'ALT', 483, y + 34, 9, '#9fc4e8', 'center'); });
  dial(ctx, 578, y, 40, () => { // airspeed
    const kt = speedKt(s);
    for (let v = 0; v <= 240; v += 40) { const a = (0.75 + v / 240 * 1.5) * 3.1416;
      text(ctx, String(v), 578 + Math.cos(a) * 26, y + Math.sin(a) * 26 + 4, 11, '#eaf4ff', 'center', 800); }
    const a = (0.75 + clamp(kt, 0, 240) / 240 * 1.5) * 3.1416;
    ctx.strokeStyle = kt < 76 ? '#ff6a5a' : '#7dffb0'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(578, y);
    ctx.lineTo(578 + Math.cos(a) * 30, y + Math.sin(a) * 30); ctx.stroke();
    text(ctx, 'KT', 578, y + 34, 9, '#9fc4e8', 'center'); });
}

function bar(ctx, x, y, w, frac, col, label, icon) {
  text(ctx, `${icon} ${label}`, x, y - 5, 13, '#ffe9a0', 'left', 800);
  ctx.fillStyle = 'rgba(8,20,38,0.66)'; ctx.beginPath(); ctx.roundRect(x, y, w, 15, 7); ctx.fill();
  ctx.fillStyle = frac < 0.22 ? '#ff5a4a' : col; ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * clamp(frac, 0, 1)), 11, 5); ctx.fill();
}

function minimap(ctx, s) {
  const x = 18, y = H - 236, w = 218, h = 218; panel(ctx, x, y, w, h, 14);
  text(ctx, s.def.island.toUpperCase(), x + w / 2, y + 22, 13, '#ffe9a0', 'center', 800);
  const zMax = s.courseLen, mx = wx => x + 14 + (wx + 820) / 1640 * (w - 28), mz = wz => y + h - 16 - wz / zMax * (h - 48);
  ctx.fillStyle = 'rgba(28,96,142,0.85)'; ctx.beginPath(); ctx.roundRect(x + 8, y + 30, w - 16, h - 40, 9); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 8, y + 30, w - 16, h - 40, 9); ctx.clip();
  for (const isl of s.islands) { if (isl.z > zMax + 400) continue;
    ctx.fillStyle = isl.peak > 150 ? '#8a9a7a' : '#5da653'; ctx.beginPath();
    ctx.ellipse(mx(isl.x), mz(isl.z), isl.r / 2300 * (w - 28), isl.r / zMax * (h - 48) * 1.5, 0, 0, 7); ctx.fill(); }
  if (s.runway) { ctx.fillStyle = '#ffd94d'; ctx.fillRect(mx(s.runway.x) - 2.5, mz(s.runway.z + s.runway.len), 5, mz(s.runway.z) - mz(s.runway.z + s.runway.len));
    text(ctx, 'RWY 09', mx(s.runway.x) + 8, mz(s.runway.z + 450), 11, '#ffd94d', 'left', 800); }
  for (const o of s.objectives) { if (o.done || o.missed) continue;
    ctx.fillStyle = o.type === 'ring' ? '#ffd94d' : o.type === 'cargo' ? '#ff8a6a' : '#aee6ff';
    ctx.beginPath(); ctx.arc(mx(o.x), mz(o.z), 4.4, 0, 7); ctx.fill(); }
  const px = mx(s.plane.x), py = mz(s.plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(s.plane.heading);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d85a1e'; ctx.lineWidth = 1.6; ctx.beginPath();
  ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(0, 3.4); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore(); text(ctx, 'N ↑', x + w - 30, y + 22, 12, '#9fc4e8', 'center', 800);
}

export function drawHud(ctx, s, campaign) {
  const obj = nextObjective(s), p = s.plane;
  compass(ctx, s);
  tape(ctx, 20, 170, 280, altitudeFt(s), 100, v => String(v), 'ALTITUDE ft', '#ffd94d');
  tape(ctx, W - 106, 170, 280, speedKt(s), 20, v => String(v), 'AIRSPEED kt', '#7dffb0');
  // score / sortie card
  panel(ctx, 18, 16, 300, 96, 12);
  text(ctx, `SORTIE ${s.sortieIdx + 1}/6 · ${s.def.name.toUpperCase()}`, 34, 42, 15, '#ffe9a0', 'left', 900);
  text(ctx, `★ ${campaign.score.toLocaleString()}   BEST ${Math.max(campaign.best, campaign.score).toLocaleString()}`, 34, 68, 18, '#fff', 'left', 900);
  const done = s.objectives.filter(o => o.done).length;
  text(ctx, `Objectives ${done}/${s.objectives.length}${s.runway ? ' + landing' : ''}   Combo x${Math.max(1, s.combo)}`, 34, 92, 14.5, '#aee6ff');
  // objective banner + projected marker
  panel(ctx, W - 342, 16, 324, 96, 12);
  let label, sub;
  if (obj) { const dist = Math.max(0, Math.round((obj.z - p.z) * 3.2));
    label = obj.type === 'ring' ? '◎ FLY THROUGH THE RING' : obj.type === 'cargo' ? '✉ DROP CARGO — SPACE' : '📷 PHOTOGRAPH BEACON — C';
    sub = `${dist} m ahead · ${obj.type === 'cargo' ? 'lead the target, mind the wind' : 'follow the gold marker'}`;
  } else if (s.runway && !s.landed) { label = 'LAND ON RUNWAY 09';
    sub = `${Math.max(0, Math.round((s.runway.z + 215 - p.z) * 3.2))} m · brake below 120 kt · centre up`; }
  else { label = '✓ COURSE COMPLETE'; sub = 'Well flown, postie.'; }
  text(ctx, label, W - 180, 48, 17.5, '#ffd94d', 'center', 900);
  text(ctx, sub, W - 180, 74, 13.5, '#d8ecfb', 'center');
  const windKt = Math.round(Math.abs(s.windX) * 1.9);
  text(ctx, `CROSSWIND ${windKt} kt ${s.windX >= 0 ? '→ pushing right' : '← pushing left'}`, W - 180, 98, 13.5,
    windKt > 22 ? '#ffb35c' : '#aee6ff', 'center', 800);
  const cam = camera(s);
  const target = obj ? { x: obj.x, y: obj.type === 'cargo' ? Math.max(0, terrainHeight(s, obj.x, obj.z)) + 46 : obj.y, z: obj.z }
    : s.runway ? { x: s.runway.x, y: 26, z: s.runway.z + 215 } : null;
  if (target && target.z > p.z + 10) { const q = project(cam, target.x, target.y, target.z);
    if (q) { const mx = clamp(q.x, 70, W - 70), my = clamp(q.y, 130, H - 190), off = mx !== q.x || my !== q.y;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = 12;
      const r = off ? 13 : 17 + Math.sin(s.time * 5) * 2.4; ctx.strokeRect(-r / 1.4, -r / 1.4, r * 1.42, r * 1.42); ctx.restore();
      if (!off) text(ctx, `${Math.max(0, Math.round((target.z - p.z) * 3.2))}m`, mx, my - 26, 14, '#ffe9a0', 'center', 900); } }
  // reticle
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(W / 2, H * 0.46, 17, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W / 2 - 30, H * 0.46); ctx.lineTo(W / 2 - 20, H * 0.46);
  ctx.moveTo(W / 2 + 20, H * 0.46); ctx.lineTo(W / 2 + 30, H * 0.46); ctx.stroke();
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(W / 2, H * 0.46, 2.6, 0, 7); ctx.fill();
  minimap(ctx, s); instruments(ctx, s);
  panel(ctx, 676, H - 138, 300, 126, 14);
  bar(ctx, 696, H - 104, 260, s.fuel / s.maxFuel, '#2fae5f', `FUEL ${Math.ceil(s.fuel)}`, '⛽');
  bar(ctx, 696, H - 66, 260, s.hull / s.maxHull, '#3a8ad8', `HULL ${Math.max(0, Math.ceil(s.hull))}`, '✚');
  text(ctx, `VS ${p.vy >= 0 ? '+' : ''}${Math.round(p.vy * 28)} fpm · AGL ${altitudeFt(s)} ft`, 826, H - 24, 13.5, '#aee6ff', 'center', 800);
  if (s.combo >= 2) text(ctx, `🔥 COMBO x${s.combo}`, W / 2, 128, 24, '#ffb35c', 'center', 900);
  if (s.warning && (s.time * 2.4) % 1 < 0.68) {
    ctx.fillStyle = 'rgba(190,30,20,0.88)'; ctx.beginPath(); ctx.roundRect(W / 2 - 130, 140, 260, 44, 10); ctx.fill();
    text(ctx, `⚠ ${s.warning}`, W / 2, 170, 25, '#fff', 'center', 900); }
  s.toasts.forEach((t, i) => { const y = 196 + i * 66, a = clamp(t.life, 0, 1);
    ctx.globalAlpha = a; panel(ctx, W / 2 - 220, y, 440, 56, 12);
    text(ctx, `🏆 ${t.title}`, W / 2, y + 24, 17, '#ffd94d', 'center', 900);
    text(ctx, t.desc, W / 2, y + 45, 13.5, '#d8ecfb', 'center'); ctx.globalAlpha = 1; });
  text(ctx, 'WASD/mouse steer · SPACE drop · C photo · P pause', 18, 134, 12.5, 'rgba(220,238,252,0.9)', 'left');
}

const dim = (ctx, a = 0.55) => { ctx.fillStyle = `rgba(5,14,28,${a})`; ctx.fillRect(0, 0, W, H); };
export function drawTitle(ctx, s, campaign) {
  dim(ctx, 0.34);
  text(ctx, '✈  S K Y B O U N D   P O S T', W / 2, 128, 64, '#ffffff', 'center', 900);
  text(ctx, 'Island air-mail flight simulator — 6 sorties · 5 islands · rings, cargo, photos & a runway landing', W / 2, 166, 19, '#ffe9a0', 'center', 800);
  panel(ctx, W / 2 - 430, 196, 860, 252, 18);
  SORTIES.forEach((so, i) => { const y = 232 + i * 37;
    text(ctx, `${i + 1}. ${so.name}`, W / 2 - 396, y, 18, '#fff', 'left', 800);
    text(ctx, `${so.island} · ${so.phase}${so.landing ? ' · 🛬 landing' : ''} · ${so.plan.length} objectives`, W / 2 + 396, y, 15.5, '#aee6ff', 'right'); });
  panel(ctx, W / 2 - 430, 466, 860, 132, 18);
  CONTROLS.forEach(([a, b], i) => { const y = 498 + i * 27;
    text(ctx, a, W / 2 - 396, y, 16, '#ffd94d', 'left', 800); text(ctx, b, W / 2 + 396, y, 16, '#eaf4ff', 'right'); });
  const pulse = 0.72 + Math.sin(performance.now() / 320) * 0.28;
  ctx.globalAlpha = pulse; text(ctx, '▶  PRESS ENTER OR CLICK TO FLY', W / 2, 660, 30, '#7dffb0', 'center', 900); ctx.globalAlpha = 1;
  text(ctx, `Best score ${campaign.best.toLocaleString()} · achievements ${campaign.achievements.size}/8 · sound on (M to mute)`, W / 2, 698, 15, '#cfe6fb', 'center');
}
export function drawBriefing(ctx, s) {
  dim(ctx, 0.42); panel(ctx, W / 2 - 400, 210, 800, 330, 20);
  text(ctx, `SORTIE ${s.sortieIdx + 1} OF 6`, W / 2, 268, 17, '#aee6ff', 'center', 900);
  text(ctx, s.def.name.toUpperCase(), W / 2, 316, 46, '#fff', 'center', 900);
  text(ctx, `${s.def.island} · ${s.def.phase} · crosswind ${Math.round(s.def.wind * 1.9)} kt`, W / 2, 350, 18, '#ffe9a0', 'center', 800);
  ctx.font = '500 18px system-ui'; ctx.fillStyle = '#eaf4ff'; ctx.textAlign = 'center';
  const words = s.def.brief.split(' '); let line = '', ly = 396;
  for (const wd of words) { if ((line + wd).length > 62) { ctx.fillText(line, W / 2, ly); ly += 27; line = ''; } line += wd + ' '; }
  ctx.fillText(line, W / 2, ly);
  const counts = ['ring', 'cargo', 'photo'].map(t => [t, s.objectives.filter(o => o.type === t).length]).filter(([, n]) => n);
  text(ctx, counts.map(([t, n]) => `${t === 'ring' ? '◎' : t === 'cargo' ? '✉' : '📷'} ${n} ${t}`).join('    ') + (s.runway ? '    🛬 runway landing' : ''),
    W / 2, 478, 19, '#7dffb0', 'center', 900);
  text(ctx, 'ENTER / CLICK — TAKE OFF', W / 2, 636, 26, '#7dffb0', 'center', 900);
}
export function drawUpgrades(ctx, s, campaign, choices) {
  dim(ctx, 0.5);
  text(ctx, '✓ SORTIE COMPLETE', W / 2, 150, 44, '#7dffb0', 'center', 900);
  text(ctx, `Score ${campaign.score.toLocaleString()} · rings ${s.stats.rings} · cargo ${s.stats.cargo} · photos ${s.stats.photos} · best combo x${s.bestCombo}`,
    W / 2, 190, 19, '#eaf4ff', 'center', 800);
  text(ctx, 'Choose one hangar upgrade for the next sortie (keys 1–3 or click):', W / 2, 238, 18, '#ffe9a0', 'center', 800);
  choices.forEach((up, i) => { const x = W / 2 - 470 + i * 320;
    panel(ctx, x, 272, 300, 250, 18);
    text(ctx, up.icon, x + 150, 352, 54, '#fff', 'center');
    text(ctx, up.name, x + 150, 402, 22, '#ffd94d', 'center', 900);
    text(ctx, up.desc, x + 150, 436, 15.5, '#d8ecfb', 'center');
    text(ctx, `[ ${i + 1} ]`, x + 150, 492, 20, '#7dffb0', 'center', 900); });
}
export function drawEnd(ctx, s, campaign, victory) {
  dim(ctx, 0.52); panel(ctx, W / 2 - 420, 168, 840, 420, 20);
  text(ctx, victory ? '🏆 ISLAND ACE!' : s.over === 'wrecked' ? '💥 WRECKED' : '🌊 DITCHED', W / 2, 242, 50,
    victory ? '#ffd94d' : '#ff8a7a', 'center', 900);
  text(ctx, victory ? 'All 6 sorties flown and the mail delivered. Coral Cay salutes you, postie.'
    : 'The mail goes down with the plane — but every postie flies again.', W / 2, 284, 18, '#eaf4ff', 'center');
  text(ctx, `FINAL SCORE  ${campaign.score.toLocaleString()}`, W / 2, 344, 34, '#fff', 'center', 900);
  text(ctx, `Best ${Math.max(campaign.best, campaign.score).toLocaleString()} · reached sortie ${s.sortieIdx + 1}/6 · best combo x${s.bestCombo}`, W / 2, 382, 17, '#aee6ff', 'center');
  const got = ACHIEVEMENTS.filter(a => campaign.achievements.has(a.id));
  text(ctx, `Achievements ${got.length}/8${got.length ? ': ' + got.map(a => a.name).join(' · ') : ''}`, W / 2, 424, 15.5, '#ffe9a0', 'center');
  text(ctx, 'ENTER / CLICK — FLY A NEW CAMPAIGN', W / 2, 636, 26, '#7dffb0', 'center', 900);
}
export function drawPause(ctx) {
  dim(ctx, 0.5); panel(ctx, W / 2 - 300, 250, 600, 280, 20);
  text(ctx, '⏸ PAUSED', W / 2, 330, 44, '#fff', 'center', 900);
  CONTROLS.forEach(([a, b], i) => text(ctx, `${a}: ${b}`, W / 2, 382 + i * 30, 15.5, '#d8ecfb', 'center'));
  text(ctx, 'P / ESC — resume', W / 2, 606, 20, '#7dffb0', 'center', 900);
}
