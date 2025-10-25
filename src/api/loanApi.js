import { requestWithRetry } from './index';

// 贷款相关API
export const loanApi = {
  /**
   * 计算贷款
   * @param {Object} params - 贷款参数
   * @param {string|number} params.amount - 贷款金额
   * @param {string|number} params.rate - 利率
   * @param {number} params.term - 贷款期限（月）
   * @returns {Promise} 计算结果
   */
  calculateLoan(params) {
    return requestWithRetry('post', '/loan/calculate', params, {});
  },
  
  /**
   * 获取用户贷款历史
   * @param {number} userId - 用户ID
   * @returns {Promise} 贷款历史列表
   */
  getUserLoanHistory(userId) {
    // 验证userId是否有效
    if (typeof userId !== 'number' || userId <= 0 || isNaN(userId)) {
      console.error('无效的userId参数:', userId);
      // 返回一个被拒绝的Promise，避免发送无效请求
      return Promise.reject(new Error('无效的用户ID'));
    }
    
    console.log('获取用户ID:', userId, '的贷款历史');
    return requestWithRetry('get', `/loan/history/user/${userId}`, {}, {});
  },
  
  /**
   * 保存贷款计算记录
   * @param {Object} saveData - 保存数据
   * @param {number} saveData.userId - 用户ID
   * @returns {Promise} 保存结果
   */
  save(saveData) {
    console.log('===== API层收到保存请求 =====');
    console.log('收到的saveData:', JSON.stringify(saveData));
    
    // 验证参数
    if (!saveData || !saveData.userId) {
      console.error('保存历史记录缺少必要参数(userId):', saveData);
      return Promise.reject(new Error('保存失败：缺少必要参数'));
    }
    
    // 准备完整的数据对象，确保包含后端需要的所有字段
    const completeData = {
      ...saveData,
      applyTime: new Date().toISOString(), // 添加申请时间
      approveTime: null, // 初始化审批时间为null
      updatedAt: new Date().toISOString() // 添加更新时间
    };
    
    console.log('验证通过，准备发送请求到 /loan/save');
    console.log('完整的数据对象:', JSON.stringify(completeData));
    
    // 直接调用requestWithRetry方法，确保使用正确的路径
    return requestWithRetry('post', '/loan/save', completeData, {});
  },
  
  /**
   * 删除贷款历史记录
   * @param {number} historyId - 历史记录ID
   * @returns {Promise} 删除结果
   */
  deleteHistory(historyId) {
    return requestWithRetry('delete', `/loan/history/${historyId}`, {}, {});
  },
  
  /**
   * 提交贷款申请
   * @param {Object} loanData - 贷款申请数据
   * @returns {Promise} 申请结果
   */
  applyLoan(loanData) {
    return requestWithRetry('post', '/loan/apply', loanData, {});
  }
};

export default loanApi;