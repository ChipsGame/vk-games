/**
 * СИСТЕМА СОХРАНЕНИЙ
 * Синхронизирует облачные сейвы Яндекс Игр / ВК Игр и локальный fallback
 */
class SaveManager {
    constructor(game) {
        this.game = game;
        this.saveInterval = 5;
        this.cloudMinGapMs = 4000;
        this.lastCloudSaveAt = 0;
        this.timer = 0;
        this.isYandex = false;
        this.isVK = false;
        this.player = null;
        this.bridge = null;
        this._vkSent = [];
        this._vkCount = null;
        this._pendingJson = null;
        this._cloudTimer = null;

        this.setupAutoSaveEvents();
    }

    async ensurePlayer() {
        if (this.player || this.bridge) return this.player || this.bridge;
        if (window.yandexSDK && window.yandexSDK.isReady) {
            if (window.yandexSDK.platform === 'vk' && window.yandexSDK.bridge) {
                this.bridge = window.yandexSDK.bridge;
                this.isVK = true;
                this.cloudMinGapMs = 30000; // Лимит VK Storage: до 1000 вызовов в час
                return this.bridge;
            }
            if (window.yandexSDK.player) {
                this.player = window.yandexSDK.player;
                this.isYandex = true;
                return this.player;
            }
        }
        return null;
    }

