class Layer {
    static getBiomeName(index) {
        const names = [
            'Почва',
            'Песчаник',
            'Известняк',
            'Базальт',
            'Медная жила',
            'Железный пласт',
            'Серебряный гнейс',
            'Золотая руда',
            'Рубиновая мантия',
            'Аметистовое ядро'
        ];
        const tier = Math.floor(Math.max(0, index) / 10) % names.length;
        return names[tier];
    }

    constructor(game, index, previousLayerY = null) {
        this.game = game;
        this.index = index;

        this.width = this.calcWidth(game.width);
        this.height = 80;
        this.x = game.width / 2;

        const initialDrillY = game.drill ? game.drill.y : 200;
        const drillHeight = game.drill ? game.drill.height : 200;
        if (previousLayerY !== null) {
            this.y = previousLayerY + this.height;
        } else {
            // Первый слой стоит прямо под остриём бура, чтобы первый клик сразу наносил урон
            this.y = initialDrillY + drillHeight / 2 + this.height / 2 + 4;
        }

        const depthProgress = Math.floor(index / 10) * 0.18;
        this.hardness = 1 + depthProgress;
        this.maxHealth = Math.round(10 * this.hardness);
        this.health = this.maxHealth;
        this.reward = Math.floor(40 * (1 + Math.floor(index / 10) * 0.25));

        this.color = this.generateColor();
        this.hasOreVein = (index % 5 === 2) || (index % 7 === 4);
        this.hasGoldVein = (index % 4 === 3);
        this.isDestroyed = false;

        this.hitFlash = 0;
        this.destroyProgress = 0;
        this.destroyParticles = [];
    }

    calcWidth(gameW) {
        return Math.max(280, Math.min(620, gameW * 0.66));
    }

    onResize() {
        this.x = this.game.width / 2;
        this.width = this.calcWidth(this.game.width);
    }

    generateColor() {
        const depthTier = Math.floor(this.index / 10) % 10;
        const palettes = [
            ['#7c4a26', '#8d552c', '#9e6234', '#6b3e1f'], // Почва
            ['#c26a28', '#d98236', '#b87624', '#a85a1c'], // Песчаник
            ['#64748b', '#78889e', '#526075', '#8293a8'], // Известняк
            ['#2d3748', '#3a4659', '#252f3f', '#435166'], // Базальт
            ['#a15529', '#b86835', '#8f4720', '#c47743'], // Медь
            ['#7f2f2f', '#963b3b', '#6b2525', '#a64747'], // Железо
            ['#4b6078', '#5e7691', '#3f5268', '#6f89a6'], // Серебро
            ['#b48a14', '#cca01d', '#99720e', '#dfb329'], // Золото
            ['#881337', '#9f1239', '#700f2c', '#be123c'], // Рубин
            ['#4c1d95', '#5b21b6', '#3b0764', '#6d28d9']  // Аметист
        ];
        const palette = palettes[depthTier];
        return palette[this.index % palette.length];
    }

    takeDamage(damage, dt) {
        if (this.isDestroyed) return false;

        this.health -= damage;
        this.hitFlash = 1.0;

        const particleCount = Math.min(Math.max(2, Math.floor(damage * 1.5)), 8);
        for (let i = 0; i < particleCount; i++) {
            const particleType = Math.random() > 0.65 ? 'debris' : 'chip';
            const size = particleType === 'debris' ? 3 + Math.random() * 4 : 2 + Math.random() * 3;
            this.game.createParticle(
                this.x + (Math.random() - 0.5) * this.width * 0.7,
                this.y - this.height / 2 + 4,
                particleType,
                this.color,
                size
            );
        }

        if (damage >= 3 && Math.random() < 0.4) {
            for (let i = 0; i < 3; i++) {
                this.game.createParticle(
                    this.x + (Math.random() - 0.5) * 26,
                    this.y - this.height / 2,
                    'spark',
                    '#fbbf24',
                    2 + Math.random() * 2
                );
            }
        }

        if (this.health <= 0) {
            this.destroy();
            return true;
        }
        return false;
    }

