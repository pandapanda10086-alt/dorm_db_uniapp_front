<template>
  <div class="ai-chat-page">
    <div class="chat-header">
      <h3>AI智能对话</h3>
      <p>有任何关于贷款的问题，都可以向AI咨询</p>
    </div>
    
    <div class="chat-container">
      <div class="chat-messages" ref="chatMessages">
        <!-- 消息列表 -->
        <div 
          v-for="(message, index) in messages" 
          :key="index"
          :class="['message', message.type + '-message']"
        >
          <div class="message-avatar">{{ message.avatar }}</div>
          <div class="message-content">
            <p v-html="message.content"></p>
            <!-- 如果有贷款数据，显示数据卡片 -->
            <div v-if="message.loanData" class="loan-data-card">
              <div class="loan-data-header">
                <span>📊 贷款数据</span>
              </div>
              <div class="loan-data-content">
                <div class="loan-data-item">
                  <span class="label">场景：</span>
                  <span class="value">{{ message.loanData.scene }}</span>
                </div>
                <div class="loan-data-item">
                  <span class="label">身份：</span>
                  <span class="value">{{ message.loanData.identity }}</span>
                </div>
                <div v-if="message.loanData.loanAmount" class="loan-data-item">
                  <span class="label">金额：</span>
                  <span class="value">{{ message.loanData.loanAmount }}万元</span>
                </div>
                <div v-if="message.loanData.loanTerm" class="loan-data-item">
                  <span class="label">期限：</span>
                  <span class="value">{{ Math.floor(message.loanData.loanTerm/12) }}年</span>
                </div>
                <div v-if="message.loanData.interestRate" class="loan-data-item">
                  <span class="label">年利率：</span>
                  <span class="value">{{ message.loanData.interestRate }}%</span>
                </div>
                <div v-if="message.loanData.loanType" class="loan-data-item">
                  <span class="label">推荐方式：</span>
                  <span class="value highlight">{{ message.loanData.loanType }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 加载中状态 -->
        <div v-if="isLoading" class="message ai-message">
          <div class="message-avatar">🤖</div>
          <div class="message-content loading">
            <div class="loading-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="chat-input-container">
        <input 
          type="text" 
          v-model="userInput" 
          @keyup.enter="sendMessage"
          placeholder="输入您的问题..."
          class="chat-input"
          :disabled="isLoading"
        />
        <button @click="sendMessage" class="send-btn" :disabled="isLoading">
          <span>🔍</span>
        </button>
      </div>
    </div>
    
    <div class="suggested-questions">
      <h4>热门问题推荐</h4>
      <div class="question-list">
        <button 
          v-for="question in suggestedQuestions" 
          :key="question"
          @click="selectSuggestion(question)"
          class="question-btn"
          :disabled="isLoading"
        >
          {{ question }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
// 引入API服务
import apiService from '../services/apiService'

export default {
  name: 'AIChat',
  data() {
    return {
      userInput: '',
      messages: [],
      isLoading: false,
      suggestedQuestions: [
        '我想贷款100万买房，分30年还，哪个贷款方式好？',
        '我是首次购房者，有公积金，可以贷多少？',
        '经营性贷款利率大概是多少？',
        '我想贷款买车，20万，3年，月供多少？'
      ],
      // 模拟回复库，用于在无后端时提供响应
      mockResponses: {
        '如何选择合适的贷款年限？': '选择贷款年限需要考虑以下因素：1. 每月还款能力 - 较短年限每月还款额高但总利息少；2. 贷款用途 - 自住可考虑较长期限，投资可考虑较短期限；3. 未来收入预期 - 收入稳定可选择较长年限，预期收入增长可选择较短年限；4. 通货膨胀因素 - 长期贷款部分抵消通胀影响。一般建议贷款年限不超过家庭月收入的30%。',
        '提前还款有什么影响？': '提前还款的主要影响包括：1. 减少总利息支出；2. 可能面临违约金（特别是贷款初期）；3. 释放现金流，提高财务自由度；4. 减少资产流动性；5. 影响信用记录（正面影响）。提前还款前建议咨询银行具体政策，计算违约金成本，并考虑是否有其他更高收益的投资渠道。',
        '首套房和二套房的贷款利率有什么区别？': '首套房和二套房的贷款利率主要区别：1. 首套房通常享受基准利率下浮或优惠，二套房普遍上浮10%-20%；2. 首套房首付比例更低（一般30%），二套房首付比例更高（一般60%-70%）；3. 部分城市对二套房有更严格的限制政策；4. 公积金贷款时，首套房和二套房的利率差异通常较小，但贷款额度和条件可能不同。',
        '公积金贷款和商业贷款哪个更划算？': '公积金贷款和商业贷款比较：1. 利率方面 - 公积金贷款基准利率明显低于商业贷款；2. 贷款额度 - 公积金贷款有上限限制，商业贷款额度通常更高；3. 审批速度 - 商业贷款审批通常更快；4. 申请条件 - 公积金贷款要求连续缴存一定时间，商业贷款条件相对宽松；5. 灵活性 - 商业贷款在还款方式和提前还款方面可能更灵活。综合来看，如果符合条件，公积金贷款更划算。'
      }
    }
  },
  methods: {
    async sendMessage() {
      if (!this.userInput.trim() || this.isLoading) return;
      
      const question = this.userInput.trim();
      
      // 添加用户消息到消息列表
      this.messages.push({
        type: 'user',
        avatar: '👤',
        content: question
      });
      
      // 清空输入框
      this.userInput = '';
      
      // 滚动到底部
      this.scrollToBottom();
      
      this.isLoading = true;
      
      try {
        // 尝试调用后端API获取AI回复
        const response = await this.getAIResponse(question);
        
        // 检查是否有贷款数据
        if (response.loanData) {
          console.log('识别到贷款数据:', response.loanData);
          
          // 添加AI回复到消息列表
          this.messages.push({
            type: 'ai',
            avatar: '🤖',
            content: this.formatResponse(response.answer),
            loanData: response.loanData
          });
          
          // 尝试打开贷款计算器并填充数据
          this.openLoanCalculator(response.loanData);
        } else {
          // 添加普通AI回复到消息列表
          this.messages.push({
            type: 'ai',
            avatar: '🤖',
            content: this.formatResponse(response.answer || response)
          });
        }
      } catch (error) {
        console.error('AI回复获取失败:', error);
        
        // 添加错误提示
        this.messages.push({
          type: 'ai',
          avatar: '🤖',
          content: '抱歉，我暂时无法回答这个问题。请稍后再试或尝试其他问题。'
        });
      } finally {
        this.isLoading = false;
        // 滚动到底部
        this.$nextTick(() => {
          this.scrollToBottom();
        });
      }
    },
    
    async getAIResponse(question) {
      try {
        // 构建消息数组
        const messages = [
          apiService.getSystemPrompt('贷款顾问'),
          apiService.formatUserMessage(question)
        ];
        
        // 调用Moonshot AI API
        console.log('发送消息到Moonshot AI:', question);
        const response = await apiService.sendMoonshotRequest(messages);
        
        if (response.success && response.answer) {
          console.log('收到Moonshot AI回复:', response.answer);
          return response.answer;
        }
        
        // 如果API返回了但没有预期的答案格式，使用模拟回复
        console.log('Moonshot AI返回格式不符合预期或响应失败，使用模拟回复:', response.error || '未知错误');
        return this.getMockResponse(question);
      } catch (error) {
        // API调用失败，使用模拟回复
        console.error('Moonshot AI API调用失败:', error.message);
        // 添加错误提示到消息列表
        this.messages.push({
          type: 'system',
          avatar: '🤖',
          content: `抱歉，AI服务暂时不可用：${error.message}`
        });
        // 滚动到底部
        this.$nextTick(() => {
          this.scrollToBottom();
        });
        return this.getMockResponse(question);
      }
    },
    
    getMockResponse(question) {
      // 检查是否有预定义的模拟回复
      for (const key in this.mockResponses) {
        if (question.includes(key)) {
          return this.mockResponses[key];
        }
      }
      
      // 通用模拟回复
      return `我是贷款助手AI，关于您的问题"${question}"，以下是一些建议：\n\n1. 贷款前请确保您的信用记录良好\n2. 计算好每月还款能力，避免过度负债\n3. 比较不同银行和贷款产品的利率\n4. 仔细阅读贷款合同条款\n5. 如有疑问，建议咨询专业金融顾问`;
    },
    
    formatResponse(text) {
      // 首先处理换行符
      let formattedText = text.replace(/\n/g, '<br>');
      
      // 格式化列表项
      formattedText = formattedText.replace(/<br>\s*\d+\.\s*/g, '<br><span style="margin-left: 20px;">• </span>');
      
      // 格式化粗体文本
      formattedText = formattedText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      formattedText = formattedText.replace(/__(.*?)__/g, '<strong>$1</strong>');
      
      // 格式化斜体文本
      formattedText = formattedText.replace(/\*(.*?)\*/g, '<em>$1</em>');
      formattedText = formattedText.replace(/_(.*?)_/g, '<em>$1</em>');
      
      // 格式化标题
      formattedText = formattedText.replace(/<br>\s*# (.*?)(?=<br>|$)/g, '<br><h4 style="margin: 10px 0; font-size: 16px; color: #3b82f6;">$1</h4>');
      
      return formattedText;
    },
    
    /**
     * 打开贷款计算器并填充数据
     */
    openLoanCalculator(loanData) {
      try {
        // 显示一个通知，提示用户可以打开计算器
        if (loanData.loanAmount) {
          this.messages.push({
            type: 'system',
            avatar: '🔍',
            content: `<div style="background: #0f766e; padding: 10px; border-radius: 8px;">
              <strong>已识别贷款信息：</strong><br>
              - 场景：${loanData.scene || '未知'}<br>
              - 金额：${loanData.loanAmount}万元<br>
              - 期限：${loanData.loanTerm ? Math.floor(loanData.loanTerm/12) : '未知'}年<br>
              - 推荐：${loanData.loanType || '无建议'}<br>
              <button onclick="window.location.href='#/calculator'" style="margin-top: 10px; padding: 6px 12px; background: #10b981; border: none; border-radius: 4px; color: white; cursor: pointer;">
                前往计算器
              </button>
            </div>`
          });
          
          // 存储贷款数据到localStorage，供计算器组件使用
          localStorage.setItem('loanChatData', JSON.stringify(loanData));
        }
      } catch (error) {
        console.error('打开贷款计算器失败:', error);
      }
    },
    
    selectSuggestion(question) {
      if (this.isLoading) return;
      this.userInput = question;
      this.sendMessage();
    },
    
    scrollToBottom() {
      const chatMessages = this.$refs.chatMessages;
      if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }
    }
  },
  
  mounted() {
    // 初始化消息列表，添加欢迎消息
    this.messages = [
      {
        type: 'system',
        avatar: '🤖',
        content: '您好！我是贷款助手AI，请问您有什么关于贷款的问题需要咨询？'
      }
    ];
    this.scrollToBottom();
  }
}
</script>

<style scoped>
.ai-chat-page {
  padding: 20px;
  background: #0f172a;
  color: #e2e8f0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.chat-header h3 {
  margin: 0;
  font-size: 20px;
  color: #f8fafc;
}

.chat-header p {
  margin: 8px 0 0 0;
  font-size: 14px;
  color: #94a3b8;
}

.chat-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #1e293b;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.chat-messages {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  animation: fadeIn 0.3s ease-in-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #334155;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.message-content {
  background: #334155;
  border-radius: 12px;
  padding: 16px;
  max-width: 70%;
  word-wrap: break-word;
  line-height: 1.6;
}

.user-message {
  flex-direction: row-reverse;
}

.user-message .message-content {
  background: #3b82f6;
}

.system-message .message-content {
  background: #0f172a;
  border: 1px solid #475569;
}

/* 贷款数据卡片样式 */
.loan-data-card {
  margin-top: 12px;
  padding: 12px;
  background: #0f766e;
  border-radius: 8px;
  border: 1px solid #155e75;
}

.loan-data-header {
  font-weight: bold;
  margin-bottom: 8px;
  color: #d1fae5;
}

.loan-data-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
}

