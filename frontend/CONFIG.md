# 应用配置说明

本应用支持通过配置文件来控制数据存储模式和其他设置。

## 配置文件位置

配置文件位于：`public/config.json`

## 配置选项

### 存储模式配置

```json
{
  "storage": {
    "mode": "local",
    "description": "Storage mode: 'local' for browser localStorage, 'api' for server API"
  }
}
```

**可选值：**
- `"local"`: 使用浏览器本地存储（localStorage）
- `"api"`: 使用服务器API存储

### API配置（当mode为"api"时生效）

```json
{
  "api": {
    "baseUrl": "http://localhost:3000/api",
    "timeout": 10000,
    "retryAttempts": 3,
    "description": "API configuration when mode is set to 'api'"
  }
}
```

**配置说明：**
- `baseUrl`: API服务器的基础URL
- `timeout`: 请求超时时间（毫秒）
- `retryAttempts`: 失败重试次数

### 应用信息

```json
{
  "app": {
    "name": "情绪疗愈日记",
    "version": "1.0.0",
    "description": "Application configuration"
  }
}
```

## 完整配置示例

### 本地存储模式
```json
{
  "storage": {
    "mode": "local",
    "description": "Storage mode: 'local' for browser localStorage, 'api' for server API"
  },
  "api": {
    "baseUrl": "http://localhost:3000/api",
    "timeout": 10000,
    "retryAttempts": 3,
    "description": "API configuration when mode is set to 'api'"
  },
  "app": {
    "name": "情绪疗愈日记",
    "version": "1.0.0",
    "description": "Application configuration"
  }
}
```

### API模式
```json
{
  "storage": {
    "mode": "api",
    "description": "Storage mode: 'local' for browser localStorage, 'api' for server API"
  },
  "api": {
    "baseUrl": "https://your-api-server.com/api",
    "timeout": 15000,
    "retryAttempts": 5,
    "description": "API configuration when mode is set to 'api'"
  },
  "app": {
    "name": "情绪疗愈日记",
    "version": "1.0.0",
    "description": "Application configuration"
  }
}
```

## 使用说明

1. **修改配置**：编辑 `public/config.json` 文件
2. **应用配置**：重新加载浏览器页面
3. **查看当前配置**：在应用的设置页面可以查看当前生效的配置

## 注意事项

- 配置文件必须是有效的JSON格式
- 修改配置后需要重新加载页面才能生效
- 如果配置文件加载失败，应用会使用默认的本地存储模式
- 切换存储模式不会自动迁移现有数据
- 在生产环境中，建议使用HTTPS协议的API地址

## 故障排除

如果配置不生效，请检查：

1. `public/config.json` 文件是否存在
2. JSON格式是否正确（可以使用JSON验证工具）
3. 浏览器控制台是否有错误信息
4. 是否已经重新加载页面

如果API模式无法连接，请确认：

1. API服务器是否正在运行
2. API地址是否正确
3. 网络连接是否正常
4. 是否存在跨域问题（CORS）