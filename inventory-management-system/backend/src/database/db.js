const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../database/inventory.db');

// 创建数据库连接
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('打开数据库失败:', err.message);
  } else {
    console.log('已连接到SQLite数据库');
    // 启用外键约束
    db.run('PRAGMA foreign_keys = ON');
  }
});

module.exports = db;