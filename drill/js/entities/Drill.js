class Drill {
    constructor(game) {
        this.game = game;
        this.x = game.width / 2;

        this.y = 200;
        this.height = 200;
        this.width = 120;

        this.basePower = 1;
        this.baseSpeed = 100;
        this.baseTemperature = 0;
        this.maxTemperature = 100;

        this.upgradePowerMultiplier = 1;
        this.upgradeSpeedMultiplier = 1;
        this.prestigePowerMultiplier = 1;
        this.prestigeSpeedMultiplier = 1;
        this.tempPowerMultiplier = 1;
        this.tempSpeedMultiplier = 1;

        this.power = this.basePower;
        this.speed = this.baseSpeed;
        this.temperature = 0;
        this.depth = 0;
        this.totalOfflineDepth = 0;
        this.coolingEfficiency = 1;

        this.critChance = 0;
        this.superStrikeEnabled = false;
        this.clickCounter = 0;

        this.isDrilling = false;
        this.rotation = 0;
        this.targetY = this.y;

        this.shakeIntensity = 0;
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
        this.shakeTime = 0;

        this.drillBitRotation = 0;
        this.drillBitSpeed = 15;
        this.drillGlowPhase = 0;
        this.thrusterPulse = 0;
        this.autoPulse = 0;

        this.color = '#888';
        this.tipColor = '#ff6b6b';
    }

    recalcStats() {
        this.power = this.basePower * this.upgradePowerMultiplier * this.prestigePowerMultiplier * this.tempPowerMultiplier;
        this.speed = this.baseSpeed * this.upgradeSpeedMultiplier * this.prestigeSpeedMultiplier * this.tempSpeedMultiplier;
    }

    getEffectivePower() {
        this.recalcStats();
        return this.power;
    }

    getEffectiveSpeed() {
        this.recalcStats();
        return this.speed;
    }

    onResize() {
        this.x = this.game.width / 2;
    }

    update(dt) {
        const justClicked = this.game.input.isPressed && !this.isDrilling;
        this.isDrilling = this.game.input.isPressed;

        if (this.thrusterPulse > 0) this.thrusterPulse = Math.max(0, this.thrusterPulse - dt * 4);
        if (this.autoPulse > 0) this.autoPulse = Math.max(0, this.autoPulse - dt * 4);

        const active = this.isDrilling || this.thrusterPulse > 0.2 || this.autoPulse > 0.2;
        const targetSpeed = active ? 28 : 8;
        this.drillBitSpeed += (targetSpeed - this.drillBitSpeed) * 0.14;
        this.drillBitRotation -= this.drillBitSpeed * dt;
        this.drillGlowPhase += dt * 3;

        if (active) {
            this.shakeIntensity = 0.7;
            this.shakeTime += dt * 24;
            this.shakeOffsetX = Math.sin(this.shakeTime * 1.7) * this.shakeIntensity * 2.5;
            this.shakeOffsetY = Math.cos(this.shakeTime * 1.3) * this.shakeIntensity * 1.8;
        } else {
            this.shakeIntensity *= 0.85;
            this.shakeOffsetX *= 0.85;
            this.shakeOffsetY *= 0.85;
        }

        if (justClicked) {
            this.clickCounter++;
            this.thrusterPulse = 1.0;

            const isSuperStrike = this.superStrikeEnabled && (this.clickCounter % 10 === 0);
            const isCrit = Math.random() < this.critChance;

            if (this.game.achievements && this.game.achievements.onCritHit) {
                this.game.achievements.onCritHit(isCrit);
            }

            if (this.game.audio) {
                if (isCrit) this.game.audio.playCrit();
                else if (isSuperStrike) this.game.audio.playSuper();
            }

            const clickPower = this.getEffectiveSpeed() * 0.05;
            this.targetY += clickPower;
            this.rotation += 0.5;

            this.checkCollisions(dt, isCrit, isSuperStrike);
            this.onClickEffect(isCrit, isSuperStrike);

            if (isCrit || isSuperStrike) {
                this.game.input.triggerCritEffect(isCrit, isSuperStrike);
                this.game.triggerShake(isCrit ? 7 : 4, 0.12);
            }
        }

        this.y += (this.targetY - this.y) * 0.18;
        this.depth = Math.max(this.depth, Math.max(0, (this.y - 200) / 10));

        const targetCameraY = this.y - this.game.height * (this.game.height > this.game.width ? 0.34 : 0.28);
        this.game.camera.y += (targetCameraY - this.game.camera.y) * 0.12;

        if (active && Math.random() < 0.35) {
            this.game.createParticle(
                this.x + (Math.random() - 0.5) * 44,
                this.y + 96,
                'dust',
                '#92400e',
                3 + Math.random() * 4
            );
        }
    }

    checkCollisions(dt, isCrit = false, isSuperStrike = false) {
        const drillBottom = this.y + this.height / 2;
        const visibleLayers = this.game.visibleLayers || this.game.layers;

        let targetLayer = null;
        let minDistance = Infinity;

        for (let layer of visibleLayers) {
            if (layer.isDestroyed) continue;
            const layerTop = layer.y - layer.height / 2;
            const distance = layerTop - drillBottom;
            if (distance < minDistance && distance > -this.height) {
                minDistance = distance;
                targetLayer = layer;
            }
        }

        if (targetLayer) {
            const layerTop = targetLayer.y - targetLayer.height / 2;
            const layerBottom = targetLayer.y + targetLayer.height / 2;

            if (drillBottom >= layerTop - 8 && drillBottom <= layerBottom + 24) {
                if (isCrit) {
                    targetLayer.health = 0;
                    targetLayer.destroy();
                    this.onLayerDestroyed(targetLayer, true);
                    return;
                }

                let damage = this.getEffectivePower();
                if (isSuperStrike) damage *= 2;

                const destroyed = targetLayer.takeDamage(damage, dt);
                if (destroyed) {
                    this.onLayerDestroyed(targetLayer, false);
                } else {
                    this.targetY = layerTop - this.height / 2;
                }
            }
        }
    }

    fallToNextLayer() {
        const visibleLayers = this.game.visibleLayers || this.game.layers;
        for (let layer of visibleLayers) {
            if (layer.isDestroyed) continue;
            const layerTop = layer.y - layer.height / 2;
            if (layerTop > this.y) {
                this.targetY = layerTop - this.height / 2;
                this.y = this.targetY;
                break;
            }
        }
    }

    onLayerDestroyed(layer, wasCrit = false) {
        if (this.game.audio) this.game.audio.playLayerBreak();
        this.game.triggerShake(4, 0.09);

        let reward = layer.reward * this.game.economy.getEffectiveCoinMultiplier();
        if (Math.random() < this.game.economy.doubleRewardChance) {
            reward *= 2;
            for (let i = 0; i < 6; i++) {
                this.game.createParticle(
                    layer.x + (Math.random() - 0.5) * 60,
                    layer.y - 30,
                    'spark',
                    '#ffd700',
                    4 + Math.random() * 4
                );
            }
        }

        const finalReward = Math.max(1, Math.floor(reward));
        this.game.economy.addCoins(finalReward);

        if (this.game.audio && finalReward > 0) this.game.audio.playCoin();
        if (this.game.floatingText) {
            this.game.floatingText.addCoins(layer.x, layer.y - 10, finalReward, wasCrit);
        }

        if (Math.random() < this.game.economy.oreChance || layer.hasOreVein && Math.random() < 0.35) {
            this.game.economy.addOre(1);
            if (this.game.audio) this.game.audio.playOre();
            if (this.game.floatingText) {
                this.game.floatingText.addOre(layer.x + 30, layer.y - 40, 1);
            }
        }

        for (let i = 0; i < 8; i++) {
            this.game.createParticle(
                layer.x + (Math.random() - 0.5) * layer.width * 0.8,
                layer.y,
                'debris',
                layer.color,
                4 + Math.random() * 7
            );
        }

        this.game.currentLayer = Math.max(this.game.currentLayer, layer.index + 1);
        this.fallToNextLayer();
    }

    onClickEffect(isCrit = false, isSuperStrike = false) {
        let particleCount = 4;
        let sparkCount = 4;
        let sparkColor = '#fbbf24';

        if (isCrit) {
            particleCount = 12;
            sparkCount = 10;
            sparkColor = '#ff4444';
            if (this.game.floatingText) this.game.floatingText.addCrit(this.x, this.y - 60);
        } else if (isSuperStrike) {
            particleCount = 8;
            sparkCount = 8;
            sparkColor = '#38bdf8';
            if (this.game.floatingText) this.game.floatingText.addSuper(this.x, this.y - 60);
        }

        for (let i = 0; i < particleCount; i++) {
            this.game.createParticle(
                this.x + (Math.random() - 0.5) * 36,
                this.y + 92,
                'dust',
                isCrit ? '#ef4444' : '#a16207',
                3 + Math.random() * 4
            );
        }

        for (let i = 0; i < sparkCount; i++) {
            this.game.createParticle(
                this.x + (Math.random() - 0.5) * 26,
                this.y + 98,
                'spark',
                sparkColor,
                2 + Math.random() * 3
            );
        }
    }

    render(ctx, camera) {
        const screenY = this.y - camera.y;

        let skinId = 'default';
        let colors = {
            body: '#718096',
            cabin: '#2d3748',
            drill: '#a0aec0',
            window: '#4299e1'
        };

        try {
            if (this.game.skins && this.game.skins.getColors) {
                skinId = this.game.skins.currentSkin || 'default';
                colors = this.game.skins.getColors();
            }
        } catch (e) {}

        const bodyWidth = 74;
        const bodyHeight = 122;
        const drillLength = 52;

        ctx.save();
        ctx.translate(this.x + this.shakeOffsetX, screenY + this.shakeOffsetY);

        // Реактивное пламя двигателя сверху бура
        const flame = Math.max(this.thrusterPulse, this.autoPulse * 0.7);
        if (flame > 0.05) {
            const fh = 24 + flame * 32 + Math.sin(Date.now() * 0.05) * 6;
            const grad = ctx.createLinearGradient(0, -bodyHeight / 2, 0, -bodyHeight / 2 - fh);
            grad.addColorStop(0, 'rgba(56, 189, 248, 0.95)');
            grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.85)');
            grad.addColorStop(1, 'transparent');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(-18, -bodyHeight / 2);
            ctx.lineTo(0, -bodyHeight / 2 - fh);
            ctx.lineTo(18, -bodyHeight / 2);
            ctx.closePath();
            ctx.fill();
        }

        // Конус прожектора бура вниз на породу
        const beamGrad = ctx.createLinearGradient(0, bodyHeight / 2, 0, bodyHeight / 2 + 125);
        beamGrad.addColorStop(0, 'rgba(125, 211, 252, 0.24)');
        beamGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-22, bodyHeight / 2);
        ctx.lineTo(-95, bodyHeight / 2 + 125);
        ctx.lineTo(95, bodyHeight / 2 + 125);
        ctx.lineTo(22, bodyHeight / 2);
        ctx.closePath();
        ctx.fill();

        // Боковые гидравлические опоры
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(-bodyWidth / 2 - 7, -18, 8, 52, 4);
        ctx.roundRect(bodyWidth / 2 - 1, -18, 8, 52, 4);
        ctx.fill();

        // Тень на слое
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, bodyHeight / 2 + 44, 38, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        this.renderDrillBit(ctx, skinId, colors, bodyHeight, drillLength);
        this.renderBody(ctx, skinId, colors, bodyWidth, bodyHeight);
        this.renderCabin(ctx, skinId, colors, bodyWidth, bodyHeight);
        this.renderWindow(ctx, skinId, colors, bodyHeight);
        this.renderSkinDetails(ctx, skinId, colors, bodyWidth, bodyHeight);

        ctx.restore();
    }

    renderDrillBit(ctx, skinId, colors, bodyHeight, drillLength) {
        ctx.save();
        ctx.translate(0, bodyHeight / 2 + 6);

        if (skinId === 'lava') {
            const pulse = 1 + Math.sin(this.drillGlowPhase) * 0.1;
            ctx.fillStyle = '#ff6b6b';
            ctx.beginPath();
            ctx.moveTo(-16 * pulse, 0);
            ctx.quadraticCurveTo(-20 * pulse, 30, 0, 62 * pulse);
            ctx.quadraticCurveTo(20 * pulse, 30, 16 * pulse, 0);
            ctx.fill();
            ctx.fillStyle = '#ffd93d';
            ctx.beginPath();
            ctx.moveTo(-8 * pulse, 0);
            ctx.quadraticCurveTo(-10 * pulse, 20, 0, 42 * pulse);
            ctx.quadraticCurveTo(10 * pulse, 20, 8 * pulse, 0);
            ctx.fill();
        } else if (skinId === 'diamond') {
            this.renderRotatingDiamond(ctx, colors);
        } else {
            this.renderRotatingDrillBit(ctx, colors, drillLength);
        }

        ctx.restore();
    }

    renderRotatingDrillBit(ctx, colors, drillLength) {
        const bitLength = drillLength + 12;
        const phase = ((this.drillBitRotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const sinPhase = Math.sin(phase);

        const bitGrad = ctx.createLinearGradient(-18, 0, 18, 0);
        bitGrad.addColorStop(0, this.darkenColor(colors.drill, 22));
        bitGrad.addColorStop(0.45, this.lightenColor(colors.drill, 18));
        bitGrad.addColorStop(1, this.darkenColor(colors.drill, 28));

        ctx.fillStyle = bitGrad;
        ctx.beginPath();
        ctx.moveTo(-18, -4);
        ctx.lineTo(0, bitLength);
        ctx.lineTo(18, -4);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = this.darkenColor(colors.drill, 45);
        ctx.lineWidth = 2;
        ctx.stroke();

        const lineCount = 4;
        const lineOffset = (phase / (Math.PI * 2)) * (bitLength / lineCount);
        ctx.strokeStyle = this.darkenColor(colors.drill, 36);
        ctx.lineWidth = 2.2;

        for (let i = 0; i < lineCount; i++) {
            const y = 6 + ((i * bitLength / lineCount + lineOffset) % bitLength) * 0.82;
            const w = 14 * (1 - y / bitLength);
            ctx.beginPath();
            ctx.moveTo(-w * 0.85, y);
            ctx.lineTo(w * 0.85, y + 6);
            ctx.stroke();
        }

        const tipGlow = 0.35 + Math.abs(sinPhase) * 0.55;
        ctx.fillStyle = `rgba(254, 240, 138, ${tipGlow})`;
        ctx.beginPath();
        ctx.arc(0, bitLength - 2, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    renderRotatingDiamond(ctx, colors) {
        const phase = ((this.drillBitRotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const sinPhase = Math.sin(phase);

        ctx.fillStyle = colors.drill;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(18, 20);
        ctx.lineTo(0, 56);
        ctx.lineTo(-18, 20);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(0, 56);
        ctx.moveTo(-18, 20);
        ctx.lineTo(18, 20);
        ctx.stroke();

        const highlightY = 5 + Math.abs(sinPhase) * 15;
        ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.abs(sinPhase) * 0.35})`;
        ctx.beginPath();
        ctx.moveTo(0, highlightY);
        ctx.lineTo(6, highlightY + 12);
        ctx.lineTo(0, highlightY + 18);
        ctx.lineTo(-6, highlightY + 12);
        ctx.closePath();
        ctx.fill();
    }

    renderBody(ctx, skinId, colors, bodyWidth, bodyHeight) {
        const bodyGrad = ctx.createLinearGradient(-bodyWidth / 2, 0, bodyWidth / 2, 0);
        bodyGrad.addColorStop(0, this.darkenColor(colors.body, 22));
        bodyGrad.addColorStop(0.32, this.lightenColor(colors.body, 12));
        bodyGrad.addColorStop(0.7, colors.body);
        bodyGrad.addColorStop(1, this.darkenColor(colors.body, 24));

        ctx.fillStyle = bodyGrad;

        if (skinId === 'military') {
            ctx.beginPath();
            ctx.moveTo(-bodyWidth / 2, -bodyHeight / 2 + 10);
            ctx.lineTo(-bodyWidth / 2 + 10, -bodyHeight / 2);
            ctx.lineTo(bodyWidth / 2 - 10, -bodyHeight / 2);
            ctx.lineTo(bodyWidth / 2, -bodyHeight / 2 + 10);
            ctx.lineTo(bodyWidth / 2, bodyHeight / 2 - 10);
            ctx.lineTo(bodyWidth / 2 - 10, bodyHeight / 2);
            ctx.lineTo(-bodyWidth / 2 + 10, bodyHeight / 2);
            ctx.lineTo(-bodyWidth / 2, bodyHeight / 2 - 10);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.roundRect(-bodyWidth / 2, -bodyHeight / 2, bodyWidth, bodyHeight, 14);
            ctx.fill();
        }

        ctx.strokeStyle = this.darkenColor(colors.body, 40);
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    renderCabin(ctx, skinId, colors, bodyWidth, bodyHeight) {
        const cabinGrad = ctx.createLinearGradient(-bodyWidth / 2, -bodyHeight / 2, bodyWidth / 2, -bodyHeight / 2 + 50);
        cabinGrad.addColorStop(0, this.darkenColor(colors.cabin, 20));
        cabinGrad.addColorStop(0.5, colors.cabin);
        cabinGrad.addColorStop(1, this.darkenColor(colors.cabin, 20));

        ctx.fillStyle = cabinGrad;
        if (skinId === 'cyber') {
            ctx.beginPath();
            ctx.moveTo(-bodyWidth / 2, -bodyHeight / 2 + 50);
            ctx.lineTo(0, -bodyHeight / 2);
            ctx.lineTo(bodyWidth / 2, -bodyHeight / 2 + 50);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.roundRect(-bodyWidth / 2, -bodyHeight / 2, bodyWidth, 50, [14, 14, 0, 0]);
            ctx.fill();
        }
    }

    renderWindow(ctx, skinId, colors, bodyHeight) {
        const baseGlow = this.isDrilling ? 0.95 : 0.65;
        const pulseGlow = Math.sin(this.drillGlowPhase * 1.5) * 0.15;
        const windowGlow = Math.max(0.4, Math.min(1, baseGlow + pulseGlow));

        const glowRadius = 22 + Math.sin(this.drillGlowPhase * 2) * 3;
        const r = parseInt(colors.window.slice(1, 3), 16);
        const g = parseInt(colors.window.slice(3, 5), 16);
        const b = parseInt(colors.window.slice(5, 7), 16);
        const glowGradient = ctx.createRadialGradient(0, -bodyHeight / 2 + 25, 4, 0, -bodyHeight / 2 + 25, glowRadius);
        glowGradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${windowGlow})`);
        glowGradient.addColorStop(1, 'transparent');

        ctx.fillStyle = glowGradient;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(0, -bodyHeight / 2 + 25, glowRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (skinId === 'alien') {
            ctx.fillStyle = colors.window;
            ctx.beginPath();
            ctx.ellipse(0, -bodyHeight / 2 + 25, 8, 18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.ellipse(0, -bodyHeight / 2 + 25, 3, 10, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (skinId === 'cyber') {
            ctx.fillStyle = colors.window;
            ctx.fillRect(-12, -bodyHeight / 2 + 15, 24, 24);
        } else {
            ctx.fillStyle = colors.window;
            ctx.beginPath();
            ctx.arc(0, -bodyHeight / 2 + 25, 15, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Блик на стекле
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(-5, -bodyHeight / 2 + 20, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    renderSkinDetails(ctx, skinId, colors, bodyWidth, bodyHeight) {
        switch (skinId) {
            case 'golden':
                ctx.fillStyle = '#ffd700';
                ctx.beginPath();
                ctx.moveTo(-20, -bodyHeight / 2);
                ctx.lineTo(-15, -bodyHeight / 2 - 15);
                ctx.lineTo(-5, -bodyHeight / 2 - 8);
                ctx.lineTo(0, -bodyHeight / 2 - 20);
                ctx.lineTo(5, -bodyHeight / 2 - 8);
                ctx.lineTo(15, -bodyHeight / 2 - 15);
                ctx.lineTo(20, -bodyHeight / 2);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#b8860b';
                ctx.lineWidth = 1;
                ctx.stroke();
                break;

            case 'cyber':
                ctx.strokeStyle = colors.window;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-25, -bodyHeight / 2 + 20);
                ctx.quadraticCurveTo(-40, -bodyHeight / 2 - 10, -35, -bodyHeight / 2 - 25);
                ctx.moveTo(25, -bodyHeight / 2 + 20);
                ctx.quadraticCurveTo(40, -bodyHeight / 2 - 10, 35, -bodyHeight / 2 - 25);
                ctx.stroke();
                if (Math.sin(Date.now() / 200) > 0) {
                    ctx.fillStyle = '#ff00ff';
                    ctx.beginPath();
                    ctx.arc(-35, -bodyHeight / 2 - 25, 3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#00ffff';
                    ctx.beginPath();
                    ctx.arc(35, -bodyHeight / 2 - 25, 3, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;

            case 'military':
                ctx.fillStyle = this.darkenColor(colors.body, 20);
                ctx.fillRect(-bodyWidth / 2 - 8, -20, 8, 40);
                ctx.fillRect(bodyWidth / 2, -20, 8, 40);
                break;

            case 'diamond':
                ctx.fillStyle = colors.drill;
                ctx.beginPath();
                ctx.moveTo(-bodyWidth / 2 - 5, 0);
                ctx.lineTo(-bodyWidth / 2 - 15, -10);
                ctx.lineTo(-bodyWidth / 2 - 15, 10);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(bodyWidth / 2 + 5, 0);
                ctx.lineTo(bodyWidth / 2 + 15, -10);
                ctx.lineTo(bodyWidth / 2 + 15, 10);
                ctx.closePath();
                ctx.fill();
                break;

            case 'pirate':
                ctx.fillStyle = '#1a202c';
                ctx.fillRect(-18, -bodyHeight / 2 + 18, 36, 14);
                ctx.fillStyle = '#000000';
                ctx.beginPath();
                ctx.arc(0, -bodyHeight / 2 + 25, 10, 0, Math.PI * 2);
                ctx.fill();
                break;

            default:
                ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
                ctx.fillRect(-bodyWidth / 2 + 6, -10, bodyWidth - 12, 4);
                ctx.fillRect(-bodyWidth / 2 + 6, 20, bodyWidth - 12, 4);

                ctx.fillStyle = this.darkenColor(colors.body, 30);
                [
                    { x: -25, y: -40 }, { x: 25, y: -40 },
                    { x: -25, y: 40 }, { x: 25, y: 40 }
                ].forEach((bolt) => {
                    ctx.beginPath();
                    ctx.arc(bolt.x, bolt.y, 4, 0, Math.PI * 2);
                    ctx.fill();
                });
        }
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
