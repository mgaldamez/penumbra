// AudioManager — sonido retro procedural con Web Audio API.

type Ctx = AudioContext;

function noteFreq(semi: number): number {
  // semi relativo a A4 (440Hz): 0 = A4, -12 = A3, +12 = A5
  return 440 * Math.pow(2, semi / 12);
}

export class AudioManager {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicMode: 'menu' | 'level' | 'boss' = 'menu';

  private ensure(): Ctx {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Debe llamarse tras un gesto del usuario para desbloquear el audio. */
  unlock(): void {
    this.ensure();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slideTo?: number,
  ): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    }
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, lowpass = 1200): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  // ---- SFX ----
  shoot(weapon: string): void {
    this.ensure();
    switch (weapon) {
      case 'laser':
        this.tone(1400, 0.09, 'square', 0.18, 500);
        break;
      case 'flame':
        this.noise(0.12, 0.16, 900);
        break;
      case 'rocket':
        this.tone(220, 0.25, 'sawtooth', 0.22, 80);
        this.noise(0.1, 0.1, 2000);
        break;
      case 'spread':
        this.tone(700, 0.08, 'square', 0.18, 300);
        break;
      default:
        this.tone(880, 0.07, 'square', 0.18, 420);
    }
  }

  jump(): void {
    this.ensure();
    this.tone(300, 0.16, 'triangle', 0.2, 620);
  }

  damage(): void {
    this.ensure();
    this.tone(180, 0.22, 'sawtooth', 0.25, 70);
    this.noise(0.15, 0.18, 900);
  }

  explosion(): void {
    this.ensure();
    this.noise(0.4, 0.35, 700);
    this.tone(90, 0.4, 'triangle', 0.3, 30);
  }

  pickup(): void {
    this.ensure();
    const notes = [660, 880, 1320];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.09, 'square', 0.18), i * 70);
    });
  }

  lifeUp(): void {
    this.ensure();
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.12, 'square', 0.2), i * 90);
    });
  }

  bossRoar(): void {
    this.ensure();
    this.tone(70, 0.8, 'sawtooth', 0.3, 40);
    this.noise(0.6, 0.2, 400);
  }

  // ---- Música (secuenciador simple) ----
  startMusic(mode: 'menu' | 'level' | 'boss'): void {
    this.ensure();
    if (this.musicMode === mode && this.musicTimer !== null) return;
    this.musicMode = mode;
    this.musicStep = 0;
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    const stepMs = mode === 'boss' ? 130 : 165;
    this.musicTimer = window.setInterval(() => this.playStep(), stepMs);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playStep(): void {
    if (!this.ctx || !this.musicGain) return;
    const s = this.musicStep % 32;
    const bass = this.bassLine()[s % this.bassLine().length];
    const lead = this.leadLine()[s % this.leadLine().length];
    this.playNote(bass.freq, 0.16, 'triangle', 0.5);
    if (lead !== null) this.playNote(lead.freq, 0.14, 'square', 0.22);
    this.musicStep++;
  }

  private bassLine(): { freq: number }[] {
    if (this.musicMode === 'boss') {
      const seq = [0, 0, 5, 0, 0, 8, 0, 3].map((s) => ({ freq: noteFreq(-24 + s) }));
      return seq;
    }
    if (this.musicMode === 'menu') {
      const seq = [-24, -24, -19, -24, -24, -17, -19, -22].map((s) => ({
        freq: noteFreq(s),
      }));
      return seq;
    }
    // nivel: riff tenso en La menor
    const seq = [-24, -24, -12, -24, -24, -19, -24, -22].map((s) => ({
      freq: noteFreq(s),
    }));
    return seq;
  }

  private leadLine(): { freq: number }[] | (null | { freq: number })[] {
    if (this.musicMode === 'menu') {
      return [0, null, 3, 7, 5, 3, null, 2].map((s) =>
        s === null ? null : { freq: noteFreq(-12 + s) },
      );
    }
    if (this.musicMode === 'boss') {
      return [0, null, null, 1, 0, null, 3, null].map((s) =>
        s === null ? null : { freq: noteFreq(-12 + s) },
      );
    }
    return [0, null, null, 3, null, 2, null, -2].map((s) =>
      s === null ? null : { freq: noteFreq(-12 + s) },
    );
  }

  private playNote(freq: number, dur: number, type: OscillatorType, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}
