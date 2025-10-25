import { createApp } from 'vue'
import App from './App.vue'
import axiosInstance from './utils/axiosConfig'
import api from './api/index'

const app = createApp(App)

// 将axios实例挂载到全局
app.config.globalProperties.$axios = axiosInstance
// 将API模块挂载到全局
app.config.globalProperties.$api = api

app.mount('#app')
