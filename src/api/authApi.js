import { requestWithRetry } from './index';

// 认证相关API
export const authApi = {
  /**
   * 用户登录
   * @param {Object} credentials - 登录凭证
   * @param {string} credentials.username - 用户名
   * @param {string} credentials.password - 密码
   * @returns {Promise} 登录结果
   */
  login(credentials) {
    return requestWithRetry('post', 'auth/login', credentials, {});
  },
  
  /**
   * 用户注册
   * @param {Object} userData - 用户数据
   * @returns {Promise} 注册结果
   */
  register(userData) {
    return requestWithRetry('post', 'auth/register', userData, {});
  },
  
  /**
   * 测试认证服务
   * @returns {Promise} 测试结果
   */
  test() {
    return requestWithRetry('get', 'auth/test', {}, {});
  }
};

export default authApi;