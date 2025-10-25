<template>
  <div class="calculator-page">
    <!-- 智能输入区域 -->
    <div class="smart-input-section">
      <h3>智能输入</h3>
      <div class="input-container">
        <input 
          type="text" 
          v-model="smartInput" 
          placeholder="例如: 我想贷款100万元，利率4.9%，分10年还..."
          class="smart-input"
          @keyup.enter="parseNaturalLanguage"
          :disabled="isLoading"
        />
        <button class="submit-btn" @click="parseNaturalLanguage" :disabled="isLoading">
          {{ isLoading ? '识别中...' : '📝' }}
        </button>
      </div>
      <div v-if="error" class="error-message">{{ error }}</div>
    </div>

    <!-- 贷款参数设置 -->
    <div class="params-section">
      <h3>贷款参数设置</h3>
      <div class="param-group">
        <label>贷款总额</label>
        <input 
          type="number" 
          v-model.number="loanAmount" 
          class="param-input"
          placeholder="0.00"
          @input="calculateLoan"
          min="0.01"
          step="0.01"
        />
        <span class="param-hint">支持输入: 1000000 或 100万</span>
      </div>
      
      <div class="param-group">
        <label>年利率 (%)</label>
        <input 
          type="number" 
          v-model.number="annualRate" 
          class="param-input"
          placeholder="0.00%"
          @input="calculateLoan"
          min="0.01"
          step="0.01"
        />
        <span class="param-hint">商业基准利率: 4.9%</span>
      </div>
      
      <div class="param-group">
        <label>贷款年限</label>
        <select 
          v-model.number="loanYears" 
          class="param-select"
          @change="calculateLoan"
        >
          <option v-for="year in 30" :key="year" :value="year">{{ year }}年</option>
        </select>
      </div>
      
      <div class="param-group">
        <label>还款方式</label>
        <div class="repayment-type">
          <button 
            :class="['repayment-btn', { active: repaymentType === 'equal-principal-interest' }]"
            @click="repaymentType = 'equal-principal-interest'; calculateLoan()"
          >
            等额本息
          </button>
          <button 
            :class="['repayment-btn', { active: repaymentType === 'equal-principal' }]"
            @click="repaymentType = 'equal-principal'; calculateLoan()"
          >
            等额本金
          </button>
          <button 
            :class="['repayment-btn', { active: repaymentType === 'interest-first' }]"
            @click="repaymentType = 'interest-first'; calculateLoan()"
          >
            先息后本
          </button>
          <button 
            :class="['repayment-btn', { active: repaymentType === 'one-time' }]"
            @click="repaymentType = 'one-time'; calculateLoan()"
          >
            一次性还本付息
          </button>
          <button 
            :class="['repayment-btn', { active: repaymentType === 'balloon' }]"
            @click="repaymentType = 'balloon'; calculateLoan()"
          >
            气球贷
          </button>
        </div>
        <div class="repayment-hint">
          {{ getRepaymentHint() }}
        </div>
      </div>
    </div>

    <!-- 计算结果概览 -->
    <div class="result-overview">
      <h3>计算结果概览</h3>
      <div class="result-cards">
        <div class="result-card">
          <h4>首月月供</h4>
          <p class="amount">{{ formatCurrency(result.firstMonthlyPayment) }}</p>
          <span class="trend up">📈</span>
        </div>
        <div class="result-card">
          <h4>总还款额</h4>
          <p class="amount">{{ formatCurrency(result.totalPayment) }}</p>
          <span class="trend up">📈</span>
        </div>
        <div class="result-card">
          <h4>总利息</h4>
          <p class="amount">{{ formatCurrency(result.totalInterest) }}</p>
          <span class="trend down">📉</span>
        </div>
        <div class="result-card">
          <h4>利息占比</h4>
          <p class="amount">{{ result.interestRatio }}%</p>
          <span class="trend neutral">📊</span>
        </div>
      </div>
      <div class="action-buttons">
          <button 
            class="save-btn" 
            @click="saveCalculation"
            :disabled="isSaving || !loanAmount"
          >
            {{ isSaving ? '保存中...' : '保存计算' }}
          </button>
          <button 
            class="export-btn" 
            @click="exportToPDF"
            :disabled="isExporting || !repaymentList.length"
          >
            {{ isExporting ? '导出中...' : '导出PDF（含图表）' }}
          </button>
          <button 
            class="export-btn excel-btn" 
            @click="exportToExcel"
            :disabled="isExporting || !repaymentList.length"
          >
            {{ isExporting ? '导出中...' : '导出Excel' }}
          </button>
        </div>
      
      <!-- 可视化图表（确保canvas始终存在） -->
      <div class="charts-container" v-if="repaymentList.length > 0">
        <div class="chart-item">
          <h4>月供趋势图</h4>
          <canvas ref="trendChart" class="chart-canvas"></canvas>
        </div>
        <div class="chart-item">
          <h4>本金利息占比</h4>
          <canvas ref="pieChart" class="chart-canvas"></canvas>
        </div>
        <div class="chart-item">
          <h4>本金利息对比</h4>
          <canvas ref="comparisonChart" class="chart-canvas"></canvas>
        </div>
        <div class="chart-item">
          <h4>还款构成趋势</h4>
          <canvas ref="stackedAreaChart" class="chart-canvas"></canvas>
        </div>
      </div>
    </div>

    <!-- 详细还款计划 -->
    <div class="repayment-plan" v-if="repaymentList.length > 0">
      <h3>详细还款计划</h3>
      <div class="plan-table">
        <table>
          <thead>
            <tr>
              <th>期数</th>
              <th>月供金额</th>
              <th>本金</th>
              <th>利息</th>
              <th>剩余本金</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, index) in paginatedRepaymentList" :key="index">
              <td>{{ item.period }}</td>
              <td>¥{{ formatNumber(item.monthlyPayment) }}</td>
              <td>¥{{ formatNumber(item.principal) }}</td>
              <td class="interest-amount">¥{{ formatNumber(item.interest) }}</td>
              <td>¥{{ formatNumber(item.remainingPrincipal) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pagination">
        <button class="page-btn" :disabled="currentPage === 1" @click="currentPage--">上一页</button>
        <button 
          v-for="page in totalPages" 
          :key="page" 
          class="page-btn" 
          :class="{ active: currentPage === page }"
          @click="currentPage = page"
        >
          {{ page }}
        </button>
        <button class="page-btn" :disabled="currentPage === totalPages" @click="currentPage++">下一页</button>
        <span class="page-info">第 {{ currentPage }} 页，共 {{ totalPages }} 页</span>
      </div>
    </div>
  </div>
</template>

<script>
import Chart from 'chart.js/auto';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas'; // 直接导入，避免动态导入错误

// 完整中文字体Base64（简化版，实际使用时替换为完整编码）
const simsunBase64 = 'data:font/ttf;base64,AAEAAAASAQAABAAgRFNJR0lOGgAAAAgAAAASAAAeMwEpk2hAAAAJAAAACAAAB/gGqBYkAAAKAAAAA' +
  'AAAB4wKQgdwAAAFgAAABAAgADwCgABAAQgAAABAAAYAUAKFAAAFoAAAAQAAAEgASwBLAABVAAAAAwAAAwC6AD0AAAV4AAAAEwAA' +
  'BgDeAG8AAAGAAAABAAAgAewATwAAAHgAAAAgAAAAkAegAVgAAAGYAAAAQAAAJgCiAFsAAAFsAAAAAwAAAgDmAP8AAAF4AAAA' +
  'EwAAAYAuhAYAAAGAAAABAAAgAewATwAAAHgAAAAgAAAAkAegAVgAAAGYAAAAQAAAJgCiAFsAAAFsAAAAAwAAAgDmAP8AAAF4AAAA';

// 注册中文字体到jsPDF
if (jsPDF.API.events) {
  jsPDF.API.events.push(['addFonts', function() {
    this.addFileToVFS('simsun.ttf', simsunBase64);
    this.addFont('simsun.ttf', 'SimSun', 'normal');
  }]);
} else {
  // 兼容旧版本jsPDF
  jsPDF.API.addFileToVFS('simsun.ttf', simsunBase64);
  jsPDF.API.addFont('simsun.ttf', 'SimSun', 'normal');
}

// API服务配置（对接后端）
import { loanApi } from '../api/loanApi'; // 导入后端API配置

export default {
  name: 'LoanCalculatorPage',
  data() {
    return {
      smartInput: '',
      loanAmount: 1000000,
      annualRate: 4.9,
      loanYears: 14,
      repaymentType: 'equal-principal-interest',
      currentPage: 1,
      pageSize: 12,
      repaymentList: [],
      result: {
        firstMonthlyPayment: 0,
        totalPayment: 0,
        totalInterest: 0,
        interestRatio: 0
      },
      charts: {}, // 存储图表实例
      isLoading: false,
      isSaving: false,
      isExporting: false,
      error: '',
      isComponentMounted: false
    }
  },
  computed: {
    totalPages() {
      return Math.ceil(this.repaymentList.length / this.pageSize) || 1;
    },
    paginatedRepaymentList() {
      const startIndex = (this.currentPage - 1) * this.pageSize;
      const endIndex = startIndex + this.pageSize;
      return this.repaymentList.slice(startIndex, endIndex);
    }
  },
  mounted() {
    this.isComponentMounted = true;
    window.addEventListener('resize', this.handleResize);
    
    // 确保DOM完全加载后初始化
    this.$nextTick(() => {
      this.loadChatData();
      this.calculateLoan();
    });
  },
  beforeUnmount() {
    this.isComponentMounted = false;
    window.removeEventListener('resize', this.handleResize);
    this.destroyAllCharts();
  },
  methods: {
    // 窗口大小变化处理
    handleResize() {
      if (this.repaymentList.length > 0 && this.isComponentMounted) {
        this.updateCharts();
      }
    },

    // 销毁所有图表
    destroyAllCharts() {
      Object.values(this.charts).forEach(chart => {
        if (chart && typeof chart.destroy === 'function') {
          chart.destroy();
        }
      });
      this.charts = {};
    },

    // 加载聊天数据
    loadChatData() {
      try {
        const chatData = localStorage.getItem('loanChatData');
        if (chatData) {
          const loanData = JSON.parse(chatData);
          if (loanData.loanAmount) this.loanAmount = loanData.loanAmount * 10000;
          if (loanData.loanTerm) this.loanYears = Math.max(1, Math.min(30, Math.floor(loanData.loanTerm / 12)));
          if (loanData.interestRate) this.annualRate = loanData.interestRate;
          this.showMessage('success', '已从AI对话加载贷款参数！');
          localStorage.removeItem('loanChatData');
        }
      } catch (error) {
        console.error('加载聊天数据失败:', error);
      }
    },

    // 自然语言解析
    async parseNaturalLanguage() {
      if (!this.smartInput.trim()) {
        this.error = '请输入贷款需求（例如：我想贷款100万，分10年还）';
        return;
      }

      this.isLoading = true;
      this.error = '';

      try {
        // 模拟AI接口返回（API不可用时使用，真实环境替换为下面注释的代码）
        const mockAIData = this.generateMockAIData();
        this.applyAIData(mockAIData);

        // 真实AI接口调用（替换上面的模拟代码）
        /*
        const messages = [
          {
            role: 'system',
            content: `提取贷款信息并返回JSON：{"loanAmount":数字,"loanTerm":数字,"interestRate":数字,"scene":"场景","loanType":"还款方式"}`
          },
          { role: 'user', content: this.smartInput }
        ];

        const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiService.moonshotConfig.apiKey}`
          },
          body: JSON.stringify({ 
            model: 'moonshot-v1-8k', 
            messages,
            temperature: 0.3 
          })
        });

        const aiData = await response.json();
        if (aiData.choices && aiData.choices[0].message) {
          const jsonMatch = aiData.choices[0].message.content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const loanData = JSON.parse(jsonMatch[0]);
            this.applyAIData(loanData);
          } else {
            throw new Error('AI返回格式错误');
          }
        } else {
          throw new Error('AI未返回有效结果');
        }
        */

      } catch (error) {
        console.error('AI识别失败:', error);
        this.error = 'AI识别失败，已尝试基础解析';
        this.fallbackParse();
      } finally {
        this.isLoading = false;
      }
    },

    // 生成模拟AI数据（用于测试）
    generateMockAIData() {
      const input = this.smartInput.toLowerCase();
      let loanAmount = 100;
      let loanTerm = 10;
      let interestRate = 4.9;
      let scene = '个人住房贷款';
      let loanType = '等额本息';

      // 简单解析输入生成模拟数据
      const amountMatch = input.match(/(\d+(\.\d+)?)万/);
      if (amountMatch) loanAmount = parseFloat(amountMatch[1]);

      const yearMatch = input.match(/(\d+)年/);
      if (yearMatch) loanTerm = parseInt(yearMatch[1]);

      const rateMatch = input.match(/(\d+(\.\d+)?)%/);
      if (rateMatch) interestRate = parseFloat(rateMatch[1]);

      if (input.includes('等额本金')) loanType = '等额本金';
      if (input.includes('先息后本')) loanType = '先息后本';
      if (input.includes('一次性')) loanType = '一次性还本付息';
      if (input.includes('气球贷')) loanType = '气球贷';

      return {
        loanAmount,
        loanTerm,
        interestRate,
        scene,
        loanType
      };
    },

    // 应用AI识别的数据
    applyAIData(loanData) {
      if (loanData.loanAmount) this.loanAmount = loanData.loanAmount * 10000;
      if (loanData.loanTerm) this.loanYears = Math.max(1, Math.min(30, loanData.loanTerm));
      if (loanData.interestRate) this.annualRate = loanData.interestRate;

      const typeMap = {
        '等额本息': 'equal-principal-interest',
        '等额本金': 'equal-principal',
        '先息后本': 'interest-first',
        '一次性还本付息': 'one-time',
        '气球贷': 'balloon'
      };
      if (loanData.loanType && typeMap[loanData.loanType]) {
        this.repaymentType = typeMap[loanData.loanType];
      }

      this.showMessage('success', `已识别需求：
- 场景：${loanData.scene || '未指定'}
- 金额：${loanData.loanAmount || '未识别'}万元
- 期限：${loanData.loanTerm || '未识别'}年
- 利率：${loanData.interestRate || '未识别'}%
- 推荐还款方式：${loanData.loanType || '默认'}`);

      this.calculateLoan();
    },

    // 基础解析（AI识别失败时）
    fallbackParse() {
      const input = this.smartInput.trim();
      const amountMatch = input.match(/(\d+(\.\d+)?)万|(\d+)/);
      if (amountMatch) {
        this.loanAmount = amountMatch[1] ? parseFloat(amountMatch[1]) * 10000 : parseFloat(amountMatch[3]);
      }
      
      const yearMatch = input.match(/(\d+)年/);
      if (yearMatch) {
        this.loanYears = Math.max(1, Math.min(30, parseInt(yearMatch[1])));
      }
      
      const rateMatch = input.match(/(\d+(\.\d+)?)%/);
      if (rateMatch) {
        this.annualRate = parseFloat(rateMatch[1]);
      }
      
      this.calculateLoan();
    },

    // 贷款计算核心方法
    calculateLoan() {
      if (!this.isComponentMounted) return;
      
      // 先销毁所有旧图表
      this.destroyAllCharts();

      if (!this.loanAmount || !this.annualRate || !this.loanYears) return;

      // 根据还款方式计算
      switch (this.repaymentType) {
        case 'equal-principal-interest':
          this.calculateEqualPrincipalInterest();
          break;
        case 'equal-principal':
          this.calculateEqualPrincipal();
          break;
        case 'interest-first':
          this.calculateInterestFirst();
          break;
        case 'one-time':
          this.calculateOneTime();
          break;
        case 'balloon':
          this.calculateBalloon();
          break;
      }

      // 延迟更新图表，确保数据和DOM同步
      setTimeout(() => {
        if (this.isComponentMounted) {
          this.$nextTick(() => {
            this.updateCharts();
          });
        }
      }, 50);
    },

    // 等额本息计算
    calculateEqualPrincipalInterest() {
      const monthlyRate = this.annualRate / 100 / 12;
      const totalMonths = this.loanYears * 12;
      const monthlyPayment = this.loanAmount * monthlyRate * Math.pow(1 + monthlyRate, totalMonths) / (Math.pow(1 + monthlyRate, totalMonths) - 1);
      
      const list = [];
      let remainingPrincipal = this.loanAmount;
      let totalInterest = 0;
      
      for (let i = 1; i <= totalMonths; i++) {
        const interest = remainingPrincipal * monthlyRate;
        const principal = monthlyPayment - interest;
        remainingPrincipal -= principal;
        totalInterest += interest;
        
        list.push({
          period: i,
          monthlyPayment: Math.round(monthlyPayment * 100) / 100,
          principal: Math.round(principal * 100) / 100,
          interest: Math.round(interest * 100) / 100,
          remainingPrincipal: Math.max(0, Math.round(remainingPrincipal * 100) / 100)
        });
      }
      
      this.repaymentList = list;
      this.updateResult(list[0].monthlyPayment, this.loanAmount + totalInterest, totalInterest);
    },

    // 等额本金计算
    calculateEqualPrincipal() {
      const monthlyRate = this.annualRate / 100 / 12;
      const totalMonths = this.loanYears * 12;
      const monthlyPrincipal = this.loanAmount / totalMonths;
      
      const list = [];
      let remainingPrincipal = this.loanAmount;
      let totalInterest = 0;
      
      for (let i = 1; i <= totalMonths; i++) {
        const interest = remainingPrincipal * monthlyRate;
        const monthlyPayment = monthlyPrincipal + interest;
        remainingPrincipal -= monthlyPrincipal;
        totalInterest += interest;
        
        list.push({
          period: i,
          monthlyPayment: Math.round(monthlyPayment * 100) / 100,
          principal: Math.round(monthlyPrincipal * 100) / 100,
          interest: Math.round(interest * 100) / 100,
          remainingPrincipal: Math.max(0, Math.round(remainingPrincipal * 100) / 100)
        });
      }
      
      this.repaymentList = list;
      this.updateResult(list[0].monthlyPayment, this.loanAmount + totalInterest, totalInterest);
    },

    // 先息后本计算
    calculateInterestFirst() {
      const monthlyRate = this.annualRate / 100 / 12;
      const totalMonths = this.loanYears * 12;
      const monthlyInterest = this.loanAmount * monthlyRate;
      
      const list = [];
      let remainingPrincipal = this.loanAmount;
      let totalInterest = 0;
      
      for (let i = 1; i <= totalMonths; i++) {
        let principal = 0;
        let monthlyPayment = monthlyInterest;
        
        if (i === totalMonths) {
          principal = remainingPrincipal;
          monthlyPayment = monthlyInterest + principal;
          remainingPrincipal = 0;
        }
        
        totalInterest += monthlyInterest;
        
        list.push({
          period: i,
          monthlyPayment: Math.round(monthlyPayment * 100) / 100,
          principal: Math.round(principal * 100) / 100,
          interest: Math.round(monthlyInterest * 100) / 100,
          remainingPrincipal: Math.max(0, Math.round(remainingPrincipal * 100) / 100)
        });
      }
      
      this.repaymentList = list;
      this.updateResult(list[0].monthlyPayment, this.loanAmount + totalInterest, totalInterest);
    },

    // 一次性还本付息计算
    calculateOneTime() {
      const totalInterest = this.loanAmount * (this.annualRate / 100) * this.loanYears;
      const totalPayment = this.loanAmount + totalInterest;
      
      const list = [{
        period: 1,
        monthlyPayment: Math.round(totalPayment * 100) / 100,
        principal: Math.round(this.loanAmount * 100) / 100,
        interest: Math.round(totalInterest * 100) / 100,
        remainingPrincipal: 0
      }];
      
      this.repaymentList = list;
      this.updateResult(totalPayment, totalPayment, totalInterest);
    },

    // 气球贷计算
    calculateBalloon() {
      const monthlyRate = this.annualRate / 100 / 12;
      const totalMonths = this.loanYears * 12;
      const balloonPercentage = 0.3;
      const balloonPrincipal = this.loanAmount * balloonPercentage;
      const amortizedPrincipal = this.loanAmount - balloonPrincipal;
      const monthlyPrincipal = amortizedPrincipal / totalMonths;
      
      const list = [];
      let remainingPrincipal = this.loanAmount;
      let totalInterest = 0;
      
      for (let i = 1; i <= totalMonths; i++) {
        const interest = remainingPrincipal * monthlyRate;
        let principal = monthlyPrincipal;
        
        if (i === totalMonths) {
          principal = remainingPrincipal - (amortizedPrincipal - monthlyPrincipal * (totalMonths - 1));
        }
        
        const monthlyPayment = principal + interest;
        remainingPrincipal -= principal;
        totalInterest += interest;
        
        list.push({
          period: i,
          monthlyPayment: Math.round(monthlyPayment * 100) / 100,
          principal: Math.round(principal * 100) / 100,
          interest: Math.round(interest * 100) / 100,
          remainingPrincipal: Math.max(0, Math.round(remainingPrincipal * 100) / 100)
        });
      }
      
      this.repaymentList = list;
      this.updateResult(list[0].monthlyPayment, this.loanAmount + totalInterest, totalInterest);
    },

    // 更新计算结果
    updateResult(firstMonthlyPayment, totalPayment, totalInterest) {
      this.result = {
        firstMonthlyPayment,
        totalPayment,
        totalInterest,
        interestRatio: Math.round((totalInterest / totalPayment) * 100 * 10) / 10
      };
    },

    // 获取还款方式提示
    getRepaymentHint() {
      const hints = {
        'equal-principal-interest': '等额本息: 月供固定，适合收入稳定人群',
        'equal-principal': '等额本金: 月供递减，总利息更少',
        'interest-first': '先息后本: 前期仅还利息，到期还本金，适合短期贷款',
        'one-time': '一次性还本付息: 到期一次性偿还本金和利息，适合短期贷款',
        'balloon': '气球贷: 前期月供较低，到期需偿还较大金额本金'
      };
      return hints[this.repaymentType] || '';
    },

    // 数字格式化
    formatNumber(value) {
      return value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },

    // 货币格式化
    formatCurrency(value) {
      return '¥' + this.formatNumber(value);
    },

    // 更新所有图表
    updateCharts() {
      try {
        if (this.repaymentList.length === 0 || !this.isComponentMounted) return;
        
        this.createTrendChart();
        this.createPieChart();
        this.createComparisonChart();
        this.createStackedAreaChart();
      } catch (error) {
        console.error('图表更新失败:', error);
      }
    },

    // 创建月供趋势图
    createTrendChart() {
      try {
        if (!this.$refs.trendChart) return;
        
        const ctx = this.$refs.trendChart.getContext('2d');
        if (!ctx) return;

        if (this.charts.trendChart) {
          this.charts.trendChart.destroy();
        }

        const displayData = this.repaymentList.slice(0, 12);
        const labels = displayData.map(item => `期${item.period}`);
        const data = displayData.map(item => item.monthlyPayment);

        this.charts.trendChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels,
            datasets: [{
              label: '月供金额',
              data,
              borderColor: '#3b82f6',
              backgroundColor: 'rgba(59, 130, 246, 0.1)',
              tension: 0.1
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { 
              y: { 
                beginAtZero: true, 
                ticks: { color: '#e2e8f0' }, 
                grid: { color: 'rgba(255,255,255,0.1)' } 
              },
              x: { 
                ticks: { color: '#e2e8f0' }, 
                grid: { color: 'rgba(255,255,255,0.1)' } 
              } 
            },
            plugins: { 
              legend: { labels: { color: '#e2e8f0' } } 
            }
          }
        });
      } catch (error) {
        console.error('创建趋势图失败:', error);
      }
    },

    // 创建本金利息占比图
    createPieChart() {
      try {
        if (!this.$refs.pieChart) return;
        
        const ctx = this.$refs.pieChart.getContext('2d');
        if (!ctx) return;

        if (this.charts.pieChart) {
          this.charts.pieChart.destroy();
        }

        this.charts.pieChart = new Chart(ctx, {
          type: 'pie',
          data: {
            labels: ['本金', '利息'],
            datasets: [{
              data: [this.loanAmount, this.result.totalInterest],
              backgroundColor: ['#3b82f6', '#ef4444'],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { 
              legend: { labels: { color: '#e2e8f0' } } 
            }
          }
        });
      } catch (error) {
        console.error('创建饼图失败:', error);
      }
    },

    // 创建本金利息对比图
    createComparisonChart() {
      try {
        if (!this.$refs.comparisonChart) return;
        
        const ctx = this.$refs.comparisonChart.getContext('2d');
        if (!ctx) return;

        if (this.charts.comparisonChart) {
          this.charts.comparisonChart.destroy();
        }

        const displayData = this.repaymentList.slice(0, 12);
        const labels = displayData.map(item => `期${item.period}`);
        const principalData = displayData.map(item => item.principal);
        const interestData = displayData.map(item => item.interest);

        this.charts.comparisonChart = new Chart(ctx, {
          type: 'bar',
          data: {
            labels,
            datasets: [
              { label: '本金', data: principalData, backgroundColor: '#3b82f6' },
              { label: '利息', data: interestData, backgroundColor: '#ef4444' }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { 
                beginAtZero: true, 
                ticks: { color: '#e2e8f0' }, 
                grid: { color: 'rgba(255,255,255,0.1)' } 
              },
              x: { 
                ticks: { color: '#e2e8f0' }, 
                grid: { color: 'rgba(255,255,255,0.1)' } 
              }
            },
            plugins: { 
              legend: { labels: { color: '#e2e8f0' } } 
            }
          }
        });
      } catch (error) {
        console.error('创建对比图失败:', error);
      }
    },

    // 创建还款构成趋势图
    createStackedAreaChart() {
      try {
        if (!this.$refs.stackedAreaChart) return;
        
        const ctx = this.$refs.stackedAreaChart.getContext('2d');
        if (!ctx) return;

        if (this.charts.stackedAreaChart) {
          this.charts.stackedAreaChart.destroy();
        }

        const displayData = this.repaymentList.slice(0, 12);
        const labels = displayData.map(item => `期${item.period}`);
        const principalData = displayData.map(item => item.principal);
        const interestData = displayData.map(item => item.interest);

        this.charts.stackedAreaChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels,
            datasets: [
              {
                label: '本金',
                data: principalData,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                fill: true
              },
              {
                label: '利息',
                data: interestData,
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239, 68, 68, 0.5)',
                fill: true
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { 
                stacked: true, 
                ticks: { color: '#e2e8f0' }, 
                grid: { color: 'rgba(255,255,255,0.1)' } 
              },
              x: { 
                ticks: { color: '#e2e8f0' }, 
                grid: { color: 'rgba(255,255,255,0.1)' } 
              }
            },
            plugins: { 
              legend: { labels: { color: '#e2e8f0' } } 
            }
          }
        });
      } catch (error) {
        console.error('创建堆叠面积图失败:', error);
      }
    },
    
    // 导出PDF
    exportToPDF() {
      this.isExporting = true;
      
      const tempDiv = document.createElement('div');
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      tempDiv.style.top = '-9999px';
      tempDiv.style.width = '210mm';
      tempDiv.style.padding = '20mm';
      tempDiv.style.fontFamily = 'SimSun, "Microsoft YaHei", sans-serif';
      tempDiv.style.fontSize = '14px';
      tempDiv.style.backgroundColor = 'white';
      tempDiv.style.color = 'black';
      
      tempDiv.innerHTML = `
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="font-size: 24px; margin: 0; font-family: SimSun;">贷款计算结果报告</h1>
        </div>
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 18px; margin: 0 0 15px 0; font-family: SimSun;">基本参数</h2>
          <p style="margin: 8px 0; font-family: SimSun;">贷款金额: ${this.formatCurrency(this.loanAmount)}</p>
          <p style="margin: 8px 0; font-family: SimSun;">年利率: ${this.annualRate}%</p>
          <p style="margin: 8px 0; font-family: SimSun;">贷款年限: ${this.loanYears}年 (${this.loanYears * 12}期)</p>
          <p style="margin: 8px 0; font-family: SimSun;">还款方式: ${this.getRepaymentMethodText()}</p>
        </div>
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 18px; margin: 0 0 15px 0; font-family: SimSun;">核心结果</h2>
          <p style="margin: 8px 0; font-family: SimSun;">首月月供: ${this.formatCurrency(this.result.firstMonthlyPayment)}</p>
          <p style="margin: 8px 0; font-family: SimSun;">总还款额: ${this.formatCurrency(this.result.totalPayment)}</p>
          <p style="margin: 8px 0; font-family: SimSun;">总利息: ${this.formatCurrency(this.result.totalInterest)}</p>
          <p style="margin: 8px 0; font-family: SimSun;">利息占比: ${this.result.interestRatio}%</p>
        </div>
        <div style="margin-top: 40px; font-size: 12px; text-align: right; font-family: SimSun;">
          生成时间: ${new Date().toLocaleString('zh-CN')}
        </div>
      `;
      
      document.body.appendChild(tempDiv);
      
      html2canvas(tempDiv, { 
        scale: 3, 
        useCORS: true, 
        backgroundColor: '#ffffff',
        logging: false,
        letterRendering: true
      }).then(textCanvas => {
        const doc = new jsPDF('p', 'mm', 'a4');
        doc.setFont('SimSun');
        
        const pageWidth = 210;
        const textImgData = textCanvas.toDataURL('image/png');
        const textImgHeight = textCanvas.height * pageWidth / textCanvas.width;
        
        doc.addImage(textImgData, 'PNG', 0, 0, pageWidth, textImgHeight);
        
        // 添加图表（如果存在）
        if (this.$refs.trendChart) {
          doc.addPage();
          const trendImgData = this.$refs.trendChart.toDataURL('image/png', 1.0);
          doc.addImage(trendImgData, 'PNG', 10, 20, 190, 150);
          doc.setFontSize(14);
          doc.text('图1: 月供趋势图（前12期）', 10, 180);
        }
        
        if (this.$refs.pieChart) {
          doc.addPage();
          const pieImgData = this.$refs.pieChart.toDataURL('image/png', 1.0);
          doc.addImage(pieImgData, 'PNG', 10, 20, 190, 150);
          doc.setFontSize(14);
          doc.text('图2: 本金与总利息占比', 10, 180);
        }
        
        if (this.$refs.comparisonChart) {
          doc.addPage();
          const comparisonImgData = this.$refs.comparisonChart.toDataURL('image/png', 1.0);
          doc.addImage(comparisonImgData, 'PNG', 10, 20, 190, 150);
          doc.setFontSize(14);
          doc.text('图3: 每月本金与利息对比（前12期）', 10, 180);
        }
        
        if (this.$refs.stackedAreaChart) {
          doc.addPage();
          const stackedImgData = this.$refs.stackedAreaChart.toDataURL('image/png', 1.0);
          doc.addImage(stackedImgData, 'PNG', 10, 20, 190, 150);
          doc.setFontSize(14);
          doc.text('图4: 还款构成趋势（前12期）', 10, 180);
        }
        
        doc.save(`贷款计算报告_${new Date().getTime()}.pdf`);
        document.body.removeChild(tempDiv);
        this.isExporting = false;
        this.showMessage('success', 'PDF导出成功');
      }).catch(error => {
        console.error('PDF导出失败:', error);
        document.body.removeChild(tempDiv);
        this.isExporting = false;
        this.showMessage('error', 'PDF导出失败，请重试');
      });
    },
    
    // 导出Excel
    exportToExcel() {
      this.isExporting = true;
      try {
        const excelData = this.repaymentList.map(item => ({
          '期数': item.period,
          '月供金额': item.monthlyPayment,
          '本金': item.principal,
          '利息': item.interest,
          '剩余本金': item.remainingPrincipal
        }));
        
        const ws = XLSX.utils.json_to_sheet(excelData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, '还款计划');
        
        const summaryData = [
          ['贷款计算汇总信息'],
          ['贷款金额', this.loanAmount],
          ['年利率(%)', this.annualRate],
          ['贷款年限', this.loanYears],
          ['还款方式', this.getRepaymentMethodText()],
          ['首月月供', this.result.firstMonthlyPayment],
          ['总还款额', this.result.totalPayment],
          ['总利息', this.result.totalInterest],
          ['利息占比(%)', this.result.interestRatio]
        ];
        const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, summaryWs, '计算汇总');
        
        XLSX.writeFile(wb, `还款计划_${Date.now()}.xlsx`);
        this.isExporting = false;
        this.showMessage('success', 'Excel导出成功');
      } catch (error) {
        console.error('Excel导出失败:', error);
        this.isExporting = false;
        this.showMessage('error', 'Excel导出失败，请重试');
      }
    },
    
    // 获取还款方式中文
    getRepaymentMethodText() {
      const methods = {
        'equal-principal-interest': '等额本息',
        'equal-principal': '等额本金',
        'interest-first': '先息后本',
        'one-time': '一次性还本付息',
        'balloon': '气球贷'
      };
      return methods[this.repaymentType] || '';
    },
    
    // 保存计算结果（核心修复）
    async saveCalculation() {
      console.log('===== 开始保存计算结果 =====');
      
      // 消息显示辅助函数
      const showMessage = (type, message) => {
        this.error = type === 'error' ? message : '';
        // 创建临时消息容器
        let messageContainer = document.getElementById('temp-message-container');
        if (!messageContainer) {
          messageContainer = document.createElement('div');
          messageContainer.id = 'temp-message-container';
          messageContainer.style.position = 'fixed';
          messageContainer.style.top = '20px';
          messageContainer.style.right = '20px';
          messageContainer.style.zIndex = '9999';
          messageContainer.style.padding = '10px 20px';
          messageContainer.style.borderRadius = '4px';
          messageContainer.style.backgroundColor = type === 'error' ? '#ef4444' : '#22c55e';
          messageContainer.style.color = 'white';
          messageContainer.style.fontSize = '14px';
          document.body.appendChild(messageContainer);
        }
        messageContainer.textContent = message;
        messageContainer.style.display = 'block';
        setTimeout(() => {
          if (messageContainer && messageContainer.parentNode) {
            messageContainer.style.display = 'none';
          }
        }, 3000);
      };
      
      // 获取用户ID（增强版）
      const getUserId = () => {
        // 方式1: 从localStorage/sessionStorage获取
        let userId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
        if (userId) {
          userId = Number(userId);
          if (!isNaN(userId) && userId > 0) {
            return userId;
          }
        }
        
        // 方式2: 解析userInfo
        try {
          const userInfoStr = localStorage.getItem('userInfo') || sessionStorage.getItem('userInfo');
          if (userInfoStr) {
            const userInfo = JSON.parse(userInfoStr);
            if (userInfo.userId) return Number(userInfo.userId);
            if (userInfo.id) return Number(userInfo.id);
          }
        } catch (e) { // 移除空代码块，添加实际处理逻辑
    console.warn('解析userInfo失败:', e);}
        
        // 方式3: 解析token
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        if (token) {
          try {
            const parts = token.split('.');
            if (parts.length >= 2) {
              const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
              const payload = JSON.parse(window.atob(base64));
              if (payload.userId) return Number(payload.userId);
              if (payload.id) return Number(payload.id);
            }
          } catch (e) { // 移除空代码块，添加实际处理逻辑
      console.warn('解析token失败:', e);}
        }
        
        return null;
      };
      
      try {
        const userId = getUserId();
        console.log('当前用户ID:', userId);
        
        // 校验用户登录状态
        if (!userId || isNaN(userId)) {
          showMessage('error', '请先登录再保存计算结果');
          return;
        }

        // 校验计算参数
        if (!this.loanAmount || this.loanAmount <= 0) {
          showMessage('error', '请输入有效的贷款金额');
          return;
        }
        if (!this.annualRate || this.annualRate <= 0) {
          showMessage('error', '请输入有效的年利率');
          return;
        }
        if (!this.loanYears || this.loanYears <= 0) {
          showMessage('error', '请选择有效的贷款年限');
          return;
        }

        this.isSaving = true;
        
        // 构造保存参数（与后端LoanHistory实体完全对齐）
        const calculationData = {
          userId: userId,
          loanAmount: this.loanAmount,
          interestRate: this.annualRate,
          loanTerm: this.loanYears, // 关键修复：传递年数（与后端一致）
          loanType: this.repaymentType,
          status: 'SAVED', // 与后端保存状态一致
          calculationDetails: JSON.stringify({
            result: this.result || {},
            repaymentList: this.repaymentList ? this.repaymentList.slice(0, 12) : []
          })
        };

        console.log('保存参数:', calculationData);
        
        // 调用后端保存接口（核心修复：使用正确的接口路径）
        const response = await loanApi.save(calculationData);
        
        if (response.data.success) {
          showMessage('success', '计算结果已保存到历史记录');
          // 保存成功后可刷新历史记录（如果需要）
          // this.$emit('refresh-history');
        } else {
          showMessage('error', '保存失败: ' + (response.data.message || '未知错误'));
        }
      } catch (error) {
        console.error('保存失败详情:', error);
        const errorMsg = error.response?.data?.message || '网络错误，请稍后重试';
        showMessage('error', '保存失败: ' + errorMsg);
      } finally {
        this.isSaving = false;
      }
    },
    
    // 显示消息
    showMessage(type, message) {
      // 复用保存功能中的消息显示逻辑
      const showMessage = (type, message) => {
        let messageContainer = document.getElementById('temp-message-container');
        if (!messageContainer) {
          messageContainer = document.createElement('div');
          messageContainer.id = 'temp-message-container';
          messageContainer.style.position = 'fixed';
          messageContainer.style.top = '20px';
          messageContainer.style.right = '20px';
          messageContainer.style.zIndex = '9999';
          messageContainer.style.padding = '10px 20px';
          messageContainer.style.borderRadius = '4px';
          messageContainer.style.backgroundColor = type === 'error' ? '#ef4444' : '#22c55e';
          messageContainer.style.color = 'white';
          messageContainer.style.fontSize = '14px';
          document.body.appendChild(messageContainer);
        }
        messageContainer.textContent = message;
        messageContainer.style.display = 'block';
        setTimeout(() => {
          if (messageContainer && messageContainer.parentNode) {
            messageContainer.style.display = 'none';
          }
        }, 3000);
      };
      showMessage(type, message);
    },
    
    // 从历史记录加载数据
    setCalculationData(historyData) {
      if (historyData) {
        this.loanAmount = historyData.loanAmount;
        this.annualRate = historyData.interestRate;
        this.loanYears = historyData.loanTerm; // 直接使用年数
        this.repaymentType = historyData.loanType;
        this.calculateLoan();
      }
    }
  }
}
</script>

