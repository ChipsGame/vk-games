/* Таверна Судьбы — интерфейс: экраны, ввод, анимации боя. */
(function () {
  const T = globalThis.TOF, A = T.audio, FX = T.fx, PF = T.platform;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = () => T.reduceMotion();
  const sleep = (ms) => new Promise((r) => setTimeout(r, RM() ? ms * 0.5 : ms));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (tx) => esc(tx).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const elVars = (el) => { const c = T.EL[el] || T.EL.beast; return `--c1:${c[0]};--c2:${c[1]};--c3:${c[2]}`; };
  const CLS = { neutral: '', token: 'Призыв', enemy: 'Враг', pyro: 'Чародейка', dawn: 'Рыцарь Зари', iron: 'Бронелом', abyss: 'Бездна', shade: 'Ночной клинок' };
  const TYPE = { m: 'Существо', s: 'Заклинание', w: 'Оружие' };
  const NODE = {
    fight: ['⚔️', 'Бой'], elite: ['💀', 'Элита'], event: ['❓', 'Событие'], shop: ['🛒', 'Лавка'],
    chest: ['🎁', 'Сундук'], rest: ['🍺', 'Привал'], boss: ['🐉', 'Босс'],
  };
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  // Точечное обновление DOM: перестраиваем только то, что изменилось (раньше стол и рука собирались заново после каждого события)
  const setHTML = (el, html) => { if (el && el._h !== html) { el.innerHTML = html; el._h = html; } };
  const tpl = document.createElement('template');
  function patchList(box, items) { // items: [{ key, html }]
    const old = new Map();
    [...box.children].forEach((n) => { if (n.dataset.uid) old.set(n.dataset.uid, n); else n.remove(); });
    const created = [];
    items.forEach(({ key, html }, i) => {
      let n = old.get(key);
      if (n && n._h === html) old.delete(key);
      else {
        tpl.innerHTML = html.trim();
        const fresh = tpl.content.firstElementChild;
        fresh._h = html;
        if (n) { n.replaceWith(fresh); old.delete(key); } else created.push(fresh);
        n = fresh;
      }
      if (box.children[i] !== n) box.insertBefore(n, box.children[i] || null);
    });
    old.forEach((n) => n.remove());
    return created;
  }
  const center = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };

  function cardHTML(id, o = {}) {
    const d = T.CARDS[id];
    let stats = '';
    if (d.t === 'm') stats = `<div class="gem atk">${o.atk ?? d.a}</div><div class="gem hp">${o.hp ?? d.h}</div>`;
    if (d.t === 'w') stats = `<div class="gem atk">${d.a}</div><div class="gem dur">${d.h}</div>`;
    const cls = CLS[d.cls] ? ' · ' + CLS[d.cls] : '';
    return `<div class="card t-${d.t} r-${d.r} ${o.cls || ''}" ${o.attr || ''} style="${elVars(d.el)}${o.style ? ';' + o.style : ''}"><div class="cin">
      <div class="frame"><div class="art"><div class="art-bg"></div>${T.artSVG(id, d.art)}</div>
      <div class="name">${esc(d.n)}</div><div class="text"><span>${fmt(d.tx || '')}</span></div><div class="type">${TYPE[d.t]}${cls}</div><i class="glare"></i></div>
      <div class="rgem"></div><div class="gem mana">${d.c}</div>${stats}<i class="cback"></i></div></div>`;
  }
  const artBox = (key, el, cls = '') => `<div class="artbox ${cls}" style="${elVars(el)}"><div class="art-bg"></div>${T.artSVG(key)}</div>`;
  const relicIcon = (k, cls = '') => `<span class="ricon ${cls}" style="${elVars(T.RELICS[k].el)}"><span class="art-bg"></span>${T.artSVG('r_' + k, T.RELICS[k].art)}</span>`;
  function keywordsHTML(d) {
    const out = [];
    for (const k of d.kws || []) if (T.KW[k]) out.push(`<div class="kw"><b>${T.KW[k].name}</b>${T.KW[k].desc}</div>`);
    for (const [k, v] of Object.entries(T.TERMS)) if ((d.tx || '').includes(k)) out.push(`<div class="kw"><b>${k}</b>${v}</div>`);
    return out.join('');
  }

  const G = {
    save: null, run: null, B: null, acts: {}, sel: null, pd: null, busy: false, seenM: new Set(), seenH: new Set(),

    /* ================= ЗАПУСК ================= */
    async boot() {
      FX.mount($('#bg'), $('#fx'));
      this.layout();
      addEventListener('resize', () => { this.layout(); if (this.B) this.layoutHand(); });
      await PF.init();
      const s = (await PF.load()) || {};
      const meta = Object.assign({ unlocked: ['pyro', 'dawn', 'iron'], bestAct: 0, wins: 0, runs: 0, music: true, sfx: true, tut: 0 }, s.meta || {});
      this.save = { v: 2, meta, run: s.run || null };
      this.run = this.save.run;
      A.music = meta.music; A.sfx = meta.sfx; A.allOff = !meta.music && !meta.sfx;
      PF.onPause(() => { A.pause(); this.paused = true; });
      PF.onResume(() => { A.resume(); this.paused = false; });
      // п. 2.14: язык определяется через SDK площадки. Игра выпускается на русском.
      this.lang = PF.lang();
      document.documentElement.lang = 'ru';
      addEventListener('pointerdown', () => {
        const first = !A.ctx;
        A.init();
        if (first && A.ctx) { const th = A.theme || 'tavern'; A.theme = null; A.play(th); }
      });
      document.addEventListener('contextmenu', (e) => e.preventDefault());
      $('#screen').addEventListener('click', (e) => {
        const b = e.target.closest('[data-a]');
        if (b && !b.disabled) { A.fx('click'); this.action(b.dataset.a, b); }
        const rl = e.target.closest('[data-relic]');
        if (rl) { const R = T.RELICS[rl.dataset.relic]; this.toast(`${R.name}: ${R.text}`); }
      });
      $('#modal').addEventListener('click', (e) => {
        const b = e.target.closest('[data-m]');
        if (b) { A.fx('click'); const f = this.macts[b.dataset.m]; f && f(b); return; }
        if (performance.now() - this.modalT < 350) return;
        if (e.target.id === 'modal' && this.modalDismiss) this.closeModal();
      });
      this.applyFx();
      this.bindTilt();
      this.title();
      setTimeout(() => $('#loader').classList.add('gone'), 150);
      if (location.search.includes('shot=')) this.shot(new URLSearchParams(location.search).get('shot'));
      PF.loadingReady();
    },
    applyFx() {
      const m = this.save.meta;
      if (m.fx === 'lite') return T.MO.setLite(true);
      if (m.fx === 'full') return T.MO.setLite(false);
      T.MO.setLite(false);
      // авто: замеряем средний кадр после запуска; дольше 22 мс (< 45 FPS) — упрощённый режим
      setTimeout(() => T.MO.probe((avg) => { this.fpsProbe = avg; if ((this.save.meta.fx || 'auto') === 'auto') T.MO.setLite(avg > 22); }), 1500);
      // и дальше следим во время игры: две проверки подряд со средним кадром > 21 мс (< ~47 FPS) → упрощаем
      if (!this.fxWatch) {
        let strikes = 0;
        this.fxWatch = setInterval(() => {
          if ((this.save.meta.fx || 'auto') !== 'auto' || T.MO.lite || document.hidden) { strikes = 0; return; }
          strikes = FX.frameMs > 21 ? strikes + 1 : 0;
          if (strikes >= 2) { T.MO.setLite(true); this.toast('Эффекты упрощены для плавной игры'); strikes = 0; }
        }, 1500);
      }
    },
    /* 3D-наклон карты за курсором с параллаксом слоёв и бликом */
    bindTilt() {
      let cur = null;
      const reset = (c) => { if (!c) return; c.classList.remove('tilting'); ['--rx', '--ry', '--gx', '--gy', '--px', '--py'].forEach((v) => c.style.removeProperty(v)); };
      addEventListener('pointermove', (e) => {
        if (!fine.matches || T.MO.lite || RM()) return;
        const c = e.target.closest && e.target.closest('.card');
        if (c !== cur) { reset(cur); cur = c; }
        if (!c || c.classList.contains('drag')) return;
        const r = c.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        c.classList.add('tilting');
        c.style.setProperty('--ry', (nx * 22).toFixed(1) + 'deg');
        c.style.setProperty('--rx', (-ny * 18).toFixed(1) + 'deg');
        c.style.setProperty('--gx', ((nx + 0.5) * 100).toFixed(0) + '%');
        c.style.setProperty('--gy', ((ny + 0.5) * 100).toFixed(0) + '%');
        c.style.setProperty('--px', (nx * -6).toFixed(1) + 'px');
        c.style.setProperty('--py', (ny * -5).toFixed(1) + 'px');
      }, { passive: true });
      // параллакс фона в меню и на карте забега
      addEventListener('pointermove', (e) => {
        if (!fine.matches || T.MO.lite || RM()) return;
        const sc = $('#screen .scr');
        if (!sc || !(sc.classList.contains('title-scr') || sc.classList.contains('map-scr') || sc.classList.contains('select-scr'))) return;
        sc.style.setProperty('--mx', ((e.clientX / innerWidth - 0.5) * 2).toFixed(3));
        sc.style.setProperty('--my', ((e.clientY / innerHeight - 0.5) * 2).toFixed(3));
      }, { passive: true });
    },
    layout() {
      const W = innerWidth, H = innerHeight;
      // бюджет высоты боя: ряд врага + 2 стола + середина + ряд героя + рука целиком.
      // Сначала берём комфортные размеры, затем ужимаем, пока всё не влезет без наложений.
      let cw = Math.min(124, W / 4.6, H * 0.16), hw = Math.min(100, H * 0.1, W * 0.2), mwMax = 0;
      for (let k = 0; k < 30; k++) {
        const ch = cw * 1.42;
        const fixed = (hw + hw * 0.24 + 10) + (hw * 1.12 + 10) + 46 + (ch + 26) + 14;
        mwMax = (H - fixed) / 2 / 1.34;
        if (mwMax >= Math.min(76, cw * 0.82) || cw <= 58) break;
        cw *= 0.95; hw = Math.max(44, hw * 0.96);
      }
      cw = Math.round(Math.max(56, cw)); hw = Math.round(Math.max(44, hw));
      mwMax = Math.max(40, Math.min(110, mwMax));
      const mw = Math.round(Math.max(40, Math.min(96, (Math.min(W, 1180) - 24) / 6.4, mwMax)));
      const r = document.documentElement.style;
      r.setProperty('--cw', cw + 'px'); r.setProperty('--ch', Math.round(cw * 1.42) + 'px'); r.setProperty('--mw', mw + 'px'); r.setProperty('--hw', hw + 'px');
      this.cw = cw; this.mwMax = mwMax;
    },
    persist() { this.save.run = this.run; PF.save(this.save); },
    muteBtn() {
      const m = this.save.meta, on = m.music || m.sfx;
      return `<button class="icon-btn mute-btn" data-a="mute" aria-label="${on ? 'Выключить звук' : 'Включить звук'}">${on ? T.ICONS.soundOn : T.ICONS.soundOff}</button>`;
    },
    // одна кнопка выключает и музыку, и звуки (требование ВК п. 4, рекомендация Яндекса п. 6.2)
    toggleMute() {
      const m = this.save.meta;
      if (m.music || m.sfx) { m.prevSound = [m.music, m.sfx]; m.music = false; m.sfx = false; }
      else { const p = m.prevSound || [true, true]; m.music = p[0] || !p[1]; m.sfx = p[1] || !p[0]; }
      A.init(); A.setMusic(m.music); A.setSfx(m.sfx); A.setAllOff(!m.music && !m.sfx);
      this.persist();
      this.refreshMute();
      if (m.sfx) A.fx('click');
    },
    refreshMute() { $$('#screen .mute-btn').forEach((b) => (b.outerHTML = this.muteBtn())); },
    action(a, el) {
      const f = this.acts[a];
      if (f) return f(el);
      if (a === 'deck') return this.deckModal();
      if (a === 'settings') return this.settingsModal();
      if (a === 'mute') return this.toggleMute();
    },
    show(html, cls, acts) {
      this.acts = acts || {};
      const sc = $('#screen');
      sc.innerHTML = `<div class="scr ${cls} scr-enter">${html}</div>`;
      FX.bgOn = !sc.querySelector('.scene');
      return sc.firstElementChild;
    },
    music(name) { A.play(name); },

    /* ================= ОБЩИЕ ЭЛЕМЕНТЫ ================= */
    toast(text) {
      const t = document.createElement('div');
      t.className = 't'; t.textContent = text;
      $('#toast').appendChild(t);
      setTimeout(() => t.remove(), 2300);
    },
    banner(text, cls = '') {
      const b = $('#banner');
      b.innerHTML = `<div class="bn ${cls || 'title-gold'}">${esc(text)}</div>`;
      clearTimeout(this._bt); this._bt = setTimeout(() => (b.innerHTML = ''), 1200);
    },
    floatNum(text, x, y, cls) {
      const n = document.createElement('div');
      n.className = 'num ' + cls; n.textContent = text;
      n.style.left = Math.max(40, Math.min(innerWidth - 40, x)) + 'px'; n.style.top = Math.max(70, y) + 'px';
      $('#float').appendChild(n);
      setTimeout(() => n.remove(), 1050);
    },
    splat(x, y) {
      const n = document.createElement('div');
      n.className = 'splat'; n.style.left = x + 'px'; n.style.top = y + 'px';
      $('#float').appendChild(n); setTimeout(() => n.remove(), 720);
    },
    modal(html, opts = {}) {
      this.macts = opts.acts || {};
      this.modalDismiss = opts.dismiss !== false;
      const m = $('#modal');
      m.innerHTML = `<div class="panel ${opts.cls || ''}">${html}</div>`;
      m.classList.add('open');
      this.modalT = performance.now();
      return m.firstElementChild;
    },
    closeModal() { const m = $('#modal'); m.classList.remove('open'); m.innerHTML = ''; this.macts = {}; },
    confirm(text, yes = 'Да', no = 'Отмена') {
      return new Promise((ok) => {
        this.modal(`<div class="h2" style="font-size:20px">${esc(text)}</div><div class="panel-actions"><button class="btn dark" data-m="no">${no}</button><button class="btn" data-m="yes">${yes}</button></div>`,
          { acts: { yes: () => { this.closeModal(); ok(true); }, no: () => { this.closeModal(); ok(false); } }, dismiss: false });
      });
    },
    topbar() {
      const r = this.run, h = T.HEROES[r.heroId];
      return `<div class="topbar">
        <div class="tb-hero"><div class="tb-portrait" style="${elVars(h.el)}"><div class="art-bg"></div>${T.artSVG('h_' + r.heroId, h.art)}</div>
        <div><div class="tb-name">${esc(h.name)}</div><div class="tb-act">${T.ACT_NAMES[r.act]}</div></div></div>
        <span class="pill hp">❤ ${r.hp}/${r.maxHp}</span><span class="pill gold">💰 ${r.gold}</span>
        <div class="relics">${r.relics.map((k) => `<button class="relic" data-relic="${k}" aria-label="${esc(T.RELICS[k].name)}">${relicIcon(k)}</button>`).join('')}</div>
        <div class="tb-btns">${this.muteBtn()}<button class="icon-btn" data-a="deck" aria-label="Колода">${T.ICONS.deck}</button><button class="icon-btn" data-a="settings" aria-label="Настройки">${T.ICONS.gear}</button></div>
      </div>`;
    },
    deckModal(pick) {
      const deck = this.run.deck.map((id, i) => ({ id, i })).sort((a, b) => T.CARDS[a.id].c - T.CARDS[b.id].c || T.CARDS[a.id].n.localeCompare(T.CARDS[b.id].n));
      return new Promise((done) => {
        this.modal(`<div class="h2">${pick ? 'Какую карту сжечь?' : `Колода · ${deck.length} карт`}</div>
          ${pick ? '<div class="sub">Карта будет навсегда удалена из колоды.</div>' : ''}
          <div class="grid-cards" style="--cw:${Math.min(112, Math.max(86, innerWidth / 4.4))}px">${deck.map((c) => cardHTML(c.id, { attr: `data-m="c" data-i="${c.i}"` })).join('')}</div>
          <div class="panel-actions"><button class="btn dark" data-m="close">${pick ? 'Отмена' : 'Закрыть'}</button></div>`,
        { acts: {
          close: () => { this.closeModal(); done(null); },
          c: async (el) => {
            if (!pick) return;
            const i = +el.dataset.i;
            const ok = await this.confirm(`Сжечь «${T.CARDS[this.run.deck[i]].n}»?`, 'Сжечь');
            if (ok) { T.Run.removeCard(this.run, i); A.fx('cast', 'fire'); done(i); } else done(null);
          },
        }, dismiss: !pick });
      });
    },
    settingsModal(inBattle) {
      const m = this.save.meta;
      const draw = () => this.modal(`<div class="h2">Настройки</div>
        <div class="opts" style="margin-top:14px">
          <button class="opt" data-m="all"><b>${m.music || m.sfx ? '🔊 Весь звук: вкл' : '🔇 Весь звук: выкл'}</b><span>Выключает и музыку, и звуки сразу.</span></button>
          <button class="opt" data-m="music"><b>${m.music ? '🎵 Музыка: вкл' : '🔇 Музыка: выкл'}</b></button>
          <button class="opt" data-m="sfx"><b>${m.sfx ? '🔊 Звуки: вкл' : '🔈 Звуки: выкл'}</b></button>
          <button class="opt" data-m="fx"><b>✨ Эффекты: ${{ auto: 'авто', full: 'полные', lite: 'упрощённые' }[m.fx || 'auto']}${m.fx === 'auto' || !m.fx ? (T.MO.lite ? ' (сейчас упрощённые)' : ' (сейчас полные)') : ''}</b><span>Упрощённые эффекты экономят заряд и подходят для слабых телефонов.</span></button>
          <button class="opt" data-m="rules"><b>📜 Как играть</b></button>
          ${T.SUPPORT ? `<div class="opt" style="cursor:default"><b>✉️ Поддержка</b><span>${esc(T.SUPPORT)}</span></div>` : ''}
          ${this.run ? '<button class="opt" data-m="menu"><b>🏠 В главное меню</b><span>Забег и начатый бой сохранятся.</span></button>' : ''}
          ${this.run ? '<button class="opt" data-m="quit"><b>☠️ Завершить забег</b><span>Прогресс забега будет потерян.</span></button>' : ''}
        </div><div class="panel-actions"><button class="btn" data-m="close">Продолжить</button></div>`,
      { acts: {
        close: () => this.closeModal(),
        all: () => { this.toggleMute(); draw(); },
        music: () => { m.music = !m.music; A.init(); A.setMusic(m.music); A.setAllOff(!m.music && !m.sfx); this.persist(); this.refreshMute(); draw(); },
        sfx: () => { m.sfx = !m.sfx; A.init(); A.setSfx(m.sfx); A.setAllOff(!m.music && !m.sfx); this.persist(); this.refreshMute(); draw(); },
        fx: () => { m.fx = { auto: 'full', full: 'lite', lite: 'auto' }[m.fx || 'auto']; this.applyFx(); this.persist(); draw(); },
        rules: () => this.rulesModal(),
        menu: () => { this.closeModal(); this.leaveBattle(); this.title(); },
        quit: async () => { if (await this.confirm('Завершить забег? Прогресс будет потерян.', 'Завершить')) { this.leaveBattle(); this.gameOver('Вы покинули таверну'); } },
      } });
      draw();
    },
    rulesModal() {
      this.modal(`<div class="h2">Как играть</div><div class="rules">
        <p>Пройдите три акта подземелий под Таверной Судьбы и победите Дракона Пустоты. Каждая победа даёт золото и новую карту, а реликвии меняют правила в вашу пользу.</p>
        <h3>Ход</h3>
        <p>Каждый ход у вас прибавляется кристалл маны (до 10). Перетащите карту на стол или нажмите на неё дважды, чтобы разыграть. Если карте нужна цель, перетащите её на цель.</p>
        <h3>Атака</h3>
        <p>Существа с зелёной рамкой могут атаковать: перетащите их на вражеское существо или героя. Существо атакует со следующего хода после появления, если у него нет Натиска.</p>
        <h3>Сила героя</h3>
        <p>Круглая печать рядом с героем — уникальное умение, его можно применить раз в ход.</p>
        <h3>Ключевые слова</h3>
        ${Object.values(T.KW).map((k) => `<div class="kw"><b>${k.name}</b>${k.desc}</div>`).join('')}
        ${Object.entries(T.TERMS).map(([k, v]) => `<div class="kw"><b>${k}</b>${v}</div>`).join('')}
        <p>Долгое нажатие или правая кнопка мыши показывает подробности карты.</p>
      </div><div class="panel-actions"><button class="btn" data-m="close">Понятно</button></div>`, { acts: { close: () => this.closeModal() } });
    },

    /* ================= ТИТУЛ ================= */
    title() {
      this.music('tavern'); PF.gameplayStop();
      const m = this.save.meta, hasRun = !!this.run;
      const h = hasRun && T.HEROES[this.run.heroId];
      this.show(`<div class="scene title-scene">${T.scene(1)}</div><div class="candles"></div>
        <div class="logo-wrap"><div class="logo-sign"><div class="logo-crest" style="${elVars('holy')}">${T.artSVG('ui_logo')}</div><div class="logo-title title-gold">Таверна Судьбы</div><div class="logo-sub">карточный рогалик</div></div></div>
        <div class="title-menu">
          ${hasRun ? `<button class="btn" data-a="cont">Продолжить · ${esc(h.name)}, акт ${this.run.act}</button>` : ''}
          <button class="btn ${hasRun ? 'dark' : ''}" data-a="new">Новый забег</button>
          <button class="btn ghost" data-a="rules">Как играть</button>
          <button class="btn ghost" data-a="settings">Настройки</button>
        </div>
        <div class="title-stats">Забегов: ${m.runs} · Побед: ${m.wins}${m.bestAct ? ` · Лучший результат: ${m.bestAct >= 4 ? 'победа' : 'акт ' + m.bestAct}` : ''}</div>`,
      'title-scr', {
        cont: () => this.resume(),
        new: async () => { if (hasRun && !(await this.confirm('Начать заново? Текущий забег будет потерян.', 'Начать'))) return; this.heroSelect(); },
        rules: () => this.rulesModal(),
      });
    },
    resume() {
      const r = this.run;
      if (r.pendingReward) return this.rewardScreen(r.pendingReward);
      if (r.node && !r.node.resolved && r.battle && r.battle.enemy === r.node.enemy) return this.battleScreen(r.battle.enemy, r.battle.kind, r.battle.snap);
      if (r.node && !r.node.resolved) return this.resolveNode(r.node);
      this.mapScreen();
    },

    /* ================= ВЫБОР ГЕРОЯ ================= */
    heroSelect() {
      const ids = ['pyro', 'dawn', 'iron', 'abyss', 'shade'];
      const un = this.save.meta.unlocked;
      let cur = ids.find((i) => un.includes(i));
      const root = this.show(`<div class="select-head"><div class="h2">Кто войдёт в таверну?</div><div class="sub">У каждого героя своя колода и сила. Новые герои открываются по мере продвижения.</div></div>
        <div class="hero-row">${ids.map((id) => {
          const h = T.HEROES[id], locked = !un.includes(id);
          return `<div class="hero-pick ${locked ? 'locked' : ''} ${id === cur ? 'sel' : ''}" data-a="pick" data-id="${id}" style="--hc:${h.color}">
            ${locked ? `<div class="lock-note"><div class="lk">🔒</div>${esc(h.unlock.text)}</div>` : ''}
            <div class="hp-portrait" style="${elVars(h.el)}"><div class="art-bg"></div>${T.artSVG('h_' + id, h.art)}</div>
            <div><div class="hp-name">${esc(h.name)}</div><div class="hp-title">${esc(h.title)}</div></div>
            <div class="hp-blurb">${esc(h.blurb)}</div>
            <div class="hp-power">${artBox('pw_' + id, h.el, 'xs')}<div><b>${esc(h.power.name)} · ${h.power.cost} 💧</b><span>${esc(h.power.text)}</span></div></div>
            <div class="hp-meta"><span class="pill hp">❤ ${h.hp}</span><span class="pill">🃏 ${h.deck.length}</span></div>
          </div>`;
        }).join('')}</div>
        <div class="select-foot"><button class="btn dark" data-a="back">Назад</button><button class="btn" data-a="go">В путь</button></div>`,
      'select-scr', {
        pick: (el) => {
          cur = el.dataset.id;
          $$('.hero-pick', root).forEach((p) => p.classList.toggle('sel', p === el));
          el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
          $('[data-a="go"]', root).disabled = !un.includes(cur);
        },
        back: () => this.title(),
        go: () => {
          if (!un.includes(cur)) return;
          this.run = T.Run.create(cur, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
          this.run.path = [];
          this.save.meta.runs++;
          this.persist();
          this.mapScreen(true);
        },
      });
    },

    /* ================= КАРТА ЗАБЕГА ================= */
    mapScreen(actStart) {
      const r = this.run;
      r.path = r.path || [];
      this.music('map'); PF.gameplayStop();
      const FH = 116, H = 7 * FH + 90;
      const px = (n) => (n.type === 'boss' ? 50 : 14 + n.x * 24);
      const py = (f) => (f === 6 ? 96 : H - 62 - f * FH);
      const avail = T.Run.available(r);
      const taken = new Set(r.path.map(([f, i]) => f + ':' + i));
      let paths = '', nodes = '';
      r.map.forEach((floor, f) => floor.forEach((n, i) => {
        for (const j of n.next) {
          const m = r.map[f + 1][j];
          const x1 = px(n) * 10, y1 = py(f), x2 = px(m) * 10, y2 = py(f + 1);
          const done = taken.has(f + ':' + i) && taken.has(f + 1 + ':' + j);
          const open = f === r.floor && i === r.idx;
          const mx = (x1 + x2) / 2 + ((i * 37 + j * 53 + f * 11) % 60) - 30;
          paths += `<path class="path ${done ? 'done' : open ? 'open' : ''}" vector-effect="non-scaling-stroke" d="M${x1},${y1} Q${mx},${(y1 + y2) / 2} ${x2},${y2}"/>`;
        }
        const isOpen = f === r.floor + 1 && avail.includes(i);
        const lbl = NODE[n.type][1];
        const boss = n.type === 'boss' && T.ENEMIES.find((e) => e.act === r.act && e.kind === 'boss');
        const icon = boss ? `<span class="nb" style="${elVars(boss.el)}"><span class="art-bg"></span>${T.artSVG('x_' + boss.id)}</span>` : T.artSVG('node_' + n.type);
        const fogged = f > r.floor + 1 && n.type !== 'boss';
        nodes += `<button class="node ${n.type} ${taken.has(f + ':' + i) ? 'done' : ''} ${isOpen ? 'open' : f <= r.floor ? 'locked' : ''} ${fogged ? 'fogged' : ''}" ${isOpen ? `data-a="node" data-i="${i}"` : 'tabindex="-1"'} style="left:${px(n)}%;top:${py(f)}px;${elVars(T.NODE_EL[n.type])}" aria-label="${lbl}">${icon}<span class="lbl">${n.type === 'boss' ? 'БОСС' : lbl}</span></button>`;
      }));
      const tokX = r.floor < 0 ? 50 : px(r.map[r.floor][r.idx]);
      const tokY = r.floor < 0 ? H - 8 : py(r.floor);
      const W = Math.min(560, innerWidth * 0.94);
      const avoid = r.map.flatMap((fl, f) => fl.map((n) => ({ x: (px(n) / 100) * W, y: py(f) })));
      const fogY = r.floor + 2 <= 5 ? py(r.floor + 2) + 50 : 0;
      this.mapGeo = { px, py };
      const root = this.show(`${this.topbar()}
        <div class="map-scroll"><div class="map-paper act${r.act}" style="height:${H}px">
          ${T.mapDecor(r.act, W, H, (r.rs % 997) + r.act * 13, avoid)}
          <svg class="paths" viewBox="0 0 1000 ${H}" preserveAspectRatio="none">${paths}</svg>
          ${fogY ? `<div class="fog" style="height:${fogY}px"></div>` : ''}
          <div class="map-act">${T.ACT_NAMES[r.act]}</div>
          ${nodes}
          <div class="me-token" style="left:${tokX}%;top:${tokY}px;${elVars(T.HEROES[r.heroId].el)}"><div class="art-bg"></div>${T.artSVG('h_' + r.heroId)}</div>
        </div>
        <div class="legend">${Object.entries(NODE).map(([k, [, l]]) => `<span style="${elVars(T.NODE_EL[k])}">${k === 'boss' ? '' : `<i class="lg">${T.artSVG('node_' + k)}</i>`}${k === 'boss' ? '' : l}</span>`).join('')}</div></div>`,
      'map-scr', { node: (el) => this.enterNode(+el.dataset.i) });
      const sc = $('.map-scroll', root);
      requestAnimationFrame(() => { sc.scrollTop = Math.max(0, tokY - sc.clientHeight * 0.6); });
      if (actStart || r.floor < 0) setTimeout(() => this.banner(T.ACT_NAMES[r.act].split(' · ')[1] || ''), 250);
    },
    async enterNode(i) {
      if (this.moving) return;
      const r = this.run;
      const f = r.floor + 1;
      const n = r.map[f] && r.map[f][i];
      const tok = $('.me-token');
      if (n && tok && this.mapGeo) {
        this.moving = true;
        tok.style.left = this.mapGeo.px(n) + '%';
        tok.style.top = this.mapGeo.py(f) + 'px';
        A.fx('map');
        await sleep(560);
        this.moving = false;
      }
      if (tok && n && ['fight', 'elite', 'boss'].includes(n.type)) this.flipFrom = tok.getBoundingClientRect();
      r.battle = null;
      const node = T.Run.enter(r, i);
      if (!node) return;
      r.path.push([r.floor, i]);
      this.persist();
      this.resolveNode(node);
    },
    resolveNode(node) {
      if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') return this.battleScreen(node.enemy, node.type);
      if (node.type === 'event') return this.eventScreen(node.event);
      if (node.type === 'shop') return this.shopScreen(node.shop);
      if (node.type === 'rest') return this.restScreen();
      if (node.type === 'chest') return this.chestScreen();
      this.mapScreen();
    },
    async finishNode(afterBattle) {
      const r = this.run;
      if (r.node) r.node.resolved = true;
      r.pendingReward = null;
      this.persist();
      if (afterBattle) await PF.interstitial();
      this.mapScreen();
    },

    /* ================= БОЙ ================= */
    battleScreen(enemyId, kind, snap) {
      const r = this.run;
      const e = T.Run.enemy(enemyId);
      const B = (this.B = T.Run.battle(r, enemyId));
      this.lastHit = null;
      this.kind = kind; this.sel = null; this.pd = null; this.busy = true;
      this.seenM = new Set(); this.seenH = new Set();
      this.music(kind === 'boss' ? 'boss' : 'battle');
      const act = Math.max(1, Math.min(3, e.act || r.act));
      const root = this.show(`<div class="scene">${T.scene(act)}</div><div class="battle act${act}">
        <div class="table-light" aria-hidden="true"></div><div class="lowhp-vig" aria-hidden="true"></div>
        <div class="b-row foe-row"><div class="pile" id="foePile"></div><div id="h1slot"></div><div id="foePower"></div><div class="mana-box" id="foeMana"></div></div>
        <div class="board" id="board1"></div>
        <div class="mid"><div class="left-btns"><button class="icon-btn menu-btn" data-a="bmenu" aria-label="Меню">${T.ICONS.menu}</button>${this.muteBtn()}</div><div class="hint" id="hint"></div><button class="end-turn wait" id="endTurn" data-a="end">Конец хода</button></div>
        <div class="board" id="board0"></div>
        <div class="b-row me-row"><div class="pile" id="myPile"></div><div id="h0slot"></div><div id="myPower"></div><div class="mana-box" id="myMana"></div></div>
        <div class="hand" id="hand"></div>
      </div>`, 'battle-scr', {
        end: () => this.endTurn(),
        bmenu: () => this.settingsModal(true),
      });
      this.bAbort && this.bAbort.abort();
      this.bAbort = new AbortController();
      const sig = { signal: this.bAbort.signal };
      root.addEventListener('pointerdown', (ev) => this.pDown(ev), sig);
      addEventListener('pointermove', (ev) => this.pMove(ev), sig);
      addEventListener('pointerup', (ev) => this.pUp(ev), sig);
      addEventListener('pointercancel', () => this.pCancel(), sig);
      root.addEventListener('pointerover', (ev) => this.hover(ev, true), sig);
      root.addEventListener('pointerout', (ev) => this.hover(ev, false), sig);
      addEventListener('keydown', (ev) => { if (ev.key === 'Escape') this.clearSel(); }, sig);
      if (snap) B.restore(snap); else B.start();
      const evs = B.takeEvents();
      if (snap) { B.sides.forEach((S) => { S.board.forEach((m) => this.seenM.add(m.uid)); S.hand.forEach((c) => this.seenH.add(c.uid)); }); }
      this.renderBattle();
      // общий элемент: портрет героя перелетает с карты забега в бой
      if (this.flipFrom) { T.MO.flip($('#h0slot .hero'), this.flipFrom, 620); this.flipFrom = null; }
      (async () => {
        if (snap) this.toast('Бой продолжается с начала вашего хода');
        else if (kind === 'boss' || kind === 'elite') await this.cutscene(e, kind);
        else this.toast(`${e.name}: «${e.line}»`);
        await this.runEvents(evs);
        this.busy = false;
        PF.gameplayStart();
        this.renderBattle();
        this.saveBattle();
      })();
    },
    // снимок боя в начале каждого хода игрока и после каждого действия
    saveBattle() {
      const B = this.B;
      if (!B || B.over || B.active !== 0 || !this.run) return;
      this.run.battle = { enemy: B.enemyDef.id, kind: this.kind, snap: B.snapshot() };
      this.persist();
    },
    cutscene(e, kind) {
      return new Promise((done) => {
        const d = document.createElement('div');
        d.className = 'cutscene ' + kind;
        d.innerHTML = `<div class="cs-portrait" style="${elVars(e.el)}"><div class="art-bg"></div>${T.artSVG('x_' + e.id)}</div>
          <div class="cs-kind">${kind === 'boss' ? 'Босс акта' : 'Элитный противник'}</div>
          <div class="cs-name">${esc(e.name)}</div><div class="cs-line">«${esc(e.line)}»</div>`;
        document.body.appendChild(d);
        if (kind === 'boss') { A.fx('roar'); setTimeout(() => this.shakeScreen(), 250); } else A.fx('enemyTurn');
        let closed = false;
        const close = () => { if (closed) return; closed = true; d.classList.add('out'); setTimeout(() => { d.remove(); done(); }, 320); };
        d.addEventListener('pointerdown', close);
        setTimeout(close, kind === 'boss' ? 2600 : 1700);
      });
    },
    leaveBattle() {
      if (this.bAbort) { this.bAbort.abort(); this.bAbort = null; }
      this.B = null; this.sel = null; this.pd = null; this.aim(null);
      PF.gameplayStop();
    },
    elOf(uid) { return $(`#screen [data-uid="${uid}"]`); },

    renderBattle() {
      const B = this.B;
      if (!B || !$('#board0')) return;
      const P = B.sides[0], E = B.sides[1];
      setHTML($('#h0slot'), this.heroHTML(P.hero, 0));
      setHTML($('#h1slot'), this.heroHTML(E.hero, 1));
      this.renderBoards();
      setHTML($('#myPower'), this.powerHTML(0));
      setHTML($('#foePower'), E.power ? this.powerHTML(1) : '');
      setHTML($('#myMana'), this.manaHTML(P));
      setHTML($('#foeMana'), this.manaHTML(E));
      setHTML($('#myPile'), `<div class="cb me" style="--hc:${T.HEROES[this.run.heroId].color}">${P.deck.length}</div>колода`);
      this.renderFoeHand();
      this.renderHand();
      const et = $('#endTurn');
      const my = B.active === 0 && !B.over;
      et.classList.toggle('wait', !my || this.busy);
      const etState = my ? 'my' : 'foe';
      if (et.dataset.st !== etState) {
        et.dataset.st = etState;
        et.innerHTML = my ? 'Конец хода' : `<svg class="hourglass" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12M6 22h12M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10s10 4 10 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="sand-top" d="M9 6h6l-3 4z" fill="#fde68a"/><path class="sand-bot" d="M8 20h8l-4-4z" fill="#fde68a"/></svg>Ход врага`;
      }
      const P0 = B.sides[0].hero;
      $('#screen .scr').classList.toggle('lowhp', P0.hp > 0 && P0.hp <= P0.maxHp * 0.3);
      et.classList.toggle('pulse', my && !this.busy && !this.anyMove());
      this.updateHint();
    },
    renderFoeHand() {
      const E = this.B.sides[1];
      setHTML($('#foePile'), `<div class="foe-hand">${E.hand.map(() => '<i class="cb foe"></i>').join('')}</div><span>${E.hand.length} в руке</span>`);
    },
    renderBoards() {
      const B = this.B;
      for (const si of [0, 1]) {
        const el = $('#board' + si);
        if (!el) return;
        const n = B.sides[si].board.length;
        const byH = Math.min(110, this.mwMax || innerHeight * 0.13), byW = (Math.min(innerWidth, 1180) - 24) / Math.max(n, 4) / 1.14;
        el.style.setProperty('--mw', Math.round(Math.max(44, Math.min(byH, byW))) + 'px');
        patchList(el, B.sides[si].board.map((m) => ({ key: m.uid, html: this.minionHTML(m) })));
        B.sides[si].board.forEach((m) => this.seenM.add(m.uid));
      }
      this.markTargets();
    },
    heroHTML(h, side) {
      const B = this.B, S = B.sides[side];
      const ready = side === 0 && B.active === 0 && B.canAttack(h);
      const pct = h.hp / h.maxHp;
      const crack = pct <= 0.25 ? 'crack2' : pct <= 0.5 ? 'crack1' : '';
      return `<div class="hero ${crack} ${S.isBoss ? 'boss' : ''} ${S.enraged ? 'enraged' : ''} ${ready ? 'ready' : ''} ${h.frozen || h.stunned ? 'frozen' : ''}" data-uid="${h.uid}" style="${elVars(h.el)}">
        <div class="portrait"><div class="art-bg"></div>${T.artSVG(side === 0 ? 'h_' + this.run.heroId : 'x_' + B.enemyDef.id, h.art)}</div>
        <div class="gem hp ${h.hp < h.maxHp ? 'down' : ''}">${Math.max(0, h.hp)}</div>
        ${h.armor ? `<div class="armor">${h.armor}</div>` : ''}
        ${h.weapon ? `<div class="weapon"><span class="wa">⚔${h.weapon.atk}</span><span class="wd">${h.weapon.dur}</span>${h.weapon.kws.has('poison') ? '🧪' : ''}</div>` : ''}
        <div class="hero-name">${esc(h.name)}</div></div>`;
    },
    minionHTML(m) {
      const B = this.B, d = T.CARDS[m.id];
      const ready = m.side === 0 && B.active === 0 && B.canAttack(m);
      const cls = ['minion', m.kws.has('taunt') && 'taunt', m.ward && 'ward', ready && 'ready', (m.frozen || m.stunned) && 'frozen', !this.seenM.has(m.uid) && 'enter'].filter(Boolean).join(' ');
      const badges = (m.kws.has('poison') ? '🧪' : '') + (m.kws.has('lifesteal') ? '🩸' : '') + (m.kws.has('charge') && m.side === 0 ? '' : '') + (d.death ? '💀' : '') + (d.endTurn || d.startTurn || d.spell || d.hurt ? '⚡' : '');
      const ac = m.atk > d.a ? 'up' : m.atk < d.a ? 'down' : '';
      const hc = m.hp < m.maxHp ? 'down' : m.maxHp > d.h ? 'up' : '';
      const zz = m.side === 0 && m.sleeping && B.active === 0 ? '<div class="zz">z z</div>' : '';
      const dl = -((parseInt(m.uid.slice(1), 10) * 0.77) % 3).toFixed(2);
      return `<div class="${cls}" data-uid="${m.uid}" data-el="${m.el}" style="${elVars(m.el)};--dl:${dl}s"><div class="body"><div class="art-bg"></div>${T.artSVG(m.id, m.art)}</div>
        ${badges ? `<div class="badges">${badges}</div>` : ''}${zz}<div class="gem atk ${ac}">${m.atk}</div><div class="gem hp ${hc}">${Math.max(0, m.hp)}</div></div>`;
    },
    powerHTML(si) {
      const B = this.B, S = B.sides[si], p = S.power;
      const ready = si === 0 && B.canPower(0);
      const key = si === 0 ? 'pw_' + this.run.heroId : 'pw_' + B.enemyDef.id;
      return `<div class="power ${S.powerUsed ? 'used' : ''} ${ready ? 'ready' : ''}" data-pw="${si}" aria-label="${esc(p.name)}" style="${elVars(S.hero.el)}"><span class="art-bg pw-bg"></span>${T.artSVG(key, '☠️')}<div class="gem mana">${p.cost}</div></div>`;
    },
    manaHTML(S) {
      let c = '';
      for (let i = 0; i < Math.max(S.maxMana, S.mana); i++) c += `<i class="crystal ${i < S.mana ? 'full' : 'spent'}"></i>`;
      return `<div class="mana-num">${S.mana}/${S.maxMana}</div><div class="crystals">${c}</div>`;
    },
    renderHand() {
      const B = this.B, P = B.sides[0], el = $('#hand');
      if (!el) return;
      const fresh = new Set(P.hand.filter((c) => !this.seenH.has(c.uid)).map((c) => c.uid));
      patchList(el, P.hand.map((c) => ({ key: c.uid, html: cardHTML(c.id, { attr: `data-uid="${c.uid}" data-hand="1"` }) })));
      const my = B.active === 0 && !this.busy;
      [...el.children].forEach((n) => {
        const u = n.dataset.uid, chk = B.canPlay(0, u);
        n.classList.toggle('playable', my && chk.ok);
        n.classList.toggle('unplayable', my && !chk.ok);
        n.classList.toggle('sel', !!(this.sel && this.sel.uid === u));
        n.classList.toggle('draw-in', fresh.has(u));
        n.style.visibility = '';
      });
      P.hand.forEach((c) => this.seenH.add(c.uid));
      this.layoutHand();
      // добор: из колоды по дуге, рубашкой вверх → переворот
      const pile = $('#myPile .cb');
      if (pile && !RM()) {
        const pc = center(pile);
        $$('#hand .card.draw-in').forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const dx = pc.x - (r.left + r.width / 2), dy = pc.y - (r.top + r.height / 2);
          const opt = { duration: 560, delay: i * 70, easing: T.MO.ease.out, fill: 'backwards' };
          c.animate([
            { translate: `${dx}px ${dy}px`, scale: 0.4, opacity: 0.6 },
            { translate: `${dx * 0.4}px ${dy * 0.4 - 90}px`, scale: 0.95, opacity: 1, offset: 0.55 },
            { translate: '0px 0px', scale: 1, opacity: 1 },
          ], opt);
          const cin = c.querySelector('.cin');
          if (cin) cin.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.4 }, { transform: 'rotateY(0deg)' }], opt);
        });
      }
    },
    layoutHand() {
      const cards = $$('#hand .card');
      const n = cards.length, cw = this.cw, ch = cw * 1.42;
      // запас на поворот крайних карт, чтобы они не выходили за боковые края
      const W = Math.min(innerWidth - 20 - cw * 0.4, 980);
      const step = n > 1 ? Math.min(cw * 0.94, (W - cw) / (n - 1)) : 0;
      cards.forEach((c, i) => {
        const k = i - (n - 1) / 2;
        const ox = k * step;
        c.dataset.ox = ox;
        let tf;
        if (c.classList.contains('sel') || c.classList.contains('hov')) {
          // выбранная карта только приподнимается и подсвечивается — не перекрывает героя и стол;
          // её текст показывается в строке подсказки, подробности — долгим нажатием
          const isSel = c.classList.contains('sel');
          const sc = isSel ? 1.08 : 1.05;
          const half = (cw * sc) / 2 + 6;
          const cx = Math.max(half, Math.min(innerWidth - half, innerWidth / 2 + ox));
          tf = `translateX(calc(-50% + ${cx - innerWidth / 2}px)) translateY(${isSel ? -16 : -10}px) scale(${sc})`;
          c.style.zIndex = c.classList.contains('sel') ? 30 : 25;
        } else {
          const rot = k * Math.min(innerWidth < 600 ? 3 : 4, 24 / Math.max(n, 1));
          // веер: крайние карты на нижней кромке, центр приподнят не больше чем на 8 px;
          // поворот опускает нижний угол карты — поднимаем её ровно на эту величину, чтобы не обрезалась
          const kMax = (n - 1) / 2 || 1, arc = 8 / (kMax * kMax);
          const dip = Math.abs(Math.sin((rot * Math.PI) / 180)) * cw * 0.5 + 1;
          tf = `translateX(calc(-50% + ${ox}px)) translateY(${(k * k - kMax * kMax) * arc - dip}px) rotate(${rot}deg)`;
          c.style.zIndex = i + 1;
        }
        c.style.transform = tf;
      });
    },
    hover(ev, on) {
      if (!fine.matches || this.pd) return;
      const c = ev.target.closest('#hand .card');
      if (!c || (ev.relatedTarget && c.contains(ev.relatedTarget))) return;
      c.classList.toggle('hov', on);
      if (on) A.fx('hover');
      this.layoutHand();
    },
    anyMove() {
      const B = this.B;
      if (!B || B.active !== 0) return false;
      const P = B.sides[0];
      return P.hand.some((c) => B.canPlay(0, c.uid).ok) || [P.hero, ...P.board].some((x) => B.canAttack(x)) || B.canPower(0);
    },
    updateHint() {
      const h = $('#hint');
      if (!h || !this.B) return;
      const B = this.B;
      let t = '';
      if (B.active !== 0) t = 'Ход противника…';
      else if (this.sel) {
        const c = this.sel.kind === 'card' && B.sides[0].hand.find((x) => x.uid === this.sel.uid);
        if (c) {
          const d = T.CARDS[c.id], txt = (d.tx || '').replace(/\*\*/g, '');
          const stats = d.t === 'm' ? ` ${d.a}/${d.h}` : '';
          t = `${d.n}${stats}${txt ? ': ' + txt : ''}${this.sel.hint ? ' · ' + this.sel.hint : ''}`;
        } else t = this.sel.hint || '';
      }
      else if (this.save.meta.tut < 3) {
        const P = B.sides[0];
        if (P.hand.some((c) => B.canPlay(0, c.uid).ok)) t = 'Перетащите карту на стол или нажмите на неё дважды';
        else if ([P.hero, ...P.board].some((x) => B.canAttack(x))) t = 'Перетащите существо с зелёной рамкой на врага';
        else if (B.canPower(0)) t = 'Примените силу героя — круглая печать справа';
        else t = 'Ходов больше нет — нажмите «Конец хода»';
      }
      h.textContent = t;
    },
    markTargets() {
      $$('#screen .tgt').forEach((e) => e.classList.remove('tgt'));
      $$('#screen .picked').forEach((e) => e.classList.remove('picked'));
      if (!this.sel) return;
      for (const u of this.sel.targets || []) { const e = this.elOf(u); if (e) e.classList.add('tgt'); }
      if (this.sel.kind !== 'card') { const e = this.sel.kind === 'power' ? $('[data-pw="0"]') : this.elOf(this.sel.uid); e && e.classList.add('picked'); }
    },

    /* ---------- ввод ---------- */
    classify(t) {
      if (t.dataset.hand) return 'card';
      if (t.dataset.pw === '0') return 'power';
      if (t.dataset.pw === '1') return 'foePower';
      return 'unit';
    },
    pDown(e) {
      if (e.button === 2) { const t = e.target.closest('[data-uid],[data-pw]'); if (t) this.inspect(t); return; }
      if (e.target.closest('[data-a]')) return;
      const t = e.target.closest('#hand .card, .minion[data-uid], .hero[data-uid], .power[data-pw]');
      if (!t) {
        if (this.sel && this.sel.kind === 'card' && this.sel.minion && e.target.closest('#board0') && !this.busy) return this.playSel(null);
        if (this.sel) { this.clearSel(); }
        return;
      }
      const pd = (this.pd = { el: t, x: e.clientX, y: e.clientY, moved: false, kind: this.classify(t), uid: t.dataset.uid, id: e.pointerId });
      pd.lp = setTimeout(() => { if (this.pd === pd && !pd.moved) { pd.inspect = true; this.inspect(t); } }, 480);
    },
    pMove(e) {
      const pd = this.pd;
      if (!pd) { if (this.sel && this.sel.aimFrom && fine.matches) this.aimTo(e.clientX, e.clientY); return; }
      if (pd.inspect || pd.dead) return;
      if (!pd.moved && Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 10) { pd.moved = true; clearTimeout(pd.lp); this.beginDrag(pd); }
      if (pd.moved && !pd.dead) this.dragMove(pd, e);
    },
    pUp(e) {
      const pd = this.pd;
      if (!pd) return;
      this.pd = null;
      clearTimeout(pd.lp);
      if (pd.inspect) { this.closeModal(); return; }
      if (!pd.moved) return this.tap(pd);
      if (pd.dead) return;
      if (pd.mode === 'follow') {
        const handTop = $('#hand').getBoundingClientRect().top;
        pd.el.classList.remove('drag');
        $('#board0').classList.remove('drop-ok');
        if (e.clientY < handTop - 8) return this.doAct({ k: 'play', uid: pd.uid, target: null }, pd.el);
        this.layoutHand();
        return;
      }
      if (pd.mode === 'aim') {
        const tgt = this.targetAt(e.clientX, e.clientY);
        const sel = this.sel;
        if (pd.el.classList.contains('drag')) pd.el.classList.remove('drag');
        if (tgt && sel && sel.targets.includes(tgt)) return this.fire(sel, tgt);
        if (sel && sel.kind === 'card' && sel.minion && e.clientY < $('#hand').getBoundingClientRect().top - 8) return this.fire(sel, null);
        this.clearSel();
      }
    },
    pCancel() { if (this.pd) { clearTimeout(this.pd.lp); this.pd = null; } this.clearSel(); },
    targetAt(x, y) {
      const el = document.elementFromPoint(x, y);
      const t = el && el.closest('.minion[data-uid], .hero[data-uid]');
      return t ? t.dataset.uid : null;
    },
    canAct() { return this.B && !this.busy && !this.B.over && this.B.active === 0; },
    explainNoAttack(ent) {
      if (!ent || ent.side !== 0) return null;
      if (ent.hero) return ent.weapon ? (ent.attacks ? 'Герой уже атаковал' : 'Герой заморожен') : 'Нужно оружие, чтобы атаковать героем';
      if (ent.stunned) return 'Существо заморожено';
      if (ent.sleeping) return 'Существо атакует со следующего хода';
      if (ent.attacks) return 'Существо уже атаковало';
      if (ent.atk <= 0) return 'У существа нет атаки';
      return null;
    },
    selectFor(pd) {
      const B = this.B;
      if (pd.kind === 'card') {
        const chk = B.canPlay(0, pd.uid);
        if (!chk.ok) return { err: chk.why || 'Сейчас нельзя' };
        return { kind: 'card', uid: pd.uid, need: chk.need, minion: chk.d.t === 'm', targets: chk.need ? chk.targets : [], d: chk.d,
          hint: chk.need ? (chk.d.t === 'm' ? 'Выберите цель для «Клича» или нажмите на свой стол' : 'Выберите цель') : 'Нажмите на карту ещё раз или перетащите её на стол' };
      }
      if (pd.kind === 'power') {
        if (!B.canPower(0)) return { err: B.sides[0].powerUsed ? 'Сила героя уже применена в этом ходу' : 'Не хватает маны' };
        const p = B.sides[0].power;
        return { kind: 'power', need: !!p.tgt, targets: p.tgt ? B.targetsFor(0, p.tgt) : [], hint: p.tgt ? 'Выберите цель для силы героя' : '' };
      }
      if (pd.kind === 'unit') {
        const ent = B.ent(pd.uid);
        if (!ent || ent.side !== 0) return null;
        if (!B.canAttack(ent)) return { err: this.explainNoAttack(ent) };
        return { kind: 'attack', uid: pd.uid, need: true, targets: B.attackTargets(ent), hint: 'Выберите, кого атаковать' };
      }
      return null;
    },
    beginDrag(pd) {
      if (!this.canAct()) { pd.dead = true; return; }
      const s = this.selectFor(pd);
      if (!s) { pd.dead = true; return; }
      if (s.err) { pd.dead = true; A.fx('error'); this.toast(s.err); return; }
      this.setSel(s);
      if (pd.kind === 'card' && !s.need) { pd.mode = 'follow'; pd.el.classList.add('drag'); pd.el.classList.remove('sel', 'hov'); return; }
      if (pd.kind === 'power' && !s.need) { pd.dead = true; this.fire(s, null); return; }
      pd.mode = 'aim';
      const c = center(pd.el);
      this.sel.aimFrom = { x: c.x, y: c.y };
    },
    dragMove(pd, e) {
      if (pd.mode === 'follow') {
        const dx = e.clientX - pd.x, dy = e.clientY - pd.y;
        pd.el.style.transform = `translateX(calc(-50% + ${+pd.el.dataset.ox + dx}px)) translateY(${dy}px) scale(1.12) rotate(${Math.max(-12, Math.min(12, dx / 20))}deg)`;
        $('#board0').classList.toggle('drop-ok', e.clientY < $('#hand').getBoundingClientRect().top - 8);
      } else if (pd.mode === 'aim') this.aimTo(e.clientX, e.clientY);
    },
    aimTo(x, y) {
      if (!this.sel || !this.sel.aimFrom) return this.aim(null);
      const tgt = this.targetAt(x, y);
      const ok = tgt && this.sel.targets.includes(tgt);
      $$('#screen .tgt-ok').forEach((e) => e.classList.remove('tgt-ok'));
      if (ok) this.elOf(tgt).classList.add('tgt-ok');
      this.aim(this.sel.aimFrom, { x, y }, ok ? 'ok' : tgt ? 'bad' : '');
    },
    aim(from, to, cls) {
      const svg = $('#aim'), p = $('#aimPath');
      if (!from) { p.setAttribute('d', ''); svg.setAttribute('class', ''); return; }
      const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - Math.abs(to.x - from.x) * 0.25 - 30;
      p.setAttribute('d', `M${from.x},${from.y} Q${mx},${my} ${to.x},${to.y}`);
      svg.setAttribute('class', cls || '');
    },
    setSel(s) {
      $$('#hand .card.sel').forEach((c) => c.classList.remove('sel'));
      this.sel = s;
      if (s.kind === 'card') { const el = this.elOf(s.uid); if (el && !(this.pd && this.pd.moved)) el.classList.add('sel'); }
      if (s.kind !== 'card' && s.need) { const src = s.kind === 'power' ? $('[data-pw="0"]') : this.elOf(s.uid); if (src) { const c = center(src); s.aimFrom = { x: c.x, y: c.y }; } }
      if (s.kind === 'card' && s.need) { const el = this.elOf(s.uid); if (el) { const c = center(el); s.aimFrom = { x: c.x, y: c.y - 20 }; } }
      this.markTargets(); this.layoutHand(); this.updateHint();
      A.fx('select');
    },
    clearSel() {
      if (!this.sel) return;
      this.sel = null;
      $$('#hand .card.sel').forEach((c) => c.classList.remove('sel'));
      $$('#screen .tgt-ok').forEach((e) => e.classList.remove('tgt-ok'));
      this.aim(null); this.markTargets(); this.layoutHand(); this.updateHint();
    },
    tap(pd) {
      const B = this.B;
      if (!B) return;
      const sel = this.sel;
      // ожидание цели
      if (sel && sel.need && pd.kind === 'unit' && sel.targets.includes(pd.uid)) return this.fire(sel, pd.uid);
      if (!this.canAct()) { if (pd.kind !== 'card') this.inspect(pd.el); return; }
      if (pd.kind === 'card') {
        if (sel && sel.kind === 'card' && sel.uid === pd.uid) {
          if (!sel.need) return this.fire(sel, null);
          if (sel.minion) return this.fire(sel, null);
          return;
        }
        const s = this.selectFor(pd);
        if (s && s.err) { A.fx('error'); this.toast(s.err); }
        if (s && !s.err) return this.setSel(s);
        // карту нельзя разыграть — просто показать крупно
        this.setSel({ kind: 'card', uid: pd.uid, need: false, targets: [], blocked: true, hint: s && s.err });
        return;
      }
      if (pd.kind === 'power') {
        const s = this.selectFor(pd);
        if (!s) return;
        if (s.err) { A.fx('error'); this.toast(s.err); return; }
        if (!s.need) return this.fire(s, null);
        return this.setSel(s);
      }
      if (pd.kind === 'foePower') return this.inspect(pd.el);
      const ent = B.ent(pd.uid);
      if (ent && ent.side === 0) {
        const s = this.selectFor(pd);
        if (s && !s.err) return this.setSel(s);
        if (sel) this.clearSel();
        this.inspect(pd.el);
        return;
      }
      if (sel) this.clearSel();
      this.inspect(pd.el);
    },
    fire(sel, target) {
      this.aim(null);
      if (sel.blocked) { this.clearSel(); return; }
      if (sel.kind === 'card') return this.doAct({ k: 'play', uid: sel.uid, target }, this.elOf(sel.uid));
      if (sel.kind === 'attack') return this.doAct({ k: 'attack', a: sel.uid, t: target });
      if (sel.kind === 'power') return this.doAct({ k: 'power', target });
    },
    playSel(target) { if (this.sel) this.fire(this.sel, target); },

    async doAct(a, cardEl) {
      if (!this.canAct()) return;
      const B = this.B;
      const flyRect = cardEl ? cardEl.getBoundingClientRect() : null;
      this.busy = true;
      this.sel = null; this.aim(null); $$('#screen .tgt, #screen .tgt-ok, #screen .picked').forEach((e) => e.classList.remove('tgt', 'tgt-ok', 'picked'));
      if (!B.act(a)) { A.fx('error'); this.busy = false; this.renderBattle(); return; }
      const evs = B.takeEvents();
      await this.runEvents(evs, { flyRect, cardEl });
      this.busy = false;
      this.renderBattle();
      if (!(await this.checkOver())) this.saveBattle();
    },
    async endTurn() {
      if (!this.canAct()) return;
      const B = this.B;
      this.busy = true; this.clearSel();
      $('#endTurn').classList.add('wait');
      B.endTurn();
      await this.runEvents(B.takeEvents());
      this.renderBattle();
      await this.enemyLoop();
    },
    async enemyLoop() {
      const B = this.B;
      let guard = 0;
      while (B === this.B && !B.over && B.active === 1 && guard++ < 80) {
        await sleep(360);
        while (this.paused) await sleep(200); // пауза платформы (реклама, вкладка свёрнута)
        if (B !== this.B) return;
        const a = B.aiStep(1);
        if (!a) break;
        if (!B.act(a)) B.endTurn();
        await this.runEvents(B.takeEvents());
        this.renderBattle();
      }
      if (B !== this.B) return;
      this.busy = false;
      this.renderBattle();
      if (!(await this.checkOver())) this.saveBattle();
    },
    async checkOver() {
      const B = this.B;
      if (!B || !B.over) return false;
      this.busy = true;
      PF.gameplayStop();
      const r = this.run;
      if (B.over === 'win') {
        A.fx('win');
        const h1 = this.elOf('h1');
        if (h1) { const c = center(h1); FX.burst(c.x, c.y, 'gold', 70, 360); FX.ring(c.x, c.y, 'gold', 20, 160); }
        this.banner('Победа!');
        this.save.meta.tut++;
        await sleep(1300);
        const rew = T.Run.afterWin(r, B, this.kind);
        rew.kind = this.kind;
        r.battle = null;
        this.leaveBattle();
        this.rewardScreen(rew);
        return true;
      }
      A.fx('lose');
      await sleep(900);
      if (!r.revived && (await this.offerRevive())) {
        r.revived = true;
        B.revive(0.5);
        if (B.active === 1) B.endTurn();
        await this.runEvents(B.takeEvents());
        this.busy = false;
        PF.gameplayStart();
        this.renderBattle();
        this.saveBattle();
        return true;
      }
      const killer = B.enemyDef.name;
      this.leaveBattle();
      this.gameOver(`Вас одолел: ${killer}`);
      return true;
    },
    offerRevive() {
      return new Promise((done) => {
        this.modal(`${artBox('ui_revive', 'fire', 'md')}<div class="h2">Вы пали…</div>
          <div class="sub" style="margin:8px 0 4px">Свеча Судьбы может вернуть вас в бой с половиной здоровья. Только один раз за забег.</div>
          <div class="panel-actions"><button class="btn dark" data-m="no">Сдаться</button><button class="btn" data-m="yes">Вернуться в бой <span class="ad">реклама</span></button></div>`,
        { dismiss: false, acts: {
          no: () => { this.closeModal(); done(false); },
          yes: async (b) => { b.disabled = true; const ok = await PF.rewarded(); this.closeModal(); if (!ok) this.toast('Реклама недоступна'); done(ok); },
        } });
      });
    },

    /* ---------- анимации событий ---------- */
    async runEvents(evs, ctx = {}) {
      for (const e of evs) { if (!this.B) return; await this.anim(e, ctx); }
    },
    gemUpdate(uid) {
      const B = this.B, ent = B && B.ent(uid), el = this.elOf(uid);
      if (!ent || !el) return;
      this.stale(el);
      const g = el.querySelector('.gem.hp');
      if (g) g.textContent = Math.max(0, ent.hp);
      const ar = el.querySelector('.armor');
      if (ent.hero) { if (ent.armor && ar) ar.textContent = ent.armor; else if (!ent.armor && ar) ar.remove(); }
    },
    // элемент изменён в обход отрисовки — при следующем обновлении его нужно перестроить
    stale(el) { if (!el) return; el._h = null; if (el.parentElement) el.parentElement._h = null; },
    async anim(e, ctx) {
      const B = this.B;
      const elc = (uid) => { const el = this.elOf(uid); return el ? center(el) : null; };
      switch (e.t) {
        case 'turn':
          this.lastHit = null;
          this.renderBattle();
          if (e.side === 0) { this.banner('Ваш ход'); A.fx('turn'); await sleep(650); }
          else { this.banner('Ход противника', 'foe'); A.fx('enemyTurn'); await sleep(500); }
          break;
        case 'draw':
          if (e.side === 0) { A.fx('draw'); this.renderHand(); await sleep(110); }
          else this.renderFoeHand();
          break;
        case 'play':
          if (e.side === 0) await this.flyCard(e, ctx);
          else await this.revealEnemyCard(e);
          break;
        case 'summon': {
          this.renderBoards();
          A.fx('place');
          const c = elc(e.uid);
          if (c) { this.summonRing(c, T.CARDS[B.ent(e.uid)?.id || 'n_squire'].el); FX.burst(c.x, c.y + c.r.height * 0.35, 'beast', 14, 120); }
          await sleep(200);
          break;
        }
        case 'cast': case 'power': {
          A.fx('cast', e.el);
          if (e.t === 'power') { const pw = $(`[data-pw="${e.side}"]`); if (pw) { const c = center(pw); FX.ring(c.x, c.y, e.el, 10, 50); } }
          const fx = (e.t === 'cast' && T.SPELL_FX[e.id]) || null;
          const from = elc('h' + e.side);
          const to = e.target && elc(e.target);
          const foeB = $('#board' + (1 - e.side)), myB = $('#board' + e.side);
          if (fx === 'sweep' || fx === 'sweepAll') {
            const sweepRow = (b) => { if (!b) return; const c = center(b); FX.sweep(c.r.left + 20, c.r.right - 20, c.y, e.el); };
            sweepRow(foeB); if (fx === 'sweepAll') sweepRow(myB);
            await sleep(380);
          } else if (fx === 'vortex') {
            const c = center($('.mid')); FX.vortex(c.x, c.y, e.el); await sleep(520);
          } else if (fx === 'rain') {
            const c = center(foeB); FX.rain(c.r.left, c.r.right, c.r.top - 80, c.y, e.el); await sleep(420);
          } else if (from && to) {
            await FX.beam(from.x, from.y, to.x, to.y, e.el, fx === 'shard' ? 0.3 : 0.38, fx || 'orb');
            if (fx === 'shard') FX.ring(to.x, to.y, e.el, 14, 60);
          } else if (e.t === 'cast') { if (foeB) { const c = center(foeB); FX.ring(c.x, c.y, e.el, 20, 200); } await sleep(160); }
          break;
        }
        case 'attack': await this.lunge(e.a, e.d); break;
        case 'dmg': {
          const el = this.elOf(e.uid), c = elc(e.uid);
          if (!c) break;
          const ent = B.ent(e.uid);
          const lethal = e.uid[0] === 'h' && ent && ent.hp <= 0;
          const tier = T.MO.tier(e.n, lethal);
          // направление отброса: от атакующего, иначе — от центра стола
          let dir = { x: 0, y: e.uid.startsWith('h1') || (ent && ent.side === 1) ? -1 : 1 };
          if (this.lastHit && (this.lastHit.d === e.uid || this.lastHit.a === e.uid)) dir = this.lastHit.d === e.uid ? this.lastHit.dir : { x: -this.lastHit.dir.x, y: -this.lastHit.dir.y };
          this.floatNum('−' + e.n, c.x, c.y, 'dmg t-' + tier.name);
          this.splat(c.x, c.y);
          FX.burst(c.x, c.y, e.el, { light: 18, medium: 28, heavy: 44, lethal: 70 }[tier.name], { light: 200, medium: 250, heavy: 330, lethal: 420 }[tier.name]);
          if (tier.name !== 'light') FX.ring(c.x, c.y, e.el, 10, tier.name === 'medium' ? 60 : 110);
          A.fx(tier.name === 'light' || tier.name === 'medium' ? 'hit' : 'bigHit');
          T.MO.impact(el, tier, dir);
          this.gemUpdate(e.uid);
          if (tier.shake) T.MO.shake($('#screen'), tier.shake);
          if (tier.slow) { this.flashScreen(); await T.MO.slowMo(900, 0.3); }
          else if (tier.stop) await T.MO.hitStop(tier.stop);
          await sleep(tier.name === 'light' ? 90 : 60);
          break;
        }
        case 'heal': {
          const c = elc(e.uid); if (!c) break;
          this.floatNum('+' + e.n, c.x, c.y, 'heal'); FX.rise(c.x, c.y, 'heal'); A.fx('heal'); this.gemUpdate(e.uid);
          await sleep(160); break;
        }
        case 'armor': {
          const c = elc(e.uid); if (!c) break;
          this.floatNum('🛡+' + e.n, c.x, c.y - 10, 'armor'); FX.ring(c.x, c.y, 'steel', 16, 60); A.fx('armor');
          setHTML($('#' + (e.uid === 'h0' ? 'h0slot' : 'h1slot')), this.heroHTML(B.ent(e.uid), +e.uid[1]));
          await sleep(160); break;
        }
        case 'ward': {
          const el = this.elOf(e.uid), c = elc(e.uid); if (!c) break;
          this.stale(el); el.classList.remove('ward'); FX.ring(c.x, c.y, 'holy', 24, 70); FX.burst(c.x, c.y, 'holy', 18, 160); A.fx('ward');
          this.floatNum('Оберег', c.x, c.y, 'info'); await sleep(150); break;
        }
        case 'freeze': {
          const el = this.elOf(e.uid), c = elc(e.uid); if (!c) break;
          this.stale(el); el.classList.add('frozen'); FX.burst(c.x, c.y, 'frost', 24, 160); A.fx('freeze'); await sleep(120); break;
        }
        case 'buff': {
          const el = this.elOf(e.uid);
          this.renderBoards();
          const n = this.elOf(e.uid);
          if (n) { const c = center(n); FX.rise(c.x, c.y, 'gold', 12); if (!RM()) n.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); }
          void el; await sleep(120); break;
        }
        case 'die': await this.dieAnim(e.uid); break;
        case 'equip': {
          A.fx('equip');
          setHTML($('#h' + e.uid[1] + 'slot'), this.heroHTML(B.ent(e.uid), +e.uid[1]));
          const c = elc(e.uid); if (c) FX.ring(c.x, c.y, 'steel', 20, 60);
          await sleep(150); break;
        }
        case 'weaponBreak': this.renderBattle(); break;
        case 'burn': if (e.side === 0) this.toast(`Рука переполнена — «${T.CARDS[e.id].n}» сгорает`); break;
        case 'discard': this.toast(`${e.side === 0 ? 'Вы сбрасываете' : 'Враг сбрасывает'} «${T.CARDS[e.id].n}»`); if (e.side === 0) this.renderHand(); break;
        case 'shuffle': if (e.side === 0) this.toast('Сброс замешан обратно в колоду'); break;
        case 'gold': { const c = elc('h0'); if (c) { this.floatNum('+' + e.n + '💰', c.x, c.y - 30, 'gold'); FX.burst(c.x, c.y, 'gold', 20, 160); } A.fx('coin'); await sleep(200); break; }
        case 'enrage': this.banner(`${B.sides[e.side].hero.name} в ярости!`, 'boss foe'); A.fx('roar'); T.MO.shake($('#screen'), 14); setHTML($('#h1slot'), this.heroHTML(B.sides[1].hero, 1)); await sleep(1000); break;
        case 'endTurn': this.clearSel(); break;
      }
    },
    shakeScreen(amp = 10) { T.MO.shake($('#screen'), amp); },
    flashScreen() {
      const f = document.createElement('div');
      f.className = 'flash';
      document.body.appendChild(f);
      setTimeout(() => f.remove(), 700);
    },
    async lunge(aUid, dUid) {
      const a = this.elOf(aUid), d = this.elOf(dUid);
      if (!a || !d) return;
      a.style.position = 'relative';
      const r = await T.MO.attack(a, d);
      const len = Math.hypot(r.dx, r.dy) || 1;
      this.lastHit = { a: aUid, d: dUid, dir: { x: r.dx / len, y: r.dy / len } };
    },
    async dieAnim(uid) {
      const el = this.elOf(uid);
      if (!el) return;
      const c = center(el);
      const elem = el.dataset.el || 'beast';
      FX.death(c.x, c.y, c.r.width, c.r.height, elem);
      A.fx(elem === 'frost' ? 'freeze' : 'die');
      const kind = elem === 'frost' || elem === 'arcane' ? 'shatter' : elem === 'fire' || elem === 'holy' ? 'burn' : elem === 'shadow' || elem === 'void' || elem === 'blood' ? 'smoke' : 'break';
      const frames = {
        shatter: [{ opacity: 1, transform: 'scale(1)', filter: 'brightness(1)' }, { opacity: 1, transform: 'scale(1.06)', filter: 'brightness(2.2) saturate(.3)', offset: 0.2 }, { opacity: 0, transform: 'scale(1.15)', filter: 'brightness(3)' }],
        burn: [{ opacity: 1, filter: 'brightness(1) sepia(0)' }, { opacity: 1, filter: 'brightness(1.8) sepia(1) saturate(3) hue-rotate(-20deg)', offset: 0.3 }, { opacity: 0, transform: 'translateY(-10px) scale(.9, .6)', filter: 'brightness(.2) sepia(1)' }],
        smoke: [{ opacity: 1, filter: 'blur(0) brightness(1)' }, { opacity: 0.6, filter: 'blur(2px) brightness(.5)', offset: 0.4 }, { opacity: 0, transform: 'translateY(-14px) scale(1.1)', filter: 'blur(8px) brightness(.2)' }],
        break: [{ opacity: 1, transform: 'rotate(0) scale(1)' }, { opacity: 1, transform: 'rotate(-4deg) scale(1.05)', offset: 0.2 }, { opacity: 0, transform: 'rotate(8deg) translateY(16px) scale(.85)' }],
      }[kind];
      el.animate(RM() ? [{ opacity: 1 }, { opacity: 0 }] : frames, { duration: 560, easing: T.MO.ease.out, fill: 'forwards' });
      await sleep(400);
    },
    summonRing(c, el) {
      if (RM()) return;
      const d = document.createElement('div');
      d.className = 'summon-ring';
      d.style.cssText = `left:${c.x}px;top:${c.y + c.r.height * 0.3}px;width:${c.r.width * 1.5}px;height:${c.r.width * 0.5}px;${elVars(el)}`;
      $('#float').appendChild(d);
      setTimeout(() => d.remove(), 800);
    },
    mkReveal(id, rect, w) {
      const d = document.createElement('div');
      d.className = 'reveal';
      d.style.left = rect.left + 'px'; d.style.top = rect.top + 'px';
      d.innerHTML = cardHTML(id, { style: `--cw:${w}px` });
      document.body.appendChild(d);
      return d;
    },
    async flyCard(e, ctx) {
      const r = ctx.flyRect;
      if (ctx.cardEl) ctx.cardEl.style.visibility = 'hidden';
      A.fx(e.kind === 'm' ? 'place' : 'select');
      if (!r || RM()) { this.renderHand(); return; }
      const w = this.cw;
      const d = this.mkReveal(e.id, { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - (w * 1.42) / 2 }, w);
      this.renderHand();
      let tx, ty, sc;
      if (e.kind === 'm') { const b = center($('#board0')); tx = b.x; ty = b.y; sc = 0.55; }
      else if (e.kind === 'w') { const h = center(this.elOf('h0')); tx = h.x; ty = h.y; sc = 0.4; }
      else { tx = innerWidth / 2; ty = innerHeight * 0.45; sc = 1.35; }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // подъём: карта отрывается от руки и вспыхивает рамкой
      d.classList.add('lifted');
      await d.animate([
        { transform: 'translate(0,0) scale(1)', filter: 'brightness(1)' },
        { transform: 'translate(0,-34px) scale(1.18)', filter: 'brightness(1.5)' },
      ], { duration: 150, easing: T.MO.ease.out, fill: 'forwards' }).finished.catch(() => {});
      // полёт на место
      const an = d.animate([
        { transform: 'translate(0,-34px) scale(1.18)', opacity: 1, filter: 'brightness(1.5)' },
        { transform: `translate(${tx - cx}px,${ty - cy}px) scale(${sc})`, opacity: e.kind === 's' ? 1 : 0.15, filter: 'brightness(1)' },
      ], { duration: e.kind === 's' ? 300 : 260, easing: T.MO.ease.inOut, fill: 'forwards' });
      await an.finished.catch(() => {});
      if (e.kind === 's') {
        const c = { x: tx, y: ty };
        FX.burst(c.x, c.y, T.CARDS[e.id].el, 30, 260);
        await d.animate([{ opacity: 1, filter: 'brightness(1)' }, { opacity: 0, filter: 'brightness(2.5)' }], { duration: 260, fill: 'forwards' }).finished.catch(() => {});
      }
      d.remove();
    },
    async revealEnemyCard(e) {
      const w = Math.min(150, innerWidth * 0.34);
      const left = innerWidth / 2 - w / 2, top = Math.max(10, innerHeight * 0.2 - w * 0.4);
      const d = this.mkReveal(e.id, { left, top }, w);
      A.fx('draw');
      await d.animate([{ opacity: 0, transform: 'translateY(-24px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' }).finished.catch(() => {});
      await sleep(e.kind === 's' ? 700 : 520);
      let ty = 0;
      if (e.kind === 'm') { const b = center($('#board1')); ty = b.y - (top + w * 0.71); }
      await d.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${ty}px) scale(.5)` }], { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' }).finished.catch(() => {});
      d.remove();
    },

    /* ---------- подробности ---------- */
    inspect(el) {
      const B = this.B;
      let html = '';
      if (el.dataset.hand) {
        const c = B.sides[0].hand.find((x) => x.uid === el.dataset.uid);
        if (!c) return;
        const d = T.CARDS[c.id];
        html = `<div class="inspect">${cardHTML(c.id, { cls: 'big' })}${keywordsHTML(d) ? `<div class="kw-list">${keywordsHTML(d)}</div>` : ''}</div>`;
      } else if (el.dataset.pw) {
        const S = B.sides[+el.dataset.pw], p = S.power;
        html = `<div class="h2">${esc(p.name)}</div><div class="sub" style="margin-top:8px">Сила героя · ${p.cost} маны<br>${esc(p.text)}</div>`;
      } else {
        const ent = B.ent(el.dataset.uid);
        if (!ent) return;
        if (ent.hero) {
          const S = B.sides[ent.side];
          html = `<div class="h2">${esc(ent.name)}</div><div class="sub" style="margin-top:8px">Здоровье ${Math.max(0, ent.hp)}/${ent.maxHp}${ent.armor ? ` · Броня ${ent.armor}` : ''}${ent.weapon ? ` · Оружие ${ent.weapon.atk}/${ent.weapon.dur}` : ''}<br>Сила героя: ${esc(S.power ? S.power.name + ' — ' + S.power.text : 'нет')}${ent.side === 1 ? `<br><i>«${esc(B.enemyDef.line)}»</i>` : ''}</div>`;
        } else {
          const d = T.CARDS[ent.id];
          const fake = Object.assign({}, d, { kws: [...ent.kws, ...(ent.ward ? ['ward'] : [])] });
          html = `<div class="inspect">${cardHTML(ent.id, { cls: 'big', atk: ent.atk, hp: Math.max(0, ent.hp) })}${keywordsHTML(fake) || (ent.frozen || ent.stunned) ? `<div class="kw-list">${keywordsHTML(fake)}${ent.frozen || ent.stunned ? `<div class="kw"><b>Заморожено</b>${T.TERMS['Заморозка']}</div>` : ''}</div>` : ''}</div>`;
        }
      }
      this.modal(html + '<div class="sub" style="margin-top:12px;font-size:12px">Нажмите, чтобы закрыть</div>', { cls: '', acts: {} });
      $('#modal .panel').addEventListener('click', () => { if (performance.now() - this.modalT > 350) this.closeModal(); });
    },

    /* ================= НАГРАДА ================= */
    rewardScreen(rew) {
      const r = this.run;
      r.pendingReward = rew;
      if (rew.relic) T.Run.addRelic(r, rew.relic);
      this.persist();
      this.music('tavern');
      let chosen = null, rerolled = !!rew.rerolled;
      const draw = () => {
        const root = this.show(`${this.topbar()}<div class="scr center-scr" style="position:relative">
          <div class="h2" style="margin-top:6px">${rew.title || (rew.kind === 'boss' ? 'Босс повержен!' : 'Победа!')}</div>
          <div class="loot">${rew.gold ? `<span class="pill gold">💰 +${rew.gold}</span>` : ''}</div>
          ${rew.relic ? `<div class="relic-big">${relicIcon(rew.relic, 'ra')}<div><b>${esc(T.RELICS[rew.relic].name)}</b><span>${esc(T.RELICS[rew.relic].text)}</span></div></div>` : ''}
          ${rew.cards.length ? `<div class="sub">Выберите карту для колоды</div>
          <div class="reward-row">${rew.cards.map((id, i) => cardHTML(id, { attr: `data-a="pick" data-i="${i}"`, cls: chosen === null ? '' : chosen === i ? 'chosen playable' : 'faded' })).join('')}</div>` : ''}
          <div class="panel-actions">
            ${rew.cards.length && !rerolled ? '<button class="btn ghost" data-a="reroll">Другие карты <span class="ad">реклама</span></button>' : ''}
            <button class="btn dark" data-a="skip">${rew.cards.length ? 'Пропустить' : 'Дальше'}</button>
            ${rew.cards.length ? `<button class="btn" data-a="take" ${chosen === null ? 'disabled' : ''}>Взять карту</button>` : ''}
          </div></div>`, 'reward-scr', {
          pick: (el) => { chosen = +el.dataset.i; A.fx('select'); draw(); },
          reroll: async (b) => {
            if (!(await this.confirm('Посмотреть рекламу и получить 3 новые карты на выбор?', 'Смотреть', 'Не надо'))) return;
            b = $('[data-a="reroll"]') || b;
            b.disabled = true;
            if (await PF.rewarded()) { rew.cards = T.Run.cardRewards(r, rew.kind || 'fight'); rew.rerolled = rerolled = true; chosen = null; this.persist(); draw(); }
            else { this.toast('Реклама недоступна'); b.disabled = false; }
          },
          skip: () => this.afterReward(rew),
          take: () => { if (chosen === null) return; r.deck.push(rew.cards[chosen]); A.fx('relic'); this.toast(`«${T.CARDS[rew.cards[chosen]].n}» добавлена в колоду`); this.afterReward(rew); },
        });
        if (rew.relic && !rew._shown) { rew._shown = true; A.fx('relic'); const rb = $('.relic-big', root); if (rb) { const c = center(rb); FX.burst(c.x, c.y, 'arcane', 40, 260); } }
      };
      draw();
    },
    afterReward(rew) {
      const r = this.run;
      r.pendingReward = null;
      if (rew.kind === 'boss') {
        const won = T.Run.bossDone(r);
        const m = this.save.meta;
        m.bestAct = Math.max(m.bestAct, r.act);
        const unl = [];
        for (const [id, h] of Object.entries(T.HEROES)) if (h.unlock && !m.unlocked.includes(id) && (won ? 4 : r.act) >= h.unlock.act) { m.unlocked.push(id); unl.push(h); }
        if (r.node) r.node.resolved = true;
        this.persist();
        if (won) return this.victory(unl);
        return this.actScreen(unl);
      }
      this.finishNode(true);
    },
    actScreen(unl) {
      const r = this.run;
      this.music('map');
      const el = { 1: 'fire', 2: 'void', 3: 'fire' }[r.act];
      this.show(`<div class="scene act-scene">${T.scene(r.act)}</div><div class="center-scr scr act-trans" style="justify-content:center">
        ${artBox('ui_stairs', el, 'lg stairs')}
        <div class="act-num">Акт ${['', 'I', 'II', 'III'][r.act]}</div>
        <div class="logo-title title-gold" style="font-size:clamp(28px,8vw,48px);text-align:center">${T.ACT_NAMES[r.act].split(' · ')[1]}</div>
        <div class="sub">Вы спускаетесь глубже. Отдых на лестнице восстановил силы: ❤ ${r.hp}/${r.maxHp}</div>
        ${unl.map((h) => `<div class="unlock">Открыт новый герой: ${esc(h.name)}, ${esc(h.title)}</div>`).join('')}
        <button class="btn" data-a="go">В путь</button></div>`, '', { go: async () => { await PF.interstitial(); this.mapScreen(true); } });
      A.fx('relic');
    },

    /* ================= СОБЫТИЕ ================= */
    eventScreen(evId) {
      const r = this.run, ev = T.EVENTS.find((e) => e.id === evId);
      this.music('tavern');
      const root = this.show(`${this.topbar()}<div class="scr center-scr" style="position:relative;justify-content:center">
        <div class="panel parch" style="animation:none">
          ${artBox('ev_' + ev.id, T.EV_EL[ev.id], 'md')}<div class="h2">${esc(ev.title)}</div>
          <div class="event-text" id="evText">${esc(ev.text)}</div>
          <div class="opts" id="evOpts">${ev.opts.map((o, i) => `<button class="opt" data-a="opt" data-i="${i}" ${o.can && !o.can(r) ? 'disabled' : ''}><b>${esc(o.label)}</b>${o.hint ? `<span>${esc(o.hint)}</span>` : ''}</button>`).join('')}</div>
        </div></div>`, 'event-scr', {
        opt: async (el) => {
          const o = ev.opts[+el.dataset.i];
          let fight = null, flag = null;
          const api = T.Run.eventApi(r, { fight: (id) => (fight = id), cards: () => (flag = 'cards'), remove: () => (flag = 'remove') });
          const res = o.fx(r, api);
          this.persist();
          if (res === '__fight') {
            $('#evText', root).textContent = 'Крышка распахивается, обнажая ряды зубов. Это мимик!';
            $('#evOpts', root).innerHTML = '<button class="btn" data-a="fight">К бою!</button>';
            this.acts.fight = () => { r.node.type = 'elite'; r.node.enemy = fight; this.persist(); this.battleScreen(fight, 'elite'); };
            A.fx('roar');
            return;
          }
          if (flag === 'cards') return this.rewardScreen({ gold: 0, cards: T.Run.cardRewards(r, 'fight'), relic: null, title: 'Партия с бардами', kind: 'fight' });
          if (flag === 'remove') { await this.deckModal(true); this.closeModal(); return this.finishNode(); }
          A.fx(/реликв|золот|HP/.test(res) ? 'coin' : 'click');
          $('#evText', root).textContent = res;
          $('#evOpts', root).innerHTML = '<button class="btn" data-a="next">Дальше</button>';
          $$('.topbar', root).forEach((t) => (t.outerHTML = this.topbar()));
        },
        next: () => this.finishNode(),
      });
    },

    /* ================= ЛАВКА ================= */
    shopScreen(shop) {
      const r = this.run;
      this.music('tavern');
      const lines = ['Всё по-честному, почти.', 'Золото вперёд, путник.', 'Редкий товар! Почти не проклят.'];
      const draw = () => {
        this.show(`${this.topbar()}<div class="scr center-scr" style="position:relative">
          <div class="merchant">${artBox('merchant', 'holy', 'sm')}<div class="bubble">${lines[(r.floor + r.act) % lines.length]}</div></div>
          <div class="shop-grid">${shop.cards.map((c, i) => `<div class="ware ${c.sold ? 'sold' : ''}">${cardHTML(c.id, { attr: `data-a="buy" data-i="${i}"` })}<span class="price ${r.gold < c.price ? 'no' : ''}">💰 ${c.price}</span></div>`).join('')}</div>
          ${shop.relic ? `<div class="ware ${shop.relic.sold ? 'sold' : ''}"><button class="relic-big" data-a="relic">${relicIcon(shop.relic.id, 'ra')}<div style="text-align:left"><b>${esc(T.RELICS[shop.relic.id].name)}</b><span>${esc(T.RELICS[shop.relic.id].text)}</span></div></button><span class="price ${r.gold < shop.relic.price ? 'no' : ''}">💰 ${shop.relic.price}</span></div>` : ''}
          <div class="services">
            <button class="btn ghost" data-a="remove" ${shop.removed || r.gold < shop.removePrice ? 'disabled' : ''}>🔥 Сжечь карту · ${shop.removePrice}💰</button>
            <button class="btn ghost" data-a="heal" ${shop.healed || r.gold < shop.healPrice || r.hp >= r.maxHp ? 'disabled' : ''}>🍲 Похлёбка +15 HP · ${shop.healPrice}💰</button>
          </div>
          <button class="btn" data-a="leave">Уйти</button></div>`, 'shop-scr', {
          buy: (el) => {
            const c = shop.cards[+el.dataset.i];
            this.modal(`<div class="inspect">${cardHTML(c.id, { cls: 'big' })}${keywordsHTML(T.CARDS[c.id]) ? `<div class="kw-list">${keywordsHTML(T.CARDS[c.id])}</div>` : ''}</div>
              <div class="panel-actions"><button class="btn dark" data-m="close">Назад</button><button class="btn" data-m="buy" ${r.gold < c.price ? 'disabled' : ''}>Купить · ${c.price}💰</button></div>`,
            { acts: { close: () => this.closeModal(), buy: () => { r.gold -= c.price; r.deck.push(c.id); c.sold = true; A.fx('coin'); this.closeModal(); this.persist(); draw(); } } });
          },
          relic: () => {
            const p = shop.relic;
            if (r.gold < p.price) { A.fx('error'); return this.toast('Не хватает золота'); }
            r.gold -= p.price; T.Run.addRelic(r, p.id); p.sold = true; A.fx('relic'); this.persist(); draw();
          },
          remove: async () => { const i = await this.deckModal(true); this.closeModal(); if (i !== null) { r.gold -= shop.removePrice; shop.removed = true; r.removals++; this.persist(); } draw(); },
          heal: () => { r.gold -= shop.healPrice; r.hp = Math.min(r.maxHp, r.hp + 15); shop.healed = true; A.fx('heal'); this.persist(); draw(); },
          leave: () => this.finishNode(),
        });
      };
      draw();
    },

    /* ================= ПРИВАЛ ================= */
    restScreen() {
      const r = this.run;
      this.music('tavern');
      const amt = Math.min(r.maxHp - r.hp, Math.round(r.maxHp * 0.35));
      this.show(`${this.topbar()}<div class="scr center-scr" style="position:relative;justify-content:center">
        ${artBox('ui_rest', 'holy', 'md')}<div class="h2">Привал у очага</div>
        <div class="sub">Впереди босс. Трактирщик наливает тёплого эля и ждёт, что вы решите.</div>
        <div class="rest-opts">
          <button class="rest-card" data-a="rest">${artBox('ui_sleep', 'fire', 'sm')}<b>Отдохнуть</b><span>Восстановить ${amt} HP</span></button>
          <button class="rest-card" data-a="burn">${artBox('ui_burn', 'fire', 'sm')}<b>Сжечь карту</b><span>Удалить слабую карту из колоды</span></button>
        </div></div>`, 'rest-scr', {
        rest: () => { const n = T.Run.rest(r); A.fx('heal'); this.toast(`Вы восстановили ${n} HP`); this.finishNode(); },
        burn: async () => { const i = await this.deckModal(true); this.closeModal(); if (i !== null) this.finishNode(); },
      });
    },

    /* ================= СУНДУК ================= */
    chestScreen() {
      const r = this.run;
      this.music('tavern');
      const root = this.show(`${this.topbar()}<div class="scr center-scr" style="position:relative;justify-content:center">
        <div class="h2">Сундук искателя</div><div class="sub">Нажмите, чтобы открыть</div>
        <button class="chest-big" data-a="open" aria-label="Открыть сундук">${artBox('ui_chest', 'holy', 'lg')}</button><div id="chestLoot" style="display:grid;gap:12px;justify-items:center"></div></div>`, 'chest-scr', {
        open: (el) => {
          if (el.classList.contains('open')) return;
          el.classList.add('open'); el.innerHTML = artBox('ui_chestopen', 'holy', 'lg');
          const rel = T.Run.randRelic(r);
          const g = T.Run.addGold(r, 20);
          if (rel) T.Run.addRelic(r, rel);
          this.persist();
          A.fx('relic');
          const c = center(el); FX.burst(c.x, c.y, 'gold', 60, 320); FX.ring(c.x, c.y, 'gold', 20, 140);
          $('#chestLoot', root).innerHTML = `${rel ? `<div class="relic-big">${relicIcon(rel, 'ra')}<div><b>${esc(T.RELICS[rel].name)}</b><span>${esc(T.RELICS[rel].text)}</span></div></div>` : ''}<span class="pill gold">💰 +${g}</span><button class="btn" data-a="next">Дальше</button>`;
          { const rb = $('#chestLoot .relic-big', root); if (rb) T.MO.flip(rb, el.getBoundingClientRect(), 560); }
          $$('.topbar', root).forEach((t) => (t.outerHTML = this.topbar()));
        },
        next: () => this.finishNode(),
      });
    },

    /* ================= ФИНАЛ ================= */
    statsHTML(r) {
      return `<div class="stats">
        <div class="stat"><b>${Math.min(3, r.act)}</b><span>акт</span></div>
        <div class="stat"><b>${r.stats.floors}</b><span>залов</span></div>
        <div class="stat"><b>${r.stats.fights}</b><span>побед</span></div>
        <div class="stat"><b>${r.stats.kills}</b><span>существ повержено</span></div>
        <div class="stat"><b>${r.stats.gold}</b><span>золота</span></div>
        <div class="stat"><b>${r.deck.length}</b><span>карт в колоде</span></div></div>`;
    },
    async gameOver(reason) {
      const r = this.run;
      const m = this.save.meta;
      m.bestAct = Math.max(m.bestAct, r ? r.act : 0);
      this.run = null; this.persist();
      this.music('map');
      this.show(`<div class="scr center-scr end-scr" style="justify-content:center">
        ${artBox('ui_dead', 'fire', 'lg dead')}<div class="logo-title title-gold" style="font-size:clamp(30px,8vw,50px)">Путь окончен</div>
        <div class="sub">${esc(reason || '')}</div>
        ${r ? this.statsHTML(r) : ''}
        <div class="panel-actions"><button class="btn dark" data-a="menu">В меню</button><button class="btn" data-a="again">Новый забег</button></div></div>`, '',
      { menu: () => this.title(), again: () => this.heroSelect() });
      await PF.interstitial();
    },
    victory(unl) {
      const r = this.run, m = this.save.meta;
      m.wins++; m.bestAct = 4;
      this.run = null; this.persist();
      this.music('tavern');
      this.show(`<div class="scr center-scr end-scr" style="justify-content:center">
        ${artBox('ui_crown', 'holy', 'lg')}<div class="logo-title title-gold" style="font-size:clamp(30px,8vw,52px)">Таверна спасена!</div>
        <div class="sub">Дракон Пустоты повержен. В таверне снова звучат песни, а вашу кружку уже повесили над камином.</div>
        ${this.statsHTML(r)}
        ${unl.map((h) => `<div class="unlock">Открыт новый герой: ${esc(h.name)}</div>`).join('')}
        <div class="credits"><div class="credits-roll">
          <b>Таверна Судьбы</b><span>Герой: ${esc(T.HEROES[r.heroId].name)}, ${esc(T.HEROES[r.heroId].title)}</span>
          <span>Повержены: Атаман Кривой Клык · Королева Склепа · Ксар’Вел</span>
          <span>Пройдено залов: ${r.stats.floors} · Побед: ${r.stats.fights}</span>
          <span>В таверне снова горит очаг.</span><b>Спасибо за игру!</b></div></div>
        <div class="panel-actions"><button class="btn dark" data-a="menu">В меню</button><button class="btn" data-a="again">Новый забег</button></div></div>`, '',
      { menu: () => this.title(), again: () => this.heroSelect() });
      A.fx('win');
      const fire = () => { for (let i = 0; i < 6; i++) setTimeout(() => { const x = innerWidth * (0.15 + Math.random() * 0.7), y = innerHeight * (0.15 + Math.random() * 0.4); FX.burst(x, y, ['gold', 'fire', 'arcane', 'heal'][i % 4], 60, 320); FX.ring(x, y, 'gold', 10, 90); A.fx('coin'); }, i * 320); };
      setTimeout(fire, 200); setTimeout(fire, 2400);
    },

    /* ================= Сцены для скриншотов площадок (?shot=...) ================= */
    /* Сценарий промо-видео (~27 с): титул → герои → карта → босс → настоящий бой (ход за игрока делает ИИ) */
    async video() {
      const w = (ms) => new Promise((r) => setTimeout(r, ms));
      this.save.meta.fx = 'full'; this.applyFx(); this.save.meta.tut = 9;
      this.title(); await w(2600);
      this.heroSelect(); await w(900);
      const picks = $$('.hero-pick'); if (picks[1]) { this.action('pick', picks[1]); await w(900); this.action('pick', picks[0]); } await w(900);
      const r = (this.run = T.Run.create('pyro', 4242)); r.path = []; r.relics = ['tankard', 'ember']; r.gold = 87;
      this.mapScreen(); await w(1600);
      const n0 = r.map[0].findIndex((n) => n.type === 'fight');
      await this.enterNode(n0 < 0 ? 0 : n0); // перелёт фигурки и вход в бой
      // подменяем бой на сцену с боссом для зрелищности
      this.leaveBattle();
      r.act = 1; r.deck = ['p_phoenix', 'p_fate', 'p_familiar', 'n_drake', 'p_lance', 'p_wave', 'n_sage', 'p_pupil', 'p_blizzard', 'p_spark'];
      this.battleScreen('fang', 'boss');
      const B = this.B;
      await w(3400);
      while (this.busy) await w(100);
      const P = B.sides[0], E = B.sides[1];
      P.maxMana = P.mana = 7; E.maxMana = 6;
      ['p_familiar', 'n_drake'].forEach((id) => { const m = B.summonMinion(0, id); m.sleeping = false; });
      ['e_bandit', 'n_golem', 'e_cutpurse'].forEach((id) => B.summonMinion(1, id));
      P.hand = ['p_wave', 'p_lance', 'p_phoenix', 'p_spark', 'p_fate'].map((id, i) => ({ uid: 'v' + i, id }));
      E.hero.hp = 21; B.takeEvents(); this.renderBattle();
      const t0 = Date.now();
      while (Date.now() - t0 < 16000 && this.B === B && !B.over) {
        if (this.busy || B.active !== 0) { await w(120); continue; }
        P.hero.hp = Math.max(P.hero.hp, 12);
        const a = B.aiStep(0);
        if (!a || a.k === 'end') { await w(400); await this.endTurn(); continue; }
        await w(350);
        await this.doAct(a, a.k === 'play' ? this.elOf(a.uid) : null);
      }
    },
    shot(kind) {
      document.documentElement.classList.add('shotmode');
      if (kind === 'video') { document.documentElement.classList.remove('shotmode'); document.documentElement.classList.add('shotvideo'); return this.video(); }
      const r = (this.run = T.Run.create(kind === 'battle3' ? 'iron' : 'pyro', 4242));
      r.path = []; r.relics = ['tankard', 'ember', 'dice']; r.gold = 87;
      if (kind === 'title') return this.title();
      if (kind === 'select') return this.heroSelect();
      if (kind === 'map') { T.Run.enter(r, 1); r.path.push([0, 1]); r.node = null; return this.mapScreen(); }
      if (kind === 'reward') return this.rewardScreen({ gold: 24, cards: ['p_fate', 'p_phoenix', 'n_hydra'], relic: 'amulet', kind: 'elite' });
      if (kind === 'victory') { r.stats = { kills: 41, fights: 14, elites: 3, bosses: 3, gold: 410, floors: 21, turns: 120 }; return this.victory([]); }
      const enemy = kind === 'battle2' ? 'queen' : kind === 'battle3' ? 'dragon' : 'fang';
      r.act = kind === 'battle2' ? 2 : kind === 'battle3' ? 3 : 1;
      r.deck = r.heroId === 'iron' ? ['i_warlord', 'i_rampart', 'i_greataxe', 'n_hydra', 'i_maiden', 'i_berserk', 'n_golem', 'i_bash'] : ['p_phoenix', 'p_fate', 'p_familiar', 'n_drake', 'p_lance', 'p_wave', 'n_sage', 'p_pupil'];
      this.battleScreen(enemy, 'boss');
      const B = this.B;
      const setup = () => {
        document.querySelector('.cutscene')?.remove();
        const P = B.sides[0], E = B.sides[1];
        P.maxMana = P.mana = 7; E.maxMana = E.mana = 7;
        P.board = []; E.board = [];
        (r.heroId === 'iron' ? ['i_rampart', 'i_berserk', 'n_hydra', 'i_maiden'] : ['p_familiar', 'n_drake', 'p_phoenix', 'n_sage']).forEach((id) => { const m = B.summonMinion(0, id); m.sleeping = false; });
        (enemy === 'fang' ? ['e_bandit', 'n_golem', 'e_cutpurse'] : enemy === 'queen' ? ['e_boneknight', 'e_ghoul', 'e_darkknight'] : ['e_wyrm', 'e_crystal', 't_whelp']).forEach((id) => B.summonMinion(1, id));
        P.hero.hp = 21; E.hero.hp = Math.round(E.hero.maxHp * 0.62); P.hero.armor = r.heroId === 'iron' ? 6 : 0;
        P.hand = (r.heroId === 'iron' ? ['i_greataxe', 'i_execute', 'i_whirl', 'n_ogre', 'i_brace'] : ['p_fate', 'p_lance', 'p_blizzard', 'p_spark', 'n_titan']).map((id, i) => ({ uid: 'shot' + i, id }));
        B.takeEvents(); this.busy = false; this.renderBattle();
      };
      setTimeout(setup, 4400);
    },
  };

  T.game = G;
  G.boot();
})();
