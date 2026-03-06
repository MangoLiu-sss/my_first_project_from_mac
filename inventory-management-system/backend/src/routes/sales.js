const express = require('express');
const { body } = require('express-validator');
const salesController = require('../controllers/salesController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 销售订单创建验证规则
const createSalesOrderValidation = [
  body('customer_name').notEmpty().withMessage('客户姓名不能为空'),
  body('items').isArray({ min: 1 }).withMessage('商品列表不能为空'),
  body('items.*.product_id').isInt({ min: 1 }).withMessage('商品ID无效'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('商品数量必须大于0'),
  body('items.*.unit_price').isFloat({ min: 0 }).withMessage('商品单价必须大于等于0')
];

// 销售订单状态更新验证规则
const updateStatusValidation = [
  body('status').notEmpty().withMessage('状态不能为空')
];

// 获取所有销售订单
router.get('/', salesController.getAllSalesOrders);

// 根据ID获取销售订单
router.get('/:id', salesController.getSalesOrderById);

// 创建销售订单
router.post('/', createSalesOrderValidation, salesController.createSalesOrder);

// 更新销售订单状态（需要管理员权限）
router.put('/:id/status', requireAdmin, updateStatusValidation, salesController.updateSalesOrderStatus);

// 取消销售订单（需要管理员权限）
router.put('/:id/cancel', requireAdmin, salesController.cancelSalesOrder);

// 获取销售统计数据
router.get('/statistics/data', salesController.getSalesStatistics);

module.exports = router;