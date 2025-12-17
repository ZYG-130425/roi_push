import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // 更具体的路径放在前面，优先匹配
      '/api/smart_table': {
        target: 'http://172.18.172.141:13000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, '/api')
      },
      // 企业微信API代理
      '/api/wechat': {
        target: 'https://qyapi.weixin.qq.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/wechat/, '')
      },
      '/api': {
        target: 'https://gydata.chicmax.net',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api/, '/api')
      }
    }
  }
})
