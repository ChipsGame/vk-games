/**
 * СИСТЕМА УЛУЧШЕНИЙ - КЛИКЕР ВЕРСИЯ
 */
class Upgrades {
    constructor(game) {
        this.game = game;

        this.upgrades = [
            // === БАЗОВЫЕ УЛУЧШЕНИЯ БУРА ===
            {
                id: 'drill_power',
                name: 'Мощность бура',
                description: '+1 урон за каждый клик',
                baseCost: 60,
                costMultiplier: 1.45,
                maxLevel: 30,
                effect: (level) => 1 + level,
                icon: '⛏️',
                category: 'basic'
            },
            {
                id: 'drill_speed',
                name: 'Реактивный привод',
                description: '+15% к скорости пробития',
                baseCost: 120,
                costMultiplier: 1.45,
                maxLevel: 20,
                effect: (level) => 1 + level * 0.15,
                icon: '🚀',
                category: 'basic'
            },
            {
                id: 'crit_chance',
                name: 'Критический Удар',
                description: 'Шанс пробить слой с 1 клика',
                baseCost: 100,
                costMultiplier: 1.4,
                maxLevel: 20,
                effect: (level) => Math.min(level * 0.02, 0.35),
                icon: '💥',
                category: 'basic'
            },
            {
                id: 'coin_magnet',
                name: 'Монетный Магнит',
                description: '+15% монет с каждого слоя',
                baseCost: 220,
                costMultiplier: 1.45,
                maxLevel: 15,
                effect: (level) => 1 + level * 0.15,
                icon: '🧲',
                category: 'basic'
            },
            {
                id: 'luck',
                name: 'Удача геолога',
                description: '+5% шанс найти руду 💎',
                baseCost: 350,
                costMultiplier: 1.5,
                maxLevel: 10,
                effect: (level) => level * 0.05,
                icon: '🍀',
                category: 'basic'
            },

            // === АВТОБУР ===
            {
                id: 'auto_drill_unlock',
                name: 'Автобур',
                description: 'Бурит автоматически 1 раз в сек',
                baseCost: 300,
                costMultiplier: 3,
                maxLevel: 1,
                effect: (level) => level > 0 ? 1.0 : 0,
                icon: '🤖',
                category: 'auto',
                unlocksAt: 30
            },
            {
                id: 'auto_drill_speed',
                name: 'Скорость Автобура',
                description: '+0.5 клика/сек за уровень',
                baseCost: 600,
                costMultiplier: 1.5,
                maxLevel: 20,
                effect: (level) => level * 0.5,
                icon: '⚙️',
                category: 'auto',
                requires: 'auto_drill_unlock'
            },
            {
                id: 'auto_drill_power',
                name: 'Мощность Автобура',
                description: '+20% урона автобура',
                baseCost: 1200,
                costMultiplier: 1.6,
                maxLevel: 15,
                effect: (level) => 1 + level * 0.2,
                icon: '🔋',
                category: 'auto',
                requires: 'auto_drill_unlock'
            },

            // === ПРОДВИНУТЫЕ (с 100м) ===
            {
                id: 'double_reward',
                name: 'Двойная Награда',
                description: 'Шанс 2x монет с слоя',
                baseCost: 900,
                costMultiplier: 1.5,
                maxLevel: 10,
                effect: (level) => Math.min(level * 0.03, 0.30),
                icon: '💎',
                category: 'advanced',
                unlocksAt: 100
            },
            {
                id: 'super_strike',
                name: 'Супер Удар',
                description: 'Каждый 10й клик = x2 урона',
                baseCost: 1400,
                costMultiplier: 1.6,
                maxLevel: 1,
                effect: (level) => level > 0,
                icon: '⚡',
                category: 'advanced',
                unlocksAt: 100
            }
        ];

        this.levels = {};
        this.upgrades.forEach((u) => { this.levels[u.id] = 0; });
        this.currentCategory = 'basic';
    }

