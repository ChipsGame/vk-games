/* Таверна Судьбы — правила боя, ИИ и логика забега. Без DOM: используется и игрой, и симулятором баланса. */
(function () {
  const T = globalThis.TOF;
  const MAX_BOARD = 6;
  const MAX_HAND = 8;
  T.MAX_BOARD = MAX_BOARD;

  class RNG {
    constructor(s) { this.s = s >>> 0 || 1; }
    next() {
      let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    int(n) { return Math.floor(this.next() * n); }
    pick(a) { return a.length ? a[this.int(a.length)] : null; }
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  }
  T.RNG = RNG;

  const val = (m) => m.atk + m.hp + (m.kws.has('taunt') ? 1 : 0) + (m.ward ? 2 : 0) + (m.kws.has('poison') ? 2 : 0) + (m.kws.has('lifesteal') ? 1 : 0);

  /* ================= БОЙ ================= */
  class Battle {
    constructor(o) {
      this.rng = new RNG(o.seed);
      this.ev = [];
      this.uidN = 1;
      this.over = null;
      this.active = 0;
      this.turnNo = 0;
      this.relics = new Set(o.relics || []);
      this.goldGained = 0;
      this.kills = 0;
      this.enemyDef = o.enemy;
      const hd = T.HEROES[o.heroId];
      const pw = Object.assign({}, hd.power, { cost: Math.max(0, hd.power.cost - (this.relics.has('mirror') ? 1 : 0)) });
      const e = o.enemy;
      const ehp = Math.round(e.hp * (o.hpMul || 1));
      this.sides = [
        this.mkSide(0, { name: hd.name, art: hd.art, el: hd.el, hp: o.hp, maxHp: o.maxHp, deck: o.deck, power: pw }),
        this.mkSide(1, { name: e.name, art: e.art, el: e.el, hp: ehp, maxHp: ehp, deck: e.deck, power: e.power || null }),
      ];
      this.sides[1].manaBonus = e.mana || 0;
      this.sides[1].isBoss = e.kind === 'boss';
      this.sides[1].kind = e.kind;
    }
    mkSide(i, d) {
      return {
        i,
        hero: { uid: 'h' + i, side: i, hero: true, name: d.name, art: d.art, el: d.el, hp: d.hp, maxHp: d.maxHp, armor: 0, weapon: null, attacks: 0, frozen: false, stunned: false, kws: new Set(), ward: false },
        board: [], hand: [], grave: [],
        deck: this.rng.shuffle(d.deck.map((id) => ({ uid: 'c' + this.uidN++, id }))),
        mana: 0, maxMana: 0, powerUsed: false, power: d.power, manaBonus: 0, enraged: false,
      };
    }
    emit(e) { this.ev.push(e); }
    takeEvents() { const e = this.ev; this.ev = []; return e; }
    ent(uid) {
      if (uid === 'h0') return this.sides[0].hero;
      if (uid === 'h1') return this.sides[1].hero;
      for (const S of this.sides) { const m = S.board.find((x) => x.uid === uid); if (m) return m; }
      return null;
    }

    start() {
      const P = this.sides[0], E = this.sides[1];
      if (this.relics.has('amulet')) P.hero.armor = 5;
      if (this.relics.has('brand') && (E.kind === 'elite' || E.kind === 'boss')) { E.hero.hp -= 6; this.emit({ t: 'dmg', uid: 'h1', n: 6, el: 'beast' }); }
      this.draw(0, 3 + (this.relics.has('quill') ? 1 : 0));
      this.draw(1, 3);
      if (this.relics.has('horn')) { const m = this.summonMinion(0, 't_militia'); if (m) m.ward = true; }
      this.startTurn(0);
    }

    startTurn(si) {
      if (this.over) return;
      this.active = si;
      this.turnNo++;
      const S = this.sides[si];
      const first = S.maxMana === 0;
      const add = 1 + (first ? S.manaBonus + (si === 0 && this.relics.has('crown') ? 1 : 0) : 0);
      S.maxMana = Math.min(10, S.maxMana + add);
      S.mana = S.maxMana + (first && si === 0 && this.relics.has('coin') ? 1 : 0);
      S.powerUsed = false;
      for (const ch of [S.hero, ...S.board]) { ch.stunned = ch.frozen; ch.frozen = false; ch.attacks = 0; ch.sleeping = false; }
      this.emit({ t: 'turn', side: si, n: this.turnNo });
      this.draw(si, 1);
      if (this.turnNo > 44) { // «Таверна закрывается» — защита от бесконечных боёв
        const n = Math.ceil((this.turnNo - 44) / 2);
        this.damage(this.sides[0].hero, n, { el: 'void' }); this.damage(this.sides[1].hero, n, { el: 'void' });
      }
      if (si === 0 && this.relics.has('ember')) { const t = this.randEnemyOf(0, true); if (t) this.damage(t, 1, { side: 0, el: 'fire' }); }
      for (const m of [...S.board]) { const d = T.CARDS[m.id]; if (d.startTurn && m.hp > 0) this.trig(d.startTurn, si, m, null, d); }
      this.cleanup();
    }

    endTurn() {
      if (this.over) return;
      const si = this.active, S = this.sides[si];
      for (const m of [...S.board]) { const d = T.CARDS[m.id]; if (d.endTurn && m.hp > 0) this.trig(d.endTurn, si, m, null, d); }
      if (si === 0 && this.relics.has('herbs')) this.heal(S.hero, 1);
      this.cleanup();
      if (this.over) return;
      this.emit({ t: 'endTurn', side: si });
      this.startTurn(1 - si);
    }

    draw(si, n) {
      const S = this.sides[si];
      for (let k = 0; k < n; k++) {
        if (!S.deck.length) {
          if (!S.grave.length) { this.emit({ t: 'empty', side: si }); continue; }
          S.deck = this.rng.shuffle(S.grave.map((c) => ({ uid: 'c' + this.uidN++, id: c.id })));
          S.grave = [];
          this.emit({ t: 'shuffle', side: si });
        }
        const c = S.deck.pop();
        if (S.hand.length >= MAX_HAND) { S.grave.push(c); this.emit({ t: 'burn', side: si, id: c.id }); }
        else { S.hand.push(c); this.emit({ t: 'draw', side: si, uid: c.uid }); }
      }
    }

    targetsFor(si, spec) {
      const me = this.sides[si], foe = this.sides[1 - si];
      const alive = (b) => b.filter((m) => m.hp > 0);
      switch (spec) {
        case 'any': return [me.hero, foe.hero, ...alive(me.board), ...alive(foe.board)].map((e) => e.uid);
        case 'enemy': return [foe.hero, ...alive(foe.board)].map((e) => e.uid);
        case 'enemyMinion': return alive(foe.board).map((e) => e.uid);
        case 'friendlyMinion': return alive(me.board).map((e) => e.uid);
        case 'minion': return [...alive(me.board), ...alive(foe.board)].map((e) => e.uid);
        case 'damagedEnemyMinion': return alive(foe.board).filter((m) => m.hp < m.maxHp).map((e) => e.uid);
        default: return [];
      }
    }

    canPlay(si, uid) {
      const S = this.sides[si];
      const h = S.hand.find((c) => c.uid === uid);
      if (!h || this.over || this.active !== si) return { ok: false };
      const d = T.CARDS[h.id];
      if (d.c > S.mana) return { ok: false, why: 'Не хватает маны' };
      if (d.t === 'm' && S.board.length >= MAX_BOARD) return { ok: false, why: 'Стол заполнен' };
      const targets = d.tgt ? this.targetsFor(si, d.tgt) : [];
      if (d.t === 's' && d.tgt && !targets.length) return { ok: false, why: 'Нет подходящей цели' };
      return { ok: true, need: !!d.tgt && targets.length > 0, targets, d };
    }

    play(si, uid, tid) {
      const chk = this.canPlay(si, uid);
      if (!chk.ok) return false;
      const d = chk.d, S = this.sides[si];
      let t = null;
      if (chk.need) {
        t = tid ? this.ent(tid) : null;
        if (t && !chk.targets.includes(t.uid)) return false;
        if (!t && d.t === 's') return false;
      }
      S.mana -= d.c;
      const hi = S.hand.findIndex((c) => c.uid === uid);
      const h = S.hand.splice(hi, 1)[0];
      this.emit({ t: 'play', side: si, id: h.id, uid: h.uid, kind: d.t, target: t && t.uid });
      if (d.t === 'm') {
        const m = this.summonMinion(si, h.id, h.uid);
        if (d.play && m) this.trig(d.play, si, m, t, d);
      } else if (d.t === 's') {
        this.emit({ t: 'cast', side: si, id: h.id, el: d.el, target: t && t.uid });
        this.trig(d.play, si, null, t, d);
        S.grave.push(h);
        for (const m of [...S.board]) { const md = T.CARDS[m.id]; if (md.spell && m.hp > 0) this.trig(md.spell, si, m, null, md); }
      } else if (d.t === 'w') {
        this.equip(si, d.a, d.h, d.kws, h);
        if (d.play) this.trig(d.play, si, null, t, d);
      }
      this.cleanup();
      return true;
    }

    summonMinion(si, id, fromUid) {
      const S = this.sides[si];
      if (S.board.length >= MAX_BOARD) return null;
      const d = T.CARDS[id];
      const kws = new Set(d.kws);
      const ward = kws.delete('ward');
      const m = { uid: 'm' + this.uidN++, side: si, id, name: d.n, art: d.art, el: d.el, atk: d.a, hp: d.h, maxHp: d.h, kws, ward, sleeping: !kws.has('charge'), attacks: 0, frozen: false, stunned: false, token: d.cls === 'token', from: fromUid || null };
      S.board.push(m);
      this.emit({ t: 'summon', uid: m.uid, side: si, from: fromUid || null });
      return m;
    }

    ctx(si, me, t, d) {
      const g = this, foe = 1 - si;
      const life = !!(d && d.t === 's' && d.kws && d.kws.includes('lifesteal'));
      const el = (d && d.el) || 'arcane';
      return {
        g, side: si, foe, me, t, card: d,
        get myHero() { return g.sides[si].hero; },
        get foeHero() { return g.sides[foe].hero; },
        dmg: (x, n) => x && g.damage(x, n, { side: si, el, lifesteal: life }),
        heal: (x, n) => x && g.heal(x, n),
        draw: (n) => g.draw(si, n),
        summon: (id, n = 1) => { for (let i = 0; i < n; i++) g.summonMinion(si, id); },
        buff: (m, a, h) => m && g.buff(m, a, h),
        armor: (n) => g.addArmor(si, n),
        freeze: (x) => x && g.freeze(x),
        equip: (a, dur, kws) => g.equip(si, a, dur, kws || [], null),
        randEnemy: (withHero) => g.randEnemyOf(si, withHero),
        enemyMinions: () => g.sides[foe].board.filter((m) => m.hp > 0),
        myMinions: () => g.sides[si].board.filter((m) => m.hp > 0),
        allMinions: () => [...g.sides[0].board, ...g.sides[1].board].filter((m) => m.hp > 0),
        pick: (a) => g.rng.pick(a),
        discard: () => g.discardRandom(si),
        gold: (n) => { if (si === 0) { g.goldGained += n; g.emit({ t: 'gold', n }); } },
        addKw: (m, k) => { if (!m) return; if (k === 'ward') m.ward = true; else m.kws.add(k); g.emit({ t: 'buff', uid: m.uid }); },
        destroy: (m) => { if (!m) return; m.hp = 0; g.emit({ t: 'destroy', uid: m.uid }); },
      };
    }
    trig(fn, si, me, t, d) { fn(this.ctx(si, me, t, d)); }

    damage(t, n, o = {}) {
      if (!t || n <= 0) return 0;
      if (!t.hero && t.hp <= 0) return 0;
      if (t.ward) { t.ward = false; this.emit({ t: 'ward', uid: t.uid }); return 0; }
      if (t.hero) {
        const ab = Math.min(t.armor, n);
        t.armor -= ab; t.hp -= n - ab;
      } else {
        t.hp -= n;
        if (o.poison && t.hp > 0) t.hp = 0;
      }
      this.emit({ t: 'dmg', uid: t.uid, n, el: o.el || 'beast', poison: !!o.poison });
      if (o.lifesteal && o.side != null) this.heal(this.sides[o.side].hero, n);
      if (!t.hero && t.hp > 0) { const d = T.CARDS[t.id]; if (d.hurt) this.trig(d.hurt, t.side, t, null, d); }
      const S = this.sides[t.side];
      if (t.hero && S.isBoss && !S.enraged && t.hp > 0 && t.hp <= t.maxHp / 2) {
        S.enraged = true; S.maxMana = Math.min(10, S.maxMana + 1);
        this.emit({ t: 'enrage', side: t.side });
      }
      return n;
    }
    heal(t, n) {
      if (!t || t.hp <= 0 || n <= 0) return;
      const b = t.hp; t.hp = Math.min(t.maxHp, t.hp + n);
      if (t.hp > b) this.emit({ t: 'heal', uid: t.uid, n: t.hp - b });
    }
    buff(m, a, h) { m.atk = Math.max(0, m.atk + a); m.hp += h; m.maxHp += h; this.emit({ t: 'buff', uid: m.uid, a, h }); }
    addArmor(si, n) { this.sides[si].hero.armor += n; this.emit({ t: 'armor', uid: 'h' + si, n }); }
    freeze(x) { x.frozen = true; this.emit({ t: 'freeze', uid: x.uid }); }
    equip(si, a, dur, kws, card) {
      const H = this.sides[si].hero;
      if (H.weapon && H.weapon.card) this.sides[si].grave.push(H.weapon.card);
      H.weapon = { atk: a, dur, kws: new Set(kws || []), card: card || null };
      this.emit({ t: 'equip', uid: H.uid });
    }
    randEnemyOf(si, withHero) {
      const F = this.sides[1 - si];
      const l = F.board.filter((m) => m.hp > 0);
      if (withHero) l.push(F.hero);
      return this.rng.pick(l);
    }
    discardRandom(si) {
      const S = this.sides[si];
      if (!S.hand.length) return;
      const c = S.hand.splice(this.rng.int(S.hand.length), 1)[0];
      S.grave.push(c);
      this.emit({ t: 'discard', side: si, uid: c.uid, id: c.id });
    }

    /* ---- атаки ---- */
    atkOf(ch) { return ch.hero ? (ch.weapon ? ch.weapon.atk : 0) : ch.atk; }
    canAttack(ch) {
      if (!ch || this.over || ch.side !== this.active || ch.hp <= 0 || ch.stunned || ch.attacks >= 1) return false;
      if (ch.hero) return !!ch.weapon && ch.weapon.atk > 0;
      return !ch.sleeping && ch.atk > 0;
    }
    attackTargets(ch) {
      const F = this.sides[1 - ch.side];
      const alive = F.board.filter((m) => m.hp > 0);
      const taunts = alive.filter((m) => m.kws.has('taunt'));
      return (taunts.length ? taunts : [F.hero, ...alive]).map((e) => e.uid);
    }
    attack(aUid, tUid) {
      const a = this.ent(aUid), t = this.ent(tUid);
      if (!this.canAttack(a) || !t || !this.attackTargets(a).includes(t.uid)) return false;
      a.attacks++;
      this.emit({ t: 'attack', a: a.uid, d: t.uid });
      const atk = this.atkOf(a);
      const poison = a.hero ? a.weapon.kws.has('poison') : a.kws.has('poison');
      this.damage(t, atk, { side: a.side, el: a.hero ? 'steel' : a.el, poison, lifesteal: !a.hero && a.kws.has('lifesteal') });
      if (!t.hero && t.atk > 0) this.damage(a, t.atk, { side: t.side, el: t.el, poison: t.kws.has('poison'), lifesteal: t.kws.has('lifesteal') });
      if (a.hero && a.weapon) {
        a.weapon.dur--;
        if (a.weapon.dur <= 0) { if (a.weapon.card) this.sides[a.side].grave.push(a.weapon.card); a.weapon = null; this.emit({ t: 'weaponBreak', uid: a.uid }); }
      }
      this.cleanup();
      return true;
    }

    /* ---- сила героя ---- */
    canPower(si) {
      const S = this.sides[si];
      if (this.over || this.active !== si || !S.power || S.powerUsed || S.mana < S.power.cost) return false;
      if (S.power.tgt && !this.targetsFor(si, S.power.tgt).length) return false;
      if (/summon/.test(S.power.fx.toString()) && S.board.length >= MAX_BOARD) return false;
      return true;
    }
    usePower(si, tid) {
      if (!this.canPower(si)) return false;
      const S = this.sides[si];
      let t = null;
      if (S.power.tgt) { t = this.ent(tid); if (!t || !this.targetsFor(si, S.power.tgt).includes(t.uid)) return false; }
      S.mana -= S.power.cost; S.powerUsed = true;
      this.emit({ t: 'power', side: si, target: t && t.uid, el: S.hero.el });
      this.trig(S.power.fx, si, null, t, { el: S.hero.el, kws: [], t: 'p' });
      this.cleanup();
      return true;
    }

    cleanup() {
      let changed = true;
      while (changed) {
        changed = false;
        for (const S of this.sides) {
          const dead = S.board.filter((m) => m.hp <= 0);
          if (!dead.length) continue;
          changed = true;
          S.board = S.board.filter((m) => m.hp > 0);
          for (const m of dead) {
            this.emit({ t: 'die', uid: m.uid, side: S.i });
            if (!m.token) S.grave.push({ uid: 'c' + this.uidN++, id: m.id });
            if (S.i === 1) { this.kills++; if (this.relics.has('fang')) this.heal(this.sides[0].hero, 1); }
            const d = T.CARDS[m.id];
            if (d.death) this.trig(d.death, S.i, m, null, d);
          }
        }
      }
      if (this.over) return;
      const pd = this.sides[0].hero.hp <= 0, ed = this.sides[1].hero.hp <= 0;
      if (pd || ed) { this.over = pd ? 'lose' : 'win'; this.emit({ t: 'over', result: this.over }); }
    }

    revive(frac) {
      const H = this.sides[0].hero;
      H.hp = Math.max(1, Math.round(H.maxHp * frac));
      this.over = null;
      this.emit({ t: 'heal', uid: 'h0', n: H.hp });
    }

    /* ---- сохранение боя (требование 1.9: прогресс не теряется при обновлении страницы) ---- */
    snapshot() {
      const ent = (e) => Object.assign({}, e, { kws: [...e.kws], weapon: e.weapon ? Object.assign({}, e.weapon, { kws: [...e.weapon.kws] }) : null });
      return {
        rs: this.rng.s, uidN: this.uidN, over: this.over, active: this.active, turnNo: this.turnNo, goldGained: this.goldGained, kills: this.kills,
        sides: this.sides.map((S) => ({
          hero: ent(S.hero), board: S.board.map(ent), hand: S.hand.slice(), deck: S.deck.slice(), grave: S.grave.slice(),
          mana: S.mana, maxMana: S.maxMana, powerUsed: S.powerUsed, manaBonus: S.manaBonus, enraged: S.enraged,
        })),
      };
    }
    restore(snap) {
      const ent = (e) => Object.assign({}, e, { kws: new Set(e.kws), weapon: e.weapon ? Object.assign({}, e.weapon, { kws: new Set(e.weapon.kws) }) : null });
      this.rng.s = snap.rs; this.uidN = snap.uidN; this.over = snap.over; this.active = snap.active; this.turnNo = snap.turnNo;
      this.goldGained = snap.goldGained; this.kills = snap.kills; this.ev = [];
      snap.sides.forEach((d, i) => {
        const S = this.sides[i];
        S.hero = ent(d.hero); S.board = d.board.map(ent); S.hand = d.hand.slice(); S.deck = d.deck.slice(); S.grave = d.grave.slice();
        S.mana = d.mana; S.maxMana = d.maxMana; S.powerUsed = d.powerUsed; S.manaBonus = d.manaBonus; S.enraged = d.enraged;
      });
      return this;
    }

    act(a) {
      if (!a) return false;
      if (a.k === 'play') return this.play(this.active, a.uid, a.target);
      if (a.k === 'attack') return this.attack(a.a, a.t);
      if (a.k === 'power') return this.usePower(this.active, a.target);
      if (a.k === 'end') { this.endTurn(); return true; }
      return false;
    }

    /* ================= ИИ ================= */
    aiStep(si) {
      if (this.over || this.active !== si) return null;
      const S = this.sides[si];
      const hand = S.hand.slice().sort((a, b) => T.CARDS[b.id].c - T.CARDS[a.id].c);
      // сначала атаки, если есть смертельный удар
      const lethal = this.aiLethal(si);
      if (lethal) return lethal;
      for (const h of hand) {
        const chk = this.canPlay(si, h.uid);
        if (!chk.ok) continue;
        const pick = this.aiChoose(si, chk.d, chk);
        if (pick === false) continue;
        return { k: 'play', uid: h.uid, target: pick };
      }
      if (this.canPower(si)) {
        const p = S.power;
        if (!p.tgt) return { k: 'power', target: null };
        const t = this.aiTargetBy(si, p.ai || { k: 'dmg', n: 1 }, this.targetsFor(si, p.tgt));
        if (t) return { k: 'power', target: t };
      }
      for (const ch of [...S.board, S.hero]) {
        if (!this.canAttack(ch)) continue;
        const t = this.aiAttackTarget(ch);
        if (t) return { k: 'attack', a: ch.uid, t };
      }
      return { k: 'end' };
    }
    aiLethal(si) {
      const S = this.sides[si], F = this.sides[1 - si];
      if (F.board.some((m) => m.hp > 0 && m.kws.has('taunt'))) return null;
      const atks = [...S.board, S.hero].filter((c) => this.canAttack(c));
      const sum = atks.reduce((s, c) => s + this.atkOf(c), 0);
      if (atks.length && sum >= F.hero.hp + F.hero.armor) return { k: 'attack', a: atks[0].uid, t: F.hero.uid };
      return null;
    }
    aiChoose(si, d, chk) {
      const ai = d.ai || {};
      const S = this.sides[si], F = this.sides[1 - si];
      const foeM = F.board.filter((m) => m.hp > 0), myM = S.board.filter((m) => m.hp > 0);
      if (d.t === 'w' && S.hero.weapon) return false;
      if (d.t === 'm') {
        if (!chk.need) return null;
        const t = this.aiTargetBy(si, ai, chk.targets);
        return t || null;
      }
      if (!chk.need) {
        if (ai.k === 'aoe') {
          if (ai.self) {
            const n = d.id === 'i_whirl' ? 1 : 3;
            const gain = foeM.reduce((s, m) => s + (m.hp <= n && !m.ward ? val(m) : 1), 0);
            const loss = myM.reduce((s, m) => s + (m.hp <= n && !m.ward ? val(m) : 0), 0);
            return gain - loss >= 4 ? null : false;
          }
          return foeM.length >= 2 || (foeM.length >= 1 && S.hand.length <= 2) || (d.id === 'a_harvest' || d.id === 'p_blizzard' || d.id === 'e_lava') ? null : false;
        }
        if (ai.k === 'heal') return S.hero.maxHp - S.hero.hp >= ai.n ? null : false;
        if (ai.k === 'draw' && d.id === 'a_pact' && S.hero.hp <= 8) return false;
        return null;
      }
      const t = this.aiTargetBy(si, ai, chk.targets);
      return t || false;
    }
    aiTargetBy(si, ai, targets) {
      const ents = targets.map((u) => this.ent(u)).filter(Boolean);
      const foe = ents.filter((e) => e.side !== si), mine = ents.filter((e) => e.side === si && !e.hero);
      const foeMin = foe.filter((e) => !e.hero);
      const face = foe.find((e) => e.hero);
      const byVal = (a, b) => val(b) - val(a);
      switch (ai.k) {
        case 'dmg':
        case 'dmgArmor': {
          const n = ai.k === 'dmgArmor' ? this.sides[si].hero.armor : ai.n;
          if (n <= 0) return null;
          if (face && face.hp + face.armor <= n) return face.uid;
          const kills = foeMin.filter((e) => !e.ward && e.hp <= n).sort(byVal);
          if (kills.length) return kills[0].uid;
          const ward = foeMin.find((e) => e.ward);
          if (ward && n <= 2) return ward.uid;
          if (face) return face.uid;
          return foeMin.sort(byVal)[0]?.uid || null;
        }
        case 'buff': return mine.sort((a, b) => b.atk + b.hp - (a.atk + a.hp))[0]?.uid || null;
        case 'debuff': return foeMin.filter((e) => e.atk >= 2).sort((a, b) => b.atk - a.atk)[0]?.uid || null;
        case 'destroy': return foeMin.sort(byVal)[0]?.uid || null;
        default: return (foeMin.sort((a, b) => b.atk - a.atk)[0] || face || null)?.uid || null;
      }
    }
    aiAttackTarget(ch) {
      const S = this.sides[ch.side], F = this.sides[1 - ch.side];
      const tg = this.attackTargets(ch).map((u) => this.ent(u));
      const atk = this.atkOf(ch);
      const poison = ch.hero ? ch.weapon.kws.has('poison') : ch.kws.has('poison');
      const kills = (e) => !e.ward && (e.hp <= atk || poison);
      const dies = (e) => !ch.hero && !ch.ward && (e.atk >= ch.hp || e.kws.has('poison'));
      if (!tg.some((e) => e.hero)) {
        tg.sort((a, b) => (kills(b) && !dies(b)) - (kills(a) && !dies(a)) || kills(b) - kills(a) || a.hp - b.hp);
        return tg[0].uid;
      }
      let best = null, bs = 0;
      for (const e of tg) {
        if (e.hero) continue;
        let s;
        if (ch.hero) {
          s = kills(e) && S.hero.hp - e.atk > 10 ? val(e) - e.atk : -1;
        } else {
          s = (kills(e) ? val(e) : 0) - (dies(e) ? val(ch) : 0) + (e.ward && !dies(e) ? 1.5 : 0);
          if (kills(e) && e.atk >= 4) s += 2;
          if (kills(e) && !dies(e)) s += 1;
        }
        if (s > bs) { bs = s; best = e; }
      }
      // под угрозой смерти — защищаемся
      const threat = F.board.reduce((s, m) => s + m.atk, 0);
      const need = threat >= S.hero.hp + S.hero.armor ? 0.5 : 2;
      if (best && bs >= need) return best.uid;
      return F.hero.uid;
    }
  }
  T.Battle = Battle;

  /* ================= ЗАБЕГ ================= */
  class RunRNG extends RNG {
    constructor(r) { super(r.rs); this.r = r; }
    next() { const v = super.next(); this.r.rs = this.s; return v; }
  }

  const Run = (T.Run = {
    rng: (r) => new RunRNG(r),
    create(heroId, seed) {
      const hd = T.HEROES[heroId];
      const r = {
        v: 2, heroId, hp: hd.hp, maxHp: hd.hp, gold: 35, deck: hd.deck.slice(), relics: [], act: 1,
        floor: -1, idx: -1, map: null, rs: seed >>> 0 || 7, revived: false, removals: 0,
        stats: { kills: 0, fights: 0, elites: 0, bosses: 0, gold: 0, floors: 0, turns: 0 }, seen: [], node: null,
      };
      r.map = Run.genMap(r);
      return r;
    },
    genMap(r) {
      const g = Run.rng(r);
      const floors = [];
      for (let f = 0; f < 6; f++) {
        const n = f === 0 ? 3 : f === 5 ? 3 : 2 + g.int(3);
        const cols = g.shuffle([0, 1, 2, 3]).slice(0, n).sort((a, b) => a - b);
        floors.push(cols.map((x) => ({ x, type: 'fight', next: [], done: false })));
      }
      floors.push([{ x: 1.5, type: 'boss', next: [], done: false }]);
      for (let f = 0; f < 5; f++) {
        const A = floors[f], B = floors[f + 1];
        for (const a of A) {
          let cand = B.map((b, i) => ({ i, d: Math.abs(b.x - a.x) })).filter((o) => o.d <= 1);
          if (!cand.length) cand = B.map((b, i) => ({ i, d: Math.abs(b.x - a.x) })).sort((p, q) => p.d - q.d).slice(0, 1);
          g.shuffle(cand);
          const k = Math.min(cand.length, 1 + g.int(2));
          a.next = cand.slice(0, k).map((o) => o.i).sort((p, q) => p - q);
        }
        B.forEach((b, i) => {
          if (A.some((a) => a.next.includes(i))) return;
          const near = A.map((a, j) => ({ j, d: Math.abs(a.x - b.x) })).sort((p, q) => p.d - q.d)[0];
          A[near.j].next.push(i); A[near.j].next.sort((p, q) => p - q);
        });
      }
      floors[5].forEach((n) => (n.next = [0]));
      const roll = (f) => {
        const w = [['fight', 44], ['event', 22], ['elite', f >= 2 ? 13 : 0], ['shop', f >= 1 ? 11 : 0], ['chest', f >= 2 ? 9 : 0]];
        let s = w.reduce((a, b) => a + b[1], 0) * g.next();
        for (const [k, v] of w) { s -= v; if (s < 0) return k; }
        return 'fight';
      };
      for (let f = 1; f < 5; f++) floors[f].forEach((n) => (n.type = roll(f)));
      floors[5].forEach((n) => (n.type = 'rest'));
      if (![2, 3, 4].some((f) => floors[f].some((n) => n.type === 'shop'))) g.pick(floors[3]).type = 'shop';
      if (![2, 3, 4].some((f) => floors[f].some((n) => n.type === 'elite'))) g.pick(floors[4]).type = 'elite';
      return floors;
    },
    available(r) {
      if (r.floor < 0) return r.map[0].map((_, i) => i);
      return r.map[r.floor][r.idx].next;
    },
    enter(r, idx) {
      const f = r.floor + 1;
      if (!Run.available(r).includes(idx)) return null;
      r.floor = f; r.idx = idx;
      const node = r.map[f][idx];
      node.done = true;
      r.stats.floors++;
      const out = { type: node.type };
      if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') out.enemy = Run.pickEnemy(r, node.type);
      if (node.type === 'event') out.event = Run.pickEvent(r);
      if (node.type === 'shop') out.shop = Run.shop(r);
      r.node = out;
      return out;
    },
    pickEnemy(r, kind) {
      const g = Run.rng(r);
      let pool = T.ENEMIES.filter((e) => e.act === r.act && e.kind === kind);
      const fresh = pool.filter((e) => !r.seen.includes(e.id));
      if (fresh.length) pool = fresh;
      const e = g.pick(pool);
      r.seen.push(e.id);
      return e.id;
    },
    pickEvent(r) {
      const g = Run.rng(r);
      let pool = T.EVENTS.filter((e) => !r.seen.includes('ev_' + e.id));
      if (!pool.length) pool = T.EVENTS;
      const e = g.pick(pool);
      r.seen.push('ev_' + e.id);
      return e.id;
    },
    enemy: (id) => T.ENEMIES.find((e) => e.id === id),
    battle(r, enemyId) {
      const g = Run.rng(r);
      const e = Run.enemy(enemyId);
      return new T.Battle({ heroId: r.heroId, hp: r.hp, maxHp: r.maxHp, deck: r.deck, relics: r.relics, enemy: e, seed: g.int(2 ** 31) });
    },
    pool(r) { return Object.values(T.CARDS).filter((c) => c.cls === r.heroId || c.cls === 'neutral'); },
    randCard(r, rarity) {
      const g = Run.rng(r);
      const rar = rarity || (g.next() < 0.7 ? 'c' : g.next() < 0.85 ? 'r' : 'e');
      const p = Run.pool(r).filter((c) => c.r === rar && (c.cls === r.heroId || g.next() < 0.5));
      return (g.pick(p) || g.pick(Run.pool(r))).id;
    },
    cardRewards(r, kind) {
      const g = Run.rng(r);
      const n = r.relics.includes('dice') ? 4 : 3;
      const pool = Run.pool(r);
      const out = [];
      let guard = 0;
      while (out.length < n && guard++ < 200) {
        const x = g.next();
        const rar = kind === 'boss' ? (x < 0.5 ? 'e' : 'r') : kind === 'elite' ? (x < 0.45 ? 'c' : x < 0.85 ? 'r' : 'e') : x < 0.66 ? 'c' : x < 0.93 ? 'r' : 'e';
        const cls = g.next() < 0.65 ? r.heroId : 'neutral';
        const c = g.pick(pool.filter((p) => p.r === rar && p.cls === cls)) || g.pick(pool.filter((p) => p.cls === cls));
        if (c && !out.includes(c.id)) out.push(c.id);
      }
      return out;
    },
    randRelic(r, list) {
      const g = Run.rng(r);
      const pool = (list || Object.keys(T.RELICS)).filter((k) => !r.relics.includes(k));
      return g.pick(pool);
    },
    addRelic(r, k) {
      if (!k || r.relics.includes(k)) return;
      r.relics.push(k);
      Run.onRelic(r, k);
    },
    onRelic(r, k) { if (k === 'heart') { r.maxHp += 8; r.hp += 8; } },
    addGold(r, n) { const v = Math.round(n * (r.relics.includes('purse') ? 1.3 : 1)); r.gold += v; r.stats.gold += v; return v; },
    afterWin(r, B, kind) {
      const e = B.enemyDef;
      r.hp = Math.max(1, B.sides[0].hero.hp);
      if (r.relics.includes('tankard')) r.hp = Math.min(r.maxHp, r.hp + 5);
      r.stats.kills += B.kills; r.stats.fights++; r.stats.turns += B.turnNo;
      if (kind === 'elite') r.stats.elites++;
      if (kind === 'boss') r.stats.bosses++;
      const gold = Run.addGold(r, e.gold) + B.goldGained;
      if (B.goldGained) { r.gold += B.goldGained; r.stats.gold += B.goldGained; }
      const rew = { gold, cards: Run.cardRewards(r, kind), relic: null };
      if (kind === 'elite') rew.relic = Run.randRelic(r);
      if (kind === 'boss') rew.relic = Run.randRelic(r, T.BOSS_RELICS) || Run.randRelic(r);
      return rew;
    },
    shop(r) {
      const g = Run.rng(r);
      const pool = Run.pool(r);
      const price = (c) => ({ c: 45, r: 70, e: 105 })[c.r] + g.int(11) - 5;
      const pickN = (filter, n) => g.shuffle(pool.filter(filter)).slice(0, n);
      const cards = [...pickN((c) => c.cls === r.heroId && c.r === 'c', 2), ...pickN((c) => c.cls === r.heroId && c.r !== 'c', 1), ...pickN((c) => c.cls === 'neutral', 2)]
        .map((c) => ({ id: c.id, price: price(c), sold: false }));
      const rel = Run.randRelic(r);
      return { cards, relic: rel ? { id: rel, price: 140 + g.int(30), sold: false } : null, removePrice: 60 + 25 * r.removals, removed: false, healPrice: 40, healed: false };
    },
    rest(r) { const n = Math.round(r.maxHp * 0.35); const b = r.hp; r.hp = Math.min(r.maxHp, r.hp + n); return r.hp - b; },
    removeCard(r, i) { r.deck.splice(i, 1); },
    bossDone(r) {
      if (r.act >= 3) { r.won = true; return true; }
      r.act++;
      r.floor = -1; r.idx = -1;
      r.map = Run.genMap(r);
      r.hp = Math.min(r.maxHp, r.hp + Math.round(r.maxHp * 0.5));
      return false;
    },
    eventApi(r, hooks) {
      const g = Run.rng(r);
      return {
        rng: g,
        randCard: (rar) => Run.randCard(r, rar),
        randRelic: () => Run.randRelic(r),
        onRelic: (k) => Run.onRelic(r, k),
        addGold: (n) => Run.addGold(r, n),
        startFight: (id) => hooks.fight(id),
        offerCards: () => hooks.cards(),
        offerRemove: () => hooks.remove(),
      };
    },
  });
})();
