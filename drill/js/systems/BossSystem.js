/**
 * СИСТЕМА БОССОВ - МЕТЕОРИТЫ
 */
class BossSystem {
    constructor(game) {
        this.game = game;
        this.bossInterval = 400;
        this.bossTime = 30;
        this.tapsNeeded = 60;

        this.active = false;
        this.bossY = 0;
        this.targetY = 0;
        this.currentTaps = 0;
        this.timeLeft = 0;
        this.bossHealth = 60;
        this.lastBossDepth = 0;

        this.bossX = 0;
        this.bossRotation = 0;
        this.hitPulse = 0;
        this.particles = [];

        this.rewards = {
            coinMultiplier: 2,
            speedBoost: 2,
            powerBoost: 2
        };

        this.activeBonuses = {
            coins: 0,
            speed: 0,
            power: 0
        };
    }

    update(dt) {
        this.updateBonuses();

        if (!this.active) {
            const currentDepth = Math.floor(this.game.drill.depth);
            const nextBossDepth = this.lastBossDepth + this.bossInterval;

            if (currentDepth >= nextBossDepth && currentDepth >= 400) {
                this.spawnBoss(nextBossDepth);
            }
            return;
        }

        if (!this.fightStarted) return;

        this.timeLeft = Math.max(0, this.timeLeft - dt);
        this.bossRotation += dt * 0.8;
        if (this.hitPulse > 0) this.hitPulse = Math.max(0, this.hitPulse - dt * 6);

        if (this.bossY > this.targetY) {
            this.bossY = Math.max(this.targetY, this.bossY - 380 * dt);
        }

        this.particles = this.particles.filter((p) => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt * 1.8;
            p.vy += 120 * dt;
            return p.life > 0;
        });

        if (this.timeLeft <= 0) {
            this.onDefeat();
            return;
        }