    getCost(upgradeId) {
        const upg = this.upgrades.find((u) => u.id === upgradeId);
        const level = this.levels[upgradeId] || 0;
        return Math.floor(upg.baseCost * Math.pow(upg.costMultiplier, level));
    }

    canAfford(upgradeId) {
        return this.game.economy.coins >= this.getCost(upgradeId);
    }

    buy(upgradeId) {
        const upg = this.upgrades.find((u) => u.id === upgradeId);
        if (!upg) return false;
        const level = this.levels[upgradeId] || 0;
        if (level >= upg.maxLevel) return false;

        const cost = this.getCost(upgradeId);
        if (!this.game.economy.spendCoins(cost)) return false;

        this.levels[upgradeId] = level + 1;
        this.applyUpgrade(upgradeId);
        return true;
    }

    applyAll() {
        this.upgrades.forEach((u) => this.applyUpgrade(u.id));
    }

    applyUpgrade(upgradeId) {
        const upg = this.upgrades.find((u) => u.id === upgradeId);
        if (!upg) return;
        const level = this.levels[upgradeId] || 0;

        switch (upgradeId) {
            case 'drill_power':
                this.game.drill.upgradePowerMultiplier = upg.effect(level);
                this.game.drill.recalcStats();
                break;
            case 'drill_speed':
                this.game.drill.upgradeSpeedMultiplier = upg.effect(level);
                this.game.drill.recalcStats();
                break;
            case 'auto_drill_unlock':
            case 'auto_drill_speed': {
                const unlockUpg = this.upgrades.find((u) => u.id === 'auto_drill_unlock');
                const speedUpg = this.upgrades.find((u) => u.id === 'auto_drill_speed');
                const baseSpeed = unlockUpg.effect(this.levels['auto_drill_unlock'] || 0);
                const bonusSpeed = (this.levels['auto_drill_unlock'] || 0) > 0
                    ? speedUpg.effect(this.levels['auto_drill_speed'] || 0)
                    : 0;
                this.game.autoDrill.setBaseSpeed(baseSpeed + bonusSpeed);
                break;
            }
            case 'auto_drill_power':
                this.game.autoDrill.setEfficiency(upg.effect(level));
                break;
            case 'crit_chance':
                this.game.drill.critChance = upg.effect(level);
                break;
            case 'coin_magnet':
                this.game.economy.upgradeCoinMultiplier = upg.effect(level);
                this.game.economy.recalcCoinMultiplier();
                break;
            case 'luck':
                this.game.economy.oreChance = 0.1 + upg.effect(level);
                break;
            case 'double_reward':
                this.game.economy.doubleRewardChance = upg.effect(level);
                break;
            case 'super_strike':
                this.game.drill.superStrikeEnabled = level > 0;
                break;
        }
    }

    isAvailable(upgrade) {
        if (upgrade.unlocksAt && this.game.drill.depth < upgrade.unlocksAt) {
            return false;
        }
        if (upgrade.requires && (this.levels[upgrade.requires] || 0) === 0) {
            return false;
        }
        return true;
    }

    getLockText(upgrade) {
        if (upgrade.unlocksAt && this.game.drill.depth < upgrade.unlocksAt) {
            return `🔒 С ${upgrade.unlocksAt}м`;
        }
        if (upgrade.requires && (this.levels[upgrade.requires] || 0) === 0) {
            const req = this.upgrades.find((u) => u.id === upgrade.requires);
            return `🔒 ${req ? req.name : ''}`;
        }
        return '';
    }

