// Custom retro audio synthesizer using the Web Audio API
// No assets are needed; everything is synthesized dynamically.

class SoundSystem {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private currentBgmNodes: { nodes: AudioNode[]; intervalId?: any } | null = null;
  private isBgmPlaying: boolean = false;

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend();
      }
    } else {
      if (this.ctx) {
        this.ctx.resume();
      }
    }
    return this.isMuted;
  }

  public getMuteStatus() {
    return this.isMuted;
  }

  // Play a retro laser sound effect
  public playShoot(type: 'balanced' | 'heavy' | 'homing' = 'balanced') {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'heavy') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.25);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'homing') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      // Balanced/Standard
      osc.type = 'square';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  public playEnemyShoot() {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Play dynamic white noise explosion sound
  public playExplosion(intensity: 'small' | 'large' | 'boss' = 'small') {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    const duration = intensity === 'boss' ? 1.5 : intensity === 'large' ? 0.6 : 0.25;
    const gainValue = intensity === 'boss' ? 0.4 : intensity === 'large' ? 0.25 : 0.15;

    // Create a buffer filled with noise
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    const now = ctx.currentTime;
    if (intensity === 'boss') {
      filter.frequency.setValueAtTime(300, now);
      filter.frequency.exponentialRampToValueAtTime(30, now + duration);
    } else if (intensity === 'large') {
      filter.frequency.setValueAtTime(500, now);
      filter.frequency.exponentialRampToValueAtTime(50, now + duration);
    } else {
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(80, now + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noiseNode.start(now);
    noiseNode.stop(now + duration);

    // Also inject low pitch crunch osc for heavy impact
    if (intensity === 'boss' || intensity === 'large') {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, now);
      osc.frequency.exponentialRampToValueAtTime(10, now + duration);
      oscGain.gain.setValueAtTime(gainValue * 0.5, now);
      oscGain.gain.exponentialRampToValueAtTime(0.01, now + duration);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }
  }

  // Play crisp player damage sound
  public playPlayerHit() {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.setValueAtTime(220, now + 0.05);
    osc.frequency.setValueAtTime(80, now + 0.1);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Upgrade or capsule pickup sound (musical arpeggio)
  public playPowerup() {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    const now = ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C major chord up

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = freq;

      const triggerTime = now + idx * 0.05;
      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(0.15, triggerTime);
      gain.gain.exponentialRampToValueAtTime(0.001, triggerTime + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(triggerTime);
      osc.stop(triggerTime + 0.15);
    });
  }

  // Screen-sweeping bomb sound
  public playBomb() {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    const now = ctx.currentTime;
    const duration = 2.0;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(40, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 1.0);
    osc.frequency.exponentialRampToValueAtTime(20, now + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(50, now);
    filter.frequency.exponentialRampToValueAtTime(3000, now + 1.0);
    filter.frequency.exponentialRampToValueAtTime(100, now + duration);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);

    // Also add noise swell for intense scale
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
       data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.2, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(100, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(1500, now + 0.8);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
  }

  // Play warning beep sound when HP or Shield is low
  public playHpWarning() {
    const ctx = this.initCtx();
    if (!ctx || this.isMuted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = 880; // High A note

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Play awesome synthetic space loop music!
  public startBgm() {
    if (this.isBgmPlaying) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    this.isBgmPlaying = true;
    let step = 0;

    // Simple bassline & lead synth sequences
    // Chords: Am, F, C, G (Classic energetic chord progression)
    const chords = [
      [110.00, 220.00], // A
      [87.31, 174.61],  // F
      [130.81, 261.63], // C
      [98.00, 196.00],  // G
    ];

    const melodyAm = [440, 494.88, 523.25, 587.33, 659.25, 587.33, 523.25, 494.88];
    const melodyF  = [349.23, 392.00, 440.00, 523.25, 440.00, 392.00, 349.23, 392.00];
    const melodyC  = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33];
    const melodyG  = [392.00, 440.00, 493.88, 587.33, 493.88, 440.00, 392.00, 440.00];
    const melodies = [melodyAm, melodyF, melodyC, melodyG];

    const playStep = () => {
      if (!this.isBgmPlaying || this.isMuted) return;

      const chordIdx = Math.floor(step / 8) % 4;
      const noteIdx = step % 8;

      const now = ctx.currentTime;

      // 1. Bass Node
      if (noteIdx % 2 === 0) {
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'triangle';
        const bassFreq = chords[chordIdx][noteIdx === 0 ? 0 : 1];
        bassOsc.frequency.setValueAtTime(bassFreq, now);

        bassGain.gain.setValueAtTime(0.12, now);
        bassGain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

        bassOsc.connect(bassGain);
        bassGain.connect(ctx.destination);
        bassOsc.start(now);
        bassOsc.stop(now + 0.25);
      }

      // 2. High Arpeggio / Melody Node
      // Plays on key beats to keep energetic pace
      if (noteIdx % 2 === 1 || noteIdx === 0) {
        const leadOsc = ctx.createOscillator();
        const leadGain = ctx.createGain();
        leadOsc.type = 'sine';
        const pitch = melodies[chordIdx][noteIdx];
        leadOsc.frequency.setValueAtTime(pitch, now);

        leadGain.gain.setValueAtTime(0.05, now);
        leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        leadOsc.connect(leadGain);
        leadGain.connect(ctx.destination);
        leadOsc.start(now);
        leadOsc.stop(now + 0.15);
      }

      // 3. Synth drum - Hi-hat noise burst on off-beats
      if (noteIdx % 4 === 2) {
        const bufferSize = ctx.sampleRate * 0.04;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const hatNode = ctx.createBufferSource();
        hatNode.buffer = buffer;

        const hatFilter = ctx.createBiquadFilter();
        hatFilter.type = 'highpass';
        hatFilter.frequency.setValueAtTime(7000, now);

        const hatGain = ctx.createGain();
        hatGain.gain.setValueAtTime(0.015, now);
        hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

        hatNode.connect(hatFilter);
        hatFilter.connect(hatGain);
        hatGain.connect(ctx.destination);

        hatNode.start(now);
        hatNode.stop(now + 0.04);
      }

      // 4. Synth drum - Bass Drum on beats 0 and 4
      if (noteIdx % 4 === 0) {
        const kickOsc = ctx.createOscillator();
        const kickGain = ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(120, now);
        kickOsc.frequency.exponentialRampToValueAtTime(40, now + 0.12);

        kickGain.gain.setValueAtTime(0.18, now);
        kickGain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

        kickOsc.connect(kickGain);
        kickGain.connect(ctx.destination);
        kickOsc.start(now);
        kickOsc.stop(now + 0.12);
      }

      step++;
    };

    // Keep active loop running every 135ms (roughly 110 BPM eighth notes)
    const intervalId = setInterval(playStep, 135);
    this.currentBgmNodes = { nodes: [], intervalId };
  }

  public stopBgm() {
    this.isBgmPlaying = false;
    if (this.currentBgmNodes) {
      if (this.currentBgmNodes.intervalId) {
        clearInterval(this.currentBgmNodes.intervalId);
      }
      this.currentBgmNodes = null;
    }
  }
}

export const sfx = new SoundSystem();
