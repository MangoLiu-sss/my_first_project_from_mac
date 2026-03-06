const express = require('express');
const { body } = require('express-validator');
const productController = require('../controllers/productController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 商品创建验证规则
const createProductValidation = [
  body('code').notEmpty().withMessage('商品编码不能为空'),
  body('name').notEmpty().withMessage('商品名称不能为空'),
  body('category_id').isInt({ min: 1 }).withMessage('请选择商品分类'),
  body('purchase_price').isFloat({ min: 0 }).withMessage('进货价必须大于等于0'),
  body('selling_price').isFloat({ min: 0 }).withMessage('销售价必须大于等于0'),
  body('stock_quantity').optional().isInt({ min: 0 }).withMessage('库存数量必须大于等于0'),
  body('stock_alert_threshold').optional().isInt({ min: 0 }).withMessage('库存预警阈值必须大于等于0'),
  body('unit').optional().notEmpty().withMessage('单位不能为空'),
  body('status').optional().isIn(['启用', '禁用']).withMessage('状态无效')
];

// 商品更新验证规则
const updateProductValidation = [
  body('code').notEmpty().withMessage('商品编码不能为空'),
  body('name').notEmpty().withMessage('商品名称不能为空'),
  body('category_id').isInt({ min: 1 }).withMessage('请选择商品分类'),
  body('purchase_price').isFloat({ min: 0 }).withMessage('进货价必须大于等于0'),
  body('selling_price').isFloat({ min: 0 }).withMessage('销售价必须大于等于0'),
  body('stock_alert_threshold').optional().isInt({ min: 0 }).withMessage('库存预警阈值必须大于等于0'),
  body('unit').optional().notEmpty().withMessage('单位不能为空'),
  body('status').optional().isIn(['启用', '禁用']).withMessage('状态无效')
];

// 获取所有商品
router.get('/', productController.getAllProducts);

// 根据ID获取商品
router.get('/:id', productController.getProductById);

// 获取库存预警商品
router.get('/alerts/low-stock', productController.getLowStockProducts);

// 创建商品（需要管理员权限）
router.post('/', requireAdmin, createProductValidation, productController.createProduct);

// 更新商品信息（需要管理员权限）
router.put('/:id', requireAdmin, updateProductValidation, productController.updateProduct);

// 删除商品（需要管理员权限）
router.delete('/:id', requireAdmin, productController.deleteProduct);

module.exports = router;