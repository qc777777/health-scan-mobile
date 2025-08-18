# 🚀 HealthScan 快速开始指南

## 📋 一键配置所有AI服务商

现在你可以在电脑上统一配置所有API Key，手机端无需重复输入！

### 🔧 配置步骤

1. **运行配置工具**：
   ```bash
   npm run config
   ```

2. **选择要配置的AI服务商**，推荐顺序：
   - 🥇 **智谱AI** - 国产首选，性价比最高
   - 🥈 **通义千问** - 阿里云技术，稳定可靠  
   - 🥉 **OpenAI** - 效果最好，但需科学上网

3. **获取API Key**：
   - 智谱AI: https://open.bigmodel.cn/
   - 通义千问: https://dashscope.aliyuncs.com/
   - OpenAI: https://platform.openai.com/

4. **启动服务器**：
   ```bash
   npm run start:https
   ```

5. **手机访问**：`https://172.16.1.182:3443`

## 🤖 支持的AI服务商

| 服务商 | 推荐指数 | 成本 | 特点 |
|--------|----------|------|------|
| 🇨🇳 智谱AI | ⭐⭐⭐⭐⭐ | 极低 | 国产首选，无需科学上网 |
| 🇨🇳 通义千问 | ⭐⭐⭐⭐ | 低 | 阿里云技术，稳定可靠 |
| 🇨🇳 Kimi | ⭐⭐⭐⭐ | 低 | 月之暗面，长文本处理 |
| 🇨🇳 豆包 | ⭐⭐⭐ | 低 | 字节跳动，新兴服务 |
| 🇨🇳 百度文心 | ⭐⭐⭐ | 低 | 百度AI，中文优化 |
| 🌍 OpenAI | ⭐⭐⭐⭐⭐ | 高 | 效果最好，需科学上网 |
| 🌍 Gemini | ⭐⭐⭐⭐ | 中 | Google AI，多模态强 |
| 🌍 Claude | ⭐⭐⭐⭐ | 高 | Anthropic，安全性好 |

## 💡 使用建议

### 🏆 最佳配置
1. **主力**：智谱AI GLM-4V Plus（日常使用）
2. **备用**：通义千问 Qwen-VL-Max（高精度需求）
3. **终极**：OpenAI GPT-4o（最高质量）

### 💰 成本控制
- 使用手动拍照模式
- 优先选择国产模型
- 设置较长扫描间隔

### 📱 手机端体验
- 无需输入API Key
- 一键切换AI服务商
- 实时显示当前配置

## 🔄 切换服务商

在手机端可以随时切换：
1. 选择不同的AI服务商
2. 选择对应的模型
3. 立即生效，无需重启

## 🛠️ 高级配置

### 手动编辑 .env 文件
```bash
# 智谱AI（推荐）
ZHIPU_API_KEY=your-zhipu-key

# 通义千问
QWEN_API_KEY=your-qwen-key

# OpenAI
OPENAI_API_KEY=sk-your-openai-key

# 默认配置
DEFAULT_PROVIDER=zhipu
DEFAULT_MODEL=glm-4v-plus
```

### 重新配置
```bash
npm run config
```

## 🎉 开始使用

配置完成后：
1. 启动HTTPS服务器：`npm run start:https`
2. 手机访问：`https://你的IP:3443`
3. 选择AI服务商和模型
4. 开始拍照分析营养成分！

---

现在你可以享受无缝的多AI服务商体验了！🚀