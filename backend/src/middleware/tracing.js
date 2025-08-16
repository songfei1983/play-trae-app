// 检查是否启用追踪
const tracingEnabled = process.env.TRACING_ENABLED === 'true';

let trace, context, SpanStatusCode, tracer;

if (tracingEnabled) {
  const otelApi = require('@opentelemetry/api');
  trace = otelApi.trace;
  context = otelApi.context;
  SpanStatusCode = otelApi.SpanStatusCode;
  tracer = trace.getTracer('mood-diary-api');
}

/**
 * 创建自定义span的中间件
 * @param {string} operationName - 操作名称
 * @param {object} options - 配置选项
 */
function createSpan(operationName, options = {}) {
  if (!tracingEnabled) {
    // 如果追踪未启用，返回一个空的中间件函数
    return (req, res, next) => next();
  }

  return (req, res, next) => {
    const span = tracer.startSpan(operationName, {
      kind: options.kind || 1, // SpanKind.SERVER
      attributes: {
        'http.method': req.method,
        'http.url': req.url,
        'http.route': req.route?.path || req.path,
        'http.user_agent': req.get('User-Agent') || 'unknown',
        'http.remote_addr': req.ip || req.connection?.remoteAddress || 'unknown',
        'user.id': req.user?.id || 'anonymous',
        'user.email': req.user?.email || 'unknown',
        'service.name': process.env.SERVICE_NAME || 'play-trae-api',
        'service.version': process.env.npm_package_version || '1.0.0',
        'operation.name': operationName,
        ...options.attributes
      }
    });

    // 将span添加到请求对象中，方便后续使用
    req.span = span;
    
    // 记录请求开始事件
    span.addEvent('request.start', {
      'request.body.size': req.get('content-length') || 0,
      'request.query.params': Object.keys(req.query).length,
      'request.path.params': Object.keys(req.params).length
    });

    // 在响应结束时完成span
    res.on('finish', () => {
      span.setAttributes({
        'http.status_code': res.statusCode,
        'http.response.size': res.get('content-length') || 0,
        'response.success': res.statusCode < 400
      });
      
      // 记录响应完成事件
      span.addEvent('response.finish', {
        'response.status_code': res.statusCode,
        'response.content_type': res.get('content-type') || 'unknown'
      });

      // 根据状态码设置span状态
      if (res.statusCode >= 400) {
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: `HTTP ${res.statusCode}`
        });
      } else {
        span.setStatus({ code: SpanStatusCode.OK });
      }

      span.end();
    });

    // 处理错误
    res.on('error', (error) => {
      span.recordException(error);
      span.addEvent('error.occurred', {
        'error.name': error.name,
        'error.message': error.message,
        'error.stack': error.stack
      });
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: error.message
      });
      span.end();
    });

    next();
  };
}

/**
 * 数据库操作追踪
 * @param {string} operation - 操作类型 (SELECT, INSERT, UPDATE, DELETE)
 * @param {string} table - 表名
 */
function traceDbOperation(operation, table) {
  if (!tracingEnabled) {
    // 如果追踪未启用，返回一个空的追踪对象
    return {
      span: null,
      end: () => {},
      setAttributes: () => {}
    };
  }

  const span = tracer.startSpan(`db.${operation.toLowerCase()}`, {
    kind: 3, // SpanKind.CLIENT
    attributes: {
      'db.system': 'sqlite',
      'db.operation': operation,
      'db.sql.table': table
    }
  });

  return {
    span,
    end: (error = null) => {
      if (error) {
        span.recordException(error);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error.message
        });
      } else {
        span.setStatus({ code: SpanStatusCode.OK });
      }
      span.end();
    },
    setAttributes: (attributes) => {
      span.setAttributes(attributes);
    }
  };
}

/**
 * 添加自定义事件到当前span
 * @param {string} name - 事件名称
 * @param {object} attributes - 事件属性
 */
function addSpanEvent(name, attributes = {}) {
  if (!tracingEnabled) {
    return;
  }
  
  const span = trace.getActiveSpan();
  if (span) {
    span.addEvent(name, {
      timestamp: Date.now(),
      ...attributes
    });
  }
}

