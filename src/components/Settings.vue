<template>
  <div class="settings-page">
    <div class="settings-header">
      <h3>个人设置</h3>
      <p>管理您的个人信息和偏好设置</p>
    </div>
    
    <div class="settings-grid">
      <!-- 个人信息卡片 -->
      <div class="settings-card">
        <h4>个人信息</h4>
        <div class="info-form">
          <div class="form-group">
            <label>用户名</label>
            <input 
              type="text" 
              v-model="userInfo.username" 
              class="form-input"
              :readonly="!isEditingInfo"
            />
          </div>
          <div class="form-group">
            <label>邮箱</label>
            <input 
              type="email" 
              v-model="userInfo.email" 
              class="form-input"
              :readonly="!isEditingInfo"
            />
          </div>
          <div class="form-group">
            <label>手机号</label>
            <input 
              type="tel" 
              v-model="userInfo.phone" 
              class="form-input"
              :readonly="!isEditingInfo"
            />
          </div>
          <div class="form-actions">
            <button 
              v-if="!isEditingInfo" 
              @click="isEditingInfo = true"
              class="edit-btn"
            >
              编辑资料
            </button>
            <div v-else class="save-cancel-buttons">
              <button @click="saveInfo" class="save-btn">
                保存
              </button>
              <button @click="cancelEditInfo" class="cancel-btn">
                取消
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 偏好设置卡片 -->
      <div class="settings-card">
        <h4>偏好设置</h4>
        <div class="preference-item">
          <div class="preference-info">
            <span class="preference-label">自动保存计算结果</span>
            <span class="preference-desc">每次计算后自动保存到历史记录</span>
          </div>
          <label class="switch">
            <input 
              type="checkbox" 
              v-model="preferences.autoSave"
              @change="savePreferences"
            />
            <span class="slider"></span>
          </label>
        </div>
        
        <div class="preference-item">
          <div class="preference-info">
            <span class="preference-label">启用AI建议</span>
            <span class="preference-desc">根据您的输入提供智能贷款建议</span>
          </div>
          <label class="switch">
            <input 
              type="checkbox" 
              v-model="preferences.enableAI"
              @change="savePreferences"
            />
            <span class="slider"></span>
          </label>
        </div>
        
        <div class="preference-item">
          <div class="preference-info">
            <span class="preference-label">邮件通知</span>
            <span class="preference-desc">接收计算结果和重要更新的邮件提醒</span>
          </div>
          <label class="switch">
            <input 
              type="checkbox" 
              v-model="preferences.emailNotifications"
              @change="savePreferences"
            />
            <span class="slider"></span>
          </label>
        </div>
      </div>
      
      <!-- 安全设置卡片 -->
      <div class="settings-card">
        <h4>安全设置</h4>
        <div class="security-item">
          <div class="security-info">
            <span class="security-label">修改密码</span>
            <span class="security-desc">定期更换密码可以提高安全性</span>
          </div>
          <button class="security-action-btn" @click="showChangePasswordModal = true">
            修改密码
          </button>
        </div>
        
        <div class="security-item">
          <div class="security-info">
            <span class="security-label">双重认证</span>
            <span class="security-desc">开启双重认证，保护账户安全</span>
          </div>
          <button class="security-action-btn" @click="show2FAModal = true">
            {{ userInfo.twoFactorEnabled ? '已开启' : '设置' }}
          </button>
        </div>
        
        <div class="security-item">
          <div class="security-info">
            <span class="security-label">登录历史</span>
            <span class="security-desc">查看最近的登录记录</span>
          </div>
          <button class="security-action-btn" @click="viewLoginHistory">
            查看
          </button>
        </div>
      </div>
      
      <!-- 账户管理卡片 -->
      <div class="settings-card">
        <h4>账户管理</h4>
        <div class="account-item">
          <div class="account-info">
            <span class="account-label">账户状态</span>
            <span class="account-status active">活跃</span>
          </div>
        </div>
        
        <div class="account-item">
          <div class="account-info">
            <span class="account-label">注册时间</span>
            <span class="account-date">2023-09-01</span>
          </div>
        </div>
        
        <div class="account-item">
          <div class="account-info">
            <span class="account-label">存储空间</span>
            <span class="account-storage">5.2 MB / 50 MB</span>
          </div>
          <div class="storage-bar">
            <div class="storage-progress" style="width: 10%"></div>
          </div>
        </div>
        
        <button class="delete-account-btn" @click="showDeleteAccountModal = true">
          删除账户
        </button>
      </div>
    </div>
    
    <!-- 修改密码弹窗 -->
    <div v-if="showChangePasswordModal" class="modal-overlay" @click="closeModals">
      <div class="modal" @click.stop>
        <h4>修改密码</h4>
        <div class="modal-form">
          <div class="form-group">
            <label>当前密码</label>
            <input type="password" v-model="passwordForm.currentPassword" class="form-input" />
          </div>
          <div class="form-group">
            <label>新密码</label>
            <input type="password" v-model="passwordForm.newPassword" class="form-input" />
          </div>
          <div class="form-group">
            <label>确认新密码</label>
            <input type="password" v-model="passwordForm.confirmPassword" class="form-input" />
          </div>
        </div>
        <div class="modal-actions">
          <button @click="changePassword" class="save-btn">确认修改</button>
          <button @click="showChangePasswordModal = false" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { api } from '../api/index';

