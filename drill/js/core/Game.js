/*
 * БУР В НЕДРА: КОСМИЧЕСКИЙ МАЙНЕР - Главный класс игры
 */

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.layers = [];
        this.particles = [];
        this.visibleLayers = [];
        this.camera = { y: 0 };
        this.currentLayer = 0;

        this.layersVisible = true;
        this.isRunning = false;
        this.isPaused = false;
        this.isManualPaused = false;
        this.isSystemPaused = false;
        this.lastTime = 0;
        this.firstFrame = true;
        this.prestigeNotificationShown = false;

        this.shakeAmp = 0;
        this.shakeTime = 0;

        this.applyViewportScale();

        this.renderer = new Renderer(this);
        this.input = new Input(this);
        this.economy = new Economy();
        this.upgrades = new Upgrades(this);

        this.autoDrill = new AutoDrill(this);
        this.prestige = new Prestige(this);
        this.offlineProgress = new OfflineProgress(this);
        this.dailyRewards = new DailyRewards(this);
        this.skins = new Skins(this);
        this.bossSystem = new BossSystem(this);
        this.achievements = new Achievements(this);
        this.audio = new AudioSystem(this);
        this.saveManager = new SaveManager(this);

        this.drill = new Drill(this);
        this.floatingText = new FloatingTextManager(this);

        window.game = this;
        this.init();
    }

    applyViewportScale() {
        const dpr = window.devicePixelRatio || 1;
        const viewportWidth = Math.max(1, window.innerWidth);
        const viewportHeight = Math.max(1, window.innerHeight);

        this.canvas.width = Math.floor(viewportWidth * dpr);
        this.canvas.height = Math.floor(viewportHeight * dpr);
        this.canvas.style.width = viewportWidth + 'px';
        this.canvas.style.height = viewportHeight + 'px';

        const isPortrait = viewportHeight > viewportWidth;
        this.baseWidth = isPortrait ? 560 : Math.max(1280, Math.round((viewportWidth / viewportHeight) * 860));
        this.scale = this.baseWidth / viewportWidth;

        this.width = this.baseWidth;
        this.height = viewportHeight * this.scale;

        this.renderScale = dpr / this.scale;
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(this.renderScale, this.renderScale);
    }

    async init() {
        this.setupEventListeners();
        this.generateInitialLayers();

        await this.saveManager.load();
        this.regenerateLayersAfterLoad();

        this.prestige.applyBonuses();
        this.upgrades.applyAll();

        setTimeout(() => {
            this.achievements.checkAchievements();
        }, 120);

        this.checkOfflineAndDaily();
        this.start();

        // Оповещаем Яндекс о готовности игры после первой отрисовки
        setTimeout(() => {
            if (window.yandexSDK) {
                window.yandexSDK.gameReady();
                window.yandexSDK.gameplayStart();
            }
        }, 200);

        // Встроенный режим сцен для скриншотов и промо-видео (?shot=...)
        const params = new URLSearchParams(window.location.search);
        if (params.has('shot')) {
            this.runPromoMode(params.get('shot'));
        }
    }

    checkOfflineAndDaily() {
        setTimeout(() => {
            this.dailyRewards.checkOnStart();
            setTimeout(() => {
                this.offlineProgress.checkOnStart();
            }, 400);
        }, 350);

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.offlineProgress.saveExitTime();
                this.systemPause();
            } else {
                this.systemResume();
                setTimeout(() => {
                    this.offlineProgress.checkOnStart();
                }, 400);
            }
        });

        window.addEventListener('pagehide', () => {
            this.offlineProgress.saveExitTime();
            this.systemPause();
        });

        document.addEventListener('freeze', () => {
            this.offlineProgress.saveExitTime();
            this.systemPause();
        });

        document.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            return false;
        }, true);

        document.addEventListener('touchmove', (e) => {
            const modal = document.querySelector('.modal:not(.hidden)');
            if (modal && (e.target.closest('.modal') || e.target.closest('.modal-content'))) {
                return;
            }
            if (e.target.closest('#game-container')) {
                e.preventDefault();
            }
        }, { passive: false });
    }

    systemPause() {
        this.isSystemPaused = true;
        this._updatePauseState();
        if (this.audio) this.audio.pauseForAd();
    }

    systemResume() {
        this.isSystemPaused = false;
        this._updatePauseState();
        if (this.audio && !this.isPaused) this.audio.resumeAfterAd();
    }

    pause() {
        this.isManualPaused = true;
        this._updatePauseState();
        document.getElementById('pause-screen').classList.add('active');
        const btnPause = document.getElementById('btn-pause');
        if (btnPause) btnPause.textContent = '▶️';
        if (this.audio) this.audio.pauseMusic();
        if (window.yandexSDK) window.yandexSDK.gameplayStop();
    }

    resume() {
        this.isManualPaused = false;
        this._updatePauseState();
        document.getElementById('pause-screen').classList.remove('active');
        const btnPause = document.getElementById('btn-pause');
        if (btnPause) btnPause.textContent = '⏸️';
        if (this.audio && !this.isPaused) this.audio.resume();
        if (window.yandexSDK && !this.isPaused) window.yandexSDK.gameplayStart();
    }

    _updatePauseState() {
        this.isPaused = this.isManualPaused || this.isSystemPaused;
        if (!this.isPaused) {
            this.isRunning = true;
            this.lastTime = performance.now();
        }
    }

    togglePause() {
        if (this.isManualPaused) this.resume();
        else this.pause();
    }

    triggerShake(amp = 5, duration = 0.1) {
        this.shakeAmp = Math.max(this.shakeAmp, amp);
        this.shakeTime = Math.max(this.shakeTime, duration);
    }

    regenerateLayersAfterLoad() {
        if (this.drill.y > 400) {
            this.layers = [];
            const startLayerIdx = Math.max(0, Math.floor((this.drill.y - 200) / 80));
            this.currentLayer = startLayerIdx;
            for (let i = 0; i < 14; i++) {
                this.addLayer(startLayerIdx + i);
            }
            this.updateVisibleLayers();
            this.camera.y = this.drill.y - this.height * (this.height > this.width ? 0.34 : 0.28);
        }
    }

    setupEventListeners() {
        const activateAudio = () => {
            if (this.audio) this.audio.resume();
        };

        const events = ['click', 'touchstart', 'touchend', 'mousedown', 'keydown'];
        const activateOnce = () => {
            activateAudio();
            events.forEach((evt) => document.removeEventListener(evt, activateOnce, true));
        };
        events.forEach((evt) => document.addEventListener(evt, activateOnce, true));

        document.getElementById('btn-upgrades').addEventListener('click', () => {
            if (this.audio) this.audio.playButtonClick();
            this.openModal('modal-upgrades');
            this.upgrades.renderUI();
        });

        const btnSkins = document.getElementById('btn-skins');
        if (btnSkins) {
            btnSkins.addEventListener('click', () => {
                if (this.audio) this.audio.playButtonClick();
                this.skins.showShop();
            });
        }

        const btnDaily = document.getElementById('btn-daily');
        if (btnDaily) {
            btnDaily.addEventListener('click', () => {
                if (this.audio) this.audio.playButtonClick();
                this.dailyRewards.showModal();
            });
        }

        document.getElementById('btn-achievements').addEventListener('click', () => {
            if (this.audio) this.audio.playButtonClick();
            this.openModal('modal-achievements');
            this.renderAchievementsList();
        });

        document.getElementById('btn-settings').addEventListener('click', () => {
            if (this.audio) this.audio.playButtonClick();
            this.showSettingsMenu();
        });

        document.getElementById('btn-pause').addEventListener('click', () => {
            if (this.audio) this.audio.playButtonClick();
            this.togglePause();
        });

        document.getElementById('pause-screen').addEventListener('click', () => {
            if (this.audio) this.audio.playButtonClick();
            this.resume();
        });

        const btnAd = document.getElementById('btn-ad');
        if (btnAd) {
            btnAd.addEventListener('click', () => {
                if (this.audio) this.audio.playButtonClick();
                this.showAdRewardsMenu();
            });
        }

        document.querySelectorAll('.close-modal').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                if (this.audio) this.audio.playMenuClose();
                e.target.closest('.modal').classList.add('hidden');
            });
        });

        window.addEventListener('resize', () => this.handleResize());
        window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 250));
        this.setupButtonHoverSounds();
    }

    setupButtonHoverSounds() {
        document.addEventListener('mouseover', (e) => {
            if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
                const now = Date.now();
                if (!this._lastHoverSound || now - this._lastHoverSound > 120) {
                    this._lastHoverSound = now;
                    if (this.audio) this.audio.playButtonHover();
                }
            }
        });
    }

    handleResize() {
        this.applyViewportScale();
        if (this.drill) this.drill.onResize();
        for (let layer of this.layers) {
            layer.onResize();
        }
        this.camera.y = this.drill.y - this.height * (this.height > this.width ? 0.34 : 0.28);
    }

    generateInitialLayers() {
        for (let i = 0; i < 14; i++) {
            this.addLayer(i);
        }
        this.updateVisibleLayers();
        this.camera.y = this.drill.y - this.height * (this.height > this.width ? 0.34 : 0.28);
        this.drill.targetY = this.drill.y;
    }

    addLayer(index) {
        let previousLayerY = null;
        if (this.layers.length > 0) {
            previousLayerY = this.layers[this.layers.length - 1].y;
        }
        const layer = new Layer(this, index, previousLayerY);
        this.layers.push(layer);
        return layer;
    }

    start() {
        this.isRunning = true;
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }

    loop(timestamp) {
        if (!this.isRunning) return;

        try {
            if (this.isPaused) {
                this.render();
                requestAnimationFrame((t) => this.loop(t));
                return;
            }

            const deltaTime = Math.min(0.05, Math.max(0, (timestamp - this.lastTime) / 1000));
            this.lastTime = timestamp;

            this.update(deltaTime);
            this.render();
        } catch (e) {
            console.error('Ошибка в игровом цикле:', e);
        }

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        if (this.shakeTime > 0) {
            this.shakeTime = Math.max(0, this.shakeTime - dt);
            if (this.shakeTime === 0) this.shakeAmp = 0;
        }

        this.updateVisibleLayers();
        this.input.update();
        this.input.updateClickEffects(dt);
        this.bossSystem.update(dt);

        if (!this.bossSystem.active) {
            this.drill.update(dt);
            this.autoDrill.update(dt);
        }

        for (let layer of this.layers) {
            if (!layer.isDestroyed || layer.destroyParticles.length > 0 || layer.hitFlash > 0) {
                layer.update(dt);
            }
        }

        this.particles = this.particles.filter((p) => {
            p.update(dt);
            return p.life > 0;
        });

        this.floatingText.update(dt);
        this.generateNewLayersIfNeeded();
        this.cleanupOldLayers();
        this.saveManager.update(dt);
        this.updateUI();
        this.checkPrestigeAvailability();

        if (window.yandexSDK) {
            window.yandexSDK.update(dt);
        }
        this.achievements.update(dt);
    }

    checkPrestigeAvailability() {
        if (this.drill.depth >= 1000 && !this.prestigeNotificationShown) {
            this.prestigeNotificationShown = true;
            this.showPrestigeAvailableNotification();
        }
    }

    showPrestigeAvailableNotification() {
        const oldModal = document.getElementById('modal-prestige-available');
        if (oldModal) oldModal.remove();

        const modal = document.createElement('div');
        modal.id = 'modal-prestige-available';
        modal.className = 'modal';
        modal.style.zIndex = '3000';

        const tokens = this.prestige.calculateTokens();
        modal.innerHTML = `
            <div class="modal-content prestige-available-modal">
                <div class="prestige-icon">🎉</div>
                <h2>Достигнуто 1000м!</h2>
                <p>Вам доступен <strong>Престиж</strong>!</p>
                <div class="prestige-bonuses">
                    <div class="prestige-bonus-item"><span>💎</span><span>Получение <strong>${tokens}</strong> токенов</span></div>
                </div>
                <div class="prestige-available-buttons">
                    <button class="btn-prestige-now" id="prestige-do-now">Выполнить сейчас</button>
                    <button class="btn-prestige-later" id="prestige-later">Потом</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        modal.querySelector('#prestige-do-now').addEventListener('click', () => {
            this.audio.playButtonClick();
            modal.remove();
            this.showPrestigeModal();
        });
        modal.querySelector('#prestige-later').addEventListener('click', () => {
            this.audio.playMenuClose();
            modal.remove();
        });
    }

    updateVisibleLayers() {
        this.visibleLayers = this.layers.filter((layer) => {
            if (layer.isDestroyed) return false;
            const screenY = layer.y - this.camera.y;
            return screenY > -260 && screenY < this.height + 260;
        });
    }

    generateNewLayersIfNeeded() {
        if (this.layers.length > 0) {
            const bottomLayer = this.layers[this.layers.length - 1];
            if (bottomLayer.y - this.camera.y < this.height + 500) {
                for (let i = 0; i < 4; i++) {
                    this.addLayer(bottomLayer.index + 1 + i);
                }
            }
        } else {
            for (let i = 0; i < 14; i++) {
                this.addLayer(this.currentLayer + i);
            }
        }
    }

    cleanupOldLayers() {
        for (let i = this.layers.length - 1; i >= 0; i--) {
            const layer = this.layers[i];
            if (layer.y + layer.height < this.camera.y - 600) {
                if (layer.isDestroyed && layer.destroyParticles.length === 0) {
                    this.layers.splice(i, 1);
                }
            }
        }
    }

    renderBackground(ctx) {
        const w = this.width;
        const h = this.height;
        const time = Date.now() / 1000;
        const camY = this.camera.y;
        const depthM = Math.max(0, this.drill.depth);

        // Глубинный градиент от космоса к раскалённым недрам
        const depthBlend = Math.min(1, depthM / 400);
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, depthBlend < 0.5 ? '#070b18' : '#130b1c');
        sky.addColorStop(0.55, depthBlend < 0.5 ? '#0f1b33' : '#1f1018');
        sky.addColorStop(1, depthBlend < 0.5 ? '#162038' : '#260e12');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Небо с туманностями, планетой и звёздами в верхней части / космосе
        const spaceFade = Math.max(0.18, 1 - depthM / 250);
        ctx.save();
        ctx.globalAlpha = spaceFade;

        // Туманности
        const neb1 = ctx.createRadialGradient(w * 0.22, h * 0.22, 0, w * 0.22, h * 0.22, w * 0.42);
        neb1.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
        neb1.addColorStop(1, 'transparent');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, w, h);

        const neb2 = ctx.createRadialGradient(w * 0.82, h * 0.3, 0, w * 0.82, h * 0.3, w * 0.36);
        neb2.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
        neb2.addColorStop(1, 'transparent');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, w, h);

        // Мерцающие звёзды с параллаксом
        for (let i = 0; i < 65; i++) {
            const sx = ((i * 173.3) % 1000) / 1000 * w;
            const sy = ((((i * 97.7) % 1000) / 1000 * h) - (camY * 0.08) % h + h) % h;
            const size = (i % 3) * 0.7 + 0.8;
            const tw = 0.55 + 0.45 * Math.sin(time * 2.2 + i);
            ctx.fillStyle = `rgba(255, 255, 255, ${tw * 0.85})`;
            ctx.beginPath();
            ctx.arc(sx, sy, size, 0, Math.PI * 2);
            ctx.fill();
        }

        // Далёкая планета с кольцом (справа сверху)
        const px = w * 0.83;
        const py = Math.max(-120, h * 0.22 - camY * 0.15);
        const pr = Math.min(54, w * 0.08);
        const pGrad = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, 4, px, py, pr);
        pGrad.addColorStop(0, '#a78bfa');
        pGrad.addColorStop(0.6, '#4f46e5');
        pGrad.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(196, 181, 253, 0.45)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(px, py, pr * 1.65, pr * 0.36, -0.25, 0, Math.PI * 2);
        ctx.stroke();

        // Луна слева сверху
        const lx = w * 0.14;
        const ly = Math.max(-120, h * 0.28 - camY * 0.12);
        const lr = Math.min(34, w * 0.055);
        const lGrad = ctx.createRadialGradient(lx - lr * 0.3, ly - lr * 0.3, 2, lx, ly, lr);
        lGrad.addColorStop(0, '#f472b6');
        lGrad.addColorStop(1, '#4c1d95');
        ctx.fillStyle = lGrad;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Боковые стены шахты и поверхность планеты (y = 304)
        const surfaceScreenY = 304 - camY;
        const shaftW = Math.max(280, Math.min(620, w * 0.66));
        const leftEdge = (w - shaftW) / 2;
        const rightEdge = leftEdge + shaftW;

        if (surfaceScreenY < h) {
            const wallTop = Math.max(0, surfaceScreenY);

            // Горизонт поверхности планеты с кратерами
            if (surfaceScreenY > -20) {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(0, surfaceScreenY - 6, leftEdge, 8);
                ctx.fillRect(rightEdge, surfaceScreenY - 6, w - rightEdge, 8);
                ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
                ctx.fillRect(0, surfaceScreenY - 7, leftEdge, 2);
                ctx.fillRect(rightEdge, surfaceScreenY - 7, w - rightEdge, 2);
            }

            const wallGradL = ctx.createLinearGradient(0, 0, leftEdge, 0);
            wallGradL.addColorStop(0, '#090d16');
            wallGradL.addColorStop(0.75, '#171316');
            wallGradL.addColorStop(1, '#29201b');
            ctx.fillStyle = wallGradL;
            ctx.fillRect(0, wallTop, leftEdge - 6, h - wallTop);

            const wallGradR = ctx.createLinearGradient(rightEdge, 0, w, 0);
            wallGradR.addColorStop(0, '#29201b');
            wallGradR.addColorStop(0.25, '#171316');
            wallGradR.addColorStop(1, '#090d16');
            ctx.fillStyle = wallGradR;
            ctx.fillRect(rightEdge + 6, wallTop, w - rightEdge - 6, h - wallTop);

            // Рельефные скальные слои и шахтные фонари вдоль стен
            const blockStep = 140;
            const firstBlock = Math.max(0, Math.floor((camY - 304) / blockStep));
            for (let b = firstBlock; b < firstBlock + 8; b++) {
                const by = 304 + b * blockStep - camY;
                if (by + blockStep < wallTop || by > h) continue;
                const y0 = Math.max(wallTop, by);

                // Горизонтальная балка опоры
                ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
                ctx.fillRect(0, y0, leftEdge - 6, 4);
                ctx.fillRect(rightEdge + 6, y0, w - rightEdge - 6, 4);

                // Скальные уступы и фонари шахты на широком экране
                if (leftEdge > 55) {
                    const lx = leftEdge - 26;
                    const rx = rightEdge + 26;
                    const ly = by + 56;
                    if (ly > wallTop + 12 && ly < h - 12) {
                        const glowL = ctx.createRadialGradient(lx, ly, 2, lx, ly, 48);
                        glowL.addColorStop(0, b % 2 === 0 ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 189, 248, 0.32)');
                        glowL.addColorStop(1, 'transparent');
                        ctx.fillStyle = glowL;
                        ctx.beginPath();
                        ctx.arc(lx, ly, 48, 0, Math.PI * 2);
                        ctx.fill();

                        const glowR = ctx.createRadialGradient(rx, ly, 2, rx, ly, 48);
                        glowR.addColorStop(0, b % 2 === 1 ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 189, 248, 0.32)');
                        glowR.addColorStop(1, 'transparent');
                        ctx.fillStyle = glowR;
                        ctx.beginPath();
                        ctx.arc(rx, ly, 48, 0, Math.PI * 2);
                        ctx.fill();

                        ctx.fillStyle = b % 2 === 0 ? '#fde047' : '#7dd3fc';
                        ctx.beginPath();
                        ctx.arc(lx, ly, 4, 0, Math.PI * 2);
                        ctx.arc(rx, ly, 4, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }

            // Вертикальные опоры шахты и метки глубины каждые 50м (500px)
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(leftEdge - 6, wallTop);
            ctx.lineTo(leftEdge - 6, h);
            ctx.moveTo(rightEdge + 6, wallTop);
            ctx.lineTo(rightEdge + 6, h);
            ctx.stroke();

            ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
            ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'right';
            const firstTick = Math.max(50, Math.floor((camY - 200) / 500) * 50);
            for (let m = firstTick; m < firstTick + 300; m += 50) {
                const ty = 200 + m * 10 - camY;
                if (ty > 40 && ty < h - 20) {
                    ctx.fillText(`${m}м`, leftEdge - 12, ty + 4);
                    ctx.fillRect(leftEdge - 10, ty, 6, 2);
                }
            }
        }
    }

    render() {
        this.ctx.save();
        if (this.shakeTime > 0 && this.shakeAmp > 0) {
            const dx = (Math.random() - 0.5) * 2 * this.shakeAmp;
            const dy = (Math.random() - 0.5) * 2 * this.shakeAmp;
            this.ctx.translate(dx, dy);
        }

        this.renderBackground(this.ctx);

        const layersToRender = this.visibleLayers.length > 0 ? this.visibleLayers : this.layers;
        if (this.layersVisible) {
            for (let layer of layersToRender) {
                layer.render(this.ctx, this.camera);
            }
        }

        this.drill.render(this.ctx, this.camera);
        this.particles.forEach((p) => p.render(this.ctx, this.camera));
        this.floatingText.render(this.ctx, this.camera);
        this.bossSystem.render(this.ctx, this.camera);
        this.input.renderClickEffects(this.ctx);

        this.ctx.restore();
        this.firstFrame = false;
    }

    updateUI() {
        document.getElementById('coins').textContent = Utils.formatNumber(Math.floor(this.economy.coins));
        document.getElementById('ore').textContent = this.economy.ore;
        document.getElementById('depth-meter').textContent = Math.floor(this.drill.depth) + 'м';

        const biome = document.getElementById('biome-badge');
        if (biome) biome.textContent = Layer.getBiomeName(this.currentLayer);

        const cpsElement = document.getElementById('cps-display');
        if (cpsElement) {
            const totalCPS = this.input.clicksPerSecond + Math.round(this.autoDrill.getEffectiveSpeed());
            cpsElement.textContent = `⚡ ${totalCPS} клик/с`;
        }

        const autoElement = document.getElementById('auto-display');
        if (autoElement) {
            autoElement.textContent = `🤖 ${this.autoDrill.getEffectiveSpeed().toFixed(1)}/с`;
        }

        const powerEl = document.getElementById('power-display');
        if (powerEl) {
            powerEl.textContent = `⛏️ ${Math.round(this.drill.getEffectivePower())} урон`;
        }

        const hint = document.getElementById('tap-hint');
        if (hint && this.input.totalClicks >= 3 && !hint.classList.contains('hidden')) {
            hint.classList.add('hidden');
        }
    }

    openModal(id) {
        document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
        document.getElementById(id).classList.remove('hidden');
    }

    createParticle(x, y, type, color, size = null) {
        if (this.particles.length > 180) this.particles.shift();
        this.particles.push(new Particle(x, y, type, color, size));
    }

    renderAchievementsList() {
        const container = document.getElementById('achievements-list');
        if (!container) return;

        const categories = this.achievements.getCategories();
        const stats = this.achievements.getStats();

        let html = `
            <div class="achievements-stats">
                <div class="achievements-progress">
                    <div class="achievements-progress-bar">
                        <div class="achievements-progress-fill" style="width: ${stats.percentage}%"></div>
                    </div>
                    <div class="achievements-progress-text">${stats.unlocked} / ${stats.total} (${stats.percentage}%)</div>
                </div>
            </div>
            <div class="achievements-categories">
        `;

        categories.forEach((category) => {
            const unlockedCount = category.achievements.filter((a) => this.achievements.hasAchievement(a.id)).length;
            html += `
                <div class="achievement-category">
                    <div class="achievement-category-header">
                        <span class="achievement-category-name">${category.name}</span>
                        <span class="achievement-category-count">${unlockedCount}/${category.achievements.length}</span>
                    </div>
                    <div class="achievement-category-items">
            `;

            category.achievements.forEach((ach) => {
                const isUnlocked = this.achievements.hasAchievement(ach.id);
                const rewardText = this.achievements.formatReward(ach.reward);

                html += `
                    <div class="achievement-item ${isUnlocked ? 'unlocked' : 'locked'}">
                        <div class="achievement-icon">${isUnlocked ? '🏆' : '🔒'}</div>
                        <div class="achievement-content">
                            <div class="achievement-name">${ach.name}</div>
                            <div class="achievement-desc">${ach.description}</div>
                            ${rewardText ? `<div class="achievement-reward">${rewardText}</div>` : ''}
                        </div>
                    </div>
                `;
            });
            html += '</div></div>';
        });

        html += '</div>';
        container.innerHTML = html;
    }

    showSettingsMenu() {
        const oldModal = document.getElementById('modal-settings');
        if (oldModal) oldModal.remove();

        const modal = document.createElement('div');
        modal.id = 'modal-settings';
        modal.className = 'modal';
        modal.style.zIndex = '3000';

        const sfxEnabled = this.audio ? this.audio.sfxEnabled : true;
        const musicEnabled = this.audio ? this.audio.musicEnabled : true;

        modal.innerHTML = `
            <div class="modal-content settings-modal">
                <h2>⚙️ Настройки</h2>
                <div class="settings-section">
                    <h3>🔊 Звук</h3>
                    <button class="settings-btn" id="btn-toggle-sfx">🔊 Звуки: ${sfxEnabled ? 'ВКЛ' : 'ВЫКЛ'}</button>
                    <button class="settings-btn" id="btn-toggle-music">🎵 Музыка: ${musicEnabled ? 'ВКЛ' : 'ВЫКЛ'}</button>
                </div>
                <div class="settings-section">
                    <h3>🎮 Дополнительно</h3>
                    <button class="settings-btn" id="btn-daily">📅 Ежедневные награды</button>
                    <button class="settings-btn" id="btn-skins">🎨 Скины бура</button>
                    <button class="settings-btn" id="btn-prestige-menu">🔄 Престиж</button>
                </div>
                <button class="close-modal" id="settings-close" aria-label="Закрыть">✕</button>
            </div>
        `;
        document.body.appendChild(modal);

        modal.querySelector('#btn-toggle-sfx').addEventListener('click', (e) => {
            this.audio.playToggle();
            const newState = this.audio.toggleSfx();
            e.target.textContent = `🔊 Звуки: ${newState ? 'ВКЛ' : 'ВЫКЛ'}`;
            this.saveManager.save();
        });

        modal.querySelector('#btn-toggle-music').addEventListener('click', (e) => {
            this.audio.playToggle();
            const newState = this.audio.toggleMusic();
            e.target.textContent = `🎵 Музыка: ${newState ? 'ВКЛ' : 'ВЫКЛ'}`;
            this.saveManager.save();
        });

        modal.querySelector('#btn-daily').addEventListener('click', () => {
            this.audio.playButtonClick();
            modal.remove();
            this.dailyRewards.showModal();
        });

        modal.querySelector('#btn-skins').addEventListener('click', () => {
            this.audio.playButtonClick();
            modal.remove();
            this.skins.showShop();
        });

        modal.querySelector('#btn-prestige-menu').addEventListener('click', () => {
            this.audio.playButtonClick();
            modal.remove();
            this.showPrestigeModal();
        });

        modal.querySelector('#settings-close').addEventListener('click', () => {
            this.audio.playMenuClose();
            modal.remove();
        });
    }

    showPrestigeModal() {
        const tokens = this.prestige.calculateTokens();
        const oldModal = document.getElementById('modal-prestige');
        if (oldModal) oldModal.remove();

        const modal = document.createElement('div');
        modal.id = 'modal-prestige';
        modal.className = 'modal';
        modal.style.zIndex = '3000';
        const canPrestige = this.drill.depth >= this.prestige.minDepth;

        modal.innerHTML = `
            <div class="modal-content prestige-modal">
                <h2>🔄 Престиж</h2>
                <div class="prestige-info">
                    <div class="prestige-tokens"><span class="token-icon">💎</span><span class="token-count">${this.prestige.tokens}</span><span class="token-label">токенов</span></div>
                    <div class="prestige-count">Престижей выполнено: ${this.prestige.count}</div>
                </div>
                <div class="prestige-action">
                    ${canPrestige
                        ? `<div class="prestige-gain">+${tokens} токенов за глубину ${Math.floor(this.drill.depth)}м</div><button class="prestige-btn" id="do-prestige">Выполнить Престиж</button>`
                        : `<div class="prestige-locked">Доступно с глубины ${this.prestige.minDepth}м (сейчас ${Math.floor(this.drill.depth)}м)</div>`
                    }
                </div>
                <button class="close-modal" id="prestige-close" aria-label="Закрыть">✕</button>
            </div>
        `;
        document.body.appendChild(modal);

        if (canPrestige) {
            modal.querySelector('#do-prestige').addEventListener('click', () => {
                this.audio.playPrestige();
                modal.remove();
                this.prestige.doPrestige();
            });
        }

        modal.querySelector('#prestige-close').addEventListener('click', () => {
            this.audio.playMenuClose();
            modal.remove();
        });
    }

    showAdRewardsMenu() {
        const oldModal = document.getElementById('modal-ad-rewards');
        if (oldModal) oldModal.remove();

        const canShowAd = window.yandexSDK && window.yandexSDK.isReady;
        const modal = document.createElement('div');
        modal.id = 'modal-ad-rewards';
        modal.className = 'modal';
        modal.style.zIndex = '3000';

        modal.innerHTML = `
            <div class="modal-content ad-rewards-modal">
                <h2>📺 Награды за рекламу</h2>
                <p class="ad-rewards-desc">Получите мгновенный бонус за просмотр короткого ролика</p>
                <div class="ad-rewards-grid">
                    <button class="ad-reward-btn ${!canShowAd ? 'disabled' : ''}" id="ad-reward-money">
                        <span class="ad-reward-icon">💰</span>
                        <span class="ad-reward-info">
                            <span class="ad-reward-name">5 000 монет</span>
                            <span class="ad-reward-desc">Мгновенное пополнение казны бура</span>
                        </span>
                    </button>
                </div>
                <button class="close-modal" id="ad-rewards-close" aria-label="Закрыть">✕</button>
            </div>
        `;
        document.body.appendChild(modal);

        modal.querySelector('#ad-rewards-close').addEventListener('click', () => {
            this.audio.playMenuClose();
            modal.remove();
        });

        modal.querySelector('#ad-reward-money').addEventListener('click', async () => {
            this.audio.playButtonClick();
            if (!canShowAd) {
                this.showNotification('Реклама сейчас недоступна', '#94a3b8', 2200);
                return;
            }
            const rewarded = await window.yandexSDK.showRewardedAd(() => {
                this.economy.addCoins(5000);
                this.audio.playSuccess();
                this.showNotification('🎁 +5000 💰', '#ffd700', 3000);
                this.saveManager.save();
            });
            if (rewarded) modal.remove();
        });
    }

    showNotification(text, color = '#fff', duration = 3000) {
        const notif = document.createElement('div');
        notif.className = 'game-notification';
        notif.textContent = text;
        notif.style.borderColor = color;
        notif.style.color = color;
        document.getElementById('game-container').appendChild(notif);
        setTimeout(() => notif.remove(), duration);
    }

    /* ================= Режим сцен для скриншотов и промо-видео (?shot=...) ================= */
    runPromoMode(kind) {
        const hint = document.getElementById('tap-hint');
        if (hint) hint.classList.add('hidden');
        document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
        // Не закрываем экран бура всплывашкой достижения на статичных промо-сценах
        this.achievements.showUnlockNotification = (ach, cb) => { if (cb) cb(); };

        if (kind === 'video') {
            this.playPromoVideo();
            return;
        }

        // Подготовка зрелищного состояния игры
        const setDepth = (layersCount, skinId, powerLvl, autoLvl) => {
            this.economy.coins = 14850;
            this.economy.ore = 28;
            this.economy.totalEarned = 42000;
            this.upgrades.levels.drill_power = powerLvl;
            this.upgrades.levels.drill_speed = 4;
            this.upgrades.levels.crit_chance = 4;
            this.upgrades.levels.coin_magnet = 4;
            this.upgrades.levels.auto_drill_unlock = autoLvl > 0 ? 1 : 0;
            this.upgrades.levels.auto_drill_speed = autoLvl;
            this.upgrades.applyAll();
            this.skins.ownedSkins.push('lava', 'diamond', 'cyber', 'golden');
            this.skins.currentSkin = skinId;

            this.layers = [];
            this.currentLayer = layersCount;
            const targetDrillY = 200 + layersCount * 80;
            this.drill.y = targetDrillY;
            this.drill.targetY = targetDrillY;
            this.drill.depth = (targetDrillY - 200) / 10;
            this.camera.y = this.drill.y - this.height * (this.height > this.width ? 0.34 : 0.28);
            for (let i = 0; i < 14; i++) {
                this.addLayer(layersCount + i);
            }
            this.updateVisibleLayers();
            this.updateUI();
        };

        if (kind === 'surface') {
            setDepth(0, 'default', 2, 0);
            setTimeout(() => {
                this.input.lastClickX = this.width / 2;
                this.input.lastClickY = this.height * 0.54;
                this.input.onClick();
                this.floatingText.addCoins(this.drill.x + 55, this.drill.y - 10, 40, false);
            }, 350);
        } else if (kind === 'deep') {
            setDepth(42, 'lava', 6, 3);
            setTimeout(() => {
                this.input.lastClickX = this.width / 2;
                this.input.lastClickY = this.height * 0.54;
                this.input.onClick();
                this.floatingText.addCoins(this.drill.x + 60, this.drill.y - 10, 180, false);
            }, 350);
        } else if (kind === 'diamond') {
            setDepth(75, 'diamond', 10, 6);
            this.bossSystem.lastBossDepth = 800;
            setTimeout(() => {
                this.input.lastClickX = this.width / 2;
                this.input.lastClickY = this.height * 0.54;
                this.input.onClick();
                this.floatingText.addCrit(this.drill.x - 50, this.drill.y - 45);
                this.floatingText.addCoins(this.drill.x + 60, this.drill.y - 10, 520, true);
            }, 350);
        } else if (kind === 'boss') {
            setDepth(40, 'cyber', 6, 2);
            this.bossSystem.spawnBoss(400);
            const m = document.getElementById('modal-boss');
            if (m) m.remove();
            this.bossSystem.startBossFight();
            this.bossSystem.bossY = this.bossSystem.targetY;
            this.bossSystem.bossHealth = 38;
            this.bossSystem.timeLeft = 18.4;
            this.bossSystem.updateBossUI();
            this.bossSystem.onBossTap({ target: this.canvas });
        } else if (kind === 'upgrades') {
            setDepth(16, 'lava', 4, 2);
            this.openModal('modal-upgrades');
            this.upgrades.renderUI();
        } else if (kind === 'skins') {
            setDepth(24, 'diamond', 5, 2);
            this.skins.showShop();
        } else if (kind === 'daily') {
            setDepth(12, 'default', 3, 1);
            this.dailyRewards.currentStreak = 3;
            this.dailyRewards.showModal();
        } else if (kind === 'achievements') {
            setDepth(32, 'golden', 6, 3);
            this.achievements.maxDepthEver = 520;
            this.achievements.checkAchievements();
            this.openModal('modal-achievements');
            this.renderAchievementsList();
        }
    }

    async playPromoVideo() {
        const w = (ms) => new Promise((r) => setTimeout(r, ms));
        const tap = (crit = false) => {
            this.input.lastClickX = this.width / 2 + (Math.random() - 0.5) * 40;
            this.input.lastClickY = this.height * 0.52 + (Math.random() - 0.5) * 30;
            this.input.isPressed = true;
            this.input.totalClicks++;
            this.input.clickHistory.push(Date.now());
            this.input.addClickEffect(crit, false);
            if (this.audio) this.audio.playClick();
        };

        // 0-6s: старт с поверхности + быстрые клики
        for (let i = 0; i < 24; i++) {
            tap(i === 12);
            await w(230);
        }

        // 6-10s: заходим в улучшения, качаем бур и автобур, покупаем огненный скин
        this.economy.addCoins(2500);
        this.openModal('modal-upgrades');
        this.upgrades.renderUI();
        await w(1100);
        this.upgrades.buy('drill_power');
        this.upgrades.buy('drill_power');
        this.upgrades.buy('crit_chance');
        this.upgrades.renderUI();
        await w(1100);
        document.getElementById('modal-upgrades').classList.add('hidden');

        // 10-13s: меняем скин на Лавовый и бурим с автобуром
        this.skins.ownedSkins.push('lava');
        this.skins.select('lava');
        this.upgrades.buy('auto_drill_unlock');
        for (let i = 0; i < 14; i++) {
            tap(i % 5 === 0);
            await w(210);
        }

        // 13-19s: перенос глубже в золотые и аметистовые слои
        this.layers = [];
        this.currentLayer = 72;
        this.bossSystem.lastBossDepth = 800;
        this.drill.y = 200 + 72 * 80;
        this.drill.targetY = this.drill.y;
        this.drill.depth = (this.drill.y - 200) / 10;
        this.camera.y = this.drill.y - this.height * (this.height > this.width ? 0.34 : 0.28);
        for (let i = 0; i < 14; i++) this.addLayer(72 + i);
        this.updateVisibleLayers();
        this.skins.ownedSkins.push('diamond');
        this.skins.select('diamond');
        this.upgrades.levels.drill_power = 12;
        this.upgrades.applyAll();

        for (let i = 0; i < 22; i++) {
            tap(i % 6 === 0);
            await w(200);
        }

        // 19-27s: битва с боссом Метеоритом и победа
        this.bossSystem.spawnBoss(400);
        this.bossSystem.tapsNeeded = 18;
        this.bossSystem.bossHealth = 18;
        await w(900);
        const bm = document.getElementById('modal-boss');
        if (bm) bm.remove();
        this.bossSystem.startBossFight();
        for (let i = 0; i < 18 && this.bossSystem.active; i++) {
            this.bossSystem.onBossTap({ target: this.canvas });
            await w(240);
        }
        await w(1500);
        const vm = document.getElementById('modal-boss-victory');
        if (vm) vm.remove();
        this.skins.ownedSkins.push('golden');
        this.skins.select('golden');
        for (let i = 0; i < 20; i++) {
            tap(i % 4 === 0);
            await w(200);
        }
    }
}

window.addEventListener('load', async () => {
    try {
        if (window.yandexSDK) {
            await window.yandexSDK.init();
        }
    } catch (e) {
        console.warn('YaGames SDK init error:', e);
    }

    window.game = new Game();
});
