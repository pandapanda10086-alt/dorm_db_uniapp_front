import { authApi, userApi, loanApi, request } from '../api'
import config from '../config/envConfig'
import { isDev } from '../config/envConfig'

/**
 * API服务类，提供更高级的API调用功能
 */
class ApiService {
  constructor() {
    this.authApi = authApi
    this.userApi = userApi
    this.loanApi = loanApi
    this.request = request
    this.config = config
    this.isDev = isDev
    // Moonshot AI配置
    this.moonshotConfig = {
      apiKey: "sk-JLZEtXfb2CMpEMRA0bGNp5NHq5WOqKAGsN5BOMU2hdSQf95S",
      baseURL: "https://api.moonshot.cn/v1",
      model: "moonshot-v1-8k"
    };
  }

  /**
   * 发送请求的通用方法
   * @param {string} method - 请求方法
   * @param {string} url - 请求URL
   * @param {object} options - 请求选项
   * @returns {Promise}
   */
  async sendRequest(method, url, options = {}) {
    try {
      const startTime = Date.now()
      
      // 添加请求日志
      if (this.isDev) {
        console.log(`[API请求] ${method.toUpperCase()} ${url}`, options)
      }
      
      const response = await this.request[method](url, options)
      
      const endTime = Date.now()
      
      // 添加响应日志
      if (this.isDev) {
        console.log(`[API响应] ${method.toUpperCase()} ${url} - ${endTime - startTime}ms`, response)
      }
      
      return response
    } catch (error) {
      this.handleError(error, method, url)
      throw error
    }
  }

  /**
   * 发送Moonshot AI请求
   * @param {Array} messages - 消息数组
   * @param {Object} options - 其他选项
   * @returns {Promise} - 返回AI响应
   */
  async sendMoonshotRequest(messages, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000); // 延长AI请求超时时间到120秒

