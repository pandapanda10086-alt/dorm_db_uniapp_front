<template>
  <div class="register-container">
    <div class="register-modal" @click.stop>
      <div class="register-header">
        <h2>注册账号</h2>
        <button class="close-btn" @click="$emit('close')">×</button>
      </div>
      
      <div class="register-form">
        <div class="form-group">
          <label for="username">用户名</label>
          <input 
            type="text" 
            id="username"
            v-model="form.username"
            placeholder="请设置用户名"
            class="form-input"
          />
        </div>
        
        <div class="form-group">
          <label for="email">邮箱</label>
          <input 
            type="email" 
            id="email"
            v-model="form.email"
            placeholder="请输入邮箱地址"
            class="form-input"
          />
        </div>
        
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password"
            v-model="form.password"
            placeholder="请设置密码（不少于8位）"
            class="form-input"
          />
        </div>
        
        <div class="form-group">
          <label for="confirmPassword">确认密码</label>
          <input 
            type="password" 
            id="confirmPassword"
            v-model="form.confirmPassword"
            placeholder="请再次输入密码"
            class="form-input"
          />
        </div>
        
        <div class="form-group agree-terms">
          <label class="terms-checkbox">
            <input type="checkbox" v-model="form.agreeTerms" />
            <span>我已阅读并同意<a href="#" class="terms-link">用户协议</a>和<a href="#" class="terms-link">隐私政策</a></span>
          </label>
        </div>
        
        <button 
          class="register-btn" 
          @click="handleRegister"
          :disabled="isLoading"
        >
          {{ isLoading ? '注册中...' : '立即注册' }}
        </button>
        
        <div class="login-link">
          <span>已有账号？</span>
          <button class="login-btn-text" @click="goToLogin">返回登录</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'RegisterModal',
  data() {
    return {
      form: {
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        agreeTerms: false
      },
      isLoading: false
    }
  },
  methods: {
    handleRegister() {
      // 表单验证
      if (!this.form.username.trim()) {
        alert('请输入用户名');
        return;
      }
      
      if (!this.form.email.trim()) {
        alert('请输入邮箱');
        return;
      }
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(this.form.email)) {
        alert('请输入有效的邮箱地址');
        return;
      }
      
      if (!this.form.password) {
        alert('请输入密码');
        return;
      }
      
      if (this.form.password.length < 8) {
        alert('密码长度不能少于8位');
        return;
      }
      
      if (this.form.password !== this.form.confirmPassword) {
        alert('两次输入的密码不一致');
        return;
      }
      
      if (!this.form.agreeTerms) {
        alert('请阅读并同意用户协议和隐私政策');
        return;
      }
      
      this.isLoading = true;
      
      // 模拟注册请求
      setTimeout(() => {
        // 这里只是模拟，实际应该调用注册API
        const userInfo = {
          username: this.form.username,
          email: this.form.email
        };
        
        // 注册成功后直接登录
        localStorage.setItem('userInfo', JSON.stringify(userInfo));
        
        this.$emit('register-success', userInfo);
        this.$emit('close');
        
        this.isLoading = false;
      }, 1500);
    },
    goToLogin() {
      this.$emit('switch-to-login');
    }
  }
}
</script>

<style scoped>
.register-container {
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

.register-modal {
  background: #1e293b;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.register-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 24px 0 24px;
  margin-bottom: 24px;
}

.register-header h2 {
  margin: 0;
  color: #f8fafc;
  font-size: 24px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 28px;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #334155;
  color: #f8fafc;
}

.register-form {
  padding: 0 24px 24px 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: #cbd5e1;
  font-weight: 500;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #334155;
  color: white;
  font-size: 14px;
  transition: all 0.3s;
}

.form-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-input::placeholder {
  color: #94a3b8;
}

.agree-terms {
  margin-bottom: 24px;
}

.terms-checkbox {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: #cbd5e1;
}

.terms-checkbox input[type="checkbox"] {
  margin-top: 3px;
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: #3b82f6;
}

.terms-link {
  color: #3b82f6;
  text-decoration: none;
  transition: color 0.2s;
}

.terms-link:hover {
  color: #60a5fa;
  text-decoration: underline;
}

.register-btn {
  width: 100%;
  padding: 12px;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  margin-bottom: 16px;
}

.register-btn:hover:not(:disabled) {
  background: #2563eb;
  transform: translateY(-1px);
}

.register-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.login-link {
  text-align: center;
  font-size: 14px;
  color: #94a3b8;
}

.login-btn-text {
  background: none;
  border: none;
  color: #3b82f6;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
  margin-left: 4px;
  transition: color 0.2s;
}

.login-btn-text:hover {
  color: #60a5fa;
  text-decoration: underline;
}
</style>