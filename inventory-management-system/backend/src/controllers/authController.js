const db = require('../database/db');
const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const { generateToken } = require('../middleware/auth');

// 用户登录
const login = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { username, password } = req.body;

  // 查询用户
  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: '服务器错误' });
    }
    
    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    // 验证密码
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    // 生成JWT令牌
    const token = generateToken({
      id: user.id,
      username: user.username,
      role: user.role
    });

    // 返回用户信息和令牌（不包含密码）
    res.json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        real_name: user.real_name,
        role: user.role,
        phone: user.phone,
        email: user.email
      }
    });
  });
};

// 获取当前用户信息
const getCurrentUser = (req, res) => {
  const userId = req.user.id;
  
  db.get(
    'SELECT id, username, real_name, role, phone, email, created_at FROM users WHERE id = ?',
    [userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: '获取用户信息失败' });
      }
      
      if (!user) {
        return res.status(404).json({ error: '用户不存在' });
      }
      
      res.json(user);
    }
  );
};

// 验证令牌有效性
const verifyToken = (req, res) => {
  // 如果能执行到这里，说明令牌是有效的（已经通过中间件验证）
  res.json({
    valid: true,
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role
    }
  });
};

module.exports = {
  login,
  getCurrentUser,
  verifyToken
};