const express = require('express');
const https = require('https');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const HTTPS_PORT = process.env.HTTPS_PORT || 3443;

// 中间件
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// 多AI服务商 API 代理端点
app.post('/ocr', async (req, res) => {
  try {
    const { image, provider = process.env.DEFAULT_PROVIDER || 'openai', model = process.env.DEFAULT_MODEL || 'gpt-4o-mini' } = req.body;
    
    // 从环境变量获取API Key
    const apiKeyMap = {
      'openai': process.env.OPENAI_API_KEY,
      'zhipu': process.env.ZHIPU_API_KEY,
      'qwen': process.env.QWEN_API_KEY,
      'baidu': process.env.BAIDU_API_KEY,
      'gemini': process.env.GEMINI_API_KEY,
      'kimi': process.env.KIMI_API_KEY,
      'claude': process.env.CLAUDE_API_KEY,
      'doubao': process.env.DOUBAO_API_KEY,
    };
    
    const apiKey = apiKeyMap[provider];
    
    if (!apiKey) {
      return res.status(400).json({ error: `${provider} API Key 未配置，请在服务器 .env 文件中添加` });
    }

    if (!image) {
      return res.status(400).json({ error: '缺少图片数据' });
    }

    // 根据服务商构建API请求
    let apiResponse;
    
    if (provider === 'openai') {
      apiResponse = await callOpenAI(apiKey, model, image);
    } else if (provider === 'zhipu') {
      apiResponse = await callZhipuAI(apiKey, model, image);
    } else if (provider === 'qwen') {
      apiResponse = await callQwenAI(apiKey, model, image);
    } else if (provider === 'baidu') {
      apiResponse = await callBaiduAI(apiKey, model, image);
    } else if (provider === 'gemini') {
      apiResponse = await callGeminiAI(apiKey, model, image);
    } else if (provider === 'kimi') {
      apiResponse = await callKimiAI(apiKey, model, image);
    } else if (provider === 'claude') {
      apiResponse = await callClaudeAI(apiKey, model, image);
    } else if (provider === 'doubao') {
      apiResponse = await callDoubaoAI(apiKey, model, image);
    } else {
      return res.status(400).json({ error: '不支持的AI服务商' });
    }

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      console.error(`${provider} API 错误:`, errorText);
      return res.status(apiResponse.status).json({ 
        error: `${provider} API 错误: ${apiResponse.status} ${errorText}` 
      });
    }

    const data = await apiResponse.json();
    
    // 提取响应内容（不同服务商格式可能不同）
    let content;
    if (provider === 'openai') {
      content = data.choices?.[0]?.message?.content;
    } else if (provider === 'zhipu') {
      content = data.choices?.[0]?.message?.content;
    } else if (provider === 'qwen') {
      content = data.output?.choices?.[0]?.message?.content;
    } else if (provider === 'baidu') {
      content = data.result;
    } else if (provider === 'gemini') {
      content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    } else if (provider === 'kimi') {
      content = data.choices?.[0]?.message?.content;
    } else if (provider === 'claude') {
      content = data.content?.[0]?.text;
    } else if (provider === 'doubao') {
      content = data.choices?.[0]?.message?.content;
    }
    
    if (!content) {
      return res.status(500).json({ error: `无效的 ${provider} 响应` });
    }

    res.json({ 
      output_text: content,
      usage: data.usage || data.usage_metadata || {}
    });

  } catch (error) {
    console.error('服务器错误:', error);
    res.status(500).json({ 
      error: `服务器错误: ${error.message}` 
    });
  }
});

// AI服务商调用函数
async function callOpenAI(apiKey, model, image) {
  return await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: "system",
          content: getSystemPrompt()
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。"
            },
            {
              type: "image_url",
              image_url: { url: image }
            }
          ]
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: getResponseSchema()
      },
      temperature: 0.1,
      max_tokens: 550,
    }),
  });
}

async function callZhipuAI(apiKey, model, image) {
  return await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: "system",
          content: getSystemPrompt()
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。"
            },
            {
              type: "image_url",
              image_url: { url: image }
            }
          ]
        }
      ],
      temperature: 0.1,
      max_tokens: 550,
    }),
  });
}

async function callQwenAI(apiKey, model, image) {
  return await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model,
      input: {
        messages: [
          {
            role: "system",
            content: getSystemPrompt()
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。"
              },
              {
                type: "image",
                image: image
              }
            ]
          }
        ]
      },
      parameters: {
        temperature: 0.1,
        max_tokens: 550,
      }
    }),
  });
}

