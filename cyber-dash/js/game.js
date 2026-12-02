/* Cyber Dash — игровой движок, физика, магазин, достижения и аудио */
(function () {
  const P = window.PlatformSDK;
  const storage = P.storage;
  const TARGET_FPS = 60;

  const cvs = document.getElementById('gameCanvas');
  const ctx = cvs.getContext('2d');

  // --- Состояние сохранения ---
  const state = {
    coins: 0,
    gems: 0,
    highScore: 0,
    equippedSkin: 'cube_angel',
    ownedSkins: ['cube_angel', 'cube_checker_bw', 'cube_retro'],
    upgrades: { dash: 0, mag: 0, sh: 0, coin: 0 },
    achievements: [],
    leaderboard: [],
  };

  // --- Данные магазина и достижений ---
  const SKINS = [
    { id: 'cube_angel', name: 'Ангел', c: 0, g: 0 },
    { id: 'cube_checker_bw', name: 'Шахматы', c: 0, g: 0 },
    { id: 'cube_retro', name: 'Ретро', c: 0, g: 0 },
    { id: 'cube_cactus', name: 'Кактус', c: 50, g: 0 },
    { id: 'cube_cyberpunk', name: 'Киберпанк', c: 80, g: 0 },
    { id: 'cube_watermelon', name: 'Арбуз', c: 100, g: 0 },
    { id: 'cube_demon', name: 'Демон', c: 120, g: 0 },
    { id: 'cube_moon', name: 'Луна', c: 150, g: 0 },
    { id: 'cube_ice', name: 'Лёд', c: 180, g: 0 },
    { id: 'cube_pirate', name: 'Пират', c: 200, g: 0 },
    { id: 'cube_tiger', name: 'Тигр', c: 220, g: 0 },
    { id: 'cube_robot', name: 'Робот', c: 250, g: 0 },
    { id: 'cube_ninja', name: 'Ниндзя', c: 280, g: 0 },
    { id: 'cube_galaxy_purple', name: 'Галактика', c: 350, g: 0 },
    { id: 'cube_gold_king', name: 'Золотой', c: 400, g: 0 },
    { id: 'cube_diamond', name: 'Алмаз', c: 450, g: 0 },
    { id: 'cube_rainbow', name: 'Радуга', c: 0, g: 5 },
    { id: 'cube_neon_blue', name: 'Неон', c: 0, g: 8 },
    { id: 'cube_vampire', name: 'Вампир', c: 0, g: 12 },
    { id: 'cube_zombie', name: 'Зомби', c: 0, g: 15 },
    { id: 'cube_lava', name: 'Лава', c: 0, g: 18 },
    { id: 'swing_copter', name: 'Вертолёт', c: 0, g: 25 },
    { id: 'cube_camouflage', name: 'Камуфляж', c: 150, g: 5 },
    { id: 'cube_cute_pink', name: 'Розовый', c: 180, g: 8 },
    { id: 'cube_deep_sea', name: 'Глубины', c: 200, g: 10 },
    { id: 'cube_donut', name: 'Пончик', c: 250, g: 12 },
    { id: 'cube_fire_red', name: 'Пламя', c: 280, g: 15 },
    { id: 'cube_lightning', name: 'Молния', c: 300, g: 18 },
    { id: 'cube_toxic_green', name: 'Токсик', c: 350, g: 20 },
  ];

  const UPGRADES_DEF = [
    { k: 'dash', n: 'Рывок', d: 'Дольше рывок и быстрее откат', c: 15, t: 'c' },
    { k: 'mag', n: 'Магнит', d: 'Больше радиус и длительность', c: 12, t: 'g' },
    { k: 'sh', n: 'Щит', d: 'Дольше защита щита', c: 15, t: 'g' },
    { k: 'coin', n: 'Монеты', d: '+20% к добыче за уровень', c: 10, t: 'c' },
  ];

  const ACHIEVEMENTS_DEF = [
    { id: 'score50', title: 'Первый разгон', desc: 'Набрать 50 очков за забег', rewardCoins: 25 },
    { id: 'score150', title: 'Неоновый бегун', desc: 'Набрать 150 очков за забег', rewardCoins: 60 },
    { id: 'score300', title: 'Кибер-легенда', desc: 'Набрать 300 очков за забег', rewardCoins: 150 },
    { id: 'coins20', title: 'Охотник за лутом', desc: 'Собрать 20 монет за забег', rewardCoins: 30 },
    { id: 'coins50', title: 'Магнат неона', desc: 'Собрать 50 монет за забег', rewardCoins: 100 },
    { id: 'nodamage30', title: 'Чистый проход', desc: '30 секунд без срабатывания щита', rewardCoins: 50 },
    { id: 'first_skin', title: 'Стильный куб', desc: 'Открыть первый платный скин', rewardCoins: 40 },
    { id: 'max_upg', title: 'На максимуме', desc: 'Прокачать любое улучшение до 5 ур.', rewardCoins: 120 },
  ];

  // --- Ассеты ---
  const skinImgs = {};
  const obsImgs = {};
  const platImgs = {};
  const uiImgs = {};
  const bgImgs = [];
  let bgLoaded = false;

  function loadAssets() {
    SKINS.forEach((s) => {
      const img = new Image();
      img.onload = () => {};
      img.onerror = () => { skinImgs[s.id] = null; };
      img.src = `assets/skins/${s.id}.webp`;
      skinImgs[s.id] = img;
    });

    const loadImg = (map, key, src) => {
      const img = new Image();
      img.onerror = () => { map[key] = null; };
      img.src = src;
      map[key] = img;
    };

    loadImg(obsImgs, 'saw', 'assets/obstacles/saw_blade.webp');
    loadImg(obsImgs, 'spikes', 'assets/obstacles/spikes.webp');
    loadImg(obsImgs, 'laser', 'assets/obstacles/laser_beam.webp');

    loadImg(platImgs, 'basic', 'assets/platforms/platform_basic.webp');
    loadImg(platImgs, 'moving', 'assets/platforms/platform_moving.webp');
    loadImg(platImgs, 'ground', 'assets/platforms/ground_basic.webp');

    loadImg(uiImgs, 'coin', 'assets/ui/icon_coin.webp');
    loadImg(uiImgs, 'gem', 'assets/ui/icon_gem.webp');
    loadImg(uiImgs, 'shield', 'assets/ui/icon_shield.webp');

    const cityFiles = [
      [1, 2, 3, 4, 5, 6],
      [1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 7, 8, 9],
      [1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6, 7, 8],
      [1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6, 7],
    ];
    let done = 0;
    let total = 0;
    cityFiles.forEach((nums, ci) => {
      bgImgs[ci] = [];
      nums.forEach((n) => {
        total++;
        const img = new Image();
        img.onload = img.onerror = () => {
          done++;
          if (done >= total) bgLoaded = true;
        };
        img.src = `assets/FON/city${ci + 1}/${n}.png`;
        bgImgs[ci].push(img);
      });
    });
    setTimeout(() => { bgLoaded = true; }, 2500);
  }

  // --- Аудио ---
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = AudioCtx ? new AudioCtx() : null;
  let bgmGain = null;
  let bgmBuffer = null;
  let menuBuffer = null;
  let currentBgm = null;
  let currentBgmBuf = null;
  let musicVol = 0.4;
  let sfxVol = 0.4;
  let isMusicMuted = false;
  let isSfxMuted = false;

  function initAudio() {
    if (!audioCtx) return;
    bgmGain = audioCtx.createGain();
    bgmGain.gain.value = isMusicMuted ? 0 : musicVol;
    bgmGain.connect(audioCtx.destination);

    fetch('assets/audio/music.mp3')
      .then((r) => r.arrayBuffer())
      .then((buf) => audioCtx.decodeAudioData(buf))
      .then((b) => { bgmBuffer = b; })
      .catch(() => {});

    fetch('assets/audio/menu.mp3')
      .then((r) => r.arrayBuffer())
      .then((buf) => audioCtx.decodeAudioData(buf))
      .then((b) => {
        menuBuffer = b;
        if (!isRunning && !isMusicMuted && audioCtx.state === 'running') playMenuBGM();
      })
      .catch(() => {});
  }

  function unlockAudio() {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(() => {
        if (!isRunning && !isMusicMuted && !currentBgm) playMenuBGM();
      }).catch(() => {});
    } else if (!isRunning && !isMusicMuted && !currentBgm) {
      playMenuBGM();
    }
  }

  function stopBGM() {
    if (currentBgm) {
      try { currentBgm.stop(); } catch (e) {}
      currentBgm = null;
    }
    currentBgmBuf = null;
  }

  function playBuffer(buf) {
    if (!audioCtx || !bgmGain || !buf || isMusicMuted || P.isAdShowing) return;
    if (currentBgm && currentBgmBuf === buf) return;
    stopBGM();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(bgmGain);
    src.start(0);
    currentBgm = src;
    currentBgmBuf = buf;
  }

  function playBGM() { playBuffer(bgmBuffer); }
  function playMenuBGM() { playBuffer(menuBuffer); }

  function playSound(type) {
    if (isSfxMuted || !audioCtx || sfxVol <= 0.001) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'jump' || type === 'doublejump') {
      osc.type = 'square';
      const f0 = type === 'doublejump' ? 560 : 420;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.6, now + 0.1);
      gain.gain.setValueAtTime(0.22 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'dash') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.22);
      gain.gain.setValueAtTime(0.28 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.1);
      gain.gain.setValueAtTime(0.26 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (type === 'gem') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(2400, now + 0.18);
      gain.gain.setValueAtTime(0.26 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'shield') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.22);
      gain.gain.setValueAtTime(0.28 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'magnet') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.2);
      gain.gain.setValueAtTime(0.25 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === 'buy' || type === 'achievement') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.setValueAtTime(784, now + 0.08);
      osc.frequency.setValueAtTime(1046, now + 0.16);
      gain.gain.setValueAtTime(0.24 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.3);
      gain.gain.setValueAtTime(0.35 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (type === 'countdown') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(720, now);
      gain.gain.setValueAtTime(0.18 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      gain.gain.setValueAtTime(0.12 * sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  }

  // --- Игровые переменные ---
  let isRunning = false;
  let isPaused = false;
  let countdown = 0;
  let countdownAcc = 0;
  let rafId = null;
  let lastFrameTime = 0;

  let groundH = 90;
  let scaleY = 1;
  let player = {
    x: 90, y: 0, w: 70, h: 70, vy: 0,
    ground: true, onPlatform: false, canDouble: true,
    rot: 0, dash: false, dashTimer: 0, dashCd: 0, invTimer: 0,
  };

  let obs = [];
  let coinArr = [];
  let parts = [];
  let platforms = [];
  let playerTrail = [];
  let rainDrops = [];

  let spd = 6.2;
  let score = 0;
  let runCoins = 0;
  let runGems = 0;
  let combo = 1;
  let comboSteps = 0;
  let comboTimer = 0;
  let noDamageTimer = 0;
  let shieldTimer = 0;
  let magnetTimer = 0;
  let usedContinue = false;
  let shopTab = 'pat';

  let bgScroll = 0;
  let bgCity = 0;
  let bgNextCity = 1;
  let bgTimer = 0;
  let bgFade = 0;

  let spawnObsTimer = 0;
  let spawnCoinTimer = 0;
  let spawnPlatTimer = 0;

  function resizeCanvas() {
    cvs.width = Math.max(320, window.innerWidth);
    cvs.height = Math.max(240, window.innerHeight);
    scaleY = Math.min(1, Math.max(0.72, cvs.height / 640));
    groundH = cvs.height < 460 ? 64 : 92;
    const pSize = Math.round(70 * scaleY);
    player.w = pSize;
    player.h = pSize;
    player.x = Math.min(120, Math.max(48, Math.round(cvs.width * 0.14)));
    const gy = cvs.height - groundH - player.h;
    if (!isRunning || player.y > gy) {
      player.y = gy;
    }
    if (rainDrops.length === 0) {
      for (let i = 0; i < 48; i++) {
        rainDrops.push({
          x: Math.random() * cvs.width,
          y: Math.random() * cvs.height,
          speed: 14 + Math.random() * 10,
          len: 14 + Math.random() * 20,
        });
      }
    }
  }

  function isTouchDevice() {
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }

  // --- Сохранение и UI ---
  function persistSave() {
    P.save({
      coins: state.coins,
      gems: state.gems,
      highScore: state.highScore,
      equippedSkin: state.equippedSkin,
      ownedSkins: state.ownedSkins,
      upgrades: state.upgrades,
      achievements: state.achievements,
      leaderboard: state.leaderboard,
    });
  }

  function updateCurrencyUI() {
    document.getElementById('mCoins').textContent = state.coins;
    document.getElementById('mGems').textContent = state.gems;
    document.getElementById('mHigh').textContent = state.highScore;
    document.getElementById('sCoins').textContent = state.coins;
    document.getElementById('sGems').textContent = state.gems;
  }

  function showToast(text) {
    const el = document.getElementById('toastMsg');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function showAchievementPopup(title, rewardCoins) {
    const p = document.getElementById('achievementPopup');
    document.getElementById('achievementText').textContent = `${title} (+${rewardCoins} 🪙)`;
    p.classList.add('show');
    clearTimeout(p._t);
    p._t = setTimeout(() => p.classList.remove('show'), 3200);
  }

  function unlockAchievement(id) {
    if (state.achievements.includes(id)) return;
    const def = ACHIEVEMENTS_DEF.find((a) => a.id === id);
    if (!def) return;
    state.achievements.push(id);
    state.coins += def.rewardCoins;
    playSound('achievement');
    showAchievementPopup(def.title, def.rewardCoins);
    updateCurrencyUI();
    persistSave();
  }

  function checkGameplayAchievements() {
    if (score >= 50) unlockAchievement('score50');
    if (score >= 150) unlockAchievement('score150');
    if (score >= 300) unlockAchievement('score300');
    if (runCoins >= 20) unlockAchievement('coins20');
    if (runCoins >= 50) unlockAchievement('coins50');
    if (noDamageTimer >= 30) unlockAchievement('nodamage30');
  }

  // --- Сущности ---
  class Obstacle {
    constructor() {
      const patterns = ['spikes', 'spikes', 'saw_low', 'saw_mid', 'saw_moving', 'laser', 'double'];
      const pat = patterns[Math.floor(Math.random() * patterns.length)];
      this.x = cvs.width + 80;
      this.passed = false;
      this.rot = 0;
      this.items = [];

      const g = cvs.height - groundH;
      const skyH = g - 28;
      const spikeW = Math.round(92 * scaleY);
      const spikeH = Math.round(52 * scaleY);
      const sawS = Math.round(68 * scaleY);

      if (pat === 'spikes') {
        this.items.push({ type: 'spikes', ox: 0, y: g - spikeH, w: spikeW, h: spikeH });
      } else if (pat === 'double') {
        this.items.push({ type: 'spikes', ox: 0, y: g - spikeH, w: spikeW, h: spikeH });
        const highY = Math.max(36, g - Math.round(185 * scaleY));
        if (skyH > 200) {
          this.items.push({ type: 'saw', ox: spikeW + 130, y: highY, w: sawS, h: sawS });
        }
      } else if (pat === 'saw_low') {
        const y = Math.max(40, g - sawS - Math.round(54 * scaleY));
        this.items.push({ type: 'saw', ox: 0, y, w: sawS, h: sawS });
      } else if (pat === 'saw_mid') {
        const y = Math.max(36, g - sawS - Math.round(115 * scaleY));
        this.items.push({ type: 'saw', ox: 0, y, w: sawS, h: sawS });
      } else if (pat === 'saw_moving') {
        const baseY = Math.max(44, g - sawS - Math.round(95 * scaleY));
        this.items.push({
          type: 'saw', ox: 0, baseY, y: baseY, w: sawS, h: sawS,
          amp: Math.min(48 * scaleY, Math.max(18, (skyH - sawS) * 0.25)),
          phase: Math.random() * Math.PI * 2,
        });
      } else if (pat === 'laser') {
        const h = Math.round(110 * scaleY);
        const y = Math.max(32, g - h - Math.round(45 * scaleY));
        this.items.push({ type: 'laser', ox: 0, y, w: 16, h, warn: 1.0, active: false });
      }
    }

    rightEdge() {
      let maxR = this.x;
      this.items.forEach((o) => {
        maxR = Math.max(maxR, this.x + o.ox + o.w);
      });
      return maxR;
    }

    update(dt, ts) {
      this.x -= spd * ts;
      this.rot += 0.14 * ts;
      this.items.forEach((o) => {
        if (o.type === 'saw' && o.amp) {
          o.phase += 2.6 * dt;
          o.y = o.baseY + Math.sin(o.phase) * o.amp;
        }
        if (o.type === 'laser') {
          if (o.warn > 0) {
            o.warn -= dt;
            o.active = o.warn <= 0;
          }
        }
      });
    }

    draw() {
      this.items.forEach((o) => {
        const x = this.x + o.ox;
        if (o.type === 'laser') {
          ctx.save();
          if (!o.active) {
            const alpha = 0.3 + 0.3 * Math.sin(o.warn * 24);
            ctx.fillStyle = `rgba(255, 40, 80, ${alpha})`;
            ctx.fillRect(x, o.y, o.w, o.h);
          } else {
            const img = obsImgs.laser;
            if (img && img.complete && img.naturalWidth > 0) {
              ctx.save();
              ctx.translate(x + o.w / 2, o.y + o.h / 2);
              ctx.rotate(Math.PI / 2);
              ctx.drawImage(img, -o.h / 2, -o.w * 1.1, o.h, o.w * 2.2);
              ctx.restore();
            } else {
              ctx.shadowBlur = 22;
              ctx.shadowColor = '#ff0044';
              ctx.fillStyle = '#ff3366';
              ctx.fillRect(x, o.y, o.w, o.h);
            }
          }
          ctx.fillStyle = '#55657a';
          ctx.fillRect(x - 4, o.y - 8, o.w + 8, 8);
          ctx.fillRect(x - 4, o.y + o.h, o.w + 8, 8);
          ctx.restore();
          return;
        }

        const img = obsImgs[o.type];
        if (img && img.complete && img.naturalWidth > 0) {
          if (o.type === 'saw') {
            ctx.save();
            ctx.translate(x + o.w / 2, o.y + o.h / 2);
            ctx.rotate(this.rot);
            ctx.drawImage(img, -o.w / 2, -o.h / 2, o.w, o.h);
            ctx.restore();
          } else {
            ctx.drawImage(img, x, o.y, o.w, o.h);
          }
        } else {
          ctx.fillStyle = o.type === 'spikes' ? '#ff3366' : '#ff9900';
          ctx.fillRect(x, o.y, o.w, o.h);
        }
      });
    }

    hitboxes() {
      const boxes = [];
      this.items.forEach((o) => {
        if (o.type === 'laser' && !o.active) return;
        const x = this.x + o.ox;
        if (o.type === 'spikes') {
          // Слегка суженный прощающий хитбокс шипов
          boxes.push({ x: x + o.w * 0.16, y: o.y + o.h * 0.22, w: o.w * 0.68, h: o.h * 0.72 });
        } else {
          const pad = Math.round(o.w * 0.16);
          boxes.push({ x: x + pad, y: o.y + pad, w: o.w - pad * 2, h: o.h - pad * 2 });
        }
      });
      return boxes;
    }
  }

  class Collectible {
    constructor(x, y, kind = 'coin') {
      this.x = x;
      this.y = y;
      this.kind = kind; // 'coin' | 'gem' | 'shield' | 'magnet'
      this.size = Math.round(30 * scaleY);
      this.phase = Math.random() * Math.PI * 2;
    }

    update(dt, ts) {
      this.x -= spd * ts;
      this.phase += 4 * dt;
      this.y += Math.sin(this.phase) * 0.35 * ts;

      if (magnetTimer > 0 && (this.kind === 'coin' || this.kind === 'gem')) {
        const range = 260 + state.upgrades.mag * 55;
        const pull = 0.22 + state.upgrades.mag * 0.05;
        const cx = player.x + player.w / 2 - (this.x + this.size / 2);
        const cy = player.y + player.h / 2 - (this.y + this.size / 2);
        const d = Math.hypot(cx, cy);
        if (d < range && d > 1) {
          const f = pull * (1 - d / range) * ts;
          this.x += cx * f;
          this.y += cy * f;
        }
      }
    }

    draw() {
      ctx.save();
      const cx = this.x + this.size / 2;
      const cy = this.y + this.size / 2;
      if (this.kind === 'shield' || this.kind === 'magnet') {
        const isSh = this.kind === 'shield';
        ctx.shadowBlur = 16;
        ctx.shadowColor = isSh ? '#00ff88' : '#ff44ff';
        ctx.fillStyle = isSh ? 'rgba(0, 230, 118, 0.25)' : 'rgba(255, 68, 255, 0.25)';
        ctx.strokeStyle = isSh ? '#00ff88' : '#ff66ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, this.size * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `${Math.round(this.size * 0.65)}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isSh ? '🛡️' : '🧲', cx, cy + 1);
      } else {
        const img = uiImgs[this.kind];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, this.x, this.y, this.size, this.size);
        } else {
          ctx.fillStyle = this.kind === 'gem' ? '#00ffff' : '#ffd700';
          ctx.beginPath();
          ctx.arc(cx, cy, this.size * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  class Platform {
    constructor(x, y, type = 'basic') {
      this.x = x;
      this.y = y;
      this.w = Math.round(160 * scaleY);
      this.h = Math.round(28 * scaleY);
      this.type = type;
      this.phase = 0;
      this.vx = 0;
    }

    update(dt, ts) {
      let dx = -spd * ts;
      if (this.type === 'moving') {
        const prev = Math.sin(this.phase) * 45;
        this.phase += 2.2 * dt;
        const next = Math.sin(this.phase) * 45;
        dx += next - prev;
      }
      this.vx = dx;
      this.x += dx;
    }

    draw() {
      const img = platImgs[this.type];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, this.x, this.y, this.w, this.h);
      } else {
        ctx.fillStyle = this.type === 'moving' ? '#ff00ff' : '#00ffff';
        ctx.fillRect(this.x, this.y, this.w, this.h);
      }
    }
  }

  function spawnParticles(x, y, col, count = 8) {
    for (let i = 0; i < count; i++) {
      parts.push({
        x, y,
        vx: (Math.random() - 0.5) * 7,
        vy: (Math.random() - 0.5) * 7,
        life: 0.45,
        col,
      });
    }
  }

  function bumpCombo(amount = 1) {
    comboSteps += amount;
    comboTimer = 4.5;
    const next = Math.min(5, 1 + Math.floor(comboSteps / 4));
    combo = next;
    const box = document.getElementById('cBox');
    document.getElementById('cNum').textContent = combo;
    if (combo > 1) box.classList.add('show');
  }

  function resetCombo() {
    combo = 1;
    comboSteps = 0;
    comboTimer = 0;
    document.getElementById('cBox').classList.remove('show');
  }

  function spawnCoinsRow() {
    const g = cvs.height - groundH;
    const minY = Math.max(48, g - Math.round(230 * scaleY));
    const maxY = g - Math.round(58 * scaleY);
    const y = minY + Math.random() * Math.max(20, maxY - minY);
    const x = cvs.width + 60;
    const isGem = Math.random() < 0.06;
    const kind = isGem ? 'gem' : 'coin';
    const pats = ['line', 'arc', 'v'];
    const pat = pats[Math.floor(Math.random() * pats.length)];
    const step = Math.round(36 * scaleY);

    if (pat === 'line') {
      for (let i = 0; i < 4; i++) coinArr.push(new Collectible(x + i * step, y, kind));
    } else if (pat === 'arc') {
      for (let i = 0; i < 5; i++) {
        coinArr.push(new Collectible(x + i * step, y - Math.sin((i / 4) * Math.PI) * 44 * scaleY, kind));
      }
    } else {
      coinArr.push(new Collectible(x, y, kind));
      coinArr.push(new Collectible(x + step, y - 24 * scaleY, kind));
      coinArr.push(new Collectible(x + step * 2, y, kind));
    }

    if (Math.random() < 0.14) {
      const bonusKind = Math.random() < 0.5 ? 'shield' : 'magnet';
      coinArr.push(new Collectible(x + step * 5, y - 24 * scaleY, bonusKind));
    }
  }

  // --- Игровой цикл ---
  function jump() {
    if (!isRunning || isPaused) return;
    const jumpPower = -12.8 * Math.sqrt(scaleY);
    const doublePower = -11.0 * Math.sqrt(scaleY);
    if (player.ground || player.onPlatform) {
      player.vy = jumpPower;
      player.ground = false;
      player.onPlatform = false;
      player.canDouble = true;
      spawnParticles(player.x + player.w / 2, player.y + player.h, '#00ffff', 6);
      playSound('jump');
    } else if (player.canDouble) {
      player.vy = doublePower;
      player.canDouble = false;
      spawnParticles(player.x + player.w / 2, player.y + player.h, '#ff00ff', 7);
      playSound('doublejump');
    }
  }

  function dash() {
    if (!isRunning || isPaused || player.dashCd > 0) return;
    player.dash = true;
    player.dashTimer = 0.45 + state.upgrades.dash * 0.09;
    player.dashCd = Math.max(1.1, 2.2 - state.upgrades.dash * 0.18);
    spawnParticles(player.x, player.y + player.h / 2, '#ff00ff', 10);
    playSound('dash');
  }

  function updateHUD() {
    document.getElementById('sVal').textContent = Math.floor(score);
    document.getElementById('cVal').textContent = runCoins;
    document.getElementById('gVal').textContent = runGems;
    document.getElementById('spdVal').textContent = Math.round((spd / 6.2) * 100);

    const buffsEl = document.getElementById('hudBuffs');
    const pills = [];
    if (shieldTimer > 0) pills.push(`<span class="buff-pill">🛡️ ${shieldTimer.toFixed(1)}с</span>`);
    if (magnetTimer > 0) pills.push(`<span class="buff-pill mag">🧲 ${magnetTimer.toFixed(1)}с</span>`);
    if (player.dashCd <= 0) {
      pills.push('<span class="buff-pill dash">⚡ Готов</span>');
    }
    buffsEl.innerHTML = pills.join('');

    const zBtn = document.getElementById('zBtn');
    if (zBtn) zBtn.classList.toggle('cooldown', player.dashCd > 0);
  }

  function updateGame(dt) {
    const ts = dt * TARGET_FPS;
    const effSpd = spd + (player.dash ? 5 : 0);
    noDamageTimer += dt;

    // Параллакс-фон
    bgScroll += effSpd * 0.18 * ts;
    bgTimer += dt;
    if (bgTimer >= 22) {
      bgFade += dt * 0.45;
      if (bgFade >= 1) {
        bgFade = 0;
        bgCity = bgNextCity;
        bgNextCity = (bgCity + 1 + Math.floor(Math.random() * 6)) % bgImgs.length;
        bgTimer = 0;
      }
    }

    // Дождь
    rainDrops.forEach((d) => {
      d.y += d.speed * ts;
      d.x -= effSpd * 0.3 * ts;
      if (d.y > cvs.height) {
        d.y = -d.len;
        d.x = Math.random() * (cvs.width + 180);
      }
    });

    // Таймеры баффов
    if (player.dash) {
      player.dashTimer -= dt;
      if (player.dashTimer <= 0) player.dash = false;
    }
    if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
    if (player.invTimer > 0) player.invTimer = Math.max(0, player.invTimer - dt);
    if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
    if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) resetCombo();
    }

    // Платформы
    const prevY = player.y;
    player.onPlatform = false;
    for (let i = platforms.length - 1; i >= 0; i--) {
      const pl = platforms[i];
      pl.update(dt, ts);
      if (pl.x + pl.w < -40) {
        platforms.splice(i, 1);
        continue;
      }
      const pBottomPrev = prevY + player.h;
      const pBottomNow = player.y + player.h;
      const overlapX = player.x + player.w * 0.85 > pl.x && player.x + player.w * 0.15 < pl.x + pl.w;
      if (player.vy >= 0 && overlapX && pBottomPrev <= pl.y + 10 && pBottomNow >= pl.y) {
        player.y = pl.y - player.h;
        player.vy = 0;
        player.ground = true;
        player.onPlatform = true;
        player.canDouble = true;
        if (pl.type === 'moving') {
          player.x = Math.max(24, Math.min(cvs.width * 0.4, player.x + pl.vx * 0.35));
        }
      }
    }

    // Физика игрока
    const grav = 0.58 * scaleY;
    player.vy += grav * ts;
    player.y += player.vy * ts;

    if (player.y < 8) {
      player.y = 8;
      if (player.vy < 0) player.vy = 0;
    }

    const floorY = cvs.height - groundH - player.h;
    const wasAir = !player.ground && !player.onPlatform;
    if (player.y >= floorY) {
      player.y = floorY;
      player.vy = 0;
      player.ground = true;
      player.canDouble = true;
      if (wasAir) spawnParticles(player.x + player.w / 2, player.y + player.h, '#00ffff', 6);
    } else if (!player.onPlatform) {
      player.ground = false;
    }

    // Вращение куба в воздухе и мягкий возврат на земле
    if (state.equippedSkin === 'swing_copter') {
      player.rot = Math.max(-0.4, Math.min(0.4, player.vy * 0.035));
    } else if (!player.ground && !player.onPlatform) {
      player.rot += 5.5 * dt;
    } else {
      const targetRot = Math.round(player.rot / (Math.PI / 2)) * (Math.PI / 2);
      player.rot += (targetRot - player.rot) * Math.min(1, 18 * dt);
    }

    // Шлейф
    playerTrail.push({ x: player.x, y: player.y, life: 1 });
    if (playerTrail.length > 7) playerTrail.shift();
    playerTrail.forEach((t) => { t.life -= 4.5 * dt; });
    playerTrail = playerTrail.filter((t) => t.life > 0);

    // Частицы
    for (let i = parts.length - 1; i >= 0; i--) {
      const pt = parts[i];
      pt.x += pt.vx * ts;
      pt.y += pt.vy * ts;
      pt.life -= dt;
      if (pt.life <= 0) parts.splice(i, 1);
    }

    // Спавн платформ
    spawnPlatTimer -= dt;
    if (spawnPlatTimer <= 0 && platforms.length < 3) {
      const g = cvs.height - groundH;
      const minH = Math.max(70, g - Math.round(240 * scaleY));
      const maxH = g - Math.round(120 * scaleY);
      const py = minH + Math.random() * Math.max(20, maxH - minH);
      platforms.push(new Platform(cvs.width + 60, py, Math.random() < 0.35 ? 'moving' : 'basic'));
      spawnPlatTimer = 2.6 + Math.random() * 2.4;
    }

    // Спавн препятствий (с учётом безопасного интервала)
    spawnObsTimer -= dt;
    let maxObsX = 0;
    obs.forEach((o) => { maxObsX = Math.max(maxObsX, o.rightEdge()); });
    const safeGap = Math.max(280, effSpd * 48);
    if (spawnObsTimer <= 0 && obs.length < 5 && (maxObsX === 0 || cvs.width - maxObsX >= safeGap)) {
      obs.push(new Obstacle());
      spawnObsTimer = Math.max(0.85, 1.8 - (spd - 6.2) * 0.08) + Math.random() * 0.6;
    }

    // Спавн монет
    spawnCoinTimer -= dt;
    if (spawnCoinTimer <= 0) {
      spawnCoinsRow();
      spawnCoinTimer = 2.2 + Math.random() * 1.6;
    }

    // Обновление и коллизия препятствий
    const px = player.x + player.w * 0.14;
    const py = player.y + player.h * 0.14;
    const pw = player.w * 0.72;
    const ph = player.h * 0.72;

    for (let i = obs.length - 1; i >= 0; i--) {
      const o = obs[i];
      o.update(dt, ts);
      if (o.rightEdge() < -80) {
        obs.splice(i, 1);
        continue;
      }
      if (!o.passed && o.x + 20 < player.x) {
        o.passed = true;
        score += combo;
        bumpCombo(1);
      }

      if (player.invTimer > 0 || player.dash) continue;
      const boxes = o.hitboxes();
      let hit = false;
      for (let b = 0; b < boxes.length; b++) {
        const hb = boxes[b];
        if (px < hb.x + hb.w && px + pw > hb.x && py < hb.y + hb.h && py + ph > hb.y) {
          hit = true;
          break;
        }
      }
      if (hit) {
        if (shieldTimer > 0) {
          shieldTimer = 0;
          player.invTimer = 1.2;
          noDamageTimer = 0;
          resetCombo();
          playSound('hit');
          spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#00ff88', 14);
          obs.splice(i, 1);
        } else {
          triggerGameOver();
          return;
        }
      }
    }

    // Обновление и сбор монет / бонусов
    const pcx = player.x + player.w / 2;
    const pcy = player.y + player.h / 2;
    for (let i = coinArr.length - 1; i >= 0; i--) {
      const c = coinArr[i];
      c.update(dt, ts);
      if (c.x + c.size < -40) {
        coinArr.splice(i, 1);
        continue;
      }
      const d = Math.hypot(pcx - (c.x + c.size / 2), pcy - (c.y + c.size / 2));
      if (d < player.w * 0.62) {
        if (c.kind === 'shield') {
          shieldTimer = 5 + state.upgrades.sh * 1.5;
          playSound('shield');
          spawnParticles(c.x, c.y, '#00ff88', 10);
        } else if (c.kind === 'magnet') {
          magnetTimer = 8 + state.upgrades.mag * 2.0;
          playSound('magnet');
          spawnParticles(c.x, c.y, '#ff44ff', 10);
        } else if (c.kind === 'gem') {
          runGems += 1;
          bumpCombo(1);
          playSound('gem');
          spawnParticles(c.x, c.y, '#00ffff', 8);
        } else {
          runCoins += 1;
          bumpCombo(1);
          playSound('coin');
          spawnParticles(c.x, c.y, '#ffd700', 7);
        }
        coinArr.splice(i, 1);
      }
    }

    score += dt * (1.2 + combo * 0.35);
    const targetSpeed = Math.min(15.5, 6.2 + score / 160);
    if (spd < targetSpeed) spd = Math.min(targetSpeed, spd + 0.45 * dt);

    checkGameplayAchievements();
    updateHUD();
  }

  function drawBg() {
    ctx.fillStyle = '#050512';
    ctx.fillRect(0, 0, cvs.width, cvs.height);
    if (!bgLoaded) return;

    const drawCity = (ci, alpha) => {
      const layers = bgImgs[ci];
      if (!layers || !layers.length) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; i < layers.length && i < 6; i++) {
        const layer = layers[i];
        if (!layer || !layer.complete || !layer.naturalWidth) continue;
        const parallax = (i + 1) * 0.14;
        const x = -(Math.floor(bgScroll * parallax) % cvs.width);
        ctx.drawImage(layer, x, 0, cvs.width, cvs.height);
        if (x < 0) ctx.drawImage(layer, x + cvs.width, 0, cvs.width, cvs.height);
      }
      ctx.restore();
    };

    drawCity(bgCity, 1 - bgFade);
    if (bgFade > 0) drawCity(bgNextCity, bgFade);
  }

  function drawGame() {
    drawBg();

    // Дождь
    ctx.strokeStyle = 'rgba(110, 210, 255, 0.25)';
    ctx.lineWidth = 1;
    rainDrops.forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - spd * 0.4, d.y + d.len);
      ctx.stroke();
    });

    // Платформы
    platforms.forEach((pl) => pl.draw());

    // Пол
    const gy = cvs.height - groundH;
    const gr = ctx.createLinearGradient(0, gy, 0, cvs.height);
    gr.addColorStop(0, '#0c0c22');
    gr.addColorStop(0.4, '#180a30');
    gr.addColorStop(1, '#090218');
    ctx.fillStyle = gr;
    ctx.fillRect(0, gy, cvs.width, groundH);

    // Сетка пола
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    const stepX = (bgScroll * 3.5) % 50;
    for (let i = -50; i < cvs.width + 50; i += 50) {
      const x = i - stepX;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x - 24, cvs.height);
      ctx.stroke();
    }

    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 14;
    ctx.shadowColor = '#00ffff';
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(cvs.width, gy);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Шлейф
    playerTrail.forEach((t, i) => {
      ctx.save();
      ctx.globalAlpha = (i / playerTrail.length) * (player.dash ? 0.5 : 0.24);
      ctx.fillStyle = player.dash ? '#ff00ff' : shieldTimer > 0 ? '#00ff88' : '#00ffff';
      ctx.fillRect(t.x + 6, t.y + 6, player.w - 12, player.h - 12);
      ctx.restore();
    });

    // Игрок
    if (!(player.invTimer > 0 && Math.floor(player.invTimer * 16) % 2 === 0)) {
      ctx.save();
      ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
      ctx.rotate(player.rot);
      const img = skinImgs[state.equippedSkin];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -player.w / 2, -player.h / 2, player.w, player.h);
      } else {
        ctx.fillStyle = '#00ffff';
        ctx.fillRect(-player.w / 2, -player.h / 2, player.w, player.h);
      }
      ctx.restore();
    }

    if (shieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#00ff88';
      ctx.beginPath();
      ctx.arc(player.x + player.w / 2, player.y + player.h / 2, player.w * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (magnetTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#ff66ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const a = Date.now() / 300;
      ctx.arc(player.x + player.w / 2, player.y + player.h / 2, player.w * 0.75, a, a + Math.PI * 1.2);
      ctx.stroke();
      ctx.restore();
    }

    obs.forEach((o) => o.draw());
    coinArr.forEach((c) => c.draw());
    parts.forEach((pt) => {
      ctx.fillStyle = pt.col;
      ctx.fillRect(pt.x, pt.y, 4, 4);
    });

    if (isPaused && countdown > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      ctx.font = 'bold 96px system-ui, sans-serif';
      ctx.fillStyle = '#00ffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(countdown), cvs.width / 2, cvs.height / 2);
    }
  }

  function loop(ts) {
    if (!isRunning) return;
    if (!lastFrameTime) lastFrameTime = ts;
    let dt = (ts - lastFrameTime) / 1000;
    lastFrameTime = ts;
    if (!isFinite(dt) || dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;

    if (isPaused) {
      if (countdown > 0) {
        countdownAcc += dt;
        if (countdownAcc >= 1) {
          countdownAcc -= 1;
          countdown -= 1;
          if (countdown > 0) {
            playSound('countdown');
          } else {
            isPaused = false;
            P.gameplayStart();
            if (!isMusicMuted) playBGM();
          }
        }
      }
      drawGame();
      rafId = requestAnimationFrame(loop);
      return;
    }

    updateGame(dt);
    if (isRunning) {
      drawGame();
      rafId = requestAnimationFrame(loop);
    }
  }

  // --- Переходы экранов ---
  function startGame() {
    if (isRunning) return;
    unlockAudio();
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('shopScreen').style.display = 'none';
    document.getElementById('gameOverScreen').style.display = 'none';
    document.getElementById('pauseScreen').style.display = 'none';
    document.getElementById('topSoundBox').style.display = 'none';
    document.getElementById('ui').style.display = 'block';

    cvs.style.display = 'block';
    resizeCanvas();

    const touchEl = document.getElementById('touch');
    touchEl.style.display = isTouchDevice() ? 'flex' : 'none';
    const hint = document.getElementById('touchHint');
    if (hint) {
      hint.style.opacity = '1';
      setTimeout(() => { hint.style.opacity = '0'; }, 3500);
    }

    isRunning = true;
    isPaused = false;
    countdown = 0;
    usedContinue = false;
    obs = [];
    coinArr = [];
    parts = [];
    platforms = [];
    playerTrail = [];
    score = 0;
    runCoins = 0;
    runGems = 0;
    spd = 6.2;
    noDamageTimer = 0;
    shieldTimer = 0;
    magnetTimer = 0;
    resetCombo();

    player.vy = 0;
    player.rot = 0;
    player.ground = true;
    player.onPlatform = false;
    player.canDouble = true;
    player.dash = false;
    player.dashTimer = 0;
    player.dashCd = 0;
    player.invTimer = 0;
    player.y = cvs.height - groundH - player.h;

    spawnObsTimer = 0.8;
    spawnCoinTimer = 1.4;
    spawnPlatTimer = 2.0;
    lastFrameTime = 0;

    updateHUD();
    stopBGM();
    if (!isMusicMuted) playBGM();
    P.gameplayStart();
    rafId = requestAnimationFrame(loop);
  }

  function pauseGame(silent = false) {
    if (!isRunning || isPaused) return;
    isPaused = true;
    countdown = 0;
    stopBGM();
    P.gameplayStop();
    if (!silent) {
      document.getElementById('pauseScreen').style.display = 'flex';
      syncSoundControls();
    }
  }

  function resumeGame() {
    if (!isRunning || !isPaused) return;
    document.getElementById('pauseScreen').style.display = 'none';
    countdown = 3;
    countdownAcc = 0;
    playSound('countdown');
  }

  function triggerGameOver() {
    isRunning = false;
    isPaused = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    P.gameplayStop();
    stopBGM();
    playSound('hit');
    if (navigator.vibrate) {
      try { navigator.vibrate([80, 40, 80]); } catch (e) {}
    }

    document.getElementById('touch').style.display = 'none';
    document.getElementById('ui').style.display = 'none';

    const coinMult = 1 + state.upgrades.coin * 0.2;
    const earnedCoins = Math.floor(runCoins * coinMult);
    const finalScore = Math.floor(score);
    const isNewRecord = finalScore > state.highScore;

    state.coins += earnedCoins;
    state.gems += runGems;
    if (isNewRecord) state.highScore = finalScore;

    state.leaderboard.push({ score: finalScore, date: new Date().toLocaleDateString('ru-RU') });
    state.leaderboard.sort((a, b) => b.score - a.score);
    state.leaderboard = state.leaderboard.slice(0, 5);

    updateCurrencyUI();
    persistSave();
    P.setLeaderboardScore(finalScore);

    document.getElementById('finalScore').textContent = finalScore;
    document.getElementById('finalCoins').textContent = `${earnedCoins} (×${coinMult.toFixed(1)})`;
    document.getElementById('finalGems').textContent = runGems;
    document.getElementById('newRecordBadge').style.display = isNewRecord ? 'block' : 'none';
    document.getElementById('continueAdBtn').style.display = usedContinue ? 'none' : 'inline-flex';
    document.getElementById('leaderboardList').innerHTML = state.leaderboard
      .map((e, i) => `<div class="leaderboard-entry"><span>${i + 1}. ${e.date}</span><span>${e.score}</span></div>`)
      .join('');

    document.getElementById('gameOverScreen').style.display = 'flex';
  }

  function continueAfterAd() {
    document.getElementById('gameOverScreen').style.display = 'none';
    document.getElementById('ui').style.display = 'block';
    document.getElementById('touch').style.display = isTouchDevice() ? 'flex' : 'none';

    isRunning = true;
    isPaused = true;
    countdown = 3;
    countdownAcc = 0;

    // Убираем опасные препятствия рядом с игроком и даём неуязвимость
    obs = obs.filter((o) => o.rightEdge() < player.x - 100 || o.x > player.x + 420);
    player.y = cvs.height - groundH - player.h;
    player.vy = 0;
    player.ground = true;
    player.invTimer = 2.0;
    shieldTimer = 4 + state.upgrades.sh * 1.5;
    lastFrameTime = 0;

    updateHUD();
    playSound('countdown');
    rafId = requestAnimationFrame(loop);
  }

  function restartGame() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    isRunning = false;
    isPaused = false;
    P.gameplayStop();
    startGame();
  }

  async function goToMenu(withInterstitial = false) {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    isRunning = false;
    isPaused = false;
    P.gameplayStop();
    stopBGM();

    if (withInterstitial) {
      await P.showInterstitial();
    }

    document.getElementById('gameOverScreen').style.display = 'none';
    document.getElementById('pauseScreen').style.display = 'none';
    document.getElementById('ui').style.display = 'none';
    document.getElementById('touch').style.display = 'none';
    cvs.style.display = 'none';
    document.getElementById('startScreen').style.display = 'flex';
    document.getElementById('topSoundBox').style.display = 'flex';
    updateCurrencyUI();
    if (!isMusicMuted) playMenuBGM();
  }

  // --- Магазин и Достижения ---
  function openShop(initialTab = 'pat') {
    shopTab = initialTab;
    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === shopTab);
    });
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('topSoundBox').style.display = 'none';
    document.getElementById('shopScreen').style.display = 'flex';
    updateCurrencyUI();
    renderShop();
  }

  function closeShop() {
    document.getElementById('shopScreen').style.display = 'none';
    document.getElementById('startScreen').style.display = 'flex';
    document.getElementById('topSoundBox').style.display = 'flex';
    updateCurrencyUI();
  }

  function buySkin(skin) {
    if (state.coins < skin.c || state.gems < skin.g) {
      showToast('Недостаточно монет или гемов!');
      return;
    }
    state.coins -= skin.c;
    state.gems -= skin.g;
    if (!state.ownedSkins.includes(skin.id)) state.ownedSkins.push(skin.id);
    state.equippedSkin = skin.id;
    playSound('buy');
    unlockAchievement('first_skin');
    updateCurrencyUI();
    persistSave();
    renderShop();
  }

  function equipSkin(id) {
    state.equippedSkin = id;
    playSound('click');
    persistSave();
    renderShop();
  }

  function buyUpgrade(key, cost, currencyType) {
    const lv = state.upgrades[key] || 0;
    if (lv >= 5) return;
    if (currencyType === 'c') {
      if (state.coins < cost) { showToast('Недостаточно монет!'); return; }
      state.coins -= cost;
    } else {
      if (state.gems < cost) { showToast('Недостаточно гемов!'); return; }
      state.gems -= cost;
    }
    state.upgrades[key] = lv + 1;
    playSound('buy');
    if (state.upgrades[key] >= 5) unlockAchievement('max_upg');
    updateCurrencyUI();
    persistSave();
    renderShop();
  }

  function renderShop() {
    const grid = document.getElementById('grid');
    grid.innerHTML = '';

    if (shopTab === 'pat') {
      SKINS.forEach((s) => {
        const owned = state.ownedSkins.includes(s.id) || (s.c === 0 && s.g === 0);
        const equipped = state.equippedSkin === s.id;
        const card = document.createElement('div');
        card.className = 'card' + (owned ? ' owned' : '') + (equipped ? ' selected' : '');

        const prices = [];
        if (s.c > 0) prices.push(`<span class="price g"><img src="assets/ui/icon_coin.webp" alt=""> ${s.c}</span>`);
        if (s.g > 0) prices.push(`<span class="price gm"><img src="assets/ui/icon_gem.webp" alt=""> ${s.g}</span>`);

        card.innerHTML = `
          <div class="card-visual"><img src="assets/skins/${s.id}.webp" alt="${s.name}"></div>
          <div class="card-name">${s.name}</div>
          ${owned ? '' : `<div class="card-price">${prices.join('')}</div>`}
        `;

        const btn = document.createElement('button');
        btn.className = 'cbtn ' + (owned ? (equipped ? 'eqd' : 'eq') : 'buy');
        btn.textContent = owned ? (equipped ? 'Надето' : 'Надеть') : 'Купить';
        if (equipped) {
          btn.disabled = true;
        } else {
          btn.addEventListener('click', () => (owned ? equipSkin(s.id) : buySkin(s)));
        }
        card.appendChild(btn);
        grid.appendChild(card);
      });
    } else if (shopTab === 'upg') {
      UPGRADES_DEF.forEach((u) => {
        const lv = state.upgrades[u.k] || 0;
        const cost = u.c * (lv + 1);
        const card = document.createElement('div');
        card.className = 'card' + (lv >= 5 ? ' owned' : '');

        let pips = '';
        for (let i = 0; i < 5; i++) {
          pips += `<span style="display:inline-block;width:12px;height:12px;margin:0 3px;border-radius:3px;background:${i < lv ? '#00ffff' : '#263248'}"></span>`;
        }
        const icon = u.t === 'c' ? 'assets/ui/icon_coin.webp' : 'assets/ui/icon_gem.webp';
        card.innerHTML = `
          <div class="card-name">${u.n} (${lv}/5)</div>
          <div class="card-desc">${u.d}</div>
          <div style="margin:6px 0">${pips}</div>
          ${lv >= 5 ? '' : `<div class="card-price"><span class="price ${u.t === 'c' ? 'g' : 'gm'}"><img src="${icon}" alt=""> ${cost}</span></div>`}
        `;

        const btn = document.createElement('button');
        btn.className = 'cbtn ' + (lv >= 5 ? 'eqd' : 'buy');
        btn.textContent = lv >= 5 ? 'Максимум' : 'Улучшить';
        if (lv >= 5) {
          btn.disabled = true;
        } else {
          btn.addEventListener('click', () => buyUpgrade(u.k, cost, u.t));
        }
        card.appendChild(btn);
        grid.appendChild(card);
      });
    } else {
      ACHIEVEMENTS_DEF.forEach((a) => {
        const unlocked = state.achievements.includes(a.id);
        const card = document.createElement('div');
        card.className = 'card' + (unlocked ? ' owned' : '');
        card.innerHTML = `
          <div class="card-name">${unlocked ? '🏆' : '🔒'} ${a.title}</div>
          <div class="card-desc">${a.desc}</div>
          <div class="card-price"><span class="price g"><img src="assets/ui/icon_coin.webp" alt=""> +${a.rewardCoins}</span></div>
        `;
        const badge = document.createElement('button');
        badge.className = 'cbtn ' + (unlocked ? 'eq' : 'eqd');
        badge.disabled = true;
        badge.textContent = unlocked ? 'Получено' : 'В процессе';
        card.appendChild(badge);
        grid.appendChild(card);
      });
    }
  }

  // --- Награда за рекламу ---
  async function handleRewarded(kind) {
    let shouldContinue = false;
    const ok = await P.showRewarded(() => {
      if (kind === 'coins') {
        state.coins += 100;
        showToast('+100 монет получено!');
      } else if (kind === 'gems') {
        state.gems += 5;
        showToast('+5 гемов получено!');
      } else if (kind === 'skin') {
        const locked = SKINS.filter((s) => (s.c > 0 || s.g > 0) && !state.ownedSkins.includes(s.id));
        if (locked.length > 0) {
          const picked = locked[Math.floor(Math.random() * locked.length)];
          state.ownedSkins.push(picked.id);
          state.equippedSkin = picked.id;
          showToast(`Новый скин: ${picked.name}!`);
        } else {
          state.gems += 10;
          showToast('Все скины открыты! +10 гемов');
        }
      } else if (kind === 'continue') {
        usedContinue = true;
        shouldContinue = true;
      }
      playSound('buy');
      updateCurrencyUI();
      persistSave();
    });

    if (ok && shouldContinue) {
      continueAfterAd();
      return;
    }

    if (!ok && kind !== 'continue') {
      showToast('Реклама сейчас недоступна');
    } else if (!ok && kind === 'continue') {
      showToast('Реклама не загрузилась');
    }
  }

  // --- Звуковой UI ---
  function syncSoundControls() {
    const sVal = Math.round(sfxVol * 100);
    const mVal = Math.round(musicVol * 100);
    ['sfxSlider', 'sfxSliderPause'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = sVal;
    });
    ['musicSlider', 'musicSliderPause'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = mVal;
    });
    document.getElementById('sfxPauseVal').textContent = `${sVal}%`;
    document.getElementById('musicPauseVal').textContent = `${mVal}%`;

    ['sfxMuteBtn', 'sfxMutePause'].forEach((id) => {
      const b = document.getElementById(id);
      if (b) { b.textContent = isSfxMuted ? '🔇' : '🔊'; b.style.opacity = isSfxMuted ? '0.5' : '1'; }
    });
    ['musicMuteBtn', 'musicMutePause'].forEach((id) => {
      const b = document.getElementById(id);
      if (b) { b.textContent = isMusicMuted ? '🔕' : '🎵'; b.style.opacity = isMusicMuted ? '0.5' : '1'; }
    });
  }

  function bindEvents() {
    document.getElementById('playBtn').addEventListener('click', () => { playSound('click'); startGame(); });
    document.getElementById('shopBtn').addEventListener('click', () => { playSound('click'); openShop('pat'); });
    document.getElementById('achBtn').addEventListener('click', () => { playSound('click'); openShop('ach'); });
    document.getElementById('shopCloseTopBtn').addEventListener('click', () => { playSound('click'); closeShop(); });

    document.querySelectorAll('.tab').forEach((t) => {
      t.addEventListener('click', () => {
        playSound('click');
        shopTab = t.dataset.tab;
        document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
        renderShop();
      });
    });

    document.getElementById('adCoinsBtn').addEventListener('click', () => { playSound('click'); handleRewarded('coins'); });
    document.getElementById('adGemsBtn').addEventListener('click', () => { playSound('click'); handleRewarded('gems'); });
    document.getElementById('adSkinBtn').addEventListener('click', () => { playSound('click'); handleRewarded('skin'); });
    document.getElementById('continueAdBtn').addEventListener('click', () => { playSound('click'); handleRewarded('continue'); });

    document.getElementById('pauseBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      playSound('click');
      if (isPaused) resumeGame(); else pauseGame(false);
    });
    document.getElementById('resumeBtn').addEventListener('click', () => { playSound('click'); resumeGame(); });
    document.getElementById('pauseRestartBtn').addEventListener('click', () => { playSound('click'); restartGame(); });
    document.getElementById('pauseMenuBtn').addEventListener('click', () => { playSound('click'); goToMenu(false); });
    document.getElementById('goRestartBtn').addEventListener('click', () => { playSound('click'); restartGame(); });
    document.getElementById('goMenuBtn').addEventListener('click', () => { playSound('click'); goToMenu(true); });

    document.getElementById('btnShowLeaderboard').addEventListener('click', () => {
      playSound('click');
      const list = document.getElementById('modalLeaderboardList');
      list.innerHTML = state.leaderboard.length
        ? state.leaderboard.map((e, i) => `<div class="leaderboard-entry"><span>${i + 1}. ${e.date}</span><span>${e.score}</span></div>`).join('')
        : '<div style="color:#8899bb;padding:12px">Пока нет рекордов</div>';
      document.getElementById('leaderboardModal').style.display = 'flex';
    });
    document.getElementById('closeLbModalBtn').addEventListener('click', () => {
      playSound('click');
      document.getElementById('leaderboardModal').style.display = 'none';
    });

    // Звук
    const onSfxInput = (val) => {
      sfxVol = Number(val) / 100;
      if (sfxVol > 0 && isSfxMuted) isSfxMuted = false;
      syncSoundControls();
    };
    const onMusicInput = (val) => {
      musicVol = Number(val) / 100;
      if (musicVol > 0 && isMusicMuted) isMusicMuted = false;
      if (bgmGain) bgmGain.gain.value = isMusicMuted ? 0 : musicVol;
      syncSoundControls();
    };
    ['sfxSlider', 'sfxSliderPause'].forEach((id) => {
      document.getElementById(id).addEventListener('input', (e) => onSfxInput(e.target.value));
    });
    ['musicSlider', 'musicSliderPause'].forEach((id) => {
      document.getElementById(id).addEventListener('input', (e) => onMusicInput(e.target.value));
    });

    const toggleSfx = () => { isSfxMuted = !isSfxMuted; syncSoundControls(); playSound('click'); };
    const toggleMusic = () => {
      isMusicMuted = !isMusicMuted;
      if (bgmGain) bgmGain.gain.value = isMusicMuted ? 0 : musicVol;
      if (isMusicMuted) stopBGM();
      else if (isRunning && !isPaused) playBGM();
      else if (!isRunning) playMenuBGM();
      syncSoundControls();
      playSound('click');
    };
    ['sfxMuteBtn', 'sfxMutePause'].forEach((id) => document.getElementById(id).addEventListener('click', toggleSfx));
    ['musicMuteBtn', 'musicMutePause'].forEach((id) => document.getElementById(id).addEventListener('click', toggleMusic));

    // Клавиатура
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (isRunning && !isPaused) { e.preventDefault(); jump(); }
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (isRunning && !isPaused) dash();
      } else if (e.code === 'KeyR' && isRunning) {
        restartGame();
      } else if ((e.code === 'Escape' || e.code === 'KeyP') && isRunning) {
        if (isPaused) resumeGame(); else pauseGame(false);
      }
    });

    // Тач и мышь по канвасу для прыжка
    const zBtn = document.getElementById('zBtn');
    zBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dash();
    });

    cvs.addEventListener('pointerdown', (e) => {
      if (!isRunning || isPaused) return;
      e.preventDefault();
      jump();
    });

    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerdown', unlockAudio, { once: true });

    // Автопауза от платформы (сворачивание вкладки, потеря фокуса, реклама)
    P.onPause((reason) => {
      stopBGM();
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
      if (isRunning && (!isPaused || (countdown > 0 && reason !== 'ad'))) {
        isPaused = false;
        pauseGame(reason === 'ad');
      }
    });

    P.onResume(() => {
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      if (!isRunning && !isMusicMuted && !P.isAdShowing) {
        playMenuBGM();
      }
    });
  }

  // --- Инициализация ---
  async function boot() {
    resizeCanvas();
    loadAssets();
    initAudio();
    bindEvents();
    syncSoundControls();

    await P.init();
    const loaded = await P.load();
    if (loaded) {
      if (typeof loaded.coins === 'number') state.coins = loaded.coins;
      if (typeof loaded.gems === 'number') state.gems = loaded.gems;
      if (typeof loaded.highScore === 'number') state.highScore = loaded.highScore;
      if (loaded.equippedSkin && SKINS.some((s) => s.id === loaded.equippedSkin)) {
        state.equippedSkin = loaded.equippedSkin;
      }
      if (Array.isArray(loaded.ownedSkins)) {
        loaded.ownedSkins.forEach((id) => {
          if (!state.ownedSkins.includes(id)) state.ownedSkins.push(id);
        });
      }
      if (loaded.upgrades) {
        Object.keys(state.upgrades).forEach((k) => {
          if (typeof loaded.upgrades[k] === 'number') state.upgrades[k] = loaded.upgrades[k];
        });
      }
      if (Array.isArray(loaded.achievements)) state.achievements = loaded.achievements;
      if (Array.isArray(loaded.leaderboard)) state.leaderboard = loaded.leaderboard;
    }

    updateCurrencyUI();
    P.loadingReady();
  }

  window.addEventListener('DOMContentLoaded', boot);
})();
