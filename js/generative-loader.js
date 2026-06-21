/**
 * 杰杰个人网站 - 生成式加载动画 "暖流湍涡"
 * 
 * 算法哲学：从混沌到秩序的生成式叙事
 * 粒子在多层Perlin噪声驱动的向量场中流动，
 * 起始高能湍动，逐渐沉降为有序漂移。
 * 色调取自暖调奶油色系，焦糖色粒子在米色画布上留下柔和的拖尾。
 * 
 * 三阶段生命周期：
 *   Phase 1: 加载中 → 高能混沌湍流 (持续约3s)
 *   Phase 2: 过渡 → 粒子沉降、淡化、消散 (0.8s)
 *   Phase 3: 就绪 → 加载器隐藏，网站内容渐入
 */

// ========================================
// 全局状态
// ========================================
let loaderParticles = [];
let loaderFlowField = [];
let loaderStartTime = 0;
let loaderPhase = 'loading'; // 'loading' | 'transitioning' | 'done'
let loaderProgress = 0; // 0 → 1
let transitionProgress = 0; // 0 → 1 (用于淡出)
let loaderCanvas = null;
let loaderInstance = null;

// 颜色方案 - 暖调奶油色系
const LOADER_COLORS = {
    bg: [253, 248, 243],     // #FDF8F3 背景
    primary: [184, 115, 51], // #B87333 焦糖
    secondary: [212, 165, 116], // #D4A574 浅焦糖
    dark: [44, 36, 32],      // #2C2420 深棕
    muted: [139, 123, 110],  // #8B7B6E 哑光
    accent: [212, 165, 116], // 金色高光
};

// 参数
const LOADER_PARAMS = {
    particleCount: 220,
    flowScale: 0.003,
    flowSpeed: 0.0003,
    maxSpeed: 4.5,
    trailLength: 12,
    particleSize: 2.5,
    settlingTime: 3000,      // ms - 从混沌到沉降的时间
    transitionDuration: 800, // ms - 淡出过渡时间
    initialEnergy: 1.0,      // 起始能量倍率
};

// ========================================
// p5.js Sketch - 加载动画
// ========================================
function createLoaderSketch() {
    return function(p) {
        p.setup = function() {
            const canvas = p.createCanvas(p.windowWidth, p.windowHeight);
            canvas.id('loader-canvas');
            canvas.parent('loader');
            loaderCanvas = canvas;
            
            p.colorMode(p.RGB, 255);
            p.noiseSeed(Math.floor(Math.random() * 10000));
            
            // 初始化粒子
            loaderParticles = [];
            for (let i = 0; i < LOADER_PARAMS.particleCount; i++) {
                loaderParticles.push(new LoaderParticle(p));
            }
            
            // 初始化向量场
            loaderFlowField = new Array(p.floor(p.width / 10) + 1);
            for (let i = 0; i < loaderFlowField.length; i++) {
                loaderFlowField[i] = new Array(p.floor(p.height / 10) + 1);
            }
            
            loaderStartTime = p.millis();
        };

        p.draw = function() {
            // 画非常淡的背景（制造拖尾效果）
            p.background(LOADER_COLORS.bg[0], LOADER_COLORS.bg[1], LOADER_COLORS.bg[2], 25);
            
            const elapsed = p.millis() - loaderStartTime;
            
            // Phase 判断
            if (elapsed < LOADER_PARAMS.settlingTime) {
                loaderPhase = 'loading';
                loaderProgress = p.map(elapsed, 0, LOADER_PARAMS.settlingTime, 0, 1);
                // 能量曲线：smoothstep，前期高能后期快速衰减
                const energy = 1.0 - p.pow(loaderProgress, 2.5);
                updateParticles(p, energy);
            } else if (elapsed < LOADER_PARAMS.settlingTime + LOADER_PARAMS.transitionDuration) {
                loaderPhase = 'transitioning';
                transitionProgress = p.map(
                    elapsed - LOADER_PARAMS.settlingTime,
                    0, LOADER_PARAMS.transitionDuration,
                    0, 1
                );
                // 过渡阶段 - 能量快速归零
                const energy = p.lerp(0.05, 0, p.pow(transitionProgress, 1.5));
                updateParticles(p, energy);
                
                // 粒子透明度随过渡降低
                loaderParticles.forEach(particle => {
                    particle.alpha = p.lerp(255, 0, transitionProgress);
                });
            } else {
                if (loaderPhase !== 'done') {
                    loaderPhase = 'done';
                    p.noLoop();
                    // 发出加载完成事件
                    document.dispatchEvent(new CustomEvent('loader-ready'));
                }
                return;
            }
            
            // 绘制粒子
            loaderParticles.forEach(particle => {
                particle.show(p);
            });
        };

        p.windowResized = function() {
            p.resizeCanvas(p.windowWidth, p.windowHeight);
            // 重置所有粒子位置
            loaderParticles.forEach(particle => {
                particle.pos.x = p.random(p.width);
                particle.pos.y = p.random(p.height);
            });
        };
    };
}

