class Economy {
    constructor() {
        this.coins = 0;
        this.ore = 0;
        this.totalEarned = 0;

        this.prestigeCoinMultiplier = 1;
        this.upgradeCoinMultiplier = 1;
        this.tempCoinMultiplier = 1;
        this.coinMultiplier = 1;

        this.oreChance = 0.1; // Базовый шанс руды (10%)
        this.doubleRewardChance = 0;
    }

    recalcCoinMultiplier() {
        this.coinMultiplier = this.prestigeCoinMultiplier * this.upgradeCoinMultiplier * this.tempCoinMultiplier;
        return this.coinMultiplier;
    }

    getEffectiveCoinMultiplier() {
        return this.recalcCoinMultiplier();
    }

    addCoins(amount) {
        this.coins += amount;
        this.totalEarned += amount;

        if (window.game && window.game.achievements) {
            window.game.achievements.onCoinsEarned(amount);
        }
    }

    spendCoins(amount) {
        if (this.coins >= amount) {
            this.coins -= amount;
            return true;
        }
        return false;
    }

    addOre(amount) {
        this.ore += amount;

        if (window.game && window.game.achievements) {
            window.game.achievements.onOreCollected(amount);
        }
    }

    spendOre(amount) {
        if (this.ore >= amount) {
            this.ore -= amount;
            return true;
        }
        return false;
    }
}
