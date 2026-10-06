/**
 * Web Audio Synthesizer for Zelda: Echoes of Wisdom
 * Features retro/modern procedural sound effects and procedural ambient theme.
 */

class SoundSystem {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private bgmPlaying: boolean = false;
  private bgmTimer: number | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;

  constructor() {
    // Lazy initialize on first interaction to abide by browser autoplay policies
  }

  private init() {
    if (!this.ctx) {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtxClass();
      
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.8;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.7;
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.25;
      this.bgmGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.8, this.ctx.currentTime);
    }
    if (muted && this.bgmPlaying) {
      this.stopBgm();
    }
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public play(type: 'echo' | 'hit' | 'switch' | 'win' | 'recall' | 'gameover' | 'shoot' | 'boss_roar' | 'secret' | 'explosion' | 'sword_slash' | 'transform' | 'crystal' | 'splash') {
    if (this.isMuted) return;
    try {
      this.init();
      if (!this.ctx || !this.sfxGain) return;
      const now = this.ctx.currentTime;

      switch (type) {
        case 'explosion': {
          // Deep noise and boom
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);
          gain.gain.setValueAtTime(0.4, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(now + 0.35);
          break;
        }

        case 'sword_slash': {
          // Sharp metallic sword slash
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(800, now);
          osc.frequency.exponentialRampToValueAtTime(150, now + 0.12);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(now + 0.12);
          break;
        }

        case 'transform': {
          // Magical swordfighter powerup fanfare
          [440, 554.37, 659.25, 880].forEach((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.05);
            gain.gain.setValueAtTime(0.25, now + idx * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.05 + 0.25);
            osc.connect(gain);
            gain.connect(this.sfxGain!);
            osc.start(now + idx * 0.05);
            osc.stop(now + idx * 0.05 + 0.25);
          });
          break;
        }

        case 'crystal': {
          // High crystal ping (E6 -> B6)
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1318.5, now);
          osc.frequency.setValueAtTime(1975.5, now + 0.08);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.005, now + 0.28);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(now + 0.28);
          break;
        }

