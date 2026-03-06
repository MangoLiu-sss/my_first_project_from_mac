const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 用户创建验证规则
const createUserValidation = [
  body('username').isLength({ min: 3 }).withMessage('用户名至少3个字符'),
  body('password').isLength({ min: 6 }).withMessage('密码至少6个字符'),
  body('real_name').notEmpty().withMessage('真实姓名不能为空'),
  body('role').optional().isIn(['管理员', '普通用户']).withMessage('角色无效'),
  body('phone').optional().isMobilePhone('zh-CN').withMessage('手机号格式不正确'),
  body('email').optional().isEmail().withMessage('邮箱格式不正确')
];

// 用户更新验证规则
const updateUserValidation = [
  body('real_name').notEmpty().withMessage('真实姓名不能为空'),
  body('role').optional().isIn(['管理员', '普通用户']).withMessage('角色无效'),
  body('phone').optional().isMobilePhone('zh-CN').withMessage('手机号格式不正确'),
  body('email').optional().isEmail().withMessage('邮箱格式不正确')
];

// 修改密码验证规则
const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('当前密码不能为空'),
  body('newPassword').isLength({ min: 6 }).withMessage('新密码至少6个字符')
];

// 管理员修改密码验证规则
const adminChangePasswordValidation = [
  body('password').isLength({ min: 6 }).withMessage('密码至少6个字符')
];

// 获取所有用户（需要管理员权限）
router.get('/', requireAdmin, userController.getAllUsers);

// 根据ID获取用户
router.get('/:id', userController.getUserById);

// 创建用户（需要管理员权限）
router.post('/', requireAdmin, createUserValidation, userController.createUser);

// 更新用户信息（需要管理员权限）
router.put('/:id', requireAdmin, updateUserValidation, userController.updateUser);

// 修改密码 - 支持用户自己修改和管理员修改
router.put('/:id/password', (req, res, next) => {
  // 如果是管理员修改其他用户密码
  if (req.user.role === '管理员' && parseInt(req.params.id) !== req.user.id) {
    // 使用管理员验证规则
    return adminChangePasswordValidation(req, res, (err) => {
      if (err) return next(err);
      userController.adminChangePassword(req, res, next);
    });
  }
  
  // 用户修改自己的密码
  changePasswordValidation(req, res, (err) => {
    if (err) return next(err);
    userController.changePassword(req, res, next);
  });
});

// 删除用户（需要管理员权限）
router.delete('/:id', requireAdmin, userController.deleteUser);

module.exports = router;