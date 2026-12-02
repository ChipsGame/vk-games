/* Таверна Судьбы — единый слой платформы: Яндекс Игры / ВК Игры / локально.
   Площадка определяется автоматически, одна сборка для всех. */
(function () {
  const T = globalThis.TOF;
  const KEY = 'tavern_of_fate_v2';
  const qs = new URLSearchParams(location.search);
  const isVK = qs.has('vk_app_id') || qs.has('api_id') || /vk\.com|vk\.ru|vk-apps|vkplay/.test(document.referrer);
  const isYa = !isVK && (/yandex|playhop/.test(location.hostname) || /yandex|playhop/.test(document.referrer) || qs.has('yandex'));

  const loadScript = (src) => new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  });
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const lsSet = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* приватный режим */ } };
  const withTimeout = (p, ms, v) => Promise.race([p, new Promise((r) => setTimeout(() => r(v), ms))]);

  const P = {
    name: 'local', ysdk: null, player: null, bridge: null,
    pauseFns: [], resumeFns: [],
    lastAd: Date.now(), adBusy: false,
    onPause(f) { this.pauseFns.push(f); },
    onResume(f) { this.resumeFns.push(f); },
    // Причины паузы учитываются по отдельности: игра продолжается, только когда снята последняя
    // (например, реклама закрылась, а окно всё ещё без фокуса — звук остаётся выключенным)
    reasons: new Set(),
    _pause(why = 'other') {
      const was = this.reasons.size;
      this.reasons.add(why);
      if (!was) this.pauseFns.forEach((f) => f());
    },
    _resume(why = 'other') {
      if (!this.reasons.delete(why)) return;
      if (!this.reasons.size) this.resumeFns.forEach((f) => f());
    },

    async init() {
      document.addEventListener('visibilitychange', () => { if (document.hidden) { this.flush(); this._pause('hidden'); } else this._resume('hidden'); });
      // п. 1.3 требований Яндекса: звук стоп при потере фокуса — в том числе при переходе в другое приложение,
      // когда браузер на телефоне не сообщает о скрытии вкладки
      addEventListener('blur', () => { this.flush(); this._pause('blur'); });
      addEventListener('focus', () => this._resume('blur'));
      addEventListener('pagehide', () => this._pause('hidden'));
      addEventListener('pageshow', () => { if (!document.hidden) this._resume('hidden'); });
      document.addEventListener('freeze', () => this._pause('hidden'));
      document.addEventListener('resume', () => this._resume('hidden'));
      // касание или клик по игре всегда возвращают фокус (на iOS окно может не получить событие focus)
      addEventListener('pointerdown', () => this._resume('blur'), true);
      addEventListener('pagehide', () => this.flush());
      try {
        if (isYa) {
          await loadScript('/sdk.js').catch(() => loadScript('https://yandex.ru/games/sdk/v2'));
          this.ysdk = await withTimeout(window.YaGames.init(), 6000, null);
          if (this.ysdk) {
            this.name = 'yandex';
            this.ysdk.on && this.ysdk.on('game_api_pause', () => this._pause('platform'));
            this.ysdk.on && this.ysdk.on('game_api_resume', () => this._resume('platform'));
            this.player = await withTimeout(this.ysdk.getPlayer({ scopes: false }).catch(() => null), 4000, null);
          }
        } else if (isVK) {
          await loadScript('https://unpkg.com/@vkontakte/vk-bridge@2/dist/browser.min.js');
          this.bridge = window.vkBridge;
          await withTimeout(this.bridge.send('VKWebAppInit'), 4000, null);
          this.name = 'vk';
          this.bridge.subscribe((e) => {
            const t = e.detail && e.detail.type;
            if (t === 'VKWebAppViewHide') { this.flush(); this._pause('vkhide'); }
            if (t === 'VKWebAppViewRestore') this._resume('vkhide');
          });
          this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'interstitial' }).catch(() => {});
          this.bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(() => {});
        }
      } catch (e) { console.warn('[platform] SDK недоступен, локальный режим', e); this.name = 'local'; }
      return this.name;
    },
    lang() {
      try { if (this.ysdk) return this.ysdk.environment.i18n.lang; } catch (e) {}
      const vk = qs.get('vk_language');
      if (vk) return vk;
      return (navigator.language || 'ru').slice(0, 2);
    },
    loadingReady() { try { this.ysdk && this.ysdk.features.LoadingAPI && this.ysdk.features.LoadingAPI.ready(); } catch (e) {} },
    gameplayStart() { if (this.playing) return; this.playing = true; try { this.ysdk && this.ysdk.features.GameplayAPI && this.ysdk.features.GameplayAPI.start(); } catch (e) {} },
    gameplayStop() { if (!this.playing) return; this.playing = false; try { this.ysdk && this.ysdk.features.GameplayAPI && this.ysdk.features.GameplayAPI.stop(); } catch (e) {} },

    /* Межстраничная реклама — только в логичных паузах, не чаще раза в 90 с */
    async interstitial() {
      if (this.adBusy || Date.now() - this.lastAd < 90000 || this.name === 'local') return;
      this.adBusy = true;
      const wasPlaying = this.playing; this.gameplayStop();
      try {
        if (this.ysdk) {
          await new Promise((done) => this.ysdk.adv.showFullscreenAdv({ callbacks: { onOpen: () => this._pause('ad'), onClose: () => done(), onError: () => done(), onOffline: () => done() } }));
        } else if (this.bridge) {
          this._pause('ad');
          await this.bridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' }).catch(() => {});
        }
      } catch (e) {}
      this.lastAd = Date.now(); this.adBusy = false;
      this._resume('ad');
      if (wasPlaying) this.gameplayStart();
    },
    /* Реклама за награду → true, если награда положена */
    async rewarded() {
      if (this.name === 'local') return new Promise((ok) => setTimeout(() => ok(true), 600));
      if (this.adBusy) return false;
      this.adBusy = true;
      const wasPlaying = this.playing; this.gameplayStop();
      let got = false;
      try {
        if (this.ysdk) {
          await new Promise((done) => this.ysdk.adv.showRewardedVideo({ callbacks: { onOpen: () => this._pause('ad'), onRewarded: () => (got = true), onClose: () => done(), onError: () => done() } }));
        } else if (this.bridge) {
          this._pause('ad');
          const r = await this.bridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' }).catch(() => null);
          got = !!(r && r.result);
        }
      } catch (e) {}
      this.adBusy = false; this.lastAd = Date.now();
      this._resume('ad');
      if (wasPlaying) this.gameplayStart();
      return got;
    },

    /* Сохранения: локально всегда + облако площадки; берём более свежую копию */
    save(data) {
      data.savedAt = Date.now();
      lsSet(data); // локальная копия — сразу (требование 1.9)
      this._pending = data;
      // облако — не чаще раза в 2,5 с (Яндекс) и в 30 с (ВК: лимит 1000 вызовов в час); таймер не сбрасываем,
      // иначе при непрерывной игре запись откладывалась бы бесконечно
      if (!this._saveT) {
        const gap = this.bridge ? 30000 : 2500;
        const wait = Math.max(this.bridge ? 500 : 2500, (this._lastFlush || 0) + gap - Date.now());
        this._saveT = setTimeout(() => this.flush(), wait);
      }
    },
    async flush() {
      clearTimeout(this._saveT);
      this._saveT = null;
      const data = this._pending;
      if (!data) return;
      this._pending = null;
      this._lastFlush = Date.now();
      const s = JSON.stringify(data);
      try {
        if (this.player) await this.player.setData({ save: s }, false);
        else if (this.bridge) {
          // ВК: значение ключа ≤ 2236 символов для сериализованной строки, ≤ 1000 вызовов в час на игрока.
          // Режем по 2000 и пишем только изменившиеся куски.
          const parts = s.match(/[\s\S]{1,2000}/g) || [];
          this._vkSent = this._vkSent || [];
          const jobs = [];
          parts.forEach((v, i) => { if (this._vkSent[i] !== v) jobs.push(this.bridge.send('VKWebAppStorageSet', { key: 'tof' + i, value: v }).then(() => { this._vkSent[i] = v; })); });
          if (this._vkN !== parts.length) jobs.push(this.bridge.send('VKWebAppStorageSet', { key: 'tofn', value: String(parts.length) }).then(() => { this._vkN = parts.length; }));
          await Promise.all(jobs);
        }
      } catch (e) { /* облако недоступно — локальная копия уже есть */ }
    },
    async load() {
      const local = lsGet();
      let cloud = null;
      try {
        if (this.player) {
          const d = await withTimeout(this.player.getData(['save']), 4000, null);
          if (d && d.save) cloud = JSON.parse(d.save);
        } else if (this.bridge) {
          const n = await withTimeout(this.bridge.send('VKWebAppStorageGet', { keys: ['tofn'] }), 4000, null);
          const cnt = n && n.keys && +n.keys[0].value;
          if (cnt) {
            const keys = Array.from({ length: cnt }, (_, i) => 'tof' + i);
            const r = await this.bridge.send('VKWebAppStorageGet', { keys });
            const map = Object.fromEntries(r.keys.map((k) => [k.key, k.value]));
            cloud = JSON.parse(keys.map((k) => map[k] || '').join(''));
          }
        }
      } catch (e) { cloud = null; }
      if (cloud && (!local || (cloud.savedAt || 0) > (local.savedAt || 0))) return cloud;
      return local;
    },
  };
  T.platform = P;
})();
