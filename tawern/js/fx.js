/* Таверна Судьбы — частицы: угольки на фоне и эффекты боя на отдельном холсте. */
(function () {
  const T = globalThis.TOF;
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COL = {
    fire: ['#fde68a', '#fb923c', '#ef4444'], frost: ['#e0f2fe', '#7dd3fc', '#38bdf8'], holy: ['#fffbeb', '#fde047', '#f59e0b'],
    shadow: ['#f5d0fe', '#c084fc', '#7e22ce'], void: ['#ddd6fe', '#a78bfa', '#5b21b6'], nature: ['#d9f99d', '#4ade80', '#15803d'],
    steel: ['#f8fafc', '#cbd5e1', '#94a3b8'], arcane: ['#e0e7ff', '#a5b4fc', '#6366f1'], beast: ['#fef3c7', '#f59e0b', '#b45309'],
    blood: ['#fecaca', '#ef4444', '#991b1b'], gold: ['#fffbeb', '#fbbf24', '#d97706'], heal: ['#dcfce7', '#86efac', '#22c55e'],
  };

  class FX {
    constructor() {
      this.p = []; this.amb = []; this.beams = [];
      this.timeScale = 1; this.lite = false;
      this.running = false; this.last = 0;
    }
    mount(bg, fg) {
      this.bg = bg; this.fg = fg;
      this.bgc = bg.getContext('2d'); this.fgc = fg.getContext('2d');
      const rs = () => {
        this.dpr = Math.min(this.lite ? 1 : 1.5, window.devicePixelRatio || 1);
        bg.width = innerWidth; bg.height = innerHeight;
        fg.width = innerWidth * this.dpr; fg.height = innerHeight * this.dpr;
        this.w = innerWidth; this.h = innerHeight;
      };
      this.resize = rs;
      rs(); addEventListener('resize', rs);
      const n = reduce() ? 12 : 36;
      for (let i = 0; i < n; i++) this.amb.push(this.ember(true));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.kick(); });
      this.kick();
    }
    ember(rand) {
      return { x: Math.random() * (this.w || innerWidth), y: rand ? Math.random() * (this.h || innerHeight) : (this.h || innerHeight) + 10, vy: -(8 + Math.random() * 22), vx: (Math.random() - 0.5) * 6, r: 0.6 + Math.random() * 1.8, a: 0.2 + Math.random() * 0.6, ph: Math.random() * 6.28 };
    }
    kick() { if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame((t) => this.loop(t)); } }
    loop(t) {
      if (document.hidden) { this.running = false; return; }
      const raw = t - this.last;
      // скользящее среднее длительности кадра — по нему игра сама переходит в упрощённый режим
      if (raw > 0 && raw < 250) this.frameMs = this.frameMs ? this.frameMs * 0.97 + raw * 0.03 : raw;
      const dt = Math.min(0.05, raw / 1000) * this.timeScale; this.last = t;
      // фон за сценой не виден — не тратим на него кадр; иначе рисуем через кадр
      this.frame = (this.frame || 0) + 1;
      if (this.bgOn !== false && this.frame % 2 === 0) this.drawBg(dt * 2, t);
      this.drawFg(dt);
      requestAnimationFrame((tt) => this.loop(tt));
    }
    drawBg(dt, t) {
      const c = this.bgc;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.w, this.h);
      // мерцание очага
      const fl = 0.75 + Math.sin(t / 180) * 0.06 + Math.sin(t / 77) * 0.04 + Math.random() * 0.03;
      const g = c.createRadialGradient(this.w * 0.5, this.h * 1.05, 10, this.w * 0.5, this.h * 1.05, Math.max(this.w, this.h) * 0.9);
      g.addColorStop(0, `rgba(251,146,60,${0.22 * fl})`); g.addColorStop(0.45, `rgba(180,83,9,${0.08 * fl})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, this.w, this.h);
      c.globalCompositeOperation = 'lighter';
      for (const e of this.amb) {
        e.y += e.vy * dt; e.x += (e.vx + Math.sin(t / 900 + e.ph) * 8) * dt;
        if (e.y < -10) Object.assign(e, this.ember(false));
        const a = e.a * (0.6 + 0.4 * Math.sin(t / 200 + e.ph));
        c.fillStyle = `rgba(253,186,116,${a})`;
        c.beginPath(); c.arc(e.x, e.y, e.r, 0, 6.283); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
    }
    drawFg(dt) {
      const c = this.fgc, d = this.dpr;
      if (!this.p.length && !this.beams.length) {
        if (this.dirty) { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, this.w, this.h); this.dirty = false; }
        return;
      }
      this.dirty = true;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, this.w, this.h);
      c.globalCompositeOperation = 'lighter';
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.t += dt / b.dur;
        const k = Math.min(1, b.t), e = 1 - Math.pow(1 - k, 3);
        const x = b.x1 + (b.x2 - b.x1) * e, y = b.y1 + (b.y2 - b.y1) * e - Math.sin(k * Math.PI) * b.arc;
        for (let j = 0; j < 3; j++) this.p.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0.35, max: 0.35, r: 2 + Math.random() * 3, col: b.col[j % 3], g: 0 });
        if (b.kind === 'shard') {
          const ang = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
          c.save(); c.translate(x, y); c.rotate(ang);
          c.fillStyle = b.col[1]; c.beginPath(); c.moveTo(22, 0); c.lineTo(0, 6); c.lineTo(-16, 0); c.lineTo(0, -6); c.closePath(); c.fill();
          c.fillStyle = b.col[0]; c.beginPath(); c.moveTo(18, 0); c.lineTo(0, 2.5); c.lineTo(-8, 0); c.lineTo(0, -2.5); c.closePath(); c.fill();
          c.restore();
        } else {
          const gr = c.createRadialGradient(x, y, 0, x, y, 16);
          gr.addColorStop(0, b.col[0]); gr.addColorStop(0.4, b.col[1]); gr.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = gr; c.beginPath(); c.arc(x, y, 16, 0, 6.283); c.fill();
        }
        if (k >= 1) { this.beams.splice(i, 1); b.done(); }
      }
      for (let i = this.p.length - 1; i >= 0; i--) {
        const p = this.p[i];
        p.life -= dt;
        if (p.life <= 0) { this.p.splice(i, 1); continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96;
        const a = p.life / p.max;
        if (p.ring) {
          c.strokeStyle = p.col; c.globalAlpha = a; c.lineWidth = 3 * a;
          c.beginPath(); c.arc(p.x, p.y, p.r + (1 - a) * p.grow, 0, 6.283); c.stroke(); c.globalAlpha = 1;
          continue;
        }
        if (p.shape === 'shard' || p.shape === 'chunk') {
          p.rot += p.vr * dt;
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, a * 1.4); c.fillStyle = p.col;
          c.beginPath();
          if (p.shape === 'shard') { c.moveTo(0, -p.r * 1.8); c.lineTo(p.r * 0.7, p.r); c.lineTo(-p.r * 0.7, p.r * 0.6); }
          else { c.rect(-p.r, -p.r * 0.7, p.r * 2, p.r * 1.4); }
          c.closePath(); c.fill(); c.restore(); c.globalAlpha = 1;
          continue;
        }
        if (p.shape === 'puff') {
          c.globalCompositeOperation = 'source-over';
          const rr = p.r * (1 + (1 - a) * 2.2);
          const gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
          gr.addColorStop(0, p.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
          c.globalAlpha = a * 0.55; c.fillStyle = gr; c.beginPath(); c.arc(p.x, p.y, rr, 0, 6.283); c.fill();
          c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
          continue;
        }
        c.fillStyle = p.col; c.globalAlpha = a;
        c.beginPath(); c.arc(p.x, p.y, p.r * (0.4 + 0.6 * a), 0, 6.283); c.fill();
        c.globalAlpha = 1;
      }
      c.globalCompositeOperation = 'source-over';
      if (this.p.length > 500) this.p.splice(0, this.p.length - 500);
    }
    burst(x, y, el, n = 26, speed = 220) {
      const col = COL[el] || COL.beast;
      if (reduce()) n = Math.ceil(n / 4); else if (this.lite) n = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, s = speed * (0.3 + Math.random() * 0.7);
        this.p.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.5 + Math.random() * 0.5, max: 1, r: 1.5 + Math.random() * 3.5, col: col[i % 3], g: el === 'frost' || el === 'holy' ? -60 : 260 });
      }
      this.kick();
    }
    ring(x, y, el, r = 10, grow = 70) {
      const col = COL[el] || COL.beast;
      this.p.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, r, grow, col: col[1], ring: true, g: 0 });
      this.kick();
    }
    rise(x, y, el, n = 18) {
      const col = COL[el] || COL.heal;
      for (let i = 0; i < n; i++) this.p.push({ x: x + (Math.random() - 0.5) * 60, y: y + Math.random() * 30, vx: 0, vy: -50 - Math.random() * 60, life: 0.9, max: 0.9, r: 1.5 + Math.random() * 2.5, col: col[i % 3], g: -20 });
      this.kick();
    }
    beam(x1, y1, x2, y2, el, dur = 0.38, kind = 'orb') {
      if (reduce()) return Promise.resolve();
      const arc = kind === 'shard' ? 0 : Math.min(120, Math.hypot(x2 - x1, y2 - y1) * 0.25);
      return new Promise((done) => { this.beams.push({ x1, y1, x2, y2, col: COL[el] || COL.arcane, t: 0, dur, arc, kind, done }); this.kick(); });
    }
    // огненная/ледяная волна, катящаяся вдоль ряда
    sweep(x1, x2, y, el) {
      const n = reduce() ? 3 : 9;
      for (let i = 0; i < n; i++) setTimeout(() => { const x = x1 + ((x2 - x1) * i) / (n - 1); this.burst(x, y + (Math.random() - 0.5) * 20, el, 14, 170); if (i % 3 === 0) this.ring(x, y, el, 8, 40); }, i * 38);
    }
    // воронка: частицы закручиваются к центру
    vortex(x, y, el) {
      const col = COL[el] || COL.void;
      const n = reduce() ? 20 : 80;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, r = 60 + Math.random() * 120;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.5;
        const t = 0.6 + Math.random() * 0.4;
        this.p.push({ x: px, y: py, vx: (x - px) / t + Math.cos(a + 1.57) * 140, vy: (y - py) / t + Math.sin(a + 1.57) * 70, life: t, max: t, r: 1.5 + Math.random() * 3, col: col[i % 3], g: 0 });
      }
      this.ring(x, y, el, 10, 140);
      this.kick();
    }
    // дождь света / снега сверху на ряд
    rain(x1, x2, yTop, yBot, el) {
      const col = COL[el] || COL.holy;
      const n = reduce() ? 12 : 46;
      for (let i = 0; i < n; i++) {
        const x = x1 + Math.random() * (x2 - x1), t = 0.35 + Math.random() * 0.3;
        this.p.push({ x, y: yTop - Math.random() * 60, vx: (Math.random() - 0.5) * 30, vy: (yBot - yTop + 60) / t, life: t, max: t, r: 1.5 + Math.random() * 2.5, col: col[i % 3], g: 0 });
      }
      setTimeout(() => this.sweep(x1 + 20, x2 - 20, yBot, el), 300);
      this.kick();
    }
    /* ---- гибель по стихиям ---- */
    death(x, y, w, h, el) {
      const n = reduce() ? 8 : this.lite ? 18 : 36;
      const col = COL[el] || COL.beast;
      const add = (o) => this.p.push(Object.assign({ x: x + (Math.random() - 0.5) * w * 0.8, y: y + (Math.random() - 0.5) * h * 0.8, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, g: 0 }, o));
      if (el === 'frost' || el === 'arcane') { // раскалывается на осколки
        for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 120 + Math.random() * 220; add({ shape: 'shard', vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, g: 520, life: 0.8 + Math.random() * 0.4, max: 1.2, r: 3 + Math.random() * 5, col: col[i % 3] }); }
        this.ring(x, y, el, 12, 70);
      } else if (el === 'fire' || el === 'holy') { // сгорает: искры вверх и пепел
        for (let i = 0; i < n; i++) add({ vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 140, g: -40, life: 0.7 + Math.random() * 0.8, max: 1.5, r: 1.5 + Math.random() * 3, col: col[i % 3] });
        this.ash(x, y, w, h);
      } else if (el === 'shadow' || el === 'void' || el === 'blood') { // растворяется в дыму
        for (let i = 0; i < Math.ceil(n / 2.5); i++) add({ shape: 'puff', vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 40, life: 1 + Math.random() * 0.6, max: 1.6, r: 10 + Math.random() * 12, col: i % 2 ? '#1e1b2e' : col[2] });
        for (let i = 0; i < n / 2; i++) add({ vx: (Math.random() - 0.5) * 80, vy: -30 - Math.random() * 60, life: 0.8, max: 0.8, r: 1.5, col: col[1] });
      } else { // разлетается обломками
        for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, s = 140 + Math.random() * 200; add({ shape: 'chunk', vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 700, life: 0.9 + Math.random() * 0.4, max: 1.3, r: 2.5 + Math.random() * 4, col: i % 3 ? '#3b2410' : col[1] }); }
      }
      this.kick();
    }
    // пепел: существо рассыпается вверх
    ash(x, y, w = 60, h = 70) {
      const col = ['#e7e5e4', '#a8a29e', '#57534e'];
      const n = reduce() ? 10 : 46;
      for (let i = 0; i < n; i++) {
        const px = x + (Math.random() - 0.5) * w, py = y + (Math.random() - 0.5) * h;
        this.p.push({ x: px, y: py, vx: (Math.random() - 0.3) * 50, vy: -30 - Math.random() * 70, life: 0.8 + Math.random() * 0.7, max: 1.5, r: 1 + Math.random() * 2.2, col: col[i % 3], g: -30 });
      }
      this.kick();
    }
  }
  T.fx = new FX();
  T.reduceMotion = reduce;
})();