export default {
  name: 'SettingsPage',
  data() {
    return {
      isEditingInfo: false,
      userInfo: {
        username: '张三',
        email: 'zhangsan@example.com',
        phone: '13800138000',
        twoFactorEnabled: false
      },
      originalUserInfo: {},
      preferences: {
        autoSave: true,
        enableAI: true,
        emailNotifications: true
      },
      showChangePasswordModal: false,
      show2FAModal: false,
      showDeleteAccountModal: false,
      passwordForm: {
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }
    }
  },
  mounted() {
    // 保存原始用户信息，用于取消编辑
    this.originalUserInfo = { ...this.userInfo };
    // 从API获取用户信息和设置
    this.fetchUserInfo();
    this.fetchUserSettings();
  },
  methods: {
    async fetchUserInfo() {
      try {
        // 从localStorage获取当前用户ID（实际应从JWT token中解析）
        const userId = localStorage.getItem('userId');
        const username = localStorage.getItem('username');
        
        // 添加详细调试信息
        console.log('localStorage中的userId:', userId);
        console.log('localStorage中的username:', username);
        console.log('userId类型:', typeof userId);
        
        if (!userId) {
          console.warn('未找到用户ID，无法获取用户信息');
          // 尝试使用username作为备选
          if (username) {
            console.log('尝试使用username作为用户标识:', username);
          }
          return;
        }
        
        console.log('正在从后端获取用户信息，用户ID:', userId);
        
        // 使用后端现有接口获取用户信息
        const response = await api.user.getUserById(userId);
        
        if (response && response.data) {
          // 更新用户信息
          this.userInfo = {
            username: response.data.username || this.userInfo.username,
            email: response.data.email || this.userInfo.email,
            phone: response.data.phone || this.userInfo.phone,
            twoFactorEnabled: response.data.twoFactorEnabled || false
          };
          this.originalUserInfo = { ...this.userInfo };
          console.log('成功从后端获取用户信息:', this.userInfo);
        } else {
          console.warn('后端返回数据格式异常:', response);
        }
      } catch (apiError) {
        console.error('从API获取用户信息失败:', apiError);
        // 显示错误提示给用户
        if (apiError.response) {
          console.error('响应状态:', apiError.response.status);
          console.error('响应数据:', apiError.response.data);
        }
      }
    },
    
    async fetchUserSettings() {
      try {
        // 由于后端暂无专门的设置接口，优先从localStorage获取本地保存的设置
        const savedPreferences = localStorage.getItem('userPreferences');
        if (savedPreferences) {
          this.preferences = JSON.parse(savedPreferences);
        }
        
        // 尝试使用后端接口获取（如果后端已实现）
        try {
          const response = await api.user.getSettings();
          if (response.data && response.data.preferences) {
            this.preferences = response.data.preferences;
            // 同步到localStorage
            localStorage.setItem('userPreferences', JSON.stringify(this.preferences));
          }
        } catch (error) {
          console.warn('获取用户设置失败，使用本地存储值:', error);
        }
      } catch (error) {
        console.error('获取用户设置异常:', error);
      }
    },
    async saveInfo() {
      try {
        // 从localStorage获取当前用户ID
        const userId = localStorage.getItem('userId');
        const username = localStorage.getItem('username');
        
        // 添加详细调试信息
        console.log('保存时localStorage中的userId:', userId);
        console.log('保存时localStorage中的username:', username);
        
        if (!userId) {
          console.error('未找到用户ID，无法保存用户信息');
          alert('用户未登录，无法保存信息！');
          return;
        }
        
        console.log('正在保存用户信息到后端，用户ID:', userId);
        console.log('发送的数据:', {
          userId: userId,
          userData: {
            username: this.userInfo.username,
            email: this.userInfo.email,
            phone: this.userInfo.phone
          }
        });
        
        // 使用后端现有接口更新用户信息
        const userDataForBackend = {
          username: this.userInfo.username,
          email: this.userInfo.email,
          phone: this.userInfo.phone
          // 根据后端实体结构添加其他必要字段
        };
        
        const response = await api.user.updateUser(userId, userDataForBackend);
        
        if (response && response.data) {
          console.log('保存用户信息成功:', response.data);
          this.originalUserInfo = { ...this.userInfo };
          this.isEditingInfo = false;
          alert('保存成功！');
        } else {
          console.warn('后端返回数据异常:', response);
          alert('保存成功，但返回数据异常！');
        }
      } catch (error) {
        console.error('保存用户信息失败:', error);
        // 显示更具体的错误信息
        if (error.response) {
          console.error('响应状态:', error.response.status);
          console.error('响应数据:', error.response.data);
          alert(`保存失败: ${error.response.status} - ${error.response.data.message || '服务器错误'}`);
        } else {
          alert('保存失败，请检查网络连接后重试！');
        }
      }
    },
    cancelEditInfo() {
      this.userInfo = { ...this.originalUserInfo };
      this.isEditingInfo = false;
    },
    async savePreferences() {
      try {
        // 先保存到本地存储作为备份
        localStorage.setItem('userPreferences', JSON.stringify(this.preferences));
        
        // 尝试保存到后端
        try {
          await api.user.saveSettings(this.preferences);
          console.log('成功将偏好设置保存到后端:', this.preferences);
        } catch (error) {
          console.warn('保存设置到后端失败，但已保存到本地:', error);
        }
      } catch (error) {
        console.error('保存偏好设置异常:', error);
      }
    },
    async changePassword() {
      // 验证密码一致性
      if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
        alert('新密码和确认密码不一致！');
        return;
      }
      
      try {
        // 从localStorage获取当前用户ID
        const userId = localStorage.getItem('userId');
        
        if (!userId) {
          console.error('未找到用户ID，无法修改密码');
          alert('用户未登录，无法修改密码！');
          return;
        }
        
        console.log('正在修改用户密码，用户ID:', userId);
        
        // 尝试调用后端密码修改接口
        try {
          // 如果后端有专门的密码修改接口
          await api.user.changePassword(this.passwordForm);
          console.log('修改密码成功');
        } catch (apiError) {
          console.warn('密码修改API调用失败，尝试使用更新用户接口:', apiError);
          // 备选方案：尝试在用户更新接口中包含密码信息
          const userDataWithPassword = {
            username: this.userInfo.username,
            email: this.userInfo.email,
            phone: this.userInfo.phone,
            password: this.passwordForm.newPassword // 根据后端实体结构调整
          };
          await api.user.updateUser(userId, userDataWithPassword);
        }
        
        this.showChangePasswordModal = false;
        // 清空表单
        this.passwordForm = {
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        };
        alert('密码修改成功！');
      } catch (error) {
        console.error('修改密码失败:', error);
        // 显示更具体的错误信息
        if (error.response) {
          console.error('响应状态:', error.response.status);
          console.error('响应数据:', error.response.data);
          alert(`密码修改失败: ${error.response.status} - ${error.response.data.message || '服务器错误'}`);
        } else {
          alert('密码修改失败，请检查网络连接后重试！');
        }
      }
    },
    async viewLoginHistory() {
      try {
        console.log('查看登录历史');
        // 登录历史API尚未实现
        alert('登录历史功能开发中...');
      } catch (error) {
        console.error('获取登录历史失败:', error);
        alert('获取登录历史失败，请重试！');
      }
    },
    closeModals() {
        this.showChangePasswordModal = false;
        this.show2FAModal = false;
        this.showDeleteAccountModal = false;
      },
      
      async deleteAccount() {
        if (confirm('确定要删除您的账户吗？此操作不可撤销！')) {
          try {
            // 尝试调用删除账户API
            // await api.user.deleteAccount();
            console.log('账户删除操作:', this.userInfo.username);
            alert('账户删除功能已触发（模拟）');
            this.showDeleteAccountModal = false;
          } catch (error) {
            console.error('删除账户失败:', error);
            alert('删除账户失败，请重试！');
          }
        }
      }
  }
}
</script>

