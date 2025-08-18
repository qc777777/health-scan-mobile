#!/bin/bash

echo "🔐 创建自签名SSL证书用于HTTPS访问"
echo "=================================="

# 检查是否已存在证书
if [ -f "server.key" ] && [ -f "server.crt" ]; then
    echo "📜 证书已存在，跳过创建"
    exit 0
fi

# 检查 OpenSSL 是否安装
if ! command -v openssl &> /dev/null; then
    echo "❌ OpenSSL 未安装"
    echo "💡 macOS 安装: brew install openssl"
    echo "💡 或者使用在线工具生成证书"
    exit 1
fi

echo "🔑 生成私钥..."
openssl genrsa -out server.key 2048

echo "📜 生成自签名证书..."
openssl req -new -x509 -key server.key -out server.crt -days 365 \
    -subj "/C=CN/ST=Beijing/L=Beijing/O=HealthScan/CN=localhost" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1,IP:172.16.1.182"

echo "✅ SSL证书创建成功！"
echo ""
echo "📁 生成的文件:"
echo "   - server.key (私钥)"
echo "   - server.crt (证书)"
echo ""
echo "🚀 现在可以使用 HTTPS 启动服务器:"
echo "   node server-https.js"
echo ""
echo "📱 手机访问地址:"
echo "   https://172.16.1.182:3443"
echo ""
echo "⚠️  首次访问时浏览器会显示安全警告，点击'高级'→'继续访问'即可"