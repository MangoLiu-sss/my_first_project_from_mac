const db = require('../database/db');
const { validationResult } = require('express-validator');

// 获取所有分类
const getAllCategories = (req, res) => {
  const query = `
    SELECT c.*, COUNT(p.id) as product_count 
    FROM categories c 
    LEFT JOIN products p ON c.id = p.category_id 
    GROUP BY c.id 
    ORDER BY c.id
  `;
  
  db.all(query, [], (err, categories) => {
    if (err) {
      return res.status(500).json({ error: '获取分类列表失败' });
    }
    res.json(categories);
  });
};

// 根据ID获取分类
const getCategoryById = (req, res) => {
  const { id } = req.params;
  const query = `
    SELECT c.*, COUNT(p.id) as product_count 
    FROM categories c 
    LEFT JOIN products p ON c.id = p.category_id 
    WHERE c.id = ?
    GROUP BY c.id
  `;
  
  db.get(query, [id], (err, category) => {
    if (err) {
      return res.status(500).json({ error: '获取分类信息失败' });
    }
    if (!category) {
      return res.status(404).json({ error: '分类不存在' });
    }
    res.json(category);
  });
};

// 创建新分类
const createCategory = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, description } = req.body;

  // 检查分类名称是否已存在
  db.get('SELECT id FROM categories WHERE name = ?', [name], (err, category) => {
    if (err) {
      return res.status(500).json({ error: '查询分类失败' });
    }
    if (category) {
      return res.status(400).json({ error: '分类名称已存在' });
    }

    const query = 'INSERT INTO categories (name, description) VALUES (?, ?)';
    
    db.run(query, [name, description], function(err) {
      if (err) {
        return res.status(500).json({ error: '创建分类失败' });
      }
      
      res.status(201).json({
        message: '分类创建成功',
        categoryId: this.lastID
      });
    });
  });
};

// 更新分类信息
const updateCategory = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { name, description } = req.body;

  // 检查分类名称是否已被其他分类使用
  db.get('SELECT id FROM categories WHERE name = ? AND id != ?', [name, id], (err, category) => {
    if (err) {
      return res.status(500).json({ error: '查询分类失败' });
    }
    if (category) {
      return res.status(400).json({ error: '分类名称已被其他分类使用' });
    }

    const query = 'UPDATE categories SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
    
    db.run(query, [name, description, id], function(err) {
      if (err) {
        return res.status(500).json({ error: '更新分类信息失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '分类不存在' });
      }
      
      res.json({ message: '分类信息更新成功' });
    });
  });
};

// 删除分类
const deleteCategory = (req, res) => {
  const { id } = req.params;

  // 检查分类下是否有商品
  db.get('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: '查询商品失败' });
    }
    
    if (result.count > 0) {
      return res.status(400).json({ error: '该分类下存在商品，无法删除' });
    }

    // 删除分类
    db.run('DELETE FROM categories WHERE id = ?', [id], function(err) {
      if (err) {
        return res.status(500).json({ error: '删除分类失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '分类不存在' });
      }
      
      res.json({ message: '分类删除成功' });
    });
  });
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};