// 首先加载环境变量
require('dotenv').config();

// 然后初始化追踪（必须在其他模块之前）
if (process.env.TRACING_ENABLED === 'true') {
  console.log('🔍 启用分布式追踪功能');
  console.log(`📡 OTLP端点: ${process.env.OTEL_EXPORTER_OTLP_ENDPOINT}`);
  require('./tracing');
} else {
  console.log('⚠️  分布式追踪功能已禁用');
}

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initDatabase } = require('./database/database');
const authRoutes = require('./routes/auth');
const entryRoutes = require('./routes/entries');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// 安全中间件
app.use(helmet());

// CORS配置
const corsOptions = {
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// 速率限制（测试环境下禁用）
if (process.env.NODE_ENV !== 'test') {
  const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15分钟
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // 限制每个IP 100个请求
    message: {
      success: false,
      error: '请求过于频繁，请稍后再试',
      code: 'RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false
  });
  app.use('/api/', limiter);
}

// 解析JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 健康检查端点
app.get('/api/health', (req, res) => {
  const healthData = {
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    tracing: {
      enabled: process.env.TRACING_ENABLED === 'true',
      endpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'not configured'
    }
  };
  
  // 添加trace信息到响应头，便于调试
  if (process.env.TRACING_ENABLED === 'true') {
    const trace = require('@opentelemetry/api').trace;
    const span = trace.getActiveSpan();
    if (span) {
      const spanContext = span.spanContext();
      res.set('X-Trace-Id', spanContext.traceId);
      res.set('X-Span-Id', spanContext.spanId);
      healthData.trace = {
        traceId: spanContext.traceId,
        spanId: spanContext.spanId
      };
    }
  }
  
  res.json(healthData);
});

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/entries', entryRoutes);

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: '接口不存在',
    message: `路径 ${req.originalUrl} 未找到`,
    code: 'NOT_FOUND'
  });
});

// 错误处理中间件
app.use(errorHandler);

// 初始化数据库并启动服务器
async function startServer() {
  try {
    await initDatabase();
    console.log('✅ 数据库初始化成功');
    
    app.listen(PORT, () => {
      console.log(`🚀 服务器运行在端口 ${PORT}`);
      console.log(`📖 API文档: http://localhost:${PORT}/api/health`);
      console.log(`🌍 环境: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('🔄 收到SIGTERM信号，正在关闭服务器...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🔄 收到SIGINT信号，正在关闭服务器...');
  process.exit(0);
});

startServer();

module.exports = app;