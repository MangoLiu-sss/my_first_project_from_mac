const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 获取仪表盘数据
router.get('/', dashboardController.getDashboardData);

// 获取简化版仪表盘数据（适用于普通用户）
router.get('/simple', dashboardController.getSimpleDashboardData);

module.exports = router;