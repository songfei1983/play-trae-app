const express = require('express');
const User = require('../models/User');
const { generateToken } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../middleware/validation');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { createSpan, addSpanEvent, setSpanAttributes, recordException, traceAuthOperation } = require('../middleware/tracing');

const router = express.Router();

// 用户注册
router.post('/register', createSpan('auth.register'), validateRegister, asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;
  
  // 开始追踪注册操作
  const authTrace = traceAuthOperation('register', { email, username });
  
  try {
    // 添加请求信息到span
    if (req.span) {
      req.span.setAttributes({
        'auth.register.username': username,
        'auth.register.email': email,
        'auth.register.password_length': password.length
      });
    }
    
    authTrace.setAttributes({
      'auth.register.username_length': username.length,
      'auth.register.email_domain': email.split('@')[1] || 'unknown'
    });

    // 创建用户
    const user = await User.create({ username, email, password });
    
    // 生成JWT令牌
    const token = generateToken(user.id);
    
    // 记录成功事件
    authTrace.setAttributes({
      'auth.register.user_id': user.id,
      'auth.register.token_generated': true
    });
    
    if (req.span) {
      req.span.addEvent('user.created', {
        'user.id': user.id,
        'user.username': user.username
      });
    }

    authTrace.end(true);

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        user: user.toJSON(),
        token
      }
    });
  } catch (error) {
    // 记录错误信息
    authTrace.setAttributes({
      'auth.register.error_type': error.name,
      'auth.register.error_code': error.code || 'unknown'
    });
    
    if (req.span) {
      req.span.addEvent('registration.failed', {
        'error.message': error.message,
        'error.type': error.name
      });
    }
    
    authTrace.end(false, error);
    
    if (error.message === '邮箱已被注册') {
      throw new AppError('邮箱已被注册', 409, 'EMAIL_EXISTS');
    }
    throw error;
  }
}));

// 用户登录
router.post('/login', createSpan('auth.login'), validateLogin, asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  
  // 开始追踪登录操作
  const authTrace = traceAuthOperation('login', { email });
  
  try {
    // 添加请求信息到span
    if (req.span) {
      req.span.setAttributes({
        'auth.login.email': email,
        'auth.login.password_length': password.length,
        'auth.login.email_domain': email.split('@')[1] || 'unknown'
      });
    }
    
    authTrace.setAttributes({
      'auth.login.email_domain': email.split('@')[1] || 'unknown',
      'auth.login.attempt_time': new Date().toISOString()
    });

    // 查找用户
    const user = await User.findByEmail(email);
    if (!user) {
      authTrace.setAttributes({
        'auth.login.user_found': false,
        'auth.login.failure_reason': 'user_not_found'
      });
      
      if (req.span) {
        req.span.addEvent('login.user_not_found', {
          'email': email
        });
      }
      
      authTrace.end(false, new Error('User not found'));
      throw new AppError('邮箱或密码错误', 401, 'INVALID_CREDENTIALS');
    }
    
    authTrace.setAttributes({
      'auth.login.user_found': true,
      'auth.login.user_id': user.id
    });

    // 验证密码
    const isValidPassword = await user.validatePassword(password);
    if (!isValidPassword) {
      authTrace.setAttributes({
        'auth.login.password_valid': false,
        'auth.login.failure_reason': 'invalid_password'
      });
      
      if (req.span) {
        req.span.addEvent('login.invalid_password', {
          'user.id': user.id
        });
      }
      
      authTrace.end(false, new Error('Invalid password'));
      throw new AppError('邮箱或密码错误', 401, 'INVALID_CREDENTIALS');
    }
    
    // 生成JWT令牌
    const token = generateToken(user.id);
    
    // 记录成功登录
    authTrace.setAttributes({
      'auth.login.password_valid': true,
      'auth.login.token_generated': true,
      'auth.login.user_id': user.id
    });
    
    if (req.span) {
      req.span.addEvent('login.success', {
        'user.id': user.id,
        'user.username': user.username
      });
    }
    
    authTrace.end(true);

    res.json({
      success: true,
      message: '登录成功',
      data: {
        user: user.toJSON(),
        token
      }
    });
  } catch (error) {
    // 如果还没有结束追踪，记录错误
    if (authTrace.span && !authTrace.span.ended) {
      authTrace.setAttributes({
        'auth.login.error_type': error.name,
        'auth.login.error_message': error.message
      });
      authTrace.end(false, error);
    }
    throw error;
  }
}));

// 获取当前用户信息（需要认证）
router.get('/me', createSpan('auth.me'), require('../middleware/auth').authenticateToken, asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user.toJSON()
    }
  });
}));

// 更新用户信息（需要认证）
router.put('/me', 
  createSpan('auth.update_profile'),
  require('../middleware/auth').authenticateToken,
  [
    require('express-validator').body('username')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('用户名长度必须在2-50个字符之间')
      .matches(/^[\u4e00-\u9fa5a-zA-Z0-9_-]+$/)
      .withMessage('用户名只能包含中文、英文、数字、下划线和连字符'),
    
    require('express-validator').body('email')
      .optional()
      .trim()
      .isEmail()
      .withMessage('请提供有效的邮箱地址')
      .normalizeEmail(),

    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(async (req, res) => {
    const { username, email } = req.body;
    
    try {
      const updatedUser = await req.user.update({ username, email });
      
      res.json({
        success: true,
        message: '用户信息更新成功',
        data: {
          user: updatedUser.toJSON()
        }
      });
    } catch (error) {
      if (error.message === '邮箱已被注册') {
        throw new AppError('邮箱已被注册', 409, 'EMAIL_EXISTS');
      }
      throw error;
    }
  })
);

// 刷新令牌（需要认证）
router.post('/refresh', createSpan('auth.refresh'), require('../middleware/auth').authenticateToken, asyncHandler(async (req, res) => {
  // 生成新的JWT令牌
  const token = generateToken(req.user.id);

  res.json({
    success: true,
    message: '令牌刷新成功',
    data: {
      token
    }
  });
}));

// 注销（客户端处理，服务端记录日志）
router.post('/logout', createSpan('auth.logout'), require('../middleware/auth').authenticateToken, asyncHandler(async (req, res) => {
  // 在实际应用中，可以在这里添加令牌黑名单逻辑
  console.log(`用户 ${req.user.email} 于 ${new Date().toISOString()} 注销`);
  
  res.json({
    success: true,
    message: '注销成功'
  });
}));

// 验证令牌有效性
router.get('/verify', createSpan('auth.verify'), require('../middleware/auth').authenticateToken, asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: '令牌有效',
    data: {
      user: req.user.toJSON()
    }
  });
}));

module.exports = router;