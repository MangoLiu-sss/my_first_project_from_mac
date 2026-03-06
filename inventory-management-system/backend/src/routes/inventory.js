const express = require('express');
const { body } = require('express-validator');
const inventoryController = require('../controllers/inventoryController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 采购入库验证规则
const purchaseInValidation = [
  body('supplier_name').notEmpty().withMessage('供应商名称不能为空'),
  body('items').isArray({ min: 1 }).withMessage('商品列表不能为空'),
  body('items.*.product_id').isInt({ min: 1 }).withMessage('商品ID无效'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('商品数量必须大于0'),
  body('items.*.unit_price').isFloat({ min: 0 }).withMessage('商品单价必须大于等于0')
];

// 销售出库验证规则
const salesOutValidation = [
  body('items').isArray({ min: 1 }).withMessage('商品列表不能为空'),
  body('items.*.product_id').isInt({ min: 1 }).withMessage('商品ID无效'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('商品数量必须大于0'),
  body('items.*.unit_price').isFloat({ min: 0 }).withMessage('商品单价必须大于等于0')
];

// 获取库存变动记录
router.get('/logs', inventoryController.getInventoryLogs);

// 采购入库（需要管理员权限）
router.post('/purchase-in', requireAdmin, purchaseInValidation, inventoryController.purchaseIn);

// 销售出库（需要管理员权限）
router.post('/sales-out', requireAdmin, salesOutValidation, inventoryController.salesOut);

// 获取采购记录
router.get('/purchase-records', requireAdmin, inventoryController.getPurchaseRecords);

// 获取采购记录详情
router.get('/purchase-records/:id/details', requireAdmin, inventoryController.getPurchaseRecordDetails);

// 获取销售记录
router.get('/sales-records', requireAdmin, inventoryController.getSalesRecords);

// 获取销售记录详情
router.get('/sales-records/:id/details', requireAdmin, inventoryController.getSalesRecordDetails);

module.exports = router;