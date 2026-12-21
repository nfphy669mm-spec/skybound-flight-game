// Procedural WebAudio: engine hum pitched by airspeed, wind noise, ring chimes that climb with
// your combo, cargo thuds, camera shutter, warning beeps and a little fanfare. No audio files.
export class Sound {
  constructor() { this.ctx = null; this.muted = false; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(c.destination);
    this.engine = c.createOscillator(); this.engine.type = 'sawtooth'; this.engine.frequency.value = 70;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
    this.engine.connect(lp).connect(this.engineGain).connect(this.master); this.engine.start();
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.wind = c.createBufferSource(); this.wind.buffer = buf; this.wind.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
    this.windGain = c.createGain(); this.windGain.gain.value = 0;
    this.wind.connect(bp).connect(this.windGain).connect(this.master); this.wind.start();
  }
  setFlight(speed01, flying) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(55 + speed01 * 95, t, 0.1);
    this.engineGain.gain.setTargetAtTime(this.muted || !flying ? 0 : 0.05 + speed01 * 0.05, t, 0.15);
    this.windGain.gain.setTargetAtTime(this.muted || !flying ? 0 : speed01 * speed01 * 0.10, t, 0.2);
  }
  tone(freq, dur = 0.18, type = 'sine', vol = 0.22, delay = 0, slide = 0) {
    if (!this.ctx || this.muted) return; const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  ring(combo) { const base = 660 * Math.pow(1.059, Math.min(combo, 12)); this.tone(base, .22, 'sine', .25); this.tone(base * 1.5, .3, 'sine', .18, .06); }
  miss() { this.tone(220, .3, 'triangle', .2, 0, -110); }
  drop() { this.tone(900, .5, 'sine', .12, 0, -650); }
  thud(good) { this.tone(good ? 180 : 90, .25, 'triangle', .3, 0, -60); if (good) this.tone(880, .2, 'sine', .2, .08); }
  shutter() { this.tone(2400, .05, 'square', .12); this.tone(1600, .07, 'square', .12, .07); }
  pickup() { this.tone(520, .12, 'sine', .2); this.tone(780, .18, 'sine', .2, .08); }
  warn() { this.tone(1180, .12, 'square', .08); }
  crash() { this.tone(70, .5, 'sawtooth', .35, 0, -40); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .35, 'triangle', .24, i * .13)); }
  click() { this.tone(700, .06, 'sine', .15); }
}
