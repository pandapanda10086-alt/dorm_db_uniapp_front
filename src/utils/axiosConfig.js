import axios from 'axios'
import config from '../config/envConfig'

// 创建axios实例 - 简化版本，移除所有拦截器
const service = axios.create({
  baseURL: `${config.apiBaseUrl || 'http://47.79.77.183:5540'}/api`, // 使用环境配置中的API基础URL
  timeout: config.timeout || 5000, // 超时时间（默认5秒）
  withCredentials: true // 允许跨域携带Cookie
})

export default service