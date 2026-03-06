const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '../database/inventory.db');

// 确保数据库目录存在
const fs = require('fs');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// 创建数据库连接
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('打开数据库失败:', err.message);
  } else {
    console.log('数据库连接成功');
  }
});

// 初始化数据库表
const initDatabase = (callback) => {
  db.serialize(() => {
    // 启用外键约束
    db.run('PRAGMA foreign_keys = ON');
    
    // 用户表
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username VARCHAR(50) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      real_name VARCHAR(50) NOT NULL,
      role VARCHAR(20) DEFAULT '普通用户',
      phone VARCHAR(20),
      email VARCHAR(100),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // 商品分类表
    db.run(`CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(50) UNIQUE NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // 商品表
    db.run(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code VARCHAR(50) UNIQUE NOT NULL,
      name VARCHAR(100) NOT NULL,
      category_id INTEGER,
      purchase_price DECIMAL(10, 2) NOT NULL,
      selling_price DECIMAL(10, 2) NOT NULL,
      stock_quantity INTEGER DEFAULT 0,
      stock_alert_threshold INTEGER DEFAULT 10,
      unit VARCHAR(20) DEFAULT '个',
      description TEXT,
      status VARCHAR(20) DEFAULT '启用',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories (id)
    )`);

    // 库存变动记录表
    db.run(`CREATE TABLE IF NOT EXISTS inventory_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      type VARCHAR(20) NOT NULL,
      quantity INTEGER NOT NULL,
      reference_id INTEGER,
      notes TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products (id),
      FOREIGN KEY (created_by) REFERENCES users (id)
    )`);

    // 销售订单表
    db.run(`CREATE TABLE IF NOT EXISTS sales_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number VARCHAR(50) UNIQUE NOT NULL,
      customer_name VARCHAR(100),
      customer_phone VARCHAR(20),
      total_amount DECIMAL(10, 2) NOT NULL,
      status VARCHAR(20) DEFAULT '待处理',
      notes TEXT,
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users (id)
    )`);

    // 销售订单详情表
    db.run(`CREATE TABLE IF NOT EXISTS sales_order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price DECIMAL(10, 2) NOT NULL,
      total_price DECIMAL(10, 2) NOT NULL,
      FOREIGN KEY (order_id) REFERENCES sales_orders (id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products (id)
    )`);

    // 入库记录表
    db.run(`CREATE TABLE IF NOT EXISTS purchase_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_number VARCHAR(50) UNIQUE NOT NULL,
      supplier_name VARCHAR(100),
      total_amount DECIMAL(10, 2) NOT NULL,
      notes TEXT,
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users (id)
    )`);

    // 入库记录详情表
    db.run(`CREATE TABLE IF NOT EXISTS purchase_record_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price DECIMAL(10, 2) NOT NULL,
      total_price DECIMAL(10, 2) NOT NULL,
      FOREIGN KEY (record_id) REFERENCES purchase_records (id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products (id)
    )`);

    // 出库记录表
    db.run(`CREATE TABLE IF NOT EXISTS sales_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_number VARCHAR(50) UNIQUE NOT NULL,
      order_id INTEGER,
      total_amount DECIMAL(10, 2) NOT NULL,
      notes TEXT,
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES sales_orders (id),
      FOREIGN KEY (created_by) REFERENCES users (id)
    )`);

    // 出库记录详情表
    db.run(`CREATE TABLE IF NOT EXISTS sales_record_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price DECIMAL(10, 2) NOT NULL,
      total_price DECIMAL(10, 2) NOT NULL,
      FOREIGN KEY (record_id) REFERENCES sales_records (id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products (id)
    )`);

    // 系统设置表
    db.run(`CREATE TABLE IF NOT EXISTS system_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category VARCHAR(20) NOT NULL,
      key VARCHAR(50) NOT NULL,
      value TEXT,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(category, key)
    )`);

    // 备份历史表
    db.run(`CREATE TABLE IF NOT EXISTS backup_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename VARCHAR(255) NOT NULL,
      filesize VARCHAR(20),
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users (id)
    )`, (err) => {
      if (err) {
        console.error('创建表出错:', err.message);
      } else {
        console.log('数据库表初始化完成');
        // 表创建完成后调用回调函数
        callback();
      }
    });
  });
};