<style scoped>
.settings-page {
  padding: 20px;
  background: #0f172a;
  color: #e2e8f0;
  min-height: 100vh;
}

.settings-header h3 {
  margin: 0 0 8px 0;
  font-size: 20px;
  color: #f8fafc;
}

.settings-header p {
  margin: 0 0 24px 0;
  font-size: 14px;
  color: #94a3b8;
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
  gap: 24px;
}

.settings-card {
  background: #1e293b;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.settings-card h4 {
  margin: 0 0 20px 0;
  font-size: 18px;
  color: #f8fafc;
}

/* 表单样式 */
.info-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 14px;
  color: #94a3b8;
}

.form-input {
  padding: 10px 12px;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #334155;
  color: white;
  font-size: 14px;
}

.form-input:read-only {
  background: #0f172a;
  color: #94a3b8;
}

.form-actions {
  margin-top: 8px;
}

.edit-btn,
.save-btn,
.cancel-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.edit-btn,
.save-btn {
  background: #3b82f6;
  color: white;
}

.cancel-btn {
  background: #475569;
  color: white;
  margin-left: 12px;
}

.save-cancel-buttons {
  display: flex;
  gap: 12px;
}

/* 偏好设置样式 */
.preference-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid #334155;
}

.preference-item:last-child {
  border-bottom: none;
}