    getEffectDescription(upg, level) {
        const currentEffect = upg.effect(level);
        const nextEffect = upg.effect(level + 1);

        switch (upg.id) {
            case 'drill_power':
                return `+1 урон (${currentEffect} → ${nextEffect})`;
            case 'drill_speed':
                return `+15% скорость (x${nextEffect.toFixed(2)})`;
            case 'auto_drill_unlock':
                return level > 0 ? '✓ Активен' : '+1.0 клик/с';
            case 'auto_drill_speed':
                return `+${(nextEffect - currentEffect).toFixed(1)} клик/с`;
            case 'auto_drill_power':
                return `+${Math.round((nextEffect - currentEffect) * 100)}% урона`;
            case 'crit_chance':
                return `+${Math.round((nextEffect - currentEffect) * 100)}% шанс`;
            case 'coin_magnet':
                return `+${Math.round((nextEffect - 1) * 100)}% монет`;
            case 'luck':
                return `+${Math.round((nextEffect - currentEffect) * 100)}% руды`;
            case 'double_reward':
                return `+${Math.round((nextEffect - currentEffect) * 100)}% шанс 2x`;
            case 'super_strike':
                return 'Каждый 10й клик = x2';
            default:
                return upg.description;
        }
    }

    renderUI() {
        const container = document.querySelector('.upgrades-grid');
        if (!container) return;
        container.innerHTML = '';

        const summary = document.getElementById('upgrades-summary');
        if (summary && this.game.drill) {
            const pwr = Math.round(this.game.drill.getEffectivePower());
            const crit = Math.round(this.game.drill.critChance * 100);
            const mult = this.game.economy.getEffectiveCoinMultiplier().toFixed(2);
            const auto = this.game.autoDrill.getEffectiveSpeed().toFixed(1);
            summary.innerHTML = `<span>💰 <b>${Utils.formatNumber(Math.floor(this.game.economy.coins))}</b></span> · <span>⛏️ Урон: <b>${pwr}</b></span> · <span>💥 Крит: <b>${crit}%</b></span> · <span>🧲 Монеты: <b>x${mult}</b></span> · <span>🤖 <b>${auto}/с</b></span>`;
        }

        container.style.touchAction = 'pan-y';
        container.style.webkitOverflowScrolling = 'touch';

        const availableUpgrades = this.upgrades.filter((upg) => {
            if (upg.category === 'basic' || upg.category === 'auto') return true;
            return this.isAvailable(upg) || (this.levels[upg.id] || 0) > 0;
        });

        availableUpgrades.forEach((upg) => {
            const level = this.levels[upg.id] || 0;
            const cost = this.getCost(upg.id);
            const maxed = level >= upg.maxLevel;
            const canAfford = this.canAfford(upg.id);
            const isLocked = !this.isAvailable(upg) && level === 0;

            const effectDesc = maxed ? '✅ МАКС' : this.getEffectDescription(upg, level);

            const card = document.createElement('div');
            card.className = `upgrade-card ${maxed ? 'maxed' : ''} ${isLocked ? 'locked' : ''}`;
            card.style.touchAction = 'pan-y';

            if (isLocked) {
                const lockText = this.getLockText(upg);
                card.innerHTML = `
                    <div class="upgrade-icon">🔒</div>
                    <div class="upgrade-name locked-name">${upg.name}</div>
                    <div class="upgrade-lock-text">${lockText}</div>
                    <button class="upgrade-cost-btn" disabled>🔒</button>
                `;
            } else {
                card.innerHTML = `
                    <div class="upgrade-icon">${upg.icon}</div>
                    <div class="upgrade-name">${upg.name}</div>
                    <div class="upgrade-level">Ур. ${level}/${upg.maxLevel}</div>
                    <div class="upgrade-effect">${effectDesc}</div>
                    <button class="upgrade-cost-btn ${maxed ? 'maxed-btn' : ''} ${!canAfford && !maxed ? 'disabled-btn' : ''}" ${maxed || !canAfford ? 'disabled' : ''}>
                        ${maxed ? 'МАКС' : '💰 ' + Utils.formatNumber(cost)}
                    </button>
                `;

                if (!maxed) {
                    const btn = card.querySelector('button');
                    btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        if (this.buy(upg.id)) {
                            if (this.game.audio) this.game.audio.playBuy();
                            this.renderUI();
                            this.game.saveManager.save();
                        } else {
                            if (this.game.audio) this.game.audio.playError();
                        }
                    });
                }
            }

            container.appendChild(card);
        });
    }
}