<style scoped>
/* 基础样式 */
.calculator-page {
  padding: 20px;
  background: #0f172a;
  color: #e2e8f0;
  min-height: 100vh;
}

/* 区域样式 */
.smart-input-section,
.params-section,
.result-overview,
.repayment-plan {
  background: #1e293b;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

h3 {
  margin: 0 0 20px 0;
  color: #f8fafc;
  font-size: 18px;
  font-weight: 600;
}

/* 输入区域 */
.input-container {
  display: flex;
  gap: 12px;
}

.smart-input {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #334155;
  color: white;
  font-size: 14px;
}

.submit-btn {
  padding: 12px 20px;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  font-size: 16px;
}

.error-message {
  color: #ef4444;
  font-size: 14px;
  margin-top: 8px;
  text-align: left;
}

/* 参数组样式 */
.param-group {
  margin-bottom: 20px;
}

.param-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: #cbd5e1;
}

.param-input,
.param-select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #334155;
  color: white;
  font-size: 14px;
}

/* 还款方式按钮 */
.repayment-type {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.repayment-btn {
  flex: 1;
  min-width: 100px;
  padding: 10px;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #334155;
  color: #e2e8f0;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.repayment-btn.active {
  background: #3b82f6;
  border-color: #3b82f6;
  color: white;
}

/* 结果卡片 */
.result-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.result-card {
  background: #334155;
  border-radius: 8px;
  padding: 16px;
  position: relative;
}

.result-card h4 {
  margin: 0 0 8px 0;
  font-size: 14px;
  color: #94a3b8;
}

.result-card .amount {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #f8fafc;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.save-btn,
.export-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s ease;
}

.save-btn {
  background: #3b82f6;
}

.save-btn:disabled {
  background: #60a5fa;
  cursor: not-allowed;
}

.export-btn {
  background: #10b981;
}

.export-btn.excel-btn {
  background: #22c55e;
}

.export-btn:disabled {
  background: #4ade80;
  cursor: not-allowed;
}

/* 图表容器 */
.charts-container {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  margin-top: 24px;
}

.chart-item {
  background: #0f172a;
  border-radius: 8px;
  padding: 20px;
  height: 300px;
}

.chart-canvas {
  width: 100%;
  height: 100%;
}

/* 还款计划表 */
.plan-table {
  overflow-x: auto;
  margin-bottom: 20px;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #334155;
}

th {
  background: #334155;
  color: #e2e8f0;
}

.interest-amount {
  color: #ef4444;
}

/* 分页样式 */
.pagination {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.page-btn {
  padding: 8px 12px;
  border: 1px solid #475569;
  border-radius: 6px;
  background: #334155;
  color: #e2e8f0;
  cursor: pointer;
  font-size: 14px;
}

.page-btn.active {
  background: #3b82f6;
  border-color: #3b82f6;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  margin-left: 16px;
  font-size: 14px;
  color: #94a3b8;
}

/* 响应式适配 */
@media (max-width: 768px) {
  .result-cards {
    grid-template-columns: 1fr 1fr;
  }
  .charts-container {
    grid-template-columns: 1fr;
  }
  .repayment-type {
    flex-wrap: wrap;
  }
  .repayment-btn {
    flex-basis: calc(50% - 6px);
  }
  .action-buttons {
    flex-wrap: wrap;
  }
  .action-buttons button {
    flex: 1;
    min-width: 120px;
  }
}

@media (max-width: 480px) {
  .result-cards {
    grid-template-columns: 1fr;
  }
  .repayment-btn {
    flex-basis: 100%;
  }
}
</style>