async function callBaiduAI(apiKey, model, image) {
  // 百度需要先获取access_token，这里简化处理
  return await fetch(`https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/${model}?access_token=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: getSystemPrompt() + "\n\n分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。"
            },
            {
              type: "image",
              image: image.replace('data:image/jpeg;base64,', '')
            }
          ]
        }
      ],
      temperature: 0.1,
      max_output_tokens: 550,
    }),
  });
}

async function callGeminiAI(apiKey, model, image) {
  return await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: getSystemPrompt() + "\n\n分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。"
            },
            {
              inline_data: {
                mime_type: "image/jpeg",
                data: image.replace('data:image/jpeg;base64,', '')
              }
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 550,
      }
    }),
  });
}

async function callKimiAI(apiKey, model, image) {
  return await fetch('https://api.moonshot.cn/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: "system",
          content: getSystemPrompt()
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。"
            },
            {
              type: "image_url",
              image_url: { url: image }
            }
          ]
        }
      ],
      temperature: 0.1,
      max_tokens: 550,
    }),
  });
}

async function callClaudeAI(apiKey, model, image) {
  return await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: model,
      max_tokens: 550,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: getSystemPrompt() + "\n\n分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。"
            },
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: image.replace('data:image/jpeg;base64,', '')
              }
            }
          ]
        }
      ],
      temperature: 0.1,
    }),
  });
}

async function callDoubaoAI(apiKey, model, image) {
  return await fetch('https://ark.cn-beijing.volces.com/api/v3/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: "system",
          content: getSystemPrompt()
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "分析画面中最显著的预包装食品/饮料。若能识别，给出中文类别名称；如有标签，请精确提取数值单位。"
            },
            {
              type: "image_url",
              image_url: { url: image }
            }
          ]
        }
      ],
      temperature: 0.1,
      max_tokens: 550,
    }),
  });
}

function getSystemPrompt() {
  return `你是"HealthScan"——一个精简的营养助手。
必须严格返回与 JSON Schema 匹配的 JSON。
任务：(1) 给出基于画面的健康评估；(2) 若存在营养成分表/配料表，则进行 OCR 并结构化解析，尽量给出每100g数值单位。
所有自然语言字段（product_name、pros、cons、summary）一律使用中文、简洁表述。`;
}

function getResponseSchema() {
  return {
    name: "HealthScanCombinedCN",
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        product_name: { type: "string" },
        visual_assessment: {
          type: "object",
          additionalProperties: false,
          properties: {
            score: { type: "number" },
            pros: { type: "array", items: { type: "string" } },
            cons: { type: "array", items: { type: "string" } },
            summary: { type: "string" },
          },
          required: ["score", "pros", "cons", "summary"],
        },
        label: {
          type: "object",
          additionalProperties: true,
          properties: {
            serving_size: { type: "string" },
            nutrition_per_100g: {
              type: "object",
              additionalProperties: true,
              properties: {
                energy_kcal: { type: "number" },
                sugar_g: { type: "number" },
                saturated_fat_g: { type: "number" },
                sodium_mg: { type: "number" },
                fiber_g: { type: "number" },
                protein_g: { type: "number" },
                salt_g: { type: "number" }
              }
            },
            ingredients: { type: "array", items: { type: "string" } },
            allergens: { type: "array", items: { type: "string" } },
            additives: { type: "array", items: { type: "string" } },
          }
        },
        ocr_confidence: { type: "number" }
      },
      required: ["visual_assessment"]
    }
  };
}

// 健康检查端点
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 提供前端文件
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 创建自签名证书的函数
function createSelfSignedCert() {
  const { execSync } = require('child_process');
  
  try {
    // 检查是否已存在证书
    if (fs.existsSync('server.key') && fs.existsSync('server.crt')) {
      console.log('📜 使用现有的SSL证书');
      return;
    }

    console.log('🔐 创建自签名SSL证书...');
    
    // 创建私钥
    execSync('openssl genrsa -out server.key 2048', { stdio: 'inherit' });
    
    // 创建证书
    execSync(`openssl req -new -x509 -key server.key -out server.crt -days 365 -subj "/C=CN/ST=State/L=City/O=Organization/CN=localhost"`, { stdio: 'inherit' });
    
    console.log('✅ SSL证书创建成功');
  } catch (error) {
    console.error('❌ 创建SSL证书失败:', error.message);
    console.log('💡 请手动安装 OpenSSL 或使用其他方法');
  }
}

// 启动服务器
function startServer() {
  // 先启动HTTP服务器
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 HTTP服务器运行在 http://localhost:${PORT}`);
  });

  // 尝试启动HTTPS服务器
  try {
    createSelfSignedCert();
    
    if (fs.existsSync('server.key') && fs.existsSync('server.crt')) {
      const privateKey = fs.readFileSync('server.key', 'utf8');
      const certificate = fs.readFileSync('server.crt', 'utf8');
      const credentials = { key: privateKey, cert: certificate };

      const httpsServer = https.createServer(credentials, app);
      
      httpsServer.listen(HTTPS_PORT, '0.0.0.0', () => {
        console.log(`🔒 HTTPS服务器运行在 https://localhost:${HTTPS_PORT}`);
        console.log(`📱 手机HTTPS访问: https://[你的IP地址]:${HTTPS_PORT}`);
        console.log(`💡 首次访问时需要在浏览器中接受自签名证书`);
      });
    }
  } catch (error) {
    console.log('⚠️  HTTPS服务器启动失败，仅使用HTTP');
    console.log('💡 相机功能需要HTTPS，请参考文档手动配置SSL证书');
  }
}

startServer();