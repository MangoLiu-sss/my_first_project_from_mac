const db = require('../database/db');
const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');

// 获取所有用户
const getAllUsers = (req, res) => {
  const query = 'SELECT id, username, real_name, role, phone, email, created_at FROM users ORDER BY id';
  
  db.all(query, [], (err, users) => {
    if (err) {
      return res.status(500).json({ error: '获取用户列表失败' });
    }
    res.json(users);
  });
};

// 根据ID获取用户
const getUserById = (req, res) => {
  const { id } = req.params;
  const query = 'SELECT id, username, real_name, role, phone, email, created_at FROM users WHERE id = ?';
  
  db.get(query, [id], (err, user) => {
    if (err) {
      return res.status(500).json({ error: '获取用户信息失败' });
    }
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }
    res.json(user);
  });
};

// 创建新用户
const createUser = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { username, password, real_name, role = '普通用户', phone, email } = req.body;

  // 检查用户名是否已存在
  db.get('SELECT id FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: '查询用户失败' });
    }
    if (user) {
      return res.status(400).json({ error: '用户名已存在' });
    }

    // 密码加密
    const hashedPassword = bcrypt.hashSync(password, 10);

    const query = 'INSERT INTO users (username, password, real_name, role, phone, email) VALUES (?, ?, ?, ?, ?, ?)';
    
    db.run(query, [username, hashedPassword, real_name, role, phone, email], function(err) {
      if (err) {
        return res.status(500).json({ error: '创建用户失败' });
      }
      
      res.status(201).json({
        message: '用户创建成功',
        userId: this.lastID
      });
    });
  });
};

// 更新用户信息
const updateUser = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { real_name, role, phone, email } = req.body;
  
  // 不允许修改自己的角色
  if (parseInt(id) === req.user.id && role !== req.user.role) {
    return res.status(403).json({ error: '不能修改自己的角色权限' });
  }

  const query = 'UPDATE users SET real_name = ?, role = ?, phone = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
  
  db.run(query, [real_name, role, phone, email, id], function(err) {
    if (err) {
      return res.status(500).json({ error: '更新用户信息失败' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    
    res.json({ message: '用户信息更新成功' });
  });
};

// 修改密码
const changePassword = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { currentPassword, newPassword } = req.body;
  
  // 只能修改自己的密码
  if (parseInt(id) !== req.user.id) {
    return res.status(403).json({ error: '只能修改自己的密码' });
  }

  // 获取用户当前密码
  db.get('SELECT password FROM users WHERE id = ?', [id], (err, user) => {
    if (err) {
      return res.status(500).json({ error: '查询用户失败' });
    }
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 验证当前密码
    const isPasswordValid = bcrypt.compareSync(currentPassword, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ error: '当前密码不正确' });
    }

    // 加密新密码
    const hashedNewPassword = bcrypt.hashSync(newPassword, 10);

    // 更新密码
    db.run('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
      [hashedNewPassword, id], 
      function(err) {
        if (err) {
          return res.status(500).json({ error: '修改密码失败' });
        }
        res.json({ message: '密码修改成功' });
      }
    );
  });
};

// 管理员修改用户密码
const adminChangePassword = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  // 只有管理员可以执行此操作
  if (req.user.role !== '管理员') {
    return res.status(403).json({ error: '只有管理员可以修改其他用户密码' });
  }

  const { id } = req.params;
  const { password } = req.body;
  
  if (!password) {
    return res.status(400).json({ error: '请提供新密码' });
  }

  // 加密新密码
  const hashedNewPassword = bcrypt.hashSync(password, 10);

  // 更新密码
  db.run('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
    [hashedNewPassword, id], 
    function(err) {
      if (err) {
        return res.status(500).json({ error: '修改密码失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '用户不存在' });
      }
      res.json({ message: '密码修改成功' });
    }
  );
};

// 删除用户
const deleteUser = (req, res) => {
  const { id } = req.params;
  
  // 不允许删除自己
  if (parseInt(id) === req.user.id) {
    return res.status(403).json({ error: '不能删除自己的账号' });
  }

  db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: '删除用户失败' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    
    res.json({ message: '用户删除成功' });
  });
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  changePassword,
  adminChangePassword,
  deleteUser
};