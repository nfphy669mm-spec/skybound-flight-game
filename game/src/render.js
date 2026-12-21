// Chase-view pseudo-3D renderer: gradient sky with sun/moon/stars and distant island silhouettes,
// a projected terrain mesh (ocean, sand, fields, forest, rock, snow) built from the same height
// function the physics uses, runway with threshold markings and edge lights, billboard props
// (trees, houses, lighthouses, turbines, boats, balloons, birds), glowing objective rings, cargo
// target circles, photo beacon towers, clouds, rain, and a detailed banking mail plane with
// spinning prop, nav lights and a ground shadow. Everything is drawn with canvas paths — no images.
import { W, H, PHASES } from './config.js';
import { terrainHeight, nextObjective } from './world.js';
import { clamp, lerp, hash2 } from './random.js';

export function camera(s) {
  const p = s.plane;
  return { x: p.x * 0.72, y: p.y + 11, z: p.z - 52, pitch: p.pitch };
}
export function project(cam, x, y, z) {
  const dz = z - cam.z; if (dz < 4) return null;
  const f = H * 0.92, k = f / dz;
  return { x: W / 2 + (x - cam.x) * k, y: H * 0.50 - (y - cam.y) * k + cam.pitch * 80, k, dz };
}
const shade = (hex, m) => { const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) * m, 0, 255) | 0, g = clamp((n >> 8 & 255) * m, 0, 255) | 0, b = clamp((n & 255) * m, 0, 255) | 0;
  return `rgb(${r},${g},${b})`; };

function groundColor(s, x, z, h, slope) {
  const amb = PHASES[s.def.phase].amb, cell = hash2(Math.floor(x / 100), Math.floor(z / 100));
  let c;
  if (h < -6) c = cell > 0.5 ? '#14608e' : '#176a9c';
  else if (h < 0) c = '#2a93b8';
  else if (h < 4) c = '#ecd29a';                                   // sand
  else if (h < 34) c = cell > 0.72 ? '#c9b458' : cell > 0.45 ? '#5da653' : '#4c9a52'; // fields & meadow
  else if (h < 78) c = cell > 0.5 ? '#2f7a44' : '#357f4a';          // forest
  else if (h < 128) c = slope > 0.55 ? '#7d7468' : '#5d8a52';       // rock / alpine grass
  else c = '#eef3f6';                                               // snow caps
  if (s.def.phase === 'night' && h >= 0) return shade(c, amb * 0.85);
  return shade(c, amb * (0.92 + cell * 0.16));
}

