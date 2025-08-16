# 心情日记 API

一个基于 Node.js + Express + SQLite 的心情日记应用后端API，支持用户注册登录、心情记录管理等功能。

## 🚀 功能特性

- **用户认证**: JWT令牌认证，支持注册、登录、令牌刷新
- **心情记录**: 创建、查看、更新、删除心情记录
- **数据统计**: 情绪统计、标签统计、心情趋势分析
- **搜索功能**: 支持按内容和标签搜索记录
- **安全防护**: 密码加密、请求验证、速率限制
- **轻量级**: 使用SQLite数据库，部署简单

## 📋 技术栈

- **后端框架**: Node.js + Express
- **数据库**: SQLite3
- **认证**: JWT (jsonwebtoken)
- **密码加密**: bcryptjs
- **请求验证**: express-validator
- **安全中间件**: helmet, cors, express-rate-limit

## 🛠️ 安装和运行

### 环境要求

- Node.js >= 18.0.0
- npm >= 8.0.0

### 安装依赖

```bash
npm install
```

### 环境配置

复制 `.env` 文件并根据需要修改配置：

```bash
cp .env .env.local
```

主要配置项：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# JWT配置
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# 数据库配置
DB_PATH=./data/mood_diary.db

# CORS配置
CORS_ORIGIN=http://localhost:3000,http://localhost:5173
```

### 初始化数据库

```bash
# 仅创建数据库表
npm run init-db

# 创建数据库表并添加示例数据
npm run init-db -- --sample
```

### 启动服务

```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

服务启动后访问：http://localhost:3000

## 📚 API 文档

### 认证接口

#### 用户注册
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "张三",
  "email": "zhangsan@example.com",
  "password": "password123"
}
```

#### 用户登录
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "zhangsan@example.com",
  "password": "password123"
}
```

#### 获取用户信息
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### 心情记录接口

#### 获取心情记录列表
```http
GET /api/entries?page=1&limit=20&startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

#### 创建心情记录
```http
POST /api/entries
Authorization: Bearer <token>
Content-Type: application/json

{
  "emotion": "happy",
  "content": "今天心情很好！",
  "date": "2024-01-15",
  "tags": ["工作", "成就感"]
}
```

#### 更新心情记录
```http
PUT /api/entries/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "emotion": "calm",
  "content": "更新后的内容",
  "tags": ["反思", "成长"]
}
```

#### 删除心情记录
```http
DELETE /api/entries/:id
Authorization: Bearer <token>
```

### 统计接口

#### 情绪统计
```http
GET /api/entries/stats/emotions?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

#### 标签统计
```http
GET /api/entries/stats/tags?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

#### 心情趋势
```http
GET /api/entries/stats/trends?groupBy=day&startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

### 搜索接口

#### 搜索心情记录
```http
GET /api/entries/search?q=关键词&page=1&limit=20
Authorization: Bearer <token>
```

## 🎯 支持的情绪类型

- `happy` - 开心
- `sad` - 难过
- `angry` - 愤怒
- `anxious` - 焦虑
- `calm` - 平静
- `excited` - 兴奋
- `grateful` - 感恩
- `lonely` - 孤独

## 📁 项目结构

```
src/
├── app.js                 # 主应用文件
├── database/
│   └── database.js        # 数据库配置
├── models/
│   ├── User.js           # 用户模型
│   └── DiaryEntry.js     # 心情记录模型
├── middleware/
│   ├── auth.js           # 认证中间件
│   ├── errorHandler.js   # 错误处理中间件
│   └── validation.js     # 请求验证中间件
├── routes/
│   ├── auth.js           # 认证路由
│   └── entries.js        # 心情记录路由
└── scripts/
    └── initDatabase.js   # 数据库初始化脚本
```

## 🔒 安全特性

- **密码加密**: 使用 bcryptjs 进行密码哈希
- **JWT认证**: 无状态的令牌认证
- **请求验证**: 严格的输入验证和清理
- **速率限制**: 防止API滥用
- **CORS配置**: 跨域请求控制
- **安全头**: 使用 helmet 设置安全HTTP头

## 🧪 测试

```bash
# 运行测试
npm test
```

## 📝 示例数据

运行 `npm run init-db -- --sample` 会创建一个示例账户：

- **邮箱**: demo@example.com
- **密码**: demo123456

## 🚀 部署

### 环境变量配置

生产环境请务必修改以下配置：

```env
NODE_ENV=production
JWT_SECRET=your-production-secret-key
PORT=3000
```

### PM2 部署

```bash
# 安装 PM2
npm install -g pm2

# 启动应用
pm2 start src/app.js --name mood-diary-api

# 查看状态
pm2 status

# 查看日志
pm2 logs mood-diary-api
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 📞 联系

如有问题，请通过以下方式联系：

- 邮箱: support@example.com
- GitHub Issues: [项目地址](https://github.com/your-username/mood-diary-api)

---

**注意**: 这是一个示例项目，生产环境使用前请确保进行充分的安全测试和性能优化。