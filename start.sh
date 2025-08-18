#!/bin/bash

echo "🚀 启动 HealthScan 移动端应用"
echo "================================"

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 请先安装 Node.js: https://nodejs.org/"
    exit 1
fi

# 检查 npm
if ! command -v npm &> /dev/null; then
    echo "❌ 请先安装 npm"
    exit 1
fi

# 安装依赖
echo "📦 安装依赖..."
npm install

# 创建图标
echo "🎨 创建应用图标..."
node create-icons.js

# 构建前端
echo "🔨 构建前端应用..."
npm run build

# 检查 .env 文件
if [ ! -f .env ]; then
    echo "⚠️  未找到 .env 文件，正在创建..."
    cp .env.example .env
    echo "📝 请编辑 .env 文件，填入你的 OpenAI API Key"
    echo "   OPENAI_API_KEY=sk-your-key-here"
    echo ""
    read -p "按回车键继续..."
fi

# 获取本机IP地址
IP=$(ifconfig | grep -Eo 'inet (addr:)?([0-9]*\.){3}[0-9]*' | grep -Eo '([0-9]*\.){3}[0-9]*' | grep -v '127.0.0.1' | head -1)

echo ""
echo "🌟 启动服务器..."
echo "📱 手机访问地址: http://$IP:3000"
echo "💻 电脑访问地址: http://localhost:3000"
echo ""
echo "💡 确保手机和电脑在同一WiFi网络下"
echo "🔑 记得在应用中填入你的 OpenAI API Key"
echo ""

# 启动服务器
npm start