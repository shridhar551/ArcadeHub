export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicEnabled = false;
    this.musicTimer = null;
    this.step = 0;
    this.notes = [196, 246.94, 293.66, 329.63, 392, 493.88, 440, 329.63];
  }

  configure({ enabled, music }) {
    this.enabled = Boolean(enabled);
    this.musicEnabled = Boolean(music);
    if (this.musicEnabled && this.enabled) this.startMusic();
    else this.stopMusic();
  }

  ensureContext() {
    if (!this.enabled) return null;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  tone(frequency, duration = 0.12, type = "sine", gainLevel = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainLevel, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  click() {
    this.tone(420, 0.06, "triangle", 0.045);
  }

  move() {
    this.tone(260, 0.045, "sine", 0.03);
  }

  score() {
    this.tone(520, 0.08, "triangle", 0.06);
    this.tone(760, 0.1, "sine", 0.045, 0.04);
  }

  wrong() {
    this.tone(180, 0.12, "sawtooth", 0.035);
    this.tone(130, 0.14, "sawtooth", 0.028, 0.07);
  }

  win() {
    [392, 523.25, 659.25, 783.99].forEach((note, index) => {
      this.tone(note, 0.18, "triangle", 0.06, index * 0.08);
    });
  }

  gameOver() {
    [330, 247, 196].forEach((note, index) => {
      this.tone(note, 0.16, "sine", 0.05, index * 0.09);
    });
  }

  startMusic() {
    if (this.musicTimer || !this.enabled || !this.musicEnabled) return;
    this.ensureContext();
    const playStep = () => {
      if (!this.enabled || !this.musicEnabled || document.hidden) return;
      const note = this.notes[this.step % this.notes.length];
      this.tone(note, 0.28, "sine", 0.018);
      this.tone(note * 1.5, 0.16, "triangle", 0.01, 0.12);
      this.step += 1;
    };
    playStep();
    this.musicTimer = window.setInterval(playStep, 520);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
