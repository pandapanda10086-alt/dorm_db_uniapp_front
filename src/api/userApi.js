import requestWithRetry from './index';

// 用户相关API
export const userApi = {
  /**
   * 获取所有用户
   * @returns {Promise} 用户列表
   */
  getAllUsers() {
    return requestWithRetry('get', '/user/all', {}, {});
  },
  
  /**
   * 根据ID获取用户信息
   * @param {number} id - 用户ID
   * @returns {Promise} 用户信息
   */
  getUserById(id) {
    return requestWithRetry('get', `/user/${id}`, {}, {});
  },
  
  /**
   * 更新用户信息
   * @param {number} id - 用户ID
   * @param {Object} userData - 用户数据
   * @returns {Promise} 更新结果
   */
  updateUser(id, userData) {
    return requestWithRetry('put', `/user/${id}`, userData, {});
  },
  
  /**
   * 删除用户
   * @param {number} id - 用户ID
   * @returns {Promise} 删除结果
   */
  deleteUser(id) {
    return requestWithRetry('delete', `/user/${id}`, {}, {});
  }
};

export default userApi;