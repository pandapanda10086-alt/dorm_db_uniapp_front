<template>
  <div class="particle-container" ref="particleContainer">
    <!-- 粒子将通过JavaScript动态生成 -->
  </div>
</template>

<script>
export default {
  name: 'ParticleBackground',
  props: {
    particleCount: {
      type: Number,
      default: 50
    },
    particleSize: {
      type: Number,
      default: 3
    },
    particleSpeed: {
      type: Number,
      default: 0.5
    },
    particleColor: {
      type: String,
      default: '#3b82f6'
    },
    particleOpacity: {
      type: Number,
      default: 0.7
    }
  },
  data() {
    return {
      particles: [],
      animationId: null
    }
  },
  mounted() {
    this.initParticles();
    this.animateParticles();
    window.addEventListener('resize', this.handleResize);
  },
  beforeUnmount() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    window.removeEventListener('resize', this.handleResize);
  },
  methods: {
    initParticles() {
      const container = this.$refs.particleContainer;
      
      // 使用整个窗口大小而不是容器大小
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      // 清空现有粒子
      container.innerHTML = '';
      this.particles = [];
      
      // 增加粒子数量以更好地填充背景
      const actualCount = this.particleCount * 1.5;
      
      for (let i = 0; i < actualCount; i++) {
        const particle = document.createElement('div');
        
        // 随机位置，使用整个窗口大小
        const x = Math.random() * width;
        const y = Math.random() * height;
        
        // 随机大小（在基础大小的0.5到1.5倍之间）
        const size = this.particleSize * (0.5 + Math.random());
        
        // 随机速度和方向
        const speed = this.particleSpeed * (0.5 + Math.random());
        const angle = Math.random() * Math.PI * 2;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        
        // 随机不透明度（在基础不透明度的0.3到1倍之间）
        const opacity = this.particleOpacity * (0.3 + Math.random() * 0.7);
        
        // 应用样式
        particle.style.position = 'absolute';
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;
        particle.style.background = this.particleColor;
        particle.style.borderRadius = '50%';
        particle.style.opacity = opacity;
        particle.style.pointerEvents = 'none';
        particle.style.zIndex = '1';
        
        // 添加发光效果
        particle.style.boxShadow = `0 0 ${size * 2}px ${size * 0.5}px ${this.particleColor}33`;
        
        container.appendChild(particle);
        
        // 存储粒子信息
        this.particles.push({
          element: particle,
          x,
          y,
          vx,
          vy,
          size
        });
      }
    },
    animateParticles() {
      // 使用整个窗口大小
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      this.particles.forEach(particle => {
        // 更新位置
        particle.x += particle.vx;
        particle.y += particle.vy;
        
        // 边界检查和循环，使用整个窗口大小
        if (particle.x < -particle.size) {
          particle.x = width + particle.size;
        } else if (particle.x > width + particle.size) {
          particle.x = -particle.size;
        }
        
        if (particle.y < -particle.size) {
          particle.y = height + particle.size;
        } else if (particle.y > height + particle.size) {
          particle.y = -particle.size;
        }
        
        // 应用更新后的位置
        particle.element.style.transform = `translate(${particle.x}px, ${particle.y}px)`;
      });
      
      // 继续动画
      this.animationId = requestAnimationFrame(this.animateParticles);
    },
    handleResize() {
      // 重新初始化粒子以适应新的窗口大小
      this.initParticles();
    }
  }
}
</script>

<style scoped>
.particle-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  overflow: visible;
  pointer-events: none;
  z-index: 0;
}
</style>