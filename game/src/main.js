// SKYBOUND POST — chase-view island air-mail flight game. Fly 6 sorties over 5 named islands:
// thread glowing rings, drop mail crates into target circles, photograph beacon towers, ride out
// a storm and a night run, pick a hangar upgrade between sorties, and finish with a judged runway
// landing at sunrise. Keyboard (WASD/arrows, SHIFT, CTRL, SPACE, C) and mouse steering, procedural
// WebAudio, deterministic ?seed= courses and ?shot= screenshot scenes. No libraries, no network.
import { W, H, UPGRADES, ACHIEVEMENTS } from './config.js';
import { makeCampaign, makeSortie, step, toast } from './world.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawBriefing, drawUpgrades, drawEnd, drawPause } from './hud.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { makeShot } from './shots.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const status = document.getElementById('status');
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
}
addEventListener('resize', resize); resize();

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');
const input = new Input(canvas, W, H);
const sound = new Sound();
let campaign = makeCampaign();
let state = makeSortie(campaign, seed);
let screen = 'title'; // title | briefing | play | pause | upgrade | end
let choices = [], victory = false, frozen = false;

if (shot) { const made = makeShot(shot, campaign, seed); state = made.state; screen = made.screen; frozen = true; }

function startCampaign() { campaign = makeCampaign(); state = makeSortie(campaign, seed); screen = 'briefing'; }
function nextSortie() {
  campaign.sortie++;
  if (campaign.sortie >= 6) { victory = true; screen = 'end'; saveBest(); return; }
  state = makeSortie(campaign, seed); screen = 'briefing';
}
function saveBest() {
  if (campaign.score > campaign.best) { campaign.best = campaign.score;
    try { localStorage.setItem('skybound-best', String(campaign.best)); } catch {} }
}
function offerUpgrades() {
  const pool = UPGRADES.filter(u => !campaign.upgrades[u.id]);
  const rng = makeRng(seed * 31 + campaign.sortie * 977);
  choices = [...pool].sort(() => rng() - 0.5).slice(0, 3);
  if (!choices.length) { nextSortie(); return; }
  screen = 'upgrade';
}
function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'ring') sound.ring(e.combo);
    else if (e.type === 'miss' || e.type === 'cargo-miss' || e.type === 'photo-fail') sound.miss();
    else if (e.type === 'drop') sound.drop();
    else if (e.type === 'cargo-hit') sound.thud(e.bull);
    else if (e.type === 'photo') sound.shutter();
    else if (e.type === 'pickup') sound.pickup();
    else if (e.type === 'warn') sound.warn();
    else if (e.type === 'crash') sound.crash();
    else if (e.type === 'landed') sound.fanfare();
    else if (e.type === 'achievement') { const a = ACHIEVEMENTS.find(x => x.id === e.id);
      if (a) toast(state, a.name, a.desc); sound.fanfare(); }
  }
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  ctx.fillStyle = '#0b1626'; ctx.fillRect(-W, -H, W * 3, H * 3);

  if (!frozen) {
    const click = input.clicks[0];
    if (click || input.wasPressed('enter', ' ')) sound.unlock();
    if (input.wasPressed('m')) { sound.muted = !sound.muted; status.textContent = sound.muted ? 'Sound off' : 'Sound on'; }
    if (screen === 'title') {
      // gentle attract flight behind the menu
      step(state, campaign, { bank: Math.sin(now / 2600) * 0.4, climb: Math.sin(now / 3400) * 0.25, boost: false, brake: false }, dt);
      if (state.plane.z > 2600 || state.over) state = makeSortie(campaign, seed);
      if (input.wasPressed('enter', ' ') || click) { sound.click(); startCampaign(); }
    } else if (screen === 'briefing') {
      if (input.wasPressed('enter', ' ') || click) { sound.click(); screen = 'play'; }
    } else if (screen === 'play') {
      if (input.wasPressed('p', 'escape')) screen = 'pause';
      else if (input.wasPressed('r')) { state = makeSortie(campaign, seed); screen = 'briefing'; }
      else {
        const axis = input.axis();
        const events = step(state, campaign, { ...axis,
          drop: input.wasPressed(' ') || !!click, photo: input.wasPressed('c') }, dt);
        handleEvents(events);
        status.textContent = `Sortie ${state.sortieIdx + 1}, score ${campaign.score}`;
        if (state.over === 'complete') { saveBest(); sound.fanfare();
          if (state.sortieIdx >= 5) { victory = true; screen = 'end'; } else offerUpgrades(); }
        else if (state.over) { saveBest(); victory = false; screen = 'end'; }
      }
    } else if (screen === 'pause') {
      if (input.wasPressed('p', 'escape', 'enter') || click) screen = 'play';
    } else if (screen === 'upgrade') {
      let pick = -1;
      if (input.wasPressed('1')) pick = 0; if (input.wasPressed('2')) pick = 1; if (input.wasPressed('3')) pick = 2;
      if (click) choices.forEach((_, i) => { const x = W / 2 - 470 + i * 320;
        if (click.x > x && click.x < x + 300 && click.y > 272 && click.y < 522) pick = i; });
      if (pick >= 0 && choices[pick]) { campaign.upgrades[choices[pick].id] = 1; sound.pickup(); nextSortie(); }
    } else if (screen === 'end') {
      if (input.wasPressed('enter', ' ') || click) { sound.click(); victory = false; startCampaign(); }
    }
    sound.setFlight(state.plane.speed / 150, screen === 'play');
    input.endFrame();
  }

  drawScene(ctx, state);
  if (screen === 'title') drawTitle(ctx, state, campaign);
  else if (screen === 'briefing') { drawHud(ctx, state, campaign); drawBriefing(ctx, state); }
  else if (screen === 'play') drawHud(ctx, state, campaign);
  else if (screen === 'pause') { drawHud(ctx, state, campaign); drawPause(ctx); }
  else if (screen === 'upgrade') { drawHud(ctx, state, campaign); drawUpgrades(ctx, state, campaign, choices); }
  else if (screen === 'end') { drawHud(ctx, state, campaign); drawEnd(ctx, state, campaign, victory); }
}
requestAnimationFrame(frame);