    setupAutoSaveEvents() {
        window.addEventListener('pagehide', () => {
            this.save(true);
        });
        window.addEventListener('beforeunload', () => {
            this.save(true);
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.save(true);
            }
        });
    }

    update(dt) {
        this.timer += dt;
        if (this.timer >= this.saveInterval) {
            this.save(false);
            this.timer = 0;
        }
    }

    buildPayload() {
        return {
            v: 2,
            savedAt: Date.now(),
            economy: {
                coins: this.game.economy.coins,
                ore: this.game.economy.ore,
                totalEarned: this.game.economy.totalEarned
            },
            drill: {
                depth: this.game.drill.depth,
                y: this.game.drill.y,
                totalOfflineDepth: this.game.drill.totalOfflineDepth || 0
            },
            upgrades: this.game.upgrades.levels,
            progress: {
                currentLayer: this.game.currentLayer
            },
            stats: {
                totalLayersDestroyed: this.game.currentLayer,
                playTime: Date.now()
            },
            autoDrill: this.game.autoDrill.save(),
            prestige: this.game.prestige.save(),
            dailyRewards: this.game.dailyRewards.save(),
            skins: this.game.skins.save(),
            bossSystem: this.game.bossSystem.save(),
            achievements: this.game.achievements.save(),
            audio: this.game.audio.save()
        };
    }

    async save(forceFlush = false) {
        await this.ensurePlayer();

        const jsonData = JSON.stringify(this.buildPayload());
        try {
            localStorage.setItem('drillGame_save', jsonData);
        } catch (e) {}

        if ((!this.isYandex || !this.player) && (!this.isVK || !this.bridge)) return;

        this._pendingJson = jsonData;
        const now = Date.now();
        const elapsed = now - this.lastCloudSaveAt;

        if (forceFlush || elapsed >= this.cloudMinGapMs) {
            await this._flushCloud(forceFlush);
        } else if (!this._cloudTimer) {
            this._cloudTimer = setTimeout(() => {
                this._cloudTimer = null;
                this._flushCloud(false);
            }, this.cloudMinGapMs - elapsed);
        }
    }

    async _flushCloud(immediate = false) {
        if (this._cloudTimer) {
            clearTimeout(this._cloudTimer);
            this._cloudTimer = null;
        }
        const payload = this._pendingJson;
        if (!payload) return;
        this._pendingJson = null;
        this.lastCloudSaveAt = Date.now();
        try {
            if (this.isYandex && this.player) {
                await this.player.setData({ drillGameSave: payload }, immediate);
            } else if (this.isVK && this.bridge) {
                // В VK Storage значение ключа ≤ 2236 символов в сериализованном виде
                const parts = payload.match(/[\s\S]{1,2000}/g) || [];
                const jobs = [];
                parts.forEach((v, i) => {
                    if (this._vkSent[i] !== v) {
                        jobs.push(
                            this.bridge.send('VKWebAppStorageSet', { key: 'drill' + i, value: v })
                                .then(() => { this._vkSent[i] = v; })
                        );
                    }
                });
                if (this._vkCount !== parts.length) {
                    jobs.push(
                        this.bridge.send('VKWebAppStorageSet', { key: 'drilln', value: String(parts.length) })
                            .then(() => { this._vkCount = parts.length; })
                    );
                }
                await Promise.all(jobs);
            }
        } catch (e) {
            console.warn('Ошибка облачного сохранения:', e);
        }
    }

    async load() {
        await this.ensurePlayer();

        let localData = null;
        let cloudData = null;

        try {
            const raw = localStorage.getItem('drillGame_save');
            if (raw) localData = JSON.parse(raw);
        } catch (e) {}

        if (this.isYandex && this.player) {
            try {
                const res = await Promise.race([
                    this.player.getData(['drillGameSave']),
                    new Promise((r) => setTimeout(() => r(null), 4000))
                ]);
                if (res && res.drillGameSave) {
                    cloudData = typeof res.drillGameSave === 'string'
                        ? JSON.parse(res.drillGameSave)
                        : res.drillGameSave;
                }
            } catch (e) {
                console.warn('Ошибка облачной загрузки:', e);
            }
        } else if (this.isVK && this.bridge) {
            try {
                const n = await Promise.race([
                    this.bridge.send('VKWebAppStorageGet', { keys: ['drilln'] }),
                    new Promise((r) => setTimeout(() => r(null), 4000))
                ]);
                const cnt = n && n.keys && n.keys[0] ? +n.keys[0].value : 0;
                if (cnt > 0) {
                    const keys = Array.from({ length: cnt }, (_, i) => 'drill' + i);
                    const r = await Promise.race([
                        this.bridge.send('VKWebAppStorageGet', { keys }),
                        new Promise((r) => setTimeout(() => r(null), 4000))
                    ]);
                    if (r && r.keys) {
                        const map = Object.fromEntries(r.keys.map((k) => [k.key, k.value]));
                        cloudData = JSON.parse(keys.map((k) => map[k] || '').join(''));
                    }
                }
            } catch (e) {
                console.warn('Ошибка облачной загрузки VK:', e);
            }
        }

        let data = localData;
        if (cloudData && (!localData || (cloudData.savedAt || 0) >= (localData.savedAt || 0))) {
            data = cloudData;
        }

        if (!data) return;

        try {
            if (data.economy) {
                this.game.economy.coins = data.economy.coins || 0;
                this.game.economy.ore = data.economy.ore || 0;
                this.game.economy.totalEarned = data.economy.totalEarned || 0;
            }

            if (data.upgrades) {
                Object.assign(this.game.upgrades.levels, data.upgrades);
                Object.keys(data.upgrades).forEach((id) => {
                    this.game.upgrades.applyUpgrade(id);
                });
            }

            if (data.progress) {
                this.game.currentLayer = data.progress.currentLayer || 0;
            }

            if (data.drill) {
                const startY = this.game.drill.y || 200;
                this.game.drill.y = data.drill.y || startY;
                this.game.drill.targetY = this.game.drill.y;
                this.game.drill.depth = data.drill.depth || 0;
                this.game.drill.totalOfflineDepth = data.drill.totalOfflineDepth || 0;
            }

            if (data.autoDrill && this.game.autoDrill) this.game.autoDrill.load(data.autoDrill);
            if (data.prestige && this.game.prestige) this.game.prestige.load(data.prestige);
            if (data.dailyRewards && this.game.dailyRewards) this.game.dailyRewards.load(data.dailyRewards);
            if (data.skins && this.game.skins) this.game.skins.load(data.skins);
            if (data.bossSystem && this.game.bossSystem) this.game.bossSystem.load(data.bossSystem);
            if (data.achievements && this.game.achievements) this.game.achievements.load(data.achievements);
            if (data.audio && this.game.audio) this.game.audio.load(data.audio);
        } catch (e) {
            console.error('Ошибка разбора сохранения:', e);
        }
    }
}
