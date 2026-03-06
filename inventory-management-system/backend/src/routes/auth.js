const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 用户登录验证规则
const loginValidation = [
  body('username').notEmpty().withMessage('用户名不能为空'),
  body('password').notEmpty().withMessage('密码不能为空')
];

// 登录
router.post('/login', loginValidation, authController.login);

// 获取当前用户信息（需要认证）
router.get('/user', authenticateToken, authController.getCurrentUser);

// 验证令牌有效性
router.get('/verify', authenticateToken, authController.verifyToken);

module.exports = router;