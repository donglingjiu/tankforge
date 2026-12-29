export type SfxKind = 'fire' | 'hit' | 'enemyDie' | 'playerDie' | 'baseDown' | 'powerup' | 'stage';

// B11: WebAudio 8-bit 合成音效装置 — 零素材依赖, 方波/噪声 + 指数包络
export class AudioManager {
    private ctx: AudioContext | null = null;
    private muted = false;

    constructor(private volume: number) {}

    private ensureCtx(): AudioContext | null {
        if (this.muted) return null;
        if (!this.ctx) {
            const AC = window.AudioContext || (window as any).webkitAudioContext;
            if (!AC) return null;
            this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended') void this.ctx.resume();
        return this.ctx;
    }

    private beep(freq: number, dur: number, vol: number, type: OscillatorType = 'square', slide = 0, delay = 0): void {
        const ctx = this.ensureCtx();
        if (!ctx) return;
        const t0 = ctx.currentTime + delay;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, t0);
        if (slide !== 0) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
        g.gain.setValueAtTime(vol * this.volume, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t0);
        o.stop(t0 + dur);
    }

    private noise(dur: number, vol: number, delay = 0): void {
        const ctx = this.ensureCtx();
        if (!ctx) return;
        const t0 = ctx.currentTime + delay;
        const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol * this.volume, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        src.connect(g);
        g.connect(ctx.destination);
        src.start(t0);
    }

    play(kind: SfxKind): void {
        switch (kind) {
            case 'fire':      this.beep(880, 0.08, 0.18, 'square', -500); break;
            case 'hit':       this.noise(0.06, 0.18); break;
            case 'enemyDie':  this.noise(0.25, 0.32); this.beep(220, 0.22, 0.2, 'sawtooth', -150); break;
            case 'playerDie': this.noise(0.45, 0.45); this.beep(150, 0.4, 0.22, 'sawtooth', -110); break;
            case 'baseDown':  this.noise(0.8, 0.5); this.beep(100, 0.75, 0.28, 'sawtooth', -60); break;
            case 'powerup':   this.beep(660, 0.09, 0.18); this.beep(990, 0.12, 0.18, 'square', 0, 0.09); break;
            case 'stage': this.beep(440, 0.12, 0.15); this.beep(554, 0.12, 0.15, 'square', 0, 0.12); this.beep(659, 0.12, 0.15, 'square', 0, 0.24); this.beep(880, 0.2, 0.18, 'square', 0, 0.36); break;
        }
    }

    setMuted(m: boolean): void { this.muted = m; } // D7:静音状态恢复
    toggleMute(): boolean { this.muted = !this.muted; return this.muted; }
}
