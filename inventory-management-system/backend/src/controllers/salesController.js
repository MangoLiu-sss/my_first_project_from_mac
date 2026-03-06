const db = require('../database/db');
const { validationResult } = require('express-validator');

// 获取所有销售订单
const getAllSalesOrders = (req, res) => {
  const { page = 1, limit = 10, status, start_date, end_date } = req.query;
  const offset = (page - 1) * limit;
  
  let query = `
    SELECT so.*, u.real_name as created_by_name
    FROM sales_orders so
    LEFT JOIN users u ON so.created_by = u.id
    WHERE 1=1
  `;
  
  let queryParams = [];
  
  // 添加筛选条件
  if (status) {
    query += ' AND so.status = ?';
    queryParams.push(status);
  }
  
  if (start_date) {
    query += ' AND DATE(so.created_at) >= ?';
    queryParams.push(start_date);
  }
  
  if (end_date) {
    query += ' AND DATE(so.created_at) <= ?';
    queryParams.push(end_date);
  }
  
  // 排序和分页
  query += ' ORDER BY so.created_at DESC LIMIT ? OFFSET ?';
  queryParams.push(parseInt(limit), offset);
  
  db.all(query, queryParams, (err, orders) => {
    if (err) {
      return res.status(500).json({ error: '获取销售订单失败' });
    }
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM sales_orders WHERE 1=1';
    let countParams = [];
    
    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }
    
    if (start_date) {
      countQuery += ' AND DATE(created_at) >= ?';
      countParams.push(start_date);
    }
    
    if (end_date) {
      countQuery += ' AND DATE(created_at) <= ?';
      countParams.push(end_date);
    }
    
    db.get(countQuery, countParams, (err, result) => {
      if (err) {
        return res.status(500).json({ error: '获取销售订单总数失败' });
      }
      
      res.json({
        orders,
        total: result.total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(result.total / limit)
      });
    });
  });
};

// 根据ID获取销售订单
const getSalesOrderById = (req, res) => {
  const { id } = req.params;
  
  // 获取订单基本信息
  db.get(`
    SELECT so.*, u.real_name as created_by_name
    FROM sales_orders so
    LEFT JOIN users u ON so.created_by = u.id
    WHERE so.id = ?
  `, [id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: '获取销售订单失败' });
    }
    if (!order) {
      return res.status(404).json({ error: '销售订单不存在' });
    }
    
    // 获取订单商品详情
    db.all(`
      SELECT soi.*, p.name as product_name, p.code as product_code
      FROM sales_order_items soi
      LEFT JOIN products p ON soi.product_id = p.id
      WHERE soi.order_id = ?
    `, [id], (err, items) => {
      if (err) {
        return res.status(500).json({ error: '获取订单商品详情失败' });
      }
      
      order.items = items;
      res.json(order);
    });
  });
};

