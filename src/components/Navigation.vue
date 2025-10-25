<template>
  <div class="navigation">
    <div class="logo">
      <h2>智能贷款计算器</h2>
      <p>AI驱动的金融计算平台</p>
    </div>
    <div class="nav-menu">
      <div 
        class="nav-item" 
        :class="{ active: activeMenu === 'loan-calculator' }"
        @click="changeMenu('loan-calculator')"
      >
        <span class="nav-icon">💰</span>
        <span class="nav-text">贷款计算器</span>
      </div>
      <div 
        class="nav-item" 
        :class="{ active: activeMenu === 'ai-chat' }"
        @click="changeMenu('ai-chat')"
      >
        <span class="nav-icon">💬</span>
        <span class="nav-text">AI对话</span>
      </div>
      <div 
        class="nav-item" 
        :class="{ active: activeMenu === 'history' }"
        @click="changeMenu('history')"
      >
        <span class="nav-icon">📋</span>
        <span class="nav-text">历史记录</span>
      </div>
      <div 
        class="nav-item" 
        :class="{ active: activeMenu === 'settings' }"
        @click="changeMenu('settings')"
      >
        <span class="nav-icon">⚙️</span>
        <span class="nav-text">个人设置</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AppNavigation',
  data() {
    return {
      activeMenu: 'loan-calculator' // 组件内部维护活动菜单状态，与App.vue中的映射保持一致
    }
  },
  methods: {
    changeMenu(menu) {
      // 先更新本地活动菜单状态，这样UI可以立即响应
      this.activeMenu = menu;
      // 然后发出导航事件给父组件
      this.$emit('navigate', menu);
    }
  }
}
</script>

<style scoped>
.navigation {
  width: 240px;
  height: 100vh;
  background: #1e293b;
  color: white;
  padding: 20px;
  display: flex;
  flex-direction: column;
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
}

.logo {
  margin-bottom: 40px;
  text-align: center;
}

.logo h2 {
  margin: 0 0 8px 0;
  font-size: 20px;
  color: #60a5fa;
}

.logo p {
  margin: 0;
  font-size: 12px;
  color: #94a3b8;
}

.nav-menu {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  color: #e2e8f0;
}

.nav-item:hover {
  background: #334155;
}

.nav-item.active {
  background: #3b82f6;
  color: white;
}

.nav-icon {
  font-size: 18px;
  width: 24px;
  text-align: center;
}

.nav-text {
  font-size: 14px;
  font-weight: 500;
}
</style>