        this.updateBossUI();
    }

    spawnBoss(bossDepth) {
        this.active = true;
        this.fightStarted = false;
        this.lastBossDepth = bossDepth;
        const tier = Math.max(1, Math.floor(bossDepth / this.bossInterval));
        this.tapsNeeded = Math.min(180, 50 + (tier - 1) * 20);
        this.bossY = this.game.drill.y + 520;
        this.targetY = this.game.drill.y + 145;
        this.bossX = 0;
        this.currentTaps = 0;
        this.timeLeft = this.bossTime;
        this.bossHealth = this.tapsNeeded;

        if (this.game.audio) {
            this.game.audio.playBossAppear();
        }

        this.game.layersVisible = false;
        this.game.drill.isDrilling = false;
        this.game.drill.targetY = this.game.drill.y;

        this.showBossModal();
    }

    showBossModal() {
        const old = document.getElementById('modal-boss');
        if (old) old.remove();

        const modal = document.createElement('div');
        modal.id = 'modal-boss';
        modal.className = 'modal';
        modal.style.zIndex = '3000';

        modal.innerHTML = `
            <div class="modal-content boss-modal">
                <h2>☄️ МЕТЕОРИТ!</h2>
                <div class="boss-info">
                    <p>На глубине <strong>${Math.floor(this.game.drill.depth)}м</strong> обнаружен пылающий метеорит!</p>
                    <p>Успей разбить его тапами за ${this.bossTime} секунд и получи <strong>2x буст на 2 минуты</strong>!</p>
                </div>
                <div class="boss-stats">
                    <div class="boss-stat"><span class="boss-label">Прочность</span><span class="boss-value">${this.tapsNeeded}</span></div>
                    <div class="boss-stat"><span class="boss-label">Время</span><span class="boss-value">${this.bossTime}с</span></div>
                </div>
                <button class="boss-start-btn" id="boss-start">НАЧАТЬ БОЙ!</button>
            </div>
        `;
        document.body.appendChild(modal);

        modal.querySelector('#boss-start').addEventListener('click', () => {
            if (this.game.audio) this.game.audio.playButtonClick();
            modal.remove();
            this.startBossFight();
        });
    }

    startBossFight() {
        this.fightStarted = true;
        this.showBossUI();

        this.bossClickHandler = (e) => {
            if (!this.active || !this.fightStarted) return;
            this.onBossTap(e);
        };

        this.bossTouchHandler = (e) => {
            if (!this.active || !this.fightStarted) return;
            if (e.target.closest('#ui-layer') || e.target.closest('.modal')) return;
            e.preventDefault();
            const touch = e.touches[0];
            this.onBossTap({
                clientX: touch.clientX,
                clientY: touch.clientY,
                target: e.target
            });
        };

        const gameContainer = document.getElementById('game-container');
        gameContainer.addEventListener('mousedown', this.bossClickHandler);
        gameContainer.addEventListener('touchstart', this.bossTouchHandler, { passive: false });
    }

    showBossUI() {
        const old = document.getElementById('boss-ui');
        if (old) old.remove();

        const ui = document.createElement('div');
        ui.id = 'boss-ui';
        ui.innerHTML = `
            <div class="boss-bars-container">
                <div class="boss-bar-wrapper">
                    <div class="boss-bar-label">☄️ Прочность метеорита</div>
                    <div class="boss-bar boss-hp-bar">
                        <div class="boss-bar-fill boss-hp-fill" id="boss-hp-fill" style="width: 100%"></div>
                    </div>
                    <div class="boss-bar-text" id="boss-hp-text">${this.bossHealth} / ${this.tapsNeeded}</div>
                </div>
                <div class="boss-bar-wrapper">
                    <div class="boss-bar-label">⏱️ Осталось времени</div>
                    <div class="boss-bar">
                        <div class="boss-bar-fill boss-time-fill" id="boss-time-fill" style="width: 100%"></div>
                    </div>
                    <div class="boss-bar-text boss-time-text" id="boss-time-text">${this.timeLeft.toFixed(1)}с</div>
                </div>
            </div>
        `;
        document.body.appendChild(ui);
    }

    onBossTap(e) {
        if (e.target && (e.target.closest('#ui-layer') || e.target.closest('.modal'))) return;
        if (this.game.isPaused) return;

        this.currentTaps++;
        this.bossHealth = Math.max(0, this.bossHealth - 1);
        this.hitPulse = 1.0;

        // Искры при ударе по метеориту
        for (let i = 0; i < 8; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 80 + Math.random() * 180;
            this.particles.push({
                x: (Math.random() - 0.5) * 40,
                y: (Math.random() - 0.5) * 40,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 40,
                size: 3 + Math.random() * 5,
                color: Math.random() > 0.4 ? '#fbbf24' : '#ff6b4a',
                life: 0.7
            });
        }

        if (this.game.floatingText) {
            this.game.floatingText.add(
                this.game.width / 2 + (Math.random() - 0.5) * 70,
                this.bossY - 40,
                '-1 💥',
                { color: '#ff8a65', size: 24, life: 0.65, vy: -90 }
            );
        }

        this.game.triggerShake(5, 0.08);
        if (this.game.audio) this.game.audio.playBossHit();
        this.updateBossUI();

        if (this.bossHealth <= 0) {
            this.onVictory();
        }
    }

    updateBossUI() {
        if (!this.active) return;
        const hpPercent = Math.max(0, (this.bossHealth / this.tapsNeeded) * 100);
        const timePercent = Math.max(0, (this.timeLeft / this.bossTime) * 100);
        const hpFill = document.getElementById('boss-hp-fill');
        const hpText = document.getElementById('boss-hp-text');
        const timeFill = document.getElementById('boss-time-fill');
        const timeText = document.getElementById('boss-time-text');
        if (hpFill) hpFill.style.width = hpPercent + '%';
        if (hpText) hpText.textContent = `${this.bossHealth} / ${this.tapsNeeded}`;
        if (timeFill) timeFill.style.width = timePercent + '%';
        if (timeText) timeText.textContent = `${this.timeLeft.toFixed(1)}с`;
    }

    cleanupFight() {
        this.active = false;
        this.fightStarted = false;
        const gameContainer = document.getElementById('game-container');
        if (gameContainer) {
            if (this.bossClickHandler) gameContainer.removeEventListener('mousedown', this.bossClickHandler);
            if (this.bossTouchHandler) gameContainer.removeEventListener('touchstart', this.bossTouchHandler);
        }
        const ui = document.getElementById('boss-ui');
        if (ui) ui.remove();
        this.game.layersVisible = true;
    }

    onVictory() {
        const timeSpent = this.bossTime - this.timeLeft;
        const remaining = this.timeLeft;
        this.cleanupFight();

        if (this.game.audio) this.game.audio.playBossWin();
        this.game.triggerShake(12, 0.25);

        const bossReward = this.giveRewards();

        if (this.game.achievements) {
            this.game.achievements.onBossDefeated(remaining, this.bossTime);
        }
        if (this.game.saveManager) {
            this.game.saveManager.save();
        }

        if (window.yandexSDK) {
            window.yandexSDK.showFullscreenAd();
        }

        this.showVictoryModal(bossReward);
    }

    onDefeat() {
        this.cleanupFight();
        if (this.game.audio) this.game.audio.playError();

        if (window.yandexSDK) {
            window.yandexSDK.showFullscreenAd();
        }

        this.showDefeatModal();
    }

    giveRewards() {
        const now = Date.now();
        const duration = 2 * 60 * 1000;
        this.activeBonuses.coins = now + duration;
        this.activeBonuses.speed = now + duration;
        this.activeBonuses.power = now + duration;

        this.updateBonuses();

        const tier = Math.max(1, Math.floor(this.lastBossDepth / this.bossInterval));
        const bossReward = 1500 * tier;
        this.game.economy.addCoins(bossReward);
        this.game.economy.addOre(3 * tier);
        this.game.showNotification(`💰 +${Utils.formatNumber(bossReward)} и +${3 * tier} 💎 за босса!`, '#ffd700', 3000);
        return { coins: bossReward, ore: 3 * tier };
    }

    updateBonuses() {
        const now = Date.now();
        const coinActive = now < this.activeBonuses.coins;
        const speedActive = now < this.activeBonuses.speed;
        const powerActive = now < this.activeBonuses.power;

        const newCoinMult = coinActive ? 2 : 1;
        if (this.game.economy.tempCoinMultiplier !== newCoinMult) {
            this.game.economy.tempCoinMultiplier = newCoinMult;
            this.game.economy.recalcCoinMultiplier();
        }

        const newSpeedMult = speedActive ? 2 : 1;
        const newPowerMult = powerActive ? 2 : 1;
        if (this.game.drill.tempSpeedMultiplier !== newSpeedMult ||
            this.game.drill.tempPowerMultiplier !== newPowerMult) {
            this.game.drill.tempSpeedMultiplier = newSpeedMult;
            this.game.drill.tempPowerMultiplier = newPowerMult;
            this.game.drill.recalcStats();
        }

        this.showBuffsUI();
    }

    showBuffsUI() {
        const box = document.getElementById('boss-buffs-container');
        if (!box) return;
        const now = Date.now();
        const items = [];
        if (now < this.activeBonuses.power) {
            const sec = Math.ceil((this.activeBonuses.power - now) / 1000);
            items.push(`<div class="boss-buff">⚡ x2 Мощь · ${sec}с</div>`);
        }
        if (now < this.activeBonuses.coins) {
            const sec = Math.ceil((this.activeBonuses.coins - now) / 1000);
            items.push(`<div class="boss-buff">💰 x2 Монеты · ${sec}с</div>`);
        }
        const html = items.length ? `<div class="boss-buffs">${items.join('')}</div>` : '';
        if (box._h !== html) {
            box.innerHTML = html;
            box._h = html;
        }
    }

    showVictoryModal(reward) {
        const old = document.getElementById('modal-boss-victory');
        if (old) old.remove();

        const modal = document.createElement('div');
        modal.id = 'modal-boss-victory';
        modal.className = 'modal';
        modal.style.zIndex = '3000';
        modal.innerHTML = `
            <div class="modal-content boss-victory-modal">
                <div class="boss-icon">🏆</div>
                <h2>МЕТЕОРИТ УНИЧТОЖЕН!</h2>
                <div class="boss-rewards">
                    <p>Награда за победу:</p>
                    <ul>
                        <li>💰 +${Utils.formatNumber(reward.coins)} монет</li>
                        <li>💎 +${reward.ore} руды</li>
                        <li>⚡ Буст 2x урон, скорость и монеты на 2 мин!</li>
                    </ul>
                </div>
                <button class="boss-continue-btn" id="boss-continue">Продолжить</button>
            </div>
        `;
        document.body.appendChild(modal);
        modal.querySelector('#boss-continue').addEventListener('click', () => {
            if (this.game.audio) this.game.audio.playButtonClick();
            modal.remove();
        });
    }

    showDefeatModal() {
        const old = document.getElementById('modal-boss-defeat');
        if (old) old.remove();

        const modal = document.createElement('div');
        modal.id = 'modal-boss-defeat';
        modal.className = 'modal';
        modal.style.zIndex = '3000';
        modal.innerHTML = `
            <div class="modal-content boss-defeat-modal">
                <div class="boss-icon">☄️</div>
                <h2>Метеорит улетел!</h2>
                <p style="color:#cbd5e1;margin-bottom:14px;">Прокачай мощность бура, чтобы разбивать метеориты быстрее!</p>
                <button class="boss-skip-btn" id="boss-skip">Продолжить бурение</button>
            </div>
        `;
        document.body.appendChild(modal);
        modal.querySelector('#boss-skip').addEventListener('click', () => {
            if (this.game.audio) this.game.audio.playButtonClick();
            modal.remove();
        });
    }

    render(ctx, camera) {
        if (!this.active) return;
        const screenY = this.bossY - camera.y;
        const centerX = this.game.width / 2;
        const radius = 64 * (1 + this.hitPulse * 0.14);

        ctx.save();
        ctx.translate(centerX, screenY);

        // Огненное свечение
        const aura = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 1.9);
        aura.addColorStop(0, 'rgba(255, 160, 60, 0.85)');
        aura.addColorStop(0.5, 'rgba(255, 70, 30, 0.35)');
        aura.addColorStop(1, 'transparent');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Вращающееся тело метеорита
        ctx.save();
        ctx.rotate(this.bossRotation);
        const bodyGrad = ctx.createRadialGradient(-18, -18, 10, 0, 0, radius);
        bodyGrad.addColorStop(0, '#fb923c');
        bodyGrad.addColorStop(0.55, '#b91c1c');
        bodyGrad.addColorStop(1, '#450a0a');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            const r = radius * (i % 2 === 0 ? 1.0 : 0.9);
            const px = Math.cos(ang) * r;
            const py = Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = this.hitPulse > 0.2 ? '#fef08a' : '#fdba74';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Кратеры
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.arc(-20, -10, 12, 0, Math.PI * 2);
        ctx.arc(18, 15, 15, 0, Math.PI * 2);
        ctx.arc(12, -22, 8, 0, Math.PI * 2);
        ctx.fill();

        // Трещины от урона
        const dmgRatio = 1 - (this.bossHealth / this.tapsNeeded);
        if (dmgRatio > 0.15) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-10, -30);
            ctx.lineTo(4, -4);
            ctx.lineTo(-14, 24);
            if (dmgRatio > 0.5) {
                ctx.moveTo(4, -4);
                ctx.lineTo(30, 12);
                ctx.moveTo(-28, 6);
                ctx.lineTo(4, -4);
            }
            ctx.stroke();
        }
        ctx.restore();

        // Искры при ударах
        for (const p of this.particles) {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.restore();
    }

    save() {
        return {
            bonuses: this.activeBonuses,
            lastBossDepth: this.lastBossDepth
        };
    }

    load(data) {
        if (!data) return;
        if (data.bonuses) this.activeBonuses = data.bonuses;
        if (data.lastBossDepth) this.lastBossDepth = data.lastBossDepth;
    }
}
