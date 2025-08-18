# HealthScan - 移动端营养成分识别应用

一个基于 大模型API 的移动端食品扫描演示应用。用户可以用手机摄像头扫描食品包装，系统会实时识别营养标签并给出健康评分（1-10），并显示优缺点。

## 功能特点

- 🔍 **实时扫描**: 使用手机摄像头实时识别食品营养成分
- 🏷️ **智能OCR**: 自动识别营养成分表和配料表
- 📊 **健康评分**: 基于营养数据的智能健康评分系统
- 📱 **移动优化**: 专为手机使用优化的界面和交互
- 🧩 **离线可用**: 无需网络即可使用的基本功能
- 🇨🇳 **中文界面**: 完全中文化的用户界面

## 📦 安装与运行 (Installation & Usage)

### 1. 克隆项目
   ```bash
   git clone <repo-url>
   cd <project-folder>
   ```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量
在项目根目录下创建 `.env` 文件，并添加以下内容：
```bash
cp .env
```

编辑 `.env` 文件，填入你的API Key：
```
# ============ OpenAI GPT ============
OPENAI_API_KEY=your_openai_api_key
OPENAI_API_BASE=https://api.openai.com/v1

# ============ Google Gemini ============
GOOGLE_GEMINI_API_KEY=your_gemini_api_key
# 获取地址: https://aistudio.google.com/app/apikey

# ============ Kimi / Moonshot AI (月之暗面) ============
KIMI_API_KEY=your_kimi_api_key
# 获取地址: https://platform.moonshot.cn/console/api-keys

# ============ 智谱 GLM ============
GLM_API_KEY=your_glm_api_key
# 获取地址: https://open.bigmodel.cn/usercenter/apikeys

# ============ 百度文心 ERNIE Bot ============
ERNIE_API_KEY=your_ernie_api_key
ERNIE_SECRET_KEY=your_ernie_secret_key
# 获取地址: https://console.bce.baidu.com/qianfan/ais/console/applicationConsole/application

# ============ Anthropic Claude ============
CLAUDE_API_KEY=your_claude_api_key
# 获取地址: https://console.anthropic.com/account/keys

# ============ 字节火山引擎 (豆包/火山引擎) ============
VOLC_API_KEY=your_volc_api_key
# 获取地址: https://console.volcengine.com/ark/region:ark+cn-beijing/api-key

# ============ 阿里云 DashScope (通义千问) ============
DASH_SCOPE_API_KEY=your_dashscope_api_key
# 获取地址: https://dashscope.aliyun.com
```

### 4. 构建前端

```bash
npm run build
```

### 5. 启动服务器

```bash
npm start
```

或者开发模式（自动重启）：
```bash
npm run dev
```

### 6. 手机访问

1. 确保手机和电脑在同一WiFi网络下
2. 查看终端输出的IP地址
获取电脑的 局域网 IP 地址：

Mac / Linux: 在终端运行

```bash
ifconfig | grep inet
```

或者
```bash
ipconfig getifaddr en0   # WiFi
ipconfig getifaddr en1   # 有线
```

Windows: 在命令提示符运行
```bash
ipconfig
```
***找到 无线局域网适配器 Wi-Fi 下的 IPv4 地址 (通常是 192.168.x.x)***

3. 在手机浏览器中访问 `http://[你的IP地址]:3443`

## 使用说明

### 基本操作

1. **设置API Key**: 在界面中输入你的 API Key
2. **开启相机**: 点击"开始相机与扫描"按钮
3. **扫描产品**: 将相机对准食品包装或营养成分表
4. **查看结果**: 应用会实时显示健康评分和营养分析

### 最佳实践

- 📷 **拍摄技巧**: 保持相机稳定，确保营养成分表清晰可见
- 💡 **光线条件**: 在充足光线下使用，避免反光和阴影
- 🎯 **对焦目标**: 优先对准营养成分表，其次是产品包装
- ⏱️ **等待时间**: 给AI一些时间处理，通常1-3秒出结果

## 技术架构

### 前端
- **React**: 用户界面框架
- **Tailwind CSS**: 样式框架
- **PWA**: 渐进式Web应用支持

### 后端
- **Node.js + Express**: 本地代理服务器
- **OpenAI Vision API**: AI图像识别服务
- **CORS**: 跨域请求支持

### 移动端优化
- 响应式设计适配各种屏幕尺寸
- 触摸操作优化
- 相机权限管理
- 离线缓存支持

## API 配置

### OpenAI API Key 获取

1. 访问 [OpenAI Platform](https://platform.openai.com/)
2. 注册/登录账户
3. 进入 API Keys 页面
4. 创建新的 API Key
5. 复制并保存到 `.env` 文件中

### 其他大模型

`Google Gemini`:	https://aistudio.google.com/app/apikey （Google AI Studio）
`Kimi / Moonshot AI（月之暗面）`: https://platform.moonshot.cn/console/api-keys
`智谱 GLM（清华+智谱AI）`:	https://open.bigmodel.cn/usercenter/apikeys
`百度文心（ERNIE Bot）`:	https://console.bce.baidu.com/qianfan/ais/console/applicationConsole/application
`Anthropic Claude`:	https://console.anthropic.com/account/keys
`字节 · 豆包（火山引擎）`:	https://console.volcengine.com/ark/region:ark+cn-beijing/api-key
`阿里云 · 通义千问（DashScope）`:	https://dashscope.console.aliyun.com/apiKey
### 支持的模型

- `gpt-4o-mini`: 更快速，成本更低（推荐）
- `gpt-4o`: 识别精度更高，成本较高
- `Gemini 1.5 Pro`: 识别精度更高，成本较高
- `Gemini 1.5 Flash`: 识别精度更高，成本较高
- `Claude 3.5 Sonnet`
- `Claude 3 Haiku`
- `GLM-4v-Plus`
- `GLM-4v`
- `Qwen-VL-Plus`
- `Qwen-VL-Max`
- `Baidu ERNIE Bot`
- `Moonshot-V1-8K`
- `豆包 Vision Pro`



## 部署选项

### 本地开发
```bash
npm run dev
```

### 生产部署
```bash
npm run build
npm start
```

### Docker 部署
```bash
# 构建镜像
docker build -t healthscan .

# 运行容器
docker run -p 3000:3000 -e OPENAI_API_KEY=your-key healthscan
```

## 故障排除

### 常见问题

1. **相机无法启动**
   - 检查浏览器权限设置
   - 确保使用 HTTPS 或 localhost
   - 尝试刷新页面

2. **API 调用失败**
   - 验证 API Key 是否正确
   - 检查网络连接
   - 确认 OpenAI 账户余额

3. **识别效果不佳**
   - 改善光线条件
   - 调整相机距离和角度
   - 尝试使用 gpt-4o 模型

### 调试模式

开启开发者工具查看详细错误信息：
```bash
npm run dev
```

## 安全说明

- API Key 仅在本地浏览器中存储，不会上传到其他服务器
- 图像数据通过本地代理服务器转发到 OpenAI
- 建议在私人网络环境下使用

## 许可证

MIT License - 详见 LICENSE 文件

## 贡献

欢迎提交 Issue 和 Pull Request！

## 更新日志

### v1.0.0
- 初始版本发布
- 支持实时营养成分识别
- 移动端优化
- PWA 支持