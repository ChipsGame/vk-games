/* Таверна Судьбы — система движения. Единые токены длительностей, кривых и силы отклика.
   Каждое действие раскладывается на фазы: замах → удар → отклик. Сила отклика растёт с уроном. */
(function () {
  const T = globalThis.TOF;
  const RM = () => T.reduceMotion();

  const MO = (T.MO = {
    dur: { tap: 110, quick: 180, base: 260, accent: 420, flight: 340 },
    ease: {
      out: 'cubic-bezier(0.23, 1, 0.32, 1)', // появление, отклик
      inOut: 'cubic-bezier(0.77, 0, 0.175, 1)', // перемещение по экрану
      windup: 'cubic-bezier(0.45, 0, 0.55, 1)', // замах (мягкий разгон и торможение)
      strike: 'cubic-bezier(0.6, 0, 0.9, 0.3)', // удар: разгон к цели
      settle: 'cubic-bezier(0.34, 1.56, 0.64, 1)', // доводка с перелётом
    },
    // тиры отклика по силе удара
    tier(n, lethal) {
      if (MO.flat) return { name: n >= 5 ? 'heavy' : 'light', stop: 0, shake: 0, flash: 0 };
      if (lethal) return { name: 'lethal', stop: 200, shake: 18, flash: 1, slow: true };
      if (n >= 5) return { name: 'heavy', stop: 90, shake: 11, flash: 1 };
      if (n >= 3) return { name: 'medium', stop: 60, shake: 5, flash: 0.6 };
      return { name: 'light', stop: 0, shake: 0, flash: 0.35 };
    },
    lite: false,
    // ?motion=flat — прежний удар одним рывком, для слепого сравнения «было / стало»
    flat: /[?&]motion=flat/.test(location.search),
  });
  document.documentElement.style.setProperty('--mo-quick', MO.dur.quick + 'ms');
  document.documentElement.style.setProperty('--mo-base', MO.dur.base + 'ms');

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* Замирание кадра: на мгновение останавливает все анимации и частицы — удар «чувствуется» */
  MO.hitStop = async function (ms) {
    if (!ms || RM()) return;
    const anims = document.getAnimations().filter((a) => a.playState === 'running');
    anims.forEach((a) => a.pause());
    T.fx.timeScale = 0;
    await wait(ms);
    anims.forEach((a) => { try { a.play(); } catch (e) {} });
    T.fx.timeScale = 1;
  };

  /* Замедление (смертельный удар по герою) */
  MO.slowMo = async function (ms = 700, rate = 0.3) {
    if (RM()) return;
    document.documentElement.classList.add('slowmo');
    T.fx.timeScale = rate;
    document.getAnimations().forEach((a) => { a.playbackRate = rate; });
    await wait(ms);
    document.getAnimations().forEach((a) => { a.playbackRate = 1; });
    T.fx.timeScale = 1;
    document.documentElement.classList.remove('slowmo');
  };

  /* Тряска с экспоненциальным затуханием (а не одинаковыми рывками) */
  MO.shake = function (el, amp) {
    if (!el || !amp || RM()) return;
    const frames = [];
    const steps = 9;
    for (let i = 0; i <= steps; i++) {
      const k = Math.pow(0.62, i) * (i === steps ? 0 : 1);
      const a = Math.random() * Math.PI * 2;
      frames.push({ transform: `translate(${(Math.cos(a) * amp * k).toFixed(1)}px, ${(Math.sin(a) * amp * k).toFixed(1)}px) rotate(${((Math.random() - 0.5) * amp * 0.08 * k).toFixed(2)}deg)` });
    }
    el.animate(frames, { duration: 300 + amp * 14, easing: 'linear' });
  };

  /* Атака: замах → удар → (замирание делает анимация урона) → возврат с доводкой */
  MO.attack = async function (a, d) {
    const ra = a.getBoundingClientRect(), rd = d.getBoundingClientRect();
    const dx = rd.left + rd.width / 2 - (ra.left + ra.width / 2), dy = rd.top + rd.height / 2 - (ra.top + ra.height / 2);
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const tilt = Math.max(-14, Math.min(14, (ang + (dy < 0 ? 90 : -90)) * 0.15));
    if (MO.flat) {
      a.style.zIndex = 50;
      const an = a.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx * 0.82}px, ${dy * 0.82}px)`, offset: 0.5 }, { transform: 'translate(0,0)' }], { duration: 520, easing: 'ease-in-out' });
      an.finished.then(() => { a.style.zIndex = ''; }).catch(() => {});
      await wait(260);
      return { dx, dy };
    }
    if (RM()) { a.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.8)' }, { filter: 'brightness(1)' }], { duration: 240 }); await wait(200); return { dx, dy }; }
    a.style.zIndex = 50;
    // замах: назад от цели, сжатие
    await a.animate([
      { transform: 'translate(0,0) scale(1,1) rotate(0deg)' },
      { transform: `translate(${-dx * 0.08}px, ${-dy * 0.08}px) scale(1.1, 0.9) rotate(${-tilt}deg)` },
    ], { duration: 190, easing: MO.ease.windup, fill: 'forwards' }).finished.catch(() => {});
    // удар: разгон и растяжение
    await a.animate([
      { transform: `translate(${-dx * 0.08}px, ${-dy * 0.08}px) scale(1.1, 0.9) rotate(${-tilt}deg)` },
      { transform: `translate(${dx * 0.8}px, ${dy * 0.8}px) scale(0.94, 1.1) rotate(${tilt}deg)` },
    ], { duration: 130, easing: MO.ease.strike, fill: 'forwards' }).finished.catch(() => {});
    // возврат запускается сразу, замирание кадра поставит его на паузу
    const back = a.animate([
      { transform: `translate(${dx * 0.8}px, ${dy * 0.8}px) scale(1.04, 0.96) rotate(${tilt}deg)` },
      { transform: 'translate(0,0) scale(1,1) rotate(0deg)' },
    ], { duration: 380, easing: MO.ease.settle, fill: 'forwards' });
    back.finished.then(() => { a.style.zIndex = ''; back.cancel(); }).catch(() => {});
    a.getAnimations().forEach((x) => { if (x !== back && x.playState === 'finished') x.cancel(); });
    return { dx, dy };
  };

  /* Отклик цели: отброс от удара, вспышка, сжатие */
  MO.impact = function (el, tier, dir) {
    if (!el || RM()) return;
    if (MO.flat) { el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 240 }); return; }
    const len = Math.hypot(dir.x, dir.y) || 1;
    const k = tier.name === 'light' ? 6 : tier.name === 'medium' ? 10 : 16;
    const ox = (dir.x / len) * k, oy = (dir.y / len) * k;
    el.animate([
      { transform: 'translate(0,0) scale(1)', filter: `brightness(${1 + tier.flash * 2.2}) saturate(.4)` },
      { transform: `translate(${ox}px, ${oy}px) scale(0.93, 1.05)`, filter: 'brightness(1.2)', offset: 0.25 },
      { transform: 'translate(0,0) scale(1)', filter: 'brightness(1)' },
    ], { duration: 320 + k * 8, easing: MO.ease.settle });
  };

  /* Плавное перемещение элемента из одного прямоугольника в другой (общие элементы между экранами) */
  MO.flip = function (el, fromRect, dur = 520) {
    if (!el || !fromRect || RM()) return;
    const to = el.getBoundingClientRect();
    const sx = fromRect.width / to.width, sy = fromRect.height / to.height;
    const dx = fromRect.left - to.left, dy = fromRect.top - to.top;
    el.animate([
      { transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transformOrigin: '0 0', transform: 'none' },
    ], { duration: dur, easing: MO.ease.inOut });
  };

  /* Определение слабого устройства: средний кадр дольше 22 мс → упрощённый режим */
  MO.probe = function (cb) {
    let n = 0, t0 = 0, worst = 0, last = 0;
    const step = (t) => {
      if (!t0) t0 = t;
      if (last) worst = Math.max(worst, t - last);
      last = t;
      if (++n < 90) return requestAnimationFrame(step);
      cb((t - t0) / (n - 1), worst);
    };
    requestAnimationFrame(step);
  };
  MO.setLite = function (on) {
    MO.lite = on;
    document.documentElement.classList.toggle('lite', on);
    T.fx.lite = on;
    if (T.fx.resize) T.fx.resize();
  };
})();