    destroy() {
        this.isDestroyed = true;
        this.destroyProgress = 0;

        const fragmentCount = 14 + Math.floor(Math.random() * 8);
        for (let i = 0; i < fragmentCount; i++) {
            const size = 5 + Math.random() * 9;
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 120;
            this.destroyParticles.push({
                x: this.x + (Math.random() - 0.5) * this.width,
                y: this.y + (Math.random() - 0.5) * this.height,
                size: size,
                color: this.color,
                velocityX: Math.cos(angle) * speed,
                velocityY: Math.sin(angle) * speed - 40,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 10,
                life: 0.9,
                decay: 0.7 + Math.random() * 0.5
            });
        }

        for (let i = 0; i < 12; i++) {
            this.game.createParticle(
                this.x + (Math.random() - 0.5) * this.width,
                this.y + (Math.random() - 0.5) * this.height,
                'dust',
                this.color,
                3 + Math.random() * 5
            );
        }

        for (let i = 0; i < 6; i++) {
            this.game.createParticle(
                this.x + (Math.random() - 0.5) * 40,
                this.y,
                'explosion',
                '#fb923c',
                8 + Math.random() * 10
            );
        }
    }

    update(dt) {
        if (this.hitFlash > 0) {
            this.hitFlash = Math.max(0, this.hitFlash - dt * 10);
        }

        if (this.isDestroyed && this.destroyParticles.length > 0) {
            this.destroyProgress += dt;
            for (let i = this.destroyParticles.length - 1; i >= 0; i--) {
                const particle = this.destroyParticles[i];
                particle.x += particle.velocityX * dt;
                particle.y += particle.velocityY * dt;
                particle.rotation += particle.rotationSpeed * dt;
                particle.life -= particle.decay * dt;
                particle.velocityY += 160 * dt;
                if (particle.life <= 0) {
                    this.destroyParticles.splice(i, 1);
                }
            }
        }
    }

    render(ctx, camera) {
        const screenY = this.y - camera.y;
        const gameHeight = this.game ? this.game.height : 1000;

        if (screenY < -200 || screenY > gameHeight + 200) {
            if (this.isDestroyed && this.destroyParticles.length > 0) {
                this.renderFragments(ctx, camera);
            }
            return;
        }

        if (this.isDestroyed) {
            if (this.destroyParticles.length > 0) {
                this.renderFragments(ctx, camera);
            }
            return;
        }

        ctx.save();

        const left = this.x - this.width / 2;
        const top = screenY - this.height / 2;

        // Градиент пласта породы
        const bgGradient = ctx.createLinearGradient(left, top, left, top + this.height);
        bgGradient.addColorStop(0, this.lightenColor(this.color, 18));
        bgGradient.addColorStop(0.5, this.color);
        bgGradient.addColorStop(1, this.darkenColor(this.color, 24));

        ctx.fillStyle = bgGradient;
        ctx.beginPath();
        ctx.roundRect(left, top + 1, this.width, this.height - 2, 8);
        ctx.fill();

        // Текстура, прожилки руды и трещины
        this.renderTexture(ctx, left, top);

        // Вспышка при ударе
        if (this.hitFlash > 0) {
            ctx.fillStyle = `rgba(255, 245, 200, ${this.hitFlash * 0.28})`;
            ctx.beginPath();
            ctx.roundRect(left, top + 1, this.width, this.height - 2, 8);
            ctx.fill();
        }

        // Полоска здоровья
        const healthPercent = Math.max(0, Math.min(1, this.health / this.maxHealth));
        const barWidth = this.width - 28;
        const barHeight = 7;
        const barX = left + 14;
        const barY = top + 9;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barWidth, barHeight, 4);
        ctx.fill();

        const hpColor = healthPercent > 0.5 ? '#4ade80' : (healthPercent > 0.25 ? '#fbbf24' : '#f87171');
        ctx.fillStyle = hpColor;
        if (barWidth * healthPercent > 2) {
            ctx.beginPath();
            ctx.roundRect(barX, barY, barWidth * healthPercent, barHeight, 4);
            ctx.fill();
        }

        const drill = this.game.drill;

        // Свет от бура на верхней грани ближайшего слоя
        if (drill && Math.abs((this.y - this.height / 2) - (drill.y + drill.height / 2)) < 90) {
            const spot = ctx.createRadialGradient(this.x, top + 2, 4, this.x, top + 2, 130);
            spot.addColorStop(0, 'rgba(125, 211, 252, 0.35)');
            spot.addColorStop(0.5, 'rgba(251, 191, 36, 0.14)');
            spot.addColorStop(1, 'transparent');
            ctx.fillStyle = spot;
            ctx.beginPath();
            ctx.roundRect(left, top + 1, this.width, this.height - 2, 8);
            ctx.fill();
        }

        // Счётчик оставшихся ударов
        const damagePerClick = drill && drill.getEffectivePower ? drill.getEffectivePower() : (drill ? drill.power : 1);
        const clicksLeft = Math.max(1, Math.ceil(this.health / Math.max(1, damagePerClick)));

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 4;
        ctx.fillText(clicksLeft.toString(), this.x, screenY + 4);
        ctx.shadowBlur = 0;