/**
 * 设置span属性
 * @param {object} attributes - 属性对象
 */
function setSpanAttributes(attributes) {
  if (!tracingEnabled) {
    return;
  }
  
  const span = trace.getActiveSpan();
  if (span) {
    span.setAttributes(attributes);
  }
}

/**
 * 记录异常到当前span
 * @param {Error} error - 错误对象
 */
function recordException(error) {
  if (!tracingEnabled) {
    return;
  }
  
  const span = trace.getActiveSpan();
  if (span) {
    span.recordException(error);
    span.setStatus({
      code: SpanStatusCode.ERROR,
      message: error.message
    });
  }
}

/**
 * 追踪用户认证操作
 * @param {string} operation - 认证操作类型 (login, register, refresh, etc.)
 * @param {object} userInfo - 用户信息
 */
function traceAuthOperation(operation, userInfo = {}) {
  if (!tracingEnabled) {
    return { span: null, end: () => {}, setAttributes: () => {} };
  }

  const span = tracer.startSpan(`auth.${operation}`, {
    kind: 2, // SpanKind.INTERNAL
    attributes: {
      'auth.operation': operation,
      'auth.user.id': userInfo.id || 'unknown',
      'auth.user.email': userInfo.email || 'unknown',
      'auth.method': 'jwt'
    }
  });

  return {
    span,
    end: (success = true, error = null) => {
      if (error) {
        span.recordException(error);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error.message
        });
      } else {
        span.setStatus({ code: SpanStatusCode.OK });
      }
      span.setAttributes({ 'auth.success': success });
      span.end();
    },
    setAttributes: (attributes) => span.setAttributes(attributes)
  };
}

/**
 * 追踪日记条目操作
 * @param {string} operation - 操作类型 (create, read, update, delete, search)
 * @param {object} entryInfo - 日记条目信息
 */
function traceEntryOperation(operation, entryInfo = {}) {
  if (!tracingEnabled) {
    return { span: null, end: () => {}, setAttributes: () => {} };
  }

  const span = tracer.startSpan(`entry.${operation}`, {
    kind: 2, // SpanKind.INTERNAL
    attributes: {
      'entry.operation': operation,
      'entry.id': entryInfo.id || 'unknown',
      'entry.user_id': entryInfo.userId || 'unknown',
      'entry.emotion': entryInfo.emotion || 'unknown',
      'entry.has_content': !!entryInfo.content,
      'entry.tags_count': entryInfo.tags?.length || 0
    }
  });

  return {
    span,
    end: (success = true, error = null) => {
      if (error) {
        span.recordException(error);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error.message
        });
      } else {
        span.setStatus({ code: SpanStatusCode.OK });
      }
      span.setAttributes({ 'entry.success': success });
      span.end();
    },
    setAttributes: (attributes) => span.setAttributes(attributes)
  };
}

/**
 * 追踪统计查询操作
 * @param {string} statsType - 统计类型 (emotions, tags, trends)
 * @param {object} queryInfo - 查询信息
 */
function traceStatsOperation(statsType, queryInfo = {}) {
  if (!tracingEnabled) {
    return { span: null, end: () => {}, setAttributes: () => {} };
  }

  const span = tracer.startSpan(`stats.${statsType}`, {
    kind: 2, // SpanKind.INTERNAL
    attributes: {
      'stats.type': statsType,
      'stats.user_id': queryInfo.userId || 'unknown',
      'stats.date_range': queryInfo.dateRange || 'all',
      'stats.filters_count': Object.keys(queryInfo.filters || {}).length
    }
  });

  return {
    span,
    end: (success = true, error = null, resultCount = 0) => {
      if (error) {
        span.recordException(error);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error.message
        });
      } else {
        span.setStatus({ code: SpanStatusCode.OK });
      }
      span.setAttributes({ 
        'stats.success': success,
        'stats.result_count': resultCount
      });
      span.end();
    },
    setAttributes: (attributes) => span.setAttributes(attributes)
  };
}

module.exports = {
  createSpan,
  traceDbOperation,
  traceAuthOperation,
  traceEntryOperation,
  traceStatsOperation,
  addSpanEvent,
  setSpanAttributes,
  recordException,
  tracer: tracer || null
};