#!/usr/bin/env node

const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🤖 HealthScan AI服务商配置工具');
console.log('================================');
console.log('');

const providers = {
  'openai': {
    name: 'OpenAI',
    url: 'https://platform.openai.com/',
    example: 'sk-proj-...',
    description: '需要科学上网，效果最好'
  },
  'zhipu': {
    name: '智谱AI',
    url: 'https://open.bigmodel.cn/',
    example: 'your-zhipu-key',
    description: '国产推荐，性价比高'
  },
  'qwen': {
    name: '通义千问',
    url: 'https://dashscope.aliyuncs.com/',
    example: 'your-qwen-key',
    description: '阿里云服务，稳定可靠'
  },
  'baidu': {
    name: '百度文心',
    url: 'https://cloud.baidu.com/',
    example: 'your-baidu-access-token',
    description: '百度AI服务'
  },
  'gemini': {
    name: 'Google Gemini',
    url: 'https://ai.google.dev/',
    example: 'your-gemini-key',
    description: 'Google AI服务'
  },
  'kimi': {
    name: 'Kimi（月之暗面）',
    url: 'https://platform.moonshot.cn/',
    example: 'your-kimi-key',
    description: '国产长文本模型'
  },
  'claude': {
    name: 'Claude（Anthropic）',
    url: 'https://console.anthropic.com/',
    example: 'your-claude-key',
    description: 'Anthropic AI服务'
  },
  'doubao': {
    name: '豆包（字节跳动）',
    url: 'https://console.volcengine.com/',
    example: 'your-doubao-key',
    description: '字节跳动AI服务'
  }
};

async function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupAPI() {
  console.log('支持的AI服务商：');
  Object.entries(providers).forEach(([key, provider], index) => {
    console.log(`${index + 1}. ${provider.name} - ${provider.description}`);
  });
  console.log('');

  // 读取现有配置
  let envContent = '';
  try {
    envContent = fs.readFileSync('.env', 'utf8');
  } catch (error) {
    console.log('未找到 .env 文件，将创建新文件');
  }

  const envLines = envContent.split('\n');
  const envMap = {};
  
  envLines.forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      envMap[key.trim()] = valueParts.join('=').trim();
    }
  });

  // 确保基础配置存在
  if (!envMap.PORT) envMap.PORT = '3000';
  if (!envMap.HTTPS_PORT) envMap.HTTPS_PORT = '3443';
  if (!envMap.DEFAULT_PROVIDER) envMap.DEFAULT_PROVIDER = 'zhipu';
  if (!envMap.DEFAULT_MODEL) envMap.DEFAULT_MODEL = 'glm-4v-plus';

  console.log('当前配置的API Keys：');
  Object.entries(providers).forEach(([key, provider]) => {
    const envKey = `${key.toUpperCase()}_API_KEY`;
    const currentValue = envMap[envKey] || '未配置';
    console.log(`  ${provider.name}: ${currentValue === '未配置' ? '❌ 未配置' : '✅ 已配置'}`);
  });
  console.log('');

  const action = await question('选择操作：\n1. 配置新的API Key\n2. 查看获取指南\n3. 设置默认服务商\n4. 退出\n请输入选项 (1-4): ');

  switch (action) {
    case '1':
      await configureAPIKey(envMap);
      break;
    case '2':
      await showGuide();
      break;
    case '3':
      await setDefault(envMap);
      break;
    case '4':
      console.log('退出配置工具');
      rl.close();
      return;
    default:
      console.log('无效选项，请重新选择');
      await setupAPI();
      return;
  }

  // 保存配置
  await saveConfig(envMap);
  
  const continueSetup = await question('\n是否继续配置？(y/n): ');
  if (continueSetup.toLowerCase() === 'y') {
    await setupAPI();
  } else {
    console.log('\n✅ 配置完成！');
    console.log('🚀 现在可以启动服务器：npm run start:https');
    rl.close();
  }
}

