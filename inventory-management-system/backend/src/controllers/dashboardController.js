const db = require('../database/db');

// 获取仪表盘统计数据
const getDashboardData = (req, res) => {
  // 获取基础统计
  const basicStatsQuery = `
    SELECT 
      (SELECT COUNT(*) FROM products) as total_products,
      (SELECT COUNT(*) FROM products WHERE status = '启用') as active_products,
      (SELECT COUNT(*) FROM products WHERE stock_quantity <= stock_alert_threshold AND status = '启用') as low_stock_products,
      (SELECT COUNT(*) FROM sales_orders WHERE DATE(created_at) = DATE('now') AND status != '已取消') as today_orders,
      (SELECT COALESCE(SUM(total_amount), 0) FROM sales_orders WHERE DATE(created_at) = DATE('now') AND status != '已取消') as today_sales,
      (SELECT COUNT(*) FROM sales_orders WHERE DATE(created_at) = DATE('now', '-7 days') AND status != '已取消') as week_orders,
      (SELECT COALESCE(SUM(total_amount), 0) FROM sales_orders WHERE DATE(created_at) = DATE('now', '-7 days') AND status != '已取消') as week_sales
  `;
  
  // 获取库存预警商品
  const lowStockQuery = `
    SELECT 
      p.id, p.name, p.code, p.stock_quantity, p.stock_alert_threshold,
      c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.stock_quantity <= p.stock_alert_threshold AND p.status = '启用'
    ORDER BY p.stock_quantity ASC
    LIMIT 10
  `;
  
  // 获取最近销售订单
  const recentOrdersQuery = `
    SELECT 
      so.id, so.order_number, so.customer_name, so.total_amount, so.status, so.created_at,
      u.real_name as created_by_name
    FROM sales_orders so
    LEFT JOIN users u ON so.created_by = u.id
    ORDER BY so.created_at DESC
    LIMIT 10
  `;
  
  // 获取最近库存变动
  const recentInventoryLogsQuery = `
    SELECT 
      il.id, il.type, il.quantity, il.created_at,
      p.name as product_name, p.code as product_code,
      u.real_name as created_by_name
    FROM inventory_logs il
    LEFT JOIN products p ON il.product_id = p.id
    LEFT JOIN users u ON il.created_by = u.id
    ORDER BY il.created_at DESC
    LIMIT 10
  `;
  
  // 获取销售趋势（最近7天）
  const salesTrendQuery = `
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as orders,
      COALESCE(SUM(total_amount), 0) as amount
    FROM sales_orders
    WHERE DATE(created_at) >= DATE('now', '-7 days')
    AND status != '已取消'
    GROUP BY DATE(created_at)
    ORDER BY date
  `;
  
  // 获取商品分类分布
  const categoryDistributionQuery = `
    SELECT 
      c.name,
      COUNT(p.id) as product_count
    FROM categories c
    LEFT JOIN products p ON c.id = p.category_id
    GROUP BY c.id, c.name
    ORDER BY product_count DESC
  `;
  
  db.serialize(() => {
    db.get(basicStatsQuery, [], (err, basicStats) => {
      if (err) {
        return res.status(500).json({ error: '获取基础统计数据失败' });
      }
      
      db.all(lowStockQuery, [], (err, lowStockProducts) => {
        if (err) {
          return res.status(500).json({ error: '获取库存预警商品失败' });
        }
        
        db.all(recentOrdersQuery, [], (err, recentOrders) => {
          if (err) {
            return res.status(500).json({ error: '获取最近销售订单失败' });
          }
          
          db.all(recentInventoryLogsQuery, [], (err, recentInventoryLogs) => {
            if (err) {
              return res.status(500).json({ error: '获取最近库存变动失败' });
            }
            
            db.all(salesTrendQuery, [], (err, salesTrend) => {
              if (err) {
                return res.status(500).json({ error: '获取销售趋势失败' });
              }
              
              db.all(categoryDistributionQuery, [], (err, categoryDistribution) => {
                if (err) {
                  return res.status(500).json({ error: '获取商品分类分布失败' });
                }
                
                res.json({
                  basicStats,
                  lowStockProducts,
                  recentOrders,
                  recentInventoryLogs,
                  salesTrend,
                  categoryDistribution
                });
              });
            });
          });
        });
      });
    });
  });
};

// 获取简化版仪表盘数据（适用于普通用户）
const getSimpleDashboardData = (req, res) => {
  // 获取基础销售统计
  const salesStatsQuery = `
    SELECT 
      COUNT(*) as today_orders,
      COALESCE(SUM(total_amount), 0) as today_amount
    FROM sales_orders
    WHERE DATE(created_at) = DATE('now')
    AND status != '已取消'
  `;
  
  // 获取最近销售订单
  const recentOrdersQuery = `
    SELECT 
      id, order_number, customer_name, total_amount, status, created_at
    FROM sales_orders
    ORDER BY created_at DESC
    LIMIT 10
  `;
  
  // 获取热销商品
  const topProductsQuery = `
    SELECT 
      p.id,
      p.name,
      p.code,
      SUM(soi.quantity) as total_quantity,
      SUM(soi.total_price) as total_amount
    FROM sales_order_items soi
    LEFT JOIN products p ON soi.product_id = p.id
    LEFT JOIN sales_orders so ON soi.order_id = so.id
    WHERE so.status != '已取消'
    AND DATE(so.created_at) >= DATE('now', '-30 days')
    GROUP BY p.id
    ORDER BY total_quantity DESC
    LIMIT 10
  `;
  
  db.serialize(() => {
    db.get(salesStatsQuery, [], (err, salesStats) => {
      if (err) {
        return res.status(500).json({ error: '获取销售统计失败' });
      }
      
      db.all(recentOrdersQuery, [], (err, recentOrders) => {
        if (err) {
          return res.status(500).json({ error: '获取最近销售订单失败' });
        }
        
        db.all(topProductsQuery, [], (err, topProducts) => {
          if (err) {
            return res.status(500).json({ error: '获取热销商品失败' });
          }
          
          res.json({
            salesStats,
            recentOrders,
            topProducts
          });
        });
      });
    });
  });
};

module.exports = {
  getDashboardData,
  getSimpleDashboardData
};