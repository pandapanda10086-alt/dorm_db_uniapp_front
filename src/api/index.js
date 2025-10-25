import request from '../utils/axiosConfig'
import { isDev } from '../config/envConfig'

// 导入API模块
import { authApi } from './authApi'
import { userApi } from './userApi'
import { loanApi } from './loanApi'

// 基础请求方法封装，支持重试和错误处理
const requestWithRetry = async (method, url, data, config = {}, retries = 0) => {
  try {
    // 根据HTTP方法类型调用正确的axios API
    if (method === 'get' || method === 'delete') {
      // get和delete方法使用config参数
      return await request[method](url, config)
    } else {
      // post、put等方法使用data参数
      return await request[method](url, data, config)
    }
  } catch (error) {
    // 只有在开发环境并且不是网络错误时才重试
    if (isDev && retries < 3 && error.response) {
      console.warn(`请求失败，正在重试 (${retries + 1}/3):`, url)
      // 延迟重试
      await new Promise(resolve => setTimeout(resolve, 1000 * (retries + 1)))
      return requestWithRetry(method, url, data, config, retries + 1)
    }
    throw error
  }
}

// 请求对象
const apiRequest = {
  get: (url, config) => requestWithRetry('get', url, {}, config),
  post: (url, data, config) => requestWithRetry('post', url, data, config || {}),
  put: (url, data, config) => requestWithRetry('put', url, data, config || {}),
  delete: (url, config) => requestWithRetry('delete', url, {}, config)
}

// 导出API接口
export {
  authApi,
  userApi,
  loanApi,
  requestWithRetry,
  apiRequest as request
}
export const api = {
  // 认证相关接口
  auth: {
    login: (data) => requestWithRetry('post', 'auth/login', data, {}),
    register: (data) => requestWithRetry('post', 'auth/register', data, {}),
    logout: () => requestWithRetry('post', 'auth/logout', {}, {}),
    getUserInfo: () => requestWithRetry('get', 'auth/user', {}, {})
  },
  
  // AI聊天相关接口
  ai: {
    // 发送聊天消息
    chat: (data) => request({
      url: 'ai/chat',
      method: 'post',
      data
    }),
    // 获取聊天历史
    getHistory: (params) => request({
      url: 'ai/chat/history',
      method: 'get',
      params
    }),
    // 清除聊天历史
    clearHistory: () => request({
      url: 'ai/chat/clear',
      method: 'delete'
    }),
    // 获取AI助手配置信息
    getAssistantInfo: () => request({
      url: 'ai/assistant/info',
      method: 'get'
    })
  },
  
  // 贷款计算相关接口
  loan: {
    // 计算贷款
    calculate: (data) => requestWithRetry('post', 'loan/calculate', data, {}),
    // 获取计算历史
    getHistory: (params = {}) => requestWithRetry('get', 'loan/history', {}, { params }),
    // 保存计算结果
    saveResult: (data) => requestWithRetry('post', 'loan/save', data, {}),
    // 保存计算历史（与loanApi.js保持一致的方法名）
    saveHistory: (data) => requestWithRetry('post', 'loan/save', data, {}),
    // 删除历史记录
    deleteHistory: (id) => requestWithRetry('delete', `loan/history/${id}`, {}, {}),
    // 获取贷款产品列表
    getProducts: () => requestWithRetry('get', 'loan/products', {}, {}),
    // 获取还款计划
    getRepaymentPlan: (params) => requestWithRetry('get', 'loan/repayment-plan', {}, { params })
  },
  
  // 用户相关接口
  user: {
    // 更新用户信息
    updateInfo: (data) => requestWithRetry('put', 'user/info', data, {}),
    // 修改密码
    changePassword: (data) => requestWithRetry('post', 'user/change-password', data, {}),
    // 获取用户设置
    getSettings: () => requestWithRetry('get', 'user/settings', {}, {}),
    // 保存用户设置
    saveSettings: (data) => requestWithRetry('post', 'user/settings', data, {})
  },
  
  // 系统相关接口
  system: {
    // 获取系统信息
    getInfo: () => requestWithRetry('get', 'system/info', {}, {}),
    // 获取系统公告
    getAnnouncements: () => requestWithRetry('get', 'system/announcements', {}, {}),
    // 获取API版本
    getVersion: () => requestWithRetry('get', 'system/version', {}, {})
  }
}

// 注意：request已在上方通过apiRequest as request导出，包含重试逻辑

export default api