/* Таверна Судьбы — сцены актов, местность карты, значки интерфейса и мотивы событий. */
(function () {
  const T = globalThis.TOF, M = T.MOTIF;
  const P = (d, c = 'k', x = '') => `<path class="${c}" d="${d}"${x}/>`;
  const C = (x, y, r, c = 'k', ex = '') => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"${ex}/>`;
  const E = (x, y, rx, ry, c = 'k', ex = '') => `<ellipse class="${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${ex}/>`;
  const S = (d, w, c = 'sk') => `<path class="${c}" d="${d}" stroke-width="${w}"/>`;
  const G = (t, s) => `<g transform="${t}">${s}</g>`;
  const both = (s) => s + `<g transform="translate(100 0) scale(-1 1)">${s}</g>`;
  const op = (o) => ` opacity="${o}"`;
  const F = (o) => ['fig', o];

  /* ---------- Новые мотивы ---------- */
  Object.assign(M, {
    xswords: () => G('rotate(-40 50 50)', P('M47 76 L49 8 L51 4 L53 8 L53 76 Z', 'l') + P('M36 74 L64 74 L64 80 L36 80 Z') + P('M47 80 L53 80 L53 94 L47 94 Z')) + G('rotate(40 50 50)', P('M47 76 L49 8 L51 4 L53 8 L53 76 Z', 'l') + P('M36 74 L64 74 L64 80 L36 80 Z') + P('M47 80 L53 80 L53 94 L47 94 Z')),
    mystery: () => C(50, 50, 40, 'l', op(0.2)) + `<text class="l" x="50" y="72" text-anchor="middle" font-size="68" font-family="Ruslan Display, Georgia, serif">?</text>` + S('M14 84 C30 74 70 74 86 84', 2, 'sl'),
    campfire: () => G('translate(0 -8)', M.flame()) + S('M18 92 L82 76 M18 76 L82 92', 8) + S('M18 92 L82 76 M18 76 L82 92', 1.5, 'sm') + [[20, 94], [36, 98], [64, 98], [80, 94]].map(([x, y]) => E(x, y, 7, 4, 'k2')).join(''),
    books: () => P('M6 92 L94 92 L94 98 L6 98 Z') + [[10, 14, 'm'], [25, 12, 'l'], [38, 16, 'k2'], [55, 13, 'm'], [69, 15, 'l']].map(([x, w, c], i) => P(`M${x} ${30 + (i % 2) * 8} L${x + w} ${30 + (i % 2) * 8} L${x + w} 92 L${x} 92 Z`, c) + S(`M${x + 2} ${46 + (i % 2) * 8} L${x + w - 2} ${46 + (i % 2) * 8} M${x + 2} 80 L${x + w - 2} 80`, 1.2)).join('') + G('rotate(-22 88 70)', P('M80 40 L94 40 L94 92 L80 92 Z', 'b')) + C(86, 22, 6, 'l', op(0.6)),
    altar: () => P('M14 98 L22 62 L78 62 L86 98 Z', 'k2') + P('M8 56 L92 56 L92 64 L8 64 Z') + S('M30 76 L44 72 L40 86 M60 70 L70 82', 1.4, 'sl') + [24, 50, 76].map((x, i) => G(`translate(${x - 50} ${-14 - (i === 1 ? 6 : 0)}) scale(1)`, P('M45 46 L55 46 L55 70 L45 70 Z', 'b') + G('translate(37.5 18) scale(.25)', M.flame()))).join('') + C(50, 30, 22, 'l', op(0.15)),
    fortune: () => G('translate(0 6)', M.orb()) + G('rotate(-24 20 80)', P('M10 60 L28 60 L28 86 L10 86 Z', 'b') + C(19, 73, 4, 'm')) + G('rotate(24 80 80)', P('M72 60 L90 60 L90 86 L72 86 Z', 'b') + P('M81 66 L85 73 L81 80 L77 73 Z', 'm')),
    chestopen: () => C(50, 44, 34, 'l', op(0.35)) + P('M12 52 L88 52 L88 92 L12 92 Z') + P('M12 50 L88 50 L88 56 L12 56 Z', 'm') + P('M14 50 C16 30 30 16 50 14 L50 6 C26 8 10 26 10 50 Z', 'k2') + [[34, 46], [50, 42], [64, 46], [42, 50], [58, 50]].map(([x, y]) => E(x, y, 7, 3, 'l')).join('') + C(50, 30, 6, 'w', op(0.8)),
    stairs: () => [0, 1, 2, 3, 4, 5].map((i) => P(`M${8 + i * 7} ${30 + i * 12} L${92 - i * 7} ${30 + i * 12} L${92 - i * 7} ${40 + i * 12} L${8 + i * 7} ${40 + i * 12} Z`, i % 2 ? 'k' : 'k2')).join('') + P('M36 96 L64 96 L60 102 L40 102 Z', 'k0') + C(50, 96, 14, 'm', op(0.4)) + G('translate(-30 -18) scale(.5)', M.flame()) + G('translate(30 -18) scale(.5)', M.flame()),
    goldcrown: () => C(50, 56, 40, 'l', op(0.2)) + P('M14 76 L10 30 L32 50 L50 18 L68 50 L90 30 L86 76 Z', 'l') + P('M14 76 L86 76 L86 88 L14 88 Z', 'm') + [[50, 82, 'w'], [30, 82, 'm'], [70, 82, 'm']].map(([x, y, c]) => C(x, y, 4, c)).join('') + [[10, 30], [50, 18], [90, 30]].map(([x, y]) => C(x, y, 4.5, 'w')).join(''),
    deadcandle: () => `<g class="smk">${S('M50 34 C42 26 58 18 50 8 M56 30 C64 22 52 14 60 4', 2, 'sb')}</g>` + M.candle(),
    burnscroll: () => M.scroll() + G('translate(20 10) scale(.6)', M.flame()),
  });
  Object.assign(T.ART_MAP, {
    // события и лица
    ev_fortune: ['fortune'], ev_dwarf: F({ head: 'hornhelm', beard: true, bulk: 1.3, item: 'mug' }), ev_altar: ['rune'], ev_chest: ['chest'],
    ev_campfire: ['campfire'], ev_library: ['books'], ev_beggar: F({ head: 'hood', item: 'coins', eyes: false }),
    merchant: F({ head: 'hat', beard: true, item: 'flask', cape: true }),
    ui_rest: ['tankard'], ui_sleep: ['campfire'], ui_burn: ['burnscroll'], ui_chest: ['chest'], ui_chestopen: ['chestopen'], ui_stairs: ['stairs'],
    ui_dead: ['deadcandle'], ui_crown: ['goldcrown'], ui_revive: ['candle'], ui_logo: ['tankard'],
    // узлы карты
    node_fight: ['xswords'], node_elite: ['skull'], node_event: ['mystery'], node_shop: ['bag'], node_chest: ['chest'], node_rest: ['campfire'],
    // силы героев
    pw_pyro: ['spark'], pw_dawn: ['flag'], pw_iron: ['shield'], pw_abyss: ['drop'], pw_shade: ['dagger'],
    pw_fang: F({ head: 'ears', eyes: 'slit' }), pw_queen: ['skull'], pw_dragon: ['breath'],
  });
  T.SPELL_FX = {
    p_lance: 'shard', e_web: 'shard', e_knife: 'shard', s_gut: 'shard', s_backstab: 'shard', i_bash: 'shard', e_voidbolt: 'shard',
    p_wave: 'sweep', e_lava: 'sweep', a_harvest: 'sweep', s_fan: 'sweep', s_smoke: 'sweep',
    d_dawnfall: 'rain', p_blizzard: 'rain', d_rally: 'rain',
    a_vortex: 'vortex', i_whirl: 'vortex',
  };
  T.EV_EL = { fortune: 'arcane', dwarf: 'beast', altar: 'blood', chest: 'holy', campfire: 'fire', library: 'arcane', beggar: 'holy' };
  T.NODE_EL = { fight: 'blood', elite: 'void', event: 'arcane', shop: 'holy', chest: 'holy', rest: 'fire', boss: 'blood' };

  /* ---------- Значки интерфейса ---------- */
  T.ICONS = {
    deck: '<svg viewBox="0 0 24 24" class="ui-ico"><rect x="4" y="5" width="12" height="16" rx="2" transform="rotate(-12 10 13)" fill="#7c4a1e" stroke="#fde68a" stroke-width="1.2"/><rect x="8" y="3" width="12" height="16" rx="2" fill="#b45309" stroke="#fde68a" stroke-width="1.2"/><path d="M14 7 L16 11 L14 15 L12 11 Z" fill="#fde68a"/></svg>',
    gear: '<svg viewBox="0 0 24 24" class="ui-ico"><path fill="#fde68a" d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7Zm8.2 4.6.1-1.1-.1-1.1 2-1.6-2-3.4-2.4 1a8 8 0 0 0-1.9-1.1L15.5 3h-4l-.4 2.6a8 8 0 0 0-1.9 1.1l-2.4-1-2 3.4 2 1.6-.1 1.1.1 1.1-2 1.6 2 3.4 2.4-1a8 8 0 0 0 1.9 1.1l.4 2.6h4l.4-2.6a8 8 0 0 0 1.9-1.1l2.4 1 2-3.4Z" transform="translate(-1.5 0)"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" class="ui-ico"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fde68a"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" class="ui-ico"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#a8a29e"/><path d="M16 9l6 6M22 9l-6 6" stroke="#f87171" stroke-width="2.2" stroke-linecap="round"/></svg>',
    menu: '<svg viewBox="0 0 24 24" class="ui-ico"><path d="M4 7h16M4 12h16M4 17h16" stroke="#fde68a" stroke-width="2.4" stroke-linecap="round"/></svg>',
  };

  /* ---------- Сцены актов (за игровым столом) ---------- */
  const candle = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-28" r="40" fill="url(#glow)"/><rect x="-6" y="-14" width="12" height="34" rx="2" fill="#e9d8b4"/><g class="cflame"><path d="M0 -36 C8 -26 7 -18 0 -14 C-7 -18 -8 -26 0 -36 Z" fill="#fdba74"/><path d="M0 -30 C4 -24 3 -19 0 -17 C-3 -19 -4 -24 0 -30 Z" fill="#fff7d6"/></g></g>`;
  const defs = (c1, c2) => `<defs><radialGradient id="glow"><stop offset="0" stop-color="${c1}" stop-opacity=".55"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient>
    <radialGradient id="vig" cx="50%" cy="45%" r="70%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c2}" stop-opacity="0"/><stop offset="1" stop-color="${c2}" stop-opacity=".9"/></linearGradient></defs>`;
  const bricks = (fill, line, w = 1200, h = 800, bw = 90, bh = 40) => {
    let d = '';
    for (let y = 0; y < h; y += bh) { d += `M0 ${y}H${w}`; for (let x = (y / bh) % 2 ? bw / 2 : 0; x < w; x += bw) d += `M${x} ${y}V${y + bh}`; }
    return `<rect width="${w}" height="${h}" fill="${fill}"/><path d="${d}" stroke="${line}" stroke-width="3" fill="none" opacity=".55"/>`;
  };
  const SCENES = {
    1: () => defs('#fb923c', '#1a0c05') + bricks('#2a170c', '#120804') +
      // балки
      `<rect x="0" y="0" width="1200" height="60" fill="#1b0e06"/><rect x="0" y="0" width="70" height="800" fill="#1b0e06"/><rect x="1130" y="0" width="70" height="800" fill="#1b0e06"/>` +
      // полки с бочками и бутылями слева
      `<rect x="70" y="250" width="200" height="14" fill="#3b1f0e"/><rect x="70" y="470" width="200" height="14" fill="#3b1f0e"/>` +
      [[100, 210], [150, 200], [205, 215]].map(([x, y]) => `<path d="M${x - 9} 250 L${x - 9} ${y + 12} C${x - 9} ${y} ${x - 3} ${y - 4} ${x - 3} ${y - 18} L${x + 3} ${y - 18} C${x + 3} ${y - 4} ${x + 9} ${y} ${x + 9} ${y + 12} L${x + 9} 250 Z" fill="#14324a" opacity=".9"/><rect x="${x - 6}" y="${y + 10}" width="4" height="26" fill="#7dd3fc" opacity=".35"/>`).join('') +
      [[120, 470], [210, 470]].map(([x, y]) => `<ellipse cx="${x}" cy="${y - 42}" rx="38" ry="44" fill="#4a2812"/><path d="M${x - 38} ${y - 62}H${x + 38}M${x - 38} ${y - 22}H${x + 38}" stroke="#1a0c05" stroke-width="6"/>`).join('') +
      candle(240, 236, 1.2) +
      // камин справа
      `<path d="M900 800 L900 520 C900 440 1110 440 1110 520 L1110 800 Z" fill="#1a0c05"/><path d="M930 800 L930 540 C930 480 1080 480 1080 540 L1080 800 Z" fill="#060201"/>
       <ellipse cx="1005" cy="760" rx="120" ry="90" fill="url(#glow)" class="hearth"/>
       <g class="cflame" transform="translate(1005 770)"><path d="M0 -110 C40 -70 46 -30 30 0 L-30 0 C-46 -30 -40 -70 0 -110 Z" fill="#c2410c"/><path d="M0 -76 C22 -50 24 -24 14 0 L-14 0 C-24 -24 -22 -50 0 -76 Z" fill="#fdba74"/></g>
       <rect x="880" y="500" width="250" height="22" fill="#3b1f0e"/>` + candle(930, 492, 0.9) + candle(1080, 492, 0.9) +
      // фонарь сверху
      `<path d="M600 0 V70" stroke="#120804" stroke-width="4"/><circle cx="600" cy="100" r="120" fill="url(#glow)" class="hearth"/><path d="M582 74 H618 L612 124 H588 Z" fill="#1a0c05"/><rect x="590" y="84" width="20" height="30" fill="#fdba74" class="cflame"/>` +
      `<rect width="1200" height="800" fill="url(#floor)"/><rect width="1200" height="800" fill="url(#vig)"/>`,
    2: () => defs('#a78bfa', '#05040a') + bricks('#1c1d26', '#0a0a10', 1200, 800, 120, 60) +
      // арки
      [150, 1050].map((x) => `<path d="M${x - 120} 800 L${x - 120} 330 C${x - 120} 180 ${x + 120} 180 ${x + 120} 330 L${x + 120} 800 Z" fill="#111219"/><path d="M${x - 90} 800 L${x - 90} 340 C${x - 90} 220 ${x + 90} 220 ${x + 90} 340 L${x + 90} 800 Z" fill="#05050a"/>`).join('') +
      // черепа в нишах
      [[150, 520], [1050, 520]].map(([x, y]) => `<g transform="translate(${x - 30} ${y - 30}) scale(.6)"><path d="M22 46 C22 22 36 10 50 10 C64 10 78 22 78 46 C78 58 72 64 68 66 L66 80 L34 80 L32 66 C28 64 22 58 22 46 Z" fill="#cfc4ad"/><ellipse cx="38" cy="46" rx="8" ry="9" fill="#000"/><ellipse cx="62" cy="46" rx="8" ry="9" fill="#000"/><circle cx="38" cy="47" r="2.5" fill="#a78bfa"/><circle cx="62" cy="47" r="2.5" fill="#a78bfa"/></g>`).join('') +
      // цепи
      [330, 870].map((x) => `<path d="M${x} 0 V240" stroke="#3a3b48" stroke-width="7" stroke-dasharray="14 6"/><path d="M${x - 16} 240 L${x + 16} 240 L${x} 270 Z" fill="#3a3b48"/>`).join('') +
      candle(150, 640, 1.1) + candle(185, 650, 0.8) + candle(1050, 640, 1.1) + candle(1015, 650, 0.8) +
      // паутина в углах
      `<path d="M0 0 L180 0 M0 0 L0 180 M0 0 L150 120 M0 0 L80 170 M30 0 C30 30 0 30 0 30 M80 0 C80 70 0 80 0 80 M140 0 C140 120 0 140 0 140" stroke="#cbd5e1" stroke-width="1.5" fill="none" opacity=".25"/>
       <g transform="translate(1200 0) scale(-1 1)"><path d="M0 0 L180 0 M0 0 L0 180 M0 0 L150 120 M0 0 L80 170 M30 0 C30 30 0 30 0 30 M80 0 C80 70 0 80 0 80 M140 0 C140 120 0 140 0 140" stroke="#cbd5e1" stroke-width="1.5" fill="none" opacity=".25"/></g>` +
      `<rect width="1200" height="800" fill="url(#floor)"/><rect width="1200" height="800" fill="url(#vig)"/>`,
    3: () => defs('#f97316', '#2a0802') + `<rect width="1200" height="800" fill="#120807"/>` +
      // скальные стены
      `<path d="M0 0 L0 800 L160 800 L200 620 L150 470 L220 330 L160 180 L230 0 Z" fill="#1d0f0b"/><path d="M1200 0 L1200 800 L1040 800 L1000 600 L1060 450 L980 320 L1050 160 L970 0 Z" fill="#1d0f0b"/>` +
      // сталактиты
      `<path d="M0 0 H1200 V30 L1150 30 L1130 110 L1110 30 L1010 30 L990 80 L970 30 L820 30 L800 150 L780 30 L640 30 L620 90 L600 30 L420 30 L400 130 L380 30 L250 30 L230 70 L210 30 L80 30 L60 120 L40 30 L0 30 Z" fill="#0b0504"/>` +
      // кристаллы
      [[110, 700, -18], [1090, 690, 16], [140, 360, -30], [1070, 380, 28]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})" class="hearth"><path d="M0 -70 L18 -20 L10 40 L-10 40 L-18 -20 Z" fill="#7c3aed" opacity=".8"/><path d="M0 -70 L8 -20 L0 40 Z" fill="#c4b5fd" opacity=".7"/><circle cx="0" cy="-10" r="60" fill="url(#glow)" opacity=".5"/></g>`).join('') +
      // лавовая река
      `<path d="M0 760 C200 730 400 790 600 760 C800 730 1000 790 1200 760 L1200 800 L0 800 Z" fill="#f97316" class="lava"/><path d="M0 775 C200 755 400 800 600 778 C800 755 1000 800 1200 778 L1200 800 L0 800 Z" fill="#fde68a" opacity=".7" class="lava"/>
       <ellipse cx="600" cy="800" rx="700" ry="180" fill="url(#glow)" class="hearth"/>` +
      `<rect width="1200" height="800" fill="url(#vig)"/>`,
  };
  T.scene = (act) => `<svg class="scene-svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(SCENES[act] || SCENES[1])()}</svg>`;

  /* ---------- Местность на карте забега (тушь на пергаменте) ---------- */
  const DECOR = {
    pine: (x, y, s) => `<path d="M${x} ${y - 30 * s} L${x + 12 * s} ${y - 8 * s} L${x + 6 * s} ${y - 8 * s} L${x + 16 * s} ${y + 8 * s} L${x - 16 * s} ${y + 8 * s} L${x - 6 * s} ${y - 8 * s} L${x - 12 * s} ${y - 8 * s} Z M${x - 2 * s} ${y + 8 * s} h${4 * s} v${8 * s} h${-4 * s} Z"/>`,
    oak: (x, y, s) => `<circle cx="${x}" cy="${y - 14 * s}" r="${13 * s}"/><circle cx="${x - 10 * s}" cy="${y - 6 * s}" r="${9 * s}"/><circle cx="${x + 10 * s}" cy="${y - 6 * s}" r="${9 * s}"/><path d="M${x - 2.5 * s} ${y} h${5 * s} v${14 * s} h${-5 * s} Z"/>`,
    reeds: (x, y, s) => `<path class="ln" d="M${x} ${y} q${-4 * s} ${-14 * s} ${-2 * s} ${-26 * s} M${x + 5 * s} ${y} q${2 * s} ${-12 * s} ${6 * s} ${-22 * s} M${x - 6 * s} ${y} q${-6 * s} ${-8 * s} ${-10 * s} ${-16 * s} M${x - 14 * s} ${y + 2 * s} h${30 * s}"/><ellipse cx="${x - 2 * s}" cy="${y - 26 * s}" rx="${2 * s}" ry="${5 * s}"/>`,
    hill: (x, y, s) => `<path class="ln" d="M${x - 30 * s} ${y} C${x - 18 * s} ${y - 22 * s} ${x + 18 * s} ${y - 22 * s} ${x + 30 * s} ${y} M${x - 16 * s} ${y - 8 * s} l${4 * s} ${-4 * s} M${x + 4 * s} ${y - 12 * s} l${5 * s} ${-3 * s}"/>`,
    tomb: (x, y, s) => `<path d="M${x - 9 * s} ${y + 10 * s} V${y - 8 * s} C${x - 9 * s} ${y - 20 * s} ${x + 9 * s} ${y - 20 * s} ${x + 9 * s} ${y - 8 * s} V${y + 10 * s} Z"/><path class="ln" style="stroke:#f1dfb6" d="M${x} ${y - 10 * s} v${12 * s} M${x - 4 * s} ${y - 6 * s} h${8 * s}"/>`,
    ruin: (x, y, s) => `<path d="M${x - 14 * s} ${y + 10 * s} V${y - 24 * s} L${x - 8 * s} ${y - 30 * s} L${x - 4 * s} ${y - 20 * s} V${y + 10 * s} Z M${x + 4 * s} ${y + 10 * s} V${y - 10 * s} L${x + 10 * s} ${y - 14 * s} L${x + 14 * s} ${y - 6 * s} V${y + 10 * s} Z M${x - 20 * s} ${y + 10 * s} h${40 * s} v${4 * s} h${-40 * s} Z"/>`,
    cross: (x, y, s) => `<path d="M${x - 2 * s} ${y - 20 * s} h${4 * s} v${8 * s} h${8 * s} v${4 * s} h${-8 * s} v${18 * s} h${-4 * s} v${-18 * s} h${-8 * s} v${-4 * s} h${8 * s} Z"/>`,
    peak: (x, y, s) => `<path d="M${x - 30 * s} ${y + 10 * s} L${x - 6 * s} ${y - 30 * s} L${x + 4 * s} ${y - 14 * s} L${x + 12 * s} ${y - 24 * s} L${x + 32 * s} ${y + 10 * s} Z"/><path style="fill:#f1dfb6" d="M${x - 6 * s} ${y - 30 * s} L${x - 12 * s} ${y - 20 * s} L${x - 6 * s} ${y - 22 * s} L${x} ${y - 18 * s} Z"/>`,
    volcano: (x, y, s) => `<path d="M${x - 34 * s} ${y + 10 * s} L${x - 10 * s} ${y - 22 * s} L${x + 10 * s} ${y - 22 * s} L${x + 34 * s} ${y + 10 * s} Z"/><path style="fill:#c2410c" d="M${x - 8 * s} ${y - 22 * s} L${x + 8 * s} ${y - 22 * s} L${x + 4 * s} ${y - 8 * s} L${x} ${y + 4 * s} L${x - 4 * s} ${y - 10 * s} Z"/><path class="ln" d="M${x - 4 * s} ${y - 28 * s} q${-6 * s} ${-8 * s} 0 ${-14 * s} M${x + 4 * s} ${y - 30 * s} q${6 * s} ${-8 * s} 0 ${-16 * s}"/>`,
    shard: (x, y, s) => `<path d="M${x} ${y - 26 * s} L${x + 8 * s} ${y - 6 * s} L${x + 4 * s} ${y + 10 * s} L${x - 4 * s} ${y + 10 * s} L${x - 8 * s} ${y - 6 * s} Z"/><path d="M${x + 10 * s} ${y - 12 * s} L${x + 15 * s} ${y} L${x + 12 * s} ${y + 10 * s} L${x + 7 * s} ${y + 10 * s} Z"/>`,
  };
  const SETS = { 1: ['pine', 'pine', 'oak', 'reeds', 'hill'], 2: ['tomb', 'tomb', 'ruin', 'ruin', 'hill'], 3: ['peak', 'peak', 'volcano', 'shard', 'hill'] };
  T.mapDecor = function (act, W, H, seed, avoid) {
    const g = new T.RNG(seed * 31 + act);
    const set = SETS[act] || SETS[1];
    let s = '';
    let n = 0, tries = 0;
    while (n < 34 && tries++ < 400) {
      const x = 16 + g.next() * (W - 32), y = 50 + g.next() * (H - 90);
      if (avoid.some((p) => Math.abs(p.x - x) < 46 && Math.abs(p.y - y) < 46)) continue;
      const kind = g.pick(set), sc = 0.7 + g.next() * 0.6;
      s += DECOR[kind](x, y, sc);
      n++;
    }
    return `<svg class="decor" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="decor-g">${s}</g></svg>`;
  };
})();
