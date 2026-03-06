const db = require('../database/db');
const { validationResult } = require('express-validator');

// 获取所有库存记录
const getInventoryLogs = (req, res) => {
  const { page = 1, limit = 10, product_id, type, start_date, end_date } = req.query;
  const offset = (page - 1) * limit;
  
  let query = `
    SELECT il.*, p.name as product_name, p.code as product_code, u.real_name as created_by_name
    FROM inventory_logs il
    LEFT JOIN products p ON il.product_id = p.id
    LEFT JOIN users u ON il.created_by = u.id
    WHERE 1=1
  `;
  
  let queryParams = [];
  
  // 添加筛选条件
  if (product_id) {
    query += ' AND il.product_id = ?';
    queryParams.push(product_id);
  }
  
  if (type) {
    query += ' AND il.type = ?';
    queryParams.push(type);
  }
  
  if (start_date) {
    query += ' AND DATE(il.created_at) >= ?';
    queryParams.push(start_date);
  }
  
  if (end_date) {
    query += ' AND DATE(il.created_at) <= ?';
    queryParams.push(end_date);
  }
  
  // 排序和分页
  query += ' ORDER BY il.created_at DESC LIMIT ? OFFSET ?';
  queryParams.push(parseInt(limit), offset);
  
  db.all(query, queryParams, (err, logs) => {
    if (err) {
      return res.status(500).json({ error: '获取库存记录失败' });
    }
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM inventory_logs WHERE 1=1';
    let countParams = [];
    
    if (product_id) {
      countQuery += ' AND product_id = ?';
      countParams.push(product_id);
    }
    
    if (type) {
      countQuery += ' AND type = ?';
      countParams.push(type);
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
        return res.status(500).json({ error: '获取库存记录总数失败' });
      }
      
      res.json({
        logs,
        total: result.total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(result.total / limit)
      });
    });
  });
};

// 采购入库
const purchaseIn = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { supplier_name, items, notes } = req.body;
  const created_by = req.user.id;
  
  // 验证items数组
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: '入库商品不能为空' });
  }
  
  // 开始事务
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // 生成采购记录编号
    const record_number = 'PO' + Date.now();
    
    // 计算总金额
    const total_amount = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price);
    }, 0);
    
    // 创建采购记录
    const purchaseQuery = `
      INSERT INTO purchase_records (record_number, supplier_name, total_amount, notes, created_by)
      VALUES (?, ?, ?, ?, ?)
    `;
    
    db.run(purchaseQuery, [record_number, supplier_name, total_amount, notes, created_by], function(err) {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: '创建采购记录失败' });
      }
      
      const record_id = this.lastID;
      let completedItems = 0;
      let hasError = false;
      
      // 处理每个商品
      items.forEach(item => {
        const { product_id, quantity, unit_price } = item;
        const total_price = quantity * unit_price;
        
        // 创建采购记录详情
        const itemQuery = `
          INSERT INTO purchase_record_items (record_id, product_id, quantity, unit_price, total_price)
          VALUES (?, ?, ?, ?, ?)
        `;
        
        db.run(itemQuery, [record_id, product_id, quantity, unit_price, total_price], function(err) {
          if (err) {
            hasError = true;
          }
          
          // 更新商品库存
          const updateQuery = `
            UPDATE products 
            SET stock_quantity = stock_quantity + ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `;
          
          db.run(updateQuery, [quantity, product_id], function(err) {
            if (err) {
              hasError = true;
            }
            
            // 创建库存变动记录
            const logQuery = `
              INSERT INTO inventory_logs (product_id, type, quantity, reference_id, notes, created_by)
              VALUES (?, '采购入库', ?, ?, ?, ?)
            `;
            
            db.run(logQuery, [product_id, quantity, record_id, `采购入库: ${record_number}`, created_by], function(err) {
              completedItems++;
              
              if (err) {
                hasError = true;
              }
              
              // 所有商品处理完成
              if (completedItems === items.length) {
                if (hasError) {
                  db.run('ROLLBACK');
                  return res.status(500).json({ error: '入库操作失败' });
                } else {
                  db.run('COMMIT', (err) => {
                    if (err) {
                      return res.status(500).json({ error: '提交事务失败' });
                    }
                    res.status(201).json({
                      message: '采购入库成功',
                      record_id,
                      record_number
                    });
                  });
                }
              }
            });
          });
        });
      });
    });
  });
};