.loan-data-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.loan-data-item .label {
  font-size: 12px;
  color: #94a3b8;
}

.loan-data-item .value {
  font-size: 14px;
  color: #f1f5f9;
}

.loan-data-item .value.highlight {
  color: #34d399;
  font-weight: bold;
}

/* 加载状态样式 */
.message-content.loading {
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.loading-dots {
  display: flex;
  gap: 6px;
}

.loading-dots span {
  width: 10px;
  height: 10px;
  background: #94a3b8;
  border-radius: 50%;
  animation: bounce 1.4s infinite ease-in-out both;
}

.loading-dots span:nth-child(1) {
  animation-delay: -0.32s;
}

.loading-dots span:nth-child(2) {
  animation-delay: -0.16s;
}

@keyframes bounce {
  0%, 80%, 100% {
    transform: scale(0);
  }
  40% {
    transform: scale(1);
  }
}

.chat-input-container {
  display: flex;
  gap: 12px;
  padding: 20px;
  background: #1e293b;
  border-top: 1px solid #334155;
}

.chat-input {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #334155;
  color: white;
  font-size: 14px;
  transition: border-color 0.3s ease;
}

.chat-input:focus {
  outline: none;
  border-color: #3b82f6;
}

.chat-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.chat-input::placeholder {
  color: #94a3b8;
}

.send-btn {
  padding: 12px 20px;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  font-size: 16px;
  flex-shrink: 0;
  transition: all 0.3s ease;
}

.send-btn:hover:not(:disabled) {
  background: #2563eb;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(59, 130, 246, 0.3);
}

.send-btn:active:not(:disabled) {
  transform: translateY(0);
}

.send-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.suggested-questions {
  background: #1e293b;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.suggested-questions h4 {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #f8fafc;
}

.question-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 12px;
}

.question-btn {
  padding: 12px 16px;
  background: #334155;
  border: 1px solid #475569;
  border-radius: 8px;
  color: #e2e8f0;
  cursor: pointer;
  font-size: 14px;
  text-align: left;
  transition: all 0.3s ease;
}

.question-btn:hover:not(:disabled) {
  background: #475569;
  border-color: #64748b;
  transform: translateY(-1px);
}

.question-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 滚动条样式 */
.chat-messages::-webkit-scrollbar {
  width: 6px;
}

.chat-messages::-webkit-scrollbar-track {
  background: #1e293b;
}

.chat-messages::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 3px;
}

.chat-messages::-webkit-scrollbar-thumb:hover {
  background: #64748b;
}
</style>