const jwt = require('jsonwebtoken');
const User = require('../models/User');

// JWT认证中间件
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: '访问令牌缺失',
        message: '请提供有效的访问令牌',
        code: 'TOKEN_MISSING'
      });
    }

    // 验证token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 查找用户
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: '用户不存在',
        message: '令牌对应的用户不存在',
        code: 'USER_NOT_FOUND'
      });
    }

    // 将用户信息添加到请求对象
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: '无效的访问令牌',
        message: '提供的令牌无效',
        code: 'INVALID_TOKEN'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: '访问令牌已过期',
        message: '请重新登录获取新的令牌',
        code: 'TOKEN_EXPIRED'
      });
    }

    console.error('认证中间件错误:', error);
    return res.status(500).json({
      success: false,
      error: '服务器内部错误',
      message: '认证过程中发生错误',
      code: 'INTERNAL_ERROR'
    });
  }
};

// 生成JWT令牌
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { 
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      issuer: 'mood-diary-api',
      audience: 'mood-diary-app'
    }
  );
};

// 验证令牌（不抛出错误，返回结果）
const verifyToken = (token) => {
  try {
    return {
      valid: true,
      decoded: jwt.verify(token, process.env.JWT_SECRET)
    };
  } catch (error) {
    return {
      valid: false,
      error: error.message
    };
  }
};

// 可选的认证中间件（不强制要求认证）
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      if (user) {
        req.user = user;
      }
    }
    
    next();
  } catch (error) {
    // 可选认证失败时不返回错误，继续执行
    next();
  }
};

module.exports = {
  authenticateToken,
  generateToken,
  verifyToken,
  optionalAuth
};