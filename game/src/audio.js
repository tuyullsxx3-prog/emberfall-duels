// Procedural WebAudio: card flips, ember crackle, clashes and fanfares.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.15, freq = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  flip() { this.noise(0.12, 0.12, 2400); this.tone(660, 0.08, 'triangle', 0.05, 880); }
  play() { this.flip(); this.tone(196, 0.25, 'triangle', 0.18, 147); }
  summon() { this.tone(262, 0.3, 'sawtooth', 0.06, 523); this.noise(0.2, 0.08, 700); }
  attack() { this.noise(0.16, 0.2, 500); this.tone(140, 0.2, 'square', 0.1, 70); }
  hurt() { this.tone(220, 0.25, 'sawtooth', 0.14, 110); }
  heal() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.1, null, i * 0.09)); }
  spell() { this.tone(880, 0.4, 'sine', 0.12, 220); this.noise(0.35, 0.1, 1800); }
  death() { this.noise(0.4, 0.16, 300); this.tone(98, 0.45, 'triangle', 0.16, 49); }
  turn() { this.tone(392, 0.18, 'triangle', 0.1); this.tone(587, 0.22, 'triangle', 0.1, null, 0.1); }
  error() { this.tone(160, 0.15, 'square', 0.08, 120); }
  victory() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.16, null, i * 0.13)); }
  defeat() { [392, 370, 349, 262].forEach((f, i) => this.tone(f, 0.6, 'triangle', 0.15, null, i * 0.18)); }
}
