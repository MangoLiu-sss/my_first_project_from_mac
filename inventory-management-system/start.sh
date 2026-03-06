#!/bin/bash

# 企业进销存管理系统启动脚本

echo "==================================="
echo "企业进销存管理系统启动中..."
echo "==================================="

# 检查Node.js是否安装
if ! command -v node &> /dev/null; then
    echo "错误: Node.js未安装，请先安装Node.js"
    exit 1
fi

# 检查是否已初始化数据库
if [ ! -f "./backend/src/database/inventory.db" ]; then
    echo "正在初始化数据库..."
    cd backend
    npm run init-db
    cd ..
    echo "数据库初始化完成"
fi

# 启动后端服务
echo "正在启动后端服务..."
cd backend
npm run dev &
BACKEND_PID=$!
cd ..

# 等待后端服务启动
sleep 3

# 启动前端服务
echo "正在启动前端服务..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo "==================================="
echo "系统启动成功！"
echo "前端地址: http://localhost:5173"
echo "后端地址: http://localhost:3000"
echo "管理员账号: admin / admin123"
echo "普通用户账号: user1 / user123"
echo "==================================="

# 等待用户输入退出
read -p "按Enter键停止所有服务..."

# 停止所有服务
kill $BACKEND_PID $FRONTEND_PID
echo "所有服务已停止"