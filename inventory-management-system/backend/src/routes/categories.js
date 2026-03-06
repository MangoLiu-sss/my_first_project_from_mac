const express = require('express');
const { body } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 分类创建验证规则
const createCategoryValidation = [
  body('name').notEmpty().withMessage('分类名称不能为空')
];

// 分类更新验证规则
const updateCategoryValidation = [
  body('name').notEmpty().withMessage('分类名称不能为空')
];

// 获取所有分类
router.get('/', categoryController.getAllCategories);

// 根据ID获取分类
router.get('/:id', categoryController.getCategoryById);

// 创建分类（需要管理员权限）
router.post('/', requireAdmin, createCategoryValidation, categoryController.createCategory);

// 更新分类信息（需要管理员权限）
router.put('/:id', requireAdmin, updateCategoryValidation, categoryController.updateCategory);

// 删除分类（需要管理员权限）
router.delete('/:id', requireAdmin, categoryController.deleteCategory);

module.exports = router;