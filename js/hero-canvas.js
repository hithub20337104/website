/**
 * 杰杰个人网站 - Hero 生成式画布 "金色尘埃"
 * Golden Dust — 光尘悬浮系统
 *
 * 告别 "毛毛虫" 的核心理念：
 * - 无噪声流场（无抖动）
 * - 无拖尾线段（无虫形轨迹）
 * - 大尺寸径向光晕渲染（光感取代实体感）
 * - 极低频正弦波驱动（近乎静止的悬浮）
 * - 生命周期系统（诞生→悬浮→消散→重生）
 */

const DUST_COLORS = {
    bg: [253, 248, 243],
};

function createHeroCanvasSketch() {
    return function(sketch) {
        let particles = [];
        const PARTICLE_COUNT = 28;

        sketch.setup = function() {
            sketch.pixelDensity(1);
            const canvas = sketch.createCanvas(sketch.windowWidth, sketch.windowHeight);
            canvas.parent('hero-canvas-container');
            canvas.elt.style.pointerEvents = 'none';
            sketch.colorMode(sketch.RGB, 255);
            sketch.blendMode(sketch.BLEND);

            for (let i = 0; i < PARTICLE_COUNT; i++) {
                particles.push(new DustParticle(sketch, sketch.width, sketch.height));
            }
        };

        sketch.draw = function() {
            // 全背景覆盖 + 微小残留（极短虚影，非虫状拖尾）
            sketch.background(DUST_COLORS.bg[0], DUST_COLORS.bg[1], DUST_COLORS.bg[2], 35);
            sketch.noStroke();

            for (let i = 0; i < particles.length; i++) {
                particles[i].update(sketch.width, sketch.height);
                particles[i].draw();
            }
        };

        sketch.windowResized = function() {
            sketch.resizeCanvas(sketch.windowWidth, sketch.windowHeight);
            // 重设基础位置（百分比不变）
            for (let i = 0; i < particles.length; i++) {
                particles[i].rebase(sketch.width, sketch.height);
            }
        };
    };
}

class DustParticle {
    constructor(p5, w, h) {
        this.p5 = p5;
        this._reset(w, h, true);
    }

    // 存百分比坐标，窗口缩放时自动适配
    _reset(w, h, fullRandom) {
        // 基础位置 — 集中在画面中心区域
        const relX = 0.2 + Math.random() * 0.6;  // 20%-80%
        const relY = 0.1 + Math.random() * 0.8;  // 10%-90%
        this.relX = relX;
        this.relY = relY;
        this.baseX = w * relX;
        this.baseY = h * relY;

        this.x = this.baseX;
        this.y = this.baseY;

        // 正弦波参数 — 极低频
        this.phaseX = Math.random() * Math.PI * 2;
        this.phaseY = Math.random() * Math.PI * 2;
        this.ampRelX = 0.02 + Math.random() * 0.04;  // 相对宽度的 2%-6%
        this.ampRelY = 0.015 + Math.random() * 0.035; // 相对高度的 1.5%-5%
        this.freqX = 0.005 + Math.random() * 0.012;   // 极慢
        this.freqY = 0.004 + Math.random() * 0.010;

        // 大小 — 大尺寸光晕（4-18px）
        this.maxSize = 4 + Math.random() * 14;
        this.size = this.maxSize;

        // 生命周期
        this.life = Math.random() * Math.PI * 2;
        this.lifeSpeed = 0.002 + Math.random() * 0.004; // 13-26 秒

        // 颜色 — 暖金调色板
        const palette = [
            [230, 195, 150], [215, 175, 125],
            [200, 155, 95],  [240, 220, 190],
            [225, 185, 135], [195, 140, 75],
            [235, 210, 170],
        ];
        const c = palette[Math.floor(Math.random() * palette.length)];
        this.r = Math.min(255, c[0] + (Math.random() - 0.5) * 20);
        this.g = Math.min(255, c[1] + (Math.random() - 0.5) * 15);
        this.b = Math.min(255, c[2] + (Math.random() - 0.5) * 10);

        this.maxAlpha = 35 + Math.random() * 45; // 35-80
        this.currentAlpha = 0;

        // 极微小轨道自转
        this.orbitAngle = Math.random() * Math.PI * 2;
        this.orbitRadius = 1 + Math.random() * 6;
        this.orbitSpeed = 0.001 + Math.random() * 0.003;
    }

    rebase(w, h) {
        this.baseX = w * this.relX;
        this.baseY = h * this.relY;
    }

    update(w, h) {
        this.life += this.lifeSpeed;
        const lifeSin = Math.sin(this.life);

        // 生命周期控制透明度与大小
        let alphaFactor;
        if (lifeSin >= 0) {
            // 诞生→悬浮阶段（0 到 1）
            alphaFactor = lifeSin * 0.85 + 0.15; // 0.15 → 1.0
            this.size = this.maxSize * (0.3 + 0.7 * lifeSin);
        } else {
            // 消散阶段
            const absSin = Math.abs(lifeSin);
            alphaFactor = absSin * 0.5 + 0.08; // 0.08 → 0.58
            this.size = this.maxSize * (0.15 + 0.4 * absSin);
        }
        this.currentAlpha = this.maxAlpha * alphaFactor;

        // 极低频正弦波位移
        const t = this.p5.millis() / 1000;
        const dx = Math.sin(t * this.freqX + this.phaseX) * w * this.ampRelX;
        const dy = Math.cos(t * this.freqY + this.phaseY) * h * this.ampRelY;

        // 极微小轨道
        this.orbitAngle += this.orbitSpeed;
        const ox = Math.cos(this.orbitAngle) * this.orbitRadius;
        const oy = Math.sin(this.orbitAngle) * this.orbitRadius;

        this.x = this.baseX + dx + ox;
        this.y = this.baseY + dy + oy;

        // 生命周期结束 → 重生
        if (this.life > Math.PI * 2) {
            this.life = 0;
            this._reset(w, h, false);
        }

        if (this.size < 0.5) this.size = 0.5;
    }

    draw() {
        const a = this.currentAlpha;
        if (a < 1) return;
        const s = this.size;
        if (s < 0.8) return;

        const p5 = this.p5;
        const r = this.r | 0;
        const g = this.g | 0;
        const b = this.b | 0;
        const ctx = p5.drawingContext;

        // === 外层光晕（大模糊） ===
        ctx.save();
        ctx.shadowBlur = s * 3;
        ctx.shadowColor = `rgba(${r},${g},${b},${(a / 255 * 0.5).toFixed(3)})`;

        p5.fill(r, g, b, a * 0.35);
        p5.circle(this.x, this.y, s * 1.8);

        ctx.shadowBlur = s * 1.5;
        ctx.shadowColor = `rgba(${Math.min(255, r + 30)},${Math.min(255, g + 20)},${Math.min(255, b + 10)},${(a / 255 * 0.7).toFixed(3)})`;

        // === 主体 ===
        p5.fill(r, g, b, a * 0.7);
        p5.circle(this.x, this.y, s);

        // === 核心高光 ===
        ctx.shadowBlur = 0;
        p5.fill(
            Math.min(255, r + 50),
            Math.min(255, g + 35),
            Math.min(255, b + 20),
            a * 0.45
        );
        p5.circle(this.x, this.y, s * 0.35);

        ctx.restore();
    }
}

let heroCanvasInstance = null;

function startHeroCanvas() {
    if (heroCanvasInstance) return;
    heroCanvasInstance = new p5(createHeroCanvasSketch());
}

window.startHeroCanvas = startHeroCanvas;