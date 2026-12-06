// Procedurally synthesised sound effects and optional ambient music.
// No audio files are shipped — every sound is generated with the Web Audio API.

export type Sfx = 'click' | 'hover' | 'confirm' | 'cancel' | 'error' | 'notify' | 'age' | 'money' | 'spend' | 'achievement'
  | 'promotion' | 'birth' | 'wedding' | 'death' | 'good' | 'bad' | 'big' | 'neutral' | 'tick' | 'win' | 'lose' | 'graduate' | 'birthday';

type Channel = 'ui' | 'events' | 'minigame';
const CHANNEL: Record<Sfx, Channel> = {
  click: 'ui', hover: 'ui', confirm: 'ui', cancel: 'ui', error: 'ui', notify: 'events', age: 'events', money: 'events', spend: 'events',
  achievement: 'events', promotion: 'events', birth: 'events', wedding: 'events', death: 'events', good: 'events', bad: 'events', big: 'events',
  neutral: 'events', tick: 'minigame', win: 'minigame', lose: 'minigame', graduate: 'events', birthday: 'events',
};

export interface Volumes { master: number; ui: number; events: number; minigame: number; music: number }

class AudioEngine {
  ctx: AudioContext | null = null;
  out: GainNode | null = null;
  vol: Volumes = { master: 0.7, ui: 0.5, events: 0.8, minigame: 0.7, music: 0 };
  last: Record<string, number> = {};
  musicNodes: { stop: () => void } | null = null;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    const comp = this.ctx.createDynamicsCompressor(); // prevents clipping when sounds overlap
    comp.threshold.value = -14; comp.ratio.value = 6;
    this.out = this.ctx.createGain();
    this.out.gain.value = 1;
    this.out.connect(comp).connect(this.ctx.destination);
    return this.ctx;
  }

  setVolumes(v: Volumes): void {
    this.vol = { ...v };
    if (this.vol.music > 0 && this.vol.master > 0) this.startMusic();
    else this.stopMusic();
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number, glide?: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(this.out!);
    o.start(start);
    o.stop(start + dur + 0.02);
  }

  private noise(start: number, dur: number, gain: number, hp = 1200): void {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(this.out!);
    src.start(start);
  }

  play(name: Sfx): void {
    const v = this.vol.master * this.vol[CHANNEL[name]];
    if (v <= 0.001) return;
    const now = performance.now();
    if (now - (this.last[name] ?? 0) < (name === 'hover' ? 60 : 45)) return; // de-duplicate rapid repeats
    this.last[name] = now;
    const ctx = this.ensure();
    if (!ctx || !this.out) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime + 0.005;
    const g = 0.22 * v;
    const notes = (fs: number[], step: number, dur: number, type: OscillatorType = 'triangle', gm = 1) => fs.forEach((f, i) => this.tone(f, t + i * step, dur, type, g * gm));
    switch (name) {
      case 'click': this.tone(880, t, 0.05, 'triangle', g * 0.5); break;
      case 'hover': this.tone(1320, t, 0.025, 'sine', g * 0.15); break;
      case 'confirm': notes([660, 990], 0.06, 0.12); break;
      case 'cancel': notes([660, 440], 0.06, 0.12); break;
      case 'error': this.tone(180, t, 0.18, 'square', g * 0.35); this.tone(150, t + 0.08, 0.18, 'square', g * 0.3); break;
      case 'notify': notes([880, 1175], 0.08, 0.25, 'sine'); break;
      case 'age': this.noise(t, 0.12, g * 0.2, 3000); this.tone(330, t, 0.12, 'sine', g * 0.5, 520); notes([659, 880, 1175], 0.055, 0.3, 'triangle', 0.7); break;
      case 'money': notes([1319, 1568, 2093], 0.045, 0.12, 'square', 0.35); break;
      case 'spend': notes([784, 587], 0.05, 0.1, 'triangle', 0.6); break;
      case 'good': notes([587, 880], 0.07, 0.22, 'sine'); break;
      case 'bad': notes([330, 247], 0.1, 0.35, 'sine', 0.9); break;
      case 'neutral': this.tone(523, t, 0.15, 'sine', g * 0.5); break;
      case 'big': case 'promotion': case 'graduate': notes([523, 659, 784, 1047], 0.09, 0.4, 'triangle'); break;
      case 'achievement': notes([784, 988, 1175, 1568], 0.08, 0.5, 'triangle'); this.noise(t + 0.3, 0.3, g * 0.15, 5000); break;
      case 'birth': notes([1047, 1319, 1568, 2093], 0.12, 0.6, 'sine', 0.7); break;
      case 'wedding': notes([523, 659, 784, 659, 1047], 0.14, 0.6, 'sine', 0.8); break;
      case 'death': notes([220, 262, 330], 0.25, 1.6, 'sine', 0.7); break;
      case 'tick': this.tone(1500, t, 0.03, 'square', g * 0.25); break;
      case 'win': notes([659, 784, 1047], 0.08, 0.3, 'triangle'); break;
      case 'birthday': notes([784, 784, 880, 784, 1047, 988], 0.11, 0.42, 'triangle', 0.8); this.noise(t + 0.6, 0.35, g * 0.12, 6000); break;
      case 'lose': notes([392, 311], 0.12, 0.4, 'sine'); break;
    }
  }

  startMusic(): void {
    if (this.musicNodes) return;
    const ctx = this.ensure();
    if (!ctx || !this.out) return;
    const master = ctx.createGain();
    master.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    master.connect(lp).connect(this.out);
    const chords = [[220, 277.2, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 329.6]];
    let i = 0;
    let stopped = false;
    const playChord = () => {
      if (stopped) return;
      const t = ctx.currentTime;
      for (const f of chords[i % chords.length]!) {
        for (const det of [-3, 3]) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = f; o.detune.value = det;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.05, t + 2.5);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 8.5);
          o.connect(g).connect(master);
          o.start(t); o.stop(t + 9);
        }
      }
      i++;
    };
    master.gain.linearRampToValueAtTime(this.vol.master * this.vol.music * 0.6, ctx.currentTime + 3);
    playChord();
    const iv = setInterval(playChord, 7000);
    this.musicNodes = { stop: () => { stopped = true; clearInterval(iv); try { master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1); } catch { /* ignore */ } setTimeout(() => master.disconnect(), 1200); } };
  }

  stopMusic(): void {
    this.musicNodes?.stop();
    this.musicNodes = null;
  }
}

export const audio = new AudioEngine();
