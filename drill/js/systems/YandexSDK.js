/**
 * ЕДИНЫЙ СЛОЙ ПЛАТФОРМЫ: ЯНДЕКС ИГРЫ SDK v2 / ВК ИГРЫ (VK Bridge)
 */
class YandexSDK {
    constructor() {
        this.platform = 'local';
        this.ysdk = null;
        this.player = null;
        this.bridge = null;
        this.isReady = false;
        this.isGameReadyCalled = false;
        this.isGameplayActive = false;

        this.adTimer = 0;
        this.adInterval = 180; // 3 минуты кулдауна
        this.isAdShowing = false;
        this._initPromise = null;
    }

    _isVKEnv() {
        const qs = new URLSearchParams(window.location.search);
        return qs.has('vk_app_id') ||
               qs.has('api_id') ||
               /vk\.com|vk\.ru|vk-apps|vkplay/.test(document.referrer);
    }

    _isYandexEnv() {
        if (this._isVKEnv()) return false;
        const qs = new URLSearchParams(window.location.search);
        return /yandex|playhop/.test(window.location.hostname) ||
               /yandex|playhop/.test(document.referrer) ||
               qs.has('yandex');
    }

    _loadScript(src) {
        return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = true;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
    }

    _withTimeout(promise, ms, fallback = null) {
        return Promise.race([
            promise,
            new Promise((resolve) => setTimeout(() => resolve(fallback), ms))
        ]);
    }

    async init() {
        if (this._initPromise) return this._initPromise;
        this._initPromise = this._doInit();
        return this._initPromise;
    }

    async _doInit() {
        if (this._isVKEnv()) {
            return this._initVK();
        }

        if (!this._isYandexEnv() && typeof YaGames === 'undefined') {
            if (window.i18n) window.i18n.init();
            return false;
        }

        try {
            if (typeof YaGames === 'undefined') {
                await this._loadScript('/sdk.js').catch(() => this._loadScript('https://yandex.ru/games/sdk/v2'));
            }
            if (typeof YaGames === 'undefined') {
                if (window.i18n) window.i18n.init();
                return false;
            }

            this.ysdk = await this._withTimeout(YaGames.init(), 5000, null);
            if (!this.ysdk) {
                if (window.i18n) window.i18n.init();
                return false;
            }

            window.ysdk = this.ysdk;
            this.platform = 'yandex';
            this.isReady = true;

            if (window.i18n) {
                window.i18n.init();
            }

            try {
                this.player = await this._withTimeout(this.ysdk.getPlayer({ scopes: false }), 4000, null);
            } catch (err) {
                console.warn('Гостевой режим игрока:', err);
                this.player = null;
            }

            this.setupLifecycleHandlers();
            return true;
        } catch (e) {
            if (window.i18n) window.i18n.init();
            return false;
        }
    }

    async _initVK() {
        try {
            if (typeof window.vkBridge === 'undefined') {
                await this._loadScript('https://unpkg.com/@vkontakte/vk-bridge@2/dist/browser.min.js');
            }
            if (!window.vkBridge) {
                if (window.i18n) window.i18n.init();
                return false;
            }

            this.bridge = window.vkBridge;
            await this._withTimeout(this.bridge.send('VKWebAppInit'), 4000, null);
            this.platform = 'vk';
            this.isReady = true;

            if (window.i18n) {
                window.i18n.init();
            }

            this.bridge.subscribe((e) => {
                const type = e && e.detail && e.detail.type;
                if (type === 'VKWebAppViewHide') {
                    this.gameplayStop();
                    if (window.game) {
                        if (window.game.saveManager) window.game.saveManager.save(true);
                        window.game.systemPause();
                    }
                } else if (type === 'VKWebAppViewRestore') {
                    if (window.game) {
                        window.game.systemResume();
                    }
                }
            });

            this._preloadVKAds();
            return true;
        } catch (e) {
            console.warn('VK Bridge init error:', e);
            if (window.i18n) window.i18n.init();
            return false;
        }
    }

