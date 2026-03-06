const fs = require('fs');
const path = require('path');
const db = require('../database/db');
const { validationResult } = require('express-validator');

// 获取系统设置
const getSettings = (req, res) => {
  const settingsQuery = `
    SELECT category, key, value, description
    FROM system_settings
    ORDER BY category, sort_order
  `;
  
  db.all(settingsQuery, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: '获取系统设置失败' });
    }
    
    // 将行数据转换为对象格式
    const settings = {
      basic: {},
      inventory: {},
      sales: {}
    };
    
    rows.forEach(row => {
      if (settings[row.category]) {
        settings[row.category][row.key] = row.value;
      }
    });
    
    res.json({ settings });
  });
};

// 更新系统设置
const updateSettings = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  const { basic, inventory, sales } = req.body;
  
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    let completedOperations = 0;
    let totalOperations = 0;
    let hasError = false;
    
    // 计算总操作数
    if (basic) totalOperations += Object.keys(basic).length;
    if (inventory) totalOperations += Object.keys(inventory).length;
    if (sales) totalOperations += Object.keys(sales).length;
    
    // 如果没有设置更新，直接返回
    if (totalOperations === 0) {
      db.run('COMMIT');
      return res.json({ message: '系统设置更新成功' });
    }
    
    // 更新基本设置
    if (basic) {
      Object.entries(basic).forEach(([key, value]) => {
        const updateQuery = `
          UPDATE system_settings 
          SET value = ?, updated_at = CURRENT_TIMESTAMP
          WHERE category = 'basic' AND key = ?
        `;
        
        db.run(updateQuery, [value, key], function(err) {
          if (err) hasError = true;
          
          completedOperations++;
          checkCompletion();
        });
      });
    }
    
    // 更新库存设置
    if (inventory) {
      Object.entries(inventory).forEach(([key, value]) => {
        const updateQuery = `
          UPDATE system_settings 
          SET value = ?, updated_at = CURRENT_TIMESTAMP
          WHERE category = 'inventory' AND key = ?
        `;
        
        db.run(updateQuery, [value, key], function(err) {
          if (err) hasError = true;
          
          completedOperations++;
          checkCompletion();
        });
      });
    }
    
    // 更新销售设置
    if (sales) {
      Object.entries(sales).forEach(([key, value]) => {
        const updateQuery = `
          UPDATE system_settings 
          SET value = ?, updated_at = CURRENT_TIMESTAMP
          WHERE category = 'sales' AND key = ?
        `;
        
        db.run(updateQuery, [value, key], function(err) {
          if (err) hasError = true;
          
          completedOperations++;
          checkCompletion();
        });
      });
    }
    
    // 检查是否完成所有操作
    function checkCompletion() {
      if (completedOperations === totalOperations) {
        if (hasError) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: '更新系统设置失败' });
        } else {
          db.run('COMMIT', (err) => {
            if (err) {
              return res.status(500).json({ error: '提交事务失败' });
            }
            res.json({ message: '系统设置更新成功' });
          });
        }
      }
    }
  });
};

// 创建数据备份
const createBackup = (req, res) => {
  const backupDir = path.join(__dirname, '../../backups');
  
  // 确保备份目录存在
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(backupDir, `inventory_backup_${timestamp}.db`);
  const sourceDb = path.join(__dirname, '../../database/inventory.db');
  
  // 复制数据库文件
  fs.copyFile(sourceDb, backupFile, (err) => {
    if (err) {
      console.error('创建备份失败:', err);
      return res.status(500).json({ error: '创建备份失败' });
    }
    
    // 获取文件大小
    fs.stat(backupFile, (err, stats) => {
      if (err) {
        return res.status(500).json({ error: '获取备份文件信息失败' });
      }
      
      // 记录备份信息到数据库
      const filename = path.basename(backupFile);
      const filesize = formatFileSize(stats.size);
      
      const insertQuery = `
        INSERT INTO backup_history (filename, filesize, created_by)
        VALUES (?, ?, ?)
      `;
      
      db.run(insertQuery, [filename, filesize, req.user.id], function(err) {
        if (err) {
          return res.status(500).json({ error: '记录备份信息失败' });
        }
        
        res.status(201).json({
          message: '备份创建成功',
          backupId: this.lastID,
          filename
        });
      });
    });
  });
};

// 获取备份历史
const getBackupHistory = (req, res) => {
  const query = `
    SELECT bh.*, u.real_name as created_by_name
    FROM backup_history bh
    LEFT JOIN users u ON bh.created_by = u.id
    ORDER BY bh.created_at DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: '获取备份历史失败' });
    }
    
    res.json({ backups: rows });
  });
};

// 删除备份
const deleteBackup = (req, res) => {
  const { id } = req.params;
  
  // 先获取备份文件信息
  db.get('SELECT filename FROM backup_history WHERE id = ?', [id], (err, backup) => {
    if (err) {
      return res.status(500).json({ error: '查询备份信息失败' });
    }
    
    if (!backup) {
      return res.status(404).json({ error: '备份不存在' });
    }
    
    const backupFile = path.join(__dirname, '../../backups', backup.filename);
    
    // 删除文件
    fs.unlink(backupFile, (err) => {
      if (err && err.code !== 'ENOENT') {
        // 忽略文件不存在的错误
        console.error('删除备份文件失败:', err);
        return res.status(500).json({ error: '删除备份文件失败' });
      }
      
      // 从数据库删除记录
      db.run('DELETE FROM backup_history WHERE id = ?', [id], function(err) {
        if (err) {
          return res.status(500).json({ error: '删除备份记录失败' });
        }
        
        if (this.changes === 0) {
          return res.status(404).json({ error: '备份不存在' });
        }
        
        res.json({ message: '备份删除成功' });
      });
    });
  });
};

// 格式化文件大小
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

module.exports = {
  getSettings,
  updateSettings,
  createBackup,
  getBackupHistory,
  deleteBackup
};