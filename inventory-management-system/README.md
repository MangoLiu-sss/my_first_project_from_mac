# 企业进销存管理系统

这是一个基于Vue3 + Node.js + SQLite的企业进销存管理系统，采用前后端分离架构，实现了商品管理、库存管理、销售管理、用户管理等核心功能。

## 功能特性

### 1. 商品管理
- 商品信息管理：名称、编码、进货价、销售价、状态等
- 商品分类管理：分类层级管理
- 商品搜索功能：按名称、编码搜索商品
- 库存预警提示

### 2. 库存管理
- 入库操作：采购入库记录，更新库存数量
- 出库操作：销售出库记录，减少库存数量
- 库存查询：实时查看所有商品库存
- 库存记录：完整的库存变动日志

### 3. 销售管理
- 销售订单：创建销售订单、订单状态管理
- 订单处理：待处理、已完成、已取消状态管理
- 销售统计：今日销售额、本月销售额统计
- 客户管理：客户信息维护

### 4. 用户管理
- 用户账号：用户注册、登录、密码管理
- 角色权限：管理员、普通用户角色分配
- 操作权限：管理员可访问所有功能，普通用户只能操作销售相关功能

### 5. 仪表盘
- 数据统计：商品总数、今日销售额、今日订单数等
- 库存预警：库存不足商品提醒
- 销售趋势：最近7天销售趋势图表

## 技术栈

### 前端
- Vue 3
- Element Plus
- Vue Router
- Vuex
- ECharts
- Axios

### 后端
- Node.js
- Express
- SQLite
- JWT认证
- bcryptjs

## 项目结构

```
inventory-management-system/
├── backend/                 # 后端代码
│   ├── src/
│   │   ├── controllers/     # 控制器
│   │   ├── models/          # 数据模型
│   │   ├── routes/          # 路由
│   │   ├── middleware/      # 中间件
│   │   ├── database/        # 数据库相关
│   │   └── app.js           # 应用入口
│   └── package.json
├── frontend/                # 前端代码
│   ├── src/
│   │   ├── components/      # 组件
│   │   ├── views/           # 页面
│   │   ├── router/          # 路由配置
│   │   ├── store/           # 状态管理
│   │   ├── api/             # API接口
│   │   ├── utils/           # 工具函数
│   │   └── main.js          # 应用入口
│   └── package.json
└── README.md                # 项目说明
```

## 快速开始

### 1. 环境要求
- Node.js >= 14.0.0
- npm >= 6.0.0

### 2. 安装依赖

#### 后端依赖
```bash
cd backend
npm install
```

#### 前端依赖
```bash
cd frontend
npm install
```

### 3. 数据库初始化

在后端目录下运行以下命令初始化数据库：
```bash
cd backend
npm run init-db
```

这将创建SQLite数据库文件并初始化基础数据，包括：
- 管理员账号：admin / admin123
- 普通用户账号：user1 / user123
- 示例商品分类和商品数据

### 4. 启动项目

#### 启动后端服务
```bash
cd backend
npm run dev
```
后端服务将在 http://localhost:3000 启动

#### 启动前端服务
```bash
cd frontend
npm run dev
```
前端服务将在 http://localhost:5173 启动

### 5. 访问系统

打开浏览器访问 http://localhost:5173 即可访问系统。

使用以下账号登录：
- 管理员账号：admin / admin123
- 普通用户账号：user1 / user123

## 部署说明

### 1. 构建前端
```bash
cd frontend
npm run build
```

### 2. 启动后端（生产环境）
```bash
cd backend
npm start
```

### 3. 使用Nginx代理

可以配置Nginx作为反向代理，将前端静态文件和后端API服务统一提供服务。

## 默认账号

系统初始化后，将创建以下默认账号：

| 用户名 | 密码 | 角色 | 权限 |
|--------|------|------|------|
| admin | admin123 | 管理员 | 全部功能权限 |
| user1 | user123 | 普通用户 | 销售相关功能权限 |

## 开发说明

### API接口

后端API接口遵循RESTful设计规范，主要接口如下：

- 用户认证：`/api/auth/*`
- 用户管理：`/api/users/*`
- 商品管理：`/api/products/*`
- 分类管理：`/api/categories/*`
- 库存管理：`/api/inventory/*`
- 销售管理：`/api/sales/*`
- 仪表盘：`/api/dashboard/*`

### 数据库设计

系统使用SQLite数据库，主要数据表如下：

- users：用户表
- categories：商品分类表
- products：商品表
- inventory_logs：库存变动记录表
- sales_orders：销售订单表
- sales_order_items：销售订单详情表
- purchase_records：采购记录表
- purchase_record_items：采购记录详情表
- sales_records：销售记录表
- sales_record_items：销售记录详情表

### 权限控制

系统实现了基于角色的权限控制（RBAC），分为两种角色：

1. 管理员：拥有系统全部功能权限
2. 普通用户：只能访问销售相关功能

权限控制通过JWT令牌实现，后端接口和前端路由都进行了权限验证。

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request来改进这个项目。

## 联系方式

如有问题，请通过Issue联系我们。