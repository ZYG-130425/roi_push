<template>
  <div class="test-page">
    <div class="test-container">
      <h1>微信授权测试页面</h1>
      
      <div class="test-section">
        <h2>当前状态</h2>
        <div class="status-item">
          <span class="label">授权状态:</span>
          <span :class="['status', isAuthorized ? 'success' : 'error']">
            {{ isAuthorized ? '已授权' : '未授权' }}
          </span>
        </div>
        <div class="status-item">
          <span class="label">授权码:</span>
          <span class="code">{{ authCode || '无' }}</span>
        </div>
        <div class="status-item">
          <span class="label">State参数:</span>
          <span class="code">{{ authState || '无' }}</span>
        </div>
      </div>

      <div class="test-section">
        <h2>URL参数</h2>
        <div class="url-params">
          <pre>{{ JSON.stringify(urlParams, null, 2) }}</pre>
        </div>
      </div>

      <div class="test-section">
        <h2>操作</h2>
        <div class="actions">
          <el-button type="primary" @click="handleAuth">
            开始授权
          </el-button>
          <el-button @click="clearAuth">
            清除授权
          </el-button>
          <el-button @click="refreshStatus">
            刷新状态
          </el-button>
        </div>
      </div>

      <div class="test-section">
        <h2>授权URL</h2>
        <div class="auth-url">
          <p>生成的授权链接:</p>
          <code>{{ authUrl }}</code>
          <el-button size="small" @click="copyUrl">复制链接</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import { WechatAuthManager, urlUtils } from '../utils/wechatAuth'
import { copyToClipboard } from '../utils/clipboard'

// 状态数据
const isAuthorized = ref(false)
const authCode = ref('')
const authState = ref('')
const urlParams = ref<Record<string, string>>({})

// 计算属性
const authUrl = computed(() => {
  return WechatAuthManager.buildWechatAuthUrl('TEST_STATE')
})

// 刷新状态
const refreshStatus = () => {
  isAuthorized.value = WechatAuthManager.hasValidCode()
  authCode.value = WechatAuthManager.getAuthCode() || ''
  authState.value = WechatAuthManager.getAuthState() || ''
  urlParams.value = urlUtils.getUrlParams()
}

// 开始授权
const handleAuth = () => {
  WechatAuthManager.redirectToWechatAuth('TEST_STATE')
}

// 清除授权
const clearAuth = () => {
  WechatAuthManager.clearAuth()
  refreshStatus()
  ElMessage.success('授权信息已清除')
}

// 复制URL
const copyUrl = async () => {
  try {
    const success = await copyToClipboard(authUrl.value)
    if (success) {
      ElMessage.success('授权URL已复制到剪贴板')
    } else {
      ElMessage.error('复制失败，请手动选择文本复制')
    }
  } catch (error) {
    console.error('复制失败:', error)
    ElMessage.error('复制失败，请手动选择文本复制')
  }
}

// 组件挂载时刷新状态
onMounted(() => {
  refreshStatus()
})
</script>

<style scoped>
.test-page {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
}

.test-container {
  max-width: 800px;
  margin: 0 auto;
  background: white;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.test-container h1 {
  margin: 0 0 24px 0;
  color: #1f2937;
  font-size: 24px;
}

.test-section {
  margin-bottom: 32px;
}

.test-section h2 {
  margin: 0 0 16px 0;
  color: #374151;
  font-size: 18px;
  border-bottom: 2px solid #e5e7eb;
  padding-bottom: 8px;
}

.status-item {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.label {
  font-weight: 500;
  color: #374151;
  min-width: 100px;
}

.status.success {
  color: #10b981;
  font-weight: 600;
}

.status.error {
  color: #ef4444;
  font-weight: 600;
}

.code {
  font-family: 'Courier New', monospace;
  background: #f3f4f6;
  padding: 4px 8px;
  border-radius: 4px;
  color: #1f2937;
  word-break: break-all;
}

.url-params {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 16px;
}

.url-params pre {
  margin: 0;
  font-size: 14px;
  color: #374151;
  white-space: pre-wrap;
  word-break: break-all;
}

.actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.auth-url {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 16px;
}

.auth-url p {
  margin: 0 0 8px 0;
  color: #374151;
  font-weight: 500;
}

.auth-url code {
  display: block;
  background: #f3f4f6;
  padding: 8px;
  border-radius: 4px;
  color: #1f2937;
  font-size: 12px;
  word-break: break-all;
  margin-bottom: 12px;
}

@media (max-width: 768px) {
  .test-page {
    padding: 12px;
  }
  
  .test-container {
    padding: 16px;
  }
  
  .actions {
    flex-direction: column;
  }
  
  .actions .el-button {
    width: 100%;
  }
}
</style>