        case 'splash': {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(320, now);
          osc.frequency.exponentialRampToValueAtTime(120, now + 0.15);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(now + 0.15);
          break;
        }
        case 'echo': {
          // Shimmering Tri Wand arpeggio (C6 -> E6 -> G6 -> B6)
          const notes = [1046.5, 1318.5, 1567.98, 1975.53];
          notes.forEach((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.04);
            gain.gain.setValueAtTime(0.2, now + idx * 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.18);
            osc.connect(gain);
            gain.connect(this.sfxGain!);
            osc.start(now + idx * 0.04);
            osc.stop(now + idx * 0.04 + 0.2);
          });
          break;
        }

        case 'recall': {
          // Desummoning swoosh down
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(800, now);
          osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(now + 0.15);
          break;
        }

        case 'hit': {
          // Snappy impact sound
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(180, now);
          osc.frequency.linearRampToValueAtTime(45, now + 0.12);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(now + 0.12);
          break;
        }

        case 'shoot': {
          // Spear projectile whoosh
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(400, now);
          osc.frequency.exponentialRampToValueAtTime(120, now + 0.1);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(now + 0.1);
          break;
        }

        case 'switch': {
          // Satisfying stone plate click
          const osc1 = this.ctx.createOscillator();
          const gain1 = this.ctx.createGain();
          osc1.type = 'square';
          osc1.frequency.setValueAtTime(523.25, now); // C5
          gain1.gain.setValueAtTime(0.12, now);
          gain1.gain.linearRampToValueAtTime(0.01, now + 0.08);
          osc1.connect(gain1);
          gain1.connect(this.sfxGain);
          osc1.start(now);
          osc1.stop(now + 0.08);

          const osc2 = this.ctx.createOscillator();
          const gain2 = this.ctx.createGain();
          osc2.type = 'square';
          osc2.frequency.setValueAtTime(659.25, now + 0.08); // E5
          gain2.gain.setValueAtTime(0.12, now + 0.08);
          gain2.gain.linearRampToValueAtTime(0.01, now + 0.22);
          osc2.connect(gain2);
          gain2.connect(this.sfxGain);
          osc2.start(now + 0.08);
          osc2.stop(now + 0.22);
          break;
        }

        case 'secret': {
          // Classic Zelda mystery solved arpeggio: G, F#, D#, A, G#, E, G#, C
          const freqs = [783.99, 739.99, 622.25, 440.0, 415.3, 329.63, 415.3, 523.25];
          freqs.forEach((f, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, now + idx * 0.07);
            gain.gain.setValueAtTime(0.18, now + idx * 0.07);
            gain.gain.exponentialRampToValueAtTime(0.005, now + idx * 0.07 + 0.12);
            osc.connect(gain);
            gain.connect(this.sfxGain!);
            osc.start(now + idx * 0.07);
            osc.stop(now + idx * 0.07 + 0.13);
          });
          break;
        }

        case 'win': {
          // Victory fanfare
          const notes = [
            { f: 523.25, d: 0.12 }, // C5
            { f: 587.33, d: 0.12 }, // D5
            { f: 659.25, d: 0.12 }, // E5
            { f: 698.46, d: 0.12 }, // F5
            { f: 783.99, d: 0.25 }, // G5
            { f: 1046.5, d: 0.45 }, // C6
          ];
          let offset = 0;
          notes.forEach(note => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(note.f, now + offset);
            gain.gain.setValueAtTime(0.22, now + offset);
            gain.gain.exponentialRampToValueAtTime(0.005, now + offset + note.d);
            osc.connect(gain);
            gain.connect(this.sfxGain!);
            osc.start(now + offset);
            osc.stop(now + offset + note.d);
            offset += note.d * 0.85;
          });
          break;
        }

        case 'boss_roar': {
          // Deep rumble
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(80, now);
          osc.frequency.linearRampToValueAtTime(30, now + 0.4);
          gain.gain.setValueAtTime(0.35, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
          osc.connect(gain);
          gain.connect(this.sfxGain);
          osc.start(now);
          osc.stop(now + 0.4);
          break;
        }

        case 'gameover': {
          const notes = [392.0, 369.99, 349.23, 311.13];
          notes.forEach((f, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, now + idx * 0.18);
            gain.gain.setValueAtTime(0.18, now + idx * 0.18);
            gain.gain.linearRampToValueAtTime(0.01, now + idx * 0.18 + 0.22);
            osc.connect(gain);
            gain.connect(this.sfxGain!);
            osc.start(now + idx * 0.18);
            osc.stop(now + idx * 0.18 + 0.25);
          });
          break;
        }
      }
    } catch {
      // Audio context might be restricted before gesture
    }
  }

  /**
   * Procedural relaxing fantasy ambient arpeggio theme (Hyrule Overworld / Fairy theme vibes)
   */
  public toggleBgm(): boolean {
    if (this.bgmPlaying) {
      this.stopBgm();
      return false;
    } else {
      this.startBgm();
      return true;
    }
  }

  public isBgmActive(): boolean {
    return this.bgmPlaying;
  }

  public startBgm() {
    if (this.bgmPlaying || this.isMuted) return;
    this.init();
    this.bgmPlaying = true;

    // Harmonic scale (Pentatonic / Lydian magical progression in F / Dm)
    const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
    const chords = [
      [261.63, 329.63, 392.00], // C
      [220.00, 261.63, 329.63], // Am
      [174.61, 220.00, 261.63], // F
      [196.00, 246.94, 293.66], // G
    ];

    let chordIndex = 0;
    let step = 0;

    const playStep = () => {
      if (!this.bgmPlaying || !this.ctx || !this.bgmGain) return;

      const now = this.ctx.currentTime;
      const currentChord = chords[chordIndex];

      // Play soft bass pad on chord change
      if (step === 0) {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'sine';
        bassOsc.frequency.setValueAtTime(currentChord[0] / 2, now);
        bassGain.gain.setValueAtTime(0.08, now);
        bassGain.gain.linearRampToValueAtTime(0.04, now + 1.2);
        bassGain.gain.linearRampToValueAtTime(0.001, now + 1.8);
        bassOsc.connect(bassGain);
        bassGain.connect(this.bgmGain);
        bassOsc.start(now);
        bassOsc.stop(now + 1.9);
      }

      // Play harp-like bell note
      const noteFreq = (step % 2 === 0)
        ? currentChord[Math.floor(Math.random() * currentChord.length)] * 2
        : scale[Math.floor(Math.random() * scale.length)];

      const noteOsc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      noteOsc.type = 'triangle';
      noteOsc.frequency.setValueAtTime(noteFreq, now);
      noteGain.gain.setValueAtTime(0.07, now);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      noteOsc.connect(noteGain);
      noteGain.connect(this.bgmGain);
      noteOsc.start(now);
      noteOsc.stop(now + 0.5);

      step++;
      if (step >= 8) {
        step = 0;
        chordIndex = (chordIndex + 1) % chords.length;
      }

      this.bgmTimer = window.setTimeout(playStep, 260);
    };

    playStep();
  }

  public stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundManager = new SoundSystem();
