// Dawnledger Lake — every sound is synthesized live with WebAudio: no files, no network, just oscillators and noise.

export class LakeSoundboard {
  constructor() {
    this.context = null;
    this.muted = false;
    this.reelClickAt = 0;
  }

  wakeAudioOnFirstGesture() {
    if (this.context) { if (this.context.state === 'suspended') this.context.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.context = new AC();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  toneSweep(fromHz, toHz, seconds, type, volume, delay = 0) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + seconds + 0.02);
  }

  noiseBurst(seconds, filterHz, volume, delay = 0) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = filterHz;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
  }

  playCastWhoosh() { this.noiseBurst(0.35, 900, 0.18); this.toneSweep(300, 700, 0.3, 'sine', 0.05); }
  playLureSplash(big = false) { this.noiseBurst(big ? 0.5 : 0.28, big ? 700 : 1200, big ? 0.4 : 0.25); this.toneSweep(520, 180, 0.22, 'sine', 0.1); }
  playBitePlip() { this.toneSweep(900, 1400, 0.09, 'sine', 0.22); this.toneSweep(1200, 1800, 0.1, 'sine', 0.18, 0.1); }
  playHookSet() { this.toneSweep(200, 90, 0.16, 'square', 0.14); this.noiseBurst(0.2, 600, 0.3); }
  playReelClicks(intensity) {
    const now = performance.now();
    if (now - this.reelClickAt < 90 - intensity * 50) return;
    this.reelClickAt = now;
    this.toneSweep(1600, 1200, 0.03, 'square', 0.05 + intensity * 0.06);
  }
  playLineStrainCreak() { this.toneSweep(140, 220, 0.18, 'sawtooth', 0.05); }
  playLineSnap() { this.noiseBurst(0.12, 3000, 0.4); this.toneSweep(800, 120, 0.3, 'sawtooth', 0.16); }
  playCatchChime(rarityRank) {
    const base = 523 + rarityRank * 60;
    [1, 1.25, 1.5, 2].forEach((step, i) => this.toneSweep(base * step, base * step, 0.35, 'triangle', 0.16, i * 0.09));
    if (rarityRank >= 3) [2.5, 3].forEach((step, i) => this.toneSweep(base * step, base * step, 0.5, 'sine', 0.12, 0.36 + i * 0.12));
  }
  playCoinClink() { this.toneSweep(1900, 1900, 0.07, 'square', 0.08); this.toneSweep(2500, 2500, 0.12, 'square', 0.07, 0.06); }
  playShopBell() { this.toneSweep(1320, 1320, 0.4, 'sine', 0.14); this.toneSweep(1980, 1980, 0.3, 'sine', 0.08, 0.02); }
  playDayEndHorn(won) {
    if (won) [392, 523, 659, 784].forEach((hz, i) => this.toneSweep(hz, hz, 0.5, 'triangle', 0.18, i * 0.16));
    else [392, 330, 262].forEach((hz, i) => this.toneSweep(hz, hz * 0.97, 0.55, 'triangle', 0.16, i * 0.22));
  }
  playDawnBirdsong() {
    for (let i = 0; i < 5; i++) {
      const at = i * 0.28 + Math.random() * 0.1;
      this.toneSweep(2400 + Math.random() * 800, 3200, 0.09, 'sine', 0.035, at);
    }
  }
}