.preference-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.preference-label {
  font-size: 14px;
  color: #f8fafc;
}

.preference-desc {
  font-size: 12px;
  color: #94a3b8;
}

/* 开关样式 */
.switch {
  position: relative;
  display: inline-block;
  width: 48px;
  height: 24px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #475569;
  transition: .4s;
  border-radius: 24px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
}

input:checked + .slider {
  background-color: #3b82f6;
}

input:checked + .slider:before {
  transform: translateX(24px);
}

/* 安全设置样式 */
.security-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid #334155;
}

.security-item:last-child {
  border-bottom: none;
}

.security-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.security-label {
  font-size: 14px;
  color: #f8fafc;
}

.security-desc {
  font-size: 12px;
  color: #94a3b8;
}

.security-action-btn {
  padding: 6px 16px;
  background: #334155;
  border: 1px solid #475569;
  border-radius: 6px;
  color: #e2e8f0;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.security-action-btn:hover {
  background: #475569;
}

/* 账户管理样式 */
.account-item {
  margin-bottom: 20px;
}

.account-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.account-label {
  font-size: 14px;
  color: #94a3b8;
}

.account-status {
  font-size: 14px;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 500;
}

.account-status.active {
  background: #10b981;
  color: white;
}

.account-date {
  font-size: 14px;
  color: #e2e8f0;
}

.account-storage {
  font-size: 14px;
  color: #e2e8f0;
}

.storage-bar {
  height: 6px;
  background: #334155;
  border-radius: 3px;
  overflow: hidden;
}

.storage-progress {
  height: 100%;
  background: #3b82f6;
}

.delete-account-btn {
  width: 100%;
  padding: 10px;
  background: #ef4444;
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.delete-account-btn:hover {
  background: #dc2626;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal {
  background: #1e293b;
  border-radius: 12px;
  padding: 24px;
  width: 90%;
  max-width: 400px;
}

.modal h4 {
  margin: 0 0 20px 0;
  font-size: 18px;
  color: #f8fafc;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 20px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>