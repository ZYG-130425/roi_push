# 生产环境部署说明

## 问题说明

部署到生产环境后，访问 `/api/smart_table:list` 接口时出现错误：
```
"No static resource smart_table:list."
```

**原因**：Vite 的 `server.proxy` 配置只在开发环境有效，生产环境需要配置 Web 服务器的反向代理。

## 解决方案

### 方案一：使用 Nginx 配置反向代理（推荐）

1. **将 `nginx.conf.example` 复制到服务器并修改路径**：
   ```bash
   cp nginx.conf.example /etc/nginx/sites-available/roi_push
   ```

2. **修改配置中的路径**：
   - 将 `root /path/to/your/dist;` 改为实际的 dist 目录路径
   - 确认后端服务器地址 `http://172.18.172.141:13000` 是否正确

3. **启用配置**：
   ```bash
   ln -s /etc/nginx/sites-available/roi_push /etc/nginx/sites-enabled/
   nginx -t  # 测试配置
   systemctl reload nginx  # 重新加载配置
   ```

### 方案二：使用其他 Web 服务器

#### Apache 配置示例

在 Apache 的虚拟主机配置中添加：

```apache
<VirtualHost *:3001>
    ServerName rpa.chicmax.net
    
    DocumentRoot /path/to/your/dist
    
    # 前端路由支持
    <Directory /path/to/your/dist>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
        RewriteEngine On
        RewriteBase /
        RewriteRule ^index\.html$ - [L]
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule . /index.html [L]
    </Directory>
    
    # API代理 - smart_table
    ProxyPass /api/smart_table http://172.18.172.141:13000/api/smart_table
    ProxyPassReverse /api/smart_table http://172.18.172.141:13000/api/smart_table
    
    # API代理 - 企业微信（确保请求从服务器主机发出）
    ProxyPass /api/wechat/ https://qyapi.weixin.qq.com/
    ProxyPassReverse /api/wechat/ https://qyapi.weixin.qq.com/
    # 关键：设置Host头为企业微信API域名
    ProxyPreserveHost Off
    RequestHeader set Host "qyapi.weixin.qq.com"
    
    # API代理 - 其他
    ProxyPass /api https://gydata.chicmax.net/api
    ProxyPassReverse /api https://gydata.chicmax.net/api
</VirtualHost>
```

#### Node.js Express 服务器示例

如果需要使用 Node.js 作为生产服务器：

```javascript
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// 静态文件
app.use(express.static(join(__dirname, 'dist')));

// API代理 - smart_table
app.use('/api/smart_table', createProxyMiddleware({
  target: 'http://172.18.172.141:13000',
  changeOrigin: true,
  pathRewrite: { '^/api': '/api' }
}));

// API代理 - 企业微信（确保请求从服务器主机发出）
app.use('/api/wechat', createProxyMiddleware({
  target: 'https://qyapi.weixin.qq.com',
  changeOrigin: true,  // 关键：改变Origin，确保请求从服务器发出
  pathRewrite: { '^/api/wechat': '' },
  // 设置Host头为企业微信API域名
  headers: {
    'Host': 'qyapi.weixin.qq.com'
  },
  // 确保使用服务器的IP地址
  onProxyReq: (proxyReq, req, res) => {
    proxyReq.setHeader('Host', 'qyapi.weixin.qq.com');
  }
}));

// API代理 - 其他
app.use('/api', createProxyMiddleware({
  target: 'https://gydata.chicmax.net',
  changeOrigin: true,
  pathRewrite: { '^/api': '/api' }
}));

// 前端路由
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(3001, () => {
  console.log('Server running on http://localhost:3001');
});
```

## 重要：企业微信API代理配置

**为什么需要配置企业微信API代理？**

1. **安全要求**：企业微信API要求请求必须从服务器主机发出，而不是直接从客户端浏览器发出
2. **避免跨域问题**：通过服务器代理可以避免浏览器的CORS限制
3. **保护敏感信息**：企业微信的corpsecret等敏感信息不应该暴露在客户端代码中

## CORS跨域配置

**已为以下API配置了CORS支持**：

1. **smart_table API** (`/api/smart_table`)
2. **企业微信API** (`/api/wechat/`)

**CORS配置包括**：
- ✅ 处理OPTIONS预检请求（返回204状态码）
- ✅ 允许的请求方法：GET, POST, PUT, DELETE, PATCH, OPTIONS
- ✅ 允许携带凭证（credentials）
- ✅ 支持自定义请求头（包括Authorization、X-Authenticator等）
- ✅ 动态Origin支持（使用 `$http_origin`）

