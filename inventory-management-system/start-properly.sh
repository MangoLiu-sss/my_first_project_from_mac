#!/bin/bash

echo "==================================="
echo "企业进销存管理系统启动中..."
echo "==================================="

# 激活虚拟环境
echo "跳过虚拟环境激活（Node.js项目不需要）..."

# 停止可能已在运行的进程
echo "停止可能已在运行的进程..."
lsof -ti:3000 | xargs kill -9 2>/dev/null
lsof -ti:5173 | xargs kill -9 2>/dev/null
lsof -ti:5174 | xargs kill -9 2>/dev/null

# 初始化数据库
echo "正在初始化数据库..."
cd backend && npm run init-db

# 启动后端服务
echo "正在启动后端服务..."
cd backend && npm run dev &

# 等待后端启动
sleep 3

# 启动前端服务
echo "正在启动前端服务..."
cd frontend && npm run dev &

# 等待前端启动
sleep 5

echo "==================================="
echo "系统启动成功！"
echo "前端地址: http://localhost:5173"
echo "后端地址: http://localhost:3000/api"
echo "管理员账号: admin / admin123"
echo "普通用户账号: user1 / user123"
echo "==================================="

echo "按Enter键停止所有服务..."
read

# 停止所有服务
lsof -ti:3000 | xargs kill -9 2>/dev/null
lsof -ti:5173 | xargs kill -9 2>/dev/null
lsof -ti:5174 | xargs kill -9 2>/dev/null

echo "系统已停止！"