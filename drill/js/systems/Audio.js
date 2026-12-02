/**
 * СИСТЕМА ЗВУКОВ
 * - SFX и фоновая музыка работают исключительно через Web Audio API
 * - Никаких HTML5 <audio> элементов, чтобы не появлялись системные медиа-плееры и шторки
 */
class AudioSystem {
    constructor(game) {
        this.game = game;
        this.enabled = true;
        this.musicEnabled = true;
        this.sfxEnabled = true;
        this.volume = 0.5;
        this.musicVolume = 0.3;
        this.sfxVolume = 1.0;
        
        // Web Audio API контекст
        this.audioContext = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        
        // Web Audio буфер и нода для музыки
        this.musicBuffer = null;
        this.musicSource = null;
        this.musicStartTime = 0;
        this.musicPauseOffset = 0;
        this.isMusicLoading = false;
        this.isMusicPlaying = false;
        this.musicWasPlayingBeforePause = false;
        
        this.hasUserInteraction = false;
        
        this.init();
        this.setupVisibilityHandler();
    }
    
    init() {
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContextClass();
            
            this.masterGain = this.audioContext.createGain();
            this.musicGain = this.audioContext.createGain();
            this.sfxGain = this.audioContext.createGain();
            
            this.musicGain.connect(this.masterGain);
            this.sfxGain.connect(this.masterGain);
            this.masterGain.connect(this.audioContext.destination);
            
            this.masterGain.gain.value = this.volume;
            this.musicGain.gain.value = this.musicEnabled ? this.musicVolume : 0;
            this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
            
            // Гарантированно отключаем MediaSession
            if ('mediaSession' in navigator) {
                navigator.mediaSession.metadata = null;
                navigator.mediaSession.playbackState = 'none';
            }
        } catch (e) {
            this.enabled = false;
        }
    }
    
    setupVisibilityHandler() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.musicWasPlayingBeforePause = this.isMusicPlaying;
                this.pauseMusic();
                if (this.audioContext && this.audioContext.state === 'running') {
                    this.audioContext.suspend();
                }
            } else {
                const sysPaused = (window.yandexSDK && window.yandexSDK.isAdShowing) ||
                                  (this.game && this.game.isPaused);
                if (sysPaused) return;
                if (this.audioContext && this.audioContext.state === 'suspended') {
                    this.audioContext.resume();
                }
                if (this.musicWasPlayingBeforePause && this.musicEnabled) {
                    this.resumeMusic();
                }
            }
        });
    }
    
    toggleSfx() {
        this.sfxEnabled = !this.sfxEnabled;
        if (this.sfxGain) {
            this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
        }
        return this.sfxEnabled;
    }
    
    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (this.musicGain) {
            this.musicGain.gain.value = this.musicEnabled ? this.musicVolume : 0;
        }
        
        if (this.musicEnabled) {
            if (!this.isMusicPlaying) {
                this.playBackgroundMusic();
            }
        } else {
            this.pauseMusic();
        }
        
        return this.musicEnabled;
    }
    
    setVolume(vol) {
        this.volume = Math.max(0, Math.min(1, vol));
        if (this.masterGain) {
            this.masterGain.gain.value = this.volume;
        }
    }
    
    setSfxVolume(vol) {
        this.sfxVolume = Math.max(0, Math.min(1, vol));
        if (this.sfxGain) {
            this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
        }
    }
    
    setMusicVolume(vol) {
        this.musicVolume = Math.max(0, Math.min(1, vol));
        if (this.musicGain) {
            this.musicGain.gain.value = this.musicEnabled ? this.musicVolume : 0;
        }
    }
    
    // === SFX ===
    playClick() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);
        
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        
        osc.connect(gain);
        gain.connect(this.sfxGain);
        
        osc.start(now);
        osc.stop(now + 0.08);
    }
    
    playCrit() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.03;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.2 - i * 0.03, startTime + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.12);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.12);
        });
    }
    
    playSuper() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.025;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.22, startTime + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.1);
        });
    }
    
    playLayerBreak() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.35, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.25);
    }
    
    playCoin() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [1046.5, 1318.5].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.04;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.18, startTime + 0.005);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.08);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.08);
        });
    }
    
    playOre() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [783.99, 987.77].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.05;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.2, startTime + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.1);
        });
    }
    
    playBuy() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.03;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.2 - i * 0.02, startTime + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.15);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.15);
        });
    }
    
    playMenuOpen() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(500, now + 0.12);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.12);
    }
    
    playMenuClose() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(500, now);
        osc.frequency.exponentialRampToValueAtTime(350, now + 0.1);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.1);
    }
    
    playButtonClick() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.08);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.08);
    }
    
    playButtonHover() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(1000, now + 0.05);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.05);
    }
    
    playToggle() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.exponentialRampToValueAtTime(550, now + 0.06);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.06);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.06);
    }
    
    playSlider() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(250, now + 0.03);
        gain.gain.value = 0.05;
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.03);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.03);
    }
    
    playError() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.15);
    }
    
    playSuccess() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.04;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.2 - i * 0.03, startTime + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.15);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.15);
        });
    }
    
    playAchievement() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.05;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.4);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.4);
        });
    }
    
    playBossAppear() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 493.88, 466.16, 440, 415.3, 392, 369.99, 349.23].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.08;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.18, startTime + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.2);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.2);
        });
    }
    
    playBossHit() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.12);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.12);
    }
    
    playBossWin() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.04;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.2, startTime + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.35);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.35);
        });
    }
    
    playPrestige() {
        if (!this.enabled || !this.sfxEnabled || !this.audioContext) return;
        const now = this.audioContext.currentTime;
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((freq, i) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const startTime = now + i * 0.06;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.22, startTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.5);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(startTime);
            osc.stop(startTime + 0.5);
        });
    }

    // === ФОНОВАЯ МУЗЫКА ЧЕРЕЗ WEB AUDIO ===
    async playBackgroundMusic() {
        if (!this.enabled || !this.musicEnabled || !this.audioContext) return;
        
        if (!this.musicBuffer && !this.isMusicLoading) {
            this.isMusicLoading = true;
            try {
                const response = await fetch('audio/background.ogg');
                const arrayBuffer = await response.arrayBuffer();
                this.musicBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            } catch (err) {
                console.warn('Не удалось загрузить background.ogg через Web Audio:', err);
            } finally {
                this.isMusicLoading = false;
            }
        }
        
        if (this.musicBuffer) {
            this.startMusicSource(this.musicPauseOffset);
        }
    }
    
    startMusicSource(offset = 0) {
        if (!this.audioContext || !this.musicBuffer) return;
        this.stopMusicSource();
        
        const source = this.audioContext.createBufferSource();
        source.buffer = this.musicBuffer;
        source.loop = true;
        source.connect(this.musicGain);
        
        const duration = this.musicBuffer.duration;
        const safeOffset = duration > 0 ? (offset % duration) : 0;
        
        source.start(0, safeOffset);
        this.musicSource = source;
        this.musicStartTime = this.audioContext.currentTime - safeOffset;
        this.isMusicPlaying = true;
    }
    
    stopMusicSource() {
        if (this.musicSource) {
            try {
                this.musicSource.stop();
                this.musicSource.disconnect();
            } catch (e) {}
            this.musicSource = null;
        }
        this.isMusicPlaying = false;
    }
    
    pauseMusic() {
        if (this.isMusicPlaying && this.audioContext) {
            this.musicPauseOffset = this.audioContext.currentTime - this.musicStartTime;
            this.stopMusicSource();
        }
    }
    
    resumeMusic() {
        if (this.musicEnabled && !this.isMusicPlaying && this.musicBuffer) {
            this.startMusicSource(this.musicPauseOffset);
        }
    }
    
    resume() {
        this.hasUserInteraction = true;
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        if (this.musicEnabled && !this.isMusicPlaying) {
            this.playBackgroundMusic();
        }
    }
    
    pauseForAd() {
        this.musicWasPlayingBeforePause = this.isMusicPlaying;
        this.pauseMusic();
        if (this.audioContext && this.audioContext.state === 'running') {
            this.audioContext.suspend();
        }
    }
    
    resumeAfterAd() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        if (this.musicWasPlayingBeforePause && this.musicEnabled) {
            this.resumeMusic();
        }
    }
    
    save() {
        return {
            sfxEnabled: this.sfxEnabled,
            musicEnabled: this.musicEnabled,
            sfxVolume: this.sfxVolume,
            musicVolume: this.musicVolume,
            volume: this.volume
        };
    }
    
    load(data) {
        if (!data) return;
        this.sfxEnabled = data.sfxEnabled !== false;
        this.musicEnabled = data.musicEnabled !== false;
        this.sfxVolume = data.sfxVolume !== undefined ? data.sfxVolume : 1.0;
        this.musicVolume = data.musicVolume !== undefined ? data.musicVolume : 0.3;
        this.volume = data.volume || 0.5;
        
        if (this.masterGain) this.masterGain.gain.value = this.volume;
        if (this.sfxGain) this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
        if (this.musicGain) this.musicGain.gain.value = this.musicEnabled ? this.musicVolume : 0;
    }
}