async function configureAPIKey(envMap) {
  console.log('\n选择要配置的服务商：');
  const providerKeys = Object.keys(providers);
  providerKeys.forEach((key, index) => {
    console.log(`${index + 1}. ${providers[key].name}`);
  });

  const choice = await question('请输入选项: ');
  const providerIndex = parseInt(choice) - 1;
  
  if (providerIndex < 0 || providerIndex >= providerKeys.length) {
    console.log('无效选项');
    return;
  }

  const providerKey = providerKeys[providerIndex];
  const provider = providers[providerKey];
  const envKey = `${providerKey.toUpperCase()}_API_KEY`;

  console.log(`\n配置 ${provider.name}:`);
  console.log(`获取地址: ${provider.url}`);
  console.log(`示例格式: ${provider.example}`);
  console.log(`当前值: ${envMap[envKey] || '未配置'}`);

  const apiKey = await question('请输入API Key (留空跳过): ');
  
  if (apiKey.trim()) {
    envMap[envKey] = apiKey.trim();
    console.log(`✅ ${provider.name} API Key 已配置`);
  }
}

async function showGuide() {
  console.log('\n📖 API Key 获取指南：');
  console.log('================================');
  
  Object.entries(providers).forEach(([key, provider]) => {
    console.log(`\n${provider.name}:`);
    console.log(`  网址: ${provider.url}`);
    console.log(`  说明: ${provider.description}`);
    console.log(`  格式: ${provider.example}`);
  });

  console.log('\n💡 推荐顺序：');
  console.log('1. 智谱AI - 国产首选，性价比最高');
  console.log('2. 通义千问 - 阿里云技术，稳定可靠');
  console.log('3. OpenAI - 效果最好，但需科学上网');
  
  await question('\n按回车键继续...');
}

async function setDefault(envMap) {
  console.log('\n设置默认服务商：');
  const providerKeys = Object.keys(providers);
  providerKeys.forEach((key, index) => {
    const isConfigured = envMap[`${key.toUpperCase()}_API_KEY`] ? '✅' : '❌';
    console.log(`${index + 1}. ${providers[key].name} ${isConfigured}`);
  });

  const choice = await question('请选择默认服务商: ');
  const providerIndex = parseInt(choice) - 1;
  
  if (providerIndex >= 0 && providerIndex < providerKeys.length) {
    const providerKey = providerKeys[providerIndex];
    envMap.DEFAULT_PROVIDER = providerKey;
    
    // 设置默认模型
    const models = {
      'openai': 'gpt-4o-mini',
      'zhipu': 'glm-4v-plus',
      'qwen': 'qwen-vl-max',
      'baidu': 'ernie-vision',
      'gemini': 'gemini-1.5-pro-vision-latest',
      'kimi': 'moonshot-v1-8k',
      'claude': 'claude-3-5-sonnet-20241022',
      'doubao': 'doubao-vision-pro'
    };
    
    envMap.DEFAULT_MODEL = models[providerKey];
    console.log(`✅ 默认服务商设置为: ${providers[providerKey].name}`);
  }
}

async function saveConfig(envMap) {
  const envContent = Object.entries(envMap)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  const fullContent = `# 服务器配置
PORT=${envMap.PORT}
HTTPS_PORT=${envMap.HTTPS_PORT}

# AI服务商API Keys - 在这里配置所有密钥
OPENAI_API_KEY=${envMap.OPENAI_API_KEY || ''}
ZHIPU_API_KEY=${envMap.ZHIPU_API_KEY || ''}
QWEN_API_KEY=${envMap.QWEN_API_KEY || ''}
BAIDU_API_KEY=${envMap.BAIDU_API_KEY || ''}
GEMINI_API_KEY=${envMap.GEMINI_API_KEY || ''}
KIMI_API_KEY=${envMap.KIMI_API_KEY || ''}
CLAUDE_API_KEY=${envMap.CLAUDE_API_KEY || ''}
DOUBAO_API_KEY=${envMap.DOUBAO_API_KEY || ''}

# 默认服务商和模型
DEFAULT_PROVIDER=${envMap.DEFAULT_PROVIDER}
DEFAULT_MODEL=${envMap.DEFAULT_MODEL}
`;

  fs.writeFileSync('.env', fullContent);
  console.log('✅ 配置已保存到 .env 文件');
}

// 启动配置工具
setupAPI().catch(console.error);