// ========================================
// 粒子类
// ========================================
class LoaderParticle {
    constructor(p) {
        this.pos = p.createVector(p.random(p.width), p.random(p.height));
        this.vel = p.createVector(0, 0);
        this.acc = p.createVector(0, 0);
        this.prevPos = this.pos.copy();
        this.alpha = p.random(180, 255);
        this.size = p.random(1.5, LOADER_PARAMS.particleSize);
        // 随机偏移色调
        this.colorShift = p.random(0, 30);
        this.life = 0;
    }

    update(p, energy) {
        this.life += 0.01;
        
        // 计算流场向量
        const x = p.floor(this.pos.x / 10);
        const y = p.floor(this.pos.y / 10);
        const cols = p.floor(p.width / 10) + 1;
        const rows = p.floor(p.height / 10) + 1;
        const clampedX = p.constrain(x, 0, cols - 1);
        const clampedY = p.constrain(y, 0, rows - 1);
        
        // 多层噪声产生湍流
        const time = p.millis() * LOADER_PARAMS.flowSpeed * energy;
        const n1 = p.noise(
            this.pos.x * LOADER_PARAMS.flowScale,
            this.pos.y * LOADER_PARAMS.flowScale,
            time
        );
        const n2 = p.noise(
            this.pos.x * LOADER_PARAMS.flowScale * 2 + 100,
            this.pos.y * LOADER_PARAMS.flowScale * 2 + 100,
            time * 0.7
        );
        const n3 = p.noise(
            this.pos.x * LOADER_PARAMS.flowScale * 0.5 + 200,
            this.pos.y * LOADER_PARAMS.flowScale * 0.5 + 200,
            time * 1.3
        );
        
        // 混合多层噪声产生丰富湍流
        const angle = p.map(n1 * 0.5 + n2 * 0.3 + n3 * 0.2, 0, 1, 0, p.TWO_PI * 2);
        
        const force = p.createVector(p.cos(angle), p.sin(angle));
        force.mult(LOADER_PARAMS.maxSpeed * energy);
        
        this.acc.add(force);
        this.vel.add(this.acc);
        this.vel.limit(LOADER_PARAMS.maxSpeed * energy);
        
        // 更新位置
        this.prevPos = this.pos.copy();
        this.pos.add(this.vel);
        this.acc.mult(0);
        
        // 边界处理 - 柔和环绕
        if (this.pos.x < -20) this.pos.x = p.width + 20;
        if (this.pos.x > p.width + 20) this.pos.x = -20;
        if (this.pos.y < -20) this.pos.y = p.height + 20;
        if (this.pos.y > p.height + 20) this.pos.y = -20;
    }

    show(p) {
        const speed = this.vel.mag();
        const alpha = this.alpha * (0.4 + 0.6 * (1 - loaderProgress));
        
        // 根据速度映射颜色
        const speedNorm = p.constrain(speed / LOADER_PARAMS.maxSpeed, 0, 1);
        
        // 静止时暖棕，快速时亮金
        const r = p.lerp(LOADER_COLORS.muted[0], LOADER_COLORS.primary[0] + this.colorShift, speedNorm);
        const g = p.lerp(LOADER_COLORS.muted[1], LOADER_COLORS.primary[1] + this.colorShift * 0.5, speedNorm);
        const b = p.lerp(LOADER_COLORS.muted[2], LOADER_COLORS.secondary[2], speedNorm);
        
        p.stroke(r, g, b, alpha);
        p.strokeWeight(this.size);
        
        // 画拖尾线
        const dx = this.pos.x - this.prevPos.x;
        const dy = this.pos.y - this.prevPos.y;
        const dist = p.sqrt(dx * dx + dy * dy);
        
        if (dist > 0.5) {
            p.line(this.prevPos.x, this.prevPos.y, this.pos.x, this.pos.y);
        }
    }
}

// ========================================
// 粒子系统更新
// ========================================
function updateParticles(p, energy) {
    loaderParticles.forEach(particle => {
        particle.update(p, energy);
    });
}

// ========================================
// 启动加载动画
// ========================================
function startLoaderAnimation() {
    loaderInstance = new p5(createLoaderSketch());
}

// ========================================
// 外部接口 - 供 script.js 调用
// ========================================
window.startLoaderAnimation = startLoaderAnimation;