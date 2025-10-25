<template>
  <div class="app-container">
    <!-- 登录注册页面 - 优先显示 -->
    <AuthPage 
      v-if="!isLoggedIn" 
      @login-success="handleAuthSuccess"
      @register-success="handleAuthSuccess"
    />
    
    <!-- 主应用界面 - 登录成功后显示 -->
    <div v-else class="main-app">
      <header class="app-header">
        <div class="logo">
          <h1>智能贷款计算器</h1>
        </div>
        <div class="header-actions">
          <!-- 用户登录状态显示 -->
          <div class="user-profile">
            <div class="user-info">
              <span class="user-name">{{ userInfo.username }}</span>
              <button class="logout-btn" @click="handleLogout">退出登录</button>
            </div>
          </div>
        </div>
      </header>
      
      <main class="main-content">
        <aside class="sidebar">
          <AppNavigation @navigate="handleNavigation" />
        </aside>
        
        <section class="content-area">
          <!-- 使用v-show避免组件重复创建和销毁 -->
          <LoanCalculatorPage 
            v-show="currentPage === 'LoanCalculatorPage' " 
            ref="loanCalculator"
          />
          <HistoryPage 
            v-show="currentPage === 'HistoryPage' " 
            @apply-history="applyHistoryData"
            @auth-required="handleAuthRequired"
          />
          <component :is="currentPage" v-show="currentPage !== 'LoanCalculatorPage' && currentPage !== 'HistoryPage'" />
        </section>
      </main>
    </div>
  </div>
</template>

<script>
import AppNavigation from './components/Navigation.vue'
import LoanCalculatorPage from './components/LoanCalculator.vue'
import AIChat from './components/AIChat.vue'
import HistoryPage from './components/History.vue'
import SettingsPage from './components/Settings.vue'
import AuthPage from './components/AuthPage.vue'

