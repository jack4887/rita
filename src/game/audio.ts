// Procedural 16-bit retro Web Audio synthesizer

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(m: boolean) {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0
  ) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, volume = 0.08, delay = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  public playJump() {
    this.tone(240, 560, 0.12, 'triangle', 0.15);
    this.tone(360, 680, 0.09, 'square', 0.035);
  }

  public playLand(strength = 1) {
    const v = Math.min(1, Math.max(0.25, strength));
    this.noise(0.06, 420 + v * 280, 0.08 * v);
    this.tone(110, 55, 0.06, 'sine', 0.08 * v);
  }

  public playFlip(upward = true) {
    if (upward) {
      this.tone(210, 640, 0.16, 'triangle', 0.13);
      this.tone(320, 820, 0.14, 'sine', 0.09, 0.02);
    } else {
      this.tone(620, 200, 0.16, 'triangle', 0.13);
      this.tone(760, 290, 0.14, 'sine', 0.09, 0.02);
    }
    this.noise(0.08, 1400, 0.035);
  }

  public playPad() {
    this.tone(340, 760, 0.12, 'square', 0.05);
    this.tone(510, 1020, 0.14, 'triangle', 0.11, 0.02);
  }

  public playSpring() {
    this.tone(220, 880, 0.22, 'triangle', 0.16);
    this.tone(330, 660, 0.14, 'sine', 0.09, 0.03);
  }

  public playStar() {
    this.tone(587.33, 587.33, 0.1, 'triangle', 0.13, 0);
    this.tone(783.99, 783.99, 0.1, 'triangle', 0.13, 0.06);
    this.tone(1046.5, 1046.5, 0.22, 'triangle', 0.15, 0.12);
    this.tone(1174.66, 1567.98, 0.18, 'sine', 0.06, 0.14);
  }

  public playCrystal() {
    this.tone(660, 990, 0.12, 'sine', 0.12, 0);
    this.tone(990, 1320, 0.16, 'triangle', 0.1, 0.05);
  }

  public playSwitch(on: boolean) {
    if (on) {
      this.tone(392, 587.33, 0.11, 'square', 0.05);
      this.tone(587.33, 784, 0.15, 'triangle', 0.11, 0.04);
    } else {
      this.tone(523, 330, 0.11, 'triangle', 0.09);
    }
  }

  public playCrumble() {
    this.noise(0.14, 650, 0.08);
    this.tone(160, 80, 0.12, 'triangle', 0.06);
  }

  public playCheckpoint() {
    this.tone(523.25, 523.25, 0.12, 'triangle', 0.12, 0);
    this.tone(659.25, 659.25, 0.12, 'triangle', 0.12, 0.08);
    this.tone(783.99, 783.99, 0.25, 'triangle', 0.13, 0.16);
  }

  public playCrateThud() {
    this.noise(0.08, 360, 0.1);
    this.tone(98, 48, 0.09, 'sine', 0.12);
  }

  public playDeath() {
    this.noise(0.18, 900, 0.11);
    this.tone(320, 110, 0.22, 'sawtooth', 0.07);
    this.tone(180, 70, 0.2, 'triangle', 0.1, 0.04);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.08, 0.16, 0.24, 0.36, 0.44];
    notes.forEach((n, idx) => {
      this.tone(n, n, idx === notes.length - 1 ? 0.38 : 0.14, 'triangle', 0.14, times[idx]);
    });
    this.tone(523.25, 523.25, 0.38, 'sine', 0.08, 0.44);
  }

  public playClick() {
    this.tone(520, 620, 0.05, 'triangle', 0.07);
  }

  public playPlace() {
    this.tone(380, 500, 0.05, 'triangle', 0.06);
  }

  public playErase() {
    this.tone(280, 180, 0.05, 'triangle', 0.05);
  }
}

export const sound = new SoundEngine();