// 初始化基础数据
const initBasicData = () => {
  // 检查是否已有管理员用户
  db.get('SELECT COUNT(*) as count FROM users WHERE role = "管理员"', (err, row) => {
    if (err) {
      console.error('查询管理员用户失败:', err.message);
      return;
    }

    if (row.count === 0) {
      // 创建默认管理员账号
      const hashedPassword = bcrypt.hashSync('admin123', 10);
      db.run(`INSERT INTO users (username, password, real_name, role, phone, email) 
               VALUES (?, ?, ?, ?, ?, ?)`,
        ['admin', hashedPassword, '系统管理员', '管理员', '13800138000', 'admin@example.com'],
        (err) => {
          if (err) {
            console.error('创建管理员用户失败:', err.message);
          } else {
            console.log('默认管理员账号创建成功 (用户名: admin, 密码: admin123)');
          }
        });

      // 创建普通用户示例
      const userPassword = bcrypt.hashSync('user123', 10);
      db.run(`INSERT INTO users (username, password, real_name, role, phone, email) 
               VALUES (?, ?, ?, ?, ?, ?)`,
        ['user1', userPassword, '张三', '普通用户', '13800138001', 'user1@example.com'],
        (err) => {
          if (err) {
            console.error('创建普通用户失败:', err.message);
          } else {
            console.log('示例普通用户创建成功 (用户名: user1, 密码: user123)');
          }
        });
    }
  });

  // 检查是否已有系统设置
  db.get('SELECT COUNT(*) as count FROM system_settings', (err, row) => {
    if (err) {
      console.error('查询系统设置失败:', err.message);
      return;
    }

    if (row.count === 0) {
      // 创建默认系统设置
      const settings = [
        // 基本设置
        ['basic', 'systemName', '企业进销存管理系统', '系统名称', 1],
        ['basic', 'systemVersion', 'v1.0.0', '系统版本', 2],
        ['basic', 'companyName', '', '公司名称', 3],
        ['basic', 'companyPhone', '', '联系电话', 4],
        ['basic', 'companyAddress', '', '公司地址', 5],
        
        // 库存设置
        ['inventory', 'stockAlertThreshold', '10', '库存预警阈值', 1],
        ['inventory', 'autoDeductStock', 'true', '自动扣减库存', 2],
        ['inventory', 'requireOutboundConfirm', 'true', '出库确认', 3],
        
        // 销售设置
        ['sales', 'orderNumberPrefix', 'SO', '订单编号前缀', 1],
        ['sales', 'defaultOrderStatus', '待处理', '默认订单状态', 2],
        ['sales', 'autoCompleteOrders', 'false', '订单自动完成', 3],
        ['sales', 'decimalPrecision', '2', '小数点精度', 4]
      ];

      settings.forEach(setting => {
        db.run(`INSERT INTO system_settings (category, key, value, description, sort_order) 
                 VALUES (?, ?, ?, ?, ?)`,
          [setting[0], setting[1], setting[2], setting[3], setting[4]],
          (err) => {
            if (err) {
              console.error(`创建系统设置 ${setting[1]} 失败:`, err.message);
            }
          });
      });
      
      console.log('默认系统设置创建成功');
    }
  });

  // 检查是否已有商品分类
  db.get('SELECT COUNT(*) as count FROM categories', (err, row) => {
    if (err) {
      console.error('查询商品分类失败:', err.message);
      return;
    }

    if (row.count === 0) {
      // 创建默认商品分类
      const categories = [
        ['电子产品', '各类电子设备及相关产品'],
        ['食品饮料', '各类食品和饮料产品'],
        ['日用百货', '日常生活用品'],
        ['办公用品', '办公室用品和设备']
      ];

      categories.forEach(category => {
        db.run(`INSERT INTO categories (name, description) VALUES (?, ?)`,
          [category[0], category[1]],
          (err) => {
            if (err) {
              console.error(`创建商品分类 ${category[0]} 失败:`, err.message);
            } else {
              console.log(`商品分类 ${category[0]} 创建成功`);
            }
          });
      });
    }
  });

  // 检查是否已有商品
  db.get('SELECT COUNT(*) as count FROM products', (err, row) => {
    if (err) {
      console.error('查询商品失败:', err.message);
      return;
    }

    if (row.count === 0) {
      // 获取分类ID
      db.all('SELECT id, name FROM categories', (err, categories) => {
        if (err) {
          console.error('查询分类失败:', err.message);
          return;
        }

        const categoryMap = {};
        categories.forEach(cat => {
          categoryMap[cat.name] = cat.id;
        });

        // 创建示例商品
        const products = [
          ['P001', '智能手机', categoryMap['电子产品'], 1500.00, 2499.00, 50, 10, '台'],
          ['P002', '笔记本电脑', categoryMap['电子产品'], 3500.00, 5999.00, 30, 5, '台'],
          ['P003', '矿泉水', categoryMap['食品饮料'], 1.00, 2.00, 500, 100, '瓶'],
          ['P004', '方便面', categoryMap['食品饮料'], 3.00, 5.00, 200, 50, '包'],
          ['P005', '洗发水', categoryMap['日用百货'], 15.00, 25.00, 100, 20, '瓶'],
          ['P006', '办公椅', categoryMap['办公用品'], 150.00, 299.00, 20, 5, '把'],
          ['P007', '键盘', categoryMap['电子产品'], 50.00, 89.00, 80, 15, '个'],
          ['P008', '笔记本', categoryMap['办公用品'], 5.00, 9.00, 300, 50, '本']
        ];

        products.forEach(product => {
          db.run(`INSERT INTO products (code, name, category_id, purchase_price, selling_price, stock_quantity, stock_alert_threshold, unit) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [product[0], product[1], product[2], product[3], product[4], product[5], product[6], product[7]],
            (err) => {
              if (err) {
                console.error(`创建商品 ${product[1]} 失败:`, err.message);
              } else {
                console.log(`商品 ${product[1]} 创建成功`);
              }
            });
        });
      });
    }
  });
};

// 运行初始化
initDatabase(() => {
  // 表创建完成后初始化基础数据
  initBasicData();
  
  // 关闭数据库连接
  setTimeout(() => {
    db.close((err) => {
      if (err) {
        return console.error('关闭数据库失败:', err.message);
      }
      console.log('数据库连接已关闭');
      console.log('数据库初始化完成');
    });
  }, 3000);
});