<template>
  <div class="auth-page">
    <!-- 粒子背景 -->
    <ParticleBackground 
      :particle-count="50"
      :particle-size="4"
      :particle-speed="0.5"
      particle-color="#3b82f6"
      :particle-opacity="0.6"
    />
    
    <div class="auth-container">
      <div class="auth-header">
        <div class="app-logo">
          <div class="logo-icon">📊</div>
          <h1>智能贷款计算器</h1>
          <p>专业的AI金融计算平台</p>
        </div>
        
        <div class="auth-tabs">
          <button 
            class="auth-tab" 
            :class="{ active: activeTab === 'login' }"
            @click="activeTab = 'login'"
          >
            登录
          </button>
          <button 
            class="auth-tab" 
            :class="{ active: activeTab === 'register' }"
            @click="activeTab = 'register'"
          >
            注册
          </button>
        </div>
      </div>
      
      <div class="auth-form">
        <!-- 登录表单 -->
        <div v-if="activeTab === 'login'" class="form-content">
          <div class="form-group">
            <input 
              type="text" 
              v-model="loginForm.email" 
              placeholder="请输入用户名"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <input 
              type="password" 
              v-model="loginForm.password" 
              placeholder="请输入密码"
              class="form-input"
            />
          </div>
          
          <div class="form-options">
            <label class="remember-me">
              <input type="checkbox" v-model="loginForm.rememberMe" />
              <span>记住我</span>
            </label>
            <a href="#" class="forgot-password">忘记密码?</a>
          </div>
          
          <button 
            class="submit-btn" 
            @click="handleLogin"
            :disabled="loginLoading"
          >
            {{ loginLoading ? '登录中...' : '登录' }}
          </button>
        </div>
        
        <!-- 注册表单 -->
        <div v-if="activeTab === 'register'" class="form-content">
          <div class="form-group">
            <input 
              type="text" 
              v-model="registerForm.username" 
              placeholder="请输入用户名"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <input 
              type="email" 
              v-model="registerForm.email" 
              placeholder="请输入邮箱地址"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <input 
              type="tel" 
              v-model="registerForm.phone" 
              placeholder="请输入手机号"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <input 
              type="text" 
              v-model="registerForm.idCard" 
              placeholder="请输入身份证号"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <input 
              type="text" 
              v-model="registerForm.address" 
              placeholder="请输入地址"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <input 
              type="password" 
              v-model="registerForm.password" 
              placeholder="请输入密码"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <input 
              type="password" 
              v-model="registerForm.confirmPassword" 
              placeholder="请再次输入密码"
              class="form-input"
            />
          </div>
          
          <button 
            class="submit-btn" 
            @click="handleRegister"
            :disabled="registerLoading"
          >
            {{ registerLoading ? '注册中...' : '注册' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ParticleBackground from './ParticleBackground.vue'
import authApi from '../api/authApi';

export default {
  name: 'AuthPage',
  components: {
    ParticleBackground
  },
  data() {
        return {
          activeTab: 'login',
          loginForm: {
            email: '', // 后端使用username字段，前端显示用户名
            password: '',
            rememberMe: false
          },
          registerForm: {
            username: '',
            email: '',
            phone: '',
            idCard: '',
            address: '',
            password: '',
            confirmPassword: ''
          },
      loginLoading: false,
      registerLoading: false
    }
  },
  methods: {
    async handleLogin() {
      // 表单验证
      if (!this.loginForm.email.trim()) {
        alert('请输入用户名');
        return;
      }
      
      if (!this.loginForm.password) {
        alert('请输入密码');
        return;
      }
      
      this.loginLoading = true;
      
      try {
        // 实际调用后端登录API
        const credentials = {
          username: this.loginForm.email, // 后端使用username字段接收
          password: this.loginForm.password
        };
        
        console.log('登录请求参数:', credentials);
        const response = await authApi.login(credentials);
        
        console.log('登录响应:', response);
        if (response && response.data && response.data.token) {
          // 登录成功
          // 从响应中提取用户信息，优先使用后端返回的userId
          const userInfo = {
            username: this.loginForm.email.split('@')[0],
            email: this.loginForm.email,
            userId: response.data.userId || response.data.id || null // 尝试获取userId或id
          };
          
          // 保存token
          localStorage.setItem('token', response.data.token);
          
          // 保存用户信息
          const saveUserInfo = {
            ...userInfo,
            // 确保userId存在
            userId: userInfo.userId || localStorage.getItem('userId')
          };
          
          if (this.loginForm.rememberMe) {
            localStorage.setItem('userInfo', JSON.stringify(saveUserInfo));
          } else {
            sessionStorage.setItem('userInfo', JSON.stringify(saveUserInfo));
          }
          
          // 单独保存userId到localStorage，确保getCurrentUserId能正确获取
          if (userInfo.userId) {
            localStorage.setItem('userId', userInfo.userId.toString());
          } else {
            // 尝试从JWT解析userId
            try {
              const token = response.data.token;
              const parts = token.split('.');
              if (parts.length >= 2) {
                const base64Url = parts[1];
                const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                const payload = JSON.parse(window.atob(base64));
                if (payload.userId || payload.id) {
                  const userId = payload.userId || payload.id;
                  localStorage.setItem('userId', userId.toString());
                  userInfo.userId = userId;
                } else if (payload.username) {
                  // 如果有username但没有userId，基于username生成唯一ID
                  const usernameHash = payload.username.split('').reduce((acc, char) => {
                    return acc + char.charCodeAt(0);
                  }, 0);
                  localStorage.setItem('userId', usernameHash.toString());
                  userInfo.userId = usernameHash;
                  console.log('基于username生成的临时用户ID:', usernameHash);
                }
              }
            } catch (e) {
              console.warn('解析JWT获取userId失败，使用基于username的临时ID:', e);
              // 即使JWT解析失败，也基于登录时的用户名生成唯一ID
              const usernameHash = credentials.username.split('').reduce((acc, char) => {
                return acc + char.charCodeAt(0);
              }, 0);
              localStorage.setItem('userId', usernameHash.toString());
              userInfo.userId = usernameHash;
              console.log('基于登录用户名生成的临时用户ID:', usernameHash);
            }
          }
          
          // 存储登录状态
          localStorage.setItem('isLoggedIn', 'true');
          
          console.log('保存的用户信息:', userInfo);
          // 通知父组件登录成功
          this.$emit('login-success', userInfo);
        } else {
          alert('登录失败，请检查用户名和密码');
        }
      } catch (error) {
        console.error('登录失败:', error);
        // 提供更详细的错误信息
        let errorMessage = '登录失败，请检查您的用户名和密码';
        if (error.response) {
          console.error('响应错误详情:', error.response);
          if (error.response.data && error.response.data.message) {
            errorMessage = error.response.data.message;
          } else if (error.response.status === 500) {
            errorMessage = '服务器内部错误，请稍后再试';
          } else if (error.response.status === 401) {
            errorMessage = '用户名或密码错误';
          } else {
            errorMessage = `服务器错误 (${error.response.status}): ${error.response.statusText || '未知错误'}`;
          }
        } else if (error.request) {
          errorMessage = '网络请求失败，请检查您的网络连接';
        }
        alert(errorMessage);
      } finally {
        this.loginLoading = false;
      }
    },
    async handleRegister() {
      // 表单验证
      if (!this.registerForm.username.trim()) {
        alert('请输入用户名');
        return;
      }
      
      if (!this.registerForm.email.trim()) {
        alert('请输入邮箱地址');
        return;
      }
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(this.registerForm.email)) {
        alert('请输入有效的邮箱地址');
        return;
      }
      
      if (!this.registerForm.idCard.trim()) {
        alert('请输入身份证号');
        return;
      }
      
      const idCardRegex = /^\d{17}[\dXx]$/;
      if (!idCardRegex.test(this.registerForm.idCard)) {
        alert('请输入有效的身份证号');
        return;
      }
      
      if (!this.registerForm.address.trim()) {
        alert('请输入地址');
        return;
      }
      
      if (!this.registerForm.password) {
        alert('请输入密码');
        return;
      }
      
      if (this.registerForm.password.length < 6) {
        alert('密码长度不能少于6位');
        return;
      }
      
      if (this.registerForm.password !== this.registerForm.confirmPassword) {
        alert('两次输入的密码不一致');
        return;
      }
      
      this.registerLoading = true;
      
      try {
        // 准备注册数据 - 包含用户提供的所有字段
        const userData = {
          username: this.registerForm.username,
          password: this.registerForm.password,
          email: this.registerForm.email,
          phone: this.registerForm.phone || null,
          name: this.registerForm.username,
          idCard: this.registerForm.idCard || '',
          address: this.registerForm.address || '',
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        // 实际调用后端注册API
        await authApi.register(userData);
        
        // 注册成功的用户信息
        const userInfo = {
          username: this.registerForm.username,
          email: this.registerForm.email,
          phone: this.registerForm.phone
        };
        
        try {
          // 尝试自动登录，使用username而非email
          const loginResponse = await authApi.login({
            username: this.registerForm.username, // 修改为使用username登录
            password: this.registerForm.password
          });
          
          if (loginResponse && loginResponse.data && loginResponse.data.token) {
            // 登录成功
            // 保存token
            localStorage.setItem('token', loginResponse.data.token);
            
            // 从响应中提取userId
            if (loginResponse.data.userId || loginResponse.data.id) {
              userInfo.userId = loginResponse.data.userId || loginResponse.data.id;
              localStorage.setItem('userId', userInfo.userId.toString());
            } else {
              // 尝试从JWT解析userId
              try {
                const token = loginResponse.data.token;
                const parts = token.split('.');
                if (parts.length >= 2) {
                  const base64Url = parts[1];
                  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                  const payload = JSON.parse(window.atob(base64));
                  if (payload.userId || payload.id) {
                    const userId = payload.userId || payload.id;
                    localStorage.setItem('userId', userId.toString());
                    userInfo.userId = userId;
                  }
                }
              } catch (e) {
                console.warn('解析JWT获取userId失败:', e);
              }
            }
            
            // 保存用户信息
            localStorage.setItem('userInfo', JSON.stringify(userInfo));
            localStorage.setItem('isLoggedIn', 'true');
            
            console.log('注册成功后保存的用户信息:', userInfo);
            
            // 通知父组件注册成功
            this.$emit('register-success', userInfo);
            alert('注册成功并自动登录！');
          }
        } catch (loginError) {
          console.warn('自动登录失败，但注册已成功:', loginError);
          // 注册成功但自动登录失败，仍然认为注册成功
          alert('注册成功！请手动登录以继续使用。');
          this.$emit('switch-to-login'); // 切换到登录界面
        }
      } catch (registerError) {
        console.error('注册错误:', registerError);
        // 更友好的错误处理
        let errorMessage = '注册失败';
        if (registerError.response?.data) {
          if (typeof registerError.response.data === 'string') {
            errorMessage = registerError.response.data;
          } else if (registerError.response.data.message) {
            errorMessage = registerError.response.data.message;
          } else {
            errorMessage = '注册失败: 服务器返回错误';
          }
        } else if (registerError.message) {
          errorMessage = registerError.message;
        }
        alert(errorMessage);
      } finally {
        this.registerLoading = false;
      }
    }
  }
}
</script>

<style scoped>
.auth-page {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  overflow: hidden;
  position: relative;
}

/* 背景装饰 - 修改以避免底部分界线 */
.auth-page::before {
  content: '';
  position: absolute;
  top: -100%;
  left: -100%;
  width: 300%;
  height: 300%;
  background: radial-gradient(circle, rgba(79, 70, 229, 0.1) 0%, transparent 80%);
  animation: rotate 20s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.auth-container {
  background: rgba(30, 41, 59, 0.8);
  border-radius: 20px;
  padding: 40px;
  width: 100%;
  max-width: 450px;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(148, 163, 184, 0.1);
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  z-index: 10;
}

.auth-header {
  text-align: center;
  margin-bottom: 40px;
}

.app-logo {
  margin-bottom: 30px;
}

.logo-icon {
  font-size: 48px;
  margin-bottom: 16px;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.app-logo h1 {
  color: #f8fafc;
  font-size: 28px;
  margin: 0 0 8px 0;
  font-weight: 700;
}

.app-logo p {
  color: #94a3b8;
  font-size: 16px;
  margin: 0;
}

.auth-tabs {
  display: flex;
  background: rgba(51, 65, 85, 0.5);
  border-radius: 12px;
  padding: 4px;
  margin-top: 20px;
}

.auth-tab {
  flex: 1;
  padding: 12px 24px;
  border: none;
  background: transparent;
  color: #94a3b8;
  font-size: 16px;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.auth-tab.active {
  background: #3b82f6;
  color: white;
}

.auth-tab:hover:not(.active) {
  color: #f8fafc;
}

.auth-form {
  margin-top: 20px;
}

.form-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  position: relative;
}

.form-input {
  width: 100%;
  padding: 14px 20px;
  background: rgba(51, 65, 85, 0.5);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 12px;
  color: #f8fafc;
  font-size: 16px;
  transition: all 0.3s;
}

.form-input:focus {
  outline: none;
  border-color: #3b82f6;
  background: rgba(51, 65, 85, 0.8);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-input::placeholder {
  color: #64748b;
}

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.remember-me {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #94a3b8;
  font-size: 14px;
  cursor: pointer;
}

.remember-me input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: #3b82f6;
}

.forgot-password {
  color: #3b82f6;
  font-size: 14px;
  text-decoration: none;
  transition: color 0.3s;
}

.forgot-password:hover {
  color: #60a5fa;
  text-decoration: underline;
}

.submit-btn {
  width: 100%;
  padding: 16px;
  background: #3b82f6;
  border: none;
  border-radius: 12px;
  color: white;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s;
  margin-top: 10px;
}

.submit-btn:hover:not(:disabled) {
  background: #2563eb;
  transform: translateY(-2px);
  box-shadow: 0 10px 25px -5px rgba(59, 130, 246, 0.4);
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* 响应式设计 */
@media (max-width: 480px) {
  .auth-container {
    padding: 30px 24px;
  }
  
  .app-logo h1 {
    font-size: 24px;
  }
  
  .auth-tab {
    padding: 10px 16px;
    font-size: 14px;
  }
  
  .form-input {
    padding: 12px 16px;
    font-size: 14px;
  }
  
  .submit-btn {
    padding: 14px;
    font-size: 16px;
  }
}
</style>