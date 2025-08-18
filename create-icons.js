// 创建简单的 PWA 图标
const fs = require('fs');
const path = require('path');

// 创建 SVG 图标
const svgIcon = `
<svg width="192" height="192" viewBox="0 0 192 192" xmlns="http://www.w3.org/2000/svg">
  <rect width="192" height="192" fill="#161821" rx="24"/>
  <circle cx="96" cy="96" r="60" fill="#7c8cf8" opacity="0.2"/>
  <circle cx="96" cy="96" r="40" fill="#2de3a2" opacity="0.3"/>
  <path d="M96 56 L136 96 L96 136 L56 96 Z" fill="#7c8cf8"/>
  <text x="96" y="106" text-anchor="middle" fill="white" font-family="Arial" font-size="24" font-weight="bold">H</text>
</svg>
`;

// 保存 SVG 文件
fs.writeFileSync(path.join(__dirname, 'public', 'icon.svg'), svgIcon);

console.log('✅ 图标文件已创建');
console.log('💡 你可以使用在线工具将 SVG 转换为 PNG:');
console.log('   - https://convertio.co/svg-png/');
console.log('   - 或使用 ImageMagick: convert icon.svg -resize 192x192 icon-192.png');