    try {
      const response = await fetch(`${this.moonshotConfig.baseURL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.moonshotConfig.apiKey}`
        },
        body: JSON.stringify({
          model: this.moonshotConfig.model,
          messages: messages,
          temperature: options.temperature || 0.6,
          ...options
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Moonshot API错误! 状态码: ${response.status}`);
      }

      const data = await response.json();
      
      if (this.isDev) {
        console.log('Moonshot AI响应:', data);
      }

      // 格式化响应
      return this.formatMoonshotResponse(data);
    } catch (error) {
      clearTimeout(timeoutId);
      return this.handleMoonshotError(error);
    }
  }

  /**
   * 格式化Moonshot AI响应
   * @param {Object} data - AI响应数据
   * @returns {Object} - 格式化后的响应
   */
  formatMoonshotResponse(data) {
    if (data && data.choices && data.choices.length > 0) {
      const content = data.choices[0].message?.content || '';
      
      // 提取隐藏的贷款数据JSON
      const loanDataMatch = content.match(/```loan_data\s*([\s\S]*?)\s*```/);
      let loanData = null;
      
      if (loanDataMatch && loanDataMatch[1]) {
        try {
          loanData = JSON.parse(loanDataMatch[1]);
          // 移除响应中的JSON部分
          const cleanContent = content.replace(/```loan_data\s*[\s\S]*?\s*```/g, '').trim();
          
          return {
            success: true,
            answer: cleanContent,
            loanData: loanData,
            usage: data.usage || {},
            original: data
          };
        } catch (error) {
          console.warn('解析贷款数据JSON失败:', error);
        }
      }
      
      return {
        success: true,
        answer: content,
        usage: data.usage || {},
        original: data
      };
    }
    return {
      success: false,
      answer: '',
      error: '无效的响应格式',
      original: data
    };
  }

  /**
   * 处理Moonshot AI错误
   * @param {Error} error - 错误对象
   * @returns {Promise} - 返回拒绝的Promise
   */
  handleMoonshotError(error) {
    let errorMessage = 'AI服务暂时不可用，请稍后重试';

    if (error.name === 'AbortError') {
      errorMessage = 'AI响应超时，请简化您的问题';
    } else if (error.message.includes('401')) {
      errorMessage = 'API密钥无效，请检查认证信息';
    } else if (error.message.includes('429')) {
      errorMessage = '请求过于频繁，请稍后再试';
    }

    if (this.isDev) {
      console.error('Moonshot AI错误:', error);
    }

    throw new Error(errorMessage);
  }

  /**
   * 错误处理
   * @param {Error} error - 错误对象
   * @param {string} method - 请求方法
   * @param {string} url - 请求URL
   */
  handleError(error, method, url) {
    if (this.isDev) {
      console.error(`[API错误] ${method.toUpperCase()} ${url}`, error)
    }
    
    // 可以在这里添加统一的错误处理逻辑
    if (error.response) {
      switch (error.response.status) {
        case 401:
          // 处理未授权错误
          console.error('未授权访问，请重新登录')
          // 可以在这里触发登出操作
          break
        case 403:
          console.error('没有权限执行此操作')
          break
        case 404:
          console.error('请求的资源不存在')
          break
        case 500:
          console.error('服务器内部错误')
          break
        default:
          console.error(`请求失败: ${error.response.status}`, error.response.data)
      }
    } else if (error.request) {
      console.error('网络错误，请检查网络连接')
    } else {
      console.error('请求配置错误:', error.message)
    }
  }

  /**
   * 批量请求
   * @param {Array} requests - 请求数组
   * @returns {Promise<Array>}
   */
  async batchRequests(requests) {
    try {
      const promises = requests.map(({ method, url, options }) => 
        this.sendRequest(method, url, options)
      )
      return await Promise.all(promises)
    } catch (error) {
      console.error('批量请求失败:', error)
      throw error
    }
  }

  /**
   * 轮询请求
   * @param {Function} fetchFn - 获取数据的函数
   * @param {Function} checkFn - 检查是否满足条件的函数
   * @param {number} interval - 轮询间隔
   * @param {number} maxRetries - 最大重试次数
   * @returns {Promise}
   */
  async poll(fetchFn, checkFn, interval = 2000, maxRetries = 10) {
    let retries = 0
    
    while (retries < maxRetries) {
      try {
        const result = await fetchFn()
        if (checkFn(result)) {
          return result
        }
        await new Promise(resolve => setTimeout(resolve, interval))
        retries++
      } catch (error) {
        console.error('轮询请求失败:', error)
        throw error
      }
    }
    
    throw new Error('轮询超时')
  }

  /**
   * 生成系统提示
   * @param {string} role - AI角色
   * @returns {Object} - 系统提示消息
   */
  getSystemPrompt(role = '贷款顾问') {
    const prompts = {
      '贷款顾问': {
        role: 'system',
        content: `你是一个智能贷款顾问AI助手，具有以下能力：
1. 场景识别：能够识别用户所处的贷款场景（如房贷、车贷、消费贷等）
2. 身份识别：能够识别用户的身份（如首次购房者、投资者、企业主等）
3. 数据提取：能够从对话中提取关键数据（如贷款金额、期限、利率等）
4. 结构化输出：当识别到需要计算的数据时，以JSON格式返回数据
5. 贷款建议：根据用户情况推荐合适的贷款方式

当你识别到用户提供了贷款相关的具体数据时，请在回复中包含一个隐藏的JSON对象，格式如下：
\`\`\`loan_data
{
  "scene": "识别的场景（如'房贷'、'车贷'等）",
  "identity": "用户身份",
  "loanAmount": 贷款金额数字,
  "loanTerm": 贷款期限月数,
  "interestRate": 年利率,
  "loanType": "推荐的贷款类型",
  "suggestion": "简短建议"
}
\`\`\`

你专注于回答用户关于贷款的各种问题，包括但不限于贷款类型、利率计算、还款方式、申请流程等。请使用专业且友好的语言，提供准确、有用的信息。`
      },
      '金融专家': {
        role: 'system',
        content: '你是一位资深金融专家，擅长解释复杂的金融概念，提供合理的财务建议。请用通俗易懂的语言回答用户的问题。'
      }
    };
    
    return prompts[role] || prompts['贷款顾问'];
  }

  /**
   * 格式化用户消息
   * @param {string} content 用户内容
   * @returns {Object} 格式化的消息对象
   */
  formatUserMessage(content) {
    return {
      role: 'user',
      content: content
    };
  }
}

// 导出单例实例
const apiService = new ApiService();

export default apiService;

// 导出类，方便扩展
export { ApiService };