// Keyboard + mouse input. WASD/arrows steer, SHIFT boosts, CTRL/B brakes, SPACE drops cargo,
// C photographs, P/ESC pauses, M mutes, R restarts. Moving the mouse also steers: the plane
// banks and climbs toward the pointer. Clicks are reported for menus and cargo drops.
export class Input {
  constructor(canvas, W, H) {
    this.keys = new Set(); this.mx = W / 2; this.my = H / 2; this.mouseSteer = false;
    this.clicks = []; this.pressed = new Set(); this.W = W; this.H = H;
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k); this.mouseSteer = false;
    });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      this.mx = (e.clientX - r.left) / r.width * W; this.my = (e.clientY - r.top) / r.height * H;
      this.mouseSteer = true;
    });
    canvas.addEventListener('mousedown', e => {
      const r = canvas.getBoundingClientRect();
      this.clicks.push({ x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H });
    });
    canvas.addEventListener('touchstart', e => { const t = e.touches[0], r = canvas.getBoundingClientRect();
      this.mx = (t.clientX - r.left) / r.width * W; this.my = (t.clientY - r.top) / r.height * H; this.mouseSteer = true; }, { passive: true });
    canvas.addEventListener('touchmove', e => { const t = e.touches[0], r = canvas.getBoundingClientRect();
      this.mx = (t.clientX - r.left) / r.width * W; this.my = (t.clientY - r.top) / r.height * H; }, { passive: true });
  }
  down(...ks) { return ks.some(k => this.keys.has(k)); }
  wasPressed(...ks) { return ks.some(k => this.pressed.has(k)); }
  axis() { // {bank -1..1, climb -1..1, boost, brake}
    let bank = (this.down('d', 'arrowright') ? 1 : 0) - (this.down('a', 'arrowleft') ? 1 : 0);
    let climb = (this.down('w', 'arrowup') ? 1 : 0) - (this.down('s', 'arrowdown') ? 1 : 0);
    if (!bank && !climb && this.mouseSteer) {
      bank = Math.max(-1, Math.min(1, (this.mx / this.W - 0.5) * 2.4));
      climb = Math.max(-1, Math.min(1, (0.46 - this.my / this.H) * 2.6));
      if (Math.abs(bank) < 0.08) bank = 0; if (Math.abs(climb) < 0.08) climb = 0;
    }
    return { bank, climb, boost: this.down('shift'), brake: this.down('control', 'b') };
  }
  endFrame() { this.pressed.clear(); this.clicks.length = 0; }
}
