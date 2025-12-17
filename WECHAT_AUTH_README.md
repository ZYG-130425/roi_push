# 微信企业号网页授权集成

本项目已集成微信企业号网页授权功能，确保只有经过授权的用户才能访问推送管理页面。

## 功能特性

- ✅ 自动检测授权状态
- ✅ 微信授权码自动保存到Cookie
- ✅ 授权失败时显示友好的错误页面
- ✅ 支持测试页面用于调试授权流程
- ✅ 响应式设计，支持移动端

## 授权流程

1. **首次访问**: 用户访问主页时，系统检查是否有有效的授权码
2. **重定向授权**: 如果没有授权码，自动跳转到微信企业号授权页面
3. **授权回调**: 用户授权后，微信会重定向回应用并携带code参数
4. **保存授权码**: 系统自动将code保存到Cookie中（有效期7天）
5. **正常访问**: 后续访问时，系统验证Cookie中的授权码，允许正常访问

## 配置信息

当前使用的微信企业号配置：
- **AppID**: `wx7859cc1424e4f8b6`
- **AgentID**: `1000215`
- **回调地址**: `http://rpa.chicmax.net:3001/`
- **授权范围**: `snsapi_base`（静默授权）

## 页面说明

### 主页面 (`/`)
- 推送管理功能页面
- 需要微信授权才能访问
- 包含报表筛选和推送功能

### 测试页面 (`/test`)
- 用于调试授权流程
- 显示当前授权状态
- 可以手动测试授权功能
- 无需授权即可访问

### 无法访问页面 (`/denied`)
- 授权失败时显示
- 提供重新授权按钮
- 友好的错误提示

## 技术实现

### 核心文件

1. **`src/utils/wechatAuth.ts`** - 授权工具类
   - `WechatAuthManager` - 授权管理类
   - `cookieUtils` - Cookie操作工具
   - `urlUtils` - URL参数处理工具

2. **`src/App.vue`** - 主应用组件
   - 授权状态检查
   - 路由控制
   - 页面渲染逻辑

3. **`src/components/AccessDenied.vue`** - 无法访问页面
4. **`src/components/TestPage.vue`** - 测试页面

### 授权检查逻辑

```typescript
// 检查授权状态
const checkAuthorization = () => {
  // 1. 处理授权回调（URL中有code参数）
  const hasCallback = WechatAuthManager.handleAuthCallback()
  
  if (hasCallback) {
    // 成功处理授权回调
    isAuthorized.value = true
    return
  }
  
  // 2. 检查是否需要授权
  if (WechatAuthManager.checkAuthRequired()) {
    // 跳转到微信授权页面
    WechatAuthManager.redirectToWechatAuth('STATE')
  } else {
    // 已有有效授权码
    isAuthorized.value = true
  }
}
```

## 使用方法

### 开发环境测试

1. 启动开发服务器：
   ```bash
   npm run dev
   ```

2. 访问测试页面：
   ```
   http://localhost:3000/test
   ```

3. 在测试页面中：
   - 查看当前授权状态
   - 测试授权流程
   - 查看生成的授权URL

### 生产环境部署

1. 确保回调地址配置正确：
   ```
   http://rpa.chicmax.net:3001/
   ```

2. 部署应用后，用户访问主页会自动进行授权流程

## 注意事项

1. **回调地址**: 必须与微信企业号后台配置的回调地址完全一致
2. **HTTPS**: 生产环境建议使用HTTPS协议
3. **Cookie安全**: 授权码保存在Cookie中，注意安全性
4. **授权有效期**: 当前设置为7天，可根据需要调整

## 故障排除

### 常见问题

1. **授权失败**
   - 检查AppID和AgentID是否正确
   - 确认回调地址配置
   - 检查网络连接

2. **Cookie问题**
   - 检查浏览器Cookie设置
   - 确认域名配置正确

3. **重定向循环**
   - 检查授权检查逻辑
   - 确认URL参数处理正确

### 调试方法

1. 使用测试页面 (`/test`) 查看详细状态
2. 检查浏览器开发者工具的Console和Network
3. 查看Cookie中保存的授权信息

## 更新日志

- **v1.0.0** - 初始版本，集成微信企业号网页授权功能