    _preloadVKAds() {
        if (!this.bridge) return;
        this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'interstitial' }).catch(() => {});
        this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(() => {});
    }

    gameReady() {
        if (this.isGameReadyCalled) return;
        try {
            if (this.ysdk && this.ysdk.features && this.ysdk.features.LoadingAPI) {
                this.ysdk.features.LoadingAPI.ready();
                this.isGameReadyCalled = true;
            } else if (this.platform === 'vk') {
                this.isGameReadyCalled = true;
            }
        } catch (e) {}
    }

    gameplayStart() {
        if (this.isGameplayActive) return;
        this.isGameplayActive = true;
        try {
            if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
                this.ysdk.features.GameplayAPI.start();
            }
        } catch (e) {}
    }

    gameplayStop() {
        if (!this.isGameplayActive) return;
        this.isGameplayActive = false;
        try {
            if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
                this.ysdk.features.GameplayAPI.stop();
            }
        } catch (e) {}
    }

    setupLifecycleHandlers() {
        if (!this.ysdk || !this.ysdk.on) return;

        this.ysdk.on('game_api_pause', () => {
            this.gameplayStop();
            if (window.game) {
                window.game.systemPause();
            }
        });

        this.ysdk.on('game_api_resume', () => {
            if (window.game) {
                window.game.systemResume();
            }
        });
    }

    async showFullscreenAd() {
        if (!this.isReady || this.isAdShowing) return false;
        if (this.adTimer < this.adInterval) return false;

        this.isAdShowing = true;
        const wasPlaying = this.isGameplayActive;
        this.gameplayStop();

        try {
            if (this.ysdk) {
                await new Promise((resolve) => {
                    this.ysdk.adv.showFullscreenAdv({
                        callbacks: {
                            onOpen: () => {
                                if (window.game) window.game.systemPause();
                            },
                            onClose: () => {
                                this.adTimer = 0;
                                resolve();
                            },
                            onError: () => resolve(),
                            onOffline: () => resolve()
                        }
                    });
                });
            } else if (this.platform === 'vk' && this.bridge) {
                if (window.game) window.game.systemPause();
                await this.bridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' }).catch(() => null);
                this.adTimer = 0;
                this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'interstitial' }).catch(() => {});
            }
        } catch (e) {}

        this.isAdShowing = false;
        if (window.game) window.game.systemResume();
        if (wasPlaying && window.game && !window.game.isPaused) {
            this.gameplayStart();
        }
        return true;
    }

    async showRewardedAd(onReward) {
        if (!this.isReady || this.isAdShowing) return false;

        this.isAdShowing = true;
        const wasPlaying = this.isGameplayActive;
        this.gameplayStop();
        let rewardReceived = false;

        try {
            if (this.ysdk) {
                await new Promise((resolve) => {
                    this.ysdk.adv.showRewardedVideo({
                        callbacks: {
                            onOpen: () => {
                                if (window.game) window.game.systemPause();
                            },
                            onRewarded: () => {
                                rewardReceived = true;
                                if (onReward) onReward();
                            },
                            onClose: () => resolve(),
                            onError: () => resolve()
                        }
                    });
                });
            } else if (this.platform === 'vk' && this.bridge) {
                if (window.game) window.game.systemPause();
                const res = await this.bridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' }).catch(() => null);
                if (res && res.result) {
                    rewardReceived = true;
                    if (onReward) onReward();
                }
                this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(() => {});
            }
        } catch (e) {}

        this.isAdShowing = false;
        if (window.game) window.game.systemResume();
        if (wasPlaying && window.game && !window.game.isPaused) {
            this.gameplayStart();
        }
        return rewardReceived;
    }

    async enterFullscreen() {
        if (!this.isReady) return;
        try {
            if (document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
        } catch (e) {}
    }

    update(dt) {
        this.adTimer += dt;
    }

    async setLeaderboardScore(score) {
        if (!this.isReady || !this.ysdk) return;
        try {
            const lb = await this.ysdk.getLeaderboards();
            await lb.setLeaderboardScore('depth', Math.floor(score));
        } catch (e) {}
    }

    getLanguage() {
        if (this.platform === 'vk') {
            const qs = new URLSearchParams(window.location.search);
            return qs.get('vk_language') || 'ru';
        }
        if (!this.ysdk || !this.ysdk.environment || !this.ysdk.environment.i18n) {
            return 'ru';
        }
        return this.ysdk.environment.i18n.lang || 'ru';
    }
}

window.yandexSDK = new YandexSDK();
