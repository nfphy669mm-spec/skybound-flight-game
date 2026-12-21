// SKYBOUND POST — campaign data: 6 sorties over 5 named islands, 4 day phases plus a storm and a
// night run, 8 achievements and a 6-item upgrade hangar. Everything here is implemented in world.js.
export const W = 1280, H = 800;
export const PHASES = {
  dawn:  { sky:['#274b86','#5f9fd4','#f2b879','#ffd9a3'], sun:'#ffd98a', sunY:0.34, fog:'rgba(247,201,139,', amb:0.92 },
  noon:  { sky:['#1f6fd6','#4fa8e8','#a8dcf5','#e8f7ff'], sun:'#fff6d8', sunY:0.16, fog:'rgba(190,228,250,', amb:1.0 },
  golden:{ sky:['#33438a','#b85a3e','#ee9a4e','#ffcf8f'], sun:'#ffb35c', sunY:0.40, fog:'rgba(242,166,90,', amb:0.9 },
  storm: { sky:['#232c3d','#3d4a5e','#5d6d80','#8a97a5'], sun:'#cfd8e0', sunY:0.22, fog:'rgba(110,125,140,', amb:0.72 },
  night: { sky:['#050a1e','#0d1b3e','#1c3464','#2c4a7a'], sun:'#e8eefc', sunY:0.18, fog:'rgba(40,70,125,', amb:0.78 },
  sunrise:{ sky:['#2a3578','#7a4a96','#e87a52','#ffc98f'], sun:'#ffc478', sunY:0.38, fog:'rgba(242,140,106,', amb:0.95 },
};
// objectives: ring = fly through the glowing hoop, cargo = drop a crate (SPACE) into the ground
// target, photo = line up a beacon tower and press C. The finale ends with a runway landing.
export const SORTIES = [
  { name:'Dawn Post', island:'Coral Cay', phase:'dawn', wind:2, ringR:34, plan:['ring','ring','ring','ring','ring','ring','ring','ring'],
    brief:'First light over Coral Cay. Thread 8 mail rings along the coast — gentle air, big hoops.' },
  { name:'Harbor Photographer', island:'Port Azure', phase:'noon', wind:4, ringR:31,
    plan:['photo','ring','photo','ring','photo','photo','ring','photo'],
    brief:'The Gazette wants 5 beacon photos over Port Azure. Press C when a tower fills your reticle.' },
  { name:'Crosswind Cargo', island:'Ternwick Isles', phase:'golden', wind:11, ringR:29,
    plan:['cargo','ring','cargo','ring','cargo','cargo','ring','cargo','ring'],
    brief:'Golden hour, gusting crosswind. Drop 5 mail crates (SPACE) into the painted target circles.' },
  { name:'Storm Runner', island:'Gullspire', phase:'storm', wind:17, ringR:27,
    plan:['ring','ring','ring','ring','ring','ring','ring','ring','ring','ring'],
    brief:'A squall is swallowing Gullspire. 10 rings in rain and turbulence — watch hull and fuel.' },
  { name:'Night Mail', island:'Lantern Reef', phase:'night', wind:7, ringR:28,
    plan:['cargo','photo','ring','cargo','ring','photo','cargo','ring','photo','cargo','ring'],
    brief:'Lantern Reef by moonlight: 4 cargo drops, 3 photos, 4 rings. Follow the lit beacons.' },
  { name:'Sunrise Homecoming', island:'Coral Cay', phase:'sunrise', wind:6, ringR:26, landing:true,
    plan:['ring','ring','cargo','ring','ring','ring','ring'],
    brief:'Home to Coral Cay at sunrise. Clear the course, then land on runway 09 — slow, centred, gentle.' },
];
export const UPGRADES = [
  { id:'engine', name:'Turbo Engine', desc:'+18% top speed and climb', icon:'⚙' },
  { id:'tank', name:'Long-Range Tank', desc:'+45% fuel capacity', icon:'⛽' },
  { id:'hull', name:'Reinforced Hull', desc:'+40 max hull, repaired free', icon:'🛡' },
  { id:'rings', name:'Wide-Guide Rings', desc:'Rings count from 30% wider', icon:'◎' },
  { id:'chute', name:'Cargo Parachutes', desc:'Crates fall slower, score x2', icon:'🪂' },
  { id:'lens', name:'Telephoto Lens', desc:'Photos count from twice as far', icon:'📷' },
];
export const ACHIEVEMENTS = [
  { id:'first-ring', name:'First Thread', desc:'Fly through your first ring' },
  { id:'combo5', name:'On a Roll', desc:'Chain a x5 ring combo' },
  { id:'bullseye', name:'Bullseye Postie', desc:'Land a crate near a target centre' },
  { id:'shutter', name:'Shutterbug', desc:'Take your first beacon photo' },
  { id:'storm', name:'Storm Runner', desc:'Finish the Gullspire squall' },
  { id:'night', name:'Night Owl', desc:'Finish the Lantern Reef night run' },
  { id:'greased', name:'Greased It', desc:'Touch down gently on runway 09' },
  { id:'ace', name:'Island Ace', desc:'Complete all 6 sorties' },
];
export const CONTROLS = [
  ['Steer / climb / dive', 'W A S D or arrow keys, or move the mouse'],
  ['Boost / brake', 'SHIFT boost · CTRL or B brake (brake to land!)'],
  ['Drop cargo / photo', 'SPACE or click drops a crate · C takes a photo'],
  ['Pause · mute · restart', 'P or ESC · M · R'],
];
