const { body, param, query, validationResult } = require('express-validator');
const { AppError } = require('./errorHandler');

// 处理验证结果
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.path,
      message: error.msg,
      value: error.value
    }));
    
    throw new AppError(
      '请求参数验证失败',
      400,
      'VALIDATION_ERROR',
      errorMessages
    );
  }
  next();
};

// 用户注册验证
const validateRegister = [
  body('username')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('用户名长度必须在2-50个字符之间')
    .matches(/^[\u4e00-\u9fa5a-zA-Z0-9_-]+$/)
    .withMessage('用户名只能包含中文、英文、数字、下划线和连字符'),
  
  body('email')
    .trim()
    .isEmail()
    .withMessage('请提供有效的邮箱地址')
    .normalizeEmail(),
  
  body('password')
    .isLength({ min: 6, max: 128 })
    .withMessage('密码长度必须在6-128个字符之间')
    .matches(/^(?=.*[a-zA-Z])(?=.*\d)/)
    .withMessage('密码必须包含至少一个字母和一个数字'),
  
  handleValidationErrors
];

// 用户登录验证
const validateLogin = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('请提供有效的邮箱地址')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('密码不能为空'),
  
  handleValidationErrors
];

// 创建心情记录验证
const validateCreateEntry = [
  body('emotion')
    .isIn(['happy', 'sad', 'angry', 'anxious', 'calm', 'excited', 'grateful', 'lonely'])
    .withMessage('情绪类型无效'),
  
  body('content')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('内容长度必须在1-1000个字符之间'),
  
  body('date')
    .isISO8601({ strict: true })
    .withMessage('日期格式无效，请使用YYYY-MM-DD格式')
    .custom((value) => {
      const date = new Date(value);
      const today = new Date();
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(today.getFullYear() - 1);
      
      if (date > today) {
        throw new Error('日期不能是未来时间');
      }
      if (date < oneYearAgo) {
        throw new Error('日期不能超过一年前');
      }
      return true;
    }),
  
  body('tags')
    .optional()
    .isArray()
    .withMessage('标签必须是数组格式')
    .custom((tags) => {
      if (tags.length > 10) {
        throw new Error('标签数量不能超过10个');
      }
      for (const tag of tags) {
        if (typeof tag !== 'string' || tag.trim().length === 0) {
          throw new Error('标签必须是非空字符串');
        }
        if (tag.length > 20) {
          throw new Error('单个标签长度不能超过20个字符');
        }
      }
      return true;
    }),
  
  handleValidationErrors
];

// 更新心情记录验证
const validateUpdateEntry = [
  param('id')
    .isUUID()
    .withMessage('记录ID格式无效'),
  
  body('emotion')
    .optional()
    .isIn(['happy', 'sad', 'angry', 'anxious', 'calm', 'excited', 'grateful', 'lonely'])
    .withMessage('情绪类型无效'),
  
  body('content')
    .optional()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('内容长度必须在1-1000个字符之间'),
  
  body('tags')
    .optional()
    .isArray()
    .withMessage('标签必须是数组格式')
    .custom((tags) => {
      if (tags.length > 10) {
        throw new Error('标签数量不能超过10个');
      }
      for (const tag of tags) {
        if (typeof tag !== 'string' || tag.trim().length === 0) {
          throw new Error('标签必须是非空字符串');
        }
        if (tag.length > 20) {
          throw new Error('单个标签长度不能超过20个字符');
        }
      }
      return true;
    }),
  
  handleValidationErrors
];

// 删除记录验证
const validateDeleteEntry = [
  param('id')
    .isUUID()
    .withMessage('记录ID格式无效'),
  
  handleValidationErrors
];

// 查询记录验证
const validateGetEntries = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('页码必须是大于0的整数'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('每页数量必须是1-100之间的整数'),
  
  query('startDate')
    .optional()
    .isISO8601({ strict: true })
    .withMessage('开始日期格式无效，请使用YYYY-MM-DD格式'),
  
  query('endDate')
    .optional()
    .isISO8601({ strict: true })
    .withMessage('结束日期格式无效，请使用YYYY-MM-DD格式')
    .custom((endDate, { req }) => {
      if (req.query.startDate && endDate < req.query.startDate) {
        throw new Error('结束日期不能早于开始日期');
      }
      return true;
    }),
  
  query('emotion')
    .optional()
    .isIn(['happy', 'sad', 'angry', 'anxious', 'calm', 'excited', 'grateful', 'lonely'])
    .withMessage('情绪类型无效'),
  
  handleValidationErrors
];

// UUID参数验证
const validateUUIDParam = (paramName = 'id') => [
  param(paramName)
    .isUUID()
    .withMessage(`${paramName}格式无效`),
  
  handleValidationErrors
];

module.exports = {
  validateRegister,
  validateLogin,
  validateCreateEntry,
  validateUpdateEntry,
  validateDeleteEntry,
  validateGetEntries,
  validateUUIDParam,
  handleValidationErrors
};