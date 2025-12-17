<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import PushPage from './components/PushPage.vue'
import AccessDenied from './components/AccessDenied.vue'
import TestPage from './components/TestPage.vue'
import WechatDocPage from './components/WechatDocPage.vue'
import YingdaoTaskPage from './components/YingdaoTaskPage.vue'
import { WechatAuthManager } from './utils/wechatAuth'

// 授权状态
const isAuthorized = ref(false)
const isLoading = ref(true)

// 获取当前路由
const currentRoute = computed(() => {
  return window.location.pathname
})

// 检查是否为测试页面
const isTestPage = computed(() => {
  return currentRoute.value === '/test'
})

// 检查是否为企业微信文档页面
const isWechatDocPage = computed(() => {
  return currentRoute.value === '/wechat-doc'
})

// 检查是否为影刀任务页面
const isYingdaoTaskPage = computed(() => {
  return currentRoute.value === '/yingdao-task'
})

// 检查授权状态
const checkAuthorization = () => {
  try {
    // 如果是测试页面、企业微信文档页面或影刀任务页面，跳过授权检查
    if (isTestPage.value || isWechatDocPage.value || isYingdaoTaskPage.value) {
      isAuthorized.value = true
      isLoading.value = false
      return
    }

    // 首先处理授权回调（如果URL中有code参数）
    const hasCallback = WechatAuthManager.handleAuthCallback()
    
    if (hasCallback) {
      // 成功处理了授权回调
      isAuthorized.value = true
      isLoading.value = false
      return
    }
    
    // 检查是否需要授权
    if (WechatAuthManager.checkAuthRequired()) {
      isAuthorized.value = false
      // 需要授权，跳转到微信授权页面
       WechatAuthManager.redirectToWechatAuth('STATE')
    } else {
      // 已有有效授权码
      isAuthorized.value = true
    }
  } catch (error) {
    console.error('授权检查失败:', error)
    isAuthorized.value = false
  } finally {
    isLoading.value = false
  }
}

// 组件挂载时检查授权
onMounted(() => {
  checkAuthorization()
})
</script>

<template>
  <div id="app">
    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-container">
      <div class="loading-spinner"></div>
      <p class="loading-text">正在验证授权...</p>
    </div>
    
    <!-- 测试页面 -->
    <TestPage v-else-if="isTestPage" />
    
    <!-- 企业微信文档页面 -->
    <WechatDocPage v-else-if="isWechatDocPage" />
    
    <!-- 影刀任务页面 -->
    <YingdaoTaskPage v-else-if="isYingdaoTaskPage" />
    
    <!-- 授权成功，显示主页面 -->
    <PushPage v-else-if="isAuthorized" />
    
    <!-- 授权失败，显示无法访问页面 -->
    <AccessDenied v-else />
  </div>
</template>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
  margin: 0;
  padding: 0;
}

body {
  margin: 0;
  padding: 0;
  background-color: #f5f7fa;
}

/* 加载状态样式 */
.loading-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-top: 4px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

.loading-text {
  color: white;
  font-size: 16px;
  margin: 0;
  font-weight: 500;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@media (max-width: 480px) {
  .loading-text {
    font-size: 14px;
  }
  
  .loading-spinner {
    width: 32px;
    height: 32px;
    border-width: 3px;
  }
}
</style>
