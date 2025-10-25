// 环境配置文件
// 根据不同环境设置不同的API地址

// 默认配置
const defaultConfig = {
  baseURL: '/api',
  timeout: 10000,
  retryCount: 3,
  retryDelay: 1000
}

// 环境特定配置
const envConfigs = {
  // 开发环境
  development: {
    apiBaseUrl: 'http://47.79.77.183:5540', // 开发环境后端地址
    ...defaultConfig
  },
  // 生产环境
  production: {
    apiBaseUrl: 'http://47.79.77.183:5540', // 统一使用指定的后端地址
    timeout: 15000, // 生产环境超时时间更长
    ...defaultConfig
  },
  // 测试环境
  test: {
    apiBaseUrl: 'http://47.79.77.183:5540', // 统一使用指定的后端地址
    ...defaultConfig
  }
}

// 获取当前环境
const getCurrentEnvironment = () => {
  // 根据VUE_APP_ENV环境变量判断
  const env = process.env.VUE_APP_ENV || 'development'
  return envConfigs[env] || envConfigs.development
}

// 导出配置
const config = getCurrentEnvironment()

export default config

// 导出环境类型
export const currentEnv = process.env.VUE_APP_ENV || 'development'
export const isDev = currentEnv === 'development'
export const isProd = currentEnv === 'production'
export const isTest = currentEnv === 'test'