/* Таверна Судьбы — процедурная музыка и звуки (WebAudio, без аудиофайлов). */
(function () {
  const T = globalThis.TOF;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Темы: аккорды (midi корня + ступени), темп, характер
  const THEMES = {
    tavern: { bpm: 92, prog: [[50, 'm'], [46, 'M'], [48, 'M'], [45, 'm']], scale: [0, 2, 3, 5, 7, 9, 10], drums: 'soft', lead: 0.55 },
    battle: { bpm: 124, prog: [[45, 'm'], [41, 'M'], [43, 'M'], [40, 'M']], scale: [0, 2, 3, 5, 7, 8, 11], drums: 'battle', lead: 0.4 },
    boss: { bpm: 108, prog: [[38, 'm'], [39, 'M'], [38, 'm'], [37, 'M']], scale: [0, 1, 3, 5, 7, 8, 10], drums: 'boss', lead: 0.3 },
    map: { bpm: 80, prog: [[43, 'M'], [40, 'm'], [36, 'M'], [38, 'M']], scale: [0, 2, 4, 5, 7, 9, 11], drums: 'none', lead: 0.6 },
  };
  const CH = { m: [0, 3, 7, 12], M: [0, 4, 7, 12] };

  class Audio {
    constructor() {
      this.ctx = null;
      this.music = true;
      this.sfx = true;
      this.theme = null;
      this.step = 0;
      this.nextT = 0;
      this.timer = null;
      this.suspended = false;
      this.mel = 0;
    }
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const c = (this.ctx = new AC());
        this.master = c.createGain(); this.master.gain.value = 0.8;
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
        this.master.connect(comp); comp.connect(c.destination);
        this.mBus = c.createGain(); this.mBus.gain.value = this.music ? 0.32 : 0; this.mBus.connect(this.master);
        this.sBus = c.createGain(); this.sBus.gain.value = this.sfx ? 0.7 : 0; this.sBus.connect(this.master);
        // реверб «каменный зал»
        this.rev = c.createConvolver(); this.rev.buffer = this.impulse(2.4); const rg = c.createGain(); rg.gain.value = 0.35;
        this.rev.connect(rg); rg.connect(this.master);
        this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended' && !this.suspended && !this.allOff) this.ctx.resume();
    }
    impulse(sec) {
      const c = this.ctx, len = c.sampleRate * sec, b = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      return b;
    }
    setMusic(on) { this.music = on; if (this.mBus) this.mBus.gain.setTargetAtTime(on ? 0.32 : 0, this.ctx.currentTime, 0.2); }
    setSfx(on) { this.sfx = on; if (this.sBus) this.sBus.gain.setTargetAtTime(on ? 0.7 : 0, this.ctx.currentTime, 0.05); }
    // Пауза платформы (реклама, сворачивание вкладки)
    pause() { this.suspended = true; if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
    resume() { this.suspended = false; if (this.ctx && this.ctx.state === 'suspended' && !this.allOff) this.ctx.resume(); }
    // звук выключен полностью: аудиодвижок останавливается, а не просто молчит
    setAllOff(off) { this.allOff = off; if (!this.ctx) return; if (off) this.ctx.suspend(); else if (!this.suspended) this.ctx.resume(); }

    /* ---------- музыка ---------- */
    play(name) {
      if (this.theme === name) return;
      this.theme = name;
      if (!this.ctx) return;
      this.step = 0;
      this.nextT = this.ctx.currentTime + 0.1;
      if (!this.timer) this.timer = setInterval(() => this.tick(), 30);
    }
    tick() {
      if (!this.ctx || !this.theme || this.ctx.state !== 'running') return;
      const th = THEMES[this.theme];
      const s16 = 60 / th.bpm / 4;
      while (this.nextT < this.ctx.currentTime + 0.15) { this.sched(th, this.step, this.nextT, s16); this.nextT += s16; this.step++; }
    }
    sched(th, st, t, s16) {
      const bar = Math.floor(st / 16) % th.prog.length, pos = st % 16;
      const [root, q] = th.prog[bar];
      const ch = CH[q];
      if (pos === 0 || pos === 8) this.bass(mtof(root - 12), t, s16 * 7);
      if (pos === 0) this.pad(ch.map((x) => mtof(root + 12 + x)), t, s16 * 16);
      // переборы «лютни»
      const arp = th.drums === 'battle' ? [0, 1, 2, 3, 2, 1, 2, 3] : [0, 2, 1, 3, 2, 1, 3, 2];
      if (pos % 2 === 0) this.pluck(mtof(root + 12 + ch[arp[(pos / 2) % 8]] + (pos >= 8 && th.drums !== 'boss' ? 12 : 0)), t, 0.09);
      // мелодия — случайное блуждание по ладу
      if (pos % 4 === 0 && Math.random() < th.lead) {
        this.mel = Math.max(-3, Math.min(9, this.mel + [-2, -1, 1, 2, 0][Math.floor(Math.random() * 5)]));
        const deg = ((this.mel % 7) + 7) % 7, oct = Math.floor(this.mel / 7);
        this.flute(mtof(root + 24 + th.scale[deg] + 12 * oct), t, s16 * (Math.random() < 0.4 ? 6 : 3));
      }
      // ударные
      const d = th.drums;
      if (d === 'soft') { if (pos === 0 || pos === 10) this.drum(t, 0.25, 90); if (pos === 4 || pos === 12) this.shaker(t, 0.05); }
      if (d === 'battle') { if (pos % 4 === 0) this.drum(t, 0.5, 70); if (pos === 4 || pos === 12) this.snare(t, 0.22); if (pos % 2 === 1) this.shaker(t, 0.04); }
      if (d === 'boss') { if (pos === 0 || pos === 3 || pos === 8 || pos === 11) this.drum(t, 0.6, 55); if (pos === 12) this.snare(t, 0.3); }
    }
    env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
    voice(type, f, t, dur, peak, bus, filt, rev) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = f;
      let n = o;
      if (filt) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(filt[0], t); fl.frequency.exponentialRampToValueAtTime(filt[1], t + dur); o.connect(fl); n = fl; }
      n.connect(g); g.connect(bus); if (rev) g.connect(this.rev);
      this.env(g, t, 0.005, peak, dur);
      o.start(t); o.stop(t + dur + 0.05);
      return o;
    }
    pluck(f, t, v) { this.voice('triangle', f, t, 0.5, v, this.mBus, [3200, 500], true); this.voice('sine', f * 2, t, 0.25, v * 0.3, this.mBus, null, false); }
    bass(f, t, d) { this.voice('triangle', f, t, Math.min(d, 1.4), 0.22, this.mBus, [900, 200], false); }
    pad(fs, t, d) {
      const c = this.ctx;
      fs.slice(0, 3).forEach((f) => {
        const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 12;
        fl.type = 'lowpass'; fl.frequency.value = 700;
        o.connect(fl); fl.connect(g); g.connect(this.mBus); g.connect(this.rev);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.018, t + d * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + d);
        o.start(t); o.stop(t + d + 0.1);
      });
    }
    flute(f, t, d) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5.2; lg.gain.value = f * 0.006;
      lfo.connect(lg); lg.connect(o.frequency);
      o.connect(g); g.connect(this.mBus); g.connect(this.rev);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.06); g.gain.setValueAtTime(0.07, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.2);
      o.start(t); lfo.start(t); o.stop(t + d + 0.3); lfo.stop(t + d + 0.3);
    }
    noise(t, dur, peak, type, freq, bus, q) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
      s.connect(f); f.connect(g); g.connect(bus || this.sBus);
      this.env(g, t, 0.003, peak, dur);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
      return f;
    }
    drum(t, v, f0) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(f0 * 2, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.18);
      o.connect(g); g.connect(this.mBus); this.env(g, t, 0.004, v, 0.3);
      o.start(t); o.stop(t + 0.4);
    }
    snare(t, v) { this.noise(t, 0.16, v, 'bandpass', 1800, this.mBus, 0.8); }
    shaker(t, v) { this.noise(t, 0.05, v, 'highpass', 7000, this.mBus); }

    /* ---------- звуковые эффекты ---------- */
    sfxOn() { return this.ctx && this.sfx && this.ctx.state === 'running'; }
    fx(name, el) {
      if (!this.sfxOn()) return;
      const c = this.ctx, t = c.currentTime, S = this.sBus;
      const tone = (type, f1, f2, dur, v, rev) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.setValueAtTime(f1, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
        o.connect(g); g.connect(S); if (rev) g.connect(this.rev); this.env(g, t, 0.005, v, dur); o.start(t); o.stop(t + dur + 0.05);
      };
      const chord = (fs, step, type, v, dur) => fs.forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain(), tt = t + i * step;
        o.type = type; o.frequency.value = f; o.connect(g); g.connect(S); g.connect(this.rev);
        g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(v, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
        o.start(tt); o.stop(tt + dur + 0.05);
      });
      switch (name) {
        case 'click': tone('triangle', 900, 600, 0.06, 0.08); break;
        case 'hover': tone('sine', 1400, null, 0.03, 0.025); break;
        case 'draw': { const f = this.noise(t, 0.18, 0.18, 'bandpass', 1200, S, 1.2); f.frequency.exponentialRampToValueAtTime(4000, t + 0.18); break; }
        case 'select': tone('triangle', 520, 780, 0.09, 0.09); break;
        case 'place': tone('sine', 170, 50, 0.22, 0.45); this.noise(t, 0.08, 0.15, 'lowpass', 900, S); break;
        case 'hit': tone('square', 140, 45, 0.14, 0.16); this.noise(t, 0.12, 0.35, 'lowpass', 2400, S); break;
        case 'bigHit': tone('sawtooth', 110, 30, 0.4, 0.3); this.noise(t, 0.35, 0.5, 'lowpass', 1600, S); break;
        case 'cast':
          if (el === 'frost') chord([1568, 2093, 2637, 3136], 0.03, 'sine', 0.06, 0.6);
          else if (el === 'holy') chord([784, 988, 1175, 1568], 0.05, 'triangle', 0.08, 0.7);
          else if (el === 'shadow' || el === 'void' || el === 'blood') { tone('sawtooth', 220, 70, 0.5, 0.12, true); this.noise(t, 0.5, 0.15, 'bandpass', 500, S, 3); }
          else { const f = this.noise(t, 0.45, 0.35, 'bandpass', 400, S, 1.5); f.frequency.exponentialRampToValueAtTime(3000, t + 0.4); }
          break;
        case 'heal': chord([660, 880, 1100, 1320], 0.06, 'sine', 0.07, 0.5); break;
        case 'armor': tone('square', 1200, 900, 0.12, 0.05); chord([2400, 3200], 0.02, 'sine', 0.05, 0.5); break;
        case 'ward': chord([2000, 2600, 3300], 0.015, 'sine', 0.06, 0.8); break;
        case 'freeze': chord([2637, 3136, 3951], 0.02, 'triangle', 0.05, 0.8); break;
        case 'die': tone('sawtooth', 300, 60, 0.45, 0.1, true); this.noise(t, 0.3, 0.15, 'lowpass', 800, S); break;
        case 'coin': chord([1976, 2637], 0.07, 'square', 0.04, 0.3); break;
        case 'turn': chord([392, 523, 659], 0.08, 'triangle', 0.1, 0.9); break;
        case 'enemyTurn': chord([220, 207], 0.12, 'sawtooth', 0.05, 0.7); break;
        case 'win': chord([523, 659, 784, 1047, 1319], 0.11, 'triangle', 0.12, 1.2); break;
        case 'lose': chord([392, 370, 311, 262], 0.22, 'sawtooth', 0.07, 1.2); break;
        case 'roar': tone('sawtooth', 90, 40, 1.2, 0.35, true); this.noise(t, 1.0, 0.35, 'lowpass', 500, S); break;
        case 'error': tone('square', 160, 120, 0.15, 0.07); break;
        case 'equip': tone('square', 600, 1800, 0.12, 0.06); this.noise(t, 0.2, 0.15, 'highpass', 5000, S); break;
        case 'relic': chord([523, 784, 1047, 1568, 2093], 0.07, 'sine', 0.09, 1.0); break;
        case 'map': tone('triangle', 330, 440, 0.15, 0.08); break;
      }
    }
  }
  T.audio = new Audio();
})();