**如果需要限制特定域名**，可以修改配置中的 `$http_origin` 为具体域名，例如：
```nginx
add_header Access-Control-Allow-Origin 'http://rpa.chicmax.net:3001' always;
```

**关键配置点**：
- `proxy_set_header Host qyapi.weixin.qq.com;` - 确保Host头正确，让企业微信服务器识别请求来源
- `proxy_ssl_server_name on;` - 确保SSL连接正确建立
- 路径重写：`/api/wechat/cgi-bin/...` -> `https://qyapi.weixin.qq.com/cgi-bin/...`

## 验证配置

部署后，可以通过以下方式验证：

1. **检查 smart_table API 代理是否生效**：
   ```bash
   curl http://rpa.chicmax.net:3001/api/smart_table:list?page=1&pageSize=10
   ```

2. **检查企业微信API代理是否生效**：
   ```bash
   # 测试获取access_token接口（需要替换实际的corpid和corpsecret）
   curl "http://rpa.chicmax.net:3001/api/wechat/cgi-bin/gettoken?corpid=YOUR_CORPID&corpsecret=YOUR_CORPSECRET"
   ```

3. **检查浏览器网络请求**：
   - 打开浏览器开发者工具
   - 查看 Network 标签
   - 确认 `/api/smart_table:list` 请求返回正常数据而不是 500 错误
   - 确认 `/api/wechat/...` 请求能够正常访问企业微信API

## 注意事项

1. **后端服务器地址**：确认 `http://172.18.172.141:13000` 是否可以从部署服务器访问
2. **企业微信API服务器**：确认部署服务器可以访问 `https://qyapi.weixin.qq.com`
3. **防火墙规则**：确保服务器防火墙允许访问后端服务器和企业微信API服务器
4. **HTTPS**：生产环境建议使用 HTTPS，需要配置 SSL 证书
5. **CORS**：如果后端服务器有 CORS 限制，可能需要配置相应的响应头
6. **企业微信API Host头**：必须正确设置 `Host: qyapi.weixin.qq.com`，否则企业微信可能拒绝请求

## 常见问题

### Q: 仍然返回 500 错误
A: 检查：
- Nginx 配置是否正确加载
- 后端服务器是否正常运行
- 网络连接是否正常
- 查看 Nginx 错误日志：`tail -f /var/log/nginx/error.log`

### Q: 返回 404 错误
A: 检查：
- 后端 API 路径是否正确
- 代理路径重写规则是否正确

### Q: 跨域问题
A: Nginx配置文件中已经为 `smart_table` 和 `wechat` API添加了CORS支持。如果仍有跨域问题，检查：

1. **确认CORS头已正确添加**：
   - 检查响应头中是否包含 `Access-Control-Allow-Origin`
   - 使用浏览器开发者工具查看Network标签中的响应头

2. **如果需要限制特定域名**：
   将配置中的 `$http_origin` 替换为具体域名：
   ```nginx
   add_header Access-Control-Allow-Origin 'http://rpa.chicmax.net:3001' always;
   # 或者允许多个域名
   set $cors_origin "";
   if ($http_origin ~* "^https?://(rpa\.chicmax\.net|localhost)(:\d+)?$") {
       set $cors_origin $http_origin;
   }
   add_header Access-Control-Allow-Origin $cors_origin always;
   ```

3. **检查OPTIONS预检请求**：
   - 确保OPTIONS请求返回204状态码
   - 确认预检请求的响应头包含所有必要的CORS头

4. **常见问题**：
   - 如果使用 `credentials: 'include'`，确保 `Access-Control-Allow-Origin` 不是 `*`，而是具体域名
   - 确保 `Access-Control-Allow-Credentials` 设置为 `true`

### Q: 企业微信API返回错误
A: 检查：
- Host头是否正确设置为 `qyapi.weixin.qq.com`
- SSL配置是否正确（`proxy_ssl_server_name on;`）
- 路径重写是否正确（`/api/wechat/xxx` 应该转换为 `https://qyapi.weixin.qq.com/xxx`）
- 查看Nginx错误日志：`tail -f /var/log/nginx/error.log`
- 使用curl测试代理是否正常工作：
  ```bash
  curl -v "http://rpa.chicmax.net:3001/api/wechat/cgi-bin/gettoken?corpid=TEST&corpsecret=TEST"
  ```

### Q: 如何确认请求是从服务器主机发出的？
A: 可以通过以下方式验证：
1. 在服务器上查看Nginx访问日志，确认有企业微信API的请求记录
2. 在企业微信API服务器端（如果有权限）查看请求来源IP，应该是你的服务器IP而不是客户端IP
3. 检查请求的Host头，应该是 `qyapi.weixin.qq.com` 而不是客户端域名