        // Метка нового биома на первом слое каждой десятки
        if (this.index % 10 === 0 && this.index > 0) {
            ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
            ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(Layer.getBiomeName(this.index).toUpperCase(), left + 16, screenY + 4);
        }

        ctx.restore();
    }

    renderFragments(ctx, camera) {
        ctx.save();
        for (const fragment of this.destroyParticles) {
            const fragmentScreenY = fragment.y - camera.y;
            const alpha = Math.max(0, fragment.life);

            ctx.save();
            ctx.translate(fragment.x, fragmentScreenY);
            ctx.rotate(fragment.rotation);
            ctx.globalAlpha = alpha;

            ctx.fillStyle = fragment.color;
            ctx.fillRect(-fragment.size / 2, -fragment.size / 2, fragment.size, fragment.size);
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
            ctx.lineWidth = 1;
            ctx.strokeRect(-fragment.size / 2, -fragment.size / 2, fragment.size, fragment.size);
            ctx.restore();
        }
        ctx.restore();
    }

    renderTexture(ctx, left, top) {
        // Слоистая волнистая полоса породы внутри блока
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.beginPath();
        ctx.moveTo(left + 6, top + 34);
        ctx.quadraticCurveTo(left + this.width * 0.3, top + 22, left + this.width * 0.6, top + 38);
        ctx.quadraticCurveTo(left + this.width * 0.85, top + 46, left + this.width - 6, top + 32);
        ctx.lineTo(left + this.width - 6, top + 52);
        ctx.quadraticCurveTo(left + this.width * 0.65, top + 62, left + this.width * 0.3, top + 48);
        ctx.lineTo(left + 6, top + 54);
        ctx.closePath();
        ctx.fill();

        // Камни и вкрапления
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        for (let i = 0; i < 12; i++) {
            const px = left + 24 + ((i * 73 + this.index * 19) % Math.max(40, this.width - 48));
            const py = top + 20 + ((i * 29 + this.index * 13) % (this.height - 32));
            const size = 2 + (i % 3);
            ctx.beginPath();
            ctx.arc(px, py, size, 0, Math.PI * 2);
            ctx.fill();
        }

        // Светящиеся кристаллы руды с бликом
        if (this.hasOreVein) {
            for (let k = 0; k < 3; k++) {
                const cx = left + 35 + ((k * 131 + this.index * 37) % Math.max(50, this.width - 70));
                const cy = top + 26 + ((k * 23) % (this.height - 38));
                const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
                g.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
                g.addColorStop(1, 'transparent');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(cx, cy, 14, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.moveTo(cx, cy - 7);
                ctx.lineTo(cx + 6, cy);
                ctx.lineTo(cx, cy + 7);
                ctx.lineTo(cx - 6, cy);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#e0f2fe';
                ctx.beginPath();
                ctx.arc(cx - 1.5, cy - 2, 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Золотые самородки
        if (this.hasGoldVein) {
            ctx.fillStyle = '#fbbf24';
            for (let k = 0; k < 2; k++) {
                const gx = left + 45 + ((k * 167 + this.index * 29) % Math.max(50, this.width - 90));
                const gy = top + 30 + ((k * 19) % (this.height - 42));
                ctx.beginPath();
                ctx.arc(gx, gy, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Трещины при повреждении
        if (this.health < this.maxHealth * 0.65) {
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.x - 30, top + 16);
            ctx.lineTo(this.x - 10, top + 38);
            ctx.lineTo(this.x - 22, top + 64);
            if (this.health < this.maxHealth * 0.35) {
                ctx.moveTo(this.x + 20, top + 18);
                ctx.lineTo(this.x + 8, top + 46);
                ctx.lineTo(this.x + 28, top + 68);
            }
            ctx.stroke();
        }

        // Светлая верхняя кромка
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(left + 8, top + 2);
        ctx.lineTo(left + this.width - 8, top + 2);
        ctx.stroke();
    }

    darkenColor(color, percent) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.max((num >> 16) - amt, 0);
        const G = Math.max((num >> 8 & 0x00FF) - amt, 0);
        const B = Math.max((num & 0x0000FF) - amt, 0);
        return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
    }

    lightenColor(color, percent) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.min((num >> 16) + amt, 255);
        const G = Math.min((num >> 8 & 0x00FF) + amt, 255);
        const B = Math.min((num & 0x0000FF) + amt, 255);
        return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
    }
}
