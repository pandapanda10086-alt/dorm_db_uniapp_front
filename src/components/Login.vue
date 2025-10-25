<template>
  <div class="login-container">
    <div class="login-modal" @click.stop>
      <div class="login-header">
        <h2>登录</h2>
        <button class="close-btn" @click="$emit('close')">×</button>
      </div>
      
      <div class="login-form">
        <!-- 错误提示（优化项） -->
        <div v-if="error" class="error-message">{{ error }}</div>
        
        <div class="form-group">
          <label for="username">用户名/邮箱</label>
          <input 
            type="text" 
            id="username"
            v-model="form.username"
            placeholder="请输入用户名或邮箱"
            class="form-input"
            @input="clearError"  
          
          />
        </div>
        
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password"
            v-model="form.password"
            placeholder="请输入密码"
            class="form-input"
            @input="clearError" 
            
          />
        </div>
        
        <div class="form-options">
          <label class="remember-me">
            <input type="checkbox" v-model="form.rememberMe" />
            <span>记住我</span>
          </label>
          <a href="#" class="forgot-password">忘记密码？</a>
        </div>
        
        <button 
          class="login-btn" 
          @click="handleLogin"
          :disabled="isLoading"
        >
          {{ isLoading ? '登录中...' : '登录' }}
        </button>
        
        <div class="register-link">
          <span>还没有账号？</span>
          <button class="register-btn-text" @click="goToRegister">立即注册</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import authApi from '../api/authApi';

export default {
  name: 'LoginModal',
  data() {
    return {
      form: {
        username: '',
        password: '',
        rememberMe: false
      },
      isLoading: false,
      error: ''  // 用于页面内显示错误信息
    }
  },
  methods: {
    // 清除错误提示
    clearError() {
      this.error = '';
    },
    
    async handleLogin() {
      // 表单验证（增强版）
      if (!this.form.username.trim()) {
        this.error = '请输入用户名或邮箱';
        return;
      }
      if (this.form.username.trim().length < 3) {
        this.error = '用户名长度不能少于3位';
        return;
      }
      if (!this.form.password) {
        this.error = '请输入密码';
        return;
      }
      if (this.form.password.length < 6) {
        this.error = '密码长度不能少于6位';
        return;
      }
      
      this.isLoading = true;
      this.error = '';  // 清空之前的错误
      
      try {
        // 调用登录接口
        const credentials = {
          username: this.form.username,
          password: this.form.password
        };
        
        // 打印请求信息以便调试
        console.log('登录请求参数:', credentials);
        
        const response = await authApi.login(credentials);
        console.log('登录响应:', response);
        
        // 关键修复：从 response.data 中获取 token
        if (response && response.data && response.data.token) {
          // 保存 token
          localStorage.setItem('token', response.data.token);
          
          // 设置登录状态标志（关键修复）
          localStorage.setItem('isLoggedIn', 'true');
          
          // 解析token获取用户ID（如果token中包含）或使用默认ID
          let userId = '1'; // 默认ID
          try {
            // 尝试从response.data中获取userId
            if (response.data && response.data.userId) {
              userId = response.data.userId;
            } else if (response.data && response.data.user && response.data.user.id) {
              userId = response.data.user.id;
            } else if (response.data && response.data.token) {
              // 尝试从token中解析用户ID
              const tokenParts = response.data.token.split('.');
              if (tokenParts.length >= 2) {
                const payload = JSON.parse(atob(tokenParts[1]));
                userId = payload.id || payload.userId || '1';
              }
            }
          } catch (e) {
            console.warn('无法从token解析用户ID，使用默认值:', e);
          }
          
          // 保存用户ID
          localStorage.setItem('userId', userId);
          
          // 确保即使没有从响应或token获取到userId，也能基于username生成一个唯一ID
          if (userId === '1' || !userId) {
            // 创建一个基于username的简单哈希值作为临时ID
            const usernameHash = credentials.username.split('').reduce((acc, char) => {
              return acc + char.charCodeAt(0);
            }, 0);
            localStorage.setItem('userId', usernameHash.toString());
            userId = usernameHash.toString();
            console.log('基于username生成的临时用户ID:', usernameHash);
          }
          
          // 保存用户信息
          const userInfo = {
            username: this.form.username,
            email: this.form.username.includes('@') ? this.form.username : '',
            userId: userId
          };
          
          console.log('保存的用户信息:', userInfo);
          
          if (this.form.rememberMe) {
            localStorage.setItem('userInfo', JSON.stringify(userInfo));
          } else {
            sessionStorage.setItem('userInfo', JSON.stringify(userInfo));
          }
          
          // 通知父组件登录成功
          this.$emit('login-success', userInfo);
          this.$emit('close');
        } else {
          this.error = '登录失败，请检查用户名和密码';
        }
      } catch (error) {
        console.error('登录错误:', error);
        // 显示具体错误信息（后端返回的错误或默认提示）
        this.error = error.response?.data || '服务器错误，请稍后再试';
      } finally {
        this.isLoading = false;
      }
    },
    
    goToRegister() {
      this.$emit('switch-to-register');
    }
  }
}
</script>

<style scoped>
/* 原有样式保持不变，新增错误提示样式 */
.error-message {
  color: #ef4444; /* 红色错误提示 */
  padding: 8px 0;
  margin-bottom: 16px;
  font-size: 14px;
  text-align: left;
}

/* 其他原有样式... */
.login-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
}

.login-modal {
  background: #1e293b;
  border-radius: 12px;
  width: 90%;
  max-width: 450px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

/* 其余样式省略（保持不变） */
</style>