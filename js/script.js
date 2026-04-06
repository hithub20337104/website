document.addEventListener('DOMContentLoaded', function() {
    // 获取所有导航项
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.section');
    const asciiArt = document.getElementById('ascii-art');

    // 导航项点击事件
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            
            // 移除所有导航项的active类
            navItems.forEach(nav => nav.classList.remove('active'));
            // 添加当前导航项的active类
            this.classList.add('active');
            
            // 获取目标section的id
            const targetId = this.querySelector('a').getAttribute('href').substring(1);
            const targetSection = document.getElementById(targetId);
            
            // 平滑滚动到目标section
            targetSection.scrollIntoView({
                behavior: 'smooth'
            });
        });
    });

    // 创建下落的字符
    function createFallingChar(char, x, y) {
        const fallingChar = document.createElement('div');
        fallingChar.className = 'falling-char';
        fallingChar.textContent = char;
        fallingChar.style.left = x + 'px';
        fallingChar.style.top = y + 'px';
        fallingChar.style.opacity = '1';
        fallingChar.style.transform = 'rotate(0deg)';
        
        document.getElementById('ascii-art-container').appendChild(fallingChar);
        
        // 动画参数
        let positionY = y;
        let positionX = x;
        let opacity = 1;
        let rotation = 0;
        const speed = 2 + Math.random() * 3;
        const drift = (Math.random() - 0.5) * 0.5;
        const rotationSpeed = (Math.random() - 0.5) * 2;
        
        function animate() {
            positionY += speed;
            positionX += drift;
            rotation += rotationSpeed;
            opacity -= 0.01;
            
            fallingChar.style.top = positionY + 'px';
            fallingChar.style.left = positionX + 'px';
            fallingChar.style.opacity = opacity;
            fallingChar.style.transform = `rotate(${rotation}deg)`;
            
            if (opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                if (fallingChar.parentNode) {
                    fallingChar.parentNode.removeChild(fallingChar);
                }
            }
        }
        
        animate();
    }

    // 创建脱落效果
    function createFallingEffect() {
        const asciiText = asciiArt.textContent;
        const container = document.getElementById('ascii-art-container');
        const rect = asciiArt.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        
        // 计算每个字符的位置
        const lines = asciiText.split('\n');
        const charWidth = 8; // 等宽字体每个字符的宽度
        const charHeight = 16; // 字体高度
        
        let charCount = 0;
        
        lines.forEach((line, lineIndex) => {
            for (let i = 0; i < line.length; i++) {
                const char = line[i];
                if (char.trim() !== '') {
                    // 计算字符的绝对位置
                    const x = containerRect.left + i * charWidth + 20; // 20是padding
                    const y = containerRect.top + lineIndex * charHeight + 20;
                    
                    // 延迟创建下落字符
                    setTimeout(() => {
                        createFallingChar(char, x, y);
                    }, charCount * 50);
                    
                    charCount++;
                }
            }
        });
    }

    // 滚动事件，监听当前可见的section并更新导航状态
    window.addEventListener('scroll', function() {
        let current = '';
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (pageYOffset >= sectionTop - 200) {
                current = section.getAttribute('id');
            }
        });
        
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.querySelector('a').getAttribute('href').substring(1) === current) {
                item.classList.add('active');
            }
        });

        // ASCII艺术字脱落效果
        if (asciiArt) {
            const scrollPosition = window.scrollY;
            const homeSection = document.getElementById('home');
            const homeOffsetTop = homeSection.offsetTop;
            const homeHeight = homeSection.offsetHeight;

            // 当滚动到home section的下半部分时
            if (scrollPosition > homeOffsetTop + homeHeight / 3 && scrollPosition < homeOffsetTop + homeHeight) {
                if (!asciiArt.classList.contains('falling')) {
                    asciiArt.classList.add('falling');
                    createFallingEffect();
                }
            } else {
                // 滚动离开时重置
                asciiArt.classList.remove('falling');
            }
        }
    });
});