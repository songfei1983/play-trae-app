// 全局错误处理中间件
const errorHandler = (err, req, res, next) => {
  console.error('错误详情:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });

  // 默认错误响应
  let status = 500;
  let error = '服务器内部错误';
  let message = '请稍后重试';
  let code = 'INTERNAL_ERROR';

  // 数据库错误
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    status = 409;
    error = '数据冲突';
    message = '该记录已存在';
    code = 'DUPLICATE_ENTRY';
  } else if (err.code && err.code.startsWith('SQLITE')) {
    status = 500;
    error = '数据库错误';
    message = '数据操作失败';
    code = 'DATABASE_ERROR';
  }

  // 验证错误
  if (err.name === 'ValidationError') {
    status = 400;
    error = '请求参数错误';
    message = err.message;
    code = 'VALIDATION_ERROR';
  }

  // JWT错误
  if (err.name === 'JsonWebTokenError') {
    status = 401;
    error = '无效的访问令牌';
    message = '请重新登录';
    code = 'INVALID_TOKEN';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    error = '访问令牌已过期';
    message = '请重新登录';
    code = 'TOKEN_EXPIRED';
  }

  // 自定义错误
  if (err.status) {
    status = err.status;
    error = err.message;
    message = err.details || err.message;
    code = err.code || 'CUSTOM_ERROR';
  }

  // 语法错误
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    status = 400;
    error = 'JSON格式错误';
    message = '请检查请求体格式';
    code = 'INVALID_JSON';
  }

  // 构建错误响应
  const errorResponse = {
    success: false,
    error,
    message,
    code
  };

  // 开发环境下包含更多错误信息
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
    errorResponse.details = {
      originalError: err.message,
      url: req.url,
      method: req.method,
      timestamp: new Date().toISOString()
    };
  }

  res.status(status).json(errorResponse);
};

// 404错误处理
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: '接口不存在',
    message: `路径 ${req.originalUrl} 未找到`,
    code: 'NOT_FOUND'
  });
};

// 异步错误包装器
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 创建自定义错误
class AppError extends Error {
  constructor(message, status = 500, code = 'CUSTOM_ERROR', details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.name = 'AppError';
  }
}

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  AppError
};