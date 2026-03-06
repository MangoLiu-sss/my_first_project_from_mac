const db = require('../database/db');
const { validationResult } = require('express-validator');

// 获取所有商品
const getAllProducts = (req, res) => {
  const { page = 1, limit = 10, search, category_id, status } = req.query;
  const offset = (page - 1) * limit;
  
  let query = `
    SELECT p.*, c.name as category_name 
    FROM products p 
    LEFT JOIN categories c ON p.category_id = c.id 
    WHERE 1=1
  `;
  
  let queryParams = [];
  
  // 添加搜索条件
  if (search) {
    query += ' AND (p.name LIKE ? OR p.code LIKE ?)';
    queryParams.push(`%${search}%`, `%${search}%`);
  }
  
  // 添加分类筛选
  if (category_id) {
    query += ' AND p.category_id = ?';
    queryParams.push(category_id);
  }
  
  // 添加状态筛选
  if (status) {
    query += ' AND p.status = ?';
    queryParams.push(status);
  }
  
  // 排序和分页
  query += ' ORDER BY p.id DESC LIMIT ? OFFSET ?';
  queryParams.push(parseInt(limit), offset);
  
  db.all(query, queryParams, (err, products) => {
    if (err) {
      return res.status(500).json({ error: '获取商品列表失败' });
    }
    
    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM products p WHERE 1=1';
    let countParams = [];
    
    if (search) {
      countQuery += ' AND (p.name LIKE ? OR p.code LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`);
    }
    
    if (category_id) {
      countQuery += ' AND p.category_id = ?';
      countParams.push(category_id);
    }
    
    if (status) {
      countQuery += ' AND p.status = ?';
      countParams.push(status);
    }
    
    db.get(countQuery, countParams, (err, result) => {
      if (err) {
        return res.status(500).json({ error: '获取商品总数失败' });
      }
      
      res.json({
        products,
        total: result.total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(result.total / limit)
      });
    });
  });
};

// 根据ID获取商品
const getProductById = (req, res) => {
  const { id } = req.params;
  
  const query = `
    SELECT p.*, c.name as category_name 
    FROM products p 
    LEFT JOIN categories c ON p.category_id = c.id 
    WHERE p.id = ?
  `;
  
  db.get(query, [id], (err, product) => {
    if (err) {
      return res.status(500).json({ error: '获取商品信息失败' });
    }
    if (!product) {
      return res.status(404).json({ error: '商品不存在' });
    }
    res.json(product);
  });
};

// 创建新商品
const createProduct = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { code, name, category_id, purchase_price, selling_price, 
          stock_quantity = 0, stock_alert_threshold = 10, unit = '个', 
          description, status = '启用' } = req.body;

  // 检查商品编码是否已存在
  db.get('SELECT id FROM products WHERE code = ?', [code], (err, product) => {
    if (err) {
      return res.status(500).json({ error: '查询商品失败' });
    }
    if (product) {
      return res.status(400).json({ error: '商品编码已存在' });
    }

    const query = `
      INSERT INTO products 
      (code, name, category_id, purchase_price, selling_price, 
       stock_quantity, stock_alert_threshold, unit, description, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    db.run(query, [code, name, category_id, purchase_price, selling_price, 
                   stock_quantity, stock_alert_threshold, unit, description, status], 
      function(err) {
        if (err) {
          return res.status(500).json({ error: '创建商品失败' });
        }
        
        res.status(201).json({
          message: '商品创建成功',
          productId: this.lastID
        });
      }
    );
  });
};

// 更新商品信息
const updateProduct = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { code, name, category_id, purchase_price, selling_price, 
          stock_alert_threshold, unit, description, status } = req.body;

  // 检查商品编码是否已被其他商品使用
  db.get('SELECT id FROM products WHERE code = ? AND id != ?', [code, id], (err, product) => {
    if (err) {
      return res.status(500).json({ error: '查询商品失败' });
    }
    if (product) {
      return res.status(400).json({ error: '商品编码已被其他商品使用' });
    }

    const query = `
      UPDATE products 
      SET code = ?, name = ?, category_id = ?, purchase_price = ?, 
          selling_price = ?, stock_alert_threshold = ?, unit = ?, 
          description = ?, status = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    
    db.run(query, [code, name, category_id, purchase_price, selling_price, 
                   stock_alert_threshold, unit, description, status, id], 
      function(err) {
        if (err) {
          return res.status(500).json({ error: '更新商品信息失败' });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: '商品不存在' });
        }
        
        res.json({ message: '商品信息更新成功' });
      }
    );
  });
};

// 删除商品
const deleteProduct = (req, res) => {
  const { id } = req.params;

  // 检查商品是否有关联的库存变动记录
  db.get('SELECT COUNT(*) as count FROM inventory_logs WHERE product_id = ?', [id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: '查询库存记录失败' });
    }
    
    if (result.count > 0) {
      return res.status(400).json({ error: '该商品存在库存记录，无法删除' });
    }

    // 删除商品
    db.run('DELETE FROM products WHERE id = ?', [id], function(err) {
      if (err) {
        return res.status(500).json({ error: '删除商品失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '商品不存在' });
      }
      
      res.json({ message: '商品删除成功' });
    });
  });
};

// 获取库存预警商品
const getLowStockProducts = (req, res) => {
  const query = `
    SELECT p.*, c.name as category_name 
    FROM products p 
    LEFT JOIN categories c ON p.category_id = c.id 
    WHERE p.stock_quantity <= p.stock_alert_threshold AND p.status = '启用'
    ORDER BY p.stock_quantity ASC
  `;
  
  db.all(query, [], (err, products) => {
    if (err) {
      return res.status(500).json({ error: '获取库存预警商品失败' });
    }
    res.json(products);
  });
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getLowStockProducts
};