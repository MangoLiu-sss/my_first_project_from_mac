const express = require('express');
const { body } = require('express-validator');
const settingsController = require('../controllers/settingsController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 系统设置验证规则
const updateSettingsValidation = [
  // 基本设置验证
  body('basic.systemName').optional().notEmpty().withMessage('系统名称不能为空'),
  body('basic.companyName').optional().notEmpty().withMessage('公司名称不能为空'),
  
  // 库存设置验证
  body('inventory.stockAlertThreshold').optional().isInt({ min: 1 }).withMessage('库存预警阈值必须大于0'),
  
  // 销售设置验证
  body('sales.orderNumberPrefix').optional().notEmpty().withMessage('订单编号前缀不能为空'),
  body('sales.defaultOrderStatus').optional().notEmpty().withMessage('默认订单状态不能为空'),
  body('sales.decimalPrecision').optional().isInt({ min: 0, max: 4 }).withMessage('小数点精度必须在0-4之间')
];

// 获取系统设置
router.get('/', settingsController.getSettings);

// 更新系统设置（需要管理员权限）
router.put('/', requireAdmin, updateSettingsValidation, settingsController.updateSettings);

// 创建数据备份（需要管理员权限）
router.post('/backup', requireAdmin, settingsController.createBackup);

// 获取备份历史（需要管理员权限）
router.get('/backups', requireAdmin, settingsController.getBackupHistory);

// 删除备份（需要管理员权限）
router.delete('/backups/:id', requireAdmin, settingsController.deleteBackup);

module.exports = router;