function drawSky(ctx, s, cam) {
  const ph = PHASES[s.def.phase], g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  g.addColorStop(0, ph.sky[0]); g.addColorStop(0.45, ph.sky[1]); g.addColorStop(0.78, ph.sky[2]); g.addColorStop(1, ph.sky[3]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (s.def.phase === 'night') { ctx.fillStyle = '#fff';
    for (let i = 0; i < 150; i++) { const x = hash2(i, 7) * W, y = hash2(i, 13) * H * 0.5;
      ctx.globalAlpha = 0.35 + hash2(i, 3) * 0.65; ctx.fillRect(x, y, 2, 2); } ctx.globalAlpha = 1; }
  // sun / moon with glow, drifting slowly against heading
  const sx = W * 0.74 - s.plane.heading * 260, sy = H * ph.sunY + cam.pitch * 90;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
  glow.addColorStop(0, ph.sun); glow.addColorStop(0.18, ph.sun + 'aa'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = ph.sun; ctx.beginPath(); ctx.arc(sx, sy, s.def.phase === 'night' ? 26 : 34, 0, 7); ctx.fill();
  if (s.def.phase === 'night') { ctx.fillStyle = ph.sky[1]; ctx.beginPath(); ctx.arc(sx + 17, sy - 9, 21, 0, 7); ctx.fill(); }
  // distant island silhouettes on the horizon
  ctx.fillStyle = ph.fog + '0.55)';
  for (let i = 0; i < 7; i++) { const bx = ((i * 263 - s.plane.x * 0.12) % (W + 420) + W + 420) % (W + 420) - 210;
    const bh = 34 + hash2(i, s.sortieIdx) * 66, by = H * 0.505 + cam.pitch * 80;
    ctx.beginPath(); ctx.moveTo(bx - 190, by); ctx.quadraticCurveTo(bx - 60, by - bh, bx, by - bh * 0.82);
    ctx.quadraticCurveTo(bx + 80, by - bh * 1.05, bx + 200, by); ctx.closePath(); ctx.fill(); }
}

function drawTerrain(ctx, s, cam) {
  const rows = 42, rowStep = 46, cols = 19, colStep = 105;
  const baseZ = Math.floor((s.plane.z - 90) / rowStep) * rowStep;
  const baseX = Math.floor((cam.x - cols * colStep / 2) / colStep) * colStep;
  const pts = [];
  for (let r = 0; r <= rows; r++) { pts.push([]);
    for (let c = 0; c <= cols; c++) { const x = baseX + c * colStep, z = baseZ + r * rowStep;
      const h = Math.max(0, terrainHeight(s, x, z));
      pts[r].push({ x, z, h, p: project(cam, x, h, z) }); } }
  const fog = PHASES[s.def.phase].fog;
  for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) {
    const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c + 1], e = pts[r + 1][c];
    if (!a.p || !b.p || !d.p || !e.p) continue;
    const h = (a.h + b.h + d.h + e.h) / 4, slope = Math.abs(a.h - d.h) / rowStep + Math.abs(a.h - b.h) / colStep;
    ctx.fillStyle = groundColor(s, a.x, a.z, h - (h === 0 ? 8 : 0), slope);
    ctx.beginPath(); ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y); ctx.lineTo(d.p.x, d.p.y); ctx.lineTo(e.p.x, e.p.y);
    ctx.closePath(); ctx.fill();
    const fogA = clamp((r - 24) / 26, 0, 0.55);
    if (fogA > 0.02) { ctx.fillStyle = fog + fogA + ')'; ctx.fill(); }
  }
  // foam sparkle along the waterline
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let r = 2; r < rows; r += 2) for (let c = 0; c <= cols; c++) { const q = pts[r][c];
    if (q.h === 0 && q.p && hash2(q.x, q.z + ((s.time * 2) | 0)) > 0.86) ctx.fillRect(q.p.x, q.p.y, Math.max(2, q.p.k * 14), 1.6); }
}

function quad(ctx, cam, x1, z1, x2, z2, y, fill) {
  const a = project(cam, x1, y, z1), b = project(cam, x2, y, z1), c = project(cam, x2, y, z2), d = project(cam, x1, y, z2);
  if (!a || !b || !c || !d) return;
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
}