export default {
  name: 'App',
  components: {
    AppNavigation,
    LoanCalculatorPage,
    AIChat,
    HistoryPage,
    SettingsPage,
    AuthPage
  },
  data() {
    return {
      currentPage: 'LoanCalculatorPage',
      isLoggedIn: false,
      userInfo: null
    }
  },
  created() {
    // 检查用户是否已登录
    this.checkUserLoginStatus()
  },
  methods: {
    handleNavigation(pageName) {
      const pageMap = {
        'loan-calculator': 'LoanCalculatorPage',
        'ai-chat': 'AIChat',
        'history': 'HistoryPage',
        'settings': 'SettingsPage'
      }
      this.currentPage = pageMap[pageName] || 'LoanCalculatorPage'
    },
    checkUserLoginStatus() {
      try {
        // 检查登录状态标志
        const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true'
        const token = localStorage.getItem('token')
        
        // 只有同时存在有效token和登录状态标志时，才恢复登录状态
        if (isLoggedIn && token) {
          // 获取用户信息
          const userInfoLocal = localStorage.getItem('userInfo')
          const userInfoSession = sessionStorage.getItem('userInfo')
          
          let userInfo = null
          if (userInfoLocal) {
            try {
              userInfo = JSON.parse(userInfoLocal)
              // 验证用户信息是否完整
              if (!userInfo.username) {
                console.warn('用户信息不完整')
                userInfo = null
              }
            } catch (e) {
              console.warn('解析本地用户信息失败:', e)
            }
          } else if (userInfoSession) {
            try {
              userInfo = JSON.parse(userInfoSession)
              // 验证用户信息是否完整
              if (!userInfo.username) {
                console.warn('用户信息不完整')
                userInfo = null
              }
            } catch (e) {
              console.warn('解析会话用户信息失败:', e)
            }
          }
          
          // 只有同时具备token、登录标志和有效用户信息时，才保持登录状态
          if (userInfo) {
            this.isLoggedIn = true
            this.userInfo = userInfo
            console.log('成功恢复有效登录状态')
          } else {
            // 清除不完整的登录信息
            this.clearIncompleteAuthData()
            console.log('用户信息不完整，未恢复登录状态')
          }
        } else {
          // 清除不完整的登录信息
          this.clearIncompleteAuthData()
        }
      } catch (error) {
        console.error('检查用户登录状态时出错:', error)
        // 出错时清除可能损坏的登录信息
        this.clearIncompleteAuthData()
      }
    },
    
    // 清除不完整或无效的认证数据
    clearIncompleteAuthData() {
      const token = localStorage.getItem('token')
      const isLoggedInFlag = localStorage.getItem('isLoggedIn') === 'true'
      const userInfo = localStorage.getItem('userInfo')
      
      // 只有当三者不同时存在或用户信息无效时，才清除登录状态
      if (!(token && isLoggedInFlag && userInfo)) {
        console.log('清除不完整的登录状态数据')
        this.isLoggedIn = false
        this.userInfo = null
        // 保留localStorage中的数据，只修改内存中的状态
      }
    },
    handleAuthSuccess(userInfo) {
      // 确保userInfo对象存在并有必要的属性
      if (userInfo && typeof userInfo === 'object') {
        this.userInfo = userInfo
        this.isLoggedIn = true
        
        // 额外确保localStorage中的登录状态标志正确设置
        localStorage.setItem('isLoggedIn', 'true')
        
        console.log('登录成功，用户信息:', userInfo)
      } else {
        console.error('接收到无效的用户信息:', userInfo)
      }
      // 登录成功后无需提示，直接进入应用
    },
    handleLogout() {
      // 清除登录状态
      localStorage.removeItem('userInfo')
      sessionStorage.removeItem('userInfo')
      localStorage.removeItem('isLoggedIn')
      this.userInfo = null
      this.isLoggedIn = false
    },
    // 处理子组件需要登录的请求
    handleAuthRequired() {
      // 在清除登录状态前，先检查localStorage中是否真的没有登录信息
      const token = localStorage.getItem('token')
      const isLoggedInFlag = localStorage.getItem('isLoggedIn') === 'true'
      
      // 只有当确实没有登录信息时，才清除登录状态
      if (!token && !isLoggedInFlag) {
        console.log('确认需要登录，清除登录状态')
        this.isLoggedIn = false
        this.userInfo = null
      } else {
        console.log('检测到存在登录信息，保留登录状态')
        // 尝试重新恢复登录状态
        this.checkUserLoginStatus()
      }
    },
    // 应用历史记录数据到计算器
    applyHistoryData(historyData) {
      // 切换到计算器页面
      this.currentPage = 'LoanCalculatorPage'
      
      // 确保组件已经挂载后应用数据
      this.$nextTick(() => {
        if (this.$refs.loanCalculator) {
          // 调用计算器组件的setCalculationData方法
          this.$refs.loanCalculator.setCalculationData(historyData)
        }
      })
    }
  }
}
</script>

<style>
/* 全局样式重置 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background-color: #0f172a;
  color: #e2e8f0;
  overflow: auto;
}

#app {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 顶部导航栏样式 */
.app-header {
  height: 60px;
  background: #1e293b;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 32px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 100;
}

.header-left h1 {
  font-size: 24px;
  color: #60a5fa;
  margin: 0;
}

.header-right,
.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.auth-buttons {
  display: flex;
  gap: 12px;
}

.login-btn,
.register-btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid transparent;
}

.login-btn {
  background: transparent;
  color: #94a3b8;
  border-color: #475569;
}

.login-btn:hover {
  background: #334155;
  color: #f8fafc;
  border-color: #64748b;
}

.register-btn {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
}

.register-btn:hover {
  background: #2563eb;
  border-color: #2563eb;
}

.user-profile {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-name {
  color: #f8fafc;
  font-weight: 500;
}

.logout-btn {
  background: none;
  border: 1px solid #475569;
  color: #94a3b8;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.logout-btn:hover {
  background: #334155;
  color: #f8fafc;
  border-color: #64748b;
}

/* 主内容区域样式 */
.main-content {
  flex: 1;
  display: flex;
  min-height: 0;
}

.content-area {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

/* 滚动条样式 */
.content-area::-webkit-scrollbar {
  width: 8px;
}

.content-area::-webkit-scrollbar-track {
  background: #1e293b;
}

.content-area::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 4px;
}

.content-area::-webkit-scrollbar-thumb:hover {
  background: #64748b;
}
</style>
