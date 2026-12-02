/* Таверна Судьбы — векторный арт. Силуэты в контровом свете стихии: цвета берутся из CSS-переменных карточки
   (--c1 тень, --c2 стихия, --c3 свет), поэтому один рисунок перекрашивается под любую стихию. viewBox 100×100. */
(function () {
  const T = globalThis.TOF;
  const P = (d, c = 'k', x = '') => `<path class="${c}" d="${d}"${x}/>`;
  const C = (x, y, r, c = 'k', ex = '') => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"${ex}/>`;
  const E = (x, y, rx, ry, c = 'k', ex = '') => `<ellipse class="${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${ex}/>`;
  const S = (d, w, c = 'sk') => `<path class="${c}" d="${d}" stroke-width="${w}"/>`;
  const M = (s) => `<g transform="translate(100 0) scale(-1 1)">${s}</g>`; // зеркально
  const G = (t, s) => `<g transform="${t}">${s}</g>`;
  const both = (s) => s + M(s);
  const op = (o) => ` opacity="${o}"`;

  /* ---------- Фигура-бюст (люди, нелюди, нежить) ---------- */
  const HEADS = {
    bare: () => E(50, 47, 12, 14),
    hood: () => P('M27 76 C24 46 33 21 50 17 C67 21 76 46 73 76 C66 65 60 62 50 62 C40 62 34 65 27 76 Z') + E(50, 46, 9.5, 12, 'k0'),
    helmet: () => E(50, 49, 12, 13) + P('M36 52 C36 33 42 25 50 25 C58 25 64 33 64 52 L64 60 L36 60 Z') + P('M40 44 L60 44 L58 47.5 L42 47.5 Z', 'l') + P('M49 26 C46 14 55 7 64 9 C57 13 55 18 53 26 Z', 'm'),
    crown: () => E(50, 47, 12, 14) + P('M37 37 L36 26 L43 31 L50 21 L57 31 L64 26 L63 37 Z', 'l') + C(50, 30, 1.8, 'm'),
    hat: () => E(50, 49, 12, 14) + E(50, 37, 26, 4.5) + P('M37 37 C38 25 43 18 50 18 C57 18 62 25 63 37 Z') + P('M37.5 33 L62.5 33 L63 37 L37 37 Z', 'm'),
    witch: () => E(50, 49, 12, 14) + E(50, 36, 27, 4.5) + P('M37 36 C40 24 47 13 62 3 C58 14 59 24 63 36 Z') + P('M37.5 32 L62.5 32 L63 36 L37 36 Z', 'm'),
    horns: () => E(50, 47, 12, 14) + both(P('M40 38 C30 34 25 23 29 11 C32 21 37 28 45 31 Z')),
    ears: () => E(50, 48, 14, 13) + both(P('M38 45 L12 33 L37 54 Z')),
    skull: () => E(50, 45, 13, 13, 'b') + P('M42 54 L58 54 L56 64 L44 64 Z', 'b') + E(45, 46, 3.6, 4.2, 'k0') + E(55, 46, 3.6, 4.2, 'k0') + P('M50 50 L48 54 L52 54 Z', 'k0') + S('M45 60 L45 64 M50 60 L50 64 M55 60 L55 64', 1.2),
    bandana: () => E(50, 48, 12, 14) + P('M37 42 C38 30 44 27 50 27 C56 27 62 30 63 42 Z', 'm') + P('M62 37 L74 44 L71 48 L62 42 Z', 'm'),
    hornhelm: () => HEADS.helmet() + both(P('M37 40 C26 38 20 28 22 16 C26 26 31 32 39 34 Z', 'b')),
    queen: () => P('M33 40 C29 60 26 74 20 86 L80 86 C74 74 71 60 67 40 Z', 'm', op(0.7)) + E(50, 47, 12, 14) + P('M37 37 L36 24 L43 30 L50 18 L57 30 L64 24 L63 37 Z', 'l'),
    bun: () => P('M36 50 C34 66 38 76 44 80 L56 80 C62 76 66 66 64 50 Z') + E(50, 47, 12, 14) + C(50, 30, 7.5) + P('M44 33 C46 29 54 29 56 33', 'sm', ' stroke-width="1.5"'),
    mask: () => HEADS.hood() + P('M40.5 50 L59.5 50 L58 58 C54 61 46 61 42 58 Z', 'm') + S('M42 53 L58 53 M43 56 L57 56', 0.8),
  };
  const ITEMS = {
    staff: () => S('M81 101 L76 30', 4) + C(76, 24, 10, 'l', op(0.3)) + C(76, 24, 6, 'l') + C(74, 22, 2, 'w'),
    sword: () => P('M78.5 81 L80.2 20 L84 25 L82.5 81 Z', 'l') + P('M72 80 L90 80 L90 84.5 L72 84.5 Z') + P('M79 84 L83.5 84 L83.5 97 L79 97 Z'),
    shield: () => P('M8 62 L38 62 L38 80 C38 92 26 99 23 102 C20 99 8 92 8 80 Z', 'm') + S('M8 62 L38 62 L38 80 C38 92 26 99 23 102 C20 99 8 92 8 80 Z', 2.5) + C(23, 80, 5.5, 'l') + S('M23 68 L23 72 M23 88 L23 92 M11 80 L15 80 M31 80 L35 80 M15 72 L17.5 74.5 M31 72 L28.5 74.5 M15 88 L17.5 85.5 M31 88 L28.5 85.5', 1.6, 'sl'),
    axe: () => S('M81 101 L81 34', 4) + P('M81 36 C93 33 100 45 97 59 C91 52 86 51 81 54 Z', 'l') + P('M81 40 C76 38 72 42 72 47 C75 45 78 46 81 48 Z'),
    hammer: () => S('M81 101 L81 42', 4.5) + P('M69 28 L93 28 L93 44 L69 44 Z') + P('M69 28 L93 28 L93 31 L69 31 Z', 'l'),
    dagger: () => P('M80 78 L82 52 L84.5 78 Z', 'l') + P('M76 78 L89 78 L89 81 L76 81 Z') + P('M80.5 81 L84 81 L84 90 L80.5 90 Z'),
    knives: () => G('rotate(-18 80 80)', ITEMS.dagger()) + G('rotate(22 22 80) translate(-60 0)', ITEMS.dagger()),
    lute: () => S('M80 70 L93 38', 3.5) + E(76, 82, 11, 14, 'm') + C(76, 80, 3.5, 'k') + S('M68 92 L84 70', 0.8, 'sl'),
    flask: () => P('M77 60 L83 60 L83 68 C90 70 93 76 93 82 C93 90 87 96 80 96 C73 96 67 90 67 82 C67 76 70 70 77 68 Z', 'm') + C(80, 84, 8, 'l') + C(77, 81, 2, 'w'),
    banner: () => S('M86 101 L86 12', 3) + P('M86 15 L60 17 L65 28 L60 39 L86 37 Z', 'm') + C(74, 27, 3.5, 'l'),
    club: () => P('M78 101 L83 101 L91 34 C93 24 82 22 80 30 Z') + both(''),
    orb: () => C(80, 80, 13, 'l', op(0.25)) + C(80, 80, 8, 'l') + C(77, 77, 2.5, 'w'),
    coins: () => E(80, 94, 10, 3.5, 'l') + E(80, 90, 10, 3.5, 'l') + E(80, 86, 10, 3.5, 'l') + E(80, 85, 7, 2, 'm'),
    fork: () => S('M80 101 L80 26', 3) + S('M72 34 L72 22 M80 34 L80 18 M88 34 L88 22 M72 34 L88 34', 2.5),
    book: () => P('M66 80 L80 76 L94 80 L94 96 L80 92 L66 96 Z', 'm') + S('M80 76 L80 92', 1.2) + P('M70 82 L78 80 M82 80 L90 82', 'sl', ' stroke-width="1"'),
    herb: () => S('M80 100 L78 56', 2.5) + P('M78 58 C66 52 64 40 70 32 C78 38 80 48 78 58 Z', 'm') + P('M79 66 C90 62 94 52 90 44 C82 48 78 56 79 66 Z', 'l') + P('M78 76 C68 74 64 66 66 60 C74 62 78 68 78 76 Z', 'm'),
    mug: () => P('M70 70 L90 70 L89 96 L71 96 Z', 'm') + S('M90 76 C98 76 98 90 90 90', 3) + C(74, 69, 4, 'b') + C(81, 67, 5, 'b') + C(88, 69, 4, 'b'),
    lance: () => S('M88 101 L70 4', 3.5) + P('M70 2 L74 18 L67 18 Z', 'l') + P('M66 40 L80 36 L76 50 Z', 'm'),
    claws: () => both(P('M18 100 L14 84 L20 92 L20 80 L25 92 L28 82 L30 96 Z')),
  };
  function fig(o = {}) {
    const b = o.bulk || 1;
    let s = '';
    if (o.aura) s += C(50, 50, 40, 'l', op(0.18));
    if (o.back) s += ITEMS[o.back]();
    if (o.cape) s += P('M6 102 C10 72 30 62 50 62 C70 62 90 72 94 102 Z', 'm');
    s += G(`translate(50 0) scale(${b} 1) translate(-50 0)`, P('M14 102 C15 80 30 69 50 69 C70 69 85 80 86 102 Z') + P('M42 58 L58 58 L60 72 L40 72 Z'));
    if (o.ribs) s += S('M40 82 C46 80 54 80 60 82 M38 88 C46 86 54 86 62 88 M40 94 C46 92 54 92 60 94 M50 76 L50 100', 1.8, 'sb');
    if (o.trim) s += P('M30 74 C38 79 62 79 70 74 L72 78 C62 84 38 84 28 78 Z', 'm');
    s += HEADS[o.head || 'bare']();
    if (o.beard) s += P('M38 51 C38 66 44 77 50 80 C56 77 62 66 62 51 C58 57 42 57 38 51 Z');
    if (o.tusks) s += both(P('M44.5 58 L42 49 L47 55 Z', 'b'));
    if (o.eyes !== false && o.head !== 'skull') s += `<g class="eye">${o.eyes === 'slit' ? P('M42 45.5 L48 47 L42 48 Z M58 45.5 L52 47 L58 48 Z', 'l') : C(45.5, 47, 1.7, 'l') + C(54.5, 47, 1.7, 'l')}</g>`;
    if (o.head === 'skull') s += C(45, 46.5, 1.3, 'l') + C(55, 46.5, 1.3, 'l');
    if (o.item) s += ITEMS[o.item]();
    if (o.left) s += M(ITEMS[o.left]());
    if (o.flames) s += MOTIF.flame({ small: true, x: 50, y: 18 });
    return s;
  }

  /* ---------- Мотивы ---------- */
  const MOTIF = {
    fig,
    flame(o = {}) {
      const outer = 'M50 92 C30 90 22 74 28 58 C32 66 38 68 40 64 C36 50 42 34 54 20 C54 36 62 42 66 52 C68 46 66 40 64 35 C77 46 81 64 75 78 C70 87 62 92 50 92 Z';
      const inner = 'M50 90 C40 88 36 80 38 72 C42 76 46 76 47 72 C46 64 50 56 56 50 C56 60 62 64 63 72 C64 82 58 90 50 90 Z';
      const s = `<g class="fl">${P(outer, 'm') + `<g class="fl2">${P(inner, 'l') + E(51, 82, 5, 7, 'w')}</g>`}</g>`;
      return o.small ? G(`translate(${o.x - 15} ${o.y - 15}) scale(.3)`, s) : s;
    },
    wave: () => G('translate(-22 20) scale(.62)', MOTIF.flame()) + G('translate(42 20) scale(.62)', MOTIF.flame()) + G('translate(10 4) scale(.8)', MOTIF.flame()) + P('M0 92 C20 84 40 96 50 90 C60 96 80 84 100 92 L100 100 L0 100 Z'),
    comet: () => P('M84 12 C70 24 56 34 40 46 L54 60 C66 44 76 30 88 16 Z', 'm', op(0.8)) + P('M90 8 C74 26 62 40 46 52 L50 56 C64 42 78 28 92 10 Z', 'l', op(0.7)) + C(38, 64, 18, 'm') + C(38, 64, 12, 'l') + C(34, 60, 4, 'w'),
    shard: () => P('M50 6 L64 50 L50 96 L36 50 Z', 'm') + P('M50 6 L56 50 L50 96 Z', 'l') + P('M50 6 L44 50 L50 96 Z', 'w', op(0.5)) + G('rotate(-35 30 70) translate(-22 12) scale(.6)', P('M50 6 L64 50 L50 96 L36 50 Z', 'l')) + G('rotate(35 70 70) translate(22 12) scale(.6)', P('M50 6 L64 50 L50 96 L36 50 Z', 'm')),
    snow: () => { let s = ''; for (let i = 0; i < 6; i++) s += G(`rotate(${i * 60} 50 50)`, S('M50 50 L50 10 M50 24 L42 16 M50 24 L58 16 M50 36 L44 30 M50 36 L56 30', 4.5, 'sl')); return C(50, 50, 30, 'l', op(0.15)) + s + C(50, 50, 6, 'w'); },
    orb: () => P('M30 92 L70 92 L62 80 L38 80 Z') + C(50, 50, 30, 'l', op(0.2)) + C(50, 50, 24, 'm') + C(50, 50, 16, 'l', op(0.7)) + E(42, 40, 7, 5, 'w', op(0.8)) + S('M38 58 C44 64 56 64 62 58', 2, 'sw'),
    sun: () => { let s = ''; for (let i = 0; i < 9; i++) s += G(`rotate(${-80 + i * 20} 50 70)`, P('M48 38 L50 20 L52 38 Z', 'l')); return s + C(50, 70, 22, 'l') + C(50, 70, 15, 'w', op(0.7)) + P('M0 74 L100 74 L100 100 L0 100 Z') + S('M8 80 L40 80 M60 86 L94 86', 1.5, 'sl'); },
    star: () => C(50, 50, 32, 'l', op(0.18)) + P('M50 6 L57 43 L94 50 L57 57 L50 94 L43 57 L6 50 L43 43 Z', 'l') + P('M50 24 L54 46 L76 50 L54 54 L50 76 L46 54 L24 50 L46 46 Z', 'w'),
    hands: () => MOTIF.star() + both(P('M16 100 C16 86 22 78 30 72 L40 56 C42 52 46 54 45 58 L40 72 L46 66 C48 64 50 66 49 69 L44 82 C40 92 36 96 34 100 Z')),
    scroll: () => P('M24 20 L76 20 L76 82 L24 82 Z', 'b') + E(24, 51, 6, 31, 'm') + E(76, 51, 6, 31, 'm') + S('M34 32 L66 32 M34 42 L62 42 M34 52 L66 52 M34 62 L56 62', 2.2) + C(60, 72, 7, 'l') + C(60, 72, 4, 'm'),
    drop: () => P('M50 8 C62 30 76 46 76 64 C76 80 64 92 50 92 C36 92 24 80 24 64 C24 46 38 30 50 8 Z', 'm') + P('M50 20 C56 34 64 46 64 60 C64 70 58 78 50 80 C58 72 58 58 50 46 Z', 'l', op(0.6)) + E(40, 62, 4, 8, 'w', op(0.7)),
    web: (o = {}) => { let s = ''; for (let i = 0; i < 8; i++) s += G(`rotate(${i * 45} 50 50)`, S('M50 50 L50 2', 1.6, 'sl')); for (const r of [12, 24, 36, 47]) { let d = ''; for (let i = 0; i <= 8; i++) { const a = (i * 45 * Math.PI) / 180; d += (i ? 'L' : 'M') + (50 + Math.sin(a) * r).toFixed(1) + ' ' + (50 - Math.cos(a) * r).toFixed(1); } s += S(d, 1.4, 'sl'); } return s + (o.nospider ? '' : MOTIF.spider({ small: true })); },
    vortex: () => C(50, 50, 40, 'm', op(0.25)) + S('M50 50 C50 42 60 42 60 50 C60 62 42 64 38 50 C32 30 60 24 70 40 C84 60 64 84 44 80 C20 76 12 48 26 30 C40 12 70 10 86 26', 5, 'sl') + C(50, 50, 4, 'w'),
    scales: () => S('M50 18 L50 88', 4) + P('M36 92 L64 92 L58 84 L42 84 Z') + S('M18 30 L82 30', 3) + S('M18 30 L10 56 M18 30 L26 56 M82 30 L74 56 M82 30 L90 56', 1.2, 'sl') + P('M6 56 L30 56 C28 64 22 66 18 66 C14 66 8 64 6 56 Z', 'l') + P('M70 56 L94 56 C92 64 86 66 82 66 C78 66 72 64 70 56 Z', 'l') + C(50, 16, 5, 'l'),
    hammer: () => G('rotate(-30 50 50)', S('M50 96 L50 36', 7) + P('M24 14 L76 14 L76 40 L24 40 Z') + P('M24 14 L76 14 L76 19 L24 19 Z', 'l') + P('M24 35 L76 35 L76 40 L24 40 Z', 'm')),
    axe: (o = {}) => G('rotate(-25 50 50)', S('M50 98 L50 12', 6) + P('M50 18 C74 10 90 30 86 58 C74 46 62 44 50 50 Z', 'l') + P('M50 18 C74 10 90 30 86 58 C80 50 76 48 72 46 C76 36 70 24 50 24 Z', 'm') + (o.double ? M(P('M50 18 C74 10 90 30 86 58 C74 46 62 44 50 50 Z', 'l')) : '')),
    sword: () => G('rotate(35 50 50)', P('M46 74 L48 4 L52 0 L54 4 L52 74 Z', 'l') + P('M50 4 L52 74 L50 74 Z', 'w', op(0.6)) + P('M34 72 L66 72 L66 78 L34 78 Z') + P('M47 78 L53 78 L53 94 L47 94 Z') + C(50, 97, 4)),
    shield: () => P('M20 14 L80 14 L80 50 C80 74 58 88 50 96 C42 88 20 74 20 50 Z', 'm') + S('M20 14 L80 14 L80 50 C80 74 58 88 50 96 C42 88 20 74 20 50 Z', 4) + P('M50 22 L56 40 L74 40 L60 52 L66 70 L50 60 L34 70 L40 52 L26 40 L44 40 Z', 'l'),
    rock: () => P('M8 92 L18 52 L36 36 L60 32 L82 46 L94 92 Z') + P('M36 36 L44 56 L60 32 Z', 'm', op(0.6)) + P('M44 56 L82 46 L66 70 Z', 'l', op(0.35)) + S('M30 70 L44 56 L52 76', 1.6, 'sl'),
    whirl: () => S('M14 60 C30 30 70 30 86 50 C70 40 40 40 30 60', 6, 'sl') + S('M86 70 C70 90 30 90 18 68 C34 80 62 80 74 66', 6, 'sm') + S('M30 50 C44 44 58 44 70 52', 3, 'sw'),
    daggers: () => G('rotate(-30 50 50)', MOTIF.dagger()) + G('rotate(30 50 50)', MOTIF.dagger()),
    dagger: () => P('M47 60 L50 6 L53 60 Z', 'l') + P('M50 6 L53 60 L50 60 Z', 'w', op(0.55)) + P('M36 60 L64 60 L64 66 L36 66 Z') + P('M46.5 66 L53.5 66 L53.5 86 L46.5 86 Z') + C(50, 90, 5, 'm'),
    vial: () => P('M44 10 L56 10 L56 30 C72 36 80 50 80 64 C80 82 66 94 50 94 C34 94 20 82 20 64 C20 50 28 36 44 30 Z') + P('M24 66 C24 82 36 90 50 90 C64 90 76 82 76 66 C66 72 34 60 24 66 Z', 'l') + C(40, 76, 3, 'w', op(0.7)) + C(56, 70, 2, 'w', op(0.7)) + P('M40 6 L60 6 L60 12 L40 12 Z', 'm'),
    bag: () => P('M28 46 C16 58 14 80 24 90 C34 98 66 98 76 90 C86 80 84 58 72 46 Z') + P('M36 46 L64 46 L60 36 L40 36 Z') + S('M36 44 C44 48 56 48 64 44', 3, 'sm') + E(70, 88, 10, 3.5, 'l') + E(74, 84, 9, 3, 'l') + P('M42 70 L58 70 M50 62 L50 80', 'sl', ' stroke-width="3"'),
    fan: () => { let s = ''; for (let i = 0; i < 5; i++) s += G(`rotate(${-50 + i * 25} 50 90)`, P('M47 80 L50 16 L53 80 Z', 'l') + P('M44 80 L56 80 L56 86 L44 86 Z')); return s + C(50, 90, 6, 'm'); },
    smoke: () => C(30, 66, 18, 'k2') + C(52, 56, 22, 'k2') + C(72, 68, 16, 'k2') + C(40, 44, 14, 'k2', op(0.8)) + C(64, 36, 12, 'k2', op(0.7)) + S('M24 60 C30 54 36 56 40 60 M50 46 C56 42 62 44 64 50', 2, 'sl') + P('M10 84 L90 84 L90 100 L10 100 Z', 'k2'),
    flag: () => S('M22 100 L22 8', 4) + P('M22 10 C40 4 56 18 80 10 L80 50 C56 58 40 44 22 50 Z', 'm') + P('M42 20 L46 30 L56 30 L48 36 L51 46 L42 40 L33 46 L36 36 L28 30 L38 30 Z', 'l') + C(22, 6, 4, 'l'),
    heart: () => P('M50 88 C30 72 10 58 10 38 C10 24 20 14 32 14 C40 14 46 18 50 26 C54 18 60 14 68 14 C80 14 90 24 90 38 C90 58 70 72 50 88 Z', 'm') + P('M28 30 C24 34 24 42 28 46', 'sw', ' stroke-width="4"'),
    eye: () => P('M4 50 C20 26 80 26 96 50 C80 74 20 74 4 50 Z', 'k') + E(50, 50, 30, 18, 'b') + C(50, 50, 15, 'm') + P('M50 36 C54 42 54 58 50 64 C46 58 46 42 50 36 Z', 'k0') + C(44, 44, 3.5, 'w') + both(S('M14 38 L6 28 M26 31 L22 20 M40 28 L38 16', 2.5)),
    skulls: () => G('translate(-20 18) scale(.7)', MOTIF.skull()) + G('translate(50 18) scale(.7)', MOTIF.skull()) + G('translate(15 -4) scale(.75)', MOTIF.skull()) + S('M10 90 C30 70 50 100 70 80 C80 70 90 76 96 70', 3, 'sl'),
    skull: () => P('M22 46 C22 22 36 10 50 10 C64 10 78 22 78 46 C78 58 72 64 68 66 L66 80 L34 80 L32 66 C28 64 22 58 22 46 Z', 'b') + E(38, 46, 8, 9, 'k0') + E(62, 46, 8, 9, 'k0') + C(38, 47, 2.5, 'l') + C(62, 47, 2.5, 'l') + P('M50 56 L45 66 L55 66 Z', 'k0') + S('M40 72 L40 80 M46 72 L46 80 M54 72 L54 80 M60 72 L60 80', 2),
    bolt: () => C(50, 50, 40, 'l', op(0.15)) + P('M58 4 L26 56 L48 56 L38 96 L76 38 L54 38 L66 4 Z', 'l') + P('M58 4 L50 38 L66 4 Z', 'w', op(0.7)),
    castle: () => P('M10 100 L10 46 L18 46 L18 38 L26 38 L26 46 L34 46 L34 36 L42 36 L42 24 L46 24 L46 30 L54 30 L54 24 L58 24 L58 36 L66 36 L66 46 L74 46 L74 38 L82 38 L82 46 L90 46 L90 100 Z') + P('M44 100 L44 76 C44 70 56 70 56 76 L56 100 Z', 'l') + P('M20 60 L26 60 L26 70 L20 70 Z M74 60 L80 60 L80 70 L74 70 Z M47 42 L53 42 L53 52 L47 52 Z', 'l') + S('M50 24 L50 6', 2) + P('M50 6 L64 10 L50 14 Z', 'm'),
    wisp: () => C(50, 50, 30, 'l', op(0.18)) + C(50, 50, 18, 'l', op(0.35)) + C(50, 50, 10, 'l') + C(47, 47, 4, 'w') + S('M30 80 C38 70 42 64 44 58 M70 84 C62 72 58 66 56 58', 2, 'sl'),

    /* ---- звери и чудища ---- */
    rat: () => E(54, 72, 26, 15) + P('M32 64 C20 62 10 70 6 80 C16 84 26 82 34 78 Z') + C(30, 60, 7) + C(30, 60, 3.5, 'm') + S('M78 76 C94 78 96 92 82 96 C74 98 70 94 68 92', 3) + C(16, 72, 1.8, 'l') + S('M8 78 L-2 74 M8 80 L-2 82', 0.8, 'sl') + P('M36 84 L40 94 L44 84 Z M62 84 L66 94 L70 84 Z'),
    boar: () => E(56, 64, 32, 20) + P('M30 52 C16 54 8 64 6 76 L22 80 C28 78 32 72 34 66 Z') + P('M11 73 C8 64 13 59 18 60 C15 64 14 69 15 73 Z', 'b') + P('M34 46 L38 36 L43 45 L47 33 L52 44 L56 34 L60 45 L64 37 L67 47 Z') + C(22, 62, 1.8, 'l') + P('M34 78 L36 96 L42 96 L42 80 Z M70 78 L72 96 L78 96 L78 78 Z'),
    raven: () => both(P('M44 52 C30 40 16 40 2 46 C14 50 20 56 24 62 C16 62 10 66 6 74 C20 72 34 68 44 66 Z')) + E(50, 60, 10, 18) + C(50, 38, 9) + P('M50 38 L62 43 L50 46 Z', 'k2') + P('M44 74 L50 96 L56 74 Z') + C(46, 36, 1.6, 'l') + C(54, 36, 1.6, 'l'),
    owl: () => E(50, 62, 24, 30) + both(P('M32 40 L28 20 L42 34 Z')) + C(40, 50, 9, 'm') + C(60, 50, 9, 'm') + C(40, 50, 6, 'l') + C(60, 50, 6, 'l') + C(40, 50, 2.8, 'k0') + C(60, 50, 2.8, 'k0') + P('M47 56 L53 56 L50 63 Z', 'm') + S('M38 72 L44 78 L50 72 L56 78 L62 72 M40 82 L46 88 L52 82 L58 88', 1.4, 'sl'),
    phoenix: () => P('M40 70 C34 84 30 92 20 98 C36 96 46 88 50 76 C54 88 64 96 80 98 C70 92 66 84 60 70 Z', 'l') + both(P('M44 50 C34 34 18 26 2 26 C10 34 14 40 16 48 C10 50 6 54 4 60 C20 60 34 58 44 60 Z', 'm')) + E(50, 56, 9, 16) + C(50, 36, 8) + P('M50 36 L60 41 L50 44 Z', 'l') + C(47, 34, 1.6, 'l') + C(53, 34, 1.6, 'l') + MOTIF.flame({ small: true, x: 50, y: 22 }),
    chick: () => E(50, 66, 24, 24) + C(50, 40, 15) + P('M50 41 L60 45 L50 49 Z', 'l') + C(46, 37, 2, 'l') + C(54, 37, 2, 'l') + P('M24 70 C26 56 40 50 46 62 Z', 'm') + M(P('M24 70 C26 56 40 50 46 62 Z', 'm')) + MOTIF.flame({ small: true, x: 50, y: 22 }),
    bear: () => C(28, 32, 10) + C(72, 32, 10) + C(28, 32, 5, 'm') + C(72, 32, 5, 'm') + E(50, 56, 30, 28) + E(50, 68, 13, 10, 'k2') + E(50, 63, 5.5, 4, 'k0') + C(39, 50, 2, 'l') + C(61, 50, 2, 'l') + P('M10 100 C14 84 30 80 50 82 C70 80 86 84 90 100 Z'),
    spider: (o = {}) => {
      const legs = both(S('M42 56 C28 44 18 46 8 62', 3.2) + S('M42 62 C26 58 16 64 8 80', 3.2) + S('M44 68 C32 72 24 82 20 96', 3.2) + S('M44 50 C36 34 28 26 16 26', 3.2));
      const s = legs + E(50, 64, 13, 16) + C(50, 44, 9) + C(46, 42, 1.6, 'l') + C(54, 42, 1.6, 'l') + C(48, 46, 1.2, 'l') + C(52, 46, 1.2, 'l') + P('M46 58 L54 58 L50 64 L54 70 L46 70 L50 64 Z', 'm');
      return o.small ? G('translate(30 30) scale(.4)', s) : s;
    },
    wolf: () => P('M30 100 C28 82 32 66 40 56 L34 34 L46 46 C52 42 58 40 64 40 L78 20 L76 42 C82 46 86 52 88 58 L96 62 L86 67 C80 72 72 74 66 76 C62 84 62 92 64 100 Z') + P('M38 38 L44 46 L40 50 Z', 'm') + P('M66 50 L74 52 L66 54 Z', 'l') + S('M86 67 L80 66', 1.5, 'sl'),
    toad: () => E(50, 74, 34, 20) + E(50, 58, 28, 17) + C(34, 46, 9) + C(66, 46, 9) + C(34, 46, 4.5, 'l') + C(66, 46, 4.5, 'l') + P('M33 44 L35 44 L35 48 L33 48 Z M65 44 L67 44 L67 48 L65 48 Z', 'k0') + S('M28 64 C40 70 60 70 72 64', 2, 'sl') + both(P('M18 82 C10 86 6 92 8 96 L26 94 Z')),
    serpent: () => S('M26 98 C70 94 80 72 52 64 C24 56 28 34 54 30', 13) + E(60, 28, 12, 8) + C(64, 25, 2, 'l') + S('M71 31 L80 34 M80 34 L84 31 M80 34 L84 37', 1.4, 'sm') + S('M26 98 C70 94 80 72 52 64 C24 56 28 34 54 30', 2, 'sm'),
    hydra: () => S('M50 100 C50 80 30 70 24 46', 9) + S('M50 100 C50 76 50 60 50 36', 9) + S('M50 100 C50 80 70 70 76 46', 9) + E(22, 40, 9, 6) + E(50, 30, 9, 6) + E(78, 40, 9, 6) + C(19, 38, 1.6, 'l') + C(47, 28, 1.6, 'l') + C(81, 38, 1.6, 'l') + P('M20 100 C30 86 70 86 80 100 Z'),
    dragon: () => P('M18 100 C16 76 24 58 38 48 L30 24 L44 38 C52 34 60 34 68 36 L72 16 L78 38 C84 42 90 46 98 54 L92 61 L80 60 L90 67 C84 73 74 75 66 73 C60 81 58 90 60 100 Z') + P('M60 44 L70 46 L62 50 Z', 'l') + C(94, 56, 1.4, 'k0') + S('M34 60 L28 66 M30 72 L24 78 M30 84 L24 90', 2.5, 'sm') + P('M90 67 C96 70 100 74 100 78 C94 76 90 74 86 72 Z', 'l', op(0.8)),
    bat: () => both(P('M50 50 C40 36 22 32 2 38 C9 44 11 52 11 60 C17 55 24 55 28 62 C32 55 38 55 43 62 Z')) + E(50, 56, 8, 12) + both(P('M45 46 L43 36 L49 43 Z')) + P('M45 52 L48 54 L45 55 Z M55 52 L52 54 L55 55 Z', 'l'),
    imp: (o = {}) => E(50, 58, 22, 20) + both(P('M36 46 C26 38 26 26 30 18 C32 28 36 36 44 40 Z')) + both(P('M30 56 L14 48 L30 64 Z')) + P('M38 52 L46 55 L38 57 Z M62 52 L54 55 L62 57 Z', 'l') + P('M38 66 C44 74 56 74 62 66 C56 70 44 70 38 66 Z', 'l') + P('M14 100 C18 84 34 78 50 78 C66 78 82 84 86 100 Z') + (o.fire ? MOTIF.flame({ small: true, x: 50, y: 24 }) : ''),
    golem: () => P('M14 100 L20 66 L40 60 L60 60 L80 66 L86 100 Z') + P('M37 62 L35 32 L42 22 L58 22 L65 32 L63 62 Z') + P('M41 40 L48 40 L48 44 L41 44 Z M52 40 L59 40 L59 44 L52 44 Z', 'l') + S('M44 26 L48 34 L45 38 M62 72 L56 82 L60 92 M28 74 L34 84', 1.4, 'sl') + P('M42 52 L58 52 L58 55 L42 55 Z', 'k0'),
    crystal: () => G('rotate(-24 30 80)', P('M30 40 L38 60 L34 96 L26 96 L22 60 Z', 'm') + P('M30 40 L34 60 L30 96 Z', 'l', op(0.6))) + G('rotate(24 70 80)', P('M70 40 L78 60 L74 96 L66 96 L62 60 Z', 'm') + P('M70 40 L74 60 L70 96 Z', 'l', op(0.6))) + P('M50 6 L62 38 L58 96 L42 96 L38 38 Z', 'm') + P('M50 6 L56 38 L50 96 L44 38 Z', 'l', op(0.75)) + P('M50 6 L44 38 L50 96 Z', 'w', op(0.35)),
    fox: () => P('M20 26 L40 44 L60 44 L80 26 L76 60 C72 74 62 84 50 88 C38 84 28 74 24 60 Z') + P('M26 34 L36 44 L28 50 Z M74 34 L64 44 L72 50 Z', 'm') + P('M36 70 C40 76 46 80 50 82 C54 80 60 76 64 70 C58 74 42 74 36 70 Z', 'b', op(0.8)) + P('M36 56 L45 58 L37 60 Z M64 56 L55 58 L63 60 Z', 'l') + E(50, 74, 3.5, 2.5, 'k0') + MOTIF.flame({ small: true, x: 82, y: 76 }),
    lion: () => { let s = ''; for (let i = 0; i < 14; i++) s += G(`rotate(${i * 25.7} 50 52)`, P('M44 22 L50 4 L56 22 Z', 'm')); return s + C(50, 52, 30, 'm') + E(50, 56, 20, 22) + P('M40 50 L47 52 L40 54 Z M60 50 L53 52 L60 54 Z', 'l') + P('M45 64 L55 64 L50 70 Z', 'k0'); },
    chest: (o = {}) => P('M12 50 L88 50 L88 92 L12 92 Z') + P('M12 50 C12 30 30 22 50 22 C70 22 88 30 88 50 Z', 'k2') + P('M12 48 L88 48 L88 54 L12 54 Z', 'm') + P('M44 56 L56 56 L56 70 L44 70 Z', 'l') + P('M20 54 L20 92 M80 54 L80 92', 'sm', ' stroke-width="3"') +
      (o.tongue ? P('M44 60 C44 80 56 86 60 96 C64 84 58 72 56 60 Z', 'm') + C(30, 36, 3, 'l') + C(70, 36, 3, 'l') + C(50, 32, 2.5, 'l') : '') + (o.teeth ? P('M14 54 L20 64 L26 54 L32 64 L38 54 L44 64 L50 54 L56 64 L62 54 L68 64 L74 54 L80 64 L86 54 Z', 'b') + P('M30 44 L40 40 L36 46 Z M70 44 L60 40 L64 46 Z', 'l') : ''),
    scorpion: () => E(50, 70, 16, 10) + S('M64 68 C84 64 90 44 80 30 C76 24 70 26 70 32', 7) + P('M66 30 L74 22 L74 34 Z', 'l') + both(S('M38 66 C26 58 20 50 22 40', 4) + P('M16 34 C20 26 30 30 26 40 C24 36 20 36 16 34 Z') + S('M40 74 L26 86 M44 76 L36 92', 2.5)) + C(46, 64, 1.5, 'l') + C(54, 64, 1.5, 'l'),
    elemental: () => fig({ head: 'bare', eyes: 'slit' }) + G('translate(0 -6)', MOTIF.flame()).replace(/class="m"/, 'class="m" opacity=".9"'),
    leaf: () => P('M50 94 C20 80 14 46 30 20 C50 30 66 42 72 66 C76 80 66 92 50 94 Z', 'm') + S('M50 94 C44 70 40 50 30 20 M44 66 L30 58 M46 76 L60 66 M40 44 L48 34', 2, 'sl') + P('M58 90 C70 70 84 62 96 64 C90 80 76 92 58 90 Z', 'l', op(0.7)),
  };

  /* ---------- Дополнительные мотивы: у каждой карты свой рисунок ---------- */
  Object.assign(MOTIF, {
    spiderling: () => S('M50 0 L50 42', 1.2, 'sl') + G('translate(25 30) scale(.5)', MOTIF.spider()) + C(30, 20, 2, 'l', op(0.6)) + C(70, 30, 1.6, 'l', op(0.6)) + C(62, 12, 1.2, 'l', op(0.6)),
    brood: () => G('translate(14 -4) scale(.72)', MOTIF.spider()) + [[14, 62, 10], [86, 62, 10], [24, 80, 8], [76, 80, 8], [50, 84, 9]].map(([x, y, r]) => E(x, y, r, r * 0.8, 'b') + C(x, y, r * 0.3, 'l')).join(''),
    weaver: () => MOTIF.web({ nospider: true }) + G('translate(15 12) scale(.7)', MOTIF.spider()),
    troll: () => P('M24 22 C24 8 40 2 52 4 C68 4 78 12 76 24 C72 32 56 34 44 32 C32 32 24 30 24 22 Z', 'k2') + S('M36 14 L44 20 L42 26 M60 10 L58 18 L66 22', 1.4, 'sl') + S('M30 72 L28 30', 9) + S('M70 72 L72 30', 9) + P('M6 102 C8 76 26 62 50 62 C74 62 92 76 94 102 Z') + E(50, 58, 12, 11) + P('M42 55 L48 57 L42 59 Z M58 55 L52 57 L58 59 Z', 'l') + both(P('M45 64 L43 57 L47.5 62 Z', 'b')),
    gorilla: () => P('M2 102 C2 70 20 50 50 50 C80 50 98 70 98 102 Z') + E(50, 42, 15, 14) + P('M36 37 L64 37 L62 42 L38 42 Z', 'k2') + C(44, 44, 1.8, 'l') + C(56, 44, 1.8, 'l') + E(50, 51, 9, 6, 'k2') + C(12, 92, 10) + C(88, 92, 10) + S('M28 70 C36 76 64 76 72 70', 1.5, 'sl'),
    drake: () => P('M42 58 C38 38 44 18 60 4 C60 20 66 28 74 32 C64 36 58 44 56 56 Z', 'k2') + P('M30 60 C40 52 56 50 66 54 C74 46 82 44 90 48 L84 52 C80 54 76 58 72 62 C64 70 50 72 38 70 C28 76 18 84 4 84 C14 78 22 72 30 60 Z') + P('M46 58 C42 40 48 24 62 12 C62 26 68 32 74 36 C66 40 60 46 58 56 Z') + C(84, 49, 1.6, 'l') + P('M90 48 L100 44 L100 54 Z', 'l', op(0.85)) + P('M6 84 L0 80 L2 88 Z'),
    whelp: () => E(50, 50, 14, 12) + P('M58 46 C68 44 76 48 76 53 C70 56 62 56 58 54 Z') + P('M42 40 L38 30 L46 37 Z M52 38 L52 28 L57 37 Z') + C(46, 47, 3, 'l') + C(46, 47, 1.2, 'k0') + both(P('M30 58 L14 50 L22 64 Z', 'k2')) + P('M22 62 C22 84 34 96 50 96 C66 96 78 84 78 62 L70 68 L62 60 L54 68 L46 60 L38 68 L30 60 Z', 'b') + S('M34 80 L40 74 L46 82 M58 84 L64 78', 1.2) + P('M38 30 C40 22 50 20 54 26 L48 30 Z', 'b'),
    wyrm: () => S('M8 92 C30 70 60 98 78 76 C94 56 64 44 44 52 C24 60 22 36 44 26', 15) + S('M8 92 C30 70 60 98 78 76 C94 56 64 44 44 52 C24 60 22 36 44 26', 2, 'sm') + [[20, 78], [40, 84], [62, 86], [84, 64], [62, 48], [30, 50]].map(([x, y]) => C(x, y, 3, 'l', op(0.7))).join('') + P('M40 28 C46 16 62 12 74 16 L90 20 L76 28 C66 32 52 32 40 28 Z') + P('M50 20 L46 6 L58 17 Z M60 17 L62 4 L68 17 Z') + C(70, 21, 1.8, 'l') + P('M90 20 L100 18 L96 26 Z', 'l', op(0.8)),
    voiddragon: () => both(P('M37 30 C26 22 16 10 18 0 C27 10 34 16 43 22 Z')) + both(P('M32 44 L8 36 L28 56 Z', 'k2')) + P('M30 36 C30 22 40 16 50 16 C60 16 70 22 70 36 L66 60 C62 74 56 84 50 90 C44 84 38 74 34 60 Z') + both(P('M37 41 L46 46 L37 48 Z', 'l')) + P('M42 70 L58 70 L54 82 L50 86 L46 82 Z', 'l', op(0.9)) + both(P('M42 70 L44 76 L46 70 Z', 'b')) + E(45, 62, 1.5, 1, 'k0') + E(55, 62, 1.5, 1, 'k0') + S('M50 20 L50 34', 1.4, 'sm'),
    guardian: () => P('M4 102 C6 76 22 62 50 62 C78 62 94 76 96 102 Z') + E(18, 70, 17, 10, 'k2') + E(82, 70, 17, 10, 'k2') + P('M36 60 L34 30 C34 20 42 13 50 13 C58 13 66 20 66 30 L64 60 Z') + P('M40 38 L60 38 L58 42 L42 42 Z', 'l') + S('M50 13 L50 4', 2) + P('M46 66 L50 58 L54 66 L53 102 L47 102 Z', 'l') + P('M36 64 L64 64 L64 69 L36 69 Z', 'm') + C(50, 56, 4, 'm'),
    impling: () => both(P('M44 52 C34 38 20 36 6 42 C13 48 15 54 15 60 C21 56 28 57 32 62 Z', 'k2')) + E(50, 60, 9, 13) + C(50, 41, 10) + both(P('M44 34 C40 28 40 22 43 18 C44 24 46 28 49 31 Z')) + P('M44 40 L48 42 L44 43 Z M56 40 L52 42 L56 43 Z', 'l') + S('M50 72 C52 86 64 88 66 80', 2.5) + P('M64 78 L70 78 L66 84 Z'),
    ember: () => MOTIF.flame() + P('M41 66 L47 68.5 L41 71 Z M59 66 L53 68.5 L59 71 Z', 'k0') + P('M42 77 C46 82 54 82 58 77 C54 79 46 79 42 77 Z', 'k0'),
    spark: () => C(50, 54, 28, 'l', op(0.18)) + G('translate(20 24) scale(.6)', MOTIF.star()) + G('translate(4 8) scale(.3)', MOTIF.star()) + G('translate(62 10) scale(.26)', MOTIF.star()) + G('translate(64 60) scale(.3)', MOTIF.star()) + G('translate(10 64) scale(.22)', MOTIF.star()),
    breath: () => P('M34 50 L100 18 L100 86 Z', 'm', op(0.85)) + P('M36 52 L100 34 L100 70 Z', 'l', op(0.9)) + P('M38 52 L84 46 L84 58 Z', 'w', op(0.7)) + G('translate(-30 6) scale(.78)', MOTIF.dragon()),
    lava: () => G('translate(25 -6) scale(.5)', MOTIF.flame()) + C(22, 22, 4, 'l') + C(80, 16, 3, 'l') + C(70, 30, 2.5, 'm') + P('M0 100 L28 52 L40 46 L50 54 L60 46 L72 52 L100 100 Z') + P('M44 50 L50 54 L56 50 L58 64 L52 76 L56 100 L46 100 L48 78 L42 64 Z', 'l') + P('M60 60 L66 72 L64 100 L60 100 Z', 'm'),
    iceshield: () => P('M50 6 L88 24 L88 60 C88 78 66 92 50 98 C34 92 12 78 12 60 L12 24 Z', 'm') + P('M50 6 L50 98 C34 92 12 78 12 60 L12 24 Z', 'l', op(0.5)) + P('M50 22 L62 50 L50 80 L38 50 Z', 'w', op(0.8)) + S('M50 6 L88 24 L88 60 C88 78 66 92 50 98 C34 92 12 78 12 60 L12 24 Z', 2.5, 'sw') + S('M24 34 L36 46 M76 34 L64 46 M26 70 L38 62 M74 70 L62 62', 1.5, 'sw'),
    blizzard: () => S('M6 30 C30 14 60 40 94 20', 4, 'sw') + S('M4 62 C34 44 62 72 96 52', 4, 'sl') + S('M10 88 C36 76 60 96 92 82', 3, 'sw') + G('translate(4 6) scale(.4)', MOTIF.snow()) + G('translate(56 30) scale(.36)', MOTIF.snow()) + G('translate(24 56) scale(.3)', MOTIF.snow()) + G('translate(66 70) scale(.24)', MOTIF.snow()),
    sunburst: () => { let s = ''; for (let i = 0; i < 7; i++) s += P(`M${44 + i * 2} 14 L${4 + i * 15} 96 L${12 + i * 15} 96 Z`, 'l', op(0.35)); return s + C(50, 14, 16, 'l') + C(50, 14, 9, 'w') + P('M0 90 L100 90 L100 100 L0 100 Z') + [12, 34, 58, 82].map((x) => G(`translate(${x - 8} 74) scale(.16)`, MOTIF.star())).join(''); },
    drainhand: () => S('M20 8 C30 24 26 36 42 48 M50 4 C46 20 58 30 50 46 M80 10 C70 24 74 36 58 48', 3, 'sm') + C(20, 8, 4, 'm') + C(50, 4, 4, 'm') + C(80, 10, 4, 'm') + C(50, 52, 10, 'l', op(0.5)) + P('M30 100 L32 72 C30 62 32 50 36 42 C38 38 42 40 41 44 L40 60 L44 36 C45 32 50 32 50 36 L49 58 L54 34 C55 30 60 30 60 34 L58 58 L63 40 C64 36 69 37 68 41 L64 64 C66 58 70 54 74 56 C76 58 74 62 72 66 L66 82 L64 100 Z'),
    shackles: () => E(28, 60, 18, 18, 'sk', ' stroke-width="8"') + E(72, 60, 18, 18, 'sk', ' stroke-width="8"') + E(28, 60, 18, 18, 'sl', ' stroke-width="1.5"') + E(72, 60, 18, 18, 'sl', ' stroke-width="1.5"') + E(42, 36, 6, 4, 'sk', ' stroke-width="3"') + E(52, 30, 4, 6, 'sk', ' stroke-width="3"') + E(60, 24, 6, 4, 'sk', ' stroke-width="3"') + P('M66 14 L72 8 L70 18 Z', 'l') + P('M24 52 L32 52 L32 68 L24 68 Z', 'm', op(0.6)),
    rune: () => C(50, 50, 42, 'sl', ' stroke-width="2.5"') + C(50, 50, 34, 'sl', ' stroke-width="1"') + S('M50 14 L72 80 L16 38 L84 38 L28 80 Z', 3, 'sl') + [0, 72, 144, 216, 288].map((a) => G(`rotate(${a} 50 50)`, P('M48 4 L52 4 L52 10 L48 10 Z', 'l'))).join('') + C(50, 50, 7, 'm') + C(50, 50, 3, 'w'),
    block: () => P('M10 74 L90 74 L84 100 L16 100 Z', 'k2') + P('M10 70 L90 70 L90 78 L10 78 Z') + S('M20 86 L80 86 M24 94 L76 94', 1.2, 'sl') + G('rotate(28 50 50)', S('M50 70 L50 4', 6) + P('M50 52 C70 60 80 44 76 22 C66 30 58 30 50 28 Z', 'l')),
    cleaver: () => P('M18 88 C40 72 64 42 82 10 C86 30 72 58 42 90 Z', 'l') + P('M82 10 C86 30 72 58 42 90 L46 86 C70 58 80 34 82 10 Z', 'w', op(0.5)) + P('M10 92 L22 82 L30 90 L18 100 Z') + S('M60 76 L86 50 M68 84 L92 60 M24 40 L44 22', 3, 'sm'),
    throwknife: () => S('M2 44 L30 44 M6 54 L26 54 M10 34 L24 34', 2.5, 'sl') + G('rotate(80 50 48) translate(0 2)', MOTIF.dagger()),
    pack: () => C(72, 26, 17, 'b') + C(66, 22, 3, 'k2', op(0.3)) + C(78, 32, 2, 'k2', op(0.3)) + G('translate(-14 12) scale(.88)', MOTIF.wolf()) + G('translate(56 46) scale(.55)', MOTIF.wolf()),
    crystalgolem: () => P('M20 102 L28 64 L50 56 L72 64 L80 102 Z', 'm') + P('M28 64 L50 56 L50 102 L20 102 Z', 'l', op(0.5)) + both(P('M28 64 L14 52 L20 74 Z', 'm')) + P('M50 18 L64 38 L50 56 L36 38 Z', 'm') + P('M50 18 L50 56 L36 38 Z', 'l', op(0.6)) + P('M42 36 L48 38 L42 40 Z M58 36 L52 38 L58 40 Z', 'w') + S('M36 80 L50 72 L64 80 M40 92 L50 86 L60 92', 1.2, 'sw'),
    rider: () => G('translate(-18 -26) scale(.82)', fig({ head: 'hornhelm', cape: true, item: 'lance' })) + P('M22 102 C20 86 26 72 36 64 C42 54 50 46 60 42 L62 32 L68 40 C76 42 84 48 90 58 C94 64 92 70 86 70 C80 70 74 68 68 70 C62 78 60 90 62 102 Z') + P('M60 42 L66 54 L58 58 L52 48 Z', 'm') + C(74, 52, 1.8, 'l') + P('M40 62 L44 50 L48 58 L52 46 L54 56 Z', 'k2'),
    /* ---- реликвии ---- */
    tankard: () => P('M22 32 L66 32 L63 94 L25 94 Z', 'm') + P('M22 32 L36 32 L34 94 L25 94 Z', 'l', op(0.35)) + S('M66 44 C88 44 88 80 64 80', 7) + S('M22 50 L66 50 M24 78 L64 78', 3) + C(28, 30, 9, 'b') + C(42, 25, 11, 'b') + C(57, 27, 10, 'b') + C(66, 31, 6, 'b') + P('M30 34 C30 42 34 44 34 38 Z', 'b'),
    coin: () => C(50, 50, 38, 'l') + C(50, 50, 31, 'm') + C(50, 50, 31, 'sl', ' stroke-width="1.5"') + C(43, 43, 7, 'l') + C(57, 43, 7, 'l') + C(43, 57, 7, 'l') + C(57, 57, 7, 'l') + S('M50 50 L62 72', 2.5, 'sl') + E(36, 30, 8, 4, 'w', op(0.6)),
    amulet: () => S('M18 4 C22 30 40 42 50 46 C60 42 78 30 82 4', 2.5, 'sl') + P('M50 40 L72 62 L50 96 L28 62 Z', 'm') + P('M50 40 L50 96 L28 62 Z', 'l', op(0.5)) + C(50, 64, 9, 'l') + C(47, 61, 3, 'w'),
    quill: () => P('M84 4 C62 12 40 34 30 62 L26 76 L34 72 C58 58 78 36 84 4 Z', 'b') + S('M84 4 C66 26 46 48 28 74', 1.6) + S('M60 22 L70 28 M50 34 L60 40 M42 46 L50 52', 1) + P('M14 80 L44 80 L40 98 L18 98 Z') + E(29, 80, 15, 4, 'm') + C(26, 78, 2, 'l'),
    candle: () => G('translate(25 -4) scale(.5)', MOTIF.flame()) + P('M38 44 L62 44 L62 86 L38 86 Z', 'b') + P('M38 44 C38 52 42 54 42 48 C44 56 48 56 48 48 L62 44 Z', 'w', op(0.6)) + S('M50 44 L50 38', 1.5) + E(50, 90, 26, 7) + E(50, 88, 22, 4, 'm'),
    stoneheart: () => P('M50 90 C30 74 10 60 10 38 C10 24 20 14 32 14 C40 14 46 18 50 26 C54 18 60 14 68 14 C80 14 90 24 90 38 C90 60 70 74 50 90 Z', 'k2') + C(50, 50, 22, 'm', op(0.35)) + S('M50 26 L44 42 L54 52 L46 66 L50 80 M30 34 L38 44 M70 34 L62 46 L70 58', 2.2, 'sl'),
    purse: () => MOTIF.bag(),
    horn: () => P('M10 72 C30 78 60 70 78 40 C82 32 92 32 94 40 C90 66 60 94 12 84 Z', 'b') + S('M40 76 L36 86 M58 64 L56 78 M74 46 L76 56', 4, 'sm') + S('M14 78 C30 56 60 46 80 40', 1.5) + E(86, 37, 6, 4, 'k2') + S('M20 80 C30 96 70 98 84 50', 1.5, 'sl'),
    mirror: () => E(50, 38, 26, 32, 'm') + E(50, 38, 20, 26, 'l') + P('M36 24 L44 20 L36 50 L30 46 Z', 'w', op(0.7)) + P('M45 70 L55 70 L54 98 L46 98 Z') + C(50, 70, 5, 'm'),
    bow: () => S('M30 8 C66 26 66 74 30 92', 6) + S('M30 8 L30 92', 1.2, 'sl') + S('M10 50 L92 50', 2.5) + P('M92 50 L80 44 L80 56 Z', 'l') + P('M10 50 L4 42 L16 46 Z M10 50 L4 58 L16 54 Z', 'm') + C(30, 50, 3, 'l'),
    herbs: () => C(38, 62, 24, 'b') + C(38, 62, 9, 'k2') + S('M38 62 C46 54 52 66 40 72', 1.5, 'sl') + P('M58 76 L94 64 L96 74 L60 86 Z', 'b') + G('translate(40 -14) scale(.6)', P('M50 94 C20 80 14 46 30 20 C50 30 66 42 72 66 C76 80 66 92 50 94 Z', 'm') + S('M50 94 C44 70 40 50 30 20', 2, 'sl')),
    dice: () => P('M10 40 L34 28 L58 40 L34 52 Z', 'w') + P('M10 40 L34 52 L34 82 L10 70 Z', 'b') + P('M34 52 L58 40 L58 70 L34 82 Z', 'k2') + C(34, 40, 3) + C(18, 56, 2.5) + C(26, 68, 2.5) + C(46, 56, 2.5, 'l') + C(52, 68, 2.5, 'l') + G('rotate(18 72 62)', P('M54 58 L76 48 L94 58 L72 68 Z', 'w') + P('M54 58 L72 68 L72 94 L54 84 Z', 'b') + P('M72 68 L94 58 L94 84 L72 94 Z', 'k2') + C(74, 58, 2.5) + C(63, 76, 2.5) + C(83, 76, 2.5, 'l')),
    tooth: () => P('M28 18 C28 6 72 6 72 18 C72 40 62 70 50 94 C38 70 28 40 28 18 Z', 'b') + P('M28 18 C28 6 44 6 46 14 C42 30 40 56 44 80 C36 60 28 38 28 18 Z', 'w', op(0.6)) + P('M50 82 C54 88 56 92 50 98 C44 92 46 88 50 82 Z', 'm'),
    antlers: () => both(S('M38 56 C30 40 26 26 30 10 M30 30 L16 22 M28 42 L12 40 M31 18 L22 6', 4.5)) + P('M24 54 L76 54 L72 70 L28 70 Z', 'm') + C(50, 62, 5, 'l') + C(36, 62, 3, 'l') + C(64, 62, 3, 'l') + both(P('M24 54 L30 46 L34 54 Z', 'm')),
  });

  /* ---------- Какой мотив у какой карты / героя / врага ---------- */
  const F = (o) => ['fig', o];
  T.ART_MAP = {
    // нейтральные
    n_squire: F({ head: 'bare', item: 'sword', trim: true }), n_rat: ['rat'], n_boar: ['boar'], n_raven: ['raven'],
    n_bouncer: F({ head: 'bare', bulk: 1.3, beard: true, left: 'shield' }), n_barmaid: F({ head: 'bandana', item: 'flask', trim: true }),
    n_thrower: F({ head: 'bandana', item: 'knives' }), n_spider: ['spider'], n_minstrel: F({ head: 'hat', item: 'lute', cape: true }),
    n_bear: ['bear'], n_alchemist: F({ head: 'hood', item: 'flask' }), n_golem: ['golem'], n_merc: F({ head: 'helmet', item: 'axe' }),
    n_hydra: ['hydra'], n_drake: ['dragon'], n_ogre: F({ head: 'bare', bulk: 1.45, tusks: true, item: 'club', eyes: 'slit' }),
    n_sage: ['owl'], n_titan: ['castle'], n_wisp: ['wisp'], n_healer: F({ head: 'hood', item: 'staff', cape: true }),
    n_champion_fake: ['scorpion'],
    t_militia: F({ head: 'bare', item: 'fork' }), t_hydraling: ['serpent'], t_imp: ['imp'], t_goblin: F({ head: 'ears', item: 'dagger' }),
    t_skeleton: F({ head: 'skull', ribs: true, item: 'sword' }), t_spiderling: ['spider'], t_whelp: ['dragon'], t_ember: ['imp', { fire: true }],
    // чародейка
    p_spark: ['flame'], p_lance: ['shard'], p_wave: ['wave'], p_fate: ['comet'], p_familiar: ['fox'], p_pupil: F({ head: 'hood', item: 'staff', trim: true }),
    p_frostshield: ['snow'], p_insight: ['orb'], p_phoenix: ['chick'], p_blizzard: ['snow'],
    // рыцарь зари
    d_novice: F({ head: 'bare', item: 'book', trim: true }), d_bless: ['hands'], d_light: ['sun'], d_crusader: F({ head: 'helmet', item: 'sword', left: 'shield', cape: true }),
    d_hammer: ['hammer'], d_rally: ['flag'], d_verdict: ['scales'], d_banner: F({ head: 'helmet', back: 'banner' }), d_champion: ['lion'], d_dawnfall: ['sun'],
    // бездна
    a_drain: ['drop'], a_imp: ['imp'], a_pact: ['scroll'], a_fiend: F({ head: 'horns', bulk: 1.2, item: 'claws' }), a_demoness: ['bat'], a_weak: ['web'],
    a_vortex: ['vortex'], a_voidlord: ['eye'], a_harvest: ['skulls'], a_lich: F({ head: 'skull', item: 'staff', cape: true }),
    // бронелом
    i_axe: ['axe'], i_bash: ['shield'], i_brace: ['rock'], i_berserk: F({ head: 'bare', beard: true, bulk: 1.2, item: 'axe', eyes: 'slit' }), i_whirl: ['whirl'],
    i_maiden: F({ head: 'helmet', left: 'shield', item: 'sword' }), i_execute: ['axe', { double: true }], i_warlord: F({ head: 'hornhelm', item: 'axe', cape: true }),
    i_greataxe: ['axe', { double: true }], i_rampart: ['castle'],
    // ночной клинок
    s_backstab: ['dagger'], s_gut: ['dagger'], s_thug: F({ head: 'bandana', item: 'dagger', bulk: 1.15 }), s_vial: ['vial'], s_fence: F({ head: 'hat', item: 'coins' }),
    s_fan: ['fan'], s_assassin: F({ head: 'mask', item: 'knives' }), s_smoke: ['smoke'], s_master: F({ head: 'mask', item: 'dagger', cape: true }), s_venomblade: ['sword'],
    // враги
    e_cutpurse: F({ head: 'ears', item: 'coins' }), e_wolf: ['wolf'], e_bandit: F({ head: 'bandana', item: 'sword' }), e_brute: F({ head: 'bare', bulk: 1.5, eyes: 'slit', item: 'club' }),
    e_knife: ['dagger'], e_hex: ['eye'], e_toad: ['toad'], e_boneknight: F({ head: 'skull', ribs: true, left: 'shield', item: 'sword' }),
    e_ghoul: F({ head: 'bare', item: 'claws', eyes: 'slit' }), e_web: ['web'], e_broodmother: ['spider'], e_cultist: F({ head: 'hood', item: 'book' }),
    e_voidbolt: ['bolt'], e_fireimp: ['imp', { fire: true }], e_lava: ['wave'], e_wyrm: ['dragon'], e_breath: ['flame'], e_crystal: ['crystal'],
    e_darkknight: F({ head: 'hornhelm', item: 'sword', cape: true }), e_shadowfiend: F({ head: 'hood', item: 'claws', eyes: 'slit' }), e_drainlife: ['drop'], e_mimic: ['chest', { teeth: true }],
    // герои
    h_pyro: F({ head: 'hood', item: 'staff', cape: true, aura: true }), h_dawn: F({ head: 'crown', item: 'sword', left: 'shield', cape: true, aura: true }),
    h_iron: F({ head: 'hornhelm', beard: true, bulk: 1.2, item: 'axe', aura: true }), h_abyss: F({ head: 'horns', item: 'orb', cape: true, aura: true }),
    h_shade: F({ head: 'mask', item: 'knives', aura: true }),
    // противники-герои
    x_goblin: F({ head: 'ears', item: 'dagger', trim: true }), x_wolves: ['wolf'], x_witch: F({ head: 'witch', item: 'staff' }), x_bandit: F({ head: 'hat', item: 'sword', cape: true }),
    x_ogre: F({ head: 'bare', bulk: 1.5, tusks: true, item: 'club', eyes: 'slit' }), x_fang: F({ head: 'ears', tusks: true, item: 'axe', cape: true, eyes: 'slit' }),
    x_skeleton: F({ head: 'skull', ribs: true, item: 'sword', left: 'shield' }), x_weaver: ['spider'], x_cultist: F({ head: 'hood', item: 'orb', cape: true }),
    x_troll: ['golem'], x_queen: F({ head: 'queen', item: 'staff', eyes: 'slit' }), x_elemental: ['elemental'], x_darkknight: F({ head: 'hornhelm', item: 'sword', cape: true }),
    x_wyrmling: ['dragon'], x_golem: ['crystal'], x_dragon: ['dragon'], x_mimic: ['chest', { teeth: true }],
  };

  // Уникальные рисунки вместо повторов
  Object.assign(T.ART_MAP, {
    t_spiderling: ['spiderling'], e_broodmother: ['brood'], x_weaver: ['weaver'],
    x_troll: ['troll'], e_brute: ['gorilla'], x_ogre: F({ head: 'bare', bulk: 1.6, tusks: true, item: 'mug', eyes: 'slit', trim: true }),
    n_drake: ['drake'], t_whelp: ['whelp'], e_wyrm: ['wyrm'], x_dragon: ['voiddragon'],
    n_titan: ['guardian'], t_imp: ['impling'], t_ember: ['ember'],
    p_spark: ['spark'], e_breath: ['breath'], e_lava: ['lava'], p_frostshield: ['iceshield'], p_blizzard: ['blizzard'],
    d_dawnfall: ['sunburst'], e_drainlife: ['drainhand'], a_weak: ['shackles'], e_hex: ['rune'],
    i_execute: ['block'], s_gut: ['cleaver'], e_knife: ['throwknife'], x_wolves: ['pack'], x_golem: ['crystalgolem'],
    e_darkknight: ['rider'], x_mimic: ['chest', { teeth: true, tongue: true }],
    p_pupil: F({ head: 'bun', item: 'staff', trim: true }), n_healer: F({ head: 'hood', item: 'herb', cape: true }),
    r_tankard: ['tankard'], r_coin: ['coin'], r_amulet: ['amulet'], r_quill: ['quill'], r_ember: ['candle'], r_heart: ['stoneheart'],
    r_purse: ['purse'], r_horn: ['horn'], r_mirror: ['mirror'], r_brand: ['bow'], r_herbs: ['herbs'], r_dice: ['dice'], r_fang: ['tooth'], r_crown: ['antlers'],
  });

  const cache = new Map();
  T.artSVG = function (key, fallback) {
    if (cache.has(key)) return cache.get(key);
    const spec = T.ART_MAP[key];
    let svg;
    if (spec && MOTIF[spec[0]]) { const body = MOTIF[spec[0]](spec[1] || {}); svg = `<svg class="art-svg" viewBox="0 0 100 100" aria-hidden="true"><g class="rim">${body}</g>${body}</svg>`; }
    else svg = `<span class="emo">${fallback || '❔'}</span>`;
    cache.set(key, svg);
    return svg;
  };
  T.MOTIF = MOTIF;
})();
