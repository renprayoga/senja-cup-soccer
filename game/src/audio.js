// All sound is synthesised live with WebAudio — no audio files, no network.
// Kick thump, referee whistle, crowd roar and UI clicks.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone({ freq, end, dur, type = 'sine', vol = 0.4, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(1, end), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  _noise({ dur, vol = 0.3, freq = 900, q = 0.7, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start(t0);
  }

  click() { this._tone({ freq: 660, end: 440, dur: 0.07, type: 'triangle', vol: 0.2 }); }
  kick(power = 1) { this._tone({ freq: 150, end: 55, dur: 0.12, vol: 0.35 * power }); this._noise({ dur: 0.06, vol: 0.12, freq: 500 }); }
  bounce() { this._tone({ freq: 220, end: 140, dur: 0.06, vol: 0.15 }); }
  whistle(times = 1) {
    for (let i = 0; i < times; i += 1) {
      this._tone({ freq: 2350, dur: 0.22, type: 'square', vol: 0.12, when: i * 0.3 });
      this._tone({ freq: 2480, dur: 0.22, type: 'square', vol: 0.08, when: i * 0.3 });
    }
  }
  cheer(big = false) {
    this._noise({ dur: big ? 2.2 : 1.1, vol: big ? 0.5 : 0.3, freq: 1100, q: 0.4 });
    this._noise({ dur: 0.7, vol: 0.2, freq: 2400, q: 0.5, when: 0.08 });
  }
  goalHorn() {
    this._tone({ freq: 392, dur: 0.5, type: 'sawtooth', vol: 0.16 });
    this._tone({ freq: 523, dur: 0.5, type: 'sawtooth', vol: 0.16, when: 0.05 });
    this.cheer(true);
  }
}