function drawRunway(ctx, s, cam) {
  const rw = s.runway; if (!rw || rw.z + rw.len < s.plane.z - 100) return;
  const y = 10.6, x1 = rw.x - rw.wid / 2, x2 = rw.x + rw.wid / 2;
  quad(ctx, cam, x1 - 7, rw.z - 30, x2 + 7, rw.z + rw.len, y - 0.2, '#5d8a52');
  quad(ctx, cam, x1, rw.z, x2, rw.z + rw.len, y, s.def.phase === 'night' ? '#23272e' : '#3a3f46');
  for (let i = 0; i < 8; i++) quad(ctx, cam, x1 + 3 + i * 5.4, rw.z + 6, x1 + 6 + i * 5.4, rw.z + 58, y + 0.15, '#f4f6f8'); // threshold piano keys
  for (let z = rw.z + 110; z < rw.z + rw.len - 40; z += 95) quad(ctx, cam, rw.x - 1.4, z, rw.x + 1.4, z + 48, y + 0.15, '#f4f6f8');
  quad(ctx, cam, x1, rw.z + 210, x2, rw.z + 222, y + 0.12, 'rgba(255,220,90,0.85)'); // touchdown zone
  // edge + approach lights, lit and glowing at dawn/night
  for (let z = rw.z - 190; z <= rw.z + rw.len; z += 62) for (const lx of [x1 - 5, x2 + 5]) {
    const p = project(cam, lx, y + 1.5, z); if (!p) continue;
    const approach = z < rw.z, col = approach ? '#7dffb0' : '#ffd94d', r = clamp(p.k * 2.6, 1.4, 6);
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
  // PAPI lights beside the touchdown zone
  const steep = s.plane.y - 10 > (s.runway.z + 215 - s.plane.z) * 0.09;
  for (let i = 0; i < 4; i++) { const p = project(cam, x1 - 16 - i * 7, y + 2, rw.z + 215); if (!p) continue;
    ctx.fillStyle = (i < (steep ? 1 : 2)) ? '#ffffff' : '#ff4040'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.k * 2.4, 1.5, 5.5), 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
}

function drawProp(ctx, s, cam, pr) {
  const g = Math.max(0, terrainHeight(s, pr.x, pr.z));
  const p = project(cam, pr.x, g, pr.z); if (!p || p.x < -160 || p.x > W + 160) return;
  const u = p.k * pr.s, night = s.def.phase === 'night';
  ctx.save(); ctx.translate(p.x, p.y);
  if (pr.kind === 'tree') {
    ctx.fillStyle = '#5a4028'; ctx.fillRect(-u * 0.7, -u * 7, u * 1.4, u * 7);
    ctx.fillStyle = night ? '#173d26' : (pr.hue > 0.5 ? '#2e7d46' : '#3c9153');
    for (const [ox, oy, r] of [[0, -13, 8.5], [-6, -9, 6], [6, -9, 6.4]]) { ctx.beginPath(); ctx.arc(ox * u, oy * u, r * u, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.arc(-3 * u, -15 * u, 4.4 * u, 0, 7); ctx.fill();
  } else if (pr.kind === 'house') {
    const wall = ['#f2e3c8', '#f6d9c9', '#dfeaf2', '#f2ecc8'][(pr.hue * 4) | 0];
    ctx.fillStyle = night ? '#4a4238' : wall; ctx.fillRect(-9 * u, -10 * u, 18 * u, 10 * u);
    ctx.fillStyle = ['#b5503c', '#8a5a3c', '#4a6a8a'][(pr.hue * 3) | 0];
    ctx.beginPath(); ctx.moveTo(-11 * u, -10 * u); ctx.lineTo(0, -17 * u); ctx.lineTo(11 * u, -10 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = night || s.def.phase !== 'noon' ? '#ffd94d' : '#33506a';
    ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = night ? 8 : 0;
    ctx.fillRect(-6 * u, -7 * u, 3.6 * u, 4 * u); ctx.fillRect(2.6 * u, -7 * u, 3.6 * u, 4 * u); ctx.shadowBlur = 0;
  } else if (pr.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#e8e4da' : '#d8452e';
      const wdt = (7.5 - i * 0.75) * u; ctx.fillRect(-wdt / 2, -(i + 1) * 11 * u, wdt, 11 * u); }
    ctx.fillStyle = '#2c3440'; ctx.fillRect(-3.4 * u, -60 * u, 6.8 * u, 5 * u);
    const beam = (s.time * 0.7 + pr.hue * 6) % 6.28, on = Math.sin(beam) > 0.25;
    ctx.fillStyle = '#ffe9a0'; ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(0, -57 * u, 2.6 * u, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    if (on && s.def.phase !== 'noon') { ctx.fillStyle = 'rgba(255,233,160,0.20)';
      ctx.beginPath(); ctx.moveTo(0, -57 * u); ctx.lineTo(150 * u, -72 * u); ctx.lineTo(150 * u, -42 * u); ctx.closePath(); ctx.fill(); }
  } else if (pr.kind === 'turbine') {
    ctx.strokeStyle = '#e8edf2'; ctx.lineWidth = Math.max(1, 1.6 * u);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34 * u); ctx.stroke();
    ctx.save(); ctx.translate(0, -34 * u); ctx.rotate(s.time * 1.6 + pr.rot);
    ctx.fillStyle = '#f4f7fa';
    for (let i = 0; i < 3; i++) { ctx.rotate(2.094); ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(2.2 * u, -15 * u); ctx.lineTo(-1.2 * u, -15 * u); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  } else if (pr.kind === 'boat') {
    ctx.fillStyle = '#8a4a34'; ctx.beginPath(); ctx.moveTo(-11 * u, 0); ctx.lineTo(11 * u, 0); ctx.lineTo(7 * u, 4 * u); ctx.lineTo(-7 * u, 4 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6f2e6'; ctx.beginPath(); ctx.moveTo(0, -1 * u); ctx.lineTo(0, -17 * u); ctx.lineTo(9 * u, -1 * u); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(1, u);
    ctx.beginPath(); ctx.moveTo(-16 * u, 4.6 * u); ctx.lineTo(16 * u, 4.6 * u); ctx.stroke();
  }
  ctx.restore();
}

function drawObjectives(ctx, s, cam) {
  const next = nextObjective(s);
  const sorted = [...s.objectives].filter(o => !o.done && !o.missed).sort((a, b) => b.z - a.z);
  for (const o of sorted) {
    if (o.z < s.plane.z - 40 || o.z > s.plane.z + 2600) continue;
    const isNext = o === next, pulse = 1 + Math.sin(s.time * 4) * 0.04;
    if (o.type === 'ring') {
      const p = project(cam, o.x, o.y, o.z); if (!p) continue;
      const r = o.r * p.k * pulse, col = isNext ? '#ffd94d' : 'rgba(160,220,255,0.75)';
      ctx.strokeStyle = col; ctx.lineWidth = clamp(p.k * 3.4, 2, 13);
      ctx.shadowColor = col; ctx.shadowBlur = isNext ? 22 : 8;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.94, 0, 0, 7); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = clamp(p.k * 1.1, 1, 4);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.94, 0, 0, 7); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + s.time * 1.4;
        ctx.fillStyle = '#fff3c4'; ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.94, clamp(p.k * 1.7, 1.2, 5), 0, 7); ctx.fill(); }
    } else if (o.type === 'cargo') {
      const g = Math.max(0, terrainHeight(s, o.x, o.z)) + 1;
      for (const [rr, col] of [[95, 'rgba(255,90,70,0.5)'], [62, 'rgba(255,255,255,0.75)'], [34, 'rgba(255,217,77,0.9)']]) {
        ctx.fillStyle = col; ctx.beginPath();
        for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283;
          const q = project(cam, o.x + Math.cos(a) * rr, g, o.z + Math.sin(a) * rr); if (!q) continue;
          i === 0 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y); }
        ctx.closePath(); ctx.fill(); }
      const p = project(cam, o.x, g + 70 + Math.sin(s.time * 3) * 6, o.z);
      if (p) { ctx.font = `bold ${clamp(p.k * 26, 13, 40)}px system-ui`; ctx.textAlign = 'center';
        ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 6; ctx.fillText('▼ DROP', p.x, p.y); ctx.shadowBlur = 0; }
    } else { // photo beacon tower
      const g = Math.max(0, terrainHeight(s, o.x, o.z));
      const base = project(cam, o.x, g, o.z), top = project(cam, o.x, o.y + 26, o.z);
      if (!base || !top) continue; const u = base.k;
      ctx.strokeStyle = '#e8edf2'; ctx.lineWidth = clamp(u * 2.4, 1.5, 7);
      ctx.beginPath(); ctx.moveTo(base.x - 9 * u, base.y); ctx.lineTo(top.x, top.y);
      ctx.lineTo(base.x + 9 * u, base.y); ctx.moveTo(base.x - 6 * u, lerp(base.y, top.y, 0.45));
      ctx.lineTo(base.x + 6 * u, lerp(base.y, top.y, 0.45)); ctx.stroke();
      const blink = Math.sin(s.time * 5) > 0;
      ctx.fillStyle = blink ? '#ffe27a' : '#b5503c'; ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = blink ? 20 : 0;
      ctx.beginPath(); ctx.arc(top.x, top.y, clamp(u * 5, 3, 13), 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.font = `bold ${clamp(u * 24, 12, 36)}px system-ui`; ctx.textAlign = 'center';
      ctx.fillStyle = '#aee6ff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
      ctx.fillText('📷', top.x, top.y - clamp(u * 14, 8, 30)); ctx.shadowBlur = 0;
    }
  }
  // fuel cans / repair wrenches
  for (const pk of s.pickups) { if (pk.taken || pk.z < s.plane.z - 30 || pk.z > s.plane.z + 2000) continue;
    const bob = Math.sin(s.time * 3 + pk.z) * 5, p = project(cam, pk.x, pk.y + bob, pk.z); if (!p) continue;
    const u = clamp(p.k, 0.25, 1.6);
    ctx.fillStyle = pk.kind === 'fuel' ? '#2fae5f' : '#3a8ad8'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(p.x, p.y, 17 * u, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.font = `${24 * u}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pk.kind === 'fuel' ? '⛽' : '🔧', p.x, p.y + 1); ctx.textBaseline = 'alphabetic'; }
  // crates under parachutes
  for (const c of s.crates) { const p = project(cam, c.x, c.y, c.z); if (!p) continue; const u = clamp(p.k, 0.2, 1.8);
    if (!c.landed) { ctx.fillStyle = '#f2f6fa'; ctx.beginPath(); ctx.arc(p.x, p.y - 20 * u, 17 * u, 3.14, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,50,60,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x - 16 * u, p.y - 20 * u); ctx.lineTo(p.x, p.y - 4 * u);
      ctx.moveTo(p.x + 16 * u, p.y - 20 * u); ctx.lineTo(p.x, p.y - 4 * u); ctx.stroke(); }
    ctx.fillStyle = '#b07a3c'; ctx.fillRect(p.x - 8 * u, p.y - 4 * u, 16 * u, 13 * u);
    ctx.strokeStyle = '#7a5226'; ctx.strokeRect(p.x - 8 * u, p.y - 4 * u, 16 * u, 13 * u);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${10 * u}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('✉', p.x, p.y + 6 * u); }
}

function drawCloudsAndSkyLife(ctx, s, cam) {
  const items = [];
  for (const cl of s.clouds) if (cl.z > s.plane.z - 80 && cl.z < s.plane.z + 2600) items.push({ z: cl.z, cl });
  for (const b of s.balloons) if (b.z > s.plane.z - 60 && b.z < s.plane.z + 2400) items.push({ z: b.z, b });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    if (it.cl) { const cl = it.cl, p = project(cam, cl.x, cl.y, cl.z); if (!p) continue;
      const u = p.k * cl.s; if (u < 6) continue;
      ctx.fillStyle = cl.dark ? 'rgba(52,62,78,0.88)' : s.def.phase === 'night' ? 'rgba(42,60,102,0.82)' : 'rgba(255,255,255,0.9)';
      for (const [ox, oy, r] of [[0, 0, 0.52], [-0.55, 0.10, 0.38], [0.55, 0.08, 0.42], [-0.25, -0.20, 0.40], [0.28, -0.18, 0.36]]) {
        ctx.beginPath(); ctx.ellipse(p.x + ox * u, p.y + oy * u, r * u, r * u * 0.55, 0, 0, 7); ctx.fill(); }
      if (!cl.dark && s.def.phase !== 'night') { ctx.fillStyle = 'rgba(255,214,170,0.35)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y + u * 0.16, u * 0.62, u * 0.20, 0, 0, 7); ctx.fill(); }
    } else { const b = it.b, p = project(cam, b.x, b.y + Math.sin(s.time * 0.8 + b.z) * 6, b.z); if (!p) continue;
      const u = clamp(p.k, 0.15, 1.7), cols = [['#e8452e', '#f6f2e6'], ['#3a8ad8', '#ffd94d'], ['#2fae5f', '#f6f2e6'], ['#b45ad8', '#ffd94d']][(b.hue * 4) | 0];
      for (let i = 0; i < 5; i++) { ctx.fillStyle = cols[i % 2]; ctx.beginPath();
        ctx.ellipse(p.x, p.y, (26 - Math.abs(i - 2) * 7) * u, 30 * u, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = 'rgba(60,45,30,0.8)'; ctx.lineWidth = Math.max(1, u);
      ctx.beginPath(); ctx.moveTo(p.x - 9 * u, p.y + 24 * u); ctx.lineTo(p.x - 6 * u, p.y + 40 * u);
      ctx.moveTo(p.x + 9 * u, p.y + 24 * u); ctx.lineTo(p.x + 6 * u, p.y + 40 * u); ctx.stroke();
      ctx.fillStyle = '#8a5a34'; ctx.fillRect(p.x - 7 * u, p.y + 40 * u, 14 * u, 10 * u); }
  }
  // birds: little flapping chevrons
  ctx.strokeStyle = s.def.phase === 'night' ? 'rgba(200,215,245,0.8)' : 'rgba(30,45,65,0.85)';
  ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (const bd of s.birds) { if (bd.z < s.plane.z || bd.z > s.plane.z + 1500) continue;
    const p = project(cam, bd.x, bd.y, bd.z); if (!p) continue; const u = clamp(p.k * 7, 2, 13);
    const flap = Math.sin(s.time * 9 + bd.ph) * u * 0.55;
    ctx.beginPath(); ctx.moveTo(p.x - u, p.y - flap); ctx.quadraticCurveTo(p.x - u * 0.3, p.y + u * 0.25, p.x, p.y);
    ctx.quadraticCurveTo(p.x + u * 0.3, p.y + u * 0.25, p.x + u, p.y - flap); ctx.stroke(); }
}

// The mail plane, seen from behind-above: striped wings with ailerons, tapering fuselage, lit
// canopy, tail fin with a star, blurred prop disc, red/green nav lights and a white strobe.
export function drawPlane(ctx, s, cam) {
  const p = s.plane, pp = project(cam, p.x, p.y, p.z);
  const g = Math.max(0, terrainHeight(s, p.x, p.z + 30));
  const sh = project(cam, p.x + 14, g + 0.6, p.z + 34);
  if (sh) { const alt = clamp(1 - (p.y - g) / 320, 0.12, 0.85);
    ctx.fillStyle = `rgba(10,25,40,${0.34 * alt})`;
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 62 * sh.k * 1.7, 13 * sh.k * 1.7, -p.bank * 0.5, 0, 7); ctx.fill(); }
  if (!pp) return;
  const bob = Math.sin(s.time * 2.1) * 2.2;
  ctx.save(); ctx.translate(pp.x, pp.y + bob); ctx.rotate(p.bank * 0.92);
  const sq = 1 - Math.abs(p.pitch) * 0.18; ctx.scale(1, sq);
  const wing = (dir) => { // main wing with orange tip, stripe and aileron line
    const grad = ctx.createLinearGradient(0, 0, dir * 128, 0);
    grad.addColorStop(0, '#f4f6f8'); grad.addColorStop(0.72, '#e8edf2'); grad.addColorStop(0.86, '#f2762e'); grad.addColorStop(1, '#d85a1e');
    ctx.fillStyle = grad; ctx.beginPath();
    ctx.moveTo(dir * 10, -16); ctx.lineTo(dir * 126, 2); ctx.quadraticCurveTo(dir * 134, 6, dir * 128, 13);
    ctx.lineTo(dir * 14, 20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,55,75,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(40,55,75,0.35)'; ctx.beginPath();
    ctx.moveTo(dir * 58, 2); ctx.lineTo(dir * 58, 17); ctx.moveTo(dir * 96, 7); ctx.lineTo(dir * 96, 15); ctx.stroke();
    ctx.fillStyle = '#20405e'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(dir * 74, 13); ctx.rotate(dir * 0.10); ctx.fillText(dir < 0 ? 'SKY' : 'POST', 0, 0); ctx.restore();
  };
  wing(-1); wing(1);
  // horizontal stabilisers + tail fin
  for (const dir of [-1, 1]) { ctx.fillStyle = '#f2762e'; ctx.beginPath();
    ctx.moveTo(dir * 6, 52); ctx.lineTo(dir * 46, 62); ctx.lineTo(dir * 44, 70); ctx.lineTo(dir * 6, 66); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#20405e'; ctx.beginPath();
  ctx.moveTo(-3, 66); ctx.quadraticCurveTo(-2, 30, 0, 26); ctx.quadraticCurveTo(3, 30, 4, 66); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText('★', 0, 48);
  // fuselage tapering to the nose
  const fg = ctx.createLinearGradient(-17, 0, 17, 0);
  fg.addColorStop(0, '#c8d2dc'); fg.addColorStop(0.38, '#ffffff'); fg.addColorStop(0.62, '#f4f7fa'); fg.addColorStop(1, '#aebac6');
  ctx.fillStyle = fg; ctx.beginPath();
  ctx.moveTo(0, -74); ctx.quadraticCurveTo(15, -58, 16, -22); ctx.quadraticCurveTo(16, 28, 8, 64);
  ctx.quadraticCurveTo(0, 72, -8, 64); ctx.quadraticCurveTo(-16, 28, -16, -22); ctx.quadraticCurveTo(-15, -58, 0, -74);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(40,55,75,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#f2762e'; ctx.fillRect(-16, 18, 32, 7); // cheatline
  // canopy with sky reflection and a visible pilot helmet
  const cg = ctx.createLinearGradient(0, -52, 0, -8);
  cg.addColorStop(0, '#bfe6ff'); cg.addColorStop(0.55, '#3a7ab8'); cg.addColorStop(1, '#1d4a78');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, -30, 10.5, 23, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c894'; ctx.beginPath(); ctx.arc(0, -26, 5.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#d8452e'; ctx.beginPath(); ctx.arc(0, -28.5, 5.8, 3.14, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(-4, -42, 3, 9, 0.35, 0, 7); ctx.fill();
  // exhausts, cargo pod, landing gear hints
  ctx.fillStyle = '#5a6672'; ctx.fillRect(-19, -14, 5, 12); ctx.fillRect(14, -14, 5, 12);
  ctx.fillStyle = '#20405e'; ctx.beginPath(); ctx.ellipse(0, 34, 9, 15, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 10px system-ui'; ctx.fillText('✉', 0, 38);
  // blurred prop disc at the nose
  ctx.save(); ctx.translate(0, -76); ctx.scale(1, 0.30);
  ctx.fillStyle = 'rgba(30,40,55,0.20)'; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,55,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 33, s.time * 31, s.time * 31 + 4.4); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#2c3440'; ctx.beginPath(); ctx.ellipse(0, -76, 6, 4.5, 0, 0, 7); ctx.fill();
  // nav lights + strobe
  const blink = (s.time * 1.4) % 1 < 0.12;
  for (const [x, col] of [[-129, '#ff4040'], [129, '#38e06a']]) {
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 15;
    ctx.beginPath(); ctx.arc(x, 8, 4.2, 0, 7); ctx.fill(); }
  ctx.shadowBlur = 0;
  if (blink) { ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(0, 68, 4.5, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
  ctx.restore();
}

export function drawScene(ctx, s) {
  const cam = camera(s);
  ctx.save();
  if (s.shake > 0.02) ctx.translate((Math.random() - 0.5) * s.shake * 15, (Math.random() - 0.5) * s.shake * 11);
  drawSky(ctx, s, cam);
  drawTerrain(ctx, s, cam);
  drawRunway(ctx, s, cam);
  const props = s.props.filter(pr => pr.z > s.plane.z - 70 && pr.z < s.plane.z + 2100).sort((a, b) => b.z - a.z);
  for (const pr of props) drawProp(ctx, s, cam, pr);
  drawObjectives(ctx, s, cam);
  // particles and floating score text
  for (const pt of s.particles) { const p = project(cam, pt.x, pt.y, pt.z); if (!p) continue;
    ctx.globalAlpha = clamp(pt.life, 0, 1); ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(pt.size * p.k * 1.5, 1, 7), 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of s.floaters) { const p = project(cam, f.x, f.y, f.z); if (!p) continue;
    ctx.globalAlpha = clamp(f.life, 0, 1); ctx.font = `800 ${clamp(p.k * 30, 15, 34)}px system-ui`;
    ctx.fillStyle = f.color; ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 7;
    ctx.fillText(f.text, p.x, p.y); ctx.shadowBlur = 0; }
  ctx.globalAlpha = 1;
  drawCloudsAndSkyLife(ctx, s, cam);
  drawPlane(ctx, s, cam);
  if (s.def.phase === 'storm') { // rain streaks slanting with the crosswind
    ctx.strokeStyle = 'rgba(200,220,240,0.45)'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 0; i < 130; i++) { const x = (hash2(i, (s.time * 3) | 0) * (W + 200) - 100 + s.time * 260) % (W + 200) - 100;
      const y = (hash2(i, 31) * H + s.time * 900) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 7 - s.windX * 0.35, y + 21); }
    ctx.stroke(); }
  ctx.restore();
  if (s.flash > 0.02) { ctx.fillStyle = `rgba(255,246,220,${s.flash * 0.55})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,10,22,0.38)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
