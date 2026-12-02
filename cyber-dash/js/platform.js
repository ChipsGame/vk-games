/* Единый слой платформы для Cyber Dash: VK Игры (VK Bridge) / Яндекс Игры / локально */
(function () {
  const SAVE_KEY = 'CyberDash_save_v2';
  const qs = new URLSearchParams(location.search);
  const isVK =
    qs.has('vk_app_id') ||
    qs.has('api_id') ||
    /vk\.com|vk\.ru|vk-apps|vkplay/.test(document.referrer);
  const isYa =
    !isVK &&
    (/yandex|playhop/.test(location.hostname) ||
      /yandex|playhop/.test(document.referrer) ||
      qs.has('yandex'));

  const storage = (() => {
    try {
      const k = '__cd_test__';
      localStorage.setItem(k, k);
      localStorage.removeItem(k);
      return localStorage;
    } catch (e) {
      const mem = {};
      return {
        getItem: (k) => (k in mem ? mem[k] : null),
        setItem: (k, v) => { mem[k] = String(v); },
        removeItem: (k) => { delete mem[k]; },
      };
    }
  })();

  const loadScript = (src) =>
    new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });

  const withTimeout = (promise, ms, fallback = null) =>
    Promise.race([promise, new Promise((r) => setTimeout(() => r(fallback), ms))]);

  const PlatformSDK = {
    name: 'local',
    ysdk: null,
    player: null,
    bridge: null,
    isReady: false,
    isAdShowing: false,
    isGameplayActive: false,
    isLoadingReadySent: false,
    lastInterstitialAt: 0,
    interstitialCooldownMs: 120000, // 2 минуты
    pauseCallbacks: [],
    resumeCallbacks: [],
    _pauseReasons: new Set(),
    _pendingSave: null,
    _saveTimer: null,
    _lastCloudFlushAt: 0,
    _vkSentChunks: [],
    _vkChunkCount: null,

    storage,

    onPause(fn) { this.pauseCallbacks.push(fn); },
    onResume(fn) { this.resumeCallbacks.push(fn); },

    _pause(reason) {
      const had = this._pauseReasons.size > 0;
      this._pauseReasons.add(reason);
      if (!had) this.pauseCallbacks.forEach((fn) => fn(reason));
    },

    _resume(reason) {
      if (!this._pauseReasons.delete(reason)) return;
      if (this._pauseReasons.size === 0) {
        this.resumeCallbacks.forEach((fn) => fn(reason));
      }
    },

    async init() {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.flush();
          this._pause('hidden');
        } else {
          this._resume('hidden');
        }
      });
      window.addEventListener('blur', () => {
        this.flush();
        this._pause('blur');
      });
      window.addEventListener('focus', () => this._resume('blur'));
      window.addEventListener('pagehide', () => {
        this.flush();
        this._pause('hidden');
      });
      window.addEventListener('pageshow', () => {
        if (!document.hidden) this._resume('hidden');
      });

      try {
        if (isVK) {
          if (typeof window.vkBridge === 'undefined') {
            await loadScript('https://unpkg.com/@vkontakte/vk-bridge@2/dist/browser.min.js');
          }
          if (window.vkBridge) {
            this.bridge = window.vkBridge;
            await withTimeout(this.bridge.send('VKWebAppInit'), 4000, null);
            this.name = 'vk';
            this.isReady = true;
            this.bridge.subscribe((e) => {
              const t = e && e.detail && e.detail.type;
              if (t === 'VKWebAppViewHide') {
                this.flush();
                this._pause('vkhide');
              } else if (t === 'VKWebAppViewRestore') {
                this._resume('vkhide');
              }
            });
            this._preloadVKAds();
          }
        } else if (isYa) {
          if (typeof window.YaGames === 'undefined') {
            await loadScript('/sdk.js').catch(() =>
              loadScript('https://yandex.ru/games/sdk/v2')
            );
          }
          if (typeof window.YaGames !== 'undefined') {
            this.ysdk = await withTimeout(window.YaGames.init(), 5000, null);
            if (this.ysdk) {
              this.name = 'yandex';
              this.isReady = true;
              if (this.ysdk.on) {
                this.ysdk.on('game_api_pause', () => this._pause('platform'));
                this.ysdk.on('game_api_resume', () => this._resume('platform'));
              }
              this.player = await withTimeout(
                this.ysdk.getPlayer({ scopes: false }).catch(() => null),
                4000,
                null
              );
            }
          }
        }
      } catch (e) {
        console.warn('[PlatformSDK] Ошибка инициализации, локальный режим:', e);
        this.name = 'local';
      }
      return this.name;
    },

    _preloadVKAds() {
      if (!this.bridge) return;
      this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'interstitial' }).catch(() => {});
      this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(() => {});
    },

    loadingReady() {
      if (this.isLoadingReadySent) return;
      this.isLoadingReadySent = true;
      try {
        if (this.ysdk && this.ysdk.features && this.ysdk.features.LoadingAPI) {
          this.ysdk.features.LoadingAPI.ready();
        }
      } catch (e) {}
    },

    gameplayStart() {
      if (this.isGameplayActive) return;
      this.isGameplayActive = true;
      try {
        if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
          this.ysdk.features.GameplayAPI.start();
        }
      } catch (e) {}
    },

    gameplayStop() {
      if (!this.isGameplayActive) return;
      this.isGameplayActive = false;
      try {
        if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
          this.ysdk.features.GameplayAPI.stop();
        }
      } catch (e) {}
    },

    async showInterstitial() {
      if (this.isAdShowing || this.name === 'local') return false;
      if (Date.now() - this.lastInterstitialAt < this.interstitialCooldownMs) return false;

      this.isAdShowing = true;
      const wasGameplay = this.isGameplayActive;
      this.gameplayStop();
      this._pause('ad');

      try {
        if (this.ysdk) {
          await new Promise((resolve) => {
            this.ysdk.adv.showFullscreenAdv({
              callbacks: {
                onClose: () => {
                  this.lastInterstitialAt = Date.now();
                  resolve();
                },
                onError: () => resolve(),
                onOffline: () => resolve(),
              },
            });
          });
        } else if (this.bridge) {
          await this.bridge
            .send('VKWebAppShowNativeAds', { ad_format: 'interstitial' })
            .catch(() => null);
          this.lastInterstitialAt = Date.now();
          this.bridge
            .send('VKWebAppCheckNativeAds', { ad_format: 'interstitial' })
            .catch(() => {});
        }
      } catch (e) {}

      this.isAdShowing = false;
      this._resume('ad');
      if (wasGameplay) this.gameplayStart();
      return true;
    },

    async showRewarded(onReward) {
      if (this.isAdShowing) return false;
      if (this.name === 'local') {
        // В локальной отладке (не на площадке) сразу выдаём тестовую награду без системного alert/confirm
        if (onReward) onReward();
        return true;
      }

      this.isAdShowing = true;
      const wasGameplay = this.isGameplayActive;
      this.gameplayStop();
      this._pause('ad');
      let rewarded = false;

      try {
        if (this.ysdk) {
          await new Promise((resolve) => {
            this.ysdk.adv.showRewardedVideo({
              callbacks: {
                onRewarded: () => {
                  rewarded = true;
                  if (onReward) onReward();
                },
                onClose: () => resolve(),
                onError: () => resolve(),
              },
            });
          });
        } else if (this.bridge) {
          const res = await this.bridge
            .send('VKWebAppShowNativeAds', { ad_format: 'reward' })
            .catch(() => null);
          if (res && res.result) {
            rewarded = true;
            if (onReward) onReward();
          }
          this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(() => {});
        }
      } catch (e) {}

      this.isAdShowing = false;
      this._resume('ad');
      if (wasGameplay) this.gameplayStart();
      return rewarded;
    },

    async setLeaderboardScore(score) {
      if (!this.ysdk) return;
      try {
        const lb = this.ysdk.leaderboards || (await this.ysdk.getLeaderboards());
        if (lb && lb.setLeaderboardScore) {
          await lb.setLeaderboardScore('distance', Math.floor(score));
        }
      } catch (e) {}
    },

    save(data) {
      const payload = Object.assign({}, data, { savedAt: Date.now() });
      try {
        storage.setItem(SAVE_KEY, JSON.stringify(payload));
      } catch (e) {}
      this._pendingSave = payload;

      if (!this.player && !this.bridge) return;
      if (!this._saveTimer) {
        const gap = this.bridge ? 30000 : 3000;
        const wait = Math.max(500, this._lastCloudFlushAt + gap - Date.now());
        this._saveTimer = setTimeout(() => this.flush(), wait);
      }
    },

    async flush() {
      if (this._saveTimer) {
        clearTimeout(this._saveTimer);
        this._saveTimer = null;
      }
      const data = this._pendingSave;
      if (!data) return;
      this._pendingSave = null;
      this._lastCloudFlushAt = Date.now();
      const raw = JSON.stringify(data);

      try {
        if (this.player) {
          await this.player.setData({ cyberDashSave: raw }, false);
        } else if (this.bridge) {
          const chunks = raw.match(/[\s\S]{1,2000}/g) || [];
          const jobs = [];
          chunks.forEach((chunk, i) => {
            if (this._vkSentChunks[i] !== chunk) {
              jobs.push(
                this.bridge
                  .send('VKWebAppStorageSet', { key: 'cd' + i, value: chunk })
                  .then(() => { this._vkSentChunks[i] = chunk; })
              );
            }
          });
          if (this._vkChunkCount !== chunks.length) {
            jobs.push(
              this.bridge
                .send('VKWebAppStorageSet', { key: 'cdn', value: String(chunks.length) })
                .then(() => { this._vkChunkCount = chunks.length; })
            );
          }
          await Promise.all(jobs);
        }
      } catch (e) {
        console.warn('[PlatformSDK] Ошибка облачного сохранения:', e);
      }
    },

    async load() {
      let localData = null;
      try {
        const raw = storage.getItem(SAVE_KEY);
        if (raw) localData = JSON.parse(raw);
      } catch (e) {}

      // Миграция со старых ключей (если игрок играл до обновления)
      if (!localData) {
        try {
          const legacyBackup = storage.getItem('CyberDash_backup');
          if (legacyBackup) {
            localData = JSON.parse(legacyBackup);
          } else if (
            storage.getItem('tcoins') ||
            storage.getItem('highScore') ||
            storage.getItem('tgems')
          ) {
            localData = {
              coins: parseInt(storage.getItem('tcoins') || '0', 10) || 0,
              gems: parseInt(storage.getItem('tgems') || '0', 10) || 0,
              highScore: parseInt(storage.getItem('highScore') || '0', 10) || 0,
              equippedSkin: storage.getItem('eq_pat') || 'cube_angel',
              ownedSkins: [],
              upgrades: {
                dash: parseInt(storage.getItem('up_dash') || '0', 10) || 0,
                mag: parseInt(storage.getItem('up_mag') || '0', 10) || 0,
                sh: parseInt(storage.getItem('up_sh') || '0', 10) || 0,
                coin: parseInt(storage.getItem('up_coin') || '0', 10) || 0,
              },
              achievements: JSON.parse(storage.getItem('CyberDashAchievements') || '[]'),
              leaderboard: JSON.parse(storage.getItem('CyberDashLeaderboard') || '[]'),
              savedAt: 1,
            };
          }
        } catch (e) {}
      }

      let cloudData = null;
      try {
        if (this.player) {
          const res = await withTimeout(
            this.player.getData(['cyberDashSave', 'coins', 'gems', 'highScore']),
            4000,
            null
          );
          if (res && res.cyberDashSave) {
            cloudData =
              typeof res.cyberDashSave === 'string'
                ? JSON.parse(res.cyberDashSave)
                : res.cyberDashSave;
          } else if (res && (res.coins || res.highScore)) {
            cloudData = res;
          }
        } else if (this.bridge) {
          const n = await withTimeout(
            this.bridge.send('VKWebAppStorageGet', { keys: ['cdn'] }),
            4000,
            null
          );
          const cnt = n && n.keys && n.keys[0] ? parseInt(n.keys[0].value, 10) || 0 : 0;
          if (cnt > 0) {
            const keys = Array.from({ length: cnt }, (_, i) => 'cd' + i);
            const r = await withTimeout(
              this.bridge.send('VKWebAppStorageGet', { keys }),
              4000,
              null
            );
            if (r && r.keys) {
              const map = Object.fromEntries(r.keys.map((k) => [k.key, k.value]));
              cloudData = JSON.parse(keys.map((k) => map[k] || '').join(''));
            }
          }
        }
      } catch (e) {
        cloudData = null;
      }

      if (cloudData && (!localData || (cloudData.savedAt || 0) >= (localData.savedAt || 0))) {
        return cloudData;
      }
      return localData;
    },
  };

  window.PlatformSDK = PlatformSDK;
})();
