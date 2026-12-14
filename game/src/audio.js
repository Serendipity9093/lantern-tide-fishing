// Every sound is synthesised live with WebAudio: no audio files, nothing to load.
// Waves breathe underneath; the bite, the singing line and the catch each have a voice.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.creakOsc = null;
    this.creakGain = null;
  }

  /** Browsers only allow audio after a gesture, so the bank wakes on first input. */
  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaves();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, filterFreq, gain = 0.2, delay = 0, type = 'lowpass') {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  startWaves() {
    const len = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = this.ctx.createGain();
    g.gain.value = 0.16;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    lfo.start();
  }

  cast() { this.noise(0.45, 1600, 0.12, 0, 'bandpass'); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, big ? 900 : 1300, big ? 0.32 : 0.18); this.tone(big ? 180 : 260, 0.18, 'sine', 0.08, 90); }
  nibble() { this.tone(620, 0.07, 'sine', 0.07, 480); }
  take() { this.tone(880, 0.12, 'triangle', 0.22); this.tone(1320, 0.16, 'triangle', 0.2, null, 0.07); this.splash(false); }
  hook() { this.tone(520, 0.14, 'triangle', 0.2, 980); }
  reelClick() { this.noise(0.03, 3200, 0.05, 0, 'highpass'); }
  snap() { this.tone(1400, 0.2, 'sawtooth', 0.16, 120); this.noise(0.2, 2400, 0.14, 0, 'highpass'); }
  coin() { this.tone(1180, 0.09, 'square', 0.06); this.tone(1760, 0.14, 'square', 0.06, null, 0.06); }
  buy() { this.coin(); this.tone(880, 0.16, 'triangle', 0.12, null, 0.12); }
  denied() { this.tone(190, 0.18, 'square', 0.08, 150); }
  fanfare(rarity = 1) {
    const base = [523, 659, 784, 1046, 1318];
    const notes = base.slice(0, 2 + rarity);
    notes.forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.16, null, i * 0.09));
    if (rarity >= 4) this.tone(1568, 0.6, 'sine', 0.14, null, notes.length * 0.09);
    this.splash(true);
  }

  /** The line sings as tension climbs: pitch and volume follow the meter. */
  setCreak(tension01) {
    if (!this.ctx) return;
    if (tension01 <= 0.55) {
      if (this.creakGain) this.creakGain.gain.value = 0;
      return;
    }
    if (!this.creakOsc) {
      this.creakOsc = this.ctx.createOscillator();
      this.creakOsc.type = 'sawtooth';
      this.creakGain = this.ctx.createGain();
      this.creakGain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 9;
      this.creakOsc.connect(filter).connect(this.creakGain).connect(this.master);
      this.creakOsc.start();
    }
    const t = this.ctx.currentTime;
    this.creakOsc.frequency.setTargetAtTime(700 + tension01 * 1500, t, 0.05);
    this.creakGain.gain.setTargetAtTime((tension01 - 0.55) * 0.14, t, 0.05);
  }
}
