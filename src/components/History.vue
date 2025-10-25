<template>
  <div class="history-page">
    <div class="history-header">
      <h3>计算历史记录</h3>
      <p>查看和管理您的贷款计算历史</p>
    </div>
    
    <div class="search-filter">
      <input 
        type="text" 
        v-model="searchKeyword" 
        placeholder="搜索历史记录（金额/利率/方式）..."
        class="search-input"
      />
      <select v-model="filterOption" class="filter-select" @change="handleFilterChange">
        <option value="all">全部记录</option>
        <option value="SAVED">已保存记录</option>
        <option value="TEMPORARY">临时计算记录</option>
        <option value="PENDING">申请中记录</option>
      </select>
    </div>
    
    <!-- 加载中状态 -->
    <div v-if="isLoading" class="loading-state">
      <div class="loading-spinner">⏳</div>
      <p>加载历史记录中...</p>
    </div>
    
    <div class="history-list" v-else>
      <div 
        v-for="(history, index) in paginatedHistory" 
        :key="history.id"
        class="history-item"
        :class="{ expanded: expandedHistoryId === history.id }"
      >
        <div class="history-item-header">
          <div class="history-title">
            <h4>贷款计算 #{{ index + 1 }}</h4>
            <span class="history-date">{{ formatDate(history.applyTime) }}</span>
          </div>
          <div class="history-actions">
            <button 
              class="action-btn save-btn" 
              v-if="history.status !== 'SAVED'"
              @click="saveHistory(history.id)"
              :disabled="isLoading"
            >
              保存记录
            </button>
            <button 
              class="action-btn view-btn" 
              @click="toggleHistoryDetails(history.id)"
            >
              {{ expandedHistoryId === history.id ? '收起' : '查看' }}
            </button>
            <button 
              class="action-btn delete-btn" 
              @click="deleteHistory(history.id)"
              :disabled="isLoading"
            >
              删除
            </button>
          </div>
        </div>
        
        <div class="history-details">
          <div class="detail-item">
            <span class="detail-label">贷款金额：</span>
            <span class="detail-value">{{ formatCurrency(history.loanAmount) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">年利率：</span>
            <span class="detail-value">{{ history.interestRate }}%</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">贷款年限：</span>
            <span class="detail-value">{{ history.loanTerm }}年</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">还款方式：</span>
            <span class="detail-value">{{ getRepaymentMethodText(history.loanType) }}</span>
          </div>
        </div>
        
        <div class="history-summary">
          <div class="summary-item">
            <span class="summary-label">月供金额：</span>
            <span class="summary-value">{{ formatCurrency(history.calculationDetails && history.calculationDetails.monthlyPayment || 0) }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">总利息：</span>
            <span class="summary-value interest">{{ formatCurrency(history.calculationDetails && history.calculationDetails.totalInterest || 0) }}</span>
          </div>
          <div v-if="history.status === 'SAVED'" class="saved-badge">已保存</div>
          <div v-if="history.status === 'PENDING'" class="pending-badge">申请中</div>
        </div>
        
        <!-- 详细信息展开区域 -->
        <div v-if="expandedHistoryId === history.id" class="history-expandable">
          <div class="expandable-content">
            <h5>详细计算结果</h5>
            <div class="detailed-result">
              <div class="result-row">
                <span class="result-label">总还款额：</span>
                <span class="result-value">{{ formatCurrency(history.calculationDetails && history.calculationDetails.totalPayment || 0) }}</span>
              </div>
              <div class="result-row">
                <span class="result-label">利息占比：</span>
                <span class="result-value">{{ history.calculationDetails && history.calculationDetails.interestRatio || 0 }}%</span>
              </div>
              <div class="result-row">
                <span class="result-label">还款期数：</span>
                <span class="result-value">{{ history.loanTerm * 12 }}期</span>
              </div>
            </div>
            
            <!-- 还款计划预览 -->
            <div v-if="history.calculationDetails && history.calculationDetails.repaymentList && history.calculationDetails.repaymentList.length > 0" class="payment-preview">
              <h6>还款计划预览（前3期）</h6>
              <div class="preview-table">
                <table>
                  <thead>
                    <tr>
                      <th>期数</th>
                      <th>月供</th>
                      <th>本金</th>
                      <th>利息</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in history.calculationDetails.repaymentList.slice(0, 3)" :key="item.period">
                      <td>{{ item.period }}</td>
                      <td>¥{{ item.monthlyPayment.toFixed(2) }}</td>
                      <td>¥{{ item.principal.toFixed(2) }}</td>
                      <td class="interest-amount">¥{{ item.interest.toFixed(2) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            
            <div class="expandable-actions">
              <button 
                class="action-btn export-pdf-btn" 
                @click="exportHistoryToPDF(history)"
                :disabled="isLoading"
              >
                导出PDF
              </button>
              <button 
                class="action-btn export-excel-btn" 
                @click="exportHistoryToExcel(history)"
                :disabled="isLoading"
              >
                导出Excel
              </button>
              <button 
                class="action-btn apply-btn" 
                v-if="history.status !== 'PENDING'"
                @click="applyLoan(history)"
                :disabled="isLoading"
              >
                提交贷款申请
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <div v-if="filteredHistory.length === 0" class="empty-state">
        <div class="empty-icon">📋</div>
        <p>暂无历史记录</p>
        <button class="start-calculating-btn" @click="goToCalculator">开始计算</button>
      </div>
    </div>
    
    <div class="pagination" v-if="filteredHistory.length > 0 && !isLoading">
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
</template>

<script>
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { getCurrentUserId } from '../utils/auth';
import { loanApi } from '../api/loanApi';

// 添加全局错误处理，捕获潜在的push()错误
try {
  // 提前验证Array.prototype.push是否存在
  const testArray = [];
  testArray.push('test');
} catch (e) {
  console.error('Array push method not working properly');
}

export default {
  name: 'HistoryPage',
  data() {
    return {
      searchKeyword: '',
      filterOption: 'all',
      currentPage: 1,
      pageSize: 5,
      expandedHistoryId: null,
      historyData: [],
      userId: null, // 初始化为null，在mounted中获取
      isLoading: false, // 加载状态
      error: '' // 错误信息
    }
  },
  computed: {
    filteredHistory() {
      let filtered = [...this.historyData];
      
      if (this.filterOption !== 'all') {
        filtered = filtered.filter(history => history.status === this.filterOption);
      }
      
      if (this.searchKeyword) {
        const keyword = this.searchKeyword.toLowerCase();
        filtered = filtered.filter(history => 
          history.loanAmount.toString().includes(keyword) ||
          history.interestRate.toString().includes(keyword) ||
          history.loanTerm.toString().includes(keyword) ||
          this.getRepaymentMethodText(history.loanType).toLowerCase().includes(keyword) ||
          this.formatDate(history.applyTime).toLowerCase().includes(keyword)
        );
      }
      
      return filtered;
    },
    totalPages() {
      return Math.ceil(this.filteredHistory.length / this.pageSize);
    },
    paginatedHistory() {
      const startIndex = (this.currentPage - 1) * this.pageSize;
      const endIndex = startIndex + this.pageSize;
      return this.filteredHistory.slice(startIndex, endIndex);
    }
  },
  mounted() {
    // 初始化时获取用户ID并加载数据
    this.initUserData();
  },
  methods: {
    // 初始化用户数据（获取userId）
    initUserData() {
      try {
        // 更安全地获取用户ID，添加额外的错误捕获
        let userId = null;
        
        // 1. 优先从localStorage直接获取userId（最可靠的方式）
        const storedUserId = localStorage.getItem('userId');
        if (storedUserId) {
          userId = Number(storedUserId);
          if (!isNaN(userId) && userId > 0) {
            console.log('从localStorage获取到userId:', userId);
          } else {
            userId = null;
            console.warn('localStorage中的userId无效:', storedUserId);
          }
        }
        
        // 2. 如果localStorage中没有有效userId，尝试通过getCurrentUserId获取
        if (!userId) {
          try {
            userId = getCurrentUserId();
            console.log('通过getCurrentUserId获取到userId:', userId);
          } catch (jwtError) {
            console.error('JWT解析失败:', jwtError);
          }
        }
        
        if (typeof userId === 'number' && userId > 0) {
          this.userId = userId;
          console.log('使用userId:', userId, '加载历史记录');
          this.loadHistoryData(); // 获取成功后加载历史
        } else {
          // 不再抛出错误，而是直接处理未登录状态或无法获取userId的情况
          console.warn('用户未登录或无法获取有效的用户ID');
          this.error = '请先登录以查看您的历史记录';
          // 清空历史数据，避免显示其他用户的记录
          this.historyData = [];
          // 通知父组件需要登录
          setTimeout(() => {
            this.$emit('auth-required');
          }, 1000);
        }
      } catch (error) {
        // 只捕获意外错误
        console.error('初始化用户数据时发生意外错误:', error);
        this.error = '加载失败，请稍后重试';
        // 清空历史数据，避免显示其他用户的记录
        this.historyData = [];
        // 通知父组件需要登录
        setTimeout(() => {
          this.$emit('auth-required');
        }, 1000);
      }
    },

    // 计算等额本息
    calculateEqualPrincipalInterest(loanAmount, annualRate, loanYears) {
      const monthlyRate = annualRate / 100 / 12;
      const totalMonths = loanYears * 12;
      const monthlyPayment = loanAmount * monthlyRate * Math.pow(1 + monthlyRate, totalMonths) / (Math.pow(1 + monthlyRate, totalMonths) - 1);
      
      const list = [];
      let remainingPrincipal = loanAmount;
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
      
      return {
        monthlyPayment: Math.round(monthlyPayment * 100) / 100,
        totalPayment: Math.round((loanAmount + totalInterest) * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        interestRatio: Math.round((totalInterest / (loanAmount + totalInterest)) * 100 * 10) / 10,
        repaymentList: list
      };
    },

    // 计算等额本金
    calculateEqualPrincipal(loanAmount, annualRate, loanYears) {
      const monthlyRate = annualRate / 100 / 12;
      const totalMonths = loanYears * 12;
      const monthlyPrincipal = loanAmount / totalMonths;
      
      const list = [];
      let remainingPrincipal = loanAmount;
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
      
      return {
        monthlyPayment: Math.round((monthlyPrincipal + loanAmount * monthlyRate) * 100) / 100, // 第一期月供
        totalPayment: Math.round((loanAmount + totalInterest) * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        interestRatio: Math.round((totalInterest / (loanAmount + totalInterest)) * 100 * 10) / 10,
        repaymentList: list
      };
    },

    // 计算先息后本
    calculateInterestFirst(loanAmount, annualRate, loanYears) {
      const monthlyRate = annualRate / 100 / 12;
      const totalMonths = loanYears * 12;
      const monthlyInterest = loanAmount * monthlyRate;
      const totalInterest = monthlyInterest * totalMonths;
      
      const list = [];
      let remainingPrincipal = loanAmount;
      
      for (let i = 1; i <= totalMonths; i++) {
        let principal = 0;
        let monthlyPayment = monthlyInterest;
        
        if (i === totalMonths) {
          principal = remainingPrincipal;
          monthlyPayment = monthlyInterest + principal;
          remainingPrincipal = 0;
        }
        
        list.push({
          period: i,
          monthlyPayment: Math.round(monthlyPayment * 100) / 100,
          principal: Math.round(principal * 100) / 100,
          interest: Math.round(monthlyInterest * 100) / 100,
          remainingPrincipal: Math.max(0, Math.round(remainingPrincipal * 100) / 100)
        });
      }
      
      return {
        monthlyPayment: Math.round(monthlyInterest * 100) / 100,
        totalPayment: Math.round((loanAmount + totalInterest) * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        interestRatio: Math.round((totalInterest / (loanAmount + totalInterest)) * 100 * 10) / 10,
        repaymentList: list
      };
    },

    // 计算一次性还本付息
    calculateOneTime(loanAmount, annualRate, loanYears) {
      const totalInterest = loanAmount * (annualRate / 100) * loanYears;
      const totalPayment = loanAmount + totalInterest;
      
      const list = [{
        period: 1,
        monthlyPayment: Math.round(totalPayment * 100) / 100,
        principal: Math.round(loanAmount * 100) / 100,
        interest: Math.round(totalInterest * 100) / 100,
        remainingPrincipal: 0
      }];
      
      return {
        monthlyPayment: Math.round(totalPayment * 100) / 100,
        totalPayment: Math.round(totalPayment * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        interestRatio: Math.round((totalInterest / totalPayment) * 100 * 10) / 10,
        repaymentList: list
      };
    },

    // 计算气球贷
    calculateBalloon(loanAmount, annualRate, loanYears) {
      const monthlyRate = annualRate / 100 / 12;
      const totalMonths = loanYears * 12;
      const balloonPercentage = 0.3;
      const balloonPrincipal = loanAmount * balloonPercentage;
      const amortizedPrincipal = loanAmount - balloonPrincipal;
      const monthlyPrincipal = amortizedPrincipal / totalMonths;
      
      const list = [];
      let remainingPrincipal = loanAmount;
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
      
      return {
        monthlyPayment: Math.round((monthlyPrincipal + loanAmount * monthlyRate) * 100) / 100, // 第一期月供
        totalPayment: Math.round((loanAmount + totalInterest) * 100) / 100,
        totalInterest: Math.round(totalInterest * 100) / 100,
        interestRatio: Math.round((totalInterest / (loanAmount + totalInterest)) * 100 * 10) / 10,
        repaymentList: list
      };
    },

    // 根据还款方式计算贷款详情
    calculateLoanDetails(history) {
      // 如果已有有效的计算结果且月供和总利息不为0，则不需要重新计算
      if (history.calculationDetails && 
          history.calculationDetails.monthlyPayment > 0 && 
          history.calculationDetails.totalInterest > 0) {
        return history.calculationDetails;
      }
      
      // 确保基本参数存在
      if (!history.loanAmount || !history.interestRate || !history.loanTerm) {
        return null;
      }
      
      // 根据还款方式调用相应的计算方法
      switch (history.loanType) {
        case 'equal-principal-interest':
          return this.calculateEqualPrincipalInterest(history.loanAmount, history.interestRate, history.loanTerm);
        case 'equal-principal':
          return this.calculateEqualPrincipal(history.loanAmount, history.interestRate, history.loanTerm);
        case 'interest-first':
          return this.calculateInterestFirst(history.loanAmount, history.interestRate, history.loanTerm);
        case 'one-time':
          return this.calculateOneTime(history.loanAmount, history.interestRate, history.loanTerm);
        case 'balloon':
          return this.calculateBalloon(history.loanAmount, history.interestRate, history.loanTerm);
        default:
          // 默认使用等额本息计算
          return this.calculateEqualPrincipalInterest(history.loanAmount, history.interestRate, history.loanTerm);
      }
    },

    async loadHistoryData() {
      if (!this.userId) {
        console.warn('无法加载历史记录：userId不存在');
        this.error = '请先登录以查看您的历史记录';
        return;
      }
      
      this.isLoading = true;
      this.error = '';
      
      try {
        // 使用loanApi中封装的方法获取用户贷款历史
        const response = await loanApi.getUserLoanHistory(this.userId);

        // 解析详细计算结果并自动计算缺失的月供和总利息
        this.historyData = response.data.map(history => {
          // 解析现有的calculationDetails（如果有）
          let calculationDetails = history.calculationDetails 
            ? JSON.parse(history.calculationDetails) 
            : null;
          
          // 计算或更新贷款详情
          const updatedCalculationDetails = this.calculateLoanDetails({
            ...history,
            calculationDetails
          });
          
          return {
            ...history,
            calculationDetails: updatedCalculationDetails
          };
        });

        console.log('加载并计算后的历史记录:', this.historyData); // 添加调试日志

      } catch (error) {
        console.error('加载历史记录失败:', error);
        
        // 清空历史数据，避免显示旧数据
        this.historyData = [];
        
        // 更友好的错误处理
        if (error.message === '无效的用户ID') {
          // 特殊处理无效用户ID的情况
          this.error = '无法获取您的历史记录，请重新登录';
          // 清除可能存在的无效userId
          localStorage.removeItem('userId');
          // 跳转到登录页
          setTimeout(() => {
            this.$router.push('/login');
          }, 1500);
        } else if (error.response) {
          this.error = typeof error.response.data === 'string' 
            ? error.response.data 
            : error.response.data?.message || '加载失败，请重试';
          
          // 令牌过期（401）则跳转登录
          if (error.response?.status === 401) {
            setTimeout(() => {
              this.$router.push('/login');
            }, 1000);
          }
        } else {
          this.error = error.message || '网络错误，请检查您的连接';
        }
      } finally {
        this.isLoading = false;
      }
    },

    handleFilterChange() {
      this.currentPage = 1;
      this.expandedHistoryId = null;
      this.loadHistoryData();
    },

    async saveHistory(historyId) {
      if (!historyId || !this.userId) return;
      
      this.isLoading = true;
      try {
        // 查找对应的历史记录
        const history = this.filteredHistoryList.find(item => item.id === historyId);
        if (!history) {
          throw new Error('未找到对应的历史记录');
        }
        
        // 准备完整的保存数据，符合后端LoanHistory实体要求
        const saveData = {
          historyId,
          userId: this.userId,
          loanAmount: history.loanAmount || 0,
          interestRate: history.interestRate || 0,
          loanTerm: history.loanTerm || 0,
          loanType: history.loanType || 'equal_principal_interest',
          status: 'SAVED',
          calculationDetails: history.calculationDetails || JSON.stringify({})
          // applyTime, approveTime和updatedAt会在loanApi.save方法中自动添加
        };
        
        // 使用loanApi中的save方法
        console.log('保存历史记录数据:', saveData);
        await loanApi.save(saveData);
        alert('记录保存成功');
        this.loadHistoryData();
      } catch (error) {
        console.error('保存记录失败:', error);
        // 更友好的错误处理
        let errorMessage = '保存失败';
        if (error.response?.data) {
          if (typeof error.response.data === 'string') {
            errorMessage = error.response.data;
          } else if (error.response.data.message) {
            errorMessage = error.response.data.message;
          }
        } else if (error.message) {
          errorMessage = error.message;
        }
        alert(errorMessage);
      } finally {
        this.isLoading = false;
      }
    },

    async deleteHistory(historyId) {
      if (!historyId || !confirm('确定要删除这条记录吗？')) return;
      
      this.isLoading = true;
      try {
        // 使用loanApi中的deleteHistory方法
        await loanApi.deleteHistory(historyId);
        alert('记录删除成功');
        this.loadHistoryData();
      } catch (error) {
        console.error('删除记录失败:', error);
        // 更友好的错误处理
        let errorMessage = '删除失败';
        if (error.response?.data) {
          if (typeof error.response.data === 'string') {
            errorMessage = error.response.data;
          } else if (error.response.data.message) {
            errorMessage = error.response.data.message;
          }
        }
        alert(errorMessage);
      } finally {
        this.isLoading = false;
      }
    },

    async applyLoan(history) {
      if (!history || !this.userId) return;
      
      this.isLoading = true;
      try {
        const applyData = {
          userId: this.userId,
          loanAmount: history.loanAmount,
          interestRate: history.interestRate,
          loanTerm: history.loanTerm,
          loanType: history.loanType,
          status: 'PENDING'
        };
        // 使用loanApi中封装的方法提交贷款申请
        await loanApi.applyLoan(applyData);
        alert('贷款申请提交成功，等待审批');
        this.loadHistoryData();
      } catch (error) {
        console.error('提交申请失败:', error);
        this.$message.error('申请失败：' + (error.response?.data || error.message));
      } finally {
        this.isLoading = false;
      }
    },

    toggleHistoryDetails(historyId) {
      this.expandedHistoryId = this.expandedHistoryId === historyId ? null : historyId;
    },

    exportHistoryToPDF(history) {
      if (!history) return;
      
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text('贷款计算历史记录', 105, 20, { align: 'center' });
      doc.setFontSize(12);
      doc.text(`计算时间: ${this.formatDate(history.applyTime)}`, 20, 40);
      doc.text(`贷款金额: ${this.formatCurrency(history.loanAmount)}`, 20, 50);
      doc.text(`年利率: ${history.interestRate}%`, 20, 60);
      doc.text(`贷款年限: ${history.loanTerm}年`, 20, 70);
      doc.text(`还款方式: ${this.getRepaymentMethodText(history.loanType)}`, 20, 80);
      doc.text(`月供金额: ${this.formatCurrency(history.calculationDetails && history.calculationDetails.monthlyPayment || 0)}`, 20, 100);
      doc.text(`总利息: ${this.formatCurrency(history.calculationDetails && history.calculationDetails.totalInterest || 0)}`, 20, 110);
      doc.save(`贷款记录_${history.id}_${this.formatDate(history.applyTime).replace(/\D/g, '')}.pdf`);
    },

    exportHistoryToExcel(history) {
      if (!history) return;
      
      const data = [
        ['贷款计算历史记录'],
        ['计算时间', this.formatDate(history.applyTime)],
        ['贷款金额', history.loanAmount],
        ['年利率(%)', history.interestRate],
        ['贷款年限', history.loanTerm],
        ['还款方式', this.getRepaymentMethodText(history.loanType)],
        ['月供金额', history.calculationDetails && history.calculationDetails.monthlyPayment || 0],
        ['总利息', history.calculationDetails && history.calculationDetails.totalInterest || 0],
        ['总还款额', history.calculationDetails && history.calculationDetails.totalPayment || 0]
      ];
      const ws = XLSX.utils.aoa_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, '基本信息');
      XLSX.writeFile(wb, `贷款记录_${history.id}_${this.formatDate(history.applyTime).replace(/\D/g, '')}.xlsx`);
    },

    formatDate(dateStr) {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      return date.toLocaleString('zh-CN', { 
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit' 
      });
    },

    formatCurrency(amount) {
      if (!amount) return '¥0.00';
      return '¥' + Number(amount).toLocaleString('zh-CN', { 
        minimumFractionDigits: 2, maximumFractionDigits: 2 
      });
    },

    getRepaymentMethodText(type) {
      const methodMap = {
        'equal-principal-interest': '等额本息',
        'equal-principal': '等额本金',
        'interest-first': '先息后本',
        'one-time': '一次性还本付息',
        'balloon': '气球贷'
      };
      return methodMap[type] || type;
    },

    goToCalculator() {
      this.$emit('change-menu', 'loan-calculator');
    }
  }
}
</script>

<style scoped>
/* 主页面样式 */
.history-page {
  padding: 20px;
  background: #0f172a;
  color: #e2e8f0;
  min-height: 100vh;
}

/* 页面标题样式 */
.history-header h3 {
  margin: 0 0 8px 0;
  font-size: 20px;
  color: #f8fafc;
}

.history-header p {
  margin: 0 0 24px 0;
  font-size: 14px;
  color: #94a3b8;
}

/* 搜索筛选区域 */
.search-filter {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.search-input {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #334155;
  color: white;
  font-size: 14px;
}

.filter-select {
  padding: 10px 12px;
  border: 1px solid #475569;
  border-radius: 8px;
  background: #334155;
  color: white;
  font-size: 14px;
}

/* 加载状态样式 */
.loading-state {
  text-align: center;
  padding: 60px 20px;
  background: #1e293b;
  border-radius: 12px;
  margin-bottom: 24px;
}

.loading-spinner {
  font-size: 48px;
  margin-bottom: 16px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 错误提示样式 */
.error-message {
  color: #ef4444;
  padding: 16px;
  text-align: center;
  background: #1e293b;
  border-radius: 8px;
  margin-bottom: 24px;
}

/* 历史记录列表 */
.history-list {
  margin-bottom: 24px;
}

/* 历史记录项 */
.history-item {
  background: #1e293b;
  border-radius: 12px;
  margin-bottom: 16px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.history-item-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  border-bottom: 1px solid #334155;
}

.history-title h4 {
  margin: 0 0 4px 0;
  font-size: 16px;
  color: #f8fafc;
}

.history-date {
  font-size: 14px;
  color: #94a3b8;
}

/* 操作按钮组 */
.history-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.save-btn {
  background: #3b82f6;
  color: white;
}

.view-btn {
  background: #475569;
  color: white;
}

.delete-btn {
  background: #ef4444;
  color: white;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 历史记录详情 */
.history-details {
  padding: 20px;
  border-bottom: 1px solid #334155;
}

.detail-item {
  display: flex;
  margin-bottom: 8px;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.detail-label {
  width: 100px;
  font-size: 14px;
  color: #94a3b8;
}

.detail-value {
  font-size: 14px;
  color: #e2e8f0;
  font-weight: 500;
}

/* 历史记录摘要 */
.history-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: #0f172a;
}

.summary-item {
  display: flex;
  gap: 4px;
}

.summary-label {
  font-size: 14px;
  color: #94a3b8;
}

.summary-value {
  font-size: 14px;
  color: #e2e8f0;
  font-weight: 500;
}

.summary-value.interest {
  color: #ef4444;
}

/* 状态标签 */
.saved-badge {
  padding: 4px 12px;
  background: #10b981;
  color: white;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.pending-badge {
  padding: 4px 12px;
  background: #f59e0b;
  color: white;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

/* 展开区域 */
.history-expandable {
  background: #0f172a;
  padding: 20px;
}

.expandable-content h5 {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #f8fafc;
}

/* 详细结果 */
.detailed-result {
  margin-bottom: 20px;
  background: #1e293b;
  border-radius: 8px;
  padding: 16px;
}

.result-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.result-row:last-child {
  margin-bottom: 0;
}

.result-label {
  font-size: 14px;
  color: #94a3b8;
}

.result-value {
  font-size: 14px;
  color: #e2e8f0;
  font-weight: 500;
}

/* 还款计划预览 */
.payment-preview {
  margin-bottom: 20px;
}

.payment-preview h6 {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #f8fafc;
}

.preview-table {
  overflow-x: auto;
}

.preview-table table {
  width: 100%;
  border-collapse: collapse;
  background: #1e293b;
  border-radius: 8px;
  overflow: hidden;
}

.preview-table th,
.preview-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #334155;
}

.preview-table th {
  background: #334155;
  color: #e2e8f0;
  font-size: 14px;
}

.preview-table td {
  font-size: 14px;
  color: #e2e8f0;
}

.preview-table tr:last-child td {
  border-bottom: none;
}

.interest-amount {
  color: #ef4444;
}

/* 展开区域操作按钮 */
.expandable-actions {
  display: flex;
  gap: 12px;
}

.export-pdf-btn {
  background: #8b5cf6;
  color: white;
}

.export-excel-btn {
  background: #22c55e;
  color: white;
}

.apply-btn {
  background: #3b82f6;
  color: white;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  background: #1e293b;
  border-radius: 12px;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state p {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #94a3b8;
}

.start-calculating-btn {
  padding: 10px 20px;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

/* 分页样式 */
.pagination {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: center;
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
  transition: all 0.3s ease;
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

/* 响应式设计 */
@media (max-width: 768px) {
  .search-filter {
    flex-direction: column;
  }
  
  .history-item-header {
    flex-direction: column;
    gap: 12px;
  }
  
  .history-actions {
    width: 100%;
    justify-content: space-between;
  }
  
  .history-summary {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .expandable-actions {
    flex-wrap: wrap;
  }
  
  .expandable-actions .action-btn {
    flex: 1;
    min-width: 120px;
  }
}
</style>