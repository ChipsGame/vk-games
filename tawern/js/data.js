/* Таверна Судьбы — игровые данные. Весь контент оригинальный. */
(function () {
  const T = (globalThis.TOF = globalThis.TOF || {});

  T.KW = {
    taunt: { name: 'Страж', desc: 'Враги обязаны атаковать это существо первым.' },
    charge: { name: 'Натиск', desc: 'Может атаковать сразу после появления.' },
    ward: { name: 'Оберег', desc: 'Поглощает первый полученный урон.' },
    poison: { name: 'Яд', desc: 'Уничтожает любое существо, которому нанесло урон.' },
    lifesteal: { name: 'Кровопийца', desc: 'Нанесённый урон лечит вашего героя.' },
  };
  T.TERMS = {
    'Клич': 'Срабатывает, когда вы разыгрываете эту карту.',
    'Посмертно': 'Срабатывает, когда существо погибает.',
    'Заморозка': 'Замороженный пропускает свою следующую атаку.',
    'Броня': 'Поглощает урон до здоровья героя.',
  };

  // Цветовые схемы стихий для процедурного арта
  T.EL = {
    fire: ['#3b0a02', '#c2410c', '#fdba74'],
    frost: ['#04203a', '#0e7490', '#a5f3fc'],
    holy: ['#3a2a04', '#ca8a04', '#fef08a'],
    shadow: ['#1a0526', '#7e22ce', '#e9d5ff'],
    nature: ['#06240f', '#15803d', '#bbf7d0'],
    steel: ['#141a22', '#475569', '#e2e8f0'],
    arcane: ['#0b1036', '#4f46e5', '#c7d2fe'],
    beast: ['#2a1606', '#92400e', '#fde68a'],
    blood: ['#2a0508', '#b91c1c', '#fecaca'],
    void: ['#07030f', '#4c1d95', '#a78bfa'],
  };

  const C = (T.CARDS = {});
  function card(id, cls, o) {
    C[id] = Object.assign({ id, cls, r: 'c', el: 'beast', kw: '' }, o);
    C[id].kws = C[id].kw ? C[id].kw.split(' ') : [];
  }
  const N = 'neutral';

  /* ---------- Нейтральные ---------- */
  card('n_squire', N, { n: 'Оруженосец', t: 'm', c: 1, a: 1, h: 2, art: '👨‍🌾', el: 'steel', tx: '' });
  card('n_rat', N, { n: 'Крысолов', t: 'm', c: 1, a: 2, h: 1, art: '🐀', tx: '' });
  card('n_boar', N, { n: 'Бешеный кабан', t: 'm', c: 1, a: 1, h: 1, kw: 'charge', art: '🐗', tx: '**Натиск**' });
  card('n_raven', N, { n: 'Ворон-вестник', t: 'm', c: 1, a: 1, h: 1, art: '🐦', el: 'shadow', tx: '**Посмертно:** возьмите карту.', death: (c) => c.draw(1) });
  card('n_bouncer', N, { n: 'Вышибала', t: 'm', c: 2, a: 2, h: 3, kw: 'taunt', art: '💂', el: 'steel', tx: '**Страж**' });
  card('n_barmaid', N, { n: 'Разносчица эля', t: 'm', c: 2, a: 2, h: 2, art: '🍺', el: 'holy', tx: '**Клич:** восстановите 3 HP своему герою.', play: (c) => c.heal(c.myHero, 3) });
  card('n_thrower', N, { n: 'Метатель ножей', t: 'm', c: 2, a: 2, h: 1, art: '🔪', el: 'steel', tx: '**Клич:** 1 урон любой цели.', tgt: 'any', ai: { k: 'dmg', n: 1 }, play: (c) => c.t && c.dmg(c.t, 1) });
  card('n_spider', N, { n: 'Пещерный паук', t: 'm', c: 2, a: 1, h: 2, kw: 'poison', art: '🕷️', el: 'nature', tx: '**Яд**' });
  card('n_minstrel', N, { n: 'Менестрель', t: 'm', c: 3, a: 2, h: 3, art: '🎻', el: 'arcane', tx: '**Клич:** возьмите карту.', play: (c) => c.draw(1) });
  card('n_bear', N, { n: 'Медведь-шатун', t: 'm', c: 3, a: 3, h: 4, art: '🐻', tx: '' });
  card('n_alchemist', N, { n: 'Алхимик', t: 'm', c: 3, a: 3, h: 2, art: '⚗️', el: 'nature', tx: '**Клич:** союзное существо получает +1/+2.', tgt: 'friendlyMinion', ai: { k: 'buff' }, play: (c) => c.t && c.buff(c.t, 1, 2) });
  card('n_golem', N, { n: 'Каменный голем', t: 'm', c: 4, a: 3, h: 6, kw: 'taunt', art: '🗿', el: 'steel', tx: '**Страж**' });
  card('n_merc', N, { n: 'Наёмник', t: 'm', c: 4, a: 5, h: 4, art: '🤺', el: 'steel', tx: '', r: 'c' });
  card('n_hydra', N, { n: 'Болотная гидра', t: 'm', c: 5, a: 4, h: 5, art: '🐍', el: 'nature', r: 'r', tx: '**Посмертно:** призовите двух Гидрят 2/2.', death: (c) => c.summon('t_hydraling', 2) });
  card('n_drake', N, { n: 'Медный дракон', t: 'm', c: 5, a: 4, h: 4, kw: 'charge', art: '🐲', el: 'fire', r: 'r', tx: '**Натиск**' });
  card('n_ogre', N, { n: 'Огр-громила', t: 'm', c: 6, a: 6, h: 7, kw: 'taunt', art: '👹', el: 'blood', r: 'r', tx: '**Страж**' });
  card('n_sage', N, { n: 'Совиный мудрец', t: 'm', c: 4, a: 2, h: 4, art: '🦉', el: 'arcane', r: 'r', tx: '**Клич:** возьмите 2 карты.', play: (c) => c.draw(2) });
  card('n_titan', N, { n: 'Древний страж', t: 'm', c: 8, a: 8, h: 8, kw: 'taunt ward', art: '🏯', el: 'holy', r: 'e', tx: '**Страж. Оберег**' });
  card('n_wisp', N, { n: 'Блуждающий огонёк', t: 'm', c: 0, a: 1, h: 1, art: '✨', el: 'arcane', tx: '' });
  card('n_healer', N, { n: 'Травница', t: 'm', c: 4, a: 3, h: 4, art: '🌿', el: 'nature', tx: 'В конце вашего хода восстановите 2 HP своему герою.', endTurn: (c) => c.heal(c.myHero, 2) });

  /* ---------- Токены ---------- */
  card('t_militia', 'token', { n: 'Ополченец', t: 'm', c: 1, a: 1, h: 1, art: '👨‍🌾', el: 'holy', tx: '' });
  card('t_hydraling', 'token', { n: 'Гидрёныш', t: 'm', c: 2, a: 2, h: 2, art: '🐍', el: 'nature', tx: '' });
  card('t_imp', 'token', { n: 'Бесёнок', t: 'm', c: 1, a: 1, h: 1, art: '👿', el: 'shadow', tx: '' });
  card('t_goblin', 'token', { n: 'Гоблин', t: 'm', c: 1, a: 1, h: 1, art: '👺', el: 'beast', tx: '' });
  card('t_skeleton', 'token', { n: 'Скелет', t: 'm', c: 1, a: 1, h: 1, art: '💀', el: 'void', tx: '' });
  card('t_spiderling', 'token', { n: 'Паучок', t: 'm', c: 1, a: 1, h: 1, kw: 'poison', art: '🕷️', el: 'nature', tx: '**Яд**' });
  card('t_whelp', 'token', { n: 'Дракончик', t: 'm', c: 1, a: 2, h: 1, art: '🦎', el: 'fire', tx: '' });
  card('t_ember', 'token', { n: 'Тлеющий бес', t: 'm', c: 1, a: 2, h: 1, kw: 'charge', art: '🔥', el: 'fire', tx: '**Натиск**' });

  /* ---------- Пепельная чародейка (pyro) ---------- */
  const P = 'pyro';
  card('p_spark', P, { n: 'Искра', t: 's', c: 1, art: '🔥', el: 'fire', tx: '2 урона любой цели.', tgt: 'any', ai: { k: 'dmg', n: 2 }, play: (c) => c.dmg(c.t, 2) });
  card('p_lance', P, { n: 'Ледяное копьё', t: 's', c: 2, art: '🧊', el: 'frost', tx: '3 урона и **Заморозка**.', tgt: 'any', ai: { k: 'dmg', n: 3 }, play: (c) => { c.dmg(c.t, 3); c.freeze(c.t); } });
  card('p_wave', P, { n: 'Волна пламени', t: 's', c: 4, art: '🌋', el: 'fire', r: 'r', tx: '2 урона всем вражеским существам.', ai: { k: 'aoe' }, play: (c) => c.enemyMinions().forEach((m) => c.dmg(m, 2)) });
  card('p_fate', P, { n: 'Пламя Судьбы', t: 's', c: 5, art: '☄️', el: 'fire', r: 'r', tx: '6 урона любой цели.', tgt: 'any', ai: { k: 'dmg', n: 6 }, play: (c) => c.dmg(c.t, 6) });
  card('p_familiar', P, { n: 'Огненный фамильяр', t: 'm', c: 2, a: 2, h: 3, art: '🦊', el: 'fire', tx: 'Когда вы разыгрываете заклинание, получает +1 к атаке.', spell: (c) => c.buff(c.me, 1, 0) });
  card('p_pupil', P, { n: 'Ученица огня', t: 'm', c: 3, a: 3, h: 2, art: '👩‍🎓', el: 'fire', tx: '**Клич:** 2 урона случайному врагу.', play: (c) => c.dmg(c.randEnemy(true), 2) });
  card('p_frostshield', P, { n: 'Морозный щит', t: 's', c: 2, art: '❄️', el: 'frost', tx: 'Получите 4 брони. Заморозьте случайного врага.', play: (c) => { c.armor(4); const e = c.randEnemy(false); if (e) c.freeze(e); } });
  card('p_insight', P, { n: 'Озарение', t: 's', c: 2, art: '🔮', el: 'arcane', tx: 'Возьмите 2 карты.', play: (c) => c.draw(2) });
  card('p_phoenix', P, { n: 'Птенец феникса', t: 'm', c: 5, a: 4, h: 4, art: '🐣', el: 'fire', r: 'e', tx: '**Посмертно:** 4 урона случайному врагу.', death: (c) => c.dmg(c.randEnemy(true), 4) });
  card('p_blizzard', P, { n: 'Вьюга', t: 's', c: 5, art: '🌨️', el: 'frost', r: 'e', tx: '2 урона всем врагам и **Заморозка** их существ.', ai: { k: 'aoe' }, play: (c) => { c.dmg(c.foeHero, 2); c.enemyMinions().forEach((m) => { c.dmg(m, 2); c.freeze(m); }); } });

  /* ---------- Рыцарь Зари (dawn) ---------- */
  const D = 'dawn';
  card('d_novice', D, { n: 'Новобранец Зари', t: 'm', c: 1, a: 1, h: 1, kw: 'ward', art: '👨‍🦲', el: 'holy', tx: '**Оберег**' });
  card('d_bless', D, { n: 'Воодушевление', t: 's', c: 1, art: '🙏', el: 'holy', tx: 'Союзное существо получает +2/+1.', tgt: 'friendlyMinion', ai: { k: 'buff' }, play: (c) => c.buff(c.t, 2, 1) });
  card('d_light', D, { n: 'Свет Зари', t: 's', c: 2, art: '🌅', el: 'holy', tx: 'Восстановите 5 HP герою. Возьмите карту.', ai: { k: 'heal', n: 4 }, play: (c) => { c.heal(c.myHero, 5); c.draw(1); } });
  card('d_crusader', D, { n: 'Клятвенный рыцарь', t: 'm', c: 3, a: 3, h: 3, kw: 'ward', art: '⚔️', el: 'holy', tx: '**Оберег**' });
  card('d_hammer', D, { n: 'Молот рассвета', t: 'w', c: 3, a: 3, h: 2, art: '🔨', el: 'holy', tx: 'Оружие 3/2.' });
  card('d_rally', D, { n: 'Сбор знамён', t: 's', c: 3, art: '🚩', el: 'holy', tx: 'Призовите трёх Ополченцев 1/1.', play: (c) => c.summon('t_militia', 3) });
  card('d_verdict', D, { n: 'Приговор', t: 's', c: 3, art: '⚖️', el: 'holy', r: 'r', tx: '5 урона существу. Восстановите 3 HP герою.', tgt: 'minion', ai: { k: 'dmg', n: 5 }, play: (c) => { c.dmg(c.t, 5); c.heal(c.myHero, 3); } });
  card('d_banner', D, { n: 'Знаменосец', t: 'm', c: 4, a: 3, h: 4, art: '🏳️', el: 'holy', r: 'r', tx: 'В конце вашего хода другое ваше существо получает +1/+1.', endTurn: (c) => { const o = c.myMinions().filter((m) => m !== c.me); if (o.length) c.buff(c.pick(o), 1, 1); } });
  card('d_champion', D, { n: 'Поборник Рассвета', t: 'm', c: 5, a: 4, h: 5, kw: 'taunt ward', art: '🦁', el: 'holy', r: 'e', tx: '**Страж. Оберег**' });
  card('d_dawnfall', D, { n: 'Рассветная кара', t: 's', c: 6, art: '🌞', el: 'holy', r: 'e', tx: '3 урона всем врагам. Восстановите 3 HP своим персонажам.', ai: { k: 'aoe' }, play: (c) => { c.enemyMinions().forEach((m) => c.dmg(m, 3)); c.dmg(c.foeHero, 3); c.heal(c.myHero, 3); c.myMinions().forEach((m) => c.heal(m, 3)); } });

  /* ---------- Заклинатель Бездны (abyss) ---------- */
  const A = 'abyss';
  card('a_drain', A, { n: 'Иссушение', t: 's', c: 2, art: '🩸', el: 'blood', tx: '3 урона. **Кровопийца**.', tgt: 'any', kw: 'lifesteal', ai: { k: 'dmg', n: 3 }, play: (c) => c.dmg(c.t, 3) });
  card('a_imp', A, { n: 'Бесёнок Бездны', t: 'm', c: 1, a: 1, h: 2, art: '😈', el: 'shadow', tx: '**Посмертно:** призовите Бесёнка 1/1.', death: (c) => c.summon('t_imp', 1) });
  card('a_pact', A, { n: 'Тёмный договор', t: 's', c: 1, art: '📜', el: 'shadow', tx: 'Потеряйте 3 HP. Возьмите 2 карты.', ai: { k: 'draw' }, play: (c) => { c.dmg(c.myHero, 3); c.draw(2); } });
  card('a_fiend', A, { n: 'Пожиратель', t: 'm', c: 3, a: 3, h: 3, kw: 'lifesteal', art: '🧟', el: 'blood', tx: '**Кровопийца**' });
  card('a_demoness', A, { n: 'Демоница', t: 'm', c: 2, a: 4, h: 3, art: '🦇', el: 'shadow', tx: '**Клич:** сбросьте случайную карту.', play: (c) => c.discard() });
  card('a_weak', A, { n: 'Слабость', t: 's', c: 1, art: '🕸️', el: 'shadow', tx: 'Вражеское существо получает −3 к атаке.', tgt: 'enemyMinion', ai: { k: 'debuff' }, play: (c) => c.buff(c.t, -3, 0) });
  card('a_vortex', A, { n: 'Вихрь Бездны', t: 's', c: 4, art: '🌀', el: 'void', r: 'r', tx: '3 урона всем существам.', ai: { k: 'aoe', self: true }, play: (c) => c.allMinions().forEach((m) => c.dmg(m, 3)) });
  card('a_voidlord', A, { n: 'Владыка Пустоты', t: 'm', c: 6, a: 3, h: 9, kw: 'taunt', art: '👁️', el: 'void', r: 'r', tx: '**Страж**' });
  card('a_harvest', A, { n: 'Жатва душ', t: 's', c: 4, art: '💀', el: 'blood', r: 'e', tx: '2 урона всем врагам. **Кровопийца**.', kw: 'lifesteal', ai: { k: 'aoe' }, play: (c) => { c.enemyMinions().forEach((m) => c.dmg(m, 2)); c.dmg(c.foeHero, 2); } });
  card('a_lich', A, { n: 'Лич-отшельник', t: 'm', c: 5, a: 4, h: 4, art: '🧙‍♂️', el: 'void', r: 'e', tx: '**Посмертно:** призовите трёх Бесят 1/1.', death: (c) => c.summon('t_imp', 3) });

  /* ---------- Бронелом (iron) ---------- */
  const I = 'iron';
  card('i_axe', I, { n: 'Пылающий топор', t: 'w', c: 3, a: 3, h: 2, art: '⚒️', el: 'fire', tx: 'Оружие 3/2.' });
  card('i_bash', I, { n: 'Удар латами', t: 's', c: 1, art: '🛡️', el: 'steel', tx: 'Урон существу, равный вашей броне.', tgt: 'enemyMinion', ai: { k: 'dmgArmor' }, play: (c) => c.dmg(c.t, c.myHero.armor) });
  card('i_brace', I, { n: 'Стойкость', t: 's', c: 2, art: '⛰️', el: 'steel', tx: 'Получите 5 брони.', play: (c) => c.armor(5) });
  card('i_berserk', I, { n: 'Берсерк', t: 'm', c: 3, a: 2, h: 4, art: '😤', el: 'blood', tx: 'Получая урон и выживая, получает +2 к атаке.', hurt: (c) => c.buff(c.me, 2, 0) });
  card('i_whirl', I, { n: 'Круговой удар', t: 's', c: 1, art: '🌪️', el: 'steel', tx: '1 урон всем существам.', ai: { k: 'aoe', self: true }, play: (c) => c.allMinions().forEach((m) => c.dmg(m, 1)) });
  card('i_maiden', I, { n: 'Щитовая дева', t: 'm', c: 3, a: 3, h: 3, art: '🛡️', el: 'steel', tx: '**Клич:** получите 3 брони.', play: (c) => c.armor(3) });
  card('i_execute', I, { n: 'Казнь', t: 's', c: 2, art: '⚔️', el: 'blood', r: 'r', tx: 'Уничтожьте повреждённое вражеское существо.', tgt: 'damagedEnemyMinion', ai: { k: 'destroy' }, play: (c) => c.destroy(c.t) });
  card('i_warlord', I, { n: 'Полководец', t: 'm', c: 5, a: 4, h: 5, kw: 'charge', art: '🐎', el: 'steel', r: 'r', tx: '**Натиск**' });
  card('i_greataxe', I, { n: 'Секира гор', t: 'w', c: 5, a: 5, h: 3, art: '⛏️', el: 'steel', r: 'e', tx: 'Оружие 5/3. **Клич:** получите 3 брони.', play: (c) => c.armor(3) });
  card('i_rampart', I, { n: 'Живая крепость', t: 'm', c: 6, a: 5, h: 8, kw: 'taunt', art: '🏰', el: 'steel', r: 'e', tx: '**Страж. Клич:** получите 5 брони.', play: (c) => c.armor(5) });

  /* ---------- Ночной клинок (shade) ---------- */
  const S = 'shade';
  card('s_backstab', S, { n: 'Удар в спину', t: 's', c: 0, art: '🗡️', el: 'shadow', tx: '2 урона существу.', tgt: 'minion', ai: { k: 'dmg', n: 2 }, play: (c) => c.dmg(c.t, 2) });
  card('s_gut', S, { n: 'Вспороть', t: 's', c: 2, art: '🔪', el: 'blood', tx: '4 урона любой цели.', tgt: 'any', ai: { k: 'dmg', n: 4 }, play: (c) => c.dmg(c.t, 4) });
  card('s_thug', S, { n: 'Головорез', t: 'm', c: 2, a: 3, h: 2, art: '🦹', el: 'shadow', tx: '' });
  card('s_vial', S, { n: 'Ядовитый флакон', t: 's', c: 1, art: '🧪', el: 'nature', tx: 'Союзное существо получает **Яд** и +1 к атаке.', tgt: 'friendlyMinion', ai: { k: 'buff' }, play: (c) => { c.addKw(c.t, 'poison'); c.buff(c.t, 1, 0); } });
  card('s_fence', S, { n: 'Скупщик краденого', t: 'm', c: 3, a: 2, h: 3, art: '💰', el: 'holy', tx: '**Клич:** получите 6 золота.', play: (c) => c.gold(6) });
  card('s_fan', S, { n: 'Веер клинков', t: 's', c: 3, art: '🎴', el: 'steel', tx: '1 урон всем вражеским существам. Возьмите карту.', ai: { k: 'draw' }, play: (c) => { c.enemyMinions().forEach((m) => c.dmg(m, 1)); c.draw(1); } });
  card('s_assassin', S, { n: 'Ассасин', t: 'm', c: 4, a: 3, h: 2, kw: 'charge poison', art: '🕴️', el: 'shadow', r: 'r', tx: '**Натиск. Яд**' });
  card('s_smoke', S, { n: 'Дымовая завеса', t: 's', c: 2, art: '💨', el: 'shadow', r: 'r', tx: 'Заморозьте всех вражеских существ.', ai: { k: 'aoe' }, play: (c) => c.enemyMinions().forEach((m) => c.freeze(m)) });
  card('s_master', S, { n: 'Мастер теней', t: 'm', c: 5, a: 4, h: 4, art: '🎭', el: 'shadow', r: 'e', tx: '**Клич:** 3 урона вражескому герою и возьмите карту.', play: (c) => { c.dmg(c.foeHero, 3); c.draw(1); } });
  card('s_venomblade', S, { n: 'Клинок гадюки', t: 'w', c: 2, a: 2, h: 2, art: '🐍', el: 'nature', r: 'e', kw: 'poison', tx: 'Оружие 2/2. **Яд**.' });

  /* ---------- Только у врагов ---------- */
  const E = 'enemy';
  card('e_cutpurse', E, { n: 'Карманник', t: 'm', c: 2, a: 2, h: 2, art: '👺', tx: '**Клич:** 1 урон вражескому герою.', play: (c) => c.dmg(c.foeHero, 1) });
  card('e_wolf', E, { n: 'Лесной волк', t: 'm', c: 2, a: 3, h: 2, art: '🐺', tx: '' });
  card('e_bandit', E, { n: 'Разбойник', t: 'm', c: 3, a: 3, h: 3, art: '🏴‍☠️', el: 'steel', tx: '' });
  card('e_brute', E, { n: 'Громила', t: 'm', c: 5, a: 5, h: 5, kw: 'taunt', art: '🦍', tx: '**Страж**' });
  card('e_knife', E, { n: 'Бросок ножа', t: 's', c: 1, art: '🔪', el: 'steel', tx: '2 урона любой цели.', tgt: 'any', ai: { k: 'dmg', n: 2 }, play: (c) => c.dmg(c.t, 2) });
  card('e_hex', E, { n: 'Порча', t: 's', c: 2, art: '🧿', el: 'nature', tx: '3 урона любой цели.', tgt: 'any', ai: { k: 'dmg', n: 3 }, play: (c) => c.dmg(c.t, 3) });
  card('e_toad', E, { n: 'Болотная жаба', t: 'm', c: 2, a: 1, h: 4, kw: 'taunt', art: '🐸', el: 'nature', tx: '**Страж**' });
  card('e_boneknight', E, { n: 'Костяной рыцарь', t: 'm', c: 4, a: 3, h: 5, kw: 'taunt', art: '☠️', el: 'void', tx: '**Страж**' });
  card('e_ghoul', E, { n: 'Упырь', t: 'm', c: 3, a: 3, h: 3, art: '🧟', el: 'void', tx: '**Посмертно:** призовите Скелета 1/1.', death: (c) => c.summon('t_skeleton', 1) });
  card('e_web', E, { n: 'Паутина', t: 's', c: 1, art: '🕸️', el: 'nature', tx: '1 урон и **Заморозка**.', tgt: 'any', ai: { k: 'dmg', n: 1 }, play: (c) => { c.dmg(c.t, 1); c.freeze(c.t); } });
  card('e_broodmother', E, { n: 'Матка пауков', t: 'm', c: 4, a: 2, h: 4, art: '🕷️', el: 'nature', tx: '**Посмертно:** призовите двух Паучков с **Ядом**.', death: (c) => c.summon('t_spiderling', 2) });
  card('e_cultist', E, { n: 'Культист Пустоты', t: 'm', c: 2, a: 2, h: 3, art: '🧎', el: 'void', tx: '**Посмертно:** 2 урона вражескому герою.', death: (c) => c.dmg(c.foeHero, 2) });
  card('e_voidbolt', E, { n: 'Стрела Пустоты', t: 's', c: 3, art: '🟣', el: 'void', tx: '4 урона любой цели.', tgt: 'any', ai: { k: 'dmg', n: 4 }, play: (c) => c.dmg(c.t, 4) });
  card('e_fireimp', E, { n: 'Огненный бес', t: 'm', c: 2, a: 3, h: 2, art: '👹', el: 'fire', tx: '' });
  card('e_lava', E, { n: 'Лавовый вал', t: 's', c: 5, art: '🌋', el: 'fire', tx: '3 урона всем врагам.', ai: { k: 'aoe' }, play: (c) => { c.enemyMinions().forEach((m) => c.dmg(m, 3)); c.dmg(c.foeHero, 3); } });
  card('e_wyrm', E, { n: 'Пещерный вирм', t: 'm', c: 6, a: 6, h: 6, art: '🐉', el: 'fire', tx: '' });
  card('e_breath', E, { n: 'Драконье дыхание', t: 's', c: 4, art: '🔥', el: 'fire', tx: '5 урона любой цели.', tgt: 'any', ai: { k: 'dmg', n: 5 }, play: (c) => c.dmg(c.t, 5) });
  card('e_crystal', E, { n: 'Кристальный страж', t: 'm', c: 5, a: 4, h: 7, kw: 'taunt', art: '💎', el: 'arcane', tx: '**Страж**' });
  card('e_darkknight', E, { n: 'Тёмный рыцарь', t: 'm', c: 4, a: 4, h: 4, kw: 'ward', art: '🏇', el: 'void', tx: '**Оберег**' });
  card('e_shadowfiend', E, { n: 'Тень', t: 'm', c: 3, a: 4, h: 2, kw: 'charge', art: '👤', el: 'shadow', tx: '**Натиск**' });
  card('e_drainlife', E, { n: 'Похищение жизни', t: 's', c: 3, art: '🩸', el: 'blood', kw: 'lifesteal', tx: '3 урона. **Кровопийца**.', tgt: 'any', ai: { k: 'dmg', n: 3 }, play: (c) => c.dmg(c.t, 3) });
  card('e_mimic', E, { n: 'Зубастый сундук', t: 'm', c: 3, a: 4, h: 3, art: '🧰', el: 'beast', tx: '' });

  /* ---------- Герои ---------- */
  T.HEROES = {
    pyro: {
      id: 'pyro', name: 'Ирма', title: 'Пепельная чародейка', hp: 30, art: '🧙‍♀️', el: 'fire', color: '#fb923c',
      blurb: 'Сжигает врагов заклинаниями и замораживает опасных противников.',
      power: { name: 'Искорка', cost: 1, tgt: 'any', text: '1 урон любой цели.', ai: { k: 'dmg', n: 1 }, fx: (c) => c.dmg(c.t, 1) },
      deck: ['p_spark', 'p_spark', 'p_lance', 'p_familiar', 'p_pupil', 'n_minstrel', 'p_insight', 'n_golem', 'p_wave', 'n_bear'],
      unlock: null,
    },
    dawn: {
      id: 'dawn', name: 'Брандт', title: 'Рыцарь Зари', hp: 28, art: '🤴', el: 'holy', color: '#facc15',
      blurb: 'Заполняет стол защищёнными Оберегом бойцами и усиливает их.',
      power: { name: 'Зов знамени', cost: 2, tgt: null, text: 'Призовите Ополченца 1/1.', fx: (c) => c.summon('t_militia', 1) },
      deck: ['d_novice', 'n_rat', 'd_bless', 'd_light', 'd_crusader', 'd_hammer', 'n_squire', 'n_bouncer', 'n_barmaid', 'n_bear'],
      unlock: null,
    },
    iron: {
      id: 'iron', name: 'Грода', title: 'Бронелом', hp: 34, art: '🧔', el: 'steel', color: '#94a3b8',
      blurb: 'Копит броню, рубит оружием и превращает защиту в атаку.',
      power: { name: 'Сталь', cost: 2, tgt: null, text: 'Получите 2 брони.', fx: (c) => c.armor(2) },
      deck: ['i_axe', 'i_bash', 'n_minstrel', 'i_maiden', 'i_berserk', 'n_bouncer', 'n_bouncer', 'n_merc', 'n_squire', 'n_bear'],
      unlock: null,
    },
    abyss: {
      id: 'abyss', name: 'Морв', title: 'Заклинатель Бездны', hp: 27, art: '🧛', el: 'shadow', color: '#c084fc',
      blurb: 'Платит здоровьем за карты и возвращает его кровопийством.',
      power: { name: 'Кровавый обет', cost: 2, tgt: null, text: 'Потеряйте 3 HP. Возьмите карту.', fx: (c) => { c.dmg(c.myHero, 3); c.draw(1); } },
      deck: ['a_drain', 'a_drain', 'a_imp', 'a_imp', 'a_fiend', 'a_pact', 'n_bouncer', 'n_squire', 'n_rat', 'n_bear'],
      unlock: { act: 2, text: 'Победите первого босса' },
    },
    shade: {
      id: 'shade', name: 'Сай', title: 'Ночной клинок', hp: 30, art: '🧝', el: 'shadow', color: '#34d399',
      blurb: 'Дешёвые приёмы, яд и золото с каждого грязного дельца.',
      power: { name: 'Метательный нож', cost: 1, tgt: null, text: 'Наденьте Отравленный нож 1/2 с Ядом.', fx: (c) => c.equip(1, 2, ['poison']) },
      deck: ['s_backstab', 's_assassin', 's_gut', 's_thug', 's_thug', 's_vial', 'n_minstrel', 's_fence', 'n_bear', 'n_bouncer'],
      unlock: { act: 3, text: 'Победите второго босса' },
    },
  };

  /* ---------- Враги ---------- */
  T.ENEMIES = [
    // Акт 1 — Тракт и болота
    { id: 'goblin', act: 1, kind: 'fight', name: 'Гоблин-карманник', art: '👺', el: 'beast', hp: 14, gold: 16, line: 'Твоё золото — моё золото!', deck: ['e_cutpurse', 'e_cutpurse', 'n_rat', 'n_rat', 'e_knife', 'n_boar', 'n_squire', 'e_bandit', 'n_rat', 'e_knife'] },
    { id: 'wolves', act: 1, kind: 'fight', name: 'Вожак стаи', art: '🐺', el: 'beast', hp: 16, gold: 16, line: 'Ррррр…', deck: ['e_wolf', 'e_wolf', 'e_wolf', 'n_boar', 'n_boar', 'n_bear', 'n_rat', 'e_wolf', 'n_bear', 'n_boar'] },
    { id: 'witch', act: 1, kind: 'fight', name: 'Болотная ведьма', art: '🧝‍♀️', el: 'nature', hp: 15, gold: 18, line: 'Кваа-ха-ха! В жабу тебя!', deck: ['e_toad', 'e_toad', 'e_hex', 'e_hex', 'n_spider', 'n_spider', 'n_healer', 'n_squire', 'e_toad', 'n_alchemist'] },
    { id: 'bandit', act: 1, kind: 'fight', name: 'Атаманша с тракта', art: '🏴‍☠️', el: 'steel', hp: 18, gold: 20, line: 'Кошелёк или жизнь!', deck: ['e_bandit', 'e_bandit', 'n_thrower', 'n_thrower', 'n_bouncer', 'e_knife', 'n_merc', 'n_squire', 'e_cutpurse', 'n_rat'] },
    { id: 'ogre', act: 1, kind: 'elite', name: 'Огр Бочкопуз', art: '👹', el: 'blood', hp: 22, gold: 35, line: 'Огр голоден!', deck: ['n_ogre', 'e_brute', 'n_bear', 'n_bear', 'n_bouncer', 'n_squire', 'n_rat', 'n_boar', 'n_bouncer', 'e_wolf'] },
    { id: 'fang', act: 1, kind: 'boss', name: 'Атаман Кривой Клык', art: '🧟‍♂️', el: 'beast', hp: 30, gold: 80, line: 'Таверна теперь моя, путник.',
      power: { name: 'Свистать всех!', cost: 2, text: 'Призывает Гоблина 1/1.', fx: (c) => c.summon('t_goblin', 1) },
      deck: ['e_cutpurse', 'e_cutpurse', 'e_bandit', 'e_bandit', 'n_merc', 'n_bear', 'e_knife', 'e_knife', 'n_thrower', 'n_bouncer', 'n_bouncer', 'e_wolf'] },
    // Акт 2 — Склепы
    { id: 'skeleton', act: 2, kind: 'fight', name: 'Скелет-латник', art: '💀', el: 'void', hp: 24, gold: 22, line: 'Кости… помнят… войну…', deck: ['e_boneknight', 'e_boneknight', 'e_ghoul', 'e_ghoul', 'n_raven', 'n_squire', 'n_golem', 'e_cultist', 'n_merc', 'e_ghoul'] },
    { id: 'weaver', act: 2, kind: 'fight', name: 'Пещерная ткачиха', art: '🕷️', el: 'nature', hp: 22, gold: 22, line: 'Ш-ш-ш… застрянешь…', deck: ['e_broodmother', 'e_broodmother', 'n_spider', 'n_spider', 'e_web', 'e_web', 'e_hex', 'n_hydra', 'n_spider', 'e_toad'] },
    { id: 'cultist', act: 2, kind: 'fight', name: 'Вестник Пустоты', art: '🧎', el: 'void', hp: 24, gold: 24, line: 'Бездна жаждет тебя.', deck: ['e_cultist', 'e_cultist', 'e_cultist', 'e_voidbolt', 'e_voidbolt', 'e_drainlife', 'n_sage', 'e_ghoul', 'n_golem', 'e_shadowfiend'] },
    { id: 'troll', act: 2, kind: 'elite', name: 'Каменный тролль', art: '🗿', el: 'steel', hp: 28, gold: 45, line: 'ТРОЛЛЬ… ДАВИТЬ!', deck: ['n_golem', 'n_golem', 'e_brute', 'n_ogre', 'e_crystal', 'n_bear', 'n_merc', 'n_hydra', 'n_bouncer', 'e_wolf'] },
    { id: 'queen', act: 2, kind: 'boss', name: 'Королева Склепа', art: '👸', el: 'void', hp: 40, gold: 100, line: 'Ещё одна душа для моей свиты.',
      power: { name: 'Восстаньте', cost: 2, text: 'Призывает Скелета 1/1.', fx: (c) => c.summon('t_skeleton', 1) },
      deck: ['e_boneknight', 'e_boneknight', 'e_ghoul', 'e_ghoul', 'e_voidbolt', 'e_drainlife', 'e_drainlife', 'e_darkknight', 'n_hydra', 'e_cultist', 'n_ogre', 'e_shadowfiend'] },
    // Акт 3 — Огненные глубины
    { id: 'elemental', act: 3, kind: 'fight', name: 'Огненный элементаль', art: '🔥', el: 'fire', hp: 30, gold: 28, mana: 1, line: 'ГОРИ!', deck: ['e_fireimp', 'e_fireimp', 'e_fireimp', 'e_lava', 'e_breath', 'n_drake', 't_ember', 'e_wolf', 'n_merc', 'e_fireimp'] },
    { id: 'darkknight', act: 3, kind: 'fight', name: 'Павший паладин', art: '🏇', el: 'void', hp: 32, gold: 28, mana: 1, line: 'Я тоже когда-то служил свету.', deck: ['e_darkknight', 'e_darkknight', 'e_drainlife', 'e_boneknight', 'n_champion_fake', 'n_golem', 'e_shadowfiend', 'n_merc', 'e_voidbolt', 'n_ogre'] },
    { id: 'wyrmling', act: 3, kind: 'fight', name: 'Вирм-сторож', art: '🦎', el: 'fire', hp: 30, gold: 30, mana: 1, line: 'Сокровища не для тебя.', deck: ['t_whelp', 't_whelp', 'e_wyrm', 'n_drake', 'e_breath', 'e_fireimp', 'n_hydra', 'n_merc', 'e_lava', 'n_bear'] },
    { id: 'golem', act: 3, kind: 'elite', name: 'Хрустальный колосс', art: '💎', el: 'arcane', hp: 34, gold: 55, mana: 1, line: 'Нарушитель. Уничтожить.', deck: ['e_crystal', 'n_bear', 'n_titan', 'n_golem', 'n_sage', 'e_voidbolt', 'n_merc', 'e_wyrm', 'n_ogre', 'e_crystal'] },
    { id: 'dragon', act: 3, kind: 'boss', name: 'Ксар’Вел, Дракон Пустоты', art: '🐉', el: 'void', hp: 64, gold: 200, mana: 2, line: 'Судьба этой таверны давно предрешена.',
      power: { name: 'Дыхание Пустоты', cost: 2, text: '2 урона вражескому герою.', fx: (c) => c.dmg(c.foeHero, 2) },
      deck: ['e_wyrm', 'e_wyrm', 'e_breath', 'e_breath', 'e_lava', 't_whelp', 't_whelp', 'e_crystal', 'e_darkknight', 'n_titan', 'e_voidbolt', 'n_drake', 'e_shadowfiend'] },
    // Особый бой из события
    { id: 'mimic', act: 0, kind: 'elite', name: 'Мимик', art: '🧰', el: 'beast', hp: 20, gold: 60, line: 'Хрум-хрум!', deck: ['e_mimic', 'e_mimic', 'e_mimic', 'n_bear', 'n_merc', 'n_boar', 'e_wolf', 'e_brute', 'n_rat', 'e_mimic'] },
  ];
  // тёмный вариант поборника для Павшего паладина
  card('n_champion_fake', E, { n: 'Падший поборник', t: 'm', c: 5, a: 4, h: 5, kw: 'taunt', art: '🦂', el: 'void', tx: '**Страж**' });

  /* ---------- Реликвии ---------- */
  T.RELICS = {
    tankard: { name: 'Бездонная кружка', art: '🍺', el: 'holy', text: 'После каждого боя восстановите 5 HP.' },
    coin: { name: 'Счастливая монета', art: '💰', el: 'holy', text: 'На первом ходу каждого боя +1 мана.' },
    amulet: { name: 'Амулет стойкости', art: '🧿', el: 'arcane', text: 'Начинайте каждый бой с 5 брони.' },
    quill: { name: 'Перо летописца', art: '✒️', el: 'arcane', text: 'Начинайте бой с дополнительной картой.' },
    ember: { name: 'Вечный уголёк', art: '🕯️', el: 'fire', text: 'В начале вашего хода 1 урон случайному врагу.' },
    heart: { name: 'Каменное сердце', art: '💖', el: 'blood', text: '+8 к максимальному здоровью.' },
    purse: { name: 'Кошель гнома', art: '👛', el: 'beast', text: 'Получайте на 30% больше золота.' },
    horn: { name: 'Рог сбора', art: '📯', el: 'beast', text: 'В начале боя призовите Ополченца с Оберегом.' },
    mirror: { name: 'Зеркало судьбы', art: '💠', el: 'frost', text: 'Сила героя стоит на 1 меньше.' },
    brand: { name: 'Клеймо охотника', art: '🏹', el: 'nature', text: 'Элиты и боссы начинают бой с −6 HP.' },
    herbs: { name: 'Бинты травника', art: '🩹', el: 'nature', text: 'В конце вашего хода восстановите 1 HP.' },
    dice: { name: 'Кости шулера', art: '🎲', el: 'steel', text: 'Награда за бой — выбор из 4 карт.' },
    fang: { name: 'Клык упыря', art: '🦷', el: 'blood', text: 'Убивая вражеское существо, восстановите 1 HP.' },
    crown: { name: 'Венец таверны', art: '👑', el: 'void', text: 'Максимум маны в бою растёт с 2 на первом ходу.' },
  };
  T.BOSS_RELICS = ['crown', 'quill', 'mirror'];

  /* ---------- События ---------- */
  // effect возвращает текст результата. r — run, api — помощник из run-логики
  T.EVENTS = [
    {
      id: 'fortune', art: '🔮', title: 'Гадалка у камина',
      text: 'Старуха в лоскутной шали раскладывает потрёпанные карты. «Хочешь знать, что тебя ждёт? Судьба не бесплатна, но щедра к смелым».',
      opts: [
        { label: 'Заплатить 25 золота', hint: 'Редкая карта класса', can: (r) => r.gold >= 25, fx: (r, api) => { r.gold -= 25; const id = api.randCard('r'); r.deck.push(id); return `Гадалка переворачивает карту: «${T.CARDS[id].n}». Она ваша.`; } },
        { label: 'Вытянуть карту Судьбы', hint: '50%: реликвия · 50%: −7 HP', fx: (r, api) => { if (api.rng.next() < 0.5) { const rel = api.randRelic(); if (rel) { r.relics.push(rel); api.onRelic(rel); return `Карта светится золотом. Вы получаете «${T.RELICS[rel].name}».`; } r.gold += 40; return 'Карта светится золотом: +40 золота.'; } r.hp = Math.max(1, r.hp - 7); return 'Чёрная карта. Холод пробирает до костей: −7 HP.'; } },
        { label: 'Уйти', hint: '', fx: () => 'Вы вежливо киваете и отходите.' },
      ],
    },
    {
      id: 'dwarf', art: '🍻', title: 'Спор с дворфом',
      text: 'Краснобородый дворф хлопает кружкой по столу: «Борьба на руках! Выиграешь — кошель твой. Проиграешь — будет больно».',
      opts: [
        { label: 'Принять вызов', hint: '55%: +45 золота · 45%: −6 HP', fx: (r, api) => { if (api.rng.next() < 0.55) { api.addGold(45); return 'Хруст! Дворф ошеломлён и отдаёт кошель.'; } r.hp = Math.max(1, r.hp - 6); return 'Ваша рука впечатана в стол. −6 HP и уязвлённая гордость.'; } },
        { label: 'Угостить его элем', hint: '−10 золота · +8 HP', can: (r) => r.gold >= 10, fx: (r) => { r.gold -= 10; r.hp = Math.min(r.maxHp, r.hp + 8); return 'Дворф поёт старую балладу. Вам становится теплее: +8 HP.'; } },
        { label: 'Отказаться', hint: '', fx: () => '«Слабак!» — кричит дворф вам вслед.' },
      ],
    },
    {
      id: 'altar', art: '🕯️', title: 'Древний камень',
      text: 'В нише стены — гладкий чёрный камень, испещрённый рунами. Свечи вокруг горят, хотя сюда давно никто не заходил.',
      opts: [
        { label: 'Коснуться рун', hint: '−8 HP · случайная реликвия', fx: (r, api) => { r.hp = Math.max(1, r.hp - 8); const rel = api.randRelic(); if (rel) { r.relics.push(rel); api.onRelic(rel); return `Руны обжигают ладонь и гаснут. В нише лежит «${T.RELICS[rel].name}».`; } api.addGold(50); return 'Руны обжигают ладонь и гаснут. В нише — горсть монет: +50 золота.'; } },
        { label: 'Зажечь свечу', hint: '+4 к макс. HP', fx: (r) => { r.maxHp += 4; r.hp += 4; return 'Тепло разливается по телу. +4 к максимальному здоровью.'; } },
      ],
    },
    {
      id: 'chest', art: '🧰', title: 'Подозрительный сундук',
      text: 'Посреди коридора стоит окованный сундук. Кажется, он… дышит?',
      opts: [
        { label: 'Открыть', hint: '65%: 50 золота · 35%: бой с мимиком', fx: (r, api) => { if (api.rng.next() < 0.65) { api.addGold(50); return 'Внутри звенит золото!'; } api.startFight('mimic'); return '__fight'; } },
        { label: 'Пнуть и уйти', hint: '', fx: () => 'Сундук обиженно щёлкает крышкой.' },
      ],
    },
    {
      id: 'campfire', art: '🔥', title: 'Костёр странников',
      text: 'У костра греются барды и наёмники. Вам предлагают место у огня или сыграть партию в карты.',
      opts: [
        { label: 'Отдохнуть', hint: '+12 HP', fx: (r) => { r.hp = Math.min(r.maxHp, r.hp + 12); return 'Вы дремлете под тихую лютню. +12 HP.'; } },
        { label: 'Сыграть с бардами', hint: 'Выбор карты', fx: (r, api) => { api.offerCards(); return '__cards'; } },
      ],
    },
    {
      id: 'library', art: '📚', title: 'Библиотека мага',
      text: 'Пыльные полки ломятся от гримуаров. Можно сжечь лишние страницы своей колоды или переписать новые.',
      opts: [
        { label: 'Сжечь карту', hint: 'Удалите карту из колоды', fx: (r, api) => { api.offerRemove(); return '__remove'; } },
        { label: 'Переписать свитки', hint: '+2 случайные карты класса', fx: (r, api) => { const a = api.randCard('c'), b = api.randCard(); r.deck.push(a, b); return `В колоду добавлены «${T.CARDS[a].n}» и «${T.CARDS[b].n}».`; } },
      ],
    },
    {
      id: 'beggar', art: '🧓', title: 'Нищий у ворот',
      text: 'Сгорбленный старик протягивает дрожащую руку. В его глазах — странный блеск.',
      opts: [
        { label: 'Подать 15 золота', hint: '???', can: (r) => r.gold >= 15, fx: (r, api) => { r.gold -= 15; r.maxHp += 3; r.hp = Math.min(r.maxHp, r.hp + 15); return '«Доброе сердце — лучшая броня». Вы полностью приходите в себя: +3 к макс. HP, +15 HP.'; } },
        { label: 'Пройти мимо', hint: '', fx: () => 'Старик смотрит вам вслед и что-то шепчет.' },
      ],
    },
  ];

  // Связь с поддержкой (требование каталога ВК, п. 5; рекомендация Яндекса, п. 6.1).
  // Впишите email или название сообщества — пункт «Поддержка» появится в настройках. Ссылки не делаем: Яндекс запрещает внешние ссылки (п. 8.4.2).
  T.SUPPORT = '';

  T.ACT_NAMES = { 1: 'Акт I · Тракт и болота', 2: 'Акт II · Склепы под таверной', 3: 'Акт III · Огненные глубины' };
})();
