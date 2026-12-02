/**
 * СИСТЕМА ЛОКАЛИЗАЦИИ (Яндекс Игры п. 2.14)
 */
class LocalizationManager {
    constructor() {
        this.currentLang = 'ru';
        this.translations = {
            ru: {
                title: "Бур в Недра",
                depthUnit: "м",
                cps: "клик/с",
                upgradesTitle: "🔧 Улучшения",
                achievementsTitle: "🏆 Достижения",
                btnUpgrades: "Улучшения",
                btnAchievements: "Достижения",
                btnSettings: "Настройки",
                btnAd: "Реклама за награду",
                pauseTitle: "⏸️ ПАУЗА",
                pauseHint: "Нажмите ▶️ чтобы продолжить"
            },
            en: {
                title: "Drill to the Core: Space Miner",
                depthUnit: "m",
                cps: "click/s",
                upgradesTitle: "🔧 Upgrades",
                achievementsTitle: "🏆 Achievements",
                btnUpgrades: "Upgrades",
                btnAchievements: "Achievements",
                btnSettings: "Settings",
                btnAd: "Reward Ad",
                pauseTitle: "⏸️ PAUSED",
                pauseHint: "Press ▶️ to continue"
            }
        };
    }

    init() {
        let lang = 'ru';
        
        // 1. Проверяем язык через Yandex SDK
        if (window.yandexSDK && typeof window.yandexSDK.getLanguage === 'function') {
            lang = window.yandexSDK.getLanguage();
        }

        // 2. Если SDK еще не готов, проверяем параметры URL (?lang=en)
        if (!lang || lang === 'ru') {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.has('lang')) {
                lang = urlParams.get('lang');
            }
        }

        this.setLanguage(lang);
    }

    setLanguage(lang) {
        // Поддерживаем 'ru', все остальные языки по умолчанию получают 'en'
        const code = (lang || '').toLowerCase();
        this.currentLang = (code === 'ru' || code === 'be' || code === 'uk' || code === 'kk') ? 'ru' : 'en';
        document.documentElement.lang = this.currentLang;
        this.applyToDOM();
    }

    t(key) {
        return this.translations[this.currentLang]?.[key] || this.translations['ru'][key] || key;
    }

    applyToDOM() {
        document.title = this.t('title');

        const btnUpgrades = document.getElementById('btn-upgrades');
        if (btnUpgrades) btnUpgrades.title = this.t('btnUpgrades');

        const btnAchievements = document.getElementById('btn-achievements');
        if (btnAchievements) btnAchievements.title = this.t('btnAchievements');

        const btnSettings = document.getElementById('btn-settings');
        if (btnSettings) btnSettings.title = this.t('btnSettings');

        const btnAd = document.getElementById('btn-ad');
        if (btnAd) btnAd.title = this.t('btnAd');

        const upgradesHeader = document.querySelector('#modal-upgrades h2');
        if (upgradesHeader) upgradesHeader.innerText = this.t('upgradesTitle');

        const achievementsHeader = document.querySelector('#modal-achievements h2');
        if (achievementsHeader) achievementsHeader.innerText = this.t('achievementsTitle');

        const pauseTitle = document.querySelector('.pause-title');
        if (pauseTitle) pauseTitle.innerText = this.t('pauseTitle');

        const pauseHint = document.querySelector('.pause-hint');
        if (pauseHint) pauseHint.innerText = this.t('pauseHint');
    }
}

window.i18n = new LocalizationManager();