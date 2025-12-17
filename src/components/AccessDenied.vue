<template>
  <div class="access-denied">
    <div class="denied-container">
      <div class="denied-icon">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="#f56c6c"/>
        </svg>
      </div>
      <h1 class="denied-title">无法访问</h1>
      <p class="denied-message">
        您需要通过微信企业号授权才能访问此页面
      </p>
      <div class="denied-actions">
        <el-button type="primary" @click="handleRetry">
          重新授权
        </el-button>
        <el-button @click="handleContact">
          联系管理员
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElButton } from 'element-plus'
import { WechatAuthManager } from '../utils/wechatAuth'

const handleRetry = () => {
  // 清除旧的授权信息
  WechatAuthManager.clearAuth()
  // 重新跳转到微信授权
  WechatAuthManager.redirectToWechatAuth()
}

const handleContact = () => {
  // 这里可以添加联系管理员的逻辑
  console.log('联系管理员')
}
</script>

<style scoped>
.access-denied {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.denied-container {
  background: white;
  border-radius: 12px;
  padding: 40px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  max-width: 400px;
  width: 100%;
}

.denied-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fef2f2;
  border-radius: 50%;
}

.denied-icon svg {
  width: 40px;
  height: 40px;
}

.denied-title {
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 16px 0;
}

.denied-message {
  font-size: 16px;
  color: #6b7280;
  margin: 0 0 32px 0;
  line-height: 1.5;
}

.denied-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

@media (max-width: 480px) {
  .denied-container {
    padding: 24px;
    margin: 0 16px;
  }
  
  .denied-title {
    font-size: 20px;
  }
  
  .denied-message {
    font-size: 14px;
  }
  
  .denied-actions {
    flex-direction: column;
  }
  
  .denied-actions .el-button {
    width: 100%;
  }
}
</style>