// 创建新销售订单
const createSalesOrder = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { customer_name, customer_phone, items, notes } = req.body;
  const created_by = req.user.id;
  
  // 验证items数组
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: '订单商品不能为空' });
  }
  
  // 开始事务
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // 生成订单编号
    const order_number = 'SO' + Date.now();
    
    // 计算总金额
    const total_amount = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price);
    }, 0);
    
    // 创建销售订单
    const orderQuery = `
      INSERT INTO sales_orders (order_number, customer_name, customer_phone, total_amount, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    db.run(orderQuery, [order_number, customer_name, customer_phone, total_amount, notes, created_by], function(err) {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: '创建销售订单失败' });
      }
      
      const order_id = this.lastID;
      let completedItems = 0;
      let hasError = false;
      
      // 处理每个商品
      items.forEach(item => {
        const { product_id, quantity, unit_price } = item;
        const total_price = quantity * unit_price;
        
        // 创建订单商品详情
        const itemQuery = `
          INSERT INTO sales_order_items (order_id, product_id, quantity, unit_price, total_price)
          VALUES (?, ?, ?, ?, ?)
        `;
        
        db.run(itemQuery, [order_id, product_id, quantity, unit_price, total_price], function(err) {
          if (err) {
            hasError = true;
          }
          
          completedItems++;
          
          // 所有商品处理完成
          if (completedItems === items.length) {
            if (hasError) {
              db.run('ROLLBACK');
              return res.status(500).json({ error: '创建销售订单失败' });
            } else {
              db.run('COMMIT', (err) => {
                if (err) {
                  return res.status(500).json({ error: '提交事务失败' });
                }
                res.status(201).json({
                  message: '销售订单创建成功',
                  order_id,
                  order_number
                });
              });
            }
          }
        });
      });
    });
  });
};

// 更新销售订单状态
const updateSalesOrderStatus = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const userId = req.user.id;
  
  const validStatuses = ['待处理', '已完成', '已取消'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: '无效的订单状态' });
  }
  
  // 先获取当前订单信息
  db.get('SELECT * FROM sales_orders WHERE id = ?', [id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: '查询订单失败' });
    }
    if (!order) {
      return res.status(404).json({ error: '销售订单不存在' });
    }
    
    // 检查是否是从"待处理"变为"已完成"
    if (order.status === '待处理' && status === '已完成') {
      // 获取系统设置，判断是否需要自动扣减库存
      db.get('SELECT value FROM system_settings WHERE key = ? AND category = ?', 
        ['autoDeductStock', 'inventory'], 
        (err, setting) => {
          if (err) {
            return res.status(500).json({ error: '获取系统设置失败' });
          }
          
          const shouldDeductStock = setting && setting.value === 'true';
          
          if (shouldDeductStock) {
            // 需要自动扣减库存
            handleCompleteOrderWithDeduct(id, order.order_number, userId, res);
          } else {
            // 不需要自动扣减库存，直接更新状态
            updateOrderStatus(id, status, res);
          }
        }
      );
    } else {
      // 其他状态变更，直接更新
      updateOrderStatus(id, status, res);
    }
  });
};

// 更新订单状态（不扣减库存）
function updateOrderStatus(id, status, res) {
  db.run('UPDATE sales_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
    [status, id], function(err) {
      if (err) {
        return res.status(500).json({ error: '更新订单状态失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '销售订单不存在' });
      }
      
      res.json({ message: '订单状态更新成功' });
    }
  );
}

// 处理订单完成并扣减库存
function handleCompleteOrderWithDeduct(orderId, orderNumber, userId, res) {
  // 获取订单商品详情
  db.all('SELECT * FROM sales_order_items WHERE order_id = ?', [orderId], (err, items) => {
    if (err) {
      return res.status(500).json({ error: '获取订单商品失败' });
    }
    
    // 开始事务
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      let completedItems = 0;
      let hasError = false;
      let outOfStockItems = [];
      
      // 检查所有商品库存是否充足
      function checkStockAvailability(items, callback) {
        let checkedItems = 0;
        
        items.forEach(item => {
          db.get('SELECT name, stock_quantity FROM products WHERE id = ?', [item.product_id], (err, product) => {
            if (err) {
              hasError = true;
            } else if (product.stock_quantity < item.quantity) {
              outOfStockItems.push(`${product.name} (库存: ${product.stock_quantity}, 需要: ${item.quantity})`);
            }
            
            checkedItems++;
            if (checkedItems === items.length) {
              callback(hasError || outOfStockItems.length > 0);
            }
          });
        });
      }
      
      checkStockAvailability(items, (hasProblem) => {
        if (hasProblem) {
          db.run('ROLLBACK');
          
          if (outOfStockItems.length > 0) {
            return res.status(400).json({ 
              error: '库存不足', 
              details: outOfStockItems 
            });
          } else {
            return res.status(500).json({ error: '检查库存失败' });
          }
        }
        
        // 库存充足，开始扣减
        items.forEach(item => {
          // 更新商品库存
          db.run('UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
            [item.quantity, item.product_id], function(err) {
              if (err) {
                hasError = true;
              }
              
              // 创建库存变动记录
              db.run('INSERT INTO inventory_logs (product_id, type, quantity, reference_id, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)', 
                [item.product_id, '销售出库', item.quantity, orderId, `销售出库: ${orderNumber}`, userId], function(err) {
                  completedItems++;
                  
                  if (err) {
                    hasError = true;
                  }
                  
                  // 所有商品处理完成
                  if (completedItems === items.length) {
                    if (hasError) {
                      db.run('ROLLBACK');
                      return res.status(500).json({ error: '扣减库存失败' });
                    } else {
                      // 更新订单状态
                      db.run('UPDATE sales_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
                        ['已完成', orderId], function(err) {
                          if (err) {
                            db.run('ROLLBACK');
                            return res.status(500).json({ error: '更新订单状态失败' });
                          }
                          
                          db.run('COMMIT', (err) => {
                            if (err) {
                              return res.status(500).json({ error: '提交事务失败' });
                            }
                            res.json({ message: '订单完成，库存已自动扣减' });
                          });
                        }
                      );
                    }
                  }
                });
            });
        });
      });
    });
  });
}

// 取消销售订单
const cancelSalesOrder = (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  
  // 检查订单状态
  db.get('SELECT id, order_number, status FROM sales_orders WHERE id = ?', [id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: '查询订单失败' });
    }
    if (!order) {
      return res.status(404).json({ error: '销售订单不存在' });
    }
    if (order.status === '已取消') {
      return res.status(400).json({ error: '订单已经是取消状态' });
    }
    
    // 检查是否有库存变动记录（是否已扣减库存）
    db.get('SELECT COUNT(*) as count FROM inventory_logs WHERE type = ? AND reference_id = ?', 
      ['销售出库', id], (err, result) => {
        if (err) {
          return res.status(500).json({ error: '查询库存记录失败' });
        }
        
        const hasStockDeducted = result.count > 0;
        
        // 如果已经扣减库存，需要恢复
        if (hasStockDeducted) {
          // 获取所有相关的库存记录
          db.all('SELECT * FROM inventory_logs WHERE type = ? AND reference_id = ?', 
            ['销售出库', id], (err, logs) => {
              if (err) {
                return res.status(500).json({ error: '获取库存记录失败' });
              }
              
              // 开始事务
              db.serialize(() => {
                db.run('BEGIN TRANSACTION');
                
                let completedLogs = 0;
                let hasError = false;
                
                // 恢复每个商品的库存
                logs.forEach(log => {
                  db.run('UPDATE products SET stock_quantity = stock_quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
                    [log.quantity, log.product_id], function(err) {
                      if (err) {
                        hasError = true;
                      }
                      
                      // 创建库存恢复记录
                      db.run('INSERT INTO inventory_logs (product_id, type, quantity, reference_id, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)', 
                        [log.product_id, '库存恢复', log.quantity, id, `取消订单恢复: ${order.order_number}`, userId], function(err) {
                          completedLogs++;
                          
                          if (err) {
                            hasError = true;
                          }
                          
                          // 所有商品处理完成
                          if (completedLogs === logs.length) {
                            if (hasError) {
                              db.run('ROLLBACK');
                              return res.status(500).json({ error: '恢复库存失败' });
                            } else {
                              // 更新订单状态
                              db.run('UPDATE sales_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
                                ['已取消', id], function(err) {
                                  if (err) {
                                    db.run('ROLLBACK');
                                    return res.status(500).json({ error: '更新订单状态失败' });
                                  }
                                  
                                  db.run('COMMIT', (err) => {
                                    if (err) {
                                      return res.status(500).json({ error: '提交事务失败' });
                                    }
                                    res.json({ message: '订单取消成功，库存已恢复' });
                                  });
                                }
                              );
                            }
                          }
                        });
                    });
                });
              });
            });
        } else {
          // 未扣减库存，直接更新状态
          db.run('UPDATE sales_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
            ['已取消', id], function(err) {
              if (err) {
                return res.status(500).json({ error: '取消订单失败' });
              }
              if (this.changes === 0) {
                return res.status(404).json({ error: '销售订单不存在' });
              }
              
              res.json({ message: '订单取消成功' });
            }
          );
        }
      });
  });
};

// 获取销售统计数据
const getSalesStatistics = (req, res) => {
  // 获取今日销售统计
  const todayQuery = `
    SELECT 
      COUNT(*) as today_orders,
      COALESCE(SUM(total_amount), 0) as today_amount
    FROM sales_orders
    WHERE DATE(created_at) = DATE('now')
    AND status != '已取消'
  `;
  
  // 获取本月销售统计
  const monthQuery = `
    SELECT 
      COUNT(*) as month_orders,
      COALESCE(SUM(total_amount), 0) as month_amount
    FROM sales_orders
    WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')
    AND status != '已取消'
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
  
  // 获取最近7天销售趋势
  const trendQuery = `
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as orders,
      SUM(total_amount) as amount
    FROM sales_orders
    WHERE DATE(created_at) >= DATE('now', '-7 days')
    AND status != '已取消'
    GROUP BY DATE(created_at)
    ORDER BY date
  `;
  
  db.serialize(() => {
    db.get(todayQuery, [], (err, todayResult) => {
      if (err) {
        return res.status(500).json({ error: '获取今日销售统计失败' });
      }
      
      db.get(monthQuery, [], (err, monthResult) => {
        if (err) {
          return res.status(500).json({ error: '获取本月销售统计失败' });
        }
        
        db.all(topProductsQuery, [], (err, topProducts) => {
          if (err) {
            return res.status(500).json({ error: '获取热销商品失败' });
          }
          
          db.all(trendQuery, [], (err, trend) => {
            if (err) {
              return res.status(500).json({ error: '获取销售趋势失败' });
            }
            
            res.json({
              today: {
                orders: todayResult.today_orders,
                amount: todayResult.today_amount
              },
              month: {
                orders: monthResult.month_orders,
                amount: monthResult.month_amount
              },
              topProducts,
              trend
            });
          });
        });
      });
    });
  });
};

module.exports = {
  getAllSalesOrders,
  getSalesOrderById,
  createSalesOrder,
  updateSalesOrderStatus,
  cancelSalesOrder,
  getSalesStatistics
};