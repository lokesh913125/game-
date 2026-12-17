// Tiny procedural audio engine (no asset files): SFX, engine hum, rain, lo-fi music
export class Audio {
  constructor() { this.ctx = null; this.sfxOn = true; this.musicOn = true; this.engineKind = null; }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.7; this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.musicGain = c.createGain(); this.musicGain.gain.value = this.musicOn ? 0.16 : 0; this.musicGain.connect(this.master);
    // noise buffer
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    // engine: two detuned saws through a low-pass
    this.engGain = c.createGain(); this.engGain.gain.value = 0;
    this.engFilter = c.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 600;
    this.engOsc1 = c.createOscillator(); this.engOsc1.type = 'sawtooth';
    this.engOsc2 = c.createOscillator(); this.engOsc2.type = 'square';
    this.engOsc1.connect(this.engFilter); this.engOsc2.connect(this.engFilter);
    this.engFilter.connect(this.engGain); this.engGain.connect(this.sfx);
    this.engOsc1.start(); this.engOsc2.start();
    // heli thump: noise through bandpass, amplitude-modulated
    const hn = c.createBufferSource(); hn.buffer = buf; hn.loop = true;
    this.heliFilter = c.createBiquadFilter(); this.heliFilter.type = 'lowpass'; this.heliFilter.frequency.value = 300;
    this.heliAM = c.createGain(); this.heliAM.gain.value = 0;
    this.heliLFO = c.createOscillator(); this.heliLFO.frequency.value = 0;
    const lfoGain = c.createGain(); lfoGain.gain.value = 0.5; this.heliLFO.connect(lfoGain); lfoGain.connect(this.heliAM.gain);
    this.heliOut = c.createGain(); this.heliOut.gain.value = 0;
    hn.connect(this.heliFilter); this.heliFilter.connect(this.heliAM); this.heliAM.connect(this.heliOut); this.heliOut.connect(this.sfx);
    hn.start(); this.heliLFO.start();
    // rain + city ambience
    const rn = c.createBufferSource(); rn.buffer = buf; rn.loop = true;
    const rf = c.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1500;
    this.rainGain = c.createGain(); this.rainGain.gain.value = 0;
    rn.connect(rf); rf.connect(this.rainGain); this.rainGain.connect(this.sfx); rn.start();
    const an = c.createBufferSource(); an.buffer = buf; an.loop = true;
    const af = c.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 250;
    this.ambGain = c.createGain(); this.ambGain.gain.value = 0.05;
    an.connect(af); af.connect(this.ambGain); this.ambGain.connect(this.sfx); an.start();
    this.startMusic();
  }

  setSfx(on) { this.sfxOn = on; if (this.sfx) this.sfx.gain.value = on ? 1 : 0; }
  setMusic(on) { this.musicOn = on; if (this.musicGain) this.musicGain.gain.value = on ? 0.16 : 0; }

  tone(freq, dur, type = 'sine', vol = 0.3, when = 0, slide = 0) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, vol = 0.3, freq = 1000, type = 'bandpass', when = 0) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.ctx || !this.sfxOn) return;
    switch (name) {
      case 'coin': this.tone(988, 0.08, 'square', 0.12); this.tone(1319, 0.25, 'square', 0.12, 0.07); break;
      case 'cash': this.noise(0.12, 0.25, 3000, 'highpass'); this.tone(1568, 0.3, 'triangle', 0.2, 0.05); this.tone(2093, 0.35, 'triangle', 0.15, 0.12); break;
      case 'buy': this.tone(660, 0.08, 'triangle', 0.2); this.tone(880, 0.15, 'triangle', 0.2, 0.06); break;
      case 'click': this.tone(1200, 0.04, 'square', 0.06); break;
      case 'error': this.tone(200, 0.18, 'sawtooth', 0.15); this.tone(150, 0.25, 'sawtooth', 0.15, 0.12); break;
      case 'pickup': this.tone(523, 0.08, 'triangle', 0.2); this.tone(784, 0.15, 'triangle', 0.2, 0.07); break;
      case 'eat': for (let k = 0; k < 3; k++) this.noise(0.06, 0.2, 800, 'bandpass', k * 0.12); break;
      case 'jump': this.tone(300, 0.15, 'sine', 0.12, 0, 300); break;
      case 'door': this.noise(0.1, 0.3, 400, 'lowpass'); this.tone(120, 0.1, 'sine', 0.3, 0.02); break;
      case 'crash': this.noise(0.35, 0.6, 500, 'lowpass'); this.tone(90, 0.3, 'sawtooth', 0.2); break;
      case 'bell': this.tone(880, 1.5, 'sine', 0.2); this.tone(1760, 1.2, 'sine', 0.08); break;
      case 'heliStart': this.tone(80, 1.2, 'sawtooth', 0.15, 0, 120); break;
      case 'levelup': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.18, i * 0.09)); break;
      case 'achieve': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.3, 'square', 0.08, i * 0.08)); break;
      case 'spin': for (let k = 0; k < 10; k++) this.tone(400 + k * 60, 0.05, 'square', 0.05, k * 0.08); break;
      case 'jackpot': for (let k = 0; k < 12; k++) this.tone([1047, 1319, 1568][k % 3], 0.12, 'square', 0.1, k * 0.08); break;
    }
  }

  setEngine(kind, frac) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const car = kind === 'car' || kind === 'scooter';
    const base = kind === 'scooter' ? 90 : 55;
    this.engGain.gain.setTargetAtTime(car && this.sfxOn ? 0.05 + frac * 0.06 : 0, t, 0.1);
    this.engOsc1.frequency.setTargetAtTime(base + frac * (kind === 'scooter' ? 220 : 160), t, 0.1);
    this.engOsc2.frequency.setTargetAtTime((base + frac * 160) * 0.5, t, 0.1);
    this.engFilter.frequency.setTargetAtTime(400 + frac * 1600, t, 0.1);
    const heli = kind === 'heli';
    this.heliOut.gain.setTargetAtTime(heli && this.sfxOn ? 0.5 * frac + 0.02 : 0, t, 0.2);
    this.heliLFO.frequency.setTargetAtTime(heli ? 4 + frac * 14 : 0, t, 0.2);
  }
  setRain(a) { if (this.ctx) this.rainGain.gain.setTargetAtTime(a * 0.12, this.ctx.currentTime, 0.5); }

  // gentle lo-fi loop built from chords + pentatonic melody
  startMusic() {
    const c = this.ctx, chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]];
    const scale = [440, 493.9, 554.4, 659.3, 740, 880];
    let step = 0;
    const beat = 0.42;
    const sched = () => {
      if (!this.ctx) return;
      const t0 = c.currentTime + 0.1;
      for (let b = 0; b < 8; b++) {
        const t = t0 + b * beat, bar = Math.floor((step + b) / 8) % 4, ch = chords[bar];
        if ((step + b) % 8 === 0) ch.forEach(f => this.pad(f, beat * 8, t));
        if ((step + b) % 2 === 0) this.mtone(ch[0] / 2, beat * 1.6, 'triangle', 0.25, t);
        if (Math.random() < 0.45) this.mtone(scale[(Math.random() * scale.length) | 0], beat * 0.9, 'sine', 0.13, t + (Math.random() < 0.3 ? beat / 2 : 0));
        if ((step + b) % 4 === 2) this.mnoise(0.05, 0.12, t);
      }
      step += 8;
    };
    sched();
    this.musicTimer = setInterval(sched, beat * 8 * 1000);
  }
  mtone(freq, dur, type, vol, t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + dur + 0.05);
  }
  pad(freq, dur, t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = (Math.random() - 0.5) * 12;
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + dur + 0.1);
  }
  mnoise(dur, vol, t) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = 'highpass'; f.frequency.value = 6000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.musicGain); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
}
