# 心情日记应用 (Mood Diary App)

一个现代化的心情日记应用，帮助用户记录和分析日常情绪状态。

## 📋 项目概述

心情日记应用是一个全栈Web应用，允许用户记录每日心情、添加日记内容、查看历史记录并进行情绪数据分析。应用支持多种情绪类型记录，提供直观的数据可视化和多语言支持。

## 🏗️ 技术架构

### 前端技术栈
- **React 18** - 现代化React框架
- **TypeScript** - 类型安全的JavaScript
- **Vite** - 快速构建工具
- **Tailwind CSS** - 实用优先的CSS框架
- **Zustand** - 轻量级状态管理
- **React Router** - 客户端路由
- **Framer Motion** - 动画库
- **Recharts** - 数据可视化
- **i18next** - 国际化支持
- **Playwright** - E2E测试

### 后端技术栈
- **Node.js** - JavaScript运行时
- **Express.js** - Web应用框架
- **SQLite** - 轻量级数据库
- **JWT** - 身份认证
- **bcryptjs** - 密码加密
- **OpenTelemetry** - 分布式追踪
- **Helmet** - 安全中间件
- **Express Rate Limit** - 请求限流
- **Mocha & Chai** - 测试框架

### 架构图

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   前端 (React)   │────│  后端 (Express) │────│  数据库 (SQLite) │
│                 │    │                 │    │                 │
│ • 用户界面       │    │ • RESTful API   │    │ • 用户数据       │
│ • 状态管理       │    │ • JWT认证       │    │ • 心情记录       │
│ • 路由管理       │    │ • 数据验证       │    │ • 索引优化       │
│ • 数据可视化     │    │ • 错误处理       │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## ✨ 功能特性

### 用户功能
- 🔐 **用户认证** - 注册、登录、JWT令牌管理
- 📝 **心情记录** - 记录8种不同情绪状态
- 📅 **历史查看** - 按日期浏览历史记录
- 📊 **数据分析** - 情绪趋势图表和统计
- 🏷️ **标签管理** - 为记录添加自定义标签
- 👤 **个人资料** - 用户信息管理
- ⚙️ **设置** - 个性化配置
- 🌍 **多语言** - 中英文界面切换

### 技术特性
- 📱 **响应式设计** - 适配各种设备
- 🔒 **安全防护** - Helmet安全头、请求限流
- 📈 **性能监控** - OpenTelemetry分布式追踪
- 🧪 **测试覆盖** - 单元测试和E2E测试
- 🐳 **容器化** - Docker支持
- 🔄 **热重载** - 开发环境实时更新

## 📁 项目结构

```
play-trae-app/
├── frontend/                 # 前端应用
│   ├── src/
│   │   ├── components/       # React组件
│   │   ├── pages/           # 页面组件
│   │   ├── store/           # Zustand状态管理
│   │   ├── services/        # API服务
│   │   ├── hooks/           # 自定义Hooks
│   │   ├── i18n/            # 国际化配置
│   │   └── types/           # TypeScript类型定义
│   ├── public/              # 静态资源
│   ├── tests/               # E2E测试
│   └── package.json
├── backend/                  # 后端API
│   ├── src/
│   │   ├── routes/          # API路由
│   │   ├── models/          # 数据模型
│   │   ├── middleware/      # 中间件
│   │   ├── database/        # 数据库配置
│   │   ├── config/          # 配置文件
│   │   └── scripts/         # 工具脚本
│   ├── data/                # 数据库文件
│   ├── tests/               # 测试文件
│   └── package.json
├── docker-compose.yml        # Docker编排文件
└── README.md                # 项目文档
```

## 🚀 快速开始

### 环境要求
- Node.js >= 18.0.0
- npm >= 8.0.0
- Docker (可选，用于容器化部署)

### 本地开发

1. **克隆项目**
```bash
git clone <repository-url>
cd play-trae-app
```

2. **安装后端依赖**
```bash
cd backend
npm install
```

3. **配置环境变量**
```bash
# 在backend目录下创建.env文件
cp .env.example .env
# 编辑.env文件，配置必要的环境变量
```

4. **初始化数据库**
```bash
npm run init-db
```

5. **启动后端服务**
```bash
npm run dev
# 服务将在 http://localhost:3000 启动
```

6. **安装前端依赖**
```bash
cd ../frontend
npm install
```

7. **启动前端应用**
```bash
npm run dev
# 应用将在 http://localhost:5173 启动
```

### Docker部署

使用Docker Compose一键启动整个应用栈：

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

服务访问地址：
- 前端应用: http://localhost:3000
- 后端API: http://localhost:3001
- Grafana监控: http://localhost:3002 (admin/admin)

## 📚 API文档

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/profile` - 获取用户信息
- `PUT /api/auth/profile` - 更新用户信息

### 日记接口
- `GET /api/entries` - 获取日记列表
- `POST /api/entries` - 创建日记记录
- `GET /api/entries/:id` - 获取单条记录
- `PUT /api/entries/:id` - 更新记录
- `DELETE /api/entries/:id` - 删除记录
- `GET /api/entries/analytics` - 获取分析数据

### 健康检查
- `GET /api/health` - 服务健康状态

详细的API文档请参考 `backend/swagger.yaml` 文件。

## 🧪 测试

### 后端测试
```bash
cd backend
# 运行所有测试
npm test
# 运行E2E测试
npm run test:e2e
```

### 前端测试
```bash
cd frontend
# 运行E2E测试
npm test
# 运行测试UI
npm run test:ui
# 调试模式
npm run test:debug
```

## 📊 监控和追踪

应用集成了OpenTelemetry分布式追踪，可以通过Grafana查看：

1. 启动追踪服务：
```bash
cd backend
docker-compose -f docker-compose.tempo.yml up -d
```

2. 访问Grafana: http://localhost:3002
3. 配置Tempo数据源查看追踪数据

## 🔧 配置说明

### 后端环境变量
```env
# 服务配置
PORT=3000
NODE_ENV=development

# 数据库
DB_PATH=./data/mood_diary.db

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:5173

# 限流
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# 追踪
TRACING_ENABLED=false
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
```

### 前端配置
前端配置通过 `public/config.json` 文件管理：
```json
{
  "apiBaseUrl": "http://localhost:3000/api",
  "appName": "心情日记",
  "version": "1.0.0"
}
```

## 🤝 贡献指南

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 📞 联系方式

如有问题或建议，请通过以下方式联系：
- 提交 Issue
- 发送邮件至: [your-email@example.com]

---

**享受记录心情的美好时光！** 🌈