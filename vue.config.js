const { defineConfig } = require('@vue/cli-service')

// 获取环境变量，支持.env文件配置
const getApiTarget = () => {
  // 可以通过环境变量或固定值配置后端地址
  return process.env.VUE_APP_API_TARGET || 'http://47.79.77.183:5540'
}

module.exports = defineConfig({
  transpileDependencies: true,
  publicPath: '/', // 根路径部署配置，适用于C:/wwwroot/dist目录
  
  // 全局环境变量配置
  chainWebpack: config => {
    config.plugin('define').tap(definitions => {
      Object.assign(definitions[0], {
        'process.env': {
          VUE_APP_API_URL: JSON.stringify(getApiTarget()),
          VUE_APP_ENV: JSON.stringify(process.env.NODE_ENV || 'development')
        }
      })
      return definitions
    })
  },
  devServer: {
    port: process.env.VUE_APP_PORT ? parseInt(process.env.VUE_APP_PORT) : 8080, // 支持环境变量配置端口
    proxy: {
      '/api': {
        target: getApiTarget(), // 动态获取后端地址
        changeOrigin: true, // 允许跨域
        pathRewrite: {
          '^/api': '' // 重写路径，去掉/api前缀
        },
        // 代理日志配置
        logLevel: 'debug',
        // 代理超时配置
        timeout: 60000,
        // 自定义代理配置
        onProxyRes: (proxyRes, req, res) => {
          // 可以在这里处理响应头
          console.log('代理响应状态码:', proxyRes.statusCode)
        },
        onError: (err, req, res) => {
          console.error('代理错误:', err)
          res.writeHead(500, {
            'Content-Type': 'application/json'
          })
          res.end(JSON.stringify({ error: '代理错误，请检查后端服务是否运行' }))
        }
      }
    }
  }
})
