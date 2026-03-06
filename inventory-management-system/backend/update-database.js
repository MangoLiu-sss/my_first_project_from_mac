const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, './src/database/inventory.db');
const db = new sqlite3.Database(dbPath);

// 更新inventory_logs表，添加created_by字段
db.serialize(() => {
  console.log('开始更新数据库表结构...');
  
  // 检查是否已有created_by字段
  db.all('PRAGMA table_info(inventory_logs)', (err, columns) => {
    if (err) {
      console.error('查询表结构失败:', err.message);
      return;
    }
    
    const hasCreatedBy = columns.some(col => col.name === 'created_by');
    
    if (!hasCreatedBy) {
      console.log('添加inventory_logs表的created_by字段...');
      
      // 添加字段
      db.run('ALTER TABLE inventory_logs ADD COLUMN created_by INTEGER', (err) => {
        if (err) {
          console.error('添加字段失败:', err.message);
        } else {
          console.log('成功添加created_by字段');
        }
      });
    } else {
      console.log('inventory_logs表已包含created_by字段');
    }
  });
  
  // 检查purchase_records表是否存在
  db.all('PRAGMA table_info(purchase_records)', (err, columns) => {
    if (err) {
      console.error('查询purchase_records表结构失败:', err.message);
      return;
    }
    
    if (columns.length === 0) {
      console.log('创建purchase_records表...');
      
      // 创建采购记录表
      db.run(`CREATE TABLE purchase_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        record_number VARCHAR(50) UNIQUE NOT NULL,
        supplier_name VARCHAR(100),
        total_amount DECIMAL(10, 2) NOT NULL,
        notes TEXT,
        created_by INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users (id)
      )`, (err) => {
        if (err) {
          console.error('创建purchase_records表失败:', err.message);
        } else {
          console.log('成功创建purchase_records表');
        }
      });
    } else {
      console.log('purchase_records表已存在');
    }
  });
  
  // 检查purchase_record_items表是否存在
  db.all('PRAGMA table_info(purchase_record_items)', (err, columns) => {
    if (err) {
      console.error('查询purchase_record_items表结构失败:', err.message);
      return;
    }
    
    if (columns.length === 0) {
      console.log('创建purchase_record_items表...');
      
      // 创建采购记录详情表
      db.run(`CREATE TABLE purchase_record_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        record_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        total_price DECIMAL(10, 2) NOT NULL,
        FOREIGN KEY (record_id) REFERENCES purchase_records (id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products (id)
      )`, (err) => {
        if (err) {
          console.error('创建purchase_record_items表失败:', err.message);
        } else {
          console.log('成功创建purchase_record_items表');
        }
      });
    } else {
      console.log('purchase_record_items表已存在');
    }
  });
  
  // 检查sales_records表是否存在
  db.all('PRAGMA table_info(sales_records)', (err, columns) => {
    if (err) {
      console.error('查询sales_records表结构失败:', err.message);
      return;
    }
    
    if (columns.length === 0) {
      console.log('创建sales_records表...');
      
      // 创建销售记录表
      db.run(`CREATE TABLE sales_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        record_number VARCHAR(50) UNIQUE NOT NULL,
        order_id INTEGER,
        total_amount DECIMAL(10, 2) NOT NULL,
        notes TEXT,
        created_by INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES sales_orders (id),
        FOREIGN KEY (created_by) REFERENCES users (id)
      )`, (err) => {
        if (err) {
          console.error('创建sales_records表失败:', err.message);
        } else {
          console.log('成功创建sales_records表');
        }
      });
    } else {
      console.log('sales_records表已存在');
    }
  });
  
  // 检查sales_record_items表是否存在
  db.all('PRAGMA table_info(sales_record_items)', (err, columns) => {
    if (err) {
      console.error('查询sales_record_items表结构失败:', err.message);
      return;
    }
    
    if (columns.length === 0) {
      console.log('创建sales_record_items表...');
      
      // 创建销售记录详情表
      db.run(`CREATE TABLE sales_record_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        record_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        total_price DECIMAL(10, 2) NOT NULL,
        FOREIGN KEY (record_id) REFERENCES sales_records (id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products (id)
      )`, (err) => {
        if (err) {
          console.error('创建sales_record_items表失败:', err.message);
        } else {
          console.log('成功创建sales_record_items表');
        }
      });
    } else {
      console.log('sales_record_items表已存在');
    }
  });
  
  // 关闭数据库连接
  setTimeout(() => {
    console.log('数据库表结构更新完成');
    db.close();
  }, 1000);
});