// 销售出库
const salesOut = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { order_id, items, notes } = req.body;
  const created_by = req.user.id;
  
  // 验证items数组
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: '出库商品不能为空' });
  }
  
  // 开始事务
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    // 生成销售记录编号
    const record_number = 'SO' + Date.now();
    
    // 计算总金额
    const total_amount = items.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price);
    }, 0);
    
    // 创建销售记录
    const salesQuery = `
      INSERT INTO sales_records (record_number, order_id, total_amount, notes, created_by)
      VALUES (?, ?, ?, ?, ?)
    `;
    
    db.run(salesQuery, [record_number, order_id || null, total_amount, notes, created_by], function(err) {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: '创建销售记录失败' });
      }
      
      const record_id = this.lastID;
      let completedItems = 0;
      let hasError = false;
      
      // 处理每个商品
      items.forEach(item => {
        const { product_id, quantity, unit_price } = item;
        const total_price = quantity * unit_price;
        
        // 检查库存是否足够
        db.get('SELECT stock_quantity FROM products WHERE id = ?', [product_id], (err, product) => {
          if (err) {
            hasError = true;
          }
          
          if (!product) {
            hasError = true;
          } else if (product.stock_quantity < quantity) {
            hasError = true;
          }
          
          if (hasError) {
            completedItems++;
            
            // 所有商品处理完成
            if (completedItems === items.length) {
              db.run('ROLLBACK');
              return res.status(400).json({ error: '商品库存不足，无法出库' });
            }
            return;
          }
          
          // 创建销售记录详情
          const itemQuery = `
            INSERT INTO sales_record_items (record_id, product_id, quantity, unit_price, total_price)
            VALUES (?, ?, ?, ?, ?)
          `;
          
          db.run(itemQuery, [record_id, product_id, quantity, unit_price, total_price], function(err) {
            if (err) {
              hasError = true;
            }
            
            // 更新商品库存
            const updateQuery = `
              UPDATE products 
              SET stock_quantity = stock_quantity - ?, updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `;
            
            db.run(updateQuery, [quantity, product_id], function(err) {
              if (err) {
                hasError = true;
              }
              
              // 创建库存变动记录
              const logQuery = `
                INSERT INTO inventory_logs (product_id, type, quantity, reference_id, notes, created_by)
                VALUES (?, '销售出库', ?, ?, ?, ?)
              `;
              
              db.run(logQuery, [product_id, -quantity, record_id, `销售出库: ${record_number}`, created_by], function(err) {
                completedItems++;
                
                if (err) {
                  hasError = true;
                }
                
                // 所有商品处理完成
                if (completedItems === items.length) {
                  if (hasError) {
                    db.run('ROLLBACK');
                    return res.status(500).json({ error: '出库操作失败' });
                  } else {
                    db.run('COMMIT', (err) => {
                      if (err) {
                        return res.status(500).json({ error: '提交事务失败' });
                      }
                      res.status(201).json({
                        message: '销售出库成功',
                        record_id,
                        record_number
                      });
                    });
                  }
                }
              });
            });
          });
        });
      });
    });
  });
};

// 获取采购记录
const getPurchaseRecords = (req, res) => {
  const { page = 1, limit = 10, start_date, end_date } = req.query;
  const offset = (page - 1) * limit;
  
  let query = `
    SELECT pr.*, u.real_name as created_by_name
    FROM purchase_records pr
    LEFT JOIN users u ON pr.created_by = u.id
    WHERE 1=1
  `;
  
  let queryParams = [];
  
  // 添加筛选条件
  if (start_date) {
    query += ' AND DATE(pr.created_at) >= ?';
    queryParams.push(start_date);
  }
  
  if (end_date) {
    query += ' AND DATE(pr.created_at) <= ?';
    queryParams.push(end_date);
  }
  
  // 排序和分页
  query += ' ORDER BY pr.created_at DESC LIMIT ? OFFSET ?';
  queryParams.push(parseInt(limit), offset);
  
  db.all(query, queryParams, (err, records) => {
    if (err) {
      return res.status(500).json({ error: '获取采购记录失败' });
    }
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM purchase_records WHERE 1=1';
    let countParams = [];
    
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
        return res.status(500).json({ error: '获取采购记录总数失败' });
      }
      
      res.json({
        records,
        total: result.total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(result.total / limit)
      });
    });
  });
};

// 获取采购记录详情
const getPurchaseRecordDetails = (req, res) => {
  const { id } = req.params;
  
  const query = `
    SELECT pri.*, p.name as product_name, p.code as product_code
    FROM purchase_record_items pri
    LEFT JOIN products p ON pri.product_id = p.id
    WHERE pri.record_id = ?
  `;
  
  db.all(query, [id], (err, items) => {
    if (err) {
      return res.status(500).json({ error: '获取采购记录详情失败' });
    }
    
    res.json(items);
  });
};

// 获取销售记录
const getSalesRecords = (req, res) => {
  const { page = 1, limit = 10, start_date, end_date } = req.query;
  const offset = (page - 1) * limit;
  
  let query = `
    SELECT sr.*, u.real_name as created_by_name, so.order_number
    FROM sales_records sr
    LEFT JOIN users u ON sr.created_by = u.id
    LEFT JOIN sales_orders so ON sr.order_id = so.id
    WHERE 1=1
  `;
  
  let queryParams = [];
  
  // 添加筛选条件
  if (start_date) {
    query += ' AND DATE(sr.created_at) >= ?';
    queryParams.push(start_date);
  }
  
  if (end_date) {
    query += ' AND DATE(sr.created_at) <= ?';
    queryParams.push(end_date);
  }
  
  // 排序和分页
  query += ' ORDER BY sr.created_at DESC LIMIT ? OFFSET ?';
  queryParams.push(parseInt(limit), offset);
  
  db.all(query, queryParams, (err, records) => {
    if (err) {
      return res.status(500).json({ error: '获取销售记录失败' });
    }
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM sales_records WHERE 1=1';
    let countParams = [];
    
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
        return res.status(500).json({ error: '获取销售记录总数失败' });
      }
      
      res.json({
        records,
        total: result.total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(result.total / limit)
      });
    });
  });
};

// 获取销售记录详情
const getSalesRecordDetails = (req, res) => {
  const { id } = req.params;
  
  const query = `
    SELECT sri.*, p.name as product_name, p.code as product_code
    FROM sales_record_items sri
    LEFT JOIN products p ON sri.product_id = p.id
    WHERE sri.record_id = ?
  `;
  
  db.all(query, [id], (err, items) => {
    if (err) {
      return res.status(500).json({ error: '获取销售记录详情失败' });
    }
    
    res.json(items);
  });
};

module.exports = {
  getInventoryLogs,
  purchaseIn,
  salesOut,
  getPurchaseRecords,
  getPurchaseRecordDetails,
  getSalesRecords,
  getSalesRecordDetails
};